import { describe, expect, it } from 'vitest'
import { minimumWage, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const hourly = (asOf: string, mayotte = false) => applied(minimumWage({ asOf, mayotte })).hourlyCents

describe('minimumWage', () => {
  it('gives the hourly SMIC of each revaluation since 2014', () => {
    expect(hourly('2014-01-01')).toBe(953)
    expect(hourly('2015-06-30')).toBe(961)
    expect(hourly('2017-01-01')).toBe(976)
    expect(hourly('2018-01-01')).toBe(988)
    expect(hourly('2019-01-01')).toBe(1_003)
    expect(hourly('2020-01-01')).toBe(1_015)
    expect(hourly('2021-01-01')).toBe(1_025)
    expect(hourly('2022-01-01')).toBe(1_057)
    expect(hourly('2022-05-01')).toBe(1_085)
    expect(hourly('2022-08-01')).toBe(1_107)
    expect(hourly('2023-01-01')).toBe(1_127)
    expect(hourly('2023-05-01')).toBe(1_152)
    expect(hourly('2024-01-01')).toBe(1_165)
    expect(hourly('2026-01-01')).toBe(1_202)
  })
  it('applies a text from its date of effect, not from its publication', () => {
    // Décret n° 2015-1688, in force on 19 December 2015, for 1 January 2016.
    expect(hourly('2015-12-31')).toBe(961)
    expect(hourly('2016-01-01')).toBe(967)
    expect(hourly('2021-09-30')).toBe(1_025)
    expect(hourly('2021-10-01')).toBe(1_048)
    expect(hourly('2024-10-31')).toBe(1_165)
    expect(hourly('2024-11-01')).toBe(1_188)
    expect(hourly('2025-12-31')).toBe(1_188)
    expect(hourly('2026-05-31')).toBe(1_202)
    expect(hourly('2026-06-01')).toBe(1_231)
    expect(hourly('2026-11-30')).toBe(1_231)
    expect(hourly('2026-12-01')).toBe(1_251)
  })
  it('gives the monthly SMIC for 35 hours a week and names the text', () => {
    const r = applied(minimumWage({ asOf: '2025-03-01' }))
    expect(r).toMatchObject({ hourlyCents: 1_188, monthlyCents: 180_180, effectiveFrom: '2024-11-01', version: 'Decret_2024_951_1' })
    expect(r.monthlyHours).toBeCloseTo(151.6667, 4)
    expect(r.sources[0].url).toContain('LEGIARTI000050393533')
    expect(applied(minimumWage({ asOf: '2026-01-15' })).monthlyCents).toBe(182_303)
  })
  it('gives no monthly amount before the legal working time held (L3121-27, 10 August 2016)', () => {
    expect(applied(minimumWage({ asOf: '2016-08-09' }))).toMatchObject({ hourlyCents: 967, monthlyCents: null, monthlyHours: null })
    expect(applied(minimumWage({ asOf: '2016-08-10' })).monthlyCents).toBe(146_662)
  })
  it('gives the amount of Mayotte from 2018', () => {
    expect(hourly('2018-01-01', true)).toBe(746)
    expect(hourly('2026-01-01', true)).toBe(933)
    expect(hourly('2026-12-01', true)).toBe(971)
    expect(minimumWage({ asOf: '2017-06-30', mayotte: true }).applicable).toBe(false)
  })
  it('has no rule before 2014', () => {
    expect(minimumWage({ asOf: '2013-12-31' }).applicable).toBe(false)
  })
})
