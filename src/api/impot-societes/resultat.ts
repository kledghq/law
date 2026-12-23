/** Résultat fiscal et impôt sur les sociétés : bénéfice imposable, charges plafonnées, régimes de groupe et de participation. */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { decimalOf, percentOf } from '../commun/decimals.js'
import * as A8 from '../../generated/Cgi_8.js'
import * as A38 from '../../generated/Cgi_38.js'
import * as A39 from '../../generated/Cgi_39.js'
import * as A39A from '../../generated/Cgi_39_a.js'
import * as Ann2_23 from '../../generated/Cgian2_23.js'
import * as A39Duodecies from '../../generated/Cgi_39_duodecies.js'
import * as A42Septies from '../../generated/Cgi_42_septies.js'
import * as A145 from '../../generated/Cgi_145.js'
import * as A206 from '../../generated/Cgi_206.js'
import * as A1655Sexies from '../../generated/Cgi_1655_sexies.js'
import * as A216 from '../../generated/Cgi_216.js'
import * as A217Octies from '../../generated/Cgi_217_octies.js'
import * as A223A from '../../generated/Cgi_223_a.js'
import * as A46ZF from '../../generated/Cgian3_46_quater_0_zf.js'
import * as A235TerC from '../../generated/Cgi_235_ter_c.js'
import * as A238Bis from '../../generated/Cgi_238_bis.js'
import * as A239BisAA from '../../generated/Cgi_239_bis_aa.js'
import * as A244QuaterW from '../../generated/Cgi_244_quater_w.js'
import * as A1668D from '../../generated/Cgi_1668_d.js'
import * as A223B from '../../generated/Cgi_223_b.js'
import * as A212 from '../../generated/Cgi_212.js'
import * as A212Bis from '../../generated/Cgi_212_bis.js'
import * as A238A from '../../generated/Cgi_238_a.js'
import * as A54Quater from '../../generated/Cgi_54_quater.js'
import { liasseAdjustmentLine, type LiasseAdjustmentLine } from '../formulaires/liasse.js'
import * as A366L from '../../generated/Cgian3_366_l.js'
import * as Ann3_38 from '../../generated/Cgian3_38.js'
import * as A1649Undecies from '../../generated/Cgi_1649_undecies.js'
import * as Loi2008_29 from '../../generated/Loi_2008_1443_29.js'
import * as Loi2026_7 from '../../generated/Loi_2026_103_7.js'

type Version<T extends { tag: string }> = Exclude<T['tag'], 'AucunTexte'>

/** The LEGIARTI id of each version of one article, as the source of a result. */
const versions =
  <V extends string>(label: string, ids: Record<V, string>) =>
  (version: V): LawSource[] => [art(label, `LEGIARTI${ids[version]}`)]

function rule<V extends string, T>(asOf: string, tag: V | 'AucunTexte', sources: (version: V) => LawSource[], compute: () => T): Dated<T> {
  if (tag === 'AucunTexte') return { applicable: false, asOf }
  return { applicable: true, asOf, version: tag, sources: sources(tag as V), ...compute() }
}

const share = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError(`${name} must be between 0 and 1, got ${x}`)
  return R.Decimal.of(String(x))
}
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}
const positive = (cts: number, name: string): R.Money => {
  if (cts < 0) throw new RangeError(`${name} must not be negative, got ${cts}`)
  return money(cts, name)
}
const num = (d: R.Decimal): number => Number(d.num) / Number(d.den)

// Sociétés de personnes (CGI art. 8)

export type PartnershipForm = 'SNC' | 'SCS' | 'civil' | 'participation' | 'SARL' | 'EARL' | 'SA' | 'SAS' | 'SISA' | 'other'

export interface PartnersTaxationInput {
  asOf: string
  form: PartnershipForm
  /** The company opted for the régime of sociétés de capitaux (impôt sur les sociétés). */
  optedForCorporateTax: boolean
  /** Valid option for the régime of sociétés de personnes (art. 239 bis AA or 239 bis AB). */
  optedForPartnershipRegime?: boolean
  soleNaturalPersonPartner?: boolean
  /** Société civile carrying on an activity of articles 34 and 35, outside the exceptions of article 239 ter. */
  commercialActivity?: boolean
  /** Société en participation: partners with unlimited liability whose names and addresses the administration knows. */
  unlimitedPartnersKnown?: boolean
}

export interface PartnersTaxation {
  partnersTaxedPersonally: boolean
  /** Only the commandités, or the known partners with unlimited liability. */
  someOfThePartnersOnly: boolean
}

const A8_SOURCES = versions<Version<A8.Texte>>('CGI, art. 8', { Cgi8_2012_05_07: '000025842591' })
const A8_FORMS: Record<PartnershipForm, () => A8.Forme> = {
  SNC: () => A8.Forme.SocieteEnNomCollectif(null),
  SCS: () => A8.Forme.SocieteEnCommanditeSimple(null),
  civil: () => A8.Forme.SocieteCivile(null),
  participation: () => A8.Forme.SocieteEnParticipation(null),
  SARL: () => A8.Forme.SocieteAResponsabiliteLimitee(null),
  EARL: () => A8.Forme.ExploitationAgricoleAResponsabiliteLimitee(null),
  SA: () => A8.Forme.SocieteAnonyme(null),
  SAS: () => A8.Forme.SocieteParActionsSimplifiee(null),
  SISA: () => A8.Forme.SocieteInterprofessionnelleDeSoinsAmbulatoires(null),
  other: () => A8.Forme.AutreForme(null),
}

/** Whether the partners of a company are personally liable to income tax on their share of the profit. */
export function partnersTaxation(input: PartnersTaxationInput): Dated<PartnersTaxation> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A8.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A8_SOURCES, () => {
    const r = A8.impositionDesAssocies({
      dateAppreciationIn: asOf,
      formeIn: A8_FORMS[input.form](),
      optionSocietesDeCapitauxIn: input.optedForCorporateTax,
      optionSocietesDePersonnesIn: input.optedForPartnershipRegime ?? false,
      associeUniquePersonnePhysiqueIn: input.soleNaturalPersonPartner ?? false,
      activiteDesArticles34Et35In: input.commercialActivity ?? false,
      membresIndefinimentResponsablesConnusIn: input.unlimitedPartnersKnown ?? false,
    })
    return { partnersTaxedPersonally: r.associesSoumisALImpotSurLeRevenu, someOfThePartnersOnly: r.unePartieDesAssociesSeulement }
  })
}

// Bénéfice net (CGI art. 38, 2)

export interface NetProfitInput {
  /** Closing day of the exercice. */
  asOf: string
  closingAssetsCents: number
  closingLiabilitiesCents: number
  openingAssetsCents: number
  openingLiabilitiesCents: number
  contributionsCents?: number
  withdrawalsCents?: number
  /** Reserves incorporated into capital on a merger or split without exchange of shares (ignored by the version of 2019-01-01). */
  mergerIncorporationsCents?: number
}

export interface NetProfit {
  closingNetAssetsCents: number
  openingNetAssetsCents: number
  netProfitCents: number
}

const A38_SOURCES = versions<Version<A38.Texte>>('CGI, art. 38, 2', {
  Cgi38_2019_01_01: '000037990566',
  Cgi38_2019_12_30: '000041464437',
  Cgi38_2020_12_31: '000042907895',
  Cgi38_2022_01_01: '000044988321',
  Cgi38_2025_02_16: '000051203585',
})

/** Net profit as the change in net assets between opening and closing, less contributions, plus withdrawals. */
export function netProfit(input: NetProfitInput): Dated<NetProfit> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A38.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A38_SOURCES, () => {
    const r = A38.beneficeNet({
      dateAppreciationIn: asOf,
      valeursActifClotureIn: money(input.closingAssetsCents, 'closingAssetsCents'),
      passifTiersClotureIn: money(input.closingLiabilitiesCents, 'closingLiabilitiesCents'),
      valeursActifOuvertureIn: money(input.openingAssetsCents, 'openingAssetsCents'),
      passifTiersOuvertureIn: money(input.openingLiabilitiesCents, 'openingLiabilitiesCents'),
      supplementsApportIn: money(input.contributionsCents ?? 0, 'contributionsCents'),
      prelevementsIn: money(input.withdrawalsCents ?? 0, 'withdrawalsCents'),
      incorporationsFusionSansEchangeIn: money(input.mergerIncorporationsCents ?? 0, 'mergerIncorporationsCents'),
    })
    return { closingNetAssetsCents: cents(r.actifNetCloture), openingNetAssetsCents: cents(r.actifNetOuverture), netProfitCents: cents(r.beneficeNet) }
  })
}

// Charges plafonnées (CGI art. 39)

const A39_IDS: Record<Version<A39.Texte>, string> = {
  Cgi39_2014_01_01: '000028434520',
  Cgi39_2014_12_30: '000030063277',
  Cgi39_2016_01_01: '000030042913',
  Cgi39_2016_06_13: '000032702112',
  Cgi39_2016_08_10: '000033021566',
  Cgi39_2017_01_01: '000033812873',
  Cgi39_2017_09_22: '000033843504',
  Cgi39_2017_12_31: '000036362731',
  Cgi39_2018_01_01: '000036428195',
  Cgi39_2018_06_14: '000037062911',
  Cgi39_2019_01_01: '000037988125',
  Cgi39_2019_06_08: '000038687934',
  Cgi39_2019_10_23: '000039261739',
  Cgi39_2019_11_29: '000039427637',
  Cgi39_2020_03_01: '000041469178',
  Cgi39_2020_04_26: '000041822784',
  Cgi39_2021_01_01: '000042908669',
  Cgi39_2021_06_06: '000043615601',
  Cgi39_2021_07_21: '000043829057',
  Cgi39_2022_01_01: '000044978650',
  Cgi39_2022_08_18: '000046196234',
  Cgi39_2023_01_01: '000046872552',
  Cgi39_2023_12_31: '000048846058',
  Cgi39_2024_06_02: '000049641975',
  Cgi39_2025_02_16: '000051213250',
  Cgi39_2026_02_21: '000053542680',
  Cgi39_2027_01_01: '000053154402',
}

export interface VehicleDepreciationCapInput {
  /** Closing day of the exercice. */
  asOf: string
  acquiredOn: string
  /** CO2 emissions in grams per kilometre. */
  co2GramsPerKm: number
  /** Emissions measured by the WLTP method (new registration scheme), which matters from the version of 2020-03-01. */
  wltp: boolean
  acquisitionPriceCents: number
  /** Depreciation charged for the exercice. */
  depreciationCents: number
}

export interface VehicleDepreciationCap {
  /** Part of the acquisition price above which depreciation is not deductible. */
  capCents: number
  /** Fraction of the price above the cap, between 0 and 1. */
  nonDeductibleFraction: number
  nonDeductibleCents: number
  deductibleCents: number
}

/** Cap on the depreciation of passenger cars by CO2 emissions and acquisition date (art. 39, 4, a). */
export function vehicleDepreciationCap(input: VehicleDepreciationCapInput): Dated<VehicleDepreciationCap> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 4, a', A39_IDS), () => {
    const r = A39.plafondAmortissementVehicule({
      dateAppreciationIn: asOf,
      dateAcquisitionIn: day(input.acquiredOn),
      emissionsIn: whole(input.co2GramsPerKm, 'co2GramsPerKm'),
      methodeWltpIn: input.wltp,
      prixAcquisitionIn: positive(input.acquisitionPriceCents, 'acquisitionPriceCents'),
      amortissementExerciceIn: positive(input.depreciationCents, 'depreciationCents'),
    })
    return {
      capCents: cents(r.plafond),
      nonDeductibleFraction: num(r.fractionNonDeductible),
      nonDeductibleCents: cents(r.amortissementNonDeductible),
      deductibleCents: cents(r.amortissementDeductible),
    }
  })
}

export interface VehicleDepreciationCaps {
  /** Cap of a car emitting less than `lowEmissionBelowGrams` (30 000 €); null up to 31 December 2016, when the band did not exist. */
  lowEmissionCapCents: number | null
  lowEmissionBelowGrams: number | null
  /** Cap of a car emitting less than `intermediateBelowGrams` (20 300 €: 50 g WLTP, 60 g otherwise); null up to 31 December 2016. */
  intermediateCapCents: number | null
  intermediateBelowGrams: number | null
  /** Cap of the other cars (18 300 €). */
  generalCapCents: number
  /** Cap of a car emitting more than `reducedAboveGrams` (9 900 €); null for a car acquired before 2017 without WLTP, which the 4 leaves at the general cap. */
  reducedCapCents: number | null
  /** Grams per kilometre above which the reduced cap applies: 200 up to 31 December 2016, then by year of acquisition (155 to 130), 165 or 160 WLTP. */
  reducedAboveGrams: number | null
}

/** Depreciation caps of passenger cars by CO2 band (CGI art. 39, 4, a, then 4, 1°) for a car acquired on `acquiredOn`, measured by the WLTP method or not, in an exercice closed on `asOf`, as vehicleDepreciationCap applies them. */
export function vehicleDepreciationCaps(input: { asOf: string; acquiredOn: string; wltp: boolean }): Dated<VehicleDepreciationCaps> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 4, a', A39_IDS), () => {
    const r = A39.plafondAmortissementVehicule({ dateAppreciationIn: asOf, dateAcquisitionIn: day(input.acquiredOn), emissionsIn: 0n, methodeWltpIn: input.wltp, prixAcquisitionIn: 0n, amortissementExerciceIn: 0n })
    const bands = !r.ancienPlafond
    return {
      lowEmissionCapCents: bands ? cents(r.plafondFaiblesEmissions) : null,
      lowEmissionBelowGrams: bands ? Number(r.seuilFaiblesEmissions) : null,
      intermediateCapCents: bands ? cents(r.plafondIntermediaire) : null,
      intermediateBelowGrams: bands ? Number(r.seuilPlafondIntermediaire) : null,
      generalCapCents: cents(r.plafondGeneral),
      reducedCapCents: r.plafondReduitPrevu ? cents(r.plafondReduit) : null,
      reducedAboveGrams: r.plafondReduitPrevu ? Number(r.seuilPlafondReduit) : null,
    }
  })
}

export interface GoodwillAmortisationInput {
  /** Closing day of the exercice. */
  asOf: string
  acquiredOn: string
  /** Acquired from a related company or one under the same natural person's control (excluded from the version of 2022-08-18). */
  acquiredFromRelatedCompany: boolean
}

export interface GoodwillAmortisation {
  /** The version of the article holds the temporary rule. */
  ruleExists: boolean
  /** First day of the acquisition window (1 January 2022). */
  windowStart: string
  /** Last day of the acquisition window. */
  windowEnd: string
  deductible: boolean
}

/** Whether the amortisation of a purchased goodwill is deductible (art. 39, 1, 2°, third paragraph). */
export function goodwillAmortisation(input: GoodwillAmortisationInput): Dated<GoodwillAmortisation> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 1, 2°', A39_IDS), () => {
    const r = A39.amortissementFondsCommercial({
      dateAppreciationIn: asOf,
      dateAcquisitionIn: day(input.acquiredOn),
      acquisAupresEntrepriseLieeIn: input.acquiredFromRelatedCompany,
    })
    return { ruleExists: r.reglePrevue, windowStart: iso(r.debutPeriodeAcquisition), windowEnd: iso(r.finPeriodeAcquisition), deductible: r.deductible }
  })
}

export interface PartnerInterestLimitInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Interest paid to the partners on the sums they leave with the company. */
  interestPaidCents: number
  /** Average sums left with the company over the period. */
  sumsLentCents: number
  /** Limit rate of the exercice (published average bank rate), between 0 and 1. */
  limitRate: number
  /** Part of the year the sums were lent, between 0 and 1. */
  yearFraction: number
  capitalFullyPaidUp: boolean
}

export interface PartnerInterestLimit {
  interestAtLimitRateCents: number
  deductibleCents: number
  nonDeductibleCents: number
}

/** Deductible interest on partners' current accounts (art. 39, 1, 3°). */
export function partnerInterestLimit(input: PartnerInterestLimitInput): Dated<PartnerInterestLimit> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 1, 3°', A39_IDS), () => {
    const r = A39.interetsComptesAssocies({
      dateAppreciationIn: asOf,
      interetsServisIn: positive(input.interestPaidCents, 'interestPaidCents'),
      sommesMisesADispositionIn: positive(input.sumsLentCents, 'sumsLentCents'),
      tauxLimiteIn: share(input.limitRate, 'limitRate'),
      fractionAnneeIn: share(input.yearFraction, 'yearFraction'),
      capitalEntierementLibereIn: input.capitalFullyPaidUp,
    })
    return {
      interestAtLimitRateCents: cents(r.interetsAuTauxLimite),
      deductibleCents: cents(r.interetsDeductibles),
      nonDeductibleCents: cents(r.interetsNonDeductibles),
    }
  })
}

/** Number of highest-paid persons whose pay goes on the statement of general expenses: 10 above 200 employees, else 5 (art. 39, 5). */
export function highestPaidHeadcount(input: { asOf: string; employees: number }): Dated<{ persons: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 5', A39_IDS), () => ({
    persons: Number(A39.personnesLesMieuxRemunerees({ dateAppreciationIn: asOf, effectifIn: whole(input.employees, 'employees') }).nombreDePersonnes),
  }))
}

// Intérêts des entreprises liées et charges financières nettes (CGI art. 212 et 212 bis)

const A212_IDS: Record<Version<A212.Texte>, string> = {
  Cgi212_2019_01_01: '000037987591',
  Cgi212_2020_01_01: '000041468071',
  Cgi212_2026_02_21: '000053542930',
}

const A212_BIS_IDS: Record<Version<A212Bis.Texte>, string> = {
  Cgi212bis2019_01_01: '000037987568',
  Cgi212bis2019_12_30: '000041468029',
  Cgi212bis2020_07_25: '000042159307',
  Cgi212bis2023_03_12: '000047303756',
  Cgi212bis2024_06_02: '000049641637',
}

/**
 * Who lent the sums:
 * - `related`: an enterprise related to the borrower, directly or indirectly (CGI art. 39, 12);
 * - `associate`: an enterprise that is an associée of the borrower without being related (covered from 2026-02-21);
 * - `other`: anyone else (a natural-person associé, whose interest falls under art. 39, 1, 3°, a bank, a third party).
 */
export type Lender = 'related' | 'associate' | 'other'

export interface RelatedLoan {
  lender: Lender
  interestPaidCents: number
  /** Average sums left or lent over the period paid. */
  averageSumsCents: number
  /** Part of the year the sums were paid, between 0 and 1 (1 for twelve months). */
  yearFraction: number
  /** Rate the borrower could have obtained from independent banks in similar conditions, when it justifies one, between 0 and 1. Default 0. */
  marketRate?: number
  /** Art. 212, I, b of the version of 2019-01-01: the lender is taxed on this interest at a quarter at least of the French tax (true while the administration does not ask). Default true. */
  lenderMinimumTaxShown?: boolean
}

export interface RelatedLoanInterestInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Limit rate of art. 39, 1, 3° for the exercice (partnerInterestLimitRate), between 0 and 1. */
  limitRate: number
  loans: RelatedLoan[]
}

export interface RelatedLoanInterestLine {
  /** The loan is covered by art. 212, I. */
  covered: boolean
  /** The higher of the art. 39 rate and the market rate. */
  appliedRate: number
  interestAtAppliedRateCents: number
  deductibleCents: number
  nonDeductibleCents: number
}

export interface RelatedLoanInterest {
  loans: RelatedLoanInterestLine[]
  anyCovered: boolean
  interestPaidCents: number
  deductibleCents: number
  /** Added back (2058-A line XZ); excluded from the net financial charges of art. 212 bis. */
  nonDeductibleCents: number
}

const lenderOf = (l: Lender): A212.Preteur =>
  l === 'related' ? A212.Preteur.EntrepriseLiee(null) : l === 'associate' ? A212.Preteur.EntrepriseAssociee(null) : A212.Preteur.AutrePreteur(null)

const loanOf = (l: RelatedLoan, i: number): A212.Pret => ({
  preteur: lenderOf(l.lender),
  interetsServis: positive(l.interestPaidCents, `loans[${i}].interestPaidCents`),
  sommesMisesADisposition: positive(l.averageSumsCents, `loans[${i}].averageSumsCents`),
  fractionAnnee: share(l.yearFraction, `loans[${i}].yearFraction`),
  tauxDeMarche: share(l.marketRate ?? 0, `loans[${i}].marketRate`),
  impositionMinimaleDemontree: l.lenderMinimumTaxShown ?? true,
})

/**
 * Interest on sums left or lent by a related enterprise (and, from
 * 2026-02-21, by an enterprise that is an associée): deductible up to the
 * interest at the higher of the art. 39, 1, 3° rate and the market rate the
 * borrower justifies (CGI art. 212, I). Loans from anyone else are not
 * covered: all their interest is deductible here (art. 39, 1, 3° limits
 * those of natural-person associés: partnerInterestLimit). Versions from
 * 2019-01-01; the thin-capitalisation limit of the former 212, II is now
 * art. 212 bis, VII (netFinancialChargesCap).
 */
export function relatedLoanInterest(input: RelatedLoanInterestInput): Dated<RelatedLoanInterest> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A212.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 212', A212_IDS), () => {
    const rate = share(input.limitRate, 'limitRate')
    const loans = input.loans.map(loanOf)
    const lines = loans.map((pret) => {
      const r = A212.interetsDUnPret({ dateAppreciationIn: asOf, pretIn: pret, tauxArticle39In: rate })
      return {
        covered: r.vise,
        appliedRate: num(r.tauxRetenu),
        interestAtAppliedRateCents: cents(r.interetsAuTauxRetenu),
        deductibleCents: cents(r.interetsDeductibles),
        nonDeductibleCents: cents(r.interetsNonDeductibles),
      }
    })
    const t = A212.interetsDesPrets({ dateAppreciationIn: asOf, pretsIn: loans, tauxArticle39In: rate })
    return {
      loans: lines,
      anyCovered: t.pretVise,
      interestPaidCents: cents(t.interetsServis),
      deductibleCents: cents(t.interetsDeductibles),
      nonDeductibleCents: cents(t.interetsNonDeductibles),
    }
  })
}

export interface NetFinancialChargesInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Member of a tax group (CGI art. 223 A or 223 A bis): the cap of art. 212 bis does not apply (art. 223 B bis, not written here). Default false. */
  taxGroupMember?: boolean
  /** Financial charges deductible after art. 212, I (and art. 39, 1, 3°): interest on every form of debt (art. 212 bis, III, 2). */
  financialChargesCents: number
  /** Taxable financial income and equivalent revenue. */
  financialIncomeCents: number
  /** Tax result before deficits and before this article (a loss is negative). Default 0. */
  taxResultCents?: number
  /** Depreciation deducted, net of taxable reversals (II, 2°). Default 0. */
  depreciationCents?: number
  /** Impairment provisions deducted, net of taxable reversals (II, 3°). Default 0. */
  impairmentProvisionsCents?: number
  /** Net gains (positive) or net losses (negative) taxed at the rates of art. 219, I, a and IV (II, 4°). Default 0. */
  reducedRateGainsCents?: number
  /** Length of the exercice in months. Default 12. */
  exerciceMonths?: number
  /** Average sums left or lent by all related enterprises over the exercice (VII, 1; VII, 2 sums excluded). Default 0. */
  relatedSumsCents?: number
  /** Average of all sums left or lent over the exercice. Default 0. */
  totalSumsCents?: number
  /** Equity at the opening and at the closing of the exercice (the higher is used). Default 0. */
  openingEquityCents?: number
  closingEquityCents?: number
  /** VII, 3: the consolidated group's debt ratio is at least the company's. Default false. */
  groupDebtRatioShown?: boolean
  /** VI: member of a consolidated group, with its equity-to-assets ratio and the group's (between 0 and 1). Default false. */
  consolidatedGroupMember?: boolean
  equityToAssetsRatio?: number
  groupEquityToAssetsRatio?: number
  /** VI bis, 2: an establishment outside France. Default false. */
  establishmentAbroad?: boolean
  /** VI bis, 2: an associated enterprise within directive (EU) 2016/1164, art. 2, 4. Default false. */
  associatedEnterprise?: boolean
  /** VIII, 1: net financial charges not admitted in earlier exercices, still to deduct. Default 0. */
  carriedForwardChargesCents?: number
  /** VIII, 2: unused deduction capacity of the five previous exercices, not yet used. Default 0. */
  unusedCapacityCents?: number
}

export interface NetFinancialCharges {
  /** False for a member of a tax group: nothing is capped here. */
  ruleApplies: boolean
  netChargesCents: number
  /** Tax EBITDA (II). */
  adjustedResultCents: number
  /** The higher of 3 M€ (per twelve months) and 30 % of the adjusted result (I). */
  capCents: number
  thinlyCapitalised: boolean
  /** VII, 1, a and b caps (the cap of I when not thinly capitalised; 0 for b). */
  capACents: number
  capBCents: number
  admittedUnderCapCents: number
  consolidatedGroupExtraCents: number
  standAlone: boolean
  standAloneExtraCents: number
  unusedCapacityUsedCents: number
  deductibleCents: number
  nonDeductibleCents: number
  carriedForwardDeductedCents: number
  lostCents: number
  carriedForwardNextCents: number
  unusedCapacityGeneratedCents: number
  /** Net amount added back: the non-deductible charges less the carried-forward charges deducted. */
  addBackCents: number
  /** Net amount deducted when the carried-forward charges deducted exceed the non-deductible ones. */
  deductionCents: number
  /** No net financial charge is excluded from the charges of the exercice. */
  noLimitation: boolean
}

/**
 * The cap on net financial charges (CGI art. 212 bis): deductible up to the
 * higher of 3 M€ (per twelve months) and 30 % of the tax EBITDA; the reduced
 * caps of a thinly capitalised company (VII: related sums above 1.5 times
 * equity; 1 M€ or 10 % on the excess share, a third of its excess carried
 * forward); 75 % of the excess for a consolidated-group member whose equity
 * ratio reaches the group's (VI) or for a stand-alone entity (VI bis, the
 * rest lost, from 2019-12-30); the carry-forward of disallowed charges and
 * of unused capacity (VIII). Versions from 2019-01-01. Public
 * infrastructure contracts (III, 3; IV; V) are not written.
 */
export function netFinancialChargesCap(input: NetFinancialChargesInput): Dated<NetFinancialCharges> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A212Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 212 bis', A212_BIS_IDS), () => {
    const r = A212Bis.chargesFinancieresNettes({
      dateAppreciationIn: asOf,
      membreGroupeFiscalIn: input.taxGroupMember ?? false,
      chargesFinancieresIn: positive(input.financialChargesCents, 'financialChargesCents'),
      produitsFinanciersIn: positive(input.financialIncomeCents, 'financialIncomeCents'),
      resultatFiscalIn: money(input.taxResultCents ?? 0, 'taxResultCents'),
      amortissementsNetsIn: money(input.depreciationCents ?? 0, 'depreciationCents'),
      provisionsNettesIn: money(input.impairmentProvisionsCents ?? 0, 'impairmentProvisionsCents'),
      plusValuesTauxParticuliersIn: money(input.reducedRateGainsCents ?? 0, 'reducedRateGainsCents'),
      dureeExerciceMoisIn: whole(input.exerciceMonths ?? 12, 'exerciceMonths'),
      sommesEntreprisesLieesIn: positive(input.relatedSumsCents ?? 0, 'relatedSumsCents'),
      sommesTotalesIn: positive(input.totalSumsCents ?? 0, 'totalSumsCents'),
      fondsPropresOuvertureIn: money(input.openingEquityCents ?? 0, 'openingEquityCents'),
      fondsPropresClotureIn: money(input.closingEquityCents ?? 0, 'closingEquityCents'),
      ratioEndettementGroupeDemontreIn: input.groupDebtRatioShown ?? false,
      membreGroupeConsolideIn: input.consolidatedGroupMember ?? false,
      ratioFondsPropresEntrepriseIn: share(input.equityToAssetsRatio ?? 0, 'equityToAssetsRatio'),
      ratioFondsPropresGroupeIn: share(input.groupEquityToAssetsRatio ?? 0, 'groupEquityToAssetsRatio'),
      etablissementHorsDeFranceIn: input.establishmentAbroad ?? false,
      entrepriseAssocieeIn: input.associatedEnterprise ?? false,
      chargesEnReportIn: positive(input.carriedForwardChargesCents ?? 0, 'carriedForwardChargesCents'),
      capaciteInemployeeDisponibleIn: positive(input.unusedCapacityCents ?? 0, 'unusedCapacityCents'),
    })
    return {
      ruleApplies: r.regleApplicable,
      netChargesCents: cents(r.chargesFinancieresNettes),
      adjustedResultCents: cents(r.resultatCorrige),
      capCents: cents(r.plafond),
      thinlyCapitalised: r.sousCapitalisee,
      capACents: cents(r.plafondA),
      capBCents: cents(r.plafondB),
      admittedUnderCapCents: cents(r.chargesAdmisesAuPlafond),
      consolidatedGroupExtraCents: cents(r.deductionGroupeConsolide),
      standAlone: r.entrepriseAutonome,
      standAloneExtraCents: cents(r.deductionEntrepriseAutonome),
      unusedCapacityUsedCents: cents(r.capaciteUtilisee),
      deductibleCents: cents(r.chargesDeductibles),
      nonDeductibleCents: cents(r.chargesNonDeductibles),
      carriedForwardDeductedCents: cents(r.reportDeduit),
      lostCents: cents(r.chargesPerdues),
      carriedForwardNextCents: cents(r.reportANouveau),
      unusedCapacityGeneratedCents: cents(r.capaciteInemployee),
      addBackCents: cents(r.reintegration),
      deductionCents: cents(r.deduction),
      noLimitation: r.aucuneLimitation,
    }
  })
}

export interface TaxEbitdaInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Financial charges deductible after art. 212, I and income of III (financialChargeAccounts). */
  financialChargesCents: number
  financialIncomeCents: number
  /** Tax result before deficits and before art. 212 bis (a loss is negative). */
  taxResultCents: number
  /** II, 2°: depreciation deducted, and its taxable reversals. Default 0. */
  depreciationDeductedCents?: number
  depreciationReversalsCents?: number
  /** II, 3°: impairment provisions deducted, and their taxable reversals. Default 0. */
  impairmentProvisionsDeductedCents?: number
  impairmentProvisionReversalsCents?: number
  /** II, 4°: net gains (positive) or net losses (negative) taxed at the rates of art. 219, I, a and IV. Default 0. */
  reducedRateGainsCents?: number
}

/**
 * The tax EBITDA of CGI art. 212 bis, II alone (the "résultat" of I, 2°):
 * the tax result before deficits and before the article, plus the net
 * financial charges (III, 1: charges less income, zero when income is
 * higher), plus depreciation deducted net of taxable reversals (2°), plus
 * impairment provisions deducted net of taxable reversals (3°), less the
 * net gains (plus the net losses) taxed at the rates of art. 219, I, a and
 * IV (4°). The cap of 212 bis is 30 % of it when that exceeds 3 M€ per
 * twelve months (netFinancialChargesCap). Versions from 2019-01-01.
 */
export function taxEbitda(input: TaxEbitdaInput): Dated<{ netFinancialChargesCents: number; netDepreciationCents: number; netImpairmentProvisionsCents: number; taxEbitdaCents: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A212Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 212 bis', A212_BIS_IDS), () => {
    const r = A212Bis.resultatCorrige({
      dateAppreciationIn: asOf,
      chargesFinancieresIn: positive(input.financialChargesCents, 'financialChargesCents'),
      produitsFinanciersIn: positive(input.financialIncomeCents, 'financialIncomeCents'),
      resultatFiscalIn: money(input.taxResultCents, 'taxResultCents'),
      amortissementsDeduitsIn: positive(input.depreciationDeductedCents ?? 0, 'depreciationDeductedCents'),
      reprisesDAmortissementsIn: positive(input.depreciationReversalsCents ?? 0, 'depreciationReversalsCents'),
      provisionsDeduitesIn: positive(input.impairmentProvisionsDeductedCents ?? 0, 'impairmentProvisionsDeductedCents'),
      reprisesDeProvisionsIn: positive(input.impairmentProvisionReversalsCents ?? 0, 'impairmentProvisionReversalsCents'),
      plusValuesTauxParticuliersIn: money(input.reducedRateGainsCents ?? 0, 'reducedRateGainsCents'),
    })
    return {
      netFinancialChargesCents: cents(r.chargesFinancieresNettes),
      netDepreciationCents: cents(r.amortissementsNets),
      netImpairmentProvisionsCents: cents(r.provisionsNettes),
      taxEbitdaCents: cents(r.resultatCorrige),
    }
  })
}

export interface FinancialChargeAccount {
  /** A financial charge or a financial income of art. 212 bis, III. */
  side: 'charge' | 'income'
  /** The accounts of the list of PCG art. 1121-1 whose balance goes there (with their subdivisions), and those excluded. */
  accounts: string[]
  excluded: string[]
  /** Only part of the balance goes there, by a fact the number does not tell (a lease rent net of depreciation, an exchange loss on a financing, interest rather than dividends on securities). */
  conditional: boolean
}

const accountDigits = (account: string): bigint[] => {
  if (!/^[1-9]\d{0,17}$/.test(account)) throw new RangeError(`account must be an account number (digits, not starting with 0), got ${account}`)
  return Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))
}

const financialAccount = (c: A212Bis.CompteFinancier): FinancialChargeAccount => ({
  side: c.sens.tag === 'ChargeFinanciere' ? 'charge' : 'income',
  accounts: c.comptes.map(String),
  excluded: c.sauf.map(String),
  conditional: c.sousCondition,
})

/**
 * The PCG accounts (art. 1121-1 list, consolidation of 2026-01-01) of the
 * financial charges and income of CGI art. 212 bis, III, 2 ("intérêts sur
 * toutes les formes de dette" and its a to j), as the Catala reads them, the
 * text naming no account: charges 661 except 6612 (fiducie); conditional 612
 * (lease rents, i), 6272 (loan fees, g and h), 665 (discounts granted, j),
 * 666 (exchange losses on financings, f), 6861 and 6862 (redemption
 * premiums and issue costs of loans). Income 7617, 7626, 7627, 763;
 * conditional 7621 and 764 (only interest on debt securities), 765, 766,
 * 768. The charges are those left after art. 212, I: the caller deducts the
 * interest that article disallows. Dividends (761 but 7617) and disposal
 * gains (767) are not financial income here.
 */
export function financialChargeAccounts(input: { asOf: string }): Dated<{ accounts: FinancialChargeAccount[] }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A212Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 212 bis', A212_BIS_IDS), () => ({
    accounts: A212Bis.comptesFinanciers({ dateAppreciationIn: asOf }).comptes.map(financialAccount),
  }))
}

/** The lines of financialChargeAccounts an account goes to (none: neither a financial charge nor an income of art. 212 bis, III). */
export function financialChargeAccountsOf(input: { asOf: string; account: string }): Dated<{ accounts: FinancialChargeAccount[] }> {
  const asOf = day(input.asOf)
  const starts = accountDigits(input.account)
  return rule(input.asOf, A212Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 212 bis', A212_BIS_IDS), () => ({
    accounts: A212Bis.comptesFinanciersDuCompte({ dateAppreciationIn: asOf, debutsDuNumeroIn: starts }).comptes.map(financialAccount),
  }))
}

export interface InterestDeductionLimitsInput extends Omit<NetFinancialChargesInput, 'financialChargesCents'> {
  /** Financial charges of the exercice, before art. 212, I (after art. 39, 1, 3° for natural-person associés). */
  financialChargesCents: number
  /** Limit rate of art. 39, 1, 3° (partnerInterestLimitRate), between 0 and 1; needed only with loans. Default 0. */
  limitRate?: number
  /** Loans from related or associée enterprises (art. 212, I). Default none. */
  loans?: RelatedLoan[]
  /** The return to fill, for the line of the add-back. */
  liasse?: { millesime: number; regime: 'simplified' | 'normal' }
}

export interface InterestDeductionLimits {
  /** Nothing is excluded: no covered loan above its rate, net charges within their cap. */
  nothingDisallowed: boolean
  relatedLoans: RelatedLoanInterest
  netCharges: NetFinancialCharges
  /** Added back on the return: the art. 212, I excess plus the net add-back of art. 212 bis. */
  addBackCents: number
  /** Deducted on the return: carried-forward charges deducted beyond the add-back of art. 212 bis. */
  deductionCents: number
  /** The line of the add-back (2058-A XZ, 2033-B 330), as the form module has it; null without `liasse` or when the millésime is not held. The deduction of carried-forward charges has no line there. */
  liasseLine: LiasseAdjustmentLine | null
}

/**
 * The limits on interest and financial charges of a company at corporate
 * tax, in one call: art. 212, I on loans from related enterprises, then art.
 * 212 bis on the net financial charges left. A small company gives its
 * financial charges and income and nothing else: with no loan from a related
 * enterprise and net charges within 3 M€ per twelve months, `nothingDisallowed`
 * is true (the 30 % of the tax EBITDA only matters above that).
 */
export function interestDeductionLimits(input: InterestDeductionLimitsInput): Dated<InterestDeductionLimits> {
  const related = relatedLoanInterest({ asOf: input.asOf, limitRate: input.limitRate ?? 0, loans: input.loans ?? [] })
  if (!related.applicable) return { applicable: false, asOf: input.asOf }
  const charges = positive(input.financialChargesCents, 'financialChargesCents')
  const afterI = Number(charges) - related.nonDeductibleCents
  const { limitRate: _r, loans: _l, liasse, ...rest } = input
  const net = netFinancialChargesCap({ ...rest, financialChargesCents: afterI > 0 ? afterI : 0 })
  if (!net.applicable) return { applicable: false, asOf: input.asOf }
  const strip = <T extends { applicable: true; asOf: string; version: string; sources: LawSource[] }>(d: T): Omit<T, 'applicable' | 'asOf' | 'version' | 'sources'> => {
    const { applicable: _a, asOf: _o, version: _v, sources: _s, ...body } = d
    return body
  }
  const line = liasse ? liasseAdjustmentLine({ ...liasse, adjustment: 'excessCurrentAccountInterest' }) : null
  return {
    applicable: true,
    asOf: input.asOf,
    version: net.version,
    sources: [...related.sources, ...net.sources],
    nothingDisallowed: related.nonDeductibleCents === 0 && net.noLimitation,
    relatedLoans: strip(related),
    netCharges: strip(net),
    addBackCents: related.nonDeductibleCents + net.addBackCents,
    deductionCents: net.deductionCents,
    liasseLine: line && line.available ? { line: line.line, dont: line.dont, addBack: line.addBack } : null,
  }
}

// Dépenses versées à des personnes à régime fiscal privilégié ou dans un État non coopératif (CGI art. 238 A, 54 quater)

const A238A_IDS: Record<Version<A238A.Texte>, string> = {
  Cgi238a2011_01_01: '000021657945',
  Cgi238a2020_01_01: '000037526846',
}

const A54_QUATER_IDS: Record<Version<A54Quater.Texte>, string> = {
  Cgi54quater2011_01_01: '000021657803',
}

/**
 * - `interest`: interest and other income of bonds, receivables, deposits and guarantees;
 * - `royalties`: royalties on licences, patents, trademarks, processes and similar rights;
 * - `services`: payment for services;
 * - `accountPayment`: any payment to an account held in a financial body of the State (fourth paragraph);
 * - `other`: anything else (not covered).
 */
export type ForeignExpenseKind = 'interest' | 'royalties' | 'services' | 'accountPayment' | 'other'

export interface ForeignExpense {
  kind: ForeignExpenseKind
  amountCents: number
  /** The payee (or the financial body) is in a non-cooperative State or territory (CGI art. 238-0 A). */
  nonCooperativeState: boolean
  /** The payee is not taxable there. */
  notTaxable: boolean
  /** Profit or income tax the payee bears there, and what it would have paid in France. Default 0. */
  taxPaidCents?: number
  frenchTaxCents?: number
  /** Interest on a loan concluded before 2010-03-01, or assimilated. Default false. */
  loanBeforeMarch2010?: boolean
  /** The payer proves the operations are real and not abnormal or excessive. */
  realOperationsProven: boolean
  /** The payer shows the operations' main object and effect are not to locate the expense in the non-cooperative State. */
  mainPurposeProven: boolean
}

export interface ForeignExpenseDeductibility {
  privilegedRegime: boolean
  /** Covered by the first paragraph (privileged regime). */
  firstParagraph: boolean
  /** Covered by the third paragraph (non-cooperative State). */
  thirdParagraph: boolean
  deductible: boolean
}

const KINDS: Record<ForeignExpenseKind, () => A238A.NatureDepense> = {
  interest: () => A238A.NatureDepense.InteretsEtProduitsDeCreances(null),
  royalties: () => A238A.NatureDepense.Redevances(null),
  services: () => A238A.NatureDepense.RemunerationsDeServices(null),
  accountPayment: () => A238A.NatureDepense.VersementSurUnCompte(null),
  other: () => A238A.NatureDepense.AutreDepense(null),
}

const expenseOf = (e: ForeignExpense, name: string): A238A.Depense => ({
  nature: KINDS[e.kind](),
  montant: positive(e.amountCents, `${name}.amountCents`),
  etatNonCooperatif: e.nonCooperativeState,
  nonImposable: e.notTaxable,
  impotAcquitte: positive(e.taxPaidCents ?? 0, `${name}.taxPaidCents`),
  impotEnFrance: positive(e.frenchTaxCents ?? 0, `${name}.frenchTaxCents`),
  empruntAnterieurAu1erMars2010: e.loanBeforeMarch2010 ?? false,
  preuveOperationsReelles: e.realOperationsProven,
  preuveObjetPrincipal: e.mainPurposeProven,
})

/**
 * Whether an expense paid abroad is deductible under CGI art. 238 A: to a
 * payee under a privileged tax regime (not taxable, or taxed 40 % or more
 * below the French tax; more than half below until 2019-12-31), only with
 * proof of real, normal operations; in a non-cooperative State, only with
 * that proof and proof that the main purpose is not to locate the expense
 * there. An expense the article does not cover is deductible here. The list
 * of non-cooperative States and the proofs are inputs.
 */
export function foreignExpenseDeductibility(input: { asOf: string; expense: ForeignExpense }): Dated<ForeignExpenseDeductibility> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A238A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 238 A', A238A_IDS), () => {
    const r = A238A.deductibiliteDepense({ dateAppreciationIn: asOf, depenseIn: expenseOf(input.expense, 'expense') })
    return { privilegedRegime: r.regimePrivilegie, firstParagraph: r.viseePremierAlinea, thirdParagraph: r.viseeTroisiemeAlinea, deductible: r.deductible }
  })
}

export interface ReturnStatementsInput {
  /** Closing day of the exercice. */
  asOf: string
  /** A category of general expenses is above its threshold (generalExpensesStatement().required). */
  generalExpensesAboveThreshold: boolean
  /** Expenses of the exercice paid to payees established abroad. Default none. */
  foreignExpenses?: ForeignExpense[]
}

export interface ReturnStatements {
  /** The relevé détaillé des frais généraux (2067). */
  generalExpensesStatement: boolean
  /** The second relevé: expenses of art. 238 A, third paragraph, deducted. */
  nonCooperativeStateStatement: boolean
  /** Indices, in `foreignExpenses`, of the expenses that go on the second relevé. */
  statementExpenseIndices: number[]
  statementTotalCents: number
}

/**
 * The two relevés filed with the return of results (CGI art. 54 quater):
 * the relevé of general expenses when a category exceeds its threshold, and
 * the relevé of the expenses of art. 238 A, third paragraph (payees in a
 * non-cooperative State, and payments to accounts there) that were deducted,
 * due as soon as one was, whatever the amount.
 */
export function returnStatements(input: ReturnStatementsInput): Dated<ReturnStatements> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A54Quater.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 54 quater', A54_QUATER_IDS), () => {
    const expenses = (input.foreignExpenses ?? []).map((e, i) => expenseOf(e, `foreignExpenses[${i}]`))
    const r = A54Quater.relevesAFournir({ dateAppreciationIn: asOf, fraisGenerauxAuDelaDuSeuilIn: input.generalExpensesAboveThreshold, depensesIn: expenses })
    const onStatement = new Set(r.depensesAuSecondReleve)
    return {
      generalExpensesStatement: r.releveDesFraisGeneraux,
      nonCooperativeStateStatement: r.secondReleve,
      statementExpenseIndices: expenses.flatMap((e, i) => (onStatement.has(e) ? [i] : [])),
      statementTotalCents: cents(r.montantAuSecondReleve),
    }
  })
}

// Provisions (CGI art. 39, 1, 5° et 2)

/**
 * What a provision covers, as CGI art. 39, 1, 5° and 2 sort them:
 * - `probableLossOrCharge`: losses or charges nettement précisées that events in progress make probable (the general case);
 * - `retirement`: allowances on the retirement or early retirement of staff or corporate officers (never deductible);
 * - `lossOnContractInProgress`: loss on operations in progress at the closing (deductible up to the excess of their cost over their price);
 * - `unsoldStockMarketing`: costs not yet incurred to sell products in stock (never deductible);
 * - `artwork`: impairment of a work of art (above 7 600 € of cost, only when an approved expert finds it);
 * - `lentPledgedOrRepoSecurities`: impairment of securities lent, under repurchase agreement or pledged, or of the receivable representing them (never deductible);
 * - `realEstateCompanyShares`: impairment of participations in sociétés à prépondérance immobilière (not deductible up to the latent gains);
 * - `economicRedundancy`: redundancy payments for economic reasons (never deductible);
 * - `exchangeRiskOnOptedLoans`: exchange risk on loans under the option of art. 38, 4 (never deductible);
 * - `investmentPropertyImpairment`: impairment of investment property (not deductible up to the latent gains);
 * - `finesAndPenalties`: a fine or penalty (art. 39, 2: the charge is not deductible, nor its provision).
 */
export type ProvisionNature =
  | 'probableLossOrCharge'
  | 'retirement'
  | 'lossOnContractInProgress'
  | 'unsoldStockMarketing'
  | 'artwork'
  | 'lentPledgedOrRepoSecurities'
  | 'realEstateCompanyShares'
  | 'economicRedundancy'
  | 'exchangeRiskOnOptedLoans'
  | 'investmentPropertyImpairment'
  | 'finesAndPenalties'

const PROVISION_NATURES: Record<ProvisionNature, () => A39.NatureProvision> = {
  probableLossOrCharge: () => A39.NatureProvision.PertesOuChargesProbables(null),
  retirement: () => A39.NatureProvision.DepartALaRetraite(null),
  lossOnContractInProgress: () => A39.NatureProvision.PertesSurOperationsEnCours(null),
  unsoldStockMarketing: () => A39.NatureProvision.CommercialisationDeProduitsEnStock(null),
  artwork: () => A39.NatureProvision.DepreciationOeuvreDArt(null),
  lentPledgedOrRepoSecurities: () => A39.NatureProvision.DepreciationTitresPretesEnPensionOuEnGarantie(null),
  realEstateCompanyShares: () => A39.NatureProvision.DepreciationTitresDeSocietesAPreponderanceImmobiliere(null),
  economicRedundancy: () => A39.NatureProvision.LicenciementPourMotifEconomique(null),
  exchangeRiskOnOptedLoans: () => A39.NatureProvision.RisqueDeChangeDesPretsSurOption(null),
  investmentPropertyImpairment: () => A39.NatureProvision.DepreciationImmeublesDePlacement(null),
  finesAndPenalties: () => A39.NatureProvision.SanctionsEtPenalites(null),
}

export interface ProvisionDeductibilityInput {
  /** Closing day of the exercice. */
  asOf: string
  nature: ProvisionNature
  /** Allowance (dotation) of the exercice. */
  allowanceCents: number
  /** The loss or charge is nettement précisée and made probable by events in progress; default true. */
  preciseAndProbable?: boolean
  /** The provision is booked in the accounts of the exercice; default true. */
  booked?: boolean
  /** `lossOnContractInProgress`: cost of the work done at the closing, and its selling price with the certain contractual revisions. */
  workCostCents?: number
  workPriceCents?: number
  /** `artwork`: acquisition cost, and the impairment found by an expert approved by the courts. */
  artworkCostCents?: number
  expertFinding?: boolean
  /**
   * `investmentPropertyImpairment`, `realEstateCompanyShares`: the whole set at the closing, its real value, its cost
   * corrected for deferred gains and losses, and the allowances not admitted in earlier exercices and not yet taken back.
   */
  realValueCents?: number
  correctedCostCents?: number
  earlierNonDeductibleCents?: number
}

export interface ProvisionDeductibility {
  deductibleCents: number
  /** To add back to the taxable result. */
  nonDeductibleCents: number
}

/** Deductible and non-deductible parts of the allowance to a provision (art. 39, 1, 5° and 2). */
export function provisionDeductibility(input: ProvisionDeductibilityInput): Dated<ProvisionDeductibility> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions(input.nature === 'finesAndPenalties' ? 'CGI, art. 39, 2' : 'CGI, art. 39, 1, 5°', A39_IDS), () => {
    const r = A39.provisionDeductible({
      dateAppreciationIn: asOf,
      natureIn: PROVISION_NATURES[input.nature](),
      dotationIn: positive(input.allowanceCents, 'allowanceCents'),
      nettementPreciseeEtProbableIn: input.preciseAndProbable ?? true,
      constateeDansLesEcrituresIn: input.booked ?? true,
      coutDeRevientDesTravauxIn: positive(input.workCostCents ?? 0, 'workCostCents'),
      prixDeVenteDesTravauxIn: positive(input.workPriceCents ?? 0, 'workPriceCents'),
      coutAcquisitionOeuvreIn: positive(input.artworkCostCents ?? 0, 'artworkCostCents'),
      constateeParUnExpertIn: input.expertFinding ?? false,
      valeurReelleEnsembleIn: positive(input.realValueCents ?? 0, 'realValueCents'),
      prixDeRevientEnsembleIn: positive(input.correctedCostCents ?? 0, 'correctedCostCents'),
      provisionsNonAdmisesAnterieuresIn: positive(input.earlierNonDeductibleCents ?? 0, 'earlierNonDeductibleCents'),
    })
    return { deductibleCents: cents(r.dotationDeductible), nonDeductibleCents: cents(r.dotationNonDeductible) }
  })
}

export interface ProvisionReversalTaxable {
  /** Part of the reversal taken into the taxable result. */
  taxableCents: number
  /** Part already taxed when the allowance was added back: deducted from the taxable result. */
  nonTaxableCents: number
}

/** A reversal (reprise) of a provision: not taxed for the part that was not deductible when allowed (art. 39, 1, 5°). */
export function provisionReversalTaxable(input: { asOf: string; reversalCents: number; nonDeductibleCents: number }): Dated<ProvisionReversalTaxable> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, versions('CGI, art. 39, 1, 5°', A39_IDS), () => {
    const r = A39.repriseDeProvision({
      dateAppreciationIn: asOf,
      repriseIn: positive(input.reversalCents, 'reversalCents'),
      partNonAdmiseIn: positive(input.nonDeductibleCents, 'nonDeductibleCents'),
    })
    return { taxableCents: cents(r.repriseImposable), nonTaxableCents: cents(r.repriseNonImposable) }
  })
}

// Amortissement dégressif (CGI art. 39 A, 1)

export interface DecliningBalance {
  /** False when the text gives no coefficient for the duration (under three years). */
  coefficientExists: boolean
  coefficient: number
  straightLineRate: number
  decliningRate: number
  /** Acquired from 2008-12-04 to 2009-12-31: coefficients raised by 0,5 (loi n° 2008-1443, art. 29). */
  raisedCoefficient: boolean
}

const A39A_IDS: Record<Version<A39A.Texte>, string> = {
  Cgi39a2000_12_31: '000006302888',
  Cgi39a2001_03_31: '000006302889',
  Cgi39a2003_12_31: '000006302890',
  Cgi39a2006_12_31: '000006302891',
  Cgi39a2008_12_04: '000020051614',
  Cgi39a2009_12_31: '000039094794',
  Cgi39a2018_12_31: '000037987291',
}
const LOI_2008_1443_29 = art('Loi n° 2008-1443 du 30 décembre 2008, art. 29, II', 'LEGIARTI000020042283')

/**
 * Coefficient (1,25, 1,75 or 2,25; 1,75, 2,25 or 2,75 for an asset acquired from 2008-12-04 to 2009-12-31) and
 * rate of declining-balance depreciation for a normal duration of use in years. `asOf`: the day the asset was
 * acquired or made, whose text gives the coefficient for the whole plan (versions held from 2000-12-31; the
 * coefficients apply to the assets acquired from 2001-01-01, loi n° 2000-1352, art. 9, V, 2: on 2000-12-31,
 * `coefficientExists` is false).
 * `readOn`: the day the rule is read (a closing day), by default `asOf`; loi n° 2008-1443, art. 29, in force
 * from 2009-01-01, raises the coefficients of the assets acquired up to 2009-12-31 included.
 */
export function decliningBalance(input: { asOf: string; usefulLifeYears: number; readOn?: string }): Dated<DecliningBalance> {
  const asOf = day(input.asOf)
  if (!Number.isFinite(input.usefulLifeYears) || input.usefulLifeYears <= 0) throw new RangeError(`usefulLifeYears must be positive, got ${input.usefulLifeYears}`)
  if (A39A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const loi = Loi2008_29.biensConcernes({
    dateAppreciationIn: day(input.readOn ?? input.asOf),
    dateAcquisitionIn: asOf,
    dureeNormaleIn: R.Decimal.of(String(input.usefulLifeYears)),
  })
  // The text of art. 39 A read: that of the acquisition day, or the raised one for an asset the loi covers
  const readAt = loi.bienConcerne ? loi.debutPeriode : asOf
  const tag = A39A.texteApplicable({ dateAppreciationIn: readAt }).texte.tag
  const sources = (v: Version<A39A.Texte>): LawSource[] => [art('CGI, art. 39 A, 1', `LEGIARTI${A39A_IDS[v]}`), ...(loi.bienConcerne || v === 'Cgi39a2008_12_04' ? [LOI_2008_1443_29] : [])]
  return rule(input.asOf, tag, sources, () => {
    const r = A39A.amortissementDegressif({ dateAppreciationIn: readAt, dureeNormaleIn: R.Decimal.of(String(input.usefulLifeYears)) })
    return {
      coefficientExists: loi.coefficientPrevu,
      coefficient: num(loi.coefficient),
      straightLineRate: num(r.tauxLineaire),
      decliningRate: num(loi.tauxDegressif),
      raisedCoefficient: loi.bienConcerne || tag === 'Cgi39a2008_12_04',
    }
  })
}

export interface DecliningBalanceBand {
  /** Normal duration of use from which the band applies, in years (included). */
  fromYears: number
  /** Duration up to which it applies (included for the middle band, "5 or 6 years"); null for the last band ("more than 6 years"). */
  toYears: number | null
  /** True when `toYears` is excluded (the first band stops below the second). */
  toExcluded: boolean
  coefficient: number
}

export interface DecliningBalanceCoefficients {
  /** Shortest normal duration for which art. 39 A, 1 fixes a coefficient (3 years). */
  minimumYears: number
  /** The three bands of the 1, second paragraph: 3 or 4 years, 5 or 6 years, more than 6 years. */
  bands: DecliningBalanceBand[]
  /** Acquired from 2008-12-04 to 2009-12-31: the raised coefficients (loi n° 2008-1443, art. 29). */
  raisedCoefficients: boolean
}

/**
 * The table of the coefficients of declining-balance depreciation (CGI art. 39 A, 1, second paragraph) for an
 * asset acquired or made on `asOf`; `readOn` as in decliningBalance (the day the rule is read, by default `asOf`).
 */
export function decliningBalanceCoefficients(input: { asOf: string; readOn?: string }): Dated<DecliningBalanceCoefficients> {
  const asOf = day(input.asOf)
  if (A39A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const loi = Loi2008_29.biensConcernes({ dateAppreciationIn: day(input.readOn ?? input.asOf), dateAcquisitionIn: asOf, dureeNormaleIn: R.Decimal.of('1') })
  const readAt = loi.bienConcerne ? loi.debutPeriode : asOf
  const tag = A39A.texteApplicable({ dateAppreciationIn: readAt }).texte.tag
  const sources = (v: Version<A39A.Texte>): LawSource[] => [art('CGI, art. 39 A, 1', `LEGIARTI${A39A_IDS[v]}`), ...(loi.bienConcerne || v === 'Cgi39a2008_12_04' ? [LOI_2008_1443_29] : [])]
  return rule(input.asOf, tag, sources, () => {
    const r = A39A.amortissementDegressif({ dateAppreciationIn: readAt, dureeNormaleIn: R.Decimal.of('1') })
    const minimumYears = decimalOf(r.dureeMinimale)
    const middle = decimalOf(r.dureeTrancheMoyenne)
    const long = decimalOf(r.dureeTrancheLongue)
    return {
      minimumYears,
      bands: [
        { fromYears: minimumYears, toYears: middle, toExcluded: true, coefficient: decimalOf(r.coefficientCourt) },
        { fromYears: middle, toYears: long, toExcluded: false, coefficient: decimalOf(r.coefficientMoyen) },
        { fromYears: long, toYears: null, toExcluded: false, coefficient: decimalOf(r.coefficientLong) },
      ],
      raisedCoefficients: loi.bienConcerne || tag === 'Cgi39a2008_12_04',
    }
  })
}

export interface DecliningAnnuityInput {
  /** Closing day of the exercice. */
  asOf: string
  costCents: number
  /** Residual book value at the opening of the exercice. */
  residualCents: number
  /** Declining rate of CGI art. 39 A, 1 (`decliningBalance(...).decliningRate`). */
  decliningRate: number
  /** The exercice running on the day of acquisition or construction. */
  firstExercice: boolean
  acquiredOn: string
  exerciceOpening: string
  /** Years of use left from the opening of the exercice. */
  yearsLeft: number
  /** Take the straight-line annuity when the last paragraph allows it (default true). */
  switchToStraightLine?: boolean
}

/**
 * The declining-balance annuity of an exercice (CGI ann. II art. 23): in the
 * first exercice, cost times the rate, reduced by the months from the first
 * day of the month of acquisition to the closing over the months of the
 * exercice (1°); afterwards, the rate applied to the residual book value
 * (2°); and the option for the residual value over the years left when that
 * quotient is higher (last paragraph). Months are counted whole, both ends
 * included (a reading); the text does not reduce the later annuities of an
 * exercice shorter or longer than twelve months. Not applicable before
 * 2002-03-31.
 */
export function decliningAnnuity(input: DecliningAnnuityInput): Dated<{ periodMonths: number; exerciceMonths: number; decliningCents: number; straightLineCents: number; switchAllowed: boolean; annuityCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ann2_23.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isFinite(input.decliningRate) || input.decliningRate < 0) throw new RangeError(`decliningRate must be a non-negative number, got ${input.decliningRate}`)
  if (!Number.isFinite(input.yearsLeft) || input.yearsLeft < 0) throw new RangeError(`yearsLeft must be a non-negative number, got ${input.yearsLeft}`)
  const r = Ann2_23.annuiteDegressive({
    dateAppreciationIn: asOf,
    prixDeRevientIn: money(input.costCents, 'costCents'),
    valeurResiduelleIn: money(input.residualCents, 'residualCents'),
    tauxIn: R.Decimal.of(String(input.decliningRate)),
    premierExerciceIn: input.firstExercice,
    dateAcquisitionIn: day(input.acquiredOn),
    ouvertureExerciceIn: day(input.exerciceOpening),
    anneesRestantesIn: R.Decimal.of(String(input.yearsLeft)),
    optionLineaireIn: input.switchToStraightLine ?? true,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, annexe II, art. 23', 'LEGIARTI000006293690')],
    periodMonths: Number(r.moisDeLaPeriode),
    exerciceMonths: Number(r.moisDeLExercice),
    decliningCents: cents(r.annuiteDegressive),
    straightLineCents: cents(r.annuiteLineaire),
    switchAllowed: r.passageAuLineairePossible,
    annuityCents: cents(r.annuite),
  }
}

// Plus-values et moins-values à court ou à long terme (CGI art. 39 duodecies)

export interface DisposalGainRegimeInput {
  /** Day of the disposal. */
  asOf: string
  acquiredOn: string
  depreciable: boolean
  /** Gain (positive) or loss (negative) on the disposal. */
  resultCents: number
  /** Depreciation deducted for tax on the asset. */
  depreciationDeductedCents: number
}

export interface DisposalGainRegime {
  /** Day on which the asset has been held two years. */
  twoYearsOn: string
  heldTwoYears: boolean
  shortTermCents: number
  longTermCents: number
}

const A39_DUODECIES_SOURCES = versions<Version<A39Duodecies.Texte>>('CGI, art. 39 duodecies', {
  Cgi39duodecies2018_12_01: '000037526755',
  Cgi39duodecies2019_05_24: '000038613360',
  Cgi39duodecies2019_07_21: '000041467915',
  Cgi39duodecies2022_01_01: '000044989060',
  Cgi39duodecies2025_02_16: '000051203546',
})

/** Split of a gain or loss on a fixed asset between short term and long term. */
export function disposalGainRegime(input: DisposalGainRegimeInput): Dated<DisposalGainRegime> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A39Duodecies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A39_DUODECIES_SOURCES, () => {
    const r = A39Duodecies.regimePlusOuMoinsValue({
      dateAppreciationIn: asOf,
      dateAcquisitionIn: day(input.acquiredOn),
      bienAmortissableIn: input.depreciable,
      resultatDeCessionIn: money(input.resultCents, 'resultCents'),
      amortissementsDeduitsIn: positive(input.depreciationDeductedCents, 'depreciationDeductedCents'),
    })
    return { twoYearsOn: iso(r.finDesDeuxAns), heldTwoYears: r.detenuDeuxAns, shortTermCents: cents(r.courtTerme), longTermCents: cents(r.longTerme) }
  })
}

// Subventions d'équipement (CGI art. 42 septies)

export type GrantedAsset =
  | { kind: 'depreciable' }
  /** Not depreciable, with a clause of inalienability of that many years. */
  | { kind: 'nonDepreciableInalienable'; years: number }
  | { kind: 'nonDepreciable' }

export interface InvestmentGrantShareInput {
  /** Closing day of the exercice. */
  asOf: string
  grantCents: number
  asset: GrantedAsset
  costCents: number
  /** Depreciation of the asset for the exercice. */
  depreciationCents: number
  grantYear: number
  exerciceYear: number
  disposedDuringExercice: boolean
  /** Part of the grant already added back to the results. */
  alreadyTaxedCents: number
}

const A42_SEPTIES_SOURCES = versions<Version<A42Septies.Texte>>('CGI, art. 42 septies, 1', {
  Cgi42septies2006_01_06: '000006302391',
  Cgi42septies2022_01_01: '000044988654',
  Cgi42septies2023_01_01: '000046868472',
})

/** Part of an investment grant added back to the taxable result of the exercice. */
export function investmentGrantShare(input: InvestmentGrantShareInput): Dated<{ shareCents: number }> {
  const asOf = day(input.asOf)
  const asset = input.asset
  return rule(input.asOf, A42Septies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A42_SEPTIES_SOURCES, () => {
    const r = A42Septies.subventionRapportee({
      dateAppreciationIn: asOf,
      subventionIn: positive(input.grantCents, 'grantCents'),
      immobilisationIn:
        asset.kind === 'depreciable'
          ? A42Septies.Immobilisation.Amortissable(null)
          : asset.kind === 'nonDepreciableInalienable'
            ? A42Septies.Immobilisation.NonAmortissableInalienable(count(asset.years, 'asset.years'))
            : A42Septies.Immobilisation.NonAmortissableSansClause(null),
      prixDeRevientIn: positive(input.costCents, 'costCents'),
      dotationExerciceIn: positive(input.depreciationCents, 'depreciationCents'),
      millesimeAttributionIn: count(input.grantYear, 'grantYear'),
      millesimeExerciceIn: count(input.exerciceYear, 'exerciceYear'),
      cedeePendantExerciceIn: input.disposedDuringExercice,
      dejaRapporteIn: positive(input.alreadyTaxedCents, 'alreadyTaxedCents'),
    })
    return { shareCents: cents(r.partExercice) }
  })
}

// Régime des sociétés mères (CGI art. 145 et 216)

export interface ParentSubsidiaryRegimeInput {
  /** Day the income from the holding is paid. */
  asOf: string
  /** Share of the capital and of the voting rights of the issuing company, between 0 and 1. */
  capitalShare: number
  votingShare: number
  /** The holding company is controlled by non-profit bodies of article 206, 1 bis. */
  controlledByNonProfitBodies?: boolean
  registeredOrDeposited: boolean
  fullOrBareOwnership: boolean
  acquiredOn: string
}

export interface ParentSubsidiaryRegime {
  eligible: boolean
  /** 5 % of the capital. */
  ordinaryThresholdMet: boolean
  /** 2,5 % of the capital and 5 % of the voting rights, holding company controlled by non-profit bodies. */
  nonProfitThresholdMet: boolean
  holdingYears: number
  holdingPeriodEnd: string
  holdingPeriodDone: boolean
}

const A145_SOURCES = versions<Version<A145.Texte>>('CGI, art. 145, 1', {
  Cgi145_2019_01_01: '000037990394',
  Cgi145_2019_07_21: '000041467867',
  Cgi145_2025_02_16: '000051203497',
})

/** Whether a holding qualifies for the parent-subsidiary regime, and the end of the holding period. */
export function parentSubsidiaryRegime(input: ParentSubsidiaryRegimeInput): Dated<ParentSubsidiaryRegime> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A145.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A145_SOURCES, () => {
    const r = A145.regimeSocietesMeres({
      dateAppreciationIn: asOf,
      partDuCapitalIn: share(input.capitalShare, 'capitalShare'),
      partDesDroitsDeVoteIn: share(input.votingShare, 'votingShare'),
      controleeParOrganismesSansButLucratifIn: input.controlledByNonProfitBodies ?? false,
      titresNominatifsOuDeposesIn: input.registeredOrDeposited,
      pleineOuNueProprieteIn: input.fullOrBareOwnership,
      dateAcquisitionIn: day(input.acquiredOn),
    })
    return {
      eligible: r.eligible,
      ordinaryThresholdMet: r.seuilDeDroitCommun,
      nonProfitThresholdMet: r.seuilDerogatoire,
      holdingYears: Number(r.delaiDeConservationEnAnnees),
      holdingPeriodEnd: iso(r.finDuDelaiDeConservation),
      holdingPeriodDone: r.delaiAccompli,
    }
  })
}

export interface DividendCostShareInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Income from the holdings under the regime, tax credits included. */
  dividendsCents: number
  sameTaxGroup?: boolean
  /** Both companies members of the group for more than one exercice (required from the version of 2023-12-31). */
  membersForMoreThanOneExercice?: boolean
  /** Subsidiary in the EU or EEA meeting the conditions of art. 216, I, 2° (or 3°). */
  eligibleEuropeanSubsidiary?: boolean
}

export interface DividendCostShare {
  reducedRateApplies: boolean
  /** 0.05 or 0.01. */
  rate: number
  costShareCents: number
  deductedCents: number
}

const A216_SOURCES = versions<Version<A216.Texte>>('CGI, art. 216, I', {
  Cgi216_2011_01_01: '000023378028',
  Cgi216_2014_12_30: '000030062246',
  Cgi216_2016_01_01: '000031816191',
  Cgi216_2019_01_01: '000037987536',
  Cgi216_2020_07_25: '000042159298',
  Cgi216_2023_12_31: '000048831340',
})

/** Quote-part de frais et charges on dividends under the parent-subsidiary regime: 5 %, or 1 % within a tax group. */
export function dividendCostShare(input: DividendCostShareInput): Dated<DividendCostShare> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A216.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A216_SOURCES, () => {
    const r = A216.quotePartFraisEtCharges({
      dateAppreciationIn: asOf,
      produitsDesParticipationsIn: positive(input.dividendsCents, 'dividendsCents'),
      societesDuMemeGroupeIn: input.sameTaxGroup ?? false,
      membresDepuisPlusDUnExerciceIn: input.membersForMoreThanOneExercice ?? false,
      filialeEuropeenneEligibleIn: input.eligibleEuropeanSubsidiary ?? false,
    })
    return { reducedRateApplies: r.tauxReduitApplicable, rate: num(r.taux), costShareCents: cents(r.quotePart), deductedCents: cents(r.produitsRetranches) }
  })
}

export interface DividendCostShareRates {
  /** Quote-part of costs and charges (art. 216, I: 5). */
  ratePercent: number
  /** Whether the reduced rate exists (from the version of 1 January 2016). */
  reducedRateProvided: boolean
  /** Reduced quote-part between companies of a tax group or with an eligible European subsidiary (1; 5 before 2016). */
  reducedRatePercent: number
  /** Whether, within a tax group, the reduced rate needs the companies to be members for more than one exercice (version of 31 December 2023). */
  moreThanOneExerciceRequired: boolean
}

/** Rates of the quote-part of costs and charges on dividends of the parent-subsidiary regime (CGI art. 216, I) for an exercice closed on `asOf`, as dividendCostShare applies them. */
export function dividendCostShareRates(input: { asOf: string }): Dated<DividendCostShareRates> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A216.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A216_SOURCES, () => {
    const r = A216.quotePartFraisEtCharges({ dateAppreciationIn: asOf, produitsDesParticipationsIn: 0n, societesDuMemeGroupeIn: false, membresDepuisPlusDUnExerciceIn: false, filialeEuropeenneEligibleIn: false })
    return { ratePercent: percentOf(r.tauxNormal), reducedRateProvided: r.tauxReduitPrevu, reducedRatePercent: percentOf(r.tauxReduit), moreThanOneExerciceRequired: r.dureeDansLeGroupeRequise }
  })
}

// Sociétés passibles de l'impôt sur les sociétés (CGI art. 206, 1 à 4)

export type CompanyForm = 'SA' | 'SCA' | 'SAS' | 'SARL' | 'cooperative' | 'SNC' | 'civil' | 'SCS' | 'participation' | 'EARL' | 'otherProfitMaking'

export interface CorporateTaxLiabilityInput {
  asOf: string
  form: CompanyForm
  /** Option for the impôt sur les sociétés under article 239. */
  optedForCorporateTax?: boolean
  /** Valid option for the régime of sociétés de personnes (art. 239 bis AA or 239 bis AB). */
  optedForPartnershipRegime?: boolean
  soleNaturalPersonPartner?: boolean
  /** Société civile carrying on an activity of articles 34 and 35, outside the exceptions of article 239 ter. */
  commercialActivity?: boolean
}

/** `limitedPartnersShare`: only the share of the limited partners, or of the partners without unlimited liability. */
export type CorporateTaxLiability = 'byLaw' | 'byOption' | 'limitedPartnersShare' | 'none'

const A206_SOURCES = versions<Version<A206.Texte>>('CGI, art. 206', {
  Cgi206_2018_06_23: '000037099527',
  Cgi206_2019_06_08: '000038687303',
  Cgi206_2019_12_30: '000041467265',
  Cgi206_2020_12_31: '000042909891',
  Cgi206_2021_06_12: '000043662512',
  Cgi206_2022_01_01: '000044988375',
  Cgi206_2022_05_07: '000045765504',
  Cgi206_2023_06_03: '000047622902',
  Cgi206_2024_06_02: '000049641676',
  Cgi206_2025_06_19: '000051765059',
  Cgi206_2026_07_01: '000054373514',
})
const A206_FORMS: Record<CompanyForm, () => A206.Forme> = {
  SA: () => A206.Forme.SocieteAnonyme(null),
  SCA: () => A206.Forme.SocieteEnCommanditeParActions(null),
  SAS: () => A206.Forme.SocieteParActionsSimplifiee(null),
  SARL: () => A206.Forme.SocieteAResponsabiliteLimitee(null),
  cooperative: () => A206.Forme.SocieteCooperative(null),
  SNC: () => A206.Forme.SocieteEnNomCollectif(null),
  civil: () => A206.Forme.SocieteCivile(null),
  SCS: () => A206.Forme.SocieteEnCommanditeSimple(null),
  participation: () => A206.Forme.SocieteEnParticipation(null),
  EARL: () => A206.Forme.ExploitationAgricoleAResponsabiliteLimitee(null),
  otherProfitMaking: () => A206.Forme.AutrePersonneMoraleLucrative(null),
}
const A206_LIABILITY: Record<A206.Assujettissement['tag'], CorporateTaxLiability> = {
  DePleinDroit: 'byLaw',
  SurOption: 'byOption',
  PartDesCommanditaires: 'limitedPartnersShare',
  NonPassible: 'none',
}

/** Whether a company is liable to the impôt sur les sociétés by law, by option, or not, from its legal form. */
export function corporateTaxLiability(input: CorporateTaxLiabilityInput): Dated<{ liability: CorporateTaxLiability }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A206.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A206_SOURCES, () => {
    const r = A206.assujettissementImpotSocietes({
      dateAppreciationIn: asOf,
      formeIn: A206_FORMS[input.form](),
      optionImpotSurLesSocietesIn: input.optedForCorporateTax ?? false,
      optionSocietesDePersonnesIn: input.optedForPartnershipRegime ?? false,
      associeUniquePersonnePhysiqueIn: input.soleNaturalPersonPartner ?? false,
      activiteDesArticles34Et35In: input.commercialActivity ?? false,
    })
    return { liability: A206_LIABILITY[r.assujettissement.tag] }
  })
}

// Entrepreneur individuel: IR unless the option for the assimilation to an EURL or EARL (CGI art. 1655 sexies)

const A1655_SEXIES_SOURCES = versions<Version<A1655Sexies.Texte>>('CGI, art. 1655 sexies', {
  Cgi1655sexies2011_01_01: '000023371316',
  Cgi1655sexies2011_06_12: '000024188646',
  Cgi1655sexies2011_07_30: '000024430044',
  Cgi1655sexies2016_01_01: '000031815550',
  Cgi1655sexies2018_12_31: '000037988630',
  Cgi1655sexies2022_05_15: '000044978592',
  Cgi1655sexies2026_02_21: '000053543064',
})

export interface SoleTraderTaxationInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Entrepreneur individuel of C. com. L526-22 (since 2022-05-15), or an EIRL (L526-6). */
  kind: 'soleTrader' | 'eirl'
  /** Under the micro regimes of CGI 50-0, 64 bis (64 before 2016) or 102 ter. */
  microRegime: boolean
  /** Option for the assimilation to an EURL or EARL exercised (before 2011-07-30: the EURL's option of art. 239). */
  opted: boolean
  /** Renounced the option as art. 239, 1, third paragraph allows (from 2018-12-31). */
  renounced?: boolean
}

/**
 * Whether an entrepreneur individuel is liable to the impôt sur les
 * sociétés: only by the option for the assimilation to an EURL or EARL,
 * which is worth an option for the IS, open outside the micro regimes, to
 * the EIRL since 2011-07-30 and to every entrepreneur individuel since
 * 2022-05-15 (CGI art. 1655 sexies). Without it, not liable: the profits
 * are taxed at the impôt sur le revenu. No rule before 2011.
 */
export function soleTraderCorporateTax(input: SoleTraderTaxationInput): Dated<{ assimilatedByLaw: boolean; optionAvailable: boolean; corporateTax: boolean }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A1655Sexies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A1655_SEXIES_SOURCES, () => {
    const r = A1655Sexies.impositionDeLEntrepreneur({
      dateAppreciationIn: asOf,
      entrepriseIn: input.kind === 'eirl' ? A1655Sexies.Entreprise.Eirl(null) : A1655Sexies.Entreprise.EntrepreneurIndividuel(null),
      microIn: input.microRegime,
      optionExerceeIn: input.opted,
      renonciationIn: input.renounced ?? false,
    })
    return { assimilatedByLaw: r.assimileeDePleinDroit, optionAvailable: r.optionPossible, corporateTax: r.impotSurLesSocietes }
  })
}

// Amortissement exceptionnel des titres de PME innovantes (CGI art. 217 octies)

export interface InnovativeSmeAmortisationInput {
  asOf: string
  /** Sums paid for the subscription. */
  paidCents: number
  /** Value of the securities held that may be amortised (of the group for a member of a tax group). */
  securitiesValueCents: number
  /** Total assets of the company (of the group for a member of a tax group). */
  totalAssetsCents: number
  /** Highest share of the capital or voting rights of the SME held, directly or not, between 0 and 1. */
  shareHeld: number
}

export interface InnovativeSmeAmortisation {
  years: number
  annuityCents: number
  /** 1 % of the total assets. */
  securitiesCapCents: number
  capRespected: boolean
  /** Not more than 20 % of the capital or voting rights. */
  holdingRespected: boolean
  allowed: boolean
}

const A217_OCTIES_SOURCES = versions<Version<A217Octies.Texte>>('CGI, art. 217 octies', { Cgi217octies2016_01_01: '000031817157' })

/** Five-year exceptional amortisation of investments in innovative SMEs, and its two computed limits. */
export function innovativeSmeAmortisation(input: InnovativeSmeAmortisationInput): Dated<InnovativeSmeAmortisation> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A217Octies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A217_OCTIES_SOURCES, () => {
    const r = A217Octies.amortissementExceptionnel({
      dateAppreciationIn: asOf,
      sommesVerseesIn: positive(input.paidCents, 'paidCents'),
      valeurDesTitresIn: positive(input.securitiesValueCents, 'securitiesValueCents'),
      totalDeLActifIn: positive(input.totalAssetsCents, 'totalAssetsCents'),
      partDetenueIn: share(input.shareHeld, 'shareHeld'),
    })
    return {
      years: Number(r.dureeEnAnnees),
      annuityCents: cents(r.annuite),
      securitiesCapCents: cents(r.plafondDesTitres),
      capRespected: r.plafondRespecte,
      holdingRespected: r.detentionRespectee,
      allowed: r.amortissementAdmis,
    }
  })
}

// Groupe fiscal (CGI art. 223 A)

export interface GroupHoldingInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Securities making up the capital of the company. */
  capitalSecurities: number
  /** Those held by the parent company, directly or through companies of the group. */
  heldSecurities: number
  /** Securities issued or granted to employees (art. 223 A, I, sixth paragraph), set aside up to 10 % of the capital. */
  employeeSecurities?: number
}

export interface GroupHolding {
  setAsideSecurities: number
  holdingRate: number
  /** The threshold of art. 223 A, I: 0.95 (95 % at least of the capital), also for a rate held indirectly. */
  thresholdRate: number
  /** 95 % at least. */
  thresholdMet: boolean
  optionExercices: number
}

const A223A_SOURCES = versions<Version<A223A.Texte>>('CGI, art. 223 A', {
  Cgi223a2014_01_01: '000021781788',
  Cgi223a2014_12_30: '000030061911',
  Cgi223a2015_08_08: '000031011058',
  Cgi223a2021_01_01: '000042340402',
  Cgi223a2023_12_31: '000048834056',
})

/** Holding rate of a company by the parent of a tax group, employees' securities set aside, against the 95 % threshold. */
export function groupHolding(input: GroupHoldingInput): Dated<GroupHolding> {
  const asOf = day(input.asOf)
  const capital = count(input.capitalSecurities, 'capitalSecurities')
  const held = whole(input.heldSecurities, 'heldSecurities')
  const employees = whole(input.employeeSecurities ?? 0, 'employeeSecurities')
  if (held > capital) throw new RangeError('heldSecurities must not exceed capitalSecurities')
  return rule(input.asOf, A223A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A223A_SOURCES, () => {
    const r = A223A.detentionGroupe({ dateAppreciationIn: asOf, titresDuCapitalIn: capital, titresDetenusIn: held, titresDesSalariesIn: employees })
    return {
      setAsideSecurities: num(r.titresEcartes),
      holdingRate: num(r.tauxDeDetention),
      thresholdRate: num(r.seuil),
      thresholdMet: r.seuilAtteint,
      optionExercices: Number(r.dureeOptionEnExercices),
    }
  })
}

export interface GroupRules {
  /** Share of the capital the parent must hold, directly or indirectly, in a member (art. 223 A, I: 95). */
  holdingThresholdPercent: number
  /** Exercices an option or an agreement covers (III: 5). */
  optionExercices: number
  /** Length of the exercices of the group in principle (12 months), and the number of exercices of another length allowed per option period (1). */
  exerciceMonths: number
  otherLengthExercicesPerOption: number
}

/** Figures of the tax group (CGI art. 223 A) for an exercice closed on `asOf`, as groupHolding and groupMemberExercice apply them. */
export function groupRules(input: { asOf: string }): Dated<GroupRules> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A223A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A223A_SOURCES, () => {
    const h = A223A.detentionGroupe({ dateAppreciationIn: asOf, titresDuCapitalIn: 1n, titresDetenusIn: 0n, titresDesSalariesIn: 0n })
    const e = A223A.exercicesDuGroupe({ dateAppreciationIn: asOf, soumiseALImpotSurLesSocietesIn: true, ouvertureIn: asOf, clotureIn: asOf, ouvertureSocieteMereIn: asOf, clotureSocieteMereIn: asOf, exceptionDejaUtiliseeIn: false })
    return { holdingThresholdPercent: percentOf(h.seuil), optionExercices: Number(h.dureeOptionEnExercices), exerciceMonths: Number(e.dureeEnMois), otherLengthExercicesPerOption: Number(e.exceptionsParOption) }
  })
}

export interface GroupIndirectHoldingInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Share held directly, 0 to 1. */
  directShare?: number
  /** Each chain of participation, from the holder down to the company: the successive holding rates, 0 to 1. */
  chains: number[][]
  /** The holding assessed is that of the capital of the parent of a group (art. 223 A, I, first, fourth or fifth paragraph) or of a non-resident parent entity: no full counting at 95 % (since 2015-10-29). */
  parentCapital?: boolean
}

const A46ZF_SOURCES = versions<Version<A46ZF.Texte>>('CGI, ann. III, art. 46 quater-0 ZF', {
  Cgian346quater0zf2012_11_16: '000026637678',
  Cgian346quater0zf2015_10_29: '000031391602',
})

/** Holding rate through chains of participation (CGI ann. III art. 46 quater-0 ZF): each chain is the product of its rates, an intermediate company held at 95 % at least counting as held in full; chains and the direct share add up. Compared with the 95 % of art. 223 A. */
export function groupIndirectHolding(input: GroupIndirectHoldingInput): Dated<{ holdingRate: number; thresholdMet: boolean }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A46ZF.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A46ZF_SOURCES, () => {
    const r = A46ZF.detentionIndirecte({
      dateAppreciationIn: asOf,
      detentionDirecteIn: share(input.directShare ?? 0, 'directShare'),
      chainesIn: input.chains.map((c, i) => ({ taux: c.map((t, j) => share(t, `chains[${i}][${j}]`)) })),
      capitalDeLaSocieteMereIn: input.parentCapital ?? false,
    })
    return { holdingRate: num(r.tauxDeDetention), thresholdMet: r.seuilAtteint }
  })
}

export interface GroupMemberExerciceInput {
  /** Closing day of the exercice. */
  asOf: string
  subjectToCorporateTax: boolean
  opening: string
  closing: string
  parentOpening: string
  parentClosing: string
  /** The exception for an exercice of other than twelve months has already served in the period of the same option. */
  exceptionAlreadyUsed?: boolean
}

/** Whether the exercice of a company fits a tax group (CGI art. 223 A, I and III): subject to the IS, same opening and closing as the parent, twelve months, or another length once per option period. */
export function groupMemberExercice(input: GroupMemberExerciceInput): Dated<{ sameDates: boolean; twelveMonths: boolean; compliant: boolean }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A223A.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A223A_SOURCES, () => {
    const r = A223A.exercicesDuGroupe({
      dateAppreciationIn: asOf,
      soumiseALImpotSurLesSocietesIn: input.subjectToCorporateTax,
      ouvertureIn: day(input.opening),
      clotureIn: day(input.closing),
      ouvertureSocieteMereIn: day(input.parentOpening),
      clotureSocieteMereIn: day(input.parentClosing),
      exceptionDejaUtiliseeIn: input.exceptionAlreadyUsed ?? false,
    })
    return { sameDates: r.memesDates, twelveMonths: r.douzeMois, compliant: r.exerciceConforme }
  })
}

// Produits de participation entre sociétés du groupe (CGI art. 223 B)

export interface GroupDividendDeductionInput {
  /** Closing day of the exercice of the group. */
  asOf: string
  /** Dividends a company of the group received from another company of the group. */
  dividendsCents: number
  /** The dividends give right to the parent-subsidiary regime (art. 145). */
  parentSubsidiaryRegime: boolean
  /** The paying company has been a member of the group for more than one exercice (or is treated so, art. 223 B, second paragraph). */
  payerMemberForMoreThanOneExercice: boolean
}

export interface GroupDividendDeduction {
  /** Share of the dividends outside the parent-subsidiary regime taken off the group result: 1 (to 2018), 0.99 (from 2019), or 0. */
  deductedRate: number
  /** Versions of 2014: the quote-part of art. 216 (5 %) taken off the group result. */
  costShareDeductedCents: number
  /** Taken off the result of the group (résultat d'ensemble). */
  deductedCents: number
}

const A223B_SOURCES = versions<Version<A223B.Texte>>('CGI, art. 223 B, deuxième alinéa', {
  Cgi223b2014_01_01: '000028434366',
  Cgi223b2014_12_30: '000030061899',
  Cgi223b2016_01_01: '000031816168',
  Cgi223b2019_01_01: '000037987511',
  Cgi223b2019_05_24: '000038613451',
  Cgi223b2023_12_31: '000048831317',
})

/**
 * What the dividends between companies of a tax group take off the group result: 99 % of those outside the
 * parent-subsidiary regime (all of them until 2018), nothing for those under it from 2016 (art. 216 sets the
 * quote-part at 1 %, dividendCostShare), the 5 % quote-part before 2016. Nothing when the payer has not been a
 * member for more than one exercice.
 */
export function groupDividendDeduction(input: GroupDividendDeductionInput): Dated<GroupDividendDeduction> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A223B.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A223B_SOURCES, () => {
    const r = A223B.produitsDeParticipationDuGroupe({
      dateAppreciationIn: asOf,
      produitsIn: positive(input.dividendsCents, 'dividendsCents'),
      regimeDesSocietesMeresIn: input.parentSubsidiaryRegime,
      versanteMembreDepuisPlusDUnExerciceIn: input.payerMemberForMoreThanOneExercice,
    })
    return { deductedRate: num(r.tauxRetranche), costShareDeductedCents: cents(r.quotePartRetranchee), deductedCents: cents(r.montantRetranche) }
  })
}

/** Share of the dividends received from a member of the group for more than one exercice that do not open the parent-subsidiary regime, deducted from the group result (CGI art. 223 B: 100 until 2018, 99 since 2019), as groupDividendDeduction applies it. */
export function groupDividendDeductionRate(input: { asOf: string }): Dated<{ deductedPercent: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A223B.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A223B_SOURCES, () => {
    const r = A223B.produitsDeParticipationDuGroupe({ dateAppreciationIn: asOf, produitsIn: 0n, regimeDesSocietesMeresIn: false, versanteMembreDepuisPlusDUnExerciceIn: true })
    return { deductedPercent: percentOf(r.tauxHorsRegimeDesSocietesMeres) }
  })
}

// Taxe sur les actifs non professionnels (CGI art. 235 ter C)

export interface NonProfessionalAssetsTaxInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Market value of all the assets held. */
  assetsMarketValueCents: number
  /** Highest share of voting or financial rights held by a natural person (art. 235 ter C, I, B, 1), between 0 and 1. */
  naturalPersonShare: number
  decisionPowerInFact?: boolean
  passiveIncomeCents: number
  /** Operating and financial income of the exercice, reversals excluded. */
  operatingAndFinancialIncomeCents: number
  /** Taxable base: market value of the assets of II, after debts and professional use. */
  baseCents: number
}

export interface NonProfessionalAssetsTax {
  /** First closing day of the exercices the tax is due for (loi n° 2026-103, art. 7, II: 2026-12-31). */
  firstClosing: string
  /** The exercice closes on or after firstClosing. */
  exerciceConcerned: boolean
  /** Assets of 5 000 000 € or more. */
  assetsConditionMet: boolean
  holdingConditionMet: boolean
  /** Passive income above 50 % of the income. */
  passiveIncomeConditionMet: boolean
  due: boolean
  rate: number
  taxCents: number
}

const A235_TER_C_SOURCES = (v: Version<A235TerC.Texte>): LawSource[] => [
  ...versions<Version<A235TerC.Texte>>('CGI, art. 235 ter C', { Cgi235terc2026_02_21: '000053542687' })(v),
  art('Loi n° 2026-103 du 19 février 2026, art. 7, II', 'LEGIARTI000053511615'),
]

/** The three conditions of the tax on non-professional assets of holding companies, and the tax at 20 %. */
export function nonProfessionalAssetsTax(input: NonProfessionalAssetsTaxInput): Dated<NonProfessionalAssetsTax> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A235TerC.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A235_TER_C_SOURCES, () => {
    const r = A235TerC.taxeActifsNonProfessionnels({
      dateAppreciationIn: asOf,
      valeurVenaleDesActifsIn: positive(input.assetsMarketValueCents, 'assetsMarketValueCents'),
      partDetenueParUnePersonnePhysiqueIn: share(input.naturalPersonShare, 'naturalPersonShare'),
      pouvoirDeDecisionEnFaitIn: input.decisionPowerInFact ?? false,
      revenusPassifsIn: positive(input.passiveIncomeCents, 'passiveIncomeCents'),
      produitsExploitationEtFinanciersIn: positive(input.operatingAndFinancialIncomeCents, 'operatingAndFinancialIncomeCents'),
      assietteIn: positive(input.baseCents, 'baseCents'),
    })
    const loi = Loi2026_7.exercicesConcernes({ dateAppreciationIn: asOf })
    return {
      firstClosing: iso(loi.premiereCloture),
      exerciceConcerned: r.exerciceConcerne,
      assetsConditionMet: r.conditionActifs,
      holdingConditionMet: r.conditionDetention,
      passiveIncomeConditionMet: r.conditionRevenusPassifs,
      due: r.taxeDue,
      rate: num(r.taux),
      taxCents: cents(r.taxe),
    }
  })
}

export interface NonProfessionalAssetsTaxRules {
  /** First closing of an exercice the tax is due for (loi n° 2026-103, art. 7, II: 31 December 2026). */
  firstClosing: string
  /** Market value of the non-professional assets from which the company is concerned (I, A, 1°: 5 000 000 €). */
  assetsFromCents: number
  /** Share of the rights held by a natural person from which the company is concerned (I, A, 2°: 50). */
  holdingFromPercent: number
  /** Share of the operating and financial income the passive income must exceed (I, A, 3°: 50). */
  passiveIncomeAbovePercent: number
  /** Rate of the tax (IV: 20). */
  ratePercent: number
}

/** Figures of the tax on the non-professional assets of holding companies (CGI art. 235 ter C) for an exercice closed on `asOf`, as nonProfessionalAssetsTax applies them. */
export function nonProfessionalAssetsTaxRules(input: { asOf: string }): Dated<NonProfessionalAssetsTaxRules> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A235TerC.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A235_TER_C_SOURCES, () => {
    const r = A235TerC.taxeActifsNonProfessionnels({ dateAppreciationIn: asOf, valeurVenaleDesActifsIn: 0n, partDetenueParUnePersonnePhysiqueIn: share(0, 'naturalPersonShare'), pouvoirDeDecisionEnFaitIn: false, revenusPassifsIn: 0n, produitsExploitationEtFinanciersIn: 0n, assietteIn: 0n })
    return {
      firstClosing: iso(Loi2026_7.exercicesConcernes({ dateAppreciationIn: asOf }).premiereCloture),
      assetsFromCents: cents(r.seuilActifs),
      holdingFromPercent: percentOf(r.seuilDetention),
      passiveIncomeAbovePercent: percentOf(r.seuilRevenusPassifs),
      ratePercent: percentOf(r.taux),
    }
  })
}

export interface NonProfessionalAssetsTaxFiling {
  /** The tax is declared with the corporate tax: an annex to the déclaration de résultat details the computation of II (V, 1°). */
  annexToResultReturn: boolean
  /** Last day of the spontaneous payment: the date of the balance of the corporate tax, CGI art. 1668, 2 (VII, 1°). */
  paymentDeadline: string
}

/** How the tax on the non-professional assets of holding companies of an exercice closed on `asOf` is declared and paid (CGI art. 235 ter C, V, 1° and VII, 1°; CGI art. 1668, 2). The article names no form and no line of the relevé de solde. */
export function nonProfessionalAssetsTaxFiling(input: { asOf: string }): Dated<NonProfessionalAssetsTaxFiling> {
  const asOf = day(input.asOf)
  const sources = (v: Version<A235TerC.Texte>) => [...A235_TER_C_SOURCES(v), art('CGI, art. 1668, 2', 'LEGIARTI000033836779')]
  return rule(input.asOf, A235TerC.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, sources, () => {
    const r = A235TerC.paiement({ dateAppreciationIn: asOf })
    return { annexToResultReturn: r.annexeALaDeclarationDeResultat, paymentDeadline: iso(r.dateLimiteDePaiement) }
  })
}

// Mécénat (CGI art. 238 bis)

export interface PatronageReductionInput {
  /** Closing day of the exercice of the gifts. */
  asOf: string
  /** Gifts giving right to the reduction, other than those of the next line. */
  giftsCents: number
  /** Gifts to non-profit bodies helping people in difficulty (always at 60 %). */
  giftsToAidBodiesCents?: number
  turnoverCents: number
}

export interface PatronageReduction {
  /** Ceiling of the gifts taken into account for the exercice. */
  ceilingCents: number
  retainedGiftsCents: number
  /** Excess that carries over to the five following exercices. */
  carriedForwardCents: number
  reductionBeforeCeilingCents: number
  reductionCents: number
  /** Gifts above 10 000 €: declaration of art. 238 bis, 6 (repealed in the version of 2027-01-01). */
  declarationRequired: boolean
}

const A238_BIS_SOURCES = versions<Version<A238Bis.Texte>>('CGI, art. 238 bis', {
  Cgi238bis2018_12_31: '000037988777',
  Cgi238bis2019_12_31: '000038032278',
  Cgi238bis2020_12_31: '000041470858',
  Cgi238bis2022_01_01: '000043984257',
  Cgi238bis2023_01_01: '000046861121',
  Cgi238bis2024_01_01: '000048806502',
  Cgi238bis2025_02_16: '000051217200',
  Cgi238bis2026_07_10: '000054402913',
  Cgi238bis2027_01_01: '000054140350',
})

/** Tax reduction for corporate gifts: 60 % (40 % above 2 M€), within 20 000 € or 5 per mille of the turnover. */
export function patronageReduction(input: PatronageReductionInput): Dated<PatronageReduction> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A238Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A238_BIS_SOURCES, () => {
    const r = A238Bis.reductionMecenat({
      dateAppreciationIn: asOf,
      versementsIn: positive(input.giftsCents, 'giftsCents'),
      versementsAideAuxPersonnesIn: positive(input.giftsToAidBodiesCents ?? 0, 'giftsToAidBodiesCents'),
      chiffreAffairesIn: positive(input.turnoverCents, 'turnoverCents'),
    })
    return {
      ceilingCents: cents(r.plafond),
      retainedGiftsCents: cents(r.versementsRetenus),
      carriedForwardCents: cents(r.excedentReportable),
      reductionBeforeCeilingCents: cents(r.reductionAvantPlafond),
      reductionCents: cents(r.reduction),
      declarationRequired: r.declarationRequise,
    }
  })
}

export interface PatronageReductionRules {
  /** Rate of the reduction (art. 238 bis, 1: 60). */
  ratePercent: number
  /** Rate above `secondRateFromCents` (2: 40 from the version of 31 December 2020; the same as `ratePercent` before). */
  secondRatePercent: number
  /** Gifts above which the second rate applies (2: 2 000 000 €), except gifts to bodies helping people in difficulty. */
  secondRateFromCents: number
  /** Share of the turnover the gifts are retained within (3: 5 per mille). */
  turnoverCeilingPerMille: number
  /** Amount retained when larger than that share (3: 20 000 €; 10 000 € in the version of 31 December 2019; none before, 0). */
  amountCeilingCents: number
  /** Whether the declaration of 6 exists (repealed in the version of 1 January 2027). */
  declarationProvided: boolean
  /** Gifts above which the declaration of 6 is due (10 000 €). */
  declarationAboveCents: number
}

/** Figures of the mécénat reduction (CGI art. 238 bis, 1 to 3 and 6) for an exercice closed on `asOf`, as patronageReduction applies them. */
export function patronageReductionRules(input: { asOf: string }): Dated<PatronageReductionRules> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A238Bis.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A238_BIS_SOURCES, () => {
    const r = A238Bis.reductionMecenat({ dateAppreciationIn: asOf, versementsIn: 0n, versementsAideAuxPersonnesIn: 0n, chiffreAffairesIn: 0n })
    return {
      ratePercent: percentOf(r.taux),
      secondRatePercent: percentOf(r.tauxAuDelaDuSeuil),
      secondRateFromCents: cents(r.seuilSecondTaux),
      turnoverCeilingPerMille: Math.round(num(r.fractionChiffreAffaires) * 1_000_000) / 1_000,
      amountCeilingCents: cents(r.plancherDuPlafond),
      declarationProvided: r.declarationPrevue,
      declarationAboveCents: cents(r.seuilDeclaration),
    }
  })
}

// SARL de famille (CGI art. 239 bis AA)

export interface FamilyCompanyOptionInput {
  asOf: string
  isSarl: boolean
  /** Industrial, commercial, craft or agricultural activity. */
  eligibleActivity: boolean
  /** All partners are direct-line relatives, siblings, spouses or civil partners. */
  allPartnersFamily: boolean
  allPartnersAgree: boolean
}

const A239_BIS_AA_SOURCES = versions<Version<A239BisAA.Texte>>('CGI, art. 239 bis AA', { Cgi239bisaa2005_01_01: '000006309269' })

/** Whether a family SARL may opt for the régime of sociétés de personnes. */
export function familyCompanyOption(input: FamilyCompanyOptionInput): Dated<{ optionPossible: boolean }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A239BisAA.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A239_BIS_AA_SOURCES, () => ({
    optionPossible: A239BisAA.optionSocieteDeFamille({
      dateAppreciationIn: asOf,
      societeAResponsabiliteLimiteeIn: input.isSarl,
      activiteIndustrielleCommercialeArtisanaleOuAgricoleIn: input.eligibleActivity,
      associesTousDeLaFamilleIn: input.allPartnersFamily,
      accordDeTousLesAssociesIn: input.allPartnersAgree,
    }).optionPossible,
  }))
}

// Crédit d'impôt pour les investissements productifs outre-mer (CGI art. 244 quater W, III)

export interface OverseasInvestmentCreditInput {
  /** Day the investment is put into service. */
  asOf: string
  /** Base of the credit (art. 244 quater W, II). */
  baseCents: number
  subjectToCorporateTax: boolean
  inGuyaneOrMayotte?: boolean
  /** Investment of the third paragraph of II, 1, which the 45,9 % rate does not cover. */
  excludedFromIncrease?: boolean
  /** Fishing vessel of 24 to 40 metres of art. 199 undecies B, I quinquies (25 % from the version of 2024-03-29). */
  reducedRateFishingVessel?: boolean
}

const A244_QUATER_W_SOURCES = versions<Version<A244QuaterW.Texte>>('CGI, art. 244 quater W, III', {
  Cgi244quaterw2018_12_31: '000037987328',
  Cgi244quaterw2019_06_08: '000038687074',
  Cgi244quaterw2019_12_30: '000041471666',
  Cgi244quaterw2020_03_01: '000041525287',
  Cgi244quaterw2020_07_25: '000042159651',
  Cgi244quaterw2022_01_01: '000044988430',
  Cgi244quaterw2022_12_31: '000045037950',
  Cgi244quaterw2023_01_01: '000046859851',
  Cgi244quaterw2024_01_01: '000048826265',
  Cgi244quaterw2024_03_29: '000049333125',
  Cgi244quaterw2025_02_16: '000051203023',
  Cgi244quaterw2026_01_01: '000053544344',
})

/** Rate and amount of the tax credit for productive investments overseas: 35 % under corporate tax, 38,25 % or 45,9 % under income tax. */
export function overseasInvestmentCredit(input: OverseasInvestmentCreditInput): Dated<{ rate: number; creditCents: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A244QuaterW.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A244_QUATER_W_SOURCES, () => {
    const r = A244QuaterW.creditImpotOutreMer({
      dateAppreciationIn: asOf,
      assietteIn: positive(input.baseCents, 'baseCents'),
      soumiseALImpotSurLesSocietesIn: input.subjectToCorporateTax,
      realiseEnGuyaneOuAMayotteIn: input.inGuyaneOrMayotte ?? false,
      excluDeLaMajorationIn: input.excludedFromIncrease ?? false,
      navireDePecheATauxReduitIn: input.reducedRateFishingVessel ?? false,
    })
    return { rate: num(r.taux), creditCents: cents(r.credit) }
  })
}

// Versements anticipés de la contribution sociale (CGI art. 1668 D)

export interface SocialContributionInstalmentsInput {
  asOf: string
  /** Impôt sur les sociétés of the previous exercice, at the rates of art. 219, I. */
  previousCorporateTaxCents: number
  /** Allowance of art. 235 ter ZC, I (763 000 € per twelve months). */
  allowanceCents: number
  alreadyPaidCents?: number
  /** Contribution the company expects to owe in the end. */
  expectedContributionCents?: number
}

export interface SocialContributionInstalments {
  baseCents: number
  /** Total of the four instalments. */
  totalCents: number
  instalments: number
  /** The instalments already paid reach the expected contribution. */
  mayStopPaying: boolean
}

const A1668D_SOURCES = versions<Version<A1668D.Texte>>('CGI, art. 1668 D, I', { Cgi1668d2010_05_01: '000022178453' })

/** Advance payments of the social contribution: 3,3 % of the previous corporate tax above the allowance. */
export function socialContributionInstalments(input: SocialContributionInstalmentsInput): Dated<SocialContributionInstalments> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A1668D.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A1668D_SOURCES, () => {
    const r = A1668D.versementsAnticipes({
      dateAppreciationIn: asOf,
      impotSocietesPrecedentIn: positive(input.previousCorporateTaxCents, 'previousCorporateTaxCents'),
      abattementIn: positive(input.allowanceCents, 'allowanceCents'),
      versementsDejaPayesIn: positive(input.alreadyPaidCents ?? 0, 'alreadyPaidCents'),
      contributionPrevueIn: positive(input.expectedContributionCents ?? 0, 'expectedContributionCents'),
    })
    return {
      baseCents: cents(r.base),
      totalCents: cents(r.montantDesVersements),
      instalments: Number(r.nombreDeVersements),
      mayStopPaying: r.dispenseDeNouveauxVersements,
    }
  })
}

// Versements anticipés de la contribution sociale (CGI ann. III art. 366 L)

export interface SocialContributionAdvancePaymentInput {
  /** Due day of the versement. */
  asOf: string
  /** IS at the rates of art. 219, I, of the latest exercice closed on the due day. */
  referenceTaxCents: number
  /** Length of that exercice in months (12 by default): the tax is brought to twelve months. */
  referenceMonths?: number
  /** Allowance of art. 235 ter ZC, I (763 000 €). */
  allowanceCents: number
}

export interface SocialContributionAdvancePayment {
  referenceTaxTwelveMonthsCents: number
  baseCents: number
  /** 3,3 % of the base (art. 1668 D, I). */
  contributionCents: number
  /** The contribution does not exceed 3 000 €: no versement. */
  exempt: boolean
  /** 0,825 % of the base; 0 when exempt. */
  instalmentCents: number
}

const A366L_SOURCES = versions<Version<A366L.Texte>>('CGI, ann. III, art. 366 L', { Cgian3366l2005_01_01: '000006299617' })

/** One versement anticipé of the contribution sociale (0,825 %), and its dispense when the contribution on the reference IS is 3 000 € or less. */
export function socialContributionAdvancePayment(input: SocialContributionAdvancePaymentInput): Dated<SocialContributionAdvancePayment> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A366L.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A366L_SOURCES, () => {
    const r = A366L.versementAnticipe({
      dateAppreciationIn: asOf,
      impotDeReferenceIn: positive(input.referenceTaxCents, 'referenceTaxCents'),
      dureeExerciceEnMoisIn: count(input.referenceMonths ?? 12, 'referenceMonths'),
      abattementIn: positive(input.allowanceCents, 'allowanceCents'),
    })
    return {
      referenceTaxTwelveMonthsCents: cents(r.impotDouzeMois),
      baseCents: cents(r.base),
      contributionCents: cents(r.contributionDeReference),
      exempt: r.dispense,
      instalmentCents: cents(r.versement),
    }
  })
}

// Arrondi des bases d'imposition (CGI art. 1649 undecies)

const A1649_UNDECIES_SOURCES = versions<Version<A1649Undecies.Texte>>('CGI, art. 1649 undecies', { Cgi1649undecies2002_03_31: '000006306979' })

/**
 * A tax base of any kind rounded to the nearest euro, 0,50 € counting for one; a negative amount rounds like its
 * absolute value (-2,50 € gives -3 €). `roundedCents` is a whole number of euros, in cents.
 */
export function taxBaseRounding(input: { asOf: string; amountCents: number }): Dated<{ roundedCents: number; euros: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A1649Undecies.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A1649_UNDECIES_SOURCES, () => {
    const r = A1649Undecies.arrondiDeLaBase({ dateAppreciationIn: asOf, montantIn: money(input.amountCents, 'amountCents') })
    const rounded = cents(r.montantArrondi)
    return { roundedCents: rounded, euros: rounded / 100 }
  })
}

// Figures of the rules above, read from the Catala that applies them

export interface ParentSubsidiaryThresholds {
  /** Share of the capital at least (5). */
  capitalSharePercent: number
  /** Derogatory thresholds of a company controlled by non-profit bodies: capital (2,5) and voting rights (5). */
  derogatoryCapitalSharePercent: number
  derogatoryVotingSharePercent: number
  /** Holding period, in years (2), and at the derogatory threshold (5). */
  holdingYears: number
  derogatoryHoldingYears: number
}

/** Thresholds and holding periods of the parent-subsidiary regime (CGI art. 145, 1, b and c) on `asOf`. */
export function parentSubsidiaryThresholds(input: { asOf: string }): Dated<ParentSubsidiaryThresholds> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A145.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A145_SOURCES, () => {
    const r = A145.parametresRegimeSocietesMeres({ dateAppreciationIn: asOf })
    return {
      capitalSharePercent: percentOf(r.seuilCapital),
      derogatoryCapitalSharePercent: percentOf(r.seuilCapitalDerogatoire),
      derogatoryVotingSharePercent: percentOf(r.seuilDroitsDeVoteDerogatoire),
      holdingYears: Number(r.delaiDeConservationEnAnnees),
      derogatoryHoldingYears: Number(r.delaiDerogatoireEnAnnees),
    }
  })
}

/** Rate (3,3 % of the previous IS above the allowance) and number (4) of the advance payments of the contribution sociale (CGI art. 1668 D, I) on `asOf`. */
export function socialContributionInstalmentRates(input: { asOf: string }): Dated<{ ratePercent: number; instalments: number }> {
  const asOf = day(input.asOf)
  return rule(input.asOf, A1668D.texteApplicable({ dateAppreciationIn: asOf }).texte.tag, A1668D_SOURCES, () => {
    const r = A1668D.parametresVersementsAnticipes({ dateAppreciationIn: asOf })
    return { ratePercent: percentOf(r.taux), instalments: Number(r.nombreDeVersements) }
  })
}

// Documents attached to the return of results (CGI ann. III, art. 38)

export type ReturnRegime = 'normal' | 'simplified'

export type ReturnDocument =
  | 'balanceSheet' | 'incomeStatement' | 'simplifiedBalanceSheet' | 'simplifiedIncomeStatement'
  | 'fixedAssets' | 'depreciation' | 'provisions' | 'maturities'
  | 'holdersOfTenPercent' | 'subsidiariesAndHoldings' | 'valueAdded' | 'detailedInformation'
  | 'taxResult' | 'deficitsAndNonDeductibleProvisions' | 'miscellaneous' | 'capitalGains'
  | 'revaluationDifferences' | 'provisionsStatement' | 'nonDeductibleProvisions' | 'deficits'

const DOCUMENTS: Record<Ann3_38.Document['tag'], ReturnDocument> = {
  Bilan: 'balanceSheet',
  CompteDeResultat: 'incomeStatement',
  BilanSimplifie: 'simplifiedBalanceSheet',
  CompteDeResultatSimplifie: 'simplifiedIncomeStatement',
  TableauDesImmobilisations: 'fixedAssets',
  TableauDesAmortissements: 'depreciation',
  TableauDesProvisions: 'provisions',
  EtatDesEcheancesDesCreancesEtDesDettes: 'maturities',
  ListeDesDetenteursDAuMoinsDixPourCent: 'holdersOfTenPercent',
  ListeDesFilialesEtParticipations: 'subsidiariesAndHoldings',
  TableauDeLaValeurAjoutee: 'valueAdded',
  InformationDetaillee: 'detailedInformation',
  TableauDeDeterminationDuResultatFiscal: 'taxResult',
  EtatDesDeficitsEtDesProvisionsNonDeductibles: 'deficitsAndNonDeductibleProvisions',
  EtatDesRenseignementsDivers: 'miscellaneous',
  TableauDesPlusValuesEtMoinsValues: 'capitalGains',
  TableauDesEcartsDeReevaluation: 'revaluationDifferences',
  ReleveDesProvisions: 'provisionsStatement',
  ReleveDesProvisionsNonDeductibles: 'nonDeductibleProvisions',
  EtatDesDeficits: 'deficits',
}

export interface ReturnAttachmentsInput {
  /** Closing day of the fiscal year. */
  asOf: string
  /** Régime réel normal (CGI art. 53 A, II) or simplifié (art. 302 septies A bis, III). */
  regime: ReturnRegime
  /** A legal person (III: the two lists of holders and subsidiaries). */
  legalPerson: boolean
  /** Subject to II of CGI art. 1586 octies (the value-added table of II 3°). */
  valueAddedDeclarant?: boolean
  /** A revaluation was made (« le cas échéant »). */
  revaluation?: boolean
}

/**
 * The documents to attach to the return of results, in the order of CGI
 * ann. III, art. 38, II (régime réel normal) or III (régime simplifié). The
 * DGFiP table carrying each one (2050 to 2059-G, 2033-A to 2033-G) is not in
 * the article.
 */
export function returnAttachments(input: ReturnAttachmentsInput): Dated<{ documents: ReturnDocument[] }> {
  const asOf = day(input.asOf)
  const { texte } = Ann3_38.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ann3_38.documentsJoints({
    dateAppreciationIn: asOf,
    regimeIn: input.regime === 'normal' ? Ann3_38.Regime.ReelNormal(null) : Ann3_38.Regime.ReelSimplifie(null),
    personneMoraleIn: input.legalPerson,
    valeurAjouteeADeclarerIn: input.valueAddedDeclarant ?? false,
    ecartsDeReevaluationIn: input.revaluation ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, ann. III, art. 38', 'LEGIARTI000026348040')],
    documents: r.documents.map((d) => DOCUMENTS[d.tag]),
  }
}

