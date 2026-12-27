// The code examples of the documentation are tests: every ```ts block of
// README.md, CONTRIBUTING.md, docs/*.md and scripts/site/api-examples.md (the
// examples of the API reference of the site) must type-check against the
// package, run, and give the values its comments announce.
//
// The convention, documented in docs/development.md#examples-are-tests:
//
// - a block is a whole module: it imports what it uses from `@kledg/law/...`
//   (resolved here to src/), as a caller of the package would;
// - a line `<expression> // => <value>` asserts that the expression equals
//   the value, a JavaScript literal (`637_500`, `'Cgi219_2026'`, `null`,
//   `[1, 2]`, `12n`); an object literal is a partial match: the fields shown
//   must match, the others are free. `const x = <expression> // => <value>`
//   checks `x`. Anything after a second ` // ` is a free note;
// - every such line must run at least once;
// - a block whose fence reads ```ts skip is not checked (for fragments).
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { afterAll, describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

interface Check {
  line: number
  source: string
  expected: string
}

interface Snippet {
  file: string
  line: number
  code: string
  checks: Check[]
}

function docFiles(): string[] {
  const docs = readdirSync(join(root, 'docs'))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => join('docs', f))
  return ['README.md', 'CONTRIBUTING.md', ...docs, join('scripts', 'site', 'api-examples.md')]
}

function snippets(file: string): Snippet[] {
  const lines = readFileSync(join(root, file), 'utf8').split('\n')
  const out: Snippet[] = []
  for (let i = 0; i < lines.length; i++) {
    const open = /^(\s*)```(ts|typescript)\b(.*)$/.exec(lines[i]!)
    if (!open) continue
    const indent = open[1]!.length
    const skip = /\bskip\b/.test(open[3]!)
    const body: string[] = []
    let j = i + 1
    for (; j < lines.length && !/^\s*```\s*$/.test(lines[j]!); j++) body.push(lines[j]!.slice(indent))
    if (!skip) out.push({ file, line: i + 2, code: body.join('\n'), checks: checks(body, i + 2) })
    i = j
  }
  return out
}

const ARROW = /^(.*?)\s*\/\/ => (.*)$/

function checks(body: string[], first: number): Check[] {
  const out: Check[] = []
  body.forEach((l, k) => {
    const m = ARROW.exec(l)
    if (!m) return
    const expected = m[2]!.split(' // ')[0]!.trim()
    out.push({ line: first + k, source: m[1]!, expected })
  })
  return out
}

/** Points `@kledg/law/...` at src/, as the package's exports map does at dist/. */
function resolveSpecifiers(code: string, from?: string): string {
  const url = (p: string) => (from ? relativeSpecifier(from, join(root, 'src', p)) : join(root, 'src', p))
  return code.replace(/(['"])@kledg\/law(?:\/([A-Za-z0-9_-]+))?\1/g, (_, q: string, sub?: string) => {
    if (!sub) return `${q}${url('index.js')}${q}`
    if (sub === 'valeurs' || sub === 'plan-comptable') return `${q}${url(`${sub}.js`)}${q}`
    return `${q}${url(`modules/${sub}.js`)}${q}`
  })
}

/** The snippet as a module that reports each `// =>` line to the harness. */
function instrument(s: Snippet): string {
  const lines = s.code.split('\n')
  s.checks.forEach((c, n) => {
    const k = c.line - s.line
    const code = c.source.replace(/;\s*$/, '').replace(/^(\s*);/, '$1')
    const decl = /^(\s*)((?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=.*)$/.exec(code)
    const report = (expr: string) => `globalThis.__docCheck(${n}, () => (${expr}), () => (${c.expected}))`
    lines[k] = decl ? `${decl[1]}${decl[2]}; ${report(decl[3]!)}` : `${report(code.trim())}`
  })
  return resolveSpecifiers(lines.join('\n'))
}

const all = docFiles().flatMap(snippets)
const where = (s: Snippet) => `${s.file}:${s.line}`

describe('documentation examples', () => {
  it('has examples', () => {
    expect(all.length).toBeGreaterThan(10)
  })

  it('type-check against the package', () => {
    const virtualDir = join(root, 'test', 'docs', '.snippets')
    const files = new Map(all.map((s, n) => [join(virtualDir, `snippet_${n}.ts`), { s, text: resolveSpecifiers(s.code, join(virtualDir, `snippet_${n}.ts`)) }]))
    const options: ts.CompilerOptions = {
      target: ts.ScriptTarget.ES2022,
      lib: ['lib.es2022.d.ts'],
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: ['node'],
      noUnusedLocals: false,
    }
    const host = ts.createCompilerHost(options)
    const base = { getSourceFile: host.getSourceFile, fileExists: host.fileExists, readFile: host.readFile }
    host.getSourceFile = (name, lang, ...rest) => {
      const v = files.get(name)
      return v ? ts.createSourceFile(name, v.text, lang) : base.getSourceFile(name, lang, ...rest)
    }
    host.fileExists = (name) => files.has(name) || base.fileExists(name)
    host.readFile = (name) => files.get(name)?.text ?? base.readFile(name)
    const program = ts.createProgram([...files.keys()], options, host)
    const errors: string[] = []
    for (const [name, { s }] of files) {
      for (const d of ts.getPreEmitDiagnostics(program, program.getSourceFile(name))) {
        const line = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start).line : 0
        errors.push(`${s.file}:${s.line + line}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
      }
    }
    expect(errors).toEqual([])
  }, 300_000)

  const dir = mkdtempSync(join(tmpdir(), 'kledg-law-doc-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it.each(all.map((s, n) => [where(s), s, n] as const))('%s runs and gives the values shown', async (_, s, n) => {
    const file = join(dir, `snippet_${n}.ts`)
    writeFileSync(file, instrument(s))
    const seen: { actual: unknown; expected: unknown }[] = []
    const g = globalThis as { __docCheck?: (i: number, actual: () => unknown, expected: () => unknown) => void }
    g.__docCheck = (i, actual, expected) => {
      seen[i] = { actual: actual(), expected: expected() }
    }
    await import(pathToFileURL(file).href)
    s.checks.forEach((c, i) => {
      const at = `${s.file}:${c.line}: ${c.source.trim()}`
      const r = seen[i]
      expect(r, `${at} never ran`).toBeDefined()
      const { actual, expected } = r!
      if (expected !== null && typeof expected === 'object' && !Array.isArray(expected)) expect(actual, at).toMatchObject(expected)
      else expect(actual, at).toEqual(expected)
    })
  }, 120_000)
})

function relativeSpecifier(from: string, to: string): string {
  const r = relative(join(from, '..'), to)
  return r.startsWith('.') ? r : `./${r}`
}
