/**
 * Payroll: the taxable pay of an employee. The part of a termination
 * indemnity that is not taxable (CGI art. 80 duodecies) and the employer's
 * health and prévoyance contributions added to the taxable pay (CGI art. 83,
 * 1° quater).
 *
 * Amounts are integer cents. The yearly ceiling of the social security
 * (PASS) is an input: the PASS of the year of the payment for 80 duodecies,
 * of the year of the pay for 83.
 */

import { art, cents, day, money, type Dated, type LawSource } from '../commun/common.js'
import * as A80Duodecies from '../../generated/Cgi_80_duodecies.js'
import * as A83 from '../../generated/Cgi_83.js'

function dated<V>(asOf: string, texte: { tag: string }, label: string, ids: Record<string, string>, result: () => V): Dated<V> {
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const id = ids[texte.tag]
  if (!id) throw new RangeError(`Unknown version ${texte.tag} of ${label}`)
  const sources: LawSource[] = [art(label, id)]
  return { applicable: true, asOf, version: texte.tag, sources, ...result() }
}

const positive = (c: number, name: string) => {
  if (c < 0) throw new RangeError(`${name} must not be negative, got ${c}`)
  return money(c, name)
}

// Termination indemnities (CGI art. 80 duodecies)

/**
 * - `judicial`: indemnity of articles L1235-1 to L1235-3-1 and L1235-11 to
 *   L1235-13 of the Code du travail (1, 1°), wholly not taxable;
 * - `job_protection_plan`: paid under a plan de sauvegarde de l'emploi (1,
 *   2°), wholly not taxable;
 * - `dismissal`: other dismissal indemnity (1, 3°);
 * - `forced_retirement`: mise à la retraite (1, 4°);
 * - `agreed_termination`: rupture conventionnelle (1, 6°), taxable when the
 *   employee may claim a pension of a mandatory scheme;
 * - `forced_officer_departure`: forced departure of a corporate officer (2);
 * - `other`: wholly taxable.
 */
export type SeveranceKind = 'judicial' | 'job_protection_plan' | 'dismissal' | 'forced_retirement' | 'agreed_termination' | 'forced_officer_departure' | 'other'

export interface SeveranceIncomeTaxInput {
  /** Day of the payment. */
  asOf: string
  kind: SeveranceKind
  indemnityCents: number
  /** Gross pay of the calendar year before the termination. */
  annualGrossPayCents: number
  /** Amount of the indemnity set by the collective agreement or the law. */
  legalOrConventionalCents: number
  /** Yearly ceiling of the social security (PASS) of the year of the payment. */
  yearlyCeilingCents: number
  /** Agreed termination: the employee may claim a pension of a mandatory scheme. */
  pensionEntitlement?: boolean
}

const A80_DUODECIES_IDS: Record<string, string> = {
  Cgi80duodecies2023_01_01: 'LEGIARTI000046874418',
  Cgi80duodecies2025_02_16: 'LEGIARTI000051200373',
}

const KINDS: Record<SeveranceKind, () => A80Duodecies.NatureIndemnite> = {
  judicial: () => A80Duodecies.NatureIndemnite.IndemniteDuPremier(null),
  job_protection_plan: () => A80Duodecies.NatureIndemnite.PlanDeSauvegardeDeLEmploi(null),
  dismissal: () => A80Duodecies.NatureIndemnite.Licenciement(null),
  forced_retirement: () => A80Duodecies.NatureIndemnite.MiseALaRetraite(null),
  agreed_termination: () => A80Duodecies.NatureIndemnite.RuptureConventionnelle(null),
  forced_officer_departure: () => A80Duodecies.NatureIndemnite.CessationForceeDesFonctions(null),
  other: () => A80Duodecies.NatureIndemnite.AutreIndemnite(null),
}

/**
 * The part of a termination indemnity that is not taxable income: the
 * higher of twice the gross pay of the year before (or half the indemnity)
 * within 6 PASS (5 for a mise à la retraite) and the legal or conventional
 * amount, within the indemnity; for a corporate officer, the same within 3
 * PASS (CGI art. 80 duodecies, from the version of 1 January 2023).
 */
export function severanceIncomeTaxExemption(input: SeveranceIncomeTaxInput): Dated<{ nonTaxableCents: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = A80Duodecies.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CGI, art. 80 duodecies', A80_DUODECIES_IDS, () => {
    const r = A80Duodecies.partNonImposable({
      dateAppreciationIn: asOf,
      natureIn: KINDS[input.kind](),
      indemniteIn: positive(input.indemnityCents, 'indemnityCents'),
      remunerationAnnuelleBruteIn: positive(input.annualGrossPayCents, 'annualGrossPayCents'),
      montantConventionnelOuLegalIn: positive(input.legalOrConventionalCents, 'legalOrConventionalCents'),
      plafondAnnuelIn: positive(input.yearlyCeilingCents, 'yearlyCeilingCents'),
      droitAPensionIn: input.pensionEntitlement ?? false,
    })
    return { nonTaxableCents: cents(r.partNonImposable), taxableCents: cents(r.partImposable) }
  })
}

// Employer health and prévoyance contributions (CGI art. 83, 1° quater)

export interface EmployerHealthTaxableShareInput {
  /** A day of the year of the pay. */
  asOf: string
  /** Gross pay of the year. */
  annualGrossPayCents: number
  /** Yearly ceiling of the social security (PASS) of the year. */
  yearlyCeilingCents: number
  /** Employer contributions of the year to the collective mandatory cover of health costs (frais de santé). */
  employerHealthCents: number
  /** Employer contributions of the year to the other collective mandatory prévoyance covers. */
  employerOtherCents?: number
  /** Employee contributions of the year to those covers. */
  employeeCents?: number
}

const A83_IDS: Record<string, string> = {
  Cgi83_2018_12_31: 'LEGIARTI000037985819',
  Cgi83_2019_06_08: 'LEGIARTI000038687715',
  Cgi83_2019_10_01: 'LEGIARTI000038836866',
  Cgi83_2020_01_01: 'LEGIARTI000041471577',
  Cgi83_2020_07_25: 'LEGIARTI000042159036',
  Cgi83_2021_06_12: 'LEGIARTI000043662712',
  Cgi83_2022_01_01: 'LEGIARTI000044626684',
  Cgi83_2022_03_01: 'LEGIARTI000046559951',
  Cgi83_2022_05_07: 'LEGIARTI000045765903',
  Cgi83_2022_08_18: 'LEGIARTI000046197322',
  Cgi83_2023_06_03: 'LEGIARTI000047622408',
  Cgi83_2024_06_02: 'LEGIARTI000049641925',
  Cgi83_2025_06_19: 'LEGIARTI000051765287',
  Cgi83_2026_02_21: 'LEGIARTI000053545390',
  Cgi83_2026_07_01: 'LEGIARTI000054373766',
}

/**
 * The employer's contributions to collective mandatory prévoyance added to
 * the employee's taxable pay: all of the health cost contributions, and the
 * part of the deductible contributions above 5 % of the PASS plus 2 % of the
 * gross pay, within 2 % of 8 PASS (CGI art. 83, 1° quater).
 */
export function employerHealthTaxableShare(input: EmployerHealthTaxableShareInput): Dated<{ limitCents: number; deductibleCents: number; excessCents: number; addedToTaxablePayCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = A83.texteApplicable({ dateAppreciationIn: asOf })
  return dated(input.asOf, texte, 'CGI, art. 83, 1° quater', A83_IDS, () => {
    const r = A83.prevoyanceComplementaire({
      dateAppreciationIn: asOf,
      remunerationAnnuelleBruteIn: positive(input.annualGrossPayCents, 'annualGrossPayCents'),
      plafondAnnuelIn: positive(input.yearlyCeilingCents, 'yearlyCeilingCents'),
      cotisationsEmployeurSanteIn: positive(input.employerHealthCents, 'employerHealthCents'),
      cotisationsEmployeurAutresIn: positive(input.employerOtherCents ?? 0, 'employerOtherCents'),
      cotisationsSalarieIn: positive(input.employeeCents ?? 0, 'employeeCents'),
    })
    return { limitCents: cents(r.limite), deductibleCents: cents(r.partDeductible), excessCents: cents(r.excedent), addedToTaxablePayCents: cents(r.montantAjoute) }
  })
}
