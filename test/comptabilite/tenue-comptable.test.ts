import { describe, expect, it } from 'vitest'
import {
  booksKept,
  centralisationPeriods,
  closingInventory,
  commercialAcquisitionCost,
  commercialProductionCost,
  durableImpairment,
  entryCanChange,
  entryIsBalanced,
  entryMentions,
  fiscalYearLength,
  inventoryDeadline,
  inventoryValue,
  isSubdivisionOf,
  ledgerMatchesJournal,
  liabilityToRecognise,
  openingMatchesClosing,
  provisionRequired,
  provisionReversal,
  provisionsWithoutProfit,
  recordingChronology,
  resultAllocationAccount,
  resultOfTheYear,
  summaryPieceAllowed,
} from '../../src/index.js'

const TWO_POW_31 = 2 ** 31

function applicable<T extends { applicable: boolean }>(r: T): Extract<T, { applicable: true }> {
  expect(r.applicable).toBe(true)
  return r as Extract<T, { applicable: true }>
}

describe('entryIsBalanced (PCG art. 1031-1)', () => {
  it('balances to the cent', () => {
    const r = entryIsBalanced([
      { debitCents: 120_000, creditCents: 0 },
      { debitCents: 0, creditCents: 100_000 },
      { debitCents: 0, creditCents: 20_000 },
    ])
    expect(r).toMatchObject({ balanced: true, totalDebitCents: 120_000, totalCreditCents: 120_000 })
    expect(r.sources[0].label).toBe('PCG, art. 1031-1')
    expect(entryIsBalanced([{ debitCents: 10_000, creditCents: 0 }, { debitCents: 0, creditCents: 9_999 }]).balanced).toBe(false)
  })

  it('wants two lines and some amount', () => {
    expect(entryIsBalanced([{ debitCents: 5_000, creditCents: 5_000 }])).toMatchObject({ balanced: false, atLeastTwoLines: false })
    expect(entryIsBalanced([{ debitCents: 0, creditCents: 0 }, { debitCents: 0, creditCents: 0 }])).toMatchObject({ balanced: false, noAmount: true })
  })

  it('sums beyond 2^31 cents', () => {
    const r = entryIsBalanced([{ debitCents: TWO_POW_31 + 1, creditCents: 0 }, { debitCents: 0, creditCents: TWO_POW_31 + 1 }])
    expect(r.balanced).toBe(true)
    expect(r.totalDebitCents).toBe(TWO_POW_31 + 1)
  })

  it('refuses amounts that are not whole cents', () => {
    expect(() => entryIsBalanced([{ debitCents: 1.5, creditCents: 0 }])).toThrow(RangeError)
  })
})

describe('entryCanChange (PCG art. 1031-3)', () => {
  it('lets a draft change, never a validated entry', () => {
    expect(entryCanChange({ validated: false })).toMatchObject({ final: false, canModify: true, canDelete: true })
    expect(entryCanChange({ validated: true })).toMatchObject({ final: true, canModify: false, canDelete: false })
  })

  it('makes a paper entry final at once', () => {
    expect(entryCanChange({ validated: false, computerised: false }).final).toBe(true)
  })
})

describe('recordingChronology (Code de commerce art. L123-12, al. 1)', () => {
  it('finds entries dated before the previous one', () => {
    const r = applicable(recordingChronology({ asOf: '2025-12-31', dates: ['2025-01-02', '2025-01-10', '2025-01-05', '2025-02-01'] }))
    expect(r).toMatchObject({ chronological: false, outOfOrder: [2], version: 'Ccoml12312_2000_09_21' })
    expect(applicable(recordingChronology({ asOf: '2025-12-31', dates: ['2025-01-02', '2025-01-02'] })).chronological).toBe(true)
  })

  it('has no rule before 21 September 2000', () => {
    expect(recordingChronology({ asOf: '2000-09-20', dates: [] })).toEqual({ applicable: false, asOf: '2000-09-20' })
  })
})

describe('inventoryDeadline and fiscalYearLength (Code de commerce art. L123-12, al. 2)', () => {
  it('brings the inventory back within twelve months', () => {
    expect(applicable(inventoryDeadline({ previousInventory: '2024-12-31', inventoryDate: '2025-12-31' }))).toMatchObject({ lastDay: '2025-12-31', inTime: true })
    expect(applicable(inventoryDeadline({ previousInventory: '2024-12-31', inventoryDate: '2026-01-01' })).inTime).toBe(false)
    expect(applicable(inventoryDeadline({ previousInventory: '2024-02-29', inventoryDate: '2025-02-28' })).lastDay).toBe('2025-02-28')
  })

  it('asks a long fiscal year for an interim inventory, without capping it', () => {
    expect(applicable(fiscalYearLength({ start: '2025-01-01', end: '2025-12-31' }))).toMatchObject({ withinTwelveMonths: true, interimInventoryRequired: false })
    expect(applicable(fiscalYearLength({ start: '2024-03-01', end: '2025-12-31' }))).toMatchObject({
      withinTwelveMonths: false,
      interimInventoryRequired: true,
      inventoryDueBy: '2025-02-28',
    })
    expect(applicable(fiscalYearLength({ start: '2025-01-01', end: '2026-01-01' })).interimInventoryRequired).toBe(true)
    expect(() => fiscalYearLength({ start: '2025-01-01', end: '2024-12-31' })).toThrow(RangeError)
  })
})

describe('openingMatchesClosing (Code de commerce art. L123-19; PCG art. 112-2)', () => {
  const closing = { '101000': -1_000_000, '120000': -TWO_POW_31, '512000': TWO_POW_31 + 1_000_000 }

  it('matches account by account, before allocation', () => {
    const r = applicable(openingMatchesClosing({ asOf: '2026-01-01', closing, opening: { ...closing } }))
    expect(r).toMatchObject({ matches: true, mismatches: [], beforeAllocation: true })
    expect(r.sources.map((s) => s.label)).toEqual(['Code de commerce, art. L123-19', 'PCG, art. 112-2'])
  })

  it('reports a result moved to 110 in the opening entry', () => {
    const r = applicable(openingMatchesClosing({ asOf: '2026-01-01', closing, opening: { '101000': -1_000_000, '110000': -TWO_POW_31, '512000': TWO_POW_31 + 1_000_000 } }))
    expect(r.matches).toBe(false)
    expect(r.beforeAllocation).toBe(false)
    expect(r.mismatches).toEqual([
      { account: '110000', closingCents: 0, openingCents: -TWO_POW_31 },
      { account: '120000', closingCents: -TWO_POW_31, openingCents: 0 },
    ])
  })

  it('has no rule before 2016', () => {
    expect(openingMatchesClosing({ asOf: '2015-12-31', closing, opening: closing }).applicable).toBe(false)
  })
})

describe('L123-20: provisions without profit, liabilities known after the closing', () => {
  it('books every necessary provision', () => {
    expect(applicable(provisionsWithoutProfit({ asOf: '2025-12-31', necessaryCents: 3_000_000_000, resultBeforeCents: 1_000_000_000 }))).toMatchObject({
      toBookCents: 3_000_000_000,
      resultAfterCents: -2_000_000_000,
    })
  })

  it('takes a liability born before the closing and known before the accounts', () => {
    expect(applicable(liabilityToRecognise({ closingDate: '2025-12-31', arisenOn: '2025-12-15', knownOn: '2026-03-31', accountsDrawnUpOn: '2026-03-31' })).recognise).toBe(true)
    expect(applicable(liabilityToRecognise({ closingDate: '2025-12-31', arisenOn: '2026-01-01', knownOn: '2026-01-02', accountsDrawnUpOn: '2026-03-31' })).recognise).toBe(false)
    expect(liabilityToRecognise({ closingDate: '2015-12-31', arisenOn: '2015-12-01', knownOn: '2016-01-02', accountsDrawnUpOn: '2016-03-31' }).applicable).toBe(false)
  })
})

describe('Books (Code de commerce art. R123-173 to R123-177)', () => {
  it('lists what the books lack', () => {
    expect(applicable(booksKept({ asOf: '2026-01-01', journal: true, ledger: false, electronic: true, identifiedAndDated: false })).shortfalls).toEqual([
      'noLedger',
      'notIdentifiedAndDated',
    ])
    expect(applicable(booksKept({ asOf: '2026-01-01', journal: true, ledger: true, electronic: false, identifiedAndDated: false })).compliant).toBe(true)
    expect(booksKept({ asOf: '2015-12-31', journal: true, ledger: true, electronic: false, identifiedAndDated: false }).applicable).toBe(false)
  })

  it('lists the mentions an entry lacks', () => {
    expect(applicable(entryMentions({ asOf: '2026-01-01', origin: true, content: false, imputation: true, pieceReference: false })).missing).toEqual([
      'content',
      'pieceReference',
    ])
  })

  it('summarises operations of one day only', () => {
    const op = (date: string) => ({ date, sameNature: true, samePlace: true })
    expect(applicable(summaryPieceAllowed({ asOf: '2026-03-02', operations: [op('2026-03-02'), op('2026-03-02')] })).allowed).toBe(true)
    expect(applicable(summaryPieceAllowed({ asOf: '2026-03-03', operations: [op('2026-03-02'), op('2026-03-03')] })).allowed).toBe(false)
  })

  it('compares the ledger with the journal', () => {
    const big = TWO_POW_31 + 1
    expect(applicable(ledgerMatchesJournal({ asOf: '2025-12-31', journalDebitCents: big, journalCreditCents: big, ledgerDebitCents: big, ledgerCreditCents: big })).matches).toBe(true)
    expect(applicable(ledgerMatchesJournal({ asOf: '2025-12-31', journalDebitCents: 100, journalCreditCents: 100, ledgerDebitCents: 90, ledgerCreditCents: 90 })).matches).toBe(false)
  })

  it('centralises at least once a month', () => {
    const r = applicable(
      centralisationPeriods({
        asOf: '2026-06-30',
        periods: [
          { start: '2026-01-01', end: '2026-03-31' },
          { start: '2026-05-01', end: '2026-05-31' },
        ],
      }),
    )
    expect(r).toMatchObject({ compliant: false, longerThanAMonth: [0], gaps: [1] })
  })

  it('takes the inventory at the closing and keeps it ten years', () => {
    expect(applicable(closingInventory({ closingDate: '2025-12-31', inventoryDate: '2025-12-31' }))).toMatchObject({ atClosingDate: true, keepUntil: '2035-12-31' })
  })
})

describe('Valuation (Code de commerce art. R123-178, R123-179)', () => {
  it('computes costs beyond 2^31 cents', () => {
    expect(applicable(commercialAcquisitionCost({ asOf: '2026-01-01', purchasePriceCents: TWO_POW_31, accessoryCostsCents: 12_516_352 })).costCents).toBe(2_160_000_000)
    const p = applicable(
      commercialProductionCost({
        asOf: '2026-06-30',
        item: 'currentAsset',
        materialsCents: 100_000,
        directCostsCents: 50_000,
        indirectCostsShareCents: 10_000,
        productionInterestCents: 5_000,
        includeInterest: true,
      }),
    )
    expect(p).toMatchObject({ costCents: 160_000, interestIncludedCents: 0, interestOptionOpen: false })
  })

  it('keeps the net book value unless the current value is notably lower', () => {
    const base = { asOf: '2025-12-31', currentValueCents: 9_500_000, netBookValueCents: 10_000_000, nonFinancialFixedAsset: true }
    expect(applicable(inventoryValue({ ...base, notablyLower: false })).valueCents).toBe(10_000_000)
    expect(applicable(inventoryValue({ ...base, notablyLower: true })).valueCents).toBe(9_500_000)
  })

  it('impairs a lasting loss, never reverses goodwill', () => {
    expect(applicable(durableImpairment({ asOf: '2025-12-31', bookValueCents: 5_000_000_000, inventoryValueCents: 5_000_000_000 - TWO_POW_31, lasting: true })).impairmentCents).toBe(TWO_POW_31)
    expect(applicable(durableImpairment({ asOf: '2025-12-31', bookValueCents: 100_000, inventoryValueCents: 60_000, lasting: false })).impairmentCents).toBe(0)
    expect(applicable(provisionRequired({ asOf: '2025-12-31', preciseObject: true, probable: true })).required).toBe(true)
    expect(applicable(provisionReversal({ asOf: '2025-12-31', reasonsCeased: true, goodwillImpairment: true })).reverse).toBe(false)
  })
})

describe('Accounts (PCG art. 1131-1, 1211-12)', () => {
  it('checks a subdivision starts with its parent', () => {
    expect(isSubdivisionOf('2053', '205').subdivision).toBe(true)
    expect(isSubdivisionOf('2153', '205').subdivision).toBe(false)
    expect(isSubdivisionOf('411', '411').subdivision).toBe(false)
    expect(isSubdivisionOf('41', '4')).toMatchObject({ subdivision: false, parentSubdivisible: false })
    expect(isSubdivisionOf('401AMAZON', '401').subdivision).toBe(true)
    expect(isSubdivisionOf('401A', '401B').subdivision).toBe(false)
  })

  it('carries the result to 120 or 129', () => {
    expect(resultOfTheYear({ incomeCents: 5_200_000_000, expensesCents: 5_200_000_000 - TWO_POW_31 })).toMatchObject({ resultCents: TWO_POW_31, nature: 'profit', account: '120' })
    expect(resultOfTheYear({ incomeCents: 100_000, expensesCents: 100_001 })).toMatchObject({ resultCents: -1, nature: 'loss', account: '129' })
    expect(resultOfTheYear({ incomeCents: 1, expensesCents: 1 })).toMatchObject({ nature: 'nil', account: null })
  })

  it('sends the remainder to 110, 119, 11 or 101', () => {
    expect(resultAllocationAccount({ entity: 'company', remainderCents: 500 }).account).toBe('110')
    expect(resultAllocationAccount({ entity: 'company', remainderCents: -500 }).account).toBe('119')
    expect(resultAllocationAccount({ entity: 'company', remainderCents: -500, subAccountsOpen: false }).account).toBe('11')
    expect(resultAllocationAccount({ entity: 'soleProprietorship', remainderCents: -500 }).account).toBe('101')
  })
})
