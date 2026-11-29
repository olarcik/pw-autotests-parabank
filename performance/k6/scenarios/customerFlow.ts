import { check } from 'k6';
import http from 'k6/http';
import { API_URL, JSON_HEADERS } from '../lib/config.ts';
import type { PerfCustomer } from '../lib/customer.ts';
import { REQUEST_NAMES } from '../lib/data.ts';

// Flow of one registered customer. For now only the REST login.
export function customerFlow(customer: PerfCustomer): void {
  const res = http.get(
    `${API_URL}/login/${encodeURIComponent(customer.username)}/${encodeURIComponent(customer.password)}`,
    // The tag name is part of the per-request threshold keys in every profile (lib/data.ts)
    { headers: JSON_HEADERS, tags: { name: REQUEST_NAMES.login } },
  );

  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: numeric id': (r) => r.status === 200 && typeof r.json('id') === 'number',
  });
}
