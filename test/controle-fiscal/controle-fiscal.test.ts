import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  auditCopiesDeadline,
  bankAccountRequired,
  computerisedProcessingDocumentation,
  invoiceIntegrityRequired,
  invoiceStoragePlaceRule,
  smeSubscriptionStatement,
  communicationRefusalFine,
  computerisedAccountsAudit,
  dividendAllowed,
  electronicFilingRequired,
  electronicPaymentRequired,
  excessDistributionBeneficiaries,
  fecAtAuditStart,
  fecFine,
  interimDividendAllowed,
  invoiceStorageIntegrity,
  invoiceStoragePlace,
  isForbiddenDirectorLoan,
  lateDocumentFine,
  remoteAuditDeadlines,
  undisclosedBeneficiaryFine,
  vatExistenceDeadline,
  vehicleStatementRequired,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('droit de communication (CGI 1734)', () => {
  it('fines 10 000 € per request left unanswered', () => {
    const r = applied(communicationRefusalFine({ asOf: '2026-12-14', unansweredRequests: 2, documentsNotKept: false }))
    expect(r.perRequestCents).toBe(1_000_000)
    expect(r.fineCents).toBe(2_000_000)
    expect(r.sources[0].url).toContain('LEGIARTI000048651374')
  })
  it('fines documents not kept', () => {
    expect(applied(communicationRefusalFine({ asOf: '2026-12-14', unansweredRequests: 0, documentsNotKept: true })).fineCents).toBe(1_000_000)
  })
  it('has no rule before 2024', () => {
    expect(communicationRefusalFine({ asOf: '2023-12-31', unansweredRequests: 1, documentsNotKept: false }).applicable).toBe(false)
  })
})

describe('FEC at an audit (LPF L47 A, L47 AA, L13; CGI 1729 D)', () => {
  it('hands the FEC over at the start of the audit', () => {
    expect(applied(fecAtAuditStart({ asOf: '2026-12-14', computerisedAccounts: true })).required).toBe(true)
    expect(fecAtAuditStart({ asOf: '2018-10-24', computerisedAccounts: true }).applicable).toBe(false)
  })
  it('gives fifteen days for the copies under options b and c', () => {
    const b = applied(auditCopiesDeadline({ asOf: '2026-12-14', option: 'by-the-company', from: '2026-12-20' }))
    expect(b.deadline).toBe('2027-01-04')
    expect(b.days).toBe(15)
    const a = applied(auditCopiesDeadline({ asOf: '2026-12-14', option: 'on-company-hardware', from: '2026-12-20' }))
    expect(a.copiesDue).toBe(false)
    expect(a.deadline).toBeNull()
    expect(applied(auditCopiesDeadline({ asOf: '2027-01-01', option: 'off-site-copies', from: '2027-01-01' })).version).toBe('Lpfl47a2027_01_01')
  })
  it('gives fifteen days to send the FEC and six months to answer in a remote audit', () => {
    const r = applied(remoteAuditDeadlines({ asOf: '2026-12-14', noticeReceived: '2026-12-20', copyReceived: '2026-08-31' }))
    expect(r.sendFecBy).toBe('2027-01-04')
    expect(r.answerBy).toBe('2027-02-28')
  })
  it('fines 5 000 € or 10 % of the reassessed duties', () => {
    expect(applied(fecFine({ asOf: '2026-12-14', failure: 'presentation', reassessment: true, dutiesCents: 3_000_000 })).fineCents).toBe(500_000)
    expect(applied(fecFine({ asOf: '2026-12-14', failure: 'presentation', reassessment: true, dutiesCents: 8_000_000 })).fineCents).toBe(800_000)
    expect(applied(fecFine({ asOf: '2026-12-14', failure: 'transmission', reassessment: true, dutiesCents: 8_000_000 })).fineCents).toBe(500_000)
    // Above 2^31 cents.
    expect(applied(fecFine({ asOf: '2026-12-14', failure: 'presentation', reassessment: true, dutiesCents: 30_000_000_000 })).fineCents).toBe(3_000_000_000)
    expect(fecFine({ asOf: '2016-12-31', failure: 'transmission', reassessment: false, dutiesCents: 0 }).applicable).toBe(false)
  })
  it('audits computerised processing and its documentation', () => {
    const r = applied(computerisedAccountsAudit({ asOf: '2027-01-01', computerisedAccounts: true }))
    expect(r.processingDocumentationRequired).toBe(true)
    expect(r.version).toBe('Lpfl13_2027_01_01')
  })
})

describe('invoice storage (LPF L102 B bis, L102 C)', () => {
  it('requires integrity from 2027 only', () => {
    expect(invoiceStorageIntegrity({ asOf: '2026-12-31', authenticOrigin: true, contentIntegrity: true, legibility: true }).applicable).toBe(false)
    expect(applied(invoiceStorageIntegrity({ asOf: '2027-01-01', authenticOrigin: true, contentIntegrity: false, legibility: true })).compliant).toBe(false)
  })
  it('allows storage abroad online only, and asks to declare the place', () => {
    const fr = applied(invoiceStoragePlace({ asOf: '2026-12-14', place: 'france', electronicWithOnlineAccess: false }))
    expect([fr.allowed, fr.declarePlace]).toEqual([true, false])
    const eu = applied(invoiceStoragePlace({ asOf: '2026-12-14', place: 'eu', electronicWithOnlineAccess: true }))
    expect([eu.allowed, eu.declarePlace]).toEqual([true, true])
    expect(applied(invoiceStoragePlace({ asOf: '2026-12-14', place: 'other-country', electronicWithOnlineAccess: true })).allowed).toBe(false)
  })
})

describe('beneficiaries of an excess distribution (CGI 117, 1759)', () => {
  it('gives thirty days, then fines 100 %', () => {
    const late = applied(excessDistributionBeneficiaries({ asOf: '2026-03-02', requestReceived: '2026-03-02', answeredOn: '2026-04-02', refused: false, unnamedCents: 2_000_000, declaredSpontaneously: false }))
    expect(late.deadline).toBe('2026-04-01')
    expect(late.fineCents).toBe(2_000_000)
    const inTime = applied(excessDistributionBeneficiaries({ asOf: '2026-03-02', requestReceived: '2026-03-02', answeredOn: '2026-04-01', refused: false, unnamedCents: 2_000_000, declaredSpontaneously: false }))
    expect(inTime.fineApplies).toBe(false)
  })
  it('lowers the fine to 75 % when declared, above 2^31 cents', () => {
    const r = applied(undisclosedBeneficiaryFine({ asOf: '2026-12-14', sumsCents: 4_000_000_000, declaredSpontaneously: true }))
    expect(r.ratePercent).toBe(75)
    expect(r.fineCents).toBe(3_000_000_000)
  })
})

describe('electronic filing and payment (CGI 1649 quater B quater, 1681 septies, 1695 quater)', () => {
  it('files IS and VAT electronically, VAT until 2026', () => {
    expect(applied(electronicFilingRequired({ asOf: '2026-12-14', return: 'corporate-tax' })).required).toBe(true)
    expect(applied(electronicFilingRequired({ asOf: '2026-12-31', return: 'vat' })).required).toBe(true)
    expect(applied(electronicFilingRequired({ asOf: '2027-01-01', return: 'vat' })).required).toBe(false)
    expect(applied(electronicFilingRequired({ asOf: '2026-12-14', return: 'deb', franchise: true })).required).toBe(false)
    expect(electronicFilingRequired({ asOf: '2021-12-31', return: 'corporate-tax' }).applicable).toBe(false)
  })
  it('pays IS, VAT and CFE as the texts say', () => {
    expect(applied(electronicPaymentRequired({ asOf: '2026-12-14', tax: 'corporate-tax' })).required).toBe(true)
    expect(applied(electronicPaymentRequired({ asOf: '2026-12-14', tax: 'vat' })).required).toBe(true)
    expect(electronicPaymentRequired({ asOf: '2027-01-01', tax: 'vat' }).applicable).toBe(false)
    expect(applied(electronicPaymentRequired({ asOf: '2026-12-14', tax: 'cfe' })).required).toBe(false)
    expect(applied(electronicPaymentRequired({ asOf: '2026-12-14', tax: 'cfe', largeCompany: true })).required).toBe(true)
    expect(applied(electronicPaymentRequired({ asOf: '2030-01-01', tax: 'cvae' })).required).toBe(false)
  })
})

describe('company cars statement (CGI 54 bis, 1729 B)', () => {
  it('requires the statement when there are passenger cars', () => {
    expect(applied(vehicleStatementRequired({ asOf: '2026-12-31', realProfitTaxpayer: true, passengerCars: true, benefitsInKind: false })).statementRequired).toBe(true)
    expect(applied(vehicleStatementRequired({ asOf: '2026-12-31', realProfitTaxpayer: true, passengerCars: false, benefitsInKind: false })).statementRequired).toBe(false)
    expect(vehicleStatementRequired({ asOf: '2021-12-31', realProfitTaxpayer: true, passengerCars: true, benefitsInKind: false }).applicable).toBe(false)
  })
  it('fines 150 € and 15 € per omission between 60 € and 10 000 €', () => {
    expect(applied(lateDocumentFine({ asOf: '2026-12-14', document: 'ordinary', notFiled: true, omissions: 0, firstOffenceRepaired: false })).fineCents).toBe(15_000)
    expect(applied(lateDocumentFine({ asOf: '2026-12-14', document: 'ordinary', notFiled: false, omissions: 1, firstOffenceRepaired: false })).fineCents).toBe(6_000)
    expect(applied(lateDocumentFine({ asOf: '2026-12-14', document: 'ordinary', notFiled: false, omissions: 700, firstOffenceRepaired: false })).fineCents).toBe(1_000_000)
    expect(applied(lateDocumentFine({ asOf: '2026-12-14', document: 'ordinary', notFiled: true, omissions: 3, firstOffenceRepaired: true })).fineCents).toBe(0)
    expect(applied(lateDocumentFine({ asOf: '2026-12-31', document: 'patronage-238-bis', notFiled: true, omissions: 0, firstOffenceRepaired: false })).fineCents).toBe(150_000)
    expect(applied(lateDocumentFine({ asOf: '2027-01-01', document: 'patronage-238-bis', notFiled: true, omissions: 0, firstOffenceRepaired: false })).fineCents).toBe(15_000)
  })
})

describe('VAT existence declaration (CGI 286, I, 1°)', () => {
  it('gives fifteen days from the start of operations', () => {
    const r = applied(vatExistenceDeadline({ asOf: '2026-12-20', startOfOperations: '2026-12-20' }))
    expect(r.deadline).toBe('2027-01-04')
    expect(r.cessationDeclarationRequired).toBe(true)
    expect(vatExistenceDeadline({ asOf: '2021-12-31', startOfOperations: '2021-12-31' }).applicable).toBe(false)
  })
})

describe('associé current account and distributions (C. com. L227-12, L225-43, L232-12)', () => {
  it('forbids a debit current account of the natural-person président', () => {
    const r = applied(isForbiddenDirectorLoan({ asOf: '2026-12-14', legalPersonDirector: false, relation: 'self', operation: 'overdraft' }))
    expect(r.forbidden).toBe(true)
    expect(r.contractVoid).toBe(true)
    expect(applied(isForbiddenDirectorLoan({ asOf: '2026-12-14', legalPersonDirector: true, relation: 'self', operation: 'overdraft' })).forbidden).toBe(false)
    expect(applied(isForbiddenDirectorLoan({ asOf: '2026-12-14', legalPersonDirector: false, relation: 'self', operation: 'other' })).forbidden).toBe(false)
  })
  it('keeps an interim dividend within the certified profit', () => {
    const ok = applied(interimDividendAllowed({ asOf: '2026-12-14', certifiedBalanceSheet: true, profitCents: 5_000_000, alreadyPaidCents: 1_000_000, interimCents: 4_000_000 }))
    expect([ok.ceilingCents, ok.allowed, ok.fictitious]).toEqual([4_000_000, true, false])
    const over = applied(interimDividendAllowed({ asOf: '2026-12-14', certifiedBalanceSheet: true, profitCents: 5_000_000, alreadyPaidCents: 1_000_000, interimCents: 4_000_001 }))
    expect(over.fictitious).toBe(true)
    expect(applied(interimDividendAllowed({ asOf: '2026-12-14', certifiedBalanceSheet: false, profitCents: 5_000_000, alreadyPaidCents: 0, interimCents: 1 })).allowed).toBe(false)
  })
  it('keeps a dividend within the distributable sums, above 2^31 cents', () => {
    expect(applied(dividendAllowed({ asOf: '2026-12-14', accountsApproved: true, distributableCents: 5_000_000_000, dividendCents: 5_000_000_000 })).allowed).toBe(true)
    expect(applied(dividendAllowed({ asOf: '2026-12-14', accountsApproved: true, distributableCents: 5_000_000_000, dividendCents: 5_000_000_001 })).fictitious).toBe(true)
  })
})

describe('IR-PME statement (CGI ann. III 46 AI bis)', () => {
  it('is due by an unlisted company for an eligible subscription, with no deadline in the text', () => {
    const r = applied(smeSubscriptionStatement({ asOf: '2026-12-14', listing: 'unlisted', eligibleSubscription: true }))
    expect(r.required).toBe(true)
    expect(r.mentions).toHaveLength(5)
    expect(r.certifiesEachCondition).toBe(true)
    expect(r.holdingSubscriptions).toBe(false)
    expect(r.deadlineSetByLaw).toBe(false)
    expect(r.sources[0].url).toContain('LEGIARTI000051762587')
  })
  it('is not due on a multilateral facility with a prospectus, nor on a regulated market', () => {
    expect(applied(smeSubscriptionStatement({ asOf: '2026-12-14', listing: 'multilateral-trading-facility', eligibleSubscription: true, prospectusWithCommitment: true })).required).toBe(false)
    expect(applied(smeSubscriptionStatement({ asOf: '2026-12-14', listing: 'other-market', eligibleSubscription: true })).required).toBe(false)
    expect(smeSubscriptionStatement({ asOf: '2016-07-22', listing: 'unlisted', eligibleSubscription: true }).applicable).toBe(false)
  })
})

describe('bank account and Kledg names', () => {
  it('requires a bank account of a commerçant', () => {
    expect(applied(bankAccountRequired({ asOf: '2026-12-14', merchant: true })).required).toBe(true)
  })
  it('keeps the Kledg names as aliases', () => {
    expect(invoiceIntegrityRequired).toBe(invoiceStorageIntegrity)
    expect(invoiceStoragePlaceRule).toBe(invoiceStoragePlace)
    expect(computerisedProcessingDocumentation).toBe(computerisedAccountsAudit)
  })
})
