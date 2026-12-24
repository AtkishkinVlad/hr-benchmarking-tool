import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import vitest from '@vitest/eslint-plugin'
import playwright from 'eslint-plugin-playwright'
import storybook from 'eslint-plugin-storybook'
import unicorn from 'eslint-plugin-unicorn'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'storybook-static', 'coverage', 'public/mockServiceWorker.js']),
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { unicorn },
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'all'],
      'no-console': ['warn', { allow: ['error', 'warn'] }],
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
      'object-shorthand': 'error',
      'prefer-template': 'error',
      'no-implicit-coercion': 'error',
      'no-multi-spaces': 'error',
      'no-unused-expressions': 'error',
      // `eslint-plugin-unicorn` (recommended) как warn на время миграции; исключения — осознанные (design D2)
      ...unicorn.configs.recommended.rules,
      'unicorn/filename-case': 'off',
      'unicorn/no-null': 'off', // проект легитимно использует null (RTK, axios, типы `| null`)
      'unicorn/prevent-abbreviations': 'off', // ломает публичные имена (e, err, args)
      'unicorn/no-array-callback-reference': 'off', // ложные срабатывания на RTK-селекторы
      'unicorn/name-replacements': 'off', // переименование публичного API (AskFn, AxiosBaseQueryArgs, env) — чурн без пользы
      'unicorn/consistent-boolean-name': 'off', // false positives на селекторах (selectSending) и константах (HAS_TZ)
      'unicorn/no-top-level-assignment-in-function': 'off', // легитимные счётчики/флаги состояния моков (messageSeq, seeded)
      'unicorn/prefer-await': 'off', // RTK-идиома .unwrap().then(...): 20+ переписываний с риском регрессий без выигрыша
      // `_`-префикс и rest-destructuring (`const { a: _a, ...rest }`) — осознанные паттерны исключения
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  // Unit-тесты Vitest: моки вида `as unknown as` конфликтуют с type-aware правилами
  {
    files: ['**/*.test.{ts,tsx}'],
    plugins: { vitest },
    extends: [vitest.configs.recommended],
    rules: {
      'vitest/no-alias-methods': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/unbound-method': 'off',
      // expect внутри vi.waitFor — легитимный паттерн ожидания состояния
      'vitest/no-standalone-expect': 'off',
    },
  },
  // E2E-тесты Playwright: type-aware отключён — Playwright транспилирует тесты самостоятельно
  {
    files: ['e2e/**/*.{ts,tsx}'],
    extends: [playwright.configs['flat/recommended'], tseslint.configs.disableTypeChecked],
    rules: {
      'playwright/no-networkidle': 'off', // networkidle осознанно используется в mock-режиме
      'playwright/no-raw-locators': 'off', // Page Objects уже построены на role/testid
      // `use` — fixture-колбэк Playwright, не React-хук
      'react-hooks/rules-of-hooks': 'off',
      // Playwright Locator.innerHTML() — легитимный API, не DOM innerHTML
      'unicorn/prefer-dom-node-html-methods': 'off',
    },
  },
  // Stories Storybook
  {
    files: ['**/*.stories.{ts,tsx}', '**/*.story.{ts,tsx}'],
    plugins: { storybook },
    extends: [...storybook.configs['flat/recommended']],
    rules: {
      // в stories допустимы небольшие локальные хелперы и пропсы с !
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
])
