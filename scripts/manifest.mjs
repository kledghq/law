// manifest.json: the compiler commit and the SHA-256 of every Catala source
// (codes/, regles/), generated file (src/generated) and runtime file (src/runtime).
// `write` records it (scripts/generate.sh); test/manifest.test.ts checks it,
// so a source edited without regenerating, or a generated file edited by
// hand, fails the tests.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function walk(dir, ext) {
  return readdirSync(join(root, dir))
    .flatMap((f) => (statSync(join(root, dir, f)).isDirectory() ? walk(`${dir}/${f}`, ext) : f.endsWith(ext) ? [`${dir}/${f}`] : []))
    .sort()
}

export function computeManifest() {
  const files = {}
  for (const f of [...walk('codes', '.catala_fr'), ...walk('regles', '.catala_fr'), ...walk('src/generated', '.ts'), ...walk('src/runtime', '.ts')]) {
    files[f] = createHash('sha256').update(readFileSync(join(root, f))).digest('hex')
  }
  return files
}

if (process.argv[2] === 'write') {
  writeFileSync(join(root, 'manifest.json'), JSON.stringify({ compiler: `kledghq/catala@${process.argv[3]}`, files: computeManifest() }, null, 2) + '\n')
}
