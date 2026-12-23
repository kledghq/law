/**
 * Taxes diverses d'une société : déclaration des comptes d'actifs numériques
 * à l'étranger (3916-bis) et son amende, contribution sociale de solidarité
 * des sociétés (C3S), taxe sur les surfaces commerciales (TASCOM), taxe
 * annuelle sur les friches commerciales, taxe d'aménagement et taxe
 * d'archéologie préventive, taxe spéciale sur les conventions d'assurances
 * versée par l'assuré (2787), taxe sur les imprimés publicitaires et taxe
 * incitative à l'acquisition de véhicules à faibles émissions (3310-A).
 *
 * Yearly rules take the year; the others a day (asOf), named after the event
 * the law dates them by.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { decimalOf, percentOf } from '../commun/decimals.js'
import { fleetIncentiveTaxLiability } from '../fiscalite-locale/impots-locaux.js'
import { printedAdvertisingTaxLine } from '../formulaires/tva-is.js'
import { vatReturnDueDate } from '../tva/echeances.js'
import type { CompanyLegalForm } from '../societes/comptes.js'
import * as Crypto from '../../generated/Cgi_1649_bis_c.js'
import * as Fine from '../../generated/Cgi_1736.js'
import * as C3sForm from '../../generated/Securite_sociale_l137_30.js'
import * as C3sAmount from '../../generated/Securite_sociale_l137_32.js'
import * as C3sFiling from '../../generated/Securite_sociale_l137_35.js'
import * as C3sForm2018 from '../../generated/Securite_sociale_l651_1.js'
import * as C3sAmount2018 from '../../generated/Securite_sociale_l651_3.js'
import * as C3sFiling2018 from '../../generated/Securite_sociale_l651_5_3.js'
import * as Tascom from '../../generated/Loi_72_657_3.js'
import * as TascomDue from '../../generated/Loi_72_657_4.js'
import * as TascomFuel from '../../generated/Decret_95_85_1.js'
import * as TascomReduction from '../../generated/Decret_95_85_3.js'
import * as Wasteland from '../../generated/Cgi_1530.js'
import * as TaDue from '../../generated/Cgi_1635_quater_g.js'
import * as TaValue from '../../generated/Cgi_1635_quater_h.js'
import * as TaBase from '../../generated/Cgi_1635_quater_i.js'
import * as TaRates from '../../generated/Cgi_1635_quater_m.js'
import * as TaAmount from '../../generated/Cgi_1635_quater_l.js'
import * as TaFiling from '../../generated/Cgi_1635_quater_p.js'
import * as Archaeology from '../../generated/Cgi_235_ter_zg.js'
import * as InsExempt from '../../generated/Cgi_1000.js'
import * as InsRate from '../../generated/Cgi_1001.js'
import * as InsPayer from '../../generated/Cgian3_390.js'
import * as AdOld from '../../generated/Cgi_302_bis_ma.js'
import * as AdExempt from '../../generated/Cibs_l454_36.js'
import * as AdTax from '../../generated/Cibs_l454_37.js'
import * as AdFiling from '../../generated/Cibs_d454_9.js'
import * as FilingPeriod from '../../generated/Cibs_d161_27.js'
import * as LightVehicle from '../../generated/Cibs_l421_3_1.js'
import * as LowEmission from '../../generated/Environnement_l224_6_2.js'
import * as FleetTax from '../../generated/Cibs_l421_132_2.js'
import * as FleetTariff from '../../generated/Cibs_l421_132_3.js'
import * as FleetGap from '../../generated/Cibs_l421_132_4.js'
import * as FleetAdjusted from '../../generated/Cibs_l421_132_5.js'
import * as FleetRenewal from '../../generated/Cibs_l421_132_6.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, string>
type Tagged = { tag: string }

const yearOf = (year: number, month = 1, dayOfMonth = 1): string => {
  if (!Number.isSafeInteger(year) || year < 1 || year > 9999) throw new RangeError(`year must be a calendar year, got ${year}`)
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`
}
const dec = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number at least 0, got ${x}`)
  return R.Decimal.of(String(x))
}
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number at least 0, got ${n}`)
  return BigInt(n)
}
const percent = (x: number, name: string): R.Decimal => dec(x / 100, name)
const source = <T extends Tagged>(label: string, ids: Record<string, string>, texte: T): LawSource => art(label, ids[texte.tag]!)
const joined = (...tags: Tagged[]): string => tags.map((t) => t.tag).filter((t) => t !== 'AucunTexte').join('+')

// Comptes d'actifs numériques à l'étranger (CGI art. 1649 bis C) et amende (CGI art. 1736, X)

const CRYPTO_IDS: Versions<Crypto.Texte> = {
  Cgi1649bisc2020_01_01: 'LEGIARTI000037988279',
  Cgi1649bisc2023_12_31: 'LEGIARTI000048844130',
  Cgi1649bisc2024_12_30: 'LEGIARTI000050367066',
  Cgi1649bisc2026_07_01: 'LEGIARTI000054339286',
}

const FINE_IDS: Versions<Fine.Texte> = {
  Cgi1736_2019_01_01: 'LEGIARTI000037526138',
  Cgi1736_2019_06_08: 'LEGIARTI000038686385',
  Cgi1736_2020_01_01: 'LEGIARTI000037988257',
  Cgi1736_2023_01_01: 'LEGIARTI000046860794',
  Cgi1736_2023_06_03: 'LEGIARTI000047623321',
  Cgi1736_2024_01_01: 'LEGIARTI000046925376',
  Cgi1736_2024_06_02: 'LEGIARTI000049641122',
  Cgi1736_2025_02_16: 'LEGIARTI000051215709',
  Cgi1736_2026_06_27: 'LEGIARTI000054335329',
  Cgi1736_2026_07_01: 'LEGIARTI000054373979',
  Cgi1736_2030_01_01: 'LEGIARTI000047006062',
}

export type CryptoAccountHolder = 'naturalPerson' | 'association' | 'nonCommercialCompany' | 'commercialCompany' | 'otherEntity'

const HOLDERS: Record<CryptoAccountHolder, Crypto.Personne> = {
  naturalPerson: Crypto.Personne.PersonnePhysique(R.UNIT),
  association: Crypto.Personne.Association(R.UNIT),
  nonCommercialCompany: Crypto.Personne.SocieteSansFormeCommerciale(R.UNIT),
  commercialCompany: Crypto.Personne.SocieteCommerciale(R.UNIT),
  otherEntity: Crypto.Personne.AutreEntiteJuridique(R.UNIT),
}

export interface CryptoAssetAccountsInput {
  /** Day of the income or profit return the declaration goes with. */
  asOf: string
  /** A SAS, SASU, SARL or SA is a commercialCompany. */
  holder: CryptoAccountHolder
  establishedInFrance: boolean
  /** Digital-asset (crypto-asset) accounts or wallets opened, held, used or closed with organisations established abroad. */
  foreignAccounts: boolean
  /** Unique, non-fungible crypto-assets held or used abroad (from 1 July 2026). */
  foreignNonFungibleCryptoAssets?: boolean
}

/**
 * Whether the return must carry the declaration of the digital-asset
 * accounts held abroad (form 3916-bis, CGI art. 1649 bis C). Before 31
 * December 2023 only natural persons, associations and companies without a
 * commercial form were bound; from then, every person or legal entity.
 */
export function cryptoAssetAccountsDeclaration(input: CryptoAssetAccountsInput): Dated<{ holderCovered: boolean; required: boolean; form: '3916-bis' }> {
  const asOf = day(input.asOf)
  const { texte } = Crypto.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Crypto.obligationDeclarative({
    dateAppreciationIn: asOf,
    personneIn: HOLDERS[input.holder],
    domicilieeOuEtablieEnFranceIn: input.establishedInFrance,
    comptesALEtrangerIn: input.foreignAccounts,
    cryptoActifsNonFongiblesALEtrangerIn: input.foreignNonFungibleCryptoAssets ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('CGI, art. 1649 bis C', CRYPTO_IDS, texte)], holderCovered: r.personneVisee, required: r.tenue, form: '3916-bis' }
}

export interface CryptoAssetAccountsFineInput {
  /** Day the declaration was due. */
  asOf: string
  /** Accounts, wallets (and from 27 June 2026 non-fungible crypto-assets) not declared. */
  undeclared: number
  /** Omissions or inaccuracies in what was declared. */
  omissions: number
  /** Highest market value reached during the year, in cents. */
  highestValueCents: number
}

/** Fine for not declaring digital-asset accounts held abroad (CGI art. 1736, X): 750 € per account and 125 € per omission, 1 500 € and 250 € above 50 000 €, capped at 10 000 € per declaration. */
export function cryptoAssetAccountsFine(input: CryptoAssetAccountsFineInput): Dated<{ perUndeclaredCents: number; perOmissionCents: number; capCents: number; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  const r = Fine.amendeActifsNumeriques({
    dateAppreciationIn: asOf,
    nonDeclaresIn: whole(input.undeclared, 'undeclared'),
    omissionsOuInexactitudesIn: whole(input.omissions, 'omissions'),
    valeurVenaleMaximaleIn: money(input.highestValueCents, 'highestValueCents'),
  })
  if (texte.tag === 'AucunTexte' || !r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [source('CGI, art. 1736, X', FINE_IDS, texte)],
    perUndeclaredCents: cents(r.montantParNonDeclare),
    perOmissionCents: cents(r.montantParOmission),
    capCents: cents(r.plafond),
    fineCents: cents(r.amende),
  }
}

// Contribution sociale de solidarité des sociétés (CSS art. L137-30 to L137-35; L651-1 to L651-5-3 until 13 June 2018)

const C3S_IDS: Record<string, string> = {
  Securitesocialel13730_2018_06_14: 'LEGIARTI000037054263',
  Securitesocialel13730_2027_01_01: 'LEGIARTI000053151619',
  Securitesocialel13732_2018_06_14: 'LEGIARTI000037054450',
  Securitesocialel13732_2027_01_01: 'LEGIARTI000053151640',
  Securitesocialel13735_2018_06_14: 'LEGIARTI000037054505',
  Securitesocialel6511_2017_04_08: 'LEGIARTI000034387625',
  Securitesocialel6513_2018_01_01: 'LEGIARTI000036390530',
  Securitesocialel65153_2018_01_01: 'LEGIARTI000036390511',
}

export type C3sLegalForm = 'SA' | 'SAS' | 'SARL' | 'SCA' | 'SNC' | 'GIE' | 'other'

export interface C3sInput {
  /** Year the contribution is due for (its 1 January is the fait générateur); the turnover is that of the year before. */
  year: number
  legalForm: C3sLegalForm
  /** Turnover of CSS art. L137-33 (L651-5) of the year before, in cents. */
  turnoverCents: number
  /** Declaration sent electronically (default true). */
  electronicFiling?: boolean
  /** Sums paid otherwise than electronically, in cents. */
  paidOtherwiseCents?: number
}

export interface C3s {
  liableForm: boolean
  rateBp: number
  allowanceCents: number
  baseCents: number
  contributionCents: number
  /** Over the allowance: declare and pay electronically by `deadline`. */
  declarationRequired: boolean
  deadline: string
  filingSurchargeCents: number
  paymentSurchargeCents: number
}

export interface C3sLiableForm {
  /** The form of CSS art. L137-30 (L651-1 until 13 June 2018) to pass to `c3sContribution`. */
  c3sForm: C3sLegalForm
  /** Liable by its form (1°, 2°, 3°, 6° or 7° of the article). */
  liable: boolean
}

/**
 * The form of CSS art. L137-30 (L651-1 until 13 June 2018) that a legal form
 * falls under, and whether it makes the company liable to the C3S: SASU and
 * SELAS as SAS (1°), EURL and SELARL as SARL (2°), SCS and SCA as sociétés en
 * commandite (3°), SNC (6°), GIE (7°); a société civile (SCI) or an
 * entrepreneur individuel is not liable by its form.
 */
export function c3sLiableForm(input: { year: number; legalForm: CompanyLegalForm | 'GIE' }): Dated<C3sLiableForm> {
  const asOfText = yearOf(input.year)
  const asOf = day(asOfText)
  const kinds = { SA: 'SA', SAS: 'SAS', SASU: 'SASU', SELAS: 'SELAS', SARL: 'SARL', EURL: 'EURL', SELARL: 'SELARL', SCS: 'SCS', SCA: 'SCA', SNC: 'SNC', GIE: 'GIE', SCI: 'SocieteCivile', EI: 'EntrepreneurIndividuel' } as const
  const back = { SocieteAnonyme: 'SA', SocieteParActionsSimplifiee: 'SAS', SocieteAResponsabiliteLimitee: 'SARL', SocieteEnCommandite: 'SCA', SocieteEnNomCollectif: 'SNC', GroupementDInteretEconomique: 'GIE', AutreForme: 'other' } as const
  const kind = kinds[input.legalForm]
  if (kind === undefined) throw new RangeError(`unknown legal form ${input.legalForm}`)
  const recent = C3sForm.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (recent.tag !== 'AucunTexte') {
    const r = C3sForm.formeVisee({ dateAppreciationIn: asOf, formeJuridiqueIn: C3sForm.FormeJuridique[kind](null) })
    return { applicable: true, asOf: asOfText, version: recent.tag, sources: [art('CSS, art. L137-30', C3S_IDS[recent.tag]!)], c3sForm: back[r.forme.tag], liable: r.redevable }
  }
  const old = C3sForm2018.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (old.tag !== 'Securitesocialel6511_2017_04_08') return { applicable: false, asOf: asOfText }
  const r = C3sForm2018.formeVisee({ dateAppreciationIn: asOf, formeJuridiqueIn: C3sForm2018.FormeJuridique[kind](null) })
  return { applicable: true, asOf: asOfText, version: old.tag, sources: [art('CSS, art. L651-1', C3S_IDS[old.tag]!)], c3sForm: back[r.forme.tag], liable: r.redevable }
}

/** The C3S of a year: 0.16 % of the previous year's turnover above 19 M€, declared and paid by 15 May when the turnover exceeds the allowance. */
export function c3sContribution(input: C3sInput): Dated<C3s> {
  const asOfText = yearOf(input.year)
  const asOf = day(asOfText)
  const turnover = money(input.turnoverCents, 'turnoverCents')
  const electronic = input.electronicFiling ?? true
  const otherwise = money(input.paidOtherwiseCents ?? 0, 'paidOtherwiseCents')
  const forms = { SA: 'SocieteAnonyme', SAS: 'SocieteParActionsSimplifiee', SARL: 'SocieteAResponsabiliteLimitee', SCA: 'SocieteEnCommandite', SNC: 'SocieteEnNomCollectif', GIE: 'GroupementDInteretEconomique', other: 'AutreForme' } as const
  const formText = C3sForm.texteApplicable({ dateAppreciationIn: asOf }).texte
  const recent = formText.tag !== 'AucunTexte'
  const fTexte = recent ? formText : C3sForm2018.texteApplicable({ dateAppreciationIn: asOf }).texte
  const aTexte = recent ? C3sAmount.texteApplicable({ dateAppreciationIn: asOf }).texte : C3sAmount2018.texteApplicable({ dateAppreciationIn: asOf }).texte
  const dTexte = recent ? C3sFiling.texteApplicable({ dateAppreciationIn: asOf }).texte : C3sFiling2018.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (aTexte.tag === 'AucunTexte' || dTexte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
  const form = recent
    ? C3sForm.redevable({ dateAppreciationIn: asOf, formeIn: C3sForm.Forme[forms[input.legalForm]](R.UNIT) })
    : C3sForm2018.redevable({ dateAppreciationIn: asOf, formeIn: C3sForm2018.Forme[forms[input.legalForm]](R.UNIT) })
  const amount = (recent ? C3sAmount.contribution : C3sAmount2018.contribution)({ dateAppreciationIn: asOf, chiffreAffairesIn: turnover })
  const filing = (recent ? C3sFiling.declarationEtPaiement : C3sFiling2018.declarationEtPaiement)({
    dateAppreciationIn: asOf,
    chiffreAffairesIn: turnover,
    contributionIn: amount.contribution,
    declarationDematerialiseeIn: electronic,
    sommesVerseesAutrementIn: otherwise,
  })
  const label = recent ? 'CSS, art. L137-' : 'CSS, art. L651-'
  const sources = [
    ...(fTexte.tag !== 'AucunTexte' ? [art(`${label}${recent ? '30' : '1'}`, C3S_IDS[fTexte.tag]!)] : []),
    art(`${label}${recent ? '32' : '3'}`, C3S_IDS[aTexte.tag]!),
    art(`${label}${recent ? '35' : '5-3'}`, C3S_IDS[dTexte.tag]!),
  ]
  const liable = form.redevable
  return {
    applicable: true,
    asOf: asOfText,
    version: joined(fTexte, aTexte, dTexte),
    sources,
    liableForm: liable,
    rateBp: Math.round(percentOf(amount.taux) * 100),
    allowanceCents: cents(amount.abattement),
    baseCents: liable ? cents(amount.assiette) : 0,
    contributionCents: liable ? cents(amount.contribution) : 0,
    declarationRequired: liable && filing.tenue,
    deadline: iso(filing.dateLimite),
    filingSurchargeCents: liable ? cents(filing.majorationDeclaration) : 0,
    paymentSurchargeCents: liable ? cents(filing.majorationPaiement) : 0,
  }
}

// Taxe sur les surfaces commerciales (loi n° 72-657, art. 3 and 4; décret n° 95-85, art. 1 and 3)

const TASCOM_IDS: Record<string, string> = {
  Loi726573_2015_01_01: 'LEGIARTI000030061055',
  Loi726573_2020_12_31: 'LEGIARTI000042913715',
  Loi726574_2017_01_01: 'LEGIARTI000033807566',
  Decret95851_2014_05_25: 'LEGIARTI000028971054',
  Decret95851_2021_06_05: 'LEGIARTI000043602100',
  Decret95853_2014_05_25: 'LEGIARTI000028971051',
  Decret95853_2021_06_05: 'LEGIARTI000043602095',
}

export interface TascomInput {
  /** Year of imposition (1 January). */
  year: number
  /** Retail sales area, closed and covered, at 31 December of the year before, in m². */
  salesAreaM2: number
  openedFrom1960: boolean
  /** Part of a network under one sign, controlled by one person, of more than 4 000 m² in all. */
  networkOver4000M2?: boolean
  /** Annual retail turnover excluding VAT, in cents (made annual for a partial year). */
  turnoverCents: number
  /** Main activity: sale or repair of motor vehicles. */
  carDealer?: boolean
  /** Also sells motor fuel at retail. */
  fuelSales?: boolean
  fuelPositions?: number
  /** Main trade in furniture, motor vehicles, farm machinery or building materials (décret, art. 3, A). */
  largeSurfaceTrade?: boolean
  /** In a quartier prioritaire de la politique de la ville. */
  priorityDistrict?: boolean
  /** Modulation coefficient voted by the commune or EPCI (default 1). */
  modulationCoefficient?: number
}

export interface TascomResult {
  liable: boolean
  taxableAreaM2: number
  turnoverPerM2: number
  /** Rate per m², in euros, before the reductions. */
  ratePerM2: number
  reductionPercent: number
  /** After the reductions and the 30 % increase, before modulation. */
  baseCents: number
  modulatedCents: number
  /** 50 % increase above 2 500 m² (affected to the State). */
  additionalCents: number
  franchiseCents: number
  taxCents: number
  /** Declared (form 3350-SD) and paid before 15 June: last day. */
  deadline: string
  /** Instalment due with it when the 50 % increase applies. */
  instalmentCents: number
  form: '3350-SD'
}

/** The TASCOM of an establishment for a year. */
export function tascom(input: TascomInput): Dated<TascomResult> {
  const asOfText = yearOf(input.year)
  const asOf = day(asOfText)
  const { texte } = Tascom.texteApplicable({ dateAppreciationIn: asOf })
  const dTexte = TascomDue.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (texte.tag === 'AucunTexte' || dTexte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
  const r = Tascom.taxe({
    dateAppreciationIn: asOf,
    surfaceDeVenteIn: dec(input.salesAreaM2, 'salesAreaM2'),
    ouvertAPartirDe1960In: input.openedFrom1960,
    reseauDePlusDe4000MetresCarresIn: input.networkOver4000M2 ?? false,
    chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'),
    venteReparationAutomobileIn: input.carDealer ?? false,
    activiteCarburantsIn: input.fuelSales ?? false,
    positionsDeRavitaillementIn: whole(input.fuelPositions ?? 0, 'fuelPositions'),
    professionAGrandeSurfaceIn: input.largeSurfaceTrade ?? false,
    quartierPrioritaireIn: input.priorityDistrict ?? false,
    coefficientModulationIn: dec(input.modulationCoefficient ?? 1, 'modulationCoefficient'),
  })
  const due = TascomDue.echeance({ dateAppreciationIn: asOf, taxeMajoreeIn: r.majorationAdditionnelle > 0n, montantDeLaTaxeIn: r.taxe })
  const fuel = TascomFuel.texteApplicable({ dateAppreciationIn: asOf }).texte
  const reduction = TascomReduction.texteApplicable({ dateAppreciationIn: asOf }).texte
  return {
    applicable: true,
    asOf: asOfText,
    version: joined(texte, dTexte, fuel, reduction),
    sources: [
      source('Loi n° 72-657 du 13 juillet 1972, art. 3', TASCOM_IDS, texte),
      source('Loi n° 72-657 du 13 juillet 1972, art. 4', TASCOM_IDS, dTexte),
      ...(fuel.tag !== 'AucunTexte' ? [source('Décret n° 95-85 du 26 janvier 1995, art. 1', TASCOM_IDS, fuel)] : []),
      ...(reduction.tag !== 'AucunTexte' ? [source('Décret n° 95-85 du 26 janvier 1995, art. 3', TASCOM_IDS, reduction)] : []),
    ],
    liable: r.assujetti,
    taxableAreaM2: decimalOf(r.surfaceTaxable),
    turnoverPerM2: decimalOf(r.chiffreAffairesParMetreCarre),
    ratePerM2: decimalOf(r.taux),
    reductionPercent: percentOf(r.reduction),
    baseCents: cents(r.montantDeBase),
    modulatedCents: cents(r.montantModule),
    additionalCents: cents(r.majorationAdditionnelle),
    franchiseCents: cents(r.franchise),
    taxCents: cents(r.taxe),
    deadline: iso(due.dernierJour),
    instalmentCents: cents(due.acompte),
    form: '3350-SD',
  }
}

// Taxe annuelle sur les friches commerciales (CGI art. 1530)

const WASTELAND_IDS: Versions<Wasteland.Texte> = {
  Cgi1530_2014_01_01: 'LEGIARTI000026948469',
  Cgi1530_2026_02_21: 'LEGIARTI000053544724',
}

export interface CommercialWastelandTaxInput {
  /** 1 January of the year of imposition. */
  asOf: string
  /** The commune or EPCI instituted the tax. */
  instituted: boolean
  /** Property valued under CGI art. 1498 (commercial premises). */
  valuedUnder1498: boolean
  /** Years without activity at 1 January (at least two). */
  yearsWithoutActivity: number
  /** Unoccupied throughout that time. */
  unoccupied: boolean
  /** Vacancy for reasons beyond the owner's control. */
  vacancyBeyondControl: boolean
  /** Rank of the year of imposition: 1, 2, 3 or more. */
  taxYearRank: number
  /** Increase coefficient voted, from 1 to 2 (default 1). */
  increaseCoefficient?: number
  /** Base: the rental value of the property tax, in cents. */
  baseCents: number
}

/** The annual tax on commercial wasteland: 10 %, 15 %, then 20 % of the rental value (times the voted coefficient). */
export function commercialWastelandTax(input: CommercialWastelandTaxInput): Dated<{ due: boolean; ratePercent: number; taxCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Wasteland.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Wasteland.taxeFriches({
    dateAppreciationIn: asOf,
    institueeIn: input.instituted,
    evalueArticle1498In: input.valuedUnder1498,
    anneesSansActiviteIn: whole(input.yearsWithoutActivity, 'yearsWithoutActivity'),
    resteInoccupeIn: input.unoccupied,
    absenceIndependanteDeLaVolonteIn: input.vacancyBeyondControl,
    rangAnneeImpositionIn: whole(input.taxYearRank, 'taxYearRank'),
    coefficientMajorationIn: dec(input.increaseCoefficient ?? 1, 'increaseCoefficient'),
    baseIn: money(input.baseCents, 'baseCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [source('CGI, art. 1530', WASTELAND_IDS, texte)], due: r.due, ratePercent: r.due ? percentOf(r.taux) : 0, taxCents: r.due ? cents(r.taxe) : 0 }
}

// Taxe d'aménagement and taxe d'archéologie préventive (CGI art. 1635 quater G to P, 235 ter ZG)

const TA_IDS: Record<string, string> = {
  Cgi1635quaterg2022_09_01: 'LEGIARTI000045913769',
  Cgi1635quaterh2022_09_01: 'LEGIARTI000045913771',
  Cgi1635quaterh2023_06_03: 'LEGIARTI000047623411',
  Cgi1635quaterh2024_06_02: 'LEGIARTI000049641227',
  Cgi1635quaterh2025_02_16: 'LEGIARTI000051219754',
  Cgi1635quaterh2025_06_19: 'LEGIARTI000051764598',
  Cgi1635quaterh2026_07_01: 'LEGIARTI000054373090',
  Cgi1635quateri2022_09_01: 'LEGIARTI000045913777',
  Cgi1635quateri2024_01_01: 'LEGIARTI000048833994',
  Cgi1635quateri2024_06_02: 'LEGIARTI000049641212',
  Cgi1635quateri2025_02_16: 'LEGIARTI000051217646',
  Cgi1635quateri2027_01_01: 'LEGIARTI000054567170',
  Cgi1635quaterm2022_09_01: 'LEGIARTI000045913785',
  Cgi1635quaterp2022_09_01: 'LEGIARTI000045913814',
  Cgi235terzg2022_09_01: 'LEGIARTI000045914152',
  Cgi235terzg2023_06_03: 'LEGIARTI000047622860',
  Cgi235terzg2024_01_01: 'LEGIARTI000048834039',
}

export type DevelopmentTaxPremises = 'other' | 'assistedHousing' | 'mainResidence' | 'industrialWarehouseOrParking' | 'convertedHousing'

const PREMISES: Record<DevelopmentTaxPremises, TaBase.Locaux> = {
  other: TaBase.Locaux.AutresLocaux(R.UNIT),
  assistedHousing: TaBase.Locaux.HabitationAidee(R.UNIT),
  mainResidence: TaBase.Locaux.HabitationPrincipale(R.UNIT),
  industrialWarehouseOrParking: TaBase.Locaux.IndustrielArtisanalEntrepotOuParc(R.UNIT),
  convertedHousing: TaBase.Locaux.HabitationTransformee(R.UNIT),
}

export interface DevelopmentTaxInput {
  /** Day the building permit (or non-opposition) was granted: the fait générateur, whose rules apply. */
  permitDate: string
  /** Day the works were completed (art. 1406, I). */
  completionDate: string
  /** Completion recorded by a procès-verbal instead (works without or against the permit), and its day. */
  reportDate?: string
  ileDeFrance: boolean
  /** Floor area, in m². */
  areaM2: number
  premises: DevelopmentTaxPremises
  /** Rates voted, in percent. */
  communalRatePercent: number
  departmentalRatePercent: number
  regionRatePercent?: number
  /** Works affecting the subsoil (taxe d'archéologie préventive). */
  affectsSubsoil: boolean
  archaeologyExempt?: boolean
  /** Redevance d'archéologie préventive already paid for a diagnosis, deducted on request, in cents. */
  archaeologyFeeDeductedCents?: number
  /** Liable for the instalments (art. 1679 octies). */
  instalments?: boolean
}

export interface DevelopmentTax {
  valuePerM2Cents: number
  /** After the 50 % allowance of art. 1635 quater I (rounded down to the euro). */
  reducedValuePerM2Cents: number
  baseCents: number
  ratesWithinBounds: boolean
  archaeologyTaxCents: number
  exigibleOn: string
  /** Last day to declare, on the service « Gérer mes biens immobiliers » of impots.gouv.fr. */
  declarationDeadline: string
  /** Last day to declare the instalments (null when not liable for them). */
  instalmentDeclarationDeadline: string | null
}

/**
 * The base of the taxe d'aménagement of a construction and its taxe
 * d'archéologie préventive, the rate bounds and the declaration deadline
 * (90 days from completion). The rules of the CGI hold from 1 September 2022.
 */
export function developmentTax(input: DevelopmentTaxInput): Dated<DevelopmentTax> {
  const permit = day(input.permitDate)
  const completion = day(input.completionDate)
  const exigibility = input.reportDate === undefined ? completion : day(input.reportDate)
  const hTexte = TaValue.texteApplicable({ dateAppreciationIn: permit }).texte
  const iTexte = TaBase.texteApplicable({ dateAppreciationIn: permit }).texte
  const mTexte = TaRates.texteApplicable({ dateAppreciationIn: permit }).texte
  const zgTexte = Archaeology.texteApplicable({ dateAppreciationIn: permit }).texte
  const gTexte = TaDue.texteApplicable({ dateAppreciationIn: exigibility }).texte
  const pTexte = TaFiling.texteApplicable({ dateAppreciationIn: exigibility }).texte
  if ([hTexte, iTexte, mTexte, zgTexte, gTexte, pTexte].some((t) => t.tag === 'AucunTexte')) return { applicable: false, asOf: input.permitDate }
  const area = dec(input.areaM2, 'areaM2')
  const value = TaValue.valeurForfaitaire({ dateAppreciationIn: permit, ileDeFranceIn: input.ileDeFrance, surfaceIn: area })
  const base = TaBase.assietteConstruction({ dateAppreciationIn: permit, ileDeFranceIn: input.ileDeFrance, surfaceIn: area, locauxIn: PREMISES[input.premises] })
  const rates = TaRates.limitesDesTaux({
    dateAppreciationIn: permit,
    tauxCommuneIn: percent(input.communalRatePercent, 'communalRatePercent'),
    tauxDepartementIn: percent(input.departmentalRatePercent, 'departmentalRatePercent'),
    tauxRegionIn: percent(input.regionRatePercent ?? 0, 'regionRatePercent'),
  })
  const archaeology = Archaeology.taxe({
    dateAppreciationIn: permit,
    affecteLeSousSolIn: input.affectsSubsoil,
    exonereeIn: input.archaeologyExempt ?? false,
    assietteIn: base.assiette,
    redevanceDeduiteIn: money(input.archaeologyFeeDeductedCents ?? 0, 'archaeologyFeeDeductedCents'),
  })
  const due = TaDue.exigibilite({ dateAppreciationIn: exigibility, dateAchevementIn: completion, constateParProcesVerbalIn: input.reportDate !== undefined, dateProcesVerbalIn: exigibility })
  const filing = TaFiling.declaration({ dateAppreciationIn: exigibility, dateExigibiliteIn: due.exigibleLe, redevableDesAcomptesIn: input.instalments ?? false, dateAutorisationIn: permit })
  return {
    applicable: true,
    asOf: input.permitDate,
    version: joined(hTexte, iTexte, mTexte, zgTexte, gTexte, pTexte),
    sources: [
      art('CGI, art. 1635 quater G', TA_IDS[gTexte.tag]!),
      art('CGI, art. 1635 quater H', TA_IDS[hTexte.tag]!),
      art('CGI, art. 1635 quater I', TA_IDS[iTexte.tag]!),
      art('CGI, art. 1635 quater M', TA_IDS[mTexte.tag]!),
      art('CGI, art. 1635 quater P', TA_IDS[pTexte.tag]!),
      art('CGI, art. 235 ter ZG', TA_IDS[zgTexte.tag]!),
    ],
    valuePerM2Cents: cents(value.valeurParMetreCarre),
    reducedValuePerM2Cents: cents(base.valeurAbattue),
    baseCents: cents(base.assiette),
    ratesWithinBounds: rates.dansLesBornes,
    archaeologyTaxCents: cents(archaeology.taxe),
    exigibleOn: iso(due.exigibleLe),
    declarationDeadline: iso(filing.dateLimite),
    instalmentDeclarationDeadline: input.instalments ? iso(filing.dateLimiteAcomptes) : null,
  }
}

const TA_AMOUNT_IDS: Versions<TaAmount.Texte> = {
  Cgi1635quaterl2022_09_01: 'LEGIARTI000045913783',
  Cgi1635quaterl2023_06_03: 'LEGIARTI000047623408',
}
const TA_RAISED_SOURCE = art('CGI, art. 1635 quater N', 'LEGIARTI000045913787')

/** A rate in basis points (100 = 1 %), from 0 to 10000. */
const rateBp = (bp: number, name: string): R.Decimal => {
  if (!Number.isSafeInteger(bp) || bp < 0 || bp > 10_000) throw new RangeError(`${name} must be a whole number of basis points from 0 to 10000, got ${bp}`)
  return new R.Decimal(BigInt(bp), 10_000n)
}
const bpOf = (d: R.Decimal): number => Math.round(decimalOf(d) * 10_000)

export interface DevelopmentTaxAmountInput {
  /** Day the building permit (or non-opposition) was granted: the fait générateur, whose rules apply. */
  permitDate: string
  /** Base of the construction (`developmentTax(...).baseCents`), in cents. */
  baseCents: number
  /** Rate voted by the commune or the EPCI for the sector, in basis points (450 = 4,5 %); null or absent when no deliberation fixed it. */
  communalRateBp?: number | null
  /** The tax is instituted de plein droit there (CGI art. 1635 quater A, I, 1°: commune with a PLU or a POS): without a deliberation, the rate is 1 %. Default true. */
  instituteByRight?: boolean
  /** The sector's communal rate was raised by a motivated deliberation (art. 1635 quater N, up to 20 %). */
  raisedSector?: boolean
  /** Departmental rate in basis points (0 when the department did not institute the tax). */
  departmentalRateBp: number
  /** Rate of the région Île-de-France in basis points (0 outside Île-de-France or when not instituted). */
  regionalRateBp?: number
}

export interface DevelopmentTaxAmount {
  communalRateBp: number
  communalTaxCents: number
  departmentalTaxCents: number
  regionalTaxCents: number
  taxCents: number
  /** Bounds of the rates (art. 1635 quater M; the communal ceiling is 20 % in a raised sector, art. 1635 quater N). */
  communalMinRateBp: number
  communalMaxRateBp: number
  departmentalMaxRateBp: number
  regionalMaxRateBp: number
  ratesWithinBounds: boolean
}

/**
 * The taxe d'aménagement of a construction: each part (communal or
 * intercommunal, departmental, regional in Île-de-France) is the base by
 * the rate the collectivity voted (CGI art. 1635 quater L), rounded to the
 * cent, with the bounds of the rates (art. 1635 quater M and N).
 */
export function developmentTaxAmount(input: DevelopmentTaxAmountInput): Dated<DevelopmentTaxAmount> {
  const asOf = day(input.permitDate)
  const { texte } = TaAmount.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.permitDate }
  const communal = input.communalRateBp ?? null
  const r = TaAmount.montantDeLaTaxe({
    dateAppreciationIn: asOf,
    assietteIn: money(input.baseCents, 'baseCents'),
    tauxCommuneVoteIn: communal === null ? R.absent : R.present(rateBp(communal, 'communalRateBp')),
    institutionDePleinDroitIn: input.instituteByRight ?? true,
    secteurMajoreIn: input.raisedSector ?? false,
    tauxDepartementIn: rateBp(input.departmentalRateBp, 'departmentalRateBp'),
    tauxRegionIn: rateBp(input.regionalRateBp ?? 0, 'regionalRateBp'),
  })
  const mTexte = TaRates.texteApplicable({ dateAppreciationIn: asOf }).texte
  return {
    applicable: true,
    asOf: input.permitDate,
    version: joined(texte, mTexte),
    sources: [
      art('CGI, art. 1635 quater L', TA_AMOUNT_IDS[texte.tag]),
      art('CGI, art. 1635 quater M', TA_IDS[mTexte.tag]!),
      ...(input.raisedSector ? [TA_RAISED_SOURCE] : []),
    ],
    communalRateBp: bpOf(r.tauxCommune),
    communalTaxCents: cents(r.partCommunale),
    departmentalTaxCents: cents(r.partDepartementale),
    regionalTaxCents: cents(r.partRegionale),
    taxCents: cents(r.taxe),
    communalMinRateBp: bpOf(r.tauxCommuneMinimal),
    communalMaxRateBp: bpOf(r.tauxCommuneMaximal),
    departmentalMaxRateBp: bpOf(r.tauxDepartementMaximal),
    regionalMaxRateBp: bpOf(r.tauxRegionMaximal),
    ratesWithinBounds: r.dansLesBornes,
  }
}

// Taxe spéciale sur les conventions d'assurances paid by the insured (CGI art. 1000 and 1001, CGI ann. III art. 390)

const INSURANCE_IDS: Record<string, string> = {
  Cgi1000_2013_09_21: 'LEGIARTI000027978201',
  Cgi1001_2015_01_01: 'LEGIARTI000031780774',
  Cgi1001_2019_01_01: 'LEGIARTI000037990693',
  Cgi1001_2020_01_01: 'LEGIARTI000041470032',
  Cgi1001_2021_01_01: 'LEGIARTI000042913873',
  Cgi1001_2023_12_31: 'LEGIARTI000048835732',
  Cgi1001_2025_02_16: 'LEGIARTI000051202426',
  Cgi1001_2025_12_31: 'LEGIARTI000053285435',
  Cgi1001_2026_01_01: 'LEGIARTI000052093322',
  Cgi1001_2026_07_01: 'LEGIARTI000054373350',
  Cgian3390_2006_01_01: 'LEGIARTI000006299711',
}

export type InsuranceCategory =
  | 'fireAgricultural'
  | 'fireDepartmentalFund'
  | 'firePublicAdministrativeBuildings'
  | 'fireIndustrialCommercialCraftProperty'
  | 'fireOtherProfessionalProperty'
  | 'fireOther'
  | 'businessInterruptionAgricultural'
  | 'businessInterruptionIndustrialCommercialCraft'
  | 'businessInterruptionOtherProfessional'
  | 'pleasureBoats'
  | 'motorVehiclesOptionalCover'
  | 'legalProtection'
  | 'motorLiabilityHeavyUtility'
  | 'motorLiabilityOther'
  | 'other'

const CATEGORIES: Record<InsuranceCategory, keyof typeof InsRate.Categorie> = {
  fireAgricultural: 'IncendieRisquesAgricoles',
  fireDepartmentalFund: 'IncendieCaissesDepartementales',
  firePublicAdministrativeBuildings: 'IncendieBatimentsAdministratifs',
  fireIndustrialCommercialCraftProperty: 'IncendieBiensIndustrielsCommerciauxArtisanaux',
  fireOtherProfessionalProperty: 'IncendieBiensAutresUsagesProfessionnels',
  fireOther: 'IncendieAutres',
  businessInterruptionAgricultural: 'PertesExploitationAgricoles',
  businessInterruptionIndustrialCommercialCraft: 'PertesExploitationIndustriellesCommercialesArtisanales',
  businessInterruptionOtherProfessional: 'PertesExploitationAutresActivitesProfessionnelles',
  pleasureBoats: 'NavigationPlaisance',
  motorVehiclesOptionalCover: 'VehiculesHorsAssuranceObligatoire',
  legalProtection: 'ProtectionJuridique',
  motorLiabilityHeavyUtility: 'AssuranceObligatoireUtilitairesLourds',
  motorLiabilityOther: 'AssuranceObligatoireAutresVehicules',
  other: 'AutresAssurances',
}

export interface InsurancePremiumTaxInput {
  /** Day the premium falls due. */
  premiumDueDate: string
  category: InsuranceCategory
  premiumsCents: number
  /** Where the risk is: in France, abroad, or with no certain location (then the subscriber's domicile). */
  riskLocation: 'france' | 'abroad' | 'uncertain'
  subscriberEstablishedInFrance: boolean
  /** CGI ann. III art. 385 to 387: the insurer, or its representative, pays the tax. */
  insurerPays: boolean
  /** CGI ann. III art. 388: an intermediary pays the tax for the period. */
  intermediaryPays?: boolean
  riskInMayotte?: boolean
}

/** The insurance premium tax on a premium, and whether the insured pays it himself (form 2787) by the 15th of the next month. */
export function insurancePremiumTax(input: InsurancePremiumTaxInput): Dated<{ exempt: boolean; ratePercent: number; taxCents: number; paidByInsured: boolean; paymentDeadline: string; form: '2787' }> {
  const asOf = day(input.premiumDueDate)
  const eTexte = InsExempt.texteApplicable({ dateAppreciationIn: asOf }).texte
  const rTexte = InsRate.texteApplicable({ dateAppreciationIn: asOf }).texte
  const pTexte = InsPayer.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (eTexte.tag === 'AucunTexte' || rTexte.tag === 'AucunTexte' || pTexte.tag === 'AucunTexte') return { applicable: false, asOf: input.premiumDueDate }
  const situation = { france: 'RisqueSitueEnFrance', abroad: 'RisqueSitueHorsDeFrance', uncertain: 'RisqueSansSituationCertaine' } as const
  const e = InsExempt.exoneration({ dateAppreciationIn: asOf, situationIn: InsExempt.SituationDuRisque[situation[input.riskLocation]](R.UNIT), souscripteurEtabliEnFranceIn: input.subscriberEstablishedInFrance })
  const r = InsRate.tarif({ dateAppreciationIn: asOf, categorieIn: InsRate.Categorie[CATEGORIES[input.category]](R.UNIT), risqueAMayotteIn: input.riskInMayotte ?? false, primesIn: money(input.premiumsCents, 'premiumsCents') })
  const p = InsPayer.versementParLAssure({ dateAppreciationIn: asOf, assureurTenuAuPaiementIn: input.insurerPays, intermediaireTenuAuPaiementIn: input.intermediaryPays ?? false })
  return {
    applicable: true,
    asOf: input.premiumDueDate,
    version: joined(eTexte, rTexte, pTexte),
    sources: [art('CGI, art. 1000', INSURANCE_IDS[eTexte.tag]!), art('CGI, art. 1001', INSURANCE_IDS[rTexte.tag]!), art('CGI, annexe III, art. 390', INSURANCE_IDS[pTexte.tag]!)],
    exempt: e.exonere,
    ratePercent: percentOf(r.taux),
    taxCents: e.exonere ? 0 : cents(r.taxe),
    paidByInsured: !e.exonere && p.verseeParLAssure,
    paymentDeadline: iso(p.dateLimite),
    form: '2787',
  }
}

// Taxe sur les imprimés publicitaires et les journaux gratuits (CGI art. 302 bis MA until the 2023 expenses; CIBS art. L454-36 and L454-37 from 2024)

const AD_IDS: Record<string, string> = {
  Cgi302bisma2002_03_31: 'LEGIARTI000006304574',
  Cgi302bisma2024_01_01: 'LEGIARTI000050084828',
  Cibsl45436_2024_01_01: 'LEGIARTI000048626365',
  Cibsl45436_2027_01_01: 'LEGIARTI000054567322',
  Cibsl45437_2024_01_01: 'LEGIARTI000048626367',
}

export interface PrintedAdvertisingTaxInput {
  /** Year the expenses were incurred. */
  expensesYear: number
  /** Expenses excluding VAT on advertising printed matter and free newspapers, net of the exclusions, in cents. */
  expensesCents: number
  /** Turnover excluding VAT of the expenses year (CGI art. 302 bis MA, expenses up to 2023), in cents. */
  turnoverExpensesYearCents: number
  /** Turnover of the year before the expenses year (CIBS art. L454-36, expenses from 2024), in cents. */
  turnoverYearBeforeCents: number
  /** Subject to VAT (CGI art. 302 bis MA). */
  vatRegistered?: boolean
}

/**
 * The tax on advertising printed matter: 1 % of the expenses. Under CGI art.
 * 302 bis MA (expenses up to 2023), due the year after the expenses on the
 * 3310-A annexed to the March return, by a VAT payer whose turnover exceeds
 * 763 000 €; under the CIBS (expenses from 2024), exempt below 763 000 € of
 * turnover of the year before (« n'est pas dépassé » from 2027).
 */
export function printedAdvertisingTax(input: PrintedAdvertisingTaxInput): Dated<{ liable: boolean; taxCents: number; marchReturnOf: string | null }> {
  const expenses = money(input.expensesCents, 'expensesCents')
  if (input.expensesYear <= 2023) {
    const asOfText = yearOf(input.expensesYear + 1, 3, 1)
    const asOf = day(asOfText)
    const { texte } = AdOld.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
    const r = AdOld.taxe({ dateAppreciationIn: asOf, assujettiALaTvaIn: input.vatRegistered ?? true, chiffreAffairesIn: money(input.turnoverExpensesYearCents, 'turnoverExpensesYearCents'), depensesIn: expenses })
    return { applicable: true, asOf: asOfText, version: texte.tag, sources: [art('CGI, art. 302 bis MA', AD_IDS[texte.tag]!)], liable: r.due, taxCents: cents(r.taxe), marchReturnOf: r.due ? iso(r.moisDeDeclaration) : null }
  }
  const asOfText = yearOf(input.expensesYear, 12, 31)
  const asOf = day(asOfText)
  const eTexte = AdExempt.texteApplicable({ dateAppreciationIn: asOf }).texte
  const tTexte = AdTax.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (eTexte.tag === 'AucunTexte' || tTexte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
  const r = AdTax.taxe({ dateAppreciationIn: asOf, depensesIn: expenses, chiffreAffairesAnneePrecedenteIn: money(input.turnoverYearBeforeCents, 'turnoverYearBeforeCents') })
  return {
    applicable: true,
    asOf: asOfText,
    version: joined(eTexte, tTexte),
    sources: [art('CIBS, art. L454-36', AD_IDS[eTexte.tag]!), art('CIBS, art. L454-37', AD_IDS[tTexte.tag]!)],
    liable: !r.exoneree,
    taxCents: cents(r.taxe),
    marchReturnOf: null,
  }
}

const AD_FILING_SOURCES = {
  d4549: art('CIBS, art. D454-9', 'LEGIARTI000049804472'),
  d16127: art('CIBS, art. D161-27', 'LEGIARTI000049803714'),
  l45434: art('CIBS, art. L454-34', 'LEGIARTI000048626361'),
  l45429: art('CIBS, art. L454-29 (note : ordonnance n° 2023-1210, art. 41, 1°)', 'LEGIARTI000048626351'),
}

export type PrintedAdvertisingVatRegime = 'monthly' | 'quarterly' | 'simplified'

export interface PrintedAdvertisingReturnInput {
  /** Year the expenses were incurred. */
  expensesYear: number
  /** VAT regime of the company when it declares the tax: monthly or quarterly CA3, or the simplified regime (CA12). */
  vatRegime: PrintedAdvertisingVatRegime
  /**
   * Simplified regime: closing of the exercice whose CA12 carries the tax,
   * the one that holds `exerciceHolding` of the result (without it,
   * `dueDate` is null).
   */
  exerciceEnd?: string
  /** Monthly or quarterly regime: the filing day, 15 to 24 (`vatFilingDay`); without it, `dueDate` is null. */
  filingDay?: number
}

export interface PrintedAdvertisingReturn {
  form: 'CA3' | 'CA12'
  /** The return that carries the tax: the CA3 of March or of the first quarter of the next year (with its annex 3310-A), or the CA12. */
  return: 'CA3-march' | 'CA3-first-quarter' | 'CA12'
  annex: '3310-A' | null
  /** Last day of the period of that return: 31 March of the next year for a CA3, `exerciceEnd` for a CA12 (null when not given). */
  returnPeriodEnd: string | null
  /** CA12: the day its exercice holds (31 December of the expenses year from 2025; up to 2024, March of the next year); null for a CA3. */
  exerciceHolding: string | null
  /** Line 47, code 4213 of the form filed (millésime of the next year), null when the form is not held. */
  line: string | null
  code: number | null
  /** Day by which the tax is declared and paid; null when an input is missing or the text sets no date. */
  dueDate: string | null
}

/**
 * The return that carries the tax on printed advertising of the expenses of
 * a year, and its due date. Expenses from 2025: the tax falls due on 31
 * December (CIBS art. L454-34) and is declared on the common return for the
 * calendar year (D454-9, D161-27 last paragraph), due between the 15 and the
 * 24 April of the next year at the monthly or quarterly regime (A161-28),
 * i.e. on the CA3 of March or of the first quarter, and on the CA12 of the
 * exercice running on 31 December at the simplified regime (second working
 * day of May, or three months after a closing other than 31 December).
 * Expenses up to 2024 (CGI art. 302 bis MA, V; for 2024, the note of CIBS
 * art. L454-29): the annex to the return of the operations of March of the
 * next year, paid when it is filed; at the simplified regime, the CA12 that
 * declares the operations of that March.
 */
export function printedAdvertisingReturn(input: PrintedAdvertisingReturnInput): Dated<PrintedAdvertisingReturn> {
  const year = input.expensesYear
  const simplified = input.vatRegime === 'simplified'
  if (input.filingDay !== undefined && !(Number.isInteger(input.filingDay) && input.filingDay >= 15 && input.filingDay <= 24)) throw new RangeError(`filingDay must be a day from 15 to 24, got ${input.filingDay}`)
  const lineOf = () => {
    const l = printedAdvertisingTaxLine({ form: simplified ? '3517-S' : '3310-A', millesime: year + 1 })
    return l.available ? { line: l.line, code: l.code } : { line: null, code: null }
  }
  const shape = {
    form: simplified ? ('CA12' as const) : ('CA3' as const),
    return: simplified ? ('CA12' as const) : input.vatRegime === 'monthly' ? ('CA3-march' as const) : ('CA3-first-quarter' as const),
    annex: simplified ? null : ('3310-A' as const),
    returnPeriodEnd: simplified ? (input.exerciceEnd ?? null) : yearOf(year + 1, 3, 31),
  }
  if (year >= 2025) {
    const asOfText = yearOf(year, 12, 31)
    const asOf = day(asOfText)
    const { texte } = AdFiling.texteApplicable({ dateAppreciationIn: asOf })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
    const regimes = { monthly: FilingPeriod.Regime.Mensuel, quarterly: FilingPeriod.Regime.Trimestriel, simplified: FilingPeriod.Regime.Simplifie }
    const r = AdFiling.declaration({
      dateAppreciationIn: asOf,
      regimeIn: regimes[input.vatRegime](null),
      clotureExerciceIn: input.exerciceEnd !== undefined ? day(input.exerciceEnd) : asOf,
      jourA161_29In: BigInt(input.filingDay ?? 15),
    })
    const known = simplified ? input.exerciceEnd !== undefined : input.filingDay !== undefined
    const due = vatReturnDueDate({ asOf: asOfText, regime: simplified ? 'simplified' : 'monthly_or_quarterly', period: 'calendar_year', periodEnd: asOfText, exerciceEnd: input.exerciceEnd ?? asOfText, filingDay: input.filingDay ?? 15 })
    return {
      applicable: true,
      asOf: asOfText,
      version: texte.tag,
      sources: [AD_FILING_SOURCES.l45434, AD_FILING_SOURCES.d4549, AD_FILING_SOURCES.d16127, ...(due.applicable ? due.sources : [])],
      ...shape,
      exerciceHolding: simplified ? asOfText : null,
      ...lineOf(),
      dueDate: known && r.echeance.tag === 'Present' ? iso(r.echeance.value) : null,
    }
  }
  // Up to the 2024 expenses: CGI art. 302 bis MA, V, the return of the operations of March of the next year.
  const asOfText = yearOf(year, 12, 31)
  const { texte } = AdOld.texteApplicable({ dateAppreciationIn: day(asOfText) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
  const march = yearOf(year + 1, 3, 31)
  let dueDate: string | null = null
  let dueSources: LawSource[] = []
  if (simplified ? input.exerciceEnd !== undefined : input.filingDay !== undefined) {
    const due = simplified
      ? vatReturnDueDate({ asOf: input.exerciceEnd!, regime: 'simplified', period: input.exerciceEnd!.slice(5) === '12-31' ? 'calendar_year' : 'other', periodEnd: input.exerciceEnd!, exerciceEnd: input.exerciceEnd! })
      : vatReturnDueDate({ asOf: march, regime: 'monthly_or_quarterly', period: input.vatRegime === 'monthly' ? 'calendar_month' : 'calendar_quarter', periodEnd: march, filingDay: input.filingDay! })
    if (due.applicable) {
      dueDate = due.dueDate
      dueSources = due.sources
    }
  }
  return {
    applicable: true,
    asOf: asOfText,
    version: texte.tag,
    sources: [art('CGI, art. 302 bis MA', AD_IDS[texte.tag]!), ...(year === 2024 ? [AD_FILING_SOURCES.l45429] : []), ...dueSources],
    ...shape,
    exerciceHolding: simplified ? march : null,
    ...lineOf(),
    dueDate,
  }
}

// Taxe incitative relative à l'acquisition de véhicules légers à faibles émissions (CIBS art. L421-132-2 to L421-132-6)

const FLEET_TAX_IDS: Record<string, string> = {
  Cibsl4211322_2025_03_01: 'LEGIARTI000051214894',
  Cibsl4211323_2025_03_01: 'LEGIARTI000051214892',
  Cibsl4211324_2025_03_01: 'LEGIARTI000051214890',
  Cibsl4211324_2026_03_01: 'LEGIARTI000053545030',
  Cibsl4211325_2025_03_01: 'LEGIARTI000051214888',
  Cibsl4211325_2026_03_01: 'LEGIARTI000053545032',
  Cibsl4211326_2025_03_01: 'LEGIARTI000051214886',
  Cibsl4211326_2026_03_01: 'LEGIARTI000053545034',
}

export interface FleetIncentiveTaxInput {
  year: number
  /** Vehicles of the fleet, for the liability threshold (CIBS art. L421-94). */
  vehicles: number
  /** Annual size of the fleet of taxable vehicles (vehicles integrated from the third year before), in vehicles. */
  fleetSize: number
  /** Annual sizes of the low-emission vehicles, by category: tourist vehicles not for special use (low emission only, low carbon footprint), others (low emission, low carbon footprint). */
  touristLowEmission: number
  touristLowCarbon: number
  otherLowEmission: number
  otherLowCarbon: number
  /** Taxable vehicles (not low-emission) integrated during the year, held or leased for a year or more. */
  integratedVehicles: number
  /** Days of use of taxable vehicles (not low-emission) leased for less than a year. */
  shortLeaseDays: number
  /** Annual size of the fleet for the renewal rate (default fleetSize). */
  renewalFleetSize?: number
}

export interface FleetIncentiveTax {
  liable: boolean
  thresholdVehicles: number
  tariffCents: number
  adjustedLowEmissionSize: number
  gap: number
  renewalRate: number
  taxCents: number
}

/** The annual incentive tax on the acquisition of low-emission vehicles (from 2025), declared on the 3310-A. */
export function fleetIncentiveTax(input: FleetIncentiveTaxInput): Dated<FleetIncentiveTax> {
  const asOfText = yearOf(input.year, 12, 31)
  const asOf = day(asOfText)
  const liability = fleetIncentiveTaxLiability({ asOf: asOfText, vehicles: input.vehicles })
  const texte = FleetTax.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (!liability.applicable || texte.tag === 'AucunTexte') return { applicable: false, asOf: asOfText }
  const r = FleetTax.taxe({
    dateAppreciationIn: asOf,
    tailleFlotteIn: dec(input.fleetSize, 'fleetSize'),
    tourismeFaiblesEmissionsIn: dec(input.touristLowEmission, 'touristLowEmission'),
    tourismeFaibleEmpreinteIn: dec(input.touristLowCarbon, 'touristLowCarbon'),
    autreFaiblesEmissionsIn: dec(input.otherLowEmission, 'otherLowEmission'),
    autreFaibleEmpreinteIn: dec(input.otherLowCarbon, 'otherLowCarbon'),
    vehiculesIntegresIn: whole(input.integratedVehicles, 'integratedVehicles'),
    joursLocationsCourtesIn: dec(input.shortLeaseDays, 'shortLeaseDays'),
    tailleFlotteRenouvellementIn: dec(input.renewalFleetSize ?? input.fleetSize, 'renewalFleetSize'),
  })
  const tariff = FleetTariff.texteApplicable({ dateAppreciationIn: asOf }).texte
  const gap = FleetGap.texteApplicable({ dateAppreciationIn: asOf }).texte
  const adjusted = FleetAdjusted.texteApplicable({ dateAppreciationIn: asOf }).texte
  const renewal = FleetRenewal.texteApplicable({ dateAppreciationIn: asOf }).texte
  const liable = liability.liable
  return {
    applicable: true,
    asOf: asOfText,
    version: joined(texte, tariff, gap, adjusted, renewal),
    sources: [
      ...liability.sources,
      art('CIBS, art. L421-132-2', FLEET_TAX_IDS[texte.tag]!),
      art('CIBS, art. L421-132-3', FLEET_TAX_IDS[tariff.tag]!),
      art('CIBS, art. L421-132-4', FLEET_TAX_IDS[gap.tag]!),
      art('CIBS, art. L421-132-5', FLEET_TAX_IDS[adjusted.tag]!),
      art('CIBS, art. L421-132-6', FLEET_TAX_IDS[renewal.tag]!),
    ],
    liable,
    thresholdVehicles: liability.thresholdVehicles,
    tariffCents: cents(r.tarif),
    adjustedLowEmissionSize: decimalOf(r.tailleFaiblesEmissionsAjustee),
    gap: decimalOf(r.ecart),
    renewalRate: decimalOf(r.tauxRenouvellement),
    taxCents: liable ? cents(r.taxe) : 0,
  }
}

// Véhicules légers à faibles et à très faibles émissions (CIBS art. L421-3-1; C. env. art. L224-6-2 and L224-6-4)

const LIGHT_VEHICLE_IDS: Versions<LightVehicle.Texte> = { Cibsl42131_2025_03_01: 'LEGIARTI000051214858' }
const LOW_EMISSION_IDS: Versions<LowEmission.Texte> = {
  Environnementl22462_2025_03_01: 'LEGIARTI000051215009',
  Environnementl22462_2026_03_01: 'LEGIARTI000053545044',
}
const VERY_LOW_EMISSION_SOURCE = art('C. env., art. L224-6-4', 'LEGIARTI000051215005')

export type LightVehicleCategory = 'M1' | 'N1' | 'L6e' | 'L7e' | 'other'
export type VehicleEnergy = 'electricity' | 'hydrogen' | 'electricity-hydrogen' | 'other'

export interface LowEmissionVehicleInput {
  /** A day the vehicle is qualified on (for the fleet tax, a day of the year). */
  asOf: string
  /** Category of the vehicle (M1: tourist car, N1: van; L6e and L7e from 1 March 2026). */
  category: LightVehicleCategory
  /** Registered under the WLTP method (CIBS art. L421-7). */
  wltp: boolean
  /** CO2 emissions in g/km (CIBS art. L421-8); null when unknown or not WLTP. */
  co2GramsPerKm: number | null
  /** Each pollutant level of C. env. art. L224-6-3 is on the certificate of conformity and at most 80 % of the strictest limit (1° and 2° of art. L224-6-2). */
  pollutantsWithin80Percent: boolean
  /** Under article 2 of regulation (EC) No 715/2007 (Euro 5 and Euro 6); default true for M1 and N1, false for L6e and L7e. */
  euroRegulation?: boolean
  energy: VehicleEnergy
}

/**
 * Whether a light vehicle is a low-emission one (C. env. art. L224-6-2:
 * M1 or N1, L6e or L7e from 1 March 2026; WLTP, CO2 at most 50 g/km and
 * pollutants at most 80 % of the strictest limit, or, not WLTP or outside
 * the Euro 5/6 regulation, electricity or hydrogen only) and a very low
 * emission one (art. L224-6-4: low-emission and electricity or hydrogen
 * only), as the taxes on vehicles used for economic purposes mean it (CIBS
 * art. L421-3-1). The low carbon footprint (art. L224-6-5) is not computed.
 */
export function lowEmissionVehicle(input: LowEmissionVehicleInput): Dated<{ lowEmission: boolean; veryLowEmission: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = LightVehicle.texteApplicable({ dateAppreciationIn: asOf })
  const lTexte = LowEmission.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (texte.tag === 'AucunTexte' || lTexte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (input.co2GramsPerKm !== null && !(Number.isSafeInteger(input.co2GramsPerKm) && input.co2GramsPerKm >= 0)) throw new RangeError(`co2GramsPerKm must be a whole number at least 0, got ${input.co2GramsPerKm}`)
  if (input.wltp && input.co2GramsPerKm === null && input.energy === 'other') throw new TypeError('co2GramsPerKm is required for a WLTP vehicle that is not electric or hydrogen')
  const C = LowEmission.Categorie
  const E = LowEmission.SourceDEnergie
  const category = { M1: C.M1, N1: C.N1, L6e: C.L6e, L7e: C.L7e, other: C.AutreCategorie }[input.category]
  const energy = { electricity: E.Electricite, hydrogen: E.Hydrogene, 'electricity-hydrogen': E.ElectriciteEtHydrogene, other: E.AutreSource }[input.energy]
  const r = LightVehicle.vehiculeLeger({
    dateAppreciationIn: asOf,
    categorieIn: category(null),
    immatriculeWltpIn: input.wltp,
    // Electric or hydrogen without a figure: 0 g/km.
    emissionsCo2In: BigInt(input.co2GramsPerKm ?? 0),
    polluantsAuPlus80PourCentIn: input.pollutantsWithin80Percent,
    releveDuReglement715_2007In: input.euroRegulation ?? (input.category === 'M1' || input.category === 'N1'),
    sourceDEnergieIn: energy(null),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: joined(texte, lTexte),
    sources: [art('CIBS, art. L421-3-1', LIGHT_VEHICLE_IDS[texte.tag]), art('C. env., art. L224-6-2', LOW_EMISSION_IDS[lTexte.tag]), VERY_LOW_EMISSION_SOURCE],
    lowEmission: r.faiblesEmissions,
    veryLowEmission: r.tresFaiblesEmissions,
  }
}
