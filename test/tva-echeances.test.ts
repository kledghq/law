import { describe, expect, it } from 'vitest'
import { shiftedExerciceVatReturnDueDate, simplifiedRegimeAdditionalPeriod, simplifiedRegimeFirstPeriod, simplifiedRegimeLastPeriod, vatInstalmentsOfShiftedExercice, vatReturnDueDate } from '../src/api/tva-echeances.js'
import type { Applicable, Dated } from '../src/api/common.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('vatReturnDueDate (CIBS A161-28)', () => {
  it('dates a CA3 on the filing day of the month after the period', () => {
    expect(applied(vatReturnDueDate({ asOf: '2026-11-30', regime: 'monthly_or_quarterly', period: 'calendar_month', periodEnd: '2026-11-30', filingDay: 19 })).dueDate).toBe('2026-12-19')
    expect(applied(vatReturnDueDate({ asOf: '2026-12-31', regime: 'monthly_or_quarterly', period: 'calendar_month', periodEnd: '2026-12-31', filingDay: 24 })).dueDate).toBe('2027-01-24')
    expect(applied(vatReturnDueDate({ asOf: '2027-03-31', regime: 'monthly_or_quarterly', period: 'calendar_quarter', periodEnd: '2027-03-31', filingDay: 21 })).dueDate).toBe('2027-04-21')
  })
  it('dates a calendar year of the monthly or quarterly regime in April', () => {
    expect(applied(vatReturnDueDate({ asOf: '2026-12-31', regime: 'monthly_or_quarterly', period: 'calendar_year', periodEnd: '2026-12-31', filingDay: 15 })).dueDate).toBe('2027-04-15')
  })
  it('gives the second working day of May to the simplified return of a calendar year', () => {
    const ca12 = (year: number) => applied(vatReturnDueDate({ asOf: `${year}-12-31`, regime: 'simplified', period: 'calendar_year', periodEnd: `${year}-12-31`, exerciceEnd: `${year}-12-31` })).dueDate
    expect(ca12(2025)).toBe('2026-05-05')
    expect(ca12(2026)).toBe('2027-05-04')
    expect(ca12(2027)).toBe('2028-05-03')
  })
  it('gives three months after the closing to a shifted exercice, and no date to a period of D162-2 that ends on 31 December', () => {
    const due = (end: string, exerciceEnd = end) => applied(vatReturnDueDate({ asOf: end, regime: 'simplified', period: 'other', periodEnd: end, exerciceEnd })).dueDate
    expect(due('2026-09-30')).toBe('2026-12-31')
    expect(due('2027-02-28')).toBe('2027-05-31')
    expect(due('2025-11-30')).toBe('2026-02-28')
    expect(due('2026-06-15')).toBe('2026-09-15')
    expect(due('2025-12-31', '2026-06-30')).toBeNull()
  })
  it('follows the agricultural and annual rows, and the two versions of the annual one', () => {
    expect(applied(vatReturnDueDate({ asOf: '2025-12-31', regime: 'agricultural', period: 'calendar_quarter', periodEnd: '2025-12-31' })).dueDate).toBe('2026-02-05')
    expect(applied(vatReturnDueDate({ asOf: '2026-01-31', regime: 'agricultural', period: 'calendar_month', periodEnd: '2026-01-31', filingDay: 16 })).dueDate).toBe('2026-02-16')
    expect(applied(vatReturnDueDate({ asOf: '2026-06-30', regime: 'agricultural', period: 'other', periodEnd: '2026-06-30', exerciceEnd: '2026-06-30' })).dueDate).toBe('2026-11-05')
    const annualMonth = (asOf: string) => applied(vatReturnDueDate({ asOf, regime: 'annual', period: 'calendar_month', periodEnd: '2025-02-28' }))
    expect(annualMonth('2025-03-21')).toMatchObject({ dueDate: '2025-03-25', version: 'Cibsa16128_2025_01_01' })
    expect(annualMonth('2025-03-21').sources[0].url).toContain('LEGIARTI000049803718')
    expect(annualMonth('2025-03-22')).toMatchObject({ dueDate: '2025-06-25', version: 'Cibsa16128_2025_03_22' })
    expect(annualMonth('2025-03-22').sources[0].url).toContain('LEGIARTI000051359502')
  })
  it('needs the filing day or the closing where the row uses it, and has no rule before 2025', () => {
    expect(() => vatReturnDueDate({ asOf: '2026-11-30', regime: 'monthly_or_quarterly', period: 'calendar_month', periodEnd: '2026-11-30' })).toThrow(TypeError)
    expect(() => vatReturnDueDate({ asOf: '2026-11-30', regime: 'monthly_or_quarterly', period: 'calendar_month', periodEnd: '2026-11-30', filingDay: 25 })).toThrow(TypeError)
    expect(() => vatReturnDueDate({ asOf: '2026-12-31', regime: 'simplified', period: 'calendar_year', periodEnd: '2026-12-31' })).toThrow(TypeError)
    expect(vatReturnDueDate({ asOf: '2024-12-31', regime: 'simplified', period: 'calendar_year', periodEnd: '2024-12-31', exerciceEnd: '2024-12-31' }).applicable).toBe(false)
  })
})

describe('periods of the start and end of the simplified regime (CIBS D162-2)', () => {
  it('starts on 1 January and ends at the closing of the year', () => {
    expect(applied(simplifiedRegimeFirstPeriod({ asOf: '2025-01-01', exerciceEnd: '2025-06-30' }))).toMatchObject({ start: '2025-01-01', end: '2025-06-30' })
  })
  it('ends on 31 December of the year the exercice opened', () => {
    const r = applied(simplifiedRegimeLastPeriod({ asOf: '2025-12-31', exerciceStart: '2025-07-01' }))
    expect(r).toMatchObject({ start: '2025-07-01', end: '2025-12-31' })
    expect(r.sources[0].url).toContain('LEGIARTI000049803740')
  })
  it('makes a calendar year without a closing an additional period', () => {
    expect(applied(simplifiedRegimeAdditionalPeriod({ asOf: '2025-12-31', year: 2025, closings: ['2024-09-30', '2026-03-31'] }))).toMatchObject({ additional: true, start: '2025-01-01', end: '2025-12-31' })
    expect(applied(simplifiedRegimeAdditionalPeriod({ asOf: '2025-12-31', year: 2025, closings: ['2025-09-30'] })).additional).toBe(false)
  })
  it('has no rule before 2025', () => {
    expect(simplifiedRegimeFirstPeriod({ asOf: '2024-12-31', exerciceEnd: '2024-06-30' }).applicable).toBe(false)
    expect(simplifiedRegimeLastPeriod({ asOf: '2024-12-31', exerciceStart: '2024-07-01' }).applicable).toBe(false)
    expect(simplifiedRegimeAdditionalPeriod({ asOf: '2024-12-31', year: 2024, closings: [] }).applicable).toBe(false)
  })
})

describe('shifted exercice (CGI ann. II 242 septies A)', () => {
  it('files within three months of the closing, by A161-28 from 2025', () => {
    expect(applied(shiftedExerciceVatReturnDueDate({ asOf: '2014-09-30', exerciceEnd: '2014-09-30' }))).toMatchObject({ concerned: true, dueDate: '2014-12-31', version: 'Cgian2242septiesa2011_12_31' })
    expect(applied(shiftedExerciceVatReturnDueDate({ asOf: '2023-11-30', exerciceEnd: '2023-11-30' }))).toMatchObject({ dueDate: '2024-02-29', version: 'Cgian2242septiesa2015_01_01' })
    const r = applied(shiftedExerciceVatReturnDueDate({ asOf: '2026-03-31', exerciceEnd: '2026-03-31' }))
    expect(r).toMatchObject({ dueDate: '2026-06-30', version: 'Cgian2242septiesa2025_01_01' })
    expect(r.sources.map((s) => s.url.slice(-20))).toEqual(['LEGIARTI000049826453', 'LEGIARTI000051359502'])
  })
  it('does not concern a closing in December or within a month', () => {
    expect(applied(shiftedExerciceVatReturnDueDate({ asOf: '2026-12-31', exerciceEnd: '2026-12-31' }))).toMatchObject({ concerned: false, dueDate: null })
    expect(applied(shiftedExerciceVatReturnDueDate({ asOf: '2020-06-15', exerciceEnd: '2020-06-15' }))).toMatchObject({ concerned: false, dueDate: null })
  })
  it('gives the acomptes of July and December from 2015', () => {
    const of = (deadlineMonth: number) => applied(vatInstalmentsOfShiftedExercice({ asOf: '2026-01-01', deadlineYear: 2026, deadlineMonth })).instalments
    for (const m of [1, 2, 4, 5]) expect(of(m)).toEqual([{ year: 2026, month: 7 }, { year: 2026, month: 12 }])
    for (const m of [6, 7, 8, 9, 10]) expect(of(m)).toEqual([{ year: 2026, month: 12 }, { year: 2027, month: 7 }])
    for (const m of [11, 12]) expect(of(m)).toEqual([{ year: 2027, month: 7 }, { year: 2027, month: 12 }])
    expect(of(3)).toEqual([])
  })
  it('gave four quarterly acomptes until 2014', () => {
    const r = applied(vatInstalmentsOfShiftedExercice({ asOf: '2014-12-31', deadlineYear: 2014, deadlineMonth: 9 }))
    expect(r.instalments).toEqual([{ year: 2014, month: 12 }, { year: 2015, month: 4 }, { year: 2015, month: 7 }, { year: 2015, month: 10 }])
    expect(r.sources[0].url).toContain('LEGIARTI000025082820')
    expect(applied(vatInstalmentsOfShiftedExercice({ asOf: '2015-01-01', deadlineYear: 2015, deadlineMonth: 9 })).instalments).toEqual([{ year: 2015, month: 12 }, { year: 2016, month: 7 }])
  })
  it('rejects a month out of range and has no rule before 2011-12-31', () => {
    expect(() => vatInstalmentsOfShiftedExercice({ asOf: '2026-01-01', deadlineYear: 2026, deadlineMonth: 13 })).toThrow(RangeError)
    expect(vatInstalmentsOfShiftedExercice({ asOf: '2011-12-30', deadlineYear: 2011, deadlineMonth: 6 }).applicable).toBe(false)
    expect(shiftedExerciceVatReturnDueDate({ asOf: '2011-12-30', exerciceEnd: '2011-06-30' }).applicable).toBe(false)
  })
})
