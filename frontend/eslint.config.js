import react from 'eslint-plugin-react';
export default [{
  files: ['src/**/*.{js,jsx}'],
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
    globals: { window: 'readonly', document: 'readonly', localStorage: 'readonly', location: 'readonly' }
  },
  plugins: { react },
  rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }], 'react/jsx-uses-vars': 'error' }
}];