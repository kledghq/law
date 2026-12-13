import { describe, expect, it } from 'vitest'
import { formBoxes } from '../src/index.js'

describe('boxes of the statements (2050-SD to 2053-SD, 2033-A-SD, 2033-B-SD)', () => {
  it('gives the box of the result of the year', () => {
    for (const millesime of [2025, 2026]) {
      const year = (table: Parameters<typeof formBoxes>[0]['table']) => {
        const r = formBoxes({ millesime, table })
        if (!r.available) throw new Error('not available')
        return r.resultOfTheYear
      }
      expect(year('2051')).toBe('DI')
      expect(year('2033-A')).toBe('136')
      expect(year('2053')).toBe('HN')
      expect(year('2033-B')).toBe('310')
      expect(year('2050')).toBeNull()
      expect(year('2052')).toBeNull()
    }
  })

  it('gives the result boxes with the boxes their line names', () => {
    const r = formBoxes({ millesime: 2026, table: '2052' })
    if (!r.available) throw new Error('not available')
    expect(r.results).toEqual([
      { box: 'GG', plus: ['FR'], minus: ['GF'] },
      { box: 'GV', plus: ['GP'], minus: ['GU'] },
      { box: 'GW', plus: ['FR', 'GH', 'GP'], minus: ['GF', 'GI', 'GU'] },
    ])
    const b = formBoxes({ millesime: 2026, table: '2033-B' })
    if (!b.available) throw new Error('not available')
    expect(b.results).toEqual([
      { box: '270', plus: ['232'], minus: ['264'] },
      { box: '310', plus: ['232', '280', '290'], minus: ['264', '294', '300', '306'] },
    ])
    const e = formBoxes({ millesime: 2026, table: '2053' })
    if (!e.available) throw new Error('not available')
    expect(e.results).toEqual([
      { box: 'HI', plus: ['HD'], minus: ['HH'] },
      { box: 'HN', plus: ['HL'], minus: ['HM'] },
    ])
  })

  it('marks the "dont" boxes with the box they are part of', () => {
    const p = formBoxes({ millesime: 2026, table: '2051' })
    if (!p.available) throw new Error('not available')
    expect(p.boxes.find((b) => b.box === 'EK')).toEqual({ box: 'EK', role: 'of', of: 'DC', column: 'liabilities' })
    expect(p.boxes.filter((b) => b.role === 'of').map((b) => b.box)).toEqual(['EK', 'B1', 'EJ', 'EI'])
    const a = formBoxes({ millesime: 2026, table: '2033-A' })
    if (!a.available) throw new Error('not available')
    expect(a.boxes.filter((b) => b.role === 'of').map((b) => [b.box, b.of])).toEqual([['131', '132'], ['169', '172']])
    expect(a.boxes.find((b) => b.box === '012')).toMatchObject({ role: 'amount', column: 'depreciation' })
  })

  it('follows the boxes of each millésime', () => {
    const boxes = (millesime: number, table: Parameters<typeof formBoxes>[0]['table']) => {
      const r = formBoxes({ millesime, table })
      if (!r.available) throw new Error('not available')
      return r.boxes.map((b) => b.box)
    }
    expect(boxes(2025, '2053')).toContain('HA')
    expect(boxes(2026, '2053')).not.toContain('HA')
    expect(boxes(2026, '2051')).toContain('D1')
    expect(boxes(2025, '2051')).not.toContain('D1')
    expect(boxes(2025, '2050')).toContain('AY')
    expect(boxes(2026, '2050')).not.toContain('AY')
    expect(boxes(2026, '2050')).toContain('1A')
    expect(boxes(2026, '2052')).toContain('G3')
    expect(boxes(2026, '2033-B')).toContain('380')
    expect(boxes(2025, '2033-B')).not.toContain('380')
    expect(formBoxes({ millesime: 2024, table: '2051' }).available).toBe(false)
  })
})
