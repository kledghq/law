/**
 * Cash register software (« logiciels ou systèmes de caisse »): the
 * obligation of CGI art. 286, I, 3° bis (from 1 January 2027, CIBS art.
 * L216-40) for a VAT payer who records sales or services without an invoice
 * with a software or a cash system: the four conditions (inalterability,
 * security, conservation, archiving), the evidence (a certificate of an
 * accredited body, or an attestation of the publisher on the model of the
 * administration), the exemptions (CGI art. 286, II, 2); the fine for not
 * producing that evidence (CGI art. 1770 duodecies: 7 500 € per software,
 * sixty days to comply); and the content of the publisher's attestation
 * model (BOI-LETTRE-000242, doctrine).
 */

import { art, cents, day, iso, type Dated, type LawSource } from '../commun/common.js'
import * as C286 from '../../generated/Cgi_286.js'
import * as L21640 from '../../generated/Cibs_l216_40.js'
import * as C1770 from '../../generated/Cgi_1770_duodecies.js'

const C286_SOURCES: Record<Exclude<C286.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi286_2022_01_01: art('CGI, art. 286, I, 3° bis et II, 2 (version 2022-2024)', 'LEGIARTI000042914666'),
  Cgi286_2025_01_01: art('CGI, art. 286, I, 3° bis et II, 2 (version du 1er janvier 2025)', 'LEGIARTI000048826983'),
  Cgi286_2025_02_16: art('CGI, art. 286, I, 3° bis et II, 2 (version du 16 février 2025)', 'LEGIARTI000051203262'),
  Cgi286_2025_06_19: art('CGI, art. 286, I, 3° bis et II, 2 (version du 19 juin 2025)', 'LEGIARTI000051764897'),
  Cgi286_2026_02_21: art('CGI, art. 286, I, 3° bis et II, 2 (version du 21 février 2026)', 'LEGIARTI000053546765'),
  Cgi286_2026_06_27: art('CGI, art. 286, I, 3° bis et II, 2', 'LEGIARTI000054337091'),
}
const L21640_SOURCE = art('CIBS, art. L216-40', 'LEGIARTI000054525377')
const C1770_SOURCES: Record<Exclude<C1770.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi1770duodecies2018_01_01: art('CGI, art. 1770 duodecies (version du 1er janvier 2018)', 'LEGIARTI000036432350'),
  Cgi1770duodecies2018_06_23: art('CGI, art. 1770 duodecies (version 2018-2025)', 'LEGIARTI000037100434'),
  Cgi1770duodecies2025_02_16: art('CGI, art. 1770 duodecies (version du 16 février 2025)', 'LEGIARTI000051203251'),
  Cgi1770duodecies2026_02_21: art('CGI, art. 1770 duodecies (version du 21 février 2026)', 'LEGIARTI000053546759'),
  Cgi1770duodecies2027_01_01: art('CGI, art. 1770 duodecies', 'LEGIARTI000054567638'),
}
/** CIBS art. L216-40 replaces CGI art. 286, I, 3° bis on 1 January 2027. */
const CIBS_FROM = '2027-01-01'

export type CashRegisterCondition = 'inalterability' | 'security' | 'conservation' | 'archiving'
const CONDITION_IDS: Record<string, CashRegisterCondition> = { Inalterabilite: 'inalterability', Securisation: 'security', Conservation: 'conservation', Archivage: 'archiving' }

export interface CashRegisterSoftwareInput {
  asOf: string
  /** Sales of goods or services that do not give rise to an invoice (CGI art. 289; from 2027, not subject to CIBS art. L216-30). */
  salesWithoutInvoice: boolean
  /** Those sales are recorded with a software or a cash system. */
  recordedBySoftware: boolean
  /** Franchise of CGI art. 293 B. */
  franchise293B?: boolean
  /** Franchise of CGI art. 293 B bis (an exemption from 2025). */
  franchise293BBis?: boolean
  /** Flat-rate refund of CGI art. 298 quater and 298 quinquies. */
  flatRateRefund?: boolean
  /** Only exempt operations. */
  onlyExemptOperations?: boolean
  /** From 2027: a nightclub, or access to shows by entry ticket (obligations adapted by decree). */
  nightclubOrTicketedShow?: boolean
}

export interface CashRegisterSoftware {
  /** Exempted by CGI art. 286, II, 2 (until 2026; from 2027 the exemptions are left to the decree, not held: false). */
  exempt: boolean
  /** The software or system must satisfy the conditions. */
  required: boolean
  /** The four conditions (empty when not required). */
  conditions: CashRegisterCondition[]
  /** Evidence by a certificate of a body accredited under C. consom. art. L433-4 (from 2027, the certificate of CGI art. 1770 duodecies). */
  certificateAccepted: boolean
  /** Evidence by an individual attestation of the publisher on the model of the administration: not from 16 February 2025 to 20 February 2026, nor from 2027. */
  publisherAttestationAccepted: boolean
  /** From 27 June 2026, archived data are given back in a format meeting the standards of the administration. */
  archivedDataInAdministrationFormat: boolean
  /** From 2027, a decree sets the characteristics of the software (not held). */
  characteristicsByDecree: boolean
  /** From 2027, obligations adapted for a nightclub or a ticketed show (by decree). */
  adapted: boolean
}

/**
 * Whether a VAT payer must use a software or cash system satisfying the
 * conditions of inalterability, security, conservation and archiving of the
 * data, and how this is proved, on `asOf`: CGI art. 286, I, 3° bis and II, 2
 * from 2022 (the version held; the obligation dates from 2018), CIBS art.
 * L216-40 from 1 January 2027 with the proof that CGI art. 1770 duodecies
 * names. Before 2022: not applicable.
 */
export function cashRegisterSoftware(input: CashRegisterSoftwareInput): Dated<CashRegisterSoftware> {
  const asOf = day(input.asOf)
  if (input.asOf >= CIBS_FROM) {
    const { texte } = L21640.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
    const operations = input.salesWithoutInvoice && input.recordedBySoftware
    const r = L21640.procedes({ dateAppreciationIn: asOf, operationsSansFacturationIn: operations, discothequeOuSpectacleSurBilletIn: input.nightclubOrTicketedShow ?? false })
    const fine = C1770.amende({ dateAppreciationIn: asOf, logicielsNonJustifiesIn: 0n, pointDeDepartIn: asOf, misEnConformiteIn: true })
    const proof = C1770.texteApplicable({ dateAppreciationIn: asOf }).texte
    const sources = [L21640_SOURCE]
    if (proof.tag !== 'AucunTexte') sources.push(C1770_SOURCES[proof.tag])
    return {
      applicable: true, asOf: input.asOf, version: [texte.tag, proof.tag].join(' '), sources,
      exempt: false, required: r.obligation, conditions: r.conditions.map((c) => CONDITION_IDS[c.tag]!),
      certificateAccepted: r.obligation, publisherAttestationAccepted: r.obligation && fine.attestationAdmise,
      archivedDataInAdministrationFormat: false, characteristicsByDecree: r.caracteristiquesFixeesParDecret, adapted: r.adaptees,
    }
  }
  const { texte } = C286.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C286.logicielDeCaisse({
    dateAppreciationIn: asOf,
    operationsSansFactureIn: input.salesWithoutInvoice,
    enregistreesParLogicielOuCaisseIn: input.recordedBySoftware,
    franchise293BIn: input.franchise293B ?? false,
    franchise293BBisIn: input.franchise293BBis ?? false,
    remboursementForfaitaireIn: input.flatRateRefund ?? false,
    exclusivementExonereesIn: input.onlyExemptOperations ?? false,
  })
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: [C286_SOURCES[texte.tag]],
    exempt: r.dispense, required: r.obligation, conditions: r.conditions.map((c) => CONDITION_IDS[c.tag]!),
    certificateAccepted: r.certificatAdmis, publisherAttestationAccepted: r.attestationDeLEditeurAdmise,
    archivedDataInAdministrationFormat: r.restitutionAuFormatDeLAdministration, characteristicsByDecree: false, adapted: false,
  }
}

export interface CashRegisterSoftwareFine {
  finePerSoftwareCents: number
  fineCents: number
  /** Days to comply after the report, the proposal or the notification. */
  complyWithinDays: number
  /** The last day to comply: `from` plus the days. */
  complyBy: string
  /** Liable again to the fine after the delay when not compliant. */
  newFineIfNotComplied: boolean
  /** The publisher's attestation justifies (else only the certificate). */
  publisherAttestationAccepted: boolean
}

/**
 * The fine of CGI art. 1770 duodecies on `asOf` for a VAT payer who does not
 * prove, by the certificate or the attestation, that its cash register
 * software satisfies the conditions: 7 500 € per software or system
 * (`unjustifiedSoftware`), sixty days from `from` (the report of LPF art.
 * L80 O, the proposal of L57 or the notification of L76) to comply, and a
 * new fine past that delay (`compliedInTime` false). Before 2018: not
 * applicable.
 */
export function cashRegisterSoftwareFine(input: { asOf: string; unjustifiedSoftware: number; from: string; compliedInTime?: boolean }): Dated<CashRegisterSoftwareFine> {
  if (!Number.isSafeInteger(input.unjustifiedSoftware) || input.unjustifiedSoftware < 0) throw new RangeError(`unjustifiedSoftware must be a whole number at least 0, got ${input.unjustifiedSoftware}`)
  const asOf = day(input.asOf)
  const { texte } = C1770.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = C1770.amende({ dateAppreciationIn: asOf, logicielsNonJustifiesIn: BigInt(input.unjustifiedSoftware), pointDeDepartIn: day(input.from), misEnConformiteIn: input.compliedInTime ?? false })
  const fineCents = cents(r.amende)
  if (!Number.isSafeInteger(fineCents)) throw new RangeError('Fine out of the safe integer range')
  return {
    applicable: true, asOf: input.asOf, version: texte.tag, sources: [C1770_SOURCES[texte.tag]],
    finePerSoftwareCents: cents(r.amendeParLogiciel), fineCents, complyWithinDays: Number(r.delaiEnJours), complyBy: iso(r.finDuDelai),
    newFineIfNotComplied: r.nouvelleAmendeEncourue, publisherAttestationAccepted: r.attestationAdmise,
  }
}

export interface AttestationField { id: string; label: string; optional?: boolean }
export interface AttestationPart { part: 1 | 2; filledBy: 'publisher' | 'user'; signedBy: string; fields: AttestationField[]; statement: string }

/**
 * The model of the individual attestation of the publisher of a cash
 * register software (BOI-LETTRE-000242, in force from 25 March 2026,
 * doctrine): part 1 filled and signed by the publisher or integrator, part 2
 * by the user company; both shown to the administration on audit, the
 * attestation being valid only with part 2 completed and signed. A false
 * attestation, or its use, is punished by three years of prison and a fine of
 * 45 000 € (C. pén. art. 441-1). The statement is a summary of the model,
 * not its wording.
 */
export const CASH_REGISTER_ATTESTATION_MODEL: {
  source: LawSource
  inForceFrom: string
  validOnlyWithPart2: boolean
  falseAttestationPenalty: { prisonYears: number; fineCents: number; source: LawSource }
  parts: AttestationPart[]
} = {
  source: { label: 'BOI-LETTRE-000242 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/10692-PGP.html/identifiant=BOI-LETTRE-000242-20260325' },
  inForceFrom: '2026-03-25',
  validOnlyWithPart2: true,
  falseAttestationPenalty: { prisonYears: 3, fineCents: 4_500_000, source: art('C. pén., art. 441-1', 'LEGIARTI000006418753') },
  parts: [
    {
      part: 1, filledBy: 'publisher', signedBy: 'Représentant légal de l’éditeur du logiciel ou système de caisse',
      statement: 'L’éditeur atteste que le logiciel ou système (ou ses fonctionnalités de caisse), dans la version désignée, satisfait aux conditions d’inaltérabilité, de sécurisation, de conservation et d’archivage des données du 3° bis du I de l’article 286 du CGI.',
      fields: [
        { id: 'signatoryName', label: 'NOM Prénom du signataire' },
        { id: 'publisherName', label: 'Raison sociale de l’éditeur' },
        { id: 'software', label: 'Nom et références du logiciel ou système de caisse' },
        { id: 'scope', label: 'Le logiciel ou système, ou ses seules fonctionnalités de caisse' },
        { id: 'marketedFrom', label: 'Date de mise sur le marché' },
        { id: 'version', label: 'Nom et références de la version' },
        { id: 'licence', label: 'Numéro de licence', optional: true },
        { id: 'majorVersionRoot', label: 'Racine de la dernière version majeure (XXX) et subdivisions des versions mineures (XXX-aaa), au sens du BOI-TVA-DECLA-30-10-30, § 340, pour la tolérance du § 380', optional: true },
        { id: 'coveredFunctions', label: 'Fonctionnalités couvertes par l’attestation' },
        { id: 'uncoveredFunctions', label: 'Fonctionnalités non couvertes', optional: true },
        { id: 'place', label: 'Fait à (ville)' },
        { id: 'date', label: 'Le (date)' },
        { id: 'signature', label: 'Signature du représentant légal de l’éditeur' },
      ],
    },
    {
      part: 2, filledBy: 'user', signedBy: 'Représentant légal de l’entreprise utilisatrice',
      statement: 'L’entreprise certifie avoir acquis ou téléchargé le logiciel ou système du volet 1 auprès du distributeur désigné, et l’utiliser depuis la date indiquée pour enregistrer les règlements de ses clients particuliers.',
      fields: [
        { id: 'signatoryName', label: 'NOM Prénom du signataire' },
        { id: 'companyName', label: 'Raison sociale de l’entreprise utilisatrice' },
        { id: 'acquiredOn', label: 'Date d’acquisition ou de téléchargement' },
        { id: 'distributor', label: 'Raison sociale du distributeur' },
        { id: 'usedSince', label: 'Date depuis laquelle le logiciel enregistre les règlements des clients particuliers' },
        { id: 'place', label: 'Fait à (ville)' },
        { id: 'date', label: 'Le (date)' },
        { id: 'signature', label: 'Signature du représentant légal' },
      ],
    },
  ],
}
