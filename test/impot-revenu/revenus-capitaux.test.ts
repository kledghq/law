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
  nonResidentWithholdingRate,
  withholdingExemptionDeadline,
  FORM_2777_RATE_LINES,
  IFU_AMOUNT_ZONES,
} from '../../src/index.js'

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

describe('nonResidentWithholdingRate (CGI 119 bis, 187)', () => {
  it('takes the normal rate of 219 for a legal person, 12,8 % for a natural person, 75 % in a non-cooperative State', () => {
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person' })).toMatchObject({ applicable: true, ratePercent: 25, version: 'Cgi187_2025_02_16' })
    expect(nonResidentWithholdingRate({ asOf: '2018-06-15', beneficiary: 'natural_person' })).toMatchObject({ ratePercent: 12.8, version: 'Cgi187_2018_01_01' })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person', nonCooperativeState: true })).toMatchObject({ ratePercent: 75 })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person', nonCooperativeState: true, payerProof: true })).toMatchObject({ ratePercent: 25 })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person', income: 'negotiable_bond_interest' })).toMatchObject({ ratePercent: 17 })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person', income: 'securities_issued_since_1965' })).toMatchObject({ ratePercent: 15 })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'natural_person', income: 'negotiable_bond_interest' })).toMatchObject({ ratePercent: 12.8 })
  })
  it('has no rule before 2018, for a legal person before 219 is written (2023), nor for 219 bis', () => {
    expect(nonResidentWithholdingRate({ asOf: '2017-12-31', beneficiary: 'natural_person' }).applicable).toBe(false)
    expect(nonResidentWithholdingRate({ asOf: '2022-12-31', beneficiary: 'legal_person' }).applicable).toBe(false)
    expect(nonResidentWithholdingRate({ asOf: '2019-06-15', beneficiary: 'legal_person' })).toMatchObject({ ratePercent: 30 })
    expect(nonResidentWithholdingRate({ asOf: '2026-06-15', beneficiary: 'legal_person', income: 'non_profit_dividends' }).applicable).toBe(false)
  })
})

describe('form2777Lines: every box of the 2777-SD 2026', () => {
  const held = <T>(r: T) => r as Extract<T, { available: true }>
  it('applies the rate of each line to a base of 1 000 €', () => {
    const r = held(form2777Lines({ millesime: 2026, month: '2026-06-15', payments: [], bases: FORM_2777_RATE_LINES.map((line) => ({ line, baseCents: 100_000 })) }))
    const rates: Record<string, number> = { AB: 128, CO: 750, DC: 50, DE: 350, DF: 150, DK: 75, DG: 450, DH: 250, DI: 150, DL: 75, DP: 75, DQ: 128, DD: 75, DO: 750, EA: 128, CL: 400, GH: 150, GI: 128, HA: 750, HF: 750, HK: 250, HD: 150, HE: 128, PP: 34, PW: 75, PN: 82, QE: 99, QG: 92, QI: 106, PY: 20, QA: 22, QB: 34, QC: 54, QD: 45, PR: 3, PF: 11, QF: 20, QH: 75 }
    for (const line of FORM_2777_RATE_LINES) expect(r.rateLines[line], line).toEqual({ baseCents: 100_000, amountCents: (rates[line] ?? 5) * 100 })
    expect(r.totals).toMatchObject({ HG: 87_800, HH: 115_000, HI: 202_800, IL: 629_000, OP: 629_000, PQ: 48_800, PS: 17_500, PG: 10_600, PU: 4_500, QR: 710_700 })
    expect(r.advanceBoxTicked).toBe(false)
  })
  it('fills cadres 5, 7 and 9', () => {
    const r = held(form2777Lines({
      millesime: 2026,
      month: '2026-06-15',
      payments: [],
      cadre5: [
        { line: 'CQ', aCents: 10_000_000, bCents: 0, cCents: 2_500_000, dCents: 0 },
        { line: 'CZ', aCents: 1_000_000, bCents: 200_000, cCents: 100_000, dCents: 100_000, rateBasisPoints: 500 },
      ],
      conventionalWithholdings: [{ naturalPerson: true, rateBasisPoints: 1_500, baseCents: 100_000 }, { naturalPerson: false, rateBasisPoints: 500, baseCents: 200_000 }],
      bases: [{ line: 'HE', baseCents: 100_000 }],
      hlCents: 4_950,
      jkCents: 1_000,
      regularisations5000: [{ month: '2026-03-01', outsidePfuCents: 10_040, pfuCents: 5_000 }],
      mmCents: 500,
    }))
    expect(r.cadre5).toMatchObject({ CQ: { baseCents: 7_500_000, amountCents: 1_875_000 }, CZ: { baseCents: 1_000_000, amountCents: 50_000 }, CY: { baseCents: 0, amountCents: 0 } })
    expect(r.conventionalWithholdingsCents).toEqual([15_000, 10_000])
    expect(r.totals).toMatchObject({ HG: 27_800, HH: 10_000, HI: 37_800, HL: 5_000, JK: 1_000, KY: 10_000, KX: 5_000, LM: 15_000, MM: 500, IL: 1_962_800, OP: 1_946_300 })
    expect(r.regularisations5000Cents).toEqual([15_000])
  })
  it('lays out the advance return of September and the regularisations of January and February', () => {
    const advance = held(form2777Lines({ millesime: 2026, filing: 'advance', payments: [{ income: 'dividends', paidOn: '2026-09-15', withholdingBaseCents: 100_000, socialLeviesBaseCents: 100_000 }], advanceBases: { RY: 1_000_000, ABA: 1_000_000, ABB: 1_000_000, ABC: 1_000_000 } }))
    expect(advance).toMatchObject({ advanceBoxTicked: true, filing: 'advance', month: '2026-09-15' })
    expect(advance.totals).toMatchObject({ RY: 900_000, ABA: 154_800, ABB: 154_800, ABC: 167_400, ABD: 0, QR: 31_400 + 900_000 + 154_800 + 154_800 + 167_400 })
    const january = held(form2777Lines({ millesime: 2026, filing: 'january_regularisation', month: '2026-12-15', payments: [{ income: 'dividends', paidOn: '2026-12-15', withholdingBaseCents: 1_000_000, socialLeviesBaseCents: 1_000_000 }], advancesPaid: { RY: 90_000, ABA: 154_800, ABC: 167_400 }, creditRequest: 'carry_forward' }))
    expect(january.totals).toMatchObject({ SE: 203_000 - 90_000 - 135_000, SI: 111_000 - 187_200, SF: -98_200, QR: -98_200, QT: 98_200, QS: 0 })
    expect(january).toMatchObject({ creditCents: 98_200, carryForwardAllowed: true })
    const february = held(form2777Lines({ millesime: 2026, filing: 'february_regularisation', month: '2027-01-15', payments: [], advancesPaid: { ABB: 154_800, ABD: 167_400 }, carriedCreditCents: 98_200, creditRequest: 'carry_forward' }))
    expect(february.totals).toMatchObject({ TJ: -187_200, TC: 98_200, TG: -187_200 - 98_200 - 135_000, QT: 0 })
    expect(february.carryForwardAllowed).toBe(false)
  })
  it('keeps the monthly lines of a dividend unchanged, and handles amounts above 2^31 cents', () => {
    const r = held(form2777Lines({ millesime: 2026, payments: [{ income: 'dividends', paidOn: '2026-06-15', withholdingBaseCents: 3_000_000_000, socialLeviesBaseCents: 3_000_000_000 }] }))
    expect(r).toMatchObject({ lineEACents: 384_000_000, lineQICents: 318_000_000, filing: 'monthly', month: '2026-06-15' })
    expect(r.rateLines.EA.amountCents).toBe(r.lineEACents)
    expect(() => form2777Lines({ millesime: 2026, payments: [], bases: [{ line: 'ZZ' as never, baseCents: 1 }] })).toThrow(/no rate line ZZ/)
  })
  it('takes no rate from an article before it is written', () => {
    const r = held(form2777Lines({ millesime: 2026, month: '2017-12-31', payments: [], bases: [{ line: 'EA', baseCents: 100_000 }, { line: 'HK', baseCents: 100_000 }, { line: 'AAA', baseCents: 100_000 }] }))
    expect(r.rateLines).toMatchObject({ EA: { amountCents: 0 }, HK: { amountCents: 0 }, AAA: { amountCents: 500 } })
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

describe('ifuBoxes: every zone of the 2561 2026', () => {
  const held = <T>(r: T) => r as Extract<T, { available: true }>
  it('adds the amounts given zone by zone and fills the coded zones', () => {
    const r = held(ifuBoxes({
      millesime: 2026,
      payments: [{ income: 'eligible_dividends', grossCents: 100_040, withholdingCents: 12_805, socialLevies: 'withheld' }],
      amounts: [{ zone: 'BW', cents: 9_950 }, { zone: 'KF', cents: 1_049 }, { zone: 'AY', cents: 10_000 }, { zone: 'AN', cents: 3_000_000_000 }],
      beneficiary: 'woman',
      bornAbroad: true,
      accountNature: 'bank_account',
      accountType: 'simple',
      birthDate: '1980-02-29',
    }))
    expect(r.zones).toMatchObject({ AY: 110_000, AD: 12_800, DQ: 100_000, BW: 10_000, KF: 1_000, AN: 3_000_000_000, AW: 0 })
    expect(r.zoneAYCents).toBe(110_000)
    expect(Object.keys(r.zones)).toEqual([...IFU_AMOUNT_ZONES])
    expect(r).toMatchObject({ zoneAB: 'B', zoneAO: 2, zoneAF: '99', zoneAH: 1, zoneBR: 1, zoneAC: '1980-02-29', zoneAQ: null, zoneCY: false })
  })
  it('ticks box 1 for a joint account, nothing for a legal person', () => {
    expect(held(ifuBoxes({ millesime: 2026, payments: [], beneficiary: 'woman', accountType: 'joint', forThirdParty: true }))).toMatchObject({ zoneAO: 1, zoneBR: 2, zoneAB: 'T', zoneAF: 'department' })
    const company = held(ifuBoxes({ millesime: 2026, payments: [], beneficiary: 'legal_person', amounts: [{ zone: 'BN', cents: 10_000 }, { zone: 'BP', cents: 1_280 }], referencePeriod: '2026-06-30', offCalendarYear: true }))
    expect(company).toMatchObject({ zoneAO: null, zoneAF: null, zoneAH: null, zoneAQ: '2026-06-30', zoneCY: true })
    expect(company.zones).toMatchObject({ BN: 10_000, BP: 1_300 })
  })
})
