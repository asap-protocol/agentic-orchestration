import js from "@eslint/js"
import ts from "typescript-eslint"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTypescript from "eslint-config-next/typescript"

export default [
  js.configs.recommended,
  ...ts.configs.recommended,
  ...nextVitals,
  ...nextTypescript,
  {
    // react-hooks plugin already registered by eslint-config-next — do not redeclare under pnpm.
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "@next/next/no-html-link-for-pages": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["src/components/**/*.tsx", "src/app/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "warn",
        {
          selector:
            "JSXAttribute[name.name='className'] Literal[value=/\\b(text|bg|border)-(zinc|indigo|violet|gray)-/]",
          message: "Use a token, for example bg-muted or text-primary-text. See DESIGN.md.",
        },
      ],
    },
  },
]
