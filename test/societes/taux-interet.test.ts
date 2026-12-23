import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { latePaymentPenaltyRate, legalInterestRate, partnerInterestLimitRate } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

// Rates of the arrêtés, percent: [semester, natural persons, other cases]
const ARRETES: [string, string, number, number][] = [
  ['2015-01-01', '2015-H1', 4.06, 0.93], ['2015-07-01', '2015-H2', 4.29, 0.99],
  ['2016-01-01', '2016-H1', 4.54, 1.01], ['2016-07-01', '2016-H2', 4.35, 0.93],
  ['2017-01-01', '2017-H1', 4.16, 0.9], ['2017-07-01', '2017-H2', 3.94, 0.9],
  ['2018-01-01', '2018-H1', 3.73, 0.89], ['2018-07-01', '2018-H2', 3.6, 0.88],
  ['2019-01-01', '2019-H1', 3.4, 0.86], ['2019-07-01', '2019-H2', 3.26, 0.87],
  ['2020-01-01', '2020-H1', 3.15, 0.87], ['2020-07-01', '2020-H2', 3.11, 0.84],
  ['2021-01-01', '2021-H1', 3.14, 0.79], ['2021-07-01', '2021-H2', 3.12, 0.76],
  ['2022-01-01', '2022-H1', 3.13, 0.76], ['2022-07-01', '2022-H2', 3.15, 0.77],
  ['2023-01-01', '2023-H1', 4.47, 2.06], ['2023-07-01', '2023-H2', 6.82, 4.22],
  ['2024-01-01', '2024-H1', 8.01, 5.07], ['2024-07-01', '2024-H2', 8.16, 4.92],
  ['2025-01-01', '2025-H1', 7.21, 3.71], ['2025-07-01', '2025-H2', 6.65, 2.76],
  ['2026-01-01', '2026-H1', 6.67, 2.62], ['2026-07-01', '2026-H2', 6.84, 2.75],
]

describe('legalInterestRate (CMF L313-2, semester arrêtés)', () => {
  it.each(ARRETES)('gives the rates of the semester starting %s', (start, semester, privatePct, otherPct) => {
    const r = applied(legalInterestRate({ asOf: start }))
    expect(r.semester).toBe(semester)
    expect(r.privateIndividualRate).toBeCloseTo(privatePct / 100, 9)
    expect(r.otherCasesRate).toBeCloseTo(otherPct / 100, 9)
    expect(r.sources.length).toBe(2)
  })

  it('changes on 1 July and 1 January, and holds nothing before 2015 or after the last arrêté', () => {
    expect(applied(legalInterestRate({ asOf: '2026-06-30' })).otherCasesRate).toBeCloseTo(0.0262, 9)
    expect(applied(legalInterestRate({ asOf: '2026-12-31' })).otherCasesRate).toBeCloseTo(0.0275, 9)
    expect(legalInterestRate({ asOf: '2014-12-31' }).applicable).toBe(false)
    expect(legalInterestRate({ asOf: '2027-01-01' }).applicable).toBe(false)
  })

  it('reads the 2023-H2 arrêté on 1 July 2023 (before its correction) and the 2022-H2 one before its publication', () => {
    expect(applied(legalInterestRate({ asOf: '2023-07-01' })).otherCasesRate).toBeCloseTo(0.0422, 9)
    expect(applied(legalInterestRate({ asOf: '2022-07-01' })).otherCasesRate).toBeCloseTo(0.0077, 9)
  })
})

describe('latePaymentPenaltyRate (C. com. L441-10, II)', () => {
  it('is the ECB rate of 1 January plus 10 points without an agreed rate', () => {
    const r = applied(latePaymentPenaltyRate({ asOf: '2026-03-15', ecbRate: 0.0215 }))
    expect(r.rate).toBeCloseTo(0.1215, 9)
    expect(r.basis).toBe('default')
    expect(r.ecbReferenceDay).toBe('2026-01-01')
    expect(r.floorRate).toBeCloseTo(0.0786, 9)
    expect(r.agreedRateValid).toBeNull()
  })

  it('takes 1 July for the second semester', () => {
    const r = applied(latePaymentPenaltyRate({ asOf: '2026-07-01', ecbRate: 0.024 }))
    expect(r.ecbReferenceDay).toBe('2026-07-01')
    expect(r.rate).toBeCloseTo(0.124, 9)
    expect(r.legalInterestRate).toBeCloseTo(0.0275, 9)
  })

  it('keeps an agreed rate at or above three times the legal interest rate, else the default rate', () => {
    const at = applied(latePaymentPenaltyRate({ asOf: '2026-03-15', agreedRate: 0.0786, ecbRate: 0.0215 }))
    expect(at.basis).toBe('agreed')
    expect(at.rate).toBeCloseTo(0.0786, 9)
    const below = applied(latePaymentPenaltyRate({ asOf: '2026-03-15', agreedRate: 0.0785, ecbRate: 0.0215 }))
    expect(below.agreedRateValid).toBe(false)
    expect(below.basis).toBe('default')
    expect(below.rate).toBeCloseTo(0.1215, 9)
  })

  it('is not applicable before L441-10 or without the arrêté of the semester', () => {
    expect(latePaymentPenaltyRate({ asOf: '2019-04-25', ecbRate: 0 }).applicable).toBe(false)
    expect(latePaymentPenaltyRate({ asOf: '2027-01-02', ecbRate: 0.024 }).applicable).toBe(false)
  })
})

describe('partnerInterestLimitRate (CGI 39, 1, 3°, avis TMP)', () => {
  it('averages the four quarters of a calendar exercice', () => {
    // 2025: 4,92 ; 4,60 ; 4,36 ; 4,30 (avis of 24 December 2025, before the closing)
    const r = applied(partnerInterestLimitRate({ openingDate: '2025-01-01', closingDate: '2025-12-31' }))
    expect(r.months).toBe(12)
    expect(r.rate).toBeCloseTo(0.04545, 9)
    expect(r.roundedRate).toBeCloseTo(0.0455, 9)
    expect(r.quarters.map((q) => q.quarter)).toEqual(['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4'])
  })

  it('weighs months across quarters for a closing at the end of March', () => {
    // April 2025 to March 2026: 4,60 ; 4,36 ; 4,30 ; 4,31
    const r = applied(partnerInterestLimitRate({ openingDate: '2025-04-01', closingDate: '2026-03-31' }))
    expect(r.rate).toBeCloseTo(0.043925, 9)
    expect(r.roundedRate).toBeCloseTo(0.0439, 9)
  })

  it('takes the last published rate for a quarter whose avis is not out at the closing', () => {
    // Avis of 2026-Q4 not published on 2026-12-31 in the data held: 2026-Q3 (4,63) stands in.
    const r = applied(partnerInterestLimitRate({ openingDate: '2026-01-01', closingDate: '2026-12-31' }))
    expect(r.quarters.find((q) => q.quarter === '2026-Q3')?.months).toBe(6)
    expect(r.rate).toBeCloseTo((4.31 * 3 + 4.35 * 3 + 4.63 * 6) / 12 / 100, 9)
  })

  it('counts the closing month only when the exercice closes on its last day, and a short exercice over its months', () => {
    const r = applied(partnerInterestLimitRate({ openingDate: '2024-01-01', closingDate: '2024-06-15' }))
    expect(r.months).toBe(5)
    // The 2024-Q2 avis is published on 29 June, after the closing: 2024-Q1 (5,97) stands in.
    expect(r.rate).toBeCloseTo(0.0597, 9)
    expect(r.quarters).toEqual([{ quarter: '2024-Q1', months: 5, rate: 0.0597 }])
  })

  it('is not applicable before 2019 or when the closing precedes the opening', () => {
    expect(partnerInterestLimitRate({ openingDate: '2018-07-01', closingDate: '2019-06-30' }).applicable).toBe(false)
    expect(partnerInterestLimitRate({ openingDate: '2025-01-01', closingDate: '2024-12-31' }).applicable).toBe(false)
  })
})
