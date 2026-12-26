import { describe, expect, it } from 'vitest'
import * as Pcg_821_1 from '../../src/modules/Pcg_821_1.js'
import * as Pcg_821_2 from '../../src/modules/Pcg_821_2.js'
import * as Pcg_822_1 from '../../src/modules/Pcg_822_1.js'
import * as Pcg_822_2 from '../../src/modules/Pcg_822_2.js'
import * as Pcg_832_1 from '../../src/modules/Pcg_832_1.js'
import * as Pcg_832_2 from '../../src/modules/Pcg_832_2.js'
import { cents, date, money, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const ASOF = '2026-01-01'

/** The leading digits of an account number, the number itself included, shortest first. */
const starts = (account: string) => Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))
const debit = true
const credit = false

const balanceSheet = (account: string, soldeDebiteur: boolean, day = ASOF) => Pcg_821_1.posteDuCompte({ dateAppreciationIn: date(day), debutsDuNumeroIn: starts(account), soldeDebiteurIn: soldeDebiteur })
const balanceSheetLines = (account: string, soldeDebiteur: boolean) => balanceSheet(account, soldeDebiteur).affectations.map((a) => ({ line: a.poste.tag, heading: a.rubrique.tag, column: a.colonne.tag }))
const incomeStatement = (account: string, day = ASOF) => Pcg_821_2.posteDuCompte({ dateAppreciationIn: date(day), debutsDuNumeroIn: starts(account) })
const incomeStatementLines = (account: string) => incomeStatement(account).affectations.map((a) => ({ line: a.poste.tag, column: a.colonne.tag }))

describe('balance sheet, système de base (PCG art. 821-1, IR4)', () => {
  it('sends a bank account to the assets when debit, to the debts when credit', () => {
    expect(balanceSheetLines('512', debit)).toEqual([{ line: 'Disponibilites', heading: 'ActifCirculantIV', column: 'Brut' }])
    expect(balanceSheetLines('5121', credit)).toEqual([{ line: 'EmpruntsAupresDesEtablissementsDeCredit', heading: 'DettesIV', column: 'Passif' }])
  })

  it('reads depreciation accounts and exceptions', () => {
    expect(balanceSheetLines('28154', credit)).toEqual([{ line: 'InstallationsTechniques', heading: 'ImmobilisationsCorporelles', column: 'AmortissementsEtDepreciations' }])
    expect(balanceSheetLines('4562', debit)).toEqual([{ line: 'CapitalSouscritAppeleNonVerse', heading: 'ActifCirculantIV', column: 'Brut' }])
    expect(balanceSheetLines('44566', debit)).toEqual([{ line: 'AutresCreances', heading: 'ActifCirculantIV', column: 'Brut' }])
    expect(balanceSheetLines('607', debit)).toEqual([])
  })

  it('gives both postes of account 4088', () => {
    expect(balanceSheetLines('4088', credit).length).toBe(2)
  })

  it('has no table before règlement ANC n° 2022-06', () => {
    expect(balanceSheet('512', debit, '2024-12-31').applicable).toBe(false)
    expect(textInForce(Pcg_821_1, '2024-12-31')).toBeNull()
    expect(balanceSheet('512', debit, '2025-01-01').applicable).toBe(true)
    expect(textInForce(Pcg_821_1, '2025-01-01')?.version).toBe('Consolidation2026')
  })
})

describe('income statement, système de base (PCG art. 821-2, IR4)', () => {
  it('places purchases, sales and their exceptions', () => {
    expect(incomeStatementLines('607')).toEqual([{ line: 'AchatsDeMarchandises', column: 'Charges' }])
    expect(incomeStatementLines('7097')).toEqual([{ line: 'VentesDeMarchandises', column: 'Produits' }])
    expect(incomeStatementLines('757')).toEqual([{ line: 'ProduitsDesCessionsDImmobilisations', column: 'Produits' }])
    expect(incomeStatementLines('758')).toEqual([{ line: 'AutresProduits', column: 'Produits' }])
    expect(incomeStatementLines('6122')).toEqual([{ line: 'AutresAchatsEtChargesExternes', column: 'Charges' }])
  })

  it('gives the three postes of account 609', () => {
    expect(incomeStatementLines('6091').length).toBe(3)
  })

  it('has no table before 2025', () => {
    expect(incomeStatement('607', '2024-12-31').applicable).toBe(false)
    expect(textInForce(Pcg_821_2, '2024-12-31')).toBeNull()
  })
})

describe('système abrégé (PCG art. 822-1, 822-2, IR4)', () => {
  const abridged = (account: string, soldeDebiteur: boolean, day = ASOF) => Pcg_822_1.posteDuCompte({ dateAppreciationIn: date(day), debutsDuNumeroIn: starts(account), soldeDebiteurIn: soldeDebiteur })
  const abridgedLines = (account: string, soldeDebiteur: boolean) => abridged(account, soldeDebiteur).affectations.map((a) => ({ line: a.poste.tag, column: a.colonne.tag }))
  const abridgedIncome = (account: string, day = ASOF) => Pcg_822_2.posteDuCompte({ dateAppreciationIn: date(day), debutsDuNumeroIn: starts(account) })
  const abridgedIncomeLines = (account: string) => abridgedIncome(account).affectations.map((a) => ({ line: a.poste.tag, column: a.colonne.tag }))

  it('places balance-sheet accounts', () => {
    expect(abridgedLines('4562', debit)).toEqual([{ line: 'AutresCreances', column: 'Brut' }])
    expect(abridgedLines('431', credit)).toEqual([{ line: 'AutresDettes', column: 'Passif' }])
    expect(abridgedLines('169', debit)).toEqual([{ line: 'ComptesDeRegularisationActif', column: 'Brut' }])
    expect(abridged('512', debit, '2024-12-31').applicable).toBe(false)
  })

  it('places income-statement accounts', () => {
    expect(abridgedIncomeLines('706')).toEqual([{ line: 'MontantNetDuChiffreDAffaires', column: 'Produits' }])
    expect(abridgedIncomeLines('657')).toEqual([{ line: 'AutresCharges', column: 'Charges' }])
    expect(abridgedIncomeLines('648').length).toBe(2)
    expect(abridgedIncome('706', '2024-12-31').applicable).toBe(false)
  })
})

describe('fixed-asset tables of the annex (PCG art. 832-1, 832-2)', () => {
  const mvt = (ouverture: number, augmentations: number, diminutions: number): Pcg_832_1.Mouvements => ({ ouverture: money(ouverture), augmentations: money(augmentations), diminutions: money(diminutions) })
  const row = (l: Pcg_832_1.Ligne) => ({ openingCents: cents(l.ouverture), increasesCents: cents(l.augmentations), decreasesCents: cents(l.diminutions), closingCents: cents(l.cloture) })
  const zero = mvt(0, 0, 0)

  it('closes each rubrique and totals, beyond 2^31 cents', () => {
    const big = TWO_POW_31 + 1
    const r = Pcg_832_1.tableauDesImmobilisations({
      immobilisationsIncorporellesIn: mvt(1_000_000, 250_050, 0),
      immobilisationsCorporellesIn: mvt(big, 100, 1),
      immobilisationsFinancieresIn: mvt(500_000, 0, 500_000),
    })
    expect(cents(r.incorporelles.cloture)).toBe(1_250_050)
    expect(cents(r.corporelles.cloture)).toBe(big + 99)
    expect(cents(r.financieres.cloture)).toBe(0)
    expect(row(r.total)).toEqual({ openingCents: big + 1_500_000, increasesCents: 250_150, decreasesCents: 500_001, closingCents: big + 1_250_149 })
  })

  it('computes depreciation and impairment tables', () => {
    expect(cents(Pcg_832_1.tableauDesAmortissements({ immobilisationsIncorporellesIn: zero, immobilisationsCorporellesIn: mvt(400, 100, 50), immobilisationsFinancieresIn: zero }).total.cloture)).toBe(450)
    const r = Pcg_832_1.tableauDesDepreciations({
      immobilisationsIncorporellesIn: zero,
      immobilisationsCorporellesIn: zero,
      immobilisationsFinancieresIn: mvt(1000, 0, 1500),
      stocksEtEnCoursIn: mvt(2000, 500, 2000),
      creancesIn: zero,
    })
    expect(cents(r.financieres.cloture)).toBe(-500)
    expect(cents(r.stocks.cloture)).toBe(500)
    expect(cents(r.total.cloture)).toBe(0)
  })

  it('adds the breakdowns of art. 832-2', () => {
    expect(
      cents(
        Pcg_832_2.augmentationsDesImmobilisations({ virementsDePosteAPosteIn: money(1), virementsProvenantDeLActifCirculantIn: money(2), acquisitionsIn: money(TWO_POW_31), apportsIn: money(3), creationsIn: money(4) })
          .augmentationsDeLExercice,
      ),
    ).toBe(TWO_POW_31 + 10)
    expect(
      cents(Pcg_832_2.diminutionsDesImmobilisations({ virementsDePosteAPosteIn: money(1), virementsADestinationDeLActifCirculantIn: money(0), cessionsIn: money(5), scissionsIn: money(0), misesHorsServiceIn: money(4) }).diminutionsDeLExercice),
    ).toBe(10)
    expect(
      cents(
        Pcg_832_2.dotationsAuxAmortissements({ complementsLiesAUneReevaluationIn: money(0), surElementsAmortisSelonLeModeLineaireIn: money(700), surElementsAmortisSelonUnAutreModeIn: money(300), dotationsExceptionnellesIn: money(0) })
          .dotationsDeLExercice,
      ),
    ).toBe(1000)
    expect(cents(Pcg_832_2.diminutionsDesAmortissements({ elementsTransferesALActifCirculantIn: money(0), elementsCedesIn: money(3), elementsMisHorsServiceIn: money(7) }).diminutionsDeLExercice)).toBe(10)
  })
})
