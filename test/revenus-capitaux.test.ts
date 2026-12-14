import { describe, expect, it } from 'vitest'
import {
  dividendWithholding,
  form2777DueDate,
  form2777Lines,
  generalExpensesStatement,
  ifuBoxes,
  ifuObligation,
  interestWithholding,
  investmentIncomeSocialLevies,
  withholdingExemptionDeadline,
} from '../src/index.js'

const president = { residentInFrance: true, referenceIncomeCents: 8_000_000, jointTaxation: false }

describe('withholdingExemptionDeadline (CGI 242 quater)', () => {
  it('is 30 November of the year before the payment', () => {
    expect(withholdingExemptionDeadline({ asOf: '2026-06-15', requestedOn: '2025-11-30' })).toMatchObject({
      applicable: true,
      deadline: '2025-11-30',
      referenceIncomeYear: 2024,
      inTime: true,
    })
    expect(withholdingExemptionDeadline({ asOf: '2026-06-15', requestedOn: '2025-12-01' })).toMatchObject({ inTime: false })
    expect(withholdingExemptionDeadline({ asOf: '2026-06-15' })).toMatchObject({ inTime: false })
  })
  it('has no rule before 2018', () => {
    expect(withholdingExemptionDeadline({ asOf: '2017-12-31' })).toEqual({ applicable: false, asOf: '2017-12-31' })
  })
})

describe('dividendWithholding (CGI 117 quater, 1671 C)', () => {
  it('withholds 12,8 % of a SASU dividend, due on the 15th of the next month', () => {
    const r = dividendWithholding({ asOf: '2026-06-15', ...president, grossCents: 1_000_000 })
    expect(r).toMatchObject({
      applicable: true,
      version: 'Cgi117quater2018_01_01',
      subject: true,
      withheldByPayer: true,
      rate: 0.128,
      withholdingCents: 128_000,
      exemptionThresholdCents: 5_000_000,
      exemptionAllowed: false,
      exemptionRequestDeadline: '2025-11-30',
      dueDate: '2026-07-15',
    })
    if (r.applicable) expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 117 quater', 'CGI, art. 242 quater', 'CGI, art. 1671 C'])
  })
  it('exempts below 50 000 € (75 000 € jointly) when asked in time', () => {
    const base = { asOf: '2026-03-10', residentInFrance: true, grossCents: 1_000_000 }
    expect(dividendWithholding({ ...base, referenceIncomeCents: 4_999_999, jointTaxation: false, exemptionRequestedOn: '2025-11-15' })).toMatchObject({ exempted: true, subject: false, withholdingCents: 0 })
    expect(dividendWithholding({ ...base, referenceIncomeCents: 4_999_999, jointTaxation: false, exemptionRequestedOn: '2025-12-01' })).toMatchObject({ exempted: false, withholdingCents: 128_000 })
    expect(dividendWithholding({ ...base, referenceIncomeCents: 5_000_000, jointTaxation: false, exemptionRequestedOn: '2025-11-15' })).toMatchObject({ exemptionAllowed: false, withholdingCents: 128_000 })
    expect(dividendWithholding({ ...base, referenceIncomeCents: 7_499_999, jointTaxation: true, exemptionRequestedOn: '2025-11-15' })).toMatchObject({ exemptionThresholdCents: 7_500_000, exempted: true })
  })
  it('does not apply to non-residents, PEA shares, or before 2018', () => {
    expect(dividendWithholding({ asOf: '2026-03-10', ...president, residentInFrance: false, grossCents: 100_000 })).toMatchObject({ subject: false, withholdingCents: 0 })
    expect(dividendWithholding({ asOf: '2026-03-10', ...president, inPea: true, grossCents: 100_000 })).toMatchObject({ subject: false })
    expect(dividendWithholding({ asOf: '2017-12-31', ...president, grossCents: 100_000 })).toEqual({ applicable: false, asOf: '2017-12-31' })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(dividendWithholding({ asOf: '2026-12-31', ...president, grossCents: 3_000_000_000 })).toMatchObject({ withholdingCents: 384_000_000, dueDate: '2027-01-15' })
  })
})

describe('interestWithholding (CGI 125 A, 1678 quater)', () => {
  it('withholds 12,8 % on current-account interest, out of the October instalment', () => {
    expect(interestWithholding({ asOf: '2026-12-31', ...president, grossCents: 123_456 })).toMatchObject({
      applicable: true,
      version: 'Cgi125a2018_12_01',
      subject: true,
      withholdingCents: 15_802,
      exemptionThresholdCents: 2_500_000,
      dueDate: '2027-01-15',
      octoberInstalment: false,
    })
  })
  it('exempts below 25 000 € when asked in time', () => {
    expect(interestWithholding({ asOf: '2026-05-01', residentInFrance: true, referenceIncomeCents: 2_499_999, jointTaxation: false, exemptionRequestedOn: '2025-11-30', grossCents: 100_000 })).toMatchObject({ exempted: true, withholdingCents: 0 })
  })
  it('has no rule before 2018', () => {
    expect(interestWithholding({ asOf: '2017-12-31', ...president, grossCents: 100 }).applicable).toBe(false)
  })
})

describe('investmentIncomeSocialLevies (CSS L136-7)', () => {
  it('withholds 17,2 % on a 2025 dividend', () => {
    expect(investmentIncomeSocialLevies({ asOf: '2025-06-15', income: 'dividends', residentInFrance: true, grossCents: 1_000_000 })).toMatchObject({
      applicable: true,
      subject: true,
      csgWithheld: true,
      collectedAs: '117 quater',
      octoberInstalment: false,
      csgRate: 0.092,
      csgCents: 92_000,
      crdsCents: 5_000,
      solidarityCents: 75_000,
      totalRate: 0.172,
      totalCents: 172_000,
      dueDate: '2025-07-15',
    })
  })
  it('withholds 18,6 % from 2026', () => {
    expect(investmentIncomeSocialLevies({ asOf: '2026-06-15', income: 'dividends', residentInFrance: true, grossCents: 1_000_000 })).toMatchObject({ csgRate: 0.106, csgCents: 106_000, totalRate: 0.186, totalCents: 186_000 })
  })
  it('keeps only the prélèvement de solidarité for a justified "de Ruyter" beneficiary', () => {
    expect(investmentIncomeSocialLevies({ asOf: '2026-06-15', income: 'interest', residentInFrance: true, foreignSocialSecurity: true, justifiedToPayer: true, grossCents: 1_000_000 })).toMatchObject({
      subject: true,
      csgWithheld: false,
      csgCents: 0,
      crdsCents: 0,
      solidarityCents: 75_000,
      collectedAs: '125 A',
      octoberInstalment: true,
    })
  })
  it('handles amounts above 2^31 cents, and has no rule before 2019', () => {
    expect(investmentIncomeSocialLevies({ asOf: '2026-06-15', income: 'dividends', residentInFrance: true, grossCents: 3_000_000_000 })).toMatchObject({ totalCents: 558_000_000 })
    expect(investmentIncomeSocialLevies({ asOf: '2018-12-31', income: 'dividends', residentInFrance: true, grossCents: 100 }).applicable).toBe(false)
  })
})

describe('form2777Lines and form2777DueDate (2777-SD 2026)', () => {
  it('lays out a SASU dividend', () => {
    expect(form2777Lines({ millesime: 2026, payments: [{ income: 'dividends', paidOn: '2026-06-15', withholdingBaseCents: 1_000_000, socialLeviesBaseCents: 1_000_000 }] })).toMatchObject({
      available: true,
      lineEACents: 128_000,
      lineILCents: 128_000,
      lineOPCents: 128_000,
      lineQICents: 106_000,
      lineQGCents: 0,
      lineQHCents: 75_000,
      lineAACCents: 5_000,
      lineQRCents: 314_000,
    })
  })
  it('rounds each base and line to the euro', () => {
    const r = form2777Lines({
      millesime: 2026,
      payments: [
        { income: 'dividends', paidOn: '2025-12-31', withholdingBaseCents: 0, socialLeviesBaseCents: 123_449 },
        { income: 'interest', paidOn: '2025-12-31', withholdingBaseCents: 10_050, socialLeviesBaseCents: 10_050 },
      ],
    })
    expect(r).toMatchObject({ lineABBaseCents: 10_100, lineABCents: 1_300, lineQGCents: 12_300, lineQHCents: 10_000, lineAACCents: 600, lineAAICents: 100, lineQRCents: 24_300 })
  })
  it('holds only the 2026 millésime', () => {
    expect(form2777Lines({ millesime: 2025, payments: [] })).toEqual({ available: false, millesime: 2025 })
  })
  it('is due on the 15th of the next month', () => {
    expect(form2777DueDate({ asOf: '2026-01-31', income: 'dividends' })).toMatchObject({ dueDate: '2026-02-15' })
    expect(form2777DueDate({ asOf: '2026-12-01', income: 'interest' })).toMatchObject({ dueDate: '2027-01-15' })
    expect(form2777DueDate({ asOf: '2012-12-31', income: 'dividends' }).applicable).toBe(false)
  })
})

describe('ifuObligation and ifuBoxes (CGI 242 ter; ann. III 49 D; 2561)', () => {
  it('files by 15 February with a copy to the beneficiary', () => {
    expect(ifuObligation({ asOf: '2026-06-15', paidInvestmentIncome: true })).toMatchObject({
      applicable: true,
      required: true,
      electronicFiling: true,
      beneficiaryCopy: true,
      splitBy40PercentAbatement: true,
      deadline: '2027-02-15',
    })
    expect(ifuObligation({ asOf: '2026-06-15', paidInvestmentIncome: false })).toMatchObject({ required: false })
    expect(ifuObligation({ asOf: '2026-06-15', paidInvestmentIncome: true, onlyIntraGroupDistributions: true })).toMatchObject({ required: false })
    expect(ifuObligation({ asOf: '2017-06-15', paidInvestmentIncome: true }).applicable).toBe(false)
  })
  it('fills AY (2DC), AD (2CK) and DQ (2BH)', () => {
    expect(ifuBoxes({
      millesime: 2026,
      payments: [
        { income: 'eligible_dividends', grossCents: 1_000_000, withholdingCents: 128_000, socialLevies: 'withheld' },
        { income: 'interest', grossCents: 100_049, withholdingCents: 12_806, socialLevies: 'withheld' },
      ],
    })).toMatchObject({ zoneAYCents: 1_000_000, zoneAZCents: 0, zoneARCents: 100_000, zoneADCents: 140_800, zoneDQCents: 1_100_000, zoneBXCents: 0 })
  })
  it('puts "de Ruyter" income in BX, not DQ, and handles large amounts', () => {
    expect(ifuBoxes({ millesime: 2026, payments: [{ income: 'eligible_dividends', grossCents: 3_000_000_000, withholdingCents: 384_000_000, socialLevies: 'solidarity_only' }] })).toMatchObject({
      zoneAYCents: 3_000_000_000,
      zoneADCents: 384_000_000,
      zoneDQCents: 0,
      zoneBXCents: 3_000_000_000,
    })
  })
})

describe('generalExpensesStatement (CGI ann. IV 4 J)', () => {
  it('is required when the president of a SASU earns more than 50 000 €', () => {
    expect(generalExpensesStatement({ asOf: '2026-12-31', employees: 0, payCents: [5_000_000] })).toMatchObject({ applicable: true, required: false, persons: 5 })
    expect(generalExpensesStatement({ asOf: '2026-12-31', employees: 0, payCents: [5_000_001] })).toMatchObject({ required: true, exceeded: { individualPay: true, bestPaidTotal: false } })
  })
  it('raised the total of the 5 best-paid from 150 000 € to 270 000 € on 2025-02-02', () => {
    const six = [4_500_000, 4_500_000, 4_500_000, 4_500_000, 4_500_000, 4_500_000]
    expect(generalExpensesStatement({ asOf: '2025-02-01', employees: 6, payCents: six })).toMatchObject({ bestPaidTotalCents: 22_500_000, bestPaidTotalThresholdCents: 15_000_000, required: true })
    expect(generalExpensesStatement({ asOf: '2025-02-02', employees: 6, payCents: six })).toMatchObject({ bestPaidTotalThresholdCents: 27_000_000, required: false })
    expect(generalExpensesStatement({ asOf: '2026-12-31', employees: 201, payCents: [] })).toMatchObject({ persons: 10, bestPaidTotalThresholdCents: 54_000_000 })
  })
  it('counts the other categories and has no rule before 2016-06-13', () => {
    expect(generalExpensesStatement({ asOf: '2021-06-11', employees: 1, payCents: [], giftsCents: 300_001 })).toMatchObject({ required: true, advertisingObjectUnitValueCents: 6_900 })
    expect(generalExpensesStatement({ asOf: '2026-12-31', employees: 1, payCents: [3_000_000_000] })).toMatchObject({ bestPaidTotalCents: 3_000_000_000, required: true })
    expect(generalExpensesStatement({ asOf: '2016-06-12', employees: 1, payCents: [] }).applicable).toBe(false)
  })
})
