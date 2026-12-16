import js from "@eslint/js";
import globals from "globals";
export default [
  {
    ignores: [
      "dist/**",
      "coverage/**",
      "reports/**",
      "test-results/**",
      "playwright-report/**",
      ".stryker-tmp/**",
      ".lighthouseci/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["src/**/*.js", "web/**/*.js"],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: [
      "src/index.js",
      "src/actions.js",
      "scripts/**/*.js",
      "test/**/*.js",
      "*.js",
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["test/e2e/**/*.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    rules: {
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
];
