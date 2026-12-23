/** Impôt sur les sociétés. */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import * as Is from '../../generated/Cgi_219.js'
import * as Cegt from '../../generated/Loi_2025_127_48.js'
import * as Def from '../../generated/Cgi_209.js'
import * as Csb from '../../generated/Cgi_235_ter_zc.js'
import * as Cb from '../../generated/Cgi_220_quinquies.js'
import * as PreGroup from '../../generated/Cgi_223_i.js'
import * as Ac from '../../generated/Cgian3_359.js'
import * as Ac1668 from '../../generated/Cgi_1668.js'
import * as Cal from '../../generated/Cgian3_360_bis.js'
import * as Crl from '../../generated/Cgi_234_nonies.js'
import * as CrlInstalment from '../../generated/Cgi_234_duodecies.js'
import * as CrlRate from '../../generated/Cgi_234_quindecies.js'
import * as Sumptuary from '../../generated/Cgi_223_quater.js'
import * as Decl from '../../generated/Cgi_223.js'
import * as Patronage from '../../generated/Cgi_220_e.js'

// Impôt sur les sociétés (CGI art. 219, I)

/** Whole calendar months when the exercice runs from a 1st to a month end, else days. */
export type ExerciceLength = { months: number } | { days: number }

export interface CorporateTaxInput {
  /** Closing day of the exercice. */
  asOf: string
  taxableProfitCents: number
  /** Chiffre d'affaires of the exercice (sum of the group for a parent company). */
  turnoverCents: number
  length: ExerciceLength
  capitalFullyPaidUp: boolean
  /** Held continuously for 75 % at least by natural persons (directly or through a company meeting the same conditions). */
  heldByNaturalPersons75: boolean
}

export interface CorporateTax {
  /** Taxable profit rounded to the euro (0 for a loss). */
  roundedProfitCents: number
  turnoverTwelveMonthsCents: number
  reducedRateApplies: boolean
  reducedRateCeilingCents: number
  reducedBaseCents: number
  normalBaseCents: number
  reducedTaxCents: number
  normalTaxCents: number
  taxCents: number
}

const ROUNDING = art('CGI, art. 1657, 1', 'LEGIARTI000051219510')
const IS_SOURCES: Record<Exclude<Is.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgi219_2023: [art('CGI, art. 219, I (version 2023-2026)', 'LEGIARTI000046868562'), ROUNDING],
  Cgi219_2026: [art('CGI, art. 219, I', 'LEGIARTI000053542939'), ROUNDING],
}

function lengthOf(length: ExerciceLength): Is.DureeExercice {
  return 'months' in length
    ? Is.DureeExercice.MoisEntiers(count(length.months, 'length.months'))
    : Is.DureeExercice.Jours(count(length.days, 'length.days'))
}

const CEGE_IDS: Record<Exclude<Cegt.Texte['tag'], 'AucunTexte'>, string> = {
  Loi202512748_2025_02_16: 'LEGIARTI000051173173',
  Loi202512748_2026_02_21: 'LEGIARTI000053542882',
}

/**
 * The chiffre d'affaires réalisé en France of an exercice, « ramené le cas
 * échéant à douze mois », as the contribution exceptionnelle sur les
 * bénéfices des grandes entreprises reads it (loi n° 2025-127 du 14 février
 * 2025, art. 48, II, second alinéa): by twelfths for whole months, else by
 * days over 365 (the reading of CGI art. 219), rounded to the cent. `asOf`:
 * the closing day of that exercice. The result feeds
 * form2065ExceptionalContribution (turnoverCents, previousTurnoverCents).
 * No rule before 16 February 2025.
 */
export function exceptionalContributionTurnover(input: { asOf: string; turnoverCents: number; length: ExerciceLength }): Dated<{ turnoverCents: number }> {
  const d = day(input.asOf)
  const { texte } = Cegt.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const length = 'months' in input.length ? Cegt.DureeExercice.MoisEntiers(count(input.length.months, 'length.months')) : Cegt.DureeExercice.Jours(count(input.length.days, 'length.days'))
  const r = Cegt.chiffreDAffaires({ dateAppreciationIn: d, chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'), dureeExerciceIn: length })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('Loi n° 2025-127 du 14 février 2025, art. 48, II', CEGE_IDS[texte.tag])], turnoverCents: cents(r.chiffreAffairesDouzeMois) }
}

/** IS at 15 % (up to 42 500 € per twelve months, eligible SMEs) and 25 %, each rounded to the euro. */
export function corporateTax(input: CorporateTaxInput): Dated<CorporateTax> {
  const asOf = day(input.asOf)
  const { texte } = Is.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const length = lengthOf(input.length)
  const r = Is.impotSurLesSocietes({
    dateAppreciationIn: asOf,
    beneficeImposableIn: money(input.taxableProfitCents, 'taxableProfitCents'),
    chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'),
    dureeExerciceIn: length,
    capitalEntierementLibereIn: input.capitalFullyPaidUp,
    detentionPersonnesPhysiquesIn: input.heldByNaturalPersons75,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: IS_SOURCES[texte.tag],
    roundedProfitCents: cents(r.beneficeArrondi),
    turnoverTwelveMonthsCents: cents(r.chiffreAffairesDouzeMois),
    reducedRateApplies: r.tauxReduitApplicable,
    reducedRateCeilingCents: cents(r.plafondTauxReduit),
    reducedBaseCents: cents(r.baseTauxReduit),
    normalBaseCents: cents(r.baseTauxNormal),
    reducedTaxCents: cents(r.impotTauxReduit),
    normalTaxCents: cents(r.impotTauxNormal),
    taxCents: cents(r.impot),
  }
}

// Deficits carried forward (CGI art. 209, I)


export interface DeficitCarryForwardInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Tax result of the exercice before deficits, negative for a loss. */
  taxResultCents: number
  /** Deficits carried forward at the opening of the exercice. */
  openingDeficitsCents: number
  /** Debt waivers granted in a conciliation agreement (C. com. L611-8) or an insolvency procedure: they raise the 1 000 000 € limit. */
  procedureWaiversCents?: number
  /** Debt waivers of CGI art. 39, 1, 9° (version 2021 to 2023 only). */
  article39WaiversCents?: number
}

export interface DeficitCarryForward {
  limitCents: number
  /** Most deficits the profit may absorb: the limit plus 50 % of the profit above it. */
  capCents: number
  imputedCents: number
  taxableProfitCents: number
  /** Deficit of the exercice itself (0 for a profit). */
  createdCents: number
  closingDeficitsCents: number
}

const DEFICIT_SOURCES: Record<Exclude<Def.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgi209_2013_01_01: [art('CGI, art. 209, I (version 2013)', 'LEGIARTI000026947313')],
  Cgi209_2014_01_01: [art('CGI, art. 209, I (version 2014)', 'LEGIARTI000028434777')],
  Cgi209_2014_12_30: [art('CGI, art. 209, I (version 2014-2016)', 'LEGIARTI000030059670')],
  Cgi209_2017_01_01: [art('CGI, art. 209, I (version 2017)', 'LEGIARTI000033805641')],
  Cgi209_2018_01_01: [art('CGI, art. 209, I (version 2018)', 'LEGIARTI000036429568')],
  Cgi209_2019_01_01: [art('CGI, art. 209, I (version 2019)', 'LEGIARTI000037987647')],
  Cgi209_2020_01_01: [art('CGI, art. 209, I (version du 1er janvier 2020)', 'LEGIARTI000041468094')],
  Cgi209_2020_04_26: [art('CGI, art. 209, I (version du 26 avril 2020)', 'LEGIARTI000041822733')],
  Cgi209_2020_12_31: [art('CGI, art. 209, I (version 2020-2023)', 'LEGIARTI000042909650')],
  Cgi209_2023_12_31: [art('CGI, art. 209, I', 'LEGIARTI000048847486')],
}

/**
 * First IS period of a company created from 1984 that draws up no balance
 * sheet in its first calendar year (CGI art. 209, I, second paragraph): it
 * ends at the closing of the first exercice, at the latest on 31 December of
 * the year after creation; a later closing is taxed in two periods (the
 * second one, the rest of the exercice, is a reading). Read on the closing.
 */
export function firstCorporateTaxPeriod(input: { created: string; firstClosing: string; balanceSheetInFirstYear?: boolean }): Dated<{ ruleApplies: boolean; firstPeriodEnd: string; twoPeriods: boolean }> {
  const asOf = day(input.firstClosing)
  const { texte } = Def.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.firstClosing }
  const r = Def.premierePeriode({ dateAppreciationIn: asOf, dateCreationIn: day(input.created), bilanDressePremiereAnneeIn: input.balanceSheetInFirstYear ?? false })
  return { applicable: true, asOf: input.firstClosing, version: texte.tag, sources: DEFICIT_SOURCES[texte.tag], ruleApplies: r.regleApplicable, firstPeriodEnd: iso(r.finPremierePeriode), twoPeriods: r.deuxPeriodes }
}

/** Deficits deducted from the profit of an exercice and carried to the next (CGI art. 209, I). */
export function deficitCarryForward(input: DeficitCarryForwardInput): Dated<DeficitCarryForward> {
  const asOf = day(input.asOf)
  const { texte } = Def.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Def.imputationDeficits({
    dateAppreciationIn: asOf,
    resultatFiscalIn: money(input.taxResultCents, 'taxResultCents'),
    deficitsAnterieursIn: money(input.openingDeficitsCents, 'openingDeficitsCents'),
    abandonsProcedureIn: money(input.procedureWaiversCents ?? 0, 'procedureWaiversCents'),
    abandonsArticle39In: money(input.article39WaiversCents ?? 0, 'article39WaiversCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: DEFICIT_SOURCES[texte.tag],
    limitCents: cents(r.limite),
    capCents: cents(r.plafond),
    imputedCents: cents(r.deficitImpute),
    taxableProfitCents: cents(r.beneficeImposable),
    createdCents: cents(r.deficitDeLExercice),
    closingDeficitsCents: cents(r.deficitsReportables),
  }
}

// Contribution sociale sur l'IS (CGI art. 235 ter ZC)

export interface SocialContributionInput {
  /** Closing day of the exercice. */
  asOf: string
  /** IS at the rates of art. 219, I and IV (of the group for a parent company). */
  corporateTaxCents: number
  /** Chiffre d'affaires of the exercice (sum of the group for a parent company). */
  turnoverCents: number
  length: ExerciceLength
  capitalFullyPaidUp: boolean
  heldByNaturalPersons75: boolean
}

export interface SocialContribution {
  turnoverTwelveMonthsCents: number
  exempt: boolean
  /** 763 000 € per twelve months. */
  allowanceCents: number
  baseCents: number
  /** 3,3 % of the base, rounded to the euro. */
  contributionCents: number
}

const CSB_SOURCES: Record<Exclude<Csb.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgi235terzc2015_08_08: [art('CGI, art. 235 ter ZC', 'LEGIARTI000031011715'), ROUNDING],
}

/** Contribution sociale of 3,3 % on the IS above 763 000 € per twelve months, unless exempt. */
export function socialContribution(input: SocialContributionInput): Dated<SocialContribution> {
  const asOf = day(input.asOf)
  const { texte } = Csb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Csb.contributionSociale({
    dateAppreciationIn: asOf,
    impotSurLesSocietesIn: money(input.corporateTaxCents, 'corporateTaxCents'),
    chiffreAffairesIn: money(input.turnoverCents, 'turnoverCents'),
    dureeExerciceIn: lengthOf(input.length),
    capitalEntierementLibereIn: input.capitalFullyPaidUp,
    detentionPersonnesPhysiquesIn: input.heldByNaturalPersons75,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CSB_SOURCES[texte.tag],
    turnoverTwelveMonthsCents: cents(r.chiffreAffairesDouzeMois),
    exempt: r.exoneree,
    allowanceCents: cents(r.abattement),
    baseCents: cents(r.base),
    contributionCents: cents(r.contribution),
  }
}

// Carry-back of a deficit (CGI art. 220 quinquies)

export interface CarryBackInput {
  /** Closing day of the exercice of the deficit. */
  asOf: string
  /** Deficit of the exercice, as a positive amount. */
  deficitCents: number
  /** Amount the option is exercised on; defaults to the whole deficit. */
  optionCents?: number
  /** Profit declared for the previous exercice. */
  previousProfitCents: number
  /** Part of that profit distributed. */
  distributedCents?: number
  /**
   * Part exempt, taxed at the rate of art. 219, I, f, or that gave right to the credit of art. 220 quater and
   * 220 quater A: taken off whole.
   */
  excludedCents?: number
  /**
   * Profit whose tax was paid with tax credits (or reductions, from the version of 2022-01-01), distributed or not:
   * taken off only in proportion of the undistributed taxed profit, as form 2039-SD (line 7) and BOI-IS-DEF-20-10
   * § 180 do, so the distributed part is not taken off twice.
   */
  creditPaidProfitCents?: number
  /** Exercice of a sale or total cessation, merger or similar operation, or liquidation judgment (II). */
  optionExcluded?: boolean
}

export interface CarryBack {
  /** Undistributed part of the profit whose tax was paid with credits: creditPaidProfitCents x (taxed profit - distributed) / taxed profit. */
  creditPaidProfitExcludedCents: number
  /** Least of the declared profit, 1 000 000 € and the undistributed, non-excluded profit. */
  limitCents: number
  carriedBackCents: number
  /** Rest of the deficit, carried forward (art. 209). */
  carriedForwardCents: number
}

const CARRY_BACK_SOURCES: Record<Exclude<Cb.Texte['tag'], 'AucunTexte'>, LawSource[]> = {
  Cgi220quinquies2013_06_07: [art('CGI, art. 220 quinquies (version 2013-2014)', 'LEGIARTI000027518068')],
  Cgi220quinquies2014_05_30: [art('CGI, art. 220 quinquies (version 2014-2017)', 'LEGIARTI000029041994')],
  Cgi220quinquies2017_12_30: [art('CGI, art. 220 quinquies (version 2018)', 'LEGIARTI000036364039')],
  Cgi220quinquies2018_12_31: [art('CGI, art. 220 quinquies (version 2019-2020)', 'LEGIARTI000037991326')],
  Cgi220quinquies2021_01_01: [art('CGI, art. 220 quinquies (version 2021)', 'LEGIARTI000042908656')],
  Cgi220quinquies2022_01_01: [art('CGI, art. 220 quinquies (version 2022)', 'LEGIARTI000044988676')],
  Cgi220quinquies2023_01_01: [art('CGI, art. 220 quinquies (version 2023-2024)', 'LEGIARTI000046860020')],
  Cgi220quinquies2024_07_01: [art('CGI, art. 220 quinquies (version 2024-2025)', 'LEGIARTI000048846455')],
  Cgi220quinquies2025_06_19: [art('CGI, art. 220 quinquies (version 2025)', 'LEGIARTI000051765044')],
  Cgi220quinquies2026_01_01: [art('CGI, art. 220 quinquies (version janvier-février 2026)', 'LEGIARTI000053544452')],
  Cgi220quinquies2026_02_21: [art('CGI, art. 220 quinquies', 'LEGIARTI000053560738')],
}

/** Part of a deficit carried back to the previous exercice's profit (CGI art. 220 quinquies, I and II). */
export function carryBack(input: CarryBackInput): Dated<CarryBack> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cb.reportEnArriere({
    dateAppreciationIn: asOf,
    deficitIn: money(input.deficitCents, 'deficitCents'),
    montantOptionIn: money(input.optionCents ?? input.deficitCents, 'optionCents'),
    beneficePrecedentIn: money(input.previousProfitCents, 'previousProfitCents'),
    beneficeDistribueIn: money(input.distributedCents ?? 0, 'distributedCents'),
    beneficeExcluIn: money(input.excludedCents ?? 0, 'excludedCents'),
    beneficeImpotPayeParCreditsIn: money(input.creditPaidProfitCents ?? 0, 'creditPaidProfitCents'),
    optionExclueIn: input.optionExcluded ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CARRY_BACK_SOURCES[texte.tag],
    creditPaidProfitExcludedCents: cents(r.beneficeCreditsExclu),
    limitCents: cents(r.limite),
    carriedBackCents: cents(r.deficitReporteEnArriere),
    carriedForwardCents: cents(r.deficitReportableEnAvant),
  }
}

// Deficits of a group member from before it joined (CGI art. 223 I, 1, a and 4)

export interface PreGroupDeficitsInput {
  /** Closing day of the exercice. */
  asOf: string
  /** The member's own tax result before deficits, negative for a loss. */
  memberResultCents: number
  /** 4: profits and gains taken off its profit (debt waivers and subsidies deductible by the group company granting them, transfers of art. 223 F, free revaluation, gains of art. 210 A). */
  profitsTakenOffCents?: number
  /** 4: losses on transfers of art. 223 F added back. */
  lossesAddedCents?: number
  /** Deficits of exercices before it joined the group, carried forward at the opening. */
  preGroupDeficitsCents: number
  /** Debt waivers of a conciliation agreement or an insolvency procedure (art. 209, I, third paragraph). */
  procedureWaiversCents?: number
}

/**
 * Deficits a member of a tax group suffered before it joined: imputed on
 * its own profit only (as 4 adjusts it), within the limit of art. 209, I,
 * third paragraph (CGI art. 223 I, 1, a and 4). Since 2020-12-31.
 */
export function preGroupDeficits(input: PreGroupDeficitsInput): Dated<{ retainedProfitCents: number; imputedCents: number; remainingCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = PreGroup.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const d = Def.texteApplicable({ dateAppreciationIn: asOf }).texte
  if (d.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = PreGroup.deficitsAnterieurs({
    dateAppreciationIn: asOf,
    resultatDeLaSocieteIn: money(input.memberResultCents, 'memberResultCents'),
    profitsRetranchesIn: money(input.profitsTakenOffCents ?? 0, 'profitsTakenOffCents'),
    pertesAjouteesIn: money(input.lossesAddedCents ?? 0, 'lossesAddedCents'),
    deficitsAnterieursALEntreeIn: money(input.preGroupDeficitsCents, 'preGroupDeficitsCents'),
    abandonsProcedureIn: money(input.procedureWaiversCents ?? 0, 'procedureWaiversCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 223 I, 1, a et 4', 'LEGIARTI000042909624'), ...DEFICIT_SOURCES[d.tag]],
    retainedProfitCents: cents(r.beneficeRetenu),
    imputedCents: cents(r.deficitImpute),
    remainingCents: cents(r.deficitsRestants),
  }
}

// Amount of the claim born of the carry-back (CGI art. 220 quinquies, I, fourth paragraph)

export interface CarryBackClaimInput {
  /** Closing day of the loss-making exercice, for which the option is exercised. */
  asOf: string
  /** Closing day of the previous exercice, whose IS is recomputed. */
  previousClosing: string
  /** Profit of the previous exercice taxed at the rates of CGI 219, I. */
  previousTaxedProfitCents: number
  /** Deficit carried back (carryBack().carriedBackCents). */
  carriedBackCents: number
  /** Chiffre d'affaires of the previous exercice. */
  previousTurnoverCents: number
  previousLength: ExerciceLength
  capitalFullyPaidUp: boolean
  heldByNaturalPersons75: boolean
}

export interface CarryBackClaim {
  /** IS of the previous exercice at the rates of CGI 219, I (reduced SME rate included). */
  taxPaidCents: number
  /** The same IS on the profit less the deficit carried back. */
  taxRecomputedCents: number
  /** The excess of IS: the claim. */
  claimCents: number
}

/**
 * The claim born of the carry-back: "l'excédent d'impôt sur les sociétés
 * résultant de l'application du premier alinéa", the IS of the previous
 * exercice at the rates of CGI 219, I as in force at its closing, less the
 * IS at the same rates once the deficit is deducted. No rule when the
 * previous exercice closed before 2023-01-01 (CGI 219 is held from its
 * 2023 version).
 */
export function carryBackClaim(input: CarryBackClaimInput): Dated<CarryBackClaim> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const previous = day(input.previousClosing)
  const is = Is.texteApplicable({ dateAppreciationIn: previous }).texte
  const r = Cb.montantDeLaCreance({
    dateAppreciationIn: asOf,
    dateCloturePrecedentIn: previous,
    beneficeImposePrecedentIn: money(input.previousTaxedProfitCents, 'previousTaxedProfitCents'),
    deficitReporteEnArriereIn: money(input.carriedBackCents, 'carriedBackCents'),
    chiffreAffairesPrecedentIn: money(input.previousTurnoverCents, 'previousTurnoverCents'),
    dureeExercicePrecedentIn: lengthOf(input.previousLength),
    capitalEntierementLibereIn: input.capitalFullyPaidUp,
    detentionPersonnesPhysiquesIn: input.heldByNaturalPersons75,
  })
  if (!r.applicable || is.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [...CARRY_BACK_SOURCES[texte.tag], ...IS_SOURCES[is.tag]],
    taxPaidCents: cents(r.impotPaye),
    taxRecomputedCents: cents(r.impotRecalcule),
    claimCents: cents(r.creance),
  }
}

// Claim born of the carry-back: use against the IS and refund (CGI art. 220 quinquies, I, fifth and sixth paragraphs)

export interface CarryBackClaimUseInput {
  /** Closing day of the exercice for which the option was exercised. */
  asOf: string
  /** Claim not yet used nor refunded. */
  availableCents: number
  /** Closing day of the exercice whose IS is paid. */
  exerciceClosing: string
  /** IS due for that exercice. */
  taxDueCents: number
}

export interface CarryBackClaimUse {
  /** First and last closing days of the exercices whose IS the claim may pay: the five calendar years after the option's. */
  firstClosing: string
  lastClosing: string
  usable: boolean
  usedCents: number
  remainingCents: number
}

/** Part of the claim that pays the IS of an exercice closed in the five years after the year of the option (I, fifth paragraph). */
export function carryBackClaimUse(input: CarryBackClaimUseInput): Dated<CarryBackClaimUse> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cb.utilisationDeLaCreance({
    dateAppreciationIn: asOf,
    creanceDisponibleIn: money(input.availableCents, 'availableCents'),
    dateClotureExerciceIn: day(input.exerciceClosing),
    impotDuIn: money(input.taxDueCents, 'taxDueCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CARRY_BACK_SOURCES[texte.tag],
    firstClosing: iso(r.premiereCloture),
    lastClosing: iso(r.derniereCloture),
    usable: r.utilisable,
    usedCents: cents(r.creanceUtilisee),
    remainingCents: cents(r.creanceRestante),
  }
}

export interface CarryBackClaimRefundInput {
  /** Closing day of the exercice for which the option was exercised. */
  asOf: string
  claimCents: number
  /** Part of the claim used to pay the IS of the exercices closed in the five years. */
  usedCents: number
  /** Day the refund is asked or looked at. */
  requestOn: string
  /** A safeguard, reorganisation or liquidation procedure (or conciliation, from the version of 2021-01-01) is open (sixth paragraph). */
  procedureOpen?: boolean
  /** The open procedure is a conciliation. */
  conciliation?: boolean
}

export interface CarryBackClaimRefund {
  /** End of the five years following the year of the closing (31 December): the claim is refunded after this day. */
  term: string
  unusedCents: number
  refundableAtTerm: boolean
  /** Early refund open by a procedure; the legal interest deducted (sixth paragraph) is not computed. */
  earlyRefundPossible: boolean
  /** Unused part refundable on requestOn (before the interest of an early refund). */
  refundableCents: number
}

/** Refund of the unused claim after five years, or early on a collective procedure (I, fifth and sixth paragraphs). */
export function carryBackClaimRefund(input: CarryBackClaimRefundInput): Dated<CarryBackClaimRefund> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cb.remboursementDeLaCreance({
    dateAppreciationIn: asOf,
    creanceIn: money(input.claimCents, 'claimCents'),
    creanceUtiliseeIn: money(input.usedCents, 'usedCents'),
    dateDemandeIn: day(input.requestOn),
    procedureOuverteIn: input.procedureOpen ?? false,
    procedureDeConciliationIn: input.conciliation ?? false,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CARRY_BACK_SOURCES[texte.tag],
    term: iso(r.dateTerme),
    unusedCents: cents(r.creanceNonUtilisee),
    refundableAtTerm: r.remboursableAuTerme,
    earlyRefundPossible: r.remboursementAnticipePossible,
    refundableCents: cents(r.montantRemboursable),
  }
}

export interface CarryBackEarlyRefundInterestInput {
  /** Closing day of the exercice for which the option was exercised. */
  asOf: string
  /** Claim left to use, refunded early. */
  claimCents: number
  /** Day the early refund is asked. */
  requestOn: string
  /**
   * Annual legal interest rate applicable in the month after the request, in percent (6.67 for 6,67 %), to four
   * decimals at most: it is set each half-year by arrêté and is not held here.
   */
  legalInterestPercent: number
}

export interface CarryBackEarlyRefundInterest {
  /** First day of the month after the request: the interest runs from it. */
  from: string
  /** 31 December of the fifth year after the closing: the end of the five years. */
  to: string
  /** Whole months from `from` to `to`; 0 when the request comes after the term. */
  months: number
  /** Legal interest on the claim, one twelfth of the annual rate a month, rounded to the cent. */
  interestCents: number
  /** Claim less the interest: the amount refunded. */
  refundCents: number
}

/**
 * Interest taken off the early refund of the carry-back claim (CGI art. 220
 * quinquies, I, sixth paragraph, in the wordings that allow it): the legal
 * interest on the claim left to use, from the first day of the month after
 * the request to the end of the five years after the closing, counted in
 * whole months at a twelfth of the annual rate. Whether the early refund is
 * allowed is `carryBackClaimRefund`.
 */
export function carryBackEarlyRefundInterest(input: CarryBackEarlyRefundInterestInput): Dated<CarryBackEarlyRefundInterest> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const percent = input.legalInterestPercent
  const tenThousandths = Math.round(percent * 10_000)
  if (!Number.isFinite(percent) || percent < 0 || percent > 100 || Math.abs(tenThousandths - percent * 10_000) > 1e-6) {
    throw new RangeError(`legalInterestPercent must be a percentage from 0 to 100 with four decimals at most, got ${percent}`)
  }
  const r = Cb.interetDuRemboursementAnticipe({
    dateAppreciationIn: asOf,
    creanceRestantAImputerIn: money(input.claimCents, 'claimCents'),
    dateDemandeIn: day(input.requestOn),
    tauxDeLInteretLegalIn: new R.Decimal(BigInt(tenThousandths), 1_000_000n),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CARRY_BACK_SOURCES[texte.tag],
    from: iso(r.debut),
    to: iso(r.dateTerme),
    months: Number(r.nombreDeMois),
    interestCents: cents(r.interet),
    refundCents: cents(r.remboursement),
  }
}

// Acomptes of the IS (CGI art. 1668; CGI ann. III art. 359)

export interface CorporateTaxInstalmentInput {
  /** Due day of the acompte (15 March, June, September or December). */
  asOf: string
  /** Taxable profit of the reference exercice (not brought to twelve months). */
  referenceProfitCents: number
  length: ExerciceLength
  /** The reference exercice had the reduced rate of art. 219, I, b. */
  reducedRate: boolean
}

export interface CorporateTaxInstalment {
  profitTwelveMonthsCents: number
  /** IS of the reference profit brought to twelve months, at the rates of art. 219. */
  referenceTaxCents: number
  /** Reference IS of 3 000 € or less: no acompte. */
  exempt: boolean
  /** A quarter of the reference IS, rounded to the euro. */
  instalmentCents: number
}

const INSTALMENT_SOURCES: LawSource[] = [
  art('CGI, ann. III, art. 359', 'LEGIARTI000006299811'),
  art('CGI, art. 1668, 1', 'LEGIARTI000033836779'),
]

/** One acompte of the IS: a quarter of the IS of the reference profit brought to twelve months, none at 3 000 € or less. */
export function corporateTaxInstalment(input: CorporateTaxInstalmentInput): Dated<CorporateTaxInstalment> {
  const asOf = day(input.asOf)
  const rates = Is.texteApplicable({ dateAppreciationIn: asOf }).texte
  const { texte } = Ac.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte' || rates.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ac.acompte({
    dateAppreciationIn: asOf,
    beneficeReferenceIn: money(input.referenceProfitCents, 'referenceProfitCents'),
    dureeExerciceIn: lengthOf(input.length),
    tauxReduitIn: input.reducedRate,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [...INSTALMENT_SOURCES, ...IS_SOURCES[rates.tag]],
    profitTwelveMonthsCents: cents(r.beneficeDouzeMois),
    referenceTaxCents: cents(r.impotReference),
    exempt: r.dispense,
    instalmentCents: cents(r.acompte),
  }
}

export interface LastInstalmentInput {
  asOf: string
  /** Chiffre d'affaires of the last exercice closed, brought to twelve months (sum of the group for a parent). */
  turnoverTwelveMonthsCents: number
  /** IS estimated for the exercice. */
  estimatedTaxCents: number
  /** Acomptes already paid for the exercice. */
  paidCents: number
}

/** Least amount of the last acompte of a company with a turnover of 250 M€ or more (CGI art. 1668, 1, a and b): 95 % or 98 % of the estimated IS, less the acomptes paid. */
export function lastInstalmentMinimum(input: LastInstalmentInput): Dated<{ percent: 0 | 95 | 98; minimumCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ac1668.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ac1668.dernierAcompte({
    dateAppreciationIn: asOf,
    chiffreAffairesDouzeMoisIn: money(input.turnoverTwelveMonthsCents, 'turnoverTwelveMonthsCents'),
    impotEstimeIn: money(input.estimatedTaxCents, 'estimatedTaxCents'),
    acomptesVersesIn: money(input.paidCents, 'paidCents'),
  })
  const minimumCents = cents(r.montantMinimal)
  // The share of the estimated IS of art. 1668, 1, a and b, as the rule gives it (0 below 250 M€).
  const percent = Math.round(percentOf(r.fraction)) as 0 | 95 | 98
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1668, 1', 'LEGIARTI000033836779')], percent, minimumCents }
}

export interface InstalmentExemptionInput {
  asOf: string
  /** First exercice of activity or first period at the IS. */
  firstExercice?: boolean
  /** Organisme of art. 206, 1 bis (non-profit). */
  nonProfit?: boolean
  lastTurnoverCents?: number
  /** Taxed at the rate of art. 219 bis. */
  article219bis?: boolean
  /** The acomptes paid already reach the IS of the exercice (art. 1668, 4 bis). */
  paidCoverTax?: boolean
}

/** Whether a company need not pay acomptes (CGI art. 1668, 1 and 4 bis); the 3 000 € exemption is in corporateTaxInstalment. */
export function instalmentExemption(input: InstalmentExemptionInput): Dated<{ exempt: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Ac1668.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ac1668.dispenseAcomptes({
    dateAppreciationIn: asOf,
    premierExerciceIn: input.firstExercice ?? false,
    organismeSansButLucratifIn: input.nonProfit ?? false,
    chiffreAffairesDernierExerciceIn: money(input.lastTurnoverCents ?? 0, 'lastTurnoverCents'),
    tauxArticle219BisIn: input.article219bis ?? false,
    acomptesCouvrentLImpotIn: input.paidCoverTax ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 1668', 'LEGIARTI000033836779')], exempt: r.dispense }
}

export interface CorporateTaxInstalmentThresholds {
  /** Turnover of the last exercice, brought to twelve months, from which the last acompte has a minimum (1, a: 250 000 000 €). */
  lastInstalmentFromTurnoverCents: number
  /** Share of the estimated IS the last acompte must bring the acomptes to (1, a: 95). */
  lastInstalmentSharePercent: number
  /** Turnover above which the higher share applies (1, b: 1 000 000 000 €). */
  lastInstalmentHigherShareAboveTurnoverCents: number
  lastInstalmentHigherSharePercent: number
  /** Turnover of the last exercice under which a body of art. 206, 1 bis pays no acompte (1: 84 000 €). */
  nonProfitExemptBelowTurnoverCents: number
}

/** Turnover thresholds of the acomptes of IS (CGI art. 1668, 1: dispense of non-profit bodies, minimum of the last acompte of large companies) on `asOf`, as instalmentExemption and lastInstalmentMinimum apply them. */
export function corporateTaxInstalmentThresholds(input: { asOf: string }): Dated<CorporateTaxInstalmentThresholds> {
  const asOf = day(input.asOf)
  const { texte } = Ac1668.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const last = Ac1668.dernierAcompte({ dateAppreciationIn: asOf, chiffreAffairesDouzeMoisIn: 0n, impotEstimeIn: 0n, acomptesVersesIn: 0n })
  const exemption = Ac1668.dispenseAcomptes({ dateAppreciationIn: asOf, premierExerciceIn: false, organismeSansButLucratifIn: false, chiffreAffairesDernierExerciceIn: 0n, tauxArticle219BisIn: false, acomptesCouvrentLImpotIn: false })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 1668, 1', 'LEGIARTI000033836779')],
    lastInstalmentFromTurnoverCents: cents(last.seuilA),
    lastInstalmentSharePercent: percentOf(last.fractionA),
    lastInstalmentHigherShareAboveTurnoverCents: cents(last.seuilB),
    lastInstalmentHigherSharePercent: percentOf(last.fractionB),
    nonProfitExemptBelowTurnoverCents: cents(exemption.seuilOrganismes),
  }
}

// Return of the IS: due date (CGI art. 223, 1)

const CGI223_SOURCES: Record<Exclude<Decl.Texte['tag'], 'AucunTexte'>, LawSource> = {
  Cgi223_1983_12_30: art('CGI, art. 223, 1 (version 1983-1999)', 'LEGIARTI000006308741'),
  Cgi223_1999_03_31: art('CGI, art. 223, 1 (version 1999-2008)', 'LEGIARTI000006308742'),
  Cgi223_2009_01_01: art('CGI, art. 223, 1 (version 2009-2015)', 'LEGIARTI000020052274'),
  Cgi223_2015_06_20: art('CGI, art. 223, 1 (version 2015-2017)', 'LEGIARTI000030752113'),
  Cgi223_2017_04_08: art('CGI, art. 223, 1', 'LEGIARTI000034387974'),
}

/**
 * Day the declaration of results of an exercice is due, before the online
 * extension (CGI art. 223, 1), by the wording in force on the closing day:
 * from 2009, the second working day after 1 May for an exercice closed on 31
 * December, three months after the closing otherwise; from 30 December 1983
 * to 2008, three months after the closing whatever the closing day (31 March
 * for 31 December). Not applicable to a closing before 30 December 1983.
 */
export function corporateTaxReturnDue(closing: string): Dated<{
  dueDate: string
  /** « dans les trois mois de la clôture »: 3. */
  monthsAfterClosing: number
  /** For a closing on 31 December, the working day after 1 May the return is due by: 2 (« le deuxième jour ouvré suivant le 1er mai ») from 2009; 0 before (three months then too). */
  workingDayAfterMay1: number
}> {
  const asOf = day(closing)
  const { texte } = Decl.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: closing }
  const r = Decl.delaiDeclaration({ dateAppreciationIn: asOf })
  const p = Decl.parametresDelai({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: closing,
    version: texte.tag,
    sources: texte.tag === 'Cgi223_1983_12_30' || texte.tag === 'Cgi223_1999_03_31' ? [CGI223_SOURCES[texte.tag]] : [CGI223_SOURCES[texte.tag], art('C. trav., art. L3133-1', 'LEGIARTI000033020901')],
    dueDate: iso(r.dateLimite),
    monthsAfterClosing: Number(p.delaiMois),
    workingDayAfterMay1: p.regleDu1erMai ? Number(p.rangJourOuvre) : 0,
  }
}

/**
 * Figures of the due date of the declaration of results (CGI art. 223, 1),
 * by the wording in force on `asOf`: the months after the closing (three in
 * every wording) and, from 2009, for an exercice closed on 31 December, the
 * rank of the working day after 1 May (the second). Applying them to a
 * closing is corporateTaxReturnDue.
 */
export function corporateTaxReturnDueRules(input: { asOf: string }): Dated<{ monthsAfterClosing: number; decemberClosingWorkingDayAfterFirstMay: number | null }> {
  const asOf = day(input.asOf)
  const { texte } = Decl.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Decl.parametresDelai({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [CGI223_SOURCES[texte.tag]],
    monthsAfterClosing: Number(r.delaiMois),
    decemberClosingWorkingDayAfterFirstMay: r.regleDu1erMai ? Number(r.rangJourOuvre) : null,
  }
}

// Figures of the rules above, read from the Catala that applies them

export interface CorporateTaxRates {
  /** Normal rate of art. 219, I (25). */
  normalRatePercent: number
  /** Reduced rate of art. 219, I, b (15). */
  reducedRatePercent: number
  /** Profit taxed at the reduced rate per twelve months (42 500 €). */
  reducedRateCeilingCents: number
  /** Chiffre d'affaires per twelve months up to which the reduced rate applies (10 000 000 €). */
  reducedRateTurnoverCeilingCents: number
  /** Share of the capital natural persons must hold, directly or through a company meeting the same conditions, for the reduced rate (art. 219, I, b: 75). */
  reducedRateNaturalPersonsShareMinPercent: number
}

/** Rates of the IS, ceilings of the reduced rate and the share of the capital natural persons must hold for it (CGI art. 219, I and I, b) for an exercice closed on `asOf`. */
export function corporateTaxRates(input: { asOf: string }): Dated<CorporateTaxRates> {
  const asOf = day(input.asOf)
  const { texte } = Is.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Is.impotSurLesSocietes({
    dateAppreciationIn: asOf,
    beneficeImposableIn: 0n,
    chiffreAffairesIn: 0n,
    dureeExerciceIn: Is.DureeExercice.MoisEntiers(12n),
    capitalEntierementLibereIn: true,
    detentionPersonnesPhysiquesIn: true,
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: IS_SOURCES[texte.tag].slice(0, 1),
    normalRatePercent: percentOf(r.tauxNormal),
    reducedRatePercent: percentOf(r.tauxReduit),
    reducedRateCeilingCents: cents(r.plafondBeneficeDouzeMois),
    reducedRateTurnoverCeilingCents: cents(r.plafondChiffreAffaires),
    reducedRateNaturalPersonsShareMinPercent: percentOf(
      Is.detentionCapital({ dateAppreciationIn: asOf, capitalSouscritNonAppeleIn: 0n, capitalAppeleNonVerseIn: 0n, partPersonnesPhysiquesIn: share(0, 'naturalPersonsShare'), societesIn: [], partCapitalRisqueSansDependanceIn: share(0, 'ventureCapitalShare') }).partMinimalePersonnesPhysiques,
    ),
  }
}

export interface SocialContributionRates {
  /** Share of the IS (3,3). */
  ratePercent: number
  /** Allowance per twelve months (763 000 €). */
  allowanceCents: number
  /** Chiffre d'affaires per twelve months below which an eligible SME is exempt (7 630 000 €). */
  exemptionTurnoverCents: number
}

/** Rate, allowance and exemption threshold of the contribution sociale (CGI art. 235 ter ZC, I) for an exercice closed on `asOf`. */
export function socialContributionRates(input: { asOf: string }): Dated<SocialContributionRates> {
  const asOf = day(input.asOf)
  const { texte } = Csb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Csb.parametresContributionSociale({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: CSB_SOURCES[texte.tag].slice(0, 1),
    ratePercent: percentOf(r.taux),
    allowanceCents: cents(r.abattementDouzeMois),
    exemptionTurnoverCents: cents(r.seuilExoneration),
  }
}

export interface DeficitCarryForwardLimits {
  /** Fixed part of the limit (1 000 000 €), before the debt waivers that raise it. */
  fixedLimitCents: number
  /** Share of the profit above the limit that deficits may absorb (50). */
  shareAbovePercent: number
  /** Whether the debt waivers of an agreement or a collective procedure raise the fixed part (I, fourth paragraph). */
  procedureWaiversCount: boolean
  /** Whether the debt waivers of art. 39, 1, 9° raise the fixed part (I, fifth paragraph: versions of 2020-04-26 and 2020-12-31, closings from 2020-04-26 to 2023-12-30). */
  article39WaiversCount: boolean
}

/** The limit of the deficits carried forward (CGI art. 209, I, third paragraph) for an exercice closed on `asOf`. */
export function deficitCarryForwardLimits(input: { asOf: string }): Dated<DeficitCarryForwardLimits> {
  const asOf = day(input.asOf)
  const { texte } = Def.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Def.parametresImputationDeficits({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: DEFICIT_SOURCES[texte.tag],
    fixedLimitCents: cents(r.montantFixe),
    shareAbovePercent: percentOf(r.fractionExcedent),
    procedureWaiversCount: r.majorationAbandonsProcedure,
    article39WaiversCount: r.majorationAbandonsArticle39,
  }
}

/** The fixed cap of the carry-back (CGI art. 220 quinquies, I: 1 000 000 €) for a deficit of an exercice closed on `asOf`. */
export function carryBackCap(input: { asOf: string }): Dated<{ capCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Cb.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Cb.parametresReportEnArriere({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: CARRY_BACK_SOURCES[texte.tag], capCents: cents(r.montantMaximal) }
}

export interface CorporateTaxInstalmentRates {
  /** Share of the reference IS per acompte (25: a quarter). */
  sharePercent: number
  /** Reference IS up to which no acompte is due (3 000 €). */
  exemptUpToCents: number
}

/** Share of each acompte of the IS and the reference IS up to which none is due (CGI ann. III art. 359, 1 and 3), on `asOf`. */
export function corporateTaxInstalmentRates(input: { asOf: string }): Dated<CorporateTaxInstalmentRates> {
  const asOf = day(input.asOf)
  const { texte } = Ac.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ac.parametresAcompte({ dateAppreciationIn: asOf })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: INSTALMENT_SOURCES.slice(0, 1),
    sharePercent: percentOf(r.fractionDeLImpot),
    exemptUpToCents: cents(r.seuilDispense),
  }
}

// Calendar of the acomptes and of the solde (CGI art. 1668, 1 and 2; ann. III art. 359 and 360 bis)

const CALENDAR_SOURCES: LawSource[] = [
  art('CGI, ann. III, art. 360 bis', 'LEGIARTI000006299585'),
  { label: 'BOI-IS-DECLA-20-10, § 60 et 70', url: 'https://bofip.impots.gouv.fr/bofip/3558-PGP.html/identifiant=BOI-IS-DECLA-20-10-20200610' },
]

/**
 * Due days of the acomptes of an exercice (CGI ann. III art. 360 bis): the
 * first one follows the closing of the previous exercice (closing from 20
 * November to 19 February: 15 March; 20 February to 19 May: 15 June...),
 * the next ones every three months. The number of acomptes of an exercice
 * longer or shorter than twelve months is the number of quarterly due days
 * (15 March, June, September, December) within it (BOI-IS-DECLA-20-10, § 60,
 * doctrine). The exemptions are in instalmentExemption and
 * corporateTaxInstalment.
 */
export function corporateTaxInstalmentDates(input: { previousClosing: string; closing: string }): Dated<{ firstDue: string; count: number; dueDates: string[] }> {
  const p = day(input.previousClosing)
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1))
  const asOf = next.toISOString().slice(0, 10)
  const opening = day(asOf)
  const { texte } = Cal.texteApplicable({ dateAppreciationIn: opening })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Cal.echeancesAcomptes({ dateAppreciationIn: opening, clotureExercicePrecedentIn: day(input.previousClosing), clotureExerciceIn: day(input.closing) })
  return { applicable: true, asOf, version: texte.tag, sources: CALENDAR_SOURCES, firstDue: iso(r.premierAcompte), count: Number(r.nombreAcomptes), dueDates: r.echeances.map(iso) }
}

const SOLDE_SOURCE = art('CGI, art. 1668, 2', 'LEGIARTI000033836779')

/** Last day to file the relevé de solde and pay the balance of the IS (CGI art. 1668, 2): the 15th of the fourth month after the closing, 15 May of the next year for a closing on 31 December (or a period of taxation stopped on 31 December without a closing in the year). */
export function corporateTaxBalanceDue(closing: string): Dated<{ dueDate: string }> {
  const asOf = day(closing)
  const { texte } = Ac1668.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: closing }
  const r = Ac1668.dateSolde({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: closing, version: texte.tag, sources: [SOLDE_SOURCE, art('CGI, ann. III, art. 360 bis', 'LEGIARTI000006299585')], dueDate: iso(r.dateLimite) }
}

export interface CorporateTaxSettlementInput {
  /** Closing day of the exercice. */
  closing: string
  /** IS due for the exercice, tax credits deducted. */
  taxDueCents: number
  /** Acomptes paid for the exercice, due or not. */
  instalmentsPaidCents: number
  /** Other direct taxes due by the company, set off against the excess. */
  otherDirectTaxesDueCents?: number
  /** Day the relevé de solde and the declaration of results were filed (the later of the two). */
  filedOn: string
}

/** Liquidation of the IS (CGI art. 1668, 2): the balance to pay with the relevé de solde, or the excess of the acomptes paid, refunded within thirty days of filing. An acompte paid stays the company's: set against the tax or refunded. */
export function corporateTaxSettlement(input: CorporateTaxSettlementInput): Dated<{ balanceCents: number; refundCents: number; refundBy: string }> {
  const asOf = day(input.closing)
  const { texte } = Ac1668.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.closing }
  const r = Ac1668.liquidation({
    dateAppreciationIn: asOf,
    impotDuIn: money(input.taxDueCents, 'taxDueCents'),
    acomptesVersesIn: money(input.instalmentsPaidCents, 'instalmentsPaidCents'),
    autresImpotsDirectsDusIn: money(input.otherDirectTaxesDueCents ?? 0, 'otherDirectTaxesDueCents'),
    dateDepotIn: day(input.filedOn),
  })
  return { applicable: true, asOf: input.closing, version: texte.tag, sources: [SOLDE_SOURCE], balanceCents: cents(r.complement), refundCents: cents(r.excedentRestitue), refundBy: iso(r.dateLimiteRestitution) }
}

/** Which exercice an acompte is computed on (CGI ann. III art. 359, 1): the last one closed at its due day once its declaration delay has run out, else the one before, the acompte being then regularised with the next one. */
export function corporateTaxInstalmentReference(input: { dueDate: string; lastClosing: string; lastReturnDue: string }): Dated<{ lastClosedExerciceUsed: boolean; regularisedWithNext: boolean }> {
  const asOf = day(input.dueDate)
  const { texte } = Ac.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.dueDate }
  const r = Ac.exerciceDeReference({ dateAppreciationIn: asOf, clotureDernierExerciceIn: day(input.lastClosing), dateLimiteDeclarationIn: day(input.lastReturnDue) })
  return { applicable: true, asOf: input.dueDate, version: texte.tag, sources: [INSTALMENT_SOURCES[0]], lastClosedExerciceUsed: r.dernierExerciceClosRetenu, regularisedWithNext: r.regulariseALAcompteSuivant }
}

/**
 * Regularisation of the first acompte of an exercice, computed on the
 * exercice before last, once the last exercice is known (CGI ann. III art.
 * 359, 1, third paragraph): the acompte of the new reference (line A04 of
 * the 2571-SD) less the first acompte paid, added to or taken off the next
 * acompte (rank 2, line A05), which never goes below zero. What rank 2
 * cannot absorb of a first acompte paid in excess is taken off the later
 * acomptes, each within its amount: the notice of the 2571-SD says
 * « régularisation sur les acomptes suivants », the article only the next
 * one (reading). `asOf`: due day of the acompte of `rank`.
 */
export function instalmentRegularisation(input: { asOf: string; regularInstalmentCents: number; firstInstalmentPaidCents: number; rank: number }): Dated<{ regularisationCents: number; rankAdjustmentCents: number; dueCents: number; excessLeftCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Ac.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Ac.regularisationPremierAcompte({
    dateAppreciationIn: asOf,
    acompteRegulierIn: money(input.regularInstalmentCents, 'regularInstalmentCents'),
    premierAcompteVerseIn: money(input.firstInstalmentPaidCents, 'firstInstalmentPaidCents'),
    rangIn: count(input.rank, 'rank'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, ann. III, art. 359, 1, troisième alinéa', 'LEGIARTI000006299811')],
    regularisationCents: cents(r.regularisation),
    rankAdjustmentCents: cents(r.partDuRang),
    dueCents: cents(r.acompteDu),
    excessLeftCents: cents(r.excedentRestant),
  }
}

/**
 * Deficits carried from one exercice to the next on what was filed (CGI
 * art. 209, I, third paragraph, and II): opening deficits, plus those
 * transferred to the company during the exercice (II, under agrément),
 * less those imputed as filed, never below zero; plus the deficit of the
 * exercice less the part carried back (art. 220 quinquies). The agrément and
 * the carry-back limit are the caller's. `asOf`: closing day.
 */
export function deficitRollForward(input: { asOf: string; openingDeficitsCents: number; transferredDeficitsCents?: number; imputedDeficitsCents: number; taxResultCents: number; carriedBackCents?: number }): Dated<{ earlierDeficitsLeftCents: number; deficitOfExerciceCents: number; closingDeficitsCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Def.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Def.suiviDesDeficits({
    dateAppreciationIn: asOf,
    deficitsALOuvertureIn: money(input.openingDeficitsCents, 'openingDeficitsCents'),
    deficitsTransferesIn: money(input.transferredDeficitsCents ?? 0, 'transferredDeficitsCents'),
    deficitsImputesIn: money(input.imputedDeficitsCents, 'imputedDeficitsCents'),
    resultatFiscalIn: money(input.taxResultCents, 'taxResultCents'),
    deficitReporteEnArriereIn: money(input.carriedBackCents ?? 0, 'carriedBackCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: DEFICIT_SOURCES[texte.tag],
    earlierDeficitsLeftCents: cents(r.deficitsAnterieursRestants),
    deficitOfExerciceCents: cents(r.deficitDeLExercice),
    closingDeficitsCents: cents(r.deficitsALaCloture),
  }
}

/**
 * IS at the rates of CGI art. 219, I with the reduced rate up to a ceiling
 * the caller gives instead of the length of the exercice (the ceiling of the
 * period, or another one for a simulation, the caller's choice): the profit
 * rounded to the euro, each tax rounded by art. 1657. `reducedRate`: the
 * conditions of the b are met. `asOf`: closing day.
 */
export function corporateTaxAtCeiling(input: { asOf: string; taxableProfitCents: number; reducedRate: boolean; reducedRateCeilingCents: number }): Dated<{ roundedProfitCents: number; reducedBaseCents: number; normalBaseCents: number; reducedTaxCents: number; normalTaxCents: number; taxCents: number }> {
  const asOf = day(input.asOf)
  const { texte } = Is.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Is.impotAuPlafond({
    dateAppreciationIn: asOf,
    beneficeImposableIn: money(input.taxableProfitCents, 'taxableProfitCents'),
    tauxReduitApplicableIn: input.reducedRate,
    plafondTauxReduitIn: money(input.reducedRateCeilingCents, 'reducedRateCeilingCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: IS_SOURCES[texte.tag],
    roundedProfitCents: cents(r.beneficeArrondi),
    reducedBaseCents: cents(r.baseTauxReduit),
    normalBaseCents: cents(r.baseTauxNormal),
    reducedTaxCents: cents(r.impotTauxReduit),
    normalTaxCents: cents(r.impotTauxNormal),
    taxCents: cents(r.impot),
  }
}

/** An excess of the mécénat reduction of an earlier exercice: how many exercices have passed since the one it was found for (1 for the next). */
export interface PatronageExcess {
  exercicesElapsed: number
  amountCents: number
}

/**
 * Imputation of the mécénat reduction (CGI art. 238 bis) on the IS (art.
 * 220 E): first the reduction of the exercice, then the excesses of the five
 * exercices before, the oldest first (reading: the text sets no order), one
 * excess per exercice. Returns what is imputed, what each excess keeps, what
 * is carried to the next exercice and what is lost when its five exercices
 * end (the reduction is not refunded). The other credits and their refund
 * follow their own articles. `taxCents`: the IS of the exercice before this
 * imputation. `asOf`: closing day.
 */
export function patronageReductionImputation(input: { asOf: string; taxCents: number; reductionCents: number; earlierExcesses?: PatronageExcess[] }): Dated<{ reductionImputedCents: number; excessOfExerciceCents: number; excesses: { exercicesElapsed: number; imputedCents: number; leftCents: number }[]; totalImputedCents: number; taxLeftCents: number; carriedForwardCents: number; lostCents: number; exercicesOfUse: number }> {
  const asOf = day(input.asOf)
  const { texte } = Patronage.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const excesses = input.earlierExcesses ?? []
  const seen = new Set<number>()
  for (const e of excesses) {
    if (seen.has(e.exercicesElapsed)) throw new RangeError(`earlierExcesses: one excess per exercice, ${e.exercicesElapsed} given twice`)
    seen.add(e.exercicesElapsed)
  }
  const r = Patronage.imputation({
    dateAppreciationIn: asOf,
    impotIn: money(input.taxCents, 'taxCents'),
    reductionDeLExerciceIn: money(input.reductionCents, 'reductionCents'),
    excedentsAnterieursIn: excesses.map((e, i) => ({ exercicesEcoules: count(e.exercicesElapsed, `earlierExcesses[${i}].exercicesElapsed`), montant: money(e.amountCents, `earlierExcesses[${i}].amountCents`) })),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('CGI, art. 220 E', 'LEGIARTI000006303551')],
    reductionImputedCents: cents(r.reductionImputee),
    excessOfExerciceCents: cents(r.excedentDeLExercice),
    excesses: r.excedentsImputes.map((e) => ({ exercicesElapsed: Number(e.exercicesEcoules), imputedCents: cents(e.impute), leftCents: cents(e.reste) })),
    totalImputedCents: cents(r.totalImpute),
    taxLeftCents: cents(r.impotRestant),
    carriedForwardCents: cents(r.reporte),
    lostCents: cents(r.perdu),
    exercicesOfUse: Number(r.exercicesDUtilisation),
  }
}

// Conditions of capital for the reduced rate (CGI art. 219, I, b, second paragraph)

const share = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new RangeError(`${name} must be between 0 and 1, got ${x}`)
  return R.Decimal.of(String(x))
}
const fraction = (d: R.Decimal): number => Number(d.num) / Number(d.den)

export interface CorporateShareholder {
  /** Share of the capital held by this company, 0 to 1. */
  share: number
  /** The shareholder meets the turnover condition of art. 219, I, b. */
  turnoverConditionMet: boolean
  capitalFullyPaidUp: boolean
  /** Share of the shareholder's own capital held directly by natural persons, 0 to 1. */
  naturalPersonsShare: number
}

export interface ReducedRateCapitalInput {
  /** Closing day of the exercice. */
  asOf: string
  /** Capital subscribed and not called (account 109), at the closing. */
  uncalledCapitalCents: number
  /** Capital called and not paid (account 4562), at the closing. */
  calledUnpaidCapitalCents: number
  /** Share held directly by natural persons, at its lowest over the exercice, 0 to 1. */
  naturalPersonsShare: number
  corporateShareholders?: CorporateShareholder[]
  /** Share held by venture-capital companies and funds (SCR, FCPR, FPCI, SDR, SFI) without a link of dependence with the company, 0 to 1. */
  ventureCapitalShare?: number
}

/**
 * The capital conditions of the reduced IS rate (CGI art. 219, I, b): capital
 * fully paid up, and held for 75 % at least by natural persons, directly or
 * through companies meeting the same conditions and held for 75 % at least
 * directly by natural persons; venture-capital holdings without dependence
 * are set aside, the share being computed on the rest of the capital
 * (BOI-IS-LIQ-20-10 § 210). Feeds `capitalFullyPaidUp` and
 * `heldByNaturalPersons75` of corporateTax.
 */
export function reducedRateCapitalConditions(input: ReducedRateCapitalInput): Dated<{ capitalFullyPaidUp: boolean; naturalPersonsShare: number; heldByNaturalPersons75: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Is.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Is.detentionCapital({
    dateAppreciationIn: asOf,
    capitalSouscritNonAppeleIn: money(input.uncalledCapitalCents, 'uncalledCapitalCents'),
    capitalAppeleNonVerseIn: money(input.calledUnpaidCapitalCents, 'calledUnpaidCapitalCents'),
    partPersonnesPhysiquesIn: share(input.naturalPersonsShare, 'naturalPersonsShare'),
    societesIn: (input.corporateShareholders ?? []).map((c, i) => ({
      part: share(c.share, `corporateShareholders[${i}].share`),
      chiffreAffairesConforme: c.turnoverConditionMet,
      capitalEntierementLibere: c.capitalFullyPaidUp,
      partPersonnesPhysiques: share(c.naturalPersonsShare, `corporateShareholders[${i}].naturalPersonsShare`),
    })),
    partCapitalRisqueSansDependanceIn: share(input.ventureCapitalShare ?? 0, 'ventureCapitalShare'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [...IS_SOURCES[texte.tag], { label: 'BOI-IS-LIQ-20-10, § 210', url: 'https://bofip.impots.gouv.fr/bofip/2062-PGP.html/identifiant=BOI-IS-LIQ-20-10-20230621' }],
    capitalFullyPaidUp: r.capitalEntierementLibere,
    naturalPersonsShare: fraction(r.partRetenue),
    heldByNaturalPersons75: r.detentionPersonnesPhysiques,
  }
}

// Contribution sur les revenus locatifs (CGI art. 234 nonies to 234 quindecies)

/** Other grounds of exemption of CGI 234 nonies, II (2° to 11°). */
export type RentalIncomeExemption =
  | 'lease-to-state'
  | 'social-aid'
  | 'life-or-unlimited-lease'
  | 'public-or-hlm-building'
  | 'agricultural-or-buyback'
  | 'mixed-economy-or-mines'
  | 'holiday-village'
  | 'non-profit'
  | 'anah-rehabilitation'
  | 'vacancy-and-agreement'

const CRL_EXEMPTIONS: Record<RentalIncomeExemption, Crl.AutreExoneration> = {
  'lease-to-state': { tag: 'LocationALEtat', value: R.UNIT } as Crl.AutreExoneration,
  'social-aid': { tag: 'AideSociale', value: R.UNIT } as Crl.AutreExoneration,
  'life-or-unlimited-lease': { tag: 'AVieOuDureeIllimitee', value: R.UNIT } as Crl.AutreExoneration,
  'public-or-hlm-building': { tag: 'ImmeublePublicOuHlm', value: R.UNIT } as Crl.AutreExoneration,
  'agricultural-or-buyback': { tag: 'ExploitationAgricoleOuRachat', value: R.UNIT } as Crl.AutreExoneration,
  'mixed-economy-or-mines': { tag: 'SocieteEconomieMixteOuHouilleres', value: R.UNIT } as Crl.AutreExoneration,
  'holiday-village': { tag: 'VillageDeVacances', value: R.UNIT } as Crl.AutreExoneration,
  'non-profit': { tag: 'OrganismeSansButLucratif', value: R.UNIT } as Crl.AutreExoneration,
  'anah-rehabilitation': { tag: 'RehabilitationAnah', value: R.UNIT } as Crl.AutreExoneration,
  'vacancy-and-agreement': { tag: 'VacanceEtConvention', value: R.UNIT } as Crl.AutreExoneration,
}

export interface RentalIncomeScopeInput {
  /** A day of the year of taxation. */
  asOf: string
  /** Day the building was completed. */
  completedOn: string
  /** Yearly income of the rental of the premises. */
  yearlyRentCents: number
  /** The rental is subject to VAT. */
  subjectToVat: boolean
  otherExemption?: RentalIncomeExemption
}

export interface RentalIncomeScope {
  /** Completed for fifteen years at least on 1 January of the year (I). */
  buildingOfFifteenYears: boolean
  /** 1 830 € per premises (II, 1°). */
  thresholdPerPremisesCents: number
  /** The ground that exempts the rental, or null. */
  exemption: 'rent-at-most-threshold' | 'subject-to-vat' | RentalIncomeExemption | null
  /** The income is liable to the contribution. */
  liable: boolean
}

/**
 * Whether the income of a rental is liable to the contribution sur les
 * revenus locatifs (CGI 234 nonies, version from 2019-09-01): premises in
 * a building completed fifteen years before 1 January of the year at
 * least, unless an exemption of II applies.
 */
export function rentalIncomeScope(input: RentalIncomeScopeInput): Dated<RentalIncomeScope> {
  const asOf = day(input.asOf)
  const r = Crl.location({
    dateAppreciationIn: asOf,
    achevementImmeubleIn: day(input.completedOn),
    loyerAnnuelDuLocalIn: money(input.yearlyRentCents, 'yearlyRentCents'),
    soumiseALaTvaIn: input.subjectToVat,
    autreExonerationIn: input.otherExemption ? CRL_EXEMPTIONS[input.otherExemption] : ({ tag: 'Aucune', value: R.UNIT } as Crl.AutreExoneration),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const e = r.exoneration
  const exemption = e.tag === 'PasExoneree' ? null : e.tag === 'LoyerAuPlusSeuil' ? 'rent-at-most-threshold' : e.tag === 'SoumiseALaTva' ? 'subject-to-vat' : (input.otherExemption ?? null)
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Cgi234nonies_2019_09_01',
    sources: [art('CGI, art. 234 nonies', 'LEGIARTI000038834395')],
    buildingOfFifteenYears: r.immeubleDeQuinzeAns,
    thresholdPerPremisesCents: cents(r.seuilParLocal),
    exemption,
    liable: r.dansLeChamp,
  }
}

/** Contribution sur les revenus locatifs: 2,5 % of the base (CGI 234 quindecies, from 2005-12-31). */
export function rentalIncomeContribution(input: { asOf: string; baseCents: number }): Dated<{ ratePercent: number; contributionCents: number }> {
  const r = CrlRate.contribution({ dateAppreciationIn: day(input.asOf), baseIn: money(input.baseCents, 'baseCents') })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Cgi234quindecies2005_12_31',
    sources: [art('CGI, art. 234 quindecies', 'LEGIARTI000006303828')],
    ratePercent: Number((r.taux.num * 10_000n) / r.taux.den) / 100,
    contributionCents: cents(r.contribution),
  }
}

export interface RentalIncomeInstalmentInput {
  /** Day of the last IS instalment of the exercice. */
  asOf: string
  /** The company files the return of CGI 223, 1. */
  filesArticle223Return: boolean
  /** Taxed at the rates of CGI 219 bis (non-profit bodies). */
  taxedUnder219Bis: boolean
  /** Net income (CGI 29) received during the previous exercice. */
  previousNetIncomeCents: number
  /** Contribution the company expects to owe, when it reduces its payment (III, third paragraph). */
  expectedContributionCents?: number
}

/**
 * Instalment of the contribution sur les revenus locatifs paid with the last
 * IS instalment (CGI 234 duodecies, III, version from 2014-01-01): 2,5 % of
 * the net income of the previous exercice, reduced to the contribution the
 * company expects when it says so. No tax credit is set off against it.
 */
export function rentalIncomeContributionInstalment(input: RentalIncomeInstalmentInput): Dated<{ lessorOfI: boolean; ratePercent: number; instalmentCents: number; paymentCents: number }> {
  const r = CrlInstalment.acompte({
    dateAppreciationIn: day(input.asOf),
    declarationArticle223In: input.filesArticle223Return,
    tauxArticle219BisIn: input.taxedUnder219Bis,
    recettesNettesExercicePrecedentIn: money(input.previousNetIncomeCents, 'previousNetIncomeCents'),
    contributionPrevueIn: input.expectedContributionCents === undefined ? R.absent : R.present(money(input.expectedContributionCents, 'expectedContributionCents')),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Cgi234duodecies2014_01_01',
    sources: [art('CGI, art. 234 duodecies', 'LEGIARTI000020013533')],
    lessorOfI: r.bailleurDuI,
    ratePercent: Number((r.tauxAcompte.num * 10_000n) / r.tauxAcompte.den) / 100,
    instalmentCents: cents(r.acompte),
    paymentCents: cents(r.versement),
  }
}

// Sumptuary expenses (CGI art. 223 quater)

/**
 * The expenses of CGI 39, 4 (sumptuary) of a company liable to the IS
 * (outside 206, 5): booked in a separate account, and their global amount
 * submitted to the approval of the meeting of associés (CGI 223 quater, from
 * 1980-01-19). Reading: the approval is due when the amount is above zero.
 */
export function sumptuaryExpensesApproval(input: { asOf: string; liableToCorporateTax: boolean; expensesCents: number }): Dated<{ separateAccount: boolean; meetingApproval: boolean }> {
  const r = Sumptuary.approbation({
    dateAppreciationIn: day(input.asOf),
    passibleIsHors206_5In: input.liableToCorporateTax,
    depensesArticle39_4In: money(input.expensesCents, 'expensesCents'),
  })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return {
    applicable: true,
    asOf: input.asOf,
    version: 'Cgi223quater1980_01_19',
    sources: [art('CGI, art. 223 quater', 'LEGIARTI000006308744')],
    separateAccount: r.comptabilisationDistincte,
    meetingApproval: r.approbationParLAssemblee,
  }
}
