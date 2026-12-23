import { describe, expect, it } from 'vitest'
import { form2059DReserveRates, valueAddedBoxes } from '../../src/index.js'

const boxes = (r: { available: boolean }) => {
  if (!r.available) throw new Error('form not held')
  return (r as unknown as { boxes: { box: string; conditional: boolean }[] }).boxes
}

describe('valueAddedBoxes (2032-NOT-SD, 2033-NOT-SD)', () => {
  it('2059-E 2026: sales, disposals, stocks, rents', () => {
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '706', balance: 'credit' }))).toEqual([{ box: 'OA', conditional: false }])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '757', balance: 'credit' }))).toEqual([
      { box: 'OL', conditional: true },
      { box: 'OH', conditional: true },
    ])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '6037', balance: 'credit' }))).toEqual([{ box: 'OD', conditional: false }])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '6037', balance: 'debit' }))).toEqual([{ box: 'OQ', conditional: false }])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '6132', balance: 'debit' }))).toEqual([
      { box: 'OR', conditional: true },
      { box: 'OS', conditional: true },
    ])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '641', balance: 'debit' }))).toEqual([])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '655', balance: 'debit' }))).toEqual([])
  })

  it('2059-E 2025: transferts de charges and the former exceptional accounts', () => {
    expect(boxes(valueAddedBoxes({ millesime: 2025, form: '2059-E', account: '791', balance: 'credit' }))).toEqual([
      { box: 'OT', conditional: true },
      { box: 'OI', conditional: true },
    ])
    expect(boxes(valueAddedBoxes({ millesime: 2025, form: '2059-E', account: '775', balance: 'credit' }))).toEqual([{ box: 'OL', conditional: true }])
    expect(boxes(valueAddedBoxes({ millesime: 2025, form: '2059-E', account: '7714', balance: 'credit' }))).toEqual([{ box: 'XT', conditional: true }])
  })

  it('2033-E: boxes by number, without the Case prefix', () => {
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2033-E', account: '707', balance: 'credit' }))).toEqual([{ box: '108', conditional: false }])
    expect(boxes(valueAddedBoxes({ millesime: 2026, form: '2033-E', account: '6122', balance: 'debit' }))).toEqual([{ box: '310', conditional: true }])
    expect(boxes(valueAddedBoxes({ millesime: 2025, form: '2033-E', account: '791', balance: 'credit' }))).toEqual([
      { box: '105', conditional: true },
      { box: '116', conditional: true },
    ])
  })

  it('a millésime not held, and bad inputs', () => {
    expect(valueAddedBoxes({ millesime: 2024, form: '2059-E', account: '706', balance: 'credit' })).toEqual({ available: false, millesime: 2024 })
    expect(() => valueAddedBoxes({ millesime: 2026, form: '2059-E', account: '07', balance: 'credit' })).toThrow(RangeError)
    // @ts-expect-error an unknown form
    expect(() => valueAddedBoxes({ millesime: 2026, form: '2058-A', account: '706', balance: 'credit' })).toThrow(RangeError)
  })
})

describe('form2059DReserveRates', () => {
  it('reads the five sub-accounts of the form', () => {
    for (const millesime of [2025, 2026]) {
      const r = form2059DReserveRates(millesime)
      expect(r.available).toBe(true)
      if (r.available) expect(r.ratesPercent).toEqual([10, 15, 18, 19, 25])
    }
    expect(form2059DReserveRates(2024)).toEqual({ available: false, millesime: 2024 })
  })
})
