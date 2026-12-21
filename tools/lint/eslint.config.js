import parser from '@typescript-eslint/parser';
import plugin from '@typescript-eslint/eslint-plugin';
export default [
  {
    files: ['**/*.ts', '**/*.mjs'],
    languageOptions: { parser },
    plugins: { '@typescript-eslint': plugin },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'error',
      'no-debugger': 'error',
      'no-constant-binary-expression': 'error',
    },
  },
];
