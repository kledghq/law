import { describe, expect, it } from 'vitest'
import { vatDeductionExclusion, vatExemption, vatTerritory, type Applicable, type Dated } from '../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('vatDeductionExclusion', () => {
  const asOf = '2026-06-30'
  it('excludes passenger transport and the lodging of directors (5° and 2°)', () => {
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_transport' } }))).toMatchObject({ excluded: true, exclusionCase: 5, admissionPercent: 0 })
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_transport', publicOperatorOrStaffShuttle: true } })).excluded).toBe(false)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'free_lodging' } })).exclusionCase).toBe(2)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'free_lodging', caretaker: true } })).excluded).toBe(false)
  })

  it('excludes passenger cars, their rental and upkeep (6° and 10°), not rented-out cars', () => {
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_vehicle' } })).exclusionCase).toBe(6)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_vehicle' }, relatedService: true })).exclusionCase).toBe(10)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_vehicle', exception: 'rented_out' } })).excluded).toBe(false)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'passenger_vehicle_part' } })).exclusionCase).toBe(7)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'other' }, relatedService: true })).excluded).toBe(false)
  })

  it('excludes a private use above 90 % only', () => {
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'private_use', share: 0.9 } })).excluded).toBe(false)
    expect(applied(vatDeductionExclusion({ asOf, expense: { kind: 'private_use', share: 0.91 } })).exclusionCase).toBe(1)
  })

  it('has no rule before 2023', () => {
    expect(vatDeductionExclusion({ asOf: '2022-12-31', expense: { kind: 'passenger_transport' } }).applicable).toBe(false)
  })
})

describe('vatExemption', () => {
  it('exempts bank fees, not debt collection, under the CGI then the CIBS', () => {
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'money_transfer' } }))).toMatchObject({ exempt: true, provision: 'article 261 C, 1°, c du CGI', invoiceMention: 'Exonération de TVA, article 261 C, 1°, c du CGI' })
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'money_transfer', debtCollection: true } })).exempt).toBe(false)
    expect(applied(vatExemption({ asOf: '2027-01-01', operation: { kind: 'money_transfer' } }))).toMatchObject({ exempt: true, provision: 'article L. 213-140 du CIBS' })
  })

  it('exempts insurance and credit', () => {
    expect(applied(vatExemption({ asOf: '2026-12-31', operation: { kind: 'insurance' } })).provision).toBe('article 261 C, 2° du CGI')
    expect(applied(vatExemption({ asOf: '2027-06-30', operation: { kind: 'insurance_intermediation' } })).provision).toBe('article L. 213-129, 2° du CIBS')
    expect(applied(vatExemption({ asOf: '2027-06-30', operation: { kind: 'credit_management', byLender: false } })).exempt).toBe(false)
  })

  it('exempts training by a certified body and the universal postal service', () => {
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'vocational_training', certifiedPrivateBody: true } }))).toMatchObject({ exempt: true, invoiceMention: 'Exonération de TVA, article 261, 4, 4° a du CGI' })
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'vocational_training' } })).exempt).toBe(false)
    expect(applied(vatExemption({ asOf: '2027-01-01', operation: { kind: 'vocational_training', certifiedPrivateBody: true } })).provision).toBe('article L. 213-93 du CIBS')
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'universal_postal_service', byUniversalProvider: true } })).provision).toBe('article 261, 4, 11° du CGI')
    expect(applied(vatExemption({ asOf: '2027-06-30', operation: { kind: 'universal_postal_service', byUniversalProvider: false } })).exempt).toBe(false)
  })

  it('exempts bare rentals, parking excepted, with the option for premises', () => {
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'bare_rental' } }))).toMatchObject({ exempt: true, optionPossible: true, provision: 'article 261 D, 2° du CGI' })
    expect(applied(vatExemption({ asOf: '2026-06-30', operation: { kind: 'bare_rental', parking: true } })).exempt).toBe(false)
    expect(applied(vatExemption({ asOf: '2027-06-30', operation: { kind: 'bare_rental', land: true } }))).toMatchObject({ exempt: true, optionPossible: false })
  })

  it('has no rule before the texts held', () => {
    expect(vatExemption({ asOf: '2019-12-31', operation: { kind: 'insurance' } }).applicable).toBe(false)
  })
})

describe('vatTerritory', () => {
  it('leaves Guyane, Mayotte and Saint-Barthélemy outside, under the CGI then the CIBS', () => {
    expect(applied(vatTerritory({ asOf: '2026-06-30', place: 'guyane' })).vatApplies).toBe(false)
    expect(applied(vatTerritory({ asOf: '2026-06-30', place: 'saint_barthelemy' })).vatApplies).toBe(false)
    expect(applied(vatTerritory({ asOf: '2026-06-30', place: 'corsica' }))).toMatchObject({ vatApplies: true, taxationTerritory: null })
    expect(applied(vatTerritory({ asOf: '2027-01-01', place: 'mayotte' }))).toMatchObject({ vatApplies: false, taxationTerritory: null })
    expect(applied(vatTerritory({ asOf: '2027-01-01', place: 'monaco' }))).toMatchObject({ vatApplies: true, taxationTerritory: 'metropolitan' })
    expect(applied(vatTerritory({ asOf: '2027-01-01', place: 'martinique' })).taxationTerritory).toBe('guadeloupe_martinique')
  })
  it('has no rule before 2014', () => {
    expect(vatTerritory({ asOf: '2013-12-31', place: 'metropole' }).applicable).toBe(false)
  })
})
