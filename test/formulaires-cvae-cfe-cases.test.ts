import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../src/api/formulaires.js'
import { cvaeReference1330 } from '../src/index.js'

const E = 100
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('1330-CVAE-SD: boxes WW, A2, B6, A4 to A8, B1 to B4', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: single establishment, no group`, () => {
      const r = held(cvaeReference1330({ millesime, turnoverCents: 600_000 * E, boxes: { valueAddedCents: 120_000_50, establishmentEmployees: [4] } }))
      expect(r.boxes).toEqual({
        boxWW: null, cessationFilingDeadline: null, boxA2: 120_001, boxB6: null,
        boxA8: [4], boxB4: [], totalEmployees: 4, employeeSplitRequired: false,
      })
    })
    it(`millésime ${millesime}: group above 7 630 000 €, cessation, amounts above 2^31 cents`, () => {
      const r = held(cvaeReference1330({
        millesime, turnoverCents: 30_000_000 * E,
        boxes: { cessationDate: '2026-03-15', valueAddedCents: 25_000_000_40, groupTurnoversCents: [5_000_000 * E, 30_000_000 * E], establishmentEmployees: [4, 2], outsideEmployees: [3] },
      }))
      expect(r.boxes).toEqual({
        boxWW: '2026-03-15', cessationFilingDeadline: '2026-05-14', boxA2: 25_000_000, boxB6: 35_000_000,
        boxA8: [4, 2], boxB4: [3], totalEmployees: 9, employeeSplitRequired: true,
      })
    })
    it(`millésime ${millesime}: group below 7 630 000 €, no consolidation`, () => {
      const r = held(cvaeReference1330({ millesime, turnoverCents: 0, boxes: { groupTurnoversCents: [5_000_000 * E, 2_629_999 * E] } }))
      expect(r.boxes?.boxB6).toBeNull()
    })
  }
  it('no boxes without the input', () => {
    expect(held(cvaeReference1330({ millesime: 2026, turnoverCents: 0 })).boxes).toBeUndefined()
  })
})
