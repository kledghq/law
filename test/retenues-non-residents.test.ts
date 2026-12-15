import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../src/api/common.js'
import {
  nonResidentArtistWithholding,
  nonResidentDividendWithholding,
  nonResidentFeeWithholding,
  nonResidentWithholdingPayment,
} from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const TWO_POW_31 = 2 ** 31

describe('nonResidentWithholdingPayment (CGI art. 1671 A)', () => {
  it('has no rule before 2022', () => {
    expect(nonResidentWithholdingPayment({ asOf: '2021-12-31' })).toEqual({ applicable: false, asOf: '2021-12-31' })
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
  it('withholds 15 % after a 10 % allowance; no due date before 1671 A is held (2022)', () => {
    const r = applied(nonResidentArtistWithholding({ asOf: '2020-12-31', grossCents: 100_000 }))
    expect(r).toMatchObject({ inScope: true, basisCents: 90_000, ratePercent: 15, withholdingCents: 13_500, withheld: true, dueDate: null, version: 'Cgi182abis2020_12_31' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 182 A bis'])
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
