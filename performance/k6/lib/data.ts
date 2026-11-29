// Static fields of the customers registered by the performance scripts; only the username is
// unique per customer (built in customer.ts). Never the demo customer john.
export const CUSTOMER_FIELDS = {
  firstName: 'Perf',
  lastName: 'Customer',
  street: '1 Load St',
  city: 'Austin',
  state: 'TX',
  zipCode: '73301',
  phoneNumber: '5551234567',
  ssn: '123-45-6789',
  password: 'PerfPass123',
};

export const USERNAME_PREFIX = 'perf_';

// Text of the page that answers a successful registration (docs/parabank-api.md, section 5)
export const REGISTER_SUCCESS_TEXT = 'Customer Created';

// Think time after each iteration, in seconds. It also keeps a smoke run long enough for the web
// dashboard: k6 skips the HTML report when the run gives fewer than 2 snapshots.
export const THINK_TIME_S = 1;

// Request names, set as the `name` tag of each request. They have no braces because they are part
// of the per-request threshold keys in every profile (http_req_duration{name:...}).
export const REQUEST_NAMES = {
  registerForm: 'GET /register.htm',
  registerSubmit: 'POST /register.htm',
  login: 'GET /login/:user/:pass',
} as const;
