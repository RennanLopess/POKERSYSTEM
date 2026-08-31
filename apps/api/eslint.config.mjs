import config from '@stackhouse/eslint-config';

export default [
  ...config,
  {
    rules: {
      /**
       * Desligada de proposito no backend.
       *
       * O NestJS resolve as dependencias lendo os tipos dos parametros do
       * construtor via `emitDecoratorMetadata`. A regra nao enxerga esse uso e
       * sugere trocar por `import type` — o que apaga o metadata e quebra a
       * injecao em tempo de execucao, sem nenhum erro de compilacao.
       */
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  {
    // O seed roda no terminal: a saida no console e a interface dele.
    files: ['prisma/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
];
