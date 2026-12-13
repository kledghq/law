import { describe, expect, it } from 'vitest'
import { socialSecurityCeiling, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('socialSecurityCeiling', () => {
  it('gives the PASS of each year', () => {
    expect(applied(socialSecurityCeiling({ asOf: '2026-06-30' }))).toMatchObject({ yearlyCents: 4_806_000, monthlyCents: 400_500, version: 'PASS 2026' })
    expect(applied(socialSecurityCeiling({ asOf: '2025-12-31' })).yearlyCents).toBe(4_710_000)
    expect(applied(socialSecurityCeiling({ asOf: '2024-01-01' })).yearlyCents).toBe(4_636_800)
  })
  it('names the arrêté of the year', () => {
    expect(applied(socialSecurityCeiling({ asOf: '2026-01-01' })).sources[0].label).toContain('22 décembre 2025')
  })
  it('says when a year has no arrêté yet and carries the last value', () => {
    const later = applied(socialSecurityCeiling({ asOf: '2027-03-01' }))
    expect(later).toMatchObject({ yearlyCents: 4_806_000, provisional: true })
    expect(later.version).toContain("celui de 2027 n'étant pas publié")
    expect(applied(socialSecurityCeiling({ asOf: '2026-12-31' })).provisional).toBe(false)
  })
  it('has no value before the first one held', () => {
    expect(socialSecurityCeiling({ asOf: '1990-01-01' }).applicable).toBe(false)
  })
})
