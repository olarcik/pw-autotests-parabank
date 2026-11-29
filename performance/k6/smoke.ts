import type { Options } from 'k6/options';
import { REQUEST_NAMES } from './lib/data.ts';

export { setup, default } from './scenarios/main.ts';

// Smoke: one VU, one iteration. Checks that the scripts and the app work, not how fast they are.
// The p(95) limit is loose because the smoke also runs on CI, against a cold ParaBank on a shared
// runner; any failed request or check still fails the run.
const MAX_FAILED_RATE = 0.01;
const CHECKS_RATE = 1;
const MAX_P95_MS = 3000;

export const options: Options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    http_req_failed: [`rate<${MAX_FAILED_RATE}`],
    http_req_duration: [`p(95)<${MAX_P95_MS}`],
    // Per-request thresholds also make the summary show p(95) per request name
    [`http_req_duration{name:${REQUEST_NAMES.registerForm}}`]: [`p(95)<${MAX_P95_MS}`],
    [`http_req_duration{name:${REQUEST_NAMES.registerSubmit}}`]: [`p(95)<${MAX_P95_MS}`],
    [`http_req_duration{name:${REQUEST_NAMES.login}}`]: [`p(95)<${MAX_P95_MS}`],
    checks: [`rate==${CHECKS_RATE}`],
  },
};
