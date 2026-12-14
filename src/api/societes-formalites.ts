/**
 * Changes of a company and its business papers: the delays of the
 * inscription modificative and of the filing of the acts (C. com. R123-66,
 * R123-105), the transfer of the seat to another greffe (R123-72), the
 * legal notice of a change (R210-9, R210-3), the rules of the SA that reach
 * an SAS (L227-1: L225-36 does not, L225-3, L225-131, L225-144 and L225-205
 * do), the paying up of cash shares (L225-3, L225-144), the cash increase
 * of a capital not fully paid up (L225-131), the creditors' opposition to
 * a capital reduction (L225-205, R225-152), and the mentions of the
 * business papers and of the website (R123-237, R123-238).
 *
 * Days as yyyy-mm-dd, money in integer cents. The delays are kept as the
 * texts write them: none is postponed to the next working day.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import * as R12366 from '../generated/Ccom_r123_66.js'
import * as R123105 from '../generated/Ccom_r123_105.js'
import * as R12372 from '../generated/Ccom_r123_72.js'
import * as R2109 from '../generated/Ccom_r210_9.js'
import * as L2253 from '../generated/Ccom_l225_3.js'
import * as L225131 from '../generated/Ccom_l225_131.js'
import * as L225144 from '../generated/Ccom_l225_144.js'
import * as L225205 from '../generated/Ccom_l225_205.js'
import * as R225152 from '../generated/Ccom_r225_152.js'
import * as R123237 from '../generated/Ccom_r123_237.js'
import * as R123238 from '../generated/Ccom_r123_238.js'
import * as L2271 from '../generated/Ccom_l227_1.js'
import * as Lcen11 from '../generated/Loi_2004_575_1_1.js'

const unit: R.Unit = null

/** Legifrance id of each version, by the date that ends its Texte constructor. */
const VERSIONS = {
  r123_66: { label: 'C. com., art. R123-66', ids: { '2023_01_01': 'LEGIARTI000043292382' } },
  r123_105: { label: 'C. com., art. R123-105', ids: { '2012_09_01': 'LEGIARTI000026251163' } },
  r123_72: { label: 'C. com., art. R123-72', ids: { '2023_01_01': 'LEGIARTI000043292292' } },
  r210_9: { label: 'C. com., art. R210-9', ids: { '2007_05_10': 'LEGIARTI000006260074' } },
  l225_3: { label: 'C. com., art. L225-3', ids: { '2000_09_21': 'LEGIARTI000006223427' } },
  l225_131: { label: 'C. com., art. L225-131', ids: { '2019_10_23': 'LEGIARTI000039260253' } },
  l225_144: { label: 'C. com., art. L225-144', ids: { '2000_09_21': 'LEGIARTI000006225207' } },
  l225_205: { label: 'C. com., art. L225-205', ids: { '2004_06_26': 'LEGIARTI000006225909' } },
  r225_152: { label: 'C. com., art. R225-152', ids: { '2007_03_27': 'LEGIARTI000006261604' } },
  r123_237: { label: 'C. com., art. R123-237', ids: { '2022_05_15': 'LEGIARTI000045710304' } },
  r123_238: { label: 'C. com., art. R123-238', ids: { '2007_03_27': 'LEGIARTI000006259054' } },
  lcen_1_1: { label: 'Loi n° 2004-575 du 21 juin 2004 (LCEN), art. 1-1', ids: { '2024_05_23': 'LEGIARTI000049568614' } },
  l227_1: {
    label: 'C. com., art. L227-1, al. 3',
    ids: {
      '2009_01_01': 'LEGIARTI000019291777',
      '2015_01_01': 'LEGIARTI000030053998',
      '2016_12_11': 'LEGIARTI000033613539',
      '2019_05_24': 'LEGIARTI000038612784',
      '2019_07_21': 'LEGIARTI000038799575',
      '2023_05_26': 'LEGIARTI000047591332',
      '2025_01_01': 'LEGIARTI000048535177',
    },
  },
} as const

type Article = keyof typeof VERSIONS

/** The source of the version `tag` (a Texte constructor) of an article; null for AucunTexte. */
function source(article: Article, tag: string): LawSource | null {
  if (tag === 'AucunTexte') return null
  const v = VERSIONS[article]
  const id = (v.ids as Record<string, string>)[tag.slice(-10)]
  if (id === undefined) throw new Error(`No LEGIARTI id for ${article} ${tag}`)
  return art(v.label, id)
}

const R210_3 = art('C. com., art. R210-3, al. 1', 'LEGIARTI000041564093')

const sources = (...s: (LawSource | null)[]): LawSource[] => s.filter((x): x is LawSource => x !== null)

/**
 * The source of L227-1 when the rule of the SA `disposition` reaches an SAS
 * on `asOf` (L227-1, al. 3), null when it does not or when L227-1 has no
 * version then (before 2009).
 */
function reachesSas(asOf: R.CDate, disposition: L2271.RegleSocieteAnonyme): LawSource | null {
  const src = source('l227_1', L2271.texteApplicable({ dateAppreciationIn: asOf }).texte.tag)
  if (src === null) return null
  return L2271.regleDesSocietesAnonymes({ dateAppreciationIn: asOf, dispositionIn: disposition }).applicable ? src : null
}

// --- Delays of a change (R123-66, R123-105) ----------------------------------

export interface ChangeFilingDeadline {
  /** Last day to ask the guichet unique for the inscription modificative (R123-66: "dans le mois de tout fait ou acte"). */
  registrationDueDate: string
  /** Last day to file the act with the registry (R123-105, al. 1: "dans le délai d'un mois à compter de leur date"). */
  filingDueDate: string
  /** The earlier of the two. */
  dueDate: string
  /** The filing follows the publication of the legal notice of R210-9, when one is due. */
  afterLegalNotice: boolean
  /** An updated copy of the statuts, certified by the legal representative, is attached (R123-105, al. 2). */
  updatedStatutesAttached: boolean
}

/**
 * Last day to register and file a change decided on `decidedOn` (C. com.
 * R123-66 and R123-105): one month, day for day, a missing day giving the
 * month end (31 January: 28 or 29 February), not postponed. `amendsStatutes`
 * says whether the decision changes the statuts (default true): the
 * updated statuts are attached then. Replaces Kledg's provisional
 * changeFilingDeadline (lib/company-changes/law-missing.ts).
 */
export function changeFilingDeadline(input: { decidedOn: string; amendsStatutes?: boolean }): Dated<ChangeFilingDeadline> {
  const asOf = day(input.decidedOn)
  const reg = R12366.inscriptionModificative({ dateAppreciationIn: asOf })
  const fil = R123105.depotDesActesModificatifs({ dateAppreciationIn: asOf, modifieLesStatutsIn: input.amendsStatutes ?? true })
  if (!reg.applicable || !fil.applicable) return { applicable: false, asOf: input.decidedOn }
  const regTag = R12366.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const filTag = R123105.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const registrationDueDate = iso(reg.dateLimite)
  const filingDueDate = iso(fil.dateLimite)
  return {
    applicable: true,
    asOf: input.decidedOn,
    version: regTag,
    sources: sources(source('r123_66', regTag), source('r123_105', filTag)),
    registrationDueDate,
    filingDueDate,
    dueDate: registrationDueDate < filingDueDate ? registrationDueDate : filingDueDate,
    afterLegalNotice: fil.apresPublicationDeLAvis,
    updatedStatutesAttached: fil.statutsMisAJourJoints,
  }
}

// --- Legal notice of a change (R210-9, R210-3) -------------------------------

/** The indications of the notice, 1° to 6° of R210-9, in the order of the text. */
export type ChangeNoticeIndication = 'name' | 'legalForm' | 'capital' | 'seat' | 'registration' | 'changes'

const NOTICE_INDICATIONS: Record<R2109.Indication['tag'], { id: ChangeNoticeIndication; label: string }> = {
  Denomination: { id: 'name', label: 'La raison sociale ou la dénomination sociale suivie, le cas échéant, de son sigle' },
  Forme: { id: 'legalForm', label: 'La forme de la société' },
  MontantDuCapital: { id: 'capital', label: 'Le montant du capital social' },
  AdresseDuSiege: { id: 'seat', label: "L'adresse du siège social" },
  ImmatriculationEtNumeroUnique: {
    id: 'registration',
    label: "Les mentions prévues aux 1° et 2° de l'article R. 123-237 et le numéro unique d'identification de la société à l'Institut national de la statistique et des études économiques",
  },
  Modifications: { id: 'changes', label: "L'indication des modifications intervenues, reproduisant l'ancienne mention à côté de la nouvelle" },
}

export interface ChangeNoticeContents {
  /** A mention of the notice of incorporation lapsed: the change is published (R210-9, al. 1). */
  required: boolean
  /** Published in a medium authorised for legal notices in the department of the seat (R210-3, al. 1), the seat after the change. */
  seatDepartment: boolean
  /** No text of the code asks for a notice in the department of the former seat. */
  formerSeatDepartment: false
  signedBy: 'notary' | 'legal-representatives'
  indications: Array<{ id: ChangeNoticeIndication; label: string }>
}

/**
 * The legal notice of a change decided on `asOf` (C. com. R210-9): whether
 * it is due (`lapsedMention`, default true: the change makes a mention of
 * the notice of incorporation lapse), where (R210-3), who signs it (the
 * notary when the act is notarial, else the legal representatives) and its
 * indications. Replaces Kledg's changeNoticeContents
 * (lib/company-changes/law-missing.ts); its `formerDepartmentToo: true`
 * has no text.
 */
export function changeNoticeContents(input: { asOf: string; lapsedMention?: boolean; notarialDeed?: boolean }): Dated<ChangeNoticeContents> {
  const asOf = day(input.asOf)
  const r = R2109.avisDeModification({ dateAppreciationIn: asOf, mentionCaduqueIn: input.lapsedMention ?? true, acteNotarieIn: input.notarialDeed ?? false })
  const tag = R2109.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('r210_9', tag), R210_3),
    required: r.publicationExigee,
    seatDepartment: r.publieDansLeDepartementDuSiege,
    formerSeatDepartment: false,
    signedBy: r.signataire.tag === 'Notaire' ? 'notary' : 'legal-representatives',
    indications: r.indications.map((i) => NOTICE_INDICATIONS[i.tag]),
  }
}

// --- Seat transfer (L225-36 by L227-1, R123-72) ------------------------------

export interface SeatTransferByPresident {
  /** L225-36 (transfer by the board, ratified by the next ordinary meeting) applies to the company: false for an SAS, excluded by L227-1, al. 3. */
  boardRuleApplies: boolean
  /** The law requires a ratification: only through L225-36, so never for an SAS. Who decides and any ratification come from the statuts (L227-9, al. 1). */
  ratificationRequiredByLaw: boolean
}

/**
 * Whether the rule of the SA on the transfer of the seat in France (C. com.
 * L225-36, al. 1) reaches an SAS: no, L227-1, al. 3 excludes the articles
 * L225-17 to L225-102 (L225-102-2 in former versions) in every version from
 * 2009. The président may transfer the seat only if the statuts give the
 * power, and the ratification is the statuts' too. Replaces Kledg's
 * seatTransferByPresident (lib/company-changes/law-missing.ts), whose
 * `ratificationRequired: true` has no text for an SAS.
 */
export function seatTransferByPresident(input: { asOf: string }): Dated<SeatTransferByPresident> {
  const asOf = day(input.asOf)
  const tag = L2271.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const src = source('l227_1', tag)
  if (src === null) return { applicable: false, asOf: input.asOf }
  const applies = L2271.regleDesSocietesAnonymes({ dateAppreciationIn: asOf, dispositionIn: L2271.RegleSocieteAnonyme.ArticleL225_36(unit) }).applicable
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: [src, art('C. com., art. L225-36', 'LEGIARTI000049720640')],
    boardRuleApplies: applies,
    ratificationRequiredByLaw: applies,
  }
}

export interface SeatTransferRegistration {
  /** A new registration in the area of the new greffe (R123-72, 1°). */
  newRegistration: boolean
  /** The transformation of a registration already held there (R123-72, 2°). */
  registrationTransformation: boolean
  /** Last day of the request: one month after the transfer (R123-72; R123-66 within the same greffe). */
  dueDate: string
}

/**
 * What to ask the guichet unique after a transfer of the seat on
 * `transferredOn`, and by when (C. com. R123-72): to the area of another
 * tribunal (`otherGreffe`), a new registration, or the transformation of
 * the registration already held there (`alreadyRegisteredThere`), within a
 * month; within the same area, an inscription modificative within the
 * month (R123-66). Replaces Kledg's seatTransferRegistration
 * (lib/company-changes/law-missing.ts).
 */
export function seatTransferRegistration(input: { transferredOn: string; otherGreffe: boolean; alreadyRegisteredThere?: boolean }): Dated<SeatTransferRegistration> {
  const asOf = day(input.transferredOn)
  if (!input.otherGreffe) {
    const r = R12366.inscriptionModificative({ dateAppreciationIn: asOf })
    const tag = R12366.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
    if (!r.applicable) return { applicable: false, asOf: input.transferredOn }
    return { applicable: true, asOf: input.transferredOn, version: tag, sources: sources(source('r123_66', tag)), newRegistration: false, registrationTransformation: false, dueDate: iso(r.dateLimite) }
  }
  const r = R12372.transfertDansUnAutreRessort({ dateAppreciationIn: asOf, dejaImmatriculeeDansLeRessortIn: input.alreadyRegisteredThere ?? false })
  const tag = R12372.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.transferredOn }
  return {
    applicable: true,
    asOf: input.transferredOn,
    version: tag,
    sources: sources(source('r123_72', tag)),
    newRegistration: r.nouvelleImmatriculation,
    registrationTransformation: r.transformationDeLImmatriculation,
    dueDate: iso(r.dateLimite),
  }
}

// --- Paying up of cash shares (L225-3, L225-144, L227-1) ---------------------

/** Forms whose cash shares these rules govern: an SAS (SASU included) through L227-1, al. 3, or an SA. */
export type ShareCompanyForm = 'SA' | 'SAS' | 'SASU'

export interface CashSharesPayUp {
  /** Minimum part of the nominal paid at the subscription: 1/2 at the incorporation, 1/4 at an increase. */
  minimumNumerator: number
  minimumDenominator: number
  /** The whole issue premium is paid at the subscription (increase only). */
  premiumInFull: boolean
  /** Minimum paid at the subscription for `nominalCents` (and `premiumCents`), rounded up to the cent ("au moins"). */
  minimumCents: number
  /** Last day to pay the rest: five years after the registration (incorporation) or after the increase became definitive. */
  deadline: string
  years: 5
  /** Who calls the rest: the board of an SA, the président of an SAS (L227-1, al. 3: the board's powers are the président's or of the dirigeants the statuts name). */
  calledBy: 'board' | 'president'
}

/**
 * Paying up of shares subscribed in cash on `subscribedOn` (C. com. L225-3
 * at the incorporation, L225-144 at a capital increase; for an SAS by L227-1,
 * al. 3, which excludes neither). `startsOn` is the day of the registration
 * of the company (incorporation) or the day the increase became definitive
 * (increase). Replaces Kledg's cashSharesPayUp
 * (lib/company-changes/law-missing.ts).
 */
export function cashSharesPayUp(input: {
  origin: 'incorporation' | 'increase'
  form: ShareCompanyForm
  subscribedOn: string
  startsOn: string
  nominalCents: number
  premiumCents?: number
}): Dated<CashSharesPayUp> {
  const asOf = day(input.subscribedOn)
  const none = { applicable: false as const, asOf: input.subscribedOn }
  const sas = input.form !== 'SA'
  const extra: LawSource[] = []
  if (sas) {
    const disposition = input.origin === 'incorporation' ? L2271.RegleSocieteAnonyme.ArticleL225_3(unit) : L2271.RegleSocieteAnonyme.ArticleL225_144(unit)
    const src = reachesSas(asOf, disposition)
    if (src === null) return none
    extra.push(src)
  }
  const nominal = money(input.nominalCents, 'nominalCents')
  if (input.origin === 'incorporation') {
    const r = L2253.liberationALaConstitution({ dateAppreciationIn: asOf, dateDImmatriculationIn: day(input.startsOn), valeurNominaleSouscriteIn: nominal })
    const tag = L2253.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
    if (!r.applicable) return none
    return {
      applicable: true,
      asOf: input.subscribedOn,
      version: tag,
      sources: [...sources(source('l225_3', tag)), ...extra],
      minimumNumerator: 1,
      minimumDenominator: 2,
      premiumInFull: false,
      minimumCents: cents(r.liberationMinimale),
      deadline: iso(r.dateLimiteDuSurplus),
      years: 5,
      calledBy: sas ? 'president' : 'board',
    }
  }
  const r = L225144.liberationALAugmentation({
    dateAppreciationIn: asOf,
    dateAugmentationDefinitiveIn: day(input.startsOn),
    valeurNominaleSouscriteIn: nominal,
    primeDEmissionIn: money(input.premiumCents ?? 0, 'premiumCents'),
  })
  const tag = L225144.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return none
  return {
    applicable: true,
    asOf: input.subscribedOn,
    version: tag,
    sources: [...sources(source('l225_144', tag)), ...extra],
    minimumNumerator: 1,
    minimumDenominator: 4,
    premiumInFull: r.primeIntegralementLiberee,
    minimumCents: cents(r.liberationMinimale),
    deadline: iso(r.dateLimiteDuSurplus),
    years: 5,
    calledBy: sas ? 'president' : 'board',
  }
}

/**
 * Whether new shares to pay up in cash may be issued on `asOf`: only once
 * the capital is fully paid up (C. com. L225-131, al. 1; for an SAS by
 * L227-1, al. 3). Replaces Kledg's cashIncreaseAllowed
 * (lib/company-changes/law-missing.ts).
 */
export function cashIncreaseAllowed(input: { asOf: string; unpaidCapitalCents: number; form?: ShareCompanyForm }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const none = { applicable: false as const, asOf: input.asOf }
  const extra: LawSource[] = []
  if ((input.form ?? 'SAS') !== 'SA') {
    const src = reachesSas(asOf, L2271.RegleSocieteAnonyme.ArticleL225_131(unit))
    if (src === null) return none
    extra.push(src)
  }
  const r = L225131.emissionEnNumeraire({ dateAppreciationIn: asOf, capitalNonLibereIn: money(input.unpaidCapitalCents, 'unpaidCapitalCents') })
  const tag = L225131.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return none
  return { applicable: true, asOf: input.asOf, version: tag, sources: [...sources(source('l225_131', tag)), ...extra], allowed: r.emissionPermise }
}

// --- Capital reduction (L225-205, R225-152) ----------------------------------

export interface CapitalReductionOpposition {
  /** The creditors may oppose: a reduction not motivated by losses. */
  applies: boolean
  /** Days of the delay (R225-152): 20, or 0 when no opposition is open. */
  days: number
  /** Last day of the delay: 20 days after the filing, the filing day not counted. */
  lastDay: string
  /** First day the reduction may be carried out: the day after the last day of the delay (the filing day for losses). An opposition made waits for the first-instance judgment. */
  earliestRealisation: string
}

/**
 * The creditors' opposition to a capital reduction whose minutes were filed
 * with the greffe on `filedOn` (C. com. L225-205, R225-152; for an SAS by
 * L227-1, al. 3). Replaces Kledg's capitalReductionOpposition
 * (lib/company-changes/law-missing.ts), which gives the 20th day itself as
 * the earliest day: the operations "ne peuvent commencer pendant le délai".
 */
export function capitalReductionOpposition(input: { filedOn: string; reason: 'losses' | 'repayment'; form?: ShareCompanyForm }): Dated<CapitalReductionOpposition> {
  const asOf = day(input.filedOn)
  const none = { applicable: false as const, asOf: input.filedOn }
  const extra: LawSource[] = []
  if ((input.form ?? 'SAS') !== 'SA') {
    const src = reachesSas(asOf, L2271.RegleSocieteAnonyme.ArticleL225_205(unit))
    if (src === null) return none
    extra.push(src)
  }
  const r = L225205.opposition({ dateAppreciationIn: asOf, motiveeParDesPertesIn: input.reason === 'losses' })
  const tag = L225205.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return none
  const delay = R225152.delaiDOpposition({ dateAppreciationIn: asOf })
  const delayTag = R225152.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return {
    applicable: true,
    asOf: input.filedOn,
    version: tag,
    sources: [...sources(source('l225_205', tag), source('r225_152', delayTag)), ...extra],
    applies: r.oppositionOuverte,
    days: r.oppositionOuverte ? Number(delay.jours) : 0,
    lastDay: iso(r.dernierJourDOpposition),
    earliestRealisation: iso(r.operationsPossiblesACompterDu),
  }
}

// --- Business papers and website (R123-237, R123-238) ------------------------

/** The mentions of R123-237, 1° to 9°. */
export type BusinessPaperMention = 'siren' | 'rcs' | 'seat' | 'liquidation' | 'foreignCompany' | 'leaseManager' | 'supportContract' | 'eirl' | 'ei'

const PAPER_MENTIONS: Record<R123237.Mention['tag'], BusinessPaperMention> = {
  NumeroUniqueDIdentification: 'siren',
  RcsEtVilleDuGreffe: 'rcs',
  LieuDuSiegeSocial: 'seat',
  EnLiquidation: 'liquidation',
  SocieteEtrangere: 'foreignCompany',
  LocataireGerantOuGerantMandataire: 'leaseManager',
  ContratDAppuiAuProjetDEntreprise: 'supportContract',
  PatrimoineAffecte: 'eirl',
  EntrepreneurIndividuel: 'ei',
}

/** Legal forms of R123-238 (SASU: an SAS, L227-1; EURL: a SARL, L223-1). */
export type PapersLegalForm = 'SNC' | 'SCS' | 'SARL' | 'EURL' | 'SA' | 'SA-directoire' | 'SAS' | 'SASU' | 'SCA' | 'SE' | 'other'

/** The words and initials of R123-238, as the article writes them. */
const FORM_WORDS: Record<Exclude<PapersLegalForm, 'other'>, { words: string; initials: string }> = {
  SNC: { words: 'société en nom collectif', initials: 'SNC' },
  SCS: { words: 'société en commandite simple', initials: 'SCS' },
  SARL: { words: 'société à responsabilité limitée', initials: 'SARL' },
  EURL: { words: 'société à responsabilité limitée', initials: 'SARL' },
  SA: { words: 'société anonyme', initials: 'SA' },
  'SA-directoire': { words: 'société anonyme à directoire et conseil de surveillance', initials: 'SA' },
  SAS: { words: 'société par actions simplifiées', initials: 'SAS' },
  SASU: { words: 'société par actions simplifiées', initials: 'SAS' },
  SCA: { words: 'société en commandite par action', initials: 'SCA' },
  SE: { words: 'société européenne', initials: 'SE' },
}

function catalaForm(form: PapersLegalForm): R123238.FormeDeSociete {
  const F = R123238.FormeDeSociete
  switch (form) {
    case 'SNC':
      return F.SocieteEnNomCollectif(unit)
    case 'SCS':
      return F.SocieteEnCommanditeSimple(unit)
    case 'SARL':
    case 'EURL':
      return F.SocieteAResponsabiliteLimitee(unit)
    case 'SA':
      return F.SocieteAnonyme(unit)
    case 'SA-directoire':
      return F.SocieteAnonymeADirectoire(unit)
    case 'SAS':
    case 'SASU':
      return F.SocieteParActionsSimplifiee(unit)
    case 'SCA':
      return F.SocieteEnCommanditeParActions(unit)
    case 'SE':
      return F.SocieteEuropeenne(unit)
    case 'other':
      return F.AutreForme(unit)
  }
}

export interface BusinessPapersMentions {
  /** Mentions of invoices, order forms, price lists, advertising, letters and receipts (R123-237, 1° to 9°, those that apply). */
  documents: BusinessPaperMention[]
  /** Mentions of the website: "RCS" and the city, then 1°, 3°, 5°, 8° and 9° (R123-237, last but one paragraph). */
  website: BusinessPaperMention[]
  /** The word of R123-237, 2°, followed by the city of the greffe. */
  registryWord: 'RCS'
  /** Words or initials next to the name (R123-238, 1° to 4°, a); null for a form the article does not name. */
  legalForm: { words: string; initials: string } | null
  /** The share capital is stated (3°, 4°, b). */
  capitalRequired: boolean
  /** It may be rounded down to the euro (4°, b, sociétés par actions). */
  capitalRoundingDownAllowed: boolean
  /** The capital to state: `capitalCents` rounded down to the euro when allowed; null without a capital given or when not required. */
  capitalStatedCents: number | null
}

/**
 * The mentions of the business papers and of the website of a registered
 * company on `asOf` (C. com. R123-237 from 2022-05-15, R123-238). The 4° to
 * 9° of R123-237 are facts the caller gives (all false by default).
 * Replaces Kledg's legalFormMention, REGISTRY_MENTION and WEBSITE_MENTIONS
 * (lib/legal-mentions/law-missing.ts). Kledg's words "société par actions
 * simplifiée" differ from the article's "société par actions simplifiées".
 */
export function businessPapersMentions(input: {
  asOf: string
  form: PapersLegalForm
  capitalCents?: number
  inLiquidation?: boolean
  foreignSeat?: boolean
  leaseManager?: boolean
  supportContract?: boolean
  eirl?: boolean
  individualEntrepreneur?: boolean
}): Dated<BusinessPapersMentions> {
  const asOf = day(input.asOf)
  const m = R123237.mentions({
    dateAppreciationIn: asOf,
    enLiquidationIn: input.inLiquidation ?? false,
    societeCommercialeSiegeALEtrangerIn: input.foreignSeat ?? false,
    locataireGerantOuGerantMandataireIn: input.leaseManager ?? false,
    contratDAppuiIn: input.supportContract ?? false,
    patrimoineAffecteIn: input.eirl ?? false,
    entrepreneurIndividuelIn: input.individualEntrepreneur ?? false,
  })
  const f = R123238.mentionDeLaForme({ dateAppreciationIn: asOf, formeIn: catalaForm(input.form), capitalSocialIn: money(input.capitalCents ?? 0, 'capitalCents') })
  if (!m.applicable || !f.applicable) return { applicable: false, asOf: input.asOf }
  const tag237 = R123237.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const tag238 = R123238.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag237,
    sources: sources(source('r123_237', tag237), source('r123_238', tag238)),
    documents: m.documents.map((x) => PAPER_MENTIONS[x.tag]),
    website: m.siteInternet.map((x) => PAPER_MENTIONS[x.tag]),
    registryWord: 'RCS',
    legalForm: f.formeIndiquee && input.form !== 'other' ? FORM_WORDS[input.form] : null,
    capitalRequired: f.capitalEnonce,
    capitalRoundingDownAllowed: f.arrondiALEuroInferieurPermis,
    capitalStatedCents: f.capitalEnonce && input.capitalCents !== undefined ? cents(f.capitalArrondi) : null,
  }
}

// --- Publisher notice of a website (LCEN, art. 1-1) -------------------------

export type PublisherNoticeItem =
  | 'lastName'
  | 'firstNames'
  | 'home'
  | 'name'
  | 'seatAddress'
  | 'phone'
  | 'registrationNumber'
  | 'shareCapital'
  | 'publicationDirector'
  | 'editorInChief'
  | 'hostName'
  | 'hostAddress'
  | 'hostPhone'
  | 'storageProviderName'
  | 'storageProviderAddress'

const PUBLISHER_ITEMS: Record<Lcen11.Mention['tag'], PublisherNoticeItem> = {
  Nom: 'lastName',
  Prenoms: 'firstNames',
  Domicile: 'home',
  DenominationOuRaisonSociale: 'name',
  AdresseDuSiegeSocial: 'seatAddress',
  NumeroDeTelephone: 'phone',
  NumeroDInscription: 'registrationNumber',
  CapitalSocial: 'shareCapital',
  DirecteurDeLaPublication: 'publicationDirector',
  ResponsableDeLaRedaction: 'editorInChief',
  HebergeurNomOuDenomination: 'hostName',
  HebergeurAdresse: 'hostAddress',
  HebergeurTelephone: 'hostPhone',
  StockageNomOuDenomination: 'storageProviderName',
  StockageAdresse: 'storageProviderAddress',
}

/**
 * What the publisher of a website shows the public, in an open standard
 * (loi n° 2004-575, LCEN, art. 1-1, I, from 2024-05-23; before, art. 6, III,
 * not held): a legal person its name, the address of its seat, its phone
 * number and, when registered at the RCS or the RNE (crafts), its
 * registration number and share capital (2°); a natural person its names,
 * home and phone, with the registration number (1°); the director of the
 * publication and, if any, the editor in chief (3°); the name, address and
 * phone of the host (4°); if any, those who store data they process for the
 * site (5°). A non-professional publisher may keep only the host's name and
 * address (II). Replaces Kledg's WEBSITE_PUBLISHER_NOTICE
 * (lib/legal-mentions/law-missing.ts); the values (the director's name...)
 * are the company's.
 */
export function websitePublisherNotice(input: {
  asOf: string
  legalPerson: boolean
  registered: boolean
  editorInChief?: boolean
  thirdPartyStorage?: boolean
  nonProfessionalAnonymous?: boolean
}): Dated<{ openStandard: boolean; items: PublisherNoticeItem[] }> {
  const asOf = day(input.asOf)
  const r = Lcen11.mentionsDeLEditeur({
    dateAppreciationIn: asOf,
    personneMoraleIn: input.legalPerson,
    inscriptionAuRegistreIn: input.registered,
    responsableDeLaRedactionIn: input.editorInChief ?? false,
    stockageParDesTiersIn: input.thirdPartyStorage ?? false,
    anonymatNonProfessionnelIn: input.nonProfessionalAnonymous ?? false,
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const tag = Lcen11.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('lcen_1_1', tag)), openStandard: r.standardOuvert, items: r.mentions.map((m) => PUBLISHER_ITEMS[m.tag]) }
}
