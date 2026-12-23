import { describe, expect, it } from 'vitest'
import { participationKind } from '../../src/api/societes/comptes.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  accountingRecordsRetention,
  accountsConfidentiality,
  accountsFiling,
  control,
  distributableProfit,
  distributionLimit,
  dividendPaymentDeadline,
  equityBelowHalfCapital,
  isSubsidiary,
  COMPANY_LEGAL_FORMS,
  legalReserve,
  legalReserveRequired,
  minimumShareCapital,
  managementReport,
  PAYMENT_SECTORS,
  sectorPaymentDueDate,
  simplifiedAccounting,
  stakeTaken,
  sustainabilityInformation,
  taxRecordsRetention,
} from '../../src/api/societes/comptes.js'

const TWO_POW_31 = 2 ** 31

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const eur = (n: number) => Math.round(n * 100)

describe('accountingRecordsRetention (C. com. L123-22)', () => {
  it('keeps ten years from the day given', () => {
    const r = applied(accountingRecordsRetention({ asOf: '2025-12-31' }))
    expect(r.years).toBe(10)
    expect(r.keepUntil).toBe('2035-12-31')
    expect(r.version).toBe('Ccoml12322_2003_01_04')
    expect(r.sources[0]?.url).toContain('LEGIARTI000006219327')
  })

  it('brings 29 February to 28 February ten years later', () => {
    expect(applied(accountingRecordsRetention({ asOf: '2024-02-29' })).keepUntil).toBe('2034-02-28')
  })

  it('has no rule before 2003-01-04', () => {
    expect(accountingRecordsRetention({ asOf: '2003-01-03' })).toEqual({ applicable: false, asOf: '2003-01-03' })
  })

  it('refuses a day that does not exist', () => {
    expect(() => accountingRecordsRetention({ asOf: '2025-02-30' })).toThrow(RangeError)
  })
})

describe('simplifiedAccounting (C. com. L123-25)', () => {
  it('lets a sole trader under the simplified regime draw up no annex', () => {
    const r = applied(simplifiedAccounting({ asOf: '2025-12-31', naturalPerson: true, merchant: true, simplifiedTaxRegime: true }))
    expect(r).toMatchObject({ noAnnexAllowed: true, abridgedAnnexAllowed: false, receivablesAndPayablesAtClosingAllowed: true })
  })

  it('gives a company the abridged annex, and closing-only receivables unless a consolidating company controls it', () => {
    const free = applied(simplifiedAccounting({ asOf: '2025-12-31', naturalPerson: false, merchant: true, simplifiedTaxRegime: true }))
    expect(free).toMatchObject({ noAnnexAllowed: false, abridgedAnnexAllowed: true, receivablesAndPayablesAtClosingAllowed: true })
    const controlled = applied(
      simplifiedAccounting({ asOf: '2025-12-31', naturalPerson: false, merchant: true, simplifiedTaxRegime: true, controlledByConsolidatingCompany: true }),
    )
    expect(controlled).toMatchObject({ abridgedAnnexAllowed: true, receivablesAndPayablesAtClosingAllowed: false })
  })

  it('gives nothing under the normal regime', () => {
    const r = applied(simplifiedAccounting({ asOf: '2025-12-31', naturalPerson: false, merchant: true, simplifiedTaxRegime: false }))
    expect(r).toMatchObject({ noAnnexAllowed: false, abridgedAnnexAllowed: false, receivablesAndPayablesAtClosingAllowed: false })
  })
})

describe('equityBelowHalfCapital (C. com. L223-42, L225-248)', () => {
  const base = { equityCents: eur(4_000), shareCapitalCents: eur(10_000), lossesNotedYearEnd: '2026-12-31' }

  it('compares twice the equity with the capital', () => {
    const half = applied(equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SARL', ...base, equityCents: eur(5_000) }))
    expect(half.belowHalf).toBe(false)
    // Odd capital in cents: half of 10 000,01 € is 5 000,005 €, above 5 000,00 €.
    const odd = applied(equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SARL', ...base, equityCents: eur(5_000), shareCapitalCents: 1_000_001 }))
    expect(odd.belowHalf).toBe(true)
  })

  it('gives the four months and the two fiscal years as values', () => {
    for (const form of ['SARL', 'SA', 'SAS'] as const) {
      expect(applied(equityBelowHalfCapital({ asOf: '2026-12-13', form, ...base }))).toMatchObject({ monthsToDecide: 4, fiscalYearsToRestore: 2 })
    }
    expect(applied(equityBelowHalfCapital({ asOf: '2003-08-05', form: 'SARL', ...base, lossesNotedYearEnd: '2003-12-31' }))).toMatchObject({ monthsToDecide: 4, fiscalYearsToRestore: 2 })
    expect(equityBelowHalfCapital({ asOf: '2003-08-04', form: 'SARL', ...base, lossesNotedYearEnd: '2003-12-31' }).applicable).toBe(false)
  })

  it('gives four months after the approval, day to day, and the close of the second following year', () => {
    const r = applied(equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SARL', ...base }))
    expect(r.applies).toBe(true)
    // Kledg's addMonthsEom gives 2026-10-31 here (30 June is a month end).
    expect(r.decisionDeadline).toBe('2026-10-30')
    expect(r.restoreBy).toBe('2028-12-31')
    expect(r.version).toBe('Ccoml22342_2023_03_11')
    expect(r.capitalReduction).toBeNull()
  })

  it('keeps month ends for the closing days', () => {
    const r = applied(equityBelowHalfCapital({ asOf: '2025-10-31', form: 'SA', ...base, lossesNotedYearEnd: '2026-02-28' }))
    expect(r.decisionDeadline).toBe('2026-02-28')
    expect(r.restoreBy).toBe('2028-02-29')
  })

  it('does not apply in sauvegarde or redressement', () => {
    const r = applied(equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SA', ...base, inSafeguardOrReceivership: true }))
    expect(r.belowHalf).toBe(true)
    expect(r.applies).toBe(false)
  })

  it('gives the capital threshold of 2023: 1 % of the balance sheet total, or the minimum capital of an SA', () => {
    const sarl = applied(
      equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SARL', equityCents: -3_000_000_000, shareCapitalCents: 5_000_000_000, lossesNotedYearEnd: '2026-12-31', totalAssetsCents: 6_000_000_000 }),
    )
    expect(5_000_000_000).toBeGreaterThan(TWO_POW_31)
    expect(sarl.capitalReduction).toEqual({ thresholdCents: 60_000_000, capitalAboveThreshold: true, reduceBy: '2030-12-31' })
    expect(sarl.sources.map((s) => s.url).join(' ')).toContain('LEGIARTI000047883222')
    const sa = applied(
      equityBelowHalfCapital({ asOf: '2026-06-30', form: 'SA', equityCents: 0, shareCapitalCents: eur(37_000), lossesNotedYearEnd: '2026-12-31', totalAssetsCents: eur(1_000_000), minimumCapitalCents: eur(37_000) }),
    )
    expect(sa.capitalReduction).toEqual({ thresholdCents: eur(37_000), capitalAboveThreshold: false, reduceBy: '2030-12-31' })
  })

  it('has no capital threshold under the version before 2023-03-11', () => {
    const r = applied(equityBelowHalfCapital({ asOf: '2023-03-10', form: 'SARL', ...base, lossesNotedYearEnd: '2023-12-31', totalAssetsCents: eur(100_000) }))
    expect(r.version).toBe('Ccoml22342_2003_08_05')
    expect(r.capitalReduction).toBeNull()
    const sa = applied(equityBelowHalfCapital({ asOf: '2023-03-11', form: 'SA', ...base, lossesNotedYearEnd: '2023-12-31', totalAssetsCents: eur(100_000) }))
    expect(sa.version).toBe('Ccoml225248_2023_03_11')
    // No minimum capital given: 37 000 € for an SA (L224-2), above 1 % of the balance sheet total.
    expect(sa.capitalReduction?.thresholdCents).toBe(eur(37_000))
    expect(applied(equityBelowHalfCapital({ asOf: '2023-03-11', form: 'SA', ...base, lossesNotedYearEnd: '2023-12-31', totalAssetsCents: eur(100_000), minimumCapitalCents: 0 })).capitalReduction?.thresholdCents).toBe(eur(1_000))
  })
})

describe('managementReport (C. com. L232-1)', () => {
  const plain = { excludedEntity: false, holdsSecurities: false }

  it('exempts micro and small companies, not holdings nor the entities of L123-16-2', () => {
    expect(applied(managementReport({ asOf: '2026-03-31', category: 'micro', ...plain })).exempt).toBe(true)
    expect(applied(managementReport({ asOf: '2026-03-31', category: 'small', ...plain })).exempt).toBe(true)
    expect(applied(managementReport({ asOf: '2026-03-31', category: 'medium', ...plain })).exempt).toBe(false)
    expect(applied(managementReport({ asOf: '2026-03-31', category: 'small', excludedEntity: false, holdsSecurities: true })).exempt).toBe(false)
    expect(applied(managementReport({ asOf: '2026-03-31', category: 'micro', excludedEntity: true, holdsSecurities: false })).exempt).toBe(false)
  })

  it('follows the letter of the version of 1 January 2025, which names small companies only', () => {
    const r = applied(managementReport({ asOf: '2025-05-02', category: 'micro', ...plain }))
    expect(r.version).toBe('Ccoml2321_2025_01_01')
    expect(r.exempt).toBe(false)
    expect(applied(managementReport({ asOf: '2025-05-02', category: 'small', ...plain })).exempt).toBe(true)
    expect(applied(managementReport({ asOf: '2025-05-03', category: 'micro', ...plain })).exempt).toBe(true)
    expect(applied(managementReport({ asOf: '2024-12-31', category: 'micro', ...plain })).exempt).toBe(true)
  })

  it('asks every version for post-closing events, R&D and branches', () => {
    for (const asOf of ['2018-08-12', '2026-12-13', '2027-01-01']) {
      expect(applied(managementReport({ asOf, category: 'medium', ...plain })).items).toMatchObject({ postClosingEvents: true, researchAndDevelopment: true, branches: true })
    }
    expect(managementReport({ asOf: '2018-08-11', category: 'medium', ...plain }).applicable).toBe(false)
  })

  it('adds the items of 2025, then mécénat from 2027-01-01', () => {
    const y2024 = applied(managementReport({ asOf: '2024-12-31', category: 'large', ...plain }))
    expect(y2024.items).toEqual({ situationAndOutlook: true, postClosingEvents: true, researchAndDevelopment: true, branches: true, debtAnalysis: false, keyIndicators: false, risks: false, patronage: false, financialInstruments: false, intangibleResources: false })
    const y2026 = applied(managementReport({ asOf: '2026-12-31', category: 'large', ...plain }))
    expect(y2026.items).toEqual({ situationAndOutlook: true, postClosingEvents: true, researchAndDevelopment: true, branches: true, debtAnalysis: true, keyIndicators: true, risks: true, patronage: false, financialInstruments: true, intangibleResources: true })
    const y2027 = applied(managementReport({ asOf: '2027-01-01', category: 'medium', ...plain }))
    expect(y2027.version).toBe('Ccoml2321_2027_01_01')
    expect(y2027.items.patronage).toBe(true)
    expect(y2027.items.intangibleResources).toBe(false)
    expect(y2027.sources[0]?.url).toContain('LEGIARTI000054140365')
  })

  it('has no rule before 2018-08-12', () => {
    expect(managementReport({ asOf: '2018-08-11', category: 'small', ...plain }).applicable).toBe(false)
  })
})

describe('sustainabilityInformation (C. com. L232-6-3)', () => {
  it('asks large companies only, unless covered by a consolidated report', () => {
    expect(applied(sustainabilityInformation({ asOf: '2026-03-31', category: 'large' })).required).toBe(true)
    expect(applied(sustainabilityInformation({ asOf: '2026-03-31', category: 'medium' })).required).toBe(false)
    expect(applied(sustainabilityInformation({ asOf: '2026-03-31', category: 'large', includedInParentReporting: true })).required).toBe(false)
    expect(applied(sustainabilityInformation({ asOf: '2026-03-31', category: 'large', subjectToConsolidatedReporting: true })).required).toBe(false)
  })

  it('starts on 2025-01-01', () => {
    expect(sustainabilityInformation({ asOf: '2024-12-31', category: 'large' }).applicable).toBe(false)
    expect(applied(sustainabilityInformation({ asOf: '2025-01-01', category: 'large' })).version).toBe('Ccoml23263_2025_01_01')
  })
})

describe('legalReserve (C. com. L232-10)', () => {
  const input = { asOf: '2026-06-30', subject: true, profitCents: eur(40_000), priorLossesCents: eur(10_000), legalReserveCents: eur(2_000), shareCapitalCents: eur(100_000) }

  it('takes one twentieth of the profit less prior losses', () => {
    const r = applied(legalReserve(input))
    expect(r).toMatchObject({ baseCents: eur(30_000), twentiethCents: eur(1_500), missingToTenthCents: eur(8_000), mandatory: true, minimumAllocationCents: eur(1_500) })
    expect(r.version).toBe('Ccoml23210_2025_10_01')
  })

  it('stops at one tenth of the capital', () => {
    expect(applied(legalReserve({ ...input, legalReserveCents: eur(9_800) })).minimumAllocationCents).toBe(eur(200))
    const full = applied(legalReserve({ ...input, legalReserveCents: eur(10_000) }))
    expect(full.mandatory).toBe(false)
    expect(full.minimumAllocationCents).toBe(0)
  })

  it('rounds the twentieth and the tenth up to the cent', () => {
    const r = applied(legalReserve({ ...input, profitCents: 10_001, priorLossesCents: 0, legalReserveCents: 10_000, shareCapitalCents: 100_001 }))
    expect(r.twentiethCents).toBe(501)
    // Kledg's Math.round(capital / 10) gives a tenth of 10 000 cents here, already reached: no allocation.
    expect(r.missingToTenthCents).toBe(1)
    expect(r.minimumAllocationCents).toBe(1)
  })

  it('asks nothing of a loss, of a profit absorbed by prior losses, or of a company outside the rule', () => {
    expect(applied(legalReserve({ ...input, profitCents: eur(-5_000) })).minimumAllocationCents).toBe(0)
    expect(applied(legalReserve({ ...input, profitCents: eur(5_000), priorLossesCents: eur(8_000) })).mandatory).toBe(false)
    expect(applied(legalReserve({ ...input, subject: false })).minimumAllocationCents).toBe(0)
  })

  it('computes above 2^31 cents', () => {
    const r = applied(legalReserve({ ...input, profitCents: eur(600_000_000), priorLossesCents: 0, legalReserveCents: eur(150_000_000), shareCapitalCents: eur(2_000_000_000) }))
    expect(r.twentiethCents).toBe(eur(30_000_000))
    expect(r.twentiethCents).toBeGreaterThan(TWO_POW_31)
    expect(r.missingToTenthCents).toBe(eur(50_000_000))
    expect(r.minimumAllocationCents).toBe(eur(30_000_000))
  })

  it('reads the version before 2025-10-01 the same way', () => {
    const r = applied(legalReserve({ ...input, asOf: '2025-09-30' }))
    expect(r.version).toBe('Ccoml23210_2000_09_21')
    expect(r.minimumAllocationCents).toBe(eur(1_500))
  })
})

describe('distributableProfit and distributionLimit (C. com. L232-11)', () => {
  it('is the profit less prior losses and reserve allocations, plus retained earnings', () => {
    const r = applied(distributableProfit({ asOf: '2026-06-30', profitCents: eur(40_000), priorLossesCents: eur(10_000), reserveAllocationsCents: eur(1_500), retainedEarningsCents: eur(3_000) }))
    expect(r.distributableCents).toBe(eur(31_500))
  })

  it('is never negative, and a loss can be covered by retained earnings', () => {
    expect(applied(distributableProfit({ asOf: '2026-06-30', profitCents: eur(5_000), priorLossesCents: eur(20_000), reserveAllocationsCents: 0, retainedEarningsCents: 0 })).distributableCents).toBe(0)
    expect(applied(distributableProfit({ asOf: '2026-06-30', profitCents: eur(-5_000), priorLossesCents: 0, reserveAllocationsCents: 0, retainedEarningsCents: eur(8_000) })).distributableCents).toBe(eur(3_000))
  })

  it('computes above 2^31 cents', () => {
    const r = applied(distributableProfit({ asOf: '2026-06-30', profitCents: eur(600_000_000), priorLossesCents: 0, reserveAllocationsCents: eur(30_000_000), retainedEarningsCents: 4_500_000_055 }))
    expect(r.distributableCents).toBe(61_500_000_055)
    expect(r.distributableCents).toBeGreaterThan(TWO_POW_31)
  })

  it('forbids a distribution that brings the equity below the capital plus non-distributable reserves', () => {
    const input = { asOf: '2026-06-30', equityCents: eur(150_000), shareCapitalCents: eur(100_000), nonDistributableReservesCents: eur(10_000) }
    const ok = applied(distributionLimit({ ...input, distributionCents: eur(40_000) }))
    expect(ok).toMatchObject({ equityFloorCents: eur(110_000), maxDistributionCents: eur(40_000), allowed: true })
    expect(applied(distributionLimit({ ...input, distributionCents: eur(40_000) + 1 })).allowed).toBe(false)
    const already = applied(distributionLimit({ ...input, equityCents: eur(80_000), distributionCents: eur(1_000) }))
    expect(already).toMatchObject({ maxDistributionCents: 0, allowed: false })
  })
})

describe('dividendPaymentDeadline (C. com. L232-13)', () => {
  it('is nine months after the closing, a month end staying a month end', () => {
    expect(applied(dividendPaymentDeadline({ asOf: '2025-12-31' })).deadline).toBe('2026-09-30')
    expect(applied(dividendPaymentDeadline({ asOf: '2026-06-30' })).deadline).toBe('2027-03-31')
    expect(applied(dividendPaymentDeadline({ asOf: '2027-05-31' })).deadline).toBe('2028-02-29')
    expect(applied(dividendPaymentDeadline({ asOf: '2024-02-29' })).deadline).toBe('2024-11-30')
    expect(applied(dividendPaymentDeadline({ asOf: '2026-08-31' })).deadline).toBe('2027-05-31')
    expect(applied(dividendPaymentDeadline({ asOf: '2026-03-15' })).deadline).toBe('2026-12-15')
  })
})

describe('accountsFiling (C. com. L232-21, L232-22, L232-23)', () => {
  it('gives one month after the approval, two months online', () => {
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SARL', online: false })).deadline).toBe('2026-07-15')
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SARL', online: true })).deadline).toBe('2026-08-15')
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SA', online: true })).deadline).toBe('2026-08-15')
  })

  it('gives the delay in months as a value: 1, or 2 online', () => {
    for (const form of ['SNC', 'SARL', 'SA'] as const) {
      expect(applied(accountsFiling({ asOf: '2026-12-13', form, online: false })).monthsAfterApproval).toBe(1)
      expect(applied(accountsFiling({ asOf: '2026-12-13', form, online: true })).monthsAfterApproval).toBe(2)
      expect(applied(accountsFiling({ asOf: '2012-03-24', form, online: true })).monthsAfterApproval).toBe(2)
      expect(accountsFiling({ asOf: '2012-03-23', form, online: true }).applicable).toBe(false)
    }
  })

  it('counts day to day at month ends', () => {
    // Kledg's addMonthsEom gives 2026-07-31 and 2026-08-31 for an approval on 30 June.
    expect(applied(accountsFiling({ asOf: '2026-06-30', form: 'SARL', online: false })).deadline).toBe('2026-07-30')
    expect(applied(accountsFiling({ asOf: '2026-06-30', form: 'SA', online: true })).deadline).toBe('2026-08-30')
    expect(applied(accountsFiling({ asOf: '2025-01-31', form: 'SARL', online: false })).deadline).toBe('2025-02-28')
    expect(applied(accountsFiling({ asOf: '2027-12-31', form: 'SARL', online: true })).deadline).toBe('2028-02-29')
  })

  it('asks an SNC to file only when its partners are limited companies', () => {
    const personal = applied(accountsFiling({ asOf: '2026-06-15', form: 'SNC', online: true }))
    expect(personal.required).toBe(false)
    const limited = applied(accountsFiling({ asOf: '2026-06-15', form: 'SNC', online: true, partnersAllLimitedCompanies: true }))
    expect(limited).toMatchObject({ required: true, deadline: '2026-08-15', managementReportFiled: false })
    expect(limited.sources[0]?.url).toContain('LEGIARTI000048535225')
  })

  it('files the management report of a listed company, and since 2025 of one subject to sustainability reporting', () => {
    const plain = applied(accountsFiling({ asOf: '2026-06-15', form: 'SA', online: true }))
    expect(plain.managementReportFiled).toBe(false)
    expect(plain.version).toBe('Ccoml23223_2025_05_03')
    expect(plain.sources[0]?.url).toContain('LEGIARTI000051559583')
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SA', online: true, listed: true })).managementReportFiled).toBe(true)
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SA', online: true, subjectToSustainabilityReporting: true })).managementReportFiled).toBe(true)
    const before = applied(accountsFiling({ asOf: '2024-12-31', form: 'SA', online: true, subjectToSustainabilityReporting: true }))
    expect(before.version).toBe('Ccoml23223_2019_10_23')
    expect(before.managementReportFiled).toBe(false)
    expect(applied(accountsFiling({ asOf: '2026-06-15', form: 'SARL', online: true, listed: true })).managementReportFiled).toBe(false)
  })

  it('names each version of L232-23', () => {
    expect(applied(accountsFiling({ asOf: '2019-08-31', form: 'SA', online: false })).version).toBe('Ccoml23223_2017_07_09')
    expect(applied(accountsFiling({ asOf: '2019-09-01', form: 'SA', online: false })).version).toBe('Ccoml23223_2019_09_01')
    expect(applied(accountsFiling({ asOf: '2019-10-23', form: 'SA', online: false })).version).toBe('Ccoml23223_2019_10_23')
    expect(applied(accountsFiling({ asOf: '2025-01-01', form: 'SA', online: false })).version).toBe('Ccoml23223_2025_01_01')
    expect(applied(accountsFiling({ asOf: '2024-12-31', form: 'SARL', online: false })).version).toBe('Ccoml23222_2012_03_24')
    expect(applied(accountsFiling({ asOf: '2025-01-01', form: 'SARL', online: false })).version).toBe('Ccoml23222_2025_01_01')
  })
})

describe('accountsConfidentiality (C. com. L232-25)', () => {
  const plain = { asOf: '2026-07-15', excludedEntity: false, holdsSecurities: false, groupMember: false }

  it('opens each option to its category and the smaller ones', () => {
    expect(applied(accountsConfidentiality({ ...plain, category: 'micro' }))).toMatchObject({ annualAccounts: true, incomeStatement: true, simplifiedPresentation: true })
    expect(applied(accountsConfidentiality({ ...plain, category: 'small' }))).toMatchObject({ annualAccounts: false, incomeStatement: true, simplifiedPresentation: true })
    expect(applied(accountsConfidentiality({ ...plain, category: 'medium' }))).toMatchObject({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: true })
    expect(applied(accountsConfidentiality({ ...plain, category: 'large' }))).toMatchObject({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: false })
  })

  it('excludes holdings from the micro option and group members from the two others', () => {
    // Kledg reserves the income statement option to the category "small": this micro holding gets none there.
    expect(applied(accountsConfidentiality({ ...plain, category: 'micro', holdsSecurities: true }))).toMatchObject({ annualAccounts: false, incomeStatement: true })
    expect(applied(accountsConfidentiality({ ...plain, category: 'small', groupMember: true }))).toMatchObject({ incomeStatement: false, simplifiedPresentation: false })
    expect(applied(accountsConfidentiality({ ...plain, category: 'micro', groupMember: true })).annualAccounts).toBe(true)
    expect(applied(accountsConfidentiality({ ...plain, category: 'micro', excludedEntity: true }))).toMatchObject({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: false })
  })

  it('has the medium option from 2019-05-24 only', () => {
    const before = applied(accountsConfidentiality({ ...plain, asOf: '2019-05-23', category: 'medium' }))
    expect(before.version).toBe('Ccoml23225_2015_08_08')
    expect(before.simplifiedPresentation).toBe(false)
    expect(applied(accountsConfidentiality({ ...plain, asOf: '2019-05-24', category: 'medium' })).simplifiedPresentation).toBe(true)
  })
})

describe('isSubsidiary (C. com. L233-1)', () => {
  it('needs more than half of the capital', () => {
    expect(applied(isSubsidiary({ asOf: '2026-12-31', capitalBasisPoints: 5000 })).subsidiary).toBe(false)
    expect(applied(isSubsidiary({ asOf: '2026-12-31', capitalBasisPoints: 5001 })).subsidiary).toBe(true)
    expect(applied(isSubsidiary({ asOf: '2026-12-31', capitalBasisPoints: 1000 })).subsidiary).toBe(false)
  })

  it('refuses a share above 100 %', () => {
    expect(() => isSubsidiary({ asOf: '2026-12-31', capitalBasisPoints: 10_001 })).toThrow(RangeError)
  })
})

describe('stakeTaken (C. com. L233-6)', () => {
  const base = { asOf: '2026-12-31', seatInFrance: true }

  it('mentions a stake that crosses one of the five thresholds', () => {
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 0, closingBasisPoints: 500 }))).toMatchObject({ thresholdExceeded: 'none', mentionRequired: false })
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 0, closingBasisPoints: 501 }))).toMatchObject({ thresholdExceeded: 'twentieth', mentionRequired: true })
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 600, closingBasisPoints: 1001 }))).toMatchObject({ thresholdExceeded: 'tenth', thresholdCrossed: true })
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 2500, closingBasisPoints: 3333 }))).toMatchObject({ thresholdExceeded: 'fifth', thresholdCrossed: false, mentionRequired: false })
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 2500, closingBasisPoints: 3334 }))).toMatchObject({ thresholdExceeded: 'third', mentionRequired: true })
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 3400, closingBasisPoints: 5001 }))).toMatchObject({ thresholdExceeded: 'half', mentionRequired: true })
  })

  it('mentions a control taken, and nothing for a company seated abroad', () => {
    expect(applied(stakeTaken({ ...base, openingBasisPoints: 4000, closingBasisPoints: 4000, controlTaken: true })).mentionRequired).toBe(true)
    expect(applied(stakeTaken({ asOf: '2026-12-31', seatInFrance: false, openingBasisPoints: 0, closingBasisPoints: 6000, controlTaken: true })).mentionRequired).toBe(false)
  })
})

describe('control (C. com. L233-16)', () => {
  const none = { asOf: '2026-12-31', heldTwoSuccessiveYears: false }

  it('is exclusive with the majority of the voting rights', () => {
    expect(applied(control({ ...none, votingRightsBasisPoints: 5001, largestOtherHolderBasisPoints: 4999 }))).toMatchObject({
      majorityOfVotingRights: true,
      exclusiveControl: true,
      consolidatedAccountsInPrinciple: true,
    })
    expect(applied(control({ ...none, votingRightsBasisPoints: 5000, largestOtherHolderBasisPoints: 5000 })).exclusiveControl).toBe(false)
  })

  it('presumes the appointment above 40 % for two years with no larger holder', () => {
    const two = { asOf: '2026-12-31', heldTwoSuccessiveYears: true }
    expect(applied(control({ ...two, votingRightsBasisPoints: 4500, largestOtherHolderBasisPoints: 3000 }))).toMatchObject({ presumedAppointment: true, exclusiveControl: true })
    expect(applied(control({ ...two, votingRightsBasisPoints: 4000, largestOtherHolderBasisPoints: 1000 })).presumedAppointment).toBe(false)
    expect(applied(control({ ...two, votingRightsBasisPoints: 4500, largestOtherHolderBasisPoints: 4600 })).presumedAppointment).toBe(false)
    expect(applied(control({ ...none, votingRightsBasisPoints: 4500, largestOtherHolderBasisPoints: 3000 })).presumedAppointment).toBe(false)
  })

  it('takes the judgment calls as inputs', () => {
    expect(applied(control({ ...none, votingRightsBasisPoints: 2000, largestOtherHolderBasisPoints: 3000, dominantInfluence: true })).exclusiveControl).toBe(true)
    expect(applied(control({ ...none, votingRightsBasisPoints: 2000, largestOtherHolderBasisPoints: 3000, appointedMajorityOfBoard: true })).exclusiveControl).toBe(true)
    const joint = applied(control({ ...none, votingRightsBasisPoints: 5000, largestOtherHolderBasisPoints: 5000, jointControl: true }))
    expect(joint).toMatchObject({ exclusiveControl: false, consolidatedAccountsInPrinciple: true })
  })
})

describe('sectorPaymentDueDate (C. com. L441-11)', () => {
  it('has no rule before 2019-04-26', () => {
    expect(sectorPaymentDueDate({ asOf: '2019-04-25', sector: 'transport' }).applicable).toBe(false)
  })

  it('counts thirty days for transport and perishable food, twenty for livestock', () => {
    expect(applied(sectorPaymentDueDate({ asOf: '2026-01-15', sector: 'transport' })).maxDueDate).toBe('2026-02-14')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-03-26', sector: 'perishableFood', deliveryDate: '2026-03-25' })).maxDueDate).toBe('2026-04-24')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-01-20', sector: 'livestockAndFreshMeat' })).maxDueDate).toBe('2026-02-09')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-01-12', sector: 'spirits', deliveryDate: '2026-01-10' })).maxDueDate).toBe('2026-03-02')
  })

  it('counts from the end of the ten-day period of the delivery for a periodic food invoice', () => {
    expect(applied(sectorPaymentDueDate({ asOf: '2024-02-29', sector: 'perishableFood', deliveryDate: '2024-02-25', periodic: true })).maxDueDate).toBe('2024-03-30')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-05-10', sector: 'perishableFood', deliveryDate: '2026-05-05', periodic: true })).maxDueDate).toBe('2026-06-09')
    // Version of 2019: always from the end of the ten-day period.
    const y2019 = applied(sectorPaymentDueDate({ asOf: '2019-05-16', sector: 'perishableFood', deliveryDate: '2019-05-15' }))
    expect(y2019.version).toBe('Ccoml44111_2019_04_26')
    expect(y2019.maxDueDate).toBe('2019-06-19')
  })

  it('needs an express agreement for the long sector terms, 60 days otherwise', () => {
    const agreed = applied(sectorPaymentDueDate({ asOf: '2026-01-10', sector: 'farmEquipment', expresslyAgreed: true }))
    expect(agreed).toMatchObject({ sectorNamed: true, expressAgreementRequired: true, maxDueDate: '2026-05-21' })
    expect(applied(sectorPaymentDueDate({ asOf: '2026-01-10', sector: 'farmEquipment' })).maxDueDate).toBe('2026-03-11')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-01-31', sector: 'watchesAndJewellery', expresslyAgreed: true })).maxDueDate).toBe('2026-04-15')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-09-30', sector: 'toys', expresslyAgreed: true })).maxDueDate).toBe('2027-01-03')
    expect(applied(sectorPaymentDueDate({ asOf: '2026-10-01', sector: 'toys', expresslyAgreed: true })).maxDueDate).toBe('2026-12-15')
  })

  it('falls back to the general rule for a sector the version does not name', () => {
    const wine = applied(sectorPaymentDueDate({ asOf: '2026-01-10', sector: 'grapesMustAndWine' }))
    expect(wine).toMatchObject({ sectorNamed: false, maxDueDate: '2026-03-17' })
    expect(applied(sectorPaymentDueDate({ asOf: '2019-05-10', sector: 'grapesMustAndWine' })).sectorNamed).toBe(true)
    expect(applied(sectorPaymentDueDate({ asOf: '2019-05-10', sector: 'nonPerishableFarmProducts' })).sectorNamed).toBe(false)
  })

  it('answers for every sector under the version of 2027', () => {
    for (const sector of PAYMENT_SECTORS) {
      const r = applied(sectorPaymentDueDate({ asOf: '2027-01-15', sector, expresslyAgreed: true }))
      expect(r.version).toBe('Ccoml44111_2027_01_01')
      expect(r.maxDueDate >= '2027-02-04').toBe(true)
      expect(r.sources[0]?.url).toContain('LEGIARTI000053151438')
    }
  })
})

describe('taxRecordsRetention (LPF L102 B)', () => {
  it('keeps six years until 2026, ten years from 2027', () => {
    const y2026 = applied(taxRecordsRetention({ asOf: '2026-12-31' }))
    expect(y2026).toMatchObject({ years: 6, keepUntil: '2032-12-31', electronicFormUntil: '2032-12-31', registersKeepUntil: '2036-12-31' })
    expect(y2026.version).toBe('Lpfl102b2023_01_01')
    const y2027 = applied(taxRecordsRetention({ asOf: '2027-01-01' }))
    expect(y2027).toMatchObject({ years: 10, keepUntil: '2037-01-01', electronicFormUntil: '2037-01-01', registersKeepUntil: '2037-12-31' })
    expect(y2027.sources[0]?.url).toContain('LEGIARTI000054566874')
  })

  it('kept the electronic form three years only before 2023', () => {
    const r = applied(taxRecordsRetention({ asOf: '2019-05-15' }))
    expect(r).toMatchObject({ years: 6, keepUntil: '2025-05-15', electronicFormUntil: '2022-12-31' })
    expect(applied(taxRecordsRetention({ asOf: '2022-12-31' })).electronicFormUntil).toBe('2025-12-31')
    expect(applied(taxRecordsRetention({ asOf: '2023-01-01' })).electronicFormUntil).toBe('2029-01-01')
  })

  it('has no rule before 2017-03-31', () => {
    expect(taxRecordsRetention({ asOf: '2017-03-30' }).applicable).toBe(false)
  })
})

describe('legalReserveRequired (C. com. L232-10)', () => {
  it('names the SARL and the sociétés par actions, with their one-person and liberal forms', () => {
    const required = COMPANY_LEGAL_FORMS.filter((legalForm) => applied(legalReserveRequired({ asOf: '2026-06-30', legalForm })).required)
    expect(required).toEqual(['SARL', 'EURL', 'SELARL', 'SA', 'SAS', 'SASU', 'SELAS', 'SCA'])
  })

  it('cites the version of the day and has no rule before 2000-09-21', () => {
    expect(applied(legalReserveRequired({ asOf: '2014-01-01', legalForm: 'SARL' })).sources[0].url).toContain('LEGIARTI000006229005')
    expect(applied(legalReserveRequired({ asOf: '2025-10-01', legalForm: 'SARL' })).sources[0].url).toContain('LEGIARTI000051322888')
    expect(legalReserveRequired({ asOf: '2000-09-20', legalForm: 'SA' })).toEqual({ applicable: false, asOf: '2000-09-20' })
  })

  it('lets legalReserve decide from the legal form', () => {
    const base = { asOf: '2026-06-30', profitCents: 4_000_000_000, priorLossesCents: 0, legalReserveCents: 0, shareCapitalCents: 10_000_000_000 }
    expect(applied(legalReserve({ ...base, legalForm: 'SASU' })).minimumAllocationCents).toBe(200_000_000)
    expect(applied(legalReserve({ ...base, legalForm: 'SCI' })).minimumAllocationCents).toBe(0)
    expect(applied(legalReserve({ ...base, legalForm: 'SNC' })).mandatory).toBe(false)
    expect(() => legalReserve({ ...base })).toThrow(TypeError)
    expect(() => legalReserve({ ...base, legalForm: 'SA', subject: true })).toThrow(TypeError)
  })
})

describe('minimumShareCapital (C. com. L224-2, L227-1)', () => {
  it('is 37 000 € for an SA or an SCA, 300 € for a société de rédacteurs de presse', () => {
    expect(applied(minimumShareCapital({ asOf: '2026-06-30', form: 'SA', shareCapitalCents: 3_700_000 }))).toMatchObject({ minimumCents: 3_700_000, sufficient: true })
    expect(applied(minimumShareCapital({ asOf: '2014-01-01', form: 'SCA', shareCapitalCents: 3_699_999 }))).toMatchObject({ minimumCents: 3_700_000, sufficient: false })
    expect(applied(minimumShareCapital({ asOf: '2026-06-30', form: 'SA', shareCapitalCents: 30_000, pressEditorsCompany: true }))).toMatchObject({ minimumCents: 30_000, sufficient: true })
    expect(minimumShareCapital({ asOf: '2009-03-31', form: 'SA', shareCapitalCents: 3_700_000 })).toEqual({ applicable: false, asOf: '2009-03-31' })
  })

  it('is none for an SAS, which L227-1 exempts from L224-2', () => {
    const r = applied(minimumShareCapital({ asOf: '2026-06-30', form: 'SASU', shareCapitalCents: 100 }))
    expect(r).toMatchObject({ minimumCents: 0, sufficient: true, version: 'Ccoml2271_2025_01_01' })
    expect(applied(minimumShareCapital({ asOf: '2014-06-30', form: 'SAS', shareCapitalCents: 100 })).sources[0].url).toContain('LEGIARTI000019291777')
  })

  it('checks capitals above 2^31 cents', () => {
    expect(applied(minimumShareCapital({ asOf: '2026-06-30', form: 'SA', shareCapitalCents: 5_000_000_000 })).sufficient).toBe(true)
  })
})

describe('equityBelowHalfCapital for an SAS (C. com. L225-248 by L227-1)', () => {
  it('applies L225-248 with no minimum capital, citing L227-1', () => {
    const input = { asOf: '2026-06-30', equityCents: 0, shareCapitalCents: 100_000, lossesNotedYearEnd: '2026-12-31', totalAssetsCents: 1_000_000_000 }
    const sas = applied(equityBelowHalfCapital({ ...input, form: 'SAS' }))
    expect(sas.belowHalf).toBe(true)
    expect(sas.capitalReduction?.thresholdCents).toBe(10_000_000)
    expect(sas.sources.map((s) => s.url.slice(-20))).toContain('LEGIARTI000048535177')
    // An SA: the threshold cannot fall below 37 000 € (L224-2), read without the caller giving it.
    const sa = applied(equityBelowHalfCapital({ ...input, form: 'SA', totalAssetsCents: 100_000_000 }))
    expect(sa.capitalReduction?.thresholdCents).toBe(3_700_000)
    expect(sa.sources.map((s) => s.url.slice(-20))).toContain('LEGIARTI000020148425')
  })
})

describe('accountsFiling before 2017 (C. com. L232-23)', () => {
  it('holds the versions of 2012 and 2016', () => {
    const r = applied(accountsFiling({ asOf: '2014-06-30', form: 'SA', online: true }))
    expect(r).toMatchObject({ required: true, deadline: '2014-08-30', managementReportFiled: false, version: 'Ccoml23223_2012_03_24' })
    expect(applied(accountsFiling({ asOf: '2016-12-11', form: 'SA', online: false, listed: true }))).toMatchObject({ deadline: '2017-01-11', managementReportFiled: true, version: 'Ccoml23223_2016_12_11' })
    expect(accountsFiling({ asOf: '2012-03-23', form: 'SA', online: false })).toEqual({ applicable: false, asOf: '2012-03-23' })
  })
})

describe('participationKind (C. com. L233-1 and L233-2)', () => {
  const kind = (bp: number, asOf = '2026-12-31') => applied(participationKind({ asOf, capitalBasisPoints: bp })).kind

  it('a subsidiary above half, a participation from 10 % to 50 %, both included', () => {
    expect(kind(999)).toBe('none')
    expect(kind(1000)).toBe('participation')
    expect(kind(5000)).toBe('participation')
    expect(kind(5001)).toBe('subsidiary')
    expect(kind(10_000)).toBe('subsidiary')
    expect(kind(0)).toBe('none')
  })

  it('cites both articles, and holds no rule before 2016', () => {
    expect(participationKind({ asOf: '2015-12-31', capitalBasisPoints: 2000 }).applicable).toBe(false)
    const r = applied(participationKind({ asOf: '2016-01-01', capitalBasisPoints: 2000 }))
    expect(r.kind).toBe('participation')
    expect(r.sources.map((s) => s.url)).toEqual([expect.stringContaining('LEGIARTI000030927196'), expect.stringContaining('LEGIARTI000030927192')])
  })

  it('refuses a share above 100 %', () => {
    expect(() => participationKind({ asOf: '2026-12-31', capitalBasisPoints: 10_001 })).toThrow(RangeError)
  })
})
