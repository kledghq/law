/**
 * Company decisions and the approval of the annual accounts: deadlines,
 * quorum and majority of SNC, SARL, EURL, SA, SAS and sociétés civiles
 * (Code de commerce, livre II; Code civil, art. 1852 and 1853).
 *
 * Votes and parts are whole numbers (one part or share, one vote unless the
 * caller counts otherwise). Rules of the statuts are inputs, never guessed.
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, type Dated, type LawSource } from '../commun/common.js'
import * as Snc from '../../generated/Ccom_l221_7.js'
import * as Sarl from '../../generated/Ccom_l223_26.js'
import * as SarlMeetings from '../../generated/Ccom_l223_27.js'
import * as SarlMajority from '../../generated/Ccom_l223_29.js'
import * as SarlStatutes from '../../generated/Ccom_l223_30.js'
import * as Eurl from '../../generated/Ccom_l223_31.js'
import * as SaExtraordinary from '../../generated/Ccom_l225_96.js'
import * as SaVote from '../../generated/Ccom_l225_98.js'
import * as Sa from '../../generated/Ccom_l225_100.js'
import * as Sas from '../../generated/Ccom_l227_9.js'
import * as Written from '../../generated/Ccom_r223_22.js'
import * as SarlDocs from '../../generated/Ccom_r223_18.js'
import * as SarlCall from '../../generated/Ccom_r223_20.js'
import * as SaCall from '../../generated/Ccom_r225_69.js'
import * as SaTellers from '../../generated/Ccom_r225_101.js'
import * as SncRegister from '../../generated/Ccom_r221_3.js'
import * as SarlMinutes from '../../generated/Ccom_r223_24.js'
import * as EurlRegister from '../../generated/Ccom_r223_26.js'
import * as SaMinutes from '../../generated/Ccom_r225_106.js'
import * as SaAttendance from '../../generated/Ccom_r225_95.js'
import * as CivilCall from '../../generated/Decret_78_704_40.js'
import * as CivilAccounts from '../../generated/Decret_78_704_41.js'
import * as CivilReport from '../../generated/Civil_1856.js'
import * as CivilUnanimity from '../../generated/Civil_1852.js'
import * as CivilForm from '../../generated/Civil_1853.js'
import * as L2231 from '../../generated/Ccom_l223_1.js'
import * as L2271Sole from '../../generated/Ccom_l227_1.js'

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// Version of each article -> its LEGIARTI id

const SNC_SOURCES: Record<Exclude<Snc.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml2217_2004_12_22: [art('Code de commerce, art. L221-7, al. 1 (version 2004-2017)', 'LEGIARTI000006222502')],
  Ccoml2217_2017_07_14: [art('Code de commerce, art. L221-7, al. 1 (version du 14 juillet 2017)', 'LEGIARTI000035181810')],
  Ccoml2217_2017_07_22: [art('Code de commerce, art. L221-7, al. 1 (version 2017-2020)', 'LEGIARTI000035255464')],
  Ccoml2217_2021_01_01: [art('Code de commerce, art. L221-7, al. 1 (version 2021-2024)', 'LEGIARTI000042339445')],
  Ccoml2217_2025_01_01: [art('Code de commerce, art. L221-7, al. 1', 'LEGIARTI000048535087')],
}
const SARL_SOURCES: Record<Exclude<Sarl.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22326_2012_03_24: [art('Code de commerce, art. L223-26, al. 1 (version 2012-2014)', 'LEGIARTI000025576512')],
  Ccoml22326_2014_08_03: [art('Code de commerce, art. L223-26, al. 1 (version 2014-2017)', 'LEGIARTI000029329309')],
  Ccoml22326_2017_07_14: [art('Code de commerce, art. L223-26, al. 1 (version 2017-2024)', 'LEGIARTI000035181800')],
  Ccoml22326_2025_01_01: [art('Code de commerce, art. L223-26, al. 1', 'LEGIARTI000048535091')],
}
const EURL_SOURCES: Record<Exclude<Eurl.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22331_2008_08_06: [art('Code de commerce, art. L223-31, al. 2', 'LEGIARTI000019291719')],
}
const SA_SOURCES: Record<Exclude<Sa.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml225100_2012_03_24: [art('Code de commerce, art. L225-100, al. 1 (version 2012-2016)', 'LEGIARTI000025576520')],
  Ccoml225100_2016_12_11: [art('Code de commerce, art. L225-100, al. 1 (version 2016-2017)', 'LEGIARTI000033614139')],
  Ccoml225100_2017_07_14: [art('Code de commerce, art. L225-100, I (version 2017-2019)', 'LEGIARTI000035181737')],
  Ccoml225100_2019_09_01: [art('Code de commerce, art. L225-100, I (version de septembre 2019)', 'LEGIARTI000038610470')],
  Ccoml225100_2019_11_29: [art('Code de commerce, art. L225-100, I (version 2019-2020)', 'LEGIARTI000039427445')],
  Ccoml225100_2021_01_01: [art('Code de commerce, art. L225-100, I (version 2021-2024)', 'LEGIARTI000042339790')],
  Ccoml225100_2025_01_01: [art('Code de commerce, art. L225-100, I', 'LEGIARTI000048535138')],
}
const SAS_SOURCES: Record<Exclude<Sas.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml2279_2009_01_01: [art('Code de commerce, art. L227-9, al. 3 (version 2009-2025)', 'LEGIARTI000019291762')],
  Ccoml2279_2025_10_01: [art('Code de commerce, art. L227-9, al. 3', 'LEGIARTI000051322706')],
}
const SARL_MEETINGS_SOURCES: Record<Exclude<SarlMeetings.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22327_2017_05_06: [art('Code de commerce, art. L223-27 (version 2017-2019)', 'LEGIARTI000034584094')],
  Ccoml22327_2019_07_21: [art('Code de commerce, art. L223-27 (version 2019-2024)', 'LEGIARTI000038799336')],
  Ccoml22327_2024_09_14: [art('Code de commerce, art. L223-27', 'LEGIARTI000049720548')],
}
const SARL_MAJORITY_SOURCES: Record<Exclude<SarlMajority.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22329_2000_09_21: [art('Code de commerce, art. L223-29 (version 2000-2019)', 'LEGIARTI000006223239')],
  Ccoml22329_2019_07_21: [art('Code de commerce, art. L223-29', 'LEGIARTI000038799356')],
}
const SARL_STATUTES_SOURCES: Record<Exclude<SarlStatutes.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22330_2014_12_22: [art('Code de commerce, art. L223-30 (version 2014-2019)', 'LEGIARTI000029946665')],
  Ccoml22330_2019_07_21: [art('Code de commerce, art. L223-30', 'LEGIARTI000038799345')],
}
const SA_VOTE_SOURCES: Record<Exclude<SaVote.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22598_2009_04_01: [art('Code de commerce, art. L225-98 (version 2009-2019)', 'LEGIARTI000020148456')],
  Ccoml22598_2019_07_21: [art('Code de commerce, art. L225-98 (version 2019-2020)', 'LEGIARTI000038799445')],
  Ccoml22598_2021_01_01: [art('Code de commerce, art. L225-98', 'LEGIARTI000042339455')],
}
const SA_EXTRAORDINARY_SOURCES: Record<Exclude<SaExtraordinary.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml22596_2009_04_01: [art('Code de commerce, art. L225-96 (version 2009-2019)', 'LEGIARTI000020148459')],
  Ccoml22596_2019_07_21: [art('Code de commerce, art. L225-96 (version 2019-2020)', 'LEGIARTI000038799448')],
  Ccoml22596_2021_01_01: [art('Code de commerce, art. L225-96', 'LEGIARTI000042339458')],
}
const WRITTEN_SOURCES: Record<Exclude<Written.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccomr22322_2007_03_27: [art('Code de commerce, art. R223-22, al. 2', 'LEGIARTI000006260426')],
}
const CIVIL_UNANIMITY_SOURCES: Record<Exclude<CivilUnanimity.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Civil1852_1978_07_01: [art('Code civil, art. 1852', 'LEGIARTI000006444292')],
}
const CIVIL_FORM_SOURCES: Record<Exclude<CivilForm.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Civil1853_1978_07_01: [art('Code civil, art. 1853 (version 1978-2024)', 'LEGIARTI000006444293')],
  Civil1853_2024_09_14: [art('Code civil, art. 1853', 'LEGIARTI000049720558')],
}

// Approval of the accounts within six months of the closing
// (C. com. L221-7 SNC, L223-26 SARL, L223-31 EURL, L225-100 SA, L227-9 SAS)

/** Forms whose approval deadline one of these articles sets. SCS: L222-2 applies L221-7. SAS with one associé: SASU. */
export type ApprovalDeadlineForm = 'SNC' | 'SARL' | 'EURL' | 'SA' | 'SAS' | 'SASU'

export interface ApprovalDeadline {
  /**
   * Last day to approve the accounts (yyyy-mm-dd): six months after the
   * closing. null for an SAS with several associés: L227-9 sets no deadline,
   * the statuts do.
   */
  deadline: string | null
  /** The delay in months after the closing (6); null when the article sets none (SAS with several associés). */
  monthsAfterClosing: number | null
  /** The article reserves an extension by a court decision (SA; SARL from 3 August 2014), which this rule does not know. */
  extendableByCourt: boolean
  /**
   * Last day to approve: `deadline`, or the day the court extended it to
   * when `extensionGranted` and `extendedUntil` are given and the article
   * allows an extension. null when the statuts set the deadline.
   */
  approvalBy: string | null
  /** Same as extendableByCourt. An SAS or SASU has none: C. com. L227-1 excludes L225-100 from the SA rules it applies. */
  extensionPossible: boolean
}

export interface ApprovalDeadlineInput {
  /** Default 'SASU'. */
  form?: ApprovalDeadlineForm
  /** Closing day of the exercice (or fiscalYearEnd). */
  closing?: string
  fiscalYearEnd?: string
  /** Accepted for the common shape; the law is read on the closing day, whose version sets the deadline. */
  asOf?: string
  /** A court order extended the delay (SA, SARL): extendedUntil is its last day. */
  extensionGranted?: boolean
  extendedUntil?: string
}

/**
 * Last day to approve the accounts of the exercice closed on `closing`, the
 * day the law is read on. Month-end closings give a month end (30 June:
 * 31 December; 31 August: 28 or 29 February).
 */
export function accountsApprovalDeadline(given: ApprovalDeadlineInput): Dated<ApprovalDeadline> {
  const closing = given.closing ?? given.fiscalYearEnd
  if (!closing) throw new RangeError('closing (or fiscalYearEnd) is required')
  const input = { form: given.form ?? 'SASU', closing }
  if (given.asOf) day(given.asOf)
  const asOf = day(closing)
  const none = { applicable: false as const, asOf: closing }
  const found = <V extends string>(version: V, sources: Record<V, LawSource[]>, deadline: R.CDate | null, extendableByCourt: boolean, months: bigint): Dated<ApprovalDeadline> => {
    const d = deadline ? iso(deadline) : null
    const extended = extendableByCourt && given.extensionGranted && given.extendedUntil ? iso(day(given.extendedUntil)) : null
    return {
      applicable: true,
      asOf: closing,
      version,
      sources: sources[version],
      deadline: d,
      monthsAfterClosing: deadline ? Number(months) : null,
      extendableByCourt,
      approvalBy: extended ?? d,
      extensionPossible: extendableByCourt,
    }
  }
  switch (input.form) {
    case 'SNC': {
      const { texte } = Snc.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = Snc.delaiApprobation({ dateAppreciationIn: asOf })
      return found(texte.tag, SNC_SOURCES, r.dateLimite, false, r.moisApresLaCloture)
    }
    case 'SARL': {
      const { texte } = Sarl.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = Sarl.delaiApprobation({ dateAppreciationIn: asOf })
      return found(texte.tag, SARL_SOURCES, r.dateLimite, r.prolongeableParJustice, r.moisApresLaCloture)
    }
    case 'EURL': {
      const { texte } = Eurl.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = Eurl.delaiApprobation({ dateAppreciationIn: asOf })
      return found(texte.tag, EURL_SOURCES, r.dateLimite, false, r.moisApresLaCloture)
    }
    case 'SA': {
      const { texte } = Sa.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = Sa.delaiApprobation({ dateAppreciationIn: asOf })
      return found(texte.tag, SA_SOURCES, r.dateLimite, true, r.moisApresLaCloture)
    }
    case 'SAS':
    case 'SASU': {
      const { texte } = Sas.texteApplicable({ dateAppreciationIn: asOf })
      if (texte.tag === 'AucunTexte') return none
      const r = Sas.delaiApprobation({ dateAppreciationIn: asOf, associeUniqueIn: input.form === 'SASU' })
      return found(texte.tag, SAS_SOURCES, r.delaiLegal ? r.dateLimite : null, false, r.moisApresLaCloture)
    }
  }
}

// Filing worth approval (C. com. L223-31 al. 2, L227-9 al. 3)

export type FilingWorthApprovalInput =
  | {
      form: 'EURL'
      /** Closing day of the exercice, the day the law is read on. */
      closing: string
      /** Day the signed inventory and accounts were filed with the RCS. */
      filedOn: string
      /** The associé unique is the only gérant. */
      soleAssociateIsOnlyManager: boolean
    }
  | {
      form: 'SASU'
      closing: string
      filedOn: string
      /** The associé unique is a natural person. */
      soleAssociateIsNaturalPerson: boolean
      /** The associé unique is personally the président. */
      soleAssociateIsPresident: boolean
    }

/**
 * Whether filing the signed inventory and annual accounts with the RCS is
 * worth approval of the accounts by the associé unique: filed within the six
 * months, by an associé unique who is the only gérant (EURL) or a natural
 * person who is the président (SASU).
 */
export function filingWorthApproval(input: FilingWorthApprovalInput): Dated<{ worthApproval: boolean; deadline: string }> {
  const asOf = day(input.closing)
  const filed = day(input.filedOn)
  if (input.form === 'EURL') {
    const { texte } = Eurl.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.closing }
    const r = Eurl.depotVautApprobation({ dateAppreciationIn: asOf, associeUniqueSeulGerantIn: input.soleAssociateIsOnlyManager, dateDepotIn: filed })
    return { applicable: true, asOf: input.closing, version: texte.tag, sources: EURL_SOURCES[texte.tag], worthApproval: r.vautApprobation, deadline: iso(r.dateLimite) }
  }
  const { texte } = Sas.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.closing }
  const r = Sas.depotVautApprobation({
    dateAppreciationIn: asOf,
    associeUniqueIn: true,
    associePersonnePhysiqueIn: input.soleAssociateIsNaturalPerson,
    associePresidentIn: input.soleAssociateIsPresident,
    dateDepotIn: filed,
  })
  return { applicable: true, asOf: input.closing, version: texte.tag, sources: SAS_SOURCES[texte.tag], worthApproval: r.vautApprobation, deadline: iso(r.dateLimite) }
}

// Who approves the accounts and how (C. com. L223-26, L223-27, L223-31, L225-100, L227-9)

/** Forms whose approval regime is written. */
export type ApprovalRegimeForm = 'SARL' | 'EURL' | 'SA' | 'SAS' | 'SASU'

/** sole_associate: the associé unique; associates_collectively: the associés in the forms of the statuts (SAS); associates_meeting: the associés réunis en assemblée (SARL); ordinary_general_meeting: the assemblée générale ordinaire (SA). */
export type ApprovalBody = 'sole_associate' | 'associates_collectively' | 'associates_meeting' | 'ordinary_general_meeting'

/** Who draws up (or, SA, presents) the annual accounts and the management report. */
export type AccountsDrawnUpBy = 'president' | 'managers' | 'board'

export interface ApprovalRegime {
  /** Who approves the annual accounts. */
  decidingBody: ApprovalBody
  /** The forms and conditions of the decision are those of the statuts (SAS). */
  statutoryForms: boolean
  /** Whether the approval may be taken by written consultation when the statuts say so: SARL by L223-27 (from its wording of 14 September 2024; null before its first wording held, 6 May 2017), SAS by its statuts, never for a SA meeting nor for an associé unique (not a consultation). */
  writtenApprovalIfStatutes: boolean | null
  /** null when the article is silent (SAS with several associés: the organe of L232-1 draws them up). */
  drawnUpBy: AccountsDrawnUpBy | null
  /** The associé unique may not delegate his powers. */
  delegationBarred: boolean
  /** The decisions are recorded in a register (associé unique). */
  decisionsRegister: boolean
  /** Months after the closing within which the accounts are approved, null when the statuts set it (SAS). */
  approvalDelayMonths: number | null
}

const SARL_APPROVAL_IDS = { Ccoml22326_2012_03_24: 'LEGIARTI000025576512', Ccoml22326_2014_08_03: 'LEGIARTI000029329309', Ccoml22326_2017_07_14: 'LEGIARTI000035181800', Ccoml22326_2025_01_01: 'LEGIARTI000048535091' } as const
const SA_APPROVAL_IDS = { Ccoml225100_2012_03_24: 'LEGIARTI000025576520', Ccoml225100_2016_12_11: 'LEGIARTI000033614139', Ccoml225100_2017_07_14: 'LEGIARTI000035181737', Ccoml225100_2019_09_01: 'LEGIARTI000038610470', Ccoml225100_2019_11_29: 'LEGIARTI000039427445', Ccoml225100_2021_01_01: 'LEGIARTI000042339790', Ccoml225100_2025_01_01: 'LEGIARTI000048535138' } as const

/**
 * Who approves the annual accounts and how, by the wordings in force on the
 * closing day:
 * - SARL (L223-26, first paragraph): the associés réunis en assemblée,
 *   within six months, on documents drawn up by the gérants; L223-27 says
 *   whether the statuts may allow a written consultation for it.
 * - EURL (L223-31): the associé unique, within six months, on documents drawn
 *   up by the gérant, without delegation, his decisions in a register.
 * - SA (L225-100, I): the assemblée générale ordinaire within six months, the
 *   board (conseil d'administration or directoire) presenting the accounts.
 * - SAS (L227-9, first and second paragraphs): the associés collectively, in
 *   the forms of the statuts; SASU (third paragraph): the associé unique,
 *   within six months, on accounts drawn up by the président, without
 *   delegation, in a register.
 * The deadline day is accountsApprovalDeadline; filing worth approval is
 * filingWorthApproval; the SARL vote is sarlOrdinaryVote, the SA one
 * saOrdinaryMeetingVote.
 */
export function accountsApprovalRegime(input: { form: ApprovalRegimeForm; closing: string }): Dated<ApprovalRegime> {
  const asOf = day(input.closing)
  const none: Dated<ApprovalRegime> = { applicable: false, asOf: input.closing }
  if (input.form === 'SARL') {
    const { texte } = Sarl.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return none
    const r = Sarl.regimeApprobation({ dateAppreciationIn: asOf })
    const meetings = SarlMeetings.texteApplicable({ dateAppreciationIn: asOf }).texte
    const written = meetings.tag === 'AucunTexte' ? null : SarlMeetings.consultationEcrite({ dateAppreciationIn: asOf, statutsLeStipulentIn: true, approbationDesComptesIn: true }).permise
    const sources = [art('Code de commerce, art. L223-26, al. 1', SARL_APPROVAL_IDS[texte.tag])]
    if (meetings.tag !== 'AucunTexte') sources.push(...SARL_MEETINGS_SOURCES[meetings.tag])
    return { applicable: true, asOf: input.closing, version: texte.tag, sources, decidingBody: 'associates_meeting', statutoryForms: false, writtenApprovalIfStatutes: written, drawnUpBy: 'managers', delegationBarred: false, decisionsRegister: false, approvalDelayMonths: Number(r.delaiMois) }
  }
  if (input.form === 'EURL') {
    const { texte } = Eurl.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return none
    const r = Eurl.regimeApprobation({ dateAppreciationIn: asOf })
    return { applicable: true, asOf: input.closing, version: texte.tag, sources: [art('Code de commerce, art. L223-31, al. 2 et 3', 'LEGIARTI000019291719')], decidingBody: 'sole_associate', statutoryForms: false, writtenApprovalIfStatutes: false, drawnUpBy: 'managers', delegationBarred: r.delegationInterdite, decisionsRegister: r.registreDesDecisions, approvalDelayMonths: Number(r.delaiMois) }
  }
  if (input.form === 'SA') {
    const { texte } = Sa.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return none
    const r = Sa.regimeApprobation({ dateAppreciationIn: asOf })
    return { applicable: true, asOf: input.closing, version: texte.tag, sources: [art('Code de commerce, art. L225-100, I', SA_APPROVAL_IDS[texte.tag])], decidingBody: 'ordinary_general_meeting', statutoryForms: false, writtenApprovalIfStatutes: false, drawnUpBy: 'board', delegationBarred: false, decisionsRegister: false, approvalDelayMonths: Number(r.delaiMois) }
  }
  const { texte } = Sas.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return none
  const sole = input.form === 'SASU'
  const r = Sas.regimeApprobation({ dateAppreciationIn: asOf, associeUniqueIn: sole })
  const p = Sas.parametresApprobation({ dateAppreciationIn: asOf })
  const id = { Ccoml2279_2009_01_01: 'LEGIARTI000019291762', Ccoml2279_2025_10_01: 'LEGIARTI000051322706' }[texte.tag]
  return {
    applicable: true,
    asOf: input.closing,
    version: texte.tag,
    sources: [art(sole ? 'Code de commerce, art. L227-9, al. 3' : 'Code de commerce, art. L227-9, al. 1 et 2', id)],
    decidingBody: r.organe.tag === 'AssocieUnique' ? 'sole_associate' : 'associates_collectively',
    statutoryForms: r.formesStatutaires,
    writtenApprovalIfStatutes: !sole,
    drawnUpBy: r.arretesParLePresident ? 'president' : null,
    delegationBarred: r.delegationInterdite,
    decisionsRegister: r.registreDesDecisions,
    approvalDelayMonths: sole ? Number(p.delaiAssocieUniqueMois) : null,
  }
}

// SAS: form of a decision of the associés (C. com. L227-9, al. 1 and 3)

const SAS_FORM_SOURCES: Record<Exclude<Sas.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Ccoml2279_2009_01_01: [art('Code de commerce, art. L227-9, al. 1 et 3 (version 2009-2025)', 'LEGIARTI000019291762')],
  Ccoml2279_2025_10_01: [art('Code de commerce, art. L227-9, al. 1 et 3', 'LEGIARTI000051322706')],
}

/**
 * Whether the associés of an SAS may take a decision in a given form
 * (written consultation, act signed by all, assembly, remote meeting): only
 * when the statuts provide that form, since they decide « dans les formes et
 * conditions qu'ils prévoient » (C. com. L227-9, al. 1). An associé unique
 * decides alone, with no form of the statuts, and records the decision in a
 * register (al. 3): `soleAssociateRegister`. Reading the statuts is the
 * caller's.
 */
export function sasDecisionFormAllowed(input: { asOf: string; soleAssociate: boolean; statutesProvideForm: boolean }): Dated<{ allowed: boolean; soleAssociateRegister: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Sas.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Sas.formeDeDecision({ dateAppreciationIn: asOf, associeUniqueIn: input.soleAssociate, formePrevueParLesStatutsIn: input.statutesProvideForm })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SAS_FORM_SOURCES[texte.tag], allowed: r.formePermise, soleAssociateRegister: r.registreDeLAssocieUnique }
}

// SARL: written consultation, remote participation, requests of the associés (C. com. L223-27)

/**
 * Whether a decision of a SARL may be taken by written consultation on
 * `asOf`: only when the statuts say so and, until 13 September 2024, never
 * for the annual approval of the accounts.
 */
export function sarlWrittenConsultationAllowed(input: { asOf: string; statutesAllowIt: boolean; accountsApproval: boolean }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = SarlMeetings.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SarlMeetings.consultationEcrite({ dateAppreciationIn: asOf, statutsLeStipulentIn: input.statutesAllowIt, approbationDesComptesIn: input.accountsApproval })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_MEETINGS_SOURCES[texte.tag], allowed: r.permise }
}

/**
 * Whether the associés of a SARL taking part remotely count for the quorum
 * and the majority: when the statuts provide it, and never when the assembly
 * decides on the annual or consolidated accounts (L232-1, L233-16).
 */
export function sarlRemoteParticipantsCounted(input: { asOf: string; statutesProvideIt: boolean; decidesOnAccounts: boolean }): Dated<{ counted: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = SarlMeetings.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SarlMeetings.participationADistance({ dateAppreciationIn: asOf, statutsLePrevoientIn: input.statutesProvideIt, deliberationSurLesComptesIn: input.decidesOnAccounts })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_MEETINGS_SOURCES[texte.tag], counted: r.comptee }
}

export interface SarlAssociatesRequestInput {
  asOf: string
  /** Parts held together by the associés who ask. */
  requestingParts: number
  totalParts: number
  /** How many associés ask. */
  requestingAssociates: number
  totalAssociates: number
}

/**
 * What associés of a SARL may ask for: an assembly (half of the parts, or a
 * tenth of the parts held by a tenth of the associés at least), items on the
 * agenda (a twentieth of the parts).
 */
export function sarlAssociatesRequest(input: SarlAssociatesRequestInput): Dated<{ mayRequestMeeting: boolean; mayAddAgendaItems: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = SarlMeetings.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SarlMeetings.demandeAssocies({
    dateAppreciationIn: asOf,
    partsDesDemandeursIn: whole(input.requestingParts, 'requestingParts'),
    partsTotalesIn: whole(input.totalParts, 'totalParts'),
    demandeursIn: whole(input.requestingAssociates, 'requestingAssociates'),
    associesIn: whole(input.totalAssociates, 'totalAssociates'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_MEETINGS_SOURCES[texte.tag], mayRequestMeeting: r.peutDemanderAssemblee, mayAddAgendaItems: r.peutInscrireDesPoints }
}

// SARL: ordinary decisions (C. com. L223-29)

export interface SarlOrdinaryVoteInput {
  /** Day of the decision. */
  asOf: string
  totalParts: number
  votesFor: number
  votesAgainst: number
  /** Second convocation or consultation, after the majority of the parts was not reached. */
  secondConsultation?: boolean
  /** The statuts set aside the second consultation rule ("sauf stipulation contraire"); default false. */
  statutesExcludeSecondConsultation?: boolean
}

/**
 * Whether an ordinary decision of a SARL is adopted: more than half of the
 * parts; on a second consultation, more votes for than against, unless the
 * statuts set that rule aside.
 */
export function sarlOrdinaryVote(input: SarlOrdinaryVoteInput): Dated<{ adopted: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = SarlMajority.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SarlMajority.majoriteOrdinaire({
    dateAppreciationIn: asOf,
    partsTotalesIn: whole(input.totalParts, 'totalParts'),
    voixPourIn: whole(input.votesFor, 'votesFor'),
    voixContreIn: whole(input.votesAgainst, 'votesAgainst'),
    secondeConsultationIn: input.secondConsultation ?? false,
    statutsEcartentLaSecondeConsultationIn: input.statutesExcludeSecondConsultation ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_MAJORITY_SOURCES[texte.tag], adopted: r.adoptee }
}

// SARL: amendments of the statuts (C. com. L223-30)

export type SarlStatutesDecision = 'nationality' | 'registeredOffice' | 'reservesIncorporation' | 'other'

export interface SarlStatutesAmendmentInput {
  /** Day of the decision. */
  asOf: string
  /** 'other': any other amendment, among them the early dissolution of L223-42. */
  decision: SarlStatutesDecision
  /** Day the company was formed: after 3 August 2005, the quorum and two-thirds rule applies. */
  formedOn: string
  /** A company formed earlier opted unanimously for the 2005 rule (al. 4); default false. */
  optedFor2005Rule?: boolean
  totalParts: number
  /** Parts of the associés present or represented. */
  presentParts: number
  votesFor: number
  secondCall?: boolean
}

export interface SarlStatutesAmendment {
  /** The quorum and two-thirds rule of al. 3 applies (false: three quarters of all the parts, al. 2). */
  rule2005: boolean
  /**
   * The quorum of al. 3 in percent of the parts: 25 on first call, 20 on second call; null when it does not apply
   * (rule of al. 2, or a decision al. 3 does not cover).
   */
  legalQuorumPercent: number | null
  quorumMet: boolean
  adopted: boolean
}

/**
 * Quorum and majority of a decision amending the statuts of a SARL. The
 * higher quorum or majority the statuts of a company under the 2005 rule may
 * set is not known here.
 */
export function sarlStatutesAmendment(input: SarlStatutesAmendmentInput): Dated<SarlStatutesAmendment> {
  const asOf = day(input.asOf)
  const { texte } = SarlStatutes.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const decision = {
    nationality: SarlStatutes.Decision.ChangementDeNationalite,
    registeredOffice: SarlStatutes.Decision.DeplacementDuSiege,
    reservesIncorporation: SarlStatutes.Decision.IncorporationDeReserves,
    other: SarlStatutes.Decision.AutreModification,
  }[input.decision](R.UNIT)
  const r = SarlStatutes.modificationStatuts({
    dateAppreciationIn: asOf,
    decisionIn: decision,
    dateConstitutionIn: day(input.formedOn),
    optionPourLeRegimeDe2005In: input.optedFor2005Rule ?? false,
    partsTotalesIn: whole(input.totalParts, 'totalParts'),
    partsPresentesIn: whole(input.presentParts, 'presentParts'),
    voixPourIn: whole(input.votesFor, 'votesFor'),
    deuxiemeConvocationIn: input.secondCall ?? false,
  })
  const legalQuorumPercent = r.quorumLegal.tag === 'Present' ? percentOf(r.quorumLegal.value) : null
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_STATUTES_SOURCES[texte.tag], rule2005: r.regimeDe2005, legalQuorumPercent, quorumMet: r.quorumAtteint, adopted: r.adoptee }
}

export interface SarlStatutesAmendmentRules {
  /** Rule of 2005 (al. 3): quorum of the parts on the first call (25) and the second (20), majority of the parts held by those present or represented (66,67: two thirds). */
  firstCallQuorumPercent: number
  secondCallQuorumPercent: number
  majority2005Percent: number
  /** Earlier rule (al. 2): majority of all the parts (75). */
  majorityEarlierPercent: number
}

/** Quorums and majorities of a decision amending the statuts of a SARL (C. com. L223-30), as percents of the parts. */
export function sarlStatutesAmendmentRules(input: { asOf: string }): Dated<SarlStatutesAmendmentRules> {
  const asOf = day(input.asOf)
  const { texte } = SarlStatutes.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SarlStatutes.modificationStatuts({
    dateAppreciationIn: asOf, decisionIn: SarlStatutes.Decision.AutreModification(R.UNIT), dateConstitutionIn: asOf, optionPourLeRegimeDe2005In: false,
    partsTotalesIn: 100n, partsPresentesIn: 100n, voixPourIn: 100n, deuxiemeConvocationIn: false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: SARL_STATUTES_SOURCES[texte.tag],
    firstCallQuorumPercent: percentOf(r.quorumPremiereConvocation), secondCallQuorumPercent: percentOf(r.quorumDeuxiemeConvocation),
    majority2005Percent: percentOf(r.majoriteRegimeDe2005), majorityEarlierPercent: percentOf(r.majoriteRegimeAnterieur),
  }
}

// SA: ordinary general meeting (C. com. L225-98)

export interface SaOrdinaryMeetingVoteInput {
  /** Day of the meeting. */
  asOf: string
  /** Shares with voting rights of the company. */
  votingShares: number
  /** Voting shares of the shareholders present or represented. */
  presentShares: number
  /** Votes of the shareholders present or represented; default presentShares (one share, one vote). */
  presentVotes?: number
  votesFor: number
  votesAgainst: number
  secondCall?: boolean
  /** Quorum of the statuts on first call, in percent of the voting shares, when they set one (decimals allowed). */
  statutoryQuorumPercent?: number
  /** Shares admitted to trading on a regulated market: until 2020 the statuts could not raise the quorum; default false. */
  listed?: boolean
}

export interface SaMeetingVote {
  /** Legal quorum of this call, in percent of the voting shares (0: none). */
  legalQuorumPercent: number
  /** The statuts may set a higher quorum. */
  statutoryQuorumAllowed: boolean
  /** Quorum that applies: the legal one, or the higher one of the statuts when they may set it. */
  requiredQuorumPercent: number
  quorumMet: boolean
  adopted: boolean
}

/** A percent of the voting shares as a fraction (33.33 -> 0.3333). */
function quorumFraction(percent: number | undefined, name: string): R.Decimal {
  if (percent === undefined) return new R.Decimal(0n)
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new RangeError(`${name} must be a percent from 0 to 100, got ${percent}`)
  const d = R.Decimal.of(String(percent))
  return new R.Decimal(d.num, d.den * 100n)
}

/** A fraction as a percent, to the ten-thousandth. */
const percentOf = (d: R.Decimal) => Number((d.num * 1_000_000n) / d.den) / 10_000

/**
 * Quorum and majority of the ordinary general meeting of an SA: a fifth of
 * the voting shares on first call, or the higher quorum of the statuts
 * (until 2020 in unlisted companies only), none on second call; majority
 * of the votes cast from 21 July 2019, of the votes present or represented
 * before (an abstention then counts against).
 */
export function saOrdinaryMeetingVote(input: SaOrdinaryMeetingVoteInput): Dated<SaMeetingVote> {
  const asOf = day(input.asOf)
  const { texte } = SaVote.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SaVote.assembleeOrdinaire({
    dateAppreciationIn: asOf,
    actionsAvecDroitDeVoteIn: whole(input.votingShares, 'votingShares'),
    actionsPresentesIn: whole(input.presentShares, 'presentShares'),
    voixPresentesIn: whole(input.presentVotes ?? input.presentShares, 'presentVotes'),
    voixPourIn: whole(input.votesFor, 'votesFor'),
    voixContreIn: whole(input.votesAgainst, 'votesAgainst'),
    deuxiemeConvocationIn: input.secondCall ?? false,
    quorumStatutaireIn: quorumFraction(input.statutoryQuorumPercent, 'statutoryQuorumPercent'),
    actionsAdmisesSurUnMarcheReglementeIn: input.listed ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SA_VOTE_SOURCES[texte.tag],
    legalQuorumPercent: percentOf(r.quorumLegal),
    statutoryQuorumAllowed: r.quorumStatutairePermis,
    requiredQuorumPercent: percentOf(r.quorumRequis),
    quorumMet: r.quorumAtteint,
    adopted: r.adoptee,
  }
}

// SA: extraordinary general meeting (C. com. L225-96)

/**
 * Quorum and majority of the extraordinary general meeting of an SA: a
 * quarter of the voting shares on first call, a fifth on second call, or
 * the higher quorums of the statuts (until 2020 in unlisted companies
 * only); two thirds of the votes cast from 21 July 2019, of the votes
 * present or represented before. `statutoryQuorumPercent` is the quorum of
 * the statuts for the call held.
 */
export function saExtraordinaryMeetingVote(input: SaOrdinaryMeetingVoteInput): Dated<SaMeetingVote> {
  const asOf = day(input.asOf)
  const { texte } = SaExtraordinary.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = SaExtraordinary.assembleeExtraordinaire({
    dateAppreciationIn: asOf,
    actionsAvecDroitDeVoteIn: whole(input.votingShares, 'votingShares'),
    actionsPresentesIn: whole(input.presentShares, 'presentShares'),
    voixPresentesIn: whole(input.presentVotes ?? input.presentShares, 'presentVotes'),
    voixPourIn: whole(input.votesFor, 'votesFor'),
    voixContreIn: whole(input.votesAgainst, 'votesAgainst'),
    deuxiemeConvocationIn: input.secondCall ?? false,
    quorumStatutaireIn: quorumFraction(input.statutoryQuorumPercent, 'statutoryQuorumPercent'),
    actionsAdmisesSurUnMarcheReglementeIn: input.listed ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: SA_EXTRAORDINARY_SOURCES[texte.tag],
    legalQuorumPercent: percentOf(r.quorumLegal),
    statutoryQuorumAllowed: r.quorumStatutairePermis,
    requiredQuorumPercent: percentOf(r.quorumRequis),
    quorumMet: r.quorumAtteint,
    adopted: r.adoptee,
  }
}

// SARL: written consultation, fifteen days to vote (C. com. R223-22)

/**
 * From the day the associés received the draft resolutions: the earliest day
 * the answer deadline may be (fifteen days later).
 */
export function writtenConsultationEarliestDeadline(receivedOn: string): Dated<{ earliestDeadline: string }> {
  const asOf = day(receivedOn)
  const { texte } = Written.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: receivedOn }
  const r = Written.delaiDeVote({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: receivedOn, version: texte.tag, sources: WRITTEN_SOURCES[texte.tag], earliestDeadline: iso(r.dateLimiteAuPlusTot) }
}

/**
 * From the answer deadline of a written consultation: the last day the
 * associés must have received the draft resolutions (fifteen days earlier).
 */
export function writtenConsultationLatestReceipt(answerDeadline: string): Dated<{ latestReceipt: string }> {
  const asOf = day(answerDeadline)
  const { texte } = Written.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: answerDeadline }
  const r = Written.receptionAuPlusTard({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: answerDeadline, version: texte.tag, sources: WRITTEN_SOURCES[texte.tag], latestReceipt: iso(r.receptionAuPlusTard) }
}

// Sociétés civiles (C. civ. 1852, 1853)

export interface CivilCompanyDecisionInput {
  /** Day of the decision. */
  asOf: string
  /** The statuts say how decisions beyond the gérants' powers are taken. */
  statutesSetRule: boolean
  totalAssociates: number
  associatesFor: number
}

/**
 * A decision of a société civile beyond the powers of the gérants: unanimity
 * of the associés (counted by head) when the statuts are silent. When the
 * statuts set a rule, `adopted` is null: that rule decides.
 */
export function civilCompanyDecision(input: CivilCompanyDecisionInput): Dated<{ unanimityRequired: boolean; adopted: boolean | null }> {
  const asOf = day(input.asOf)
  const { texte } = CivilUnanimity.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CivilUnanimity.decisionCollective({
    dateAppreciationIn: asOf,
    statutsFixentUneRegleIn: input.statutesSetRule,
    associesIn: whole(input.totalAssociates, 'totalAssociates'),
    associesPourIn: whole(input.associatesFor, 'associatesFor'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CIVIL_UNANIMITY_SOURCES[texte.tag],
    unanimityRequired: r.unanimiteRequise,
    adopted: r.unanimiteRequise ? r.unanimiteAtteinte : null,
  }
}

/**
 * Whether the associés of a société civile may decide by written
 * consultation: only when the statuts provide it. `electronicInTheText`:
 * the text itself names the electronic form (from 14 September 2024).
 */
export function civilCompanyWrittenConsultation(input: { asOf: string; statutesProvideIt: boolean }): Dated<{ allowed: boolean; electronicInTheText: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = CivilForm.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = CivilForm.consultationEcrite({ dateAppreciationIn: asOf, statutsLaPrevoientIn: input.statutesProvideIt })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: CIVIL_FORM_SOURCES[texte.tag], allowed: r.permise, electronicInTheText: r.voieElectroniquePrevueParLeTexte }
}

// Convening the meeting: SARL (C. com. R223-20, R223-18), SA (R225-69, R225-101), société civile (décret 78-704, art. 40 and 41)

export type ConveningForm = 'sarl' | 'sa' | 'civile'

export interface ConveningInput {
  form: ConveningForm
  /** Day of the meeting. */
  meetingDate: string
  /** SA: second (or later) call; default false. */
  secondCall?: boolean
  /** SA: meeting called during a takeover bid (C. com. L233-32); default false. */
  takeoverBid?: boolean
  /** SARL: meeting called, on the death of the sole gérant, by the auditor or an associé (L223-27); default false. */
  deathOfSoleManager?: boolean
}

export interface Convening {
  /** Minimum days between the call and the meeting. */
  minDays: number
  /** Last day the call may be sent (meeting day minus minDays, calendar days). */
  lastDayToConvene: string
}

/**
 * Minimum delay between the call and the meeting: SARL 15 days, 8 on the
 * death of the sole gérant (R223-20); SA 15 days on first call, 10 on a
 * later call (6 before 26 June 2010), 6 and 4 during a takeover bid
 * (R225-69); société civile 15 days (décret 78-704, art. 40).
 */
export function conveningDelay(input: ConveningInput): Dated<Convening> {
  const d = day(input.meetingDate)
  const done = (version: string, source: LawSource, minDays: bigint, last: R.CDate): Dated<Convening> =>
    ({ applicable: true, asOf: input.meetingDate, version, sources: [source], minDays: Number(minDays), lastDayToConvene: iso(last) })
  if (input.form === 'sarl') {
    const r = SarlCall.convocation({ dateAppreciationIn: d, decesDuGerantUniqueIn: input.deathOfSoleManager ?? false })
    if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
    const t = SarlCall.texteApplicable({ dateAppreciationIn: d }).texte.tag
    const id = { Ccomr22320_2007_03_27: 'LEGIARTI000006260411', Ccomr22320_2015_06_01: 'LEGIARTI000030615063', Ccomr22320_2018_04_01: 'LEGIARTI000036665390', AucunTexte: '' }[t]
    return done(t, art('C. com., art. R223-20', id), r.delaiJours, r.dernierJourDEnvoi)
  }
  if (input.form === 'sa') {
    const r = SaCall.convocation({ dateAppreciationIn: d, convocationSuivanteIn: input.secondCall ?? false, offrePubliqueIn: input.takeoverBid ?? false })
    if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
    const t = SaCall.texteApplicable({ dateAppreciationIn: d }).texte.tag
    return done(t, art('C. com., art. R225-69', t === 'Ccomr22569_2007_03_27' ? 'LEGIARTI000006261106' : 'LEGIARTI000022391100'), r.delaiJours, r.dernierJourDeConvocation)
  }
  const r = CivilCall.convocation({ dateAppreciationIn: d })
  if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
  return done('Decret7870440_1978_07_07', art('Décret n° 78-704 du 3 juillet 1978, art. 40', 'LEGIARTI000006569398'), r.delaiJours, r.dernierJourDEnvoi)
}

/**
 * How the associés of a société civile (SCI) are called (décret 78-704, art.
 * 40): by registered letter at least fifteen days before the meeting, the
 * letter stating the agenda so that it reads without other documents, the
 * resolutions and documents kept at the head office from the call. The last
 * day of the call is conveningDelay with form 'civile'.
 */
export function civilCompanyConveningRules(input: { meetingDate: string }): Dated<{ minDays: number; registeredLetter: boolean; agendaInCall: boolean; documentsAtHeadOffice: boolean }> {
  const r = CivilCall.convocation({ dateAppreciationIn: day(input.meetingDate) })
  if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
  return { applicable: true, asOf: input.meetingDate, version: 'Decret7870440_1978_07_07', sources: [art('Décret n° 78-704 du 3 juillet 1978, art. 40', 'LEGIARTI000006569398')], minDays: Number(r.delaiJours), registeredLetter: r.lettreRecommandee, agendaInCall: r.ordreDuJour, documentsAtHeadOffice: r.documentsAuSiege }
}

/**
 * SARL annual meeting (C. com. R223-18): the accounts, management report,
 * resolutions and reports are sent 15 days before; the inventory is kept at
 * the head office during those 15 days, without copy; from 2025 the
 * sustainability certification report is sent too when there is one.
 */
export function sarlMeetingDocuments(input: { meetingDate: string; sustainabilityReport?: boolean }): Dated<{ lastDayToSend: string; inventoryAtHeadOfficeFrom: string; inventoryCopyAllowed: boolean; sendSustainabilityReport: boolean }> {
  const d = day(input.meetingDate)
  const r = SarlDocs.documents({ dateAppreciationIn: d, rapportDurabiliteIn: input.sustainabilityReport ?? false })
  if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
  const t = SarlDocs.texteApplicable({ dateAppreciationIn: d }).texte.tag
  return { applicable: true, asOf: input.meetingDate, version: t, sources: [art('C. com., art. R223-18', t === 'Ccomr22318_2025_01_01' ? 'LEGIARTI000048877368' : 'LEGIARTI000006260409')], lastDayToSend: iso(r.dernierJourDEnvoi), inventoryAtHeadOfficeFrom: iso(r.inventaireAuSiegeDes), inventoryCopyAllowed: r.copieDeLInventaire, sendSustainabilityReport: r.rapportDurabiliteAEnvoyer }
}

/**
 * Société civile meeting on the gérants' account (décret 78-704, art. 41):
 * the overall report of C. civ. 1856, the reports, resolutions and documents
 * are sent to each associé by ordinary letter 15 days before.
 */
export function civilCompanyAccountsDocuments(input: { meetingDate: string; managersAccount: boolean }): Dated<{ sendReport: boolean; lastDayToSend: string }> {
  const r = CivilAccounts.documents({ dateAppreciationIn: day(input.meetingDate), redditionDeCompteIn: input.managersAccount })
  if (!r.applicable) return { applicable: false, asOf: input.meetingDate }
  return { applicable: true, asOf: input.meetingDate, version: 'Decret7870441_1978_07_07', sources: [art('Décret n° 78-704 du 3 juillet 1978, art. 41', 'LEGIARTI000006569408')], sendReport: r.rapportDEnsembleAEnvoyer, lastDayToSend: iso(r.dernierJourDEnvoi) }
}

/**
 * SA meeting tellers (C. com. R225-101): the two members with the most votes
 * who accept. Members are given in attendance-sheet order; equal votes are
 * settled by that order (the text is silent). Returns their indexes.
 */
export function saMeetingTellers(input: { asOf: string; members: { votes: number; accepts: boolean }[] }): Dated<{ tellers: number[] }> {
  const r = SaTellers.scrutateurs({ dateAppreciationIn: day(input.asOf), membresIn: input.members.map((m, i) => ({ rang: BigInt(i), voix: whole(m.votes, `members[${i}].votes`), accepte: m.accepts })) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Ccomr225101_2007_03_27', sources: [art('C. com., art. R225-101', 'LEGIARTI000006261146')], tellers: r.scrutateurs.map(Number) }
}

/**
 * Société civile: the gérants account for their management at least once a
 * year, with a written overall report (C. civ. 1856). Reading: within twelve
 * months of the previous account.
 */
export function civilCompanyManagementReport(input: { asOf: string; lastAccount: string }): Dated<{ writtenReportRequired: boolean; nextAtTheLatest: string; due: boolean }> {
  const r = CivilReport.redditionDeCompte({ dateAppreciationIn: day(input.asOf), derniereRedditionIn: day(input.lastAccount) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Civil1856_1978_07_01', sources: [art('C. civ., art. 1856', 'LEGIARTI000006444320')], writtenReportRequired: r.rapportEcritRequis, nextAtTheLatest: iso(r.prochaineAuPlusTard), due: r.redditionDue }
}

// Associé unique (C. com. L223-1, L227-1)

/**
 * Whether a SARL or an SAS has a single associé, the "associé unique" who
 * exercises the powers of the meeting of associés (SARL, C. com. L223-1,
 * second paragraph) or of the associés when the chapter provides a
 * collective decision (SAS, L227-1), from 2009-01-01: EURL and SASU. The
 * SEL (loi n° 90-1258) are not read here.
 */
export function soleAssociate(input: { asOf: string; form: 'SARL' | 'SAS'; associates: number }): Dated<{ soleAssociate: boolean; exercisesCollectivePowers: boolean }> {
  if (!Number.isSafeInteger(input.associates) || input.associates < 0) throw new RangeError(`associates must be a whole number, got ${input.associates}`)
  const asOf = day(input.asOf)
  const sarl = input.form === 'SARL'
  const args = { dateAppreciationIn: asOf, nombreDAssociesIn: BigInt(input.associates) }
  const r = sarl ? L2231.associeUnique(args) : L2271Sole.associeUnique(args)
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const texte = sarl ? L2231.texteApplicable({ dateAppreciationIn: asOf }).texte.tag : L2271Sole.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const SAS_IDS: Record<string, string> = {
    Ccoml2271_2009_01_01: 'LEGIARTI000019291777', Ccoml2271_2015_01_01: 'LEGIARTI000030053998', Ccoml2271_2016_12_11: 'LEGIARTI000033613539',
    Ccoml2271_2019_05_24: 'LEGIARTI000038612784', Ccoml2271_2019_07_21: 'LEGIARTI000038799575', Ccoml2271_2023_05_26: 'LEGIARTI000047591332', Ccoml2271_2025_01_01: 'LEGIARTI000048535177',
  }
  const sources = sarl ? [art('Code de commerce, art. L223-1', 'LEGIARTI000019291708')] : [art('Code de commerce, art. L227-1', SAS_IDS[texte] ?? 'LEGIARTI000048535177')]
  return { applicable: true, asOf: input.asOf, version: texte, sources, soleAssociate: r.associeUnique, exercisesCollectivePowers: r.pouvoirsExercesParLAssocieUnique }
}

// Minutes, registers and attendance sheet of the approval (C. com. R221-3, R223-24, R223-26, R225-95, R225-106)

export interface ApprovalRecords {
  /** Where the decision is recorded: the special register of the minutes (SARL, SA) or the register of the associé unique (EURL). */
  register: 'minutes' | 'soleAssociate'
  /** The register is numbered and initialled (coté et paraphé): R221-3 al. 1 (SARL), R223-26 al. 1 (EURL); null for the SA, whose R225-22 is not held. */
  numberedAndInitialled: boolean | null
  /** Numbered loose leaves allowed instead of a bound register (R221-3 al. 2); null for the EURL and the SA. */
  looseLeavesAllowed: boolean | null
  /** The register may be kept in electronic form with an advanced electronic signature and time-stamping (R221-3 al. 3, R223-26 al. 3); null for the SA. */
  electronicAllowed: boolean | null
  /** Who signs: the gérants (R223-24 al. 3), the members of the bureau (R225-106 al. 1), the associé unique (R223-26). */
  signedBy: 'managers' | 'bureau' | 'soleAssociate'
  /** Written consultation of a SARL: each associé's answer is annexed to the minutes (R223-24 al. 2). */
  writtenAnswersAnnexed: boolean
  /** Agreements of L223-19 entered in the register of the associé unique (R223-26 al. 2). */
  agreementsInRegister: boolean
  /** Attendance sheet of an assembly of shareholders (R225-95): required for the SA, none otherwise. */
  attendanceSheet: boolean
  /** The shareholders present sign the sheet, unless the assembly is held only remotely (R225-95, last alinéa). */
  attendanceSignatures: boolean
}

/**
 * How the decision approving the accounts is recorded, by form: SARL, the
 * minutes signed by the gérants on the special register of R221-3 (R223-24),
 * the answers annexed after a written consultation; EURL, the register of the
 * associé unique (R223-26); SA, the minutes signed by the bureau on a special
 * register (R225-106) and an attendance sheet certified by the bureau
 * (R225-95). Versions held from 2020-01-01 (R221-3, R223-26), 2009-02-28
 * (R223-24), 2019-11-04 (R225-106), 2018-03-03 (R225-95): before, `applicable`
 * is false.
 */
export function approvalRecords(input: { asOf: string; form: 'SARL' | 'EURL' | 'SA'; writtenConsultation?: boolean; remoteOnly?: boolean }): Dated<ApprovalRecords> {
  const asOf = day(input.asOf)
  const no = { applicable: false as const, asOf: input.asOf }
  if (input.form === 'SARL') {
    const t = SarlMinutes.texteApplicable({ dateAppreciationIn: asOf }).texte
    const reg = SncRegister.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (t.tag === 'AucunTexte' || reg.tag === 'AucunTexte') return no
    const pv = SarlMinutes.procesVerbal({ dateAppreciationIn: asOf, consultationEcriteIn: input.writtenConsultation ?? false })
    const r = SncRegister.registre({ dateAppreciationIn: asOf })
    return {
      applicable: true, asOf: input.asOf, version: t.tag,
      sources: [art('Code de commerce, art. R223-24', 'LEGIARTI000020316738'), art('Code de commerce, art. R221-3', 'LEGIARTI000039412365')],
      register: 'minutes', numberedAndInitialled: pv.registreDeLArticleR221_3 && r.registreSpecialCoteEtParaphe,
      looseLeavesAllowed: r.feuillesMobilesPermises, electronicAllowed: r.formeElectroniquePermise, signedBy: 'managers',
      writtenAnswersAnnexed: pv.reponsesAnnexees, agreementsInRegister: false, attendanceSheet: false, attendanceSignatures: false,
    }
  }
  if (input.form === 'EURL') {
    const t = EurlRegister.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (t.tag === 'AucunTexte') return no
    const r = EurlRegister.registre({ dateAppreciationIn: asOf })
    return {
      applicable: true, asOf: input.asOf, version: t.tag, sources: [art('Code de commerce, art. R223-26', 'LEGIARTI000039412425')],
      register: 'soleAssociate', numberedAndInitialled: r.coteEtParaphe, looseLeavesAllowed: null, electronicAllowed: r.formeElectroniquePermise,
      signedBy: 'soleAssociate', writtenAnswersAnnexed: false, agreementsInRegister: r.conventionsPortees, attendanceSheet: false, attendanceSignatures: false,
    }
  }
  const t = SaMinutes.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sheet = SaAttendance.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t.tag === 'AucunTexte' || sheet.tag === 'AucunTexte') return no
  const pv = SaMinutes.procesVerbal({ dateAppreciationIn: asOf })
  const f = SaAttendance.feuilleDePresence({ dateAppreciationIn: asOf, exclusivementADistanceIn: input.remoteOnly ?? false })
  return {
    applicable: true, asOf: input.asOf, version: t.tag,
    sources: [art('Code de commerce, art. R225-106', 'LEGIARTI000039371637'), art('Code de commerce, art. R225-95', 'LEGIARTI000036665438')],
    register: 'minutes', numberedAndInitialled: null, looseLeavesAllowed: null, electronicAllowed: null,
    signedBy: pv.signeParLeBureau ? 'bureau' : 'managers', writtenAnswersAnnexed: false, agreementsInRegister: false,
    attendanceSheet: f.feuilleRequise, attendanceSignatures: f.emargementRequis,
  }
}
