import { check } from 'k6';
import http from 'k6/http';
import { BASE_URL } from './config.ts';
import { CUSTOMER_FIELDS, REGISTER_SUCCESS_TEXT, REQUEST_NAMES, USERNAME_PREFIX } from './data.ts';

export interface PerfCustomer {
  username: string;
  password: string;
}

// Registers a new customer through the register.htm form (ParaBank has no REST method for it).
// The GET creates the session the POST needs; both run in one VU, so its cookie jar keeps
// JSESSIONID. Called only from setup(): a failed registration (also the known server flake) throws,
// so the run stops before any iteration starts. No retries.
export function registerCustomer(): PerfCustomer {
  const username = `${USERNAME_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const { password } = CUSTOMER_FIELDS;
  const url = `${BASE_URL}/register.htm`;

  http.get(url, { tags: { name: REQUEST_NAMES.registerForm } });
  const res = http.post(
    url,
    {
      'customer.firstName': CUSTOMER_FIELDS.firstName,
      'customer.lastName': CUSTOMER_FIELDS.lastName,
      'customer.address.street': CUSTOMER_FIELDS.street,
      'customer.address.city': CUSTOMER_FIELDS.city,
      'customer.address.state': CUSTOMER_FIELDS.state,
      'customer.address.zipCode': CUSTOMER_FIELDS.zipCode,
      'customer.phoneNumber': CUSTOMER_FIELDS.phoneNumber,
      'customer.ssn': CUSTOMER_FIELDS.ssn,
      'customer.username': username,
      'customer.password': password,
      repeatedPassword: password,
    },
    { tags: { name: REQUEST_NAMES.registerSubmit } },
  );

  const created = check(res, {
    'register: customer created': (r) =>
      typeof r.body === 'string' && r.body.includes(REGISTER_SUCCESS_TEXT),
  });
  if (!created) {
    throw new Error(`registration failed: status ${res.status}`);
  }

  return { username, password };
}
