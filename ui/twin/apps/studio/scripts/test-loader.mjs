import fs from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

if (typeof globalThis.window === 'undefined') {
  const createMemoryStorage = () => {
    const map = new Map()
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
      clear: () => map.clear(),
    }
  }
  const localStorage = createMemoryStorage()
  const sessionStorage = createMemoryStorage()
  globalThis.localStorage = localStorage
  globalThis.sessionStorage = sessionStorage
  globalThis.window = Object.assign(globalThis, {
    localStorage,
    sessionStorage,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => true,
    open: () => null,
    location: { href: 'http://localhost/', assign: () => undefined },
  })
}

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const studioRoot = path.resolve(scriptsDir, '..')
const twinRoot = path.resolve(studioRoot, '../..')

const studioRequire = createRequire(path.join(studioRoot, 'package.json'))
const viteEntry = studioRequire.resolve('vite')
const viteRequire = createRequire(viteEntry)
const { transformSync } = viteRequire('esbuild')

const WORKSPACE_MAP = {
  '@twin-studio/schema': path.join(twinRoot, 'packages/schema/src/index.ts'),
  '@twin-studio/engine-2d': path.join(twinRoot, 'packages/engine-2d/src/index.ts'),
  '@twin-studio/engine-3d': path.join(twinRoot, 'packages/engine-3d/src/index.ts'),
  '@twin-studio/importers': path.join(twinRoot, 'packages/importers/src/index.ts'),
  '@twin-studio/scene-runtime': path.join(twinRoot, 'packages/scene-runtime/src/index.ts'),
  '@twin-studio/scene-runtime/core': path.join(twinRoot, 'packages/scene-runtime/src/core.ts'),
}

function tryResolveFile(basePath) {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    `${basePath}.mjs`,
    path.join(basePath, 'index.ts'),
    path.join(basePath, 'index.tsx'),
    path.join(basePath, 'index.js'),
  ]
  for (const c of candidates) {
    try {
      if (fs.statSync(c).isFile()) return pathToFileURL(c).href
    } catch {
      // continue
    }
  }
  return null
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier in WORKSPACE_MAP) {
      return { url: pathToFileURL(WORKSPACE_MAP[specifier]).href, shortCircuit: true }
    }
    if (specifier.startsWith('@/')) {
      const target = path.join(studioRoot, 'src', specifier.slice(2))
      const found = tryResolveFile(target)
      if (found) return { url: found, shortCircuit: true }
    }
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith('file:')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL))
      const parentInTwin = parentDir.startsWith(twinRoot) && !parentDir.includes(`${path.sep}node_modules${path.sep}`)
      if (parentInTwin) {
        const target = path.resolve(parentDir, specifier)
        const found = tryResolveFile(target)
        if (found) return { url: found, shortCircuit: true }
      }
    }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && (url.endsWith('.tsx') || url.endsWith('.ts'))) {
      const filePath = fileURLToPath(url)
      if (!filePath.includes(`${path.sep}node_modules${path.sep}`)) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const out = transformSync(raw, {
          loader: url.endsWith('.tsx') ? 'tsx' : 'ts',
          format: 'esm',
          jsx: 'automatic',
          target: 'es2022',
          sourcefile: filePath,
        })
        return {
          format: 'module',
          source: out.code,
          shortCircuit: true,
        }
      }
    }
    return nextLoad(url, context)
  },
})
