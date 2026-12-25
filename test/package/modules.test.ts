import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { Ccom_d123_200, Cgi_219, Cgi_293_b, Pcg2019_932_1 } from '../../src/index.js'
import * as Is from '../../src/modules/Cgi_219.js'
import {
  CatalaError,
  UNIT,
  absent,
  cents,
  date,
  decimal,
  decimalOf,
  int,
  integer,
  isoDate,
  money,
  option,
  optional,
  percentOf,
  present,
  textInForce,
} from '../../src/valeurs.js'

const root = fileURLToPath(new URL('../..', import.meta.url))

describe('src/modules (scripts/modules.mjs)', () => {
  it('is up to date with src/generated', () => {
    expect(() => execFileSync('node', ['scripts/modules.mjs', '--check'], { cwd: root, stdio: 'pipe' })).not.toThrow()
  }, 60_000)

  it('exports the rules of a module without its test scopes or source positions', () => {
    expect(Object.keys(Is).sort()).toEqual(
      ['DureeExercice', 'NatureGain', 'Texte', 'detentionCapital', 'impositionPlusValueLongTerme', 'impotAuPlafond', 'impotSurLesSocietes', 'tauxPlusValueLongTerme', 'texteApplicable', 'versions'].sort(),
    )
  })

  it('leaves no test scope in any module', async () => {
    const dir = new URL('../../src/modules/', import.meta.url)
    for (const f of readdirSync(dir)) {
      const m = (await import(new URL(f, dir).href)) as Record<string, unknown>
      for (const name of Object.keys(m)) expect(name, `${f}: ${name}`).not.toMatch(/^(loc|__tests)$/)
    }
  }, 120_000)

  it('exports each module as a namespace of the package', () => {
    expect(Cgi_219.impotSurLesSocietes).toBe(Is.impotSurLesSocietes)
    expect(typeof Cgi_293_b.texteApplicable).toBe('function')
    expect(typeof Pcg2019_932_1).toBe('object')
  })

  it('names the version of each case of Texte from the Catala file', () => {
    expect(Cgi_219.versions.Cgi219_2023).toEqual({
      source: 'LEGIARTI000046868562',
      url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000046868562',
      from: '2023-01-01',
      to: '2026-02-21',
    })
    expect(Cgi_219.versions.Cgi219_2026.from).toBe('2026-02-21')
  })

  it('names the version a case stands for when it applies before its text is in force', () => {
    // D123-200 of 2024-03-01 applies to the exercices opened from 2024-01-01,
    // while the version of 2020 is still in force until 2024-03-01.
    expect(Ccom_d123_200.versions.Ccom2024).toEqual({
      source: 'LEGIARTI000049216681',
      url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049216681',
      from: '2024-03-01',
    })
    expect(Ccom_d123_200.versions.Ccom2020.source).toBe('LEGIARTI000041553396')
    expect(textInForce(Ccom_d123_200, '2024-01-01')?.version).toBe('Ccom2024')
  })
})

describe('valeurs', () => {
  it('converts dates', () => {
    expect(isoDate(date('2026-02-28'))).toBe('2026-02-28')
    expect(() => date('2026-02-30')).toThrow(RangeError)
    expect(() => date('26-02-01')).toThrow(RangeError)
  })

  it('converts amounts and integers', () => {
    expect(money(12_345)).toBe(12_345n)
    expect(cents(12_345n)).toBe(12_345)
    expect(() => money(1.5)).toThrow(RangeError)
    expect(() => cents(2n ** 60n)).toThrow(RangeError)
    expect(integer(-3)).toBe(-3n)
    expect(int(7n)).toBe(7)
  })

  it('converts decimals', () => {
    expect(decimal(0.1).toString()).toBe(decimal('1/10').toString())
    expect(decimal(1e-7).den).toBe(10_000_000n)
    expect(decimal(2.5e21).num).toBe(2_500_000_000_000_000_000_000n)
    expect(percentOf(decimal('0.25'))).toBe(25)
    expect(decimalOf(decimal('1/3'))).toBeCloseTo(1 / 3, 9)
  })

  it('converts options', () => {
    expect(optional(present(3))).toBe(3)
    expect(optional(absent)).toBeNull()
    expect(option(null)).toBe(absent)
    expect(optional(option(4))).toBe(4)
  })

  it('gives the text in force on a day, or null before the first version', () => {
    expect(textInForce(Cgi_219, '2026-06-30')).toEqual({ version: 'Cgi219_2026', text: Cgi_219.versions.Cgi219_2026 })
    expect(textInForce(Cgi_219, date('2024-12-31'))?.version).toBe('Cgi219_2023')
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })

  it('calls a compiled rule with them', () => {
    const r = Cgi_219.impotSurLesSocietes({
      dateAppreciationIn: date('2026-12-31'),
      beneficeImposableIn: money(10_000_000),
      chiffreAffairesIn: money(50_000_000),
      dureeExerciceIn: Cgi_219.DureeExercice.MoisEntiers(integer(12)),
      capitalEntierementLibereIn: true,
      detentionPersonnesPhysiquesIn: true,
    })
    expect(cents(r.impot)).toBeGreaterThan(0)
    expect(UNIT).toBeNull()
    expect(CatalaError).toBeTypeOf('function')
  })
})
