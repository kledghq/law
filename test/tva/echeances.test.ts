import { describe, expect, it } from 'vitest'
import { shiftedExerciceVatReturnDueDate, simplifiedRegimeAdditionalPeriod, simplifiedRegimeFiling, simplifiedRegimeInstalments, simplifiedVatRegimeEnd, simplifiedRegimeFirstPeriod, simplifiedRegimeLastPeriod, vatInstalmentsOfShiftedExercice, vatReturnDueDate } from '../../src/api/tva/echeances.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'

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
    expect(vatReturnDueDate({ asOf: '2024-11-30', regime: 'monthly_or_quarterly', period: 'calendar_month', periodEnd: '2024-11-30', filingDay: 19 }).applicable).toBe(false)
  })
  it('before 2025, dates the simplified return from CGI ann. II 242 sexies and 242 septies A', () => {
    const ca12 = (year: number) => applied(vatReturnDueDate({ asOf: `${year}-12-31`, regime: 'simplified', period: 'calendar_year', periodEnd: `${year}-12-31`, exerciceEnd: `${year}-12-31` }))
    expect(ca12(2024)).toMatchObject({ dueDate: '2025-05-05', version: 'Cgian2242sexies2015_01_01' })
    expect(ca12(2024).sources[0].url).toContain('LEGIARTI000030066029')
    expect(ca12(2020)).toMatchObject({ dueDate: '2021-05-04' })
    expect(ca12(2014)).toMatchObject({ dueDate: '2015-05-05', version: 'Cgian2242sexies2009_03_23' })
    expect(applied(vatReturnDueDate({ asOf: '2008-12-31', regime: 'simplified', period: 'calendar_year', periodEnd: '2008-12-31', exerciceEnd: '2008-12-31' }))).toMatchObject({ dueDate: '2009-05-05', version: 'Cgian2242sexies2009_03_23' })
    expect(applied(vatReturnDueDate({ asOf: '2023-11-30', regime: 'simplified', period: 'other', periodEnd: '2023-11-30', exerciceEnd: '2023-11-30' }))).toMatchObject({ dueDate: '2024-02-29', version: 'Cgian2242septiesa2015_01_01' })
    expect(vatReturnDueDate({ asOf: '2024-06-30', regime: 'simplified', period: 'other', periodEnd: '2024-06-30', exerciceEnd: '2024-12-31' }).applicable).toBe(false)
  })
})

describe('simplified regime: acomptes, returns, end (CGI 287, 3 to 3 ter; loi n° 2025-127, art. 38, VI)', () => {
  it('gives 55 % in July and 40 % in December from 2015, four acomptes before', () => {
    const r = applied(simplifiedRegimeInstalments({ asOf: '2015-01-01', previousExerciceVatCents: 1_000_000 }))
    expect(r).toMatchObject({ version: 'Cgi287_2015_01_01', instalmentsProvided: true, exempt: false, exemptionThresholdCents: 100_000 })
    expect(r.instalments).toEqual([{ month: 7, percent: 55, amountCents: 550_000 }, { month: 12, percent: 40, amountCents: 400_000 }])
    expect(applied(simplifiedRegimeInstalments({ asOf: '2014-12-31', previousExerciceVatCents: 1_000_000 })).instalments).toEqual([
      { month: 4, percent: 25, amountCents: 250_000 },
      { month: 7, percent: 25, amountCents: 250_000 },
      { month: 10, percent: 25, amountCents: 250_000 },
      { month: 12, percent: 20, amountCents: 200_000 },
    ])
    expect(simplifiedRegimeInstalments({ asOf: '2010-12-31', previousExerciceVatCents: 0 }).applicable).toBe(false)
  })
  it('exempts a tax under 1 000 €, and handles amounts above 2^31 cents', () => {
    expect(applied(simplifiedRegimeInstalments({ asOf: '2026-07-01', previousExerciceVatCents: 99_999 }))).toMatchObject({ exempt: true, instalments: [] })
    expect(applied(simplifiedRegimeInstalments({ asOf: '2026-07-01', previousExerciceVatCents: 100_000 })).exempt).toBe(false)
    expect(applied(simplifiedRegimeInstalments({ asOf: '2024-07-15', previousExerciceVatCents: 3_000_000_001 })).instalments.map((a) => a.amountCents)).toEqual([1_650_000_001, 1_200_000_000])
  })
  it('provides no acomptes from 2027, except until the end of a transitional exercice', () => {
    const r = applied(simplifiedRegimeInstalments({ asOf: '2027-01-01', previousExerciceVatCents: 1_000_000 }))
    expect(r).toMatchObject({ version: 'Cgi287_2027', instalmentsProvided: false, exemptionThresholdCents: null, instalments: [] })
    expect(r.sources.map((s) => s.url)).toEqual([expect.stringContaining('LEGIARTI000051190827'), expect.stringContaining('LEGIARTI000051173121')])
    const july = applied(simplifiedRegimeInstalments({ asOf: '2027-07-15', previousExerciceVatCents: 1_000_000, transitionalExerciceEnd: '2027-09-30' }))
    expect(july).toMatchObject({ version: 'Cgi287_2026', instalmentsProvided: true })
    expect(applied(simplifiedRegimeInstalments({ asOf: '2027-10-01', previousExerciceVatCents: 1_000_000, transitionalExerciceEnd: '2027-09-30' })).instalmentsProvided).toBe(false)
  })
  it('files annually, monthly above 15 000 € of VAT from 2015, quarterly or monthly under 3 ter from 2022', () => {
    const filing = (asOf: string, previousYearVatCents: number, more: object = {}) => applied(simplifiedRegimeFiling({ asOf, previousYearVatCents, ...more }))
    expect(filing('2014-06-01', 2_000_000)).toMatchObject({ filing: 'annual', monthlyThresholdCents: null, quarterlyThresholdCents: null })
    expect(filing('2015-01-01', 1_500_000)).toMatchObject({ filing: 'annual', monthlyThresholdCents: 1_500_000 })
    expect(filing('2026-01-01', 1_500_001)).toMatchObject({ filing: 'monthly' })
    expect(filing('2026-01-01', 2_000_000, { underTurnoverThresholds: false })).toMatchObject({ filing: 'annual' })
    expect(filing('2022-01-01', 300_000, { acquisitionsOrImports: true, annualVatCents: 399_999 })).toMatchObject({ filing: 'quarterly', quarterlyThresholdCents: 400_000 })
    expect(filing('2026-12-01', 300_000, { acquisitionsOrImports: true, annualVatCents: 400_000 })).toMatchObject({ filing: 'monthly' })
    expect(filing('2021-12-31', 300_000, { acquisitionsOrImports: true, annualVatCents: 400_000 })).toMatchObject({ filing: 'annual', quarterlyThresholdCents: null })
    expect(filing('2027-01-01', 2_000_000_000)).toMatchObject({ filing: 'regime_ended' })
    expect(filing('2027-06-01', 2_000_000_000, { transitionalExerciceEnd: '2027-06-30' })).toMatchObject({ filing: 'monthly', version: 'Cgi287_2026' })
    expect(() => simplifiedRegimeFiling({ asOf: '2026-01-01', previousYearVatCents: 0, acquisitionsOrImports: true })).toThrow(TypeError)
  })
  it('ends the regime on 31 December 2026, or at the closing of a shifted exercice', () => {
    expect(applied(simplifiedVatRegimeEnd({ asOf: '2026-12-13' }))).toMatchObject({ firstDayAfter: '2027-01-01', lastDay: '2026-12-31', version: 'Loi202512738_2025_02_16' })
    expect(applied(simplifiedVatRegimeEnd({ asOf: '2026-12-13', shiftedExerciceEnd: '2027-06-30' }))).toMatchObject({ firstDayAfter: '2027-07-01', lastDay: '2027-06-30' })
    expect(simplifiedVatRegimeEnd({ asOf: '2025-02-15' }).applicable).toBe(false)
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
