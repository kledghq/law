/**
 * The statutory auditor (commissaire aux comptes) of a SAS and the
 * prevention documents of the larger companies (Code de commerce):
 * whether a SAS must appoint an auditor (L227-9-1 with the thresholds of
 * R227-1 until 27 May 2019, then D227-1 and D221-5; the small groups of
 * L823-2-2, D823-1 and D823-1-1, then L821-43, D821-171 and D821-172), the
 * length of the mandate (L823-3, then L821-44; three exercices under
 * L823-3-2, then L821-46, and on the request of a third of the capital,
 * L227-9-1) and when the obligation ends; the documents de gestion
 * prévisionnelle (L232-2, R232-2, R232-3, R232-6, R232-7).
 *
 * Money is in integer cents, days are yyyy-mm-dd, headcounts are numbers
 * (an average may have decimals). Control, consolidation and the figures
 * of a group are inputs; the rules never guess them.
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { decimalOf } from '../commun/decimals.js'
import type { CompanyLegalForm } from './comptes.js'
import * as L22791 from '../../generated/Ccom_l227_9_1.js'
import * as R2271 from '../../generated/Ccom_r227_1.js'
import * as D2271 from '../../generated/Ccom_d227_1.js'
import * as D2215 from '../../generated/Ccom_d221_5.js'
import * as L82322 from '../../generated/Ccom_l823_2_2.js'
import * as L82143 from '../../generated/Ccom_l821_43.js'
import * as D8231 from '../../generated/Ccom_d823_1.js'
import * as D82311 from '../../generated/Ccom_d823_1_1.js'
import * as D821171 from '../../generated/Ccom_d821_171.js'
import * as D821172 from '../../generated/Ccom_d821_172.js'
import * as L8233 from '../../generated/Ccom_l823_3.js'
import * as L82144 from '../../generated/Ccom_l821_44.js'
import * as L82332 from '../../generated/Ccom_l823_3_2.js'
import * as L82146 from '../../generated/Ccom_l821_46.js'
import * as L2322 from '../../generated/Ccom_l232_2.js'
import * as R2322 from '../../generated/Ccom_r232_2.js'
import * as R2323 from '../../generated/Ccom_r232_3.js'
import * as R2326 from '../../generated/Ccom_r232_6.js'
import * as R2327 from '../../generated/Ccom_r232_7.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, LawSource[]>

function headcount(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be a number of employees, 0 or more, got ${n}`)
  return R.Decimal.of(String(n))
}

function amount(cents: number, name: string): R.Money {
  if (cents < 0) throw new RangeError(`${name} must be 0 or more, got ${cents}`)
  return money(cents, name)
}

/** The day after one year before `closing`: the default opening day of a fiscal year. */
function defaultOpening(closing: string): string {
  const d = new Date(`${closing}T00:00:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() - 1)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

// Statutory auditor of a SAS

/** Balance sheet total, net turnover excluding tax and average headcount of an exercice (computed as D123-200 says). */
export interface AuditorFigures {
  balanceSheetTotalCents: number
  turnoverCents: number
  averageHeadcount: number
}

/** Why the auditor is required. */
export type AuditorGround =
  /** Two of the three thresholds exceeded at the closing (L227-9-1, al. 2). */
  | 'thresholds'
  /** Until the exercices closed on 27 May 2019: the SAS controls or is controlled (L227-9-1, al. 3 of 2008). */
  | 'control'
  /** Head of a small group above two of the thresholds (L823-2-2, then L821-43, al. 1). */
  | 'group-head'
  /** Controlled by such a head and above two of its own thresholds (L823-2-2, then L821-43, last al.). */
  | 'controlled-company'
  /** Since 21 July 2019: associés holding at least a third of the capital ask for one (L227-9-1, last al.). */
  | 'associates-request'

export interface AuditorRequiredInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Opening day of the exercice (it chooses the 2024 thresholds); default the day after one year before `asOf`. */
  fiscalYearStart?: string
  /** Legal form: the rules held are those of the SAS and SASU; other forms get no rule. */
  form: CompanyLegalForm
  balanceSheetTotalCents: number
  turnoverCents: number
  averageHeadcount: number
  /** Figures of the exercice before: with them, whether the obligation ends at the expiry of the mandate. */
  previousExercice?: AuditorFigures
  /** The company controls one or more companies (L233-3; until 2019, L233-16 II and III). */
  controls?: {
    /** Cumulated figures of the company and the companies it controls. */
    group: AuditorFigures
    /** The same for the exercice before (end of the obligation). */
    previousGroup?: AuditorFigures
    /** It must publish consolidated accounts or is a public-interest entity (other articles); default false. */
    consolidatedOrPublicInterest?: boolean
    /** It is itself controlled by a person or entity that appointed an auditor; default false. */
    controlledByEntityWithAuditor?: boolean
  }
  /** The company is controlled by others (L233-3; until 2019, L233-16 II and III). */
  controlledBy?: {
    /** The controlling head is itself required to appoint an auditor as head of a small group. */
    groupHeadRequired: boolean
  }
  /** Associés holding at least a third of the capital asked for an auditor (L227-9-1, since 21 July 2019); default false. */
  associatesRequest?: boolean
}

export interface AuditorRequired {
  /** The thresholds of the decree for the company itself. */
  thresholds: AuditorFigures
  /** Two of the three exceeded at the closing. */
  thresholdsExceeded: boolean
  required: boolean
  grounds: AuditorGround[]
  /** The associés may always appoint one (L227-9-1, al. 1). */
  voluntaryAppointmentPossible: boolean
  /** Without obligation, associés holding a tenth of the capital may ask the court (L227-9-1). */
  courtAppointmentPossible: boolean
  /** Length of a mandate (L823-3, then L821-44): six exercices. */
  mandateExercices: number
  /** The mandate is of three exercices (request of a third of the capital, L227-9-1). */
  threeExerciceMandate: boolean
  /** The company may limit the mandate to three exercices (voluntary or group appointment, L823-3-2, then L821-46). */
  threeExerciceMandatePossible: boolean
  /**
   * The figures of this exercice and of the previous one stay below two of
   * the three thresholds, for the company and, when it heads a group, for
   * the group: the company is no longer required at the expiry of a mandate
   * ending after this exercice (R227-1 or D227-1; D823-1 or D821-171;
   * D823-1-1 or D821-172). False when the ground is the control (2008
   * text) or the associés' request; null without the previous figures.
   */
  noLongerRequiredAtMandateExpiry: boolean | null
}

const L22791_SOURCES: Versions<L22791.Texte> = {
  Ccoml22791_2009_01_01: [art('C. com., art. L227-9-1 (version 2009-2019)', 'LEGIARTI000019291771'), art('C. com., art. R227-1', 'LEGIARTI000020316746')],
  Ccoml22791_2019_05_27: [art('C. com., art. L227-9-1 (version of 27 May 2019)', 'LEGIARTI000038610322')],
  Ccoml22791_2019_07_21: [art('C. com., art. L227-9-1', 'LEGIARTI000038799598')],
}
const D2271_SOURCES: Versions<D2271.Texte> = {
  Ccomd2271_2019_05_27: [art('C. com., art. D227-1 (version 2019)', 'LEGIARTI000038557963')],
  Ccomd2271_2020_01_01: [art('C. com., art. D227-1 (version of 1 January 2020)', 'LEGIARTI000039725830')],
  Ccomd2271_2020_02_09: [art('C. com., art. D227-1', 'LEGIARTI000041553414')],
}
const D2215_SOURCES: Versions<D2215.Texte> = {
  Ccomd2215_2019_05_27: [art('C. com., art. D221-5 (version 2019)', 'LEGIARTI000038556900')],
  Ccomd2215_2020_01_01: [art('C. com., art. D221-5 (version of 1 January 2020)', 'LEGIARTI000039725853')],
  Ccomd2215_2020_02_09: [art('C. com., art. D221-5 (version 2020-2024)', 'LEGIARTI000041553404')],
  Ccomd2215_2024_03_01: [art('C. com., art. D221-5', 'LEGIARTI000049216674')],
}
const L82322_SOURCES: Versions<L82322.Texte> = {
  Ccoml82322_2019_05_27: [art('C. com., art. L823-2-2 (2019-2023)', 'LEGIARTI000038610527')],
}
const L82143_SOURCES: Versions<L82143.Texte> = {
  Ccoml82143_2024_01_01: [art('C. com., art. L821-43', 'LEGIARTI000048532413')],
}
const D8231_SOURCES: Versions<D8231.Texte> = {
  Ccomd8231_2019_05_27: [art('C. com., art. D823-1 (version 2019)', 'LEGIARTI000038558037')],
  Ccomd8231_2020_02_09: [art('C. com., art. D823-1 (2020-2024)', 'LEGIARTI000041553448')],
}
const D82311_SOURCES: Versions<D82311.Texte> = {
  Ccomd82311_2019_05_27: [art('C. com., art. D823-1-1 (version 2019)', 'LEGIARTI000038558042')],
  Ccomd82311_2020_02_09: [art('C. com., art. D823-1-1 (2020-2024)', 'LEGIARTI000041553457')],
}
const D821171_SOURCES: Versions<D821171.Texte> = {
  Ccomd821171_2024_02_01: [art('C. com., art. D821-171', 'LEGIARTI000048876313')],
}
const D821172_SOURCES: Versions<D821172.Texte> = {
  Ccomd821172_2024_02_01: [art('C. com., art. D821-172 (February 2024)', 'LEGIARTI000048876315')],
  Ccomd821172_2024_03_01: [art('C. com., art. D821-172', 'LEGIARTI000049216656')],
}
const L8233_SOURCES: Versions<L8233.Texte> = {
  Ccoml8233_2016_06_17: [art('C. com., art. L823-3 (2016-2023)', 'LEGIARTI000032258668')],
}
const L82144_SOURCES: Versions<L82144.Texte> = {
  Ccoml82144_2024_01_01: [art('C. com., art. L821-44', 'LEGIARTI000048525298')],
}
const L82332_SOURCES: Versions<L82332.Texte> = {
  Ccoml82332_2019_05_27: [art('C. com., art. L823-3-2 (2019-2023)', 'LEGIARTI000038610522')],
}
const L82146_SOURCES: Versions<L82146.Texte> = {
  Ccoml82146_2024_01_01: [art('C. com., art. L821-46', 'LEGIARTI000048525342')],
}

interface Chiffres {
  totalBilan: R.Money
  chiffreAffaires: R.Money
  salaries: R.Decimal
}

function figures(f: AuditorFigures, name: string): Chiffres {
  return {
    totalBilan: amount(f.balanceSheetTotalCents, `${name}.balanceSheetTotalCents`),
    chiffreAffaires: amount(f.turnoverCents, `${name}.turnoverCents`),
    salaries: headcount(f.averageHeadcount, `${name}.averageHeadcount`),
  }
}

const centsOf = (m: R.Money): number => Number(m)

/**
 * Whether a SAS or SASU must appoint a statutory auditor at the closing of
 * an exercice, on which grounds, for how long, and whether the obligation
 * ends at the expiry of the mandate (C. com. L227-9-1 with R227-1, D227-1
 * and D221-5; L823-2-2 with D823-1 and D823-1-1, then L821-43 with D821-171
 * and D821-172; L823-3 or L821-44; L823-3-2 or L821-46). The thresholds of
 * the Pacte law apply to the exercices closed after 27 May 2019, those of
 * 2024 to the exercices opened since 1 January 2024. A threshold is
 * exceeded when the figure is above it, not equal to it.
 */
export function auditorRequired(input: AuditorRequiredInput): Dated<AuditorRequired> {
  const asOf = day(input.asOf)
  const opening = day(input.fiscalYearStart ?? defaultOpening(input.asOf))
  const { texte } = L22791.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || (input.form !== 'SAS' && input.form !== 'SASU')) return { applicable: false, asOf: input.asOf }
  const own = figures(input, 'input')
  const pre2019 = texte.tag === 'Ccoml22791_2009_01_01'
  const d = L22791.designation({
    dateAppreciationIn: asOf,
    ouvertureDeLExerciceIn: opening,
    chiffresIn: own,
    controleOuControleeIn: input.controls !== undefined || input.controlledBy !== undefined,
    demandeDuTiersDuCapitalIn: input.associatesRequest ?? false,
  })
  const sources: LawSource[] = [...L22791_SOURCES[texte.tag]]
  const grounds: AuditorGround[] = []
  if (d.obligationParLesSeuils) grounds.push('thresholds')
  if (d.obligationParLeControle) grounds.push('control')

  // Small groups (Pacte law): L823-2-2 until 2023, L821-43 since 2024.
  let groupHead = false
  let controlled = false
  let groupKind: 'old' | 'new' | null = null
  if (!pre2019 && (input.controls !== undefined || input.controlledBy !== undefined)) {
    const groupIn = {
      dateAppreciationIn: asOf,
      ouvertureDeLExerciceIn: opening,
      controleDesSocietesIn: input.controls !== undefined,
      comptesConsolidesOuEntiteDInteretPublicIn: input.controls?.consolidatedOrPublicInterest ?? false,
      controleeParUneEntiteAyantUnCommissaireIn: input.controls?.controlledByEntityWithAuditor ?? false,
      ensembleIn: input.controls ? figures(input.controls.group, 'controls.group') : figures({ balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0 }, 'group'),
      controleeParUneTeteDeGroupeTenueIn: input.controlledBy?.groupHeadRequired ?? false,
      chiffresIn: own,
    }
    const t1 = L82322.texteApplicable({ dateAppreciationIn: asOf }).texte
    const t2 = L82143.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (t2.tag !== 'AucunTexte') {
      const g = L82143.designationGroupe(groupIn)
      groupHead = g.designationParLaTeteDeGroupe
      controlled = g.designationParLaSocieteControlee
      groupKind = 'new'
      sources.push(...L82143_SOURCES[t2.tag])
    } else if (t1.tag !== 'AucunTexte') {
      const g = L82322.designationGroupe(groupIn)
      groupHead = g.designationParLaTeteDeGroupe
      controlled = g.designationParLaSocieteControlee
      groupKind = 'old'
      sources.push(...L82322_SOURCES[t1.tag])
    }
  }
  if (groupHead) grounds.push('group-head')
  if (controlled) grounds.push('controlled-company')
  if (d.obligationParLaDemande) grounds.push('associates-request')

  // Thresholds of the decree.
  const r2271 = R2271.seuilsCommissaire({ dateAppreciationIn: asOf })
  const d2271 = D2271.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (d2271.tag !== 'AucunTexte') {
    sources.push(...D2271_SOURCES[d2271.tag])
    const t = D2215.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (t.tag !== 'AucunTexte') sources.push(...D2215_SOURCES[t.tag])
  }

  // End of the obligation at the expiry of the mandate.
  let ends: boolean | null = null
  if (input.previousExercice !== undefined) {
    const previous = figures(input.previousExercice, 'previousExercice')
    let ownEnds = r2271.applicable
      ? R2271.finDeLObligation({ dateAppreciationIn: asOf, dernierExerciceIn: own, exercicePrecedentIn: previous }).plusTenue
      : D2271.finDeLObligation({ dateAppreciationIn: asOf, ouvertureDeLExerciceIn: opening, dernierExerciceIn: own, exercicePrecedentIn: previous }).plusTenue
    let groupEnds: boolean | null = true
    if (groupHead) {
      const prev = input.controls?.previousGroup
      if (prev === undefined) groupEnds = null
      else {
        const finIn = { dateAppreciationIn: asOf, ouvertureDeLExerciceIn: opening, dernierExerciceIn: figures(input.controls!.group, 'controls.group'), exercicePrecedentIn: figures(prev, 'controls.previousGroup') }
        const n = D821171.finDeLObligation(finIn)
        groupEnds = n.applicable ? n.plusTenue : D8231.finDeLObligation(finIn).plusTenue
      }
    }
    let controlledEnds = true
    if (controlled) {
      const finIn = { dateAppreciationIn: asOf, ouvertureDeLExerciceIn: opening, dernierExerciceIn: own, exercicePrecedentIn: previous }
      const n = D821172.finDeLObligation(finIn)
      controlledEnds = n.applicable ? n.plusTenue : D82311.finDeLObligation(finIn).plusTenue
    }
    if (d.obligationParLeControle || d.obligationParLaDemande) ownEnds = false
    ends = groupEnds === null ? null : ownEnds && groupEnds && controlledEnds
  }
  if (groupKind !== null) {
    const h1 = D821171.texteApplicable({ dateAppreciationIn: asOf }).texte
    const h2 = D821172.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (h1.tag !== 'AucunTexte') sources.push(...D821171_SOURCES[h1.tag])
    if (h2.tag !== 'AucunTexte') sources.push(...D821172_SOURCES[h2.tag])
    const o1 = D8231.texteApplicable({ dateAppreciationIn: asOf }).texte
    const o2 = D82311.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (h1.tag === 'AucunTexte' && o1.tag !== 'AucunTexte') sources.push(...D8231_SOURCES[o1.tag])
    if (h2.tag === 'AucunTexte' && o2.tag !== 'AucunTexte') sources.push(...D82311_SOURCES[o2.tag])
  }

  // Mandate.
  const mandatIn = { dateAppreciationIn: asOf, enRemplacementIn: false, exercicesRestantsDuPredecesseurIn: 0n }
  const m2 = L82144.mandat(mandatIn)
  const m1 = L8233.mandat(mandatIn)
  const mandate = m2.applicable ? m2 : m1
  const mt2 = L82144.texteApplicable({ dateAppreciationIn: asOf }).texte
  const mt1 = L8233.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (mt2.tag !== 'AucunTexte') sources.push(...L82144_SOURCES[mt2.tag])
  else if (mt1.tag !== 'AucunTexte') sources.push(...L8233_SOURCES[mt1.tag])
  const required = d.designationObligatoire || groupHead || controlled
  const kind = groupHead ? 'TeteDeGroupe' : controlled ? 'SocieteControlee' : required ? 'AutreDesignation' : 'Volontaire'
  const t3 = L82146.texteApplicable({ dateAppreciationIn: asOf }).texte
  const t3old = L82332.texteApplicable({ dateAppreciationIn: asOf }).texte
  let threePossible = false
  if (t3.tag !== 'AucunTexte') {
    threePossible = L82146.mandatDeTroisExercices({ dateAppreciationIn: asOf, designationIn: L82146.Designation[kind](null) }).limitationPossible
    sources.push(...L82146_SOURCES[t3.tag])
  } else if (t3old.tag !== 'AucunTexte') {
    threePossible = L82332.mandatDeTroisExercices({ dateAppreciationIn: asOf, designationIn: L82332.Designation[kind](null) }).limitationPossible
    sources.push(...L82332_SOURCES[t3old.tag])
  }

  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    thresholds: { balanceSheetTotalCents: centsOf(d.seuils.totalBilan), turnoverCents: centsOf(d.seuils.chiffreAffaires), averageHeadcount: decimalOf(d.seuils.salaries) },
    thresholdsExceeded: d.seuilsDepasses,
    required,
    grounds,
    voluntaryAppointmentPossible: d.nominationVolontairePossible,
    courtAppointmentPossible: d.nominationEnJusticePossible && !groupHead && !controlled,
    mandateExercices: Number(mandate.dureeEnExercices),
    threeExerciceMandate: d.mandatDeTroisExercices,
    threeExerciceMandatePossible: threePossible,
    noLongerRequiredAtMandateExpiry: ends,
  }
}

// Documents de gestion prévisionnelle (L232-2, R232-2 to R232-7)

/** The documents of L232-2 and R232-3. */
export type ProvisionalDocumentKind =
  /** Situation de l'actif réalisable et disponible et du passif exigible, first half (R232-3, 1°). */
  | 'liquidity-statement-first-half'
  /** The same, second half. */
  | 'liquidity-statement-second-half'
  /** Tableau de financement, with the annual accounts (2°, a). */
  | 'financing-table'
  /** Plan de financement prévisionnel (2°, b). */
  | 'forecast-financing-plan'
  /** Compte de résultat prévisionnel (2°, c). */
  | 'forecast-income-statement'
  /** Its revision, within four months of the opening of the second half. */
  | 'forecast-income-statement-revision'

export interface ProvisionalDocument {
  kind: ProvisionalDocumentKind
  /** Last day to draw it up (R232-3). */
  dueBy: string
  /** Last day to send it, with its report, to the auditor, the CSE and the supervisory board when drawn up on `dueBy` (R232-6, eight days). */
  communicateBy: string
  /** Last day for the auditor's written observations (R232-7, the month after `dueBy`). */
  auditorObservationsBy: string
}

export interface ProvisionalDocumentsInput {
  /** Closing day of the last exercice. */
  asOf: string
  /** Closing day of the exercice the documents are drawn up for; default one year after `asOf`. */
  nextFiscalYearEnd?: string
  /** Employees at the closing, those of the companies more than half owned included (L232-2, R232-2). */
  employees: number
  /** Net turnover of the last exercice. */
  turnoverCents: number
  /** The exercice before: with `previouslySubject`, the company stays subject unless two exercices in a row are below. */
  previousExercice?: { employees: number; turnoverCents: number }
  /** The company was subject for the exercice just closed; default false. */
  previouslySubject?: boolean
}

export interface ProvisionalDocuments {
  /** 300 employees or more, or 18 M€ of net turnover or more, at the closing. */
  criterionMet: boolean
  /** The company draws up the documents for the next exercice. */
  required: boolean
  /** The documents and their last days (empty when not required). */
  documents: ProvisionalDocument[]
}

const L2322_SOURCES: Versions<L2322.Texte> = { Ccoml2322_2000_09_21: [art('C. com., art. L232-2', 'LEGIARTI000006228895')] }
const R2322_SOURCES: Versions<R2322.Texte> = {
  Ccomr2322_2007_03_27: [art('C. com., art. R232-2 (2007-2020)', 'LEGIARTI000006263824')],
  Ccomr2322_2020_02_09: [art('C. com., art. R232-2', 'LEGIARTI000041603987')],
}
const R2323_SOURCES: Versions<R2323.Texte> = { Ccomr2323_2007_03_27: [art('C. com., art. R232-3', 'LEGIARTI000006263835')] }
const R2326_SOURCES: Versions<R2326.Texte> = { Ccomr2326_2007_03_27: [art('C. com., art. R232-6', 'LEGIARTI000006263956')] }
const R2327_SOURCES: Versions<R2327.Texte> = { Ccomr2327_2007_03_27: [art('C. com., art. R232-7', 'LEGIARTI000006263990')] }

function nextYearEnd(closing: string): string {
  const [y, m, d] = closing.split('-').map(Number)
  const last = new Date(Date.UTC(y + 1, m, 0)).getUTCDate()
  return `${y + 1}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`
}

/**
 * Whether a commercial company draws up the documents de gestion
 * prévisionnelle for the exercice after `asOf`, and their last days (C. com.
 * L232-2, R232-2, R232-3), with the last days to send them (R232-6) and for
 * the auditor's observations (R232-7). A period "within four months after"
 * a day counts from the day after: a closing on 31 December gives 30 April,
 * a half closing on 30 June gives 31 October.
 */
export function provisionalDocuments(input: ProvisionalDocumentsInput): Dated<ProvisionalDocuments> {
  const asOf = day(input.asOf)
  const { texte } = R2322.texteApplicable({ dateAppreciationIn: asOf })
  const lt = L2322.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (texte.tag === 'AucunTexte' || lt.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const prev = input.previousExercice ?? { employees: 0, turnoverCents: 0 }
  const a = R2322.assujettissement({
    dateAppreciationIn: asOf,
    dernierExerciceIn: { salaries: headcount(input.employees, 'employees'), chiffreAffaires: amount(input.turnoverCents, 'turnoverCents') },
    exercicePrecedentIn: { salaries: headcount(prev.employees, 'previousExercice.employees'), chiffreAffaires: amount(prev.turnoverCents, 'previousExercice.turnoverCents') },
    dejaAssujettieIn: input.previouslySubject ?? false,
  })
  const docs = L2322.documents({ dateAppreciationIn: asOf, critereRempliIn: a.assujettie })
  const sources = [...L2322_SOURCES[lt.tag], ...R2322_SOURCES[texte.tag]]
  const documents: ProvisionalDocument[] = []
  if (a.assujettie) {
    const openingIso = new Date(Date.UTC(asOf.year, asOf.month - 1, asOf.day + 1)).toISOString().slice(0, 10)
    const opening = day(openingIso)
    const closing = day(input.nextFiscalYearEnd ?? nextYearEnd(input.asOf))
    const dt = R2323.texteApplicable({ dateAppreciationIn: opening }).texte
    if (dt.tag !== 'AucunTexte') {
      const r = R2323.delais({ dateAppreciationIn: opening, clotureDeLExerciceIn: closing })
      const entry = (kind: ProvisionalDocumentKind, due: R.CDate): ProvisionalDocument => ({
        kind,
        dueBy: iso(due),
        communicateBy: iso(R2326.communication({ dateAppreciationIn: due }).dernierJour),
        auditorObservationsBy: iso(R2327.rapportDuCommissaire({ dateAppreciationIn: due }).dernierJour),
      })
      if (docs.situationActifRealisablePassifExigible) {
        documents.push(entry('liquidity-statement-first-half', r.situationPremierSemestre), entry('liquidity-statement-second-half', r.situationSecondSemestre))
      }
      if (docs.tableauDeFinancement) documents.push(entry('financing-table', r.tableauDeFinancement))
      if (docs.planDeFinancementPrevisionnel) documents.push(entry('forecast-financing-plan', r.planDeFinancementPrevisionnel))
      if (docs.compteDeResultatPrevisionnel) {
        documents.push(entry('forecast-income-statement', r.compteDeResultatPrevisionnel), entry('forecast-income-statement-revision', r.revisionDuCompteDeResultatPrevisionnel))
      }
      documents.sort((x, y) => (x.dueBy < y.dueBy ? -1 : x.dueBy > y.dueBy ? 1 : 0))
      sources.push(...R2323_SOURCES[dt.tag], ...R2326_SOURCES.Ccomr2326_2007_03_27, ...R2327_SOURCES.Ccomr2327_2007_03_27)
    }
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, criterionMet: a.critereRempli, required: a.assujettie, documents }
}

/**
 * Last day to send a document de gestion prévisionnelle drawn up on `asOf`
 * to the auditor, the CSE and the supervisory board (R232-6, eight days),
 * and, from the day the auditor's report is received, to the associés when
 * the auditor asks (R232-7, eight days).
 */
export function provisionalDocumentCommunication(input: { asOf: string }): Dated<{ lastDay: string }> {
  const asOf = day(input.asOf)
  const r = R2326.communication({ dateAppreciationIn: asOf })
  const { texte } = R2326.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: R2326_SOURCES[texte.tag], lastDay: iso(r.dernierJour) }
}
