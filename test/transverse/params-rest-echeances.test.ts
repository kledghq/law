import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  accountsApprovalRegime,
  accountsFilingRules,
  civilCompanyConveningRules,
  payrollTaxAnnualReturnRules,
  sireneNumberLengths,
  cfeInstalmentPaymentDeadline,
  cfeRollPaymentDeadline,
  corporateTaxReturnDueRules,
  delayExpiry,
  equityBelowHalfCapitalRules,
  thirdPartyReturnPaperFineRules,
  undeclaredSumsFineRate,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('accountsApprovalRegime (C. com. L223-26, L223-31, L225-100)', () => {
  it('has the associés of a SARL approve in assembly within six months', () => {
    expect(applied(accountsApprovalRegime({ form: 'SARL', closing: '2025-12-31' }))).toMatchObject({ decidingBody: 'associates_meeting', drawnUpBy: 'managers', approvalDelayMonths: 6, writtenApprovalIfStatutes: true, version: 'Ccoml22326_2025_01_01' })
    expect(applied(accountsApprovalRegime({ form: 'SARL', closing: '2023-12-31' })).writtenApprovalIfStatutes).toBe(false)
    expect(applied(accountsApprovalRegime({ form: 'SARL', closing: '2013-12-31' })).writtenApprovalIfStatutes).toBeNull()
  })
  it('has the associé unique of an EURL approve without delegation, in a register', () => {
    expect(applied(accountsApprovalRegime({ form: 'EURL', closing: '2025-12-31' }))).toMatchObject({ decidingBody: 'sole_associate', delegationBarred: true, decisionsRegister: true, approvalDelayMonths: 6 })
  })
  it('has the ordinary general meeting of a SA approve the accounts the board presents', () => {
    expect(applied(accountsApprovalRegime({ form: 'SA', closing: '2025-12-31' }))).toMatchObject({ decidingBody: 'ordinary_general_meeting', drawnUpBy: 'board', approvalDelayMonths: 6 })
    expect(accountsApprovalRegime({ form: 'SA', closing: '2012-03-23' }).applicable).toBe(false)
  })
})

describe('accountsApprovalRegime (C. com. L227-9)', () => {
  it('has the associé unique of a SASU approve within six months, without delegation, in a register', () => {
    expect(applied(accountsApprovalRegime({ form: 'SASU', closing: '2025-12-31' }))).toMatchObject({
      decidingBody: 'sole_associate',
      statutoryForms: false,
      drawnUpBy: 'president',
      delegationBarred: true,
      decisionsRegister: true,
      approvalDelayMonths: 6,
      version: 'Ccoml2279_2025_10_01',
    })
  })
  it('leaves the forms of a SAS with several associés to the statuts', () => {
    expect(applied(accountsApprovalRegime({ form: 'SAS', closing: '2009-01-01' }))).toMatchObject({
      decidingBody: 'associates_collectively',
      statutoryForms: true,
      decisionsRegister: false,
      approvalDelayMonths: null,
      version: 'Ccoml2279_2009_01_01',
    })
  })
  it('has no rule before 2009', () => {
    expect(accountsApprovalRegime({ form: 'SASU', closing: '2008-12-31' })).toEqual({ applicable: false, asOf: '2008-12-31' })
  })
})

describe('corporateTaxReturnDueRules (CGI art. 223, 1)', () => {
  it('gives three months and, from 2009, the second working day after 1 May', () => {
    expect(applied(corporateTaxReturnDueRules({ asOf: '2026-12-31' }))).toMatchObject({ monthsAfterClosing: 3, decemberClosingWorkingDayAfterFirstMay: 2 })
    expect(applied(corporateTaxReturnDueRules({ asOf: '2009-01-01' })).decemberClosingWorkingDayAfterFirstMay).toBe(2)
    expect(applied(corporateTaxReturnDueRules({ asOf: '2008-12-31' }))).toMatchObject({ monthsAfterClosing: 3, decemberClosingWorkingDayAfterFirstMay: null })
  })
  it('has no rule before 30 December 1983', () => {
    expect(corporateTaxReturnDueRules({ asOf: '1983-12-29' }).applicable).toBe(false)
  })
})

describe('accountsFilingRules (C. com. L232-21 to L232-23)', () => {
  it('gives one month, two online, for each form', () => {
    for (const form of ['SNC', 'SARL', 'SA'] as const) {
      expect(applied(accountsFilingRules({ asOf: '2026-06-30', form }))).toMatchObject({ monthsAfterApproval: 1, onlineMonthsAfterApproval: 2 })
    }
    expect(applied(accountsFilingRules({ asOf: '2012-03-24', form: 'SA' })).version).toBe('Ccoml23223_2012_03_24')
  })
  it('has no rule before 24 March 2012', () => {
    expect(accountsFilingRules({ asOf: '2012-03-23', form: 'SARL' }).applicable).toBe(false)
  })
})

describe('equityBelowHalfCapitalRules (C. com. L223-42, L225-248)', () => {
  it('gives four months, two exercices and, from 2023, 1 % of the balance sheet total', () => {
    for (const form of ['SARL', 'SA', 'SAS'] as const) {
      expect(applied(equityBelowHalfCapitalRules({ asOf: '2026-06-30', form }))).toMatchObject({
        decisionMonths: 4,
        restoreByExercice: 2,
        capitalReduction: { totalAssetsSharePercent: 1, reduceByExercice: 2 },
      })
    }
  })
  it('has no capital reduction before 11 March 2023', () => {
    expect(applied(equityBelowHalfCapitalRules({ asOf: '2023-03-10', form: 'SA' }))).toMatchObject({ decisionMonths: 4, capitalReduction: null })
    expect(applied(equityBelowHalfCapitalRules({ asOf: '2023-03-11', form: 'SARL' })).capitalReduction).not.toBeNull()
  })
})

describe('DAS2 fines (CGI art. 1736 and 1738)', () => {
  it('gives 50 % of the sums not declared and 15 € per beneficiary on paper', () => {
    expect(applied(undeclaredSumsFineRate({ asOf: '2026-05-05' })).ratePercent).toBe(50)
    expect(applied(thirdPartyReturnPaperFineRules({ asOf: '2026-05-05' })).perBeneficiaryCents).toBe(1500)
  })
  it('has no rule before their first wordings held', () => {
    expect(undeclaredSumsFineRate({ asOf: '2018-12-31' }).applicable).toBe(false)
    expect(thirdPartyReturnPaperFineRules({ asOf: '2018-08-11' }).applicable).toBe(false)
  })
})

describe('CFE payment deadlines (CGI art. 1731 B)', () => {
  it('gives 15 December for a roll put into collection on 31 October', () => {
    expect(applied(cfeRollPaymentDeadline({ rollCollectionDate: '2026-10-31', currentYearTax: true })).lastDayWithoutSurcharge).toBe('2026-12-15')
  })
  it('never applies the surcharge before 15 September for the tax of the year', () => {
    expect(applied(cfeRollPaymentDeadline({ rollCollectionDate: '2026-06-01', currentYearTax: true })).lastDayWithoutSurcharge).toBe('2026-09-14')
    expect(applied(cfeRollPaymentDeadline({ rollCollectionDate: '2026-06-01', currentYearTax: false })).lastDayWithoutSurcharge).toBe('2026-07-16')
  })
  it('gives the 15th of the next month for an instalment', () => {
    expect(applied(cfeInstalmentPaymentDeadline({ dueSince: '2026-05-31' })).lastDayWithoutSurcharge).toBe('2026-06-15')
  })
  it('has no rule before 2011', () => {
    expect(cfeRollPaymentDeadline({ rollCollectionDate: '2010-12-31', currentYearTax: true }).applicable).toBe(false)
  })
})

describe('payrollTaxAnnualReturnRules (CGI ann. III art. 369, 3 and 4)', () => {
  it('gives 15 January, sixty days and six months from 2013', () => {
    const r = payrollTaxAnnualReturnRules({ asOf: '2013-01-01' })
    if (!r.applicable) throw new Error('no rule')
    expect(r).toMatchObject({ januaryDay: 15, daysAfterTransferOrCessation: 60, monthsAfterDeath: 6 })
    expect(payrollTaxAnnualReturnRules({ asOf: '2012-12-31' }).applicable).toBe(false)
  })
})

describe('civilCompanyConveningRules (décret 78-704, art. 40)', () => {
  it('calls the associés of a SCI by registered letter fifteen days before, with the agenda', () => {
    expect(applied(civilCompanyConveningRules({ meetingDate: '2026-06-30' }))).toMatchObject({ minDays: 15, registeredLetter: true, agendaInCall: true, documentsAtHeadOffice: true })
    expect(civilCompanyConveningRules({ meetingDate: '1978-07-06' }).applicable).toBe(false)
  })
})

describe('sireneNumberLengths (C. com. R123-221)', () => {
  it('gives 9 and 14 digits from 2023, 11 to 14 before', () => {
    expect(applied(sireneNumberLengths({ asOf: '2023-01-01' }))).toMatchObject({ sirenDigits: 9, siretDigitsMin: 14, siretDigitsMax: 14 })
    expect(applied(sireneNumberLengths({ asOf: '2022-12-31' }))).toMatchObject({ siretDigitsMin: 11, siretDigitsMax: 14 })
    expect(sireneNumberLengths({ asOf: '2007-03-26' }).applicable).toBe(false)
  })
})

describe('delayExpiry (Code de procédure civile, art. 641)', () => {
  it('counts months to the same day, else the last day of the month, then days', () => {
    expect(applied(delayExpiry({ from: '2026-01-31', months: 1 })).expiresOn).toBe('2026-02-28')
    expect(applied(delayExpiry({ from: '2026-06-30', months: 6 })).expiresOn).toBe('2026-12-30')
    expect(applied(delayExpiry({ from: '2026-03-01', days: 15 })).expiresOn).toBe('2026-03-16')
    expect(applied(delayExpiry({ from: '2024-02-29', years: 1 })).expiresOn).toBe('2025-02-28')
    expect(delayExpiry({ from: '1975-12-31', months: 1 }).applicable).toBe(false)
  })
})
