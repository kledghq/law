/**
 * Payroll obligations outside the payslip lines: employer contributions on
 * termination indemnities and equity grants, collective health cover
 * (portabilité, membership waivers), public transport passes, employer
 * sick pay, employment of disabled workers, participation and value
 * sharing, the construction effort (PEEC), the tax on the employment of
 * foreign workers, exposure to professional risk factors, the BTP paid
 * leave fund and the filing of apprenticeship contracts.
 *
 * Every rule comes from a Catala module of an article. The caller gives the
 * facts the articles leave to the employer (headcounts, durations, the
 * category of a sum, the minimum wage of the period); each function says
 * which.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Termination from '../../generated/Securite_sociale_l137_12.js'
import * as Equity from '../../generated/Securite_sociale_l137_13.js'
import * as EquityGain from '../../generated/Securite_sociale_l137_14.js'
import * as Portability from '../../generated/Securite_sociale_l911_8.js'
import * as CoverWaiver from '../../generated/Securite_sociale_r242_1_6.js'
import * as CoverDispense from '../../generated/Securite_sociale_d911_2.js'
import * as Transport from '../../generated/Travail_r3261_1.js'
import * as TransportPartTime from '../../generated/Travail_r3261_9.js'
import * as TransportRefund from '../../generated/Travail_r3261_4.js'
import * as SickRight from '../../generated/Travail_l1226_1.js'
import * as SickPay from '../../generated/Travail_d1226_1.js'
import * as SickWaiting from '../../generated/Travail_d1226_3.js'
import * as SickTopUp from '../../generated/Travail_d1226_5.js'
import * as Oeth from '../../generated/Travail_l5212_1.js'
import * as OethRate from '../../generated/Travail_l5212_2.js'
import * as OethRequired from '../../generated/Travail_d5212_2.js'
import * as OethBeneficiaries from '../../generated/Travail_d5212_3.js'
import * as OethContribution from '../../generated/Travail_d5212_20.js'
import * as OethContracts from '../../generated/Travail_d5212_22.js'
import * as OethExpenses from '../../generated/Travail_d5212_23.js'
import * as OethJobs from '../../generated/Travail_d5212_24.js'
import * as Participation from '../../generated/Travail_l3322_2.js'
import * as Reserve from '../../generated/Travail_l3324_1.js'
import * as ValueSharing from '../../generated/Loi_2023_1107_5.js'
import * as Peec from '../../generated/Construction_et_de_l_habitation_l313_1.js'
import * as PeecContribution from '../../generated/Construction_et_de_l_habitation_l313_4.js'
import * as ForeignTax from '../../generated/Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_l436_10.js'
import * as ForeignTaxFiling from '../../generated/Entree_et_du_sejour_des_etrangers_et_du_droit_d_asile_d436_2.js'
import * as Exposure from '../../generated/Travail_d4163_2.js'
import * as LeaveFund from '../../generated/Travail_d3141_12.js'
import * as Apprentice from '../../generated/Travail_d6224_1.js'
import * as OethFiling from '../../generated/Travail_d5212_8.js'
import * as ExposureFiling from '../../generated/Travail_r4163_8.js'
import * as ApprenticeshipSurcharge from '../../generated/Travail_l6242_1.js'

/** LEGIARTI id of each version, by its Texte constructor (two versions starting the same day: the one that stayed in force). */
const IDS: Record<string, string> = {
  Securitesocialel13712_2011_12_23: 'LEGIARTI000025009577',
  Securitesocialel13712_2018_06_14: 'LEGIARTI000037064371',
  Securitesocialel13712_2023_09_01: 'LEGIARTI000047452702',
  Securitesocialel13712_2025_12_31: 'LEGIARTI000053282399',
  Securitesocialel13713_2018_01_01: 'LEGIARTI000036390576',
  Securitesocialel13713_2021_01_01: 'LEGIARTI000042915212',
  Securitesocialel13713_2025_03_01: 'LEGIARTI000051284578',
  Securitesocialel13714_2016_12_31: 'LEGIARTI000033812493',
  Securitesocialel13714_2025_12_31: 'LEGIARTI000053278796',
  Securitesocialel9118_2013_06_17: 'LEGIARTI000027549338',
  Securitesocialer24216_2014_07_11: 'LEGIARTI000029217401',
  Securitesocialer24216_2019_11_01: 'LEGIARTI000038701542',
  Securitesocialed9112_2016_01_01: 'LEGIARTI000031813720',
  Securitesocialed9112_2018_09_30: 'LEGIARTI000037456485',
  Securitesocialed9112_2019_11_01: 'LEGIARTI000038682723',
  Travailr32611_2009_01_01: 'LEGIARTI000020080272',
  Travailr32614_2009_01_01: 'LEGIARTI000020080265',
  Travailr32619_2009_01_01: 'LEGIARTI000020080251',
  Travaill12261_2015_12_23: 'LEGIARTI000031687748',
  Travaill12261_2026_06_27: 'LEGIARTI000054331868',
  Travaild12261_2008_05_01: 'LEGIARTI000018537770',
  Travaild12262_2008_07_20: 'LEGIARTI000019225871',
  Travaild12263_2008_07_20: 'LEGIARTI000019225874',
  Travaild12264_2008_05_01: 'LEGIARTI000018537764',
  Travaild12265_2008_05_01: 'LEGIARTI000018537762',
  Travaill52121_2012_03_24: 'LEGIARTI000025578829',
  Travaill52121_2020_01_01: 'LEGIARTI000038610114',
  Travaill52121_2022_01_01: 'LEGIARTI000044982351',
  Travaill52122_2008_05_01: 'LEGIARTI000006903680',
  Travaill52122_2020_01_01: 'LEGIARTI000037388717',
  Travaild52122_2020_01_01: 'LEGIARTI000038626744',
  Travaild52123_2020_01_01: 'LEGIARTI000038634342',
  Travaild521220_2020_01_01: 'LEGIARTI000038562466',
  Travaild521220_2023_04_23: 'LEGIARTI000047480923',
  Travaild521221_2020_01_01: 'LEGIARTI000038562462',
  Travaild521222_2020_01_01: 'LEGIARTI000038562458',
  Travaild521222_2021_01_01: 'LEGIARTI000042502709',
  Travaild521223_2020_01_01: 'LEGIARTI000038562454',
  Travaild521223_2021_01_01: 'LEGIARTI000042502705',
  Travaild521224_2021_01_01: 'LEGIARTI000042502703',
  Travaill33222_2015_08_08: 'LEGIARTI000031012130',
  Travaill33222_2019_01_01: 'LEGIARTI000038613208',
  Travaill33241_2018_01_01: 'LEGIARTI000035902467',
  Travaill33241_2022_01_01: 'LEGIARTI000044990528',
  Travaill33241_2026_01_01: 'LEGIARTI000053544617',
  Loi202311075_2023_12_01: 'LEGIARTI000048485538',
  Constructionetdelhabitationl3131_2016_10_22: 'LEGIARTI000033282420',
  Constructionetdelhabitationl3131_2018_09_01: 'LEGIARTI000037075116',
  Constructionetdelhabitationl3131_2018_12_23: 'LEGIARTI000037949687',
  Constructionetdelhabitationl3131_2020_01_01: 'LEGIARTI000038610274',
  Constructionetdelhabitationl3134_2014_04_01: 'LEGIARTI000028670832',
  Constructionetdelhabitationl3134_2019_01_01: 'LEGIARTI000037387268',
  Constructionetdelhabitationl3134_2027_01_01: 'LEGIARTI000053151481',
  Constructionetdelhabitationl3135_1998_07_03: 'LEGIARTI000006824844',
  Entreeetdusejourdesetrangersetdudroitdasilel43610_2021_05_01: 'LEGIARTI000042776280',
  Entreeetdusejourdesetrangersetdudroitdasilel43610_2023_01_01: 'LEGIARTI000046872799',
  Entreeetdusejourdesetrangersetdudroitdasiled4361_2021_05_01: 'LEGIARTI000042806780',
  Entreeetdusejourdesetrangersetdudroitdasiled4362_2021_05_01: 'LEGIARTI000042806778',
  Entreeetdusejourdesetrangersetdudroitdasiled4362_2023_02_24: 'LEGIARTI000047216100',
  Travaild41632_2019_01_01: 'LEGIARTI000036410046',
  Travaild41632_2023_09_01: 'LEGIARTI000047962458',
  Travaild314112_2009_05_03: 'LEGIARTI000020572124',
  Travaild62241_2020_01_01: 'LEGIARTI000039789635',
  Travaild52128_2021_01_01: 'LEGIARTI000042502799',
  Travaild52128_2021_07_12: 'LEGIARTI000043780212',
  Travaild52128_2023_04_23: 'LEGIARTI000047480928',
  Travailr41638_2019_01_01: 'LEGIARTI000036409881',
  Travaill62421_2014_08_10: 'LEGIARTI000029355070',
  Travaill62421_2022_01_01: 'LEGIARTI000043701803',
  Travaill62421_2023_12_31: 'LEGIARTI000048839886',
}

/** An article as a source: label and the version a Texte constructor names. */
function source(label: string, texte: { tag: string }): LawSource {
  const id = IDS[texte.tag]
  if (!id) throw new RangeError(`Unknown version ${texte.tag} of ${label}`)
  return art(label, id)
}

/** The result with its sources, or no rule when the first text is not in force. */
function dated<V>(asOf: string, texte: { tag: string }, sources: () => LawSource[], result: () => V): Dated<V> {
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = result()
  return { applicable: true, asOf, version: texte.tag, sources: sources(), ...r }
}

const bp = (d: R.Decimal): number => Number((d.num * 10_000n) / d.den)
const number = (d: R.Decimal): number => Number((d.num * 10_000n) / d.den) / 10_000
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}
const decimal = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number, zero or more, got ${x}`)
  return R.Decimal.of(String(x))
}

// Contributions on termination indemnities and equity grants (CSS art. L137-12 to L137-14)

export type TerminationKind = 'forced_retirement' | 'agreed_termination'

/**
 * Employer contribution on the indemnity of a mise à la retraite (50 % until
 * 30 December 2025, 30 % from 2023-09-01 under the wording then in force,
 * see the version) and, from 1 September 2023, of a rupture conventionnelle
 * (30 %), on the part excluded from social contributions (CSS art.
 * L137-12). Before September 2023 a rupture conventionnelle bore the forfait
 * social instead (forfaitSocialLiability). `exemptCents` is the part of the
 * indemnity excluded from the contribution base (7° of II of L242-1).
 */
export function terminationContribution(input: { asOf: string; kind: TerminationKind; indemnityCents: number; exemptCents: number }): Dated<{ concerned: boolean; baseCents: number; rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Termination.texteApplicable({ dateAppreciationIn: asOf })
  const kind = input.kind === 'forced_retirement' ? Termination.CasRupture.MiseALaRetraite : Termination.CasRupture.RuptureConventionnelle
  return dated(input.asOf, texte, () => [source('CSS, art. L137-12', texte)], () => {
    const r = Termination.contribution({ dateAppreciationIn: asOf, casIn: kind(null), indemniteIn: money(input.indemnityCents, 'indemnityCents'), partExclueIn: money(input.exemptCents, 'exemptCents') })
    return { concerned: r.concerne, baseCents: cents(r.assiette), rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

export interface EquityGrantInput {
  /** Day of the grant decision. */
  asOf: string
  kind: 'stock_options' | 'free_shares'
  /** Options: base chosen by the employer, fair value of the options or a quarter of the value of the shares. */
  optionsBase?: 'fair_value' | 'quarter_of_shares'
  optionsFairValueCents?: number
  sharesUnderOptionsValueCents?: number
  /** Free shares: day the beneficiary acquires them and their value then. */
  acquisitionDate?: string
  acquiredSharesValueCents?: number
  /** Exemption conditions of free shares, at the grant decision. */
  noDividendSinceCreation?: boolean
  sme?: boolean
  midCap?: boolean
  deMinimisRespected?: boolean
  /** Annual social security ceiling (CSS art. L241-3). */
  annualCeilingCents?: number
  /** Free shares already acquired by the employee this year and the three previous ones. */
  acquiredLastFourYearsCents?: number
}

/**
 * Employer contribution on stock options (30 % of the base chosen) and free
 * shares (20 %, 30 % for decisions from 1 March 2025) granted to employees
 * and directors, with the exemption of free shares of SMEs (and mid-caps
 * from 2021) that never paid a dividend within the ceiling, and the month
 * the contribution falls due (CSS art. L137-13).
 */
export function equityGrantContribution(input: EquityGrantInput): Dated<{ eligibleCompany: boolean; valueCents: number; exemptCents: number; baseCents: number; rateBp: number; contributionCents: number; dueMonth: string }> {
  const asOf = day(input.asOf)
  const { texte } = Equity.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CSS, art. L137-13', texte)], () => {
    const r = Equity.contribution({
      dateAppreciationIn: asOf,
      natureIn: (input.kind === 'stock_options' ? Equity.NatureAttribution.Options : Equity.NatureAttribution.ActionsGratuites)(null),
      choixAssietteOptionsIn: (input.optionsBase === 'quarter_of_shares' ? Equity.AssietteOptions.QuartValeurActions : Equity.AssietteOptions.JusteValeur)(null),
      justeValeurOptionsIn: money(input.optionsFairValueCents ?? 0, 'optionsFairValueCents'),
      valeurActionsSousOptionsIn: money(input.sharesUnderOptionsValueCents ?? 0, 'sharesUnderOptionsValueCents'),
      dateAcquisitionIn: day(input.acquisitionDate ?? input.asOf),
      valeurActionsAcquisesIn: money(input.acquiredSharesValueCents ?? 0, 'acquiredSharesValueCents'),
      aucunDividendeDepuisCreationIn: input.noDividendSinceCreation ?? false,
      petiteOuMoyenneEntrepriseIn: input.sme ?? false,
      entrepriseTailleIntermediaireIn: input.midCap ?? false,
      reglementDeMinimisRespecteIn: input.deMinimisRespected ?? false,
      plafondSecuriteSocialeIn: money(input.annualCeilingCents ?? 0, 'annualCeilingCents'),
      dejaAcquisesQuatreAnsIn: money(input.acquiredLastFourYearsCents ?? 0, 'acquiredLastFourYearsCents'),
    })
    return { eligibleCompany: r.entrepriseEligible, valueCents: cents(r.valeur), exemptCents: cents(r.partExoneree), baseCents: cents(r.assiette), rateBp: bp(r.taux), contributionCents: cents(r.contribution), dueMonth: iso(r.moisExigibilite) }
  })
}

/** Employee contribution of 10 % on the gain of stock options or free shares taxed as salary (CSS art. L137-14). */
export function equityGainContribution(input: { asOf: string; gainCents: number; taxedAsSalary: boolean }): Dated<{ rateBp: number; contributionCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = EquityGain.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CSS, art. L137-14', texte)], () => {
    const r = EquityGain.contribution({ dateAppreciationIn: asOf, avantageIn: money(input.gainCents, 'gainCents'), imposeCommeSalaireIn: input.taxedAsSalary })
    return { rateBp: bp(r.taux), contributionCents: cents(r.contribution) }
  })
}

// Collective health cover (CSS art. L911-8, R242-1-6, D911-2)

/**
 * Free continuation of the collective health and prévoyance cover after the
 * contract ends (portabilité): due unless dismissed for gross misconduct,
 * to a former employee entitled to unemployment insurance, for as many
 * months as the last contracts lasted (rounded up), twelve at most (CSS art.
 * L911-8). `asOf` is the last day of the contract.
 */
export function healthCoverPortability(input: { asOf: string; contractsStart: string; grossMisconduct: boolean; unemploymentEntitlement: boolean; rightsOpenedWithEmployer: boolean }): Dated<{ entitled: boolean; contractMonths: number; months: number; latestEnd: string }> {
  const asOf = day(input.asOf)
  const { texte } = Portability.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CSS, art. L911-8', texte)], () => {
    const r = Portability.portabilite({ dateAppreciationIn: asOf, debutContratsIn: day(input.contractsStart), fauteLourdeIn: input.grossMisconduct, droitAssuranceChomageIn: input.unemploymentEntitlement, droitsOuvertsChezDernierEmployeurIn: input.rightsOpenedWithEmployer })
    return { entitled: r.beneficie, contractMonths: Number(r.dureeContratsMois), months: Number(r.moisMaintien), latestEnd: iso(r.finMaintienAuPlusTard) }
  })
}

export type HealthCoverWaiverCase = 'hired_before_unilateral_decision' | 'fixed_term_12_months_or_more' | 'fixed_term_under_12_months' | 'part_time_or_apprentice' | 'css' | 'acs' | 'individual_insurance' | 'other_collective_cover'

/**
 * Whether an employee may decline the mandatory collective cover without
 * the employer losing the social exclusion of its contributions (CSS art.
 * R242-1-6): the cases a to f, on the conditions of each (provided by the
 * act, written request and proof, employee contribution of 10 % of gross pay
 * or more for part-timers and apprentices, cover still running).
 */
export function healthCoverWaiver(input: { asOf: string; case: HealthCoverWaiverCase; providedByAct: boolean; unilateralDecision: boolean; contractMonths?: number; proofGiven: boolean; employeeContributionCents?: number; grossPayCents?: number; coverRunning: boolean }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = CoverWaiver.texteApplicable({ dateAppreciationIn: asOf })
  const C = CoverWaiver.CasDispense
  const kind = {
    hired_before_unilateral_decision: C.EmbaucheAvantDecisionUnilaterale,
    fixed_term_12_months_or_more: C.ContratCourtDouzeMoisOuPlus,
    fixed_term_under_12_months: C.ContratCourtMoinsDeDouzeMois,
    part_time_or_apprentice: C.TempsPartielOuApprenti,
    css: C.ComplementaireSanteSolidaire,
    acs: C.AideAcquisitionComplementaire,
    individual_insurance: C.AssuranceIndividuelle,
    other_collective_cover: C.AutreCouvertureCollective,
  }[input.case]
  return dated(input.asOf, texte, () => [source('CSS, art. R242-1-6', texte)], () => {
    const r = CoverWaiver.dispenseAdhesion({
      dateAppreciationIn: asOf,
      casIn: kind(null),
      actePrevoitLeCasIn: input.providedByAct,
      decisionUnilateraleIn: input.unilateralDecision,
      dureeContratMoisIn: whole(input.contractMonths ?? 0, 'contractMonths'),
      justificatifProduitIn: input.proofGiven,
      cotisationSalarialeIn: money(input.employeeContributionCents ?? 0, 'employeeContributionCents'),
      remunerationBruteIn: money(input.grossPayCents ?? 0, 'grossPayCents'),
      couvertureEnCoursIn: input.coverRunning,
    })
    return { allowed: r.dispenseAdmise }
  })
}

export type HealthCoverDispenseReason = 'css' | 'acs' | 'individual_insurance' | 'cover_from_other_job' | 'other'

/** Whether an employee may decline the cover the employer must offer, whatever the act says (CSS art. D911-2, from 2016; the ACS case until 31 October 2019). */
export function healthCoverDispense(input: { asOf: string; reason: HealthCoverDispenseReason; coverRunning: boolean }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = CoverDispense.texteApplicable({ dateAppreciationIn: asOf })
  const M = CoverDispense.MotifDispense
  const reason = { css: M.ComplementaireSanteSolidaire, acs: M.AideAcquisitionComplementaire, individual_insurance: M.AssuranceIndividuelle, cover_from_other_job: M.CouvertureAutreEmploi, other: M.AutreMotif }[input.reason]
  return dated(input.asOf, texte, () => [source('CSS, art. D911-2', texte)], () => {
    const r = CoverDispense.dispense({ dateAppreciationIn: asOf, motifIn: reason(null), couvertureEnCoursIn: input.coverRunning })
    return { allowed: r.dispensePossible }
  })
}

// Public transport passes (C. trav. art. R3261-1, R3261-4, R3261-9)

/**
 * Employer's share of the public transport or bike-hire passes of an
 * employee: half of their cost (C. trav. art. R3261-1); a part-timer
 * working at least half the full-time hours gets the same, one working less
 * a share in proportion to the hours over half the full time (R3261-9).
 * Give `weeklyHours` and `fullTimeHours` for a part-timer.
 */
export function transportPassRefund(input: { asOf: string; passCostCents: number; weeklyHours?: number; fullTimeHours?: number }): Dated<{ rateBp: number; shareBp: number; refundCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Transport.texteApplicable({ dateAppreciationIn: asOf })
  const partTime = input.weeklyHours !== undefined && input.fullTimeHours !== undefined
  const sources: LawSource[] = []
  const first = () => source('Code du travail, art. R3261-1', texte)
  return dated(input.asOf, texte, () => sources, () => {
    sources.push(first())
    const full = Transport.priseEnCharge({ dateAppreciationIn: asOf, coutTitresIn: money(input.passCostCents, 'passCostCents') })
    if (!partTime) return { rateBp: bp(full.taux), shareBp: 10_000, refundCents: cents(full.priseEnCharge) }
    const pt = TransportPartTime.texteApplicable({ dateAppreciationIn: asOf })
    sources.push(source('Code du travail, art. R3261-9', pt.texte))
    const r = TransportPartTime.priseEnChargeTempsPartiel({ dateAppreciationIn: asOf, coutTitresIn: money(input.passCostCents, 'passCostCents'), heuresSalarieIn: decimal(input.weeklyHours!, 'weeklyHours'), dureeTempsCompletIn: decimal(input.fullTimeHours!, 'fullTimeHours') })
    return { rateBp: bp(full.taux), shareBp: bp(r.proportion), refundCents: cents(r.priseEnCharge) }
  })
}

/** Last day to refund the passes validated in the month of `asOf` (end of the next month), and the monthly part of an annual pass spread over its months of use (C. trav. art. R3261-4). */
export function transportRefundSchedule(input: { asOf: string; annualPassRefundCents?: number; monthsOfUse?: number }): Dated<{ deadline: string; monthlyCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = TransportRefund.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. R3261-4', texte)], () => {
    const r = TransportRefund.remboursement({ dateAppreciationIn: asOf, priseEnChargeTitreAnnuelIn: money(input.annualPassRefundCents ?? 0, 'annualPassRefundCents'), moisUtilisationIn: whole(input.monthsOfUse ?? 0, 'monthsOfUse') })
    return { deadline: iso(r.dateLimite), monthlyCents: cents(r.partMensuelle) }
  })
}

// Employer sick pay (C. trav. art. L1226-1, D1226-1 to D1226-5)

export interface SickPayEntitlementInput {
  /** First day of the absence. */
  asOf: string
  hireDate: string
  certifiedWithin48Hours: boolean
  /** Person of CSS art. L169-1 (victim of terrorism): no seniority condition. */
  terrorismVictim?: boolean
  coveredBySocialSecurity: boolean
  treatedInFranceOrEea: boolean
  /** Home worker, seasonal, intermittent or temporary employee. */
  excludedCategory?: boolean
  /** Proven fraud on daily allowances the employer was told of (from 27 June 2026). */
  provenFraud?: boolean
}

/** Whether an employee off sick or injured is entitled to the employer's top-up: one year of service, certificate within 48 hours, covered by the sécurité sociale, treated in France or the EEA, not in an excluded category (C. trav. art. L1226-1). */
export function sickPayEntitlement(input: SickPayEntitlementInput): Dated<{ enoughService: boolean; entitled: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = SickRight.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. L1226-1', texte)], () => {
    const r = SickRight.droit({
      dateAppreciationIn: asOf,
      dateEntreeEntrepriseIn: day(input.hireDate),
      justifieeSous48HeuresIn: input.certifiedWithin48Hours,
      personneL169_1In: input.terrorismVictim ?? false,
      priseEnChargeSecuriteSocialeIn: input.coveredBySocialSecurity,
      soigneFranceUeEeeIn: input.treatedInFranceOrEea,
      categorieExclueIn: input.excludedCategory ?? false,
      fraudeAvereeIn: input.provenFraud ?? false,
    })
    return { enoughService: r.ancienneteSuffisante, entitled: r.droit }
  })
}

export type SickLeaveOrigin = 'work_accident_or_disease' | 'commuting_accident' | 'other'

export interface SickPayInput {
  /** First day of the absence. */
  asOf: string
  origin: SickLeaveOrigin
  /** Calendar days of the absence. */
  daysOff: number
  yearsOfService: number
  /** Days already paid at 90 % and at two thirds in the previous twelve months. */
  daysAt90Used?: number
  daysAtTwoThirdsUsed?: number
  /** Gross daily pay the employee would have earned. */
  dailyPayCents: number
  /** Daily allowances of the sécurité sociale and prévoyance benefits paid for by the employer, for the absence. */
  dailyAllowancesCents?: number
  employerProvidentCents?: number
}

/**
 * Pay the employer guarantees during a sick leave: after a seven-day
 * waiting period (none for a work accident or occupational disease), 90 %
 * of pay for 30 days then two thirds for 30 days, each period lengthened by
 * ten days per five years of service beyond one year, up to 90 days, net of
 * the days already paid in the previous twelve months (C. trav. art.
 * D1226-1 to D1226-4); the top-up is the guarantee less the daily
 * allowances and the employer-funded prévoyance (D1226-5).
 */
export function sickPay(input: SickPayInput): Dated<{ waitingDays: number; daysAt90: number; daysAtTwoThirds: number; guaranteeCents: number; topUpCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = SickPay.texteApplicable({ dateAppreciationIn: asOf })
  const O = SickWaiting.OrigineArret
  const origin = { work_accident_or_disease: O.AccidentDuTravailOuMaladieProfessionnelle, commuting_accident: O.AccidentDeTrajet, other: O.AutreCause }[input.origin]
  const sources = () => [
    source('Code du travail, art. D1226-1', texte),
    source('Code du travail, art. D1226-2', { tag: 'Travaild12262_2008_07_20' }),
    source('Code du travail, art. D1226-3', { tag: 'Travaild12263_2008_07_20' }),
    source('Code du travail, art. D1226-4', { tag: 'Travaild12264_2008_05_01' }),
    source('Code du travail, art. D1226-5', { tag: 'Travaild12265_2008_05_01' }),
  ]
  return dated(input.asOf, texte, sources, () => {
    const r = SickPay.indemnite({
      dateAppreciationIn: asOf,
      origineIn: origin(null),
      joursAbsenceIn: whole(input.daysOff, 'daysOff'),
      anneesAncienneteIn: whole(input.yearsOfService, 'yearsOfService'),
      joursDejaA90In: whole(input.daysAt90Used ?? 0, 'daysAt90Used'),
      joursDejaAuxDeuxTiersIn: whole(input.daysAtTwoThirdsUsed ?? 0, 'daysAtTwoThirdsUsed'),
      remunerationJournaliereIn: money(input.dailyPayCents, 'dailyPayCents'),
    })
    const t = SickTopUp.complement({ dateAppreciationIn: asOf, garantieIn: r.garantie, indemnitesJournalieresIn: money(input.dailyAllowancesCents ?? 0, 'dailyAllowancesCents'), prevoyancePartEmployeurIn: money(input.employerProvidentCents ?? 0, 'employerProvidentCents') })
    return { waitingDays: Number(r.joursCarence), daysAt90: Number(r.joursA90), daysAtTwoThirds: Number(r.joursAuxDeuxTiers), guaranteeCents: cents(r.garantie), topUpCents: cents(t.indemniteComplementaire) }
  })
}

// Employment of disabled workers (C. trav. art. L5212-1, L5212-2, D5212-2 to D5212-24)

/**
 * Whether an employer is bound by the employment obligation of disabled
 * workers (20 employees or more; from 2020 the headcount and the crossing of
 * the threshold follow CSS art. L130-1) and declares its beneficiaries
 * (every employer from 2020), the 6 % rate, and from 2020 the number of
 * beneficiaries to employ (headcount × 6 %, rounded down) (C. trav. art.
 * L5212-1, L5212-2, D5212-2).
 */
export function disabledEmploymentObligation(input: { asOf: string; headcount: number; thresholdCrossed: boolean }): Dated<{ bound: boolean; declares: boolean; rateBp: number; requiredCount: number | null }> {
  const asOf = day(input.asOf)
  const { texte } = Oeth.texteApplicable({ dateAppreciationIn: asOf })
  const rate = OethRate.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources: LawSource[] = []
  const first = () => source('Code du travail, art. L5212-1', texte)
  return dated(input.asOf, texte, () => sources, () => {
    sources.push(first())
    const headcount = decimal(input.headcount, 'headcount')
    const r = Oeth.assujettissement({ dateAppreciationIn: asOf, effectifIn: headcount, seuilVingtFranchiIn: input.thresholdCrossed })
    sources.push(source('Code du travail, art. L5212-2', rate))
    const req = OethRequired.texteApplicable({ dateAppreciationIn: asOf }).texte
    let requiredCount: number | null = null
    if (req.tag !== 'AucunTexte') {
      sources.push(source('Code du travail, art. D5212-2', req))
      requiredCount = Number(OethRequired.nombreObligatoire({ dateAppreciationIn: asOf, effectifAssujettissementIn: headcount }).nombreDu)
    }
    return { bound: r.assujetti, declares: r.declarationObligatoire, rateBp: bp(OethRate.taux({ dateAppreciationIn: asOf }).taux), requiredCount }
  })
}

export interface DisabledEmploymentContributionInput {
  /** A day of the year the contribution is due for. */
  asOf: string
  headcount: number
  /** Beneficiaries employed under 50 and from 50 in the year (D5212-3). */
  beneficiariesUnder50: number
  beneficiaries50AndOver?: number
  /** Gross hourly minimum wage on 31 December of the year. */
  hourlyMinimumWageCents: number
  /** D5212-21: for more than three years, no beneficiary employed and no agreement of L5212-8; contracts of L5212-10-1 over four years. */
  noBeneficiaryThreeYears?: boolean
  noAgreementThreeYears?: boolean
  contractsFourYearsCents?: number
  /** D5212-22: price excluding VAT less the costs of the contracts with the sheltered sector. */
  shelteredContractsNetCents?: number
  /** D5212-23: deductible expenses of L5212-11. */
  expensesCents?: number
  /** D5212-24 (from 2021): headcount in jobs requiring particular aptitude. */
  aptitudeJobsHeadcount?: number
}

/**
 * Annual contribution of an employer short of the 6 % of disabled workers,
 * from 2020: missing beneficiaries times 400, 500 or 600 hourly minimum
 * wages by headcount (1 500 after more than three years without action),
 * less the deductions for contracts with the sheltered sector (30 % of the
 * net price, capped at 50 % or 75 % of the contribution), expenses (capped
 * at 10 %) and jobs requiring particular aptitude (17 hourly minimum wages
 * each) (C. trav. art. D5212-3, D5212-20 to D5212-24).
 */
export function disabledEmploymentContribution(input: DisabledEmploymentContributionInput): Dated<{ beneficiaries: number; requiredCount: number; missing: number; wageMultiple: number; grossCents: number; contractsDeductionCents: number; expensesDeductionCents: number; jobsDeductionCents: number; dueCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = OethContribution.texteApplicable({ dateAppreciationIn: asOf })
  const sources: LawSource[] = []
  const first = () => source('Code du travail, art. D5212-20', texte)
  return dated(input.asOf, texte, () => sources, () => {
    sources.push(first())
    const b = OethBeneficiaries.effectifBeneficiaires({ dateAppreciationIn: asOf, beneficiairesMoinsDe50AnsIn: decimal(input.beneficiariesUnder50, 'beneficiariesUnder50'), beneficiaires50AnsEtPlusIn: decimal(input.beneficiaries50AndOver ?? 0, 'beneficiaries50AndOver') })
    sources.push(source('Code du travail, art. D5212-3', OethBeneficiaries.texteApplicable({ dateAppreciationIn: asOf }).texte), source('Code du travail, art. D5212-21', { tag: 'Travaild521221_2020_01_01' }))
    const smic = money(input.hourlyMinimumWageCents, 'hourlyMinimumWageCents')
    const c = OethContribution.contribution({
      dateAppreciationIn: asOf,
      effectifAssujettissementIn: decimal(input.headcount, 'headcount'),
      beneficiairesEmployesIn: b.effectif,
      smicHoraireIn: smic,
      aucunBeneficiaireEmployeTroisAnsIn: input.noBeneficiaryThreeYears ?? false,
      aucunAccordL5212_8TroisAnsIn: input.noAgreementThreeYears ?? false,
      contratsQuatreAnsIn: money(input.contractsFourYearsCents ?? 0, 'contractsFourYearsCents'),
    })
    const k = OethContracts.deductionContrats({ dateAppreciationIn: asOf, prixNetDesCoutsIn: money(input.shelteredContractsNetCents ?? 0, 'shelteredContractsNetCents'), contributionAvantDeductionsIn: c.contribution, auMoinsMoitieDuTauxIn: atLeastHalfRate(b.effectif, decimal(input.headcount, 'headcount')) })
    sources.push(source('Code du travail, art. D5212-22', OethContracts.texteApplicable({ dateAppreciationIn: asOf }).texte))
    const e = OethExpenses.deductionDepenses({ dateAppreciationIn: asOf, depensesIn: money(input.expensesCents ?? 0, 'expensesCents'), contributionAvantDeductionsIn: c.contribution })
    sources.push(source('Code du travail, art. D5212-23', OethExpenses.texteApplicable({ dateAppreciationIn: asOf }).texte))
    const jobsText = OethJobs.texteApplicable({ dateAppreciationIn: asOf }).texte
    let jobs = 0n
    if (jobsText.tag !== 'AucunTexte') {
      sources.push(source('Code du travail, art. D5212-24', jobsText))
      jobs = OethJobs.deductionEmplois({ dateAppreciationIn: asOf, effectifEmploisAptitudeIn: decimal(input.aptitudeJobsHeadcount ?? 0, 'aptitudeJobsHeadcount'), smicHoraireIn: smic }).deduction
    }
    const due = c.contribution - k.deduction - e.deduction - jobs
    return {
      beneficiaries: number(b.effectif),
      requiredCount: Number(c.nombreObligatoire),
      missing: number(c.manquants),
      wageMultiple: number(c.multipleSmic),
      grossCents: cents(c.contribution),
      contractsDeductionCents: cents(k.deduction),
      expensesDeductionCents: cents(e.deduction),
      jobsDeductionCents: cents(jobs),
      dueCents: cents(due > 0n ? due : 0n),
    }
  })
}

/** Beneficiaries employed reach half the 6 % rate of L5212-2: at least 3 % of the headcount. */
function atLeastHalfRate(beneficiaries: R.Decimal, headcount: R.Decimal): boolean {
  return beneficiaries.num * 100n * headcount.den >= 3n * headcount.num * beneficiaries.den
}

// Participation and value sharing (C. trav. art. L3322-2, L3324-1; loi n° 2023-1107, art. 5)

/**
 * Whether a company must set up participation for an exercise (`asOf` its
 * first day): until 2018, 50 employees or more for twelve months over the
 * last three exercises; from 2019, after five consecutive calendar years at
 * 50 or more under CSS art. L130-1 (C. trav. art. L3322-2).
 */
export function participationRequired(input: { asOf: string; monthsAt50LastThreeExercises?: number; consecutiveYearsAt50?: number }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Participation.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. L3322-2', texte)], () => {
    const r = Participation.obligation({ dateAppreciationIn: asOf, moisAuMoins50TroisExercicesIn: whole(input.monthsAt50LastThreeExercises ?? 0, 'monthsAt50LastThreeExercises'), anneesConsecutivesAuMoins50In: whole(input.consecutiveYearsAt50 ?? 0, 'consecutiveYearsAt50') })
    return { required: r.obligation }
  })
}

/**
 * Special participation reserve of an exercise (`asOf` its closing day): RSP
 * = ½ (B − 5 % C) × S / VA, zero when the net profit does not exceed 5 % of
 * equity (C. trav. art. L3324-1). The net profit B is given after its tax
 * and with the exempt profits and the provision for investment added back.
 */
export function participationReserve(input: { asOf: string; netProfitCents: number; equityCents: number; salariesCents: number; valueAddedCents: number }): Dated<{ profitAfterEquityReturnCents: number; reserveCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Reserve.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. L3324-1', texte)], () => {
    const r = Reserve.reserveSpeciale({ dateAppreciationIn: asOf, beneficeNetIn: money(input.netProfitCents, 'netProfitCents'), capitauxPropresIn: money(input.equityCents, 'equityCents'), salairesIn: money(input.salariesCents, 'salariesCents'), valeurAjouteeIn: money(input.valueAddedCents, 'valueAddedCents') })
    return { profitAfterEquityReturnCents: cents(r.beneficeApresRemunerationCapitaux), reserveCents: cents(r.reserve) }
  })
}

/**
 * Whether a company of 11 employees or more, not bound to participation,
 * must set up a value-sharing scheme for an exercise (`asOf` its first day)
 * after three exercises with a net tax profit of at least 1 % of turnover:
 * exercises opened from 1 January 2025 to 28 November 2028, unless a scheme
 * already applies (loi n° 2023-1107 du 29 novembre 2023, art. 5).
 */
export function valueSharingRequired(input: { asOf: string; headcount: number; participationRequired: boolean; lastThreeProfitsCents: readonly number[]; lastThreeTurnoversCents: readonly number[]; schemeInPlace: boolean; excluded?: boolean }): Dated<{ experimentalPeriod: boolean; profitCondition: boolean; concerned: boolean; required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = ValueSharing.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Loi n° 2023-1107 du 29 novembre 2023, art. 5', texte)], () => {
    const r = ValueSharing.obligation({
      dateAppreciationIn: asOf,
      effectifIn: decimal(input.headcount, 'headcount'),
      tenueALaParticipationIn: input.participationRequired,
      beneficesTroisExercicesIn: input.lastThreeProfitsCents.map((c, i) => money(c, `lastThreeProfitsCents[${i}]`)),
      chiffresAffairesTroisExercicesIn: input.lastThreeTurnoversCents.map((c, i) => money(c, `lastThreeTurnoversCents[${i}]`)),
      dispositifEnPlaceIn: input.schemeInPlace,
      exclueIn: input.excluded ?? false,
    })
    return { experimentalPeriod: r.periodeExperimentale, profitCondition: r.conditionBenefice, concerned: r.concernee, required: r.obligation }
  })
}

// Construction effort (CCH art. L313-1, L313-4, L313-5)

export interface ConstructionEffortInput {
  /** A day of the year the investment is due (the year after the pay). */
  asOf: string
  /** Headcount of C. trav. L1111-2 (until 2019). */
  headcount?: number
  /** From 2020: threshold of 50 crossed under CSS art. L130-1. */
  thresholdCrossed?: boolean
  payrollTaxLiable: boolean
  publicAdministration?: boolean
  agricultural?: boolean
  /** Pay of the previous exercise (activity income of CSS L242-1 from September 2018). */
  payCents: number
  carriedSurplusCents?: number
}

/** Participation des employeurs à l'effort de construction: 0,45 % of the previous exercise's pay for employers of 20 employees (50 from 2020) subject to the taxe sur les salaires, less the surplus invested before (CCH art. L313-1). */
export function constructionEffort(input: ConstructionEffortInput): Dated<{ liable: boolean; rateBp: number; minimumCents: number; remainingCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Peec.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CCH, art. L313-1', texte)], () => {
    const r = Peec.obligation({
      dateAppreciationIn: asOf,
      effectifIn: decimal(input.headcount ?? 0, 'headcount'),
      seuilCinquanteFranchiIn: input.thresholdCrossed ?? false,
      assujettiTaxeSurLesSalairesIn: input.payrollTaxLiable,
      employeurPublicAdministratifIn: input.publicAdministration ?? false,
      regimeAgricoleIn: input.agricultural ?? false,
      remunerationsIn: money(input.payCents, 'payCents'),
      excedentReporteIn: money(input.carriedSurplusCents ?? 0, 'carriedSurplusCents'),
    })
    return { liable: r.assujetti, rateBp: bp(r.taux), minimumCents: cents(r.montantMinimum), remainingCents: cents(r.resteAInvestir) }
  })
}

/**
 * Contribution of 2 % when the construction effort was not invested in time
 * (by 31 December of the year after the pay, CCH art. L313-5), on the pay in
 * proportion to the shortfall, and the last day to file the bordereau (30
 * April of the second year after the pay) (CCH art. L313-4). `asOf` is a day
 * of the year of the pay.
 */
export function constructionEffortContribution(input: { asOf: string; payCents: number; obligationCents: number; investedCents: number }): Dated<{ shortfallCents: number; baseCents: number; contributionCents: number; investmentDeadline: string; filingDeadline: string }> {
  const asOf = day(input.asOf)
  const { texte } = PeecContribution.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CCH, art. L313-4', texte), source('CCH, art. L313-5', { tag: 'Constructionetdelhabitationl3135_1998_07_03' })], () => {
    const r = PeecContribution.cotisation({ dateAppreciationIn: asOf, remunerationsIn: money(input.payCents, 'payCents'), obligationIn: money(input.obligationCents, 'obligationCents'), investiIn: money(input.investedCents, 'investedCents') })
    return { shortfallCents: cents(r.insuffisance), baseCents: cents(r.baseCotisation), contributionCents: cents(r.cotisation), investmentDeadline: iso(r.dateLimiteInvestissement), filingDeadline: iso(r.dateLimiteBordereau) }
  })
}

// Tax on the employment of foreign workers (CESEDA art. L436-10, D436-1, D436-2)

export interface ForeignWorkerTaxInput {
  /** Day of the taxable event (entry, admission to stay, then visa of the contract or work permit). */
  asOf: string
  contractMonths: number
  seasonal?: boolean
  /** Seasonal job: months of activity, full or started. */
  seasonalMonths?: number
  youngProfessional?: boolean
  languageAssistant?: boolean
  exempt?: boolean
  monthlyGrossCents: number
  monthlyMinimumWageCents: number
  /** First day of work in France. */
  firstWorkDay: string
}

/**
 * Tax due by the employer of a foreign worker: 55 % of the monthly gross pay
 * capped at 2,5 minimum wages for twelve months or more, 74 €, 210 € or 300
 * € by pay for three to twelve months, 72 € for a young professional, 50 €
 * a month for a seasonal job, nothing for a language assistant from 2023;
 * due at the end of the month of the first work day from 2023 (CESEDA art.
 * L436-10, D436-1).
 */
export function foreignWorkerTax(input: ForeignWorkerTaxInput): Dated<{ taxCents: number; dueDateSet: boolean; dueDate: string }> {
  const asOf = day(input.asOf)
  const { texte } = ForeignTax.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('CESEDA, art. L436-10', texte), source('CESEDA, art. D436-1', { tag: 'Entreeetdusejourdesetrangersetdudroitdasiled4361_2021_05_01' })], () => {
    const r = ForeignTax.taxe({
      dateAppreciationIn: asOf,
      dureeMoisIn: decimal(input.contractMonths, 'contractMonths'),
      saisonnierIn: input.seasonal ?? false,
      moisActiviteSaisonniereIn: whole(input.seasonalMonths ?? 0, 'seasonalMonths'),
      jeuneProfessionnelIn: input.youngProfessional ?? false,
      assistantDeLangueIn: input.languageAssistant ?? false,
      employeurExonereIn: input.exempt ?? false,
      salaireBrutMensuelIn: money(input.monthlyGrossCents, 'monthlyGrossCents'),
      smicBrutMensuelIn: money(input.monthlyMinimumWageCents, 'monthlyMinimumWageCents'),
      premierJourActiviteIn: day(input.firstWorkDay),
    })
    return { taxCents: cents(r.taxe), dueDateSet: r.exigibiliteFixee, dueDate: iso(r.dateExigibilite) }
  })
}

export type VatRegime = 'normal' | 'simplified' | 'other'

/**
 * Payment and filing of the tax on foreign workers (CESEDA art. D436-2):
 * until 23 February 2023, paid within three months of the documents or work
 * permit (`asOf` their day); from 24 February 2023 (`asOf` the day the tax
 * fell due), on the annex of the January or first-quarter VAT return of the
 * next year (normal regime), on the annual return of the year (simplified),
 * otherwise by 25 February of the next year.
 */
export function foreignWorkerTaxFiling(input: { asOf: string; vatRegime: VatRegime }): Dated<{ paymentDeadline: string | null; returnPeriodStart: string | null; filingDeadline: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = ForeignTaxFiling.texteApplicable({ dateAppreciationIn: asOf })
  const T = ForeignTaxFiling.RegimeTva
  const regime = { normal: T.ReelNormal, simplified: T.ReelSimplifie, other: T.AutreCas }[input.vatRegime]
  return dated(input.asOf, texte, () => [source('CESEDA, art. D436-2', texte)], () => {
    const r = ForeignTaxFiling.declaration({ dateAppreciationIn: asOf, regimeIn: regime(null) })
    const before2023 = texte.tag === 'Entreeetdusejourdesetrangersetdudroitdasiled4362_2021_05_01'
    return {
      paymentDeadline: before2023 ? iso(r.dateLimitePaiement) : null,
      returnPeriodStart: before2023 || input.vatRegime === 'other' ? null : iso(r.periodeDeclaration),
      filingDeadline: r.dateLimiteDepotConnue ? iso(r.dateLimiteDepot) : null,
    }
  })
}

// Professional risk factors (C. trav. art. D4163-2)

export interface RiskExposureInput {
  asOf: string
  hyperbaricInterventions?: number
  extremeTemperatureHours?: number
  noiseHours?: number
  noisePeaks?: number
  nightWorkNights?: number
  alternatingShiftNights?: number
  repetitiveWorkHours?: number
}

/** Which risk factors exceed the thresholds of the compte professionnel de prévention over the year, to declare in the DSN: night work 120 nights (100 from 1 September 2023), alternating shifts 50 nights (30), and the other thresholds (C. trav. art. D4163-2, from 2019). */
export function riskExposure(input: RiskExposureInput): Dated<{ hyperbaric: boolean; temperatures: boolean; noise: boolean; nightWork: boolean; alternatingShifts: boolean; repetitiveWork: boolean; toDeclare: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Exposure.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. D4163-2', texte)], () => {
    const r = Exposure.exposition({
      dateAppreciationIn: asOf,
      interventionsHyperbaresIn: whole(input.hyperbaricInterventions ?? 0, 'hyperbaricInterventions'),
      heuresTemperaturesExtremesIn: decimal(input.extremeTemperatureHours ?? 0, 'extremeTemperatureHours'),
      heuresBruitIn: decimal(input.noiseHours ?? 0, 'noiseHours'),
      cretesBruitIn: whole(input.noisePeaks ?? 0, 'noisePeaks'),
      nuitsTravailDeNuitIn: whole(input.nightWorkNights ?? 0, 'nightWorkNights'),
      nuitsEquipesAlternantesIn: whole(input.alternatingShiftNights ?? 0, 'alternatingShiftNights'),
      heuresTravailRepetitifIn: decimal(input.repetitiveWorkHours ?? 0, 'repetitiveWorkHours'),
    })
    return { hyperbaric: r.hyperbare, temperatures: r.temperatures, noise: r.bruit, nightWork: r.travailDeNuit, alternatingShifts: r.equipesAlternantes, repetitiveWork: r.travailRepetitif, toDeclare: r.aDeclarer }
  })
}

// Paid leave fund and apprenticeship contracts (C. trav. art. D3141-12, D6224-1)

/** Whether a company must join a caisse de congés payés of building and public works, or may pay leave itself when its main activity falls under another national agreement and an agreement of D3141-15 exists (C. trav. art. D3141-12). */
export function paidLeaveFundMembership(input: { asOf: string; constructionActivity: boolean; mainActivityOtherAgreement?: boolean; d3141_15Agreement?: boolean }): Dated<{ mustJoin: boolean; mayPayItself: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = LeaveFund.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. D3141-12', texte)], () => {
    const r = LeaveFund.caisse({ dateAppreciationIn: asOf, activiteBtpIn: input.constructionActivity, activitePrincipaleAutreConventionIn: input.mainActivityOtherAgreement ?? false, accordD3141_15In: input.d3141_15Agreement ?? false })
    return { mustJoin: r.affiliationObligatoire, mayPayItself: r.serviceParLEntreprisePossible }
  })
}

/** Last day to send an apprenticeship contract to the OPCO: five working days (not Sundays or public holidays) after its first day, `asOf` (C. trav. art. D6224-1, from 2020). */
export function apprenticeContractFilingDeadline(input: { asOf: string }): Dated<{ deadline: string }> {
  const asOf = day(input.asOf)
  const { texte } = Apprentice.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. D6224-1', texte), art('Code du travail, art. L3133-1', 'LEGIARTI000033020901')], () => {
    const r = Apprentice.transmission({ dateAppreciationIn: asOf })
    return { deadline: iso(r.dateLimite) }
  })
}

// Headcount thresholds of the yearly obligations (C. trav. art. L5212-1, L3322-2, L6242-1; CCH art. L313-1)

/**
 * - `disabled_employment`: obligation to employ disabled workers, 20
 *   employees (C. trav. art. L5212-1);
 * - `profit_sharing`: participation of the employees in the results, 50
 *   employees (C. trav. art. L3322-2);
 * - `housing_contribution`: participation des employeurs à l'effort de
 *   construction, 20 employees until 2019, 50 from 2020 (CCH art. L313-1);
 * - `apprenticeship_contribution_higher_rate`: the contribution
 *   supplémentaire à l'apprentissage at higher rates for companies above
 *   2 000 employees (C. trav. art. L6242-1, from 2022; strictly above).
 */
export type YearlyObligationThreshold = 'disabled_employment' | 'profit_sharing' | 'housing_contribution' | 'apprenticeship_contribution_higher_rate'

interface ThresholdModule {
  texteApplicable: (i: { dateAppreciationIn: R.CDate }) => { texte: { tag: string } }
}

const YEARLY_THRESHOLDS: Record<YearlyObligationThreshold, { label: string; module: ThresholdModule; value: (asOf: R.CDate) => { applicable: boolean; seuil: R.Integer }; strictlyAbove: boolean }> = {
  disabled_employment: { label: 'Code du travail, art. L5212-1', module: Oeth, value: (d) => Oeth.seuilEffectif({ dateAppreciationIn: d }), strictlyAbove: false },
  profit_sharing: { label: 'Code du travail, art. L3322-2', module: Participation, value: (d) => Participation.seuilEffectif({ dateAppreciationIn: d }), strictlyAbove: false },
  housing_contribution: { label: 'CCH, art. L313-1', module: Peec, value: (d) => Peec.seuilEffectif({ dateAppreciationIn: d }), strictlyAbove: false },
  apprenticeship_contribution_higher_rate: { label: 'Code du travail, art. L6242-1', module: ApprenticeshipSurcharge, value: (d) => ApprenticeshipSurcharge.seuilTauxMajore({ dateAppreciationIn: d }), strictlyAbove: true },
}

/** The headcount from which a yearly obligation of the employer applies, as the article in force on `asOf` sets it; `strictlyAbove` when the text says « excède » (above the threshold, not at it). */
export function yearlyObligationThreshold(input: { asOf: string; obligation: YearlyObligationThreshold }): Dated<{ threshold: number; strictlyAbove: boolean }> {
  const asOf = day(input.asOf)
  const m = YEARLY_THRESHOLDS[input.obligation]
  const { texte } = m.module.texteApplicable({ dateAppreciationIn: asOf })
  const r = texte.tag === 'AucunTexte' ? null : m.value(asOf)
  if (!r || !r.applicable) return { applicable: false, asOf: input.asOf }
  return dated(input.asOf, texte, () => [source(m.label, texte)], () => ({ threshold: Number(r.seuil), strictlyAbove: m.strictlyAbove }))
}

// Yearly declarations in the DSN (C. trav. art. D5212-8, R4163-8)

const month = (d: R.CDate): string => iso(d).slice(0, 7)

/**
 * The DSN period (yyyy-mm) in which the employer declares the employment
 * obligation of disabled workers for `year` and pays the contribution: the
 * February DSN of the next year (versions of 2021), the April DSN since 23
 * April 2023 (C. trav. art. D5212-8). `asOf`: the day the declaration is
 * prepared.
 */
export function disabledEmploymentDeclarationPeriod(input: { asOf: string; year: number }): Dated<{ period: string }> {
  const asOf = day(input.asOf)
  const { texte } = OethFiling.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, () => [source('Code du travail, art. D5212-8', texte)], () => {
    const r = OethFiling.periodeDeDeclaration({ dateAppreciationIn: asOf, anneeIn: whole(input.year, 'year') })
    return { period: month(r.periodeDEmploi) }
  })
}

export interface RiskExposureDeclarationInput {
  /** The day the declaration is prepared. */
  asOf: string
  /** Calendar year of the exposure. */
  year: number
  /** The contract is still running on 31 December of `year`. */
  runningAtYearEnd: boolean
  /** Otherwise: the last day of the contract, and whether it lasted one month or more. */
  contractEnd?: string
  lastedOneMonth?: boolean
  /** The DSN of the employer is due on the 5th of the month (else the 15th, CSS art. R133-14). */
  dsnDueOnThe5th: boolean
}

/**
 * When the risk factors of an exposed employee are declared in the DSN: at
 * the latest with the December pay for a contract still running at the end
 * of the year, with the last pay for a contract of one month or more ending
 * in the year, not at all for a shorter one; and until when the employer may
 * correct the declaration: 5 or 15 April of the next year (C. trav. art.
 * R4163-8, I, II and IV, 1°). `latestPayPeriod` is yyyy-mm.
 */
export function riskExposureDeclaration(input: RiskExposureDeclarationInput): Dated<{ due: boolean; latestPayPeriod: string; correctionDeadline: string }> {
  const asOf = day(input.asOf)
  const { texte } = ExposureFiling.texteApplicable({ dateAppreciationIn: asOf })
  if (!input.runningAtYearEnd && !input.contractEnd) throw new RangeError('contractEnd is required when the contract does not run at the end of the year')
  return dated(input.asOf, texte, () => [source('Code du travail, art. R4163-8', texte)], () => {
    const r = ExposureFiling.declaration({
      dateAppreciationIn: asOf,
      anneeIn: whole(input.year, 'year'),
      contratEnCoursFinAnneeIn: input.runningAtYearEnd,
      finDuContratIn: day(input.contractEnd ?? `${input.year}-12-31`),
      dureeAuMoinsUnMoisIn: input.runningAtYearEnd || (input.lastedOneMonth ?? false),
      echeanceLe5In: input.dsnDueOnThe5th,
    })
    return { due: r.declarationDue, latestPayPeriod: month(r.paieAuPlusTard), correctionDeadline: iso(r.rectificationJusquAu) }
  })
}
