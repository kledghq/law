import { describe, expect, it } from 'vitest'
import { fecDirectionConvention, fecEntryOrder, fecFieldSpec, fecFileName, fecHeaderErrors, fecLineErrors, isFecDate, isFecNumber } from '../../src/index.js'

function applicable<T extends { applicable: boolean }>(r: T): Extract<T, { applicable: true }> {
  expect(r.applicable).toBe(true)
  return r as Extract<T, { applicable: true }>
}

const HEADER = [
  'JournalCode',
  'JournalLib',
  'EcritureNum',
  'EcritureDate',
  'CompteNum',
  'CompteLib',
  'CompAuxNum',
  'CompAuxLib',
  'PieceRef',
  'PieceDate',
  'EcritureLib',
  'Debit',
  'Credit',
  'EcritureLet',
  'DateLet',
  'ValidDate',
  'Montantdevise',
  'Idevise',
]

describe('fecFieldSpec (LPF art. A47 A-1, VII and VIII)', () => {
  it('gives the 18 fields in order', () => {
    const r = applicable(fecFieldSpec({ asOf: '2025-12-31' }))
    expect(r.fields.map((f) => f.name)).toEqual(HEADER)
    expect(r.fields.filter((f) => f.optional).map((f) => f.rank)).toEqual([7, 8, 14, 15, 17, 18])
    expect(r.fields.filter((f) => f.type === 'date').map((f) => f.name)).toEqual(['EcritureDate', 'PieceDate', 'DateLet', 'ValidDate'])
    expect(r.fields.filter((f) => f.type === 'numeric').map((f) => f.name)).toEqual(['Debit', 'Credit', 'Montantdevise'])
    expect(r).toMatchObject({ separators: ['\t', '|'], dateFormat: 'AAAAMMJJ', decimalSeparator: ',', version: 'Lpfa47a1_2013_08_02' })
  })

  it('follows the regime and the presentation', () => {
    expect(applicable(fecFieldSpec({ asOf: '2025-12-31', presentation: 'amountDirection' })).fields.slice(11, 13).map((f) => f.name)).toEqual(['Montant', 'Sens'])
    const bnc = applicable(fecFieldSpec({ asOf: '2025-12-31', regime: 'bncCash' })).fields
    expect(bnc).toHaveLength(22)
    expect(bnc[12].name).toBe('Crédit')
    expect(bnc.slice(18).map((f) => f.name)).toEqual(['DateRglt', 'ModeRglt', 'NatOp', 'IdClient'])
    expect(applicable(fecFieldSpec({ asOf: '2025-12-31', regime: 'baCash' })).fields).toHaveLength(21)
    expect(applicable(fecFieldSpec({ asOf: '2025-12-31', regime: 'bncOrBaCommercial' })).fields.filter((f) => f.optional).map((f) => f.rank)).toEqual([1, 2, 5, 7, 8, 14, 15, 17, 18])
  })

  it('has no rule before 2 August 2013', () => {
    expect(fecFieldSpec({ asOf: '2013-08-01' })).toEqual({ applicable: false, asOf: '2013-08-01' })
  })
})

describe('fecHeaderErrors (VII 4°)', () => {
  it('accepts the names in order, and more zones after them', () => {
    expect(applicable(fecHeaderErrors({ asOf: '2025-12-31', header: [...HEADER, 'Analytique'] })).conforming).toBe(true)
  })

  it('reports swapped and missing names', () => {
    const header = [...HEADER.slice(0, 11), 'Credit', 'Debit', ...HEADER.slice(13, 16)]
    expect(applicable(fecHeaderErrors({ asOf: '2025-12-31', header })).mismatchedRanks).toEqual([12, 13, 17, 18])
  })
})

describe('fecLineErrors (VII, X, XII)', () => {
  const line = ['VE', 'Ventes', '42', '20250115', '411000', 'Clients', '', '', 'F2025-001', '20250115', 'Facture 1', '1200,00', '0,00', '', '', '20250116', '', '']

  it('accepts a well-formed line', () => {
    expect(applicable(fecLineErrors({ asOf: '2025-12-31', fields: line })).errors).toEqual([])
  })

  it('reports blank, malformed, account and missing zones', () => {
    const bad = [...line.slice(0, 4), 'ABC', 'Clients', '', '', 'F1', '2025-01-15', '', '1 200,00', '0', '', '', '20250116']
    expect(applicable(fecLineErrors({ asOf: '2025-12-31', fields: bad })).errors).toEqual([
      { rank: 5, field: 'CompteNum', kind: 'accountNotInChart' },
      { rank: 10, field: 'PieceDate', kind: 'malformed' },
      { rank: 11, field: 'EcritureLib', kind: 'blank' },
      { rank: 12, field: 'Debit', kind: 'malformed' },
      { rank: 17, field: 'Montantdevise', kind: 'missingField' },
      { rank: 18, field: 'Idevise', kind: 'missingField' },
    ])
  })

  it('checks the Sens of the Montant and Sens presentation', () => {
    const withSens = (s: string) => [...line.slice(0, 11), '1200,00', s, ...line.slice(13)]
    expect(applicable(fecLineErrors({ asOf: '2025-12-31', presentation: 'amountDirection', fields: withSens('+1') })).errors).toEqual([])
    expect(applicable(fecLineErrors({ asOf: '2025-12-31', presentation: 'amountDirection', fields: withSens('+ 1') })).errors).toEqual([
      { rank: 13, field: 'Sens', kind: 'unknownDirection' },
    ])
  })

  it('reads dates and numbers as XII writes them', () => {
    expect(isFecDate('20240229')).toBe(true)
    expect(isFecDate('20250229')).toBe(false)
    expect(isFecNumber('-1234,56')).toBe(true)
    expect(isFecNumber('1234,56-')).toBe(true)
    expect(isFecNumber('21474836,49')).toBe(true)
    expect(isFecNumber('1234.56')).toBe(false)
    expect(isFecNumber('1 234,56')).toBe(false)
  })
})

describe('fecDirectionConvention (X)', () => {
  it('refuses a mix of the two conventions', () => {
    expect(applicable(fecDirectionConvention({ asOf: '2025-12-31', values: ['D', 'C'] })).conforming).toBe(true)
    expect(applicable(fecDirectionConvention({ asOf: '2025-12-31', values: ['D', '-1'] })).conforming).toBe(false)
  })
})

describe('fecEntryOrder (VII 1° and 3°)', () => {
  it('finds excluded entries, order, gaps and misnumbered openings', () => {
    const r = applicable(
      fecEntryOrder({
        asOf: '2025-12-31',
        entries: [
          { number: 1, validatedOn: '2025-03-01' },
          { number: 2, validatedOn: '2025-03-02' },
          { number: 4, validatedOn: '2025-02-01', opening: true },
          { number: 5, validatedOn: '2026-01-10', incomeExpenseClosing: true },
        ],
      }),
    )
    expect(r).toMatchObject({ conforming: false, excluded: [3], outOfValidationOrder: [2], sequenceBreaks: [2], misnumberedOpenings: [4] })
  })

  it('accepts openings first, then entries in validation order', () => {
    const r = applicable(
      fecEntryOrder({
        asOf: '2025-12-31',
        entries: [
          { number: 1, validatedOn: '2025-01-15', opening: true },
          { number: 2, validatedOn: '2025-01-15' },
          { number: 3, validatedOn: '2025-02-01' },
        ],
      }),
    )
    expect(r.conforming).toBe(true)
  })
})

describe('fecFileName (IX)', () => {
  it('names the file after the SIREN and the closing date', () => {
    expect(applicable(fecFileName({ siren: '123456789', closingDate: '2026-06-30' })).fileName).toBe('123456789FEC20260630')
    expect(() => fecFileName({ siren: '12345678', closingDate: '2026-06-30' })).toThrow(RangeError)
  })
})
