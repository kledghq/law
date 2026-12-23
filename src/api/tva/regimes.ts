/** VAT regimes: turnover thresholds of the régime simplifié, refund of a VAT credit, amounts compared with the franchise ceilings. */

import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Cgi302 from '../../generated/Cgi_302_septies_a.js'
import * as L1621 from '../../generated/Cibs_l162_1.js'
import * as Bic302 from '../../generated/Cgi_302_septies_a_bis.js'
import * as L1624 from '../../generated/Cibs_l162_4.js'
import * as L1625 from '../../generated/Cibs_l162_5.js'
import * as L1626 from '../../generated/Cibs_l162_6.js'
import * as A1627 from '../../generated/Cibs_a162_7.js'
import * as Refund from '../../generated/Cgian2_242_0_c.js'
import * as Carry from '../../generated/Cgian2_242_0_e.js'
import * as Leasing from '../../generated/Cgian2_242_0_i.js'
import * as Reference from '../../generated/Cibs_l233_14.js'
import * as Exemption from '../../generated/Cibs_l233_21.js'

// Régime simplifié de déclaration: application and renunciation (CIBS art. L162-1)

const L162_1_IDS: Record<Exclude<L1621.Texte['tag'], 'AucunTexte'>, string> = {
  Cibsl1621_2022_01_01: 'LEGIARTI000044604097',
  Cibsl1621_2027_01_01: 'LEGIARTI000051193293',
}

/**
 * Whether the régime simplifié de déclaration applies for an exercice (CIBS
 * art. L162-1): by right when the conditions of its section 2 are met
 * (`conditionsMet`, see simplifiedVatRegimeThresholds), unless the company
 * renounced it, which the 2022 version allows (« Il peut y être renoncé »:
 * the réel normal on option; its decree is not held) and the 2027 version
 * no longer provides. `returnPerExercice`: the regime declares on one
 * common date the taxes that become due during an exercice (2022 version;
 * for VAT, the annual CA12 of CGI art. 287, 3, see simplifiedRegimeFiling).
 * `asOf` is the first day of the exercice. No rule before 2022.
 */
export function simplifiedRegimeOption(input: { asOf: string; conditionsMet: boolean; renounced?: boolean }): Dated<{ simplifiedRegime: boolean; renunciationPossible: boolean; returnPerExercice: boolean }> {
  const d = day(input.asOf)
  const { texte } = L1621.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L1621.regime({ dateAppreciationIn: d, conditionsRempliesIn: input.conditionsMet, renonciationIn: input.renounced ?? false })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CIBS, art. L162-1', L162_1_IDS[texte.tag])],
    simplifiedRegime: r.regimeSimplifie,
    renunciationPossible: r.renonciationPossible,
    returnPerExercice: r.declarationParExercice,
  }
}

// Régime simplifié of VAT: turnover thresholds (CGI art. 302 septies A until 2021; CIBS art. L162-4, L162-5 and A162-7 from 2022 to 2026)

/** Main activity: sale of goods, food to take away or eat on the spot, lodging; or any other activity. */
export type SimplifiedRegimeActivity = 'sales_lodging' | 'other'

export interface SimplifiedRegimeThresholds {
  /** Calendar year the thresholds are those of. */
  year: number
  /** Threshold of the regime: turnover of the previous calendar year (of the current year until 2014-12-31). */
  previousYearCents: number
  /** Upper threshold: turnover of the current calendar year. */
  currentYearCents: number
  /** The values come from the triennial indexation (CIBS art. A162-7), not from the article itself. */
  indexed: boolean
}

const CGI_302_IDS: Record<Exclude<Cgi302.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi302septiesa2011_06_12: 'LEGIARTI000024189090',
  Cgi302septiesa2014_05_30: 'LEGIARTI000029042581',
  Cgi302septiesa2015_01_01: 'LEGIARTI000028447677',
  Cgi302septiesa2017_05_05: 'LEGIARTI000034596854',
  Cgi302septiesa2020_07_25: 'LEGIARTI000042159557',
  Cgi302septiesa2022_01_01: 'LEGIARTI000044873380',
}
const L162_4_IDS: Record<Exclude<L1624.Texte['tag'], 'AucunTexte'>, string> = {
  Cibsl1624_2022_01_01: 'LEGIARTI000044604089',
  Cibsl1624_2024_01_01: 'LEGIARTI000048637562',
  Cibsl1624_2025_03_01: 'LEGIARTI000051216656',
}
const L162_5_IDS: Record<Exclude<L1625.Texte['tag'], 'AucunTexte'>, string> = {
  Cibsl1625_2022_01_01: 'LEGIARTI000044604087',
  Cibsl1625_2024_01_01: 'LEGIARTI000048637559',
  Cibsl1625_2025_03_01: 'LEGIARTI000051216648',
}
const A162_7_IDS: Record<Exclude<A1627.Texte['tag'], 'AucunTexte'>, string> = {
  Cibsa1627_2025_01_01: 'LEGIARTI000049803752',
  Cibsa1627_2026_01_29: 'LEGIARTI000053410100',
}

const yearOf = (asOf: string) => Number(asOf.slice(0, 4))

interface CibsConditions {
  version: string
  sources: LawSource[]
  year: number
  indexed: boolean
  previous: L1624.ConditionAnneePrecedente
  current: L1625.ConditionAnneeEnCours
}

/** The two conditions of CIBS L162-4 and L162-5 on `asOf` for the thresholds of `year`; null when no text applies or the indexed threshold of the year is not in the code on that day. */
function cibsConditions(asOf: string, year: number, activity: SimplifiedRegimeActivity, previousYearCents: number, currentYearCents: number): CibsConditions | null {
  const d = day(asOf)
  const t4 = L1624.texteApplicable({ dateAppreciationIn: d }).texte
  const t5 = L1625.texteApplicable({ dateAppreciationIn: d }).texte
  if (t4.tag === 'AucunTexte' || t5.tag === 'AucunTexte') return null
  const previous = L1624.conditionAnneePrecedente({
    dateAppreciationIn: d,
    anneeIn: count(year, 'year'),
    activiteIn: activity === 'sales_lodging' ? L1624.Activite.VenteRestaurationLogement(null) : L1624.Activite.Autres(null),
    montantOperationsAnneePrecedenteIn: money(previousYearCents, 'previousYearTurnoverCents'),
  })
  const current = L1625.conditionAnneeEnCours({
    dateAppreciationIn: d,
    anneeIn: count(year, 'year'),
    activiteIn: activity === 'sales_lodging' ? L1625.Activite.VenteRestaurationLogement(null) : L1625.Activite.Autres(null),
    montantOperationsAnneeEnCoursIn: money(currentYearCents, 'currentYearTurnoverCents'),
  })
  if (!previous.seuilConnu || !current.seuilConnu) return null
  const sources = [art('CIBS, art. L162-4', L162_4_IDS[t4.tag]), art('CIBS, art. L162-5', L162_5_IDS[t5.tag])]
  const indexed = year >= 2023
  if (indexed) {
    const t7 = A1627.texteApplicable({ dateAppreciationIn: d }).texte
    if (t7.tag !== 'AucunTexte') sources.push(art('CIBS, art. A162-7', A162_7_IDS[t7.tag]))
  }
  return { version: t4.tag, sources, year, indexed, previous, current }
}

/**
 * Turnover thresholds of the régime simplifié of VAT, as the text in force on `asOf` gives them.
 * Until 2021: CGI art. 302 septies A, I and II (the text of the day; `year` is not read).
 * From 2022 to 2026: CIBS art. L162-4 and L162-5 for the thresholds of `year` (default: the year of `asOf`);
 * the indexed values of 2023 to 2025 are in the code from 2025-01-01 only (art. A162-7) and those of 2026
 * from 2026-01-29: before, `applicable` is false. No threshold from 2027-01-01 (the articles are repealed).
 */
export function simplifiedVatRegimeThresholds(input: { asOf: string; year?: number; activity: SimplifiedRegimeActivity }): Dated<SimplifiedRegimeThresholds> {
  const d = day(input.asOf)
  const { texte } = Cgi302.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag !== 'AucunTexte') {
    const r = Cgi302.seuils({ dateAppreciationIn: d, activiteIn: input.activity === 'sales_lodging' ? Cgi302.Activite.VenteOuLogement(null) : Cgi302.Activite.Autres(null) })
    if (r.fixes) {
      return {
        applicable: true,
        asOf: input.asOf,
        version: texte.tag,
        sources: [art('CGI, art. 302 septies A, I et II', CGI_302_IDS[texte.tag])],
        year: yearOf(input.asOf),
        previousYearCents: cents(r.seuil),
        currentYearCents: cents(r.seuilMajore),
        indexed: false,
      }
    }
  }
  const c = cibsConditions(input.asOf, input.year ?? yearOf(input.asOf), input.activity, 0, 0)
  if (!c) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: c.version, sources: c.sources, year: c.year, previousYearCents: cents(c.previous.seuil), currentYearCents: cents(c.current.seuil), indexed: c.indexed }
}

export interface SimplifiedRegimeConditionsInput {
  asOf: string
  /** Calendar year whose thresholds apply; default: the year of `asOf`. */
  year?: number
  activity: SimplifiedRegimeActivity
  /** Operations of the previous calendar year, net of exceptional receipts and of the taxes of the regime (CIBS art. L162-6: simplifiedRegimeTurnoverBase). */
  previousYearTurnoverCents: number
  /** Operations since the start of the current calendar year, on the same base. */
  currentYearTurnoverCents: number
}

export interface SimplifiedRegimeConditions extends SimplifiedRegimeThresholds {
  /** CIBS art. L162-4: the previous year's operations do not exceed the threshold. */
  previousYearConditionMet: boolean
  /** CIBS art. L162-5: the operations since 1 January do not exceed the upper threshold. */
  currentYearConditionMet: boolean
}

/** The two turnover conditions of the régime simplifié de déclaration from 2022 to 2026 (CIBS art. L162-4 and L162-5). The day the regime ends when one fails is in art. D162-8, not written here. */
export function simplifiedVatRegimeConditions(input: SimplifiedRegimeConditionsInput): Dated<SimplifiedRegimeConditions> {
  const c = cibsConditions(input.asOf, input.year ?? yearOf(input.asOf), input.activity, input.previousYearTurnoverCents, input.currentYearTurnoverCents)
  if (!c) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: c.version,
    sources: c.sources,
    year: c.year,
    previousYearCents: cents(c.previous.seuil),
    currentYearCents: cents(c.current.seuil),
    indexed: c.indexed,
    previousYearConditionMet: c.previous.conditionRemplie,
    currentYearConditionMet: c.current.conditionRemplie,
  }
}

export interface SimplifiedRegimeCgiInput {
  asOf: string
  activity: SimplifiedRegimeActivity
  /** Turnovers excluding VAT, adjusted to a full year (prorata du temps d'exploitation). */
  turnoverTwoYearsBeforeCents: number
  previousYearTurnoverCents: number
  currentYearTurnoverCents: number
}

export interface SimplifiedRegimeCgi {
  thresholdCents: number
  upperThresholdCents: number
  /** I: under the threshold (turnover of the current year until 2014, of the previous year from 2015). */
  byRight: boolean
  /** II: kept for the first year of the excess (until 2014) or the first year after it (from 2015), unless the upper threshold is exceeded. */
  maintained: boolean
  /** The turnover of the current year exceeds the upper threshold of II, second alinéa. */
  aboveUpperThreshold: boolean
  /** byRight or maintained. */
  applies: boolean
}

/** Régime simplifié of VAT under CGI art. 302 septies A, I and II (texts of 2011 to 2021). Not applicable from 2022-01-01: the article refers to the CIBS (simplifiedVatRegimeConditions). */
export function simplifiedVatRegimeCgi(input: SimplifiedRegimeCgiInput): Dated<SimplifiedRegimeCgi> {
  const d = day(input.asOf)
  const { texte } = Cgi302.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte' || texte.tag === 'Cgi302septiesa2022_01_01') return { applicable: false, asOf: input.asOf }
  const r = Cgi302.regimeSimplifie({
    dateAppreciationIn: d,
    activiteIn: input.activity === 'sales_lodging' ? Cgi302.Activite.VenteOuLogement(null) : Cgi302.Activite.Autres(null),
    chiffreAffairesAvantDerniereAnneeIn: money(input.turnoverTwoYearsBeforeCents, 'turnoverTwoYearsBeforeCents'),
    chiffreAffairesAnneePrecedenteIn: money(input.previousYearTurnoverCents, 'previousYearTurnoverCents'),
    chiffreAffairesAnneeEnCoursIn: money(input.currentYearTurnoverCents, 'currentYearTurnoverCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 302 septies A, I et II', CGI_302_IDS[texte.tag])],
    thresholdCents: cents(r.seuil),
    upperThresholdCents: cents(r.seuilMajore),
    byRight: r.dePleinDroit,
    maintained: r.maintien,
    aboveUpperThreshold: r.depassementSeuilMajore,
    applies: r.applicable,
  }
}

const L162_6 = [art('CIBS, art. L162-6', 'LEGIARTI000044604085')]

/** Amount compared with the thresholds of the régime simplifié: operations less exceptional receipts and less the taxes of the regime due in the year (CIBS art. L162-6, first alinéa; 2022 to 2026). */
export function simplifiedRegimeTurnoverBase(input: { asOf: string; operationsCents: number; exceptionalReceiptsCents: number; taxesDueCents: number }): Dated<{ amountCents: number }> {
  const d = day(input.asOf)
  const { texte } = L1626.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L1626.montantRetenu({
    dateAppreciationIn: d,
    montantOperationsIn: money(input.operationsCents, 'operationsCents'),
    recettesExceptionnellesIn: money(input.exceptionalReceiptsCents, 'exceptionalReceiptsCents'),
    impositionsExigiblesIn: money(input.taxesDueCents, 'taxesDueCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L162_6, amountCents: cents(r.montant) }
}

/**
 * A threshold of the régime simplifié in a year the activity started or ceased: in proportion of the days of
 * activity in the calendar year, first and last day included, rounded to the nearest cent. From 2022 to 2026,
 * CIBS art. L162-6, second alinéa (thresholds of L162-4 and L162-5); from 2027, CGI art. 302 septies A bis,
 * III, c, second alinéa (« ajustés s'il y a lieu au prorata du temps d'exploitation au cours de l'année de
 * référence », counted in days as L162-6 did). Leave `start` or `end` out when the activity neither started nor
 * ceased in the year. The turnover itself is not brought to twelve months: the texts adjust the threshold.
 */
export function simplifiedRegimeProratedThreshold(input: { asOf: string; year: number; start?: string; end?: string; thresholdCents: number }): Dated<{ thresholdCents: number }> {
  const d = day(input.asOf)
  const y = String(count(input.year, 'year')).padStart(4, '0')
  const facts = {
    dateAppreciationIn: d,
    anneeIn: count(input.year, 'year'),
    debutExploitationIn: day(input.start ?? `${y}-01-01`),
    finExploitationIn: day(input.end ?? `${y}-12-31`),
    seuilIn: money(input.thresholdCents, 'thresholdCents'),
  }
  const { texte } = L1626.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag !== 'AucunTexte') {
    const r = L1626.seuilCorrige(facts)
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L162_6, thresholdCents: cents(r.seuilCorrige) }
  }
  const a = Bic302.seuilAjuste(facts)
  if (!a.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Cgi302septiesabis_2027_01_01', sources: [art('CGI, art. 302 septies A bis, III, c', 'LEGIARTI000051221167')], thresholdCents: cents(a.seuilAjuste) }
}

// Refund of a VAT credit (CGI ann. II art. 242-0 C, 242-0 E, 242-0 I)

/**
 * - annual: request filed in January for the credit of 31 December (I, 1);
 * - simplified: régime simplifié, with the annual return (I, 2);
 * - periodic: régime normal, on a monthly or quarterly return (II);
 * - instalments_fixed_assets: régime d'acomptes, VAT on fixed assets (III).
 */
export type VatRefundRequest = 'annual' | 'simplified' | 'periodic' | 'instalments_fixed_assets'

export interface VatRefundMinimumInput {
  asOf: string
  request: VatRefundRequest
  /** Member of a VAT group (CGI art. 1693 ter), for the requests of art. 1693 ter A, first alinéa: no minimum for I, 1 and II (II bis). */
  vatGroupMember?: boolean
  creditCents: number
}

const REFUND_IDS: Record<Exclude<Refund.Texte['tag'], 'AucunTexte'>, string> = {
  Cgian22420c2013_06_07: 'LEGIARTI000027518867',
  Cgian22420c2015_01_01: 'LEGIARTI000030066036',
}

/** Minimum amount of a VAT credit refund request, and whether the credit reaches it: 150 € a year, 760 € on a monthly or quarterly return (CGI ann. II art. 242-0 C). */
export function vatCreditRefundMinimum(input: VatRefundMinimumInput): Dated<{ minimumCents: number; admissible: boolean }> {
  const d = day(input.asOf)
  const { texte } = Refund.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const D = Refund.Demande
  const request = { annual: D.Annuelle, simplified: D.RegimeSimplifie, periodic: D.RegimeNormal, instalments_fixed_assets: D.AcomptesImmobilisations }[input.request]
  const r = Refund.montantMinimal({ dateAppreciationIn: d, demandeIn: request(null), membreDeGroupeIn: input.vatGroupMember ?? false, creditIn: money(input.creditCents, 'creditCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. II, art. 242-0 C', REFUND_IDS[texte.tag])], minimumCents: cents(r.montantMinimal), admissible: r.recevable }
}

/**
 * The request of CGI ann. II art. 242-0 C a VAT return makes: the annual
 * return of the régime simplifié (CA12), the request of I, 2; a monthly or
 * quarterly return of the régime normal (CA3), the request of II, except the
 * one whose period ends in December (December, fourth quarter): it bears on
 * the credit at the end of the calendar year (art. 242-0 A) and is filed in
 * January, the annual request of I, 1. `asOf` is the day the text is read
 * on, usually the end of the period. The quarterly request of III is made on
 * an instalment statement, not on a return: ask vatCreditRefundMinimum
 * with 'instalments_fixed_assets' directly.
 */
export function vatRefundRequestOfReturn(input: { asOf: string; form: 'ca3' | 'ca12'; periodEnd: string }): Dated<{ request: Exclude<VatRefundRequest, 'instalments_fixed_assets'> }> {
  const d = day(input.asOf)
  const { texte } = Refund.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const D = Refund.Declaration
  const r = Refund.demandeDeLaDeclaration({
    dateAppreciationIn: d,
    declarationDeposeeIn: input.form === 'ca12' ? D.DeclarationAnnuelleDuRegimeSimplifie(null) : D.DeclarationDuRegimeNormal(null),
    finDePeriodeIn: day(input.periodEnd),
  })
  const requests = { Annuelle: 'annual', RegimeSimplifie: 'simplified', RegimeNormal: 'periodic' } as const
  if (r.demande.tag === 'AcomptesImmobilisations') throw new Error('a return never makes the request of III')
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, ann. II, art. 242-0 C', REFUND_IDS[texte.tag]), art('CGI, ann. II, art. 242-0 A', 'LEGIARTI000006294431')],
    request: requests[r.demande.tag],
  }
}

export interface VatRefundRequestFiling {
  /**
   * When the request is filed (CGI ann. II art. 242-0 C):
   * - january: during the month of January (I, 1), the one after the
   *   calendar year at whose end the credit stands (art. 242-0 A);
   * - with_annual_return: with the annual return of the régime simplifié (I, 2);
   * - with_return_showing_credit: with the monthly or quarterly return
   *   (CGI art. 287, 2) that shows the credit (II);
   * - quarterly: each quarter (III, version of 2013-06-07 to 2014-12-31);
   * - with_instalment_statement: when filing the statement of the July
   *   instalment (art. 242 sexies) or a statement of art. 242 septies A, 3
   *   (III, from 2015).
   */
  when: 'january' | 'with_annual_return' | 'with_return_showing_credit' | 'quarterly' | 'with_instalment_statement'
  /** First and last day of that January (yyyy-mm-dd) for the annual request; null for the others, which follow the return or the statement (its deadline is not written here). */
  window: { from: string; to: string } | null
}

/**
 * When a refund request of CGI ann. II art. 242-0 C is filed. `periodEnd`
 * is a day of the calendar year at whose end the credit stands (its 31
 * December) and is read for the annual request only: the request is filed
 * in the January after it. `asOf` is the day the text is read on.
 */
export function vatRefundRequestFiling(input: { asOf: string; request: VatRefundRequest; periodEnd: string }): Dated<VatRefundRequestFiling> {
  const d = day(input.asOf)
  const { texte } = Refund.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const D = Refund.Demande
  const request = { annual: D.Annuelle, simplified: D.RegimeSimplifie, periodic: D.RegimeNormal, instalments_fixed_assets: D.AcomptesImmobilisations }[input.request]
  if (!request) throw new RangeError(`request must be annual, simplified, periodic or instalments_fixed_assets, got ${String(input.request)}`)
  const r = Refund.depotDeLaDemande({ dateAppreciationIn: d, demandeIn: request(null), finDePeriodeIn: day(input.periodEnd) })
  const when = {
    AuCoursDuMoisDeJanvier: 'january',
    AvecLaDeclarationAnnuelle: 'with_annual_return',
    AvecLaDeclarationFaisantApparaitreLeCredit: 'with_return_showing_credit',
    ChaqueTrimestre: 'quarterly',
    AvecLeReleveDAcompte: 'with_instalment_statement',
  } as const
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, ann. II, art. 242-0 C', REFUND_IDS[texte.tag]), art('CGI, ann. II, art. 242-0 A', 'LEGIARTI000006294431')],
    when: when[r.moment.tag],
    window: r.premierJour.tag === 'Present' && r.dernierJour.tag === 'Present' ? { from: iso(r.premierJour.value), to: iso(r.dernierJour.value) } : null,
  }
}

/** A VAT credit after a refund request: the part requested (capped at the credit) can no longer be imputed, the rest is carried forward (CGI ann. II art. 242-0 E). */
export function vatCreditAfterRefundRequest(input: { asOf: string; creditCents: number; refundRequestedCents: number }): Dated<{ refundCents: number; carryForwardCents: number }> {
  const d = day(input.asOf)
  const { texte } = Carry.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Carry.creditApresDemande({ dateAppreciationIn: d, creditIn: money(input.creditCents, 'creditCents'), remboursementDemandeIn: money(input.refundRequestedCents, 'refundRequestedCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. II, art. 242-0 E', 'LEGIARTI000006294437')], refundCents: cents(r.remboursementRetenu), carryForwardCents: cents(r.creditImputable) }
}

/** Quarterly refund of the VAT credit of a leasing company (crédit-bail): 760 € at least (CGI ann. II art. 242-0 I). */
export function leasingVatCreditRefund(input: { asOf: string; creditCents: number }): Dated<{ minimumCents: number; admissible: boolean }> {
  const d = day(input.asOf)
  const { texte } = Leasing.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Leasing.demandeTrimestrielle({ dateAppreciationIn: d, creditIn: money(input.creditCents, 'creditCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, ann. II, art. 242-0 I', 'LEGIARTI000006294440')], minimumCents: cents(r.montantMinimal), admissible: r.recevable }
}

// VAT franchise from 2027 (CIBS art. L233-14 and L233-21)

/**
 * Amounts compared with the franchise ceilings from 2027: the operations of CIBS art. L233-15 located in France for a
 * French ceiling, the same plus those located in the other member states (art. L233-17) for the European ceiling (CIBS art. L233-14).
 */
export function franchiseReferenceAmounts(input: { asOf: string; nationalOperationsCents: number; otherMemberStatesOperationsCents: number }): Dated<{ frenchCeilingAmountCents: number; europeanCeilingAmountCents: number }> {
  const d = day(input.asOf)
  const { texte } = Reference.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Reference.montantsDeReference({
    dateAppreciationIn: d,
    operationsTerritoiresNationauxIn: money(input.nationalOperationsCents, 'nationalOperationsCents'),
    operationsAutresEtatsMembresIn: money(input.otherMemberStatesOperationsCents, 'otherMemberStatesOperationsCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CIBS, art. L233-14', 'LEGIARTI000054524552')],
    frenchCeilingAmountCents: cents(r.montantPlafondFrancais),
    europeanCeilingAmountCents: cents(r.montantPlafondEuropeen),
  }
}

/** From 2027, an operation under the French franchise falls under an "exonération dérogatoire" (CIBS art. L233-21): as such it opens no right to deduct input VAT (art. L221-4, 1°, not written here). */
export function franchiseOperationExemption(input: { asOf: string; underFrenchFranchise: boolean }): Dated<{ derogatoryExemption: boolean }> {
  const d = day(input.asOf)
  const { texte } = Exemption.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Exemption.operationFranchisee({ dateAppreciationIn: d, soumiseALaFranchiseFrancaiseIn: input.underFrenchFranchise })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CIBS, art. L233-21', 'LEGIARTI000054524534')], derogatoryExemption: r.exonerationDerogatoire }
}
