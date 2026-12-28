// Writes src/modules/: the public face of each compiled Catala module. One
// file per module of src/generated, re-exporting its rules (scopes, enums,
// structures) without its test scopes, its source positions or its test
// table, and giving `versions`: for each variant of its Texte enum, the
// version of the text it stands for, read from the `### Version` headers of
// the Catala file; for a part of a form (formulaires/), `formulaire`: the
// form, its millésime, cerfa and notice and the PDF files the part quotes,
// from the source line of the part and the README of its folder.
// src/index.ts exports each one as a namespace
// (`import { Cgi_219 } from '@kledg/law'`), and the package as a subpath
// (`import { impotSurLesSocietes } from '@kledg/law/Cgi_219'`).
//
//   node scripts/modules.mjs          writes src/modules and src/modules.ts
//   node scripts/modules.mjs --check  fails when they are not up to date
//
// scripts/generate.sh runs it after each build; never edit src/modules.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const generated = join(root, 'src', 'generated')
const outDir = join(root, 'src', 'modules')
const indexFile = join(root, 'src', 'modules.ts')
const check = process.argv.includes('--check')
const tops = ['codes', 'normes', 'formulaires', 'accords', 'eu']

// The stdlib and the OpenFisca comparison modules stay private.
const isPrivate = (m) => /_(fr|internal)$/.test(m) || m.startsWith('Openfisca_')

function* catalaFiles(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of entries) {
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* catalaFiles(p)
    else if (e.name.endsWith('.catala_fr')) yield p
  }
}

const sourceOf = new Map()
for (const top of tops) {
  for (const f of catalaFiles(join(root, top))) {
    const first = readFileSync(f, 'utf8').split('\n', 1)[0].trim()
    const m = /^> Module (\S+)$/.exec(first)
    if (m) sourceOf.set(m[1], f)
  }
}

const hasExport = (node) => ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export

function exportsOf(file) {
  const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022, true)
  const values = new Set()
  const types = new Set()
  const functions = new Set()
  const tests = new Set()
  let texteTags = null
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name && hasExport(st)) {
      values.add(st.name.text)
      functions.add(st.name.text)
    } else if ((ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st)) && hasExport(st)) {
      types.add(st.name.text)
      if (ts.isTypeAliasDeclaration(st) && st.name.text === 'Texte' && ts.isUnionTypeNode(st.type)) {
        texteTags = st.type.types.map((t) => t.typeArguments?.[0]?.literal?.text).filter(Boolean)
      }
    } else if (ts.isVariableStatement(st) && hasExport(st)) {
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue
        values.add(d.name.text)
        // The test table: each entry runs one #[test] scope.
        if (d.name.text === '__tests' && d.initializer && ts.isObjectLiteralExpression(d.initializer)) {
          for (const p of d.initializer.properties) {
            const visit = (n) => {
              if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && functions.has(n.expression.text)) {
                tests.add(n.expression.text)
                return true
              }
              return ts.forEachChild(n, visit)
            }
            visit(p)
          }
        }
      }
    }
  }
  return { values, types, functions, tests, texteTags }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

const LEGIFRANCE = {
  LEGIARTI: 'https://www.legifrance.gouv.fr/codes/article_lc/',
  JORFARTI: 'https://www.legifrance.gouv.fr/jorf/article_jo/',
  KALIARTI: 'https://www.legifrance.gouv.fr/conv_coll/article/',
}
// A text of the European Union (eu/): `CELEX 02006L0112-20210701`, a version
// on EUR-Lex.
const EURLEX = 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:'

// `### Version du 2023-01-01 au 2026-02-21 | LEGIARTI000046868562`,
// `### Version à compter du 2026-02-21 | LEGIARTI...`,
// `### Version en vigueur au 2026-01-01 | Autorité des normes comptables, ...`,
// `### Version consolidée du 2021-07-01 au 2030-07-01 | CELEX 02006L0112-20210701` (eu/)
function versionSections(text) {
  const lines = text.split('\n')
  const sections = []
  let current = null
  for (const line of lines) {
    const h = /^(#{1,3}) /.exec(line)
    if (h) {
      const v = /^### Version (.*?)\s*\|\s*(.+?)\s*$/.exec(line)
      if (v) {
        const dates = v[1].match(/\d{4}-\d{2}-\d{2}/g) ?? []
        const ranged = /^(consolidée )?du \d/.test(v[1])
        const id = /^([A-Z]+)(\d{6,})$/.exec(v[2])
        const celex = /^CELEX (\S+)$/.exec(v[2])
        current = {
          from: /en vigueur au/.test(v[1]) ? null : dates[0] ?? null,
          to: ranged ? dates[1] ?? null : null,
          inForceOn: /en vigueur au/.test(v[1]) ? dates[0] ?? null : null,
          source: v[2],
          url: id && LEGIFRANCE[id[1]] ? LEGIFRANCE[id[1]] + v[2] : celex ? EURLEX + celex[1] : null,
          body: [],
        }
        sections.push(current)
      } else if (h[1].length <= 3) {
        current = null
      }
      continue
    }
    if (current) current.body.push(line)
  }
  return sections.map((s) => ({ ...s, body: s.body.join('\n') }))
}

// Variant names as the TypeScript backend writes them may drop underscores
// (Catala Agircarrco_2019_01_01 is Agircarrco2019_01_01).
const norm = (name) => name.replace(/_/g, '').toLowerCase()

// The first day of each variant, from the rules of TexteApplicable:
// `définition texte sous condition date_appréciation >= |2019-01-01|
//  conséquence égal à Agircarrco_2019_01_01`.
function startsOf(text) {
  const out = new Map()
  const re = /date_appréciation\s*>=\s*\|(\d{4}-\d{2}-\d{2})\|[^|]*?conséquence\s+égal\s+à\s+(\w+)/g
  for (const m of text.matchAll(re)) if (!out.has(norm(m[2]))) out.set(norm(m[2]), m[1])
  return out
}

// The version a variant stands for: the section that starts on the day the
// variant applies from, else the section whose rules name it most.
function versionsOf(module, tags) {
  const file = sourceOf.get(module)
  if (!file || !tags) return null
  const text = readFileSync(file, 'utf8')
  const sections = versionSections(text)
  if (sections.length === 0) return null
  const starts = startsOf(text)
  const out = {}
  for (const tag of tags) {
    if (tag === 'AucunTexte') continue
    const start = starts.get(norm(tag))
    const names = (s) => s.body.split(/[^\p{L}\p{N}_]+/u).filter((w) => w && norm(w) === norm(tag)).length
    // A version that never was in force (`du 2020-01-01 au 2020-01-01`) is
    // passed over.
    const inForce = (s) => !s.to || !s.from || s.to > s.from
    const pick = (list) => {
      let best = null
      let bestCount = -1
      for (const s of list) {
        const n = names(s)
        if (n >= bestCount) {
          best = s
          bestCount = n
        }
      }
      return best
    }
    // The version that starts that day, else the one in force that day whose
    // rules name the variant (a rule may apply from a later day than its
    // text), else the section whose rules name it most (a rule may apply
    // from an earlier day than its text: D123-200 of 2024-03-01 applies to
    // the exercices opened from 2024-01-01, when the version of 2020 was
    // still in force), else the one in force that day.
    const covers = (s) => s.from && s.from <= start && (!s.to || start < s.to) && inForce(s)
    let best = start ? pick(sections.filter((s) => s.from === start && inForce(s))) : null
    if (!best && start) best = pick(sections.filter((s) => covers(s) && names(s) > 0))
    if (!best) {
      const named = sections.filter((s) => names(s) > 0)
      best = named.length ? pick(named) : null
    }
    if (!best && start) best = pick(sections.filter(covers))
    // A rule that applies from a day before its first text (the arrêté du 25
    // février 2025, in force on 28 February, applies to the periods from 1
    // February, art. 10): the first version in force after that day.
    if (!best && start) {
      const later = sections.filter((s) => s.from && s.from > start && inForce(s)).sort((a, b) => (a.from < b.from ? -1 : 1))
      if (later.length) best = later[0]
    }
    if (best) {
      const v = { source: best.source, url: best.url }
      if (best.from) v.from = best.from
      if (best.to) v.to = best.to
      if (best.inForceOn) v.inForceOn = best.inForceOn
      out[tag] = v
    }
  }
  return out
}

// The form a part of formulaires/ belongs to: the source line every part
// quotes (formulaires.py check fails without it),
// `_Cerfa n° 12403*24, notice n° 51016#24, impots.gouv.fr, retrieved
// 2026-12-12: 2571-sd_5288.pdf, pages 1 à 2; 2571-sd_5289.pdf, pages 1 à 3._`,
// and the README of its folder, which formulaires.py sync writes:
// `# Formulaire n° 2571-SD, millésime 2026`, the title of the form, the links
// `[Formulaire (cerfa n° ...)](url)` and `[Notice (n° ...)](url)`, and the
// title of each part.
function formOf(file) {
  const rel = relative(root, file).split('/')
  // formulaires/<service>/<form>/<millésime>/article_<part>.catala_fr
  if (rel[0] !== 'formulaires' || rel.length !== 5 || !/^\d{4}$/.test(rel[3])) return null
  const fail = (why) => {
    throw new Error(`${relative(root, file)}: ${why}`)
  }
  const text = readFileSync(file, 'utf8')
  const src = /^_Cerfa n° (\S+?)(?:, notice n° (.+?))?, ([a-z0-9.-]+\.[a-z]+), retrieved (\d{4}-\d{2}-\d{2}): (.+)\._$/m.exec(text)
  const readme = join(dirname(file), 'README.md')
  if (!src) fail('no source line _Cerfa n° ..., retrieved ...: <file>.pdf, pages ..._')
  if (!existsSync(readme)) fail('no README.md in its folder (formulaires.py sync)')
  const lines = readFileSync(readme, 'utf8').split('\n')
  const head = /^# Formulaire n° (.+), millésime (\d{4})$/.exec(lines[0])
  if (!head) fail('README.md does not start with # Formulaire n° <form>, millésime <year>')
  const link = (label) => {
    for (const l of lines) {
      const x = /^- \[(.+)\]\((\S+)\)$/.exec(l)
      if (x && x[1].startsWith(label)) return x[2]
    }
    return null
  }
  const name = file.split('/').pop()
  const partLine = lines.find((l) => l.endsWith(`](${name}): in Catala, module ${/^> Module (\S+)/.exec(text)?.[1]}`))
  const url = link('Formulaire (')
  const noticeUrl = src[2] ? link('Notice (') : null
  const files = src[5].split('; ').map((w) => {
    const x = /^(\S+\.pdf), pages? (\d+)(?: à (\d+))?$/.exec(w)
    if (!x) fail(`cannot read the pages of ${w}`)
    const base = (u) => u && u.split('/').pop()
    // The same PDF may hold the form and its notice (2065-SD, 2573-SD).
    const fileUrl = base(url) === x[1] ? url : base(noticeUrl) === x[1] ? noticeUrl : null
    return { file: x[1], url: fileUrl, pages: [Number(x[2]), Number(x[3] ?? x[2])] }
  })
  const out = {
    form: head[1],
    millesime: Number(head[2]),
    part: name.slice('article_'.length, -'.catala_fr'.length),
    title: partLine ? /^- \[(.+)\]\(/.exec(partLine)[1] : null,
    formTitle: lines[2] ? lines[2].replace(/\.$/, '') : null,
    cerfa: src[1],
    url,
  }
  if (src[2]) Object.assign(out, { notice: src[2], noticeUrl })
  return { ...out, site: src[3], retrieved: src[4], files }
}

// A module that dispatches a part of a form by millésime:
// formulaires/<service>/<form>/article_<part>.catala_fr (not the _types one).
function isDispatch(file) {
  const rel = relative(root, file).split('/')
  return rel[0] === 'formulaires' && rel.length === 4 && /^article_.+\.catala_fr$/.test(rel[3]) && !rel[3].endsWith('_types.catala_fr')
}

// The forms of the millésime modules a dispatch module uses, keyed by millésime.
function dispatchedForms(file) {
  const out = {}
  for (const [, u] of readFileSync(file, 'utf8').matchAll(/^> Usage de (\S+)$/gm)) {
    const f = sourceOf.get(u)
    const form = f && formOf(f)
    if (form) out[form.millesime] = form
  }
  return Object.keys(out).length ? out : null
}

const header = (m, file) =>
  `// Generated by scripts/modules.mjs from src/generated/${m}.ts` +
  (file ? ` (${relative(root, file)})` : '') +
  `: the rules\n// of the module, without its test scopes. Do not edit.\n`

function render(m) {
  const { values, types, tests, texteTags } = exportsOf(join(generated, `${m}.ts`))
  const hidden = new Set(['loc', '__tests'])
  for (const t of tests) {
    hidden.add(t)
    hidden.add(cap(t))
    hidden.add(`${cap(t)}In`)
  }
  const vals = [...values].filter((n) => !hidden.has(n)).sort()
  const typs = [...types].filter((n) => !hidden.has(n) && !values.has(n)).sort()
  const from = `'../generated/${m}.js'`
  let out = header(m, sourceOf.get(m))
  if (vals.length) out += `export {\n${vals.map((n) => `  ${n},\n`).join('')}} from ${from}\n`
  if (typs.length) out += `export type {\n${typs.map((n) => `  ${n},\n`).join('')}} from ${from}\n`
  // A part of a form held in several millésimes takes its enumerations and
  // structures from the module of the types of the part
  // (formulaires/<service>/<form>/article_<part>_types.catala_fr), which each
  // millésime uses: they are exported here too, as if the part declared them.
  const src = sourceOf.get(m)
  if (src && formOf(src)) {
    for (const [, t] of readFileSync(src, 'utf8').matchAll(/^> Usage de (\S+_types)$/gm)) {
      const e = exportsOf(join(generated, `${t}.ts`))
      const tv = [...e.values].filter((n) => !hidden.has(n) && !values.has(n) && !types.has(n)).sort()
      const tt = [...e.types].filter((n) => !hidden.has(n) && !e.values.has(n) && !values.has(n) && !types.has(n)).sort()
      const tfrom = `'../generated/${t}.js'`
      if (tv.length) out += `export {\n${tv.map((n) => `  ${n},\n`).join('')}} from ${tfrom}\n`
      if (tt.length) out += `export type {\n${tt.map((n) => `  ${n},\n`).join('')}} from ${tfrom}\n`
    }
  }
  // Every module with a Texte enumeration has a table, empty when its file
  // has no `### Version` header, so textInForce takes any of them.
  if (texteTags) {
    const versions = versionsOf(m, texteTags) ?? {}
    out += `\n/** The version of the text each case of Texte stands for, from the Catala file. */\n`
    out += `export const versions = ${JSON.stringify(versions, null, 2)} as const\n`
  }
  // A part of a form has no Texte: its millésime and its source instead.
  const form = sourceOf.get(m) && formOf(sourceOf.get(m))
  if (form) {
    out += `\n/** The form and millésime this part belongs to, and the files it quotes (pages: first and last), from the Catala file and the README of its folder. */\n`
    out += `export const formulaire = ${JSON.stringify(form, null, 2)} as const\n`
  }
  // A part held in several millésimes is dispatched by a module of its own
  // (formulaires/<service>/<form>/article_<part>.catala_fr), which uses the
  // module of each millésime: its `formulaires` gives the form of each of
  // them, by millésime, from those modules.
  const dispatched = src && !form && isDispatch(src) ? dispatchedForms(src) : null
  if (dispatched) {
    out += `\n/** The form of each millésime this part is held in, by millésime: the \`formulaire\` of the module of that millésime. */\n`
    out += `export const formulaires = ${JSON.stringify(dispatched, null, 2)} as const\n`
  }
  return { out, rules: vals.length + typs.length }
}

const modules = readdirSync(generated)
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.slice(0, -3))
  .filter((m) => !isPrivate(m))
  .sort()

const want = new Map()
for (const m of modules) {
  const { out, rules } = render(m)
  if (rules) want.set(`${m}.ts`, out)
}
let index = `// Generated by scripts/modules.mjs: every public module of src/generated, as a\n// namespace. Do not edit.\n`
for (const name of want.keys()) {
  const m = name.slice(0, -3)
  index += `export * as ${m} from './modules/${m}.js'\n`
}

const stale = []
const have = existsSync(outDir) ? readdirSync(outDir).filter((f) => f.endsWith('.ts')) : []
for (const f of have) if (!want.has(f)) stale.push(f)
for (const [f, text] of want) {
  const p = join(outDir, f)
  if (!existsSync(p) || readFileSync(p, 'utf8') !== text) stale.push(f)
}
const indexStale = !existsSync(indexFile) || readFileSync(indexFile, 'utf8') !== index

if (check) {
  if (stale.length || indexStale) {
    console.error(`src/modules is not up to date (${stale.length} files${indexStale ? ', src/modules.ts' : ''}): run node scripts/modules.mjs`)
    process.exit(1)
  }
  console.log(`src/modules: ${want.size} modules, up to date`)
} else {
  mkdirSync(outDir, { recursive: true })
  for (const f of have) if (!want.has(f)) rmSync(join(outDir, f))
  for (const [f, text] of want) writeFileSync(join(outDir, f), text)
  writeFileSync(indexFile, index)
  console.log(`src/modules: ${want.size} modules written`)
}
