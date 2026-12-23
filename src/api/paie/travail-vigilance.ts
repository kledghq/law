/**
 * Obligation of vigilance of the person who contracts (Code du travail
 * L8222-1, R8222-1, D8222-5): the amount from which the checks are due, the
 * documents the cocontractant established in France hands over, their
 * renewal every six months and the age of the URSSAF attestation.
 *
 * The amount is that of one contract (one operation), excluding taxes since
 * 1 May 2015, whatever the number of invoices that settle it: the caller
 * gives it. The texts neither add separate contracts nor count invoices over
 * a period; a total of a supplier's invoices over twelve months (an
 * approximation when the books do not know the contract) is the caller's
 * reading, not the law's.
 */

import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as L8222_1 from '../../generated/Travail_l8222_1.js'
import * as R8222_1 from '../../generated/Travail_r8222_1.js'
import * as D8222_5 from '../../generated/Travail_d8222_5.js'

const L8222_1_SOURCE = art('Code du travail, art. L8222-1', 'LEGIARTI000024197683')

const R8222_1_SOURCES: Record<Exclude<R8222_1.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Travailr82221_2008_05_01: art('Code du travail, art. R8222-1 (version 2008-2015)', 'LEGIARTI000018520712'),
  Travailr82221_2015_05_01: art('Code du travail, art. R8222-1', 'LEGIARTI000030422273'),
}

const D8222_5_SOURCES: Record<Exclude<D8222_5.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Travaild82225_2012_01_01: art('Code du travail, art. D8222-5 (version 2012-2022)', 'LEGIARTI000024833491'),
  Travaild82225_2023_01_01: art('Code du travail, art. D8222-5', 'LEGIARTI000046078939'),
}

export interface VigilanceThresholdInput {
  /** Day the contract is concluded. */
  asOf: string
  /** Amount of the contract (the obligation it bears on), cents; excluding taxes from 2015-05-01. */
  contractAmountCents: number
  /** Contract concluded by a private individual for personal use (L8222-1, 2°); default false. */
  privateIndividual?: boolean
}

export interface VigilanceThreshold {
  /** Threshold of R8222-1 in force on the day, cents (3 000 € until 2015-04-30, 5 000 € HT from 2015-05-01). */
  thresholdCents: number
  /** The threshold is excluding taxes (version of 2015); the 2008 version does not say. */
  excludingTax: boolean
  /** The contract amount is at least the threshold ("au moins égal"): the checks are due at conclusion and periodically until the end of performance. */
  checksRequired: boolean
  /** Formalities of L8221-3 and L8221-5 the cocontractant must prove: 2, or 1 for a private individual, 0 when no check is due. */
  formalitiesCount: number
}

/**
 * Whether the checks of the obligation of vigilance are due for a contract
 * concluded on `asOf` (C. trav. L8222-1 and R8222-1). Applicable from
 * 2011-06-18 (the version of L8222-1 held).
 */
export function vigilanceThreshold(input: VigilanceThresholdInput): Dated<VigilanceThreshold> {
  const asOf = day(input.asOf)
  const { texte } = L8222_1.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r8222 = R8222_1.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (r8222.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const amount = money(input.contractAmountCents, 'contractAmountCents')
  const l = L8222_1.verifications({ dateAppreciationIn: asOf, montantContratIn: amount, particulierUsagePersonnelIn: input.privateIndividual ?? false })
  const r = R8222_1.seuilVerifications({ dateAppreciationIn: asOf, montantOperationIn: amount })
  return {
    applicable: true,
    asOf: input.asOf,
    version: `${texte.tag} + ${r8222.tag}`,
    sources: [L8222_1_SOURCE, R8222_1_SOURCES[r8222.tag]],
    thresholdCents: cents(r.seuil),
    excludingTax: r.horsTaxes,
    checksRequired: l.verificationsDues,
    formalitiesCount: Number(l.nombreFormalites),
  }
}

export interface VigilanceDocumentsInput {
  /** Day of the handover (conclusion of the contract or renewal). */
  asOf: string
  /** Registration of the cocontractant at the RCS or the trades register (RNE from 2023) is compulsory, or it is a regulated profession. */
  registrationRequired: boolean
  /** The person who contracts is a private individual of D8222-4 (personal use): D8222-5 does not apply; default false. */
  privateIndividual?: boolean
}

export interface VigilanceDocuments {
  /** 1° Attestation of CSS L243-15 from the collecting body (URSSAF), less than six months old. */
  socialSecurityCertificate: boolean
  /** 2° One proof of registration, among those accepted below. */
  registrationProof: boolean
  accepted: {
    /** a) Extrait K or K bis. */
    rcsExtract: boolean
    /** b) Card of the répertoire des métiers (2012), extract of the RNE as a crafts business (2023). */
    tradesRegisterExtract: boolean
    /** c) Quote, advertising document or business letter bearing the name, address and registration number. */
    quoteOrLetter: boolean
    /** d) Receipt of the declaration at a CFE for a business being registered (2012 version). */
    cfeReceipt: boolean
    /** d) Electronic acknowledgement of C. com. R123-6 from the registry (2023 version). */
    registryAcknowledgement: boolean
  }
  /** Months between two handovers ("tous les six mois"). */
  renewalMonths: number
  /** The attestation of 1° must be less than this many months old. */
  certificateMaxAgeMonths: number
}

/**
 * Documents the person who contracts gets from a cocontractant established
 * in France to be held as having made the checks of L8222-1 (C. trav.
 * D8222-5), at the conclusion and every six months until the end of the
 * performance. Applicable from 2012-01-01; not applicable to a private
 * individual of D8222-4 (who needs only one of the documents, D8222-4, not
 * written here).
 */
export function vigilanceDocuments(input: VigilanceDocumentsInput): Dated<VigilanceDocuments> {
  const asOf = day(input.asOf)
  const { texte } = D8222_5.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || input.privateIndividual === true) return { applicable: false, asOf: input.asOf }
  const r = D8222_5.documentsARemettre({
    dateAppreciationIn: asOf,
    particulierD8222_4In: false,
    immatriculationObligatoireOuProfessionReglementeeIn: input.registrationRequired,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [D8222_5_SOURCES[texte.tag], L8222_1_SOURCE],
    socialSecurityCertificate: r.attestationSecuriteSociale,
    registrationProof: r.justificatifImmatriculation,
    accepted: {
      rcsExtract: r.extraitRcsAdmis,
      tradesRegisterExtract: r.extraitMetiersAdmis,
      quoteOrLetter: r.devisOuCorrespondanceAdmis,
      cfeReceipt: r.recepisseCfeAdmis,
      registryAcknowledgement: r.accuseReceptionR123_6Admis,
    },
    renewalMonths: r.periodicite.years * 12 + r.periodicite.months,
    certificateMaxAgeMonths: r.ancienneteMaximaleAttestation.years * 12 + r.ancienneteMaximaleAttestation.months,
  }
}

/**
 * Day the next handover of the D8222-5 documents is due at the latest: six
 * months after the previous one (`asOf`, the conclusion of the contract for
 * the first), day for day, the last day of the month when that day is
 * missing (31 August + 6 months: end of February). Due until the end of the
 * performance of the contract, which the caller knows.
 */
export function vigilanceNextHandover(input: { asOf: string }): Dated<{ nextHandover: string }> {
  const asOf = day(input.asOf)
  const { texte } = D8222_5.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = D8222_5.prochaineRemise({ dateDerniereRemiseIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [D8222_5_SOURCES[texte.tag]], nextHandover: iso(r.dateProchaineRemise) }
}

/**
 * Whether the URSSAF attestation dated `certificateDate` is "datant de moins
 * de six mois" on the day it is handed over (`asOf`), C. trav. D8222-5, 1°.
 * `expiresOn` is the first day it no longer is.
 */
export function vigilanceCertificateCurrent(input: { asOf: string; certificateDate: string }): Dated<{ current: boolean; expiresOn: string }> {
  const asOf = day(input.asOf)
  const { texte } = D8222_5.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = D8222_5.attestationAJour({ dateRemiseIn: asOf, dateAttestationIn: day(input.certificateDate) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [D8222_5_SOURCES[texte.tag]], current: r.aJour, expiresOn: iso(r.finDeValidite) }
}
