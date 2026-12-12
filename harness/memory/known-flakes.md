# Known flakes

False failures caused by the ParaBank server, not by the tests. Source: "Known issues" in
[`CLAUDE.md`](../../CLAUDE.md); the registration numbers also in
[docs/parabank-api.md, section 8](../../docs/parabank-api.md#8-known-issues).

| Symptom                                                                                                     | Where                                  | Notes                                                                        |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------- |
| Registration answers "This username already exists." for a new unique username; no customer created         | E2E and API registration               | ~0.3–1.3% of registrations, up to ~1 in 10 under heavy parallel load         |
| Form answers "Customer Created", then `GET /login/...` gives `400 Invalid username and/or password`         | API registration, `registeredCustomer` | Same bug one step later; server logs `Username … already exists in database` |
| Valid form login rejected: `ParaBank \| Error`, "The username and password could not be verified."          | E2E login                              | Two logins within milliseconds; server state shared between requests         |
| Wrong password accepted, Accounts Overview opens (seen once)                                                | E2E login                              | Same shared state                                                            |
| Update Contact Info prefilled with another customer's data (seen once, Firefox)                             | E2E customer profile                   | Caught by waiting for `expectFormValues`                                     |
| REST `500` error page with title `ParaBank \| Accounts Overview` instead of `ParaBank \| Error` (seen once) | API                                    | Status and error text were right                                             |

## Rule

- They are absorbed by `retries` in `playwright.config.ts` (1 locally, 2 on CI). Nothing else.
- No loops, re-submits or retries in tests, services or fixtures. No `workers: 1`.
- No defects, no alerts. A test that fails once with one of these symptoms and passes on retry is reported
  in one line as "known server flake".
- Investigate only when a test fails on **every** attempt or the symptom is different from the table.

Real app bugs (amounts with three decimals break an account, `500` on a missing update parameter, etc.)
are not flakes: see [docs/parabank-api.md, section 8](../../docs/parabank-api.md#8-known-issues).
