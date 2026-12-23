// Reference site of the law package: pnpm reference, written to docs/site.
//
// - catala/<Module>.html: one page per Catala module (codes/, normes/,
//   formulaires/, test/openfisca/), the text of the law and the rules interleaved
//   as in the source, with the scopes (inputs, outputs and their types),
//   the versions held (linked to Légifrance), the tests, the TypeScript
//   function the module compiles to and the API functions that call it;
// - api/: the TypeScript API (src/index.ts), by TypeDoc;
// - index.html: both, cross-linked.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const out = path.join(root, 'docs', 'site')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const camel = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/^./, (c) => c.toLowerCase())

// ---------------------------------------------------------------- modules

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
  for (const dir of ['codes', 'normes', 'formulaires', 'accords', 'test/openfisca']) walk(path.join(root, dir))
  return files.sort()
}

const KEYWORDS = [
  "champ d'application", 'déclaration', 'énumération', 'structure', 'entrée', 'résultat', 'interne', 'contexte',
  'contenu', 'définition', 'égal à', 'sous condition', 'conséquence', 'exception', 'étiquette', 'selon',
  'sous forme', 'n\'importe quel', 'si', 'alors', 'sinon', 'soit', 'dans', 'assertion', 'fonction', 'dépend de',
  'transforme chaque', 'parmi', 'tel que', 'existe', 'pour tout', 'résultat de', 'avec', 'et', 'ou', 'non',
  'champ', 'règle', 'rempli', 'liste de', 'nombre de', 'maximum de', 'minimum de', 'somme',
]
const TYPES = ['entier', 'décimal', 'argent', 'date', 'durée', 'booléen']
const kwRe = new RegExp(`(?<![\\p{L}_])(${KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}_])`, 'gu')
const tyRe = new RegExp(`(?<![\\p{L}_])(${TYPES.join('|')})(?![\\p{L}_])`, 'gu')

function highlight(code) {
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

function parseModule(file) {
  const src = fs.readFileSync(file, 'utf8')
  const name = (src.match(/^> Module (\S+)/m) || [])[1]
  const title = (src.match(/^## (.+)$/m) || [])[1] || name
  const crumbs = (src.match(/^_(.+)_$/m) || [])[1] || ''
  const lead = (src.split('```')[0].split(/^## .+$/m)[1] || '').replace(/^_.+_$/m, '').trim()
  const summary = (lead.match(/\*\*(.+?)\*\*/s) || [])[1]?.replace(/\s+/g, ' ') || ''
  const versions = [...src.matchAll(/^### Version (.+?) \| (LEGIARTI\d+)$/gm)].map((m) => ({ when: m[1], id: m[2] }))
  const scopes = []
  const enums = []
  const blocks = [...src.matchAll(/```catala(?:-metadata)?\n([\s\S]*?)```/g)].map((m) => m[1])
  for (const b of blocks) {
    for (const m of b.matchAll(/^déclaration champ d'application (\S+):\n((?:  .*\n?|\n(?=  ))*)/gm)) {
      const fields = []
      let doc = ''
      for (const line of m[2].split('\n')) {
        const c = line.match(/^\s*# (.*)$/)
        if (c) { doc += (doc ? ' ' : '') + c[1]; continue }
        const f = line.match(/^\s*(entrée|résultat|interne|contexte)\s+(\S+)\s+contenu\s+(.+)$/)
        if (f) { fields.push({ kind: f[1], name: f[2], type: f[3].trim(), doc }); doc = '' }
      }
      scopes.push({ name: m[1], fields, test: /#\[test\]\s*$/.test(b.slice(0, m.index)) })
    }
    for (const m of b.matchAll(/^déclaration énumération (\S+):\n((?:  -- .*\n?)*)/gm)) {
      enums.push({ name: m[1], cases: [...m[2].matchAll(/-- (\S+)/g)].map((x) => x[1]) })
    }
  }
  const tests = scopes.filter((s) => s.test).length
  return { file, rel: path.relative(root, file), src, name, title, crumbs, summary, versions, scopes: scopes.filter((s) => !s.test), enums, tests }
}

// ---------------------------------------------------------------- API

function apiFunctions() {
  const fns = []
  const dir = path.join(root, 'src', 'api')
  // One folder per domain (tva/, paie/...); commun/ holds the helpers the API
  // files share, not rules, and each index.ts only re-exports its domain.
  const files = fs.readdirSync(dir, { recursive: true }).map((x) => x.split(path.sep).join('/'))
  for (const f of files.filter((x) => x.endsWith('.ts') && !x.startsWith('commun/') && path.posix.basename(x) !== 'index.ts').sort()) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8')
    const aliases = Object.fromEntries([...src.matchAll(/import \* as (\w+) from '(?:\.\.\/)+generated\/(\w+)\.js'/g)].map((m) => [m[1], m[2]]))
    const parts = src.split(/\n(?=(?:\/\*\*[\s\S]*?\*\/\n)?export function )/)
    for (const p of parts) {
      const m = p.match(/(?:\/\*\*([\s\S]*?)\*\/\n)?export function (\w+)/)
      if (!m) continue
      const body = p.slice(m.index)
      const end = body.search(/\n(?:\/\/ |export (?:interface|type|const))/)
      const code = end > 0 ? body.slice(0, end) : body
      const used = [...new Set([...code.matchAll(/\b(\w+)\.\w+\(/g)].map((x) => aliases[x[1]]).filter(Boolean))]
      fns.push({ name: m[2], file: f, doc: (m[1] || '').replace(/^\s*\* ?/gm, '').trim(), modules: used })
    }
  }
  return fns
}

// ---------------------------------------------------------------- pages

const CSS = `
:root{--fg:#1b1f24;--mut:#5b6470;--bd:#e3e6ea;--bg:#fff;--soft:#f6f7f9;--acc:#2350c8;--kw:#7b2fb0;--ty:#0b7a6b;--lit:#a1470b;--cm:#6b7280}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--fg:#e6e8eb;--mut:#9aa3ad;--bd:#2c3239;--bg:#14171a;--soft:#1b1f24;--acc:#7ea2ff;--kw:#d19bff;--ty:#5fd3bf;--lit:#f0a868;--cm:#8b949e}}
:root[data-theme=dark]{--fg:#e6e8eb;--mut:#9aa3ad;--bd:#2c3239;--bg:#14171a;--soft:#1b1f24;--acc:#7ea2ff;--kw:#d19bff;--ty:#5fd3bf;--lit:#f0a868;--cm:#8b949e}
:root{color-scheme:light dark}:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}code{overflow-wrap:anywhere}td code{word-break:break-word}body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--fg);background:var(--bg)}
a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}
header{border-bottom:1px solid var(--bd);padding:14px 28px;display:flex;gap:20px;align-items:baseline;position:sticky;top:0;background:var(--bg);z-index:2}
header b{font-size:16px}header nav{display:flex;gap:16px}
main{max-width:1180px;margin:0 auto;padding:24px 28px 80px}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:36px}@media (max-width:980px){.cols{grid-template-columns:1fr}}
aside{position:sticky;top:70px;align-self:start;max-height:calc(100vh - 90px);overflow:auto;font-size:13.5px}
aside h3{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut);margin:18px 0 6px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:19px;margin:32px 0 10px}h3{font-size:16px;margin:26px 0 8px;padding-top:10px;border-top:1px solid var(--bd)}
.crumbs{color:var(--mut);font-size:13px;margin-bottom:14px}
pre{background:var(--soft);border:1px solid var(--bd);border-radius:6px;padding:12px 14px;overflow:auto;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace}
.kw{color:var(--kw)}.ty{color:var(--ty)}.lit{color:var(--lit)}.cm{color:var(--cm);font-style:italic}.attr{color:var(--cm)}
table{border-collapse:collapse;width:100%;font-size:13.5px;margin:6px 0 14px}th,td{border-bottom:1px solid var(--bd);padding:5px 8px;text-align:left;vertical-align:top}th{color:var(--mut);font-weight:600}
.tag{display:inline-block;font-size:11.5px;padding:1px 7px;border-radius:9px;background:var(--soft);border:1px solid var(--bd);color:var(--mut);margin-right:4px}
.law{border-left:3px solid var(--bd);padding-left:14px}
input[type=search]{width:100%;padding:8px 10px;border:1px solid var(--bd);border-radius:6px;background:var(--bg);color:var(--fg);font:inherit;margin:8px 0 16px}
ul.list{list-style:none;padding:0;margin:0}ul.list li{padding:7px 0;border-bottom:1px solid var(--bd)}ul.list .s{color:var(--mut);font-size:13.5px}
`

function page(title, body, depth = 0) {
  const up = depth ? '../'.repeat(depth) : ''
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · @kledg/law ${pkg.version}</title>
<meta name="claude:search" content="Reference of the @kledg/law package: French tax, accounting and commercial law rules written in Catala next to the text of each article, and the TypeScript API compiled from them. One page per article module shows the law text, the rules, their inputs, outputs, versions and tests; a searchable index links them to the API functions. Also called a law-as-code reference or API documentation."><style>${CSS}</style></head><body>
<header><b><a href="${up}index.html">@kledg/law ${pkg.version}</a></b><nav><a href="${up}index.html#modules">Modules Catala</a><a href="${up}index.html#api">API TypeScript</a><a href="${up}api/index.html">TypeDoc</a></nav></header>
<main>${body}</main></body></html>`
}

function generatedSignatures(name) {
  const f = path.join(root, 'src', 'generated', `${name}.ts`)
  if (!fs.existsSync(f)) return {}
  const ts = fs.readFileSync(f, 'utf8')
  const sigs = {}
  for (const m of ts.matchAll(/export function (\w+)\((\w+): (\w+)\): (\w+)/g)) sigs[m[1]] = { input: m[3], output: m[4] }
  return sigs
}

function modulePage(mod, usedBy) {
  // The source, with each catala block highlighted and the law text as Markdown.
  const pieces = mod.src.replace(/^> Module .+\n/, '').replace(/^## .+\n/m, '').replace(/^_.+_\n/m, '').split(/(```catala(?:-metadata)?\n[\s\S]*?```)/)
  let html = ''
  for (const p of pieces) {
    const m = p.match(/^```(catala(?:-metadata)?)\n([\s\S]*?)```$/)
    if (m) html += `<pre class="${m[1]}"><code>${highlight(m[2].replace(/\n$/, ''))}</code></pre>`
    else {
      const md = p.replace(/^### Version (.+?) \| (LEGIARTI\d+)$/gm, (_, w, id) => `### Version ${w} · [${id}](https://www.legifrance.gouv.fr/codes/article_lc/${id})`)
      html += marked.parse(md)
    }
  }
  const sigs = generatedSignatures(mod.name)
  const scopeTables = mod.scopes.map((s) => {
    const sig = sigs[camel(s.name)]
    const rows = s.fields.filter((f) => f.kind !== 'interne').map((f) => `<tr><td><span class="tag">${f.kind}</span></td><td><code>${esc(f.name)}</code>${f.doc ? `<div class="s">${esc(f.doc)}</div>` : ''}</td><td><code>${esc(f.type)}</code></td></tr>`).join('')
    return `<h3>${esc(s.name)}</h3>${sig ? `<div><code>${mod.name}.${camel(s.name)}(input: ${sig.input}): ${sig.output}</code></div>` : ''}<table><tr><th></th><th>Champ</th><th>Type</th></tr>${rows}</table>`
  }).join('')
  const side = `
<h3>Fichier</h3><code>${esc(mod.rel)}</code>
<h3>Versions (${mod.versions.length})</h3><ul class="list">${mod.versions.map((v) => `<li>${esc(v.when)}<br><a href="https://www.legifrance.gouv.fr/codes/article_lc/${v.id}">${v.id}</a></li>`).join('') || '<li class="s">aucune (norme ou formulaire)</li>'}</ul>
<h3>Utilisé par l'API</h3><ul class="list">${usedBy.map((f) => `<li><a href="../index.html#fn-${f.name}"><code>${f.name}</code></a></li>`).join('') || '<li class="s">aucune fonction</li>'}</ul>
<h3>Tests</h3><div>${mod.tests} champs #[test]</div>
${mod.enums.filter((e) => e.name !== 'Texte').map((e) => `<h3>${esc(e.name)}</h3><div>${e.cases.map((c) => `<span class="tag">${esc(c)}</span>`).join(' ')}</div>`).join('')}`
  const body = `<div class="cols"><div><div class="crumbs">${esc(mod.crumbs)}</div><h1>${esc(mod.title)}</h1><div class="crumbs"><code>${mod.name}</code></div>
<h2>Champs d'application</h2>${scopeTables}<h2>Texte et règles</h2><div class="law">${html}</div></div><aside>${side}</aside></div>`
  return page(`${mod.title}`, body, 1)
}

function group(mod) {
  const r = mod.rel
  if (r.startsWith('codes/textes_non_codifies/')) return 'Textes non codifiés'
  if (r.startsWith('codes/')) return mod.title.split(', article')[0]
  if (r.startsWith('normes/')) return 'Normes comptables (ANC)'
  if (r.startsWith('formulaires/')) return 'Formulaires DGFiP'
  if (r.startsWith('accords/')) return 'Accords et textes paritaires'
  if (r.startsWith('test/openfisca/')) return 'Paramètres OpenFisca'
  return 'Autres'
}

function indexPage(mods, fns) {
  const byName = Object.fromEntries(mods.map((m) => [m.name, m]))
  const groups = {}
  for (const m of mods) (groups[group(m)] ||= []).push(m)
  const modList = Object.entries(groups).sort().map(([g, ms]) => `<h3>${esc(g)} <span class="tag">${ms.length}</span></h3><ul class="list">${ms.map((m) =>
    `<li data-q="${esc((m.name + ' ' + m.title + ' ' + m.summary).toLowerCase())}"><a href="catala/${m.name}.html">${esc(m.title)}</a> <code class="s">${m.name}</code>${m.summary ? `<div class="s">${esc(m.summary)}</div>` : ''}</li>`).join('')}</ul>`).join('')
  const fnList = fns.map((f) => `<li id="fn-${f.name}" data-q="${esc((f.name + ' ' + f.doc).toLowerCase())}"><a href="api/functions/${f.name}.html"><code>${f.name}</code></a> <span class="tag">${f.file}</span>
<div class="s">${esc(f.doc.split('\n')[0])}</div><div>${f.modules.map((m) => byName[m] ? `<a class="tag" href="catala/${m}.html">${m}</a>` : `<span class="tag">${m}</span>`).join(' ')}</div></li>`).join('')
  const body = `<h1>Référence de @kledg/law ${pkg.version}</h1>
<p>Les règles écrites en Catala à côté de leur texte, compilées en TypeScript, et l'API que Kledg appelle. ${mods.length} modules Catala, ${fns.length} fonctions d'API, ${mods.reduce((n, m) => n + m.tests, 0)} tests Catala.</p>
<input type="search" id="q" placeholder="Chercher un article, une fonction, une notion (franchise, acompte, carburant...)" autofocus>
<div class="cols"><div><h2 id="modules">Modules Catala</h2>${modList}</div><aside style="position:static;max-height:none"><h2 id="api" style="margin-top:0">API TypeScript</h2><ul class="list">${fnList}</ul></aside></div>
<script>document.getElementById('q').addEventListener('input',e=>{const q=e.target.value.toLowerCase().trim();document.querySelectorAll('[data-q]').forEach(li=>li.style.display=!q||li.dataset.q.includes(q)?'':'none')})</script>`
  return page('Référence', body)
}

// ---------------------------------------------------------------- build

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(path.join(out, 'catala'), { recursive: true })
const mods = moduleFiles().map(parseModule).filter((m) => m.name)
const fns = apiFunctions()
for (const m of mods) fs.writeFileSync(path.join(out, 'catala', `${m.name}.html`), modulePage(m, fns.filter((f) => f.modules.includes(m.name))))
fs.writeFileSync(path.join(out, 'index.html'), indexPage(mods, fns))
execFileSync(path.join(root, 'node_modules', '.bin', 'typedoc'), ['--entryPoints', 'src/index.ts', '--out', path.join(out, 'api'), '--tsconfig', 'tsconfig.build.json', '--name', `@kledg/law ${pkg.version}`, '--readme', 'none', '--excludeExternals', '--logLevel', 'Warn'], { cwd: root, stdio: 'inherit' })
console.log(`docs/site: ${mods.length} Catala modules, ${fns.length} API functions`)
