import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { A3310_2025_taxes, Acompte2571_2026_releve, Ccom_d123_200, Cgi_219, Cgi_293_b, Das2_2026_etat, F2050_2025_2059_e, F2065_2026_2065, Pcg2019_932_1 } from '../../src/index.js'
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

  it('is the only subpath of the package with the values and the PCG list of accounts', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { exports: Record<string, { types: string; default: string }> }
    expect(Object.keys(pkg.exports)).toEqual(['.', './valeurs', './plan-comptable', './package.json', './*'])
    expect(pkg.exports['./*']).toEqual({ types: './dist/modules/*.d.ts', default: './dist/modules/*.js' })
  })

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

  it('names the form, millésime and source files of each part of a form', () => {
    const pdf = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'
    expect(Acompte2571_2026_releve.formulaire).toEqual({
      form: '2571-SD',
      millesime: 2026,
      part: 'releve',
      title: 'Relevé d’acompte',
      formTitle: "Impôt sur les sociétés et contributions assimilées, relevé d'acompte",
      cerfa: '12403*24',
      url: `${pdf}2571-sd/2026/2571-sd_5288.pdf`,
      notice: '51016#24',
      noticeUrl: `${pdf}2571-sd/2026/2571-sd_5289.pdf`,
      site: 'impots.gouv.fr',
      retrieved: '2026-12-12',
      files: [
        { file: '2571-sd_5288.pdf', url: `${pdf}2571-sd/2026/2571-sd_5288.pdf`, pages: [1, 2] },
        { file: '2571-sd_5289.pdf', url: `${pdf}2571-sd/2026/2571-sd_5289.pdf`, pages: [1, 3] },
      ],
    })
    // The annex 3310-A has the notice of the CA3; a form without a notice has none.
    expect(A3310_2025_taxes.formulaire.noticeUrl).toBe(`${pdf}3310-ca3-sd/2025/3310-ca3-sd_5047.pdf`)
    expect(Das2_2026_etat.formulaire).not.toHaveProperty('notice')
    expect(Das2_2026_etat.formulaire.cerfa).toBe('10144*31')
    // One PDF holds the form and its notice.
    expect(F2065_2026_2065.formulaire.files.map((f) => f.url)).toEqual([`${pdf}2065-sd/2026/2065-sd_5381.pdf`, `${pdf}2065-sd/2026/2065-sd_5381.pdf`])
    expect(F2050_2025_2059_e.formulaire.millesime).toBe(2025)
    expect(Cgi_219).not.toHaveProperty('formulaire')
  })

  it('gives every part of a form under formulaires/ its form', async () => {
    const dir = new URL('../../src/modules/', import.meta.url)
    let parts = 0
    for (const f of readdirSync(dir)) {
      const head = readFileSync(new URL(f, dir), 'utf8').split('\n', 1)[0]
      if (!/\(formulaires\/[^/]+\/[^/]+\/\d{4}\//.test(head)) continue
      parts++
      const m = (await import(new URL(f, dir).href)) as { formulaire?: { millesime: number; url: string; files: unknown[] } }
      expect(m.formulaire, f).toBeDefined()
      expect(head, f).toContain(`/${m.formulaire?.millesime}/`)
      expect(m.formulaire?.url, f).toMatch(/^https:\/\//)
      expect(m.formulaire?.files.length, f).toBeGreaterThan(0)
    }
    expect(parts).toBeGreaterThan(100)
  }, 120_000)

  it('dispatches each form held in one millésime, and the scopes one millésime holds', async () => {
    const dir = new URL('../../src/modules/', import.meta.url)
    const held: Record<string, number[]> = {
      Bpf_cadre_c: [2026], Rad2039_declaration: [2027], Releve2067_releve: [2026], Cir2069a_credits: [2026],
      Rci2069_credits: [2026], Rci2069_mecenat: [2026], Ras2494_declaration: [2026], Ifu2561_feuillet: [2026],
      Remb2573_demande: [2026], Rcm2777_declaration: [2026], Avis3514_avis: [2015], Demande3519_demande: [2017],
    }
    for (const [name, years] of Object.entries(held)) {
      const m = (await import(new URL(`${name}.js`, dir).href)) as { formulaires: Record<string, { millesime: number }>; millesimesDisponibles: (i: object) => { millesimes: readonly bigint[] } }
      expect(m.millesimesDisponibles({}).millesimes.map(Number), name).toEqual(years)
      expect(Object.keys(m.formulaires).map(Number), name).toEqual(years)
      for (const y of years) expect(m.formulaires[y].millesime, name).toBe(y)
    }
    const F2065 = await import('../../src/modules/F2065_2065.js')
    expect(F2065.millesimesDeContributionExceptionnelleGrandesEntreprises({}).millesimes).toEqual([2026n])
    const ces = { chiffreDAffairesExerciceIn: money(305_000_000_000), chiffreDAffairesExercicePrecedentIn: money(305_000_000_000), impotExerciceIn: money(3_500_000_000), impotExercicePrecedentIn: money(3_500_000_000) }
    expect(() => F2065.contributionExceptionnelleGrandesEntreprises({ millesimeIn: integer(2026), ...ces })).not.toThrow()
    // The millésime 2025 has no cadre F: the assertion on the millésime fails.
    expect(() => F2065.contributionExceptionnelleGrandesEntreprises({ millesimeIn: integer(2025), ...ces })).toThrow(CatalaError)
    const F2033 = await import('../../src/modules/F2033_2033_d.js')
    expect(F2033.millesimesDeRevenuBrutSocial({}).millesimes).toEqual([2026n])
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
