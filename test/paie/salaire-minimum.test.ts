import { describe, expect, it } from 'vitest'
import * as Travail_l3242_1 from '../../src/modules/Travail_l3242_1.js'
import * as Decret_2024_951_1 from '../../src/modules/Decret_2024_951_1.js'
import { cents, date, decimalOf, isoDate } from '../../src/valeurs.js'

// The SMIC of the day: the latest décret or arrêté in effect (Code du travail
// L3231-5 to L3231-11), and the monthly amount for 35 hours a week (L3242-1).
const smic = (day: string, mayotte = false) => Travail_l3242_1.salaireMinimumDuJour({ dateAppreciationIn: date(day), mayotteIn: mayotte })

function hourly(day: string, mayotte = false): number {
  const r = smic(day, mayotte)
  if (!r.applicable) throw new Error(`no SMIC on ${day}`)
  return cents(r.montantHoraire)
}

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
  it('gives the monthly SMIC for 35 hours a week and names the text (Décret n° 2024-951, art. 1)', () => {
    const r = smic('2025-03-01')
    expect(r.applicable).toBe(true)
    expect(cents(r.montantHoraire)).toBe(1_188)
    expect(r.mensuelConnu).toBe(true)
    expect(cents(r.montantMensuel)).toBe(180_180)
    expect(isoDate(r.dateEffet)).toBe('2024-11-01')
    expect(r.texteDuSmic.tag).toBe('Decret2024_951')
    expect(decimalOf(r.heuresMensuelles)).toBeCloseTo(151.6667, 4)
    expect(Decret_2024_951_1.salaireMinimum({ dateAppreciationIn: date('2025-03-01'), mayotteIn: false }).enVigueur).toBe(true)
    expect(Decret_2024_951_1.versions.Decret20249511_2024_10_25.source).toBe('LEGIARTI000050393533')
    expect(cents(smic('2026-01-15').montantMensuel)).toBe(182_303)
  })
  it('gives no monthly amount before the legal working time held (L3121-27, 10 August 2016)', () => {
    const before = smic('2016-08-09')
    expect(before.applicable).toBe(true)
    expect(cents(before.montantHoraire)).toBe(967)
    expect(before.mensuelConnu).toBe(false)
    const after = smic('2016-08-10')
    expect(after.mensuelConnu).toBe(true)
    expect(cents(after.montantMensuel)).toBe(146_662)
  })
  it('gives the amount of Mayotte from 2018', () => {
    expect(hourly('2018-01-01', true)).toBe(746)
    expect(hourly('2026-01-01', true)).toBe(933)
    expect(hourly('2026-12-01', true)).toBe(971)
    expect(smic('2017-06-30', true).applicable).toBe(false)
  })
  it('has no rule before 2014', () => {
    expect(smic('2013-12-31').applicable).toBe(false)
    expect(smic('2013-12-31').texteDuSmic.tag).toBe('AucunSmic')
  })
})
