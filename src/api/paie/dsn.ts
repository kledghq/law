/**
 * Payroll: amounts of the payslip that the DSN reports, and the deadline of
 * the monthly DSN.
 *
 * - Montant net social (arrêté du 25 février 2016, art. 1, II; DSN block
 *   S21.G00.58 type 03) and montant net of the exempt overtime (art. 1, IV).
 * - Deadline of the monthly DSN (CSS art. R133-14, I) from the due date of
 *   the contributions (CSS art. R243-6, II).
 * - Deadlines of the event DSNs (CSS art. R133-14, II; arrêté du 2 juillet
 *   2013): work stoppage, early return to work, end of contract.
 *
 * Amounts are integer cents, rates basis points (1 bp = 0,01 %).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Payslip from '../../generated/Arrete_2016_02_25_106923_1.js'
import * as Dsn from '../../generated/Securite_sociale_r133_14.js'
import * as Payment from '../../generated/Securite_sociale_r243_6.js'
import * as EventDelay from '../../generated/Arrete_2013_07_02_683422_1.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, string>

const ARRETE_LABEL = 'Arrêté du 25 février 2016 fixant les libellés, l’ordre et le regroupement des informations figurant sur le bulletin de paie, art. 1'
const PAYSLIP_IDS: Versions<Payslip.Texte> = {
  Arrete201602251069231_2019_01_01: 'LEGIARTI000036902887',
  Arrete201602251069231_2022_01_01: 'LEGIARTI000045014445',
  Arrete201602251069231_2023_02_08: 'LEGIARTI000047098509',
  Arrete201602251069231_2024_06_30: 'LEGIARTI000049854119',
}
const payslipSource = (tag: Exclude<Payslip.Texte['tag'], 'AucunTexte'>): LawSource => art(ARRETE_LABEL, PAYSLIP_IDS[tag])

const fromBp = (n: number, name: string): R.Decimal => {
  if (!Number.isSafeInteger(n) || n < 0 || n > 10_000) throw new RangeError(`${name} must be a whole number of basis points between 0 and 10000, got ${n}`)
  return new R.Decimal(BigInt(n), 10_000n)
}

// Montant net social (arrêté du 25 février 2016, art. 1, II)

export interface SocialNetAmountInput {
  /** Last day of the pay period. */
  asOf: string
  /** II, 1°: all sums, benefits in kind or in cash and accessories due for the work, and sums compensating a loss of income, exclusions included. */
  grossCents: number
  /** Excluded from 1°: daily allowances of CSS art. L313-1 paid by the employer subrogated de plein droit (R323-11). */
  subrogatedDailyAllowancesCents?: number
  /** Excluded from 1°: the financing of CSS art. L911-7, III and the versement santé of art. L911-7-1, I. */
  healthCoverPaymentCents?: number
  /** II, 2°: all social contributions of legal or conventional origin borne by the employee. */
  employeeContributionsCents: number
}

/**
 * Montant net social of a payslip, also the amount of DSN block S21.G00.58
 * type 03: the sums due for the work, less the subrogated daily allowances
 * and the health cover payments of L911-7 III and L911-7-1, less the
 * employee's social contributions (arrêté du 25 février 2016, art. 1, II,
 * from 8 February 2023; not applicable before).
 */
export function socialNetAmount(input: SocialNetAmountInput): Dated<{ retainedCents: number; socialNetCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Payslip.texteApplicable({ dateAppreciationIn: asOf })
  const r = Payslip.montantNetSocial({
    dateAppreciationIn: asOf,
    sommesDuesIn: money(input.grossCents, 'grossCents'),
    indemnitesJournalieresSubrogeesIn: money(input.subrogatedDailyAllowancesCents ?? 0, 'subrogatedDailyAllowancesCents'),
    financementSanteL911_7In: money(input.healthCoverPaymentCents ?? 0, 'healthCoverPaymentCents'),
    cotisationsSalarialesIn: money(input.employeeContributionsCents, 'employeeContributionsCents'),
  })
  if (!r.applicable || texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [payslipSource(texte.tag)], retainedCents: cents(r.sommesRetenues), socialNetCents: cents(r.montantNetSocial) }
}

/**
 * Exempt overtime and complementary hours (CSS art. L241-17, I and III): the
 * montant net shown on the payslip, the gross less the CSG deductible part
 * of CGI art. 154 quinquies (6,8 points on pay), and the CSG on those hours
 * that is not deducted from the net taxable amount (all of it: its
 * deductible part already reduces the exempt hours, which are outside the
 * net taxable amount; arrêté du 25 février 2016, art. 1, III and IV, reading
 * written in the Catala module). The CRDS, never deductible, is not
 * computed here (crdsContribution).
 */
export function exemptOvertimeNet(input: { asOf: string; overtimeGrossCents: number; csgBaseCents: number; csgRateBp: number }): Dated<{ csgDeductibleCents: number; overtimeNetCents: number; csgNotDeductedFromTaxableCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Payslip.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Payslip.montantNetHeuresExonerees({
    dateAppreciationIn: asOf,
    remunerationHeuresIn: money(input.overtimeGrossCents, 'overtimeGrossCents'),
    assietteCsgIn: money(input.csgBaseCents, 'csgBaseCents'),
    tauxCsgIn: fromBp(input.csgRateBp, 'csgRateBp'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [payslipSource(texte.tag), art('CGI, art. 154 quinquies, I', 'LEGIARTI000054336634')],
    csgDeductibleCents: cents(r.csgDeductible),
    overtimeNetCents: cents(r.montantNetHeures),
    csgNotDeductedFromTaxableCents: cents(r.csgNonDeductibleDuNetImposable),
  }
}

// Deadline of the DSN (CSS art. R133-14, R243-6)

const R243_6_IDS: Versions<Payment.Texte> = { Securitesocialer2436_2018_01_01: 'LEGIARTI000034668597' }
const R133_14_IDS: Versions<Dsn.Texte> = {
  Securitesocialer13314_2024_01_01: 'LEGIARTI000048863743',
  Securitesocialer13314_2026_07_01: 'LEGIARTI000054167679',
  Securitesocialer13314_2026_12_23: 'LEGIARTI000055315251',
  Securitesocialer13314_2027_07_01: 'LEGIARTI000055315451',
}

export interface DsnDeadlineInput {
  /** Any day of the month of the pay declared (the period of work). */
  asOf: string
  /** Headcount of the employer (CSS art. L130-1). */
  headcount: number
  /** The pay is made during the same month as the period of work. */
  paidInSameMonth: boolean
}

/**
 * Due date of the contributions on the pay of a period of work: the 5th of
 * the next month for an employer of at least 50 employees paying within the
 * month of work, the 15th otherwise (CSS art. R243-6, II). Weekends and
 * holidays are not applied: dsnDeadline does.
 */
export function contributionDueDate(input: DsnDeadlineInput): Dated<{ dayOfMonth: 5 | 15; dueDate: string }> {
  const asOf = day(input.asOf)
  const r = Payment.echeanceVersement({ dateAppreciationIn: asOf, effectifIn: headcount(input.headcount), paieMemeMoisIn: input.paidInSameMonth })
  const { texte } = Payment.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || r.echeance.tag !== 'Present') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CSS, art. R243-6, II', R243_6_IDS[texte.tag])], dayOfMonth: Number(r.jourDuMois) as 5 | 15, dueDate: iso(r.echeance.value) }
}

/**
 * Last day to send the monthly DSN of a month of pay: the due date of CSS
 * art. R243-6 (the 5th or the 15th of the next month), moved to the next day
 * that is neither a Saturday, a Sunday nor a public holiday of C. trav.
 * L3133-1 (CSS art. R133-14, I, from 2024). The earlier sending when an end
 * of contract or a work stoppage is reported in the meantime (I, second
 * paragraph) is previousMonthDsnDeadline of the event functions below. Local
 * holidays (Alsace-Moselle) are not computed. No legal text sets until when
 * a monthly DSN already sent can be replaced (annule et remplace): only the
 * DSN cahier technique does, so it is not computed here.
 */
export function dsnDeadline(input: DsnDeadlineInput): Dated<{ dueDate: string; deadline: string; postponed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Dsn.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Dsn.echeanceDsn({ dateAppreciationIn: asOf, effectifIn: headcount(input.headcount), paieMemeMoisIn: input.paidInSameMonth })
  if (r.echeanceR243_6.tag !== 'Present' || r.dateLimite.tag !== 'Present') return { applicable: false, asOf: input.asOf }
  const dueDate = iso(r.echeanceR243_6.value)
  const deadline = iso(r.dateLimite.value)
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CSS, art. R133-14, I', R133_14_IDS[texte.tag]), art('CSS, art. R243-6, II', 'LEGIARTI000034668597'), art('C. trav., art. L3133-1', 'LEGIARTI000033020901')],
    dueDate,
    deadline,
    postponed: deadline !== dueDate,
  }
}

function headcount(n: number): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`headcount must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// Deadlines of the event DSNs (CSS art. R133-14, II and I, second paragraph;
// arrêté du 2 juillet 2013, art. 1)

const EVENT_DELAY_IDS: Versions<EventDelay.Texte> = { Arrete201307026834221_2013_07_11: 'LEGIARTI000027684779' }
// R133-13 by the rédaction of R133-14 in force: its version of 2026-07-01
// still applies after R133-14's of 2026-12-23 and 2027-07-01.
const R133_13_IDS: Versions<Dsn.Texte> = {
  Securitesocialer13314_2024_01_01: 'LEGIARTI000048863811',
  Securitesocialer13314_2026_07_01: 'LEGIARTI000054167711',
  Securitesocialer13314_2026_12_23: 'LEGIARTI000054167711',
  Securitesocialer13314_2027_07_01: 'LEGIARTI000054167711',
}
const EVENT_DELAY_LABEL = 'Arrêté du 2 juillet 2013 fixant le délai de transmission des événements dans le cadre de la déclaration sociale nominative, art. 1'

/** The employer's data that the monthly DSN deadline depends on. */
export interface DsnEmployer {
  /** Headcount of the employer (CSS art. L130-1). */
  headcount: number
  /** The pay is made during the same month as the period of work. */
  paidInSameMonth: boolean
}

export interface EventReportDeadline {
  /**
   * The event has its own deadline of 5 jours ouvrés (CSS art. R133-14, II,
   * second paragraph; arrêté du 2 juillet 2013). When false, it is reported
   * at the latest with the monthly DSN of the month it happened in (II,
   * first paragraph).
   */
  shortDeadline: boolean
  /** Jours ouvrés of the short deadline (5), null when it does not apply. */
  workingDays: number | null
  /** Last day to report the event. */
  deadline: string
  /** Last day of the monthly DSN of the month of the event. */
  monthlyDsnDeadline: string
  /**
   * When the event happens between the 1st and the 14th of a month and its
   * deadline ends before the 15th, the monthly DSN of the previous month is
   * due by that deadline (R133-14, I, second paragraph); the normal date is
   * kept when it comes earlier. Null otherwise.
   */
  previousMonthDsnDeadline: string | null
}

function eventSources(texte: Exclude<Dsn.Texte['tag'], 'AucunTexte'>, delay: Exclude<EventDelay.Texte['tag'], 'AucunTexte'>): LawSource[] {
  return [
    art('CSS, art. R133-14, I and II', R133_14_IDS[texte]),
    art('CSS, art. R133-13, I', R133_13_IDS[texte]),
    art(EVENT_DELAY_LABEL, EVENT_DELAY_IDS[delay]),
    art('CSS, art. R243-6, II', 'LEGIARTI000034668597'),
    art('C. trav., art. L3133-1', 'LEGIARTI000033020901'),
  ]
}

type EventResult = { applicable: boolean; delaiCourt: boolean; dateLimite: R.Option<R.CDate>; dateLimiteDsnMensuelle: R.Option<R.CDate>; dateLimiteDsnMoisPrecedent: R.Option<R.CDate> }

function eventDeadline(asOf: string, eventDay: R.CDate, r: EventResult, extra: LawSource[] = []): Dated<EventReportDeadline> {
  const { texte } = Dsn.texteApplicable({ dateAppreciationIn: eventDay })
  const delay = EventDelay.delaiEvenements({ dateAppreciationIn: eventDay })
  const { texte: delayTexte } = EventDelay.texteApplicable({ dateAppreciationIn: eventDay })
  if (!r.applicable || texte.tag === 'AucunTexte' || delayTexte.tag === 'AucunTexte' || r.dateLimite.tag !== 'Present' || r.dateLimiteDsnMensuelle.tag !== 'Present') return { applicable: false, asOf }
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [...eventSources(texte.tag, delayTexte.tag), ...extra],
    shortDeadline: r.delaiCourt,
    workingDays: r.delaiCourt ? Number(delay.joursOuvres) : null,
    deadline: iso(r.dateLimite.value),
    monthlyDsnDeadline: iso(r.dateLimiteDsnMensuelle.value),
    previousMonthDsnDeadline: r.dateLimiteDsnMoisPrecedent.tag === 'Present' ? iso(r.dateLimiteDsnMoisPrecedent.value) : null,
  }
}

export interface WorkStoppageReportInput extends DsnEmployer {
  /**
   * Day from which the deadline runs: the day the employer learns of the
   * stoppage (the texts do not say from which day; the DSN cahier technique
   * counts from the employer's knowledge). The count starts the next day.
   */
  knownOn: string
  /** The employer is subrogated to the employee for the daily allowances: the stoppage goes with the monthly DSN. */
  employerSubrogated: boolean
  /**
   * A deduction for the stoppage is made on the salary of the month it began
   * (R133-14, II, 1°: without one, it goes with the monthly DSN). Default
   * true: pass false only when the pay of that month shows no deduction.
   */
  salaryWithheldInStartMonth?: boolean
}

/**
 * Deadline of the report of a work stoppage (sickness, accident, maternity,
 * adoption, paternity leave; DSN signalement d'arrêt de travail, nature 04):
 * 5 jours ouvrés (Monday to Friday, public holidays of C. trav. L3133-1
 * excluded) after knownOn when the employer is not subrogated and a
 * deduction is made on the salary of the month the stoppage began
 * (CSS art. R133-14, II; arrêté du 2 juillet 2013); otherwise with the
 * monthly DSN of the month (R133-14, II, first paragraph and 1°). From 2024
 * (the versions of R133-14 held). Local holidays (Alsace-Moselle) and other
 * working weeks than Monday to Friday are not computed.
 */
export function workStoppageReportDeadline(input: WorkStoppageReportInput): Dated<EventReportDeadline> {
  const d = day(input.knownOn)
  const r = Dsn.signalementArret({
    dateEvenementIn: d,
    employeurSubrogeIn: input.employerSubrogated,
    retenueMoisDebutArretIn: input.salaryWithheldInStartMonth ?? true,
    effectifIn: headcount(input.headcount),
    paieMemeMoisIn: input.paidInSameMonth,
  })
  return eventDeadline(input.knownOn, d, r)
}

export interface EarlyReturnReportInput extends DsnEmployer {
  /** First day back at work. */
  returnedOn: string
  /** Last day of the stoppage as expected (the end date of the medical certificate). */
  expectedEndOn: string
  employerSubrogated: boolean
  /** As in workStoppageReportDeadline (R133-14, II, 1°). Default true. */
  salaryWithheldInStartMonth?: boolean
}

/**
 * Deadline of the report of a return to work (DSN signalement de reprise,
 * nature 05). The law (CSS art. R133-14, II) gives the end of the stoppage
 * the same deadline as its start: 5 jours ouvrés after the return when the
 * employer is not subrogated, the monthly DSN otherwise. That the report is
 * due only when the employee returns before the expected end is a rule of
 * the DSN cahier technique, not of a legal text: early is false and report
 * null when returnedOn is after expectedEndOn.
 */
export function earlyReturnReportDeadline(input: EarlyReturnReportInput): Dated<{ early: boolean; report: EventReportDeadline | null }> {
  const d = day(input.returnedOn)
  const end = day(input.expectedEndOn)
  const r = Dsn.signalementArret({
    dateEvenementIn: d,
    employeurSubrogeIn: input.employerSubrogated,
    retenueMoisDebutArretIn: input.salaryWithheldInStartMonth ?? true,
    effectifIn: headcount(input.headcount),
    paieMemeMoisIn: input.paidInSameMonth,
  })
  const res = eventDeadline(input.returnedOn, d, r)
  if (!res.applicable) return res
  const early = iso(d) <= iso(end)
  const { applicable, asOf, version, sources, ...report } = res
  return { applicable, asOf, version, sources, early, report: early ? report : null }
}

const R1234_9_IDS: Array<[string, string]> = [['2024-07-01', 'LEGIARTI000049816309'], ['2020-01-02', 'LEGIARTI000041455673']]

export interface EndOfContractReportInput extends DsnEmployer {
  /** Last day of the employment contract. */
  endedOn: string
  /**
   * End of a temporary work assignment (mission d'intérim), of a fixed-term
   * contract of an association intermédiaire, or of a contrat d'usage of
   * C. trav. L1242-2, 3° (CSS art. R133-14, II, 2°): reported with the
   * monthly DSN. Default false.
   */
  temporaryOrUsageContract?: boolean
  /** The employee of such a contract asks for the 5-day deadline (2°). Default false. */
  employeeAskedShortDeadline?: boolean
}

/**
 * Deadline of the report of the end of the employment contract (DSN
 * signalement de fin de contrat de travail unique, nature 07): 5 jours
 * ouvrés after endedOn (CSS art. R133-14, II; arrêté du 2 juillet 2013),
 * except for temporary work, associations intermédiaires and contrats
 * d'usage, reported with the monthly DSN unless the employee asks (II, 2°).
 * The DSN stands for the attestation employeur sent to France Travail
 * (R133-14, IV, 2°); C. trav. R1234-9 also requires handing it to the
 * employee when the contract ends and sending it to France Travail without
 * delay (sans délai). From 2024.
 */
export function endOfContractReportDeadline(input: EndOfContractReportInput): Dated<EventReportDeadline> {
  const d = day(input.endedOn)
  const r = Dsn.signalementFinContrat({
    dateFinIn: d,
    missionInterimOuUsageIn: input.temporaryOrUsageContract ?? false,
    salarieDemandeDelaiCourtIn: input.employeeAskedShortDeadline ?? false,
    effectifIn: headcount(input.headcount),
    paieMemeMoisIn: input.paidInSameMonth,
  })
  const r1234 = R1234_9_IDS.find(([from]) => input.endedOn >= from)
  return eventDeadline(input.endedOn, d, r, r1234 ? [art('C. trav., art. R1234-9', r1234[1])] : [])
}

// Codes of two employer contributions in the DSN (cahier technique)

/**
 * - `forfait_social_20`: forfait social at 20 % (CSS art. L137-15, L137-16);
 * - `termination_employer_contribution`: employer contribution on the
 *   indemnities of mise à la retraite and rupture conventionnelle (CSS art.
 *   L137-12).
 */
export type DsnContribution = 'forfait_social_20' | 'termination_employer_contribution'

export interface DsnContributionCodes {
  /** Code of the individual contribution, S21.G00.81.001 (DSN_Ref_Code_Cotis). */
  individualContributionCode: string
  /** Code of the base, S21.G00.78.001, when the cahier gives one for this contribution; null otherwise. */
  baseCode: string | null
  /** Code of the contribution at establishment level, S21.G00.82.002 (DSN_Code_Cotisation); null when none. */
  establishmentContributionCode: string | null
  /** Code type de personnel (CTP) of the URSSAF aggregated contribution, S21.G00.23.001, as the URSSAF publishes it. */
  ctp: string
}

const NET_ENTREPRISES = 'https://www.net-entreprises.fr/media/documentation/'
const DSN_TABLES: { from: string; version: string; file: string }[] = [
  { from: '2026-01-01', version: 'CT2026', file: 'dsn-datatypes-CT2026.xlsx' },
  { from: '2027-01-01', version: 'CT2027', file: 'dsn-datatypes-CT2027.xlsx' },
]
const URSSAF_SOURCES: Record<DsnContribution, LawSource> = {
  forfait_social_20: {
    label: 'URSSAF, le forfait social au taux de 20 %, modalités déclaratives (CTP 012)',
    url: 'https://www.urssaf.fr/portail/home/employeur/calculer-les-cotisations/les-taux-de-cotisations/le-forfait-social/le-forfait-social-au-taux-de-20/les-modalites-declaratives.html',
  },
  termination_employer_contribution: {
    label: 'URSSAF, rupture conventionnelle, contribution patronale (CTP 719)',
    url: 'https://www.urssaf.fr/accueil/employeur/embaucher-gerer-salaries/gerer-fin-relation-travail/rupture-conventionnelle.html',
  },
}
// The same codes in the cahiers techniques 2026 and 2027.
const DSN_CODES: Record<DsnContribution, DsnContributionCodes> = {
  forfait_social_20: { individualContributionCode: '071', baseCode: '14', establishmentContributionCode: '045', ctp: '012' },
  termination_employer_contribution: { individualContributionCode: '093', baseCode: null, establishmentContributionCode: null, ctp: '719' },
}

/**
 * The DSN codes of the forfait social at 20 % and of the employer
 * contribution of CSS art. L137-12, for a DSN of the period of `asOf`: from
 * the data types of the cahier technique of the DSN (net-entreprises.fr,
 * version 2026 and 2027; not a law text) and the CTP published by the
 * URSSAF. No table before the 2026 cahier: `applicable` false.
 */
export function dsnContributionCodes(input: { asOf: string; contribution: DsnContribution }): Dated<DsnContributionCodes> {
  iso(day(input.asOf))
  const table = DSN_TABLES.filter((t) => t.from <= input.asOf).pop()
  if (!table) return { applicable: false, asOf: input.asOf }
  const sources: LawSource[] = [
    { label: `Cahier technique de la DSN, types de données (${table.version})`, url: `${NET_ENTREPRISES}${table.file}` },
    URSSAF_SOURCES[input.contribution],
  ]
  return { applicable: true, asOf: input.asOf, version: table.version, sources, ...DSN_CODES[input.contribution] }
}
