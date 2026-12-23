import { describe, expect, it } from 'vitest'
import {
  eInvoiceData,
  eInvoiceFormats,
  eInvoiceOperationCategory,
  eInvoiceStatuses,
  eInvoicingCalendar,
  eInvoicingCategory,
  eInvoicingReferenceFiscalYear,
  eReportingDueDates,
  websitePublisherNotice,
} from '../../src/index.js'

describe('eInvoicingCategory (décret n° 2008-1354, art. 3)', () => {
  it('limits: fewer than, not exceeding', () => {
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 9.5, revenueCents: 200_000_000, totalAssetsCents: 900_000_000 })).toMatchObject({ category: 'micro' })
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 10, revenueCents: 100, totalAssetsCents: 100 })).toMatchObject({ category: 'pme' })
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 100, revenueCents: 8_000_000_000, totalAssetsCents: 4_300_000_000 })).toMatchObject({ category: 'pme' })
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 250, revenueCents: 150_000_000_000, totalAssetsCents: 300_000_000_000 })).toMatchObject({ category: 'eti' })
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 100, revenueCents: 150_000_000_001, totalAssetsCents: 200_000_000_001 })).toMatchObject({ category: 'ge' })
    expect(eInvoicingCategory({ asOf: '2025-01-01', employees: 5000, revenueCents: 1, totalAssetsCents: 1 })).toMatchObject({ category: 'ge' })
  })
  it('no rule before 2008-12-21', () => {
    expect(eInvoicingCategory({ asOf: '2008-12-20', employees: 1, revenueCents: 1, totalAssetsCents: 1 })).toEqual({ applicable: false, asOf: '2008-12-20' })
  })
})

describe('eInvoicingReferenceFiscalYear (loi n° 2022-1157, art. 26, III, A)', () => {
  it('last year closed before 2025-01-01, else the first closed from it', () => {
    expect(eInvoicingReferenceFiscalYear({ asOf: '2026-12-14', closingDates: ['2023-12-31', '2024-12-31', '2025-12-31'] })).toMatchObject({ assessedOn: '2025-01-01', referenceClosing: '2024-12-31', firstClosedFromThatDay: false })
    expect(eInvoicingReferenceFiscalYear({ asOf: '2026-12-14', closingDates: ['2026-03-31', '2025-12-31'] })).toMatchObject({ referenceClosing: '2025-12-31', firstClosedFromThatDay: true })
    expect(eInvoicingReferenceFiscalYear({ asOf: '2025-06-01', closingDates: [] })).toMatchObject({ referenceClosing: null })
    expect(eInvoicingReferenceFiscalYear({ asOf: '2023-12-30', closingDates: [] })).toEqual({ applicable: false, asOf: '2023-12-30' })
  })
})

describe('eInvoicingCalendar reception (loi n° 2022-1157, art. 26, III)', () => {
  it('every company receives from 2026-09-01', () => {
    expect(eInvoicingCalendar({ asOf: '2026-09-01', category: 'micro' })).toMatchObject({ receptionFrom: '2026-09-01', receptionApplies: true, issuanceFrom: '2027-09-01', issuanceApplies: false })
    expect(eInvoicingCalendar({ asOf: '2026-08-31', category: 'ge' })).toMatchObject({ receptionApplies: false, issuanceFrom: '2026-09-01' })
  })
})

describe('eInvoiceFormats (CGI ann. IV 41 septies C)', () => {
  it('2022 and 2026 versions', () => {
    const v1 = eInvoiceFormats({ asOf: '2026-07-28' })
    expect(v1.applicable && v1.formats.map((f) => f.id)).toEqual(['cii', 'ubl', 'mixed-cii16b-pdfa3'])
    expect(v1).toMatchObject({ otherFormatConversionAllowed: true })
    const v2 = eInvoiceFormats({ asOf: '2026-07-29' })
    expect(v2.applicable && v2.formats.map((f) => f.id)).toEqual(['cii-en16931', 'cii-extended-ctc-fr', 'ubl-en16931', 'ubl-extended-ctc-fr', 'mixed-cii-pdfa3'])
    expect(eInvoiceFormats({ asOf: '2022-10-09' })).toEqual({ applicable: false, asOf: '2022-10-09' })
  })
})

describe('eInvoiceOperationCategory (CGI ann. IV 41 septies D)', () => {
  it('LB, PS, LBPS and the days of I and II', () => {
    expect(eInvoiceOperationCategory({ issueDate: '2026-09-01', goods: true, services: false })).toMatchObject({ code: 'LB', baseDataRequired: true, additionalDataRequired: false, additionalDataFrom: '2027-09-01' })
    expect(eInvoiceOperationCategory({ issueDate: '2027-09-01', goods: false, services: true })).toMatchObject({ code: 'PS', additionalDataRequired: true })
    expect(eInvoiceOperationCategory({ issueDate: '2027-09-01', goods: true, services: true })).toMatchObject({ code: 'LBPS' })
    expect(eInvoiceOperationCategory({ issueDate: '2026-07-28', goods: true, services: false })).toMatchObject({ baseDataFrom: '2024-07-01', additionalDataFrom: '2026-01-01' })
  })
})

describe('eInvoiceStatuses (CGI ann. IV 41 septies G)', () => {
  it('four statuses, encaissée for 290 A operations', () => {
    expect(eInvoiceStatuses({ asOf: '2026-09-01', cashBasisServices: true })).toMatchObject({
      statuses: [
        { status: 'deposee', setBy: 'platform' },
        { status: 'rejetee', setBy: 'platform' },
        { status: 'refusee', setBy: 'buyer' },
        { status: 'encaissee', setBy: 'seller' },
      ],
    })
    const goods = eInvoiceStatuses({ asOf: '2026-09-01', cashBasisServices: false })
    expect(goods.applicable && goods.statuses.map((s) => s.status)).toEqual(['deposee', 'rejetee', 'refusee'])
  })
})

describe('eReportingDueDates (CGI ann. IV 41 septies M and P)', () => {
  it('transaction data', () => {
    expect(eReportingDueDates({ date: '2026-09-05', regime: 'normal-monthly', data: 'transactions' })).toMatchObject({ periodStart: '2026-09-01', periodEnd: '2026-09-10', latest: '2026-09-20' })
    expect(eReportingDueDates({ date: '2026-09-21', regime: 'normal-monthly', data: 'transactions' })).toMatchObject({ periodStart: '2026-09-21', periodEnd: '2026-09-30', latest: '2026-10-10' })
    expect(eReportingDueDates({ date: '2027-01-15', regime: 'simplified', data: 'transactions' })).toMatchObject({ earliest: '2027-02-25', latest: '2027-02-28' })
    expect(eReportingDueDates({ date: '2027-10-01', regime: 'franchise', data: 'transactions' })).toMatchObject({ periodStart: '2027-09-01', periodEnd: '2027-10-31', earliest: '2027-11-25', latest: '2027-11-30' })
  })
  it('payment data', () => {
    expect(eReportingDueDates({ date: '2026-09-05', regime: 'normal-monthly', data: 'payments' })).toMatchObject({ periodEnd: '2026-09-30', latest: '2026-10-10' })
    expect(eReportingDueDates({ date: '2027-02-10', regime: 'flat-rate-refund', data: 'payments' })).toMatchObject({ periodStart: '2027-01-01', latest: '2027-03-30' })
    expect(eReportingDueDates({ date: '2022-10-09', regime: 'simplified', data: 'payments' })).toEqual({ applicable: false, asOf: '2022-10-09' })
  })
})

describe('websitePublisherNotice (LCEN, art. 1-1)', () => {
  it('a registered company', () => {
    expect(websitePublisherNotice({ asOf: '2026-12-14', legalPerson: true, registered: true })).toMatchObject({
      openStandard: true,
      items: ['name', 'seatAddress', 'phone', 'registrationNumber', 'shareCapital', 'publicationDirector', 'hostName', 'hostAddress', 'hostPhone'],
    })
    expect(websitePublisherNotice({ asOf: '2026-12-14', legalPerson: false, registered: false, nonProfessionalAnonymous: true })).toMatchObject({ items: ['hostName', 'hostAddress'] })
    expect(websitePublisherNotice({ asOf: '2024-05-22', legalPerson: true, registered: true })).toEqual({ applicable: false, asOf: '2024-05-22' })
  })
})

describe('eInvoiceData (CGI ann. IV 41 septies D)', () => {
  it('the data of I and II', () => {
    const r = eInvoiceData({ asOf: '2026-12-14' })
    expect(r.applicable && r.base.length).toBe(26)
    expect(r.applicable && r.base[8]).toMatchObject({ id: 'operationCategory' })
    expect(r.applicable && r.additional.map((d) => d.id)).toEqual(['priceReductions', 'priceIncreases', 'itemName', 'quantity', 'unitNetPrice', 'deliveryAddress', 'correctedInvoiceDate', 'discountMention', 'ecoContribution'])
    const v1 = eInvoiceData({ asOf: '2026-07-28' })
    expect(v1.applicable && v1.additional.length).toBe(8)
  })
})
