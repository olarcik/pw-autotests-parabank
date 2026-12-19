import { test, expect, qase } from '@src/tests/baseTest';
import { EMPTY_LOGIN_FIELDS, generateCustomer } from '@src/common/domains/customer/data';
import { ACCOUNT_SERVICES, LINK_HREFS, LOGIN_ERRORS, PAGE_TITLES } from '@src/common/data/testData';

test.describe('Login', () => {
  test.beforeEach(async ({ mainPage }) => {
    await mainPage.open();
  });

  test('Login form is displayed on Home page', async ({ mainPage }) => {
    qase.id(15);
    qase.fields({ severity: 'minor', priority: 'low', layer: 'e2e' });

    await test.step('Check the login form', async () => {
      await expect(mainPage.loginHeading).toBeVisible();
      for (const input of [mainPage.loginUsernameInput, mainPage.loginPasswordInput]) {
        await expect(input).toBeVisible();
        await expect(input).toBeEditable();
      }
      await expect(mainPage.loginButton).toBeVisible();
      await expect(mainPage.loginButton).toBeEnabled();
    });

    await test.step('Check the links "Register" and "Forgot login info?"', async () => {
      await expect(mainPage.registerLink).toBeVisible();
      await expect(mainPage.registerLink).toHaveAttribute('href', LINK_HREFS.register);
      await expect(mainPage.forgotLoginInfoLink).toBeVisible();
      await expect(mainPage.forgotLoginInfoLink).toHaveAttribute(
        'href',
        LINK_HREFS.forgotLoginInfo,
      );
    });
  });

  test('Password field masks input', async ({ mainPage }) => {
    qase.id(16);
    qase.fields({ severity: 'minor', priority: 'low', layer: 'e2e' });
    const customer = generateCustomer();

    await test.step('Type any text into Password', async () => {
      await mainPage.loginPasswordInput.fill(customer.password);
      await expect(mainPage.loginPasswordInput).toHaveAttribute('type', 'password');
    });

    await test.step('Type any text into Username', async () => {
      await mainPage.loginUsernameInput.fill(customer.username);
      await expect(mainPage.loginUsernameInput).toHaveAttribute('type', 'text');
      await expect(mainPage.loginUsernameInput).toHaveValue(customer.username);
    });
  });

  test('Successful login with valid credentials', async ({
    page,
    mainPage,
    accountServicesPanel,
    accountsOverviewPage,
    registeredCustomer,
  }) => {
    qase.id(17);
    qase.fields({ severity: 'critical', priority: 'high', layer: 'e2e' });
    const customer = registeredCustomer.data;

    await test.step('Log in with the username and password of a registered customer', async () => {
      await mainPage.login(customer);
      await expect(page).toHaveTitle(PAGE_TITLES.accountsOverview);
      await expect(accountsOverviewPage.accountsOverviewHeading).toBeVisible();
    });

    await test.step('Check the left panel', async () => {
      await expect(accountServicesPanel.customerWelcome).toHaveText(
        `Welcome ${customer.firstName} ${customer.lastName}`,
      );
      await expect(accountServicesPanel.accountServicesHeading).toBeVisible();
      await expect(accountServicesPanel.accountServicesLinks).toHaveText(ACCOUNT_SERVICES);
      await expect(mainPage.loginHeading).toBeHidden();
      await expect(mainPage.loginUsernameInput).toBeHidden();
    });
  });

  test('Enter key submits the login form', async ({
    page,
    mainPage,
    accountServicesPanel,
    accountsOverviewPage,
    registeredCustomer,
  }) => {
    qase.id(18);
    qase.fields({ severity: 'minor', priority: 'low', layer: 'e2e' });
    const customer = registeredCustomer.data;

    await test.step('Fill in the username and password of a registered customer', async () => {
      await mainPage.fillLoginForm(customer);
      await expect(mainPage.loginUsernameInput).toHaveValue(customer.username);
      await expect(mainPage.loginPasswordInput).toHaveValue(customer.password);
    });

    await test.step('Press Enter in the Password field', async () => {
      await mainPage.submitLoginByEnter();
      await expect(page).toHaveTitle(PAGE_TITLES.accountsOverview);
      await expect(accountsOverviewPage.accountsOverviewHeading).toBeVisible();
      await expect(accountServicesPanel.customerWelcome).toHaveText(
        `Welcome ${customer.firstName} ${customer.lastName}`,
      );
    });
  });

  // One test per combination of empty fields; the server rejects the form before looking up the user
  for (const { name, customer } of EMPTY_LOGIN_FIELDS) {
    test(`Empty fields show error: ${name}`, async ({ page, mainPage }) => {
      qase.id(19);
      qase.fields({ severity: 'major', priority: 'high', layer: 'e2e' });
      // The results of this case differ in Qase by this parameter
      qase.parameters({ Fields: name });

      await test.step(`Leave fields empty (${name}) and click "Log In"`, async () => {
        await mainPage.login(customer());
        await expect(page).toHaveTitle(PAGE_TITLES.error);
        await expect(mainPage.errorHeading).toBeVisible();
        await expect(mainPage.errorMessage).toHaveText(LOGIN_ERRORS.empty);
        await expect(mainPage.loginHeading).toBeVisible();
        await expect(mainPage.loginButton).toBeVisible();
      });
    });
  }

  test('Wrong password shows error', async ({
    page,
    mainPage,
    accountServicesPanel,
    registeredCustomer,
  }) => {
    qase.id(20);
    qase.fields({ severity: 'major', priority: 'high', layer: 'e2e' });
    const customer = { ...registeredCustomer.data, password: generateCustomer().password };

    await test.step('Log in with a registered username and a wrong password', async () => {
      await mainPage.login(customer);
      await expect(page).toHaveTitle(PAGE_TITLES.error);
      await expect(mainPage.errorHeading).toBeVisible();
      await expect(mainPage.errorMessage).toHaveText(LOGIN_ERRORS.invalid);
    });

    await test.step('Check that the customer is not logged in', async () => {
      await expect(mainPage.loginHeading).toBeVisible();
      await expect(mainPage.loginButton).toBeVisible();
      await expect(accountServicesPanel.customerWelcome).toBeHidden();
    });
  });
});
