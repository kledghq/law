// Reference site of the law package (law.kledg.com): pnpm reference, written
// to _site. Static, self-contained (no CDN, no tracking).
//
// - index.html: the modules by domain (corporate tax, VAT, payroll...), with
//   a search over their names, titles, summaries, scopes and functions;
// - guide/: README.md, CONTRIBUTING.md and every docs/*.md as pages, their
//   links rewritten (Markdown pages to pages, Catala files to their module
//   page, other files of the repository to GitHub);
// - catala/<Module>.html: one page per Catala module (codes/, normes/,
//   formulaires/, accords/, eu/, test/openfisca/): for each scope the TypeScript
//   function, its input and output fields as TypeScript names and types next
//   to the Catala ones, and an example call; the enumerations and structures;
//   the versions held (Légifrance) or the form and its millésimes; the modules
//   it uses and those using it; the text of the law and the rules interleaved;
// - api/: how the package is laid out (subpaths, what a module exports), and
//   the reference of @kledg/law/valeurs and @kledg/law/plan-comptable: every
//   export with its TypeScript declaration and doc comment, read with the
//   TypeScript compiler, in groups, and the examples of
//   scripts/site/api-examples.md (run by test/docs/examples.test.ts);
// - assets/: the style sheet and script (scripts/site/).
//
// The build fails (exit 1) on a module page that cannot be built, a scope
// without its TypeScript function, an export of the API without a doc
// comment or a group, or a broken internal link or anchor.
// `node scripts/docs.mjs --check-examples` also type checks every generated
// example call with tsc.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { Marked } from 'marked'
import ts from 'typescript'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = path.join(root, '_site')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const REPO = 'https://github.com/kledghq/law'
const SITE = 'https://law.kledg.com/'
const PLACEHOLDER = 'What this article computes.'
const TODAY = new Date().toISOString().slice(0, 10)
const errors = []
const fail = (msg) => errors.push(msg)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fold = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/æ/g, 'ae').replace(/Æ/g, 'AE').toLowerCase()
// A generated name as key(): the compiler adds `__1` (or `_`) to names it reserves.
const tsKey = (s) => key(s.replace(/__\d+$/, '').replace(/_$/, ''))
const key = (s) => fold(s).replace(/[^a-z0-9]/g, '')
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

// ---------------------------------------------------------------- Catala

// Every article in Catala, found in the tree of the law (not through
// modules/, which law.py links writes and git does not hold), and the
// OpenFisca comparison modules.
function moduleFiles() {
  const files = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.catala_fr')) files.push(p)
    }
  }
  for (const dir of ['codes', 'normes', 'formulaires', 'accords', 'eu', 'test/openfisca']) walk(path.join(root, dir))
  return files.sort()
}

const KEYWORDS = [
  "champ d'application", 'déclaration', 'énumération', 'structure', 'entrée', 'résultat', 'interne', 'contexte',
  'contenu', 'définition', 'égal à', 'sous condition', 'conséquence', 'exception', 'étiquette', 'selon',
  'sous forme', 'n\'importe quel', 'si', 'alors', 'sinon', 'soit', 'dans', 'assertion', 'fonction', 'dépend de',
  'transforme chaque', 'parmi', 'tel que', 'existe', 'pour tout', 'résultat de', 'avec', 'et', 'ou', 'non',
  'champ', 'règle', 'rempli', 'liste de', 'nombre de', 'maximum de', 'minimum de', 'somme', 'donnée', 'optionnel de',
]
const TYPES = ['entier', 'décimal', 'argent', 'date', 'durée', 'booléen']
const kwRe = new RegExp(`(?<![\\p{L}_])(${KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}_])`, 'gu')
const tyRe = new RegExp(`(?<![\\p{L}_])(${TYPES.join('|')})(?![\\p{L}_])`, 'gu')

function highlightCatala(code) {
  return code.split('\n').map((line) => {
    const hash = line.indexOf('#')
    const [body, comment] = hash >= 0 && !line.trimStart().startsWith('#[') ? [line.slice(0, hash), line.slice(hash)] : [line, '']
    let h = esc(body)
      .replace(/\|(\d{4}-\d{2}-\d{2})\|/g, '<span class="lit">|$1|</span>')
      .replace(/(\d[\d  ]*(,\d+)?\s?(€|%))/g, '<span class="lit">$1</span>')
      .replace(kwRe, '<span class="kw">$1</span>')
      .replace(tyRe, '<span class="ty">$1</span>')
      .replace(/(#\[test\])/g, '<span class="attr">$1</span>')
    if (comment) h += `<span class="cm">${esc(comment)}</span>`
    return h
  }).join('\n')
}

// The declarations of the code blocks: scopes (with their fields), enumerations
// and structures, each with the comment written above it.
function parseDeclarations(blocks) {
  const scopes = []
  const enums = []
  const structs = []
  for (const b of blocks) {
    let doc = []
    let test = false
    let cur = null
    let fdoc = []
    for (const line of b.split('\n')) {
      let m
      if (/^#\[test\]/.test(line)) { test = true; continue }
      if ((m = line.match(/^# ?(.*)$/))) { doc.push(m[1]); continue }
      if ((m = line.match(/^déclaration champ d'application (\S+?)\s*:\s*$/))) {
        cur = { kind: 'scope', name: m[1], doc: doc.join(' '), fields: [], test }
        scopes.push(cur)
      } else if ((m = line.match(/^déclaration énumération (\S+?)\s*:\s*$/))) {
        cur = { kind: 'enum', name: m[1], doc: doc.join(' '), cases: [] }
        enums.push(cur)
      } else if ((m = line.match(/^déclaration structure (\S+?)\s*:\s*$/))) {
        cur = { kind: 'struct', name: m[1], doc: doc.join(' '), fields: [] }
        structs.push(cur)
      } else if (cur && /^\s+\S/.test(line)) {
        const c = line.match(/^\s+# ?(.*)$/)
        if (c) { fdoc.push(c[1]); continue }
        if (cur.kind === 'scope' && (m = line.match(/^\s+((?:entrée|résultat|interne|contexte)(?:\s+(?:entrée|résultat))?)\s+(\S+)\s+contenu\s+(.+?)\s*$/))) {
          cur.fields.push({ kind: m[1], name: m[2], type: m[3], doc: fdoc.join(' ') })
        } else if (cur.kind === 'enum' && (m = line.match(/^\s+--\s+(\S+)(?:\s+contenu\s+(.+?))?\s*$/))) {
          cur.cases.push({ name: m[1], type: m[2] || '', doc: fdoc.join(' ') })
        } else if (cur.kind === 'struct' && (m = line.match(/^\s+donnée\s+(\S+)\s+contenu\s+(.+?)\s*$/))) {
          cur.fields.push({ name: m[1], type: m[2], doc: fdoc.join(' ') })
        }
        fdoc = []
        continue
      } else if (line.trim() === '') {
        fdoc = []
        doc = []
        continue
      } else {
        cur = null
      }
      doc = []
      fdoc = []
      test = false
    }
  }
  return { scopes, enums, structs }
}

function parseModule(file) {
  const src = fs.readFileSync(file, 'utf8')
  const name = (src.match(/^> Module (\S+)/m) || [])[1]
  const uses = [...src.matchAll(/^> Usage de (\S+)/gm)].map((m) => m[1])
  const title = (src.match(/^## (.+)$/m) || [])[1] || name
  const crumbs = (src.match(/^_(.+)_$/m) || [])[1] || ''
  const lead = (src.split('```')[0].split(/^## .+$/m)[1] || '').replace(/^_.+_$/m, '').trim()
  let summary = (lead.match(/\*\*(.+?)\*\*/s) || [])[1]?.replace(/\s+/g, ' ').trim() || ''
  if (summary === PLACEHOLDER) summary = ''
  const headings = [...src.matchAll(/^### Version (.+?) \| (CELEX \S+|\S+)$/gm)].map((m) => ({ when: m[1], id: m[2] }))
  const blocks = [...src.matchAll(/```catala(?:-metadata)?\n([\s\S]*?)```/g)].map((m) => m[1])
  const d = parseDeclarations(blocks)
  const rel = path.relative(root, file)
  return {
    file, rel, src, name, uses, title, crumbs, summary, headings,
    scopes: d.scopes.filter((s) => !s.test), tests: d.scopes.filter((s) => s.test).length,
    enums: d.enums, structs: d.structs,
  }
}

// ---------------------------------------------------------------- TypeScript

// What the compiled module gives, from src/generated/<Module>.ts: the import
// aliases of the other modules, the interfaces (scope inputs and outputs,
// structures), the enumerations and the functions.
const genCache = new Map()
function gen(name) {
  if (genCache.has(name)) return genCache.get(name)
  const f = path.join(root, 'src', 'generated', `${name}.ts`)
  let info = null
  if (fs.existsSync(f)) {
    const ts = fs.readFileSync(f, 'utf8')
    const imports = {}
    for (const m of ts.matchAll(/^import \* as (\w+) from "\.\/(\w+)\.js"/gm)) imports[m[1]] = m[2]
    const interfaces = {}
    for (const m of ts.matchAll(/^export interface (\w+) \{\n([\s\S]*?)^\}/gm)) {
      interfaces[m[1]] = [...m[2].matchAll(/^\s+readonly (\w+)(\?)?: (.+);$/gm)].map((x) => ({ name: x[1], optional: !!x[2], type: x[3] }))
    }
    const enums = {}
    for (const m of ts.matchAll(/^export type (\w+) =\n((?:\s+\|.*\n)+)/gm)) {
      enums[m[1]] = m[2].split('\n').map((l) => l.match(/R\.Enum<"(\w+)", (.*)>;?\s*$/)).filter(Boolean).map((x) => ({ name: x[1], type: x[2] }))
    }
    const functions = {}
    for (const m of ts.matchAll(/^export function (\w+)\((\w+): (\w+)\): (\w+)/gm)) if (m[2] === `${m[1]}In`) functions[m[1]] = { input: m[3], output: m[4] }
    info = { name, imports, interfaces, enums, functions }
  }
  genCache.set(name, info)
  return info
}

// What the package exports for a module, from src/modules/<Module>.ts: the
// names, and the tables `versions`, `formulaire` and `formulaires`.
function pkgModule(name) {
  const f = path.join(root, 'src', 'modules', `${name}.ts`)
  if (!fs.existsSync(f)) return null
  const ts = fs.readFileSync(f, 'utf8')
  const names = new Set()
  for (const m of ts.matchAll(/export (?:type )?\{([^}]*)\} from/g)) for (const n of m[1].split(',')) if (n.trim()) names.add(n.trim())
  const table = (k) => {
    const m = ts.match(new RegExp(`^export const ${k} = ([\\s\\S]*?) as const$`, 'm'))
    if (!m) return null
    names.add(k)
    return JSON.parse(m[1])
  }
  return { names, versions: table('versions'), formulaire: table('formulaire'), formulaires: table('formulaires') }
}

// The TypeScript name of a Catala name (field, scope, type): accents dropped,
// snake_case to camelCase; matched by key() against the generated names.
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1)

// The anchor of a generated type on its module's page: an enumeration or a
// structure has its own, the input or output of a scope is its function's.
function typeAnchor(info, name) {
  if (!info) return null
  if (info.enums[name]) return `type-${name}`
  for (const [fn, sig] of Object.entries(info.functions)) if (sig.output === name || sig.input === name) return fn
  if (info.interfaces[name]) return `type-${name}`
  return null
}

// A generated type in the terms of the package (Money, CDate, Option<...>),
// other modules' types as Module.Name; as HTML, with links when `link`.
function tsType(t, info, link) {
  const parts = []
  const re = /readonly \(|\)\[\]|R\.(\w+)|(\w+)\.(\w+)|(\w+)|([^\w]+)/g
  let m
  let depth = []
  while ((m = re.exec(t))) {
    if (m[0] === 'readonly (') { depth.push(parts.length); continue }
    if (m[0] === ')[]') { parts.push(link ? '[]' : '[]'); continue }
    if (m[1]) parts.push(link && valeursTypes.has(m[1]) ? `<a href="../api/valeurs.html#${m[1]}">${m[1]}</a>` : m[1])
    else if (m[2] && info.imports[m[2]]) {
      const mod = info.imports[m[2]]
      const a = typeAnchor(gen(mod), m[3])
      parts.push(link ? `<a href="${mod}.html${a ? `#${a}` : ''}">${mod}.${m[3]}</a>` : `${mod}.${m[3]}`)
    } else if (m[4]) {
      const a = info.functions && typeAnchor(info, m[4])
      parts.push(link && a ? `<a href="#${a}">${m[4]}</a>` : m[4])
    } else parts.push(link ? esc(m[0]) : m[0])
  }
  return parts.join('')
}

// A placeholder value of a generated type, built with the helpers of
// @kledg/law/valeurs; `ctx` collects the imports the example needs.
function example(t, info, ctx, indent, hint) {
  t = t.trim()
  const v = (n) => ctx.valeurs.add(n)
  let m
  if (t === 'R.Money') { v('money'); return 'money(0)' }
  if (t === 'R.CDate') { v('date'); return `date('${ctx.day}')` }
  if (t === 'R.Decimal') { v('decimal'); return `decimal('0')` }
  if (t === 'R.Integer') { v('integer'); return `integer(${hint === 'millesime' && ctx.millesime ? ctx.millesime : 0})` }
  if (t === 'R.Duration') { v('Duration'); return 'new Duration(0, 0, 0)' }
  if (t === 'R.Unit') { v('UNIT'); return 'UNIT' }
  if (t === 'boolean') return 'false'
  if (/^R\.Option<.+>$/.test(t)) { v('absent'); return 'absent' }
  if (/^readonly \(.+\)\[\]$/.test(t)) return '[]'
  if ((m = t.match(/^(?:(\w+)\.)?(\w+)$/))) {
    const owner = m[1] ? info.imports[m[1]] : info.name
    const oinfo = owner && gen(owner)
    if (!oinfo) throw new Error(`no generated module for type ${t}`)
    ctx.modules.add(owner)
    if (oinfo.enums[m[2]]) {
      const cases = oinfo.enums[m[2]]
      const c = cases.find((x) => x.name !== 'AucunTexte') || cases[0]
      return `${owner}.${m[2]}.${c.name}(${example(c.type, oinfo, ctx, indent)})`
    }
    if (oinfo.interfaces[m[2]]) {
      const pad = ' '.repeat(indent + 2)
      const fields = oinfo.interfaces[m[2]].map((f) => `${pad}${f.name}: ${example(f.type, oinfo, ctx, indent + 2)},`)
      return fields.length ? `{\n${fields.join('\n')}\n${' '.repeat(indent)}}` : '{}'
    }
  }
  throw new Error(`no example for type ${t}`)
}

// How to read an output of a type back as a plain value.
function reader(t) {
  if (t === 'R.Money') return ['cents', 'number of cents']
  if (t === 'R.Decimal') return ['decimalOf', 'number']
  if (t === 'R.CDate') return ['isoDate', 'yyyy-mm-dd']
  if (t === 'R.Integer') return ['int', 'number']
  if (/^R\.Option</.test(t)) return ['optional', 'value or null']
  return null
}

function exampleCall(mod, fn, inputs, outputs, info) {
  const ctx = { valeurs: new Set(), modules: new Set([mod.name]), day: '2026-12-31', millesime: mod.millesimes?.at(-1) }
  const args = inputs.map((f) => `  ${f.name}: ${example(f.type, info, ctx, 2, /^millesimeIn$/.test(f.name) ? 'millesime' : null)},`)
  const reads = []
  for (const o of outputs.slice(-3)) {
    const r = reader(o.type)
    if (r) { ctx.valeurs.add(r[0]); reads.push(`${r[0]}(result.${o.name}) // ${r[1]}`) }
    else reads.push(`result.${o.name}`)
  }
  const imports = []
  if (ctx.valeurs.size) imports.push(`import { ${[...ctx.valeurs].sort().join(', ')} } from '@kledg/law/valeurs'`)
  for (const m of [...ctx.modules].sort((a, b) => (a === mod.name ? -1 : b === mod.name ? 1 : a.localeCompare(b)))) imports.push(`import * as ${m} from '@kledg/law/${m}'`)
  const call = args.length ? `// Placeholder values: put yours.\nconst result = ${mod.name}.${fn}({\n${args.join('\n')}\n})` : `const result = ${mod.name}.${fn}({})`
  return { code: `${imports.join('\n')}\n\n${call}\n${reads.join('\n')}`, modules: ctx.modules }
}

function highlightTs(code) {
  const re = /(\/\/[^\n]*)|('(?:[^'\\]|\\.)*')|\b(import|from|const|as|new|false|true)\b|\b(\d+)\b/g
  let outp = ''
  let last = 0
  let m
  while ((m = re.exec(code))) {
    outp += esc(code.slice(last, m.index))
    const cls = m[1] ? 'cm' : m[2] ? 'str' : m[3] ? 'kw' : 'lit'
    outp += `<span class="${cls}">${esc(m[0])}</span>`
    last = re.lastIndex
  }
  return outp + esc(code.slice(last))
}

// ---------------------------------------------------------------- domains

// The domains of the index, in order, each with its subgroups: what a user
// looks for (corporate tax, VAT, payroll), from the path, the title and the
// headings of the module.
const DOMAINS = [
  ['is', 'Corporate tax (IS)', 'Impôt sur les sociétés: rates, base, instalments, group regimes.'],
  ['ir', 'Income tax and business profits', 'Impôt sur le revenu, BIC, BNC, depreciation, credits.'],
  ['vat', 'VAT', 'TVA: rates, exemptions, deduction, returns, e-invoicing (CGI and CIBS).'],
  ['payroll', 'Payroll and social security', 'Code du travail, sécurité sociale, ceilings, minimum wage, payroll taxes.'],
  ['local', 'Local taxes', 'CFE, CVAE, property taxes, TASCOM and other local levies.'],
  ['other', 'Other taxes and duties', 'Registration duties, excise, mobility and environmental taxes, other levies.'],
  ['procedure', 'Tax procedure, payment and penalties', 'Filing and payment dates, late interest, penalties, audits, limitation.'],
  ['company', 'Company and commercial law', 'Code de commerce, civil code, payment terms, interest rates, company size.'],
  ['accounting', 'Accounting standards (ANC)', 'Plan comptable général and the other ANC regulations.'],
  ['forms', 'Tax and social forms', 'DGFiP and other forms, part by part and millésime by millésime.'],
  ['accords', 'Collective agreements', 'Agreements and joint texts: AGIRC-ARRCO, unemployment insurance, conventions.'],
  ['eu', 'Texts of the European Union', 'Treaties, the VAT directive and its implementing regulation, the withdrawal and EEA agreements.'],
  ['openfisca', 'OpenFisca comparisons', 'Parameters compared with OpenFisca (tests only, never a source; not in the package).'],
]

function domainOf(mod) {
  const r = mod.rel
  const hay = fold(`${r} ${mod.title} ${mod.crumbs}`)
  const has = (...words) => words.some((w) => hay.includes(w))
  if (r.startsWith('test/openfisca/')) return 'openfisca'
  if (r.startsWith('formulaires/')) return 'forms'
  if (r.startsWith('accords/')) return 'accords'
  if (r.startsWith('eu/')) return 'eu'
  if (r.startsWith('normes/')) return 'accounting'
  if (has('code_du_travail', 'code_de_la_securite_sociale', 'plafond de la securite sociale', 'salaire minimum', 'avantages en nature',
    'declaration sociale', 'dette sociale', 'taxe sur les salaires', 'partage de la valeur', 'bulletin de paie', 'participation des employeurs')) return 'payroll'
  if (r.startsWith('codes/code_general_des_impots/livre_2/') || r.startsWith('codes/livre_des_procedures_fiscales/') || has('recouvrement de l\'impot')) return 'procedure'
  if (has('valeur ajoutee', 'facturation electronique', 'recodification de la tva')) return 'vat'
  if (has('impot sur les societes', 'benefices des societes', 'grandes entreprises')) return 'is'
  if (has('impot sur le revenu', 'amortissement degressif')) return 'ir'
  if (r.startsWith('codes/code_general_des_impots/livre_1/partie_2/') || has('collectivites locales', 'code_general_des_collectivites', 'surfaces commerciales', 'valeur ajoutee des entreprises', 'cotisation fonciere')) return 'local'
  if (r.startsWith('codes/code_general_des_impots/livre_1/partie_3/')) return 'procedure'
  if (has('code_de_commerce', 'code_civil', 'code_monetaire', 'interet legal', 'code de la consommation', 'societe civile', 'economie numerique', 'categorie d\'appartenance', 'code_de_l_entree')) return 'company'
  return 'other'
}

function subgroupOf(mod, domain) {
  if (domain === 'forms') return mod.rel.split('/').slice(0, 3).join('/')
  if (domain === 'openfisca') return 'OpenFisca'
  if (mod.rel.startsWith('codes/textes_non_codifies/')) {
    const kind = mod.rel.split('/')[2]
    return { arretes: 'Arrêtés', avis: 'Avis', decrets: 'Décrets', lois: 'Lois', ordonnances: 'Ordonnances' }[kind] || 'Textes non codifiés'
  }
  return mod.title.split(/, (?:article|paragraphe|annexe [^,]*, article) /)[0].replace(/, version du .*/, '')
}

// ---------------------------------------------------------------- Markdown

// One Marked for every page: headings get GitHub-like ids, and the links of
// a page written from `ctx.from` (a file of the repository) are rewritten.
const ctx = { from: '', depth: 0, slugs: new Map() }
const guidePath = new Map() // repository path of a guide -> its page under guide/
const moduleByRel = new Map()
function slug(text) {
  const base = text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-')
  const n = ctx.slugs.get(base) || 0
  ctx.slugs.set(base, n + 1)
  return n ? `${base}-${n}` : base
}
function rewriteHref(href) {
  if (!href || /^(mailto:|#|data:)/.test(href)) return href
  if (href.startsWith(SITE)) return '../'.repeat(ctx.depth) + href.slice(SITE.length)
  if (/^[a-z]+:/i.test(href)) return href
  const [p, hash] = href.split('#')
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.from), decodeURI(p))).replace(/\/$/, '')
  const up = '../'.repeat(ctx.depth)
  const anchor = hash !== undefined ? `#${hash}` : ''
  if (guidePath.has(target)) return `${up}guide/${guidePath.get(target)}${anchor}`
  if (target.endsWith('.catala_fr')) {
    const m = moduleByRel.get(target)
    if (!m) { fail(`${ctx.from}: link to ${href}: no Catala module at ${target}`); return href }
    return `${up}catala/${m.name}.html${anchor}`
  }
  if (target.startsWith('..') || !fs.existsSync(path.join(root, target))) { fail(`${ctx.from}: broken link ${href} (${target} does not exist)`); return href }
  const kind = fs.statSync(path.join(root, target)).isDirectory() ? 'tree' : 'blob'
  return `${REPO}/${kind}/main/${target}${anchor}`
}
const md = new Marked({
  gfm: true,
  walkTokens(token) {
    if (token.type === 'link') token.href = rewriteHref(token.href)
    if (token.type === 'image' && !/^[a-z]+:/i.test(token.href)) {
      // A picture of the repository is copied to _site/media.
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.from), token.href))
      if (!fs.existsSync(path.join(root, target))) { fail(`${ctx.from}: missing image ${token.href}`); return }
      fs.mkdirSync(path.dirname(path.join(out, 'media', target)), { recursive: true })
      fs.copyFileSync(path.join(root, target), path.join(out, 'media', target))
      token.href = `${'../'.repeat(ctx.depth)}media/${target}`
    }
  },
  renderer: {
    // No request leaves the site: an image from elsewhere (a badge) shows
    // its text instead.
    image({ href, text }) {
      if (/^https?:/.test(href)) return `<span class="chip">${esc(text)}</span>`
      return `<img src="${esc(href)}" alt="${esc(text)}">`
    },
    code({ text, lang }) {
      const l = (lang || '').split(/\s/)[0]
      const body = /^(ts|typescript|js|javascript|mjs)$/.test(l) ? highlightTs(text) : /^catala/.test(l) ? highlightCatala(text) : esc(text)
      return `<pre${l ? ` class="lang-${esc(l)}"` : ''}><code>${body}</code></pre>\n`
    },
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens)
      const id = slug(html.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"'))
      return `<h${depth} id="${esc(id)}">${html}<a class="anchor" href="#${esc(id)}" aria-label="Link to this section">#</a></h${depth}>\n`
    },
  },
})
function renderMarkdown(text, from, depth, slugs = new Map()) {
  ctx.from = from
  ctx.depth = depth
  ctx.slugs = slugs
  return md.parse(text)
}

// ---------------------------------------------------------------- pages

const NAV = [['guide', 'Guide', 'guide/index.html'], ['modules', 'Modules', 'index.html'], ['api', 'API', 'api/index.html']]
function page({ title, body, depth = 0, nav = '', description = '' }) {
  const up = '../'.repeat(depth)
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · @kledg/law ${pkg.version}</title>
<meta name="description" content="${esc(description || 'Reference of @kledg/law: French tax, accounting, payroll and commercial law written in Catala next to the text of the law, compiled to TypeScript.')}">
<script>try{var t=localStorage.getItem('theme');if(t&&t!=='auto')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<link rel="stylesheet" href="${up}assets/site.css"></head><body>
<header class="top"><a class="brand" href="${up}index.html">@kledg/law<small>${pkg.version}</small></a>
<nav>${NAV.map(([k, l, h]) => `<a href="${up}${h}"${k === nav ? ' class="on"' : ''}>${l}</a>`).join('')}<a href="${REPO}">GitHub</a></nav>
${nav === 'modules' && depth === 0 ? '<span style="margin-left:auto"></span>' : `<form action="${up}index.html" method="get" role="search"><input type="search" name="q" placeholder="Search modules, articles, functions" aria-label="Search modules"></form>`}
<button class="theme" id="theme" type="button" title="Theme: auto, light or dark">Auto</button></header>
${body}
<footer class="foot">@kledg/law ${pkg.version} · AGPL-3.0-only · law content in French, as published · <a href="${REPO}">${REPO.replace('https://', '')}</a></footer>
<script src="${up}assets/site.js"></script></body></html>`
}

const table = (head, rows) => rows.length ? `<div class="tablewrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : ''
const legifrance = (id) => {
  // A text of the European Union (eu/): its version on EUR-Lex.
  const celex = id.match(/^CELEX (\S+)$/)
  if (celex) return `https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:${celex[1]}`
  const m = id.match(/^(LEGIARTI|JORFARTI|KALIARTI)\d+$/)
  if (!m) return null
  return { LEGIARTI: 'https://www.legifrance.gouv.fr/codes/article_lc/', JORFARTI: 'https://www.legifrance.gouv.fr/jorf/article_jo/', KALIARTI: 'https://www.legifrance.gouv.fr/conv_coll/article/' }[m[1]] + id
}
const fmtDay = (d) => d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''

// The scopes of a module with their TypeScript side.
function scopeModels(mod) {
  const info = gen(mod.name)
  return mod.scopes.map((s) => {
    const fn = lowerFirst(s.name.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''))
    const tsFn = info && Object.keys(info.functions).find((f) => key(f) === key(fn))
    const sig = tsFn && info.functions[tsFn]
    const inIf = sig ? info.interfaces[sig.input] || [] : []
    const outIf = sig ? info.interfaces[sig.output] || [] : []
    const match = (f, list, suffix) => list.find((x) => key(x.name) === key(f.name) + suffix) || list.find((x) => tsKey(x.name.replace(/In$/, suffix ? '' : 'In')) === key(f.name))
    const inputs = s.fields.filter((f) => /entrée|contexte/.test(f.kind)).map((f) => ({ ...f, ts: match(f, inIf, 'in') }))
    const outputs = s.fields.filter((f) => /résultat/.test(f.kind)).map((f) => ({ ...f, ts: match(f, outIf, '') }))
    return { ...s, fn: tsFn, sig, inputs, outputs, inIf, outIf, exported: !!(tsFn && mod.pkg?.names.has(tsFn)) }
  })
}

function fieldRows(fields, info) {
  return fields.map((f) => `<tr><td class="ts">${f.ts ? `<code>${esc(f.ts.name)}${f.ts.optional ? '?' : ''}</code>` : '<span class="muted">-</span>'}<div class="cat" title="Catala name">${esc(f.name)}</div></td><td class="ty">${f.ts ? `<code>${tsType(f.ts.type, info, true)}</code>` : `<code>${esc(f.type)}</code>`}</td><td class="doc">${esc(f.doc)}</td></tr>`)
}

function modulePage(mod, ctxAll) {
  const info = gen(mod.name)
  const scopes = scopeModels(mod)
  const exported = !!mod.pkg
  if (exported && !info) throw new Error('exported by the package but src/generated has no file for it')
  for (const s of scopes) {
    if (exported && !s.fn) fail(`${mod.name}: scope ${s.name} has no function in src/generated/${mod.name}.ts`)
    else if (exported && !s.exported) fail(`${mod.name}: ${s.fn} is not exported by src/modules/${mod.name}.ts`)
    for (const f of [...s.inputs, ...s.outputs]) if (exported && s.fn && !f.ts) fail(`${mod.name}: ${s.name}.${f.name} has no TypeScript field`)
  }

  // Scopes as functions.
  let examples = 0
  const scopeHtml = scopes.map((s) => {
    let ex = ''
    if (exported && s.fn) {
      const call = exampleCall(mod, s.fn, s.inIf, s.outIf, info)
      ctxAll.examples.push({ module: mod.name, fn: s.fn, code: call.code })
      examples++
      ex = `<h4>Example</h4><pre><code>${highlightTs(call.code)}</code></pre>`
    }
    const anchorCat = s.fn && s.fn !== s.name ? `<span id="${esc(s.name)}"></span>` : ''
    return `<section class="scope" id="${esc(s.fn || s.name)}">${anchorCat}<h3>${s.fn ? `<code>${mod.name}.${s.fn}</code>` : `<code>${esc(s.name)}</code>`}<span class="cat">${esc(s.name)}</span><a class="anchor" href="#${esc(s.fn || s.name)}">#</a></h3>
${s.doc ? `<p class="muted">${esc(s.doc)}</p>` : ''}${s.sig ? `<div class="sig">${s.fn}(input: ${s.sig.input}): ${s.sig.output}</div>` : ''}
${s.inputs.length ? `<h4>Input</h4>${table(['Field (Catala below)', 'Type', 'Description'], fieldRows(s.inputs, info || {}))}` : '<h4>Input</h4><p class="muted small">None.</p>'}
${s.outputs.length ? `<h4>Output</h4>${table(['Field (Catala below)', 'Type', 'Description'], fieldRows(s.outputs, info || {}))}` : ''}
${ex}</section>`
  }).join('')

  // Enumerations and structures.
  const typeHtml = [
    ...mod.enums.map((e) => {
      const tsName = info && Object.keys(info.enums).find((n) => key(n) === key(e.name))
      const cases = info?.enums[tsName] || []
      const rows = e.cases.map((c) => {
        const t = cases.find((x) => key(x.name) === key(c.name))
        const payload = t && t.type !== 'R.Unit' ? tsType(t.type, info, true) : ''
        return `<tr><td class="ts"><code>${esc(t ? `${tsName}.${t.name}(${payload ? '…' : 'UNIT'})` : c.name)}</code><div class="cat" title="Catala name">${esc(c.name)}</div></td><td class="ty">${payload ? `<code>${payload}</code>` : '<span class="muted">-</span>'}</td><td class="doc">${esc(c.doc)}</td></tr>`
      })
      return `<section id="type-${esc(tsName || e.name)}"><h3>enum <code>${esc(tsName || e.name)}</code> <span class="muted small">${esc(e.name)}</span></h3>${e.doc ? `<p class="muted">${esc(e.doc)}</p>` : ''}${table(['Case (Catala below)', 'Payload', 'Description'], rows)}</section>`
    }),
    ...mod.structs.map((st) => {
      const tsName = info && Object.keys(info.interfaces).find((n) => key(n) === key(st.name))
      const fields = info?.interfaces[tsName] || []
      const rows = st.fields.map((f) => ({ ...f, ts: fields.find((x) => key(x.name) === key(f.name)) || fields.find((x) => tsKey(x.name) === key(f.name)) }))
      return `<section id="type-${esc(tsName || st.name)}"><h3>structure <code>${esc(tsName || st.name)}</code> <span class="muted small">${esc(st.name)}</span></h3>${st.doc ? `<p class="muted">${esc(st.doc)}</p>` : ''}${table(['Field (Catala below)', 'Type', 'Description'], fieldRows(rows, info || {}))}</section>`
    }),
  ].join('')

  // Versions, as a timeline.
  let versions = []
  if (mod.pkg?.versions && Object.keys(mod.pkg.versions).length) {
    versions = Object.entries(mod.pkg.versions).map(([tag, v]) => ({ tag, source: v.source, url: v.url, from: v.from, to: v.to }))
  } else {
    versions = mod.headings.map((h) => ({ tag: '', source: h.id, url: legifrance(h.id), label: h.when }))
  }
  const versionHtml = versions.length ? `<ol class="timeline">${versions.map((v) => {
    const now = v.from ? v.from <= TODAY && (!v.to || TODAY < v.to) : false
    const when = v.label ? esc(v.label) : v.from && v.to ? `${fmtDay(v.from)} to ${fmtDay(v.to)}` : v.from ? `From ${fmtDay(v.from)}` : 'Undated'
    return `<li class="${now ? 'now' : ''}"><span class="when">${when}</span> ${now ? '<span class="chip ok">in force today</span>' : ''}<br>${v.url ? `<a href="${esc(v.url)}">${esc(v.source)}</a>` : `<span class="muted">${esc(v.source)}</span>`}${v.tag ? ` <span class="muted small">· Texte.<code>${esc(v.tag)}</code></span>` : ''}</li>`
  }).join('')}</ol>` : ''

  // Form and millésimes.
  let formHtml = ''
  const fm = mod.pkg?.formulaire
  const fms = mod.pkg?.formulaires
  const formFacts = (f) => `<div class="facts">
<div class="fact"><b>Form</b>${esc(f.form)}${f.millesime ? `, millésime ${f.millesime}` : ''}<br><span class="muted">${esc(f.formTitle || '')}</span></div>
<div class="fact"><b>Part</b>${esc(f.title || f.part || '')}${f.part ? ` <span class="muted small">(${esc(f.part)})</span>` : ''}</div>
${f.cerfa || f.url ? `<div class="fact"><b>Form PDF</b>${f.url ? `<a href="${esc(f.url)}">cerfa ${esc(f.cerfa || '')}</a>` : esc(f.cerfa)}</div>` : ''}
${f.notice || f.noticeUrl ? `<div class="fact"><b>Notice</b>${f.noticeUrl ? `<a href="${esc(f.noticeUrl)}">n° ${esc(f.notice || '')}</a>` : esc(f.notice)}</div>` : ''}
${f.files?.length ? `<div class="fact"><b>Pages quoted</b>${f.files.map((x) => `${x.url ? `<a href="${esc(x.url)}">${esc(x.file)}</a>` : esc(x.file)} p. ${x.pages[0]}${x.pages[1] !== x.pages[0] ? `-${x.pages[1]}` : ''}`).join('<br>')}</div>` : ''}
${f.retrieved ? `<div class="fact"><b>Retrieved</b>${esc(f.retrieved)} from ${esc(f.site || '')}</div>` : ''}</div>`
  if (fm) formHtml = formFacts(fm)
  if (fms) {
    const rows = Object.entries(fms).map(([y, f]) => {
      const m = ctxAll.formModule(f, mod)
      return `<tr><td><b>${esc(y)}</b></td><td>${m ? `<a href="${m.name}.html">${m.name}</a>` : '<span class="muted">-</span>'}</td><td>${f.url ? `<a href="${esc(f.url)}">cerfa ${esc(f.cerfa || '')}</a>` : esc(f.cerfa || '')}</td><td>${f.noticeUrl ? `<a href="${esc(f.noticeUrl)}">notice ${esc(f.notice || '')}</a>` : esc(f.notice || '')}</td><td class="muted">${esc(f.formTitle || '')}</td></tr>`
    })
    formHtml += `<p class="muted small">This module dispatches on <code>millesimeIn</code> to the module of each millésime; <code>${mod.name}.millesimesDisponibles({})</code> lists them.</p>${table(['Millésime', 'Module', 'Form', 'Notice', 'Title'], rows)}`
  }

  // Uses and used by.
  const link = (n) => ctxAll.byName.has(n) ? `<a href="${n}.html">${n}</a> <span class="muted small">${esc(ctxAll.byName.get(n).title)}</span>` : `<code>${esc(n)}</code>`
  const usedBy = ctxAll.usedBy.get(mod.name) || []
  const related = (mod.uses.length || usedBy.length) ? `<div class="facts">${mod.uses.length ? `<div class="fact"><b>Uses (${mod.uses.length})</b>${mod.uses.map(link).join('<br>')}</div>` : ''}${usedBy.length ? `<div class="fact"><b>Used by (${usedBy.length})</b>${usedBy.slice(0, 40).map(link).join('<br>')}${usedBy.length > 40 ? `<br><span class="muted">and ${usedBy.length - 40} more</span>` : ''}</div>` : ''}</div>` : ''

  // The text of the law and the rules, as in the source.
  const pieces = mod.src.replace(/^> Module .+\n/, '').replace(/^> Usage de .+\n/gm, '').replace(/^## .+\n/m, '').replace(/^_.+_\n/m, '').split(/(```catala(?:-metadata)?\n[\s\S]*?```)/)
  // Ids of the page itself, and of its types and scopes, kept from the headings.
  const slugs = new Map(['form', 'functions', 'types', 'versions', 'related', 'text'].map((r) => [r, 1]))
  for (const s of scopes) slugs.set((s.fn || s.name).toLowerCase(), 1)
  let text = ''
  for (const p of pieces) {
    const m = p.match(/^```(catala(?:-metadata)?)\n([\s\S]*?)```$/)
    if (m) { text += `<pre class="${m[1]}"><code>${highlightCatala(m[2].replace(/\n$/, ''))}</code></pre>`; continue }
    const mdText = p.replace(/^### Version (.+?) \| (CELEX \S+|\S+)$/gm, (_, w, id) => `### Version ${w} · ${legifrance(id) ? `[${id}](${legifrance(id)})` : id}`)
    text += renderMarkdown(mdText, mod.rel, 1, slugs)
  }

  const dom = DOMAINS.find((d) => d[0] === mod.domain)
  const current = versions.find((v) => v.from && v.from <= TODAY && (!v.to || TODAY < v.to))
  const facts = `<div class="facts">
${exported ? `<div class="fact"><b>Import</b><code>import * as ${mod.name} from '@kledg/law/${mod.name}'</code></div>` : '<div class="fact"><b>Package</b>Not exported: comparison tests only.</div>'}
<div class="fact"><b>Source</b><a href="${REPO}/blob/main/${mod.rel}">${esc(mod.rel.split('/').slice(-2).join('/'))}</a> on GitHub</div>
${current ? `<div class="fact"><b>In force today</b>${current.url ? `<a href="${esc(current.url)}">${esc(current.source)}</a>` : esc(current.source)}, since ${fmtDay(current.from)}</div>` : ''}
</div>`
  const toc = [
    formHtml && ['form', fm ? 'Form' : 'Millésimes'],
    scopes.length && ['functions', `Functions (${scopes.length})`],
    ...scopes.map((s) => [s.fn || s.name, s.fn || s.name, true]),
    typeHtml && ['types', `Types (${mod.enums.length + mod.structs.length})`],
    versionHtml && ['versions', `Versions (${versions.length})`],
    related && ['related', 'Uses and used by'],
    ['text', 'Law text and rules'],
  ].filter(Boolean)
  const body = `<div class="wrap"><div class="layout toc"><main class="article wide">
<div class="crumbs"><a href="../index.html#${mod.domain}">${esc(dom[1])}</a>${mod.crumbs ? ` · ${esc(mod.crumbs)}` : ''}</div>
<h1>${esc(mod.title)}</h1>
<div class="chips"><span class="chip acc">${mod.name}</span>${scopes.length ? `<span class="chip">${scopes.length} function${scopes.length > 1 ? 's' : ''}</span>` : ''}${mod.tests ? `<span class="chip">${mod.tests} Catala test${mod.tests > 1 ? 's' : ''}</span>` : ''}${versions.length ? `<span class="chip">${versions.length} version${versions.length > 1 ? 's' : ''}</span>` : ''}</div>
${mod.summary ? `<p class="lead">${esc(mod.summary)}</p>` : ''}
${facts}
${formHtml ? `<h2 id="form">${fm ? 'Form' : 'Millésimes'}</h2>${formHtml}` : ''}
${scopes.length ? `<h2 id="functions">Functions</h2><p class="muted small">Each scope of the module is a function taking its inputs (TypeScript names end in <code>In</code>) and returning its outputs. Amounts are <a href="../api/valeurs.html#Money"><code>Money</code></a> in cents, rates <a href="../api/valeurs.html#Decimal"><code>Decimal</code></a> fractions (0.25 for 25 %), days <a href="../api/valeurs.html#CDate"><code>CDate</code></a>; build and read them with <a href="../api/valeurs.html"><code>@kledg/law/valeurs</code></a>.</p>${scopeHtml}` : ''}
${typeHtml ? `<h2 id="types">Types</h2>${typeHtml}` : ''}
${versionHtml ? `<h2 id="versions">Versions</h2>${mod.pkg?.versions && Object.keys(mod.pkg.versions).length ? `<p class="muted small"><code>${mod.name}.versions</code> holds them; <a href="../api/valeurs.html#textInForce"><code>textInForce(${mod.name}, day)</code></a> gives the one in force on a day.</p>` : ''}${versionHtml}` : ''}
${related ? `<h2 id="related">Uses and used by</h2>${related}` : ''}
<h2 id="text">Law text and rules</h2><div class="law prose">${text}</div>
</main><aside class="side right"><h4>On this page</h4><ul>${toc.map(([id, l, sub]) => `<li${sub ? ' class="sub"' : ''}><a href="#${esc(id)}">${esc(l)}</a></li>`).join('')}</ul></aside></div></div>`
  return { html: page({ title: mod.title, body, depth: 1, nav: 'modules', description: mod.summary || mod.title }), examples }
}

function indexPage(mods) {
  const byDomain = new Map(DOMAINS.map((d) => [d[0], new Map()]))
  for (const m of mods) {
    const g = byDomain.get(m.domain)
    const sub = subgroupOf(m, m.domain)
    if (!g.has(sub)) g.set(sub, [])
    g.get(sub).push(m)
  }
  const formLabel = (folder, ms) => {
    const f = ms.map((m) => m.pkg?.formulaire || Object.values(m.pkg?.formulaires || {})[0]).find(Boolean)
    return f ? `${f.form} · ${f.formTitle}` : folder.split('/').pop().replace(/_/g, '-').toUpperCase()
  }
  const item = (m) => {
    const fns = m.scopeFns
    const q = fold([m.name, m.title, m.summary, m.crumbs, ...m.scopes.map((s) => s.name), ...fns].join(' '))
    return `<li data-q="${esc(q)}"><a class="t" href="catala/${m.name}.html">${esc(m.title)}</a><span class="name">${m.name}</span>${m.summary ? `<div class="s">${esc(m.summary)}</div>` : ''}${fns.length ? `<div class="fns">${fns.slice(0, 5).map(esc).join(' · ')}${fns.length > 5 ? ` · +${fns.length - 5}` : ''}</div>` : ''}</li>`
  }
  const sections = DOMAINS.filter(([id]) => byDomain.get(id).size).map(([id, label, desc]) => {
    const subs = [...byDomain.get(id).entries()].map(([s, ms]) => [id === 'forms' ? formLabel(s, ms) : s, ms.sort((a, b) => collator.compare(a.title, b.title))]).sort((a, b) => collator.compare(a[0], b[0]))
    const n = subs.reduce((k, [, ms]) => k + ms.length, 0)
    const inner = subs.length === 1
      ? `<ul class="mods">${subs[0][1].map(item).join('')}</ul>`
      : subs.map(([s, ms]) => `<details class="sub"><summary>${esc(s)}<span class="chip" data-total="${ms.length}">${ms.length}</span></summary><ul class="mods">${ms.map(item).join('')}</ul></details>`).join('')
    return `<details class="domain" id="${id}"><summary><span class="label">${esc(label)}</span> <span class="desc">${esc(desc)}</span><span class="chip" data-total="${n}">${n}</span></summary><div class="body">${inner}</div></details>`
  }).join('')
  const counts = DOMAINS.filter(([id]) => byDomain.get(id).size).map(([id, label]) => `<li><a href="#${id}">${esc(label)}<span class="n">${[...byDomain.get(id).values()].reduce((k, ms) => k + ms.length, 0)}</span></a></li>`).join('')
  const nScopes = mods.reduce((n, m) => n + m.scopes.length, 0)
  const body = `<div class="wrap"><div class="layout"><aside class="side"><h4>Domains</h4><ul>${counts}</ul><h4>Start here</h4><ul><li><a href="guide/index.html">Overview</a></li>${guides.filter((g) => g.section === 'Use').slice(1).map((g) => `<li><a href="guide/${g.page}">${esc(g.title)}</a></li>`).join('')}<li><a href="api/index.html">API</a></li></ul></aside>
<main class="article wide"><div class="hero"><h1>French law as code</h1>
<p class="lead">@kledg/law ${pkg.version} holds French tax, accounting, payroll and commercial law as Catala rules written next to the text of each article, compiled to TypeScript. Each module below is an article (or a part of a form): import it from <code>@kledg/law/&lt;Module&gt;</code> and call its functions.</p>
<div class="cards"><a class="card" href="guide/index.html"><b>Guide</b><span>What the package holds, how to install it and call a rule.</span></a><a class="card" href="#modules"><b>Modules</b><span>${mods.length} modules, ${nScopes} functions, by domain.</span></a><a class="card" href="api/index.html"><b>API</b><span>How the package is laid out, and the reference of <code>@kledg/law/valeurs</code> and <code>@kledg/law/plan-comptable</code>.</span></a></div></div>
<div class="searchbox" id="modules"><input type="search" id="q" placeholder="Search: article, notion or function (franchise, acompte, 219, impotSurLesSocietes)" aria-label="Search modules" autocomplete="off"><div class="count" id="count"></div></div>
${sections}<div class="empty" id="empty">No module matches. Try fewer or shorter words.</div></main></div></div>`
  return page({ title: 'Reference', body, nav: 'modules' })
}

// ---------------------------------------------------------------- guides

// The guide pages, in this order; a docs/*.md not listed comes last under
// "More", in alphabetical order. docs/README.md is the table of contents of
// docs/, which the sidebar replaces.
const GUIDE_ORDER = [
  ['README.md', 'Use'], ['docs/getting-started.md', 'Use'], ['docs/concepts.md', 'Use'], ['docs/cookbook.md', 'Use'],
  ['docs/package.md', 'Use'], ['docs/glossary.md', 'Use'],
  ['CONTRIBUTING.md', 'Contribute'], ['docs/layout.md', 'Contribute'], ['docs/conventions.md', 'Contribute'],
  ['docs/writing-rules.md', 'Contribute'], ['docs/sources.md', 'Contribute'], ['docs/openfisca.md', 'Contribute'],
  ['docs/development.md', 'Contribute'],
]
const SECTIONS = { Use: 'Using the package', Contribute: 'Contributing', More: 'More' }
function guideList() {
  const docs = fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => `docs/${f}`)
  const listed = GUIDE_ORDER.filter(([f]) => fs.existsSync(path.join(root, f)))
  const extra = docs.filter((f) => !GUIDE_ORDER.some(([g]) => g === f)).sort().map((f) => [f, 'More'])
  return [...listed, ...extra].map(([file, section]) => {
    const text = read(file)
    const title = file === 'README.md' ? 'Overview' : (text.match(/^# (.+)$/m) || [])[1]?.replace(/[`*]/g, '') || path.basename(file, '.md')
    const page = file === 'README.md' ? 'index.html' : file === 'CONTRIBUTING.md' ? 'contributing.html' : `${path.basename(file, '.md')}.html`
    return { file, section, title, page, text }
  })
}
const guides = guideList()
for (const g of guides) guidePath.set(g.file, g.page)
guidePath.set('docs/README.md', 'index.html')
guidePath.set('docs', 'index.html')

function guidePage(g) {
  const content = renderMarkdown(g.text, g.file, 1)
  const h2 = [...content.matchAll(/<h2 id="([^"]+)">(.*?)<a class="anchor"/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, '')])
  const nav = Object.keys(SECTIONS).filter((s) => guides.some((x) => x.section === s)).map((s) => `<h4>${SECTIONS[s]}</h4><ul>${guides.filter((x) => x.section === s).map((x) => `<li><a href="${x.page}"${x === g ? ' class="on"' : ''}>${esc(x.title)}</a></li>`).join('')}</ul>`).join('')
  const i = guides.indexOf(g)
  const pager = `<div class="facts" style="margin-top:40px">${i > 0 ? `<a class="fact" href="${guides[i - 1].page}"><b>Previous</b>${esc(guides[i - 1].title)}</a>` : '<span></span>'}${i < guides.length - 1 ? `<a class="fact" style="text-align:right" href="${guides[i + 1].page}"><b>Next</b>${esc(guides[i + 1].title)}</a>` : ''}</div>`
  const body = `<div class="wrap"><div class="layout both"><aside class="side">${nav}<h4>Reference</h4><ul><li><a href="../index.html">Modules by domain</a></li><li><a href="../api/index.html">API</a></li></ul></aside>
<main class="article prose">${content}<p class="muted small">Edit this page: <a href="${REPO}/blob/main/${g.file}">${g.file}</a></p>${pager}</main>
<aside class="side right">${h2.length ? `<h4>On this page</h4><ul>${h2.map(([id, t]) => `<li><a href="#${esc(id)}">${t}</a></li>`).join('')}</ul>` : ''}</aside></div></div>`
  return page({ title: g.title, body, depth: 1, nav: 'guide' })
}

// ---------------------------------------------------------------- API

// The hand-written subpaths of the package, read with the TypeScript
// compiler: every export with its declaration and doc comment, in groups.
// An export missing from the groups, or with no doc comment and no entry in
// RUNTIME_DOCS, fails the build, so the reference stays complete.
const API_PAGES = [
  {
    sub: 'valeurs', file: 'src/valeurs.ts', page: 'valeurs.html',
    groups: [
      ['amounts', 'Amounts', 'An amount is a `Money`, a bigint of cents: 123,45 € is `12_345n`.', ['Money', 'money', 'cents']],
      ['dates', 'Dates and durations', 'A day is a `CDate`, built from `yyyy-mm-dd` and read back the same way.', ['CDate', 'date', 'isoDate', 'Duration']],
      ['decimals', 'Rates and decimals', 'A rate or a quantity is an exact fraction, a `Decimal`: 25 % is `1/4`, never a float.', ['Decimal', 'decimal', 'decimalOf', 'percentOf']],
      ['integers', 'Integers', 'A whole number (months, a millésime, a count) is an `Integer`, a bigint.', ['Integer', 'integer', 'int']],
      ['options', 'Optional values', 'An input or output that may be missing is an `Option`.', ['Option', 'option', 'optional', 'present', 'absent']],
      ['enumerations', 'Enumerations', 'A case of an enumeration is a constructor of its module, `Cgi_219.DureeExercice.MoisEntiers(integer(12))`; a case without data takes `UNIT`. Its value is `{ tag, value }`.', ['Unit', 'UNIT']],
      ['texts', 'Texts in force', 'A module that holds several versions of its article gives them in `versions`; `textInForce` tells which one applies on a day.', ['textInForce', 'TextInForce', 'Version', 'Versioned']],
      ['errors', 'Errors', '', ['CatalaError']],
    ],
  },
  {
    sub: 'plan-comptable', file: 'src/plan-comptable.ts', page: 'plan-comptable.html',
    groups: [
      ['pcg', 'The list of accounts in force', 'Règlement ANC n° 2014-03, article 1121-1.', ['PCG_CLASSES', 'PCG_ACCOUNT_LIST', 'PCG_OPTIONAL_ACCOUNTS']],
      ['class-8', 'Class 8', 'The special accounts, which the list does not hold.', ['PCG_CLASS_8_NAME', 'PCG_CLASS_8_ACCOUNTS']],
      ['pcg-2019', 'The list before règlement ANC n° 2022-06', 'Article 932-1 as it read before the reform, with its three systems.', ['PCG_2019_ACCOUNT_LIST']],
    ],
  },
]

// The exports re-exported from @kledg/catala-runtime whose declaration there
// has no doc comment (or a short one).
const RUNTIME_DOCS = {
  Money: 'A Catala `money`: an amount in cents, as a bigint. Build it with {@link money}, read it with {@link cents}.',
  Integer: 'A Catala `integer`, as a bigint. Build it with {@link integer}, read it with {@link int}.',
  CDate: 'A Catala `date`: a calendar day, its `year`, `month` (1 to 12) and `day`. Build it with {@link date} from `yyyy-mm-dd`, read it with {@link isoDate}.',
  Duration: 'A Catala `duration`: a number of years, months and days, `new Duration(0, 6, 0)` for six months.',
  Decimal: 'A Catala `decimal`: an exact fraction `num / den` of bigints, normalised (`den` > 0, no common factor). Build it with {@link decimal}, read it with {@link decimalOf} or {@link percentOf}.',
  Option: 'A Catala optional value: `{ tag: \'Present\', value }` or `{ tag: \'Absent\', value: null }`. Build it with {@link option}, {@link present} or {@link absent}; read it with {@link optional}.',
  present: 'The option holding `v`.',
  absent: 'The empty option.',
  Unit: 'The data of an enumeration case that has none: `null`.',
  UNIT: 'The only {@link Unit} value, `null`: the argument of an enumeration case without data, `Cgi_219.Texte.Cgi219_2026(UNIT)`.',
  CatalaError: 'Thrown by a rule when its input falls outside what the law covers: `kind` says why (`Conflict` when two definitions apply at once, `NoValue` when none does, `AssertionFailed`, `DivisionByZero`...), `positions` where in the Catala source, and `note` the message the rule gives, if any.',
}

// The examples of scripts/site/api-examples.md, by export name.
function apiExamples() {
  const file = 'scripts/site/api-examples.md'
  const examples = new Map()
  for (const m of read(file).matchAll(/^## (\S+)\n+```ts\n([\s\S]*?)```/gm)) examples.set(m[1], m[2].replace(/\n$/, ''))
  return { file, examples }
}

const stripMods = (s) => s.replace(/^export\s+/, '').replace(/^declare\s+/, '').replace(/\bR\./g, '')

// The declaration of an export as TypeScript, without its body or comments.
function apiSignature(d, sf) {
  const text = (n) => n.getText(sf)
  if (ts.isFunctionDeclaration(d)) return stripMods(sf.text.slice(d.getStart(sf), d.body ? d.body.getStart(sf) : d.end).trim().replace(/;$/, ''))
  if (ts.isVariableDeclaration(d)) return `const ${d.name.getText(sf)}: ${d.type ? stripMods(text(d.type)) : 'unknown'}`
  if (ts.isTypeAliasDeclaration(d)) return stripMods(text(d)).replace(/;$/, '')
  if (ts.isInterfaceDeclaration(d) || ts.isClassDeclaration(d)) {
    const head = stripMods(sf.text.slice(d.getStart(sf), d.members.pos).trim())
    return `${head}\n${d.members.map((m) => `  ${stripMods(text(m))}`).join('\n')}\n}`
  }
  return stripMods(text(d))
}

// The number of entries of a constant table (an array, a Map or a Set).
function apiCount(d) {
  let init = ts.isVariableDeclaration(d) ? d.initializer : null
  if (init && ts.isNewExpression(init)) init = init.arguments?.[0]
  return init && ts.isArrayLiteralExpression(init) ? init.elements.length : null
}

function apiModel() {
  const files = API_PAGES.map((p) => path.join(root, p.file))
  const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, strict: true, noEmit: true, skipLibCheck: true, types: [] })
  const checker = program.getTypeChecker()
  const docOf = (sym) => ts.displayPartsToString(sym.getDocumentationComment(checker)).trim()
  return API_PAGES.map((p) => {
    const sf = program.getSourceFile(path.join(root, p.file))
    const head = (sf.text.match(/^\/\*\*([\s\S]*?)\*\//) || [])[1] || ''
    const lead = head.split('\n').map((l) => l.replace(/^\s*\* ?/, '')).filter((l) => !/^@/.test(l)).join('\n').trim()
    const exports = new Map()
    for (const s of checker.getExportsOfModule(checker.getSymbolAtLocation(sf))) {
      const sym = s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s
      const d = sym.declarations[0]
      const dsf = d.getSourceFile()
      const runtime = dsf !== sf
      const kind = ts.isFunctionDeclaration(d) ? 'function' : ts.isVariableDeclaration(d) ? 'const' : ts.isClassDeclaration(d) ? 'class' : ts.isInterfaceDeclaration(d) ? 'interface' : 'type'
      let doc = docOf(sym)
      if (runtime && RUNTIME_DOCS[s.name]) doc = RUNTIME_DOCS[s.name]
      if (!doc) fail(`${p.file}: ${s.name} has no doc comment (or entry in RUNTIME_DOCS of scripts/docs.mjs)`)
      const tags = sym.getJsDocTags(checker).filter((t) => t.name === 'example').map((t) => ts.displayPartsToString(t.text).trim())
      const members = (ts.isInterfaceDeclaration(d) || ts.isClassDeclaration(d)) ? d.members.filter((m) => m.name || ts.isConstructorDeclaration(m)).map((m) => {
        const ms = m.name && checker.getSymbolAtLocation(m.name)
        return { name: ts.isConstructorDeclaration(m) ? 'constructor' : m.name.getText(dsf), doc: ms ? docOf(ms) : '' }
      }) : []
      exports.set(s.name, { name: s.name, kind, runtime, doc, tags, members, signature: apiSignature(d, dsf), count: apiCount(d) })
    }
    const grouped = new Set(p.groups.flatMap((g) => g[3]))
    for (const n of exports.keys()) if (!grouped.has(n)) fail(`${p.file}: export ${n} is in no group of API_PAGES (scripts/docs.mjs)`)
    for (const n of grouped) if (!exports.has(n)) fail(`${p.file}: API_PAGES names ${n}, which the file does not export`)
    return { ...p, lead, exports }
  })
}

// A doc comment as Markdown: {@link name} to the entry of the reference.
function apiMarkdown(text, api, self) {
  return text.replace(/\{@link\s+([^}\s|]+)(?:[\s|]+([^}]+))?\}/g, (_, name, label) => {
    const owner = self.exports.has(name) ? self : api.find((p) => p.exports.has(name))
    const shown = `\`${label || name}\``
    return owner ? `[${shown}](${SITE}api/${owner.page}#${name})` : shown
  })
}

// TypeScript of the reference, highlighted, its type names linked to their
// entries.
function highlightSig(code, links) {
  const re = /(\/\/[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|\b(function|interface|class|type|const|readonly|extends|implements|static|constructor|keyof|in|null|undefined|string|number|boolean|bigint|never|unknown|new|import|from|as|let|try|catch|true|false)\b|\b([A-Z]\w*)\b|\b(\d[\d_]*n?)\b/g
  let outp = ''
  let last = 0
  let m
  while ((m = re.exec(code))) {
    outp += esc(code.slice(last, m.index))
    if (m[4]) outp += links[m[4]] ? `<a href="${links[m[4]]}">${m[4]}</a>` : esc(m[4])
    else outp += `<span class="${m[1] ? 'cm' : m[2] ? 'str' : m[3] ? 'kw' : 'lit'}">${esc(m[0])}</span>`
    last = re.lastIndex
  }
  return outp + esc(code.slice(last))
}

function apiSide(current) {
  const pages = [['index.html', 'Package layout'], ...api.map((p) => [p.page, `@kledg/law/${p.sub}`])]
  return `<h4>API</h4><ul>${pages.map(([h, l]) => `<li><a href="${h}"${h === current ? ' class="on"' : ''}>${esc(l)}</a></li>`).join('')}</ul><h4>Guide</h4><ul>${guides.filter((g) => g.section === 'Use').map((g) => `<li><a href="../guide/${g.page}">${esc(g.title)}</a></li>`).join('')}</ul><h4>Reference</h4><ul><li><a href="../index.html">Modules by domain</a></li></ul>`
}

function apiPage(p, exampleFile, examples) {
  const links = {}
  for (const q of api) for (const [n, e] of q.exports) if (/^[A-Z]/.test(n) && e.kind !== 'const') links[n] = `${q === p ? '' : q.page}#${n}`
  const slugs = new Map()
  const mdOf = (text) => renderMarkdown(apiMarkdown(text, api, p), p.file, 1, slugs)
  const inline = (text) => { ctx.from = p.file; ctx.depth = 1; return md.parseInline(text) }
  const firstSentence = (text) => apiMarkdown(text.split(/(?<=\.)\s/)[0], api, p)
  const entry = (e) => {
    const code = examples.get(e.name)
    if (code) ctxAll.examples.push({ module: 'api', fn: e.name, code })
    const members = e.members.some((m) => m.doc) ? table(['Member', 'Description'], e.members.map((m) => `<tr><td class="ts"><code>${esc(m.name)}</code></td><td class="doc">${m.doc ? renderMarkdown(apiMarkdown(m.doc, api, p), p.file, 1, slugs) : '<span class="muted">-</span>'}</td></tr>`)) : ''
    const ex = [...e.tags.map((t) => mdOf(t)), code ? `<pre><code>${highlightSig(code, {})}</code></pre>` : ''].join('')
    return `<section class="scope" id="${esc(e.name)}"><h3><code>${esc(e.name)}</code><span class="cat">${e.kind}${e.runtime ? ' · from @kledg/catala-runtime' : ''}</span>${e.count !== null ? `<span class="chip">${e.count} entries</span>` : ''}<a class="anchor" href="#${esc(e.name)}">#</a></h3>
<pre class="lang-ts"><code>${highlightSig(e.signature, links)}</code></pre>
<div class="prose">${mdOf(e.doc)}</div>${members}${ex ? `<h4>Example</h4>${ex}` : ''}</section>`
  }
  const summary = table(['Export', 'Kind', 'Summary'], p.groups.flatMap((g) => g[3].map((n) => p.exports.get(n)).filter(Boolean).map((e) => `<tr><td class="ts"><a href="#${esc(e.name)}"><code>${esc(e.name)}</code></a></td><td class="ty">${e.kind}</td><td class="doc">${inline(firstSentence(e.doc))}</td></tr>`)))
  const groups = p.groups.map(([id, title, intro, names]) => `<h2 id="group-${id}">${esc(title)}<a class="anchor" href="#group-${id}">#</a></h2>${intro ? mdOf(intro) : ''}${names.map((n) => p.exports.get(n)).filter(Boolean).map(entry).join('')}`).join('')
  const firstNames = p.groups[0][3].filter((n) => /^[a-z]/.test(n)).slice(0, 2)
  const imp = `import { ${(firstNames.length ? firstNames : p.groups[0][3].slice(0, 2)).join(', ')} } from '@kledg/law/${p.sub}'`
  const toc = p.groups.flatMap(([id, title, , names]) => [[`group-${id}`, title], ...names.filter((n) => p.exports.has(n)).map((n) => [n, n, true])])
  const body = `<div class="wrap"><div class="layout both"><aside class="side">${apiSide(p.page)}</aside>
<main class="article"><div class="crumbs"><a href="index.html">API</a></div><h1>@kledg/law/${p.sub}</h1>
<div class="facts"><div class="fact"><b>Import</b><code>${esc(imp)}</code></div><div class="fact"><b>Source</b><a href="${REPO}/blob/main/${p.file}">${p.file}</a> on GitHub</div>${p.sub === 'valeurs' ? '<div class="fact"><b>Also from</b>the root, <code>@kledg/law</code></div>' : ''}</div>
<div class="prose">${mdOf(p.lead)}</div>
<h2 id="exports">Every export<a class="anchor" href="#exports">#</a></h2>${summary}
${groups}
<p class="muted small">Examples: <a href="${REPO}/blob/main/${exampleFile}">${exampleFile}</a>, run by the test suite.</p></main>
<aside class="side right"><h4>On this page</h4><ul><li><a href="#exports">Every export</a></li>${toc.map(([id, l, sub]) => `<li${sub ? ' class="sub"' : ''}><a href="#${esc(id)}">${esc(l)}</a></li>`).join('')}</ul></aside></div></div>`
  return page({ title: `@kledg/law/${p.sub}`, body, depth: 1, nav: 'api', description: `Reference of @kledg/law/${p.sub}: every export with its TypeScript signature.` })
}

function apiIndexPage(mods) {
  const n = mods.filter((m) => m.pkg).length
  const text = `# API

\`@kledg/law\` is the Catala modules compiled to TypeScript, and two small hand-written subpaths: the values the rules take and give, and the PCG list of accounts. There is no other API: to compute something, call the module of the article that defines it. [Getting started](docs/getting-started.md) walks through a first call.

## Subpaths

| Import | Holds | Reference |
| --- | --- | --- |
| \`import * as Cgi_219 from '@kledg/law/Cgi_219'\` | one Catala module (${n} of them): its scopes as functions, its enumerations and structures, and the tables of its text | [Modules by domain](${SITE}index.html) |
| \`import { money, cents } from '@kledg/law/valeurs'\` | the values of the rules and their conversions to and from plain values | [\`@kledg/law/valeurs\`](${SITE}api/valeurs.html) |
| \`import { PCG_ACCOUNT_LIST } from '@kledg/law/plan-comptable'\` | the PCG list of accounts, as data | [\`@kledg/law/plan-comptable\`](${SITE}api/plan-comptable.html) |
| \`import { Cgi_219, money } from '@kledg/law'\` | every module as a namespace named after it, and everything of \`@kledg/law/valeurs\` (not the PCG list) | this page |

## What a module exports

Each module page lists its exports, with the TypeScript names next to the Catala ones and an example call ([CGI article 219](${SITE}catala/Cgi_219.html), for instance). A module gives:

- each **scope** as a function named after it, in camelCase and without accents: scope \`ImpotSurLesSocietes\` is \`Cgi_219.impotSurLesSocietes\`. It takes one object, its inputs named after the Catala ones with \`In\` at the end (\`beneficeImposableIn\`), and returns an object of its results (\`impot\`). The two types are \`ImpotSurLesSocietesIn\` and \`ImpotSurLesSocietes\`;
- each **enumeration** as a type and an object of constructors, \`Cgi_219.DureeExercice.MoisEntiers(integer(12))\`; a case without data takes [\`UNIT\`](${SITE}api/valeurs.html#UNIT), and a value reads as \`{ tag, value }\`;
- each **structure** as an interface of read-only fields;
- the tables of its text: \`versions\` for an article held in several versions (each case of its \`Texte\` enumeration with its source on Légifrance and its dates; [\`textInForce\`](${SITE}api/valeurs.html#textInForce) picks the one of a day), \`formulaire\` for a part of a form of one millésime, or \`formulaires\` and \`millesimesDisponibles\` for a part held in several millésimes.

## Values

The rules compute exactly: an amount is a [\`Money\`](${SITE}api/valeurs.html#Money), a bigint of cents; a day a [\`CDate\`](${SITE}api/valeurs.html#CDate); a rate a [\`Decimal\`](${SITE}api/valeurs.html#Decimal) fraction (0.25 for 25 %); a missing value an [\`Option\`](${SITE}api/valeurs.html#Option). [\`@kledg/law/valeurs\`](${SITE}api/valeurs.html) builds them from plain numbers and strings and reads them back. A rule throws a [\`CatalaError\`](${SITE}api/valeurs.html#CatalaError) when its input falls outside what the law covers.

## Import by subpath in a browser

The root, \`@kledg/law\`, imports every module to give its namespaces: Node then loads all ${n} of them, and a bundler has to read them all and rely on tree shaking to drop the unused ones. It suits a script or a server. In a browser bundle, import each module from its subpath and the values from \`@kledg/law/valeurs\`: the bundle holds only the modules you call (and those they use). The package declares \`"sideEffects": false\`.

\`\`\`ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { cents, date, money } from '@kledg/law/valeurs'
\`\`\`
`
  const content = renderMarkdown(text, 'README.md', 1)
  const h2 = [...content.matchAll(/<h2 id="([^"]+)">(.*?)<a class="anchor"/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, '')])
  const body = `<div class="wrap"><div class="layout both"><aside class="side">${apiSide('index.html')}</aside>
<main class="article prose">${content}</main>
<aside class="side right"><h4>On this page</h4><ul>${h2.map(([id, t]) => `<li><a href="#${esc(id)}">${t}</a></li>`).join('')}</ul></aside></div></div>`
  return page({ title: 'API', body, depth: 1, nav: 'api', description: 'How @kledg/law is laid out: its subpaths, what a module exports, and the reference of its values.' })
}

// ---------------------------------------------------------------- checks

// Every relative link and anchor of the site's pages must lead to a file of
// _site and, for an anchor, to an id of that page.
function checkLinks() {
  const files = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (p.endsWith('.html')) files.push(p)
    }
  }
  walk(out)
  const ids = new Map()
  const idsOf = (f) => {
    if (!ids.has(f)) ids.set(f, new Set([...fs.readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'))))
    return ids.get(f)
  }
  let n = 0
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8')
    for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      const href = m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"')
      if (/^([a-z]+:|\/\/)/i.test(href)) continue
      n++
      const [p0, hash] = href.split('#')
      const p = p0.split('?')[0]
      let target = p ? path.resolve(path.dirname(f), decodeURI(p)) : f
      if (p.endsWith('/') || (fs.existsSync(target) && fs.statSync(target).isDirectory())) target = path.join(target, 'index.html')
      const where = path.relative(out, f)
      if (!fs.existsSync(target)) { fail(`${where}: broken link ${href}`); continue }
      if (hash && target.endsWith('.html') && !idsOf(target).has(decodeURIComponent(hash))) fail(`${where}: broken anchor ${href}`)
    }
  }
  return n
}

// Type check every example call against the sources (src/valeurs.ts,
// src/modules/*.ts), in a scratch folder removed afterwards.
function checkExamples(examples) {
  const dir = path.join(root, '.docs-examples')
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir)
  examples.forEach((e, i) => {
    const code = e.code.replace(/'@kledg\/law\/(valeurs|plan-comptable)'/g, "'../src/$1.js'").replace(/'@kledg\/law\/(\w+)'/g, "'../src/modules/$1.js'")
    fs.writeFileSync(path.join(dir, `e${i}_${e.module}_${e.fn}.ts`), `${code}\nexport {}\n`)
  })
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022'], module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true, skipLibCheck: true, types: [], noUnusedLocals: false }, include: ['*.ts'] }))
  try {
    execFileSync(process.execPath, [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', dir], { cwd: root, stdio: 'pipe', maxBuffer: 1 << 28 })
  } catch (err) {
    const lines = String(err.stdout).split('\n').filter((l) => /error TS/.test(l))
    for (const l of lines.slice(0, 50)) fail(`example: ${l}`)
    if (lines.length > 50) fail(`example: ${lines.length - 50} more errors`)
    if (!lines.length) fail(`example: tsc failed: ${err.message}`)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

// ---------------------------------------------------------------- build

const t0 = Date.now()
fs.rmSync(out, { recursive: true, force: true })
for (const d of ['catala', 'guide', 'api', 'assets']) fs.mkdirSync(path.join(out, d), { recursive: true })
for (const f of ['site.css', 'site.js']) fs.copyFileSync(path.join(root, 'scripts', 'site', f), path.join(out, 'assets', f))

const api = apiModel()
const valeursTypes = new Set([...api.find((p) => p.sub === 'valeurs').exports.values()].filter((e) => e.kind !== 'const' && e.kind !== 'function').map((e) => e.name))
const mods = moduleFiles().map(parseModule).filter((m) => m.name)
const byName = new Map()
for (const m of mods) {
  if (byName.has(m.name)) fail(`module ${m.name} declared twice: ${byName.get(m.name).rel} and ${m.rel}`)
  byName.set(m.name, m)
  moduleByRel.set(m.rel, m)
  m.pkg = pkgModule(m.name)
  m.domain = domainOf(m)
  if (m.pkg?.formulaires) m.millesimes = Object.keys(m.pkg.formulaires).map(Number).sort()
  const info = gen(m.name)
  m.scopeFns = info ? m.scopes.map((s) => Object.keys(info.functions).find((f) => key(f) === key(s.name))).filter(Boolean) : []
}
const usedBy = new Map()
for (const m of mods) for (const u of m.uses) {
  if (!usedBy.has(u)) usedBy.set(u, [])
  usedBy.get(u).push(m.name)
}
const ctxAll = {
  byName, usedBy, examples: [],
  // The module of a millésime of a dispatch module: the one it uses whose
  // `formulaire` has that millésime and part.
  formModule: (f, mod) => mod.uses.map((u) => byName.get(u)).find((u) => u?.pkg?.formulaire && u.pkg.formulaire.millesime === f.millesime && u.pkg.formulaire.part === f.part),
}

let built = 0
for (const m of mods) {
  try {
    const { html } = modulePage(m, ctxAll)
    fs.writeFileSync(path.join(out, 'catala', `${m.name}.html`), html)
    built++
  } catch (err) {
    fail(`${m.name} (${m.rel}): page not built: ${err.stack || err.message}`)
  }
}
for (const g of guides) fs.writeFileSync(path.join(out, 'guide', g.page), guidePage(g))
fs.writeFileSync(path.join(out, 'index.html'), indexPage(mods))
const { file: exampleFile, examples: apiEx } = apiExamples()
for (const n of apiEx.keys()) if (!api.some((p) => p.exports.has(n))) fail(`${exampleFile}: example for ${n}, which neither @kledg/law/valeurs nor @kledg/law/plan-comptable exports`)
fs.writeFileSync(path.join(out, 'api', 'index.html'), apiIndexPage(mods))
for (const p of api) fs.writeFileSync(path.join(out, 'api', p.page), apiPage(p, exampleFile, apiEx))
const links = checkLinks()
if (process.argv.includes('--check-examples')) checkExamples(ctxAll.examples)

const domainCounts = DOMAINS.map(([id, label]) => `${label}: ${mods.filter((m) => m.domain === id).length}`).join(', ')
console.log(`_site: ${built}/${mods.length} module pages, ${mods.reduce((n, m) => n + m.scopes.length, 0)} scopes, ${ctxAll.examples.length} example calls${process.argv.includes('--check-examples') ? ' (type checked)' : ''}, ${guides.length} guide pages, ${api.length + 1} API pages (${api.reduce((n, p) => n + p.exports.size, 0)} exports), ${links} internal links checked, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
console.log(`domains: ${domainCounts}`)
if (errors.length) {
  console.error(`\n${errors.length} error(s):`)
  for (const e of errors) console.error(`- ${e}`)
  process.exit(1)
}
