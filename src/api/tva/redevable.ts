/**
 * Who owes French VAT and where: the person liable (reverse charge), import
 * VAT on the return, the 10 000 EUR threshold of EU distance sales, the
 * place of supply of services, and the one-stop shop of the Union. CGI art.
 * 283, 1695, 258 A, 259 and 259 D up to 2026, 298 sexdecies G; from 2027
 * the CIBS articles that take over (L215-5, L231-38, L217-7, L232-16,
 * L232-18, L211-92, L211-93).
 */

import { art, cents, day, iso, money, type Dated } from '../commun/common.js'
import * as Cgi283 from '../../generated/Cgi_283.js'
import * as Cgi1695 from '../../generated/Cgi_1695.js'
import * as Cgi258A from '../../generated/Cgi_258_a.js'
import * as Cgi259 from '../../generated/Cgi_259.js'
import * as Cgi259D from '../../generated/Cgi_259_d.js'
import * as Cgi298SexdeciesG from '../../generated/Cgi_298_sexdecies_g.js'
import * as Cgian441nonies from '../../generated/Cgian4_41_nonies.js'
import * as CibsL21130 from '../../generated/Cibs_l211_30.js'
import * as CibsL21131 from '../../generated/Cibs_l211_31.js'
import * as CibsL21192 from '../../generated/Cibs_l211_92.js'
import * as CibsL21193 from '../../generated/Cibs_l211_93.js'
import * as CibsL2155 from '../../generated/Cibs_l215_5.js'
import * as CibsL2177 from '../../generated/Cibs_l217_7.js'
import * as CibsL23138 from '../../generated/Cibs_l231_38.js'
import * as CibsL23216 from '../../generated/Cibs_l232_16.js'
import * as CibsL23218 from '../../generated/Cibs_l232_18.js'

// Person liable for the VAT (CGI art. 283; CIBS art. L215-5 and L231-38 from 2027)

const CGI_283_IDS = {
  Cgi283_2014_01_01: 'LEGIARTI000028418301',
  Cgi283_2016_01_01: 'LEGIARTI000031817232',
  Cgi283_2020_01_01: 'LEGIARTI000041471895',
  Cgi283_2020_12_31: 'LEGIARTI000042914996',
  Cgi283_2022_05_07: 'LEGIARTI000045765255',
  Cgi283_2023_12_31: 'LEGIARTI000048838530',
  Cgi283_2026_03_14: 'LEGIARTI000051214570',
} as const

/**
 * An operation taxable in France, as CGI art. 283 sorts them:
 * - `goods`: a supply of goods under no other case (1);
 * - `service_259a`: a service of art. 259 A (1);
 * - `service_b2b`: a service of art. 259, 1°, supplied to a taxable person (2);
 * - `other_service`: any other service;
 * - `intra_eu_acquisition` (2 bis), `triangular_supply` (2 ter), `industrial_gold` (2 quater);
 * - `energy`: gas, electricity, heat or cooling of art. 258, III (2 quinquies);
 *   `gas_or_electricity_resale`: those of its b, and the services tied to them;
 * - `waste` (2 sexies); `emission_allowances`, `guarantees_of_origin`,
 *   `capacity_guarantees`, `production_certificates` (2 septies);
 * - `telecoms` (2 octies); `construction_subcontracting` (2 nonies);
 *   `anti_fraud_order` (2 decies).
 */
export type VatLiableOperation =
  | 'goods'
  | 'service_259a'
  | 'service_b2b'
  | 'other_service'
  | 'intra_eu_acquisition'
  | 'triangular_supply'
  | 'industrial_gold'
  | 'energy'
  | 'gas_or_electricity_resale'
  | 'waste'
  | 'emission_allowances'
  | 'guarantees_of_origin'
  | 'capacity_guarantees'
  | 'production_certificates'
  | 'telecoms'
  | 'construction_subcontracting'
  | 'anti_fraud_order'

const CGI_283_CASE: Record<VatLiableOperation, { op: (v: null) => Cgi283.Operation; paragraph: string }> = {
  goods: { op: Cgi283.Operation.LivraisonDeBiens, paragraph: '1' },
  service_259a: { op: Cgi283.Operation.PrestationArticle259A, paragraph: '1' },
  service_b2b: { op: Cgi283.Operation.PrestationArticle259_1, paragraph: '2' },
  other_service: { op: Cgi283.Operation.AutrePrestation, paragraph: '1' },
  intra_eu_acquisition: { op: Cgi283.Operation.AcquisitionIntracommunautaire, paragraph: '2 bis' },
  triangular_supply: { op: Cgi283.Operation.LivraisonTriangulaire, paragraph: '2 ter' },
  industrial_gold: { op: Cgi283.Operation.OrIndustriel, paragraph: '2 quater' },
  energy: { op: Cgi283.Operation.EnergieArticle258III, paragraph: '2 quinquies' },
  gas_or_electricity_resale: { op: Cgi283.Operation.GazOuElectriciteArticle258IIIB, paragraph: '2 quinquies' },
  waste: { op: Cgi283.Operation.DechetsEtMatieresDeRecuperation, paragraph: '2 sexies' },
  emission_allowances: { op: Cgi283.Operation.QuotasDEmission, paragraph: '2 septies' },
  guarantees_of_origin: { op: Cgi283.Operation.GarantiesDOrigine, paragraph: '2 septies' },
  capacity_guarantees: { op: Cgi283.Operation.GarantiesDeCapacite, paragraph: '2 septies' },
  production_certificates: { op: Cgi283.Operation.CertificatsDeProduction, paragraph: '2 septies' },
  telecoms: { op: Cgi283.Operation.CommunicationsElectroniques, paragraph: '2 octies' },
  construction_subcontracting: { op: Cgi283.Operation.TravauxImmobiliersSousTraites, paragraph: '2 nonies' },
  anti_fraud_order: { op: Cgi283.Operation.OperationViseeParArreteAntifraude, paragraph: '2 decies' },
}

/** Operations the CIBS articles held here decide from 2027: the general rule and construction subcontracting. */
const CIBS_GENERAL: ReadonlySet<VatLiableOperation> = new Set(['goods', 'service_259a', 'service_b2b', 'other_service', 'construction_subcontracting'])

export interface VatLiableInput {
  asOf: string
  /** The operation is located in France (the place of supply is decided elsewhere). */
  operation: VatLiableOperation
  supplierEstablishedInFrance: boolean
  /** The customer acts as a taxable person. */
  customerTaxable: boolean
  /** The customer has a VAT number in France. */
  customerIdentifiedInFrance: boolean
  /** Default true; an acquirer established outside France leaves the seller jointly liable (283, 2 bis). */
  customerEstablishedInFrance?: boolean
  /** From 2027: a legal person that is not taxable (L215-5); default false. */
  customerNonTaxableLegalPerson?: boolean
  /** From 2027: "petit acquéreur non identifié en France" (L232-10); default false. */
  smallUnidentifiedAcquirer?: boolean
}

export interface VatLiable {
  /** Who pays the VAT to the Treasury. */
  liable: 'supplier' | 'customer'
  /** The customer self-assesses the VAT (autoliquidation). */
  reverseCharge: boolean
  /** The seller stays jointly liable with the customer (283, 2 bis, 2 ter, 2 quater). */
  supplierJointlyLiable: boolean
}

/**
 * Who owes the VAT of an operation located in France: the supplier, or the
 * customer by reverse charge. `applicable: false` before 2014, and from 2027
 * for the special cases whose CIBS article is not held here (acquisitions,
 * gold, energy, waste, telecoms, anti-fraud orders).
 */
export function vatLiablePerson(input: VatLiableInput): Dated<VatLiable> {
  const asOf = day(input.asOf)
  const shape = (customer: boolean, joint: boolean): VatLiable => ({ liable: customer ? 'customer' : 'supplier', reverseCharge: customer, supplierJointlyLiable: joint })
  const cibs = CibsL2155.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte' && CIBS_GENERAL.has(input.operation)) {
    const recipient = input.customerTaxable ? CibsL2155.Destinataire.Assujetti : input.customerNonTaxableLegalPerson ? CibsL2155.Destinataire.PersonneMoraleNonAssujettie : CibsL2155.Destinataire.Particulier
    const abroad = CibsL2155.redevable({
      dateAppreciationIn: asOf,
      operationAssimileeIn: false,
      situeeSurUnTerritoireDeTaxationIn: true,
      siegeFournisseurSurUnTerritoireDeTaxationIn: input.supplierEstablishedInFrance,
      etablissementFournisseurSurUnTerritoireDeTaxationIn: false,
      destinataireIn: recipient(null),
      petitAcquereurNonIdentifieIn: input.smallUnidentifiedAcquirer ?? false,
    })
    if (input.operation === 'construction_subcontracting' && !abroad.fournieDepuisLEtranger) {
      const r = CibsL23138.redevable({ dateAppreciationIn: asOf, travauxImmobiliersIn: true, fournisseurSousTraitantIn: true, destinataireAssujettiIn: input.customerTaxable, fournieDepuisLEtrangerIn: false })
      return { applicable: true, asOf: input.asOf, version: CibsL23138.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, sources: [art('CIBS, art. L231-38', 'LEGIARTI000054524863')], ...shape(r.destinataireRedevable, false) }
    }
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L215-5', 'LEGIARTI000054525595'), art('CIBS, art. L215-4', 'LEGIARTI000054525597')], ...shape(abroad.destinataireRedevable, false) }
  }
  const { texte } = Cgi283.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const c = CGI_283_CASE[input.operation]
  const r = Cgi283.redevable({
    dateAppreciationIn: asOf,
    operationIn: c.op(null),
    fournisseurEtabliEnFranceIn: input.supplierEstablishedInFrance,
    destinataireAssujettiIn: input.customerTaxable,
    destinataireIdentifieEnFranceIn: input.customerIdentifiedInFrance,
    destinataireEtabliEnFranceIn: input.customerEstablishedInFrance ?? true,
  })
  // From 2027 only 283, 2 septies is still in force.
  if (!r.enVigueur) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art(`CGI, art. 283, ${r.destinataireRedevable ? c.paragraph : '1'}`, CGI_283_IDS[texte.tag])], ...shape(r.destinataireRedevable, r.fournisseurSolidaire) }
}

/**
 * Joint liability of the principal of a processor (façonnier) that makes more
 * than half of its turnover of a return period with it (CGI art. 283, 5; CIBS
 * art. L217-7 from 2027). `principalKnew`: the principal knew, or could not
 * ignore, the processor's tax failings (up to 2026 the principal has to prove
 * it did not).
 */
export function processorPrincipalLiability(input: { asOf: string; processorTurnoverCents: number; turnoverWithPrincipalCents: number; principalKnew: boolean }): Dated<{ moreThanHalf: boolean; jointlyLiable: boolean }> {
  const asOf = day(input.asOf)
  const total = money(input.processorTurnoverCents, 'processorTurnoverCents')
  const part = money(input.turnoverWithPrincipalCents, 'turnoverWithPrincipalCents')
  const cibs = CibsL2177.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = CibsL2177.solidariteFacon({ dateAppreciationIn: asOf, volumeAffairesFournisseurIn: total, volumeAffairesAvecDestinataireIn: part, destinataireSavaitIn: input.principalKnew })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L217-7', 'LEGIARTI000054525332')], moreThanHalf: r.seuilDepasse, jointlyLiable: r.destinataireSolidaire }
  }
  const { texte } = Cgi283.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi283.solidariteFacon({ dateAppreciationIn: asOf, chiffreAffairesFaconnierIn: total, chiffreAffairesAvecDonneurOrdreIn: part, donneurOrdreSansConnaissanceIn: !input.principalKnew })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 283, 5', CGI_283_IDS[texte.tag])], moreThanHalf: r.seuilDepasse, jointlyLiable: r.donneurOrdreSolidaire }
}

// Import VAT (CGI art. 1695)

const CGI_1695_IDS = {
  Cgi1695_2011_01_01: 'LEGIARTI000021948744',
  Cgi1695_2015_01_01: 'LEGIARTI000030061481',
  Cgi1695_2016_06_22: 'LEGIARTI000032747589',
  Cgi1695_2017_01_01: 'LEGIARTI000033816991',
  Cgi1695_2020_01_01: 'LEGIARTI000041534638',
  Cgi1695_2021_07_01: 'LEGIARTI000038049774',
  Cgi1695_2022_01_01: 'LEGIARTI000044983717',
  Cgi1695_2023_12_31: 'LEGIARTI000048838491',
} as const

/**
 * Where import VAT is declared and paid: on the VAT return (self-assessed) or
 * at customs. Since 2022 on the return for every importer but a person
 * neither taxable nor identified; from 2015 to 2021 on the return only with
 * the option or authorisation of art. 1695, II (`optionOrAuthorisation`).
 */
export function importVatCollection(input: { asOf: string; importerTaxable: boolean; importerIdentified: boolean; optionOrAuthorisation?: boolean }): Dated<{ onVatReturn: boolean; atCustoms: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi1695.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi1695.perceptionImportation({ dateAppreciationIn: asOf, redevableAssujettiIn: input.importerTaxable, redevableIdentifieIn: input.importerIdentified, optionOuAutorisationIn: input.optionOrAuthorisation ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1695, I', CGI_1695_IDS[texte.tag])], onVatReturn: r.porteeSurLaDeclaration, atCustoms: r.percueCommeEnDouane }
}

export interface ImportVatOptionInput {
  asOf: string
  establishedInEu: boolean
  /** 2015: single-domiciliation clearance approval of the importer; for a non-EU importer (2015, 2016), of its customs representative. */
  singleDomiciliationApproval?: boolean
  /** 2017 to 2021: imports in the Union over the twelve months before the request. */
  importsLastTwelveMonths?: number
  recordsSystem?: boolean
  noSeriousInfringement?: boolean
  solvent?: boolean
  /** Authorised economic operator: the importer, or the customs representative of a non-EU importer. */
  authorisedEconomicOperator?: boolean
}

/** Whether an importer could take the option (2015, 2016) or get the authorisation (2017 to 2021) to self-assess import VAT (CGI art. 1695, II). `eligible` is false from 2022: self-assessment needs no option. */
export function importVatOptionEligibility(input: ImportVatOptionInput): Dated<{ eligible: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi1695.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const imports = input.importsLastTwelveMonths ?? 0
  if (!Number.isSafeInteger(imports) || imports < 0) throw new RangeError(`importsLastTwelveMonths must be a whole number, got ${imports}`)
  const r = Cgi1695.eligibiliteOption({
    dateAppreciationIn: asOf,
    etabliDansLUnionIn: input.establishedInEu,
    agrementDomiciliationUniqueIn: input.singleDomiciliationApproval ?? false,
    nombreImportationsDouzeMoisIn: BigInt(imports),
    systemeDeGestionIn: input.recordsSystem ?? false,
    absenceDInfractionsIn: input.noSeriousInfringement ?? false,
    solvabiliteIn: input.solvent ?? false,
    operateurEconomiqueAgreeIn: input.authorisedEconomicOperator ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1695, II', CGI_1695_IDS[texte.tag])], eligible: r.eligible }
}

/** Period covered by the option (requested on `requestOrDecision`, 2015 and 2016) or the authorisation (decided on it, 2017 to 2021) of CGI art. 1695: from the first day of the next month to 31 December of the third year after. `applicable: false` when the text of `asOf` has no option. */
export function importVatOptionPeriod(input: { asOf: string; requestOrDecision: string }): Dated<{ from: string; to: string }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi1695.texteApplicable({ dateAppreciationIn: asOf })
  const r = Cgi1695.periodeOption({ dateAppreciationIn: asOf, dateDemandeOuDecisionIn: day(input.requestOrDecision) })
  if (texte.tag === 'AucunTexte' || !r.prevue) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1695', CGI_1695_IDS[texte.tag])], from: iso(r.debut), to: iso(r.fin) }
}

// EU distance sales and digital services to consumers (CGI art. 258 A and 259 D; CIBS art. L232-16 and L232-18 from 2027)

const CGI_258A_IDS = { Cgi258a2008_01_01: 'LEGIARTI000018035985', Cgi258a2015_06_20: 'LEGIARTI000030752166', Cgi258a2021_07_01: 'LEGIARTI000042886596' } as const
const CGI_259D_IDS = {
  Cgi259d2010_01_01: 'LEGIARTI000021642637',
  Cgi259d2015_01_01: 'LEGIARTI000021644811',
  Cgi259d2018_12_31: 'LEGIARTI000037989002',
  Cgi259d2021_07_01: 'LEGIARTI000042886735',
  Cgi259d2025_01_01: 'LEGIARTI000048835152',
} as const

export interface CrossBorderSalesInput {
  asOf: string
  /** Amount excluding VAT, previous calendar year, of the sales the threshold counts: digital services (and, from 1 July 2021, intra-EU distance sales of goods) to consumers of other member states. */
  previousYearCents: number
  /** The same from 1 January of the current year, the sale examined included. */
  currentYearCents: number
}

/** The 10 000 EUR threshold under which a seller established in one member state taxes its EU distance sales and digital services to consumers at home (CGI art. 259 D from 2019; CIBS art. L232-16 from 2027). `applicable: false` before 2019. */
export function distanceSalesThreshold(input: CrossBorderSalesInput): Dated<{ thresholdCents: number; exceeded: boolean }> {
  const asOf = day(input.asOf)
  const previous = money(input.previousYearCents, 'previousYearCents')
  const current = money(input.currentYearCents, 'currentYearCents')
  const cibs = CibsL23216.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = CibsL23216.petitVendeurADistance({ dateAppreciationIn: asOf, etabliDansUnSeulEtatMembreIn: true, contrevaleursAnneePrecedenteIn: previous, contrevaleursAnneeEnCoursIn: current, renonciationIn: false })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L232-16', 'LEGIARTI000054524622')], thresholdCents: cents(r.plafond), exceeded: r.plafondDepasse }
  }
  const { texte } = Cgi259D.texteApplicable({ dateAppreciationIn: asOf })
  const r = Cgi259D.seuil({ dateAppreciationIn: asOf, valeurAnneePrecedenteIn: previous, valeurAnneeEnCoursIn: current })
  if (texte.tag === 'AucunTexte' || !r.prevu) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 259 D', CGI_259D_IDS[texte.tag])], thresholdCents: cents(r.seuil), exceeded: r.depasse }
}

export interface DistanceSaleInput extends CrossBorderSalesInput {
  /** Goods shipped from France to a consumer of another member state, or from another member state to France. */
  direction: 'from_france' | 'to_france'
  /** The seller opted for taxation in the member state of arrival; default false. */
  option?: boolean
  /** The seller is established in one member state only; default true. */
  establishedInOneMemberState?: boolean
  /** A sale the rule leaves out (second-hand goods under the margin scheme...); default false. */
  excluded?: boolean
  /** Before 1 July 2021: the threshold of the member state of arrival, and the two amounts are the sales to that state. */
  arrivalStateThresholdCents?: number
}

/**
 * Whether an intra-EU distance sale of goods is taxed in France (CGI art.
 * 258 A; CIBS art. L232-18 from 2027). `inFrance` is null when the rule does
 * not decide (excluded sale; before 1 July 2021, a sale to France, CGI art.
 * 258 B).
 */
export function distanceSalePlace(input: DistanceSaleInput): Dated<{ inFrance: boolean | null; thresholdCents: number; thresholdExceeded: boolean }> {
  const asOf = day(input.asOf)
  const previous = money(input.previousYearCents, 'previousYearCents')
  const current = money(input.currentYearCents, 'currentYearCents')
  const cibs = CibsL23218.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const args = { dateAppreciationIn: asOf, etabliDansUnSeulEtatMembreIn: input.establishedInOneMemberState ?? true, contrevaleursAnneePrecedenteIn: previous, contrevaleursAnneeEnCoursIn: current, renonciationIn: input.option ?? false }
    const r = CibsL23218.lieuOperation(args)
    const q = CibsL23216.petitVendeurADistance(args)
    // Taxed in the seller's member state (L232-18), else at destination (L211-142).
    const inFrance = input.excluded ? null : input.direction === 'from_france' ? r.situeeDansLEtatDuVendeur : !r.situeeDansLEtatDuVendeur
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L232-18', 'LEGIARTI000054524616'), art('CIBS, art. L232-16', 'LEGIARTI000054524622')], inFrance, thresholdCents: cents(q.plafond), thresholdExceeded: q.plafondDepasse }
  }
  const { texte } = Cgi258A.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi258A.lieuVenteADistance({
    dateAppreciationIn: asOf,
    sensIn: (input.direction === 'from_france' ? Cgi258A.Sens.DepuisLaFrance : Cgi258A.Sens.VersLaFrance)(null),
    valeurAnneePrecedenteIn: previous,
    valeurAnneeEnCoursIn: current,
    seuilEtatDArriveeIn: money(input.arrivalStateThresholdCents ?? 0, 'arrivalStateThresholdCents'),
    optionIn: input.option ?? false,
    etabliDansUnSeulEtatMembreIn: input.establishedInOneMemberState ?? true,
    exclueIn: input.excluded ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 258 A', CGI_258A_IDS[texte.tag])], inFrance: r.regleApplicable ? r.situeEnFrance : null, thresholdCents: cents(r.seuil), thresholdExceeded: r.seuilDepasse }
}

export interface DigitalServiceInput extends CrossBorderSalesInput {
  /** Where the supplier is established. */
  supplier: 'france_only' | 'one_other_member_state' | 'several_member_states' | 'outside_eu'
  /** Where the customer, not a taxable person, lives. */
  customer: 'france' | 'other_member_state' | 'outside_eu'
  /** Option for taxation in the customer's member state; default false. */
  option?: boolean
}

/** Whether a telecommunication, broadcasting or electronically supplied service to a consumer is located in France (CGI art. 259 D). `applicable: false` from 2027 (CIBS art. L211-146, not held here). */
export function digitalServicePlace(input: DigitalServiceInput): Dated<{ inFrance: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Cgi259D.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const P = Cgi259D.Prestataire
  const C = Cgi259D.Preneur
  const supplier = { france_only: P.UniquementEnFrance, one_other_member_state: P.DansUnSeulAutreEtatMembre, several_member_states: P.DansPlusieursEtatsMembres, outside_eu: P.PrestataireHorsUnion }[input.supplier]
  const customer = { france: C.EnFrance, other_member_state: C.DansUnAutreEtatMembre, outside_eu: C.PreneurHorsUnion }[input.customer]
  const r = Cgi259D.lieuServiceNumerique({
    dateAppreciationIn: asOf,
    prestataireIn: supplier(null),
    preneurIn: customer(null),
    valeurAnneePrecedenteIn: money(input.previousYearCents, 'previousYearCents'),
    valeurAnneeEnCoursIn: money(input.currentYearCents, 'currentYearCents'),
    optionIn: input.option ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 259 D', CGI_259D_IDS[texte.tag])], inFrance: r.situeEnFrance }
}

// Place of supply of services, general rule (CGI art. 259; CIBS art. L211-92 and L211-93 from 2027)

export type Location = 'france' | 'abroad' | 'none'

export interface ServicePlaceInput {
  asOf: string
  /** The customer is a taxable person acting as such (CGI art. 259-0): its facts decide; otherwise the supplier's do. */
  customerTaxable: boolean
  /** Seat of the business of the deciding party. */
  seat: Location
  /** Its permanent establishment the service is supplied to (customer) or from (supplier); default none. */
  permanentEstablishment?: Location
  /** Without seat or establishment: its home or usual residence is in France; default false. */
  residenceInFrance?: boolean
}

/**
 * Whether a service under the general rule is located in France: at the
 * taxable customer's (B2B), at the supplier's otherwise (B2C). The exceptions
 * (CGI art. 259 A to 259 D: property, transport, restaurants, digital
 * services to consumers...) are not computed: call this only for a service
 * under none of them.
 */
export function servicePlace(input: ServicePlaceInput): Dated<{ inFrance: boolean; decidingParty: 'customer' | 'supplier' }> {
  const asOf = day(input.asOf)
  const establishment = input.permanentEstablishment ?? 'none'
  const decidingParty = input.customerTaxable ? 'customer' : 'supplier'
  const b2b = CibsL21192.texteApplicable({ dateAppreciationIn: asOf }).texte
  const b2c = CibsL21193.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (input.customerTaxable && b2b.tag !== 'AucunTexte') {
    const I = CibsL21131.Implantation
    const of = (l: Location) => ({ france: I.SurLeTerritoireDeTaxation, abroad: I.HorsDuTerritoireDeTaxation, none: I.Aucune })[l](null)
    const r = CibsL21192.lieuPrestation({ dateAppreciationIn: asOf, siegeIn: of(input.seat), etablissementStableIn: of(establishment), residenceSurLeTerritoireIn: input.residenceInFrance ?? false })
    return { applicable: true, asOf: input.asOf, version: b2b.tag, sources: [art('CIBS, art. L211-92', 'LEGIARTI000054526698'), art('CIBS, art. L211-31', 'LEGIARTI000054526862')], inFrance: r.situeSurLeTerritoireDeTaxation, decidingParty }
  }
  if (!input.customerTaxable && b2c.tag !== 'AucunTexte') {
    const I = CibsL21130.Implantation
    const of = (l: Location) => ({ france: I.SurLeTerritoireDeTaxation, abroad: I.HorsDuTerritoireDeTaxation, none: I.Aucune })[l](null)
    const r = CibsL21193.lieuPrestation({ dateAppreciationIn: asOf, siegeIn: of(input.seat), etablissementStableIn: of(establishment), residenceSurLeTerritoireIn: input.residenceInFrance ?? false })
    return { applicable: true, asOf: input.asOf, version: b2c.tag, sources: [art('CIBS, art. L211-93', 'LEGIARTI000054526696'), art('CIBS, art. L211-30', 'LEGIARTI000054526864')], inFrance: r.situeSurLeTerritoireDeTaxation, decidingParty }
  }
  const { texte } = Cgi259.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const I = Cgi259.Implantation
  const of = (l: Location) => ({ france: I.EnFrance, abroad: I.HorsDeFrance, none: I.Aucune })[l](null)
  const r = Cgi259.lieuPrestation({ dateAppreciationIn: asOf, preneurAssujettiIn: input.customerTaxable, siegeIn: of(input.seat), etablissementStableIn: of(establishment), domicileEnFranceIn: input.residenceInFrance ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art(`CGI, art. 259, ${input.customerTaxable ? '1°' : '2°'}`, 'LEGIARTI000021642728')], inFrance: r.situeEnFrance, decidingParty: r.partieDeterminante.tag === 'LePreneur' ? 'customer' : 'supplier' }
}

// One-stop shop of the Union (OSS, guichet unique; CGI art. 298 sexdecies G)

const CGI_298_SEXDECIES_G_IDS = { Cgi298sexdeciesg2015_01_01: 'LEGIARTI000021642665', Cgi298sexdeciesg2021_07_01: 'LEGIARTI000041471209' } as const

/**
 * An operation of a taxable person established in France, as CGI art. 298
 * sexdecies G, I sorts them:
 * - `services`: a supply of services to a non-taxable person;
 * - `distanceSale`: an intra-Community distance sale of goods (from 2021-07-01);
 * - `facilitatedSupply`: a supply of goods facilitated by an electronic interface (from 2021-07-01).
 */
export type OssOperation = 'services' | 'distanceSale' | 'facilitatedSupply'

const OSS_OPERATIONS: Record<OssOperation, () => Cgi298SexdeciesG.Operation> = {
  services: () => Cgi298SexdeciesG.Operation.PrestationDeServices(null),
  distanceSale: () => Cgi298SexdeciesG.Operation.VenteADistanceIntracommunautaire(null),
  facilitatedSupply: () => Cgi298SexdeciesG.Operation.LivraisonFaciliteeParUneInterface(null),
}

export interface OssSchemeInput {
  /** Day of the operation. */
  asOf: string
  operation: OssOperation
  /** Seat of the economic activity or a fixed establishment in France; default true. */
  establishedInFrance?: boolean
  /** `services`: the customer is not a taxable person; default true. */
  customerNonTaxable?: boolean
  /** `services`: the place of taxation is in a member state other than France; default true. */
  taxableInAnotherMemberState?: boolean
  /** `services`: the seller has its seat or a fixed establishment in the member state of consumption; default false. */
  establishedInConsumptionState?: boolean
  /** `services`, until 2021-06-30: a telecommunication, broadcasting or electronic service of art. 259 D; default false. */
  electronicService?: boolean
  /** `facilitatedSupply`: the transport starts and ends in the same member state; default false. */
  sameStateTransport?: boolean
}

export interface OssScheme {
  /** The operation may be declared and paid through the one-stop shop. */
  eligible: boolean
  /** The calendar quarter of its return (yyyy-mm-dd). */
  periodStart: string
  periodEnd: string
}

/** Whether an operation may go through the one-stop shop of the Union, and the quarter of its return (CGI art. 298 sexdecies G, I and V). */
export function ossScheme(input: OssSchemeInput): Dated<OssScheme> {
  const asOf = day(input.asOf)
  const { texte } = Cgi298SexdeciesG.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi298SexdeciesG.regimeParticulier({
    dateAppreciationIn: asOf,
    operationIn: OSS_OPERATIONS[input.operation](),
    etabliEnFranceIn: input.establishedInFrance ?? true,
    destinataireNonAssujettiIn: input.customerNonTaxable ?? true,
    imposableDansUnAutreEtatMembreIn: input.taxableInAnotherMemberState ?? true,
    etabliDansLEtatDeConsommationIn: input.establishedInConsumptionState ?? false,
    serviceDeLArticle259DIn: input.electronicService ?? false,
    departEtArriveeDansLeMemeEtatIn: input.sameStateTransport ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 298 sexdecies G', CGI_298_SEXDECIES_G_IDS[texte.tag])],
    eligible: r.peutSePrevaloir,
    periodStart: iso(r.debutPeriode),
    periodEnd: iso(r.finPeriode),
  }
}

const CGIAN4_41_NONIES_IDS: Record<Exclude<Cgian441nonies.Texte['tag'], 'AucunTexte'>, string> = { Cgian441nonies2015_01_01: 'LEGIARTI000030063151', Cgian441nonies2021_07_01: 'LEGIARTI000043592533', Cgian441nonies2022_10_10: 'LEGIARTI000046386959' }

/**
 * Last day to file the return of a period of the one-stop shop (OSS,
 * IOSS): within twenty days after the period (version of 2015), then from
 * 2021-07-01 before the end of the month after it (CGI ann. IV art. 41
 * nonies, restating Directive 2006/112/CE art. 369 septies). The VAT is paid
 * by the same day (CGI art. 298 sexdecies G, VIII; Directive art. 369
 * decies). `asOf` is the last day of the period (ossScheme().periodEnd).
 */
export function ossReturnDueDate(input: { asOf: string }): Dated<{ lastDay: string; paymentLastDay: string }> {
  const asOf = day(input.asOf)
  const { texte } = Cgian441nonies.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgian441nonies.delaiDeDepot({ dateAppreciationIn: asOf })
  if (r.dernierJour.tag !== 'Present') return { applicable: false, asOf: input.asOf }
  const g = Cgi298SexdeciesG.texteApplicable({ dateAppreciationIn: asOf }).texte
  const sources = [art('CGI, annexe IV, art. 41 nonies', CGIAN4_41_NONIES_IDS[texte.tag])]
  if (g.tag !== 'AucunTexte') sources.push(art('CGI, art. 298 sexdecies G, VIII', CGI_298_SEXDECIES_G_IDS[g.tag]))
  const lastDay = iso(r.dernierJour.value)
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources, lastDay, paymentLastDay: lastDay }
}

export interface OssCorrectionDeadline {
  /** The version provides for corrections in a later return (false before 2021-07-01). */
  provided: boolean
  /** Last day a later return may correct it: three years after the day the return was due. */
  lastDay: string
  /** `asOf` is on or before `lastDay`, and corrections are provided. */
  inTime: boolean
}

/**
 * Deadline to correct a one-stop shop return in a later one (CGI art. 298
 * sexdecies G, VI). `initialDueDate` is the day the return was due: the
 * CGI does not set it (Directive 2006/112/CE art. 369 septies: by the end
 * of the month after the quarter).
 */
export function ossCorrectionDeadline(input: { asOf: string; initialDueDate: string }): Dated<OssCorrectionDeadline> {
  const asOf = day(input.asOf)
  const { texte } = Cgi298SexdeciesG.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi298SexdeciesG.modificationDeclaration({ dateAppreciationIn: asOf, dateLimiteInitialeIn: day(input.initialDueDate) })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 298 sexdecies G', CGI_298_SEXDECIES_G_IDS[texte.tag])],
    provided: r.modificationPrevue,
    lastDay: iso(r.dateLimiteModification),
    inTime: r.dansLeDelai,
  }
}
