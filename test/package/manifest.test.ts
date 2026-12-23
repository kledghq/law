import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// @ts-expect-error plain ES module without types
import { computeManifest, runtimeDependency } from '../../scripts/manifest.mjs'

describe('generated code is up to date (scripts/generate.sh)', () => {
  const manifest = JSON.parse(readFileSync(join(__dirname, '..', '..', 'manifest.json'), 'utf8')) as { compiler: string; runtime: string; files: Record<string, string> }
  const actual = computeManifest() as Record<string, string>

  it('records the compiler commit', () => {
    expect(manifest.compiler).toMatch(/^kledghq\/catala@[0-9a-f]{7,}$/)
  })

  it('records the runtime it was generated for, as package.json pins it', () => {
    expect(manifest.runtime).toBe(runtimeDependency())
    const installed = JSON.parse(readFileSync(join(__dirname, '..', '..', 'node_modules', '@kledg', 'catala-runtime', 'package.json'), 'utf8')) as { version: string }
    expect(`@kledg/catala-runtime@${installed.version}`).toBe(manifest.runtime)
  })

  it('lists exactly the sources and generated files', () => {
    expect(Object.keys(manifest.files).sort()).toEqual(Object.keys(actual).sort())
  })

  it('matches every file hash (run scripts/generate.sh after editing a .catala_fr file)', () => {
    for (const [file, hash] of Object.entries(manifest.files)) expect(actual[file], file).toBe(hash)
  })
})
