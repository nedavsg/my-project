import http from 'k6/http';
import { check } from 'k6';

export default function () {
  const loginUrl = 'https://jaywarehousedry.inlumo.ir/Account/Login?ReturnUrl=%2f';

  // 1) GET صفحه لاگین
  let loginPage = http.get(loginUrl);
  check(loginPage, { 'login page loaded': (r) => r.status === 200 });

  // 2) استخراج __RequestVerificationToken
  let token = loginPage
    .html()
    .find('input[name="__RequestVerificationToken"]')
    .attr('value');

  check(token, { 'anti-forgery token found': (t) => t !== null });

  // 3) ارسال فرم لاگین بدون دنبال کردن ریدایرکت
  let payload = {
    Username: 'fv.user',
    Password: 'f123456',
    RememberMe: 'false',
    __RequestVerificationToken: token,
  };

  let headers = { 'Content-Type': 'application/x-www-form-urlencoded' };

  let loginRes = http.post(loginUrl, payload, { headers, redirects: 0 }); // مهم: redirects=0

  check(loginRes, { 'login redirected (302)': (r) => r.status === 302 });

  // 4) دسترسی به صفحه بعد از لاگین
  let home = http.get('https://jaywarehousedry.inlumo.ir/');
  check(home, { 'home page accessible': (r) => r.status === 200 });
}
