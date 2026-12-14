/**
 * Corporate tax forms filed beside the return: the relevé de frais généraux
 * 2067-SD, the claim refund request 2573-SD and the reductions and credits
 * 2069-RCI-SD with its annexe III (patronage). Every printed box, per
 * millésime, from the Catala of formulaires/dgfip/. Inputs in cents, as
 * Kledg's books hold them; outputs in whole euros, as the forms take them.
 */

import * as R from '@kledg/catala-runtime'
import { cents, count, day, iso, money, type LawSource } from './common.js'
import type { ForMillesime } from './formulaires.js'
import * as F2067 from '../generated/Releve2067_2026_releve.js'
import * as F2573 from '../generated/Remb2573_2026_demande.js'
import * as F2069 from '../generated/Rci2069_2026_credits.js'
import * as F2069Annexe from '../generated/Rci2069_2026_mecenat.js'

const PDF = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'
const src = (label: string, path: string): LawSource => ({ label, url: `${PDF}${path}` })

const SOURCES: Record<'f2067' | 'f2573' | 'f2069', Record<number, LawSource[]>> = {
  f2067: {
    2026: [
      src('Formulaire 2067-SD (cerfa n° 11093*27)', '2067-sd/2026/2067-sd_5360.pdf'),
      src('Notice 2067-SD (n° 50497#10), page 2 du formulaire', '2067-sd/2026/2067-sd_5360.pdf'),
    ],
  },
  f2573: {
    2026: [src('Formulaire 2573-SD (cerfa n° 12486*18) et ses précisions, page 3', '2573-sd/2026/2573-sd_5287.pdf')],
  },
  f2069: {
    2026: [src('Formulaire 2069-RCI-SD (cerfa n° 15252*12) et son annexe III', '2069-rci-sd/2026/2069-rci-sd_5302.pdf')],
  },
}

const euros = (m: R.Money) => cents(m) / 100
const m0 = (c: number | undefined, name: string) => money(c ?? 0, name)

// --- 2067-SD ------------------------------------------------------------------

export interface Form2067Person {
  /** Column 1: direct pay. */
  payCents?: number
  /** Column 2: indemnities, allowances and lump-sum expense allowances. */
  allowancesCents?: number
  /** Column 3: benefits in kind. */
  benefitsInKindCents?: number
  /** Column 4: expenses reimbursed. */
  reimbursementsCents?: number
  /** Column 6: travel and trips. */
  travelCents?: number
  /** Column 7: vehicles and other goods outside the premises. */
  vehiclesCents?: number
  /** Column 8: buildings not used for the business. */
  buildingsCents?: number
}

export interface Form2067Input {
  millesime: number
  /** Closing date of the exercice (yyyy-mm-dd): CGI ann. IV art. 4 J is read at it. */
  closingDate: string
  /** At corporate tax, or industrial or commercial profit on the real regime. Default true. */
  concerned?: boolean
  employees: number
  /** Directors and employees, in any order: the form keeps the 5 (10 above 200 employees) best paid by column 5. */
  persons: Form2067Person[]
  giftsCents?: number
  receptionCents?: number
  /** Notice 9: taxable result, gains and losses on disposals, prior deficits set off. */
  taxableResultCents: number
  disposalGainsCents?: number
  disposalLossesCents?: number
  priorDeficitsSetOffCents?: number
  /** Cadre C of the previous exercice, and the lengths of both exercices in months (prorated, notice 10). */
  previousExpensesCents?: number
  previousProfitCents?: number
  months?: number
  previousMonths?: number
}

export interface Form2067Line {
  /** Index of the person in `persons`. */
  person: number
  column1: number
  column2: number
  column3: number
  column4: number
  column5: number
  column6: number
  column7: number
  column8: number
  column9: number
}

export interface Form2067 {
  /** The relevé is to be filed (CGI ann. IV 4 J). */
  required: boolean
  /** 5 or 10. */
  persons: number
  lines: Form2067Line[]
  /** Totals of columns 1 to 9. */
  totals: [number, number, number, number, number, number, number, number, number]
  gifts: number
  reception: number
  /** Column 10: gifts + reception. */
  column10: number
  /** Cadre C: total expenses (total col. 9 + col. 10) and taxable profit, this exercice and the previous one. */
  expenses: number
  previousExpenses: number
  taxableProfit: number
  previousTaxableProfit: number
}

/**
 * Relevé de frais généraux 2067-SD: columns 1 to 10 for the 5 or 10 best-paid
 * persons, their totals, cadre C, and whether the relevé is required.
 */
export function form2067Lines(input: Form2067Input): ForMillesime<Form2067> {
  const sources = SOURCES.f2067[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  const r = F2067.releveDeFraisGeneraux({
    dateClotureIn: day(input.closingDate),
    entrepriseConcerneeIn: input.concerned ?? true,
    effectifIn: count(input.employees, 'employees'),
    personnesIn: input.persons.map((p, i) => ({
      ordre: BigInt(i),
      remunerations: m0(p.payCents, `persons[${i}].payCents`),
      indemnites: m0(p.allowancesCents, `persons[${i}].allowancesCents`),
      avantagesEnNature: m0(p.benefitsInKindCents, `persons[${i}].benefitsInKindCents`),
      remboursements: m0(p.reimbursementsCents, `persons[${i}].reimbursementsCents`),
      fraisDeVoyage: m0(p.travelCents, `persons[${i}].travelCents`),
      vehicules: m0(p.vehiclesCents, `persons[${i}].vehiclesCents`),
      immeubles: m0(p.buildingsCents, `persons[${i}].buildingsCents`),
    })),
    cadeauxIn: m0(input.giftsCents, 'giftsCents'),
    fraisDeReceptionIn: m0(input.receptionCents, 'receptionCents'),
    resultatFiscalIn: money(input.taxableResultCents, 'taxableResultCents'),
    plusValuesDeCessionIn: m0(input.disposalGainsCents, 'disposalGainsCents'),
    moinsValuesDeCessionIn: m0(input.disposalLossesCents, 'disposalLossesCents'),
    deficitsAnterieursImputesIn: m0(input.priorDeficitsSetOffCents, 'priorDeficitsSetOffCents'),
    depensesExercicePrecedentIn: m0(input.previousExpensesCents, 'previousExpensesCents'),
    beneficeExercicePrecedentIn: m0(input.previousProfitCents, 'previousProfitCents'),
    dureeExerciceIn: count(input.months ?? 12, 'months'),
    dureeExercicePrecedentIn: count(input.previousMonths ?? 12, 'previousMonths'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    required: r.releveRequis,
    persons: Number(r.nombreDePersonnes),
    lines: r.lignes.map((l) => ({
      person: Number(l.ordre),
      column1: euros(l.colonne1),
      column2: euros(l.colonne2),
      column3: euros(l.colonne3),
      column4: euros(l.colonne4),
      column5: euros(l.colonne5),
      column6: euros(l.colonne6),
      column7: euros(l.colonne7),
      column8: euros(l.colonne8),
      column9: euros(l.colonne9),
    })),
    totals: [
      euros(r.totalColonne1), euros(r.totalColonne2), euros(r.totalColonne3),
      euros(r.totalColonne4), euros(r.totalColonne5), euros(r.totalColonne6),
      euros(r.totalColonne7), euros(r.totalColonne8), euros(r.totalColonne9),
    ],
    gifts: euros(r.cadeauxArrondis),
    reception: euros(r.fraisDeReceptionArrondis),
    column10: euros(r.colonne10),
    expenses: euros(r.totalDesDepensesDeLExercice),
    previousExpenses: euros(r.totalDesDepensesDeLExercicePrecedent),
    taxableProfit: euros(r.beneficesImposablesDeLExercice),
    previousTaxableProfit: euros(r.beneficesImposablesDeLExercicePrecedent),
  }
}

// --- 2573-SD ------------------------------------------------------------------

/** Nature of the claim, as the 2573 lists it (constructor names of the Catala). */
export type Form2573Nature = keyof typeof F2573.NatureDeLaCreance
export type Form2573Reason = 'none' | 'youngInnovative' | 'sme' | 'newCompany'
export type Form2573Procedure = 'none' | 'conciliation' | 'safeguard' | 'receivership' | 'liquidation'

const REASONS: Record<Form2573Reason, () => F2573.Motif> = {
  none: () => F2573.Motif.AucunMotif(null),
  youngInnovative: () => F2573.Motif.JeuneEntrepriseInnovante(null),
  sme: () => F2573.Motif.PetiteOuMoyenneEntreprise(null),
  newCompany: () => F2573.Motif.EntrepriseNouvelle(null),
}
const PROCEDURES: Record<Form2573Procedure, () => F2573.Procedure> = {
  none: () => F2573.Procedure.AucuneProcedure(null),
  conciliation: () => F2573.Procedure.Conciliation(null),
  safeguard: () => F2573.Procedure.Sauvegarde(null),
  receivership: () => F2573.Procedure.RedressementJudiciaire(null),
  liquidation: () => F2573.Procedure.LiquidationJudiciaire(null),
}

function nature(n: Form2573Nature, name: string): F2573.NatureDeLaCreance {
  const make = F2573.NatureDeLaCreance[n]
  if (!make) throw new RangeError(`${name}: unknown nature ${String(n)}`)
  return make(null)
}

export interface Form2573Claim {
  nature: Form2573Nature
  /** Year of origin of the claim. */
  originYear: number
  /** The carry-forward period has run out (five years for a carry-back, three for most credits). */
  periodExpired?: boolean
  reason?: Form2573Reason
  procedure?: Form2573Procedure
  /** Opening date of the procedure (yyyy-mm-dd). */
  procedureDate?: string
  amountCents: number
  /** Date of the request (yyyy-mm-dd). */
  requestDate: string
  /** Close of the exercice the carry-back option was exercised for (yyyy-mm-dd); the legal interest runs to 31 December of its year + 5. */
  optionClosingDate?: string
  /** Legal interest rate, as a fraction (0.0312); only a carry-back refunded early in a procedure bears it. */
  legalInterestRate?: number
}

export interface Form2573Line {
  case: 'notRefundable' | 'nonReportableRefundable' | 'periodExpired' | 'immediateRefund' | 'immediateRefundInDifficulty'
  refundable: boolean
  /** The reason column is to be filled; the procedure columns are to be filled. */
  reasonToFill: boolean
  procedureToFill: boolean
  interestFrom: string
  interestTo: string
  interestDays: number
  /** Cadre I: montant de l'intérêt légal, montant du remboursement demandé. */
  legalInterest: number
  refund: number
}

export interface Form2573Input {
  millesime: number
  claims: Form2573Claim[]
  /** Cadre I, imputation on a future instalment: amounts and due dates. */
  imputations?: { amountCents: number; dueDate: string }[]
  /** Cadre II: carry-back claims sold to the head of the group. */
  sales?: { nature: Form2573Nature; closingDate: string; saleDate: string; amountCents: number }[]
  /** Cadre III: claims transferred to the absorbing company. */
  transfers?: { nature: Form2573Nature; closingDate: string; transferDate: string; amountCents: number }[]
  /** Cadre IV: claims repaid, with late interest. */
  repayments?: { nature: Form2573Nature; closingDate: string; transferDate: string; amountCents: number; lateInterestCents?: number }[]
}

export interface Form2573 {
  lines: Form2573Line[]
  totalRefund: number
  totalImputed: number
  notRefundable: number
  /** More than 10 lines: an annex sheet is needed. */
  overflow: boolean
  /** Cadre II is open to carry-back claims only. */
  salesAllowed: boolean
  totalSales: number
  totalTransfers: number
  totalRepayments: number
  totalLateInterest: number
}

const CASES: Record<F2573.CasDeRemboursement['tag'], Form2573Line['case']> = {
  NonRemboursable: 'notRefundable',
  NonReportableRestituable: 'nonReportableRefundable',
  ReportablePeriodeEchue: 'periodExpired',
  RestitutionImmediateEntreprise: 'immediateRefund',
  RestitutionImmediateEntrepriseEnDifficulte: 'immediateRefundInDifficulty',
}

/**
 * Demande de remboursement 2573-SD: whether each claim is refundable, the
 * legal interest of a carry-back refunded early in a collective procedure
 * (from the first day of the month after the request to 31 December of the
 * fifth year), the refund requested, and the totals of cadres I to IV.
 */
export function form2573Lines(input: Form2573Input): ForMillesime<Form2573> {
  const sources = SOURCES.f2573[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  const claims = input.claims.map((c, i): F2573.Creance => {
    const rate = c.legalInterestRate ?? 0
    if (!Number.isFinite(rate) || rate < 0) throw new RangeError(`claims[${i}].legalInterestRate must be a non-negative fraction`)
    return {
      nature: nature(c.nature, `claims[${i}].nature`),
      anneeDOrigine: BigInt(c.originYear),
      periodeDImputationEchue: c.periodExpired ?? false,
      motif: REASONS[c.reason ?? 'none'](),
      procedure: PROCEDURES[c.procedure ?? 'none'](),
      dateDOuvertureDeLaProcedure: day(c.procedureDate ?? c.requestDate),
      montant: money(c.amountCents, `claims[${i}].amountCents`),
      dateDeLaDemande: day(c.requestDate),
      clotureDeLExerciceDeLOption: day(c.optionClosingDate ?? `${c.originYear}-12-31`),
      tauxDeLInteretLegal: R.Decimal.of(String(rate)),
    }
  })
  const d = F2573.demande({
    creancesIn: claims,
    imputationsIn: (input.imputations ?? []).map((m, i) => ({
      montantAUtiliser: money(m.amountCents, `imputations[${i}].amountCents`),
      dateDeLEcheance: day(m.dueDate),
    })),
  })
  const sales = F2573.cession({
    lignesIn: (input.sales ?? []).map((s, i) => ({
      nature: nature(s.nature, `sales[${i}].nature`),
      dateDeCloture: day(s.closingDate),
      dateDeCession: day(s.saleDate),
      montant: money(s.amountCents, `sales[${i}].amountCents`),
    })),
  })
  const transfers = F2573.transferts({
    lignesIn: (input.transfers ?? []).map((s, i) => ({
      nature: nature(s.nature, `transfers[${i}].nature`),
      dateDeCloture: day(s.closingDate),
      dateDuTransfert: day(s.transferDate),
      montant: money(s.amountCents, `transfers[${i}].amountCents`),
    })),
  })
  const repayments = F2573.reversements({
    lignesIn: (input.repayments ?? []).map((s, i) => ({
      nature: nature(s.nature, `repayments[${i}].nature`),
      dateDeCloture: day(s.closingDate),
      dateDuTransfert: day(s.transferDate),
      montant: money(s.amountCents, `repayments[${i}].amountCents`),
      interetDeRetard: m0(s.lateInterestCents, `repayments[${i}].lateInterestCents`),
    })),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    lines: d.lignes.map((l) => ({
      case: CASES[l.cas.tag],
      refundable: l.remboursable,
      reasonToFill: l.motifAServir,
      procedureToFill: l.procedureAServir,
      interestFrom: iso(l.debutDesInterets),
      interestTo: iso(l.finDesInterets),
      interestDays: Number(l.joursDInterets),
      legalInterest: euros(l.interetLegal),
      refund: euros(l.remboursementDemande),
    })),
    totalRefund: euros(d.totalDesRemboursementsDemandes),
    totalImputed: euros(d.totalAUtiliser),
    notRefundable: Number(d.creancesNonRemboursables),
    overflow: d.lignesAuDelaDuCadre || sales.lignesAuDelaDuCadre || transfers.lignesAuDelaDuCadre || repayments.lignesAuDelaDuCadre,
    salesAllowed: sales.cessionPossible,
    totalSales: euros(sales.totalDesCessions),
    totalTransfers: euros(transfers.totalDesTransferts),
    totalRepayments: euros(repayments.totalDesReversements),
    totalLateInterest: euros(repayments.totalDesInteretsDeRetard),
  }
}

// --- 2069-RCI-SD ----------------------------------------------------------------

/** Line of the 2069-RCI (constructor names of the Catala). */
export type Form2069RciLine = keyof typeof F2069.LigneDuFormulaire
export type Form2069RciCategory = 'nonReportableNonRefundable' | 'reportable' | 'reportableNonRefundable' | 'nonReportableRefundable'

const CATEGORIES: Record<F2069.Categorie['tag'], Form2069RciCategory> = {
  NonReportableNonRestituable: 'nonReportableNonRefundable',
  Reportable: 'reportable',
  ReportableNonRestituable: 'reportableNonRefundable',
  NonReportableRestituable: 'nonReportableRefundable',
}

function rciLine(l: Form2069RciLine, name: string): F2069.LigneDuFormulaire {
  const make = F2069.LigneDuFormulaire[l]
  if (!make) throw new RangeError(`${name}: unknown line ${String(l)}`)
  return make(null)
}

export interface Form2069RciInput {
  millesime: number
  /** Closing date of the exercice (yyyy-mm-dd): CGI art. 238 bis is read at it. */
  closingDate: string
  /** Amounts of the other lines (from their own computation or special return). */
  amounts?: { line: Form2069RciLine; amountCents: number }[]
  /** Patronage: gifts giving the reduction, gifts to bodies helping people in difficulty, turnover. */
  donationsCents?: number
  donationsAidCents?: number
  turnoverCents?: number
  /** "dont" boxes: gifts to EU/EEA bodies, to federations; CICE prefinanced; CIR in the DOM. */
  ofWhichEuCents?: number
  ofWhichFederationsCents?: number
  ofWhichPrefinancedCents?: number
  ofWhichOverseasCents?: number
  /** CICE (Mayotte): line 1 pay up to 2.5 SMIC, line 2 pay eligible to the uplift, line 3 share from partnerships. */
  ciceLine1Cents?: number
  ciceLine2Cents?: number
  ciceLine3Cents?: number
  /** Annexe III rows: amount, payment date, value of the consideration. */
  beneficiaries?: { amountCents: number; paymentDate: string; considerationCents?: number }[]
}

export interface Form2069Rci {
  /** Every line with an amount, its cadre (1 or 2), category, special return and State aid transparency flag. */
  lines: { line: Form2069RciLine; amount: number; frame: 1 | 2; category: Form2069RciCategory; specialReturn: boolean; stateAidTransparency: boolean }[]
  patronage: number
  cice: number
  ofWhichEu: number
  ofWhichFederations: number
  ofWhichPrefinanced: number
  ofWhichOverseas: number
  totals: Record<Form2069RciCategory, number>
  total: number
  /** Annexe III (beneficiaries) is required: gifts above 10 000 €. */
  annexRequired: boolean
  annexTotalDonations: number
  annexTotalConsideration: number
}

/**
 * Réductions et crédits d'impôt 2069-RCI-SD: each line classed as the form
 * ranks it, the patronage reduction (CGI 238 bis), the CICE formula, the
 * totals per category, and annexe III.
 */
export function form2069RciLines(input: Form2069RciInput): ForMillesime<Form2069Rci> {
  const sources = SOURCES.f2069[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  const amounts = input.amounts ?? []
  const r = F2069.recapitulatif({
    dateClotureIn: day(input.closingDate),
    montantsIn: amounts.map((a, i) => ({ ligne: rciLine(a.line, `amounts[${i}].line`), montant: money(a.amountCents, `amounts[${i}].amountCents`) })),
    donsEtVersementsIn: m0(input.donationsCents, 'donationsCents'),
    versementsAideAuxPersonnesIn: m0(input.donationsAidCents, 'donationsAidCents'),
    chiffreDAffairesIn: m0(input.turnoverCents, 'turnoverCents'),
    dontUnionEuropeenneIn: m0(input.ofWhichEuCents, 'ofWhichEuCents'),
    dontFederationsIn: m0(input.ofWhichFederationsCents, 'ofWhichFederationsCents'),
    ciceLigne1In: m0(input.ciceLine1Cents, 'ciceLine1Cents'),
    ciceLigne2In: m0(input.ciceLine2Cents, 'ciceLine2Cents'),
    ciceLigne3In: m0(input.ciceLine3Cents, 'ciceLine3Cents'),
    dontPrefinanceIn: m0(input.ofWhichPrefinancedCents, 'ofWhichPrefinancedCents'),
    dontDomIn: m0(input.ofWhichOverseasCents, 'ofWhichOverseasCents'),
  })
  const annex = F2069Annexe.listeDesBeneficiaires({
    donsEtVersementsIn: m0((input.donationsCents ?? 0) + (input.donationsAidCents ?? 0), 'donationsCents'),
    donsIn: (input.beneficiaries ?? []).map((b, i) => ({
      montant: money(b.amountCents, `beneficiaries[${i}].amountCents`),
      dateDeVersement: day(b.paymentDate),
      contrepartie: m0(b.considerationCents, `beneficiaries[${i}].considerationCents`),
    })),
  })
  const shown = new Set<Form2069RciLine>(amounts.map((a) => a.line))
  if (cents(r.mecenat) !== 0 || (input.donationsCents ?? 0) > 0) shown.add('Mecenat')
  if (cents(r.competitiviteEtEmploi) !== 0) shown.add('CompetitiviteEtEmploi')
  const lines = (Object.keys(F2069.LigneDuFormulaire) as Form2069RciLine[])
    .filter((l) => shown.has(l))
    .map((l) => {
      const c = F2069.classeDeLaLigne({ ligneIn: rciLine(l, l) })
      return {
        line: l,
        amount: euros(r.montantDe(rciLine(l, l))),
        frame: Number(c.cadre) as 1 | 2,
        category: CATEGORIES[c.categorie.tag],
        specialReturn: c.declarationSpeciale,
        stateAidTransparency: c.transparenceDesAides,
      }
    })
  const totals = {} as Record<Form2069RciCategory, number>
  for (const [tag, key] of Object.entries(CATEGORIES) as [F2069.Categorie['tag'], Form2069RciCategory][]) {
    totals[key] = euros(r.totalDe(F2069.Categorie[tag](null)))
  }
  return {
    available: true,
    millesime: input.millesime,
    sources,
    lines,
    patronage: euros(r.mecenat),
    cice: euros(r.competitiviteEtEmploi),
    ofWhichEu: euros(r.dontUnionEuropeenneArrondi),
    ofWhichFederations: euros(r.dontFederationsArrondi),
    ofWhichPrefinanced: euros(r.dontPrefinanceArrondi),
    ofWhichOverseas: euros(r.dontDomArrondi),
    totals,
    total: euros(r.total),
    annexRequired: annex.tableauRequis,
    annexTotalDonations: euros(annex.totalDesDons),
    annexTotalConsideration: euros(annex.totalDesContreparties),
  }
}
