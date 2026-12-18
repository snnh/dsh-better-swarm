import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const primitivesStub = fileURLToPath(new URL('./tests/client/primitives-stub.tsx', import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@deepseek-ai/dsh-client-ui-primitives/client': primitivesStub,
      '@deepseek-ai/dsh-client-ui-primitives': primitivesStub,
    },
  },
  test: {
    include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
    environment: 'node',
    server: {
      deps: {
        inline: [/@deepseek-ai\//],
      },
    },
  },
})
