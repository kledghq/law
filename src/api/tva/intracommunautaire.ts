/**
 * Trade with other EU member states: the états récapitulatifs of intra-EU
 * supplies of goods and of services (déclaration européenne de services),
 * their deadlines and fines, the registers of goods moved between member
 * states, the customer treated as taxable for the place of services, the
 * one-stop shop of non-EU taxable persons, and the refund of VAT paid in
 * another member state. CGI art. 289 B, 1788 A, 259-0, 286 quater, 289 D,
 * 298 sexdecies F; CGI ann. III art. 96 K and 96 N; CGI ann. II art. 242-0
 * R, T and U; from 2027 CIBS art. L216-42 and L216-43.
 */

import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Cgi289B from '../../generated/Cgi_289_b.js'
import * as Cgian396K from '../../generated/Cgian3_96_k.js'
import * as Cgian396N from '../../generated/Cgian3_96_n.js'
import * as Cgi1788A from '../../generated/Cgi_1788_a.js'
import * as Cgi2590 from '../../generated/Cgi_259_0.js'
import * as Cgi298SexdeciesF from '../../generated/Cgi_298_sexdecies_f.js'
import * as Cgi286Quater from '../../generated/Cgi_286_quater.js'
import * as CibsL21642 from '../../generated/Cibs_l216_42.js'
import * as CibsL21643 from '../../generated/Cibs_l216_43.js'
import * as Cgi289D from '../../generated/Cgi_289_d.js'
import * as Cgian2242R from '../../generated/Cgian2_242_0_r.js'
import * as Cgian2242T from '../../generated/Cgian2_242_0_t.js'
import * as Cgian2242U from '../../generated/Cgian2_242_0_u.js'

type Held<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

const CGI_289_B_IDS: Record<Held<Cgi289B.Texte>, string> = {
  Cgi289b2022_01_01: 'LEGIARTI000044983758',
  Cgi289b2023_01_01: 'LEGIARTI000046872977',
  Cgi289b2025_01_01: 'LEGIARTI000048826837',
}
const CGIAN3_96_K = 'LEGIARTI000045131930'
const CGIAN3_96_N = 'LEGIARTI000022497135'

// États récapitulatifs (CGI art. 289 B; CGI ann. III art. 96 K and 96 N)

/**
 * An operation as CGI art. 289 B, I sorts it:
 * - `intraEuSupply`: a supply of goods exempt under art. 262 ter, I;
 * - `callOffStock`: goods sent to a customer under the call-off stock
 *   arrangement (art. 256, III bis);
 * - `serviceTaxedAtCustomer`: a service whose customer owes the VAT in
 *   another member state (Directive 2006/112/CE art. 196);
 * - `other`: any other operation.
 */
export type EuStatementOperation = 'intraEuSupply' | 'callOffStock' | 'serviceTaxedAtCustomer' | 'other'

export interface EuStatementInput {
  /** Day of the operation. */
  asOf: string
  operation: EuStatementOperation
  /** The company is identified for VAT (it has a VAT number). */
  vatIdentified: boolean
  /** Under the franchise of CGI art. 293 B, of art. 293 B bis; default false. */
  franchise293B?: boolean
  franchise293Bbis?: boolean
  /**
   * The day that picks the month of the statement: the day the VAT became
   * chargeable in the other member state for the amount of an operation,
   * the day an adjustment of art. 272 was notified to the customer when
   * `adjustment` is true. Default `asOf`.
   */
  monthDay?: string
  adjustment?: boolean
}

export interface EuStatement {
  /** Which statement the operation goes on, none when null. */
  statement: 'goods' | 'services' | null
  /** First day of the month the amount is declared for (II, 3° and 5°; III, 3° and 4°). */
  declaredMonth: string
  /** Last day to file it: the tenth working day of the next month (ann. III 96 K, goods; 96 N, services); null without a statement. */
  dueDate: string | null
  /** May be filed on paper (IV, A): the goods statement under 293 B in 2022, the services statement under 293 B from 2023 (and 293 B bis from 2025). */
  paperAllowed: boolean
  /** Goods statement: keep its documents until this day, six years after the operation (IV, B); null otherwise. */
  keepDocumentsUntil: string | null
}

/**
 * The état récapitulatif an operation with another member state calls for
 * (CGI art. 289 B): the statement of intra-EU supplies of goods (former
 * fiscal part of the DEB) or the déclaration européenne de services, the
 * month it declares the amount for, and its deadline (CGI ann. III art. 96 K
 * and 96 N: the tenth working day of the next month; a working day here is
 * any day but Sunday and the public holidays of C. trav. L3133-1, Saturday
 * counts). Kept after 2027-01-01: ordonnance 2025-1247, art. 15 maintains
 * 289 B until a decree under CIBS L216-46 takes it over. `applicable: false`
 * before 2022.
 */
export function euRecapitulativeStatement(input: EuStatementInput): Dated<EuStatement> {
  const asOf = day(input.asOf)
  const { texte } = Cgi289B.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const O = Cgi289B.Operation
  const operation = {
    intraEuSupply: O.LivraisonIntracommunautaireExoneree,
    callOffStock: O.BiensSousContratDeDepot,
    serviceTaxedAtCustomer: O.PrestationTaxeeChezLePreneur,
    other: O.AutreOperation,
  }[input.operation](null)
  const r = Cgi289B.etatRecapitulatif({
    dateAppreciationIn: asOf,
    operationIn: operation,
    identifieIn: input.vatIdentified,
    franchise293BIn: input.franchise293B ?? false,
    franchise293BBisIn: input.franchise293Bbis ?? false,
    montantIn: (input.adjustment ? Cgi289B.Montant.Regularisation : Cgi289B.Montant.MontantDeLOperation)(null),
    dateDuMoisDeclareIn: day(input.monthDay ?? input.asOf),
  })
  const sources: LawSource[] = [art('CGI, art. 289 B', CGI_289_B_IDS[texte.tag])]
  const statement = r.etatADeposer.tag === 'EtatDesLivraisonsDeBiens' ? 'goods' : r.etatADeposer.tag === 'EtatDesPrestationsDeServices' ? 'services' : null
  let dueDate: string | null = null
  if (statement === 'goods') {
    const k = Cgian396K.delaiDeTransmission({ dateAppreciationIn: r.moisDeclare })
    if (k.applicable) {
      dueDate = iso(k.dateLimite)
      sources.push(art('CGI, annexe III, art. 96 K', CGIAN3_96_K))
    }
  } else if (statement === 'services') {
    const n = Cgian396N.etatDesServices({ dateAppreciationIn: r.moisDeclare, identifieEnFranceIn: true, preneurRedevableDansUnAutreEtatIn: true, franchise293BIn: false })
    if (n.du) {
      dueDate = iso(n.dateLimite)
      sources.push(art('CGI, annexe III, art. 96 N', CGIAN3_96_N))
    }
  }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources,
    statement,
    declaredMonth: iso(r.moisDeclare),
    dueDate,
    paperAllowed: r.papierAdmis,
    keepDocumentsUntil: r.conservationJusquAu.tag === 'Present' ? iso(r.conservationJusquAu.value) : null,
  }
}

// Fines (CGI art. 1788 A)

const CGI_1788_A_IDS: Record<Held<Cgi1788A.Texte>, string> = {
  Cgi1788a2022_01_01: 'LEGIARTI000044983701',
  Cgi1788a2027_01_01: 'LEGIARTI000054566837',
  Cgi1788a2030_07_01: 'LEGIARTI000053294012',
}

/**
 * A breach CGI art. 1788 A fines:
 * - `statementLate`: an état récapitulatif not filed in time (1, a; repealed from 2030-07-01);
 * - `registersNotKept`: registers not kept or not shown (1, b);
 * - `statementErrors`: omissions or errors in the états (2, a, 15 € each, 1 500 € at most; repealed from 2030-07-01);
 * - `registerErrors`: omissions or errors in the registers (2, b, 15 € each);
 * - `informationBreach`: the duty to inform of CIBS L216-12 (2, c, 15 € each, from 2030-07-01);
 * - `shortagesOrSurpluses`: shortages or surpluses (3, 80 % of the computed VAT);
 * - `undeclaredVat`: VAT due and deductible not put on the return, the reverse charge in particular (4, 5 %).
 */
export type VatFineBreach = 'statementLate' | 'registersNotKept' | 'statementErrors' | 'registerErrors' | 'informationBreach' | 'shortagesOrSurpluses' | 'undeclaredVat'

export interface VatFineInput {
  /** Day of the breach (the period the statement or return is due for). */
  asOf: string
  breach: VatFineBreach
  /** statementLate: not filed within thirty days of a formal notice (1 500 €); default false. */
  formalNoticeIgnored?: boolean
  /** Number of omissions, errors or breaches (2); default 0. */
  count?: number
  /** shortagesOrSurpluses: VAT computed on the purchase value of similar goods or services. */
  computedVatCents?: number
  /** undeclaredVat: the deductible VAT not declared. */
  deductibleCents?: number
  /** undeclaredVat on a self-supply (art. 257; from 2027 CIBS L211-40 and L211-42): costs that bore no VAT in its base, and the base. */
  selfSupply?: boolean
  untaxedCostsCents?: number
  baseCents?: number
}

/**
 * The fine of CGI art. 1788 A for a breach of the VAT formalities of
 * intra-EU trade (états récapitulatifs, registers) and for VAT due and
 * deductible left off the return (the reverse charge), in cents.
 * `provided: false` when the version of the day has no such fine.
 * `applicable: false` before 2022.
 */
export function vatFormalityFine(input: VatFineInput): Dated<{ provided: boolean; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi1788A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const n = input.count ?? 0
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`count must be a whole number, got ${n}`)
  const M = Cgi1788A.Manquement
  const breach = {
    statementLate: M.EtatNonProduit,
    registersNotKept: M.RegistresNonTenus,
    statementErrors: M.OmissionDansLesEtats,
    registerErrors: M.OmissionDansLesRegistres,
    informationBreach: M.ManquementALInformation,
    shortagesOrSurpluses: M.ManquantsOuExcedents,
    undeclaredVat: M.TaxeNonMentionnee,
  }[input.breach](null)
  const r = Cgi1788A.amende({
    dateAppreciationIn: asOf,
    manquementIn: breach,
    miseEnDemeureSansEffetIn: input.formalNoticeIgnored ?? false,
    nombreDeManquementsIn: BigInt(n),
    taxeCalculeeIn: money(input.computedVatCents ?? 0, 'computedVatCents'),
    sommeDeductibleIn: money(input.deductibleCents ?? 0, 'deductibleCents'),
    livraisonASoiMemeIn: input.selfSupply ?? false,
    coutsNonGrevesIn: money(input.untaxedCostsCents ?? 0, 'untaxedCostsCents'),
    baseDImpositionIn: money(input.baseCents ?? 0, 'baseCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1788 A', CGI_1788_A_IDS[texte.tag])], provided: r.prevue, fineCents: cents(r.amende) }
}

// Customer treated as taxable for the place of services (CGI art. 259-0)

/**
 * Whether the customer of a service counts as a taxable person for the
 * place-of-supply rules of CGI art. 259 to 259 D (CGI art. 259-0): a taxable
 * person for every service it receives, and a non-taxable legal person
 * identified for VAT. `applicable: false` before 2010 and from 2027-01-01,
 * when the CIBS rules (L211-72 to L211-74) take over; they are not written
 * here.
 */
export function serviceCustomerTreatedAsTaxable(input: {
  /** Day of the service. */
  asOf: string
  customer: 'taxable' | 'nonTaxableLegalPerson' | 'individual'
  /** A non-taxable legal person holds a VAT number; default false. */
  vatIdentified?: boolean
}): Dated<{ treatedAsTaxable: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi2590.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const P = Cgi2590.Preneur
  const r = Cgi2590.preneurAssujetti({
    dateAppreciationIn: asOf,
    preneurIn: { taxable: P.Assujetti, nonTaxableLegalPerson: P.PersonneMoraleNonAssujettie, individual: P.Particulier }[input.customer](null),
    identifieIn: input.vatIdentified ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 259-0', 'LEGIARTI000021642730')], treatedAsTaxable: r.considereCommeAssujetti }
}

// One-stop shop of taxable persons not established in the EU (CGI art. 298 sexdecies F)

const CGI_298_SEXDECIES_F = 'LEGIARTI000042887609'

export interface NonUnionOss {
  /** The supplier may use the non-Union scheme for the service (1). */
  eligible: boolean
  /** The calendar quarter of its return (5). */
  periodStart: string
  periodEnd: string
  /** The quarterly return is filed even when no service was supplied (5). */
  returnEvenWithoutSupplies: boolean
  /** The register of its operations is kept until this day (9: ten years from 31 December of the year); null from 2027, when the 9 is repealed. */
  registerKeptUntil: string | null
}

/**
 * The special scheme of CGI art. 298 sexdecies F for a taxable person
 * established neither by its seat nor by a permanent establishment in the
 * EU that supplies services to non-taxable persons of the member states
 * (non-Union OSS). A company established in France never qualifies: its
 * scheme is the Union one (ossScheme). Its 1 to 8 bis are maintained after
 * 2027-01-01 (ordonnance 2025-1247, art. 15), not its 9 (the register).
 * `applicable: false` before 2021-07-01.
 */
export function nonUnionOssScheme(input: {
  /** Day of the service. */
  asOf: string
  establishedInEu: boolean
  /** The customer is a non-taxable person established, domiciled or residing in a member state; default true. */
  customerNonTaxableInEu?: boolean
}): Dated<NonUnionOss> {
  const asOf = day(input.asOf)
  const { texte } = Cgi298SexdeciesF.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi298SexdeciesF.regimeParticulier({ dateAppreciationIn: asOf, etabliDansLUnionIn: input.establishedInEu, destinataireNonAssujettiDansLUnionIn: input.customerNonTaxableInEu ?? true })
  const reg = Cgi298SexdeciesF.registre({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 298 sexdecies F', CGI_298_SEXDECIES_F)],
    eligible: r.peutSePrevaloir,
    periodStart: iso(r.debutPeriode),
    periodEnd: iso(r.finPeriode),
    returnEvenWithoutSupplies: r.declarationMemeSansOperation,
    registerKeptUntil: reg.prevu ? iso(reg.conservationJusquAu) : null,
  }
}

/**
 * Last day a later return of the non-Union scheme may correct a return:
 * three years after the day the return was due (CGI art. 298 sexdecies F,
 * 5 bis). `asOf` is the day of the correcting return; `initialDueDate` the
 * day the corrected return was due (not set by the CGI: Directive
 * 2006/112/CE art. 369 septies, the end of the month after the quarter).
 */
export function nonUnionOssCorrectionDeadline(input: { asOf: string; initialDueDate: string }): Dated<{ lastDay: string; inTime: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi298SexdeciesF.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi298SexdeciesF.modificationDeclaration({ dateAppreciationIn: asOf, dateLimiteInitialeIn: day(input.initialDueDate) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 298 sexdecies F, 5 bis', CGI_298_SEXDECIES_F)], lastDay: iso(r.dateLimiteModification), inTime: r.dansLeDelai }
}

// Registers of goods moved between member states (CGI art. 286 quater; CIBS art. L216-42 and L216-43)

/**
 * A movement of goods that may call for a register:
 * - `sentForTemporaryUseOrWorks`: own goods sent to another member state for
 *   temporary use or for works (CGI 256, III, a and b; CIBS L211-114);
 * - `callOffStockSent`, `callOffStockReceived`: the call-off stock
 *   arrangement (CGI 256, III bis; CIBS L211-119);
 * - `processing`: goods received for work under contract (façonnier; CIBS L211-49);
 * - `worksOnGoodsReceived`: works or expertise on goods sent from another
 *   member state by a taxable person identified there (CIBS L211-115).
 */
export type EuRegisterSituation = 'sentForTemporaryUseOrWorks' | 'callOffStockSent' | 'callOffStockReceived' | 'processing' | 'worksOnGoodsReceived'

const CIBS_L216_42_IDS: Record<Held<CibsL21642.Texte>, string> = { Cibsl21642_2027_01_01: 'LEGIARTI000054525370', Cibsl21642_2028_07_01: 'LEGIARTI000054592997' }
const CIBS_L216_43_IDS: Record<Held<CibsL21643.Texte>, string> = { Cibsl21643_2027_01_01: 'LEGIARTI000054525368', Cibsl21643_2027_07_01: 'LEGIARTI000054593132' }

/**
 * Whether the company keeps a register for a movement of goods with another
 * member state: CGI art. 286 quater (its I, goods sent and call-off stock,
 * until 2026-12-31; its II, processing and works, maintained after it by
 * ordonnance 2025-1247, art. 15), and from 2027 CIBS art. L216-42 (goods
 * sent) and L216-43 (goods received). The content of the registers (ann. IV
 * art. 41 bis to 41 quinquies; from 2027 a decree under L216-41) is not
 * written. `applicable: false` before 2020.
 */
export function euGoodsRegister(input: { asOf: string; situation: EuRegisterSituation }): Dated<{ required: boolean }> {
  const asOf = day(input.asOf)
  const t286 = Cgi286Quater.texteApplicable({ dateAppreciationIn: asOf }).texte
  const t42 = CibsL21642.texteApplicable({ dateAppreciationIn: asOf }).texte
  const t43 = CibsL21643.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t286.tag === 'AucunTexte' && t42.tag === 'AucunTexte' && t43.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const sources: LawSource[] = []
  const versions: string[] = []
  let required = false
  if (t286.tag !== 'AucunTexte') {
    const S = Cgi286Quater.Situation
    const situation = {
      sentForTemporaryUseOrWorks: S.BiensExpediesPourUtilisationTemporaireOuTravaux,
      callOffStockSent: S.StocksSousContratDeDepotTransferes,
      callOffStockReceived: S.StocksSousContratDeDepotRecus,
      processing: S.Faconnier,
      worksOnGoodsReceived: S.TravauxSurBiensRecusDUnAutreEtat,
    }[input.situation](null)
    if (Cgi286Quater.registre({ dateAppreciationIn: asOf, situationIn: situation }).du) {
      required = true
      sources.push(art('CGI, art. 286 quater', 'LEGIARTI000041467592'))
      versions.push(t286.tag)
    }
  }
  if (t42.tag !== 'AucunTexte' && (input.situation === 'sentForTemporaryUseOrWorks' || input.situation === 'callOffStockSent')) {
    const T = CibsL21642.Transport
    const transport = (input.situation === 'sentForTemporaryUseOrWorks' ? T.PresenceTemporaire : T.StocksSousContratDeDepot)(null)
    if (CibsL21642.registre({ dateAppreciationIn: asOf, transportIn: transport }).du) {
      required = true
      sources.push(art('CIBS, art. L216-42', CIBS_L216_42_IDS[t42.tag]))
      versions.push(t42.tag)
    }
  }
  if (t43.tag !== 'AucunTexte' && input.situation !== 'sentForTemporaryUseOrWorks' && input.situation !== 'callOffStockSent') {
    const B = CibsL21643.BiensRecus
    const goods = { callOffStockReceived: B.StocksSousContratDeDepot, processing: B.TravailAFacon, worksOnGoodsReceived: B.PerfectionnementIntraEuropeen }[input.situation](null)
    if (CibsL21643.registre({ dateAppreciationIn: asOf, biensIn: goods }).du) {
      required = true
      sources.push(art('CIBS, art. L216-43', CIBS_L216_43_IDS[t43.tag]))
      versions.push(t43.tag)
    }
  }
  if (!required) {
    const held = [t286, t42, t43].filter((t) => t.tag !== 'AucunTexte').map((t) => t.tag)
    return { applicable: true, asOf: input.asOf, version: held.join('+'), sources: registerSources(asOf), required: false }
  }
  return { applicable: true, asOf: input.asOf, version: versions.join('+'), sources, required }
}

function registerSources(asOf: ReturnType<typeof day>): LawSource[] {
  const out: LawSource[] = []
  if (Cgi286Quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag !== 'AucunTexte') out.push(art('CGI, art. 286 quater', 'LEGIARTI000041467592'))
  const t42 = CibsL21642.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t42.tag !== 'AucunTexte') out.push(art('CIBS, art. L216-42', CIBS_L216_42_IDS[t42.tag]))
  const t43 = CibsL21643.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (t43.tag !== 'AucunTexte') out.push(art('CIBS, art. L216-43', CIBS_L216_43_IDS[t43.tag]))
  return out
}

// Refund of VAT paid in another member state (CGI art. 289 D; CGI ann. II art. 242-0 R, T and U)

export interface EuVatRefundInput {
  /** Last day of the refund period. */
  asOf: string
  /** First day of the refund period. */
  periodStart: string
  /** VAT claimed for the period. */
  vatCents: number
  /** The company has its seat or a permanent establishment in France; default true. */
  establishedInFrance?: boolean
  /** Base of one invoice or import document, to know whether its copy is attached; and whether it is for fuel. */
  invoiceBaseCents?: number
  fuel?: boolean
}

export interface EuVatRefund {
  /** A company established in France claims through the French portal (CGI art. 289 D). */
  canClaim: boolean
  /** Last day to file the claim: 30 September of the year after the period (242-0 R, I). */
  lastDay: string
  /** The period is between three calendar months and a calendar year, or the rest of a year (242-0 T). */
  periodAllowed: boolean
  /** Least VAT a claim may cover: 400 €, or 50 € for a year or its rest (242-0 U); and whether `vatCents` reaches it. */
  minimumCents: number
  minimumReached: boolean
  /** The copy of the invoice is attached: base of 1 000 € or more, 250 € for fuel (242-0 R, II); null without `invoiceBaseCents`. */
  copyRequired: boolean | null
}

/**
 * The claim for a refund of VAT paid in another member state where the
 * company is not registered (hotels, fairs, fuel), filed through the French
 * portal (CGI art. 289 D, maintained after 2027 by ordonnance 2025-1247,
 * art. 15). Deadline, period, minimum and copies are those of Directive
 * 2008/9/CE (art. 15 to 17), which the state of refund applies; this gives
 * them as France transposes them for claims made to it (CGI ann. II art.
 * 242-0 R, T and U): the same in every member state, but the state of
 * refund's own text decides. `applicable: false` before 2018-10-10.
 */
export function euVatRefundClaim(input: EuVatRefundInput): Dated<EuVatRefund> {
  const asOf = day(input.asOf)
  const tD = Cgi289D.texteApplicable({ dateAppreciationIn: asOf }).texte
  const tR = Cgian2242R.texteApplicable({ dateAppreciationIn: asOf }).texte
  const tT = Cgian2242T.texteApplicable({ dateAppreciationIn: asOf }).texte
  const tU = Cgian2242U.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (tD.tag === 'AucunTexte' || tR.tag === 'AucunTexte' || tT.tag === 'AucunTexte' || tU.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const d = Cgi289D.demande({ dateAppreciationIn: asOf, etabliEnFranceIn: input.establishedInFrance ?? true })
  const r = Cgian2242R.demande({ dateAppreciationIn: asOf, baseDImpositionIn: money(input.invoiceBaseCents ?? 0, 'invoiceBaseCents'), carburantIn: input.fuel ?? false })
  const t = Cgian2242T.periode({ dateAppreciationIn: asOf, debutIn: day(input.periodStart) })
  const u = Cgian2242U.montant({ dateAppreciationIn: asOf, taxeIn: money(input.vatCents, 'vatCents') })
  return {
    applicable: true,
    asOf: input.asOf,
    version: [tD.tag, tR.tag, tT.tag, tU.tag].join('+'),
    sources: [
      art('CGI, art. 289 D', 'LEGIARTI000021642663'),
      art('CGI, annexe II, art. 242-0 R', 'LEGIARTI000037481380'),
      art('CGI, annexe II, art. 242-0 T', 'LEGIARTI000022146954'),
      art('CGI, annexe II, art. 242-0 U', 'LEGIARTI000022146952'),
    ],
    canClaim: d.peutDemander,
    lastDay: iso(r.dateLimite),
    periodAllowed: t.admise,
    minimumCents: cents(u.seuil),
    minimumReached: u.atteint,
    copyRequired: input.invoiceBaseCents === undefined ? null : r.copieJointe,
  }
}
