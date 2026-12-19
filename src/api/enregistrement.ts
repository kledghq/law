/**
 * Registration duties (droits d'enregistrement) on the events of a company:
 * a transfer of shares (CGI 726, 635, 639, 1712, 1705, 674, 675), the
 * registration of corporate acts (CGI 635, 638 A, 810, 811, 812, 814 C,
 * 816), the purchase of a fonds de commerce (CGI 719, 722 bis, 1595, 1584,
 * 1595 bis, 635, 638), and the VAT on a sale or cessation of the activity
 * (CGI 286, 287, 4, 257 bis; CIBS L211-107 and L211-108 from 2027).
 *
 * Kledg holds share transfers in lib/registers, capital changes in
 * lib/company-changes, a fonds de commerce as fixed assets, and the VAT
 * returns in lib/vat-returns; none computes these duties yet.
 */

import { art, cents, day, iso, money, type Dated, type LawSource } from './common.js'
import { percentOf } from './decimals.js'
import * as Min from '../generated/Cgi_674.js'
import * as Shares from '../generated/Cgi_726.js'
import * as Acts from '../generated/Cgi_635.js'
import * as NoDeedShares from '../generated/Cgi_639.js'
import * as NoDeedTransfer from '../generated/Cgi_638.js'
import * as NoDeedCapital from '../generated/Cgi_638_a.js'
import * as Payer from '../generated/Cgi_1705.js'
import * as Bearer from '../generated/Cgi_1712.js'
import * as Business from '../generated/Cgi_719.js'
import * as Zone from '../generated/Cgi_722_bis.js'
import * as Dept from '../generated/Cgi_1595.js'
import * as Commune from '../generated/Cgi_1584.js'
import * as Fund from '../generated/Cgi_1595_bis.js'
import * as Contribution from '../generated/Cgi_810.js'
import * as Dissolution from '../generated/Cgi_811.js'
import * as Reserves from '../generated/Cgi_812.js'
import * as Reduction from '../generated/Cgi_814_c.js'
import * as Merger from '../generated/Cgi_816.js'
import * as Existence from '../generated/Cgi_286.js'
import * as Returns from '../generated/Cgi_287.js'
import * as Universality from '../generated/Cgi_257_bis.js'
import * as Autonomous from '../generated/Cibs_l211_108.js'

const U = null
const S = {
  c726: art('CGI, art. 726', 'LEGIARTI000048845731'),
  c635: art('CGI, art. 635', 'LEGIARTI000042911346'),
  c638: art('CGI, art. 638', 'LEGIARTI000006305168'),
  c638a: art('CGI, art. 638 A', 'LEGIARTI000042911335'),
  c639: art('CGI, art. 639', 'LEGIARTI000019291811'),
  c674: art('CGI, art. 674', 'LEGIARTI000006310182'),
  c675: art('CGI, art. 675', 'LEGIARTI000006305226'),
  c1705: art('CGI, art. 1705', 'LEGIARTI000006312800'),
  c1712: art('CGI, art. 1712', 'LEGIARTI000006313656'),
  c719: art('CGI, art. 719', 'LEGIARTI000019291809'),
  c1595: art('CGI, art. 1595', 'LEGIARTI000006312235'),
  c1584: art('CGI, art. 1584', 'LEGIARTI000044073354'),
  c1595bis: art('CGI, art. 1595 bis', 'LEGIARTI000037100546'),
  c810: art('CGI, art. 810', 'LEGIARTI000037986520'),
  c811: art('CGI, art. 811', 'LEGIARTI000037986504'),
  c812: art('CGI, art. 812', 'LEGIARTI000037986501'),
  c814c: art('CGI, art. 814 C', 'LEGIARTI000037986496'),
  c816: art('CGI, art. 816', 'LEGIARTI000037986490'),
  c257bis: art('CGI, art. 257 bis', 'LEGIARTI000046869020'),
  l211107: art('CIBS, art. L211-107', 'LEGIARTI000054526655'),
  l211108: art('CIBS, art. L211-108', 'LEGIARTI000054526653'),
} satisfies Record<string, LawSource>

const C722_SOURCES: Record<Exclude<Zone.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi722bis2015_06_06: art('CGI, art. 722 bis (version 2015-2024)', 'LEGIARTI000030701777'),
  Cgi722bis2024_07_01: art('CGI, art. 722 bis (version du 1er juillet 2024)', 'LEGIARTI000048846440'),
  Cgi722bis2025_02_16: art('CGI, art. 722 bis (version 2025)', 'LEGIARTI000051217133'),
  Cgi722bis2026_01_01: art('CGI, art. 722 bis', 'LEGIARTI000053544523'),
}

const C287_SOURCES: Record<Exclude<Returns.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi287_2011_01_01: art('CGI, art. 287, 4 (version 2011-2014)', 'LEGIARTI000023374020'),
  Cgi287_2015_01_01: art('CGI, art. 287, 4 (version 2015-2016)', 'LEGIARTI000030061485'),
  Cgi287_2017_01_01: art('CGI, art. 287, 4 (version 2017-2019)', 'LEGIARTI000033816998'),
  Cgi287_2020_01_01: art('CGI, art. 287, 4 (version 2020)', 'LEGIARTI000041534878'),
  Cgi287_2021_01_01: art('CGI, art. 287, 4 (version du 1er janvier 2021)', 'LEGIARTI000038049500'),
  Cgi287_2021_07_01: art('CGI, art. 287, 4 (version du 1er juillet 2021)', 'LEGIARTI000043012134'),
  Cgi287_2022_01_01: art('CGI, art. 287, 4 (version 2022-2024)', 'LEGIARTI000044983781'),
  Cgi287_2026: art('CGI, art. 287, 4 (version 2025-2026)', 'LEGIARTI000048826856'),
  Cgi287_2027: art('CGI, art. 287, 4', 'LEGIARTI000051190827'),
}

const C286_IDS: Record<Exclude<Existence.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi286_2022_01_01: 'LEGIARTI000042914666',
  Cgi286_2025_01_01: 'LEGIARTI000048826983',
  Cgi286_2025_02_16: 'LEGIARTI000051203262',
  Cgi286_2025_06_19: 'LEGIARTI000051764897',
  Cgi286_2026_02_21: 'LEGIARTI000053546765',
  Cgi286_2026_06_27: 'LEGIARTI000054337091',
}

function positive(n: number, name: string): bigint {
  if (!Number.isSafeInteger(n) || n <= 0) throw new RangeError(`${name} must be a positive whole number, got ${n}`)
  return BigInt(n)
}

/** Who bears the duties between the parties (CGI 1712). */
export type DutyBearer = 'new-owner' | 'party-benefiting' | 'as-stipulated'

function bearer(asOf: string, transfer: boolean, stipulated: boolean): DutyBearer {
  const d = Bearer.chargeDesDroits({ dateAppreciationIn: day(asOf), translationIn: transfer, stipulationContraireIn: stipulated }).debiteur.tag
  return d === 'NouveauxPossesseurs' ? 'new-owner' : d === 'SelonLesStipulationsDeLActe' ? 'as-stipulated' : 'party-benefiting'
}

/** The filing that makes the duty due: the act registered, or a declaration when there is none. */
export interface RegistrationFiling {
  /** The act or the operation must be registered or declared. */
  required: boolean
  /** Last day: one month from the date (from quantième to quantième; from a month's last day, the next month's last day). */
  deadline: string
  /** 'act': the act is presented for registration (CGI 635); 'declaration': no act, a declaration instead. */
  by: 'act' | 'declaration'
  /** The DGFiP form of the declaration (2759 for shares, 2672 for a fonds de commerce), null for an act or without one. Not in the CGI: BOFiP and the forms. */
  form: string | null
}

// ---------------------------------------------------------------- Transfer of shares (CGI art. 726, 635, 639)

export type TransferredShares =
  /** Actions of a société par actions (SAS, SA, SCA), listed or not, or titles of a cooperative bank. */
  | { kind: 'shares'; listed?: boolean }
  /** Parts sociales of a company whose capital is not divided into actions (SARL, SNC...). */
  | { kind: 'parts'; transferred: number; total: number }
  /** A participation in a legal person whose assets are mainly French real estate (726, I, 2°). */
  | { kind: 'real-estate-company' }

/** The cases where the duty is not levied (726, II): 'repo' for every kind, the others for shares and parts only. */
export type ShareTransferCase = 'taxable' | 'repo' | 'buyback-for-savings-plan-or-increase' | 'safeguard-or-receivership' | 'same-group' | 'financial-transactions-tax'

const CASE: Record<ShareTransferCase, Shares.Cas> = {
  taxable: Shares.Cas.CessionTaxable(U),
  repo: Shares.Cas.Pension(U),
  'buyback-for-savings-plan-or-increase': Shares.Cas.RachatPlanEpargneOuAugmentation(U),
  'safeguard-or-receivership': Shares.Cas.SauvegardeOuRedressement(U),
  'same-group': Shares.Cas.MemeGroupe(U),
  'financial-transactions-tax': Shares.Cas.TaxeTransactionsFinancieres(U),
}

export interface ShareTransferInput {
  /** Day of the transfer (the date of the act, or of the transfer when there is no act). */
  asOf: string
  shares: TransferredShares
  case?: ShareTransferCase
  priceCents: number
  /** Capital of the charges that add to the price. */
  chargesCents?: number
  /** The parties' estimate of the real value, when it exceeds price plus charges. */
  estimateCents?: number
  /** The transfer is made by an act (deed, private or notarial); false: no act, a declaration 2759. */
  byAct: boolean
  /** The act stipulates who bears the duties otherwise than CGI 1712. */
  stipulatedBearer?: boolean
}

export interface ShareTransferDuty {
  ratePercent: number
  baseCents: number
  /** Allowance of 23 000 € prorated to the parts transferred (726, I, 1° bis). */
  allowanceCents: number
  taxableBaseCents: number
  /** False in a case of 726, II where the duty is not levied. */
  levied: boolean
  /** The duty rounded to the euro (CGI 675). */
  dutyCents: number
  /** What is paid: at least 25 € when the duty is levied (CGI 674). */
  amountDueCents: number
  filing: RegistrationFiling
  /** The buyer bears the duties unless the act says otherwise (CGI 1712); for an act under private signature the parties pay them (CGI 1705, 5°). */
  borneBy: DutyBearer
}

/**
 * Registration duty on a transfer of shares (CGI 726): 0,1 % for actions
 * (an SAS included), 3 % for parts sociales after a 23 000 € allowance
 * prorated to the parts, 5 % for a real-estate company; the base is the
 * price plus charges or the higher estimate; nothing in the cases of 726,
 * II; rounded to the euro (675), 25 € at least (674). Registration of the
 * act within one month (635, 2, 7° and 7° bis), or, without act, a
 * declaration within the month (639; form 2759). No rule before
 * 2024-01-01 (the version of 726 held).
 */
export function shareTransferDuty(input: ShareTransferInput): Dated<ShareTransferDuty> {
  const asOf = day(input.asOf)
  const { texte } = Shares.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const s = input.shares
  const droits = s.kind === 'shares' ? Shares.Droits.Actions(U)
    : s.kind === 'parts' ? Shares.Droits.Parts({ partsCedees: positive(s.transferred, 'transferred'), partsTotales: positive(s.total, 'total') })
    : Shares.Droits.PreponderanceImmobiliere(U)
  if (s.kind === 'parts' && s.transferred > s.total) throw new RangeError('transferred parts cannot exceed the total')
  const r = Shares.droitDeCession({
    dateAppreciationIn: asOf, droitsIn: droits, casIn: CASE[input.case ?? 'taxable'],
    prixIn: money(input.priceCents, 'priceCents'), chargesIn: money(input.chargesCents ?? 0, 'chargesCents'), estimationIn: money(input.estimateCents ?? 0, 'estimateCents'),
  })
  let filing: RegistrationFiling
  const sources = [S.c726, S.c675, S.c674]
  if (input.byAct) {
    const a = Acts.enregistrement({ dateAppreciationIn: asOf, acteIn: s.kind === 'real-estate-company' ? Acts.Acte.CessionPreponderanceImmobiliere(U) : Acts.Acte.CessionDeDroitsSociaux(U) })
    filing = { required: a.obligatoire, deadline: iso(a.dateLimite), by: 'act', form: null }
    sources.push(S.c635)
  } else {
    const d = NoDeedShares.declarationDeCession({
      dateAppreciationIn: asOf,
      droitsIn: s.kind === 'shares' ? NoDeedShares.DroitsCedes.Actions(s.listed ?? false) : s.kind === 'parts' ? NoDeedShares.DroitsCedes.PartsSociales(U) : NoDeedShares.DroitsCedes.PreponderanceImmobiliere(U),
    })
    filing = { required: d.declarationDue, deadline: iso(d.dateLimite), by: 'declaration', form: d.declarationDue ? '2759' : null }
    sources.push(S.c639)
  }
  sources.push(S.c1712, S.c1705)
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources,
    ratePercent: percentOf(r.taux), baseCents: cents(r.assiette), allowanceCents: cents(r.abattement), taxableBaseCents: cents(r.assietteTaxable),
    levied: r.droitPercu, dutyCents: cents(r.droit), amountDueCents: cents(r.montantPercu), filing,
    borneBy: bearer(input.asOf, true, input.stipulatedBearer ?? false),
  }
}

// ---------------------------------------------------------------- Corporate acts (CGI art. 635, 638 A, 810 to 816)

export type CorporateAct =
  | 'formation'
  | 'transformation'
  | 'capital-increase-cash'
  | 'capital-increase-reserves'
  | 'capital-increase-variable-capital'
  | 'capital-increase-in-kind'
  | 'capital-reduction'
  | 'capital-reduction-own-shares'
  | 'merger'
  | 'extension'
  | 'dissolution'
  | 'dissolution-with-transfer'

/** A contribution of CGI 809 (by a person not at IS to an IS company, 809 I 3°, I bis, II). */
export interface Article809Contribution {
  object: 'business' | 'building-with-activity' | 'building' | 'other'
  /** The contributor undertakes to keep the shares received three years (810, III, second paragraph). */
  threeYearHolding: boolean
  /** A building within the scope of VAT (810, IV). */
  vatBuilding?: boolean
}

export interface CorporateActInput {
  /** Date of the act, or of the operation when there is no act. */
  asOf: string
  act: CorporateAct
  /** Made by an act; false: no act (638 A covers formation, transformation and increases in kind). */
  byAct: boolean
  /** For a merger: every participant is liable to IS (CGI 816). */
  allParticipantsAtIS?: boolean
  /** For a formation or an increase in kind, a contribution of CGI 809 among the contributions. */
  article809?: Article809Contribution
  /** For a reduction: goods not taxed are allotted to a partner other than the contributor (810, III, last paragraph). */
  allotmentToOtherPartner?: boolean
}

/** The duty of the act: free registration, a proportional rate, the scale of CGI 719 (businessPurchaseDuty), or not written here. */
export type CorporateActDuty =
  | { kind: 'free' }
  | { kind: 'rate'; ratePercent: number }
  | { kind: 'business-scale' }
  | { kind: 'not-covered' }

export interface CorporateActRegistration {
  filing: RegistrationFiling
  duty: CorporateActDuty
}

/**
 * Registration of a corporate act: within one month for a transformation
 * and a capital increase other than in cash, by incorporation or of a
 * variable capital (CGI 635, 1, 5°), or, without act, a declaration within
 * the month for a formation, a transformation or such an increase (638 A).
 * Since 2019 these acts are registered free (810 I for contributions, 811
 * for extensions and dissolutions without transfer, 812 for incorporations,
 * 814 C for reductions, 816 for mergers between IS companies); the fixed
 * duty of 375 € or 500 € was repealed on 1 January 2019. A contribution of
 * CGI 809 is taxed at 2,20 % (a building) or on the scale of 719 (a
 * business) unless the three-year holding undertaking (810, III). No rule
 * before 2021-01-01 (the version of 635 held) or 2019-01-01 for the duty.
 */
export function corporateActRegistration(input: CorporateActInput): Dated<CorporateActRegistration> {
  const asOf = day(input.asOf)
  const { texte } = Acts.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const act = input.act
  const mode = act === 'capital-increase-cash' ? 'Numeraire' : act === 'capital-increase-reserves' ? 'Incorporation' : act === 'capital-increase-variable-capital' ? 'CapitalVariable' : 'AutreAugmentation'
  const increase = act.startsWith('capital-increase')
  const sources: LawSource[] = []
  let filing: RegistrationFiling
  if (input.byAct) {
    const acte = act === 'transformation' ? Acts.Acte.Transformation(U) : increase ? Acts.Acte.AugmentationDeCapital(Acts.ModeAugmentation[mode](U)) : Acts.Acte.AutreActe(U)
    const r = Acts.enregistrement({ dateAppreciationIn: asOf, acteIn: acte })
    filing = { required: r.obligatoire, deadline: iso(r.dateLimite), by: 'act', form: null }
    sources.push(S.c635)
  } else {
    const op = act === 'formation' ? NoDeedCapital.Operation.Formation(U) : act === 'transformation' ? NoDeedCapital.Operation.Transformation(U) : increase ? NoDeedCapital.Operation.AugmentationDeCapital(NoDeedCapital.ModeAugmentation[mode](U)) : null
    if (op) {
      const r = NoDeedCapital.declarationDOperation({ dateAppreciationIn: asOf, operationIn: op })
      filing = { required: r.declarationDue, deadline: iso(r.dateLimite), by: 'declaration', form: null }
    } else {
      filing = { required: false, deadline: input.asOf, by: 'declaration', form: null }
    }
    sources.push(S.c638a)
  }
  let duty: CorporateActDuty = { kind: 'not-covered' }
  if (act === 'formation' || act === 'capital-increase-in-kind' || act === 'capital-increase-cash') {
    const c = input.article809
    const objet = { business: 'FondsDeCommerce', 'building-with-activity': 'ImmeubleAvecActivite', building: 'ImmeubleIsole', other: 'AutreBien' } as const
    const r = Contribution.apport({
      dateAppreciationIn: asOf, objetIn: Contribution.ObjetDeLApport[c ? objet[c.object] : 'AutreBien'](U),
      apportArticle809In: c != null, engagementConservationTroisAnsIn: c?.threeYearHolding ?? false, immeubleSoumisTvaIn: c?.vatBuilding ?? false,
    })
    if (r.applicable) {
      duty = r.regime.tag === 'Gratuit' ? { kind: 'free' } : r.regime.tag === 'TarifArticle719' ? { kind: 'business-scale' } : { kind: 'rate', ratePercent: percentOf(r.regime.value) }
      sources.push(S.c810)
    }
  } else if (act === 'capital-increase-reserves') {
    const r = Reserves.enregistrementGratuit({ dateAppreciationIn: asOf, parIncorporationIn: true })
    if (r.applicable) { duty = { kind: 'free' }; sources.push(S.c812) }
  } else if (act === 'capital-reduction' || act === 'capital-reduction-own-shares') {
    const r = Reduction.enregistrementGratuit({
      dateAppreciationIn: asOf, reserveArticle810In: input.allotmentToOtherPartner ?? false,
      reductionIn: act === 'capital-reduction' ? Reduction.Reduction.AnnulationOuReductionDuNominal(U) : Reduction.Reduction.RachatDeSesPropresTitres(U),
    })
    if (r.applicable) { duty = r.gratuit ? { kind: 'free' } : { kind: 'not-covered' }; sources.push(S.c814c) }
  } else if (act === 'merger') {
    const r = Merger.enregistrementGratuit({ dateAppreciationIn: asOf, participantsTousPassiblesIsIn: input.allParticipantsAtIS ?? false })
    if (r.applicable) { duty = r.gratuit ? { kind: 'free' } : { kind: 'not-covered' }; sources.push(S.c816) }
  } else if (act === 'extension' || act === 'dissolution' || act === 'dissolution-with-transfer') {
    const a = act === 'extension' ? Dissolution.Acte.ProrogationPureEtSimple(U) : act === 'dissolution' ? Dissolution.Acte.DissolutionSansTransmission(U) : Dissolution.Acte.DissolutionAvecTransmission(U)
    const r = Dissolution.enregistrementGratuit({ dateAppreciationIn: asOf, acteIn: a })
    if (r.applicable) { duty = r.gratuit ? { kind: 'free' } : { kind: 'not-covered' }; sources.push(S.c811) }
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, filing, duty }
}

// ---------------------------------------------------------------- Purchase of a fonds de commerce (CGI art. 719, 722 bis, 1595, 1584, 1595 bis)

export type BusinessZone = 'zfu' | 'zrr' | 'frr'

export interface BusinessPurchaseInput {
  /** Date of the act, or of the entry into possession when there is no act. */
  asOf: string
  /** Price of the goodwill, of the lease right and of the movable objects used in the business (719, second paragraph). */
  taxableValueCents: number
  /** The business is established in a commune of more than 5 000 inhabitants or a classified tourist resort (1584; otherwise 1595 bis). */
  communeOver5000: boolean
  byAct: boolean
  /** Zone of CGI 722 bis, with the buyer's five-year undertaking and the de minimis ceiling respected. */
  zone?: BusinessZone | null
  fiveYearUndertaking?: boolean
  deMinimisRespected?: boolean
  stipulatedBearer?: boolean
}

export interface BusinessPurchaseDuty {
  /** 0 % (2 % reduced) of 722 bis applies. */
  reducedRate: boolean
  /** State duty (719), departmental tax (1595), communal tax (1584 or 1595 bis), each rounded to the euro (675). */
  stateDutyCents: number
  departmentalTaxCents: number
  communalTaxCents: number
  totalCents: number
  /** At least 25 € (674, the minimum covering the duty and the additional taxes). */
  amountDueCents: number
  filing: RegistrationFiling
  borneBy: DutyBearer
}

/**
 * Duties on the purchase of a fonds de commerce or a clientèle: the state
 * duty of CGI 719 (0 % to 23 000 €, 2 % to 107 000 €, 0,60 % to 200 000 €,
 * 2,60 % above), the 2 % reduced to 0 % in the zones of 722 bis, the
 * departmental tax of 1595 (0,60 % then 1,40 % above 107 000 €) and the
 * communal tax of 1584 or 1595 bis (0,40 % then 1 %): 3 % then 5 % in all;
 * 25 € at least (674). Registration of the act within one month (635, 2,
 * 5°), or a declaration within the month of the entry into possession (638;
 * form 2672). Borne by the buyer (1712). No rule before 2022-01-01 (the
 * version of 1584 held).
 */
export function businessPurchaseDuty(input: BusinessPurchaseInput): Dated<BusinessPurchaseDuty> {
  const asOf = day(input.asOf)
  const { texte } = Business.texteApplicable({ dateAppreciationIn: asOf })
  const communeText = Commune.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (texte.tag === 'AucunTexte' || communeText.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const value = money(input.taxableValueCents, 'taxableValueCents')
  const sources: LawSource[] = [S.c719]
  let reducedRate = false
  if (input.zone) {
    const zone = { zfu: 'ZoneFrancheUrbaine', zrr: 'ZoneRevitalisationRurale', frr: 'ZoneFranceRuralitesRevitalisation' } as const
    const z = Zone.tauxReduit({ dateAppreciationIn: asOf, zoneIn: Zone.Zone[zone[input.zone]](U), engagementCinqAnsIn: input.fiveYearUndertaking ?? false, deMinimisRespecteIn: input.deMinimisRespected ?? false })
    reducedRate = z.reduction
    const zt = Zone.texteApplicable({ dateAppreciationIn: asOf }).texte
    if (zt.tag !== 'AucunTexte') sources.push(C722_SOURCES[zt.tag])
  }
  const state = cents(Business.droitDeMutation({ dateAppreciationIn: asOf, valeurTaxableIn: value, tauxReduit722BisIn: reducedRate }).droit)
  const departmental = cents(Dept.taxeAdditionnelle({ dateAppreciationIn: asOf, mutationIn: Dept.Mutation.FondsDeCommerce(U), valeurTaxableIn: value }).taxe)
  const communal = input.communeOver5000
    ? cents(Commune.taxeAdditionnelle({ dateAppreciationIn: asOf, mutationIn: Commune.Mutation.FondsDeCommerce(U), valeurTaxableIn: value, communeDePlusDe5000HabitantsIn: true }).taxe)
    : cents(Fund.taxeAdditionnelle({ dateAppreciationIn: asOf, mutationIn: Fund.Mutation.FondsDeCommerce(U), valeurTaxableIn: value, communeDePlusDe5000HabitantsIn: false }).taxe)
  sources.push(S.c1595, input.communeOver5000 ? S.c1584 : S.c1595bis, S.c675, S.c674)
  const total = state + departmental + communal
  const due = cents(Min.minimumDePerception({ dateAppreciationIn: asOf, droitsProportionnelsIn: BigInt(total), tarifProportionnelIn: true }).montantPercu)
  let filing: RegistrationFiling
  if (input.byAct) {
    const a = Acts.enregistrement({ dateAppreciationIn: asOf, acteIn: Acts.Acte.FondsDeCommerce(U) })
    filing = { required: a.obligatoire, deadline: iso(a.dateLimite), by: 'act', form: null }
    sources.push(S.c635)
  } else {
    const d = NoDeedTransfer.declarationDeMutation({ dateAppreciationIn: asOf, mutationIn: NoDeedTransfer.Mutation.FondsDeCommerce(U) })
    filing = { required: d.declarationDue, deadline: iso(d.dateLimite), by: 'declaration', form: '2672' }
    sources.push(S.c638)
  }
  sources.push(S.c1712)
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources,
    reducedRate, stateDutyCents: state, departmentalTaxCents: departmental, communalTaxCents: communal, totalCents: total, amountDueCents: due, filing,
    borneBy: bearer(input.asOf, true, input.stipulatedBearer ?? false),
  }
}

/** Who pays the duties of an act to the administration (CGI 1705): the notary for a notarial act, the parties for an act under private signature or passed abroad. */
export function registrationDutyPayer(input: { asOf: string; form: 'notarial' | 'private' | 'foreign' }): Dated<{ payer: 'notary' | 'parties' }> {
  const asOf = day(input.asOf)
  const { texte } = Payer.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const forme = input.form === 'notarial' ? Payer.FormeDeLActe.ActeNotarie(U) : input.form === 'private' ? Payer.FormeDeLActe.SousSignaturePrivee(U) : Payer.FormeDeLActe.PasseALEtranger(U)
  const r = Payer.paiement({ dateAppreciationIn: asOf, formeIn: forme })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [S.c1705], payer: r.payeur.tag === 'Notaire' ? 'notary' : 'parties' }
}

// ---------------------------------------------------------------- VAT on a sale or cessation (CGI art. 286, 287, 4, 257 bis; CIBS L211-107, L211-108)

export interface VatCessation {
  /** A declaration of cessation is due (CGI 286, I, 1°); its deadline is not in the article. */
  cessationDeclarationRequired: boolean
  /** 30 days, 60 at the simplified regime (CGI 287, 4). */
  returnDays: number
  /** Last day of the return (the day of the cessation not counted). */
  returnDeadline: string
}

/**
 * VAT on a sale or cessation of the activity: the declaration of cessation
 * (CGI 286, I, 1°, as vatExistenceDeadline) and the last return within thirty
 * days, sixty at the simplified regime (CGI 287, 4, the same in every
 * version since 2011). The regularisations of the deductions on the goods
 * held are globalVatRegularisation (CGI ann. II 207, III), dispensed on a
 * transfer of a universality (vatBusinessTransfer). No rule before
 * 2011-01-01.
 */
export function vatCessation(input: { asOf: string; simplifiedRegime: boolean }): Dated<VatCessation> {
  const asOf = day(input.asOf)
  const { texte } = Returns.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Returns.declarationDeCessation({ dateAppreciationIn: asOf, regimeSimplifieIn: input.simplifiedRegime })
  const sources = [C287_SOURCES[texte.tag]]
  const e = Existence.texteApplicable({ dateAppreciationIn: asOf }).texte
  let declaration = false
  if (e.tag !== 'AucunTexte') {
    declaration = Existence.declarationDExistence({ dateAppreciationIn: asOf, commencementDesOperationsIn: asOf }).declarationDeCessation
    sources.push(art('CGI, art. 286, I, 1°', C286_IDS[e.tag]))
  }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, cessationDeclarationRequired: declaration, returnDays: Number(r.delaiJours), returnDeadline: iso(r.dateLimite) }
}

export interface VatBusinessTransfer {
  /** No supply of goods or services takes place (257 bis; L211-108 from 2027). */
  noSupply: boolean
  /** The beneficiary continues the transferor, its regularisations included: the transferor makes none (CGI ann. II 207, III, 4, 1°: pass exempted to globalVatRegularisation). */
  beneficiaryContinues: boolean
}

/**
 * Transfer of a universality of goods (a whole business, or a branch able to
 * go on by itself): no VAT supply, and the beneficiary takes over the
 * regularisations. CGI 257 bis between persons liable to VAT until
 * 2026-12-31; from 2027-01-01, CIBS L211-107 and L211-108 (the transfer of
 * an autonomous economic activity, without the condition of persons liable).
 * `continuesActivity` and `sufficientForAutonomousActivity` are the two
 * conditions of L211-107, which also describe a universality under 257 bis.
 * No rule before 2023-01-01.
 */
export function vatBusinessTransfer(input: { asOf: string; continuesActivity: boolean; sufficientForAutonomousActivity: boolean; betweenTaxablePersons: boolean }): Dated<VatBusinessTransfer> {
  const asOf = day(input.asOf)
  const cibs = Autonomous.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = Autonomous.transmissionActivite({ dateAppreciationIn: asOf, poursuiteActiviteIn: input.continuesActivity, ensembleSuffisantIn: input.sufficientForAutonomousActivity })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [S.l211108, S.l211107], noSupply: r.operationsReputeesNonIntervenues, beneficiaryContinues: r.beneficiaireContinueLAuteur }
  }
  const t = Universality.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Universality.transmissionUniversalite({ dateAppreciationIn: asOf, universaliteIn: input.continuesActivity && input.sufficientForAutonomousActivity, entreRedevablesIn: input.betweenTaxablePersons })
  return { applicable: true, asOf: input.asOf, version: t.tag, sources: [S.c257bis], noSupply: r.aucuneLivraison, beneficiaryContinues: r.beneficiaireContinueLeCedant }
}
