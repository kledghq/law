/**
 * What comes out of the books when the tax administration asks for them,
 * and the duties attached to the returns themselves: the droit de
 * communication fine (CGI 1734), the FEC at an audit (LPF L47 A, L47 AA,
 * L13 IV; CGI 1729 D), invoice storage (LPF L102 B bis, L102 C), the
 * beneficiaries of an excess distribution (CGI 117, 1759), electronic filing
 * and payment (CGI 1649 quater B quater, 1681 septies, 1695 quater), the
 * company-car statement (CGI 54 bis, 1729 B), the VAT existence declaration
 * (CGI 286, I, 1°), and two checks on the associé current account and on
 * distributions (C. com. L227-12 with L225-43, L232-12).
 *
 * Money is in integer cents, days are yyyy-mm-dd. Facts that need judgement
 * (whether an operation is a loan, whether a storage is "immediate online
 * access") are inputs; the rules never guess them.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as C1734 from '../../generated/Cgi_1734.js'
import * as L47A from '../../generated/Lpf_l47_a.js'
import * as L47AA from '../../generated/Lpf_l47_aa.js'
import * as C1729D from '../../generated/Cgi_1729_d.js'
import * as L13 from '../../generated/Lpf_l13.js'
import * as L102BBis from '../../generated/Lpf_l102_b_bis.js'
import * as L102C from '../../generated/Lpf_l102_c.js'
import * as C117 from '../../generated/Cgi_117.js'
import * as C1759 from '../../generated/Cgi_1759.js'
import * as C1649 from '../../generated/Cgi_1649_quater_b_quater.js'
import * as C1681 from '../../generated/Cgi_1681_septies.js'
import * as C1695 from '../../generated/Cgi_1695_quater.js'
import * as C54Bis from '../../generated/Cgi_54_bis.js'
import * as C1729B from '../../generated/Cgi_1729_b.js'
import * as C286 from '../../generated/Cgi_286.js'
import * as L22543 from '../../generated/Ccom_l225_43.js'
import * as L22712 from '../../generated/Ccom_l227_12.js'
import * as L23212 from '../../generated/Ccom_l232_12.js'
import * as A46AIBis from '../../generated/Cgian3_46_ai_bis.js'
import * as A199T0A from '../../generated/Cgi_199_terdecies_0_a.js'
import * as L12324 from '../../generated/Ccom_l123_24.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, LawSource[]>

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

function nonNegative(c: number, name: string): R.Money {
  if (c < 0) throw new RangeError(`${name} must be zero or more, got ${c}`)
  return money(c, name)
}

// Droit de communication (CGI art. 1734)

const C1734_SOURCES: Versions<C1734.Texte> = {
  Cgi1734_2024_01_01: [art('CGI, art. 1734, premier alinéa', 'LEGIARTI000048651374')],
}

/**
 * Fine for a request of the droit de communication (LPF L81, L85) left
 * unanswered or obstructed: 10 000 € per request; the same 10 000 € when the
 * documents were not kept or were destroyed before the end of the retention
 * period (CGI 1734, first paragraph). `unansweredRequests`: requests for
 * which all or part of the documents were not handed over.
 */
export function communicationRefusalFine(input: { asOf: string; unansweredRequests: number; documentsNotKept: boolean }): Dated<{ perRequestCents: number; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = C1734.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1734.amendeRefusDeCommunication({
    dateAppreciationIn: asOf,
    demandesNonSatisfaitesIn: whole(input.unansweredRequests, 'unansweredRequests'),
    documentsNonTenusOuDetruitsIn: input.documentsNotKept,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C1734_SOURCES[texte.tag], perRequestCents: cents(r.amendeParDemande), fineCents: cents(r.amende) }
}

// FEC at a tax audit (LPF L47 A, L47 AA, L13 IV; CGI 1729 D)

const L47A_SOURCES: Versions<L47A.Texte> = {
  Lpfl47a2018_10_25: [art('LPF, art. L47 A (version 2018-2026)', 'LEGIARTI000037526053')],
  Lpfl47a2027_01_01: [art('LPF, art. L47 A', 'LEGIARTI000053189274')],
}

/**
 * Whether the company hands over, at the start of a vérification de
 * comptabilité, a copy of its fichier des écritures comptables in
 * dematerialised form: when the books are kept on a computer system
 * (LPF L47 A, I).
 */
export function fecAtAuditStart(input: { asOf: string; computerisedAccounts: boolean }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L47A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L47A.remiseDesFichiers({ dateAppreciationIn: asOf, comptabiliteInformatiseeIn: input.computerisedAccounts })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L47A_SOURCES[texte.tag], required: r.fichierDesEcrituresAuDebutDuControle }
}

export type AuditProcessingOption = 'on-company-hardware' | 'by-the-company' | 'off-site-copies'

const MODALITE: Record<AuditProcessingOption, L47A.Modalite> = {
  'on-company-hardware': L47A.Modalite.SurLeMateriel(null),
  'by-the-company': L47A.Modalite.ParLeContribuable(null),
  'off-site-copies': L47A.Modalite.HorsDuMateriel(null),
}

/**
 * Deadline to hand over the copies of documents, data and processing when
 * the auditors plan computer processing (LPF L47 A, II): fifteen days from
 * the administration's request (option b, `by-the-company`) or from the
 * written choice (option c, `off-site-copies`); none for option a.
 * `from`: the day of the request (b) or of the written choice (c).
 */
export function auditCopiesDeadline(input: { asOf: string; option: AuditProcessingOption; from: string }): Dated<{ copiesDue: boolean; days: number; deadline: string | null }> {
  const asOf = day(input.asOf)
  const { texte } = L47A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L47A.delaiDesCopies({ dateAppreciationIn: asOf, modaliteIn: MODALITE[input.option], dateDepartIn: day(input.from) })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: L47A_SOURCES[texte.tag],
    copiesDue: r.copiesARemettre, days: Number(r.delaiJours), deadline: r.copiesARemettre ? iso(r.dateLimite) : null,
  }
}

const L47AA_SOURCES: Versions<L47AA.Texte> = {
  Lpfl47aa2017_01_01: [art('LPF, art. L47 AA', 'LEGIARTI000033786103')],
}

/**
 * Examen de comptabilité (remote audit): the company sends its FEC within
 * fifteen days of receiving the notice (LPF L47 AA, 1); the administration
 * answers at the latest six months after receiving the copy (4).
 * `copyReceived`: the day the administration received the FEC; pass the
 * notice day when unknown and ignore `answerBy`.
 */
export function remoteAuditDeadlines(input: { asOf: string; noticeReceived: string; copyReceived: string }): Dated<{ sendFecBy: string; answerBy: string }> {
  const asOf = day(input.asOf)
  const { texte } = L47AA.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L47AA.delaiExamen({ dateAppreciationIn: asOf, receptionDeLAvisIn: day(input.noticeReceived), receptionDeLaCopieIn: day(input.copyReceived) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L47AA_SOURCES[texte.tag], sendFecBy: iso(r.envoiDuFichierAuPlusTard), answerBy: iso(r.reponseDeLAdministrationAuPlusTard) }
}

const C1729D_SOURCES: Versions<C1729D.Texte> = {
  Cgi1729d2017_01_01: [art('CGI, art. 1729 D', 'LEGIARTI000033815103')],
}

/**
 * FEC fine (CGI 1729 D): `presentation`, the FEC not presented as LPF L47 A,
 * I requires (missing or not compliant), 5 000 €, or 10 % of the duties of
 * a reassessment when higher (I); `transmission`, the FEC not sent within
 * the deadline of an examen de comptabilité (L47 AA, 1), 5 000 € (II).
 */
export function fecFine(input: { asOf: string; failure: 'presentation' | 'transmission'; reassessment: boolean; dutiesCents: number }): Dated<{ fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = C1729D.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1729D.amende({
    dateAppreciationIn: asOf,
    manquementIn: input.failure === 'presentation' ? C1729D.Manquement.DefautDePresentation(null) : C1729D.Manquement.DefautDeTransmission(null),
    rectificationIn: input.reassessment,
    droitsIn: nonNegative(input.dutiesCents, 'dutiesCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C1729D_SOURCES[texte.tag], fineCents: cents(r.amende) }
}

const L13_SOURCES: Versions<L13.Texte> = {
  Lpfl13_2024_01_01: [art('LPF, art. L13, IV (version 2024-2026)', 'LEGIARTI000048838925')],
  Lpfl13_2027_01_01: [art('LPF, art. L13, IV', 'LEGIARTI000054567375')],
}

/**
 * Computerised books: the audit covers every datum and processing that
 * builds the accounting and tax results and the returns, and the
 * documentation of the analyses, programming and running of the processing,
 * which the company must therefore be able to present (LPF L13, IV).
 */
export function computerisedAccountsAudit(input: { asOf: string; computerisedAccounts: boolean }): Dated<{ dataAndProcessingAudited: boolean; processingDocumentationRequired: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L13.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L13.comptabiliteInformatisee({ dateAppreciationIn: asOf, comptabiliteInformatiseeIn: input.computerisedAccounts })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L13_SOURCES[texte.tag], dataAndProcessingAudited: r.donneesEtTraitementsControles, processingDocumentationRequired: r.documentationDesTraitements }
}

// Invoice storage (LPF L102 B bis, L102 C)

const L102BBIS_SOURCES: Versions<L102BBis.Texte> = {
  Lpfl102bbis2027_01_01: [art('LPF, art. L102 B bis', 'LEGIARTI000054566884')],
}

/**
 * From 2027, invoices are kept so as to ensure, from issue to the end of
 * the retention period, the authenticity of their origin, the integrity of
 * their content and their legibility (LPF L102 B bis). Not applicable
 * before 2027-01-01.
 */
export function invoiceStorageIntegrity(input: { asOf: string; authenticOrigin: boolean; contentIntegrity: boolean; legibility: boolean }): Dated<{ compliant: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L102BBis.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L102BBis.conservationDesFactures({
    dateAppreciationIn: asOf,
    authenticiteDeLOrigineIn: input.authenticOrigin,
    integriteDuContenuIn: input.contentIntegrity,
    lisibiliteIn: input.legibility,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L102BBIS_SOURCES[texte.tag], compliant: r.conforme }
}

/**
 * The first day LPF L102 B bis applies (the first day of its first version
 * held, 2027-01-01): from then on invoices are kept with authenticity of
 * origin, integrity of content and legibility (invoiceStorageIntegrity).
 */
export function invoiceStorageIntegrityFirstDay(): { firstDay: string; sources: LawSource[] } {
  const firstDay = L102BBis.premierJour({}).premierJour
  const { texte } = L102BBis.texteApplicable({ dateAppreciationIn: firstDay })
  if (texte.tag === 'AucunTexte') throw new Error('LPF L102 B bis: no version on its first day')
  return { firstDay: iso(firstDay), sources: L102BBIS_SOURCES[texte.tag] }
}

const L102C_SOURCES: Versions<L102C.Texte> = {
  Lpfl102c2017_03_31: [art('LPF, art. L102 C (version 2017-2026)', 'LEGIARTI000033815236')],
  Lpfl102c2027_01_01: [art('LPF, art. L102 C', 'LEGIARTI000053189500')],
}

export type InvoiceStoragePlace = 'france' | 'eu' | 'mutual-assistance-country' | 'other-country'

const LIEU: Record<InvoiceStoragePlace, L102C.Lieu> = {
  france: L102C.Lieu.France(null),
  eu: L102C.Lieu.UnionEuropeenne(null),
  'mutual-assistance-country': L102C.Lieu.PaysConventionne(null),
  'other-country': L102C.Lieu.AutrePays(null),
}

/**
 * Where invoices issued and received may be stored (LPF L102 C): in France
 * always; abroad only electronically with immediate, complete online access
 * (download and use) and in a country bound to France by mutual assistance.
 * A storage place outside France, and any change of it, is declared with the
 * return of results (`declarePlace`).
 */
export function invoiceStoragePlace(input: { asOf: string; place: InvoiceStoragePlace; electronicWithOnlineAccess: boolean }): Dated<{ allowed: boolean; declarePlace: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L102C.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L102C.lieuDeStockage({ dateAppreciationIn: asOf, lieuIn: LIEU[input.place], electroniqueAvecAccesEnLigneIn: input.electronicWithOnlineAccess })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L102C_SOURCES[texte.tag], allowed: r.stockagePermis, declarePlace: r.declarationDuLieuRequise }
}

// Beneficiaries of an excess distribution (CGI 117, 1759)

const C1759_SOURCES: Versions<C1759.Texte> = {
  Cgi1759_2006_01_01: [art('CGI, art. 1759', 'LEGIARTI000035225961')],
}

/**
 * Fine on sums distributed to beneficiaries the company does not name
 * (CGI 1759): 100 % of the sums, 75 % when the company spontaneously showed
 * them in its return of results.
 */
export function undisclosedBeneficiaryFine(input: { asOf: string; sumsCents: number; declaredSpontaneously: boolean }): Dated<{ ratePercent: number; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = C1759.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1759.amende({ dateAppreciationIn: asOf, sommesIn: nonNegative(input.sumsCents, 'sumsCents'), declareesSpontanementIn: input.declaredSpontaneously })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C1759_SOURCES[texte.tag], ratePercent: percentOf(r.taux), fineCents: cents(r.amende) }
}

const C117_SOURCES: Versions<C117.Texte> = {
  Cgi117_2006_01_01: [art('CGI, art. 117', 'LEGIARTI000006307263'), art('CGI, art. 1759', 'LEGIARTI000035225961')],
}

/**
 * Excess distribution found by the administration (CGI 116, 117): the
 * company names the beneficiaries within thirty days of receiving the
 * request; on a refusal or no answer within that time, the CGI 1759 fine
 * applies to the sums whose beneficiary is not named. `answeredOn`: the day
 * of the answer; when there is none, any day after the deadline.
 */
export function excessDistributionBeneficiaries(input: {
  asOf: string
  requestReceived: string
  answeredOn: string
  refused: boolean
  unnamedCents: number
  declaredSpontaneously: boolean
}): Dated<{ deadline: string; fineApplies: boolean; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = C117.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C117.excedentDeDistribution({
    dateAppreciationIn: asOf,
    receptionDeLInvitationIn: day(input.requestReceived),
    dateDeReponseIn: day(input.answeredOn),
    refusIn: input.refused,
    sommesNonDesigneesIn: nonNegative(input.unnamedCents, 'unnamedCents'),
    declareesSpontanementIn: input.declaredSpontaneously,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C117_SOURCES[texte.tag], deadline: iso(r.dateLimite), fineApplies: r.penaliteApplicable, fineCents: cents(r.amende) }
}

// Electronic filing and payment (CGI 1649 quater B quater, 1681 septies, 1695 quater)

const C1649_ID: Record<Exclude<C1649.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi1649quaterbquater2022_01_01: 'LEGIARTI000044873162',
  Cgi1649quaterbquater2025_01_01: 'LEGIARTI000048826603',
  Cgi1649quaterbquater2025_02_16: 'LEGIARTI000051200695',
  Cgi1649quaterbquater2025_06_19: 'LEGIARTI000051764508',
  Cgi1649quaterbquater2027_01_01: 'LEGIARTI000053188914',
  Cgi1649quaterbquater2030_01_01: 'LEGIARTI000049473689',
}

export type ElectronicReturn =
  | 'corporate-tax'
  | 'business-profits'
  | 'vat'
  | 'cvae'
  | 'deb'
  | 'withholding-2777'
  | 'credits-2069-rci'
  | 'research-credit'
  | 'payroll-tax'
  | 'other'

const DECLARATION: Record<ElectronicReturn, C1649.Declaration> = {
  'corporate-tax': C1649.Declaration.ImpotSurLesSocietes(null),
  'business-profits': C1649.Declaration.BeneficesProfessionnels(null),
  vat: C1649.Declaration.TaxeSurLaValeurAjoutee(null),
  cvae: C1649.Declaration.CotisationSurLaValeurAjoutee(null),
  deb: C1649.Declaration.EtatRecapitulatif289B(null),
  'withholding-2777': C1649.Declaration.PrelevementsEtRetenues(null),
  'credits-2069-rci': C1649.Declaration.RecapitulativeReductionsEtCredits(null),
  'research-credit': C1649.Declaration.CreditImpotRecherche(null),
  'payroll-tax': C1649.Declaration.TaxeSurLesSalaires(null),
  other: C1649.Declaration.AutreDeclaration(null),
}

/**
 * Whether a return is filed electronically (CGI 1649 quater B quater): IS
 * and its annexes (I), BIC/BNC/BA (II), VAT until 2026 (III), CVAE until
 * 2029 (IV), the DEB until 2026 except for a company under the franchise
 * (V), the 2777 (IX), the 2069-RCI (XI), the research credit (XIII) and the
 * taxe sur les salaires (XIV). `other`: a return this article does not name
 * (false, which does not mean paper is allowed by another text). Filing by
 * another means: CGI 1738 (electronicFilingSurcharge).
 */
export function electronicFilingRequired(input: { asOf: string; return: ElectronicReturn; franchise?: boolean }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = C1649.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1649.declarationElectronique({ dateAppreciationIn: asOf, typeDeDeclarationIn: DECLARATION[input.return], franchiseIn: input.franchise ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1649 quater B quater', C1649_ID[texte.tag])], required: r.obligatoire }
}

const C1681_ID: Record<Exclude<C1681.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi1681septies2024_01_01: 'LEGIARTI000046900751',
  Cgi1681septies2025_06_19: 'LEGIARTI000051764486',
  Cgi1681septies2030_01_01: 'LEGIARTI000049473827',
}

export type ElectronicPaymentTax = 'corporate-tax' | 'payroll-tax' | 'cvae' | 'cfe' | 'withholding-2777' | 'vat' | 'other'

const IMPOSITION: Record<Exclude<ElectronicPaymentTax, 'vat'>, C1681.Imposition> = {
  'corporate-tax': C1681.Imposition.ImpotSurLesSocietes(null),
  'payroll-tax': C1681.Imposition.TaxeSurLesSalaires(null),
  cvae: C1681.Imposition.CotisationSurLaValeurAjoutee(null),
  cfe: C1681.Imposition.CotisationFonciereDesEntreprises(null),
  'withholding-2777': C1681.Imposition.PrelevementsEtRetenues(null),
  other: C1681.Imposition.AutreImposition(null),
}

/**
 * Whether a tax is paid by télérèglement: IS instalments and balance
 * (CGI 1681 septies, 4), taxe sur les salaires (5), CVAE until 2029 (3),
 * the 2777 levies (7), CFE only for the large companies of 1649 quater B
 * quater, I (1; `largeCompany`), and VAT until 2026 (CGI 1695 quater; from
 * 2027 the CIBS, not written here, so VAT is not applicable then). Paying
 * by another means: CGI 1738 (electronicFilingSurcharge).
 */
export function electronicPaymentRequired(input: { asOf: string; tax: ElectronicPaymentTax; largeCompany?: boolean }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  if (input.tax === 'vat') {
    const { texte } = C1695.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const r = C1695.telereglement({ dateAppreciationIn: asOf, taxeSurLeChiffreDAffairesIn: true })
    return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1695 quater', 'LEGIARTI000025170086')], required: r.obligatoire }
  }
  const { texte } = C1681.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1681.telereglement({ dateAppreciationIn: asOf, impositionIn: IMPOSITION[input.tax], contribuable1649QuaterBQuaterIn: input.largeCompany ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1681 septies', C1681_ID[texte.tag])], required: r.obligatoire }
}

// Company cars statement (CGI 54 bis) and the fine for documents (CGI 1729 B)

const C54BIS_SOURCES: Versions<C54Bis.Texte> = {
  Cgi54bis2022_01_01: [art('CGI, art. 54 bis', 'LEGIARTI000044873799')],
}

/**
 * A company taxed on its real profit (CGI 53 A; every company at IS) attaches
 * to its return of results the statement of the allocation of each passenger
 * car (CIBS L421-2) on its assets or whose costs it bore during the
 * exercice, and records benefits in kind explicitly in its accounts
 * (CGI 54 bis). Missing statement: lateDocumentFine (CGI 1729 B).
 */
export function vehicleStatementRequired(input: { asOf: string; realProfitTaxpayer: boolean; passengerCars: boolean; benefitsInKind: boolean }): Dated<{ statementRequired: boolean; benefitsRecordedExplicitly: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = C54Bis.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C54Bis.obligationsDeclaratives({
    dateAppreciationIn: asOf,
    contribuable53AIn: input.realProfitTaxpayer,
    vehiculesDeTourismeIn: input.passengerCars,
    avantagesEnNatureIn: input.benefitsInKind,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: C54BIS_SOURCES[texte.tag], statementRequired: r.etatDesVehicules, benefitsRecordedExplicitly: r.inscriptionExpliciteDesAvantages }
}

const C1729B_SOURCES: Versions<C1729B.Texte> = {
  Cgi1729b2021_08_26: [art('CGI, art. 1729 B (version 2021-2026)', 'LEGIARTI000043982240')],
  Cgi1729b2027_01_01: [art('CGI, art. 1729 B', 'LEGIARTI000054140358')],
}

export type FinedDocument = 'ordinary' | 'patronage-238-bis' | 'return-242-sexies' | 'statement-244-quater-b' | 'return-222-bis-second-year'

const DOCUMENT: Record<FinedDocument, C1729B.Document> = {
  ordinary: C1729B.Document.DocumentOrdinaire(null),
  'patronage-238-bis': C1729B.Document.Declaration238Bis(null),
  'return-242-sexies': C1729B.Document.Declaration242Sexies(null),
  'statement-244-quater-b': C1729B.Document.Etat244QuaterB(null),
  'return-222-bis-second-year': C1729B.Document.Declaration222BisDeuxiemeAnnee(null),
}

/**
 * Fine for a document due to the tax administration (other than the
 * returns of CGI 1728 and 1729) not filed in time: 150 €, 1 500 € for the
 * documents CGI 1729 B, 1 names; and for omissions or errors, 15 € each
 * (150 € for the 242 sexies return), 60 € to 10 000 € in all for the
 * documents filed together. None for a first offence of the year and the
 * three before, repaired spontaneously or within thirty days of a request
 * (`firstOffenceRepaired`). The company-car statement of CGI 54 bis is an
 * `ordinary` document.
 */
export function lateDocumentFine(input: { asOf: string; document: FinedDocument; notFiled: boolean; omissions: number; firstOffenceRepaired: boolean }): Dated<{
  notFiledCents: number
  perOmissionCents: number
  omissionsCents: number
  fineCents: number
}> {
  const asOf = day(input.asOf)
  const { texte } = C1729B.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1729B.amende({
    dateAppreciationIn: asOf,
    documentIn: DOCUMENT[input.document],
    defautDeProductionIn: input.notFiled,
    omissionsIn: whole(input.omissions, 'omissions'),
    premiereInfractionRepareeIn: input.firstOffenceRepaired,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: C1729B_SOURCES[texte.tag],
    notFiledCents: cents(r.amendeDefautDeProduction), perOmissionCents: cents(r.amendeParOmission), omissionsCents: cents(r.amendeOmissions), fineCents: cents(r.amende),
  }
}

// VAT existence declaration (CGI 286, I, 1°)

const C286_ID: Record<Exclude<C286.Texte['tag'], 'AucunTexte'>, string> = {
  Cgi286_2022_01_01: 'LEGIARTI000042914666',
  Cgi286_2025_01_01: 'LEGIARTI000048826983',
  Cgi286_2025_02_16: 'LEGIARTI000051203262',
  Cgi286_2025_06_19: 'LEGIARTI000051764897',
  Cgi286_2026_02_21: 'LEGIARTI000053546765',
  Cgi286_2026_06_27: 'LEGIARTI000054337091',
}

/**
 * A person liable to VAT files the declaration of the start of its
 * operations within fifteen days of starting (CGI 286, I, 1°), and a
 * declaration at the cessation. `startOfOperations`: the first day of the
 * operations.
 */
export function vatExistenceDeadline(input: { asOf: string; startOfOperations: string }): Dated<{ deadline: string; cessationDeclarationRequired: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = C286.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C286.declarationDExistence({ dateAppreciationIn: asOf, commencementDesOperationsIn: day(input.startOfOperations) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 286, I, 1°', C286_ID[texte.tag])], deadline: iso(r.dateLimite), cessationDeclarationRequired: r.declarationDeCessation }
}

// Associé current account and distributions (C. com. L227-12, L225-43, L232-12)

const L22712_SOURCES: Versions<L22712.Texte> = {
  Ccoml22712_2000_09_21: [art('Code de commerce, art. L227-12', 'LEGIARTI000006227093'), art('Code de commerce, art. L225-43', 'LEGIARTI000020465599')],
}

export type DirectorRelation = 'self' | 'spouse' | 'ascendant' | 'descendant' | 'nominee'
export type DirectorOperation = 'loan' | 'overdraft' | 'guarantee' | 'other'

const LIEN: Record<DirectorRelation, L22543.Lien> = {
  self: L22543.Lien.LuiMeme(null),
  spouse: L22543.Lien.Conjoint(null),
  ascendant: L22543.Lien.Ascendant(null),
  descendant: L22543.Lien.Descendant(null),
  nominee: L22543.Lien.PersonneInterposee(null),
}

const OPERATION: Record<DirectorOperation, L22543.Operation> = {
  loan: L22543.Operation.Emprunt(null),
  overdraft: L22543.Operation.Decouvert(null),
  guarantee: L22543.Operation.CautionOuAval(null),
  other: L22543.Operation.AutreOperation(null),
}

/**
 * Whether an SAS may not lend to its président or dirigeants (or their
 * spouse, ascendants, descendants, nominees), let their current account go
 * into debit (`overdraft`: an associé-président current account 455 in
 * debit at any time), or guarantee their debts (C. com. L227-12 with
 * L225-43): forbidden on pain of nullity, unless the director is a legal
 * person or the company is a bank and the operation is current business on
 * normal terms. Using company funds this way can also be an abus de biens
 * sociaux (L242-6, 3°, applied to the SAS by L244-1).
 */
export function isForbiddenDirectorLoan(input: { asOf: string; legalPersonDirector: boolean; relation: DirectorRelation; operation: DirectorOperation; currentBankingOperation?: boolean }): Dated<{ forbidden: boolean; contractVoid: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L22712.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L22712.operationInterdite({
    dateAppreciationIn: asOf,
    personneMoraleIn: input.legalPersonDirector,
    lienIn: LIEN[input.relation],
    operationIn: OPERATION[input.operation],
    operationCouranteBancaireIn: input.currentBankingOperation ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L22712_SOURCES[texte.tag], forbidden: r.interdite, contractVoid: r.nulliteDuContrat }
}

const L23212_SOURCES: Versions<L23212.Texte> = {
  Ccoml23212_2000_09_21: [art('Code de commerce, art. L232-12', 'LEGIARTI000006229031')],
}

/**
 * Interim dividend (C. com. L232-12, second paragraph): allowed before the
 * accounts are approved only on a balance sheet certified by a commissaire
 * aux comptes showing a profit, and within that profit (after losses,
 * reserves and plus retained earnings, as the caller computes it) less the
 * interim dividends already paid; otherwise a fictitious dividend.
 */
export function interimDividendAllowed(input: { asOf: string; certifiedBalanceSheet: boolean; profitCents: number; alreadyPaidCents: number; interimCents: number }): Dated<{ ceilingCents: number; allowed: boolean; fictitious: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L23212.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23212.acompteSurDividendes({
    dateAppreciationIn: asOf,
    bilanCertifieIn: input.certifiedBalanceSheet,
    beneficeIn: money(input.profitCents, 'profitCents'),
    acomptesDejaDistribuesIn: nonNegative(input.alreadyPaidCents, 'alreadyPaidCents'),
    acompteIn: nonNegative(input.interimCents, 'interimCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L23212_SOURCES[texte.tag], ceilingCents: cents(r.plafond), allowed: r.permis, fictitious: r.dividendeFictif }
}

/**
 * Dividend after the approval of the accounts (C. com. L232-12, first
 * paragraph): allowed within the distributable sums (L232-11); beyond them,
 * or without approved accounts, a fictitious dividend.
 */
export function dividendAllowed(input: { asOf: string; accountsApproved: boolean; distributableCents: number; dividendCents: number }): Dated<{ allowed: boolean; fictitious: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L23212.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L23212.dividende({
    dateAppreciationIn: asOf,
    comptesApprouvesIn: input.accountsApproved,
    sommesDistribuablesIn: money(input.distributableCents, 'distributableCents'),
    dividendeIn: nonNegative(input.dividendCents, 'dividendCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: L23212_SOURCES[texte.tag], allowed: r.permis, fictitious: r.dividendeFictif }
}

// IR-PME statement (CGI ann. III art. 46 AI bis)

const A46AIBIS_SOURCES: Versions<A46AIBis.Texte> = {
  Cgian346aibis2016_07_23: [art('CGI, annexe III, art. 46 AI bis, I (version 2016-2024)', 'LEGIARTI000032924542')],
  Cgian346aibis2024_12_06: [art('CGI, annexe III, art. 46 AI bis, I (version 2024-2025)', 'LEGIARTI000050743566')],
  Cgian346aibis2025_06_19: [art('CGI, annexe III, art. 46 AI bis, I', 'LEGIARTI000051762587')],
}

export type ShareListing = 'unlisted' | 'multilateral-trading-facility' | 'other-market'

const ADMISSION: Record<ShareListing, A46AIBis.Admission> = {
  unlisted: A46AIBis.Admission.AucuneAdmission(null),
  'multilateral-trading-facility': A46AIBis.Admission.SystemeMultilateralDeNegociation(null),
  'other-market': A46AIBis.Admission.AutreMarche(null),
}

/** What the individual statement mentions (CGI ann. III 46 AI bis, I, 1, a to e). */
export const SME_SUBSCRIPTION_STATEMENT_MENTIONS = [
  'purpose: application of CGI art. 199 terdecies-0 A',
  'company name, corporate purpose and registered office',
  'identity and address of the subscriber',
  'number of shares subscribed, amount and date of the subscription',
  'date and amount of each payment for the initial capital or the capital increase',
] as const

/**
 * Individual statement a company gives a subscriber to its capital for the
 * IR-PME reduction (CGI 199 terdecies-0 A; CGI ann. III 46 AI bis, I): due
 * when its shares are on no market and the subscription meets the A and C
 * of 199 terdecies-0 A, I (`eligibleSubscription`) or the company is a
 * holding of its D; on a multilateral trading facility, when it published
 * no prospectus with its commitment, or as a holding of the D when the
 * subscriber asks. The statement carries SME_SUBSCRIPTION_STATEMENT_MENTIONS
 * and says, for each condition of the A and C, whether it is met; a holding
 * of the D adds its own subscriptions of the exercice. No text sets a
 * delivery date (`deadlineSetByLaw: false`). The conditions themselves and
 * their numbering on the forms (A1a to C10) are not in this article.
 */
export function smeSubscriptionStatement(input: {
  asOf: string
  listing: ShareListing
  eligibleSubscription: boolean
  holdingOfD?: boolean
  prospectusWithCommitment?: boolean
  subscriberAsked?: boolean
}): Dated<{
  required: boolean
  mentions: readonly string[]
  certifiesEachCondition: boolean
  holdingSubscriptions: boolean
  deadlineSetByLaw: boolean
}> {
  const asOf = day(input.asOf)
  const { texte } = A46AIBis.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = A46AIBis.etatIndividuel({
    dateAppreciationIn: asOf,
    admissionIn: ADMISSION[input.listing],
    souscriptionEligibleIn: input.eligibleSubscription,
    societeDuDIn: input.holdingOfD ?? false,
    prospectusAvecEngagementIn: input.prospectusWithCommitment ?? false,
    souscripteurAInformeIn: input.subscriberAsked ?? false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: A46AIBIS_SOURCES[texte.tag],
    required: r.etatRequis,
    mentions: r.mentionsDeLaSouscription ? SME_SUBSCRIPTION_STATEMENT_MENTIONS : [],
    certifiesEachCondition: r.conditionsPrecisees,
    holdingSubscriptions: r.souscriptionsDeLaSocieteDuD,
    deadlineSetByLaw: r.delaiFixeParLeTexte,
  }
}

// Conditions of the IR-PME reduction (CGI art. 199 terdecies-0 A, I, A and C)

const A199T0A_SOURCES: Versions<A199T0A.Texte> = {
  Cgi199terdecies0a2024_01_01: [art('CGI, art. 199 terdecies-0 A (version 2024-2025)', 'LEGIARTI000048844140')],
  Cgi199terdecies0a2025_02_16: [art('CGI, art. 199 terdecies-0 A (version 2025-2026)', 'LEGIARTI000051213428')],
  Cgi199terdecies0a2026_02_21: [art('CGI, art. 199 terdecies-0 A', 'LEGIARTI000053543691')],
}

/** The conditions of CGI 199 terdecies-0 A, I, A, 1° (a to c) and C (1° to 10°), as the état individuel lists them. */
export type SmeSubscriptionCondition = 'A1a' | 'A1b' | 'A1c' | 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C9' | 'C10'

/** A short French label of each condition, after the text of the article (CGI 199 terdecies-0 A, I). */
export const SME_SUBSCRIPTION_CONDITION_LABELS: Record<SmeSubscriptionCondition, string> = {
  A1a: 'Souscription en numéraire au capital initial de la société (A, 1°, a)',
  A1b: 'Souscription à une augmentation de capital d’une société dont le souscripteur n’est ni associé ni actionnaire (A, 1°, b)',
  A1c: 'Investissement de suivi d’un associé ou actionnaire, dans les conditions cumulatives du A, 1°, c',
  C1: 'Petite ou moyenne entreprise au sens de l’annexe I du règlement (UE) n° 651/2014 (C, 1°)',
  C2: 'Pas qualifiable d’entreprise en difficulté (C, 2°)',
  C3: 'Activité industrielle, commerciale, artisanale, agricole ou libérale, hors activités exclues (C, 3°)',
  C4: 'Au moment de l’investissement initial : aucun marché, ou moins de dix ans depuis l’enregistrement ou sept ans depuis la première vente commerciale, ou investissement initial supérieur à 50 % du chiffre d’affaires annuel moyen (C, 4°)',
  C5: 'Actifs non constitués de façon prépondérante de métaux précieux, œuvres d’art, objets de collection, antiquités, chevaux de course ou de concours, vins ou alcools (C, 5°)',
  C6: 'Siège de direction effective dans l’Union européenne ou l’Espace économique européen (C, 6°)',
  C7: 'Titres non admis aux négociations sur un marché réglementé ou un système multilatéral de négociation, sauf système multilatéral de PME (C, 7°)',
  C8: 'Soumise à l’impôt sur les bénéfices dans les conditions de droit commun (C, 8°)',
  C9: 'Au moins deux salariés à la clôture de l’exercice qui suit la souscription, un si inscrite à la chambre des métiers et de l’artisanat (C, 9°)',
  C10: 'Versements reçus au titre des souscriptions et aides au financement des risques n’excédant pas le plafond du C, 10°',
}

/**
 * The conditions of the IR-PME reduction (CGI 199 terdecies-0 A, I, A, 1°,
 * a to c, and C, 1° to 10°) in force on the day of the payment, in the order
 * of the text: those the état individuel of CGI ann. III art. 46 AI bis, I,
 * 1 says, for each one, are met or not. `paymentsCeilingCents`: the ceiling
 * of C, 10° (15 M€, 16.5 M€ from 2026-02-21). `deliveryDaySetByLaw`: no text
 * sets the day the company delivers the état (46 AI bis); a day such as
 * 15 April is a proposal, not the law. Versions from 2024-01-01.
 */
export function smeSubscriptionConditions(input: { asOf: string }): Dated<{
  conditions: { id: SmeSubscriptionCondition; label: string }[]
  paymentsCeilingCents: number
  deliveryDaySetByLaw: boolean
}> {
  const asOf = day(input.asOf)
  const { texte } = A199T0A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = A199T0A.conditionsCertifiees({ dateAppreciationIn: asOf })
  const statement = A46AIBis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte'
    ? null
    : A46AIBis.etatIndividuel({ dateAppreciationIn: asOf, admissionIn: ADMISSION.unlisted, souscriptionEligibleIn: true, societeDuDIn: false, prospectusAvecEngagementIn: false, souscripteurAInformeIn: false })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag,
    sources: [...A199T0A_SOURCES[texte.tag], ...(statement ? [art('CGI, annexe III, art. 46 AI bis, I', 'LEGIARTI000051762587')] : [])],
    conditions: r.conditions.map((c) => ({ id: c.tag as SmeSubscriptionCondition, label: SME_SUBSCRIPTION_CONDITION_LABELS[c.tag as SmeSubscriptionCondition] })),
    paymentsCeilingCents: cents(r.plafondDesVersements),
    deliveryDaySetByLaw: statement ? statement.delaiFixeParLeTexte : false,
  }
}

export interface SmeSubscriptionAnswers {
  /** Day of the payment. */
  asOf: string
  /** Subscription to the initial capital, or to a capital increase. */
  origin: 'incorporation' | 'increase'
  /** The subscriber was already an associé or shareholder before the increase (A, 1°, b and c). */
  subscriberAlreadyAssociate: boolean
  /** A, 1°, c: the three cumulative conditions of a follow-on investment. Default false. */
  followOn?: { firstInvestmentReduced: boolean; plannedInBusinessPlan: boolean; notBecomeLinked: boolean }
  /** C, 1° to 3°, 5° to 8°: what the company states. */
  sme: boolean
  notInDifficulty: boolean
  eligibleActivity: boolean
  /** C, 4°, a to c, at the time of the initial investment. */
  market: { noMarket: boolean; lessThanTenOrSevenYears: boolean; initialInvestmentOverHalfTurnover: boolean }
  assetsNotMainlyExcluded: boolean
  seatInEuOrEea: boolean
  sharesNotListed: boolean
  ordinaryProfitTax: boolean
  /** C, 9°: employees at the closing of the exercice after the subscription; registered with the chambre des métiers. */
  employeesAtClosing: number
  craftsChamberRegistered: boolean
  /** C, 10°: total payments received for the subscriptions of I and VI and risk-finance aid. */
  paymentsAndAidReceivedCents: number
}

/**
 * Whether each condition of CGI 199 terdecies-0 A, I, A, 1° and C is met for
 * one subscription, from the company's answers: A1a for the initial
 * capital, A1b for an increase by a subscriber who was not an associé, A1c
 * for a follow-on investment (the three cumulative conditions); C4 when one
 * of a to c holds; C9 two employees (one when registered with the chambre
 * des métiers); C10 payments and aid within the ceiling. `reductionOpen`:
 * one condition of the A and all those of the C met (the rate and ceiling
 * of the reduction, the holding companies of the D and the holding period
 * are not written).
 */
export function smeSubscriptionEligibility(input: SmeSubscriptionAnswers): Dated<{
  conditions: { id: SmeSubscriptionCondition; label: string; met: boolean }[]
  conditionsOfA: boolean
  conditionsOfC: boolean
  reductionOpen: boolean
}> {
  const asOf = day(input.asOf)
  const { texte } = A199T0A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isSafeInteger(input.employeesAtClosing) || input.employeesAtClosing < 0) throw new RangeError(`employeesAtClosing must be a whole number, got ${input.employeesAtClosing}`)
  const S = A199T0A.Souscription
  const r = A199T0A.conditionsDeLaSouscription({
    dateAppreciationIn: asOf,
    souscriptionIn: input.origin === 'incorporation' ? S.CapitalInitial(null) : S.AugmentationDeCapital(null),
    souscripteurDejaAssocieIn: input.subscriberAlreadyAssociate,
    premierInvestissementAvecReductionIn: input.followOn?.firstInvestmentReduced ?? false,
    suiviPrevuAuPlanDEntrepriseIn: input.followOn?.plannedInBusinessPlan ?? false,
    societeNonDevenueLieeIn: input.followOn?.notBecomeLinked ?? false,
    petiteOuMoyenneEntrepriseIn: input.sme,
    pasEnDifficulteIn: input.notInDifficulty,
    activiteEligibleIn: input.eligibleActivity,
    aucunMarcheIn: input.market.noMarket,
    marcheDepuisMoinsDeDixOuSeptAnsIn: input.market.lessThanTenOrSevenYears,
    investissementInitialSuperieurALaMoitieDuChiffreDAffairesIn: input.market.initialInvestmentOverHalfTurnover,
    actifsNonPreponderantsIn: input.assetsNotMainlyExcluded,
    siegeDansLUnionOuLEeeIn: input.seatInEuOrEea,
    titresNonAdmisIn: input.sharesNotListed,
    impotSurLesBeneficesDeDroitCommunIn: input.ordinaryProfitTax,
    salariesALaClotureIn: BigInt(input.employeesAtClosing),
    inscriteALaChambreDesMetiersIn: input.craftsChamberRegistered,
    versementsEtAidesRecusIn: money(input.paymentsAndAidReceivedCents, 'paymentsAndAidReceivedCents'),
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: A199T0A_SOURCES[texte.tag],
    conditions: r.conditions.map((c) => {
      const id = c.conditionDuTexte.tag as SmeSubscriptionCondition
      return { id, label: SME_SUBSCRIPTION_CONDITION_LABELS[id], met: c.remplie }
    }),
    conditionsOfA: r.conditionsDuA,
    conditionsOfC: r.conditionsDuC,
    reductionOpen: r.reductionOuverte,
  }
}

// Bank account of a commerçant (C. com. L123-24)

/** Every commerçant (natural person or commercial company, an SAS included) opens an account with a credit institution or the postal cheque office (C. com. L123-24). */
export function bankAccountRequired(input: { asOf: string; merchant: boolean }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = L12324.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = L12324.compteBancaire({ dateAppreciationIn: asOf, commercantIn: input.merchant })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('Code de commerce, art. L123-24', 'LEGIARTI000006219343')], required: r.compteObligatoire }
}

// Aliases of the functions above, under other names.

/** Same as invoiceStorageIntegrity (LPF L102 B bis). */
export const invoiceIntegrityRequired = invoiceStorageIntegrity
/** Same as invoiceStoragePlace (LPF L102 C). */
export const invoiceStoragePlaceRule = invoiceStoragePlace
/** Same as computerisedAccountsAudit (LPF L13, IV). */
export const computerisedProcessingDocumentation = computerisedAccountsAudit
