// Builds the npm package: src/ compiled to dist/ with the options of
// tsconfig.build.json, as `tsc -p tsconfig.build.json` does, with three
// changes that keep every module's behaviour and make the package lighter:
//
// - the test scopes of the compiled Catala modules (the functions their
//   `__tests` table runs, and the table) are left out of dist/generated: the
//   public modules (src/modules) never export them, and the tests run them
//   from src/generated. The build fails if any code left in the package
//   refers to one of them;
// - in the source positions (`R.pos("codes/.../article_219.catala_fr", 83,
//   12, 83, 17, ["Code général des impôts, article 219"])`, one per rule), a
//   file name or law heading used more than once is written once, as a
//   constant of the module;
// - the JavaScript has no comments and no indentation. The declarations
//   (.d.ts) keep their doc comments.
//
//   node scripts/build.mjs [--outDir <dir>]
import { readFileSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const generatedDir = join(root, 'src', 'generated')
const outArg = process.argv.indexOf('--outDir')

const config = ts.getParsedCommandLineOfConfigFile(join(root, 'tsconfig.build.json'), outArg > 0 ? { outDir: resolve(process.argv[outArg + 1]) } : {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: (d) => fail([d]),
})
const outDir = config.options.outDir

function fail(diagnostics) {
  const host = { getCanonicalFileName: (f) => f, getCurrentDirectory: () => root, getNewLine: () => '\n' }
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, host))
  process.exit(1)
}

const program = ts.createProgram({ rootNames: config.fileNames, options: config.options, projectReferences: config.projectReferences })
const diagnostics = ts.getPreEmitDiagnostics(program)
if (diagnostics.length) fail(diagnostics)
const checker = program.getTypeChecker()

const isGenerated = (sf) => dirname(sf.fileName) === generatedDir

// The test scopes of a compiled module: the functions its `__tests` table
// calls (scripts/modules.mjs hides the same ones from src/modules).
const removed = new Map() // source file -> Set of statements left out
const removedNames = new Set()
for (const sf of program.getSourceFiles()) {
  if (!isGenerated(sf)) continue
  const functions = new Map()
  for (const st of sf.statements) if (ts.isFunctionDeclaration(st) && st.name && st.body) functions.set(st.name.text, st)
  const out = new Set()
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st)) continue
    const table = st.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === '__tests')
    if (!table) continue
    if (st.declarationList.declarations.length !== 1) throw new Error(`${sf.fileName}: __tests shares its statement`)
    out.add(st)
    removedNames.add('__tests')
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && functions.has(n.expression.text)) {
        out.add(functions.get(n.expression.text))
        removedNames.add(n.expression.text)
      }
      ts.forEachChild(n, visit)
    }
    visit(table)
  }
  if (out.size) removed.set(sf, out)
}

// Nothing left in the package may use what is left out: every identifier
// named like a removed declaration must resolve to something else.
const removedDecls = new Set([...removed.values()].flatMap((s) => [...s]))
const inside = (node) => {
  for (let n = node; n; n = n.parent) if (removedDecls.has(n)) return true
  return false
}
const dangling = []
for (const sf of program.getSourceFiles()) {
  if (sf.isDeclarationFile) continue
  const visit = (n) => {
    if (removedDecls.has(n)) return
    if (ts.isIdentifier(n) && removedNames.has(n.text)) {
      let sym = checker.getSymbolAtLocation(n)
      if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym)
      const decls = sym?.declarations ?? []
      if (decls.some((d) => removedDecls.has(d) || removedDecls.has(d.parent?.parent)) && !inside(n)) {
        const { line } = sf.getLineAndCharacterOfPosition(n.getStart(sf))
        dangling.push(`${relative(root, sf.fileName)}:${line + 1}: ${n.text}`)
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
}
if (dangling.length) {
  console.error(`The package uses test scopes the build leaves out:\n${dangling.join('\n')}`)
  process.exit(1)
}

const isPos = (n) =>
  ts.isCallExpression(n) &&
  ts.isPropertyAccessExpression(n.expression) &&
  ts.isIdentifier(n.expression.expression) &&
  n.expression.expression.text === 'R' &&
  n.expression.name.text === 'pos'

// The strings of the source positions: the file name and the law headings.
function* posStrings(call) {
  const [file, , , , , headings] = call.arguments
  if (file && ts.isStringLiteral(file)) yield file
  if (headings && ts.isArrayLiteralExpression(headings)) for (const h of headings.elements) if (ts.isStringLiteral(h)) yield h
}

function forEachPos(sf, f) {
  const visit = (n) => {
    if (isPos(n)) f(n)
    ts.forEachChild(n, visit)
  }
  visit(sf)
}

const stripTests = (context) => (sf) => {
  if (!isGenerated(sf)) return sf
  const out = removed.get(sf)
  const f = context.factory
  // Strings of the positions used more than once, by first use. A constant
  // takes the literal of the first use, written as in the source.
  const count = new Map()
  const first = new Map()
  forEachPos(sf, (call) => {
    for (const s of posStrings(call)) {
      count.set(s.text, (count.get(s.text) ?? 0) + 1)
      if (!first.has(s.text)) first.set(s.text, s)
    }
  })
  const shared = new Map()
  const prefix = '$s'
  if (new RegExp(`\\${prefix}\\d`).test(sf.text)) throw new Error(`${sf.fileName}: already uses names like ${prefix}0`)
  for (const [text, n] of count) if (n > 1) shared.set(text, f.createIdentifier(`${prefix}${shared.size}`))
  const visit = (n) => {
    if (ts.isStringLiteral(n) && shared.has(n.text) && n.parent && (isPos(n.parent) || (ts.isArrayLiteralExpression(n.parent) && isPos(n.parent.parent)))) {
      return shared.get(n.text)
    }
    return ts.visitEachChild(n, visit, context)
  }
  const statements = []
  let consts = shared.size
    ? [
        f.createVariableStatement(
          undefined,
          f.createVariableDeclarationList(
            [...shared].map(([text, id]) => f.createVariableDeclaration(id, undefined, undefined, first.get(text))),
            ts.NodeFlags.Const,
          ),
        ),
      ]
    : []
  for (const st of sf.statements) {
    if (out?.has(st)) continue
    // The constants go right after the imports, before any position.
    if (consts.length && !ts.isImportDeclaration(st)) {
      statements.push(...consts)
      consts = []
    }
    statements.push(ts.isImportDeclaration(st) ? st : ts.visitNode(st, visit))
  }
  statements.push(...consts)
  return f.updateSourceFile(sf, statements)
}

// The same declarations left out of the .d.ts files.
const stripTestDeclarations = () => (sf) => {
  if (!ts.isSourceFile(sf)) return sf
  const original = program.getSourceFile(sf.fileName)
  if (!original || !removed.has(original)) return sf
  const names = new Set()
  for (const st of removed.get(original)) {
    if (ts.isFunctionDeclaration(st)) names.add(st.name.text)
    else names.add('__tests')
  }
  const keep = sf.statements.filter((st) => {
    if (ts.isFunctionDeclaration(st) && st.name && names.has(st.name.text)) return false
    if (ts.isVariableStatement(st) && st.declarationList.declarations.every((d) => ts.isIdentifier(d.name) && names.has(d.name.text))) return false
    return true
  })
  return ts.factory.updateSourceFile(sf, keep)
}

// No comments, no indentation, no blank lines: each run of white space and
// comments holding a line break becomes one line break (automatic semicolon
// insertion only asks whether there is one), any other run holding a comment
// one space. String, template and regular expression literals are kept as
// they are, wherever their text is.
function compact(text, name) {
  const sf = ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, false, ts.ScriptKind.JS)
  const literals = []
  const visit = (n) => {
    switch (n.kind) {
      case ts.SyntaxKind.StringLiteral:
      case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
      case ts.SyntaxKind.TemplateHead:
      case ts.SyntaxKind.TemplateMiddle:
      case ts.SyntaxKind.TemplateTail:
      case ts.SyntaxKind.RegularExpressionLiteral:
        literals.push([n.getStart(sf), n.end])
        return
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  if (sf.parseDiagnostics?.length) throw new Error(`${name}: does not parse`)
  literals.sort((a, b) => a[0] - b[0])
  let out = ''
  let i = 0
  let next = 0
  const ws = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff' || c === '\u2028' || c === '\u2029'
  const nl = (c) => c === '\n' || c === '\r' || c === '\u2028' || c === '\u2029'
  while (i < text.length) {
    if (next < literals.length && i === literals[next][0]) {
      out += text.slice(i, literals[next][1])
      i = literals[next][1]
      next++
      continue
    }
    const c = text[i]
    const comment = c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')
    if (!ws(c) && !comment) {
      out += c
      i++
      continue
    }
    // A run of white space and comments.
    let j = i
    let lineBreak = false
    let hasComment = false
    for (;;) {
      if (j < text.length && ws(text[j])) {
        if (nl(text[j])) lineBreak = true
        j++
      } else if (text[j] === '/' && text[j + 1] === '/') {
        hasComment = true
        while (j < text.length && !nl(text[j])) j++
      } else if (text[j] === '/' && text[j + 1] === '*') {
        hasComment = true
        const end = text.indexOf('*/', j + 2)
        if (end < 0) throw new Error(`${name}: unterminated comment`)
        for (let k = j; k < end; k++) if (nl(text[k])) lineBreak = true
        j = end + 2
      } else break
    }
    if (lineBreak) out += out.length && j < text.length ? '\n' : ''
    else if (hasComment) out += ' '
    else out += text.slice(i, j)
    i = j
  }
  return out.endsWith('\n') ? out : out + '\n'
}

rmSync(outDir, { recursive: true, force: true })
const result = program.emit(
  undefined,
  (file, text, bom) => ts.sys.writeFile(file, file.endsWith('.js') ? compact(text, file) : text, bom),
  undefined,
  false,
  { before: [stripTests], afterDeclarations: [stripTestDeclarations] },
)
if (result.diagnostics.length) fail(result.diagnostics)
let scopes = 0
for (const s of removed.values()) scopes += [...s].filter((st) => ts.isFunctionDeclaration(st)).length
const shown = relative(root, outDir).startsWith('..') ? outDir : relative(root, outDir)
console.log(`${shown}: built, ${scopes} test scopes of ${removed.size} modules left out`)
