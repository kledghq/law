import { describe, expect, it } from 'vitest'
import { apprenticeshipTax, eInvoicingCalendar, reformMentions, eReportingPaymentData, eReportingSchedule, eReportingTransactionData, feesReturnAmounts } from '../../src/index.js'

describe('eInvoicingCalendar (décret n° 2022-1299, art. 3)', () => {
  it('2027-09-01 for a micro company or a PME, 2026-09-01 otherwise', () => {
    expect(eInvoicingCalendar({ asOf: '2026-12-14', category: 'micro' })).toMatchObject({ issuanceFrom: '2027-09-01', eReportingFrom: '2027-09-01', issuanceApplies: false, eReportingApplies: false })
    expect(eInvoicingCalendar({ asOf: '2027-09-01', category: 'pme' })).toMatchObject({ issuanceApplies: true, eReportingApplies: true })
    expect(eInvoicingCalendar({ asOf: '2026-12-14', category: 'pme', singleTaxableMember: true })).toMatchObject({ issuanceFrom: '2026-09-01', issuanceApplies: true })
    expect(eInvoicingCalendar({ asOf: '2026-08-31', category: 'eti' })).toMatchObject({ issuanceFrom: '2026-09-01', issuanceApplies: false })
  })
  it('has no rule before the version held', () => {
    expect(eInvoicingCalendar({ asOf: '2024-03-27', category: 'ge' })).toEqual({ applicable: false, asOf: '2024-03-27' })
  })
})

describe('e-reporting (CGI ann. II 242 nonies M, O, P)', () => {
  it('four categories and the data of I', () => {
    const r = eReportingTransactionData({ asOf: '2027-09-01' })
    expect(r.applicable && r.categories.map((c) => c.id)).toEqual(['goods', 'services', 'notLocatedInFrance', 'margin'])
    expect(r.applicable && r.fields).toEqual(['identification', 'period', 'category', 'baseAndTaxByRate', 'taxDueInFrance', 'currency', 'date'])
    expect(eReportingTransactionData({ asOf: '2027-09-01', debitsOption: true })).toMatchObject({ fields: ['identification', 'period', 'debitsOption', 'category', 'baseAndTaxByRate', 'taxDueInFrance', 'currency', 'date'] })
  })
  it('periodicity by regime', () => {
    expect(eReportingSchedule({ asOf: '2027-09-01', regime: 'normal-monthly' })).toMatchObject({ transactions: 'decade', payments: 'month', transactionsPerYear: 36, paymentsPerYear: 12 })
    expect(eReportingSchedule({ asOf: '2027-09-01', regime: 'normal-quarterly' })).toMatchObject({ transactions: 'month', payments: 'month' })
    expect(eReportingSchedule({ asOf: '2027-09-01', regime: 'simplified' })).toMatchObject({ transactions: 'month', payments: 'month', transactionsPerYear: 12 })
    expect(eReportingSchedule({ asOf: '2027-09-01', regime: 'franchise' })).toMatchObject({ transactions: 'bimester', payments: 'bimester', paymentsPerYear: 6 })
    expect(eReportingSchedule({ asOf: '2026-07-28', regime: 'simplified' })).toEqual({ applicable: false, asOf: '2026-07-28' })
  })
  it('payment data', () => {
    expect(eReportingPaymentData({ asOf: '2027-09-01', eInvoice: true })).toMatchObject({ fields: ['identification', 'invoiceDate', 'collectionDate', 'amountByRate', 'invoiceNumber'] })
    expect(eReportingPaymentData({ asOf: '2027-09-01', eInvoice: false })).toMatchObject({ fields: ['identification', 'period', 'collectionDate', 'amountByRate'] })
  })
})

describe('feesReturnAmounts (CGI 240, 1 and 1 bis)', () => {
  it('the natures of 1 and the separate amounts of 1 bis', () => {
    const r = feesReturnAmounts({ asOf: '2026-12-14' })
    expect(r.applicable && r.natures.map((n) => n.id)).toEqual(['commissions', 'brokerage', 'rebates', 'attendanceFees', 'fees', 'bonuses', 'other'])
    expect(r.applicable && r.separate.map((n) => n.id)).toEqual(['allowances', 'benefitsInKind'])
    expect(feesReturnAmounts({ asOf: '2016-01-31' })).toEqual({ applicable: false, asOf: '2016-01-31' })
  })
})

describe('apprenticeshipTax rates (C. trav. L6241-2)', () => {
  it('0,59 % and 0,09 % from 2022', () => {
    expect(apprenticeshipTax({ asOf: '2026-03-31', payCents: 25_000_000, underEleven: true })).toMatchObject({ mainPartRatePercent: 0.59, balanceRatePercent: 0.09 })
    expect(apprenticeshipTax({ asOf: '2026-03-31', payCents: 25_000_000, underEleven: true, alsaceMoselle: true })).toMatchObject({ mainPartRatePercent: null, balanceRatePercent: null })
  })
})

describe('reformMentions (CGI ann. II 242 nonies A, I; décret n° 2022-1299, art. 3)', () => {
  it('due from 2027-09-01 for a micro company', () => {
    expect(reformMentions({ issueDate: '2027-08-31', category: 'micro', goods: false, services: true })).toMatchObject({
      applicable: true,
      required: false,
      issuanceFrom: '2027-09-01',
      operationCategory: 'services',
    })
    const r = reformMentions({ issueDate: '2027-09-01', category: 'micro', goods: true, services: true, deliveryAddressDiffers: true, debitsOption: true })
    expect(r).toMatchObject({ required: true, operationCategory: 'both' })
    expect(r.applicable && r.mentions.map((m) => m.id)).toEqual(['customerSiren', 'deliveryAddress', 'operationCategory', 'debitsOption'])
  })
  it('no delivery address for services only', () => {
    const r = reformMentions({ issueDate: '2027-09-01', category: 'pme', goods: false, services: true, deliveryAddressDiffers: true })
    expect(r.applicable && r.mentions.map((m) => m.paragraph)).toEqual(['1°', '8° bis'])
  })
})
