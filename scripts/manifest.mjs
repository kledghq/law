// manifest.json: the compiler commit and the SHA-256 of every Catala source
// (the articles of modules/ and the modules of openfisca/), generated file (src/generated) and runtime file (src/runtime).
// `write` records it (scripts/generate.sh); test/manifest.test.ts checks it,
// so a source edited without regenerating, or a generated file edited by
// hand, fails the tests.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync, statSync, readlinkSync } from 'node:fs'
import { join, dirname, relative, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function walk(dir, ext) {
  return readdirSync(join(root, dir))
    .flatMap((f) => (statSync(join(root, dir, f)).isDirectory() ? walk(`${dir}/${f}`, ext) : f.endsWith(ext) ? [`${dir}/${f}`] : []))
    .sort()
}

export function computeManifest() {
  const files = {}
  // Articles in Catala: the targets of modules/ (the rest of codes/ is text).
  const articles = readdirSync(join(root, 'modules')).sort().map((l) => normalize(join('modules', readlinkSync(join(root, 'modules', l)))))
  for (const f of [...articles, ...walk('openfisca', '.catala_fr'), ...walk('src/generated', '.ts'), ...walk('src/runtime', '.ts')]) {
    files[f] = createHash('sha256').update(readFileSync(join(root, f))).digest('hex')
  }
  return files
}

if (process.argv[2] === 'write') {
  writeFileSync(join(root, 'manifest.json'), JSON.stringify({ compiler: `kledghq/catala@${process.argv[3]}`, files: computeManifest() }, null, 2) + '\n')
}
