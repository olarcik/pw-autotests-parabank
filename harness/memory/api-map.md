# API map

REST base: `${BASE_URL}/services/bank`; always send `Accept: application/json`. Real behaviour, error
bodies and data models: [`docs/parabank-api.md`](../../docs/parabank-api.md) (endpoint map in section 4,
known issues in section 8).

Status: **covered** — has a spec in `src/tests/api/`; **in code** — path or service method exists, no spec
yet; **no** — not covered; **never** — forbidden
([section 7](../../docs/parabank-api.md#7-dangerous-methods)).

## Registration (form, not REST)

| Method   | Path                       | Params                                       | Result                                                  | Status                      |
| -------- | -------------------------- | -------------------------------------------- | ------------------------------------------------------- | --------------------------- |
| GET+POST | `${BASE_URL}/register.htm` | form fields `customer.*`, `repeatedPassword` | `200 text/html`: "Customer Created" or `*.errors` spans | covered: `register.spec.ts` |

## REST

| Method | Path                                                                     | Params                                                          | Result                                       | Status                             |
| ------ | ------------------------------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------------- | ---------------------------------- |
| GET    | `/login/{username}/{password}`                                           | path                                                            | `Customer`; `400` text if invalid            | covered: `login.spec.ts`           |
| GET    | `/customers/{customerId}`                                                | path                                                            | `Customer`                                   | covered: `customerProfile.spec.ts` |
| POST   | `/customers/update/{customerId}`                                         | query: 10 fields, all required                                  | text "Successfully updated customer profile" | covered: `customerProfile.spec.ts` |
| GET    | `/customers/{customerId}/accounts`                                       | path                                                            | `Account[]`                                  | covered: `register.spec.ts`        |
| GET    | `/accounts/{accountId}`                                                  | path                                                            | `Account`                                    | in code (`getAccount`)             |
| GET    | `/accounts/{accountId}/transactions`                                     | path                                                            | `Transaction[]`                              | in code (`endpoints`)              |
| GET    | `/transactions/{transactionId}`                                          | path                                                            | `Transaction`                                | in code (`endpoints`)              |
| GET    | `/accounts/{accountId}/transactions/onDate/{onDate}`                     | date `MM-dd-yyyy`                                               | `Transaction[]`                              | no                                 |
| GET    | `/accounts/{accountId}/transactions/fromDate/{fromDate}/toDate/{toDate}` | dates `MM-dd-yyyy`                                              | `Transaction[]`                              | no                                 |
| GET    | `/accounts/{accountId}/transactions/month/{month}/type/{type}`           | month name, type `All`/`Credit`/`Debit`                         | `Transaction[]`                              | no                                 |
| GET    | `/accounts/{accountId}/transactions/amount/{amount}`                     | path                                                            | `Transaction[]`                              | no                                 |
| POST   | `/createAccount`                                                         | query: `customerId`, `newAccountType` (0/1/2), `fromAccountId`  | `Account`                                    | no                                 |
| POST   | `/transfer`                                                              | query: `fromAccountId`, `toAccountId`, `amount`                 | text                                         | no                                 |
| POST   | `/deposit`                                                               | query: `accountId`, `amount`                                    | text                                         | no                                 |
| POST   | `/withdraw`                                                              | query: `accountId`, `amount`                                    | text                                         | no                                 |
| POST   | `/billpay`                                                               | query: `accountId`, `amount`; body `Payee`                      | `BillPayResult`                              | no                                 |
| POST   | `/requestLoan`                                                           | query: `customerId`, `amount`, `downPayment`, `fromAccountId`   | `LoanResponse`                               | no                                 |
| GET    | `/customers/{customerId}/positions`                                      | path                                                            | `Position[]`                                 | no                                 |
| POST   | `/customers/{customerId}/buyPosition`                                    | query: `accountId`, `name`, `symbol`, `shares`, `pricePerShare` | `Position[]`                                 | no                                 |
| POST   | `/customers/{customerId}/sellPosition`                                   | query: `accountId`, `positionId`, `shares`, `pricePerShare`     | `Position[]`                                 | no                                 |
| GET    | `/positions/{positionId}`                                                | path                                                            | `Position`                                   | no                                 |
| GET    | `/positions/{positionId}/{startDate}/{endDate}`                          | path                                                            | `HistoryPoint[]`                             | no                                 |
| POST   | `/cleanDB`                                                               | —                                                               | deletes all data                             | **never**                          |
| POST   | `/initializeDB`                                                          | —                                                               | resets the DB                                | **never**                          |
| POST   | `/setParameter/{name}/{value}`                                           | path                                                            | changes global settings                      | **never**                          |
| POST   | `/startupJmsListener`                                                    | —                                                               | starts JMS listener                          | **never**                          |
| POST   | `/shutdownJmsListener`                                                   | —                                                               | stops JMS listener                           | **never**                          |

Mutating calls only on the test's own customer and its ids; amounts with two decimals at most.
