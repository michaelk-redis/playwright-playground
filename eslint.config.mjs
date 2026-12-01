import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';
import prettierPlugin from 'eslint-plugin-prettier';

export default defineConfig(
  {
    ignores: [
      'node_modules/',
      'dist/',
      'playwright-report/',
      'test-results/',
      'blob-report/',
      'playwright/.cache/',
      'platform-home-assignment/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  { files: ['**/*.mjs'], extends: [tseslint.configs.disableTypeChecked] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [playwright.configs['flat/recommended']],
    plugins: { prettier: prettierPlugin },
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-inferrable-types': 'error',
      '@typescript-eslint/no-empty-function': 'error',
      'no-console': 'error',
      'prettier/prettier': 'error',
      'playwright/expect-expect': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-nth-methods': 'warn',
      'playwright/no-page-pause': 'error',
      'playwright/no-raw-locators': 'warn',
      'playwright/no-skipped-test': 'off',
      'playwright/no-useless-await': 'error',
      'playwright/no-useless-not': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/prefer-lowercase-title': ['warn', { ignore: ['test.describe'] }],
      'playwright/prefer-to-be': 'error',
      'playwright/prefer-to-have-length': 'error',
      'playwright/require-top-level-describe': 'error',
    },
  },
  {
    // Specs take test/expect from the fixtures entry; type-only imports are fine.
    files: ['tests/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              message: 'Import test and expect from @fixtures/index so every fixture is available.',
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  prettier,
);
