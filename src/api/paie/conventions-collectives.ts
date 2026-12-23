/**
 * Conventions collectives de branche: the clauses of the agreement of the
 * employer's main activity that bear on pay (PAY-COLLECTIVE-AGREEMENT),
 * for the branches most common among small companies, each written in
 * Catala under its text in accords/ (KALI, the DILA's consolidation of the
 * agreements):
 *
 * - IDCC 1486, bureaux d'études techniques, cabinets d'ingénieurs-conseils
 *   et sociétés de conseils (Syntec): monthly minimum wages of the ETAM and
 *   of the ingénieurs et cadres by coefficient, from 1 August 2022 (avenant
 *   n° 47, its avenants n° 1 and 2, accord du 26 juin 2024); notice and
 *   dismissal indemnity (convention de 1987, arts. 15, 18, 19, until 30
 *   April 2023; convention mise à jour par l'avenant n° 46, arts. 4.2 and
 *   4.5, from 1 May 2023); the pay floors of the working-time arrangements
 *   "réalisation de missions" and "forfait annuel en jours" (accord du 22
 *   juin 1999, chap. II, arts. 3 and 4.4).
 * - IDCC 1979, hôtels, cafés, restaurants: hourly minimum wages by niveau
 *   and échelon, from 1 April 2022 (avenants n° 29, 31, 33).
 * - IDCC 2216, commerce de détail et de gros à prédominance alimentaire:
 *   minimum wages by niveau, from 1 September 2022 (avenants n° 84, 86, 88, 88 bis, 91, 95, 99).
 *
 * Each salary grid applies from the date of effect the agreement gives
 * itself, most often the first day of the month after its extension arrêté
 * is published in the Journal officiel; a grid stays in force until the
 * next one. The SMIC prevails when it is higher (Code du travail art.
 * L3231-2): every minimum wage comes with the SMIC of the same day and the
 * higher of the two.
 *
 * Unlike the other rules, an answer is `{ available: false, reason }` when
 * the IDCC, the date or the classification is not held: the caller shows
 * the reason instead of a computed figure. Money is in integer cents.
 */

import * as R from '@kledg/catala-runtime'
import { cents, day, money, type Applicable, type LawSource } from '../commun/common.js'
import { minimumWage } from './salaire-minimum.js'
import { dismissalIndemnity, dismissalIndemnityEntitlement, dismissalReferenceSalary } from './travail.js'
import { socialSecurityCeiling } from './securite-sociale.js'
import * as Etam from '../../generated/Idcc1486_salaires_etam.js'
import * as Ic from '../../generated/Idcc1486_salaires_ingenieurs_et_cadres.js'
import * as Ccn15 from '../../generated/Idcc1486_ccn_1987_15.js'
import * as Ccn19 from '../../generated/Idcc1486_ccn_1987_19.js'
import * as Ccn42 from '../../generated/Idcc1486_ccn_4_2.js'
import * as Ccn45 from '../../generated/Idcc1486_ccn_4_5.js'
import * as Missions from '../../generated/Idcc1486_duree_travail_3_1.js'
import * as Forfait from '../../generated/Idcc1486_duree_travail_4_4.js'
import * as Hcr from '../../generated/Idcc1979_salaires_grille.js'
import * as Alim from '../../generated/Idcc2216_salaires_grille.js'

const kali = (label: string, id: string): LawSource => ({ label, url: `https://www.legifrance.gouv.fr/conv_coll/id/${id}` })

/** An answer about an agreement: the result with its version and sources, or why there is none. */
export type AgreementAnswer<T> =
  | { available: false; applicable: false; asOf: string; idcc: number; reason: string }
  | (Applicable & { available: true; idcc: number } & T)

function unavailable(idcc: number, asOf: string, reason: string): { available: false; applicable: false; asOf: string; idcc: number; reason: string } {
  return { available: false, applicable: false, asOf, idcc, reason }
}

// The agreements held

/** The span of a clause held: its first day, its last version's first day, and the days its versions start. */
export interface CoveredSpan {
  from: string
  versionsFrom: string[]
}

export interface CollectiveAgreement {
  idcc: number
  name: string
  /** Minimum wages by classification. */
  minimumWage: CoveredSpan & { period: 'month' | 'hour' }
  noticePeriod: CoveredSpan | null
  dismissalIndemnity: CoveredSpan | null
  /** Pay floors of working-time arrangements (IDCC 1486: réalisation de missions, forfait jours). */
  workingTimePayFloors: CoveredSpan | null
  source: LawSource
}

const AGREEMENTS: readonly CollectiveAgreement[] = [
  {
    idcc: 1486,
    name: "Bureaux d'études techniques, cabinets d'ingénieurs-conseils et sociétés de conseils (Syntec)",
    minimumWage: { from: '2022-08-01', versionsFrom: ['2022-08-01', '2023-01-01', '2025-01-01'], period: 'month' },
    noticePeriod: { from: '1991-07-05', versionsFrom: ['1991-07-05', '2023-05-01'] },
    dismissalIndemnity: { from: '1996-01-25', versionsFrom: ['1996-01-25', '2023-05-01'] },
    workingTimePayFloors: { from: '2014-08-01', versionsFrom: ['2014-08-01', '2024-07-01'] },
    source: kali('Convention collective nationale des bureaux d\'études techniques, des cabinets d\'ingénieurs-conseils et des sociétés de conseils (IDCC 1486)', 'KALICONT000005635173'),
  },
  {
    idcc: 1979,
    name: 'Hôtels, cafés, restaurants (HCR)',
    minimumWage: { from: '2022-04-01', versionsFrom: ['2022-04-01', '2023-10-01', '2024-12-01'], period: 'hour' },
    noticePeriod: null,
    dismissalIndemnity: null,
    workingTimePayFloors: null,
    source: kali('Convention collective nationale des hôtels, cafés, restaurants (HCR) du 30 avril 1997 (IDCC 1979)', 'KALICONT000005635534'),
  },
  {
    idcc: 2216,
    name: 'Commerce de détail et de gros à prédominance alimentaire',
    minimumWage: { from: '2022-09-01', versionsFrom: ['2022-09-01', '2022-12-01', '2023-09-01', '2024-01-01', '2024-08-01', '2025-08-01', '2026-08-01'], period: 'month' },
    noticePeriod: null,
    dismissalIndemnity: null,
    workingTimePayFloors: null,
    source: kali('Convention collective nationale du commerce de détail et de gros à prédominance alimentaire du 12 juillet 2001 (IDCC 2216)', 'KALICONT000005635085'),
  },
]

/** The collective agreements held, with their name and the dates each clause covers. */
export function collectiveAgreements(): CollectiveAgreement[] {
  return AGREEMENTS.map((a) => JSON.parse(JSON.stringify(a)) as CollectiveAgreement)
}

function agreement(idcc: number): CollectiveAgreement | undefined {
  return AGREEMENTS.find((a) => a.idcc === idcc)
}

// Conversions

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a non-negative whole number, got ${n}`)
  return BigInt(n)
}

function amount(c: number, name: string): R.Money {
  if (c < 0) throw new RangeError(`${name} must not be negative, got ${c}`)
  return money(c, name)
}

const num = (d: R.Decimal): number => Number(d.num) / Number(d.den)
const tagOf = (t: { tag: string }): string => t.tag

// Minimum wages

/**
 * The classification of the employee in the agreement's grid. IDCC 1486:
 * `category` ('etam' or 'ic', ingénieurs et cadres) and the `coefficient` of
 * the position (the position 2.1 of the cadres has two coefficients, 105 and
 * 115). IDCC 1979: `level` (niveau I to V as 1 to 5) and `echelon` (1 to 3).
 * IDCC 2216: `level` (1 to 9; 9 is hors grille) and, at levels 1 to 4,
 * `welcomePeriod` (true in the période d'accueil, échelon A).
 */
export interface AgreementClassification {
  category?: 'etam' | 'ic'
  coefficient?: number
  level?: number
  echelon?: number
  welcomePeriod?: boolean
}

export interface AgreementMinimumWage {
  /** 'month': monthly gross for the legal or conventional working time; 'hour': hourly gross. */
  period: 'month' | 'hour'
  /** The agreement's minimum for the classification. */
  minimumCents: number
  /** The SMIC of the same day and period (monthly for 35 hours), null when unknown. */
  smicCents: number | null
  /** The higher of the agreement's minimum and the SMIC. */
  floorCents: number
  /** With `payCents`: whether the pay reaches the agreement's minimum, and the shortfall. */
  compliant: boolean | null
  shortfallCents: number | null
  /** IDCC 2216: the hourly rate (cents, may hold a tenth of a cent), the monthly pay for 151,67 hours, the yearly guaranteed minimum. */
  hourlyRateCents?: number
  monthly151Cents?: number
  annualGuaranteedCents?: number
}

const ETAM_IDS: Record<string, string> = {
  Idcc1486salaires2022_08_01: 'KALIARTI000046033601',
  Idcc1486salaires2023_01_01: 'KALIARTI000046816912',
  Idcc1486salaires2025_01_01: 'KALIARTI000050228718',
}
const IC_IDS: Record<string, string> = {
  Idcc1486salaires2022_08_01: 'KALIARTI000046033602',
  Idcc1486salaires2025_01_01: 'KALIARTI000050228718',
}
const SALARY_TEXTS_1486: Record<string, string> = {
  Idcc1486salaires2022_08_01: 'Avenant n° 47 du 31 mars 2022 relatif aux salaires minimaux hiérarchiques',
  Idcc1486salaires2023_01_01: 'Avenant n° 47 du 31 mars 2022 relatif aux salaires minimaux hiérarchiques, modifié par l\'avenant n° 2 du 29 septembre 2022',
  Idcc1486salaires2025_01_01: 'Accord du 26 juin 2024 relatif aux salaires minimaux (annexe III)',
}
const HCR_IDS: Record<string, [string, string]> = {
  Idcc1979salaires2022_04_01: ['Avenant n° 29 du 16 décembre 2021 relatif aux salaires, art. 2', 'KALIARTI000045457447'],
  Idcc1979salaires2023_10_01: ['Avenant n° 31 du 1er juin 2023 relatif aux salaires, art. 2', 'KALIARTI000048150975'],
  Idcc1979salaires2024_12_01: ['Avenant n° 33 du 19 juin 2024 relatif aux salaires, art. 2', 'KALIARTI000050394795'],
}
const ALIM_IDS: Record<string, [string, string]> = {
  Idcc2216salaires2022_09_01: ['Avenant n° 84 du 8 avril 2022, art. 2', 'KALIARTI000046033740'],
  Idcc2216salaires2022_12_01: ['Avenant n° 86 du 17 juin 2022, art. 2', 'KALIARTI000046598737'],
  Idcc2216salaires2023_09_01: ['Avenant n° 88 du 7 avril 2023, art. 2', 'KALIARTI000047866390'],
  Idcc2216salaires2024_01_01: ['Avenant n° 88 bis du 22 septembre 2023, art. 2', 'KALIARTI000049067577'],
  Idcc2216salaires2024_08_01: ['Avenant n° 91 du 11 avril 2024, art. 2', 'KALIARTI000049870258'],
  Idcc2216salaires2025_08_01: ['Avenant n° 95 du 4 avril 2025, art. 2', 'KALIARTI000051947563'],
  Idcc2216salaires2026_08_01: ['Avenant n° 99 du 17 avril 2026, art. 2', 'KALIARTI000054434587'],
}

function withSmic(asOf: string, period: 'month' | 'hour', minimum: number): { smicCents: number | null; floorCents: number; smicSource: LawSource[] } {
  const s = minimumWage({ asOf })
  if (!s.applicable) return { smicCents: null, floorCents: minimum, smicSource: [] }
  const smic = period === 'hour' ? s.hourlyCents : s.monthlyCents
  return { smicCents: smic, floorCents: smic === null ? minimum : Math.max(minimum, smic), smicSource: s.sources }
}

function needs(c: AgreementClassification, keys: (keyof AgreementClassification)[]): string | null {
  const missing = keys.filter((k) => c[k] === undefined)
  return missing.length ? `classification needs ${missing.join(', ')}` : null
}

/**
 * Minimum wage of the agreement `idcc` for a classification on `asOf`:
 * monthly (IDCC 1486, 2216) or hourly (IDCC 1979), with the SMIC of the day
 * and the higher of the two. With `payCents` (the pay of the same period to
 * compare: for IDCC 1486 the twelfth of the yearly pay, benefits in kind
 * included, art. 7.1; for IDCC 2216 the real gross monthly pay for 35 hours;
 * for IDCC 1979 the hourly gross rate), whether it reaches the agreement's
 * minimum. `available: false` with a reason when the IDCC is not held, the
 * date is before its first grid, or the classification is not in the grid.
 */
export function agreementMinimumWage(input: { idcc: number; asOf: string; classification: AgreementClassification; payCents?: number }): AgreementAnswer<AgreementMinimumWage> {
  const { idcc, asOf: asOfIso, classification: c } = input
  const asOf = day(asOfIso)
  const a = agreement(idcc)
  if (!a) return unavailable(idcc, asOfIso, `IDCC ${idcc} is not held: held are ${AGREEMENTS.map((x) => x.idcc).join(', ')}`)
  if (asOfIso < a.minimumWage.from) return unavailable(idcc, asOfIso, `the minimum wages of IDCC ${idcc} are held from ${a.minimumWage.from}`)
  const pay = amount(input.payCents ?? 0, 'payCents')
  const compare = input.payCents !== undefined
  if (idcc === 1486) {
    const missing = needs(c, ['category', 'coefficient'])
    if (missing) return unavailable(idcc, asOfIso, missing)
    const mod = c.category === 'ic' ? Ic : Etam
    const r = mod.salaireMinimal({ dateAppreciationIn: asOf, coefficientIn: whole(c.coefficient!, 'coefficient'), remunerationIn: pay })
    if (!r.applicable) return unavailable(idcc, asOfIso, `no grid of IDCC 1486 on ${asOfIso}`)
    if (!r.classificationConnue) return unavailable(idcc, asOfIso, `coefficient ${c.coefficient} is not in the ${c.category === 'ic' ? 'ingénieurs et cadres' : 'ETAM'} grid in force on ${asOfIso}`)
    const version = tagOf(mod.texteApplicable({ dateAppreciationIn: asOf }).texte)
    const ids = c.category === 'ic' ? IC_IDS : ETAM_IDS
    const minimum = cents(r.salaireMinimal)
    const s = withSmic(asOfIso, 'month', minimum)
    return {
      available: true, applicable: true, asOf: asOfIso, idcc, version,
      sources: [kali(`IDCC 1486, ${SALARY_TEXTS_1486[version]}, grille ${c.category === 'ic' ? 'ingénieurs et cadres' : 'ETAM'}`, ids[version] ?? ''), ...s.smicSource],
      period: 'month', minimumCents: minimum, smicCents: s.smicCents, floorCents: s.floorCents,
      compliant: compare ? r.conforme : null, shortfallCents: compare ? cents(r.insuffisance) : null,
    }
  }
  if (idcc === 1979) {
    const missing = needs(c, ['level', 'echelon'])
    if (missing) return unavailable(idcc, asOfIso, missing)
    const r = Hcr.salaireMinimal({ dateAppreciationIn: asOf, niveauIn: whole(c.level!, 'level'), echelonIn: whole(c.echelon!, 'echelon'), remunerationIn: pay })
    if (!r.applicable) return unavailable(idcc, asOfIso, `no grid of IDCC 1979 on ${asOfIso}`)
    if (!r.classificationConnue) return unavailable(idcc, asOfIso, `niveau ${c.level}, échelon ${c.echelon} is not in the grid (niveaux 1 to 5, échelons 1 to 3)`)
    const version = tagOf(Hcr.texteApplicable({ dateAppreciationIn: asOf }).texte)
    const [label, id] = HCR_IDS[version] ?? ['', '']
    const minimum = cents(r.salaireMinimal)
    const s = withSmic(asOfIso, 'hour', minimum)
    return {
      available: true, applicable: true, asOf: asOfIso, idcc, version,
      sources: [kali(`IDCC 1979, ${label}`, id), ...s.smicSource],
      period: 'hour', minimumCents: minimum, smicCents: s.smicCents, floorCents: s.floorCents,
      compliant: compare ? r.conforme : null, shortfallCents: compare ? cents(r.insuffisance) : null,
    }
  }
  // IDCC 2216
  const missing = needs(c, ['level'])
  if (missing) return unavailable(idcc, asOfIso, missing)
  const r = Alim.salaireMinimal({ dateAppreciationIn: asOf, niveauIn: whole(c.level!, 'level'), periodeDAccueilIn: c.welcomePeriod ?? false, remunerationIn: pay })
  if (!r.applicable) return unavailable(idcc, asOfIso, `no grid of IDCC 2216 on ${asOfIso}`)
  if (r.horsGrille) return unavailable(idcc, asOfIso, 'niveau 9 is hors grille: no minimum set by the agreement')
  if (!r.classificationConnue) return unavailable(idcc, asOfIso, `niveau ${c.level} is not in the grid (niveaux 1 to 9)`)
  if (c.level! <= 4 && c.welcomePeriod === undefined) return unavailable(idcc, asOfIso, `classification needs welcomePeriod at niveau ${c.level} (échelon A or B)`)
  const version = tagOf(Alim.texteApplicable({ dateAppreciationIn: asOf }).texte)
  const [label, id] = ALIM_IDS[version] ?? ['', '']
  const minimum = cents(r.salaireMinimal)
  const s = withSmic(asOfIso, 'month', minimum)
  return {
    available: true, applicable: true, asOf: asOfIso, idcc, version,
    sources: [kali(`IDCC 2216, ${label}`, id), ...s.smicSource],
    period: 'month', minimumCents: minimum, smicCents: s.smicCents, floorCents: s.floorCents,
    compliant: compare ? r.conforme : null, shortfallCents: compare ? cents(r.insuffisance) : null,
    hourlyRateCents: Math.round(num(r.tauxHoraire) * 100000) / 1000,
    monthly151Cents: cents(r.salaireMensuel),
    annualGuaranteedCents: cents(r.salaireAnnuelGaranti),
  }
}

// Notice period

const NOTICE_IDS: Record<string, [string, string]> = {
  Idcc1486ccn1987_1991_07_05: ['IDCC 1486, convention collective nationale du 15 décembre 1987, art. 15', 'KALIARTI000005851434'],
  Idcc1486ccn2023_05_01: ['IDCC 1486, convention collective nationale mise à jour par avenant n° 46 du 16 juillet 2021, art. 4.2', 'KALIARTI000047513833'],
}

/**
 * Notice period of the agreement on `asOf`, in months, on dismissal or
 * resignation (IDCC 1486): ETAM, 1 month under 2 years of seniority, 2 months
 * from 2 years or at coefficients 400, 450 and 500; ingénieurs et cadres, 3
 * months. `noNotice`: faute grave or lourde (and from 1 May 2023 dismissal
 * for unfitness of non-occupational origin without redeployment). A longer
 * (before 1 May 2023) or different (from then) period agreed between the
 * parties is not computed.
 */
export function agreementNoticePeriod(input: { idcc: number; asOf: string; classification: AgreementClassification; seniorityMonths: number; noNotice?: boolean }): AgreementAnswer<{ noticeDue: boolean; months: number }> {
  const { idcc, asOf: asOfIso, classification: c } = input
  const asOf = day(asOfIso)
  const a = agreement(idcc)
  if (!a) return unavailable(idcc, asOfIso, `IDCC ${idcc} is not held`)
  if (!a.noticePeriod) return unavailable(idcc, asOfIso, `the notice clauses of IDCC ${idcc} are not held`)
  const missing = needs(c, ['category'])
  if (missing) return unavailable(idcc, asOfIso, missing)
  if (c.category === 'etam' && c.coefficient === undefined) return unavailable(idcc, asOfIso, 'classification needs coefficient for an ETAM')
  for (const mod of [Ccn42, Ccn15]) {
    const r = mod.dureeDuPreavis({
      dateAppreciationIn: asOf,
      categorieIn: c.category === 'ic' ? mod.Categorie.IngenieurOuCadre(R.UNIT) : mod.Categorie.Etam(R.UNIT),
      coefficientIn: whole(c.coefficient ?? 0, 'coefficient'),
      ancienneteMoisIn: whole(input.seniorityMonths, 'seniorityMonths'),
      sansPreavisIn: input.noNotice ?? false,
    })
    if (!r.applicable) continue
    const version = tagOf(mod.texteApplicable({ dateAppreciationIn: asOf }).texte)
    const [label, id] = NOTICE_IDS[version] ?? ['', '']
    return { available: true, applicable: true, asOf: asOfIso, idcc, version, sources: [kali(label, id)], noticeDue: r.preavisDu, months: Number(r.dureeMois) }
  }
  return unavailable(idcc, asOfIso, `the notice clauses of IDCC ${idcc} are held from ${a.noticePeriod.from}`)
}

// Dismissal indemnity

export interface AgreementDismissalIndemnityInput {
  idcc: number
  asOf: string
  classification: AgreementClassification
  /** Uninterrupted seniority, in complete months (condition of the indemnity). */
  seniorityMonths: number
  /** Years of presence: complete years, and complete months beyond (0 to 11). */
  fullYears: number
  extraMonths?: number
  /** Gross pay of the 12 months before notification, contractual bonuses included, overtime premiums and travel allowances excluded. */
  last12MonthsCents: number
  /** Number of months of the 12-month pay when the employee has fewer (legal reference, R1234-4). */
  months?: number
  /** Gross pay of the last 3 months (legal reference, R1234-4); defaults to a quarter of the 12-month pay. */
  last3MonthsCents?: number
  seriousMisconduct?: boolean
  /** Before 1 May 2023: the employer found the employee an equivalent job outside the company, accepted before the end of the notice (art. 18: a third less). */
  equivalentJobProvided?: boolean
}

export interface AgreementDismissalIndemnity {
  due: boolean
  monthsOfPay: number
  conventionalCents: number
  /** The legal indemnity (Code du travail L1234-9, R1234-2, on the reference salary of R1234-4). */
  legalCents: number
  /** The higher of the two, the one the employer pays. */
  indemnityCents: number
}

/**
 * Dismissal indemnity of the agreement (IDCC 1486), compared with the legal
 * one: the higher applies. From 1 May 2023 (art. 4.5): 8 months of
 * uninterrupted seniority; ETAM 1/4 of a month per year up to 10 years and
 * 1/3 beyond; IC 1/4 under 2 years of seniority, 1/3 for each year from 2
 * years; the month of pay is the twelfth of the last 12 months. Before
 * (arts. 18 and 19 of 1987): 2 years of seniority; ETAM 0.25 month per year,
 * 0.30 from 20 years, at most 10 months; IC 1/3 per year, at most 12 months.
 */
export function agreementDismissalIndemnity(input: AgreementDismissalIndemnityInput): AgreementAnswer<AgreementDismissalIndemnity> {
  const { idcc, asOf: asOfIso, classification: c } = input
  const asOf = day(asOfIso)
  const a = agreement(idcc)
  if (!a) return unavailable(idcc, asOfIso, `IDCC ${idcc} is not held`)
  if (!a.dismissalIndemnity) return unavailable(idcc, asOfIso, `the dismissal indemnity of IDCC ${idcc} is not held`)
  const missing = needs(c, ['category'])
  if (missing) return unavailable(idcc, asOfIso, missing)
  const extra = input.extraMonths ?? 0
  if (!Number.isInteger(extra) || extra < 0 || extra > 11) throw new RangeError(`extraMonths must be 0 to 11, got ${extra}`)
  const last12 = amount(input.last12MonthsCents, 'last12MonthsCents')
  const ref = dismissalReferenceSalary({ asOf: asOfIso, last12MonthsCents: input.last12MonthsCents, months: input.months, last3MonthsCents: input.last3MonthsCents ?? Math.round(input.last12MonthsCents / 4) })
  const refCents = ref.applicable ? ref.referenceCents : 0
  const ic = c.category === 'ic'
  const r45 = Ccn45.indemniteDeLicenciement({
    dateAppreciationIn: asOf, categorieIn: ic ? Ccn45.Categorie.IngenieurOuCadre(R.UNIT) : Ccn45.Categorie.Etam(R.UNIT),
    ancienneteMoisIn: whole(input.seniorityMonths, 'seniorityMonths'), anneesPleinesIn: whole(input.fullYears, 'fullYears'), moisCompletsIn: BigInt(extra),
    remunerationDouzeMoisIn: last12, salaireDeReferenceLegalIn: money(refCents, 'reference'), fauteGraveOuLourdeIn: input.seriousMisconduct ?? false,
  })
  if (r45.applicable) {
    const sources = [kali('IDCC 1486, convention collective nationale mise à jour par avenant n° 46 du 16 juillet 2021, art. 4.5', 'KALIARTI000047513839'),
      ...(ref.applicable ? ref.sources : [])]
    return {
      available: true, applicable: true, asOf: asOfIso, idcc, version: tagOf(Ccn45.texteApplicable({ dateAppreciationIn: asOf }).texte), sources,
      due: r45.due, monthsOfPay: num(r45.moisDeRemuneration), conventionalCents: cents(r45.indemniteConventionnelle), legalCents: cents(r45.indemniteLegale), indemnityCents: cents(r45.indemnite),
    }
  }
  const r19 = Ccn19.indemniteDeLicenciement({
    dateAppreciationIn: asOf, categorieIn: ic ? Ccn19.Categorie.IngenieurOuCadre(R.UNIT) : Ccn19.Categorie.Etam(R.UNIT),
    ancienneteMoisIn: whole(input.seniorityMonths, 'seniorityMonths'), anneesPleinesIn: whole(input.fullYears, 'fullYears'), moisCompletsIn: BigInt(extra),
    remunerationDouzeMoisIn: last12, fauteGraveOuLourdeIn: input.seriousMisconduct ?? false, emploiEquivalentProcureIn: input.equivalentJobProvided ?? false,
  })
  if (!r19.applicable) return unavailable(idcc, asOfIso, `the dismissal indemnity of IDCC ${idcc} is held from ${a.dismissalIndemnity.from}`)
  // The legal indemnity, the higher one applying (L1234-9, R1234-2).
  const entitled = dismissalIndemnityEntitlement({ asOf: asOfIso, permanentContract: true, seniorityMonths: input.seniorityMonths, seriousMisconduct: input.seriousMisconduct ?? false })
  const legal = entitled.applicable && entitled.entitled ? dismissalIndemnity({ asOf: asOfIso, referenceSalaryCents: refCents, fullYears: input.fullYears, extraMonths: extra }) : null
  const legalCents = legal && legal.applicable ? legal.indemnityCents : 0
  const conventionalCents = cents(r19.indemnite)
  const sources = [kali('IDCC 1486, convention collective nationale du 15 décembre 1987, art. 19', 'KALIARTI000005851447'),
    kali('IDCC 1486, convention collective nationale du 15 décembre 1987, art. 18', 'KALIARTI000005851444'),
    ...(entitled.applicable ? entitled.sources : []), ...(legal && legal.applicable ? legal.sources : []), ...(ref.applicable && legal ? ref.sources : [])]
  return {
    available: true, applicable: true, asOf: asOfIso, idcc, version: tagOf(Ccn19.texteApplicable({ dateAppreciationIn: asOf }).texte), sources,
    due: r19.due || legalCents > 0, monthsOfPay: num(r19.moisDeRemuneration), conventionalCents, legalCents, indemnityCents: Math.max(conventionalCents, legalCents),
  }
}

// Pay floors of working-time arrangements (IDCC 1486)

export interface AgreementWorkingTimePayFloor {
  /** The agreement's monthly minimum for the coefficient, the floor's base. */
  monthlyMinimumCents: number
  /** Rate applied to twelve monthly minima (1.15, 1.20 or 1.22). */
  rate: number
  /** Réalisation de missions: the yearly plafond de la sécurité sociale, which the pay must also reach. */
  ceilingCents: number | null
  /** The yearly pay floor of the arrangement. */
  floorCents: number
  compliant: boolean
}

/**
 * Yearly pay floor of a working-time arrangement of the accord du 22 juin
 * 1999 (IDCC 1486, chap. II): 'missions' (réalisation de missions, art. 3:
 * 115 % of the yearly conventional minimum, and at least the plafond de la
 * sécurité sociale), 'forfait-jours' (forfait annuel en jours, art. 4.4: 120
 * %, 122 % for the cadres at position 2.3, coefficient 150, from 1 July
 * 2024). The
 * conventional minimum is twelve times the monthly minimum of the
 * coefficient (agreementMinimumWage), for a forfait of 218 days.
 */
export function agreementWorkingTimePayFloor(input: { idcc: number; asOf: string; arrangement: 'missions' | 'forfait-jours'; classification: AgreementClassification; annualPayCents: number }): AgreementAnswer<AgreementWorkingTimePayFloor> {
  const { idcc, asOf: asOfIso, classification: c } = input
  const asOf = day(asOfIso)
  if (idcc !== 1486) return unavailable(idcc, asOfIso, `the working-time pay floors of IDCC ${idcc} are not held`)
  const min = agreementMinimumWage({ idcc, asOf: asOfIso, classification: c })
  if (!min.available) return unavailable(idcc, asOfIso, min.reason)
  const pay = amount(input.annualPayCents, 'annualPayCents')
  const minimum = money(min.minimumCents, 'minimum')
  if (input.arrangement === 'missions') {
    const ceiling = socialSecurityCeiling({ asOf: asOfIso })
    if (!ceiling.applicable) return unavailable(idcc, asOfIso, `no plafond de la sécurité sociale on ${asOfIso}`)
    const r = Missions.plancherRealisationDeMissions({ dateAppreciationIn: asOf, salaireMinimalMensuelIn: minimum, plafondAnnuelSecuriteSocialeIn: money(ceiling.yearlyCents, 'ceiling'), remunerationAnnuelleIn: pay })
    return {
      available: true, applicable: true, asOf: asOfIso, idcc, version: tagOf(Missions.texteApplicable({ dateAppreciationIn: asOf }).texte),
      sources: [kali('IDCC 1486, accord du 22 juin 1999 relatif à la durée du travail, chap. II, art. 3', 'KALIARTI000005851638'), ...min.sources.slice(0, 1), ...ceiling.sources],
      monthlyMinimumCents: min.minimumCents, rate: 1.15, ceilingCents: ceiling.yearlyCents, floorCents: cents(r.plancher), compliant: r.conforme,
    }
  }
  const r = Forfait.plancherForfaitJours({ dateAppreciationIn: asOf, salaireMinimalMensuelIn: minimum, position2_3In: c.category === 'ic' && c.coefficient === 150, remunerationAnnuelleIn: pay })
  if (!r.applicable) return unavailable(idcc, asOfIso, 'the forfait jours pay floor is held from 2014-08-01')
  const version = tagOf(Forfait.texteApplicable({ dateAppreciationIn: asOf }).texte)
  const id = version === 'Idcc1486dureetravail2024_07_01' ? 'KALIARTI000049764138' : 'KALIARTI000029330154'
  return {
    available: true, applicable: true, asOf: asOfIso, idcc, version,
    sources: [kali('IDCC 1486, accord du 22 juin 1999 relatif à la durée du travail, chap. II, art. 4.4', id), ...min.sources.slice(0, 1)],
    monthlyMinimumCents: min.minimumCents, rate: num(r.taux), ceilingCents: null, floorCents: cents(r.plancher), compliant: r.conforme,
  }
}
