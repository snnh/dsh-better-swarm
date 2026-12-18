#!/usr/bin/env node
/**
 * Bundle the browser half into the client module system's factory format.
 *
 * The dsh web client loads a plugin's `./client` export as one script that
 * registers a closure: `window.__ModuleLoader__.load({ id, factory, meta })`,
 * where the injected `require` answers exactly the frozen module table (React,
 * Cordis, and the shared UI packages) and everything else is inlined. The
 * harness's own preset lives in its repository rather than a published
 * package, so this build reproduces that contract here.
 *
 * Input is the JavaScript tsc already emitted under `lib/client/`; this script
 * compiles each imported CSS Module with lightningcss, bundles the JavaScript,
 * and exposes the compiled stylesheet text through the registration `meta`.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'
import { RolldownMagicString, rolldown } from 'rolldown'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))

/** Module-table rows every plugin bundle may resolve through `require` (harness 0.3.0-rc.3 platform modules). */
const PLATFORM_MODULES = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  'zod',
  '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
]

const declaredExternals = manifest.dsh?.client?.external ?? []
const externals = new Set([...PLATFORM_MODULES, ...declaredExternals])
const isExternal = (source) => externals.has(source)
  || source.startsWith('node:')
  || (source.endsWith('/client') && externals.has(source.slice(0, -'/client'.length)))

/** Virtual-id wrapper that keeps CSS away from Rolldown's unsupported CSS pipeline; the suffix must not end in `.css`. */
const CSS_VIRTUAL_PREFIX = '\0swarm-css:'
const CSS_VIRTUAL_SUFFIX = '.mjs'
const styleMarker = `/*__swarmChunkStyles_${randomBytes(16).toString('hex')}__*/`

/** Compiled stylesheet text keyed by virtual module id. */
const styles = new Map()

/** Resolve an emitted `lib/client/*.js` sibling stylesheet import to its `src/client` source. */
function resolveStylesheet(source, importer) {
  const emitted = resolve(importer === undefined ? resolve(root, 'src/client') : dirname(importer), source)
  if (existsSync(emitted)) return emitted
  const marker = `${sep}lib${sep}client${sep}`
  const boundary = emitted.indexOf(marker)
  if (boundary < 0) return emitted
  return emitted.slice(0, boundary) + `${sep}src${sep}client${sep}` + emitted.slice(boundary + marker.length)
}

/** Compile one CSS Module and return its class map plus deferred stylesheet text. */
function compileCssModule(fileId) {
  const source = readFileSync(fileId)
  const { code, exports } = transform({
    filename: fileId,
    code: source,
    cssModules: { pattern: '[hash]_[local]' },
    minify: true,
  })
  const classMap = {}
  for (const [local, exp] of Object.entries(exports ?? {}).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)) {
    classMap[local] = exp.name
  }
  return {
    classMap,
    path: relative(root, fileId).split(sep).join('/'),
    cssText: code.toString(),
  }
}

let bundle
try {
  bundle = await rolldown({
    input: resolve(root, 'lib/client/index.js'),
    external: isExternal,
    platform: 'browser',
    resolve: { conditionNames: ['browser', 'import', 'module', 'default'] },
    plugins: [
      {
        name: 'swarm-tsc-sourcemap',
        load(id) {
          if (id.startsWith('\0') || !id.endsWith('.js')) return null
          const mapPath = `${id}.map`
          if (!existsSync(mapPath)) return null
          const code = readFileSync(id, 'utf8')
          const map = JSON.parse(readFileSync(mapPath, 'utf8'))
          if (!Array.isArray(map.sources) || map.sources.some(source => typeof source !== 'string')) {
            throw new Error(`client-bundle: ${mapPath} has invalid sources`)
          }
          if (!Array.isArray(map.sourcesContent) || map.sourcesContent.length !== map.sources.length) {
            const sourceRoot = typeof map.sourceRoot === 'string' ? map.sourceRoot : ''
            map.sourcesContent = map.sources.map(source => readFileSync(resolve(dirname(mapPath), sourceRoot, source), 'utf8'))
          }
          return {
            code: code.replace(/\n\/\/# sourceMappingURL=.*\s*$/, ''),
            map,
          }
        },
      },
      {
        name: 'swarm-css-modules',
        resolveId(source, importer) {
          if (!source.endsWith('.module.css')) return null
          return CSS_VIRTUAL_PREFIX + resolveStylesheet(source, importer) + CSS_VIRTUAL_SUFFIX
        },
        load(id) {
          if (!id.startsWith(CSS_VIRTUAL_PREFIX)) return null
          const fileId = id.slice(CSS_VIRTUAL_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
          const compiled = compileCssModule(fileId)
          styles.set(id, { path: compiled.path, cssText: compiled.cssText })
          return { code: `export default ${JSON.stringify(compiled.classMap)};`, moduleSideEffects: 'no-treeshake' }
        },
      },
      {
        name: 'swarm-style-factory',
        renderChunk(code, chunk) {
          const marker = code.indexOf(styleMarker)
          if (marker < 0 || code.indexOf(styleMarker, marker + styleMarker.length) !== -1) {
            throw new Error(`client-bundle: missing or repeated style factory marker in ${chunk.fileName}`)
          }
          const resources = new Map()
          for (const moduleId of Object.keys(chunk.modules)) {
            const style = styles.get(moduleId)
            if (style !== undefined) resources.set(style.path, style)
          }
          const expression = [...resources.values()]
            .sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : 0)
            .map(style => `${JSON.stringify(style.path)}: { text: () => ${JSON.stringify(style.cssText)} }`)
            .join(',')
          const output = new RolldownMagicString(code)
          output.overwrite(marker, marker + styleMarker.length,
            resources.size === 0 ? '' : `, meta: () => ({ stylesheets: {${expression}} })`)
          return output
        },
      },
    ],
  })
} catch (error) {
  console.error('client-bundle: rolldown is required to build the browser half')
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}

const { output } = await bundle.generate({
  format: 'cjs',
  sourcemap: true,
  sourcemapExcludeSources: false,
  // One entry, one artifact: the package publishes `lib/client.js` exactly.
  codeSplitting: false,
  entryFileNames: 'client.js',
  banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(manifest.name)}, factory: (require) => {`,
  intro: 'var module = { exports: {} }; var exports = module.exports;',
  footer: `return module.exports; }${styleMarker} });`,
})

let wrote = 0
let mapText
for (const item of output) {
  if (item.type === 'chunk' && item.fileName === 'client.js') {
    await mkdir(resolve(root, 'lib'), { recursive: true })
    await writeFile(resolve(root, 'lib/client.js'), item.code, 'utf8')
    if (item.map !== undefined && item.map !== null) {
      mapText = typeof item.map === 'string' ? item.map : item.map.toString()
    }
    wrote += 1
  } else if (item.type === 'asset' && item.fileName === 'client.js.map') {
    mapText = typeof item.source === 'string' ? item.source : Buffer.from(item.source).toString('utf8')
  }
}
if (wrote === 0) {
  console.error('client-bundle: rolldown produced no client.js chunk')
  process.exit(1)
}
if (mapText === undefined) {
  console.error('client-bundle: rolldown produced no client.js sourcemap')
  process.exit(1)
}
await writeFile(resolve(root, 'lib/client.js.map'), mapText, 'utf8')
console.log(`client-bundle: wrote lib/client.js and lib/client.js.map (${externals.size} external modules, ${styles.size} stylesheets)`)
