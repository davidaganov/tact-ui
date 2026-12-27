import js from "@eslint/js"
import configPrettier from "eslint-config-prettier"
import pluginPrettier from "eslint-plugin-prettier"
import pluginVue from "eslint-plugin-vue"
import pluginVueA11y from "eslint-plugin-vuejs-accessibility"
import globals from "globals"
import tseslint from "typescript-eslint"

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/coverage/**",
      "**/node_modules/**",
      "examples/**",
      "test-results/**",
      "playwright-report/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs["flat/recommended"],
  {
    files: ["src/**/*.vue"],
    plugins: {
      "vuejs-accessibility": pluginVueA11y
    },
    rules: {
      ...pluginVueA11y.configs["flat/recommended"][1].rules,
      // Wrapper components delegate focus, labels, and keyboard handlers to Reka UI primitives
      "vuejs-accessibility/label-has-for": "warn",
      "vuejs-accessibility/no-static-element-interactions": "warn",
      "vuejs-accessibility/click-events-have-key-events": "warn",
      "vuejs-accessibility/interactive-supports-focus": "warn",
      "vuejs-accessibility/role-has-required-aria-props": "warn",
      "vuejs-accessibility/mouse-events-have-key-events": "warn"
    }
  },
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      },
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: [".vue"]
      }
    },
    plugins: {
      prettier: pluginPrettier
    },
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/no-multiple-template-root": "off",
      "vue/valid-v-slot": ["error", { allowModifiers: true }],
      "vue/component-name-in-template-casing": ["error", "kebab-case"],
      "vue/attributes-order": "off",
      "vue/no-v-html": "off",
      "vue/block-order": [
        "error",
        {
          order: ["script", "template", "style"]
        }
      ],
      "prettier/prettier": ["error", { endOfLine: "auto" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", ignoreRestSiblings: true }
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }]
    }
  },
  {
    files: ["__tests__/**/*.ts"],
    rules: {
      "vue/one-component-per-file": "off"
    }
  },
  configPrettier
)
