# Application map (ParaBank UI)

Pages of the local app (`http://localhost:8080/parabank`). Titles and texts are from page objects in
`src/pages/` and `src/common/data/testData.ts`; more UI notes in
[docs/parabank-api.md, section 9](../../docs/parabank-api.md#9-ui-pages-used-by-the-tests).
"URL not verified" means the address was not checked against the running app.

## Covered by tests

### Home with login (`URLS.app`) — `MainPage` (before login)

- Title `ParaBank | Welcome | Online Banking`.
- Header links: About Us, Services, Products, Locations, Admin Page.
- Customer Login: heading "Customer Login", Username and Password inputs (labels not linked, located by
  `#loginPanel input[name=...]`), button "Log In", links "Register" (`register.htm`) and
  "Forgot login info?" (`lookup.htm`). On the first visit links get `;jsessionid=...`.
- Page object `src/pages/mainPage.ts`. Specs: `e2e/login.spec.ts`, start of every E2E test.

### Login error (`login.htm`) — `MainPage` (before login)

- Title `ParaBank | Error`, heading "Error!", message in `#rightPanel p.error`:
  - empty username or password: "Please enter a username and password."
  - wrong credentials: "The username and password could not be verified."
- Page object `src/pages/mainPage.ts`. Specs: `e2e/login.spec.ts`.

### Left panel of a logged-in customer — `AccountServicesPanel`

- "Welcome <First> <Last>", heading "Account Services", links: Open New Account, Accounts Overview,
  Transfer Funds, Bill Pay, Find Transactions, Update Contact Info, Request Loan, Log Out.
- On every page after login. The welcome text keeps the old name after a profile update until the next login.
- Page object `src/pages/accountServicesPanel.ts` (fixture `accountServicesPanel`). Specs: `e2e/login.spec.ts`,
  `e2e/register.spec.ts`, `e2e/customerProfile.spec.ts`.

### Register (`register.htm`) — `RegisterPage`

- Title `ParaBank | Register for Free Online Account Access`, heading "Signing up is easy!".
- Fields (located by id): First Name, Last Name, Address, City, State, Zip Code, Phone #, SSN, Username,
  Password, Confirm; button "Register". Phone # is optional.
- Errors: one `span.error` per field, e.g. "First name is required.", "Social Security Number is required.",
  "Password confirmation is required.", "Passwords did not match.", "This username already exists."
  (full list: `REGISTER_ERRORS`). Entered values are kept after a failed submit.
- Success: title `ParaBank | Customer Created`, heading "Welcome <username>",
  "Your account was created successfully. You are now logged in."
- Specs: `e2e/register.spec.ts`.

### Accounts Overview (URL not verified) — `AccountsOverviewPage`

- Title `ParaBank | Accounts Overview`, heading "Accounts Overview", table `#accountTable`: account rows
  (link to the account activity) and a "Total" row. A new customer has one account with `$515.50`.
- Opens after login. Specs: `e2e/login.spec.ts`, `e2e/register.spec.ts`, `e2e/customerProfile.spec.ts`.

### Update Contact Info (`updateprofile.htm`) — `UpdateProfilePage`

- Title `ParaBank | Update Profile` (also after success), heading "Update Profile".
- Fields (by id): First Name, Last Name, Address, City, State, Zip Code, Phone #; button "Update Profile".
  Prefilled by a request after load: wait for `expectFormValues` before changing fields.
- Errors are client-side, e.g. "First name is required." (`UPDATE_PROFILE_ERRORS`); empty Phone # is accepted.
- Success: heading "Profile Updated", "Your updated address and phone number have been added to the system."
- Specs: `e2e/customerProfile.spec.ts`.

## Not covered by tests

| Page                                    | URL              | Notes                                                                                                                                                                                            |
| --------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Customer Lookup                         | `lookup.htm`     | Explored (doc section 9): 7 fields, "Find My Login Info"; unknown data → "The customer information provided could not be found."                                                                 |
| Open New Account                        | URL not verified | Left panel. Account types CHECKING, SAVINGS; moves `100.00` from the source account                                                                                                              |
| Transfer Funds                          | URL not verified | Left panel                                                                                                                                                                                       |
| Bill Pay                                | URL not verified | Left panel                                                                                                                                                                                       |
| Find Transactions                       | URL not verified | Left panel                                                                                                                                                                                       |
| Request Loan                            | URL not verified | Left panel                                                                                                                                                                                       |
| Account activity                        | URL not verified | Link of an account row in Accounts Overview                                                                                                                                                      |
| About Us, Services, Products, Locations | URL not verified | Header links                                                                                                                                                                                     |
| Admin Page                              | `admin.htm`      | **Forbidden**: changes the app for everyone; the `guard-browser.sh` hook blocks navigation to `admin.htm` (browser_navigate/browser_tabs); do not click the Admin Page link in the header either |
