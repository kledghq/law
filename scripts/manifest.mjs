// manifest.json: the compiler commit, the runtime package the generated code
// was compiled for, and the SHA-256 of every Catala source (the articles in
// Catala of codes/, normes/, formulaires/, accords/ and eu/, and the modules of test/openfisca/) and generated file (src/generated).
// `write` records it (scripts/generate.sh); test/package/manifest.test.ts checks it,
// so a source edited without regenerating, or a generated file edited by
// hand, fails the tests.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function walk(dir, ext) {
  return readdirSync(join(root, dir))
    .flatMap((f) => (statSync(join(root, dir, f)).isDirectory() ? walk(`${dir}/${f}`, ext) : f.endsWith(ext) ? [`${dir}/${f}`] : []))
    .sort()
}

export function computeManifest() {
  const files = {}
  // Articles in Catala: every .catala_fr next to its text (the rest is text).
  const articles = ['codes', 'normes', 'formulaires', 'accords', 'eu'].flatMap((d) => walk(d, '.catala_fr')).sort()
  for (const f of [...articles, ...walk('test/openfisca', '.catala_fr'), ...walk('src/generated', '.ts')]) {
    files[f] = createHash('sha256').update(readFileSync(join(root, f))).digest('hex')
  }
  return files
}

/** The runtime the generated code imports, as package.json pins it. */
export function runtimeDependency() {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  return `@kledg/catala-runtime@${pkg.dependencies['@kledg/catala-runtime']}`
}

if (process.argv[2] === 'write') {
  writeFileSync(
    join(root, 'manifest.json'),
    JSON.stringify({ compiler: `kledghq/catala@${process.argv[3]}`, runtime: runtimeDependency(), files: computeManifest() }, null, 2) + '\n',
  )
}
