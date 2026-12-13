import { describe, expect, it } from 'vitest'
import { vatDeductionExclusion, type Applicable, type Dated } from '../src/index.js'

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
