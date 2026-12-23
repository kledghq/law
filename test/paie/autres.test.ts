import { describe, expect, it } from 'vitest'
import {
  annualHeadcount,
  apprenticeshipSurcharge,
  apprenticeshipTax,
  apprenticeshipTaxMonthlyExemption,
  complementaryPension,
  complementaryPensionRates,
  defaultWithholding,
  executiveDeathCover,
  fixedTermTrainingContribution,
  headcountThreshold,
  monthlyHeadcountShare,
  payrollTaxAssociationAbatement,
  payrollTaxLiability,
  payrollTaxOnEmployee,
  payrollTaxRelief,
  payrollTaxThresholds,
  payrollTaxVatGroupExemption,
  trainingContribution,
  unemploymentInsurance,
} from '../../src/api/paie/autres.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
/** APEC rates of the circulars, as an override (before 2021, no circular held). */
const apec = { employerPercent: 0.036, employeePercent: 0.024, ceilingMultiple: 4 }

describe('unemploymentInsurance', () => {
  it('caps the base at four monthly ceilings (4 005 € in 2026)', () => {
    const r = applied(unemploymentInsurance({ asOf: '2026-06-30', grossCents: eur(20_000) }))
    // AGS 0,25 % since 1 July 2024 (decision of the board of 18 June 2024).
    expect(r).toMatchObject({ ceilingCents: eur(4_005), baseCents: eur(16_020), employerCents: eur(640.8), employeeCents: 0, agsCents: eur(40.05) })
    expect(r.sources[0].url).toContain('LEGIARTI000038951969')
    expect(r.sources.map((x) => x.url).join(' ')).toContain('KALIARTI000051474222')
    expect(r.sources.some((x) => /openfisca/i.test(x.url + x.label))).toBe(false)
  })

  it('lowers the employer rate from 4,05 % to 4 % on 1 May 2025', () => {
    expect(applied(unemploymentInsurance({ asOf: '2025-04-30', grossCents: eur(3_000) })).employerCents).toBe(eur(121.5))
    expect(applied(unemploymentInsurance({ asOf: '2025-05-01', grossCents: eur(3_000) })).employerCents).toBe(eur(120))
  })

  it('raises the AGS rate from 0,15 % to 0,20 % on 1 January 2024, then to 0,25 % on 1 July 2024', () => {
    expect(applied(unemploymentInsurance({ asOf: '2023-12-31', grossCents: eur(3_000) })).agsCents).toBe(eur(4.5))
    expect(applied(unemploymentInsurance({ asOf: '2024-01-01', grossCents: eur(3_000) })).agsCents).toBe(eur(6))
    expect(applied(unemploymentInsurance({ asOf: '2024-06-30', grossCents: eur(3_000) })).agsCents).toBe(eur(6))
    expect(applied(unemploymentInsurance({ asOf: '2024-07-01', grossCents: eur(3_000) })).agsCents).toBe(eur(7.5))
  })

  it('takes 4 % plus the temporary 0,05 % of the 2017 convention until October 2019, then the 4,05 % of the 2019 règlement', () => {
    const r2019 = applied(unemploymentInsurance({ asOf: '2019-10-31', grossCents: eur(3_000) }))
    expect(r2019).toMatchObject({ employerCents: eur(121.5), employerRateBp: 405, agsCents: eur(4.5) })
    expect(r2019.sources.map((x) => x.label).join(' ')).toContain('14 avril 2017')
    const r2020 = applied(unemploymentInsurance({ asOf: '2019-11-01', grossCents: eur(3_000) }))
    expect(r2020.employerRateBp).toBe(405)
    expect(r2020.sources.map((x) => x.url).join(' ')).toContain('LEGIARTI000038869392')
  })

  it('counts amounts above 2^31 cents', () => {
    const r = applied(unemploymentInsurance({ asOf: '2026-06-30', grossCents: eur(100_000_000), ceilingCents: eur(30_000_000) }))
    expect(r).toMatchObject({ baseCents: eur(100_000_000), employerCents: eur(4_000_000), agsCents: eur(250_000) })
  })

  it('takes the ceiling of the pay period when given, and has no rule before 2019', () => {
    expect(applied(unemploymentInsurance({ asOf: '2026-06-30', grossCents: eur(20_000), ceilingCents: eur(2_002.5) })).baseCents).toBe(eur(8_010))
    expect(unemploymentInsurance({ asOf: '2018-12-31', grossCents: eur(3_000) }).applicable).toBe(false)
  })
})

describe('complementaryPension', () => {
  it('splits a cadre pay of 5 000 € into tranche 1 and tranche 2', () => {
    const r = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(5_000), executive: true }))
    expect(r).toMatchObject({ tranche1BaseCents: eur(4_005), tranche2BaseCents: eur(995) })
    expect(r.sources.map((x) => x.url).join(' ')).toContain('KALIARTI000052361578')
    // 4,72 % and 12,95 %; CEG 1,29 % and 1,62 %; CET 0,21 % of 5 000 €; APEC 0,036 %.
    expect(r.employer).toEqual({ tranche1Cents: eur(189.04), tranche2Cents: eur(128.85), cegTranche1Cents: eur(51.66), cegTranche2Cents: eur(16.12), cetCents: eur(10.5), apecCents: eur(1.8) })
    // 3,15 % and 8,64 %; CEG 0,86 % and 1,08 %; CET 0,14 %; APEC 0,024 %.
    expect(r.employee).toEqual({ tranche1Cents: eur(126.16), tranche2Cents: eur(85.97), cegTranche1Cents: eur(34.44), cegTranche2Cents: eur(10.75), cetCents: eur(7), apecCents: eur(1.2) })
  })

  it('owes no CET up to the ceiling and no APEC for a non-cadre', () => {
    const low = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(3_000), executive: true }))
    expect(low.employer).toMatchObject({ tranche1Cents: eur(141.6), tranche2Cents: 0, cetCents: 0, apecCents: eur(1.08) })
    const high = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(50_000), executive: false }))
    // Tranche 2 stops at eight ceilings: 28 035 €.
    expect(high.tranche2BaseCents).toBe(eur(28_035))
    expect(high.employer).toMatchObject({ tranche2Cents: eur(3_630.53), cetCents: eur(67.28), apecCents: 0 })
  })

  it('takes the APEC rates of the Agirc-Arrco circulars from 2021, the override before', () => {
    const r = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(5_000), executive: true }))
    expect([r.employer.apecCents, r.employee.apecCents]).toEqual([eur(1.8), eur(1.2)])
    expect(r.sources.map((x) => x.label).join(' ')).toContain('2025-16-SG-DRJ')
    // Up to four ceilings: 16 020 € in 2026.
    expect(applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(50_000), executive: true })).employer.apecCents).toBe(eur(5.77))
    expect(applied(complementaryPension({ asOf: '2021-01-01', grossCents: eur(5_000), executive: true })).employer.apecCents).toBe(eur(1.8))
    expect(applied(complementaryPension({ asOf: '2025-01-01', grossCents: eur(5_000), executive: true })).sources.map((x) => x.label).join(' ')).toContain('2024-18-DRJ')
    // No circular held for 2019 and 2020: none without the override.
    expect(applied(complementaryPension({ asOf: '2020-12-31', grossCents: eur(5_000), executive: true })).employer.apecCents).toBe(0)
    expect(applied(complementaryPension({ asOf: '2020-12-31', grossCents: eur(5_000), executive: true, apec })).employer.apecCents).toBe(eur(1.8))
    expect(applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(5_000), executive: true, apec: { ...apec, employerPercent: 0.05 } })).employer.apecCents).toBe(eur(2.5))
    expect(() => complementaryPension({ asOf: '2026-06-30', grossCents: eur(3_000), executive: true, apec: { ...apec, ceilingMultiple: 0 } })).toThrow(RangeError)
  })

  it('counts amounts above 2^31 cents', () => {
    const r = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(100_000_000), executive: false, ceilingCents: eur(30_000_000) }))
    expect(r).toMatchObject({ tranche1BaseCents: eur(30_000_000), tranche2BaseCents: eur(70_000_000) })
    expect(r.employer.tranche1Cents).toBe(eur(1_416_000))
  })

  it('has no rule before 2019', () => {
    expect(complementaryPension({ asOf: '2018-12-31', grossCents: eur(3_000), executive: true }).applicable).toBe(false)
  })
})

describe('executiveDeathCover', () => {
  it('is 1,50 % of tranche 1', () => {
    expect(applied(executiveDeathCover({ asOf: '2026-06-30', grossCents: eur(5_000) }))).toMatchObject({ baseCents: eur(4_005), ratePercent: 1.5, employerCents: eur(60.08) })
    expect(applied(executiveDeathCover({ asOf: '2026-06-30', grossCents: eur(2_000) })).employerCents).toBe(eur(30))
  })
})

describe('trainingContribution', () => {
  it('is 0,55 % without apprentices under eleven employees, 1 % from eleven', () => {
    const small = applied(trainingContribution({ asOf: '2026-06-30', payCents: eur(10_000), apprenticePayCents: eur(1_000), elevenOrMore: false }))
    expect(small).toMatchObject({ ratePercent: 0.55, baseCents: eur(9_000), contributionCents: eur(49.5) })
    expect(small.sources[0].url).toContain('LEGIARTI000044981927')
    const large = applied(trainingContribution({ asOf: '2026-06-30', payCents: eur(10_000), apprenticePayCents: eur(1_000), elevenOrMore: true }))
    expect(large).toMatchObject({ ratePercent: 1, baseCents: eur(10_000), contributionCents: eur(100) })
    expect(large.sources[0].url).toContain('LEGIARTI000044981918')
  })

  it('has no rule before 2019', () => {
    expect(trainingContribution({ asOf: '2018-06-30', payCents: eur(10_000), elevenOrMore: true }).applicable).toBe(false)
  })
})

describe('fixedTermTrainingContribution', () => {
  it('is 1 % of the pay of fixed-term contracts', () => {
    expect(applied(fixedTermTrainingContribution({ asOf: '2026-06-30', fixedTermPayCents: eur(2_500) }))).toMatchObject({ ratePercent: 1, contributionCents: eur(25) })
  })
})

describe('apprenticeshipTax', () => {
  it('is 0,68 %, split into 0,59 % and 0,09 %, declared in euros', () => {
    const r = applied(apprenticeshipTax({ asOf: '2026-06-30', payCents: eur(10_000.5), apprenticePayCents: eur(1_000), underEleven: false }))
    expect(r).toMatchObject({ ratePercent: 0.68, apprenticesExempt: false, taxCents: eur(68), declaredBaseCents: eur(10_001), declaredTaxCents: eur(68), mainPartCents: eur(59), balanceCents: eur(9) })
    expect(r.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000051227941')
  })

  it('leaves apprentices out under eleven employees, and for a mutuelle from 16 February 2025', () => {
    expect(applied(apprenticeshipTax({ asOf: '2026-06-30', payCents: eur(10_000), apprenticePayCents: eur(1_000), underEleven: true })).baseCents).toBe(eur(9_000))
    expect(applied(apprenticeshipTax({ asOf: '2025-02-15', payCents: eur(10_000), apprenticePayCents: eur(1_000), underEleven: false, mutual: true })).baseCents).toBe(eur(10_000))
    expect(applied(apprenticeshipTax({ asOf: '2025-02-16', payCents: eur(10_000), apprenticePayCents: eur(1_000), underEleven: false, mutual: true })).baseCents).toBe(eur(9_000))
  })

  it('is 0,44 % in Alsace-Moselle, without the split', () => {
    expect(applied(apprenticeshipTax({ asOf: '2026-06-30', payCents: eur(10_000), underEleven: false, alsaceMoselle: true }))).toMatchObject({ ratePercent: 0.44, taxCents: eur(44), mainPartCents: null, balanceCents: null })
  })

  it('has no rule in the Code du travail before 2022', () => {
    expect(apprenticeshipTax({ asOf: '2021-12-31', payCents: eur(10_000), underEleven: false }).applicable).toBe(false)
  })
})

describe('apprenticeshipTaxMonthlyExemption', () => {
  it('exempts a month up to six times the monthly SMIC', () => {
    expect(applied(apprenticeshipTaxMonthlyExemption({ asOf: '2026-03-31', hasApprentice: true, monthlyPayCents: eur(10_938.18), monthlyMinimumWageCents: eur(1_823.03) }))).toMatchObject({ exempt: true, limitCents: eur(10_938.18) })
    expect(applied(apprenticeshipTaxMonthlyExemption({ asOf: '2026-03-31', hasApprentice: true, monthlyPayCents: eur(10_938.19), monthlyMinimumWageCents: eur(1_823.03) })).exempt).toBe(false)
    expect(applied(apprenticeshipTaxMonthlyExemption({ asOf: '2026-03-31', hasApprentice: false, monthlyPayCents: eur(5_000), monthlyMinimumWageCents: eur(1_823.03) })).exempt).toBe(false)
    expect(apprenticeshipTaxMonthlyExemption({ asOf: '2021-03-31', hasApprentice: true, monthlyPayCents: eur(5_000), monthlyMinimumWageCents: eur(1_554.58) }).applicable).toBe(false)
  })
})

describe('apprenticeshipSurcharge', () => {
  const base = { asOf: '2026-12-31', atLeast250: true, above2000: false, headcount: 1000, baseCents: eur(1_000_000) }
  it('follows the scale of the share of work-study employees', () => {
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 9.99, previousWorkStudyHeadcount: 9.99 }))).toMatchObject({ liable: true, ratePercent: 0.4, contributionCents: eur(4_000) })
    expect(applied(apprenticeshipSurcharge({ ...base, above2000: true, headcount: 3000, workStudyHeadcount: 10, previousWorkStudyHeadcount: 10 })).ratePercent).toBe(0.6)
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 15, previousWorkStudyHeadcount: 15 }))).toMatchObject({ quotaPercent: 1.5, ratePercent: 0.2, contributionCents: eur(2_000) })
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 20, previousWorkStudyHeadcount: 20 })).ratePercent).toBe(0.1)
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 49.99, previousWorkStudyHeadcount: 49 })).ratePercent).toBe(0.05)
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 50, previousWorkStudyHeadcount: 50 }))).toMatchObject({ liable: false, contributionCents: 0 })
  })

  it('exempts a 10 % progress from 3 %, a company under 250, and cuts the rate to 52 % in Alsace-Moselle', () => {
    expect(applied(apprenticeshipSurcharge({ ...base, workStudyHeadcount: 33, previousWorkStudyHeadcount: 30 }))).toMatchObject({ progressExemption: true, liable: false })
    expect(applied(apprenticeshipSurcharge({ ...base, atLeast250: false, workStudyHeadcount: 0, previousWorkStudyHeadcount: 0 })).liable).toBe(false)
    expect(applied(apprenticeshipSurcharge({ ...base, alsaceMoselle: true, workStudyHeadcount: 0, previousWorkStudyHeadcount: 0 }))).toMatchObject({ ratePercent: 0.208, contributionCents: eur(2_080) })
  })

  it('has no rule in the Code du travail from 23 August 2019 to 2021', () => {
    expect(apprenticeshipSurcharge({ ...base, asOf: '2020-12-31', workStudyHeadcount: 0, previousWorkStudyHeadcount: 0 }).applicable).toBe(false)
  })
})

describe('headcount', () => {
  it('averages the months with employees, cut to two decimals', () => {
    // 120 over eleven months: 10,909…
    expect(applied(annualHeadcount({ asOf: '2026-01-01', monthlyHeadcounts: [10, 10, 10, 11, 11, 11, 12, 12, 12, 10.5, 10.5, 0] }))).toMatchObject({ headcount: 10.9, monthsCounted: 11 })
  })

  it('counts a part-time employee present half a month', () => {
    expect(applied(monthlyHeadcountShare({ asOf: '2026-01-01', workingTimeFraction: 0.8, daysEmployed: 15, daysInMonth: 30 })).share).toBe(0.4)
  })

  it('applies a threshold once reached for five consecutive years', () => {
    expect(applied(headcountThreshold({ asOf: '2026-01-01', threshold: 11, headcount: 12, previousFiveYears: [11, 11, 11, 12, 12] }))).toMatchObject({ reachedThisYear: true, applies: true })
    expect(applied(headcountThreshold({ asOf: '2026-01-01', threshold: 11, headcount: 12, previousFiveYears: [9, 11, 11, 12, 12] }))).toMatchObject({ reachedThisYear: true, applies: false })
    expect(applied(headcountThreshold({ asOf: '2026-01-01', threshold: 11, headcount: 10, previousFiveYears: [11, 11, 11, 12, 12] })).reachedThisYear).toBe(false)
    expect(headcountThreshold({ asOf: '2019-12-31', threshold: 11, headcount: 12, previousFiveYears: [] }).applicable).toBe(false)
  })
})

describe('taxe sur les salaires', () => {
  it('gives the limits of each year since 2019', () => {
    const expected: Record<number, [number, number, string]> = {
      2019: [7_924, 15_822, 'LEGIARTI000038687036'],
      2020: [8_004, 15_981, 'LEGIARTI000042159738'],
      2021: [8_020, 16_013, 'LEGIARTI000043662490'],
      2022: [8_133, 16_237, 'LEGIARTI000045764651'],
      2023: [8_573, 17_114, 'LEGIARTI000048684800'],
      2024: [8_985, 17_936, 'LEGIARTI000049641628'],
      2025: [9_147, 18_259, 'LEGIARTI000051764961'],
      2026: [9_229, 18_423, 'LEGIARTI000054370158'],
    }
    for (const [y, [low, high, id]] of Object.entries(expected)) {
      const r = applied(payrollTaxThresholds({ year: Number(y) }))
      expect(r).toMatchObject({ lowerCents: eur(low), upperCents: eur(high) })
      expect(r.sources[0].url).toContain(id)
    }
    expect(payrollTaxThresholds({ year: 2018 }).applicable).toBe(false)
    expect(payrollTaxThresholds({ year: 2027 }).applicable).toBe(false)
  })

  it('taxes 30 000 € of 2026 at 4,25 %, 8,50 % and 13,60 %', () => {
    // 9 229 x 4,25 % + 9 194 x 8,50 % + 11 577 x 13,60 % = 392,23 + 781,49 + 1 574,47.
    expect(applied(payrollTaxOnEmployee({ year: 2026, annualPayCents: eur(30_000) }))).toMatchObject({ normalRatePercent: 4.25, normalBaseCents: eur(9_229), firstHigherBaseCents: eur(9_194), secondHigherBaseCents: eur(11_577), taxCents: eur(2_748.19) })
  })

  it('applies one reduced rate overseas', () => {
    expect(applied(payrollTaxOnEmployee({ year: 2026, annualPayCents: eur(30_000), territory: 'guadeloupe_martinique_reunion' }))).toMatchObject({ normalRatePercent: 2.95, firstHigherBaseCents: 0, taxCents: eur(885) })
    expect(applied(payrollTaxOnEmployee({ year: 2026, annualPayCents: eur(30_000), territory: 'guyane_mayotte' }))).toMatchObject({ normalRatePercent: 2.55, secondHigherBaseCents: 0, taxCents: eur(765) })
  })

  it('makes liable above 10 % of receipts without right to deduct, except within the VAT franchise', () => {
    expect(applied(payrollTaxLiability({ asOf: '2026-06-30', totalReceiptsCents: eur(100_000), nonDeductibleReceiptsCents: eur(25_000), withinVatFranchise: false }))).toMatchObject({ liable: true, ratioPercent: 25 })
    expect(applied(payrollTaxLiability({ asOf: '2026-06-30', totalReceiptsCents: eur(100_000), nonDeductibleReceiptsCents: eur(10_000), withinVatFranchise: false })).liable).toBe(false)
    expect(applied(payrollTaxLiability({ asOf: '2026-06-30', totalReceiptsCents: eur(30_000), nonDeductibleReceiptsCents: eur(30_000), withinVatFranchise: true }))).toMatchObject({ liable: false, franchiseExemption: true })
  })

  it('applies the franchise of 1 200 € and the décote up to 2 040 €', () => {
    expect(applied(payrollTaxRelief({ asOf: '2026-06-30', annualTaxCents: eur(1_200) }))).toMatchObject({ franchise: true, dueCents: 0 })
    // (2 040 - 1 600) x 3/4 = 330.
    const r = applied(payrollTaxRelief({ asOf: '2026-06-30', annualTaxCents: eur(1_600) }))
    expect(r).toMatchObject({ franchise: false, decoteCents: eur(330), dueCents: eur(1_270) })
    expect(r.sources[0].url).toContain('LEGIARTI000026950015')
    expect(applied(payrollTaxRelief({ asOf: '2026-06-30', annualTaxCents: eur(2_040.01) }))).toMatchObject({ decoteCents: 0, dueCents: eur(2_040.01) })
  })

  it('gives the abatement of associations for each year', () => {
    const expected: Record<number, [number, string]> = {
      2018: [20_507, 'LEGIARTI000037100453'],
      2019: [20_835, 'LEGIARTI000038686407'],
      2020: [21_044, 'LEGIARTI000042160214'],
      2021: [21_086, 'LEGIARTI000043662848'],
      2022: [21_381, 'LEGIARTI000045764814'],
      2023: [22_535, 'LEGIARTI000047623343'],
      2024: [23_616, 'LEGIARTI000049641164'],
      2025: [24_041, 'LEGIARTI000053278878'],
      2026: [24_256, 'LEGIARTI000054373070'],
    }
    for (const [y, [amount, id]] of Object.entries(expected)) {
      const r = applied(payrollTaxAssociationAbatement({ year: Number(y), taxCents: eur(30_000) }))
      expect(r).toMatchObject({ abatementCents: eur(amount), dueCents: eur(30_000 - amount) })
      expect(r.sources[0].url).toContain(id)
    }
    expect(applied(payrollTaxAssociationAbatement({ year: 2026, taxCents: eur(20_000) })).dueCents).toBe(0)
    expect(payrollTaxAssociationAbatement({ year: 2027, taxCents: eur(30_000) }).applicable).toBe(false)
  })

  it('exempts the member of a VAT group at 90 % of deductible turnover, from 16 February 2025', () => {
    expect(applied(payrollTaxVatGroupExemption({ asOf: '2026-06-30', liableOnItsOwn: false, deductibleTurnoverCents: eur(90), taxableTurnoverCents: eur(100) })).exempt).toBe(true)
    expect(applied(payrollTaxVatGroupExemption({ asOf: '2026-06-30', liableOnItsOwn: false, deductibleTurnoverCents: eur(89.99), taxableTurnoverCents: eur(100) })).exempt).toBe(false)
    expect(applied(payrollTaxVatGroupExemption({ asOf: '2026-06-30', liableOnItsOwn: true, deductibleTurnoverCents: eur(95), taxableTurnoverCents: eur(100) })).exempt).toBe(false)
    expect(payrollTaxVatGroupExemption({ asOf: '2025-02-15', liableOnItsOwn: false, deductibleTurnoverCents: eur(95), taxableTurnoverCents: eur(100) }).applicable).toBe(false)  })

  it('gives the first day of art. 231 A', () => {
    const on = (asOf: string) => applied(payrollTaxVatGroupExemption({ asOf, liableOnItsOwn: false, deductibleTurnoverCents: 3_000_000_000, taxableTurnoverCents: 3_000_000_000 }))
    expect(on('2025-02-16')).toMatchObject({ inForceFrom: '2025-02-16', exempt: true })
    expect(on('2026-12-13')).toMatchObject({ inForceFrom: '2025-02-16' })
  })
})

describe('defaultWithholding', () => {
  it('reads the mainland grid of each year at its first limit', () => {
    // First limit of the mainland grid and the day used: 0 % below, 0,5 % from it.
    const first: [string, number, string, string][] = [
      ['2019-06-30', 1_404, 'Grille2019', 'LEGIARTI000037985556'],
      ['2020-06-30', 1_418, 'Grille2020', 'LEGIARTI000041464037'],
      ['2021-06-30', 1_420, 'Grille2021', 'LEGIARTI000042907548'],
      ['2022-06-30', 1_440, 'Grille2022', 'LEGIARTI000044978296'],
      ['2023-06-30', 1_518, 'Grille2023', 'LEGIARTI000046860732'],
      ['2024-06-30', 1_591, 'Grille2024', 'LEGIARTI000048805400'],
      ['2025-06-30', 1_620, 'Grille2025', 'LEGIARTI000051212951'],
      ['2026-06-30', 1_635, 'Grille2026', 'LEGIARTI000053542654'],
    ]
    for (const [asOf, limit, grid, id] of first) {
      expect(applied(defaultWithholding({ asOf, baseCents: eur(limit) - 1 }))).toMatchObject({ grid, ratePercent: 0, withholdingCents: 0 })
      const r = applied(defaultWithholding({ asOf, baseCents: eur(limit) }))
      expect(r).toMatchObject({ grid, ratePercent: 0.5 })
      expect(r.sources[0].url).toContain(id)
    }
  })

  it('switches grid on 1 May in 2025 and 2026, on 1 January before', () => {
    expect(applied(defaultWithholding({ asOf: '2025-04-30', baseCents: eur(1_600) })).grid).toBe('Grille2024')
    expect(applied(defaultWithholding({ asOf: '2025-05-01', baseCents: eur(1_600) })).grid).toBe('Grille2025')
    expect(applied(defaultWithholding({ asOf: '2026-04-30', baseCents: eur(1_620) })).ratePercent).toBe(0.5)
    expect(applied(defaultWithholding({ asOf: '2026-05-01', baseCents: eur(1_620) })).ratePercent).toBe(0)
    expect(applied(defaultWithholding({ asOf: '2020-12-31', baseCents: eur(1_419) })).grid).toBe('Grille2020')
    expect(applied(defaultWithholding({ asOf: '2021-01-01', baseCents: eur(1_419) })).grid).toBe('Grille2021')
    expect(defaultWithholding({ asOf: '2018-12-31', baseCents: eur(4_200) }).applicable).toBe(false)
  })

  it('withholds 13,8 % on 4 200 € in June 2026, 43 % at the top', () => {
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(4_200) }))).toMatchObject({ ratePercent: 13.8, withholdingCents: eur(579.6) })
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(85_899_345.92) }))).toMatchObject({ ratePercent: 43, withholdingCents: eur(36_936_718.75) })
  })

  it('reads the overseas grids', () => {
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(3_500), territory: 'guadeloupe_reunion_martinique' }))).toMatchObject({ ratePercent: 7.5, withholdingCents: eur(262.5) })
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(3_500), territory: 'guyane_mayotte' })).ratePercent).toBe(7.5)
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(1_874.99), territory: 'guadeloupe_reunion_martinique' })).ratePercent).toBe(0)
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(2_007.99), territory: 'guyane_mayotte' })).ratePercent).toBe(0)
  })

  it('prorates the limits to the period, and abates short contracts without proration', () => {
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(7_500), periodMonths: 3 }))).toMatchObject({ ratePercent: 5.3, withholdingCents: eur(397.5) })
    expect(applied(defaultWithholding({ asOf: '2026-06-30', baseCents: eur(2_500), shortContract: true, halfMonthlyMinimumWageCents: eur(700) }))).toMatchObject({ abatedBaseCents: eur(1_800), ratePercent: 1.3, withholdingCents: eur(23.4) })
    expect(() => defaultWithholding({ asOf: '2026-06-30', baseCents: eur(2_500), shortContract: true })).toThrow(RangeError)
  })
})

describe('trainingContribution and apprenticeshipTax by headcount', () => {
  it('reads the threshold of eleven employees and its crossing over five years', () => {
    const settled = applied(trainingContribution({ asOf: '2026-06-30', payCents: eur(10_000), headcount: 12, previousFiveYears: [12, 12, 12, 12, 12] }))
    expect(settled).toMatchObject({ ratePercent: 1, contributionCents: eur(100) })
    const crossing = applied(trainingContribution({ asOf: '2026-06-30', payCents: eur(10_000), headcount: 12, previousFiveYears: [8, 9, 9, 10, 10] }))
    expect(crossing).toMatchObject({ ratePercent: 0.55, contributionCents: eur(55) })
    expect(applied(trainingContribution({ asOf: '2026-06-30', payCents: 2 ** 33, headcount: 3 })).contributionCents).toBe(Math.round((2 ** 33 * 55) / 10_000))
  })
  it('compares the headcount of the year for the apprentices of the taxe d’apprentissage', () => {
    expect(applied(apprenticeshipTax({ asOf: '2026-06-30', payCents: eur(10_000), apprenticePayCents: eur(1_000), headcount: 10.5 })).baseCents).toBe(eur(9_000))
    expect(applied(apprenticeshipTax({ asOf: '2026-06-30', payCents: eur(10_000), apprenticePayCents: eur(1_000), headcount: 11 })).baseCents).toBe(eur(10_000))
  })
  it('asks for the headcount when no flag is given', () => {
    expect(() => trainingContribution({ asOf: '2026-06-30', payCents: eur(10_000) })).toThrow(RangeError)
  })
})

describe('complementaryPensionRates', () => {
  it('gives the AGIRC-ARRCO rates of 2019 onwards', () => {
    const r = applied(complementaryPensionRates({ asOf: '2026-06-30' }))
    expect(r.employer).toEqual({ tranche1Percent: 4.72, tranche2Percent: 12.95, cegTranche1Percent: 1.29, cegTranche2Percent: 1.62, cetPercent: 0.21, apecPercent: 0.036 })
    expect(r.employee).toEqual({ tranche1Percent: 3.15, tranche2Percent: 8.64, cegTranche1Percent: 0.86, cegTranche2Percent: 1.08, cetPercent: 0.14, apecPercent: 0.024 })
    expect(r.generalReductionPercent).toBe(6.01)
    expect(applied(complementaryPensionRates({ asOf: '2019-01-01' })).employer.apecPercent).toBe(0)
    expect(complementaryPensionRates({ asOf: '2018-12-31' }).applicable).toBe(false)
  })
  it('agrees with the amounts of complementaryPension', () => {
    const rates = applied(complementaryPensionRates({ asOf: '2026-06-30' }))
    const amounts = applied(complementaryPension({ asOf: '2026-06-30', grossCents: eur(4_005), executive: false }))
    expect(amounts.employer.tranche1Cents).toBe(Math.round((eur(4_005) * rates.employer.tranche1Percent) / 100))
  })
  it('has no rule before 2019', () => {
    expect(complementaryPensionRates({ asOf: '2018-12-31' }).applicable).toBe(false)
  })
})
