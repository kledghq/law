import { describe, expect, it } from 'vitest'
import {
  abridgedBalanceSheetPlacement,
  abridgedIncomeStatementPlacement,
  balanceSheetPlacement,
  depreciationCharges,
  depreciationDecreases,
  depreciationTable,
  fixedAssetDecreases,
  fixedAssetIncreases,
  fixedAssetsTable,
  impairmentTable,
  incomeStatementPlacement,
} from '../../src/index.js'

const TWO_POW_31 = 2 ** 31
const ASOF = '2026-01-01'

const lines = <T extends { applicable: boolean }>(r: T) => {
  if (!r.applicable) throw new Error('not applicable')
  return (r as unknown as { placements: unknown[] }).placements
}

describe('balanceSheetPlacement (PCG art. 821-1, IR4)', () => {
  it('sends a bank account to the assets when debit, to the debts when credit', () => {
    expect(lines(balanceSheetPlacement('512', ASOF, 'debit'))).toEqual([{ line: 'Disponibilites', heading: 'ActifCirculantIV', column: 'gross' }])
    expect(lines(balanceSheetPlacement('5121', ASOF, 'credit'))).toEqual([{ line: 'EmpruntsAupresDesEtablissementsDeCredit', heading: 'DettesIV', column: 'liabilities' }])
  })

  it('reads depreciation accounts and exceptions', () => {
    expect(lines(balanceSheetPlacement('28154', ASOF, 'credit'))).toEqual([{ line: 'InstallationsTechniques', heading: 'ImmobilisationsCorporelles', column: 'depreciation' }])
    expect(lines(balanceSheetPlacement('4562', ASOF, 'debit'))).toEqual([{ line: 'CapitalSouscritAppeleNonVerse', heading: 'ActifCirculantIV', column: 'gross' }])
    expect(lines(balanceSheetPlacement('44566', ASOF, 'debit'))).toEqual([{ line: 'AutresCreances', heading: 'ActifCirculantIV', column: 'gross' }])
    expect(lines(balanceSheetPlacement('607', ASOF, 'debit'))).toEqual([])
  })

  it('gives both postes of account 4088', () => {
    expect(lines(balanceSheetPlacement('4088', ASOF, 'credit')).length).toBe(2)
  })

  it('has no table before règlement ANC n° 2022-06', () => {
    expect(balanceSheetPlacement('512', '2024-12-31', 'debit')).toEqual({ applicable: false, asOf: '2024-12-31' })
    const r = balanceSheetPlacement('512', '2025-01-01', 'debit')
    expect(r.applicable).toBe(true)
    if (r.applicable) {
      expect(r.version).toBe('Consolidation2026')
      expect(r.sources.map((s) => s.url).every((u) => u.startsWith('https://www.anc.gouv.fr/'))).toBe(true)
    }
  })

  it('rejects what is not an account number', () => {
    expect(() => balanceSheetPlacement('0512', ASOF, 'debit')).toThrow(RangeError)
    expect(() => balanceSheetPlacement('51A', ASOF, 'debit')).toThrow(RangeError)
    expect(() => balanceSheetPlacement('512', '2026-02-30', 'debit')).toThrow(RangeError)
  })
})

describe('incomeStatementPlacement (PCG art. 821-2, IR4)', () => {
  it('places purchases, sales and their exceptions', () => {
    expect(lines(incomeStatementPlacement('607', ASOF))).toEqual([{ line: 'AchatsDeMarchandises', column: 'expense' }])
    expect(lines(incomeStatementPlacement('7097', ASOF))).toEqual([{ line: 'VentesDeMarchandises', column: 'income' }])
    expect(lines(incomeStatementPlacement('757', ASOF))).toEqual([{ line: 'ProduitsDesCessionsDImmobilisations', column: 'income' }])
    expect(lines(incomeStatementPlacement('758', ASOF))).toEqual([{ line: 'AutresProduits', column: 'income' }])
    expect(lines(incomeStatementPlacement('6122', ASOF))).toEqual([{ line: 'AutresAchatsEtChargesExternes', column: 'expense' }])
  })

  it('gives the three postes of account 609', () => {
    expect(lines(incomeStatementPlacement('6091', ASOF)).length).toBe(3)
  })

  it('has no table before 2025', () => {
    expect(incomeStatementPlacement('607', '2024-12-31').applicable).toBe(false)
  })
})

describe('système abrégé (PCG art. 822-1, 822-2, IR4)', () => {
  it('places balance-sheet accounts', () => {
    expect(lines(abridgedBalanceSheetPlacement('4562', ASOF, 'debit'))).toEqual([{ line: 'AutresCreances', column: 'gross' }])
    expect(lines(abridgedBalanceSheetPlacement('431', ASOF, 'credit'))).toEqual([{ line: 'AutresDettes', column: 'liabilities' }])
    expect(lines(abridgedBalanceSheetPlacement('169', ASOF, 'debit'))).toEqual([{ line: 'ComptesDeRegularisationActif', column: 'gross' }])
    expect(abridgedBalanceSheetPlacement('512', '2024-12-31', 'debit').applicable).toBe(false)
  })

  it('places income-statement accounts', () => {
    expect(lines(abridgedIncomeStatementPlacement('706', ASOF))).toEqual([{ line: 'MontantNetDuChiffreDAffaires', column: 'income' }])
    expect(lines(abridgedIncomeStatementPlacement('657', ASOF))).toEqual([{ line: 'AutresCharges', column: 'expense' }])
    expect(lines(abridgedIncomeStatementPlacement('648', ASOF)).length).toBe(2)
    expect(abridgedIncomeStatementPlacement('706', '2024-12-31').applicable).toBe(false)
  })
})

describe('fixed-asset tables of the annex (PCG art. 832-1, 832-2)', () => {
  it('closes each rubrique and totals, beyond 2^31 cents', () => {
    const big = TWO_POW_31 + 1
    const r = fixedAssetsTable({
      intangible: { openingCents: 1_000_000, increasesCents: 250_050, decreasesCents: 0 },
      tangible: { openingCents: big, increasesCents: 100, decreasesCents: 1 },
      financial: { openingCents: 500_000, increasesCents: 0, decreasesCents: 500_000 },
    })
    expect(r.intangible.closingCents).toBe(1_250_050)
    expect(r.tangible.closingCents).toBe(big + 99)
    expect(r.financial.closingCents).toBe(0)
    expect(r.total).toEqual({ openingCents: big + 1_500_000, increasesCents: 250_150, decreasesCents: 500_001, closingCents: big + 1_250_149 })
  })

  it('computes depreciation and impairment tables', () => {
    const zero = { openingCents: 0, increasesCents: 0, decreasesCents: 0 }
    expect(depreciationTable({ intangible: zero, tangible: { openingCents: 400, increasesCents: 100, decreasesCents: 50 }, financial: zero }).total.closingCents).toBe(450)
    const r = impairmentTable({ intangible: zero, tangible: zero, financial: { openingCents: 1000, increasesCents: 0, decreasesCents: 1500 }, inventories: { openingCents: 2000, increasesCents: 500, decreasesCents: 2000 }, receivables: zero })
    expect(r.financial.closingCents).toBe(-500)
    expect(r.inventories.closingCents).toBe(500)
    expect(r.total.closingCents).toBe(0)
  })

  it('adds the breakdowns of art. 832-2', () => {
    expect(fixedAssetIncreases({ transfersBetweenLinesCents: 1, fromCurrentAssetsCents: 2, acquisitionsCents: TWO_POW_31, contributionsCents: 3, creationsCents: 4 }).increasesCents).toBe(TWO_POW_31 + 10)
    expect(fixedAssetDecreases({ transfersBetweenLinesCents: 1, toCurrentAssetsCents: 0, disposalsCents: 5, demergersCents: 0, scrappedCents: 4 }).decreasesCents).toBe(10)
    expect(depreciationCharges({ revaluationCents: 0, straightLineCents: 700, otherMethodCents: 300, exceptionalCents: 0 }).chargesCents).toBe(1000)
    expect(depreciationDecreases({ transferredToCurrentAssetsCents: 0, disposedCents: 3, scrappedCents: 7 }).decreasesCents).toBe(10)
  })

  it('rejects amounts that are not whole cents', () => {
    const zero = { openingCents: 0, increasesCents: 0, decreasesCents: 0 }
    expect(() => fixedAssetsTable({ intangible: { ...zero, openingCents: 0.5 }, tangible: zero, financial: zero })).toThrow(RangeError)
  })
})
