import { describe, expect, it } from 'vitest'
import * as Cgi_212 from '../../src/modules/Cgi_212.js'
import * as Cgi_212_bis from '../../src/modules/Cgi_212_bis.js'
import * as Cgi_238_a from '../../src/modules/Cgi_238_a.js'
import * as Cgi_54_quater from '../../src/modules/Cgi_54_quater.js'
import * as F2050_2026_2058_a from '../../src/modules/F2050_2026_2058_a.js'
import { UNIT, cents, date, decimal, decimalOf, integer, money, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const on = (day: string) => ({ dateAppreciationIn: date(day) })

type Lender = 'related' | 'associate' | 'other'
interface Loan {
  lender: Lender
  interestPaidCents: number
  averageSumsCents: number
  yearFraction: number
  marketRate?: number
}
const loanOf = (l: Loan): Cgi_212.Pret => ({
  preteur: (l.lender === 'related' ? Cgi_212.Preteur.EntrepriseLiee : l.lender === 'associate' ? Cgi_212.Preteur.EntrepriseAssociee : Cgi_212.Preteur.AutrePreteur)(UNIT),
  interetsServis: money(l.interestPaidCents),
  sommesMisesADisposition: money(l.averageSumsCents),
  fractionAnnee: decimal(l.yearFraction),
  tauxDeMarche: decimal(l.marketRate ?? 0),
  impositionMinimaleDemontree: true,
})

describe('relatedLoanInterest (CGI art. 212, I)', () => {
  it('has no rule before 2019-01-01', () => {
    expect(textInForce(Cgi_212, '2018-12-31')).toBeNull()
  })
  it('caps the interest of a related enterprise at the higher of the art. 39 rate and the market rate', () => {
    const loans = [
      { lender: 'related' as const, interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 },
      { lender: 'related' as const, interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1, marketRate: 0.055 },
      { lender: 'other' as const, interestPaidCents: eur(9000), averageSumsCents: eur(100_000), yearFraction: 1 },
    ].map(loanOf)
    const lines = loans.map((pretIn) => Cgi_212.interetsDUnPret({ ...on('2025-12-31'), pretIn, tauxArticle39In: decimal(0.045) }))
    expect(lines.map((l) => cents(l.interetsNonDeductibles))).toEqual([eur(1500), eur(500), 0])
    expect(decimalOf(lines[1].tauxRetenu)).toBe(0.055)
    expect(lines[2].vise).toBe(false)
    expect(cents(Cgi_212.interetsDesPrets({ ...on('2025-12-31'), pretsIn: loans, tauxArticle39In: decimal(0.045) }).interetsNonDeductibles)).toBe(eur(2000))
    expect(textInForce(Cgi_212, '2025-12-31')?.text?.source).toBe('LEGIARTI000041468071')
  })
  it('covers an associée enterprise from 2026-02-21', () => {
    const pretsIn = [loanOf({ lender: 'associate', interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 })]
    expect(cents(Cgi_212.interetsDesPrets({ ...on('2026-02-20'), pretsIn, tauxArticle39In: decimal(0.045) }).interetsNonDeductibles)).toBe(0)
    expect(cents(Cgi_212.interetsDesPrets({ ...on('2026-02-21'), pretsIn, tauxArticle39In: decimal(0.045) }).interetsNonDeductibles)).toBe(eur(1500))
  })
  it('holds amounts above 2^31 cents', () => {
    const pretsIn = [loanOf({ lender: 'related', interestPaidCents: 257_698_038, averageSumsCents: 8_589_934_592, yearFraction: 0.5 })]
    expect(cents(Cgi_212.interetsDesPrets({ ...on('2026-12-31'), pretsIn, tauxArticle39In: decimal(0.04) }).interetsDeductibles)).toBe(171_798_692)
  })
})

interface NetInput {
  taxGroupMember?: boolean
  financialChargesCents: number
  financialIncomeCents: number
  taxResultCents?: number
  depreciationCents?: number
  impairmentProvisionsCents?: number
  reducedRateGainsCents?: number
  relatedSumsCents?: number
  totalSumsCents?: number
  openingEquityCents?: number
  closingEquityCents?: number
  associatedEnterprise?: boolean
}
const net = (asOf: string, i: NetInput) =>
  Cgi_212_bis.chargesFinancieresNettes({
    ...on(asOf),
    membreGroupeFiscalIn: i.taxGroupMember ?? false,
    chargesFinancieresIn: money(i.financialChargesCents),
    produitsFinanciersIn: money(i.financialIncomeCents),
    resultatFiscalIn: money(i.taxResultCents ?? 0),
    amortissementsNetsIn: money(i.depreciationCents ?? 0),
    provisionsNettesIn: money(i.impairmentProvisionsCents ?? 0),
    plusValuesTauxParticuliersIn: money(i.reducedRateGainsCents ?? 0),
    dureeExerciceMoisIn: integer(12),
    sommesEntreprisesLieesIn: money(i.relatedSumsCents ?? 0),
    sommesTotalesIn: money(i.totalSumsCents ?? 0),
    fondsPropresOuvertureIn: money(i.openingEquityCents ?? 0),
    fondsPropresClotureIn: money(i.closingEquityCents ?? 0),
    ratioEndettementGroupeDemontreIn: false,
    membreGroupeConsolideIn: false,
    ratioFondsPropresEntrepriseIn: decimal(0),
    ratioFondsPropresGroupeIn: decimal(0),
    etablissementHorsDeFranceIn: false,
    entrepriseAssocieeIn: i.associatedEnterprise ?? false,
    chargesEnReportIn: money(0),
    capaciteInemployeeDisponibleIn: money(0),
  })

describe('netFinancialChargesCap (CGI art. 212 bis)', () => {
  it('has no rule before 2019-01-01', () => {
    expect(textInForce(Cgi_212_bis, '2018-12-31')).toBeNull()
  })
  it('caps net charges at 30 % of the tax EBITDA above 3 M€ and carries the excess forward', () => {
    const r = net('2025-12-31', {
      financialChargesCents: eur(9_000_000),
      financialIncomeCents: eur(1_000_000),
      taxResultCents: eur(10_000_000),
      depreciationCents: eur(2_000_000),
      impairmentProvisionsCents: eur(500_000),
      reducedRateGainsCents: eur(500_000),
      associatedEnterprise: true,
    })
    expect(cents(r.resultatCorrige)).toBe(eur(20_000_000))
    expect(cents(r.plafond)).toBe(eur(6_000_000))
    expect(cents(r.chargesNonDeductibles)).toBe(eur(2_000_000))
    expect(cents(r.reportANouveau)).toBe(eur(2_000_000))
    expect(cents(r.reintegration)).toBe(eur(2_000_000))
  })
  it('deducts 75 % of the excess of a stand-alone entity, the rest lost', () => {
    const r = net('2025-12-31', { financialChargesCents: eur(4_000_000), financialIncomeCents: 0 })
    expect(r.entrepriseAutonome).toBe(true)
    expect(cents(r.deductionEntrepriseAutonome)).toBe(eur(750_000))
    expect(cents(r.chargesPerdues)).toBe(eur(250_000))
    expect(cents(r.reportANouveau)).toBe(0)
  })
  it('applies the reduced caps of a thinly capitalised company', () => {
    const r = net('2025-12-31', {
      financialChargesCents: eur(8_000_000),
      financialIncomeCents: 0,
      taxResultCents: eur(2_000_000),
      relatedSumsCents: eur(40_000_000),
      totalSumsCents: eur(50_000_000),
      openingEquityCents: eur(8_000_000),
      closingEquityCents: eur(10_000_000),
      associatedEnterprise: true,
    })
    expect(r.sousCapitalisee).toBe(true)
    expect([cents(r.plafondA), cents(r.plafondB)]).toEqual([eur(1_500_000), eur(500_000)])
    expect(cents(r.chargesNonDeductibles)).toBe(eur(6_000_000))
    expect(cents(r.reportANouveau)).toBe(366_666_667)
  })
  it('does not cap a member of a tax group', () => {
    const r = net('2025-12-31', { taxGroupMember: true, financialChargesCents: eur(8_000_000), financialIncomeCents: 0 })
    expect(r.regleApplicable).toBe(false)
    expect(r.aucuneLimitation).toBe(true)
  })
})

describe('interestDeductionLimits (CGI art. 212, I, then art. 212 bis on the charges left)', () => {
  it('disallows nothing for a small company', () => {
    const related = Cgi_212.interetsDesPrets({ ...on('2025-12-31'), pretsIn: [], tauxArticle39In: decimal(0) })
    const r = net('2025-12-31', { financialChargesCents: eur(12_000), financialIncomeCents: eur(300) })
    expect(cents(related.interetsNonDeductibles)).toBe(0)
    expect(r.aucuneLimitation).toBe(true)
    expect(cents(r.reintegration)).toBe(0)
    expect(cents(r.chargesFinancieresNettes)).toBe(eur(11_700))
  })
  it('adds back the art. 212 excess on line XZ and leaves it out of the net charges', () => {
    const related = Cgi_212.interetsDesPrets({
      ...on('2025-12-31'),
      pretsIn: [loanOf({ lender: 'related', interestPaidCents: eur(6000), averageSumsCents: eur(100_000), yearFraction: 1 })],
      tauxArticle39In: decimal(0.045),
    })
    const excess = cents(related.interetsNonDeductibles)
    expect(excess).toBe(eur(1500))
    const r = net('2025-12-31', { financialChargesCents: eur(10_000) - excess, financialIncomeCents: 0 })
    expect(excess + cents(r.reintegration)).toBe(eur(1500))
    expect(cents(r.chargesFinancieresNettes)).toBe(eur(8500))
    const line = F2050_2026_2058_a.ligneDuRetraitement({ retraitementIn: F2050_2026_2058_a.Retraitement.InteretsExcedentairesDesComptesCourants(UNIT) })
    expect(line.ligne.tag).toBe('LigneXZ')
    expect([line.dontZi, line.dontM8]).toEqual([false, false])
    expect(line.reintegration).toBe(true)
  })
})

type Kind = 'royalties' | 'services'
interface Expense {
  kind: Kind
  amountCents: number
  nonCooperativeState: boolean
  notTaxable: boolean
  taxPaidCents?: number
  frenchTaxCents?: number
  realOperationsProven: boolean
  mainPurposeProven: boolean
}
const expenseOf = (e: Expense): Cgi_238_a.Depense => ({
  nature: (e.kind === 'royalties' ? Cgi_238_a.NatureDepense.Redevances : Cgi_238_a.NatureDepense.RemunerationsDeServices)(UNIT),
  montant: money(e.amountCents),
  etatNonCooperatif: e.nonCooperativeState,
  nonImposable: e.notTaxable,
  impotAcquitte: money(e.taxPaidCents ?? 0),
  impotEnFrance: money(e.frenchTaxCents ?? 0),
  empruntAnterieurAu1erMars2010: false,
  preuveOperationsReelles: e.realOperationsProven,
  preuveObjetPrincipal: e.mainPurposeProven,
})
const royalties: Expense = { kind: 'royalties', amountCents: 250_000_000_000, nonCooperativeState: true, notTaxable: true, realOperationsProven: true, mainPurposeProven: true }
const deductibility = (asOf: string, e: Expense) => Cgi_238_a.deductibiliteDepense({ ...on(asOf), depenseIn: expenseOf(e) })

describe('foreignExpenseDeductibility (CGI art. 238 A)', () => {
  it('needs both proofs in a non-cooperative State', () => {
    expect(deductibility('2025-12-31', royalties).deductible).toBe(true)
    const r = deductibility('2025-12-31', { ...royalties, mainPurposeProven: false })
    expect([r.viseeTroisiemeAlinea, r.deductible]).toEqual([true, false])
  })
  it('sees a privileged regime at 40 % lower from 2020, more than half before', () => {
    const services: Expense = { kind: 'services', amountCents: 1_000_000, nonCooperativeState: false, notTaxable: false, taxPaidCents: 60_000, frenchTaxCents: 100_000, realOperationsProven: false, mainPurposeProven: false }
    expect(deductibility('2020-01-01', services).deductible).toBe(false)
    expect(deductibility('2019-12-31', services).regimePrivilegie).toBe(false)
  })
})

describe('returnStatements (CGI art. 54 quater)', () => {
  it('asks for the second relevé only for deducted expenses of a non-cooperative State', () => {
    const depensesIn = [{ ...royalties, kind: 'services' as const, amountCents: 500_000, mainPurposeProven: false }, royalties, { ...royalties, nonCooperativeState: false, amountCents: 700_000 }].map(expenseOf)
    const r = Cgi_54_quater.relevesAFournir({ ...on('2025-12-31'), fraisGenerauxAuDelaDuSeuilIn: true, depensesIn })
    expect(r.releveDesFraisGeneraux).toBe(true)
    expect(r.secondReleve).toBe(true)
    expect(r.depensesAuSecondReleve).toEqual([depensesIn[1]])
    expect(cents(r.montantAuSecondReleve)).toBe(250_000_000_000)
  })
  it('asks for none when nothing is paid there', () => {
    const r = Cgi_54_quater.relevesAFournir({ ...on('2025-12-31'), fraisGenerauxAuDelaDuSeuilIn: false, depensesIn: [] })
    expect([r.releveDesFraisGeneraux, r.secondReleve]).toEqual([false, false])
  })
})

