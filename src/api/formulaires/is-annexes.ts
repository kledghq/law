/**
 * Corporate tax forms filed beside the return: the relevé de frais généraux
 * 2067-SD, the claim refund request 2573-SD and the reductions and credits
 * 2069-RCI-SD with its annexe III (patronage), and the research credits
 * 2069-A-SD. Every printed box, per
 * millésime, from the Catala of formulaires/dgfip/. Inputs in integer cents;
 * outputs in whole euros, as the forms take them.
 */

import * as R from '@kledg/catala-runtime'
import { cents, count, day, iso, money, type LawSource } from '../commun/common.js'
import type { ForMillesime } from './formulaires.js'
import * as F2067 from '../../generated/Releve2067_2026_releve.js'
import * as F2573 from '../../generated/Remb2573_2026_demande.js'
import * as F2069 from '../../generated/Rci2069_2026_credits.js'
import * as F2069Annexe from '../../generated/Rci2069_2026_mecenat.js'
import * as F2069A from '../../generated/Cir2069a_2026_credits.js'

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

// --- 2069-A-SD --------------------------------------------------------------------

/**
 * Lines of the 2069-A-SD that the declarant fills, by their number on the
 * form; `1_to_14_02`, `3a_to_14_02`, `3b_to_14_02` and `4_to_14_02` are the
 * part of lines 1, 3a, 3b and 4 incurred from 1 January to 14 February 2025,
 * for the two periods of line 6.
 */
export type Form2069AInputLine =
  | '1' | '1_to_14_02' | '2' | '3a' | '3a_to_14_02' | '3b' | '3b_to_14_02' | '4' | '4_to_14_02' | '5'
  | '8' | '9' | '10' | '11' | '12' | '13' | '15a' | '15b' | '16a' | '16b'
  | '23a' | '23b' | '24' | '25' | '26b' | '27' | '28' | '30' | '31' | '32' | '33b'
  | '37' | '41' | '43' | '65' | '66' | '67' | '68' | '69' | '72' | '73' | '74' | '75'
  | '76b' | '76c' | '76d' | '78' | '81' | '82a' | '82b' | '84' | '85' | '87' | '89'

/** Lines the form computes, in whole euros. `12_retained`, `13_retained` and `28_retained` are lines 12, 13 and 28 within their 60 000 € limit. */
export type Form2069AComputedLine =
  | '6' | '7' | '12_retained' | '13_retained' | '14' | '17' | '18' | '19' | '20' | '21' | '22' | '26a'
  | '28_retained' | '29' | '33a' | '34a' | '34b' | '35a' | '35b' | '36' | '38a' | '38b' | '39a' | '39b'
  | '40' | '42a' | '42b' | '44' | '45a' | '45b' | '46a' | '46b'
  | '70' | '71' | '76a' | '77' | '79a' | '79b' | '79c' | '80a' | '80b' | '83' | '86' | '88' | '90'

export interface Form2069A {
  /** Lines 34a and 86 above 100 000 000 €: cadre III, B applies, its lines are left to the declarant and lines 35a to 46b, 80a and 80b are 0. */
  frameIIIB: boolean
  lines: Record<Form2069AComputedLine, number>
}

const F2069A_SOURCES: Record<number, LawSource[]> = {
  2026: [
    src('Formulaire 2069-A-SD (cerfa n° 11081*28)', '2069-a-sd/2026/2069-a-sd_5266.pdf'),
    src('Notice 2069-A-NOT-SD (n° 50489#28)', '2069-a-sd/2026/2069-a-sd_5270.pdf'),
  ],
}

const F2069A_INPUTS: Record<Form2069AInputLine, string> = {
  '1': 'ligne1In', '1_to_14_02': 'ligne1JusquAu14FevrierIn', '2': 'ligne2In', '3a': 'ligne3aIn', '3a_to_14_02': 'ligne3aJusquAu14FevrierIn',
  '3b': 'ligne3bIn', '3b_to_14_02': 'ligne3bJusquAu14FevrierIn', '4': 'ligne4In', '4_to_14_02': 'ligne4JusquAu14FevrierIn', '5': 'ligne5In',
  '8': 'ligne8In', '9': 'ligne9In', '10': 'ligne10In', '11': 'ligne11In', '12': 'ligne12In', '13': 'ligne13In',
  '15a': 'ligne15aIn', '15b': 'ligne15bIn', '16a': 'ligne16aIn', '16b': 'ligne16bIn',
  '23a': 'ligne23aIn', '23b': 'ligne23bIn', '24': 'ligne24In', '25': 'ligne25In', '26b': 'ligne26bIn', '27': 'ligne27In', '28': 'ligne28In',
  '30': 'ligne30In', '31': 'ligne31In', '32': 'ligne32In', '33b': 'ligne33bIn', '37': 'ligne37In', '41': 'ligne41In', '43': 'ligne43In',
  '65': 'ligne65In', '66': 'ligne66In', '67': 'ligne67In', '68': 'ligne68In', '69': 'ligne69In',
  '72': 'ligne72In', '73': 'ligne73In', '74': 'ligne74In', '75': 'ligne75In', '76b': 'ligne76bIn', '76c': 'ligne76cIn', '76d': 'ligne76dIn',
  '78': 'ligne78In', '81': 'ligne81In', '82a': 'ligne82aIn', '82b': 'ligne82bIn', '84': 'ligne84In', '85': 'ligne85In', '87': 'ligne87In', '89': 'ligne89In',
}

const F2069A_OUTPUTS: Record<Form2069AComputedLine, keyof F2069A.CreditsRecherche> = {
  '6': 'ligne6', '7': 'ligne7', '12_retained': 'ligne12Retenue', '13_retained': 'ligne13Retenue', '14': 'ligne14', '17': 'ligne17', '18': 'ligne18',
  '19': 'ligne19', '20': 'ligne20', '21': 'ligne21', '22': 'ligne22', '26a': 'ligne26a', '28_retained': 'ligne28Retenue', '29': 'ligne29',
  '33a': 'ligne33a', '34a': 'ligne34a', '34b': 'ligne34b', '35a': 'ligne35a', '35b': 'ligne35b', '36': 'ligne36', '38a': 'ligne38a', '38b': 'ligne38b',
  '39a': 'ligne39a', '39b': 'ligne39b', '40': 'ligne40', '42a': 'ligne42a', '42b': 'ligne42b', '44': 'ligne44', '45a': 'ligne45a', '45b': 'ligne45b',
  '46a': 'ligne46a', '46b': 'ligne46b', '70': 'ligne70', '71': 'ligne71', '76a': 'ligne76a', '77': 'ligne77', '79a': 'ligne79a', '79b': 'ligne79b',
  '79c': 'ligne79c', '80a': 'ligne80a', '80b': 'ligne80b', '83': 'ligne83', '86': 'ligne86', '88': 'ligne88', '90': 'ligne90',
}

/**
 * Crédits d'impôt pour dépenses de recherche 2069-A-SD (millésime 2026,
 * expenses of 2025): the lines the form computes from the lines the
 * declarant fills (cents in, whole euros out, each amount rounded to the
 * nearest euro as the notice says): research (cadre I), collection (II),
 * the credit under 100 M€ (III, A), innovation (IV) and collaborative
 * research (V). Cadre III, B, the first page boxes, the shares received
 * from partnerships (VI), their allocation (VII) and the mobilisation of
 * the claim are left to the declarant.
 */
export function form2069ALines(input: { millesime: number; linesCents: Partial<Record<Form2069AInputLine, number>> }): ForMillesime<Form2069A> {
  const sources = F2069A_SOURCES[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  const args: Record<string, R.Money> = {}
  for (const [line, key] of Object.entries(F2069A_INPUTS) as [Form2069AInputLine, string][]) {
    const c = input.linesCents[line] ?? 0
    if (c < 0) throw new RangeError(`linesCents.${line} must not be negative, got ${c}`)
    args[key] = money(c, `linesCents.${line}`)
  }
  const r = F2069A.creditsRecherche(args as unknown as Parameters<typeof F2069A.creditsRecherche>[0])
  const lines = {} as Record<Form2069AComputedLine, number>
  for (const [line, key] of Object.entries(F2069A_OUTPUTS) as [Form2069AComputedLine, keyof F2069A.CreditsRecherche][]) {
    lines[line] = euros(r[key] as R.Money)
  }
  return { available: true, millesime: input.millesime, sources, frameIIIB: r.cadreIiiB, lines }
}
