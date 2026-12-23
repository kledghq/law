import { describe, expect, it } from 'vitest'
import { fixedAssetFormBoxes } from '../../src/index.js'

function held<T extends { available: boolean }>(r: T): Extract<T, { available: true }> {
  expect(r.available).toBe(true)
  return r as Extract<T, { available: true }>
}

describe('fixedAssetFormBoxes (2054-SD, 2055-SD, 2033-C-SD)', () => {
  it.each([2025, 2026])('gives the boxes of each line, millésime %i', (millesime) => {
    const t2054 = held(fixedAssetFormBoxes({ millesime, table: '2054' })).lines
    expect(t2054).toHaveLength(20)
    expect(t2054[0]).toEqual({ line: 'establishment', boxes: { opening: 'CZ', revaluation: 'D8', increase: 'D9', transferOut: 'IN', disposal: 'C0', closing: 'D0', origin: 'D7' } })
    expect(t2054.find((l) => l.line === 'grandTotal')?.boxes.origin).toBe('0M')
    const t2055 = held(fixedAssetFormBoxes({ millesime, table: '2055' })).lines
    expect(t2055.find((l) => l.line === 'goodwill')?.boxes).toEqual({ opening: 'RE', allowance: 'RF', decrease: 'RI', closing: 'RJ' })
    const assets = held(fixedAssetFormBoxes({ millesime, table: '2033C-assets' })).lines
    expect(assets.find((l) => l.line === 'financial')?.boxes).toEqual({ opening: '480', increase: '482', decrease: '484', closing: '486' })
    const depreciation = held(fixedAssetFormBoxes({ millesime, table: '2033C-depreciation' })).lines
    expect(depreciation.find((l) => l.line === 'goodwill')?.boxes).toEqual({ opening: '495', allowance: '497', decrease: '498', closing: '499' })
  })
  it('holds no other millésime', () => {
    expect(fixedAssetFormBoxes({ millesime: 2024, table: '2054' }).available).toBe(false)
  })
})
