#!/usr/bin/env node
/**
 * Link this checkout against a dsh source checkout for development.
 *
 *   DSH_CHECKOUT=/path/to/deepseek-harness node scripts/link-dev-deps.mjs
 */
import { existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const checkout = resolve(process.env.DSH_CHECKOUT ?? '/share/work/deepseek-harness')

const DSH_PACKAGES = {
  '@deepseek-ai/cordis': 'vendor/cordis',
  '@deepseek-ai/schemastery': 'vendor/schemastery',
  '@deepseek-ai/dsh-agent': 'packages/core/agent',
  '@deepseek-ai/dsh-agent-loop': 'packages/core/agent-loop',
  '@deepseek-ai/dsh-agent-loop-testkit': 'packages/test-support/agent-loop-testkit',
  '@deepseek-ai/dsh-brand': 'packages/util/brand',
  '@deepseek-ai/dsh-error': 'packages/util/error',
  '@deepseek-ai/dsh-llm': 'packages/llm/llm',
  '@deepseek-ai/dsh-session': 'packages/core/session',
  '@deepseek-ai/dsh-session-projection': 'packages/session/session-projection',
  '@deepseek-ai/dsh-storage': 'packages/storage/storage',
  '@deepseek-ai/dsh-storage-domain': 'packages/storage/storage-domain',
  '@deepseek-ai/dsh-storage-json': 'packages/storage/storage-json',
  '@deepseek-ai/dsh-subagent': 'packages/subagent/subagent',
  '@deepseek-ai/dsh-subagent-spawn-in-process': 'packages/subagent/subagent-spawn-in-process',
  '@deepseek-ai/dsh-tool-testkit': 'packages/test-support/tool-testkit',
  '@deepseek-ai/dsh-tools': 'packages/core/tools',
}

const TOOLCHAIN = ['typescript', 'vitest', '@types/node', 'zod']

function link(source, target) {
  rmSync(target, { recursive: true, force: true })
  mkdirSync(dirname(target), { recursive: true })
  symlinkSync(source, target, 'dir')
}

if (!existsSync(join(checkout, 'package.json'))) {
  console.error(`link-dev-deps: no dsh checkout at ${checkout} (set DSH_CHECKOUT)`)
  process.exit(1)
}

for (const [name, relative] of Object.entries(DSH_PACKAGES)) {
  const source = join(checkout, relative)
  if (!existsSync(join(source, 'package.json'))) {
    console.error(`link-dev-deps: ${name} not found at ${source}`)
    process.exit(1)
  }
  link(source, join(root, 'node_modules', ...name.split('/')))
}

for (const name of TOOLCHAIN) {
  const source = join(checkout, 'node_modules', ...name.split('/'))
  if (!existsSync(source)) {
    console.error(`link-dev-deps: ${name} not present in the checkout's node_modules`)
    process.exit(1)
  }
  link(source, join(root, 'node_modules', ...name.split('/')))
}

for (const binary of ['vitest', 'tsc']) {
  const source = join(checkout, 'node_modules', '.bin', binary)
  const target = join(root, 'node_modules', '.bin', binary)
  mkdirSync(dirname(target), { recursive: true })
  rmSync(target, { force: true })
  symlinkSync(source, target)
}

console.log(`link-dev-deps: node_modules now points at ${checkout}`)
