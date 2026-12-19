import { Locator, Page } from '@playwright/test';

// Left panel of a logged-in customer: "Welcome <First> <Last>" and the Account Services menu.
// It is on every page after login, so it is one shared component; tests get it as the fixture
// accountServicesPanel (CLAUDE.md, Page objects)
export class AccountServicesPanel {
  readonly page: Page;
  readonly customerWelcome: Locator;
  readonly accountServicesHeading: Locator;
  readonly accountServicesLinks: Locator;
  readonly openNewAccountLink: Locator;
  readonly accountsOverviewLink: Locator;
  readonly updateContactInfoLink: Locator;
  readonly logOutLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.customerWelcome = page.locator('#leftPanel').getByText(/^Welcome /);
    this.accountServicesHeading = page.getByRole('heading', {
      name: 'Account Services',
      exact: true,
    });
    this.accountServicesLinks = page.locator('#leftPanel').getByRole('link');
    this.openNewAccountLink = page.getByRole('link', { name: 'Open New Account', exact: true });
    this.accountsOverviewLink = page.getByRole('link', { name: 'Accounts Overview', exact: true });
    this.updateContactInfoLink = page.getByRole('link', {
      name: 'Update Contact Info',
      exact: true,
    });
    this.logOutLink = page.getByRole('link', { name: 'Log Out', exact: true });
  }

  async openAccountsOverview() {
    await this.accountsOverviewLink.click();
  }

  async openNewAccount() {
    await this.openNewAccountLink.click();
  }

  async openUpdateContactInfo() {
    await this.updateContactInfoLink.click();
  }

  async logout() {
    await this.logOutLink.click();
  }
}
