import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  equityGainStatement,
  form2494,
  form2494LineOf,
  nonResidentArtistWithholding,
  nonResidentDividendWithholding,
  nonResidentEquityWithholding,
  nonResidentFeeWithholding,
  nonResidentMinimumTax,
  nonResidentSalaryWithholding,
  nonResidentWithholdingPayment,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const TWO_POW_31 = 2 ** 31

describe('nonResidentWithholdingPayment (CGI art. 1671 A)', () => {
  it('has no rule before 2018', () => {
    expect(nonResidentWithholdingPayment({ asOf: '2017-12-31' })).toEqual({ applicable: false, asOf: '2017-12-31' })
  })
  it('is due on the 15th of the month after the calendar quarter of the payment', () => {
    const r = applied(nonResidentWithholdingPayment({ asOf: '2022-01-01', monthWithholdingCents: 10_000 }))
    expect(r).toMatchObject({ dueDate: '2022-04-15', withheld: true, byTransfer: false, form: '2494-SD', version: 'Cgi1671a2022_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000044981619')
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-03-31', monthWithholdingCents: 10_000 })).dueDate).toBe('2026-04-15')
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-04-01', monthWithholdingCents: 10_000 })).dueDate).toBe('2026-07-15')
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-12-31', monthWithholdingCents: 10_000 })).dueDate).toBe('2027-01-15')
  })
  it('is paid by transfer to the Treasury from 2026-02-21', () => {
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-02-20', monthWithholdingCents: 10_000 })).byTransfer).toBe(false)
    const r = applied(nonResidentWithholdingPayment({ asOf: '2026-02-21', monthWithholdingCents: 10_000 }))
    expect(r).toMatchObject({ byTransfer: true, version: 'Cgi1671a2026_02_21' })
    expect(r.sources[0].url).toContain('LEGIARTI000053546848')
  })
  it('is neither withheld nor paid when the month does not exceed 8 €', () => {
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-06-15', monthWithholdingCents: 800 })).withheld).toBe(false)
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-06-15', monthWithholdingCents: 801 })).withheld).toBe(true)
    expect(applied(nonResidentWithholdingPayment({ asOf: '2026-06-15', monthWithholdingCents: TWO_POW_31 + 1 })).withheld).toBe(true)
  })
})

describe('nonResidentFeeWithholding (CGI art. 182 B)', () => {
  const services = { kind: 'services' as const, grossCents: 100_000 }
  it('has no rule before 2022-05-07', () => {
    expect(nonResidentFeeWithholding({ ...services, asOf: '2022-05-06' })).toEqual({ applicable: false, asOf: '2022-05-06' })
  })
  it('has no rate before 2023 but for sports (the 219 rate is written from 2023)', () => {
    expect(nonResidentFeeWithholding({ ...services, asOf: '2022-12-31' }).applicable).toBe(false)
    expect(applied(nonResidentFeeWithholding({ kind: 'sports', grossCents: 100_000, asOf: '2022-12-31', salary: true }))).toMatchObject({ ratePercent: 15, withholdingCents: 15_000 })
  })
  it('withholds the 219 normal rate on services used in France', () => {
    const r = applied(nonResidentFeeWithholding({ ...services, asOf: '2023-01-01' }))
    expect(r).toMatchObject({ inScope: true, basisCents: 100_000, ratePercent: 25, withholdingCents: 25_000, final: false, withheld: true, dueDate: '2023-04-15', byTransfer: false, version: 'Cgi182b2022_05_07' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 182 B', 'CGI, art. 1671 A'])
    expect(r.sources[0].url).toContain('LEGIARTI000045765660')
  })
  it('follows 1671 A on both sides of 2026-02-21', () => {
    expect(applied(nonResidentFeeWithholding({ ...services, asOf: '2026-02-20' })).byTransfer).toBe(false)
    expect(applied(nonResidentFeeWithholding({ ...services, asOf: '2026-02-21' }))).toMatchObject({ byTransfer: true, dueDate: '2026-04-15' })
  })
  it('takes 10 % off the base for an EU or EEA company in a cooperative State', () => {
    expect(applied(nonResidentFeeWithholding({ kind: 'royalties', grossCents: 100_000, asOf: '2026-06-15', euEeaCompany: true }))).toMatchObject({ basisCents: 90_000, withholdingCents: 22_500 })
    expect(applied(nonResidentFeeWithholding({ kind: 'royalties', grossCents: 100_000, asOf: '2026-06-15', euEeaCompany: true, territory: 'nonCooperative2bis2' }))).toMatchObject({ basisCents: 100_000, ratePercent: 25 })
  })
  it('withholds 75 % (final) in a non-cooperative State, unless the payer proves otherwise or it is a salary', () => {
    expect(applied(nonResidentFeeWithholding({ kind: 'nonCommercialProfession', grossCents: 100_000, asOf: '2026-06-15', territory: 'nonCooperative' }))).toMatchObject({ ratePercent: 75, withholdingCents: 75_000, final: true })
    expect(applied(nonResidentFeeWithholding({ kind: 'nonCommercialProfession', grossCents: 100_000, asOf: '2026-06-15', territory: 'nonCooperative', payerProof: true }))).toMatchObject({ ratePercent: 25, final: false })
    expect(applied(nonResidentFeeWithholding({ kind: 'sports', grossCents: 100_000, asOf: '2026-06-15', territory: 'nonCooperative', salary: true })).ratePercent).toBe(15)
  })
  it('applies the 8 € monthly threshold of 1671 A', () => {
    expect(applied(nonResidentFeeWithholding({ kind: 'services', grossCents: 3_200, asOf: '2026-06-15' }))).toMatchObject({ withholdingCents: 800, withheld: false, dueDate: null })
    expect(applied(nonResidentFeeWithholding({ kind: 'services', grossCents: 3_204, asOf: '2026-06-15' }))).toMatchObject({ withholdingCents: 801, withheld: true, dueDate: '2026-07-15' })
    expect(applied(nonResidentFeeWithholding({ kind: 'services', grossCents: 3_200, asOf: '2026-06-15', otherMonthWithholdingCents: 1 })).withheld).toBe(true)
  })
  it('leaves out other sums and beneficiaries with an installation in France', () => {
    expect(applied(nonResidentFeeWithholding({ kind: 'other', grossCents: 100_000, asOf: '2026-06-15' }))).toMatchObject({ inScope: false, withholdingCents: 0, withheld: false, dueDate: null })
    expect(applied(nonResidentFeeWithholding({ ...services, asOf: '2026-06-15', noPermanentEstablishmentInFrance: false })).inScope).toBe(false)
    expect(applied(nonResidentFeeWithholding({ ...services, asOf: '2026-06-15', payerActiveInFrance: false })).inScope).toBe(false)
  })
  it('computes amounts above 2^31 cents', () => {
    expect(applied(nonResidentFeeWithholding({ kind: 'services', grossCents: 3_000_000_001, asOf: '2026-06-15' }))).toMatchObject({ basisCents: 3_000_000_001, withholdingCents: 750_000_000 })
    expect(applied(nonResidentFeeWithholding({ kind: 'services', grossCents: 2 * TWO_POW_31, asOf: '2026-06-15', euEeaCompany: true })).basisCents).toBe(Math.round(2 * TWO_POW_31 * 0.9))
  })
})

describe('nonResidentArtistWithholding (CGI art. 182 A bis)', () => {
  it('has no rule before 2020-12-31', () => {
    expect(nonResidentArtistWithholding({ asOf: '2020-12-30', grossCents: 100_000 })).toEqual({ applicable: false, asOf: '2020-12-30' })
  })
  it('withholds 15 % after a 10 % allowance, due by the 15th after the quarter', () => {
    const r = applied(nonResidentArtistWithholding({ asOf: '2020-12-31', grossCents: 100_000 }))
    expect(r).toMatchObject({ inScope: true, basisCents: 90_000, ratePercent: 15, withholdingCents: 13_500, withheld: true, dueDate: '2021-01-15', version: 'Cgi182abis2020_12_31' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 182 A bis', 'CGI, art. 1671 A'])
    const s = applied(nonResidentArtistWithholding({ asOf: '2026-05-02', grossCents: 100_000, salary: true }))
    expect(s).toMatchObject({ withholdingCents: 13_500, dueDate: '2026-07-15', byTransfer: true })
    expect(s.sources.map((x) => x.label)).toEqual(['CGI, art. 182 A bis', 'CGI, art. 1671 A'])
  })
  it('withholds 75 % in a non-cooperative State, but not on salaries nor with the payer proof', () => {
    expect(applied(nonResidentArtistWithholding({ asOf: '2026-06-15', grossCents: 100_000, nonCooperativeState: true }))).toMatchObject({ ratePercent: 75, withholdingCents: 67_500, final: true })
    expect(applied(nonResidentArtistWithholding({ asOf: '2026-06-15', grossCents: 100_000, nonCooperativeState: true, salary: true })).ratePercent).toBe(15)
    expect(applied(nonResidentArtistWithholding({ asOf: '2026-06-15', grossCents: 100_000, nonCooperativeState: true, payerProof: true })).ratePercent).toBe(15)
  })
  it('leaves out other sums', () => {
    expect(applied(nonResidentArtistWithholding({ asOf: '2026-06-15', grossCents: 100_000, artisticPerformanceInFrance: false }))).toMatchObject({ inScope: false, basisCents: 0, withheld: false })
  })
  it('computes amounts above 2^31 cents', () => {
    expect(applied(nonResidentArtistWithholding({ asOf: '2026-06-15', grossCents: 4_000_000_010 }))).toMatchObject({ basisCents: 3_600_000_009, withholdingCents: 540_000_001 })
  })
})

describe('nonResidentDividendWithholding (CGI art. 119 bis, 2 and 187)', () => {
  const pp = { grossCents: 100_000, beneficiary: 'natural_person' as const, beneficiaryAbroad: true }
  it('has no rule before 2018', () => {
    expect(nonResidentDividendWithholding({ ...pp, asOf: '2017-12-31' })).toEqual({ applicable: false, asOf: '2017-12-31' })
  })
  it('withholds 12,8 % on dividends paid to a non-resident natural person', () => {
    const r = applied(nonResidentDividendWithholding({ ...pp, asOf: '2018-01-01' }))
    expect(r).toMatchObject({ inScope: true, ratePercent: 12.8, withholdingCents: 12_800, version: 'Cgi119bis2018_01_01' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 119 bis', 'CGI, art. 187'])
  })
  it('has no rate for a legal person before 2023 (219 not written), then 25 %', () => {
    expect(nonResidentDividendWithholding({ ...pp, beneficiary: 'legal_person', asOf: '2022-12-31' }).applicable).toBe(false)
    expect(applied(nonResidentDividendWithholding({ ...pp, beneficiary: 'legal_person', asOf: '2023-01-01' }))).toMatchObject({ ratePercent: 25, withholdingCents: 25_000 })
  })
  it('looks at the beneficial owner from 2025-02-16', () => {
    const viaResident = { ...pp, beneficiaryAbroad: false, beneficialOwnerAbroad: true }
    expect(applied(nonResidentDividendWithholding({ ...viaResident, asOf: '2025-02-15' }))).toMatchObject({ inScope: false, withholdingCents: 0 })
    expect(applied(nonResidentDividendWithholding({ ...viaResident, asOf: '2025-02-16' }))).toMatchObject({ inScope: true, withholdingCents: 12_800, version: 'Cgi119bis2025_02_16' })
  })
  it('leaves out residents, but not payments in a non-cooperative State (75 %)', () => {
    const r = applied(nonResidentDividendWithholding({ ...pp, beneficiaryAbroad: false, asOf: '2026-06-15' }))
    expect(r).toMatchObject({ inScope: false, ratePercent: 0, withholdingCents: 0 })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 119 bis'])
    expect(applied(nonResidentDividendWithholding({ ...pp, beneficiaryAbroad: false, nonCooperativeState: true, asOf: '2026-06-15' }))).toMatchObject({ inScope: true, ratePercent: 75, withholdingCents: 75_000 })
  })
  it('leaves out foreign funds, advances of 111 a and exempt venture capital distributions', () => {
    expect(applied(nonResidentDividendWithholding({ ...pp, foreignInvestmentFund: true, asOf: '2026-06-15' })).inScope).toBe(false)
    expect(applied(nonResidentDividendWithholding({ ...pp, article111aSums: true, asOf: '2026-06-15' })).inScope).toBe(false)
    expect(applied(nonResidentDividendWithholding({ ...pp, ventureCapitalExemptDistribution: true, asOf: '2026-06-15' })).inScope).toBe(false)
    expect(applied(nonResidentDividendWithholding({ ...pp, distributedIncome: false, asOf: '2026-06-15' })).inScope).toBe(false)
  })
  it('computes amounts above 2^31 cents', () => {
    expect(applied(nonResidentDividendWithholding({ ...pp, grossCents: 5_000_000_003, asOf: '2026-06-15' })).withholdingCents).toBe(640_000_000)
  })
})

describe('nonResidentWithholdingPayment, versions before 2022 (CGI art. 1671 A)', () => {
  it('is held from 2018 and covers 182 B under 8 € only from 2020-12-31', () => {
    const r = applied(nonResidentWithholdingPayment({ asOf: '2018-01-01', monthWithholdingCents: 500 }))
    expect(r).toMatchObject({ withheld: false, version: 'Cgi1671a2016_01_01', dueDate: '2018-04-15' })
    expect(r.sources[0].url).toContain('LEGIARTI000030752181')
    expect(applied(nonResidentWithholdingPayment({ asOf: '2020-12-30', monthWithholdingCents: 500, feeWithholding: true })).withheld).toBe(true)
    const v2020 = applied(nonResidentWithholdingPayment({ asOf: '2020-12-31', monthWithholdingCents: 500, feeWithholding: true }))
    expect(v2020).toMatchObject({ withheld: false, version: 'Cgi1671a2020_12_31' })
    expect(v2020.sources[0].url).toContain('LEGIARTI000042907704')
  })
})

describe('nonResidentSalaryWithholding (CGI art. 182 A)', () => {
  it('has no rule before 2018 nor for 2027 (limits not written yet)', () => {
    expect(nonResidentSalaryWithholding({ asOf: '2017-12-31', netCents: 500_000 })).toEqual({ applicable: false, asOf: '2017-12-31' })
    expect(nonResidentSalaryWithholding({ asOf: '2027-01-01', netCents: 500_000 }).applicable).toBe(false)
  })
  it('applies the monthly tariff of the year of payment, with the 1671 A due date', () => {
    const r = applied(nonResidentSalaryWithholding({ asOf: '2026-03-31', netCents: 500_000 }))
    expect(r).toMatchObject({ inScope: true, lowerLimitCents: 144_000, upperLimitCents: 417_600, withholdingCents: 49_312, withheld: true, dueDate: '2026-04-15' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 182 A', 'CGI, art. 1671 A'])
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-03-31', netCents: 500_000, overseas: true })).withholdingCents).toBe(33_754)
  })
  it('divides the limits by the period (BOFiP examples of 2019)', () => {
    expect(applied(nonResidentSalaryWithholding({ asOf: '2019-04-15', netCents: 382_500, period: 'quarter' }))).toMatchObject({ lowerLimitCents: 371_000, withholdingCents: 1_380 })
    expect(applied(nonResidentSalaryWithholding({ asOf: '2019-02-28', netCents: 49_500, period: 'day', periods: 10 }))).toMatchObject({ lowerLimitCents: 48_000, withholdingCents: 180, withheld: false, dueDate: null })
    expect(applied(nonResidentSalaryWithholding({ asOf: '2019-02-08', netCents: 33_300, period: 'week' })).withholdingCents).toBe(576)
  })
  it('leaves out residents, artists and, from 2026-02-21, the 163 bis H gain', () => {
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-03-31', netCents: 500_000, nonResident: false })).inScope).toBe(false)
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-03-31', netCents: 500_000, artistSalary: true })).inScope).toBe(false)
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-02-20', netCents: 500_000, gain163BisH: true })).inScope).toBe(true)
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-02-21', netCents: 500_000, gain163BisH: true })).inScope).toBe(false)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(nonResidentSalaryWithholding({ asOf: '2026-12-31', netCents: 3_000_000_000, period: 'year' })).withholdingCents).toBe(599_391_804)
    expect(TWO_POW_31).toBeLessThan(3_000_000_000)
  })
})

describe('nonResidentMinimumTax (CGI art. 197 A)', () => {
  it('has no rule before 2018-12-31', () => {
    expect(nonResidentMinimumTax({ asOf: '2018-12-30', netTaxableIncomeCents: 5_000_000, scaleTaxCents: 0 }).applicable).toBe(false)
  })
  it('takes 20 % up to the second bracket, 30 % above, less the withholdings', () => {
    const r = applied(nonResidentMinimumTax({ asOf: '2026-05-01', netTaxableIncomeCents: 5_000_000, scaleTaxCents: 700_000, withholdingsCents: 400_000 }))
    expect(r).toMatchObject({ minimumTaxCents: 1_204_210, taxCents: 1_204_210, dueCents: 804_210, excessWithholdingCents: 0 })
    expect(applied(nonResidentMinimumTax({ asOf: '2026-02-20', netTaxableIncomeCents: 5_000_000, scaleTaxCents: 700_000 })).minimumTaxCents).toBe(1_206_850)
    expect(applied(nonResidentMinimumTax({ asOf: '2026-05-01', netTaxableIncomeCents: 5_000_000, scaleTaxCents: 2_000_000 })).taxCents).toBe(2_000_000)
    expect(applied(nonResidentMinimumTax({ asOf: '2026-05-01', netTaxableIncomeCents: 5_000_000, scaleTaxCents: 0, worldwideRatePercent: 10 })).minimumTaxCents).toBe(500_000)
  })
})

describe('nonResidentEquityWithholding (CGI art. 182 A ter)', () => {
  it('has no rule before 2018', () => {
    expect(nonResidentEquityWithholding({ asOf: '2017-12-31', kind: 'bspce', amountCents: 1_000_000 }).applicable).toBe(false)
  })
  it('withholds BSPCE gains at 12.8 % or 30 %, final', () => {
    const r = applied(nonResidentEquityWithholding({ asOf: '2018-01-01', kind: 'bspce', amountCents: 1_000_000 }))
    expect(r).toMatchObject({ ratePercent: 12.8, withholdingCents: 128_000, final: true, form: '2494-BIS-SD', version: 'Cgi182ater2018_01_01' })
    expect(applied(nonResidentEquityWithholding({ asOf: '2024-06-30', kind: 'bspce', amountCents: 1_000_000, threeYearsInCompany: false })).withholdingCents).toBe(300_000)
    expect(applied(nonResidentEquityWithholding({ asOf: '2025-02-16', kind: 'bspce', amountCents: 2_000_000, salaryOption: true }))).toMatchObject({ atTariff: true, withholdingCents: 34_536, final: false })
  })
  it('applies the 182 A tariff to the year total with the payer', () => {
    expect(applied(nonResidentEquityWithholding({ asOf: '2026-03-31', kind: 'exerciseDiscount', amountCents: 2_000_000 }))).toMatchObject({ atTariff: true, withholdingCents: 32_700, dueDate: '2026-04-15' })
    expect(applied(nonResidentEquityWithholding({ asOf: '2026-09-30', kind: 'optionOrFreeShareGain', amountCents: 2_000_000, earlierGainsOfYearCents: 4_000_000 })).withholdingCents).toBe(319_104)
  })
  it('takes 75 % in a non-cooperative State, unless the payer proves otherwise from 2018-12-01', () => {
    expect(applied(nonResidentEquityWithholding({ asOf: '2018-11-30', kind: 'optionOrFreeShareGain', amountCents: 1_000_000, territory: 'nonCooperative2bis2', payerProof: true }))).toMatchObject({ ratePercent: 75, nonRefundable: true })
    expect(applied(nonResidentEquityWithholding({ asOf: '2018-12-01', kind: 'optionOrFreeShareGain', amountCents: 1_000_000, territory: 'nonCooperative', payerProof: true })).atTariff).toBe(true)
    expect(applied(nonResidentEquityWithholding({ asOf: '2026-01-15', kind: 'preferentialAllotment', amountCents: 1_000_000, territory: 'nonCooperative' })).withholdingCents).toBe(750_000)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(nonResidentEquityWithholding({ asOf: '2026-01-15', kind: 'bspce', amountCents: 3_000_000_000 })).withholdingCents).toBe(384_000_000)
  })
})

describe('equityGainStatement (CGI ann. III art. 38 septdecies, 41 V bis)', () => {
  it('has no rule before 2018', () => {
    expect(equityGainStatement({ asOf: '2017-12-31', kind: 'bspce' }).applicable).toBe(false)
    expect(equityGainStatement({ asOf: '2017-12-31', kind: 'freeShares', grantDate: '2016-01-01' }).applicable).toBe(false)
  })
  it('is due to the beneficiary by 1 March of the next year', () => {
    const r = applied(equityGainStatement({ asOf: '2026-06-15', kind: 'stockOptions', grantDate: '2020-01-10' }))
    expect(r).toMatchObject({ statementDue: true, dueDate: '2027-03-01', duplicateToTaxOffice: false, copyToAccountKeeper: false, copyDueDate: null })
    expect(r.sources[0].label).toBe('CGI, ann. III, art. 38 septdecies')
    const b = applied(equityGainStatement({ asOf: '2026-06-15', kind: 'bspce', inDsn: false, accountKeptElsewhere: true, saleDate: '2026-11-02' }))
    expect(b).toMatchObject({ statementDue: true, dueDate: '2027-03-01', duplicateToTaxOffice: true, copyToAccountKeeper: true, copyDueDate: '2026-11-02' })
  })
})

describe('form2494 (2494-SD, millésime 2026)', () => {
  it('holds only 2026', () => {
    expect(form2494({ millesime: 2025, year: 2025, quarter: 1 })).toEqual({ available: false, millesime: 2025 })
  })
  it('fills pages 3 and 4 and the recapitulation from the withholdings', () => {
    const fee = nonResidentFeeWithholding({ asOf: '2026-05-10', grossCents: 100_040, kind: 'royalties' })
    const artist = nonResidentArtistWithholding({ asOf: '2026-05-12', grossCents: 200_000 })
    const lines = [form2494LineOf({ kind: 'royalties', grossCents: 100_040, result: fee }), form2494LineOf({ kind: 'artistic', grossCents: 200_000, result: artist })]
    expect(lines[1]).toMatchObject({ basisCents: 180_000, ratePercent: 15, withholdingCents: 27_000, column: 'artisticOrSports' })
    const r = form2494({
      millesime: 2026,
      year: 2026,
      quarter: 2,
      salaryLines: [{ amountCents: 2_000_000, basisCents: 1_800_000, at0Cents: 1_727_500, at12Cents: 72_500, at20Cents: 0 }],
      lines: lines.filter((l) => l !== null),
    })
    if (!r.available) throw new Error('2026 held')
    expect(r.page3[0]).toMatchObject({ column9Cents: 8_700, column10Cents: 0, column11Cents: 8_700 })
    expect(r.salariesCents).toBe(8_700)
    expect(r.artisticOrSportsCents).toBe(27_000)
    // 1 000,40 € at 25 %: 250,10 €, carried as 250 €.
    expect(applied(fee).withholdingCents).toBe(25_010)
    expect(r.otherIncomeCents).toBe(25_000)
    expect(r.totalCents).toBe(r.salariesCents + r.artisticOrSportsCents + r.otherIncomeCents)
    expect(r.page4Totals.column3Cents).toBe(300_000)
    expect(r.dueDate).toBe('2026-07-15')
    expect(r.chequeSurchargeCents).toBe(0)
  })
  it('applies the overseas rates, the January due date and the 60 € minimum surcharge', () => {
    const r = form2494({ millesime: 2026, year: 2026, quarter: 4, paidByCheque: true, salaryLines: [{ amountCents: 6_000_000, basisCents: 5_400_000, at0Cents: 0, at12Cents: 100_000, at20Cents: 100_300, overseas: true }] })
    if (!r.available) throw new Error('2026 held')
    expect(r).toMatchObject({ salariesCents: 22_400, totalCents: 22_400, dueDate: '2027-01-15', chequeSurchargeCents: 6_000 })
  })
  it('gives no line without a withholding, and works above 2^31 cents', () => {
    expect(form2494LineOf({ kind: 'services', grossCents: 100, result: { applicable: false, asOf: '2017-01-01' } })).toBeNull()
    const r = form2494({ millesime: 2026, year: 2026, quarter: 1, paidByCheque: true, lines: [{ grossCents: 2 ** 33, basisCents: 2 ** 33, ratePercent: 25, withholdingCents: 2 ** 31, column: 'other' }] })
    if (!r.available) throw new Error('2026 held')
    expect(r).toMatchObject({ otherIncomeCents: 2_147_483_600, totalCents: 2_147_483_600, dueDate: '2026-04-15', chequeSurchargeCents: 4_294_967 })
    expect(r.page4[0].column5Percent).toBe(25)
  })
})
