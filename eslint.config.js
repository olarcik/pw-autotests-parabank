const { defineConfig } = require('eslint/config');
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const playwright = require('eslint-plugin-playwright');
const prettier = require('eslint-config-prettier/flat');

// CLAUDE.md rules turned into lint errors. In flat config a later block replaces (does not merge)
// the options of a rule for the same files, so the spec block repeats the general restrictions.
const noParentImports = {
  regex: '^\\.\\./',
  message:
    'CLAUDE.md "Code style": imports from another folder use the @src/* alias, no "../" paths.',
};
const noWaitForTimeout = {
  selector: "CallExpression[callee.property.name='waitForTimeout']",
  message: 'CLAUDE.md "Tests": use web-first assertions; no waitForTimeout or hard sleeps.',
};
const noNewPageOrService = {
  selector: 'NewExpression[callee.name=/(Page|Service)$/]',
  message:
    'CLAUDE.md "Tests": use page-object and service fixtures instead of new XPage(page) or new XService(api) inside tests.',
};
const testFromBaseTest = {
  name: '@playwright/test',
  importNames: ['test', 'expect'],
  message:
    'CLAUDE.md "Tests": import test and expect from @src/tests/baseTest, not from @playwright/test.',
};

module.exports = defineConfig(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'storageStates/', 'files/'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    languageOptions: {
      parserOptions: { project: './tsconfig.eslint.json', tsconfigRootDir: __dirname },
    },
    rules: {
      // A missed `await` lets a Playwright action or check run unawaited and the test pass falsely
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    // k6 scripts have their own tsconfig (k6 types, .ts import paths); no Playwright rules
    files: ['performance/**/*.ts'],
    languageOptions: {
      parserOptions: { project: './performance/k6/tsconfig.json', tsconfigRootDir: __dirname },
    },
  },
  {
    files: ['eslint.config.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { require: 'readonly', module: 'writable', __dirname: 'readonly' },
    },
  },
  {
    files: ['src/tests/**/*.ts', 'src/fixtures/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
  },
  {
    // k6 scripts in performance/ are excluded: they have no alias and need relative .ts imports
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noParentImports] }],
      'no-restricted-syntax': ['error', noWaitForTimeout],
    },
  },
  {
    files: ['src/tests/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [testFromBaseTest], patterns: [noParentImports] },
      ],
      'no-restricted-syntax': ['error', noWaitForTimeout, noNewPageOrService],
    },
  },
  // Last, so it turns off every rule above that conflicts with Prettier formatting.
  prettier,
);
