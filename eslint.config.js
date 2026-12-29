// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', 'backend/*'],
  },
  {
    rules: {
      // Written for HTML. React Native draws an apostrophe as an apostrophe.
      'react/no-unescaped-entities': 'off',
      // Reanimated shared values are meant to be written through `.value`; the rule reads that as mutating a hook's result.
      'react-hooks/immutability': 'off',
      // TypeScript already checks both, and the lint versions misread these packages.
      'import/namespace': 'off',
      'import/no-named-as-default-member': 'off',
    },
  },
]);
