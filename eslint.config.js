import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";
import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import globals from "globals";

export default tseslint.config(
  { ignores: ["coverage/**", "dist/**", "node_modules/**"] },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  sonarjs.configs.recommended,
  unicorn.configs.recommended,
  {
    plugins: { "eslint-comments": eslintComments },
    rules: { "eslint-comments/require-description": "error" },
  },
  {
    files: ["**/*.{ts,mts,cts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: { complexity: ["error", 7] },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  {
    files: ["src/core/**/*.ts", "src/game/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name='Math']:not([property.name=/^(abs|floor|round|min|max|sqrt|PI)$/])",
          message: "Simulation maths must be engine-independent.",
        },
        {
          selector:
            "BinaryExpression[operator='**'], AssignmentExpression[operator='**=']",
          message: "Simulation powers must use deterministic arithmetic.",
        },
        {
          selector: "Identifier[name='Date']",
          message: "Record time outside the simulation.",
        },
        {
          selector:
            "MemberExpression[object.name='performance'][property.name='now']",
          message: "Record time outside the simulation.",
        },
      ],
    },
  },
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
    rules: { complexity: ["error", 7] },
  },
);
