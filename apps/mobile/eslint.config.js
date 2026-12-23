const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
module.exports = defineConfig([
  expo,
  { ignores: ['dist*/*', 'android/*', 'ios/*'] },
  { files: ['jest.setup.js'], languageOptions: { globals: { jest: 'readonly' } } },
  {
    rules: {
      // Performance advice for the React Compiler, which this app does not use; kept visible as warnings.
      'react-hooks/set-state-in-effect': 'warn', 'react-hooks/refs': 'warn',
      // The plugin misses enums re-exported by expo-notifications; TypeScript checks these names.
      'import/namespace': 'off',
    },
  },
]);
