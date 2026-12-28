// Writes modules/: one link per article in Catala, named after the module its
// first line declares ("> Module Cgi_287" -> modules/cgi_287.catala_fr ->
// ../codes/.../article_287.catala_fr). Catala reads only files named after
// their module; the folder is not in git. Run by scripts/catala.sh before each
// build; law.py sync of kledghq/law-tools writes the same links.
import { lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const modules = join(root, 'modules')
const tops = ['codes', 'normes', 'formulaires', 'accords', 'eu']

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

const want = new Map()
for (const top of tops) {
  for (const f of catalaFiles(join(root, top))) {
    const first = readFileSync(f, 'utf8').split('\n', 1)[0].trim()
    const m = /^> Module (\S+)$/.exec(first)
    if (m) want.set(`${m[1].toLowerCase()}.catala_fr`, relative(modules, f))
  }
}

mkdirSync(modules, { recursive: true })
for (const name of readdirSync(modules)) {
  const p = join(modules, name)
  const isLink = lstatSync(p).isSymbolicLink()
  if (!want.has(name) || !isLink || readlinkSync(p) !== want.get(name)) rmSync(p, { recursive: true, force: true })
}
for (const [name, target] of want) {
  try {
    lstatSync(join(modules, name))
  } catch {
    symlinkSync(target, join(modules, name))
  }
}
