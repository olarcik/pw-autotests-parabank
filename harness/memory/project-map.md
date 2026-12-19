# Project map

What is in `src/` today and where new things go. Rules: "Project structure" and "Conventions" in
[`CLAUDE.md`](../../CLAUDE.md).

## `src/`

```
src/
├── common/
│   ├── api/
│   │   ├── requestHandler.ts   # RequestHandler: path() (REST, JSON) and url() (full URL), GET/POST, report steps
│   │   ├── exchangeLog.ts      # exchange log, masking of secrets, files attached to failed tests
│   │   └── endpoints.ts        # login, customer, updateCustomer, customerAccounts, account,
│   │                           # accountTransactions, transaction, register (register.htm URL)
│   ├── data/
│   │   ├── setup.ts            # ENV, BASE_URL, URLS.app / URLS.api (loads .env and env/<ENV>.env)
│   │   └── testData.ts         # PAGE_TITLES, PAGE_URLS, LINK_HREFS, REGISTER_ERRORS, LOGIN_ERRORS,
│   │                           # ACCOUNT_SERVICES, NEW_CUSTOMER_*, CUSTOMER_ERRORS, UPDATE_PROFILE_ERRORS ...
│   ├── domains/
│   │   ├── customer/           # interfaces.ts (Customer, CustomerResponse, row types),
│   │   │                       # schemas.ts (CustomerResponseSchema), data.ts (generateCustomer, rows)
│   │   └── account/            # interfaces.ts (AccountResponse), schemas.ts (AccountResponseSchema)
│   ├── utils/matchers.ts       # toMatchSchema (Zod)
│   ├── interfaces/             # types shared by several domains (empty)
│   └── integrations/           # placeholder (empty)
├── services/
│   ├── customerService.ts      # openRegisterForm, submitRegisterForm, registerCustomer, login,
│   │                           # getCustomer, updateCustomer
│   └── accountService.ts       # getAccounts, getAccount
├── pages/
│   ├── mainPage.ts             # header, login form, login error (before login)
│   ├── accountServicesPanel.ts # left panel after login: welcome, Account Services links, Log Out
│   ├── registerPage.ts         # Register form, validation, success
│   ├── accountsOverviewPage.ts # Accounts Overview table
│   └── updateProfilePage.ts    # Update Contact Info form
├── fixtures/
│   ├── base.ts                 # pagesMap, servicesMap -> fixtures; exports test
│   ├── apiFixture.ts           # api: RequestHandler on `request`
│   └── customerFixtures.ts     # registeredCustomer: { data, response }
└── tests/
    ├── baseTest.ts             # only entry for specs: test, expect (+ toMatchSchema), qase
    ├── api/                    # register, login, customerProfile (project `api`)
    └── e2e/                    # register, login, customerProfile (chromium, firefox, webkit)
```

## Where new things go

| New thing                       | File                                                                                                   | Also                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| REST path                       | `src/common/api/endpoints.ts`                                                                          | Check it is not forbidden (operations.md)          |
| Service (one ParaBank resource) | `src/services/<resource>Service.ts`, class `<Resource>Service`                                         | Add to `servicesMap` in `src/fixtures/base.ts`     |
| Page object                     | `src/pages/<feature>Page.ts`, class `<Feature>Page`; shared part `<name>Panel.ts`, class `<Name>Panel` | Add to `pagesMap` in `src/fixtures/base.ts`        |
| Response schema                 | `src/common/domains/<domain>/schemas.ts` (`<Name>ResponseSchema`)                                      | Type in `interfaces.ts` via `z.infer`              |
| Domain type, row type           | `src/common/domains/<domain>/interfaces.ts`                                                            |                                                    |
| Generated data, parameter rows  | `src/common/domains/<domain>/data.ts`                                                                  |                                                    |
| Static texts, titles, URLs      | `src/common/data/testData.ts`                                                                          | Grouped and commented                              |
| Fixture with logic              | `src/fixtures/<group>Fixtures.ts`                                                                      | Connect in `base.ts`, type in `ApiFixtures`        |
| API spec                        | `src/tests/api/<feature>.spec.ts`                                                                      | Service fixtures only                              |
| E2E spec                        | `src/tests/e2e/<feature>.spec.ts`                                                                      | Page-object fixtures, start with `mainPage.open()` |
| Env variable                    | every `env/<ENV>.env` or `.env.example`, then `setup.ts`                                               | Compose and CI if Docker tests need it             |
