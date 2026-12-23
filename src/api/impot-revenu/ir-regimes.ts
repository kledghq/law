/**
 * Tax regimes of small businesses (micro, régime simplifié), the personal-tax
 * rules that bear on a company and its managers (pay of majority managers, deductible CSG, contribution
 * on high incomes, capital gains of small businesses, optional
 * contributions, the differential contribution on high incomes, the
 * mileage scale) and declaration duties (fees return, paper filing,
 * payment with the VAT return).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { decimalOf, percentOf } from '../commun/decimals.js'
import * as Micro from '../../generated/Cgi_50_0.js'
import * as Pay from '../../generated/Cgi_62.js'
import * as Gain from '../../generated/Cgi_151_septies.js'
import * as Madelin from '../../generated/Cgi_154_bis.js'
import * as Csg from '../../generated/Cgi_154_quinquies.js'
import * as Cehr from '../../generated/Cgi_223_sexies.js'
import * as Cdhr from '../../generated/Cgi_224.js'
import * as Mileage from '../../generated/Cgian4_6_b.js'
import * as Fees from '../../generated/Cgi_240.js'
import * as Recall from '../../generated/Cgi_243_bis.js'
import * as Simplified from '../../generated/Cgi_302_septies_a_bis.js'
import * as VatPay from '../../generated/Cgi_1692.js'
import * as VatPayCibs from '../../generated/Cibs_l171_2.js'
import * as Fine from '../../generated/Cgi_1736.js'
import * as Transmission from '../../generated/Cgi_238_quindecies.js'
import * as RealEstateGain from '../../generated/Cgi_151_septies_b.js'
import * as Paper from '../../generated/Cgi_1738.js'
import * as Bnc93 from '../../generated/Cgi_93.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, string>

/** A Catala decimal as a number (a rate such as 0.71). */
const ratio = (d: R.Decimal): number => Number(d.num) / Number(d.den)
/** A Catala decimal as basis points (71 % is 7 100), exact for the rates of these articles. */
const basisPoints = (d: R.Decimal): number => Number((d.num * 10_000n) / d.den)

function whole(n: number, name: string): R.Integer {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}

// Micro-BIC regime (CGI art. 50-0)

const MICRO_IDS: Versions<Micro.Texte> = {
  Cgi500_2018_01_01: 'LEGIARTI000036426875',
  Cgi500_2020_07_25: 'LEGIARTI000042159220',
  Cgi500_2022_01_01: 'LEGIARTI000044978433',
  Cgi500_2023_06_03: 'LEGIARTI000047622490',
  Cgi500_2023_12_31: 'LEGIARTI000048844097',
  Cgi500_2024_11_21: 'LEGIARTI000050623641',
  Cgi500_2025_02_16: 'LEGIARTI000051219252',
  Cgi500_2026_07_01: 'LEGIARTI000054373853',
}

function microVersion(asOf: string, part: string): { version: string; sources: LawSource[] } | null {
  const { texte } = Micro.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [art(`CGI, art. 50-0, ${part}`, MICRO_IDS[texte.tag])] }
}

/** Turnover excluding tax of a calendar year, by category of CGI art. 50-0, 1, already adjusted to a full year. */
export interface MicroTurnover {
  /** 1°: sales of goods, food and drink, accommodation. */
  salesCents: number
  /** 1° bis (from the version of 2023-12-31): furnished tourist lettings the version puts there; counted with `otherCents` before. */
  touristLettingsCents?: number
  /** 2°: other businesses. */
  otherCents: number
}

function turnover(t: MicroTurnover, name: string): Micro.ChiffresAffaires {
  return {
    ventes: money(t.salesCents, `${name}.salesCents`),
    meublesDeTourisme: money(t.touristLettingsCents ?? 0, `${name}.touristLettingsCents`),
    autres: money(t.otherCents, `${name}.otherCents`),
  }
}

export interface MicroCeilings {
  salesCeilingCents: number
  otherCeilingCents: number
  /** Null before the version of 2023-12-31, which created the 1° bis. */
  touristLettingsCeilingCents: number | null
  salesAllowanceBp: number
  otherAllowanceBp: number
  touristLettingsAllowanceBp: number | null
  minimumAllowanceCents: number
}

/**
 * Micro-BIC ceilings and allowances. The triennial ceilings apply from 1 January of 2020, 2023 and 2026 but LEGI
 * carries them from the codification decree (25 July 2020, 3 June 2023, 1 July 2026): pass 31 December of the year.
 */
export function microCeilings(input: { asOf: string }): Dated<MicroCeilings> {
  const v = microVersion(input.asOf, '1')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Micro.plafondsMicro({ dateAppreciationIn: day(input.asOf) })
  const tourist = r.categorieMeublesDeTourisme
  return {
    applicable: true,
    asOf: input.asOf,
    ...v,
    salesCeilingCents: cents(r.plafondVentes),
    otherCeilingCents: cents(r.plafondAutres),
    touristLettingsCeilingCents: tourist ? cents(r.plafondMeublesDeTourisme) : null,
    salesAllowanceBp: basisPoints(r.tauxAbattementVentes),
    otherAllowanceBp: basisPoints(r.tauxAbattementAutres),
    touristLettingsAllowanceBp: tourist ? basisPoints(r.tauxAbattementMeublesDeTourisme) : null,
    minimumAllowanceCents: cents(r.abattementMinimal),
  }
}

export interface MicroRegime {
  previousYearWithinLimits: boolean
  yearBeforeWithinLimits: boolean
  /** The ceilings are met the previous calendar year or the year before it. */
  applies: boolean
}

/** Whether the turnover allows the micro-BIC regime: whole turnover within the 1° ceiling, 1° bis and 2° turnovers within theirs, the previous year or the one before. Pass 31 December of the year as `asOf`. */
export function microRegime(input: { asOf: string; previousYear: MicroTurnover; yearBefore: MicroTurnover }): Dated<MicroRegime> {
  const v = microVersion(input.asOf, '1')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Micro.regimeMicro({ dateAppreciationIn: day(input.asOf), anneePrecedenteIn: turnover(input.previousYear, 'previousYear'), penultiemeAnneeIn: turnover(input.yearBefore, 'yearBefore') })
  return { applicable: true, asOf: input.asOf, ...v, previousYearWithinLimits: r.limitesRespecteesAnneePrecedente, yearBeforeWithinLimits: r.limitesRespecteesPenultiemeAnnee, applies: r.regimeApplicable }
}

export interface MicroProfit {
  salesAllowanceCents: number
  touristLettingsAllowanceCents: number
  otherAllowanceCents: number
  taxableProfitCents: number
}

/** Taxable profit under the micro-BIC regime: turnover less 71 %, 50 % or 30 %, each allowance of 305 € at least and no more than its turnover. */
export function microProfit(input: { asOf: string; turnover: MicroTurnover }): Dated<MicroProfit> {
  const v = microVersion(input.asOf, '1')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Micro.beneficeMicro({ dateAppreciationIn: day(input.asOf), chiffreAffairesIn: turnover(input.turnover, 'turnover') })
  return {
    applicable: true,
    asOf: input.asOf,
    ...v,
    salesAllowanceCents: cents(r.abattementVentes),
    touristLettingsAllowanceCents: cents(r.abattementMeublesDeTourisme),
    otherAllowanceCents: cents(r.abattementAutres),
    taxableProfitCents: cents(r.resultatImposable),
  }
}

export interface MicroExclusionInput {
  asOf: string
  /** Company whose results are taxed under the régime des sociétés de personnes of CGI art. 8. */
  partnership: boolean
  /** SARL whose sole associé is a natural person who manages it (EURL). */
  singleMemberSarlRunByItsOwner: boolean
  /** Legal person subject to impôt sur les sociétés. */
  subjectToCorporateTax: boolean
}

/** Whether a business is excluded from the micro regime by its form (CGI art. 50-0, 2, c and d). */
export function microExclusion(input: MicroExclusionInput): Dated<{ excluded: boolean }> {
  const v = microVersion(input.asOf, '2, c et d')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Micro.exclusionMicro({ dateAppreciationIn: day(input.asOf), societeDePersonnesIn: input.partnership, sarlAssocieUniqueDirigeantIn: input.singleMemberSarlRunByItsOwner, passibleImpotSurLesSocietesIn: input.subjectToCorporateTax })
  return { applicable: true, asOf: input.asOf, ...v, excluded: r.exclue }
}

// Pay of majority managers taxed as salaries (CGI art. 62)

export type ManagerKind = 'sarl_majority_manager' | 'sca_manager' | 'partnership_partner' | 'other'

export interface ManagerPayInput {
  asOf: string
  kind: ManagerKind
  /** SARL that opted for the régime des sociétés de personnes (CGI art. 239 bis AA, 239 bis AB). */
  sarlTaxedAsPartnership?: boolean
  /** Partnership that opted for impôt sur les sociétés. */
  partnershipUnderCorporateTax?: boolean
  /** Pay deductible from the profit subject to IS (CGI art. 211). */
  deductible: boolean
  payCents: number
  /** Contributions and premiums deductible under CGI art. 154 bis. */
  deductibleContributionsCents: number
}

/** Whether a pay falls under CGI art. 62, and the amount the salary rules then apply to: the pay less the contributions of art. 154 bis. */
export function managerPay(input: ManagerPayInput): Dated<{ underArticle62: boolean; amountBeforeSalaryRulesCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Pay.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const B = Pay.Beneficiaire
  const kind = { sarl_majority_manager: B.GerantMajoritaireSarl, sca_manager: B.GerantCommanditeParActions, partnership_partner: B.AssocieSocieteDePersonnes, other: B.AutreBeneficiaire }[input.kind]
  const r = Pay.remunerationArticle62({
    dateAppreciationIn: asOf,
    beneficiaireIn: kind(null),
    sarlAuRegimeDesSocietesDePersonnesIn: input.sarlTaxedAsPartnership ?? false,
    societeDePersonnesALImpotSurLesSocietesIn: input.partnershipUnderCorporateTax ?? false,
    admiseEnDeductionIn: input.deductible,
    remunerationIn: money(input.payCents, 'payCents'),
    cotisationsDeductiblesIn: money(input.deductibleContributionsCents, 'deductibleContributionsCents'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 62', 'LEGIARTI000019288260')], underArticle62: r.releveDeLArticle, amountBeforeSalaryRulesCents: cents(r.montantAvantReglesDesSalaires) }
}

// Capital gains of small businesses (CGI art. 151 septies, II)

const GAIN_IDS: Versions<Gain.Texte> = {
  Cgi151septies2018_02_09: 'LEGIARTI000036591469',
  Cgi151septies2023_12_31: 'LEGIARTI000048833550',
  Cgi151septies2025_02_16: 'LEGIARTI000051216302',
}

export type GainActivity = 'sales_or_accommodation' | 'other' | 'farming' | 'farming_transfer_to_young_farmer'

export interface SmallBusinessGainInput {
  /** Day of the disposal. */
  asOf: string
  activity: GainActivity
  /** Average yearly receipts excluding tax of CGI art. 151 septies, IV. */
  yearlyReceiptsCents: number
  /** Net gain of the disposal (a negative number for a loss). */
  netGainCents: number
  activityHeldFiveYears: boolean
  /** Expropriation or insurance payout: the five years are not required (V). */
  expropriationOrInsurance?: boolean
}

export interface SmallBusinessGain {
  fullExemptionCeilingCents: number
  noExemptionFloorCents: number
  /** 1 up to the first threshold, 0 from the second, in proportion between them. */
  exemptRate: number
  exemptCents: number
  taxableCents: number
}

/** Exemption of the professional capital gain of a business with one category of activity: full up to the receipts threshold, partial up to the second one. */
export function smallBusinessGainExemption(input: SmallBusinessGainInput): Dated<SmallBusinessGain> {
  const asOf = day(input.asOf)
  const { texte } = Gain.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const A = Gain.Activite
  const activity = { sales_or_accommodation: A.VenteOuLogement, other: A.AutreActivite, farming: A.Agricole, farming_transfer_to_young_farmer: A.AgricoleTransmiseAJeuneAgriculteur }[input.activity]
  const r = Gain.exonerationPlusValue({
    dateAppreciationIn: asOf,
    activiteIn: activity(null),
    recettesAnnuellesIn: money(input.yearlyReceiptsCents, 'yearlyReceiptsCents'),
    plusValueNetteIn: money(input.netGainCents, 'netGainCents'),
    activiteExerceeCinqAnsIn: input.activityHeldFiveYears,
    expropriationOuIndemniteDAssuranceIn: input.expropriationOrInsurance ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 151 septies, II', GAIN_IDS[texte.tag])],
    fullExemptionCeilingCents: cents(r.seuilExonerationTotale),
    noExemptionFloorCents: cents(r.seuilExonerationNulle),
    exemptRate: ratio(r.tauxExoneration),
    exemptCents: cents(r.montantExonere),
    taxableCents: cents(r.montantImposable),
  }
}

// Transmission of a business or a complete branch of activity (CGI art. 238 quindecies, I and II)

/** II, 2: who transmits. `corporate_tax_company`: a company at the IS, the conditions of d given as figures. */
export type TransmissionTransferor = 'income_tax_business' | 'non_profit' | 'local_authority' | 'corporate_tax_company' | 'other'

export interface BusinessTransmissionGainInput {
  /** Day of the transmission. */
  asOf: string
  /** Gain under art. 39 duodecies to 39 quindecies on the transmission of a sole proprietorship or a complete branch of activity, outside V (real estate), cents. */
  gainCents: number
  /** Price or market value of the elements transmitted, capital charges and indemnities stipulated for the transferor included, cents. */
  transmittedValueCents: number
  /** II, 1: activity carried on for at least five years. */
  activityHeldFiveYears: boolean
  transferor: TransmissionTransferor
  /** II, 2, d (corporate_tax_company): employees, turnover and balance sheet total of the exercice; default 0. */
  employees?: number
  turnoverCents?: number
  totalAssetsCents?: number
  /** II, 2, d, 2°: 25 % or more held by companies that are not small or medium; default false. */
  heldByLargeCompanies?: boolean
  /** II, 2, d, last paragraph: the de minimis regulations are met; default false. */
  deMinimisMet?: boolean
  /** II, 3: for a transfer for consideration, the transferor neither runs the transferee nor holds more than 50 % of it; default true. */
  transfereeConditionMet?: boolean
}

/**
 * Exemption of the gain on the transmission of a business or a complete
 * branch of activity (CGI art. 238 quindecies, I and II, wording from 16
 * February 2025): whole up to 500 000 € of transmitted value, (1 000 000 € −
 * value) / 500 000 € up to 1 000 000 €, none beyond; under the conditions of
 * II (five years of activity; transferor at the IR, non-profit, local
 * authority, or company at the IS with fewer than 250 employees and a
 * turnover under 50 M€ or a balance sheet under 43 M€, not held at 25 % by
 * large companies, de minimis met; no control of the transferee). III, IV and
 * VII are not written.
 */
export function businessTransmissionGainExemption(input: BusinessTransmissionGainInput): Dated<{ conditionsMet: boolean; exemptRate: number; exemptCents: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Transmission.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const C = Transmission.Cedant
  const transferor = { income_tax_business: C.EntrepriseImpotSurLeRevenu, non_profit: C.OrganismeSansButLucratif, local_authority: C.CollectiviteTerritoriale, corporate_tax_company: C.SocieteImpotSurLesSocietes, other: C.AutreCedant }[input.transferor]
  const r = Transmission.exonerationTransmission({
    dateAppreciationIn: asOf,
    plusValueIn: money(input.gainCents, 'gainCents'),
    valeurElementsTransmisIn: money(input.transmittedValueCents, 'transmittedValueCents'),
    activiteCinqAnsIn: input.activityHeldFiveYears,
    cedantIn: transferor(null),
    salariesIn: whole(input.employees ?? 0, 'employees'),
    chiffreAffairesIn: money(input.turnoverCents ?? 0, 'turnoverCents'),
    totalBilanIn: money(input.totalAssetsCents ?? 0, 'totalAssetsCents'),
    detenueParGrandesEntreprisesIn: input.heldByLargeCompanies ?? false,
    deMinimisRespecteIn: input.deMinimisMet ?? false,
    conditionCessionnaireRemplieIn: input.transfereeConditionMet ?? true,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 238 quindecies, I et II', 'LEGIARTI000051216496')],
    conditionsMet: r.conditionsRemplies,
    exemptRate: ratio(r.tauxExoneration),
    exemptCents: cents(r.montantExonere),
    taxableCents: cents(r.montantImposable),
  }
}

/**
 * Allowance on a long-term gain on real estate used for the business's own
 * operation, or on shares of companies whose assets are mainly such real
 * estate (CGI art. 151 septies B, I): 10 % per year of holding completed
 * beyond the fifth, up to 100 % (reading: fifteen years and more).
 */
export function businessRealEstateGainAllowance(input: { asOf: string; longTermGainCents: number; operatingRealEstate: boolean; yearsHeld: number }): Dated<{ allowanceRate: number; taxableCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = RealEstateGain.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = RealEstateGain.abattement({
    dateAppreciationIn: asOf,
    plusValueLongTermeIn: money(input.longTermGainCents, 'longTermGainCents'),
    bienImmobilierDExploitationIn: input.operatingRealEstate,
    anneesDetentionIn: whole(input.yearsHeld, 'yearsHeld'),
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 151 septies B, I', 'LEGIARTI000020549390')], allowanceRate: ratio(r.tauxAbattement), taxableCents: cents(r.montantImposable) }
}

// Optional contributions of the self-employed (CGI art. 154 bis, II)

const MADELIN_IDS: Versions<Madelin.Texte> = {
  Cgi154bis2018_12_31: 'LEGIARTI000037991259',
  Cgi154bis2019_10_01: 'LEGIARTI000038836681',
  Cgi154bis2023_03_11: 'LEGIARTI000047288764',
}

export interface OptionalContributionCapsInput {
  asOf: string
  /** Taxable profit (a negative number counts as zero). */
  taxableProfitCents: number
  /** Yearly plafond de la sécurité sociale (CSS art. L241-3). */
  socialSecurityCeilingCents: number
  /** Sums the company paid into retirement savings plans, exempt under CGI art. 81, 18°. */
  exemptCompanyPaymentsCents?: number
}

export interface OptionalContributionCaps {
  retirementCapCents: number
  providentCapCents: number
  jobLossCapCents: number
}

/** Deduction caps of optional retirement, provident and job-loss contributions (« Madelin », PER). */
export function optionalContributionCaps(input: OptionalContributionCapsInput): Dated<OptionalContributionCaps> {
  const asOf = day(input.asOf)
  const { texte } = Madelin.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Madelin.plafondsCotisations({
    dateAppreciationIn: asOf,
    beneficeImposableIn: money(input.taxableProfitCents, 'taxableProfitCents'),
    plafondSecuriteSocialeIn: money(input.socialSecurityCeilingCents, 'socialSecurityCeilingCents'),
    versementsEntrepriseExoneresIn: money(input.exemptCompanyPaymentsCents ?? 0, 'exemptCompanyPaymentsCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 154 bis, II', MADELIN_IDS[texte.tag])],
    retirementCapCents: cents(r.plafondRetraite),
    providentCapCents: cents(r.plafondPrevoyance),
    jobLossCapCents: cents(r.plafondPerteDEmploi),
  }
}

// Deductible CSG (CGI art. 154 quinquies)

const CSG_IDS: Versions<Csg.Texte> = {
  Cgi154quinquies2018_12_27: 'LEGIARTI000037995064',
  Cgi154quinquies2019_10_01: 'LEGIARTI000038836652',
  Cgi154quinquies2023_03_11: 'LEGIARTI000047288608',
  Cgi154quinquies2026_06_27: 'LEGIARTI000054336634',
}

/** Income the CSG was levied on; for replacement income of CSS art. L136-8, II, the rate levied. */
export type DeductibleCsgIncome = 'activity' | 'capital_on_scale' | 'replacement_3_8' | 'replacement_6_2' | 'replacement_6_6' | 'replacement_8_3'

/** CSG deductible from taxable income: 6,8 points (activity income; capital income taxed on the scale), 3,8, 4,2 or 5,9 points for replacement income at a reduced rate. */
export function deductibleCsg(input: { asOf: string; income: DeductibleCsgIncome; baseCents: number }): Dated<{ deductibleBp: number; deductibleCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Csg.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const I = Csg.RevenuSoumisACsg
  const income = {
    activity: I.Activite,
    capital_on_scale: I.PatrimoineAuBareme,
    replacement_3_8: I.RemplacementAuTauxDe3_8,
    replacement_6_2: I.RemplacementAuTauxDe6_2,
    replacement_6_6: I.RemplacementAuTauxDe6_6,
    replacement_8_3: I.RemplacementAuTauxDe8_3,
  }[input.income]
  const r = Csg.csgDeductibleParRevenu({ dateAppreciationIn: asOf, revenuIn: income(null), assietteIn: money(input.baseCents, 'baseCents') })
  const part = input.income === 'capital_on_scale' ? 'II' : 'I'
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art(`CGI, art. 154 quinquies, ${part}`, CSG_IDS[texte.tag])], deductibleBp: basisPoints(r.pointsDeductibles), deductibleCents: cents(r.montantDeductible) }
}

// Contribution exceptionnelle sur les hauts revenus (CGI art. 223 sexies)

export interface HighIncomeContributionInput {
  asOf: string
  /** Revenu fiscal de référence of the household for the year. */
  referenceIncomeCents: number
  jointTaxation: boolean
  /** Revenus fiscaux de référence of the two previous years, for the smoothing of II; without them no smoothing. */
  previousYearIncomeCents?: number
  yearBeforeIncomeCents?: number
  /** Liable to income tax the two previous years for more than half of the income (II, 1, third paragraph). */
  liableBothPreviousYears?: boolean
}

export interface HighIncomeContribution {
  smoothingApplies: boolean
  withoutSmoothingCents: number
  /** To the cent; the rounding to the euro of CGI art. 1657 is left to the caller. */
  contributionCents: number
}

/** Contribution on high incomes: 3 % from 250 000 € to 500 000 € and 4 % above (doubled thresholds for joint taxation), with the smoothing of an exceptional income. */
export function highIncomeContribution(input: HighIncomeContributionInput): Dated<HighIncomeContribution> {
  const asOf = day(input.asOf)
  const { texte } = Cehr.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const history = input.previousYearIncomeCents !== undefined && input.yearBeforeIncomeCents !== undefined
  const r = Cehr.contributionHautsRevenus({
    dateAppreciationIn: asOf,
    revenuFiscalDeReferenceIn: money(input.referenceIncomeCents, 'referenceIncomeCents'),
    impositionCommuneIn: input.jointTaxation,
    revenuAnneePrecedenteIn: money(input.previousYearIncomeCents ?? 0, 'previousYearIncomeCents'),
    revenuPenultiemeAnneeIn: money(input.yearBeforeIncomeCents ?? 0, 'yearBeforeIncomeCents'),
    passibleDeuxAnneesPrecedentesIn: history && (input.liableBothPreviousYears ?? false),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 223 sexies', 'LEGIARTI000036427364')],
    smoothingApplies: r.lissageApplicable,
    withoutSmoothingCents: cents(r.contributionSansLissage),
    contributionCents: cents(r.contribution),
  }
}

export interface HighIncomeContributionScale {
  /** Thresholds of the 3 % and 4 % rates for a single person and for joint taxation. */
  single: { firstCents: number; secondCents: number }
  joint: { firstCents: number; secondCents: number }
  firstRatePercent: number
  secondRatePercent: number
}

/** The scale of the contribution on high incomes (CGI art. 223 sexies, I, 1) on `asOf`. */
export function highIncomeContributionScale(input: { asOf: string }): Dated<HighIncomeContributionScale> {
  const asOf = day(input.asOf)
  const { texte } = Cehr.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cehr.contributionHautsRevenus({ dateAppreciationIn: asOf, revenuFiscalDeReferenceIn: 0n, impositionCommuneIn: false, revenuAnneePrecedenteIn: 0n, revenuPenultiemeAnneeIn: 0n, passibleDeuxAnneesPrecedentesIn: false })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 223 sexies', 'LEGIARTI000036427364')],
    single: { firstCents: cents(r.premierSeuilPersonneSeule), secondCents: cents(r.secondSeuilPersonneSeule) },
    joint: { firstCents: cents(r.premierSeuilImpositionCommune), secondCents: cents(r.secondSeuilImpositionCommune) },
    firstRatePercent: percentOf(r.premierTaux),
    secondRatePercent: percentOf(r.secondTaux),
  }
}

// Contribution différentielle sur les hauts revenus (CGI art. 224)

const CDHR_IDS: Versions<Cdhr.Texte> = {
  Cgi224_2025_02_16: 'LEGIARTI000051200465',
  Cgi224_2026_02_21: 'LEGIARTI000053561826',
}

export interface HighIncomeDifferentialInput {
  /** Year of the income (the 2025 text for the income of 2025, the 2026 text from the income of 2026). */
  incomeYear: number
  /** Revenu fiscal de référence (CGI art. 1417, IV, 1°), without the quotient rules of art. 163-0 A. */
  referenceIncomeCents: number
  /** Sum of the items of art. 224, II, 1° to 7° (allowances, exempt profits, 10 % patent income...), taken off the reference income. */
  excludedCents: number
  jointTaxation: boolean
  /** Dependants within arts. 196 to 196 B: 1 500 € each. */
  dependants: number
  /** Net income tax of the household, after reductions and credits. */
  incomeTaxCents: number
  /** IV, A, 2°: advantage of the reductions and credits listed there, within the tax due, added back. */
  addedBackCents: number
  /** IV, A, last paragraph: separate taxes at 10 % (arts. 219 and 93 quater) and, from 2026, the tax on the gains of art. 150-0 B ter, taken off. */
  takenOffCents: number
  /** Prélèvements libératoires of art. 1417, IV, 1°, c. */
  withholdingCents: number
}

export interface HighIncomeDifferential {
  /** Reference income of II: referenceIncomeCents less excludedCents. */
  incomeCents: number
  /** Income above 250 000 € (500 000 € joint). */
  liable: boolean
  /** III, 1°: 20 % of the income. */
  twentyPercentCents: number
  /** V: décote, up to 330 000 € (660 000 € joint). */
  decoteCents: number
  /** Contribution of art. 223 sexies without its smoothing, less (from 2026) its share on the excluded items, pro rata. */
  highIncomeContributionCents: number
  /** Income tax of IV, A: incomeTaxCents + addedBackCents - takenOffCents. */
  incomeTaxKeptCents: number
  /** III, 2°: taxes kept plus 1 500 € per dependant and 12 500 € for joint taxation. */
  taxesCents: number
  /** To the cent; the rounding to the euro of art. 1657 is left to the caller. */
  contributionCents: number
}

/** Contribution différentielle sur les hauts revenus (CDHR, CGI art. 224, from the income of 2025): 20 % of the reference income, less the décote, less the income tax, the contribution of art. 223 sexies and the prélèvements libératoires, plus 1 500 € per dependant and 12 500 € for a couple; never below 0. Assumes no exceptional income (II, ninth paragraph): with one, the caller adjusts. The end of the contribution (deficit under 3 % of GDP) is not expressed. */
export function highIncomeDifferentialContribution(input: HighIncomeDifferentialInput): Dated<HighIncomeDifferential> {
  if (!Number.isSafeInteger(input.incomeYear)) throw new RangeError(`incomeYear must be a year, got ${input.incomeYear}`)
  const asOf = `${input.incomeYear}-12-31`
  const { texte } = Cdhr.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cdhr.contributionDifferentielle({
    dateAppreciationIn: day(asOf),
    revenuFiscalDeReferenceIn: money(input.referenceIncomeCents, 'referenceIncomeCents'),
    elementsExclusIn: money(input.excludedCents, 'excludedCents'),
    impositionCommuneIn: input.jointTaxation,
    personnesAChargeIn: whole(input.dependants, 'dependants'),
    impotSurLeRevenuIn: money(input.incomeTaxCents, 'incomeTaxCents'),
    avantagesReintegresIn: money(input.addedBackCents, 'addedBackCents'),
    impositionsRetrancheesIn: money(input.takenOffCents, 'takenOffCents'),
    prelevementsLiberatoiresIn: money(input.withholdingCents, 'withholdingCents'),
  })
  return {
    applicable: true, asOf, version: texte.tag,
    sources: [art('CGI, art. 224', CDHR_IDS[texte.tag]), art('CGI, art. 223 sexies', 'LEGIARTI000036427364')],
    incomeCents: cents(r.revenuDeReference), liable: r.passible, twentyPercentCents: cents(r.montantVingtPourCent), decoteCents: cents(r.decote),
    highIncomeContributionCents: cents(r.contributionHautsRevenusRetenue), incomeTaxKeptCents: cents(r.impotRetenu), taxesCents: cents(r.impositionsMajorees), contributionCents: cents(r.contribution),
  }
}

export interface HighIncomeDifferentialRules {
  /** Reference income above which the contribution is due (I): single person and joint taxation. */
  thresholdSingleCents: number
  thresholdJointCents: number
  /** Rate of III, 1° (20). */
  ratePercent: number
  /** V: décote up to these incomes, at this share of the difference (82,5). */
  decoteUpToSingleCents: number
  decoteUpToJointCents: number
  decoteRatePercent: number
  /** III, 2°: added per dependant (1 500 €) and for joint taxation (12 500 €). */
  perDependantCents: number
  jointTaxationCents: number
}

/** The figures of the contribution différentielle sur les hauts revenus (CGI art. 224) for the income of `incomeYear`. */
export function highIncomeDifferentialRules(input: { incomeYear: number }): Dated<HighIncomeDifferentialRules> {
  if (!Number.isSafeInteger(input.incomeYear)) throw new RangeError(`incomeYear must be a year, got ${input.incomeYear}`)
  const asOf = `${input.incomeYear}-12-31`
  const { texte } = Cdhr.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cdhr.contributionDifferentielle({
    dateAppreciationIn: day(asOf), revenuFiscalDeReferenceIn: 100n, elementsExclusIn: 0n, impositionCommuneIn: false, personnesAChargeIn: 0n,
    impotSurLeRevenuIn: 0n, avantagesReintegresIn: 0n, impositionsRetrancheesIn: 0n, prelevementsLiberatoiresIn: 0n,
  })
  return {
    applicable: true, asOf, version: texte.tag,
    sources: [art('CGI, art. 224', CDHR_IDS[texte.tag])],
    thresholdSingleCents: cents(r.seuilPersonneSeule), thresholdJointCents: cents(r.seuilImpositionCommune),
    ratePercent: percentOf(r.taux),
    decoteUpToSingleCents: cents(r.seuilDecotePersonneSeule), decoteUpToJointCents: cents(r.seuilDecoteImpositionCommune), decoteRatePercent: percentOf(r.tauxDecote),
    perDependantCents: cents(r.majorationParPersonneACharge), jointTaxationCents: cents(r.majorationImpositionCommune),
  }
}

// Mileage scale (CGI art. 83, 3°; annexe IV, art. 6 B)

const MILEAGE_IDS: Versions<Mileage.Texte> = {
  Cgian46b2013_04_10: 'LEGIARTI000027287493',
  Cgian46b2014_05_22: 'LEGIARTI000028965351',
  Cgian46b2015_03_01: 'LEGIARTI000030306199',
  Cgian46b2019_03_17: 'LEGIARTI000038245025',
  Cgian46b2020_03_01: 'LEGIARTI000041672800',
  Cgian46b2021_02_20: 'LEGIARTI000043158349',
  Cgian46b2022_02_14: 'LEGIARTI000045163590',
  Cgian46b2023_04_08: 'LEGIARTI000047417683',
}

export type MileageVehicle = 'car' | 'motorcycle' | 'moped'

export interface MileageAllowanceInput {
  /** Year of the trips (the year of the income). */
  year: number
  vehicle: MileageVehicle
  /** Fiscal power (CV) of a car or motorcycle; ignored for a moped. */
  fiscalPower: number
  /** Distance of the year with this vehicle, in km (may have decimals). */
  distanceKm: number
  electric: boolean
}

export interface MileageAllowance {
  /**
   * Heading of the row of the scale, as the table names the power column: "3 CV et moins" to "7 CV et plus" for a
   * car, "1 ou 2 CV", "3, 4 ou 5 CV", "plus de 5 CV" for a motorcycle; null for a moped (one row, no heading).
   */
  powerLabel: string | null
  /** Band of the distance: 1 (up to 5 000 km for a car), 2, 3. */
  band: number
  /** Formula of the band: distance x rate + fixed. */
  rate: number
  fixedCents: number
  /** Amount of the scale, to the cent. */
  scaleCents: number
  /** 20 % for an electric vehicle (II, from the scale of the income of 2020), to the cent. */
  electricIncreaseCents: number
  amountCents: number
}

/** Headings of the rows of the scale of CGI annexe IV, art. 6 B (the same in every wording held). */
const POWER_LABELS: Record<Mileage.Puissance['tag'], string | null> = {
  TroisCVEtMoins: '3 CV et moins',
  QuatreCV: '4 CV',
  CinqCV: '5 CV',
  SixCV: '6 CV',
  SeptCVEtPlus: '7 CV et plus',
  UnOuDeuxCV: '1 ou 2 CV',
  TroisQuatreOuCinqCV: '3, 4 ou 5 CV',
  PlusDeCinqCV: 'plus de 5 CV',
  ToutesPuissances: null,
}

/** The mileage allowance (barème kilométrique) of a year's distance: the scale of CGI annexe IV, art. 6 B, set by the yearly arrêté, plus 20 % for an electric vehicle. The scale of the income of a year is the one in force on 31 December of the next year (each arrêté applies from the income of the year before its publication); held from the income of 2012. A trip within the year is the difference of the scale before and after it. */
export function mileageAllowance(input: MileageAllowanceInput): Dated<MileageAllowance> {
  if (!Number.isSafeInteger(input.year) || input.year < 1 || input.year > 9998) throw new RangeError(`year must be a calendar year, got ${input.year}`)
  if (!Number.isFinite(input.distanceKm) || input.distanceKm < 0) throw new RangeError(`distanceKm must be a distance at least 0, got ${input.distanceKm}`)
  const asOf = `${String(input.year + 1).padStart(4, '0')}-12-31`
  const { texte } = Mileage.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const category = { car: Mileage.Categorie.Automobile, motorcycle: Mileage.Categorie.Motocyclette, moped: Mileage.Categorie.Cyclomoteur }[input.vehicle](null)
  const r = Mileage.fraisKilometriques({
    dateAppreciationIn: day(asOf),
    categorieIn: category,
    puissanceIn: whole(input.vehicle === 'moped' ? 0 : input.fiscalPower, 'fiscalPower'),
    distanceIn: R.Decimal.of(String(input.distanceKm)),
    electriqueIn: input.electric,
  })
  const band = Number(r.tranche)
  const rate = band === 1 ? r.ligne.premier : band === 2 ? r.ligne.second : r.ligne.troisieme
  return {
    applicable: true, asOf, version: texte.tag, sources: [art('CGI, annexe IV, art. 6 B', MILEAGE_IDS[texte.tag])],
    powerLabel: POWER_LABELS[r.puissanceDeLaLigne.tag],
    band, rate: ratio(rate), fixedCents: band === 2 ? cents(r.ligne.fixe) : 0,
    scaleCents: cents(r.montantBareme), electricIncreaseCents: cents(r.majoration), amountCents: cents(r.montant),
  }
}

export interface MileageScaleRow {
  /** Fiscal power covered: `fromCv` to `toCv` included (null: and above; both null for mopeds). */
  fromCv: number | null
  toCv: number | null
  /** Band 1: distance x firstRate; band 2: distance x secondRate + fixedCents; band 3: distance x thirdRate. */
  firstRate: number
  secondRate: number
  fixedCents: number
  thirdRate: number
}

export interface MileageScaleTable {
  /** Distances (km) up to which bands 1 and 2 apply, for each category. */
  limitsKm: Record<MileageVehicle, { first: number; second: number }>
  rows: Record<MileageVehicle, MileageScaleRow[]>
  /** II: increase for an electric vehicle (20), 0 when the scale has none. */
  electricIncreasePercent: number
}

/** The whole mileage scale for the income of `year` (CGI annexe IV, art. 6 B), read as mileageAllowance reads it (version in force on 31 December of the next year). */
export function mileageScale(input: { year: number }): Dated<MileageScaleTable> {
  if (!Number.isSafeInteger(input.year) || input.year < 1 || input.year > 9998) throw new RangeError(`year must be a calendar year, got ${input.year}`)
  const asOf = `${String(input.year + 1).padStart(4, '0')}-12-31`
  const { texte } = Mileage.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Mileage.fraisKilometriques({ dateAppreciationIn: day(asOf), categorieIn: Mileage.Categorie.Automobile(null), puissanceIn: 3n, distanceIn: R.Decimal.of('0'), electriqueIn: false })
  const b = r.bareme
  const row = (l: Mileage.Ligne, fromCv: number | null, toCv: number | null): MileageScaleRow => ({ fromCv, toCv, firstRate: ratio(l.premier), secondRate: ratio(l.second), fixedCents: cents(l.fixe), thirdRate: ratio(l.troisieme) })
  return {
    applicable: true, asOf, version: texte.tag, sources: [art('CGI, annexe IV, art. 6 B', MILEAGE_IDS[texte.tag])],
    limitsKm: {
      car: { first: decimalOf(r.premierSeuilAutomobile), second: decimalOf(r.secondSeuilAutomobile) },
      motorcycle: { first: decimalOf(r.premierSeuilMotocyclette), second: decimalOf(r.secondSeuilMotocyclette) },
      moped: { first: decimalOf(b.seuilCyclo1), second: decimalOf(b.seuilCyclo2) },
    },
    rows: {
      car: [row(b.auto3, null, 3), row(b.auto4, 4, 4), row(b.auto5, 5, 5), row(b.auto6, 6, 6), row(b.auto7, 7, null)],
      motorcycle: [row(b.moto2, 1, 2), row(b.moto5, 3, 5), row(b.motoPlus, 6, null)],
      moped: [row(b.cyclo, null, null)],
    },
    electricIncreasePercent: percentOf(r.tauxMajorationElectrique),
  }
}

// Fees return, DAS2 (CGI art. 240, 1736 and 1738)

/** Filing day of the return of fees, commissions and the like paid in `paymentYear`: 31 January of the next year, or with the results return (its due day is an input). The article sets no amount threshold per beneficiary. */
export function feesReturnDue(input: { asOf: string; paymentYear: number; resultsReturnDue: string }): Dated<{ due: string; dueWithResultsReturn: string }> {
  const asOf = day(input.asOf)
  const { texte } = Fees.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fees.declarationHonoraires({ dateAppreciationIn: asOf, millesimeIn: count(input.paymentYear, 'paymentYear'), dateLimiteDeclarationDeResultatsIn: day(input.resultsReturnDue) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 240, 1', 'LEGIARTI000030751913')], due: iso(r.dateLimiteDeDroitCommun), dueWithResultsReturn: iso(r.dateLimiteParDerogation) }
}

/**
 * Whether the sums paid in a year to one beneficiary go on the fees return
 * (DAS2). CGI art. 240 sets no threshold (and CGI ann. III art. 41 duovicies,
 * sometimes cited, was repealed in 2004 and dealt with land gains): the
 * threshold is doctrine, BOI-BIC-DECLA-30-70-20, § 140 (publication of
 * 12 February 2025), 2 400 € a year from the 2024 income, 1 200 € before;
 * it binds the administration (LPF L80 A), not the judge.
 */
export function feesReturnThreshold(input: { paymentYear: number; paidCents: number }): Dated<{ thresholdCents: number; toDeclare: boolean }> {
  const r = Fees.seuilDoctrinal({ anneeDeVersementIn: count(input.paymentYear, 'paymentYear'), sommesVerseesIn: money(input.paidCents, 'paidCents') })
  return {
    applicable: true, asOf: `${input.paymentYear}-12-31`, version: 'BOI-BIC-DECLA-30-70-20-20250212',
    sources: [{ label: 'BOI-BIC-DECLA-30-70-20, § 140 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/8661-PGP.html/identifiant=BOI-BIC-DECLA-30-70-20-20250212' }],
    thresholdCents: cents(r.seuil), toDeclare: r.aDeclarer,
  }
}

/** The natures of the sums of CGI art. 240, 1, in the order of the text. */
export type FeeNatureOfText = 'commissions' | 'brokerage' | 'rebates' | 'attendanceFees' | 'fees' | 'bonuses' | 'other'
/** What the return shows apart for each beneficiary (CGI art. 240, 1 bis). */
export type FeeSeparateAmount = 'allowances' | 'benefitsInKind'

const FEE_NATURES: Record<Fees.NatureDesSommes['tag'], { id: FeeNatureOfText; label: string }> = {
  Commissions: { id: 'commissions', label: 'Commissions' },
  Courtages: { id: 'brokerage', label: 'Courtages' },
  RistournesCommercialesOuAutres: { id: 'rebates', label: 'Ristournes commerciales ou autres' },
  Vacations: { id: 'attendanceFees', label: 'Vacations' },
  Honoraires: { id: 'fees', label: 'Honoraires occasionnels ou non' },
  Gratifications: { id: 'bonuses', label: 'Gratifications' },
  AutresRemunerations: { id: 'other', label: 'Autres rémunérations' },
}
const FEE_SEPARATE: Record<Fees.MontantDistinct['tag'], { id: FeeSeparateAmount; label: string }> = {
  IndemnitesOuRemboursementsPourFrais: { id: 'allowances', label: 'Indemnités ou remboursements pour frais' },
  AvantagesEnNature: { id: 'benefitsInKind', label: 'Valeur réelle des avantages en nature' },
}

/**
 * What the fees return (DAS2) declares for each beneficiary (CGI art. 240,
 * from 2016-02-01): the sums of 1 by nature, in the order of the text, and
 * apart the allowances or reimbursements of costs and the real value of
 * the benefits in kind (1 bis). The columns of the DGFiP form and file
 * (jetons de présence, droits d'auteur and d'inventeur...) are not in the
 * text; art. 241 concerns the bodies that collect and pay author or
 * inventor rights, not a company that pays them.
 */
export function feesReturnAmounts(input: { asOf: string }): Dated<{ natures: Array<{ id: FeeNatureOfText; label: string }>; separate: Array<{ id: FeeSeparateAmount; label: string }> }> {
  const asOf = day(input.asOf)
  const r = Fees.montantsDistincts({ dateAppreciationIn: asOf })
  const { texte } = Fees.texteApplicable({ dateAppreciationIn: asOf })
  if (!r.applicable || texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 240, 1 et 1 bis', 'LEGIARTI000030751913')],
    natures: r.naturesDesSommes.map((n) => FEE_NATURES[n.tag]),
    separate: r.montantsDistincts.map((n) => FEE_SEPARATE[n.tag]),
  }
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

export interface UndeclaredSumsFineInput {
  asOf: string
  undeclaredCents: number
  /** First breach of the current calendar year and the three before. */
  firstBreach: boolean
  /** Omission made good, unprompted or at the first request, before the end of the year the return was due. */
  madeGoodWithinYear: boolean
  /** Regularisation of the second paragraph of I, 1 accepted. */
  regularisationAccepted?: boolean
  /** The omission is distributed income wrongly declared as not eligible to the 40 % allowance (I, 2: fine capped at 750 € per return). Default false. */
  wronglyDeclaredIneligible?: boolean
}

/** Fine for sums not declared under CGI art. 240 (and 242 ter, 242 ter B; the DAS2 and the IFU): 50 %, waived for a first breach made good within the year; capped at 750 € per return when distributed income was wrongly declared as not eligible to the 40 % allowance (I, 2). */
export function undeclaredSumsFine(input: UndeclaredSumsFineInput): Dated<{ rateBp: number; waived: boolean; fineCents: number; capCents: number | null }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fine.amendeSommesNonDeclarees({
    dateAppreciationIn: asOf,
    sommesNonDeclareesIn: money(input.undeclaredCents, 'undeclaredCents'),
    premiereInfractionIn: input.firstBreach,
    omissionRepareeDansLAnneeIn: input.madeGoodWithinYear,
    regularisationAdmiseIn: input.regularisationAccepted ?? false,
  })
  const sources = [art('CGI, art. 1736, I, 1', FINE_IDS[texte.tag])]
  if (!input.wronglyDeclaredIneligible) return { applicable: true, asOf: input.asOf, version: texte.tag, sources, rateBp: basisPoints(r.taux), waived: r.amendeEcartee, fineCents: cents(r.amende), capCents: null }
  const c = Fine.plafondAbattement({ dateAppreciationIn: asOf, amendeDu1In: r.amende, declaresATortNonEligiblesIn: true })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [...sources, art('CGI, art. 1736, I, 2', FINE_IDS[texte.tag])], rateBp: basisPoints(r.taux), waived: r.amendeEcartee, fineCents: cents(c.amende), capCents: cents(c.plafond) }
}

/** Annual fine of an organisation whose documents wrongly lead to not treating as interest the income of transfers, buybacks or redemptions of its units or shares (CGI art. 1736, I, 3: 25 000 €). */
export function interestQualificationFine(input: { asOf: string; erroneousInformation: boolean }): Dated<{ fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fine.amendeQualificationDesInterets({ dateAppreciationIn: asOf, informationsErroneesIn: input.erroneousInformation })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1736, I, 3', FINE_IDS[texte.tag])], fineCents: cents(r.amende) }
}

/** Fine for sums of CGI art. 242 ter B not individualised and for an insufficient return (CGI art. 1736, I, 4): 150 € per item omitted or wrong, 500 € at most per return; none for breaches made on the information supplied to the paying institution. */
export function individualisationFine(input: { asOf: string; items: number; onInformationSupplied?: boolean }): Dated<{ perItemCents: number; capCents: number; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fine.amendeIndividualisation({ dateAppreciationIn: asOf, informationsOmisesOuErroneesIn: whole(input.items, 'items'), surLaBaseDesInformationsFourniesIn: input.onInformationSupplied ?? false })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1736, I, 4', FINE_IDS[texte.tag])], perItemCents: cents(r.montantParInformation), capCents: cents(r.plafond), fineCents: cents(r.amende) }
}

/** Rate of the fine for sums not declared under CGI art. 240 (art. 1736, I, 1: 50 %). Applying it is undeclaredSumsFine. */
export function undeclaredSumsFineRate(input: { asOf: string }): Dated<{ ratePercent: number }> {
  const asOf = day(input.asOf)
  const { texte } = Fine.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Fine.parametresAmende({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1736, I, 1', FINE_IDS[texte.tag])], ratePercent: basisPoints(r.taux) / 100 }
}

const PAPER = 'LEGIARTI000037312444'

/** Fine per beneficiary of a return of sums paid to third parties (DAS2) filed otherwise than electronically (CGI art. 1738, 2: 15 €). Applying it is thirdPartyReturnPaperFine. */
export function thirdPartyReturnPaperFineRules(input: { asOf: string }): Dated<{ perBeneficiaryCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Paper.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Paper.parametresDeclarationDeTiers({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1738, 2', PAPER)], perBeneficiaryCents: cents(r.amendeParBeneficiaire) }
}

/** Fine for a return of sums paid to third parties (DAS2) not filed electronically: 15 € per beneficiary. */
export function thirdPartyReturnPaperFine(input: { asOf: string; beneficiaries: number }): Dated<{ perBeneficiaryCents: number; fineCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Paper.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Paper.amendeDeclarationDeTiers({ dateAppreciationIn: asOf, beneficiairesIn: whole(input.beneficiaries, 'beneficiaries') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1738, 2', PAPER)], perBeneficiaryCents: cents(r.amendeParBeneficiaire), fineCents: cents(r.amende) }
}

/** Surcharge for a return filed or a tax paid otherwise than by the required electronic means: 0,2 % of the duties, 60 € at least; without duties, 15 € per document, between 60 € and 150 €. */
export function electronicFilingSurcharge(input: { asOf: string; dutiesCents: number; documents: number }): Dated<{ surchargeCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Paper.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Paper.majorationTeleprocedure({ dateAppreciationIn: asOf, droitsIn: money(input.dutiesCents, 'dutiesCents'), documentsIn: whole(input.documents, 'documents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1738, 1', PAPER)], surchargeCents: cents(r.montant) }
}

// Dividends recalled in the allocation resolution (CGI art. 243 bis)

/** What the report and the allocation resolution recall: the dividends of the three previous exercices, split between income eligible to the 40 % allowance and the rest. */
export function priorDividendsRecall(input: { asOf: string; distributedCents: number; eligibleCents: number }): Dated<{ exercices: number; allowanceBp: number; notEligibleCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Recall.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Recall.rappelDividendes({ dateAppreciationIn: asOf, dividendesDistribuesIn: money(input.distributedCents, 'distributedCents'), revenusEligiblesIn: money(input.eligibleCents, 'eligibleCents') })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 243 bis', 'LEGIARTI000006304154')], exercices: Number(r.exercicesARappeler), allowanceBp: basisPoints(r.tauxAbattement), notEligibleCents: cents(r.revenusNonEligibles) }
}

// Régime simplifié d'imposition (CGI art. 302 septies A bis)

const SIMPLIFIED_IDS: Versions<Simplified.Texte> = {
  Cgi302septiesabis2017_05_05: 'LEGIARTI000034596849',
  Cgi302septiesabis2020_07_25: 'LEGIARTI000042159545',
  Cgi302septiesabis2022_01_01: 'LEGIARTI000044873358',
  Cgi302septiesabis2023_06_03: 'LEGIARTI000047623096',
  Cgi302septiesabis2024_09_01: 'LEGIARTI000051216776',
  Cgi302septiesabis2026_07_01: 'LEGIARTI000054374027',
  Cgi302septiesabis2027_01_01: 'LEGIARTI000051221167',
}

function simplifiedVersion(asOf: string, part: string): { version: string; sources: LawSource[] } | null {
  const { texte } = Simplified.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [art(`CGI, art. 302 septies A bis, ${part}`, SIMPLIFIED_IDS[texte.tag])] }
}

/** Turnover ceilings of the régime simplifié when the article sets them itself (from 2027-01-01: 840 000 € and 254 000 €); null before, when they come from CGI art. 302 septies A then CIBS art. L162-4. */
export function simplifiedRegimeCeilings(input: { asOf: string }): Dated<{ salesCeilingCents: number | null; otherCeilingCents: number | null }> {
  const v = simplifiedVersion(input.asOf, 'III')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Simplified.seuilsRegimeSimplifie({ dateAppreciationIn: day(input.asOf) })
  const set = r.seuilsFixesParLArticle
  return { applicable: true, asOf: input.asOf, ...v, salesCeilingCents: set ? cents(r.seuilVentes) : null, otherCeilingCents: set ? cents(r.seuilAutres) : null }
}

export interface SimplifiedRegimeInput {
  asOf: string
  /** Ceiling of III, b for the main activity (simplifiedRegimeCeilings from 2027, CIBS art. L162-4 before). */
  ceilingCents: number
  previousYearTurnoverCents: number
  yearBeforeTurnoverCents: number
  activityChanged?: boolean
}

/** Whether the régime simplifié is open: turnover of the previous year within the ceiling, or first year after the year the ceiling was passed (unless the activity changed). */
export function simplifiedRegime(input: SimplifiedRegimeInput): Dated<{ withinCeiling: boolean; keptAfterExcess: boolean; open: boolean }> {
  const v = simplifiedVersion(input.asOf, 'III, b et IV')
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Simplified.regimeSimplifie({
    dateAppreciationIn: day(input.asOf),
    seuilIn: money(input.ceilingCents, 'ceilingCents'),
    chiffreAffairesAnneePrecedenteIn: money(input.previousYearTurnoverCents, 'previousYearTurnoverCents'),
    chiffreAffairesPenultiemeAnneeIn: money(input.yearBeforeTurnoverCents, 'yearBeforeTurnoverCents'),
    changementDActiviteIn: input.activityChanged ?? false,
  })
  return { applicable: true, asOf: input.asOf, ...v, withinCeiling: r.seuilRespecte, keptAfterExcess: r.maintienApresDepassement, open: r.regimeOuvert }
}

export interface BalanceSheetWaiverInput {
  /** 31 December of the year (the triennial thresholds reach LEGI with the codification decree). */
  asOf: string
  activity: 'sales_or_accommodation' | 'other'
  /** Sole trader or company of CGI art. 239 quater A, under income tax and the régime simplifié. */
  soleTraderUnderIncomeTax: boolean
  previousYearTurnoverCents: number
}

/** No balance sheet required from a small sole trader under the régime simplifié (VI). */
export function balanceSheetWaiver(input: BalanceSheetWaiverInput): Dated<{ thresholdCents: number; waived: boolean }> {
  const v = simplifiedVersion(input.asOf, 'VI')
  if (!v) return { applicable: false, asOf: input.asOf }
  const A = Simplified.Activite
  const r = Simplified.dispenseDeBilan({
    dateAppreciationIn: day(input.asOf),
    activiteIn: (input.activity === 'other' ? A.AutreActivite : A.VenteOuLogement)(null),
    exploitantALImpotSurLeRevenuIn: input.soleTraderUnderIncomeTax,
    chiffreAffairesAnneePrecedenteIn: money(input.previousYearTurnoverCents, 'previousYearTurnoverCents'),
  })
  return { applicable: true, asOf: input.asOf, ...v, thresholdCents: cents(r.seuil), waived: r.dispense }
}

// VAT paid with the return (CGI art. 1692; CIBS art. L171-2 from 2027)

/** Day the VAT of a return is to be paid: the day the return is filed. `payOnFiling` is false for a customs declaration (CIBS, from 2027). */
export function vatPaymentDay(input: { asOf: string; filedOn: string; customsDeclaration?: boolean }): Dated<{ payOnFiling: boolean; payOn: string }> {
  const asOf = day(input.asOf)
  const filed = day(input.filedOn)
  const cibs = VatPayCibs.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (cibs.tag !== 'AucunTexte') {
    const r = VatPayCibs.paiementDesImpositions({ dateAppreciationIn: asOf, dateDepotDeclarationIn: filed, declarationEnDouaneIn: input.customsDeclaration ?? false })
    return { applicable: true, asOf: input.asOf, version: cibs.tag, sources: [art('CIBS, art. L171-2', 'LEGIARTI000053150402')], payOnFiling: r.paiementAuDepot, payOn: iso(r.datePaiement) }
  }
  const { texte } = VatPay.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = VatPay.paiementDesTaxes({ dateAppreciationIn: asOf, dateDepotDeclarationIn: filed })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1692', 'LEGIARTI000021957554')], payOnFiling: r.paiementAuDepot, payOn: iso(r.datePaiement) }
}

// Meals of the exploitant (CGI art. 93, 1; BOI-BNC-BASE-40-60-60, § 60 to 170)

const BOI_MEALS: Record<number, LawSource> = {
  2022: { label: 'BOI-BNC-BASE-40-60-60 du 09/02/2022, § 130 et 140 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/4628-PGP.html/identifiant=BOI-BNC-BASE-40-60-60-20220209' },
  2023: { label: 'BOI-BNC-BASE-40-60-60 du 25/01/2023, § 130 et 140 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/4628-PGP.html/identifiant=BOI-BNC-BASE-40-60-60-20230125' },
  2024: { label: 'BOI-BNC-BASE-40-60-60 du 17/01/2024, § 130 et 140 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/4628-PGP.html/identifiant=BOI-BNC-BASE-40-60-60-20240117' },
  2025: { label: 'BOI-BNC-BASE-40-60-60 du 19/02/2025, § 130 et 140 (doctrine; BIC: ACTU-2025-00025)', url: 'https://bofip.impots.gouv.fr/bofip/4628-PGP.html/identifiant=BOI-BNC-BASE-40-60-60-20250219' },
  2026: { label: 'BOI-BNC-BASE-40-60-60 du 18/02/2026, § 130 et 140 (doctrine; BIC: ACTU-2026-00008)', url: 'https://bofip.impots.gouv.fr/bofip/4628-PGP.html/identifiant=BOI-BNC-BASE-40-60-60-20260218' },
}
const IDS_93: Record<string, string> = {
  Cgi93_2022_01_01: 'LEGIARTI000044873759',
  Cgi93_2023_01_01: 'LEGIARTI000046872511',
  Cgi93_2025_02_16: 'LEGIARTI000051213215',
  Cgi93_2026_01_01: 'LEGIARTI000053559885',
  Cgi93_2027_01_01: 'LEGIARTI000054567490',
}

export interface ExploitantMeal {
  /** Value of a meal taken at home, TTC (§ 130). */
  homeMealCents: number
  /** Limit beyond which the expense is excessive, TTC (§ 140). */
  limitCents: number
  /** Deductible part: the amount paid, capped at the limit, less the home meal value. */
  deductibleCents: number
  /** Personal part (§ 160): the rest of the amount paid. */
  personalCents: number
}

/**
 * Meal taken alone by the exploitant (BIC or BNC) where his activity is
 * carried on, when the distance keeps him from eating at home (CGI 93, 1;
 * doctrine BOI-BNC-BASE-40-60-60, § 60 to 170, extended to the BIC): only the
 * extra cost is deductible. Values of the calendar year of the meal, from
 * 2022 to 2026; for a year without a published value, { applicable: false }.
 * The distance condition and the exceptional circumstances (§ 150) are left
 * to the caller. Amounts TTC.
 */
export function exploitantMeal(input: { asOf: string; paidCents: number }): Dated<ExploitantMeal> {
  const asOf = day(input.asOf)
  const r = Bnc93.repasDeLExploitant({ dateAppreciationIn: asOf, montantPayeIn: money(input.paidCents, 'paidCents') })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const { texte } = Bnc93.texteApplicable({ dateAppreciationIn: asOf })
  const year = Number(input.asOf.slice(0, 4))
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 93, 1', IDS_93[texte.tag] ?? 'LEGIARTI000053559885'), BOI_MEALS[year]],
    homeMealCents: cents(r.valeurDuRepasAuDomicile),
    limitCents: cents(r.limiteDeDepenseExcessive),
    deductibleCents: cents(r.partDeductible),
    personalCents: cents(r.partPersonnelle),
  }
}
