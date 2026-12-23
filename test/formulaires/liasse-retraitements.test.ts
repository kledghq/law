import { describe, expect, it } from 'vitest'
import { form2033DMiscellaneous, form2058CVat, liasseAdjustmentLine } from '../../src/index.js'

function held<T extends { available: boolean }>(r: T): Extract<T, { available: true }> {
  expect(r.available).toBe(true)
  return r as Extract<T, { available: true }>
}

describe('lines of the adjustments (2033-B-SD, 2058-A-SD)', () => {
  it.each([2025, 2026])('places the adjustments of the simplified regime, millésime %i', (m) => {
    const line = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => held(liasseAdjustmentLine({ millesime: m, regime: 'simplified', adjustment }))
    expect(line('corporateTax').addBack).toBe(true)
    expect(line('finesAndPenalties')).toMatchObject({ line: '330', addBack: true })
    expect(line('carryBackClaim').addBack).toBe(false)
    expect(line('participationNetGain')).toMatchObject({ line: '350', dont: null, addBack: false })
    expect(line('participationNetLoss')).toMatchObject({ line: '330', addBack: true })
    expect(line('participationCostShare')).toMatchObject({ line: '330', dont: null, addBack: true })
  })

  it.each([2025, 2026])('places the long-term items of the 0 %% rate on the 2058-A, millésime %i', (m) => {
    const line = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => held(liasseAdjustmentLine({ millesime: m, regime: 'normal', adjustment }))
    expect(line('participationNetGain')).toMatchObject({ line: 'WH', dont: null, addBack: false })
    expect(line('participationNetLoss')).toMatchObject({ line: 'ZN', dont: null, addBack: true })
    expect(line('participationCostShare')).toMatchObject({ line: 'WQ', dont: 'M8', addBack: true })
  })

  it('places the adjustments of the normal regime', () => {
    const line = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => held(liasseAdjustmentLine({ millesime: 2026, regime: 'normal', adjustment }))
    expect(line('corporateTax')).toMatchObject({ line: 'I7', addBack: true })
    expect(line('carryBackClaim').addBack).toBe(false)
    expect(liasseAdjustmentLine({ millesime: 2024, regime: 'normal', adjustment: 'corporateTax' }).available).toBe(false)
  })
})

describe('2033-D cadre III and 2058-C VAT', () => {
  it('rounds the amounts, above 2^31 cents', () => {
    const r = held(form2033DMiscellaneous({ millesime: 2026, optionalContributionsCents: 100_050, madelinCents: 200_000, collectedVatCents: 3_000_000_049, deductibleVatCents: 2_500_000_050 }))
    expect(r.lines['381']).toBe(1001)
    expect(r.lines['374']).toBe(30_000_000)
    expect(r.lines['378']).toBe(25_000_001)
    expect(r.dontExceeds).toBe(true)
    const v = held(form2058CVat({ millesime: 2025, collectedVatCents: 3_000_000_050, deductibleVatCents: 2_200_000_000 }))
    expect(v.lines).toEqual({ YY: 30_000_001, YZ: 22_000_000 })
  })
})
