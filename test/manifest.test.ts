import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// @ts-expect-error plain ES module without types
import { computeManifest } from '../scripts/manifest.mjs'

describe('generated code is up to date (scripts/generate.sh)', () => {
  const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'manifest.json'), 'utf8')) as { compiler: string; files: Record<string, string> }
  const actual = computeManifest() as Record<string, string>

  it('records the compiler commit', () => {
    expect(manifest.compiler).toMatch(/^kledghq\/catala@[0-9a-f]{7,}$/)
  })

  it('lists exactly the sources, generated files and runtime', () => {
    expect(Object.keys(manifest.files).sort()).toEqual(Object.keys(actual).sort())
  })

  it('matches every file hash (run scripts/generate.sh after editing codes/ or regles/)', () => {
    for (const [file, hash] of Object.entries(manifest.files)) expect(actual[file], file).toBe(hash)
  })
})
