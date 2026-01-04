import http from 'k6/http';
import { check, sleep } from 'k6';

export default function () {
  const BASE_URL = 'https://jaywarehousedry.inlumo.ir';

  /* =======================
     1) LOGIN
  ======================= */
  const loginUrl = `${BASE_URL}/Account/Login?ReturnUrl=%2f`;
  let loginPage = http.get(loginUrl);
  check(loginPage, { 'login page loaded': (r) => r.status === 200 });

  let antiForgeryToken = loginPage
    .html()
    .find('input[name="__RequestVerificationToken"]')
    .attr('value');
  check(antiForgeryToken, { 'anti-forgery token found': (t) => t !== null });

  let loginPayload = {
    Username: 'fv.user',
    Password: 'f123456',
    RememberMe: 'false',
    __RequestVerificationToken: antiForgeryToken,
  };
  let loginHeaders = { 'Content-Type': 'application/x-www-form-urlencoded' };
  let loginRes = http.post(loginUrl, loginPayload, { headers: loginHeaders, redirects: 0 });
  check(loginRes, { 'login success (302)': (r) => r.status === 302 });

  /* =======================
     2) CREATE 10 PURCHASE ORDERS
  ======================= */
  const poUrl = `${BASE_URL}/api/wms/PurchaseOrder/SaveChanges`;
  const receivingUrl = `${BASE_URL}/api/wms/Receiving/SaveReceivingOrder`;

  for (let i = 0; i < 3 ; i++) {
    const refNumber = 'PO' + Math.floor(Math.random() * 1000000);

    const poPayload = {
      parentField: 'PurchaseOrderID',
      idField: 'PurchaseOrderID',
      foreignField: '',
      PurchaseOrderNumber: refNumber,
      PurchaseOrderDate: '12/29/2025',
      ReferenceNumber: refNumber,
      PartnerID: 637,
      OwnerInfoID: 3,
      WarehouseID: 19,
      Description: '',
      FlowTypeID: 1,
      IsOneSheet: 'false',
      PurchaseOrderDetailsString: JSON.stringify([
        {
          status: 'true',
          ProductName: 'MACCOFFEE COFFEE 3X1 20G',
          ProductCode: '344',
          ProductBarcodeNumber: '8887290101004',
          UOMTypeTitle: 'pallet',
          TotalQuantity: '5',
          UOMTypeCode: '5',
          ProductID: 123223,
          ProductBarcodeID: 184612,
          Quantity: '10',
          UnitOfMeasureID: '',
          Entitystate: 'Added',
        },
        {
          status: 'true',
          ProductName: 'pasta',
          ProductCode: '0013',
          ProductBarcodeNumber: '13131313',
          UOMTypeTitle: 'Carton',
          TotalQuantity: '5',
          UOMTypeCode: '001',
          ProductID: 128028,
          ProductBarcodeID: 186089,
          Quantity: '10',
          UnitOfMeasureID: '',
          Entitystate: 'Added',
        },
      ]),
    };

    let poRes = http.post(poUrl, JSON.stringify(poPayload), {
      headers: { 'Content-Type': 'application/json' },
    });

    check(poRes, { 'PO created successfully': (r) => r.status === 200 && r.json('IsSucceed') === true });
    const poID = poRes.json('EntityID');
    console.log(`PO ${i + 1} created with ID:`, poID);

    sleep(1);

    /* =======================
       3) CREATE RECEIVING ORDER
    ======================= */
    const receivingPayload = {
      parentField: 'ReceivingID',
      idField: 'ReceivingID',
      foreignField: 'PurchaseOrderID',
      PurchaseOrderID: poID,
      ReceivingNumber: 'RC' + Math.floor(Math.random() * 1000000),
      ReceivingDate: '12/29/2025',
      WarehouseID: 19,
      OwnerName: 'Carrefour',
      PartnerName: 'KUPERI LTD',
      PurchaseOrderNumber: refNumber,
      ReceivingReferenceNumber: 'PO' + Math.floor(Math.random() * 1000000),
      DriverTin: '',
      DriverFullName: '',
      CarNumber: '',
      TrailerNumber: '',
      BLNumber: '',
      Description: '',
      OwnerInfoID: 3,
      ReceivingTypeID: 1,
      PartnerID: 637,
      ReceivingDetailsString: JSON.stringify([
        {
          ProductID: 123223,
          ProductBarcodeID: 184612,
          ProductCode: '344',
          ProductName: 'MACCOFFEE COFFEE 3X1 20G',
          ProductBarcodeNumber: '8887290101004',
          Quantity: '10.000',
          QuiddityTypeTitle: 'GoodSet',
          QuiddityTypeID: 1,
          UnitOfMeasureID: '',
          PurchaseOrderDetailID: '', // می‌توان با GET PO Detail ها پر شود
          IsWeight: 'true',
          RemainedQuantity: 0,
          UOMQuantity: '5',
          Entitystate: 'Added',
        },
        {
          ProductID: 128028,
          ProductBarcodeID: 186089,
          ProductCode: '0013',
          ProductName: 'pasta',
          ProductBarcodeNumber: '13131313',
          Quantity: '10.000',
          QuiddityTypeTitle: 'GoodSet',
          QuiddityTypeID: 1,
          UnitOfMeasureID: '',
          PurchaseOrderDetailID: '',
          IsWeight: 'true',
          RemainedQuantity: 0,
          UOMQuantity: '5',
          Entitystate: 'Added',
        },
      ]),
    };

    let receivingRes = http.post(receivingUrl, JSON.stringify(receivingPayload), {
      headers: { 'Content-Type': 'application/json' },
    });

    check(receivingRes, { 'Receiving Order created successfully': (r) => r.status === 200 });
    console.log(`Receiving Order for PO ${i + 1}:`, receivingRes.body);

    sleep(1); // جلوگیری از فشار زیاد روی سرور
  }
}
