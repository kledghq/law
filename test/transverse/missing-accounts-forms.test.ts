import { describe, expect, it } from 'vitest'
import {
  ca12DisposalLine,
  ca3OperationLine,
  carryBackClaim,
  cateringVatRate,
  cvaeComplementaryContribution,
  decliningAnnuity,
  decliningBalance,
  fecDirectionSide,
  fecNumberValue,
  fecSeparators,
  isBalance2572LineCode,
  liasseAdjustmentLine,
  listedAccountFor,
  ossReturnDueDate,
  payrollTaxStatementRequired,
  preGroupDeficits,
  soleTraderCorporateTax,
  solidarityLevy,
  vehicleTaxFilingPeriod,
  vehicleTaxWeightedTariff,
  type ListedAccountRole,
} from '../../src/index.js'

const TWO_POW_31 = 2 ** 31
const TODAY = '2026-12-13'

describe('prélèvement de solidarité (CGI art. 235 ter)', () => {
  it('is 7,5 % from 2019-01-01, not before', () => {
    expect(solidarityLevy({ asOf: '2019-01-01', income: 'assets', baseCents: 100_000 })).toMatchObject({ applicable: true, rate: 0.075, levyCents: 7_500 })
    expect(solidarityLevy({ asOf: '2018-12-31', income: 'assets', baseCents: 100_000 }).applicable).toBe(false)
  })
  it('keeps amounts above 2^31 cents', () => {
    const r = solidarityLevy({ asOf: TODAY, income: 'investment', baseCents: 3_000_000_001 })
    expect(r).toMatchObject({ applicable: true, levyCents: 225_000_000 })
  })
})

describe('créance de report en arrière (CGI art. 220 quinquies)', () => {
  const input = { previousClosing: '2025-12-31', previousTurnoverCents: 2_000_000_000, previousLength: { months: 12 }, capitalFullyPaidUp: true, heldByNaturalPersons75: false }
  it('is the IS paid less the IS on the profit less the deficit carried back', () => {
    const r = carryBackClaim({ ...input, asOf: TODAY, previousTaxedProfitCents: 100_000_000, carriedBackCents: 30_000_000 })
    expect(r).toMatchObject({ applicable: true, taxPaidCents: 25_000_000, taxRecomputedCents: 17_500_000, claimCents: 7_500_000 })
  })
  it('keeps amounts above 2^31 cents', () => {
    const r = carryBackClaim({ ...input, asOf: TODAY, previousTaxedProfitCents: 10_000_000_000, carriedBackCents: 100_000_000 })
    expect(r).toMatchObject({ applicable: true, taxPaidCents: 2_500_000_000, claimCents: 25_000_000 })
    expect(r.applicable && r.taxPaidCents > TWO_POW_31).toBe(true)
  })
  it('has no rule before 2013-06-07', () => {
    expect(carryBackClaim({ ...input, asOf: '2013-06-06', previousTaxedProfitCents: 100_000_000, carriedBackCents: 30_000_000 }).applicable).toBe(false)
  })
})

describe('déficits antérieurs à l’entrée dans le groupe (CGI art. 223 I)', () => {
  it('imputes them on the member’s own profit within the limit of art. 209', () => {
    const r = preGroupDeficits({ asOf: '2020-12-31', memberResultCents: 2_000_000_000, preGroupDeficitsCents: 3_000_000_000 })
    expect(r).toMatchObject({ applicable: true, imputedCents: 1_050_000_000, remainingCents: 1_950_000_000 })
    const today = preGroupDeficits({ asOf: TODAY, memberResultCents: 50_000_000, preGroupDeficitsCents: 20_000_000 })
    expect(today).toMatchObject({ applicable: true, imputedCents: 20_000_000, remainingCents: 0 })
  })
  it('has no rule the day before 2020-12-31', () => {
    expect(preGroupDeficits({ asOf: '2020-12-30', memberResultCents: 1, preGroupDeficitsCents: 1 }).applicable).toBe(false)
  })
})

describe('taxes sur les véhicules (CIBS L421-108, D421-48)', () => {
  it('weights successive tariffs by their days', () => {
    const r = vehicleTaxWeightedTariff({ asOf: TODAY, periods: [
      { from: '2026-01-01', to: '2026-06-30', yearlyTariffCents: 100_000 },
      { from: '2026-07-01', to: '2026-12-31', yearlyTariffCents: 200_000 },
    ] })
    expect(r).toMatchObject({ applicable: true, daysUsed: 365, severalTariffs: true, yearlyTariffCents: 150_411 })
  })
  it('keeps amounts above 2^31 cents, and has no rule before 2022', () => {
    const r = vehicleTaxWeightedTariff({ asOf: '2022-01-01', periods: [{ from: '2022-01-01', to: '2022-12-31', yearlyTariffCents: 3_000_000_000 }] })
    expect(r).toMatchObject({ applicable: true, daysUsed: 365, severalTariffs: false, yearlyTariffCents: 3_000_000_000 })
    expect(vehicleTaxWeightedTariff({ asOf: '2021-12-31', periods: [] }).applicable).toBe(false)
  })
  it('files a calendar year under the monthly regime, from 2025', () => {
    expect(vehicleTaxFilingPeriod({ asOf: '2025-01-01', regime: 'monthly' })).toMatchObject({ applicable: true, period: 'calendar_year' })
    expect(vehicleTaxFilingPeriod({ asOf: TODAY, regime: 'simplified' })).toMatchObject({ applicable: true, period: 'exercice' })
    expect(vehicleTaxFilingPeriod({ asOf: '2024-12-31', regime: 'monthly' }).applicable).toBe(false)
  })
  it('is due in January of the next year under the monthly, quarterly and annual regimes (CIBS A421-49)', () => {
    expect(vehicleTaxFilingPeriod({ asOf: '2026-01-15', regime: 'quarterly', periodEnd: '2025-12-31' })).toMatchObject({ januaryDue: true, dueFrom: '2026-01-01', dueBy: '2026-01-31' })
    expect(vehicleTaxFilingPeriod({ asOf: '2026-01-15', regime: 'annual', periodEnd: '2025-12-31' })).toMatchObject({ januaryDue: true, dueBy: '2026-01-31' })
    expect(vehicleTaxFilingPeriod({ asOf: '2026-01-15', regime: 'monthly' })).toMatchObject({ januaryDue: true, dueFrom: null, dueBy: null })
    expect(vehicleTaxFilingPeriod({ asOf: '2026-05-05', regime: 'simplified', periodEnd: '2025-12-31' })).toMatchObject({ januaryDue: false, dueFrom: null })
  })
})

describe('FEC (LPF art. A47 A-1)', () => {
  it('reads separators, the direction and numbers', () => {
    expect(fecSeparators({ asOf: TODAY, recordSeparator: '\r\n', fieldSeparator: '|' })).toMatchObject({ recordSeparatorAllowed: true, fieldSeparatorAllowed: true })
    expect(fecSeparators({ asOf: TODAY, recordSeparator: '\n', fieldSeparator: ';' })).toMatchObject({ recordSeparatorAllowed: true, fieldSeparatorAllowed: false })
    expect(fecDirectionSide({ asOf: '2013-08-02', value: 'D' })).toMatchObject({ side: 'debit' })
    expect(fecDirectionSide({ asOf: TODAY, value: '-1' })).toMatchObject({ side: 'credit' })
    expect(fecDirectionSide({ asOf: TODAY, value: 'X' })).toMatchObject({ side: null })
    expect(fecNumberValue({ asOf: TODAY, value: '1234,56' })).toMatchObject({ cents: 123_456 })
    expect(fecNumberValue({ asOf: TODAY, value: '-25000000,01' })).toMatchObject({ cents: -2_500_000_001 })
    expect(fecNumberValue({ asOf: TODAY, value: '1 234,56' })).toBeNull()
  })
  it('has no rule before 2013-08-02', () => {
    expect(fecDirectionSide({ asOf: '2013-08-01', value: 'D' }).applicable).toBe(false)
  })
})

describe('guichet unique OSS (CGI ann. IV art. 41 nonies)', () => {
  it('gives twenty days from 2015, the end of the next month from 2021-07-01', () => {
    expect(ossReturnDueDate({ asOf: '2015-03-31' })).toMatchObject({ applicable: true, lastDay: '2015-04-20' })
    expect(ossReturnDueDate({ asOf: '2026-09-30' })).toMatchObject({ applicable: true, lastDay: '2026-10-31', paymentLastDay: '2026-10-31' })
    expect(ossReturnDueDate({ asOf: '2014-12-31' }).applicable).toBe(false)
  })
})

describe('entrepreneur individuel (CGI art. 1655 sexies)', () => {
  it('is at the IS only by the option', () => {
    expect(soleTraderCorporateTax({ asOf: TODAY, kind: 'soleTrader', microRegime: false, opted: false })).toMatchObject({ applicable: true, optionAvailable: true, corporateTax: false })
    expect(soleTraderCorporateTax({ asOf: '2022-05-15', kind: 'soleTrader', microRegime: false, opted: true })).toMatchObject({ corporateTax: true })
    expect(soleTraderCorporateTax({ asOf: '2022-05-14', kind: 'soleTrader', microRegime: false, opted: true })).toMatchObject({ optionAvailable: false, corporateTax: false })
    expect(soleTraderCorporateTax({ asOf: TODAY, kind: 'soleTrader', microRegime: true, opted: true })).toMatchObject({ corporateTax: false })
    expect(soleTraderCorporateTax({ asOf: '2010-12-31', kind: 'eirl', microRegime: false, opted: true }).applicable).toBe(false)
  })
})

describe('taxe sur les salaires: relevés (CGI ann. III art. 369)', () => {
  it('carries a relevé with each monthly payment, none admitted for December', () => {
    expect(payrollTaxStatementRequired({ asOf: TODAY, frequency: 'monthly', periodEnd: '2026-11-30' })).toMatchObject({ byLaw: true, admitted: true })
    expect(payrollTaxStatementRequired({ asOf: TODAY, frequency: 'monthly', periodEnd: '2026-12-31' })).toMatchObject({ byLaw: true, admitted: false })
    expect(payrollTaxStatementRequired({ asOf: '2020-06-23', frequency: 'quarterly', periodEnd: '2019-12-31' })).toMatchObject({ byLaw: true, admitted: true })
    expect(payrollTaxStatementRequired({ asOf: TODAY, frequency: 'annual', periodEnd: '2026-12-31' })).toMatchObject({ byLaw: false })
    expect(payrollTaxStatementRequired({ asOf: TODAY, frequency: 'monthly', periodEnd: '2026-06-30', event: { kind: 'transfer_or_end', date: '2026-06-15' } })).toMatchObject({ byLaw: false })
    expect(payrollTaxStatementRequired({ asOf: '2012-12-31', frequency: 'monthly', periodEnd: '2012-11-30' }).applicable).toBe(false)
  })
})

describe('contribution complémentaire à la CVAE (loi n° 2025-127, art. 62)', () => {
  it('is 47,4 % of the CVAE of 2025 only', () => {
    expect(cvaeComplementaryContribution({ asOf: '2025-02-16', year: 2025, cvaeCents: 1_000_000 })).toMatchObject({ applicable: true, due: true, contributionCents: 474_000, instalmentDueDate: '2025-09-15', settlementDueDate: '2026-05-05' })
    expect(cvaeComplementaryContribution({ asOf: TODAY, year: 2026, cvaeCents: 1_000_000 })).toMatchObject({ due: false, contributionCents: 0 })
    expect(cvaeComplementaryContribution({ asOf: TODAY, year: 2025, cvaeCents: 5_000_000_000 })).toMatchObject({ contributionCents: 2_370_000_000 })
    expect(cvaeComplementaryContribution({ asOf: '2025-02-15', year: 2025, cvaeCents: 1 }).applicable).toBe(false)
  })
})

describe('accounts named by their label (PCG art. 1121-1, 932-1)', () => {
  const roles: ListedAccountRole[] = ['goodwill', 'goodwillImpairment', 'exchangeLossProvision', 'participatingInterests', 'participatingInterestsImpairment', 'suppliers', 'customers', 'socialSecurity', 'otherSocialBodies', 'otherFinancialBodies', 'internalTransfers', 'insurancePremiums', 'bankServices', 'otherServiceFees', 'nonRecoverableTurnoverTax', 'otherOperatingCharges', 'bankInterest', 'financialExchangeLosses', 'financialProvisionAllowances', 'services', 'otherOperatingIncome', 'financialExchangeGains', 'financialProvisionReversals']
  it('names an account of each list', () => {
    for (const asOf of ['2019-01-01', '2024-12-31', '2025-01-01', TODAY]) {
      for (const role of roles) {
        const r = listedAccountFor(role, asOf)
        expect(r.applicable, `${role} ${asOf}`).toBe(true)
        if (r.applicable) expect(r.account.label, `${role} ${asOf}`).not.toBe('')
      }
    }
  })
  it('gives the numbers and the labels of the year', () => {
    expect(listedAccountFor('goodwillImpairment', TODAY)).toMatchObject({ account: { number: '2907' } })
    expect(listedAccountFor('otherOperatingIncome', TODAY)).toMatchObject({ account: { number: '758', label: 'Indemnités et autres produits' } })
    expect(listedAccountFor('otherOperatingIncome', '2024-12-31')).toMatchObject({ account: { number: '758', label: 'Produits divers de gestion courante' } })
    expect(listedAccountFor('suppliers', '2025-01-01')).toMatchObject({ account: { number: '40' } })
    expect(listedAccountFor('goodwill', '2018-12-31').applicable).toBe(false)
  })
})

describe('amortissement dégressif (CGI art. 39 A; ann. II art. 23)', () => {
  it('holds the coefficients from 2001', () => {
    expect(decliningBalance({ asOf: '2001-01-01', usefulLifeYears: 4 })).toMatchObject({ applicable: true, coefficientExists: true, coefficient: 1.25, decliningRate: 0.3125 })
    expect(decliningBalance({ asOf: '2000-12-31', usefulLifeYears: 4 })).toMatchObject({ applicable: true, coefficientExists: false })
    expect(decliningBalance({ asOf: '2000-12-30', usefulLifeYears: 4 }).applicable).toBe(false)
  })
  it('gives the annuity: prorata of the first exercice, switch to straight line', () => {
    const base = { costCents: 1_000_000, decliningRate: 0.35, switchToStraightLine: true }
    expect(decliningAnnuity({ ...base, asOf: '2002-12-31', residualCents: 1_000_000, firstExercice: true, acquiredOn: '2002-04-15', exerciceOpening: '2002-01-01', yearsLeft: 5 }))
      .toMatchObject({ applicable: true, periodMonths: 9, exerciceMonths: 12, annuityCents: 262_500 })
    expect(decliningAnnuity({ ...base, asOf: TODAY, residualCents: 200_000, firstExercice: false, acquiredOn: '2022-04-15', exerciceOpening: '2026-01-01', yearsLeft: 2 }))
      .toMatchObject({ decliningCents: 70_000, straightLineCents: 100_000, switchAllowed: true, annuityCents: 100_000 })
    expect(decliningAnnuity({ costCents: 4_000_000_000, decliningRate: 0.225, asOf: '2002-03-31', residualCents: 4_000_000_000, firstExercice: true, acquiredOn: '2002-01-10', exerciceOpening: '2001-04-01', yearsLeft: 10, switchToStraightLine: false }))
      .toMatchObject({ periodMonths: 3, annuityCents: 225_000_000 })
    expect(decliningAnnuity({ ...base, asOf: '2002-03-30', residualCents: 1, firstExercice: false, acquiredOn: '2001-01-01', exerciceOpening: '2001-04-01', yearsLeft: 1 }).applicable).toBe(false)
  })
})

describe('taux de la restauration (CGI art. 279, m et n; CIBS L213-262)', () => {
  it('is the intermediate rate, the normal rate for alcoholic drinks', () => {
    expect(cateringVatRate({ asOf: '2014-01-01', sale: 'on_premises', alcoholicDrink: false })).toMatchObject({ applicable: true, normalRate: false, rateBp: 1000 })
    expect(cateringVatRate({ asOf: TODAY, sale: 'on_premises', alcoholicDrink: true })).toMatchObject({ normalRate: true, rateBp: 2000 })
    expect(cateringVatRate({ asOf: '2027-01-01', sale: 'take_away', alcoholicDrink: false })).toMatchObject({ applicable: true, version: 'Cibsl213262_2027_01_01', rateBp: 1000 })
    expect(cateringVatRate({ asOf: '2027-01-01', sale: 'on_premises', alcoholicDrink: true })).toMatchObject({ rateBp: 2000 })
    expect(cateringVatRate({ asOf: '2013-12-31', sale: 'on_premises', alcoholicDrink: false }).applicable).toBe(false)
  })
})

describe('lines of the forms', () => {
  it('places the provisions, parent-subsidiary dividends and taxes on 2033-B and 2058-A', () => {
    for (const millesime of [2025, 2026]) {
      const s = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment })
      const n = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => liasseAdjustmentLine({ millesime, regime: 'normal', adjustment })
      expect(s('nonDeductibleProvisions')).toMatchObject({ line: '322', addBack: true })
      expect(s('nonDeductibleProvisionReversals')).toMatchObject({ line: '350', addBack: false })
      expect(s('parentSubsidiaryDividends')).toMatchObject({ line: '350', addBack: false })
      expect(s('parentSubsidiaryCostShare')).toMatchObject({ line: '330', addBack: true })
      expect(s('corporateTaxRefund')).toMatchObject({ line: '350', addBack: false })
      expect(s('nonProfessionalAssetsTax')).toMatchObject({ line: '324', addBack: true })
      expect(n('nonDeductibleProvisions')).toMatchObject({ line: 'WI', addBack: true })
      expect(n('nonDeductibleProvisionReversals')).toMatchObject({ line: 'WU', addBack: false })
      expect(n('parentSubsidiaryDividends')).toMatchObject({ line: 'XA', dont: null, addBack: false })
      expect(n('parentSubsidiaryCostShare')).toMatchObject({ line: 'XA', dont: '2A' })
      expect(n('corporateTaxRefund')).toMatchObject({ line: 'XG', dont: null, addBack: false })
      expect(n('nonProfessionalAssetsTax')).toMatchObject({ line: 'WQ', addBack: true })
    }
  })
  it('places disposals and imports on the CA3 and the CA12', () => {
    for (const millesime of [2025, 2026]) {
      expect(ca3OperationLine({ millesime, operation: 'fixedAssetDisposal' })).toMatchObject({ available: true, baseLine: 'A2', deductibleVatLine: null })
      expect(ca3OperationLine({ millesime, operation: 'import' })).toMatchObject({ baseLine: 'A4', deductibleVatLine: '24' })
      expect(ca12DisposalLine(millesime)).toMatchObject({ available: true, line: '11' })
    }
    expect(ca3OperationLine({ millesime: 2024, operation: 'import' }).available).toBe(false)
  })
  it('prints the codes of the 2572-SD of each millésime', () => {
    expect(isBalance2572LineCode({ millesime: 2025, line: 'IIC24' })).toMatchObject({ code: 'II-C25' })
    expect(isBalance2572LineCode({ millesime: 2026, line: 'IIC24' })).toMatchObject({ code: 'II-C24' })
    expect(isBalance2572LineCode({ millesime: 2025, line: 'IIA06' })).toMatchObject({ code: 'II-A07' })
    expect(isBalance2572LineCode({ millesime: 2026, line: 'IIIA01' })).toMatchObject({ code: 'III-A01' })
    expect(isBalance2572LineCode({ millesime: 2026, line: 'IVA02' })).toMatchObject({ code: 'IV-A02' })
  })
})

describe('2058-B-SD, cadre III boxes', () => {
  it('lists the boxes of each kind', async () => {
    const { form2058BProvisionBoxes } = await import('../../src/index.js')
    for (const millesime of [2025, 2026]) {
      expect(form2058BProvisionBoxes({ millesime, kind: 'paidLeave' })).toMatchObject({ lines: [{ dotation: 'ZV', reprise: 'ZW' }] })
      const r = form2058BProvisionBoxes({ millesime, kind: 'accruedCharges' })
      expect(r).toMatchObject({ lines: [{ dotation: '9K', reprise: '9L' }, { dotation: '9M', reprise: '9N' }, { dotation: '9P', reprise: '9R' }, { dotation: '9S', reprise: '9T' }] })
      expect(form2058BProvisionBoxes({ millesime, kind: 'risksAndCharges' })).toMatchObject({ lines: [{ dotation: '8X' }, { dotation: '8Z' }, { dotation: '9B' }] })
    }
  })
})

describe('deficits tables of the liasse', () => {
  it('names the boxes of 2033-D and 2058-B', async () => {
    const { deficitTableBoxes } = await import('../../src/index.js')
    for (const millesime of [2025, 2026]) {
      expect(deficitTableBoxes({ millesime, regime: 'simplified' })).toMatchObject({ opening: '982', transferred: '982 bis', operations: '982 ter', imputed: '983', reportable: '984', created: '860', total: '870' })
      expect(deficitTableBoxes({ millesime, regime: 'normal' })).toMatchObject({ opening: 'K4', transferred: 'K4 bis', operations: 'K4 ter', imputed: 'K5', reportable: 'K6', created: 'YJ', total: 'YK' })
    }
    expect(deficitTableBoxes({ millesime: 2024, regime: 'normal' }).available).toBe(false)
  })
})

describe('2033-D-SD, cadre IV (revenu brut social)', () => {
  it('follows the formula of the notice', async () => {
    const { form2033DSocialGrossIncome } = await import('../../src/index.js')
    expect(form2033DSocialGrossIncome({ millesime: 2026, companyManagerOrPartner: false, boxes: { '312': 3_000_000_000, '380': 1_000_000, '350': 100_000, '655': 50_000, '691': 200_000 } }))
      .toMatchObject({ available: true, amountCents: 3_000_750_000, lines: { '692': 0, '693': 30_007_500 } })
    expect(form2033DSocialGrossIncome({ millesime: 2026, companyManagerOrPartner: true, boxes: { '314': 500_000, '316': 100_000, '247': 30_000 } }))
      .toMatchObject({ amountCents: -530_000, lines: { '692': 5_300, '693': 0 } })
    expect(form2033DSocialGrossIncome({ millesime: 2025, companyManagerOrPartner: false, boxes: {} }).available).toBe(false)
  })

  it('takes the boxes of the 2033-B-SD the formula names, and 690 and 691 of the 2033-D-SD', async () => {
    const { readFileSync } = await import('node:fs')
    const { form2033DSocialGrossIncome } = await import('../../src/index.js')
    const lines = (table: string) => {
      const text = readFileSync(new URL(`../../formulaires/dgfip/2033_sd/2026/article_2033_${table}.catala_fr`, import.meta.url), 'utf8')
      return text.slice(text.indexOf('### Formulaire'), text.indexOf('### Notice'))
    }
    const printedOn = (table: string, box: string) => new RegExp(`(^|[^0-9])${box}([^0-9]|$)`, 'm').test(lines(table))
    // « + 312 (bénéfice comptable) ou - 314 (déficit comptable) + 380 [...] + 251 [...] - 350 [...] + 655 + 643 + 645 + 647 + 648 + 641 + 990 + 649 », 316 and 247 for the managers and partners of a company.
    const from2033B = ['312', '314', '380', '348', '316', '318', '322', '324', '330', '251', '350', '655', '643', '645', '647', '648', '641', '990', '649', '247'] as const
    for (const box of from2033B) {
      expect(printedOn('b', box), box).toBe(true)
      expect(form2033DSocialGrossIncome({ millesime: 2026, companyManagerOrPartner: false, boxes: { [box]: 100 } }).available).toBe(true)
    }
    for (const box of ['690', '691', '692', '693']) expect(printedOn('d', box), box).toBe(true)
    // Each box counts once, with the sign of the formula: a deduction of the 2033-B (655...) is added back.
    const one = (box: (typeof from2033B)[number], manager = false) => {
      const r = form2033DSocialGrossIncome({ millesime: 2026, companyManagerOrPartner: manager, boxes: { [box]: 10_000 } })
      if (!r.available) throw new Error('not available')
      return r.amountCents
    }
    expect(from2033B.filter((b) => b !== '247').map((b) => one(b))).toEqual([10_000, -10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, -10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000])
    expect([one('316', true), one('247', true), one('247')]).toEqual([0, -10_000, 0])
    expect(() => form2033DSocialGrossIncome({ millesime: 2026, companyManagerOrPartner: false, boxes: { '310': 100 } as never })).toThrow()
  })
})
