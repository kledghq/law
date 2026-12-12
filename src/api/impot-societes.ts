/** Impôt sur les sociétés. */

import * as R from '@kledg/catala-runtime'
import { art, cents, count, day, money, type Dated, type LawSource } from './common.js'
import * as Is from '../generated/Cgi_219.js'
import * as Def from '../generated/Cgi_209.js'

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

/** IS at 15 % (up to 42 500 € per twelve months, eligible SMEs) and 25 %, each rounded to the euro. */
export function corporateTax(input: CorporateTaxInput): Dated<CorporateTax> {
  const asOf = day(input.asOf)
  const { texte } = Is.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const length = 'months' in input.length ? Is.DureeExercice.MoisEntiers(count(input.length.months, 'length.months')) : Is.DureeExercice.Jours(count(input.length.days, 'length.days'))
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
  Cgi209_2020_12_31: [art('CGI, art. 209, I (version 2020-2023)', 'LEGIARTI000042909650')],
  Cgi209_2023_12_31: [art('CGI, art. 209, I', 'LEGIARTI000048847486')],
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
