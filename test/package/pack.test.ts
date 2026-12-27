import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// The package as npm publishes it: built by scripts/build.mjs into a folder of
// its own with package.json, packed by `npm pack --dry-run` (which applies
// `files`), and imported by Node through its `exports`, by the package name.

const root = fileURLToPath(new URL('../..', import.meta.url))
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { name: string; files: string[]; exports: Record<string, unknown> }

// The unpacked size npm reports, at most: about 10% above the size when the
// build first left out the test scopes (23.3 MB, 4 843 files; 0.61.0 was
// 63.4 MB). Raise it when the law grows,
// not to let in what consumers never import.
const BUDGET = 26_000_000

const publicModules = readdirSync(join(root, 'src', 'modules'))
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.slice(0, -3))
  .sort()
const privateModules = readdirSync(join(root, 'src', 'generated'))
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.slice(0, -3))
  .filter((m) => !publicModules.includes(m))

let dir = ''
let packed: { unpackedSize: number; entryCount: number; files: { path: string; size: number }[] }

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'kledg-law-pack-'))
  execFileSync('node', ['scripts/build.mjs', '--outDir', join(dir, 'dist')], { cwd: root, stdio: 'pipe' })
  for (const f of ['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md']) copyFileSync(join(root, f), join(dir, f))
  // The runtime, as an install of the package would have it.
  mkdirSync(join(dir, 'node_modules', '@kledg'), { recursive: true })
  symlinkSync(realpathSync(join(root, 'node_modules', '@kledg', 'catala-runtime')), join(dir, 'node_modules', '@kledg', 'catala-runtime'))
  const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf8' })
  packed = JSON.parse(out)[0]
}, 600_000)

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
})

// Runs a script in the package folder, where Node resolves the package name
// to the package itself (self-reference), through its exports.
function node(script: string): string {
  return execFileSync('node', ['--input-type=module', '-e', script], { cwd: dir, encoding: 'utf8', stdio: 'pipe' })
}

describe('the packed package', () => {
  it(`stays under ${BUDGET / 1e6} MB unpacked`, () => {
    console.log(`@kledg/law packed: ${packed.unpackedSize} bytes, ${packed.entryCount} files`)
    expect(packed.unpackedSize).toBeLessThan(BUDGET)
  })

  it('holds dist and the package files, nothing else', () => {
    const outside = packed.files.map((f) => f.path).filter((p) => !p.startsWith('dist/') && !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'].includes(p))
    expect(outside).toEqual([])
  })

  it('leaves out the OpenFisca comparisons and the test scopes', () => {
    const paths = packed.files.map((f) => f.path)
    expect(paths.filter((p) => /Openfisca_/i.test(p))).toEqual([])
    expect(paths.filter((p) => /\.(map|tsbuildinfo)$/.test(p))).toEqual([])
    for (const p of paths.filter((p) => p.startsWith('dist/generated/'))) {
      expect(readFileSync(join(dir, p), 'utf8'), p).not.toMatch(/__tests/)
    }
  })

  it('has a module, its declarations and its subpath for every public module', () => {
    const paths = new Set(packed.files.map((f) => f.path))
    for (const m of publicModules) {
      expect(paths.has(`dist/modules/${m}.js`), m).toBe(true)
      expect(paths.has(`dist/modules/${m}.d.ts`), m).toBe(true)
    }
  })

  it('loads every subpath export by the package name', () => {
    const script = `
      const modules = ${JSON.stringify(publicModules)}
      const named = ${JSON.stringify(Object.keys(pkg.exports).filter((s) => s !== './*' && s !== './package.json'))}
      const out = []
      for (const sub of [...named, ...modules.map((m) => './' + m)]) {
        const name = '${pkg.name}' + sub.slice(1)
        out.push([sub, Object.keys(await import(name)).length])
      }
      console.log(JSON.stringify(out))
    `
    const loaded = new Map(JSON.parse(node(script)) as [string, number][])
    expect(loaded.size).toBe(publicModules.length + Object.keys(pkg.exports).length - 2)
    for (const m of publicModules) {
      // A module of struct types only (the shared types of a form) has no
      // value at run time.
      const typesOnly = !/^export (?!type )/m.test(readFileSync(join(root, 'src', 'modules', `${m}.ts`), 'utf8'))
      if (!typesOnly) expect(loaded.get(`./${m}`), m).toBeGreaterThan(0)
    }
    expect(loaded.get('.')).toBeGreaterThan(publicModules.length)
  }, 300_000)

  it('runs a rule from the package', () => {
    const out = node(`
      import * as L from '${pkg.name}/valeurs'
      import * as Ccom_l441_10 from '${pkg.name}/Ccom_l441_10'
      const r = Ccom_l441_10.delaiMaximalPaiement({ dateAppreciationIn: L.date('2026-01-10'), facturePeriodiqueIn: false })
      console.log(L.textInForce(Ccom_l441_10, '2026-01-10').version, JSON.stringify(r, (k, v) => (typeof v === 'bigint' ? v.toString() : v)))
    `)
    expect(out).toMatch(/^Ccom/)
  })

  it('resolves no private module, OpenFisca comparison or build file', () => {
    const subpaths = [...privateModules, 'generated/Cgi_219', 'modules/Cgi_219', 'dist/index.js', 'index', 'modules', 'src/index.ts', 'Cgi_219/__tests']
    const script = `
      const out = {}
      for (const s of ${JSON.stringify(subpaths)}) {
        try {
          await import('${pkg.name}/' + s)
          out[s] = 'resolved'
        } catch (e) {
          out[s] = e.code
        }
      }
      console.log(JSON.stringify(out))
    `
    const result = JSON.parse(node(script)) as Record<string, string>
    expect(privateModules.some((m) => m.startsWith('Openfisca_'))).toBe(true)
    for (const s of subpaths) expect(['ERR_MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED'], s).toContain(result[s])
  })

  it('gives the test scopes of no module', () => {
    const out = node(`
      import * as Cgi_219 from '${pkg.name}/Cgi_219'
      import * as G from './dist/generated/Cgi_219.js'
      console.log(JSON.stringify([Object.keys(Cgi_219).filter((k) => /^test|__tests/.test(k)), Object.keys(G).filter((k) => /^test|__tests/.test(k))]))
    `)
    expect(JSON.parse(out)).toEqual([[], []])
  })
})
