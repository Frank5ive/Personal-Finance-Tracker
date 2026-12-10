const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  { ignores: ["node_modules/**", "src/python_script/**"] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: "commonjs", globals: { ...globals.node, ...globals.jest } },
    rules: { "no-unused-vars": ["error", { argsIgnorePattern: "^_|next" }] },
  },
];
