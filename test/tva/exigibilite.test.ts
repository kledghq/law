import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { intraEuVatDueDate, restaurantBillTolerance, simplifiedInvoiceMentions, vatDeductionDue, vatDeductionRule, vatDueOnPayment, vatDueRule, vatRecoveryOnUnpaidSale } from '../../src/api/tva/exigibilite.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('vatDueRule', () => {
  it('makes the VAT of goods due on delivery, and on advance payments from 2023', () => {
    expect(applied(vatDueRule({ asOf: '2022-12-31', operation: 'goods' }))).toMatchObject({ dueOn: 'supply', advancePaymentsDue: false, version: 'Cgi269_2022_01_01' })
    const r = applied(vatDueRule({ asOf: '2023-01-01', operation: 'goods' }))
    expect(r).toMatchObject({ dueOn: 'supply', advancePaymentsDue: true, version: 'Cgi269_2023_01_01' })
    expect(r.sources).toEqual([{ label: 'CGI, art. 269, 2, a', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044983827' }])
  })
  it('makes the VAT of services due on payment, or on the invoice with the option for debits', () => {
    expect(applied(vatDueRule({ asOf: '2026-12-12', operation: 'services' }))).toMatchObject({ dueOn: 'payment', advancePaymentsDue: true })
    expect(applied(vatDueRule({ asOf: '2014-06-30', operation: 'services', debitsOption: true }))).toMatchObject({ dueOn: 'invoice', advancePaymentsDue: true, version: 'Cgi269_2013_01_01' })
  })
  it('covers reverse-charged services and intra-Community acquisitions', () => {
    expect(applied(vatDueRule({ asOf: '2021-07-01', operation: 'reverse_charged_services' }))).toMatchObject({ dueOn: 'supply', advancePaymentsDue: true, version: 'Cgi269_2021_07_01' })
    expect(applied(vatDueRule({ asOf: '2014-12-22', operation: 'intra_eu_acquisition' }))).toMatchObject({ dueOn: 'invoice_or_15th_of_next_month', advancePaymentsDue: false, version: 'Cgi269_2014_12_22' })
  })
  it('reads the CIBS from 1 January 2027', () => {
    expect(applied(vatDueRule({ asOf: '2026-12-31', operation: 'goods' })).version).toBe('Cgi269_2023_01_01')
    const goods = applied(vatDueRule({ asOf: '2027-01-01', operation: 'goods' }))
    expect(goods).toMatchObject({ dueOn: 'supply', advancePaymentsDue: true, version: 'Cibsl2142_2027_01_01' })
    expect(goods.sources[0].label).toBe('CIBS, art. L214-2')
    expect(applied(vatDueRule({ asOf: '2027-01-01', operation: 'services' }))).toMatchObject({ dueOn: 'payment', advancePaymentsDue: true, version: 'Cibsl2146_2027_01_01' })
    const debits = applied(vatDueRule({ asOf: '2027-01-01', operation: 'services', debitsOption: true }))
    expect(debits).toMatchObject({ dueOn: 'invoice', advancePaymentsDue: true })
    expect(debits.sources.map((s) => s.label)).toEqual(['CIBS, art. L214-6', 'CIBS, art. L214-9'])
    expect(applied(vatDueRule({ asOf: '2027-01-01', operation: 'reverse_charged_services' }))).toMatchObject({ dueOn: 'supply', advancePaymentsDue: true, version: 'Cibsl2147_2027_01_01' })
    expect(applied(vatDueRule({ asOf: '2027-01-01', operation: 'intra_eu_acquisition' }))).toMatchObject({ dueOn: 'invoice_or_15th_of_next_month', version: 'Cibsl2143_2027_01_01' })
  })
  it('has no rule before 2013 and refuses bad input', () => {
    expect(vatDueRule({ asOf: '2012-12-31', operation: 'goods' })).toEqual({ applicable: false, asOf: '2012-12-31' })
    expect(() => vatDueRule({ asOf: '2026-02-30', operation: 'goods' })).toThrow(RangeError)
    expect(() => vatDueRule({ asOf: '2026-01-01', operation: 'rent' as never })).toThrow(RangeError)
  })
})

describe('vatDeductionRule', () => {
  it('follows the VAT due at the supplier', () => {
    const r = applied(vatDeductionRule({ asOf: '2026-12-12', operation: 'services' }))
    expect(r).toMatchObject({ deductibleOn: 'payment', advancePaymentsDeductible: true, version: 'Cgi271_2026_02_21' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 271, I, 2', 'CGI, art. 269, 2, c'])
    expect(r.sources[0].url).toBe('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053545646')
    expect(applied(vatDeductionRule({ asOf: '2026-12-12', operation: 'services', supplierDebitsOption: true })).deductibleOn).toBe('invoice')
    expect(applied(vatDeductionRule({ asOf: '2022-12-31', operation: 'goods' }))).toMatchObject({ deductibleOn: 'supply', advancePaymentsDeductible: false, version: 'Cgi271_2022_01_01' })
    expect(applied(vatDeductionRule({ asOf: '2023-12-31', operation: 'goods' }))).toMatchObject({ deductibleOn: 'supply', advancePaymentsDeductible: true, version: 'Cgi271_2023_12_31' })
  })
  it('reads the CIBS from 2027 and has no rule before 2013', () => {
    const r = applied(vatDeductionRule({ asOf: '2027-01-01', operation: 'services' }))
    expect(r).toMatchObject({ deductibleOn: 'payment', advancePaymentsDeductible: true })
    expect(r.sources.map((s) => s.label)).toEqual(['CIBS, art. L222-2', 'CIBS, art. L214-6'])
    expect(vatDeductionRule({ asOf: '2012-12-31', operation: 'services' }).applicable).toBe(false)
  })
})

describe('vatDeductionDue', () => {
  it('needs the VAT due and the invoice, from 2027', () => {
    expect(applied(vatDeductionDue({ asOf: '2027-01-01', vatDue: true, documentHeld: true })).due).toBe(true)
    expect(applied(vatDeductionDue({ asOf: '2027-01-01', vatDue: true, documentHeld: false })).due).toBe(false)
    expect(applied(vatDeductionDue({ asOf: '2027-01-01', vatDue: true, documentHeld: false, proofsAccepted: true })).due).toBe(true)
    expect(applied(vatDeductionDue({ asOf: '2027-01-01', vatDue: false, documentHeld: true })).due).toBe(false)
    expect(vatDeductionDue({ asOf: '2026-12-31', vatDue: true, documentHeld: true }).applicable).toBe(false)
  })
})

describe('vatDueOnPayment', () => {
  it('takes the share of the payment in the price, rounded to the cent', () => {
    const r = applied(vatDueOnPayment({ asOf: '2024-05-02', vatCents: 20_000, totalInclTaxCents: 120_000, paymentCents: 40_000 }))
    expect(r.dueCents).toBe(6_667)
    expect(r.sources[0].label).toBe('CGI, art. 269, 2')
    expect(applied(vatDueOnPayment({ asOf: '2024-05-02', vatCents: 1_960, totalInclTaxCents: 11_960, paymentCents: 11_960 })).dueCents).toBe(1_960)
    expect(applied(vatDueOnPayment({ asOf: '2024-05-02', vatCents: 0, totalInclTaxCents: 0, paymentCents: 0 })).dueCents).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(applied(vatDueOnPayment({ asOf: '2026-12-12', vatCents: 3_000_000_000, totalInclTaxCents: 18_000_000_000, paymentCents: 9_000_000_000 })).dueCents).toBe(1_500_000_000)
    expect(applied(vatDueOnPayment({ asOf: '2027-01-01', vatCents: 3_000_000_000, totalInclTaxCents: 18_000_000_000, paymentCents: 9_000_000_000 }))).toMatchObject({ dueCents: 1_500_000_000, version: 'Cibsl2167_2027_01_01' })
  })
  it('has no rule before 2013 and refuses amounts that are not whole cents', () => {
    expect(vatDueOnPayment({ asOf: '2012-12-31', vatCents: 1, totalInclTaxCents: 6, paymentCents: 3 }).applicable).toBe(false)
    expect(() => vatDueOnPayment({ asOf: '2026-01-01', vatCents: 0.5, totalInclTaxCents: 6, paymentCents: 3 })).toThrow(RangeError)
  })
})

describe('intraEuVatDueDate', () => {
  it('is the 15th of the next month, or an earlier invoice that is not a deposit invoice', () => {
    expect(applied(intraEuVatDueDate({ supplyDate: '2024-01-31' }))).toMatchObject({ dueDate: '2024-02-15', fifteenthOfNextMonth: '2024-02-15' })
    expect(applied(intraEuVatDueDate({ supplyDate: '2025-12-20', invoiceDate: '2026-01-14' })).dueDate).toBe('2026-01-14')
    expect(applied(intraEuVatDueDate({ supplyDate: '2025-12-20', invoiceDate: '2026-01-15' })).dueDate).toBe('2026-01-15')
    expect(applied(intraEuVatDueDate({ supplyDate: '2025-12-20', invoiceDate: '2026-02-03' })).dueDate).toBe('2026-01-15')
    expect(applied(intraEuVatDueDate({ supplyDate: '2016-03-10', invoiceDate: '2016-03-01', depositInvoice: true })).dueDate).toBe('2016-04-15')
  })
  it('reads the CIBS for supplies from 2027, where a transfer is due on the 15th', () => {
    expect(applied(intraEuVatDueDate({ supplyDate: '2027-01-20', invoiceDate: '2027-02-14' }))).toMatchObject({ dueDate: '2027-02-14', version: 'Cibsl2143_2027_01_01' })
    expect(applied(intraEuVatDueDate({ supplyDate: '2027-03-10', invoiceDate: '2027-03-10', transfer: true })).dueDate).toBe('2027-04-15')
    expect(applied(intraEuVatDueDate({ supplyDate: '2027-12-31' })).dueDate).toBe('2028-01-15')
    expect(applied(intraEuVatDueDate({ supplyDate: '2026-12-31' })).version).toBe('Cgi269_2023_01_01')
    expect(intraEuVatDueDate({ supplyDate: '2012-12-31' }).applicable).toBe(false)
  })
})

describe('vatRecoveryOnUnpaidSale', () => {
  it('needs an event and the corrected invoice', () => {
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2026-12-12', event: 'unpaid', invoiceCorrected: true, vatCents: 20_000 }))).toMatchObject({ recoverable: false, recoverableCents: 0 })
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2015-12-31', event: 'cancelled', invoiceCorrected: true, vatCents: 20_000 }))).toMatchObject({ recoverable: true, recoverableCents: 20_000, version: 'Cgi272_2007_01_01' })
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2016-01-01', event: 'irrecoverable', invoiceCorrected: false, vatCents: 20_000 }))).toMatchObject({ recoverable: false, version: 'Cgi272_2016_01_01' })
    const r = applied(vatRecoveryOnUnpaidSale({ asOf: '2026-12-12', event: 'court_ordered_liquidation', invoiceCorrected: true, vatCents: 3_000_000_000 }))
    expect(r).toMatchObject({ recoverable: true, recoverableCents: 3_000_000_000 })
    expect(r.sources).toEqual([{ label: 'CGI, art. 272, 1', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000031817248' }])
  })
  it('reads the CIBS from 2027, the liquidation judiciaire staying under CGI 272', () => {
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2027-01-01', event: 'cancelled', invoiceCorrected: false, vatCents: 20_000 }))).toMatchObject({ recoverable: true, recoverableCents: 20_000, version: 'Cibsl21412_2027_01_01' })
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2027-01-01', event: 'irrecoverable', invoiceCorrected: false, vatCents: 20_000 }))).toMatchObject({ recoverable: true, version: 'Cibsl21414_2027_01_01' })
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2027-01-01', event: 'unpaid', invoiceCorrected: true, vatCents: 20_000 }))).toMatchObject({ recoverable: false, recoverableCents: 0 })
    expect(applied(vatRecoveryOnUnpaidSale({ asOf: '2027-01-01', event: 'court_ordered_liquidation', invoiceCorrected: true, vatCents: 20_000 }))).toMatchObject({ recoverable: true, version: 'Cgi272_2016_01_01' })
  })
  it('has no rule before 2007', () => {
    expect(vatRecoveryOnUnpaidSale({ asOf: '2006-12-31', event: 'cancelled', invoiceCorrected: true, vatCents: 1 }).applicable).toBe(false)
  })
})

describe('simplifiedInvoiceMentions and restaurantBillTolerance (CGI ann. II 242 nonies A, II; BOI-TVA-DECLA-30-20-20-20)', () => {
  it('lets an invoice of 150 € HT at most leave out the 2° and 12° mentions', () => {
    const m = (asOf: string, amountExclVatCents: number, more: object = {}) => simplifiedInvoiceMentions({ asOf, amountExclVatCents, ...more })
    expect(m('2014-01-01', 15_000)).toMatchObject({ version: 'Cgian2242noniesa2013_04_26', ceilingCents: 15_000, customerVatIdAndExemptionOptional: true })
    expect(m('2014-01-01', 15_001)).toMatchObject({ customerVatIdAndExemptionOptional: false })
    expect(m('2023-06-01', 10_000, { excludedOperation: true })).toMatchObject({ customerVatIdAndExemptionOptional: false })
    expect(m('2024-12-31', 3_000_000_000, { issuerUnderFranchise: true })).toMatchObject({ customerVatIdAndExemptionOptional: false })
    expect(m('2025-01-01', 3_000_000_000, { issuerUnderFranchise: true })).toMatchObject({ customerVatIdAndExemptionOptional: true })
    expect(m('2025-01-01', 3_000_000_000, { article289I5: true })).toMatchObject({ customerVatIdAndExemptionOptional: true })
    expect(m('2013-04-25', 100).applicable).toBe(false)
  })
  it('admits the customer identifying himself on a restaurant bill of 150 € HT at most, from 2022-01-19', () => {
    const t = (asOf: string, amountExclVatCents: number, customerIdentifiedThemselves = true) => restaurantBillTolerance({ asOf, amountExclVatCents, customerIdentifiedThemselves })
    const r = t('2026-03-02', 15_000)
    if (!r.applicable) throw new Error('no rule')
    expect(r).toMatchObject({ ceilingCents: 15_000, toleranceApplies: true, identificationSufficientToDeduct: true })
    expect(r.sources[0].url).toContain('BOI-TVA-DECLA-30-20-20-20-20220119')
    expect(t('2026-03-02', 3_000_000_000)).toMatchObject({ toleranceApplies: false, identificationSufficientToDeduct: false })
    expect(t('2026-03-02', 4_000, false)).toMatchObject({ toleranceApplies: true, identificationSufficientToDeduct: false })
    expect(t('2022-01-18', 4_000).applicable).toBe(false)
  })
})
