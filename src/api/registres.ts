/**
 * Registers of a share company and its beneficial owners: the account
 * registration of the shares (CMF L211-3) and the registers of registered
 * shares (C. com. R228-8), the agreements of an SAS with one associé
 * (L227-10), the register of decisions kept electronically (R227-1-1), the
 * beneficial owner (CMF R561-1), the delay of the update of the declared
 * beneficial owners (R561-55) and the contents of the declaration
 * (R561-56).
 *
 * Days as yyyy-mm-dd. Shares of capital or votes as fractions (0.25 for
 * 25 %).
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, type Dated, type LawSource } from './common.js'
import * as L2113 from '../generated/Monetaire_et_financier_l211_3.js'
import * as R2288 from '../generated/Ccom_r228_8.js'
import * as L22710 from '../generated/Ccom_l227_10.js'
import * as R22711 from '../generated/Ccom_r227_1_1.js'
import * as R5611 from '../generated/Monetaire_et_financier_r561_1.js'
import * as R56155 from '../generated/Monetaire_et_financier_r561_55.js'
import * as R56156 from '../generated/Monetaire_et_financier_r561_56.js'

const unit: R.Unit = null

const VERSIONS = {
  l211_3: { label: 'CMF, art. L211-3', ids: { '2024_12_30': 'LEGIARTI000050367135' } },
  r228_8: { label: 'C. com., art. R228-8', ids: { '2018_12_27': 'LEGIARTI000037926569' } },
  l227_10: { label: 'C. com., art. L227-10', ids: { '2017_05_06': 'LEGIARTI000034584108' } },
  r227_1_1: { label: 'C. com., art. R227-1-1', ids: { '2019_11_04': 'LEGIARTI000039307822' } },
  r561_1: { label: 'CMF, art. R561-1', ids: { '2018_04_21': 'LEGIARTI000036824564' } },
  r561_55: { label: 'CMF, art. R561-55', ids: { '2023_01_01': 'LEGIARTI000043314999', '2026_04_26': 'LEGIARTI000053964090' } },
  r561_56: { label: 'CMF, art. R561-56', ids: { '2026_04_26': 'LEGIARTI000053964081' } },
} as const

type Article = keyof typeof VERSIONS

function source(article: Article, tag: string): LawSource | null {
  if (tag === 'AucunTexte') return null
  const v = VERSIONS[article]
  const id = (v.ids as Record<string, string>)[tag.slice(-10)]
  if (id === undefined) throw new Error(`No LEGIARTI id for ${article} ${tag}`)
  return art(v.label, id)
}

const sources = (...s: (LawSource | null)[]): LawSource[] => s.filter((x): x is LawSource => x !== null)

function fraction(n: number, name: string): R.Decimal {
  if (!Number.isFinite(n) || n < 0 || n > 1) throw new RangeError(`${name} must be a fraction between 0 and 1, got ${n}`)
  return new R.Decimal(BigInt(Math.round(n * 1_000_000)), 1_000_000n)
}

// --- Share register (CMF L211-3, C. com. R228-8) -----------------------------

/** Forms whose capital is made of actions, titres financiers (CMF L211-1). */
const SHARE_FORMS = ['SA', 'SAS', 'SASU', 'SELAS', 'SCA'] as const

export interface ShareRegister {
  /** The shares are inscribed in a securities account, which the issuer may keep (CMF L211-3): a société par actions issuing in France under French law. */
  required: boolean
  /** The issuer keeps the account: the registers of registered shares, set up by the company or a person it authorises (R228-8, al. 1). */
  keptByCompanyAllowed: boolean
  /** The registers may be kept chronologically, on paper or any durable medium (R228-8, al. 2: "peuvent", an option, not a duty). */
  chronologicalAllowed: boolean
  durableMediumAllowed: boolean
  /** Alphabetical files of the holders may be added; they cannot prove against the registers (R228-8, al. 3). */
  alphabeticalFilesProveAgainstRegisters: false
}

/**
 * Whether a company keeps its shares in account, and how its registers may
 * be kept (CMF L211-3 from 2024-12-30, C. com. R228-8 from 2018-12-27).
 * Replaces Kledg's shareRegisterRules (lib/registers/law-missing.ts): its
 * `chronological: true` is an option of R228-8, not a duty.
 */
export function shareRegister(input: { asOf: string; legalType: string | null }): Dated<ShareRegister> {
  const asOf = day(input.asOf)
  const shares = input.legalType !== null && (SHARE_FORMS as readonly string[]).includes(input.legalType)
  const a = L2113.inscriptionEnCompte({ dateAppreciationIn: asOf, emisEnFranceSousLaLoiFrancaiseIn: shares })
  const r = R2288.registres({ dateAppreciationIn: asOf })
  if (!a.applicable || !r.applicable) return { applicable: false, asOf: input.asOf }
  const tagA = L2113.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  const tagR = R2288.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  return {
    applicable: true,
    asOf: input.asOf,
    version: tagR,
    sources: sources(source('l211_3', tagA), source('r228_8', tagR)),
    required: a.inscriptionEnCompte,
    keptByCompanyAllowed: a.compteTenuParLEmetteurPermis && r.etablisParLaSocieteOuUnePersonneHabilitee,
    chronologicalAllowed: r.tenueChronologiquePermise,
    durableMediumAllowed: r.supportPapierOuDurablePermis,
    alphabeticalFilesProveAgainstRegisters: false,
  }
}

// --- SAS with one associé (L227-10, R227-1-1) --------------------------------

/**
 * Regulated agreements of an SAS (C. com. L227-10, from 2017-05-06): with
 * one associé, only a mention in the register of decisions (al. 4); with
 * several, a report to the associés, who rule on it (al. 1 and 2).
 * Replaces Kledg's soleAssociateAgreements (lib/registers/law-missing.ts).
 */
export function sasRegulatedAgreements(input: { asOf: string; associates: number }): Dated<{ mentionInRegister: boolean; reportToAssociates: boolean }> {
  if (!Number.isSafeInteger(input.associates) || input.associates < 1) throw new RangeError(`associates must be a whole number, one or more, got ${input.associates}`)
  const asOf = day(input.asOf)
  const r = L22710.conventions({ dateAppreciationIn: asOf, nombreDAssociesIn: BigInt(input.associates) })
  const tag = L22710.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: tag, sources: sources(source('l227_10', tag)), mentionInRegister: r.mentionAuRegistreDesDecisions, reportToAssociates: r.rapportAuxAssocies }
}

/**
 * The register of decisions of an SAS kept electronically (C. com.
 * R227-1-1, from 2019-11-04): when the statuts provide for it without
 * setting its terms, the minutes bear an advanced electronic signature and
 * an electronic time-stamp. No text extends to the SAS the numbered and
 * initialled register of R221-3. Replaces Kledg's sasDecisionRegisterForm
 * (lib/registers/law-missing.ts).
 */
export function sasDecisionRegisterForm(input: { asOf: string; electronicPerStatutes: boolean; statutesSetTerms?: boolean }): Dated<{ advancedSignatureRequired: boolean; timestampRequired: boolean; numberedAndInitialledRequired: false }> {
  const asOf = day(input.asOf)
  const r = R22711.procesVerbauxElectroniques({ dateAppreciationIn: asOf, formeElectroniquePrevueParLesStatutsIn: input.electronicPerStatutes, modalitesPreciseesParLesStatutsIn: input.statutesSetTerms ?? false })
  const tag = R22711.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('r227_1_1', tag), art('C. com., art. L227-9', 'LEGIARTI000051322706')),
    advancedSignatureRequired: r.signatureElectroniqueAvanceeExigee,
    timestampRequired: r.horodatageExige,
    numberedAndInitialledRequired: false,
  }
}

// --- Beneficial owners (CMF R561-1, R561-55, R561-56) ------------------------

export interface BeneficialOwnerThreshold {
  /** 25 %: strictly more qualifies, 25 % exactly does not. */
  thresholdPercent: number
  strictlyAbove: true
  /** The person given is a beneficial owner (when shares or control are given). */
  beneficialOwner: boolean
}

/**
 * The beneficial owner of a company (CMF R561-1, al. 1, from 2018-04-21): a
 * natural person holding, directly or indirectly, more than 25 % of the
 * capital or of the votes, or controlling it otherwise (C. com. L233-3, I,
 * 3° and 4°). Replaces Kledg's beneficialOwnerThreshold
 * (lib/registers/law-missing.ts).
 */
export function beneficialOwnerThreshold(input: { asOf: string; capitalShare?: number; votingShare?: number; otherControl?: boolean }): Dated<BeneficialOwnerThreshold> {
  const asOf = day(input.asOf)
  const r = R5611.parDetention({
    dateAppreciationIn: asOf,
    partDuCapitalIn: fraction(input.capitalShare ?? 0, 'capitalShare'),
    partDesDroitsDeVoteIn: fraction(input.votingShare ?? 0, 'votingShare'),
    controleParToutAutreMoyenIn: input.otherControl ?? false,
  })
  const tag = R5611.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('r561_1', tag), art('CMF, art. L561-2-2', 'LEGIARTI000033517537')),
    thresholdPercent: Number((r.seuil.num * 100n) / r.seuil.den),
    strictlyAbove: true,
    beneficialOwner: r.beneficiaireEffectif,
  }
}

/** Legal forms of R561-1, al. 2 (SASU and SELAS: an SAS; EURL and SELARL: a SARL; SCI: a société civile). */
export type BeneficialOwnerForm = 'SNC' | 'SCS' | 'SARL' | 'EURL' | 'SELARL' | 'SCA' | 'SC' | 'SCI' | 'SA' | 'SA-directoire' | 'SAS' | 'SASU' | 'SELAS' | 'other'

export type LegalRepresentativeTitle = 'gérant' | 'directeur général' | 'directeur général unique' | 'président du directoire' | 'président'

const TITLES: Record<R5611.Qualite['tag'], LegalRepresentativeTitle> = {
  Gerant: 'gérant',
  DirecteurGeneral: 'directeur général',
  DirecteurGeneralUnique: 'directeur général unique',
  PresidentDuDirectoire: 'président du directoire',
  President: 'président',
}

function representativeForm(form: BeneficialOwnerForm): R5611.FormeDeSociete {
  const F = R5611.FormeDeSociete
  switch (form) {
    case 'SNC':
      return F.SocieteEnNomCollectif(unit)
    case 'SCS':
      return F.SocieteEnCommanditeSimple(unit)
    case 'SARL':
    case 'EURL':
    case 'SELARL':
      return F.SocieteAResponsabiliteLimitee(unit)
    case 'SCA':
      return F.SocieteEnCommanditeParActions(unit)
    case 'SC':
    case 'SCI':
      return F.SocieteCivile(unit)
    case 'SA':
      return F.SocieteAnonymeAConseilDAdministration(unit)
    case 'SA-directoire':
      return F.SocieteAnonymeADirectoire(unit)
    case 'SAS':
    case 'SASU':
    case 'SELAS':
      return F.SocieteParActionsSimplifiee(unit)
    case 'other':
      return F.AutreForme(unit)
  }
}

/**
 * Who is the beneficial owner when no natural person qualifies under the
 * first paragraph (CMF R561-1, al. 2): the legal representatives by form;
 * for an SAS the président and, "le cas échéant", the directeur général
 * (d). A legal person in the roles of a or d is replaced by the natural
 * persons representing it (last paragraph). Replaces Kledg's
 * beneficialOwnerFallback (lib/registers/law-missing.ts).
 */
export function beneficialOwnerFallback(input: { asOf: string; form: BeneficialOwnerForm }): Dated<{ titles: LegalRepresentativeTitle[]; legalPersonLookThrough: boolean }> {
  const asOf = day(input.asOf)
  const r = R5611.representantsLegaux({ dateAppreciationIn: asOf, formeIn: representativeForm(input.form) })
  const tag = R5611.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('r561_1', tag)),
    titles: r.qualites.map((q) => TITLES[q.tag]),
    legalPersonLookThrough: r.personneMoraleRemplaceeParSesRepresentants,
  }
}

/**
 * Last day to ask for the update of the declared beneficial owners after a
 * change on `changedOn` (CMF R561-55, al. 1, from 2023-01-01): within
 * thirty days, the day of the change not counted, not postponed. Replaces
 * Kledg's beneficialOwnerUpdateDeadline (lib/registers/law-missing.ts).
 */
export function beneficialOwnerUpdateDeadline(input: { changedOn: string }): Dated<{ dueDate: string; days: number }> {
  const asOf = day(input.changedOn)
  const r = R56155.inscriptionModificative({ dateAppreciationIn: asOf })
  const tag = R56155.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.changedOn }
  return { applicable: true, asOf: input.changedOn, version: tag, sources: sources(source('r561_55', tag)), dueDate: iso(r.dateLimite), days: Number(r.jours) }
}

export type BeneficialOwnerCompanyField = 'name' | 'legalForm' | 'seat' | 'registration'
export type BeneficialOwnerPersonField = 'surname' | 'usageName' | 'pseudonym' | 'firstNames' | 'birth' | 'nationality' | 'address' | 'control' | 'since'

const COMPANY_FIELDS: Record<R56156.InformationSurLaSociete['tag'], { id: BeneficialOwnerCompanyField; label: string }> = {
  DenominationOuRaisonSociale: { id: 'name', label: 'Dénomination ou raison sociale' },
  FormeJuridique: { id: 'legalForm', label: 'Forme juridique' },
  AdresseDuSiegeSocial: { id: 'seat', label: 'Adresse du siège social' },
  NumeroUniqueDIdentificationRcsEtVilleDuGreffe: { id: 'registration', label: "Numéro unique d'identification complété par la mention RCS suivie du nom de la ville où se trouve le greffe" },
}

const PERSON_FIELDS: Record<R56156.InformationSurLeBeneficiaire['tag'], { id: BeneficialOwnerPersonField; label: string }> = {
  Nom: { id: 'surname', label: 'Nom' },
  NomDUsage: { id: 'usageName', label: "Nom d'usage" },
  Pseudonyme: { id: 'pseudonym', label: 'Pseudonyme' },
  Prenoms: { id: 'firstNames', label: 'Prénoms' },
  DateEtLieuDeNaissance: { id: 'birth', label: 'Date et lieu de naissance' },
  Nationalite: { id: 'nationality', label: 'Nationalité' },
  AdressePersonnelle: { id: 'address', label: 'Adresse personnelle' },
  NatureModalitesEtEtendueDuControle: { id: 'control', label: 'Nature, modalités et étendue du contrôle exercé sur la société' },
  DateALaquelleLaPersonneEstDevenueBeneficiaireEffectif: { id: 'since', label: 'Date à laquelle la personne est devenue bénéficiaire effectif' },
}

/**
 * What the declaration of the beneficial owners carries (CMF R561-56, from
 * 2026-04-26): the company (1°) and each beneficial owner (2°, a to c), in
 * the order of the text. Replaces Kledg's
 * beneficialOwnerDeclarationContents (lib/registers/law-missing.ts), which
 * lacks the pseudonym of the 2026 version.
 */
export function beneficialOwnerDeclarationContents(input: { asOf: string }): Dated<{ company: Array<{ id: BeneficialOwnerCompanyField; label: string }>; owner: Array<{ id: BeneficialOwnerPersonField; label: string }> }> {
  const asOf = day(input.asOf)
  const r = R56156.declaration({ dateAppreciationIn: asOf })
  const tag = R56156.texteApplicable({ dateAppreciationIn: asOf }).texte.tag
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: tag,
    sources: sources(source('r561_56', tag)),
    company: r.societe.map((x) => COMPANY_FIELDS[x.tag]),
    owner: r.beneficiaire.map((x) => PERSON_FIELDS[x.tag]),
  }
}
