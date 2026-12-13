/**
 * Payroll: amounts of the payslip that the DSN reports, and the deadline of
 * the monthly DSN.
 *
 * - Montant net social (arrêté du 25 février 2016, art. 1, II; DSN block
 *   S21.G00.58 type 03) and montant net of the exempt overtime (art. 1, IV).
 * - Deadline of the monthly DSN (CSS art. R133-14, I) from the due date of
 *   the contributions (CSS art. R243-6, II).
 *
 * Amounts are integer cents, rates basis points (1 bp = 0,01 %).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import * as Payslip from '../generated/Arrete_2016_02_25_106923_1.js'
import * as Dsn from '../generated/Securite_sociale_r133_14.js'
import * as Payment from '../generated/Securite_sociale_r243_6.js'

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
const R133_14_IDS: Versions<Dsn.Texte> = { Securitesocialer13314_2024_01_01: 'LEGIARTI000048863743', Securitesocialer13314_2026_07_01: 'LEGIARTI000054167679' }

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
 * of contract or a sick leave is reported in the meantime (I, second
 * paragraph) and local holidays (Alsace-Moselle) are not computed.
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
