import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 15 },
    { duration: '20s', target: 35 },
    { duration: '10s', target: 0 },
  ],
};

export default function () {
  const res = http.get('https://blackstone-barbershop-sales-app.vercel.app');
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
