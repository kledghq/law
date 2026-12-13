import { describe, expect, it } from 'vitest'
import { fixedAssetCorrectionAccounts, form2052SalesLine, formBoxes, listedAccountFor } from '../src/index.js'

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

describe('2052-SD, sales line of an account', () => {
  const lines = (account: string, millesime = 2026) => {
    const r = form2052SalesLine({ millesime, account })
    if (!r.available) throw new Error('not available')
    return r.placements
  }
  it('splits production sold into goods and services', () => {
    for (const millesime of [2025, 2026]) {
      expect(lines('707', millesime)).toEqual([{ line: 'goodsForResale', boxes: { france: 'FA', exports: 'FB', total: 'FC' }, deducted: false, conditional: false }])
      expect(lines('7011', millesime)).toEqual([{ line: 'producedGoods', boxes: { france: 'FD', exports: 'FE', total: 'FF' }, deducted: false, conditional: false }])
      expect(lines('706', millesime)).toEqual([{ line: 'services', boxes: { france: 'FG', exports: 'FH', total: 'FI' }, deducted: false, conditional: false }])
    }
    expect(lines('703').map((p) => p.line)).toEqual(['producedGoods'])
    expect(lines('7083').map((p) => p.line)).toEqual(['services'])
  })
  it('subtracts the rebates on their line and leaves works to the preparer', () => {
    expect(lines('7097')).toEqual([{ line: 'goodsForResale', boxes: { france: 'FA', exports: 'FB', total: 'FC' }, deducted: true, conditional: false }])
    expect(lines('7092').map((p) => [p.line, p.deducted])).toEqual([['producedGoods', true]])
    expect(lines('704').map((p) => [p.line, p.conditional])).toEqual([['producedGoods', true], ['services', true]])
    expect(lines('7088').map((p) => [p.line, p.conditional])).toEqual([['services', true]])
  })
  it('gives no line to other accounts and none before 2025', () => {
    expect(lines('7093')).toEqual([])
    expect(lines('758')).toEqual([])
    expect(form2052SalesLine({ millesime: 2024, account: '707' }).available).toBe(false)
  })
})

describe('accounts of the list by what they record (provisions, State)', () => {
  const number = (role: Parameters<typeof listedAccountFor>[0], asOf: string) => {
    const r = listedAccountFor(role, asOf)
    if (!r.applicable) throw new Error('not applicable')
    return r.account
  }
  it('gives the regulated provisions and the allowances and reversals by nature', () => {
    for (const asOf of ['2025-01-01', '2026-12-13', '2019-01-01', '2024-12-31']) {
      expect(number('regulatedProvisions', asOf).number).toBe('14')
      expect(number('derogatoryDepreciation', asOf).number).toBe('145')
      expect(number('operatingProvisionAllowances', asOf).number).toBe('6815')
      expect(number('fixedAssetImpairmentReversals', asOf).number).toBe('7816')
      expect(number('regulatedProvisionAllowancesStocks', asOf).number).toBe('6873')
      expect(number('exceptionalImpairmentReversals', asOf).number).toBe('7876')
      expect(number('corporateIncomeTaxState', asOf).number).toBe('444')
      expect(number('turnoverTaxesState', asOf).number).toBe('445')
    }
    expect(number('regulatedProvisions', '2026-01-01')).toEqual({ number: '14', label: 'Provisions réglementées' })
    expect(listedAccountFor('regulatedProvisions', '2018-12-31').applicable).toBe(false)
  })
})

describe('depreciation and impairment accounts of a fixed asset (PCG 821-1 IR4, 1121-1)', () => {
  const of = (account: string) => {
    const r = fixedAssetCorrectionAccounts({ asOf: '2026-01-01', account })
    if (!r.applicable) throw new Error('not applicable')
    return [r.depreciation.map((a) => a.number), r.impairment.map((a) => a.number)]
  }
  it('repeats the digits of the asset account after 28 and 29', () => {
    expect(of('2154')).toEqual([['2815'], ['2915']])
    expect(of('207')).toEqual([['2807'], ['2907']])
    expect(of('261')).toEqual([[], ['2961']])
    expect(of('211')).toEqual([[], ['2911']])
    expect(of('2183')).toEqual([['2818'], ['2918']])
    expect(of('512')).toEqual([[], []])
    const r = fixedAssetCorrectionAccounts({ asOf: '2026-01-01', account: '2154' })
    expect(r.applicable && r.impairment[0]).toEqual({ number: '2915', label: 'Installations techniques, matériels et outillages industriels' })
    expect(fixedAssetCorrectionAccounts({ asOf: '2024-12-31', account: '2154' }).applicable).toBe(false)
  })
})
