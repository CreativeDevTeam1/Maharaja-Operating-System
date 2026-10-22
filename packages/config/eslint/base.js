import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

/**
 * Shared base ESLint flat config for the Maharaja monorepo.
 * Targets TS + TSX, browser + node globals, recommended TS rules.
 *
 * Consumers compose this with framework-specific configs (e.g. ./next.js).
 */
export const baseConfig = [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/dist/**",
      "**/storybook-static/**",
      "**/*.tsbuildinfo",
      // Saved Playwright traces: bundled third-party JS we never wrote. Linting it
      // buried the real errors under thousands of vendor ones.
      "**/manual-uat-results/**",
      "**/test-results/**",
      "**/playwright-report/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      // Skipping `consistent-type-imports` here — it requires parserServices
      // that the Next.js parser does not expose. Apps can opt back in by
      // configuring `parserOptions.project` themselves.
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],
      "prefer-const": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }],
    },
  },
  {
    // CLI demo/verification scripts report to the terminal; printing is their job.
    files: ["**/scripts/**"],
    rules: { "no-console": "off" },
  },
];

export default baseConfig;
