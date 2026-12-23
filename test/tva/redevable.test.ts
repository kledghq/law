import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  digitalServicePlace,
  distanceSalePlace,
  distanceSalesThreshold,
  ossCorrectionDeadline,
  ossScheme,
  importVatCollection,
  importVatOptionEligibility,
  importVatOptionPeriod,
  processorPrincipalLiability,
  servicePlace,
  vatLiablePerson,
  type VatLiableInput,
} from '../../src/api/tva/redevable.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const french: Omit<VatLiableInput, 'asOf' | 'operation'> = { supplierEstablishedInFrance: true, customerTaxable: true, customerIdentifiedInFrance: true }
const foreign = { ...french, supplierEstablishedInFrance: false }

describe('vatLiablePerson', () => {
  it('reverse-charges a B2B service of a supplier not established in France (CGI 283, 2)', () => {
    const r = applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'service_b2b', ...foreign }))
    expect(r).toMatchObject({ liable: 'customer', reverseCharge: true, supplierJointlyLiable: false, version: 'Cgi283_2026_03_14' })
    expect(r.sources).toEqual([{ label: 'CGI, art. 283, 2', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000051214570' }])
  })
  it('leaves the French supplier liable', () => {
    const r = applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'service_b2b', ...french }))
    expect(r).toMatchObject({ liable: 'supplier', reverseCharge: false })
    expect(r.sources[0]?.label).toBe('CGI, art. 283, 1')
  })
  it('needs a French VAT number of the customer for goods of a foreign supplier (283, 1, second paragraph)', () => {
    expect(applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'goods', ...foreign })).reverseCharge).toBe(true)
    expect(applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'goods', ...foreign, customerIdentifiedInFrance: false })).reverseCharge).toBe(false)
  })
  it('reverse-charges intra-EU acquisitions, the seller jointly liable when the acquirer is abroad (2 bis)', () => {
    expect(applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'intra_eu_acquisition', ...foreign }))).toMatchObject({ reverseCharge: true, supplierJointlyLiable: false })
    expect(applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'intra_eu_acquisition', ...foreign, customerEstablishedInFrance: false })).supplierJointlyLiable).toBe(true)
  })
  it('reverse-charges construction subcontracting between French businesses (2 nonies)', () => {
    const r = applied(vatLiablePerson({ asOf: '2014-01-01', operation: 'construction_subcontracting', ...french }))
    expect(r).toMatchObject({ reverseCharge: true, version: 'Cgi283_2014_01_01' })
    expect(r.sources[0]?.label).toBe('CGI, art. 283, 2 nonies')
    expect(applied(vatLiablePerson({ asOf: '2026-06-30', operation: 'construction_subcontracting', ...french, customerTaxable: false })).reverseCharge).toBe(false)
  })
  it('follows the versions of 2 septies', () => {
    expect(applied(vatLiablePerson({ asOf: '2019-12-31', operation: 'guarantees_of_origin', ...french })).reverseCharge).toBe(false)
    expect(applied(vatLiablePerson({ asOf: '2020-01-01', operation: 'guarantees_of_origin', ...french })).reverseCharge).toBe(true)
    expect(applied(vatLiablePerson({ asOf: '2026-03-13', operation: 'capacity_guarantees', ...french })).reverseCharge).toBe(true)
    expect(applied(vatLiablePerson({ asOf: '2026-03-14', operation: 'capacity_guarantees', ...french })).reverseCharge).toBe(false)
  })
  it('has no rule before 2014', () => {
    expect(vatLiablePerson({ asOf: '2013-12-31', operation: 'service_b2b', ...foreign }).applicable).toBe(false)
  })
  it('moves to the CIBS on 1 January 2027', () => {
    const r = applied(vatLiablePerson({ asOf: '2027-01-01', operation: 'service_b2b', ...foreign }))
    expect(r).toMatchObject({ liable: 'customer', reverseCharge: true, version: 'Cibsl2155_2027_01_01' })
    expect(r.sources[0]).toEqual({ label: 'CIBS, art. L215-5', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000054525595' })
    // No French VAT number needed any more
    expect(applied(vatLiablePerson({ asOf: '2027-01-01', operation: 'goods', ...foreign, customerIdentifiedInFrance: false })).reverseCharge).toBe(true)
    expect(applied(vatLiablePerson({ asOf: '2027-01-01', operation: 'service_b2b', ...foreign, smallUnidentifiedAcquirer: true })).reverseCharge).toBe(false)
    expect(applied(vatLiablePerson({ asOf: '2027-01-01', operation: 'other_service', ...foreign, customerTaxable: false })).reverseCharge).toBe(false)
    expect(applied(vatLiablePerson({ asOf: '2027-01-01', operation: 'other_service', ...foreign, customerTaxable: false, customerNonTaxableLegalPerson: true })).reverseCharge).toBe(true)
  })
  it('keeps construction subcontracting (L231-38) and 283, 2 septies in 2027, and nothing for the cases not held', () => {
    const r = applied(vatLiablePerson({ asOf: '2027-06-30', operation: 'construction_subcontracting', ...french }))
    expect(r).toMatchObject({ reverseCharge: true, version: 'Cibsl23138_2027_01_01' })
    expect(r.sources[0]?.label).toBe('CIBS, art. L231-38')
    expect(applied(vatLiablePerson({ asOf: '2027-06-30', operation: 'construction_subcontracting', ...foreign })).version).toBe('Cibsl2155_2027_01_01')
    expect(applied(vatLiablePerson({ asOf: '2027-06-30', operation: 'emission_allowances', ...french }))).toMatchObject({ reverseCharge: true, version: 'Cgi283_2026_03_14' })
    expect(vatLiablePerson({ asOf: '2027-06-30', operation: 'waste', ...french }).applicable).toBe(false)
    expect(vatLiablePerson({ asOf: '2027-06-30', operation: 'intra_eu_acquisition', ...foreign }).applicable).toBe(false)
  })
  it('refuses a day that is not one', () => {
    expect(() => vatLiablePerson({ asOf: '2026-02-30', operation: 'goods', ...french })).toThrow(RangeError)
  })
})

describe('processorPrincipalLiability', () => {
  it('needs more than half of the turnover', () => {
    expect(applied(processorPrincipalLiability({ asOf: '2026-06-30', processorTurnoverCents: 10_000_000, turnoverWithPrincipalCents: 5_000_000, principalKnew: true }))).toMatchObject({ moreThanHalf: false, jointlyLiable: false })
    expect(applied(processorPrincipalLiability({ asOf: '2026-06-30', processorTurnoverCents: 10_000_000, turnoverWithPrincipalCents: 5_000_001, principalKnew: true }))).toMatchObject({ moreThanHalf: true, jointlyLiable: true })
  })
  it('spares the principal that did not know', () => {
    expect(applied(processorPrincipalLiability({ asOf: '2026-06-30', processorTurnoverCents: 10_000_000, turnoverWithPrincipalCents: 8_000_000, principalKnew: false })).jointlyLiable).toBe(false)
  })
  it('handles turnovers above 2^31 cents, and moves to L217-7 in 2027', () => {
    expect(applied(processorPrincipalLiability({ asOf: '2026-12-31', processorTurnoverCents: 2 ** 33, turnoverWithPrincipalCents: 2 ** 32 + 1, principalKnew: true }))).toMatchObject({ jointlyLiable: true, version: 'Cgi283_2026_03_14' })
    const r = applied(processorPrincipalLiability({ asOf: '2027-01-01', processorTurnoverCents: 2 ** 33, turnoverWithPrincipalCents: 2 ** 32 + 1, principalKnew: true }))
    expect(r).toMatchObject({ jointlyLiable: true, version: 'Cibsl2177_2027_01_01' })
    expect(r.sources[0]?.label).toBe('CIBS, art. L217-7')
  })
  it('refuses fractions of a cent', () => {
    expect(() => processorPrincipalLiability({ asOf: '2026-06-30', processorTurnoverCents: 1.5, turnoverWithPrincipalCents: 1, principalKnew: true })).toThrow(RangeError)
  })
})

describe('importVatCollection', () => {
  it('is paid at customs until 2014', () => {
    expect(applied(importVatCollection({ asOf: '2014-12-31', importerTaxable: true, importerIdentified: true }))).toMatchObject({ onVatReturn: false, atCustoms: true, version: 'Cgi1695_2011_01_01' })
  })
  it('is self-assessed on option or authorisation from 2015 to 2021', () => {
    expect(applied(importVatCollection({ asOf: '2021-12-31', importerTaxable: true, importerIdentified: true })).onVatReturn).toBe(false)
    expect(applied(importVatCollection({ asOf: '2021-12-31', importerTaxable: true, importerIdentified: true, optionOrAuthorisation: true })).onVatReturn).toBe(true)
  })
  it('is self-assessed by every identified importer from 2022', () => {
    const r = applied(importVatCollection({ asOf: '2022-01-01', importerTaxable: true, importerIdentified: true }))
    expect(r).toMatchObject({ onVatReturn: true, atCustoms: false, version: 'Cgi1695_2022_01_01' })
    expect(r.sources).toEqual([{ label: 'CGI, art. 1695, I', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044983717' }])
    expect(applied(importVatCollection({ asOf: '2026-12-12', importerTaxable: false, importerIdentified: false }))).toMatchObject({ onVatReturn: false, atCustoms: true, version: 'Cgi1695_2023_12_31' })
  })
  it('still holds in 2027', () => {
    expect(applied(importVatCollection({ asOf: '2027-06-30', importerTaxable: true, importerIdentified: true })).onVatReturn).toBe(true)
  })
  it('has no rule before 2011', () => {
    expect(importVatCollection({ asOf: '2010-12-31', importerTaxable: true, importerIdentified: true }).applicable).toBe(false)
  })
})

describe('importVatOptionEligibility and importVatOptionPeriod', () => {
  it('asks four imports and three other conditions from 2017, or the AEO status', () => {
    const base = { asOf: '2019-06-30', establishedInEu: true, recordsSystem: true, noSeriousInfringement: true, solvent: true }
    expect(applied(importVatOptionEligibility({ ...base, importsLastTwelveMonths: 4 })).eligible).toBe(true)
    expect(applied(importVatOptionEligibility({ ...base, importsLastTwelveMonths: 3 })).eligible).toBe(false)
    expect(applied(importVatOptionEligibility({ asOf: '2019-06-30', establishedInEu: true, authorisedEconomicOperator: true })).eligible).toBe(true)
  })
  it('opened the option to every EU importer on 22 June 2016, and has none from 2022', () => {
    expect(applied(importVatOptionEligibility({ asOf: '2016-06-21', establishedInEu: true })).eligible).toBe(false)
    expect(applied(importVatOptionEligibility({ asOf: '2016-06-22', establishedInEu: true })).eligible).toBe(true)
    expect(applied(importVatOptionEligibility({ asOf: '2022-01-01', establishedInEu: true, authorisedEconomicOperator: true })).eligible).toBe(false)
  })
  it('runs from the first day of the next month to 31 December of the third year after', () => {
    expect(applied(importVatOptionPeriod({ asOf: '2015-03-15', requestOrDecision: '2015-03-15' }))).toMatchObject({ from: '2015-04-01', to: '2018-12-31' })
    expect(applied(importVatOptionPeriod({ asOf: '2019-12-31', requestOrDecision: '2019-12-31' }))).toMatchObject({ from: '2020-01-01', to: '2023-12-31' })
    expect(importVatOptionPeriod({ asOf: '2022-01-01', requestOrDecision: '2022-01-01' }).applicable).toBe(false)
    expect(importVatOptionPeriod({ asOf: '2014-12-31', requestOrDecision: '2014-12-31' }).applicable).toBe(false)
  })
})

describe('distanceSalesThreshold', () => {
  it('is 10 000 EUR, exceeded by one cent more in either year', () => {
    expect(applied(distanceSalesThreshold({ asOf: '2026-12-12', previousYearCents: 1_000_000, currentYearCents: 1_000_000 }))).toMatchObject({ thresholdCents: 1_000_000, exceeded: false, version: 'Cgi259d2025_01_01' })
    expect(applied(distanceSalesThreshold({ asOf: '2026-12-12', previousYearCents: 0, currentYearCents: 1_000_001 })).exceeded).toBe(true)
    expect(applied(distanceSalesThreshold({ asOf: '2026-12-12', previousYearCents: 2 ** 33, currentYearCents: 0 })).exceeded).toBe(true)
  })
  it('starts with the text of 31 December 2018 and moves to L232-16 in 2027', () => {
    expect(distanceSalesThreshold({ asOf: '2018-12-30', previousYearCents: 0, currentYearCents: 0 }).applicable).toBe(false)
    expect(applied(distanceSalesThreshold({ asOf: '2018-12-31', previousYearCents: 0, currentYearCents: 0 })).version).toBe('Cgi259d2018_12_31')
    const r = applied(distanceSalesThreshold({ asOf: '2027-01-01', previousYearCents: 1_000_001, currentYearCents: 0 }))
    expect(r).toMatchObject({ thresholdCents: 1_000_000, exceeded: true, version: 'Cibsl23216_2027_01_01' })
    expect(r.sources).toEqual([{ label: 'CIBS, art. L232-16', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000054524622' }])
  })
})

describe('distanceSalePlace', () => {
  const sale = { asOf: '2026-12-12', direction: 'from_france', previousYearCents: 300_000, currentYearCents: 900_000 } as const
  it('taxes in France under the threshold, at arrival above it or on option', () => {
    expect(applied(distanceSalePlace(sale))).toMatchObject({ inFrance: true, thresholdCents: 1_000_000, thresholdExceeded: false, version: 'Cgi258a2021_07_01' })
    expect(applied(distanceSalePlace({ ...sale, currentYearCents: 1_000_001 }))).toMatchObject({ inFrance: false, thresholdExceeded: true })
    expect(applied(distanceSalePlace({ ...sale, option: true })).inFrance).toBe(false)
    expect(applied(distanceSalePlace({ ...sale, establishedInOneMemberState: false })).inFrance).toBe(false)
  })
  it('taxes sales to France there above the threshold', () => {
    expect(applied(distanceSalePlace({ ...sale, direction: 'to_france' })).inFrance).toBe(false)
    expect(applied(distanceSalePlace({ ...sale, direction: 'to_france', currentYearCents: 2 ** 33 })).inFrance).toBe(true)
  })
  it('does not decide an excluded sale, nor a sale to France before 1 July 2021', () => {
    expect(applied(distanceSalePlace({ ...sale, excluded: true })).inFrance).toBeNull()
    expect(applied(distanceSalePlace({ ...sale, asOf: '2021-06-30', direction: 'to_france' })).inFrance).toBeNull()
  })
  it('used the threshold of the member state of arrival before 1 July 2021', () => {
    const old = { ...sale, asOf: '2021-06-30', previousYearCents: 6_000_000, currentYearCents: 10_000_000, arrivalStateThresholdCents: 10_000_000 }
    expect(applied(distanceSalePlace(old))).toMatchObject({ inFrance: true, thresholdCents: 10_000_000, version: 'Cgi258a2015_06_20' })
    expect(applied(distanceSalePlace({ ...old, currentYearCents: 10_000_001 })).inFrance).toBe(false)
  })
  it('moves to L232-18 in 2027', () => {
    const r = applied(distanceSalePlace({ ...sale, asOf: '2027-01-01' }))
    expect(r).toMatchObject({ inFrance: true, thresholdCents: 1_000_000, version: 'Cibsl23218_2027_01_01' })
    expect(r.sources[0]?.label).toBe('CIBS, art. L232-18')
    expect(applied(distanceSalePlace({ ...sale, asOf: '2027-01-01', currentYearCents: 1_000_001 }))).toMatchObject({ inFrance: false, thresholdExceeded: true })
    expect(applied(distanceSalePlace({ ...sale, asOf: '2027-01-01', direction: 'to_france', currentYearCents: 1_000_001 })).inFrance).toBe(true)
  })
})

describe('digitalServicePlace', () => {
  const service = { asOf: '2026-12-12', supplier: 'france_only', customer: 'other_member_state', previousYearCents: 0, currentYearCents: 999_999 } as const
  it('stays in France for a French supplier under the threshold', () => {
    expect(applied(digitalServicePlace(service)).inFrance).toBe(true)
    expect(applied(digitalServicePlace({ ...service, currentYearCents: 1_000_001 })).inFrance).toBe(false)
    expect(applied(digitalServicePlace({ ...service, option: true })).inFrance).toBe(false)
  })
  it('is in France for a customer living there, but for a small supplier of one other member state', () => {
    expect(applied(digitalServicePlace({ ...service, supplier: 'outside_eu', customer: 'france' })).inFrance).toBe(true)
    expect(applied(digitalServicePlace({ ...service, supplier: 'one_other_member_state', customer: 'france' })).inFrance).toBe(false)
    expect(applied(digitalServicePlace({ ...service, asOf: '2016-06-30', supplier: 'one_other_member_state', customer: 'france' })).inFrance).toBe(true)
  })
  it('has no rule held from 2027', () => {
    expect(digitalServicePlace({ ...service, asOf: '2027-01-01' }).applicable).toBe(false)
  })
})

describe('servicePlace', () => {
  it('locates a B2B service at the customer (CGI 259, 1°)', () => {
    const r = applied(servicePlace({ asOf: '2026-12-12', customerTaxable: true, seat: 'france' }))
    expect(r).toMatchObject({ inFrance: true, decidingParty: 'customer', version: 'Cgi259_2010_01_01' })
    expect(r.sources).toEqual([{ label: 'CGI, art. 259, 1°', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000021642728' }])
    expect(applied(servicePlace({ asOf: '2026-12-12', customerTaxable: true, seat: 'france', permanentEstablishment: 'abroad' })).inFrance).toBe(false)
    expect(applied(servicePlace({ asOf: '2026-12-12', customerTaxable: true, seat: 'abroad', permanentEstablishment: 'france' })).inFrance).toBe(true)
  })
  it('locates a B2C service at the supplier (CGI 259, 2°)', () => {
    expect(applied(servicePlace({ asOf: '2026-12-12', customerTaxable: false, seat: 'abroad' }))).toMatchObject({ inFrance: false, decidingParty: 'supplier' })
    expect(applied(servicePlace({ asOf: '2026-12-12', customerTaxable: false, seat: 'none', residenceInFrance: true })).inFrance).toBe(true)
  })
  it('moves to L211-92 and L211-93 in 2027', () => {
    const b2b = applied(servicePlace({ asOf: '2027-01-01', customerTaxable: true, seat: 'france' }))
    expect(b2b).toMatchObject({ inFrance: true, decidingParty: 'customer', version: 'Cibsl21192_2027_01_01' })
    expect(b2b.sources.map((s) => s.label)).toEqual(['CIBS, art. L211-92', 'CIBS, art. L211-31'])
    const b2c = applied(servicePlace({ asOf: '2027-01-01', customerTaxable: false, seat: 'abroad', permanentEstablishment: 'france' }))
    expect(b2c).toMatchObject({ inFrance: true, decidingParty: 'supplier', version: 'Cibsl21193_2027_01_01' })
  })
  it('has no rule before 2010', () => {
    expect(servicePlace({ asOf: '2009-12-31', customerTaxable: true, seat: 'france' }).applicable).toBe(false)
  })
})

describe('ossScheme', () => {
  it('has no rule before 2015-01-01', () => {
    expect(ossScheme({ asOf: '2014-12-31', operation: 'services', electronicService: true }).applicable).toBe(false)
  })
  it('takes only the electronic services until 2021-06-30', () => {
    const r = applied(ossScheme({ asOf: '2015-01-01', operation: 'services', electronicService: true }))
    expect(r).toMatchObject({ eligible: true, periodStart: '2015-01-01', periodEnd: '2015-03-31', version: 'Cgi298sexdeciesg2015_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000021642665')
    expect(applied(ossScheme({ asOf: '2018-05-15', operation: 'services' })).eligible).toBe(false)
    expect(applied(ossScheme({ asOf: '2021-06-30', operation: 'distanceSale' })).eligible).toBe(false)
  })
  it('takes the distance sales and every service to consumers from 2021-07-01', () => {
    const r = applied(ossScheme({ asOf: '2021-07-01', operation: 'distanceSale' }))
    expect(r).toMatchObject({ eligible: true, periodStart: '2021-07-01', periodEnd: '2021-09-30', version: 'Cgi298sexdeciesg2021_07_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000041471209')
    expect(applied(ossScheme({ asOf: '2027-11-30', operation: 'services' }))).toMatchObject({ eligible: true, periodStart: '2027-10-01', periodEnd: '2027-12-31' })
    expect(applied(ossScheme({ asOf: '2026-12-31', operation: 'services', establishedInConsumptionState: true })).eligible).toBe(false)
    expect(applied(ossScheme({ asOf: '2026-12-31', operation: 'services', customerNonTaxable: false })).eligible).toBe(false)
    expect(applied(ossScheme({ asOf: '2024-02-29', operation: 'facilitatedSupply', sameStateTransport: true }))).toMatchObject({ eligible: true, periodEnd: '2024-03-31' })
    expect(applied(ossScheme({ asOf: '2024-02-29', operation: 'facilitatedSupply' })).eligible).toBe(false)
  })
})

describe('ossCorrectionDeadline', () => {
  it('allows corrections for three years after the due date from 2021-07-01', () => {
    expect(applied(ossCorrectionDeadline({ asOf: '2027-04-30', initialDueDate: '2024-04-30' }))).toMatchObject({ provided: true, lastDay: '2027-04-30', inTime: true })
    expect(applied(ossCorrectionDeadline({ asOf: '2027-05-01', initialDueDate: '2024-04-30' })).inTime).toBe(false)
    expect(applied(ossCorrectionDeadline({ asOf: '2027-02-28', initialDueDate: '2024-02-29' }))).toMatchObject({ lastDay: '2027-02-28', inTime: true })
  })
  it('provides none in the version of 2015', () => {
    expect(applied(ossCorrectionDeadline({ asOf: '2021-06-30', initialDueDate: '2021-04-30' }))).toMatchObject({ provided: false, inTime: false })
    expect(ossCorrectionDeadline({ asOf: '2014-12-31', initialDueDate: '2014-10-31' }).applicable).toBe(false)
  })
})
