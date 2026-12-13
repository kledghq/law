import { describe, expect, it } from 'vitest'
import { socialSecurityCeiling, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('socialSecurityCeiling', () => {
  it('gives the PASS of each year', () => {
    expect(applied(socialSecurityCeiling({ asOf: '2026-06-30' }))).toMatchObject({ yearlyCents: 4_806_000, monthlyCents: 400_500, dailyCents: 22_000, hourlyCents: 3_000, version: 'PASS 2026' })
    expect(applied(socialSecurityCeiling({ asOf: '2025-12-31' })).yearlyCents).toBe(4_710_000)
    expect(applied(socialSecurityCeiling({ asOf: '2024-01-01' })).yearlyCents).toBe(4_636_800)
    expect(applied(socialSecurityCeiling({ asOf: '2023-01-01' })).yearlyCents).toBe(4_399_200)
  })
  it('covers every year from 2014 by its arrêté', () => {
    const monthly: Record<number, number> = { 2014: 3_129, 2015: 3_170, 2016: 3_218, 2017: 3_269, 2018: 3_311, 2019: 3_377, 2020: 3_428, 2021: 3_428, 2022: 3_428, 2023: 3_666, 2024: 3_864, 2025: 3_925, 2026: 4_005, 2027: 4_075 }
    for (const [year, euros] of Object.entries(monthly)) {
      const r = applied(socialSecurityCeiling({ asOf: `${year}-07-01` }))
      expect(r.monthlyCents).toBe(euros * 100)
      expect(r.yearlyCents).toBe(euros * 1_200)
      expect(r.provisional).toBe(false)
      expect(r.sources[0].label).toContain(`pour ${Number(year) === 2027 ? "l'année " : ''}${year}`)
    }
    expect(applied(socialSecurityCeiling({ asOf: '2014-01-01' }))).toMatchObject({ monthlyCents: 312_900, dailyCents: 17_200 })
    expect(applied(socialSecurityCeiling({ asOf: '2013-12-31' }))).toMatchObject({ monthlyCents: 308_600, dailyCents: null })
  })
  it('names the arrêté of the year', () => {
    expect(applied(socialSecurityCeiling({ asOf: '2026-01-01' })).sources[0].label).toContain('22 décembre 2025')
    expect(applied(socialSecurityCeiling({ asOf: '2027-01-01' })).sources[0].label).toContain('18 novembre 2026')
  })
  it('says when a year has no arrêté yet and carries the last value', () => {
    const later = applied(socialSecurityCeiling({ asOf: '2028-03-01' }))
    expect(later).toMatchObject({ yearlyCents: 4_890_000, provisional: true })
    expect(later.version).toContain("celui de 2028 n'étant pas publié")
    expect(applied(socialSecurityCeiling({ asOf: '2027-12-31' })).provisional).toBe(false)
  })
  it('has no value before the first one held', () => {
    expect(socialSecurityCeiling({ asOf: '1990-01-01' }).applicable).toBe(false)
  })
})
