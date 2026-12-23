import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  ca3OperationLine,
  euGoodsRegister,
  euRecapitulativeStatement,
  euVatRefundClaim,
  nonUnionOssCorrectionDeadline,
  nonUnionOssScheme,
  serviceCustomerTreatedAsTaxable,
  vatFormalityFine,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('euRecapitulativeStatement (CGI art. 289 B, ann. III art. 96 K and 96 N)', () => {
  it('has no rule before 2022', () => {
    expect(euRecapitulativeStatement({ asOf: '2021-12-31', operation: 'intraEuSupply', vatIdentified: true })).toEqual({ applicable: false, asOf: '2021-12-31' })
  })
  it('puts an exempt intra-EU supply on the goods statement, due on the tenth working day of the next month', () => {
    const r = applied(euRecapitulativeStatement({ asOf: '2022-01-01', operation: 'intraEuSupply', vatIdentified: true, monthDay: '2022-01-15' }))
    expect(r).toMatchObject({ statement: 'goods', declaredMonth: '2022-01-01', dueDate: '2022-02-11', keepDocumentsUntil: '2028-01-01', paperAllowed: false, version: 'Cgi289b2022_01_01' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 289 B', 'CGI, annexe III, art. 96 K'])
    // May 2024: 1, 8 and 9 are holidays, Sundays 5 and 12 do not count, Saturdays do.
    expect(applied(euRecapitulativeStatement({ asOf: '2024-04-30', operation: 'callOffStock', vatIdentified: true })).dueDate).toBe('2024-05-15')
  })
  it('puts a service taxed at the customer on the services statement (DES)', () => {
    const r = applied(euRecapitulativeStatement({ asOf: '2026-03-31', operation: 'serviceTaxedAtCustomer', vatIdentified: true }))
    expect(r).toMatchObject({ statement: 'services', declaredMonth: '2026-03-01', dueDate: '2026-04-13', keepDocumentsUntil: null })
    expect(r.sources[1].url).toContain('LEGIARTI000022497135')
  })
  it('declares an adjustment in the month it is notified', () => {
    expect(applied(euRecapitulativeStatement({ asOf: '2023-05-20', operation: 'intraEuSupply', vatIdentified: true, adjustment: true, monthDay: '2023-09-12' })).declaredMonth).toBe('2023-09-01')
  })
  it('asks nothing of a company without a VAT number, or for another operation', () => {
    expect(applied(euRecapitulativeStatement({ asOf: '2025-03-03', operation: 'serviceTaxedAtCustomer', vatIdentified: false }))).toMatchObject({ statement: null, dueDate: null })
    expect(applied(euRecapitulativeStatement({ asOf: '2025-03-03', operation: 'other', vatIdentified: true })).statement).toBeNull()
  })
  it('allows paper for the franchise: goods in 2022, services from 2023, 293 B bis from 2025', () => {
    expect(applied(euRecapitulativeStatement({ asOf: '2022-12-31', operation: 'intraEuSupply', vatIdentified: true, franchise293B: true })).paperAllowed).toBe(true)
    expect(applied(euRecapitulativeStatement({ asOf: '2022-12-31', operation: 'serviceTaxedAtCustomer', vatIdentified: true, franchise293B: true })).paperAllowed).toBe(false)
    expect(applied(euRecapitulativeStatement({ asOf: '2023-01-01', operation: 'intraEuSupply', vatIdentified: true, franchise293B: true })).paperAllowed).toBe(false)
    expect(applied(euRecapitulativeStatement({ asOf: '2023-01-01', operation: 'serviceTaxedAtCustomer', vatIdentified: true, franchise293B: true })).paperAllowed).toBe(true)
    expect(applied(euRecapitulativeStatement({ asOf: '2024-12-31', operation: 'serviceTaxedAtCustomer', vatIdentified: true, franchise293Bbis: true })).paperAllowed).toBe(false)
    expect(applied(euRecapitulativeStatement({ asOf: '2025-01-01', operation: 'serviceTaxedAtCustomer', vatIdentified: true, franchise293Bbis: true })).paperAllowed).toBe(true)
  })
  it('stays in force after 2027 (ordonnance 2025-1247, art. 15)', () => {
    const r = applied(euRecapitulativeStatement({ asOf: '2027-01-01', operation: 'serviceTaxedAtCustomer', vatIdentified: true }))
    expect(r).toMatchObject({ statement: 'services', version: 'Cgi289b2025_01_01', dueDate: '2027-02-11' })
  })
})

describe('vatFormalityFine (CGI art. 1788 A)', () => {
  it('has no rule before 2022', () => {
    expect(vatFormalityFine({ asOf: '2021-12-31', breach: 'statementLate' }).applicable).toBe(false)
  })
  it('fines a late statement 750 €, 1 500 € after a formal notice, until 2030-06-30', () => {
    expect(applied(vatFormalityFine({ asOf: '2022-01-01', breach: 'statementLate' })).fineCents).toBe(eur(750))
    expect(applied(vatFormalityFine({ asOf: '2027-01-01', breach: 'statementLate', formalNoticeIgnored: true }))).toMatchObject({ fineCents: eur(1500), version: 'Cgi1788a2027_01_01' })
    expect(applied(vatFormalityFine({ asOf: '2030-07-01', breach: 'statementLate' }))).toMatchObject({ provided: false, fineCents: 0 })
  })
  it('fines 15 € per error in the statements, 1 500 € at most', () => {
    expect(applied(vatFormalityFine({ asOf: '2025-05-01', breach: 'statementErrors', count: 3 })).fineCents).toBe(eur(45))
    expect(applied(vatFormalityFine({ asOf: '2025-05-01', breach: 'statementErrors', count: 101 })).fineCents).toBe(eur(1500))
    expect(applied(vatFormalityFine({ asOf: '2024-01-01', breach: 'registerErrors', count: 200 })).fineCents).toBe(eur(3000))
  })
  it('adds the information breach from 2030-07-01', () => {
    expect(applied(vatFormalityFine({ asOf: '2030-06-30', breach: 'informationBreach', count: 2 })).provided).toBe(false)
    expect(applied(vatFormalityFine({ asOf: '2030-07-01', breach: 'informationBreach', count: 2 })).fineCents).toBe(eur(30))
  })
  it('fines 5 % of the undeclared deductible VAT, prorated for a self-supply, above 2^31 cents', () => {
    expect(applied(vatFormalityFine({ asOf: '2026-12-31', breach: 'undeclaredVat', deductibleCents: eur(2000) })).fineCents).toBe(eur(100))
    expect(applied(vatFormalityFine({ asOf: '2027-01-01', breach: 'undeclaredVat', deductibleCents: eur(2000), selfSupply: true, untaxedCostsCents: eur(25000), baseCents: eur(100000) })).fineCents).toBe(eur(25))
    expect(applied(vatFormalityFine({ asOf: '2031-01-01', breach: 'undeclaredVat', deductibleCents: 25 * TWO_POW_31 })).fineCents).toBe(5 * TWO_POW_31 / 4)
    expect(applied(vatFormalityFine({ asOf: '2026-06-01', breach: 'shortagesOrSurpluses', computedVatCents: eur(1000) })).fineCents).toBe(eur(800))
  })
})

describe('serviceCustomerTreatedAsTaxable (CGI art. 259-0)', () => {
  it('treats a taxable person and an identified non-taxable legal person as taxable', () => {
    expect(applied(serviceCustomerTreatedAsTaxable({ asOf: '2010-01-01', customer: 'taxable' })).treatedAsTaxable).toBe(true)
    expect(applied(serviceCustomerTreatedAsTaxable({ asOf: '2026-12-31', customer: 'nonTaxableLegalPerson', vatIdentified: true })).treatedAsTaxable).toBe(true)
    expect(applied(serviceCustomerTreatedAsTaxable({ asOf: '2026-12-31', customer: 'nonTaxableLegalPerson' })).treatedAsTaxable).toBe(false)
    expect(applied(serviceCustomerTreatedAsTaxable({ asOf: '2026-12-31', customer: 'individual', vatIdentified: true })).treatedAsTaxable).toBe(false)
  })
  it('has no rule before 2010 nor from 2027, when the CIBS takes over', () => {
    expect(serviceCustomerTreatedAsTaxable({ asOf: '2009-12-31', customer: 'taxable' }).applicable).toBe(false)
    expect(serviceCustomerTreatedAsTaxable({ asOf: '2027-01-01', customer: 'taxable' }).applicable).toBe(false)
  })
})

describe('nonUnionOssScheme (CGI art. 298 sexdecies F)', () => {
  it('has no rule before 2021-07-01', () => {
    expect(nonUnionOssScheme({ asOf: '2021-06-30', establishedInEu: false }).applicable).toBe(false)
  })
  it('is open to a supplier not established in the EU, quarter by quarter', () => {
    expect(applied(nonUnionOssScheme({ asOf: '2021-07-01', establishedInEu: false }))).toMatchObject({ eligible: true, periodStart: '2021-07-01', periodEnd: '2021-09-30', returnEvenWithoutSupplies: true })
    expect(applied(nonUnionOssScheme({ asOf: '2025-11-30', establishedInEu: true })).eligible).toBe(false)
    expect(applied(nonUnionOssScheme({ asOf: '2025-11-30', establishedInEu: false, customerNonTaxableInEu: false })).eligible).toBe(false)
  })
  it('keeps the register ten years until 2026, no register rule from 2027', () => {
    expect(applied(nonUnionOssScheme({ asOf: '2026-12-31', establishedInEu: false })).registerKeptUntil).toBe('2036-12-31')
    expect(applied(nonUnionOssScheme({ asOf: '2027-01-01', establishedInEu: false }))).toMatchObject({ eligible: true, registerKeptUntil: null })
  })
  it('lets a later return correct one within three years', () => {
    expect(applied(nonUnionOssCorrectionDeadline({ asOf: '2027-01-31', initialDueDate: '2024-01-31' }))).toMatchObject({ lastDay: '2027-01-31', inTime: true })
    expect(applied(nonUnionOssCorrectionDeadline({ asOf: '2027-02-01', initialDueDate: '2024-01-31' })).inTime).toBe(false)
  })
})

describe('euGoodsRegister (CGI art. 286 quater; CIBS L216-42 and L216-43)', () => {
  it('has no rule before 2020', () => {
    expect(euGoodsRegister({ asOf: '2019-12-31', situation: 'processing' }).applicable).toBe(false)
  })
  it('asks for the registers of 286 quater until 2026', () => {
    for (const situation of ['sentForTemporaryUseOrWorks', 'callOffStockSent', 'callOffStockReceived', 'processing', 'worksOnGoodsReceived'] as const) {
      expect(applied(euGoodsRegister({ asOf: '2026-12-31', situation })).required).toBe(true)
    }
  })
  it('moves goods sent to CIBS L216-42 from 2027, call-off stock until 2028-06-30', () => {
    const r = applied(euGoodsRegister({ asOf: '2027-01-01', situation: 'sentForTemporaryUseOrWorks' }))
    expect(r.required).toBe(true)
    expect(r.sources.map((s) => s.label)).toEqual(['CIBS, art. L216-42'])
    expect(applied(euGoodsRegister({ asOf: '2028-06-30', situation: 'callOffStockSent' })).required).toBe(true)
    expect(applied(euGoodsRegister({ asOf: '2028-07-01', situation: 'callOffStockSent' })).required).toBe(false)
  })
  it('keeps 286 quater, II after 2027 and adds CIBS L216-43; received call-off stock until 2027-06-30', () => {
    expect(applied(euGoodsRegister({ asOf: '2027-01-01', situation: 'processing' })).sources.map((s) => s.label)).toEqual(['CGI, art. 286 quater', 'CIBS, art. L216-43'])
    expect(applied(euGoodsRegister({ asOf: '2027-06-30', situation: 'callOffStockReceived' })).required).toBe(true)
    expect(applied(euGoodsRegister({ asOf: '2027-07-01', situation: 'callOffStockReceived' })).required).toBe(false)
    expect(applied(euGoodsRegister({ asOf: '2027-07-01', situation: 'worksOnGoodsReceived' })).required).toBe(true)
  })
})

describe('euVatRefundClaim (CGI art. 289 D; ann. II art. 242-0 R, T and U)', () => {
  it('has no rule before 2018-10-10', () => {
    expect(euVatRefundClaim({ asOf: '2018-10-09', periodStart: '2018-07-01', vatCents: eur(500) }).applicable).toBe(false)
  })
  it('gives 30 September of the next year, the period and the 400 € or 50 € minimum', () => {
    expect(applied(euVatRefundClaim({ asOf: '2025-12-31', periodStart: '2025-01-01', vatCents: eur(50) }))).toMatchObject({ canClaim: true, lastDay: '2026-09-30', periodAllowed: true, minimumCents: eur(50), minimumReached: true, copyRequired: null })
    expect(applied(euVatRefundClaim({ asOf: '2026-03-31', periodStart: '2026-01-01', vatCents: eur(399.99) }))).toMatchObject({ lastDay: '2027-09-30', periodAllowed: true, minimumCents: eur(400), minimumReached: false })
    expect(applied(euVatRefundClaim({ asOf: '2026-02-28', periodStart: '2026-01-01', vatCents: eur(1000) })).periodAllowed).toBe(false)
    expect(applied(euVatRefundClaim({ asOf: '2026-12-31', periodStart: '2026-12-01', vatCents: eur(60) })).periodAllowed).toBe(true)
  })
  it('asks for the copy of an invoice from 1 000 €, 250 € for fuel, above 2^31 cents', () => {
    expect(applied(euVatRefundClaim({ asOf: '2026-06-30', periodStart: '2026-04-01', vatCents: TWO_POW_31, invoiceBaseCents: eur(1000) }))).toMatchObject({ copyRequired: true, minimumReached: true })
    expect(applied(euVatRefundClaim({ asOf: '2026-06-30', periodStart: '2026-04-01', vatCents: eur(500), invoiceBaseCents: eur(999.99) })).copyRequired).toBe(false)
    expect(applied(euVatRefundClaim({ asOf: '2026-06-30', periodStart: '2026-04-01', vatCents: eur(500), invoiceBaseCents: eur(250), fuel: true })).copyRequired).toBe(true)
  })
  it('stays in force after 2027 and refuses a company not established in France', () => {
    expect(applied(euVatRefundClaim({ asOf: '2027-03-31', periodStart: '2027-01-01', vatCents: eur(500) })).canClaim).toBe(true)
    expect(applied(euVatRefundClaim({ asOf: '2027-03-31', periodStart: '2027-01-01', vatCents: eur(500), establishedInFrance: false })).canClaim).toBe(false)
  })
})

describe('ca3OperationLine: intra-EU trade and reverse charge (notice of the CA3)', () => {
  it.each([2025, 2026])('places each operation on its line (millésime %i)', (millesime) => {
    expect(ca3OperationLine({ millesime, operation: 'serviceFromNonEstablished' })).toMatchObject({ baseLine: 'A3', deductibleVatLine: null, dueVatLine: null })
    expect(ca3OperationLine({ millesime, operation: 'intraEuAcquisition' })).toMatchObject({ baseLine: 'B2', dueVatLine: '17' })
    expect(ca3OperationLine({ millesime, operation: 'purchaseFromNonEstablished283_1' })).toMatchObject({ baseLine: 'B4' })
    expect(ca3OperationLine({ millesime, operation: 'serviceToForeignCustomer' })).toMatchObject({ baseLine: 'E2' })
    expect(ca3OperationLine({ millesime, operation: 'distanceSaleTaxedElsewhere' })).toMatchObject({ baseLine: 'E3' })
    expect(ca3OperationLine({ millesime, operation: 'intraEuSupply' })).toMatchObject({ baseLine: 'F2' })
    expect(ca3OperationLine({ millesime, operation: 'import' })).toMatchObject({ baseLine: 'A4', deductibleVatLine: '24', dueVatLine: null })
  })
})
