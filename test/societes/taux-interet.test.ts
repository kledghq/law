import { describe, expect, it } from 'vitest'
import * as Ccom_l441_10 from '../../src/modules/Ccom_l441_10.js'
import * as Cgi_39 from '../../src/modules/Cgi_39.js'
import * as Monetaire_et_financier_l313_2 from '../../src/modules/Monetaire_et_financier_l313_2.js'
import * as Modules from '../../src/modules.js'
import { absent, date, decimal, int, isoDate, percentOf, present, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const legal = (day: string) => Monetaire_et_financier_l313_2.tauxDeLInteretLegal(on(day))

// Rates of the arrêtés, percent: [first day of the semester, semester, natural persons, other cases]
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
  it.each(ARRETES)('gives the rates of the semester starting %s (%s)', (start, _semester, privatePct, otherPct) => {
    const r = legal(start)
    expect(r.enVigueur).toBe(true)
    expect(isoDate(r.debutSemestre)).toBe(start)
    expect(percentOf(r.tauxParticuliers)).toBe(privatePct)
    expect(percentOf(r.tauxAutresCas)).toBe(otherPct)
  })

  it('changes on 1 July and 1 January, and holds nothing before 2015 or after the last arrêté', () => {
    expect(percentOf(legal('2026-06-30').tauxAutresCas)).toBe(2.62)
    expect(percentOf(legal('2026-12-31').tauxAutresCas)).toBe(2.75)
    expect(legal('2014-12-31').enVigueur).toBe(false)
    expect(legal('2027-01-01').enVigueur).toBe(false)
  })

  it('reads the 2023-H2 arrêté on 1 July 2023 (before its correction) and the 2022-H2 one before its publication', () => {
    expect(percentOf(legal('2023-07-01').tauxAutresCas)).toBe(4.22)
    expect(percentOf(legal('2022-07-01').tauxAutresCas)).toBe(0.77)
  })

  it('names the arrêté applied, whose module holds its text (the tag is the module name without its underscore after Arrete and its trailing one)', () => {
    const r = legal('2026-03-01')
    expect(r.arrete.tag).toBe('Arrete2025_12_15_165408_1')
    expect(legal('2024-07-01').arrete.tag).toBe('Arrete2024_06_26_797659')
    expect(legal('2027-01-01').arrete.tag).toBe('AucunArrete')
    for (const [start] of ARRETES) {
      const tag = legal(start).arrete.tag
      const name = Object.keys(Modules).find((n) => n.replace(/^Arrete_/, 'Arrete').replace(/_$/, '') === tag) as keyof typeof Modules
      const module = Modules[name] as { versions: Record<string, { url: string | null }> }
      expect(Object.values(module.versions)[0]?.url).toMatch(/^https:\/\/www\.legifrance\.gouv\.fr\//)
    }
  })
})

describe('latePaymentPenaltyRate (C. com. L441-10, II)', () => {
  // The legal interest rate of the semester (CMF L313-2, "tous les autres cas") feeds the floor of L441-10, II.
  const penalty = (day: string, ecbRate: string, agreedRate?: string) =>
    Ccom_l441_10.tauxPenalitesRetard({
      ...on(day),
      tauxConvenuIn: agreedRate === undefined ? absent : present(decimal(agreedRate)),
      tauxInteretLegalIn: legal(day).tauxAutresCas,
      tauxBceIn: decimal(ecbRate),
    })

  it('is the ECB rate of 1 January plus 10 points without an agreed rate', () => {
    const r = penalty('2026-03-15', '0.0215')
    expect(percentOf(r.taux)).toBe(12.15)
    expect(r.tauxEstConvenu).toBe(false)
    expect(isoDate(r.dateReferenceBce)).toBe('2026-01-01')
    expect(percentOf(r.plancher)).toBe(7.86)
  })

  it('takes 1 July for the second semester', () => {
    const r = penalty('2026-07-01', '0.024')
    expect(isoDate(r.dateReferenceBce)).toBe('2026-07-01')
    expect(percentOf(r.taux)).toBe(12.4)
    expect(percentOf(legal('2026-07-01').tauxAutresCas)).toBe(2.75)
  })

  it('keeps an agreed rate at or above three times the legal interest rate, else the default rate', () => {
    const at = penalty('2026-03-15', '0.0215', '0.0786')
    expect(at.tauxEstConvenu).toBe(true)
    expect(percentOf(at.taux)).toBe(7.86)
    const below = penalty('2026-03-15', '0.0215', '0.0785')
    expect(below.tauxConvenuValable).toBe(false)
    expect(below.tauxEstConvenu).toBe(false)
    expect(percentOf(below.taux)).toBe(12.15)
  })

  it('is not applicable before L441-10 or without the arrêté of the semester', () => {
    expect(textInForce(Ccom_l441_10, '2019-04-25')).toBeNull()
    expect(legal('2027-01-02').enVigueur).toBe(false)
  })
})

describe('partnerInterestLimitRate (CGI 39, 1, 3°, avis TMP)', () => {
  const limit = (opening: string, closing: string) => Cgi_39.tauxLimiteComptesAssocies({ ...on(closing), dateOuvertureIn: date(opening) })
  const quarters = (r: Cgi_39.TauxLimiteComptesAssocies) => r.trimestres.map((t) => ({ from: isoDate(t.debutPeriode), months: int(t.nombreMois), percent: percentOf(t.taux) }))
  // The month-weighted average before rounding, in percent.
  const average = (r: Cgi_39.TauxLimiteComptesAssocies) => quarters(r).reduce((s, q) => s + q.percent * q.months, 0) / int(r.nombreDeMois)

  it('averages the four quarters of a calendar exercice', () => {
    // 2025: 4,92 ; 4,60 ; 4,36 ; 4,30 (avis of 24 December 2025, before the closing)
    const r = limit('2025-01-01', '2025-12-31')
    expect(int(r.nombreDeMois)).toBe(12)
    expect(average(r)).toBeCloseTo(4.545, 7)
    expect(percentOf(r.tauxLimite)).toBe(4.55)
    expect(quarters(r).map((q) => q.from)).toEqual(['2025-01-01', '2025-04-01', '2025-07-01', '2025-10-01'])
  })

  it('weighs months across quarters for a closing at the end of March', () => {
    // April 2025 to March 2026: 4,60 ; 4,36 ; 4,30 ; 4,31
    const r = limit('2025-04-01', '2026-03-31')
    expect(average(r)).toBeCloseTo(4.3925, 7)
    expect(percentOf(r.tauxLimite)).toBe(4.39)
  })

  it('takes the last published rate for a quarter whose avis is not out at the closing', () => {
    // Avis of 2026-Q4 not published on 2026-12-31 in the data held: 2026-Q3 (4,63) stands in.
    const r = limit('2026-01-01', '2026-12-31')
    expect(quarters(r).find((q) => q.from === '2026-07-01')?.months).toBe(6)
    expect(average(r)).toBeCloseTo((4.31 * 3 + 4.35 * 3 + 4.63 * 6) / 12, 7)
  })

  it('counts the closing month only when the exercice closes on its last day, and a short exercice over its months', () => {
    const r = limit('2024-01-01', '2024-06-15')
    expect(int(r.nombreDeMois)).toBe(5)
    // The 2024-Q2 avis is published on 29 June, after the closing: 2024-Q1 (5,97) stands in.
    expect(percentOf(r.tauxLimite)).toBe(5.97)
    expect(quarters(r)).toEqual([{ from: '2024-01-01', months: 5, percent: 5.97 }])
  })

  it('is not applicable before 2019 or when the closing precedes the opening', () => {
    expect(limit('2018-07-01', '2019-06-30').couvert).toBe(false)
    expect(limit('2025-01-01', '2024-12-31').couvert).toBe(false)
  })
})
