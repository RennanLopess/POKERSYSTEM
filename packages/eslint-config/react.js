import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import base from './index.js';

/** Configuracao para os apps React (painel, StackID, operacional). */
export default [
  ...base,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.es2022 },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
          // Padrao dos componentes de UI: o componente e a fabrica de variantes
          // (`cva`) moram no mesmo arquivo, e isso nao atrapalha o fast refresh.
          allowExportNames: ['buttonVariants', 'badgeVariants', 'alertVariants'],
        },
      ],
    },
  },
];
