/**
 * Duties of a company that owns real estate: the taxes foncières (who owes
 * them, CGI art. 1400; the facts of 1 January, CGI art. 1415; the 10 %
 * surcharge of a late payment and the last day to pay, CGI art. 1730), the
 * declaration of the occupation of dwellings (« Gérer mes biens
 * immobiliers », CGI art. 1418) and its fine (CGI art. 1770 terdecies), the
 * declaration of new constructions and changes within ninety days (CGI art.
 * 1406) and its fine (CGI art. 1729 C), the yearly tax on offices, shops,
 * storage and parking in Île-de-France (CGI art. 231 ter), the tax on
 * vacant dwellings (CGI art. 232, until 2026), the scope of the taxe
 * d'habitation on secondary residences (CGI art. 1407) and the 3 % tax on
 * real estate held by legal entities with its yearly 2746 return (CGI art.
 * 990 D to 990 G).
 *
 * Money in integer cents; days as yyyy-mm-dd. Yearly rules take the year of
 * imposition; the version of the law is the one in force on 1 January of
 * that year unless a function says otherwise.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { otherTaxAccounts, type AccountRef } from '../comptabilite/pcg-comptes.js'
import * as Cgi1400 from '../../generated/Cgi_1400.js'
import * as Cgi1415 from '../../generated/Cgi_1415.js'
import * as Cgi1730 from '../../generated/Cgi_1730.js'
import * as Cgi1418 from '../../generated/Cgi_1418.js'
import * as Cgi1770Terdecies from '../../generated/Cgi_1770_terdecies.js'
import * as Cgi1406 from '../../generated/Cgi_1406.js'
import * as Cgi1729C from '../../generated/Cgi_1729_c.js'
import * as Cgi231Ter from '../../generated/Cgi_231_ter.js'
import * as Cgi232 from '../../generated/Cgi_232.js'
import * as Cgi1407 from '../../generated/Cgi_1407.js'
import * as Cgi990D from '../../generated/Cgi_990_d.js'
import * as Cgi990E from '../../generated/Cgi_990_e.js'
import * as Cgi990F from '../../generated/Cgi_990_f.js'
import * as Cgi990G from '../../generated/Cgi_990_g.js'

const unit: R.Unit = null

const VERSIONS = {
  '1400': { label: 'CGI, art. 1400', ids: { Cgi1400_2017_03_02: 'LEGIARTI000034110958' } },
  '1415': {
    label: 'CGI, art. 1415',
    ids: { Cgi1415_1979_07_01: 'LEGIARTI000006306109', Cgi1415_2023_01_01: 'LEGIARTI000041464809', Cgi1415_2025_02_16: 'LEGIARTI000051219169' },
  },
  '1730': {
    label: 'CGI, art. 1730',
    ids: { Cgi1730_2019_01_01: 'LEGIARTI000033812320', Cgi1730_2023_01_01: 'LEGIARTI000041464736', Cgi1730_2025_02_16: 'LEGIARTI000051219475' },
  },
  '1418': {
    label: 'CGI, art. 1418',
    ids: { Cgi1418_2023_01_01: 'LEGIARTI000041414402', Cgi1418_2025_02_16: 'LEGIARTI000051219798', Cgi1418_2026_02_21: 'LEGIARTI000053546060' },
  },
  '1770 terdecies': {
    label: 'CGI, art. 1770 terdecies',
    ids: { Cgi1770terdecies2023_01_01: 'LEGIARTI000041414600', Cgi1770terdecies2025_02_16: 'LEGIARTI000051219806' },
  },
  '1406': { label: 'CGI, art. 1406', ids: { Cgi1406_2020_01_01: 'LEGIARTI000041471070' } },
  '1729 C': { label: 'CGI, art. 1729 C', ids: { Cgi1729c2020_12_31: 'LEGIARTI000042913666' } },
  '231 ter': {
    label: 'CGI, art. 231 ter',
    ids: {
      Cgi231ter2024_06_02: 'LEGIARTI000049641612',
      Cgi231ter2025_02_16: 'LEGIARTI000051219732',
      Cgi231ter2025_06_19: 'LEGIARTI000051764940',
      Cgi231ter2026_01_01: 'LEGIARTI000053544482',
      Cgi231ter2026_07_01: 'LEGIARTI000054373406',
      Cgi231ter2026_08_20: 'LEGIARTI000054713030',
    },
  },
  '232': { label: 'CGI, art. 232', ids: { Cgi232_2023_01_01: 'LEGIARTI000046872468' } },
  '1407': {
    label: 'CGI, art. 1407',
    ids: {
      Cgi1407_2023_01_01: 'LEGIARTI000041464837',
      Cgi1407_2025_01_01: 'LEGIARTI000048846523',
      Cgi1407_2025_02_16: 'LEGIARTI000051219620',
      Cgi1407_2026_02_21: 'LEGIARTI000053544986',
    },
  },
  '990 D': { label: 'CGI, art. 990 D', ids: { Cgi990d2008_01_01: 'LEGIARTI000018014411' } },
  '990 E': { label: 'CGI, art. 990 E', ids: { Cgi990e2014_01_04: 'LEGIARTI000028441448', Cgi990e2026_06_27: 'LEGIARTI000054334448' } },
  '990 F': { label: 'CGI, art. 990 F', ids: { Cgi990f2015_01_01: 'LEGIARTI000030061776', Cgi990f2026_06_27: 'LEGIARTI000054334436' } },
  '990 G': { label: 'CGI, art. 990 G', ids: { Cgi990g1999_03_31: 'LEGIARTI000006305699' } },
} as const

type Article = keyof typeof VERSIONS

/** The Légifrance source of a version (a Texte constructor of the module). */
function source(article: Article, tag: string): LawSource {
  const id = (VERSIONS[article].ids as Record<string, string>)[tag]
  if (id === undefined) throw new Error(`No LEGIARTI id for CGI ${article} version ${tag}`)
  return art(VERSIONS[article].label, id)
}

function firstOfYear(year: number): string {
  if (!Number.isSafeInteger(year) || year < 1 || year > 9999) throw new RangeError(`year must be a calendar year, got ${year}`)
  return `${String(year).padStart(4, '0')}-01-01`
}

function nonNegative(cents: number, name: string): R.Money {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError(`${name} must be a whole number of cents at least 0, got ${cents}`)
  return BigInt(cents)
}

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number at least 0, got ${n}`)
  return BigInt(n)
}

function decimal(x: number, name: string, max = Number.MAX_SAFE_INTEGER): R.Decimal {
  if (!Number.isFinite(x) || x < 0 || x > max) throw new RangeError(`${name} must be a number between 0 and ${max}, got ${x}`)
  return R.Decimal.of(String(x))
}

const percent = (d: R.Decimal): number => Math.round((Number(d.num) / Number(d.den)) * 1_000_000) / 10_000
const ratio = (d: R.Decimal): number => Number(d.num) / Number(d.den)

// --- Taxes foncières: who owes them, on which facts (CGI art. 1400, 1415) ---

/**
 * The right the company has on a building or a plot of land (CGI art. 1400):
 * `owner` (full ownership, no usufruct, no lease of II, no fiducie),
 * `bareOwner` (the building is subject to a usufruct), `usufructuary`,
 * `lessorUnderRealRightLease` (owner of a building let by bail
 * emphytéotique, à construction, réel solidaire, à réhabilitation, or under
 * an AOT constituting a real right), `lesseeUnderRealRightLease` (the
 * emphytéote, the preneur, the titulaire), `coownershipCompanyMember` and
 * `coownershipCompany` (société immobilière de copropriété, CGI art. 1655
 * ter), `trustSettlor` and `trustee` (fiducie).
 */
export type PropertyRight =
  | 'owner'
  | 'bareOwner'
  | 'usufructuary'
  | 'lessorUnderRealRightLease'
  | 'lesseeUnderRealRightLease'
  | 'coownershipCompanyMember'
  | 'coownershipCompany'
  | 'trustSettlor'
  | 'trustee'

const SITUATIONS: Record<PropertyRight, Cgi1400.Situation> = {
  owner: Cgi1400.Situation.Proprietaire(unit),
  bareOwner: Cgi1400.Situation.NuProprietaire(unit),
  usufructuary: Cgi1400.Situation.Usufruitier(unit),
  lessorUnderRealRightLease: Cgi1400.Situation.ProprietaireBailleurDroitReel(unit),
  lesseeUnderRealRightLease: Cgi1400.Situation.PreneurOuTitulaireDroitReel(unit),
  coownershipCompanyMember: Cgi1400.Situation.MembreSocieteCopropriete(unit),
  coownershipCompany: Cgi1400.Situation.SocieteCopropriete(unit),
  trustSettlor: Cgi1400.Situation.ConstituantFiducie(unit),
  trustee: Cgi1400.Situation.Fiduciaire(unit),
}

export interface PropertyTaxLiability {
  /** 1 January of the year: the facts the tax is established on (CGI art. 1415). */
  factsOn: string
  /** The company holds the property on 1 January of the year. */
  heldOnJanuary1: boolean
  /** The tax of the whole year is established in the company's name: it holds the property on 1 January and its right makes it the debtor (CGI art. 1400). */
  liable: boolean
  /** A member of a société immobilière de copropriété is taxed for its share of the buildings (CGI art. 1400, III). */
  forItsShare: boolean
  /** The charge account (63512 Taxes foncières) and the credit account (447) of the PCG. */
  chargeAccount: AccountRef
  creditAccount: AccountRef
}

/**
 * Whether the company owes the taxe foncière (built or unbuilt) of `year` on
 * a property: the tax is established for the whole year on the facts of 1
 * January (CGI art. 1415) in the name of the owner, or of the usufructuary,
 * the lessee under a real-right lease or the trustee (CGI art. 1400).
 * `heldFrom` is the first day the company holds the property; `heldUntil`,
 * when it sold it, the first day it no longer does. A property bought on 1
 * January is the buyer's that day. The cotisation itself (cadastral rental
 * value, rates voted by the communes) is on the avis and is not computed
 * here; it is charged to 63512 by the credit of 447. `version` is the one
 * of CGI art. 1400.
 */
export function propertyTaxLiability(input: { year: number; right: PropertyRight; heldFrom: string; heldUntil?: string | null }): Dated<PropertyTaxLiability> {
  const asOf = firstOfYear(input.year)
  const d = day(asOf)
  const t1400 = Cgi1400.texteApplicable({ dateAppreciationIn: d }).texte
  const t1415 = Cgi1415.texteApplicable({ dateAppreciationIn: d }).texte
  if (t1400.tag === 'AucunTexte' || t1415.tag === 'AucunTexte') return { applicable: false, asOf }
  const from = day(input.heldFrom)
  const until = input.heldUntil ?? null
  const facts = Cgi1415.faitsAuPremierJanvier({
    dateAppreciationIn: d,
    debutDetentionIn: from,
    detentionTermineeIn: until !== null,
    finDetentionIn: until !== null ? day(until) : from,
  })
  const debtor = Cgi1400.redevable({ dateAppreciationIn: d, situationIn: SITUATIONS[input.right] })
  const accounts = otherTaxAccounts('propertyTax')
  return {
    applicable: true,
    asOf,
    version: t1400.tag,
    sources: [source('1400', t1400.tag), source('1415', t1415.tag), ...accounts.sources],
    factsOn: iso(facts.dateDesFaits),
    heldOnJanuary1: facts.detenuAuPremierJanvier,
    liable: facts.imposePourLAnneeEntiere && debtor.redevable,
    forItsShare: debtor.pourSaPart,
    chargeAccount: accounts.charge,
    creditAccount: accounts.credit,
  }
}

// --- Late payment of a tax assessed by roll (CGI art. 1730) -----------------

/**
 * A tax assessed by roll (CGI art. 1730, 1): `incomeTax`,
 * `socialContributions` (recovered as income tax), `housingTax` (taxe
 * d'habitation, on secondary residences since 2023), `propertyTax` (taxes
 * foncières), `assimilated` (a tax recovered as those, such as the tax on
 * vacant dwellings, CGI art. 232, VII), `realEstateWealthTax`, `other`
 * (none of them: no surcharge under this article).
 */
export type RollTax = 'incomeTax' | 'socialContributions' | 'housingTax' | 'propertyTax' | 'assimilated' | 'realEstateWealthTax' | 'other'

const ROLL_TAXES: Record<RollTax, Cgi1730.Impot> = {
  incomeTax: Cgi1730.Impot.ImpotSurLeRevenu(unit),
  socialContributions: Cgi1730.Impot.ContributionsSocialesRecouvreesCommeImpotSurLeRevenu(unit),
  housingTax: Cgi1730.Impot.TaxeHabitation(unit),
  propertyTax: Cgi1730.Impot.TaxesFoncieres(unit),
  assimilated: Cgi1730.Impot.ImpositionRecouvreeCommeLesPrecedentes(unit),
  realEstateWealthTax: Cgi1730.Impot.ImpotSurLaFortuneImmobiliere(unit),
  other: Cgi1730.Impot.AutreImpot(unit),
}

/**
 * The last day to pay a tax assessed by roll without the 10 % surcharge
 * (CGI art. 1730, 2, a): forty-five days after the date of mise en
 * recouvrement printed on the avis (`assessedOn`), and never before 14
 * September for a tax of the year of the roll (the 15 October deadline of
 * the taxe foncière when the roll is of 31 August). With `paidOn`, the
 * surcharge due on `unpaidCents` (10 %, to the cent). `alreadySurcharged`:
 * the sum was surcharged under CGI art. 1729 G. The fifteen-day extension
 * of individuals paying online (5) is not applied. `asOf` is `assessedOn`.
 */
export function rollTaxLatePayment(input: { tax: RollTax; year: number; assessedOn: string; unpaidCents?: number; paidOn?: string | null; alreadySurcharged?: boolean }): Dated<{
  concerned: boolean
  lastDayWithoutSurcharge: string
  ratePercent: number
  surchargeCents: number
}> {
  const asOf = input.assessedOn
  const d = day(asOf)
  firstOfYear(input.year)
  const { texte } = Cgi1730.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cgi1730.majoration({
    dateAppreciationIn: d,
    impotIn: ROLL_TAXES[input.tax],
    anneeImpositionIn: BigInt(input.year),
    sommeImpayeeIn: nonNegative(input.unpaidCents ?? 0, 'unpaidCents'),
    datePaiementIn: input.paidOn ? day(input.paidOn) : d,
    dejaMajoree1729GIn: input.alreadySurcharged ?? false,
  })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [source('1730', texte.tag)],
    concerned: r.concerne,
    lastDayWithoutSurcharge: iso(r.dernierJourSansMajoration),
    ratePercent: percent(r.taux),
    surchargeCents: cents(r.majoration),
  }
}

// --- Occupation of dwellings, « Gérer mes biens immobiliers » (CGI art. 1418, 1770 terdecies) ---

/**
 * Whether the company, owner of dwellings, must declare their occupation in
 * `year` (CGI art. 1418, I): before 1 July (last day 30 June), unless no
 * information it sent has changed since its last declaration; a company
 * that never declared must. `delegatedToManager`: a local let or made
 * available for sub-letting whose update the owner delegated to the
 * manager, who answers for the declaration from 21 February 2026. The
 * version is the one in force on 30 June of the year.
 */
export function housingOccupancyDeclaration(input: {
  year: number
  ownsDwellings: boolean
  declaredBefore: boolean
  changedSinceLastDeclaration: boolean
  delegatedToManager?: boolean
}): Dated<{ due: boolean; dueDate: string; managerDeclares: boolean; finePerPremisesCents: number | null }> {
  firstOfYear(input.year)
  const asOf = `${String(input.year).padStart(4, '0')}-06-30`
  const d = day(asOf)
  const { texte } = Cgi1418.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cgi1418.declaration({
    dateAppreciationIn: d,
    proprietaireDeLocauxDHabitationIn: input.ownsDwellings,
    declarationAnterieureIn: input.declaredBefore,
    changementDepuisDerniereDeclarationIn: input.changedSinceLastDeclaration,
    miseAJourDelegueeIn: input.delegatedToManager ?? false,
  })
  const fine = housingOccupancyFine({ asOf, undeclaredPremises: 1 })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [source('1418', texte.tag), ...(fine.applicable ? fine.sources : [])],
    due: r.declarationDue,
    dueDate: iso(r.dateLimite),
    managerDeclares: r.declarantGestionnaire,
    finePerPremisesCents: fine.applicable ? fine.finePerPremisesCents : null,
  }
}

/**
 * The fine for failing the declaration of CGI art. 1418, I (CGI art. 1770
 * terdecies): 150 € per local not declared and per local declared with an
 * omission or an inaccuracy (count each local once); none when another
 * higher fine or surcharge applies to the same facts. `asOf` is the day of
 * the failure.
 */
export function housingOccupancyFine(input: { asOf: string; undeclaredPremises?: number; inaccuratePremises?: number; higherSanctionApplies?: boolean }): Dated<{ finePerPremisesCents: number; fineCents: number }> {
  const d = day(input.asOf)
  const { texte } = Cgi1770Terdecies.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi1770Terdecies.amende({
    dateAppreciationIn: d,
    locauxNonDeclaresIn: whole(input.undeclaredPremises ?? 0, 'undeclaredPremises'),
    locauxAvecOmissionIn: whole(input.inaccuratePremises ?? 0, 'inaccuratePremises'),
    autreSanctionPlusEleveeIn: input.higherSanctionApplies ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('1770 terdecies', texte.tag)], finePerPremisesCents: cents(r.amendeParLocal), fineCents: cents(r.amende) }
}

// --- New constructions and changes (CGI art. 1406, 1729 C) ------------------

/**
 * The declaration of a new construction, or of a change of consistency, of
 * allocation or of use of a building or a plot of land (CGI art. 1406, I;
 * forms H1, H2, IL, 6660-REV): due within ninety days of its final
 * completion (`completedOn`, the asOf). With `filedOn`, whether it was late
 * and, then, the day from which a temporary exemption of taxe foncière
 * motivated by the change applies again: 1 January of the second year after
 * the filing (II, read with BOI-IF-TFB-10-70). Also the fines of CGI art.
 * 1729 C: 150 € when not filed in time, 15 € per omission, 60 € to 150 €
 * per declaration (propertyDeclarationFine).
 */
export function propertyChangeDeclaration(input: { completedOn: string; filedOn?: string | null }): Dated<{ dueDate: string; late: boolean; exemptionResumesOn: string | null; lateFilingFineCents: number | null }> {
  const asOf = input.completedOn
  const d = day(asOf)
  const { texte } = Cgi1406.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const filed = input.filedOn ?? null
  const r = Cgi1406.declaration({ dateAppreciationIn: d, deposeeIn: filed !== null, dateDepotIn: filed !== null ? day(filed) : d })
  const fine = propertyDeclarationFine({ asOf: iso(r.dateLimite), notFiledInTime: true })
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources: [source('1406', texte.tag), ...(fine.applicable ? fine.sources : [])],
    dueDate: iso(r.dateLimite),
    late: r.horsDelai,
    exemptionResumesOn: r.horsDelai ? iso(r.exonerationACompterDu) : null,
    lateFilingFineCents: fine.applicable ? fine.fineCents : null,
  }
}

/**
 * The fine of a declaration of CGI art. 1406, 1496 ter, 1518 ter (III) or of
 * loi n° 2019-1479, art. 146, VI (CGI art. 1729 C): 150 € when it is not
 * filed in time, 15 € per omission or inaccuracy, the total per declaration
 * at least 60 € (when a fine is due) and at most 150 €. `asOf` is the day of
 * the failure.
 */
export function propertyDeclarationFine(input: { asOf: string; notFiledInTime?: boolean; omissions?: number }): Dated<{ fineCents: number }> {
  const d = day(input.asOf)
  const { texte } = Cgi1729C.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cgi1729C.amende({ dateAppreciationIn: d, defautDeProductionIn: input.notFiledInTime ?? false, omissionsIn: whole(input.omissions ?? 0, 'omissions') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('1729 C', texte.tag)], fineCents: cents(r.amende) }
}

// --- Taxe sur les bureaux en Île-de-France (CGI art. 231 ter) ----------------

/** The category of premises of CGI art. 231 ter, III. */
export type IdfPremisesCategory = 'offices' | 'shops' | 'storage' | 'parking'
/** The tariff district of the commune (CGI art. 231 ter, VI, 1, a, 1° to 3°), before the DSU-CS and FSRIF derogation. */
export type IdfTaxDistrict = 1 | 2 | 3 | 4

const CATEGORIES: Record<IdfPremisesCategory, Cgi231Ter.Categorie> = {
  offices: Cgi231Ter.Categorie.Bureaux(unit),
  shops: Cgi231Ter.Categorie.LocauxCommerciaux(unit),
  storage: Cgi231Ter.Categorie.LocauxDeStockage(unit),
  parking: Cgi231Ter.Categorie.SurfacesDeStationnement(unit),
}
const DISTRICTS: Record<IdfTaxDistrict, Cgi231Ter.Circonscription> = {
  1: Cgi231Ter.Circonscription.Premiere(unit),
  2: Cgi231Ter.Circonscription.Deuxieme(unit),
  3: Cgi231Ter.Circonscription.Troisieme(unit),
  4: Cgi231Ter.Circonscription.Quatrieme(unit),
}
const DISTRICT_NUMBER: Record<Cgi231Ter.Circonscription['tag'], IdfTaxDistrict> = { Premiere: 1, Deuxieme: 2, Troisieme: 3, Quatrieme: 4 }

export interface IdfOfficeTax {
  /** Surface under which the category is exempt (V, 3°): 100, 2 500, 5 000 or 500 m². */
  exemptBelowSquareMeters: number
  exempt: boolean
  /** The district whose tariff applies: the third becomes the fourth for a commune eligible to both the DSU-CS and the FSRIF. */
  tariffDistrict: IdfTaxDistrict
  /** The year whose tariffs the text in force on 31 December of `year` sets. */
  tariffsYear: number
  /** The text sets the tariffs of `year` (else rateCents and taxCents are null: tariffs updated by the CPI forecast, published by the administration). */
  tariffsSet: boolean
  /** Tariff per m², in cents (−10 % rounded up to the cent in a second-district commune eligible to both). */
  rateCents: number | null
  taxCents: number | null
  /** Return 6705-B with the payment, « avant le 1er mars »: the last day of February. */
  returnDueDate: string
  /** Not deductible from the taxable result (IX). */
  deductible: boolean
}

/**
 * The yearly tax on offices, shops, storage premises and parking surfaces in
 * Île-de-France (CGI art. 231 ter) for one category of premises the company
 * owns, or holds a real right on, on 1 January of `year`. `surfaceSquareMeters`
 * is the surface of all the premises of that category it holds at the same
 * address or in the same topographic group (IV). `dsuAndFsrif`: the commune
 * was eligible to both the DSU-CS and the FSRIF the year before.
 * `reducedOfficeRate`: offices of the bodies of VI, 1, a, last paragraph.
 * `otherExemption`: another exemption of V or V bis applies. Rules of the
 * version in force on 1 January (the version), tariffs of the version in
 * force on 31 December that sets them for the year. Rules held from the
 * version of 2 June 2024: not applicable for 2024.
 */
export function idfOfficeTax(input: {
  year: number
  category: IdfPremisesCategory
  district: IdfTaxDistrict
  surfaceSquareMeters: number
  dsuAndFsrif?: boolean
  reducedOfficeRate?: boolean
  otherExemption?: boolean
}): Dated<IdfOfficeTax> {
  const asOf = firstOfYear(input.year)
  const d = day(asOf)
  const { texte } = Cgi231Ter.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const tariffs = Cgi231Ter.texteApplicable({ dateAppreciationIn: day(`${String(input.year).padStart(4, '0')}-12-31`) }).texte
  if (!(input.district in DISTRICTS)) throw new RangeError(`district must be 1, 2, 3 or 4, got ${input.district}`)
  const r = Cgi231Ter.taxe({
    dateAppreciationIn: d,
    categorieIn: CATEGORIES[input.category],
    circonscriptionIn: DISTRICTS[input.district],
    communeDsuEtFsrifIn: input.dsuAndFsrif ?? false,
    tarifReduitBureauxIn: input.reducedOfficeRate ?? false,
    superficieIn: decimal(input.surfaceSquareMeters, 'surfaceSquareMeters'),
    autreExonerationIn: input.otherExemption ?? false,
  })
  const sources = [source('231 ter', texte.tag)]
  if (tariffs.tag !== texte.tag && tariffs.tag !== 'AucunTexte') sources.push(source('231 ter', tariffs.tag))
  return {
    applicable: true,
    asOf,
    version: texte.tag,
    sources,
    exemptBelowSquareMeters: ratio(r.seuilSuperficie),
    exempt: r.exonere,
    tariffDistrict: DISTRICT_NUMBER[r.circonscriptionTarifaire.tag],
    tariffsYear: Number(r.anneeDesTarifs),
    tariffsSet: r.tarifsFixes,
    rateCents: r.tarifsFixes ? cents(r.tarif) : null,
    taxCents: r.tarifsFixes ? cents(r.montant) : null,
    returnDueDate: iso(r.dateLimiteDeclaration),
    deductible: r.deductible,
  }
}

// --- Tax on vacant dwellings (CGI art. 232) ---------------------------------

/**
 * The tax on a vacant dwelling (taxe annuelle sur les logements vacants, CGI
 * art. 232) for `year`: due in a commune of the decree's list (`instituted`)
 * for a dwelling vacant since at least 1 January of the year before
 * (`vacantSince`), not occupied more than ninety consecutive days in that
 * year, not vacant against the owner's will (`involuntary`), not a social
 * dwelling of an HLM or SEM, owed by the owner who has held it since the
 * vacancy began; 17 % of the rental value (CGI art. 1409) the first year of
 * imposition, 34 % afterwards. Recovered as the taxe foncière (VII): late
 * payment under rollTaxLatePayment with `assimilated`. Held for 2023 to
 * 2026; the article is repealed from 2027 (taxe sur la vacance des locaux
 * d'habitation, CGI art. 1406 bis, not held).
 */
export function vacantDwellingTax(input: {
  year: number
  instituted: boolean
  vacantSince: string
  occupiedOver90ConsecutiveDays: boolean
  heldSinceVacancyStart: boolean
  firstYearOfImposition: boolean
  rentalValueCents: number
  socialHousing?: boolean
  involuntary?: boolean
}): Dated<{ factsOn: string; vacant: boolean; due: boolean; ratePercent: number; taxCents: number }> {
  const asOf = firstOfYear(input.year)
  const d = day(asOf)
  const { texte } = Cgi232.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cgi232.taxe({
    dateAppreciationIn: d,
    communeOuLaTaxeEstInstitueeIn: input.instituted,
    debutVacanceIn: day(input.vacantSince),
    occupePlusDe90JoursConsecutifsIn: input.occupiedOver90ConsecutiveDays,
    logementSocialIn: input.socialHousing ?? false,
    disposeDepuisLeDebutDeLaVacanceIn: input.heldSinceVacancyStart,
    vacanceInvolontaireIn: input.involuntary ?? false,
    premiereAnneeDImpositionIn: input.firstYearOfImposition,
    valeurLocativeIn: nonNegative(input.rentalValueCents, 'rentalValueCents'),
  })
  return { applicable: true, asOf, version: texte.tag, sources: [source('232', texte.tag)], factsOn: iso(r.dateDesFaits), vacant: r.vacant, due: r.taxeDue, ratePercent: percent(r.taux), taxCents: cents(r.montant) }
}

// --- Taxe d'habitation on secondary residences (CGI art. 1407, 1415) --------

/**
 * Whether furnished premises the company has at its disposal on 1 January
 * of `year` are in the scope of the taxe d'habitation on secondary
 * residences (CGI art. 1407): a furnished dwelling that is nobody's main
 * residence (a flat kept for the director or guests). Until 15 February
 * 2025, also furnished premises the company occupies privately and that are
 * not in the CFE base (`furnishedPrivateUse`), and none of those liable to
 * the CFE (`cfeLiable`); since, including those liable to the CFE, but not
 * premises used only for the business (`exclusivelyProfessional`).
 * `excludedOrExempt`: another exclusion of II, or an exemption voted by the
 * commune. The debtor (CGI art. 1408) and the amount are on the avis; late
 * payment under rollTaxLatePayment with `housingTax`.
 */
export function secondHomeTaxScope(input: {
  year: number
  furnishedDwellingNotMainResidence: boolean
  furnishedPrivateUse?: boolean
  cfeLiable?: boolean
  exclusivelyProfessional?: boolean
  excludedOrExempt?: boolean
}): Dated<{ factsOn: string; inScope: boolean }> {
  const asOf = firstOfYear(input.year)
  const d = day(asOf)
  const { texte } = Cgi1407.texteApplicable({ dateAppreciationIn: d })
  const t1415 = Cgi1415.texteApplicable({ dateAppreciationIn: d }).texte
  if (texte.tag === 'AucunTexte' || t1415.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cgi1407.assujettissement({
    dateAppreciationIn: d,
    meubleDHabitationNonPrincipaleIn: input.furnishedDwellingNotMainResidence,
    meubleOccupeATitrePrivatifIn: input.furnishedPrivateUse ?? false,
    passibleCfeIn: input.cfeLiable ?? false,
    usageExclusivementProfessionnelIn: input.exclusivelyProfessional ?? false,
    excluOuExonereIn: input.excludedOrExempt ?? false,
  })
  return { applicable: true, asOf, version: texte.tag, sources: [source('1407', texte.tag), source('1415', t1415.tag)], factsOn: asOf, inScope: r.dansLeChamp }
}

// --- 3 % tax on real estate held by legal entities, return 2746 (CGI art. 990 D to 990 G) ---

/** The ground of exemption of CGI art. 990 E, in the order of the text, or `none`. `prorata` (3°, e) exempts only the share of the declared associés. */
export type RealEstateTaxExemption =
  | 'none'
  | 'sovereign'
  | 'minorRealEstateAssets'
  | 'listed'
  | 'smallShare'
  | 'pensionOrPublicInterest'
  | 'realEstateFund'
  | 'annualReturn'
  | 'commitment'
  | 'prorata'

const MOTIFS: Record<Cgi990E.Motif['tag'], RealEstateTaxExemption> = {
  AucuneExoneration: 'none',
  EtatOuOrganisationInternationale: 'sovereign',
  ActifsImmobiliersMinoritaires: 'minorRealEstateAssets',
  EntiteCotee: 'listed',
  QuotePartFaible: 'smallShare',
  RetraiteOuInteretGeneral: 'pensionOrPublicInterest',
  PlacementImmobilier: 'realEstateFund',
  DeclarationAnnuelle: 'annualReturn',
  EngagementDeCommuniquer: 'commitment',
  DeclarationAuProrata: 'prorata',
}

export interface RealEstateTax3Percent {
  exemption: RealEstateTaxExemption
  /** Wholly exempt (a ground other than `none` and `prorata`). */
  exempt: boolean
  /** Share of the market value still taxable: 1, 0, or the share of undeclared associés (3°, e). */
  taxableShare: number
  /** The buildings are taxable: held on 1 January, not in the stock of a marchand de biens (990 F). */
  inScope: boolean
  /** The company owes the tax (in scope and not wholly exempt). */
  liable: boolean
  ratePercent: number
  /** 3 % of the market value times the taxable share, to the cent. */
  taxCents: number
  /** The 2746 return is due (debtors; since 27 June 2026 also the companies exempt through 990 E, 3°, d or e). */
  returnDue: boolean
  /** 15 May of the year. */
  returnDueDate: string
  /** Not deductible from the taxable result (990 G). */
  deductible: boolean
}

/**
 * The 3 % tax on the market value of the buildings and real rights in
 * France a legal entity holds on 1 January of `year` (CGI art. 990 D), its
 * exemptions (990 E) and the 2746 return with the payment by 15 May (990
 * F), not deductible (990 G). For a company with its seat in France
 * (`qualifyingSeat`): exempt when its French real estate, without the
 * buildings it uses for its own non-real-estate business, is under 50 % of
 * its French assets (`frenchRealEstateAssetsCents` against
 * `frenchAssetsCents`), when its share of the buildings is under 100 000 €
 * or 5 % of their value, or when it files the 2746 every year with its
 * associés above 1 % (`filesAnnualReturn`; until 26 June 2026 also when it
 * took and keeps the commitment to give them on request, `commitment`).
 * `declaredShare` with `filesProrata` (3°, e): the share of the rights held
 * by the associés it declared. The version is the one of 990 E.
 */
export function realEstateTax3Percent(input: {
  year: number
  ownsFrenchRealEstate: boolean
  marketValueCents: number
  qualifyingSeat: boolean
  frenchRealEstateAssetsCents: number
  frenchAssetsCents: number
  shareOfBuildingsCents?: number
  dealerStock?: boolean
  sovereign?: boolean
  listed?: boolean
  pensionOrPublicInterest?: boolean
  realEstateFund?: boolean
  filesAnnualReturn?: boolean
  commitment?: boolean
  filesProrata?: boolean
  declaredShare?: number
}): Dated<RealEstateTax3Percent> {
  const asOf = firstOfYear(input.year)
  const d = day(asOf)
  const tD = Cgi990D.texteApplicable({ dateAppreciationIn: d }).texte
  const tE = Cgi990E.texteApplicable({ dateAppreciationIn: d }).texte
  const tF = Cgi990F.texteApplicable({ dateAppreciationIn: d }).texte
  const tG = Cgi990G.texteApplicable({ dateAppreciationIn: d }).texte
  if (tD.tag === 'AucunTexte' || tE.tag === 'AucunTexte' || tF.tag === 'AucunTexte' || tG.tag === 'AucunTexte') return { applicable: false, asOf }
  const value = nonNegative(input.marketValueCents, 'marketValueCents')
  const e = Cgi990E.exoneration({
    dateAppreciationIn: d,
    etatOuOrganisationInternationaleIn: input.sovereign ?? false,
    actifsImmobiliersEnFranceIn: nonNegative(input.frenchRealEstateAssetsCents, 'frenchRealEstateAssetsCents'),
    actifsFrancaisIn: nonNegative(input.frenchAssetsCents, 'frenchAssetsCents'),
    coteeIn: input.listed ?? false,
    siegeQualifieIn: input.qualifyingSeat,
    quotePartDesImmeublesIn: nonNegative(input.shareOfBuildingsCents ?? input.marketValueCents, 'shareOfBuildingsCents'),
    valeurVenaleDesImmeublesIn: value,
    retraiteOuInteretGeneralIn: input.pensionOrPublicInterest ?? false,
    placementImmobilierIn: input.realEstateFund ?? false,
    declareChaqueAnneeIn: input.filesAnnualReturn ?? false,
    engagementPrisEtRespecteIn: input.commitment ?? false,
    declareAuProrataIn: input.filesProrata ?? false,
    partDesDroitsDeclaresIn: decimal(input.declaredShare ?? 0, 'declaredShare', 1),
  })
  const f = Cgi990F.declaration({
    dateAppreciationIn: d,
    possedeAuPremierJanvierIn: input.ownsFrenchRealEstate,
    stockDeMarchandDeBiensIn: input.dealerStock ?? false,
    exonereeIn: e.exoneree,
    exonereeParDOuEIn: e.exonereeParDOuE,
  })
  const t = Cgi990D.taxe({ dateAppreciationIn: d, possedeDesImmeublesEnFranceIn: f.redevable, valeurVenaleIn: value })
  const share = f.redevable ? e.partImposable : R.Decimal.of('0')
  const taxCents = cents(R.multMonRat(t.montant, share))
  const g = Cgi990G.deductibilite({ dateAppreciationIn: d })
  return {
    applicable: true,
    asOf,
    version: tE.tag,
    sources: [source('990 D', tD.tag), source('990 E', tE.tag), source('990 F', tF.tag), source('990 G', tG.tag)],
    exemption: MOTIFS[e.motif.tag],
    exempt: e.exoneree,
    taxableShare: ratio(e.partImposable),
    inScope: f.imposable,
    liable: f.redevable,
    ratePercent: percent(t.taux),
    taxCents,
    returnDue: f.declarationDue,
    returnDueDate: iso(f.dateLimite),
    deductible: g.deductible,
  }
}
