import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist', '**/node_modules', '**/coverage'] },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2021, globals: globals.browser },
    rules: {
      // Slot props and the generic `data` prop are untyped on purpose.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    // Shared with react-skeletonix: kept byte-identical, so not reformatted here.
    files: ['src/utils/marks.ts', 'src/utils/highlights.ts', 'src/constants/tags.ts'],
    rules: { 'no-useless-escape': 'off', '@typescript-eslint/no-unused-vars': 'off', 'prefer-const': 'off' },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
);
