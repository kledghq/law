/**
 * Liasse fiscale of the companies at the impôt sur les sociétés, millésime
 * 2026: the arithmetic printed on the declaration n° 2065-SD, its annexe
 * 2065 bis-SD, the tables 2033-A-SD to 2033-G-SD (régime simplifié) and the
 * tables 2050-SD to 2053-SD, 2058-A-SD to 2058-C-SD and 2059-E-SD to
 * 2059-G-SD (régime réel normal), and in their notices.
 *
 * Inputs: the value of each box in cents, as Kledg's books hold them, keyed
 * by the code printed on the form ('010', 'WA'; the slashed zero of the form
 * is a zero: 'ØC' is '0C'). A box left out counts for 0; a code the table
 * does not take throws. Outputs: whole euros, as the tables take them, keyed
 * the same way. Every amount is rounded to the nearest euro (0,50 € counts
 * for 1 €) before the totals, which add the rounded amounts.
 */

import * as R from '@kledg/catala-runtime'
import { cents, money, type LawSource } from './common.js'
import type { ForMillesime } from './formulaires.js'
import * as A33 from '../generated/F2033_2026_2033_a.js'
import * as B33 from '../generated/F2033_2026_2033_b.js'
import * as C33 from '../generated/F2033_2026_2033_c.js'
import * as D33 from '../generated/F2033_2026_2033_d.js'
import * as E33 from '../generated/F2033_2026_2033_e.js'
import * as F33 from '../generated/F2033_2026_2033_f.js'
import * as G33 from '../generated/F2033_2026_2033_g.js'
import * as T2050 from '../generated/F2050_2026_2050.js'
import * as T2051 from '../generated/F2050_2026_2051.js'
import * as T2052 from '../generated/F2050_2026_2052.js'
import * as T2053 from '../generated/F2050_2026_2053.js'
import * as A58 from '../generated/F2050_2026_2058_a.js'
import * as B58 from '../generated/F2050_2026_2058_b.js'
import * as C58 from '../generated/F2050_2026_2058_c.js'
import * as E59 from '../generated/F2050_2026_2059_e.js'
import * as F59 from '../generated/F2050_2026_2059_f.js'
import * as G59 from '../generated/F2050_2026_2059_g.js'
import * as D2065 from '../generated/F2065_2026_2065.js'
import * as Bis2065 from '../generated/F2065_2026_2065_bis.js'

const DGFIP = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'

const SOURCES_2033: LawSource[] = [
  { label: 'Liasse n° 2033-SD 2026 (cerfa n° 15948*08), tableaux n° 2033-A-SD à 2033-G-SD', url: `${DGFIP}2033-sd/2026/2033-sd_5394.pdf` },
  { label: 'Notice n° 2033-NOT-SD 2026 (n° 50448#28)', url: `${DGFIP}2033-sd/2026/2033-sd_5395.pdf` },
]
const SOURCES_2050: LawSource[] = [
  { label: 'Liasse n° 2050 2026 (cerfa n° 15949*08), tableaux n° 2050-SD à 2059-G-SD', url: `${DGFIP}2050-liasse/2026/2050-liasse_5320.pdf` },
  { label: 'Notice n° 2032-NOT-SD 2026 (n° 50446#28)', url: `${DGFIP}2032-not-sd/2026/2032-not-sd_5323.pdf` },
]
const SOURCES_2065: LawSource[] = [
  { label: 'Formulaire n° 2065-SD 2026 (cerfa n° 11084*28), annexe n° 2065 bis-SD et notice', url: `${DGFIP}2065-sd/2026/2065-sd_5381.pdf` },
]

const MILLESIME = 2026

/** Values of the boxes of a table, in cents, by the code printed on the form. */
export type Boxes<K extends string> = Partial<Record<K, number>>
/** Computed boxes of a table, in whole euros, by the code printed on the form. */
export type Euros<K extends string> = Record<K, number>

const euros = (m: bigint) => cents(m) / 100

function held<T>(millesime: number, sources: LawSource[], compute: () => T): ForMillesime<T> {
  if (millesime !== MILLESIME) return { available: false, millesime }
  return { available: true, millesime, sources, ...compute() }
}

/** Checks the codes given against those the table takes, and reads them in the order of the form. */
function reader<K extends string>(table: string, boxes: Boxes<K> | undefined, taken: readonly (readonly K[])[]) {
  const all = new Set<string>(taken.flat())
  for (const code of Object.keys(boxes ?? {})) {
    if (!all.has(code)) throw new RangeError(`${table} takes no box ${code}`)
  }
  const one = (code: K) => money(boxes?.[code] ?? 0, `${table} ${code}`)
  return { one, list: (codes: readonly K[]) => codes.map(one) }
}

const amounts = (values: readonly number[] | undefined, name: string) => (values ?? []).map((c, i) => money(c, `${name}[${i}]`))

/** A holding in hundredths of a percent (10 % = 1000). */
const holding = (hundredths: number, name: string): R.Decimal => {
  if (!Number.isSafeInteger(hundredths) || hundredths < 0) throw new RangeError(`${name} must be a whole number of hundredths of a percent, got ${hundredths}`)
  return new R.Decimal(BigInt(hundredths), 10_000n)
}

const shares = (n: number | undefined, name: string): bigint => {
  const v = n ?? 0
  if (!Number.isSafeInteger(v) || v < 0) throw new RangeError(`${name} must be a whole number, got ${v}`)
  return BigInt(v)
}

// ---------------------------------------------------------------- 2033-A-SD

const A33_FIXED_GROSS = ['010', '014', '028', '040'] as const
const A33_FIXED_DEPRECIATION = ['012', '016', '030', '042'] as const
const A33_CURRENT_GROSS = ['050', '060', '064', '068', '072', '080', '084', '092'] as const
const A33_CURRENT_DEPRECIATION = ['052', '062', '066', '070', '074', '082', '086', '094'] as const
const A33_EQUITY = ['120', '124', '126', '130', '132', '134', '136', '137', '140'] as const
const A33_DEBTS = ['156', '164', '166', '172', '173', '175', '174'] as const
type A33In = (typeof A33_FIXED_GROSS | typeof A33_FIXED_DEPRECIATION | typeof A33_CURRENT_GROSS | typeof A33_CURRENT_DEPRECIATION | typeof A33_EQUITY | typeof A33_DEBTS)[number] | '154'

export interface Form2033A {
  lines: Euros<'044' | '048' | '096' | '098' | '110' | '112' | '142' | '176' | '180'>
  /** Column 3 (net) of total I, of total II and of the grand total: column 1 minus column 2. */
  netTotalI: number
  netTotalII: number
  netTotal: number
  /** The net grand total of the assets equals the grand total of the liabilities (180). */
  balanced: boolean
}

/** 2033-A-SD, bilan simplifié: totals 044, 048, 096, 098, 110, 112 (assets), 142, 176, 180 (liabilities). */
export function form2033ABalanceSheet(input: { millesime: number; boxes: Boxes<A33In> }): ForMillesime<Form2033A> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-A-SD', input.boxes, [A33_FIXED_GROSS, A33_FIXED_DEPRECIATION, A33_CURRENT_GROSS, A33_CURRENT_DEPRECIATION, A33_EQUITY, A33_DEBTS, ['154']])
    const r = A33.bilanSimplifie({
      actifImmobiliseBrutIn: b.list(A33_FIXED_GROSS),
      actifImmobiliseAmortissementsIn: b.list(A33_FIXED_DEPRECIATION),
      actifCirculantBrutIn: b.list(A33_CURRENT_GROSS),
      actifCirculantAmortissementsIn: b.list(A33_CURRENT_DEPRECIATION),
      capitauxPropresIn: b.list(A33_EQUITY),
      ligne154In: b.one('154'),
      dettesIn: b.list(A33_DEBTS),
    })
    return {
      lines: {
        '044': euros(r.ligne044), '048': euros(r.ligne048), '096': euros(r.ligne096), '098': euros(r.ligne098), '110': euros(r.ligne110),
        '112': euros(r.ligne112), '142': euros(r.ligne142), '176': euros(r.ligne176), '180': euros(r.ligne180),
      },
      netTotalI: euros(r.netTotalI),
      netTotalII: euros(r.netTotalIi),
      netTotal: euros(r.netTotalGeneral),
      balanced: r.equilibre,
    }
  })
}

// ---------------------------------------------------------------- 2033-B-SD

const B33_OPERATING_INCOME = ['210', '214', '218', '222', '224', '226', '230'] as const
const B33_OPERATING_CHARGES = ['234', '236', '238', '240', '242', '244', '250', '252', '254', '256', '262'] as const
const B33_OTHER = ['280', '290', '294', '300', '306'] as const
type B33AIn = (typeof B33_OPERATING_INCOME | typeof B33_OPERATING_CHARGES | typeof B33_OTHER)[number]

/** 2033-B-SD, cadre A: totals 232, 264, operating result 270 and profit or loss 310 (signed). */
export function form2033BAccountingResult(input: { millesime: number; boxes: Boxes<B33AIn> }): ForMillesime<{ lines: Euros<'232' | '264' | '270' | '310'> }> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-B-SD (A)', input.boxes, [B33_OPERATING_INCOME, B33_OPERATING_CHARGES, B33_OTHER])
    const r = B33.resultatComptable({
      produitsDExploitationIn: b.list(B33_OPERATING_INCOME),
      chargesDExploitationIn: b.list(B33_OPERATING_CHARGES),
      ligne280In: b.one('280'),
      ligne290In: b.one('290'),
      ligne294In: b.one('294'),
      ligne300In: b.one('300'),
      ligne306In: b.one('306'),
    })
    return { lines: { '232': euros(r.ligne232), '264': euros(r.ligne264), '270': euros(r.ligne270), '310': euros(r.ligne310) } }
  })
}

const B33_REINTEGRATIONS = ['316', '318', '322', '324', '330', '251', '998', '999'] as const
const B33_DEDUCTIONS = ['997', '342', '350'] as const

export interface TaxResultInput<K extends string> {
  millesime: number
  /** Accounting result in cents: a profit positive, a loss negative. */
  accountingResultCents: number
  /** Reintegrations and deductions, by box. */
  boxes?: Boxes<K>
  /** Deficit the company asks to carry back (0 without the option). */
  carryBackRequestedCents?: number
  /** Profit of the previous year the carry-back is set against. */
  previousYearProfitCents?: number
  /** Earlier deficits left to carry forward at the opening. */
  earlierDeficitsCents?: number
}

export interface Form2033BTaxResult {
  lines: Euros<'312' | '314' | '352' | '354' | '356' | '360' | '370' | '372'>
  /** Most that can be carried back: the previous profit within 1 000 000 €. */
  carryBackCeiling: number
  /** Most that the profit can absorb, in cents before rounding: 1 000 000 € plus 50 % of the profit above. */
  imputationCeilingCents: number
}

/** 2033-B-SD, cadre B: from the accounting result (312, 314) to the tax result before (352, 354) and after deficits (356, 360, 370, 372). */
export function form2033BTaxResult(input: TaxResultInput<(typeof B33_REINTEGRATIONS | typeof B33_DEDUCTIONS)[number]>): ForMillesime<Form2033BTaxResult> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-B-SD (B)', input.boxes, [B33_REINTEGRATIONS, B33_DEDUCTIONS])
    const r = B33.resultatFiscal({
      ligne310In: money(input.accountingResultCents, 'accountingResultCents'),
      reintegrationsIn: b.list(B33_REINTEGRATIONS),
      deductionsIn: b.list(B33_DEDUCTIONS),
      reportEnArriereDemandeIn: money(input.carryBackRequestedCents ?? 0, 'carryBackRequestedCents'),
      beneficeExercicePrecedentIn: money(input.previousYearProfitCents ?? 0, 'previousYearProfitCents'),
      deficitsAnterieursIn: money(input.earlierDeficitsCents ?? 0, 'earlierDeficitsCents'),
    })
    return {
      lines: {
        '312': euros(r.ligne312), '314': euros(r.ligne314), '352': euros(r.ligne352), '354': euros(r.ligne354),
        '356': euros(r.ligne356), '360': euros(r.ligne360), '370': euros(r.ligne370), '372': euros(r.ligne372),
      },
      carryBackCeiling: euros(r.plafondReportEnArriere),
      imputationCeilingCents: cents(r.plafondImputation),
    }
  })
}

// ---------------------------------------------------------------- 2033-C-SD, 2033-D-SD

export interface MovementsInput {
  millesime: number
  /** One value per line of the table, in cents: amount at the opening, increases, decreases. */
  openingCents: number[]
  increasesCents: number[]
  decreasesCents: number[]
}

type Movements = { debutIn: bigint[]; augmentationsIn: bigint[]; diminutionsIn: bigint[] }
type MovementTotals = { totalDebut: bigint; totalAugmentations: bigint; totalDiminutions: bigint; totalFin: bigint }

function movements<K extends string>(input: MovementsInput, codes: readonly [K, K, K, K], run: (m: Movements) => MovementTotals): { lines: Euros<K> } {
  const r = run({
    debutIn: amounts(input.openingCents, 'openingCents'),
    augmentationsIn: amounts(input.increasesCents, 'increasesCents'),
    diminutionsIn: amounts(input.decreasesCents, 'decreasesCents'),
  })
  const [opening, increases, decreases, closing] = codes
  return { lines: { [opening]: euros(r.totalDebut), [increases]: euros(r.totalAugmentations), [decreases]: euros(r.totalDiminutions), [closing]: euros(r.totalFin) } as Euros<K> }
}

/** 2033-C-SD, cadre I, immobilisations: totals 490 (opening), 492 (increases), 494 (decreases), 496 (closing). */
export function form2033CFixedAssets(input: MovementsInput): ForMillesime<{ lines: Euros<'490' | '492' | '494' | '496'> }> {
  return held(input.millesime, SOURCES_2033, () => movements(input, ['490', '492', '494', '496'], C33.immobilisations))
}

/** 2033-C-SD, cadre II, amortissements: totals 570, 572, 574, 576. */
export function form2033CDepreciation(input: MovementsInput): ForMillesime<{ lines: Euros<'570' | '572' | '574' | '576'> }> {
  return held(input.millesime, SOURCES_2033, () => movements(input, ['570', '572', '574', '576'], C33.amortissements))
}

export interface Form2033CGainsInput {
  millesime: number
  /** One entry per asset sold: columns 1, 2, 4, then the gain (positive) or loss (negative) of columns 5 to 8, in cents. */
  disposals: Array<{
    assetValueCents: number
    depreciationCents: number
    salePriceCents: number
    shortTermCents?: number
    longTerm19Cents?: number
    longTerm15Cents?: number
    longTerm0Cents?: number
  }>
  /** Régularisations: boxes 590, 594 and 595. */
  boxes?: Boxes<'590' | '594' | '595'>
}

export interface Form2033CGains {
  lines: Euros<'578' | '580' | '582' | '584' | '586' | '581' | '587' | '589' | '596' | '597' | '599'>
  /** Sale prices minus residual values. */
  gainOrLoss: number
  /** Columns 5 to 8 add up to the gain or loss. */
  fullySplit: boolean
}

/** 2033-C-SD, cadre III, plus-values et moins-values: totals of the columns and totals after régularisations (585 is left to the declarant). */
export function form2033CGains(input: Form2033CGainsInput): ForMillesime<Form2033CGains> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-C-SD (III)', input.boxes, [['590', '594', '595']])
    const column = (pick: (d: Form2033CGainsInput['disposals'][number]) => number | undefined, name: string) =>
      input.disposals.map((d, i) => money(pick(d) ?? 0, `disposals[${i}].${name}`))
    const r = C33.plusValues({
      valeursDActifIn: column((d) => d.assetValueCents, 'assetValueCents'),
      amortissementsIn: column((d) => d.depreciationCents, 'depreciationCents'),
      prixDeCessionIn: column((d) => d.salePriceCents, 'salePriceCents'),
      courtTermeIn: column((d) => d.shortTermCents, 'shortTermCents'),
      longTerme19In: column((d) => d.longTerm19Cents, 'longTerm19Cents'),
      longTerme15In: column((d) => d.longTerm15Cents, 'longTerm15Cents'),
      longTerme0In: column((d) => d.longTerm0Cents, 'longTerm0Cents'),
      ligne590In: b.one('590'),
      ligne594In: b.one('594'),
      ligne595In: b.one('595'),
    })
    return {
      lines: {
        '578': euros(r.ligne578), '580': euros(r.ligne580), '582': euros(r.ligne582), '584': euros(r.ligne584), '586': euros(r.ligne586), '581': euros(r.ligne581),
        '587': euros(r.ligne587), '589': euros(r.ligne589), '596': euros(r.ligne596), '597': euros(r.ligne597), '599': euros(r.ligne599),
      },
      gainOrLoss: euros(r.plusOuMoinsValue),
      fullySplit: r.ventilationComplete,
    }
  })
}

/** 2033-D-SD, cadre I-A, provisions: totals 680 (opening), 682 (dotations), 684 (reprises), 686 (closing). */
export function form2033DProvisions(input: MovementsInput): ForMillesime<{ lines: Euros<'680' | '682' | '684' | '686'> }> {
  return held(input.millesime, SOURCES_2033, () => movements(input, ['680', '682', '684', '686'], D33.provisions))
}

/** 2033-D-SD, cadre I-B, amortissements dérogatoires: totals 770 (dotations) and 775 (reprises). */
export function form2033DDerogatoryDepreciation(input: { millesime: number; dotationsCents: number[]; reprisesCents: number[] }): ForMillesime<{ lines: Euros<'770' | '775'> }> {
  return held(input.millesime, SOURCES_2033, () => {
    const r = D33.amortissementsDerogatoires({ dotationsIn: amounts(input.dotationsCents, 'dotationsCents'), reprisesIn: amounts(input.reprisesCents, 'reprisesCents') })
    return { lines: { '770': euros(r.ligne770), '775': euros(r.ligne775) } }
  })
}

/** 2033-D-SD, cadre I-C: total 780 of the non-deductible provisions and accrued charges, carried to line 322 of the 2033-B-SD. */
export function form2033DNonDeductibleProvisions(input: { millesime: number; dotationsCents: number[] }): ForMillesime<{ lines: Euros<'780'> }> {
  return held(input.millesime, SOURCES_2033, () => ({ lines: { '780': euros(D33.provisionsNonDeductibles({ dotationsIn: amounts(input.dotationsCents, 'dotationsCents') }).ligne780) } }))
}

export interface DeficitsFollowUp<K extends string> {
  lines: Euros<K>
  /** More deficits imputed than were left to carry forward. */
  excessImputation: boolean
}

/** 2033-D-SD, cadre II, déficits reportables: 984 (982 + 982 bis − 983) and 870 (984 + 860). */
export function form2033DDeficits(input: { millesime: number; boxes: Boxes<'982' | '982 bis' | '983' | '860'> }): ForMillesime<DeficitsFollowUp<'984' | '870'>> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-D-SD (II)', input.boxes, [['982', '982 bis', '983', '860']])
    const r = D33.deficitsReportables({ ligne982In: b.one('982'), ligne982BisIn: b.one('982 bis'), ligne983In: b.one('983'), ligne860In: b.one('860') })
    return { lines: { '984': euros(r.ligne984), '870': euros(r.ligne870) }, excessImputation: r.imputationExcessive }
  })
}

// ---------------------------------------------------------------- 2033-E-SD, 2059-E-SD

export interface ValueAdded<K extends string> {
  lines: Euros<K>
  /** Amount to carry to cadre C of forms 1329-AC and 1329-DEF: the taxable value added, 0 when negative. */
  carriedToCadreC: number
  /** The chiffre d'affaires of reference is above 152 500 €: form 1330-CVAE-SD is due. */
  cvaeReturnDue: boolean
}

const E33_TURNOVER = ['108', '118', '119'] as const
const E33_OTHER_INCOME = ['115', '143', '113', '111', '153'] as const
const E33_CHARGES = ['121', '145', '125', '310', '133', '148', '128', '135', '150'] as const

/** 2033-E-SD: totals 106, 144, 152 and value added 137 (total 1 + total 2 − total 3). Box 310 is the rents line (146 in the notice). */
export function form2033EValueAdded(input: {
  millesime: number
  boxes: Boxes<(typeof E33_TURNOVER | typeof E33_OTHER_INCOME | typeof E33_CHARGES)[number] | '117'>
}): ForMillesime<ValueAdded<'106' | '144' | '152' | '137'>> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-E-SD', input.boxes, [E33_TURNOVER, E33_OTHER_INCOME, E33_CHARGES, ['117']])
    const r = E33.valeurAjoutee({ chiffreDAffairesIn: b.list(E33_TURNOVER), autresProduitsIn: b.list(E33_OTHER_INCOME), chargesIn: b.list(E33_CHARGES), ligne117In: b.one('117') })
    return {
      lines: { '106': euros(r.ligne106), '144': euros(r.ligne144), '152': euros(r.ligne152), '137': euros(r.ligne137) },
      carriedToCadreC: euros(r.reportCadreC),
      cvaeReturnDue: r.depot1330Cvae,
    }
  })
}

const E59_TURNOVER = ['OA', 'OK', 'OL'] as const
const E59_OTHER_INCOME = ['OH', 'OE', 'OF', 'OD', 'XT'] as const
const E59_CHARGES = ['ON', 'OQ', 'OR', 'OS', 'OZ', 'OW', 'OU', 'O9', 'OY'] as const

/** 2059-E-SD: totals OX, OM, OJ and value added OG (total 1 + total 2 − total 3). */
export function form2059EValueAdded(input: {
  millesime: number
  boxes: Boxes<(typeof E59_TURNOVER | typeof E59_OTHER_INCOME | typeof E59_CHARGES)[number] | 'SA'>
}): ForMillesime<ValueAdded<'OX' | 'OM' | 'OJ' | 'OG'>> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2059-E-SD', input.boxes, [E59_TURNOVER, E59_OTHER_INCOME, E59_CHARGES, ['SA']])
    const r = E59.valeurAjoutee({ chiffreDAffairesIn: b.list(E59_TURNOVER), autresProduitsIn: b.list(E59_OTHER_INCOME), chargesIn: b.list(E59_CHARGES), ligneSaIn: b.one('SA') })
    return {
      lines: { OX: euros(r.ligneOx), OM: euros(r.ligneOm), OJ: euros(r.ligneOj), OG: euros(r.ligneOg) },
      carriedToCadreC: euros(r.reportCadreC),
      cvaeReturnDue: r.depot1330Cvae,
    }
  })
}

// ---------------------------------------------------------------- 2033-F/G-SD, 2059-F/G-SD

export interface CapitalInput {
  millesime: number
  /** Number of associates and of their shares: legal persons, natural persons. */
  legalHolders: number
  legalShares: number
  naturalHolders: number
  naturalShares: number
  /** Share of the capital held by each associate, in hundredths of a percent (10 % = 1000). */
  holdingsHundredths?: number[]
}

export interface Capital {
  /** Total of the associates (905 or P5) and of the shares (906 or P6). */
  totalHolders: number
  totalShares: number
  /** For each holding: at least 10 %, the associate is listed in cadre I or II. */
  listed: boolean[]
}

const capital = (totalHolders: bigint, totalShares: bigint, listed: readonly boolean[]): Capital => ({
  totalHolders: Number(totalHolders),
  totalShares: Number(totalShares),
  listed: [...listed],
})

/** 2033-F-SD, composition du capital social: 905 (901 + 903), 906 (902 + 904), and who holds 10 % at least. */
export function form2033FCapital(input: CapitalInput): ForMillesime<Capital> {
  return held(input.millesime, SOURCES_2033, () => {
    const r = F33.compositionDuCapital({
      ligne901In: shares(input.legalHolders, 'legalHolders'),
      ligne902In: shares(input.legalShares, 'legalShares'),
      ligne903In: shares(input.naturalHolders, 'naturalHolders'),
      ligne904In: shares(input.naturalShares, 'naturalShares'),
      detentionsIn: (input.holdingsHundredths ?? []).map((h, i) => holding(h, `holdingsHundredths[${i}]`)),
    })
    return capital(r.ligne905, r.ligne906, r.aLister)
  })
}

/** 2059-F-SD, composition du capital social: P5 (P1 + P2), P6 (P3 + P4), and who holds 10 % at least. */
export function form2059FCapital(input: CapitalInput): ForMillesime<Capital> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = F59.compositionDuCapital({
      ligneP1In: shares(input.legalHolders, 'legalHolders'),
      ligneP3In: shares(input.legalShares, 'legalShares'),
      ligneP2In: shares(input.naturalHolders, 'naturalHolders'),
      ligneP4In: shares(input.naturalShares, 'naturalShares'),
      detentionsIn: (input.holdingsHundredths ?? []).map((h, i) => holding(h, `holdingsHundredths[${i}]`)),
    })
    return capital(r.ligneP5, r.ligneP6, r.aLister)
  })
}

export interface Subsidiaries {
  /** For each holding: 10 % of the capital at least, held directly, the company is listed. */
  listed: boolean[]
  /** Number of subsidiaries listed (box 905 of the 2033-G-SD, P5 of the 2059-G-SD). */
  count: number
}

/** 2033-G-SD, filiales et participations: the companies held directly at 10 % at least and their number (905). */
export function form2033GSubsidiaries(input: { millesime: number; holdingsHundredths: number[] }): ForMillesime<Subsidiaries> {
  return held(input.millesime, SOURCES_2033, () => {
    const r = G33.filialesEtParticipations({ detentionsIn: input.holdingsHundredths.map((h, i) => holding(h, `holdingsHundredths[${i}]`)) })
    return { listed: [...r.aDeclarer], count: Number(r.ligne905) }
  })
}

/** 2059-G-SD, filiales et participations: the companies held directly at 10 % at least and their number (P5). */
export function form2059GSubsidiaries(input: { millesime: number; holdingsHundredths: number[] }): ForMillesime<Subsidiaries> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = G59.filialesEtParticipations({ detentionsIn: input.holdingsHundredths.map((h, i) => holding(h, `holdingsHundredths[${i}]`)) })
    return { listed: [...r.aDeclarer], count: Number(r.ligneP5) }
  })
}

// ---------------------------------------------------------------- 2050-SD to 2053-SD

const T2050_FIXED_GROSS = ['AB', 'CX', 'AF', 'AH', 'AJ', 'AL', 'AN', 'AP', 'AR', 'AT', 'AV', 'CS', 'CU', 'BB', 'BD', 'BF', 'BH'] as const
const T2050_FIXED_DEPRECIATION = ['AC', 'CQ', 'AG', 'AI', 'AK', 'AM', 'AO', 'AQ', 'AS', 'AU', 'AW', 'CT', 'CV', 'BC', 'BE', 'BG', 'BI'] as const
const T2050_CURRENT_GROSS = ['BL', 'BN', 'BP', 'BR', 'BT', 'BV', 'BX', 'BZ', 'CB', 'CD', 'CF', 'CH'] as const
const T2050_CURRENT_DEPRECIATION = ['BM', 'BO', 'BQ', 'BS', 'BU', 'BW', 'BY', 'CA', 'CC', 'CE', 'CG', 'CI'] as const
const T2050_OTHER = ['AA', 'CW', 'CM', 'CN'] as const
type T2050In = (typeof T2050_FIXED_GROSS | typeof T2050_FIXED_DEPRECIATION | typeof T2050_CURRENT_GROSS | typeof T2050_CURRENT_DEPRECIATION | typeof T2050_OTHER)[number]

/** 2050-SD, bilan actif: totals BJ, BK (II), CJ, CK (III), CO and 1A (I to VI), and the net grand total. */
export function form2050Assets(input: { millesime: number; boxes: Boxes<T2050In> }): ForMillesime<{ lines: Euros<'BJ' | 'BK' | 'CJ' | 'CK' | 'CO' | '1A'>; netTotal: number }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2050-SD', input.boxes, [T2050_FIXED_GROSS, T2050_FIXED_DEPRECIATION, T2050_CURRENT_GROSS, T2050_CURRENT_DEPRECIATION, T2050_OTHER])
    const r = T2050.bilanActif({
      ligneAaIn: b.one('AA'),
      actifImmobiliseBrutIn: b.list(T2050_FIXED_GROSS),
      actifImmobiliseAmortissementsIn: b.list(T2050_FIXED_DEPRECIATION),
      actifCirculantBrutIn: b.list(T2050_CURRENT_GROSS),
      actifCirculantAmortissementsIn: b.list(T2050_CURRENT_DEPRECIATION),
      ligneCwIn: b.one('CW'),
      ligneCmIn: b.one('CM'),
      ligneCnIn: b.one('CN'),
    })
    return {
      lines: { BJ: euros(r.ligneBj), BK: euros(r.ligneBk), CJ: euros(r.ligneCj), CK: euros(r.ligneCk), CO: euros(r.ligneCo), '1A': euros(r.ligne1a) },
      netTotal: euros(r.netTotalGeneral),
    }
  })
}

const T2051_EQUITY = ['DA', 'DB', 'DC', 'DD', 'DE', 'DF', 'DG', 'DH', 'DI', 'DJ', 'DK'] as const
const T2051_OTHER_EQUITY = ['DM', 'DN'] as const
const T2051_PROVISIONS = ['DP', 'DQ'] as const
const T2051_DEBTS = ['DS', 'DT', 'DU', 'DV', 'D1', 'DW', 'DX', 'DY', 'DZ', 'EA', 'EB'] as const
type T2051In = (typeof T2051_EQUITY | typeof T2051_OTHER_EQUITY | typeof T2051_PROVISIONS | typeof T2051_DEBTS)[number] | 'ED'

/** 2051-SD, bilan passif: totals DL (I), DO (II), DR (III), EC (IV), EE (I to V), compared with the net total of the assets. */
export function form2051Liabilities(input: {
  millesime: number
  boxes: Boxes<T2051In>
  /** Net grand total of the 2050-SD, in cents. */
  netAssetsCents: number
}): ForMillesime<{ lines: Euros<'DL' | 'DO' | 'DR' | 'EC' | 'EE'>; balanced: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2051-SD', input.boxes, [T2051_EQUITY, T2051_OTHER_EQUITY, T2051_PROVISIONS, T2051_DEBTS, ['ED']])
    const r = T2051.bilanPassif({
      capitauxPropresIn: b.list(T2051_EQUITY),
      autresFondsPropresIn: b.list(T2051_OTHER_EQUITY),
      provisionsIn: b.list(T2051_PROVISIONS),
      dettesIn: b.list(T2051_DEBTS),
      ligneEdIn: b.one('ED'),
      totalNetActifIn: money(input.netAssetsCents, 'netAssetsCents'),
    })
    return { lines: { DL: euros(r.ligneDl), DO: euros(r.ligneDo), DR: euros(r.ligneDr), EC: euros(r.ligneEc), EE: euros(r.ligneEe) }, balanced: r.equilibre }
  })
}

const T2052_SALES_FRANCE = ['FA', 'FD', 'FG'] as const
const T2052_SALES_EXPORT = ['FB', 'FE', 'FH'] as const
const T2052_OTHER_INCOME = ['FM', 'FN', 'FO', 'FP', 'F1', 'FQ'] as const
const T2052_CHARGES = ['FS', 'FT', 'FU', 'FV', 'FW', 'FX', 'FY', 'FZ', 'GA', 'GB', 'GC', 'GD', 'G1', 'GE'] as const
const T2052_FINANCIAL_INCOME = ['GJ', 'GK', 'GL', 'GM', 'GN', 'GO', 'G2'] as const
const T2052_FINANCIAL_CHARGES = ['GQ', 'GR', 'GS', 'G3', 'GT'] as const
type T2052In =
  | (typeof T2052_SALES_FRANCE | typeof T2052_SALES_EXPORT | typeof T2052_OTHER_INCOME | typeof T2052_CHARGES | typeof T2052_FINANCIAL_INCOME | typeof T2052_FINANCIAL_CHARGES)[number]
  | 'GH'
  | 'GI'
type T2052Out = 'FC' | 'FF' | 'FI' | 'FJ' | 'FK' | 'FL' | 'FR' | 'GF' | 'GG' | 'GP' | 'GU' | 'GV' | 'GW'

/** 2052-SD, compte de résultat: sales totals (FC, FF, FI, FJ, FK, FL), FR, GF, GG, GP, GU, GV and the résultat courant avant impôts GW. */
export function form2052IncomeStatement(input: { millesime: number; boxes: Boxes<T2052In> }): ForMillesime<{ lines: Euros<T2052Out> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2052-SD', input.boxes, [T2052_SALES_FRANCE, T2052_SALES_EXPORT, T2052_OTHER_INCOME, T2052_CHARGES, T2052_FINANCIAL_INCOME, T2052_FINANCIAL_CHARGES, ['GH', 'GI']])
    const r = T2052.compteDeResultat({
      ventesFranceIn: b.list(T2052_SALES_FRANCE),
      ventesExportIn: b.list(T2052_SALES_EXPORT),
      autresProduitsDExploitationIn: b.list(T2052_OTHER_INCOME),
      chargesDExploitationIn: b.list(T2052_CHARGES),
      ligneGhIn: b.one('GH'),
      ligneGiIn: b.one('GI'),
      produitsFinanciersIn: b.list(T2052_FINANCIAL_INCOME),
      chargesFinancieresIn: b.list(T2052_FINANCIAL_CHARGES),
    })
    const [fc, ff, fi] = r.totauxDesVentes.map(euros)
    return {
      lines: {
        FC: fc, FF: ff, FI: fi, FJ: euros(r.ligneFj), FK: euros(r.ligneFk), FL: euros(r.ligneFl), FR: euros(r.ligneFr), GF: euros(r.ligneGf),
        GG: euros(r.ligneGg), GP: euros(r.ligneGp), GU: euros(r.ligneGu), GV: euros(r.ligneGv), GW: euros(r.ligneGw),
      },
    }
  })
}

/** 2053-SD, compte de résultat (suite): exceptional result HI, total income HL, total charges HM, profit or loss HN (signed). */
export function form2053Result(input: {
  millesime: number
  boxes: Boxes<'FR' | 'GH' | 'GP' | 'GF' | 'GI' | 'GU' | 'HD' | 'HH' | 'HJ' | 'HK'>
}): ForMillesime<{ lines: Euros<'HI' | 'HL' | 'HM' | 'HN'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2053-SD', input.boxes, [['FR', 'GH', 'GP', 'GF', 'GI', 'GU', 'HD', 'HH', 'HJ', 'HK']])
    const r = T2053.beneficeOuPerte({
      ligneFrIn: b.one('FR'), ligneGhIn: b.one('GH'), ligneGpIn: b.one('GP'), ligneGfIn: b.one('GF'), ligneGiIn: b.one('GI'),
      ligneGuIn: b.one('GU'), ligneHdIn: b.one('HD'), ligneHhIn: b.one('HH'), ligneHjIn: b.one('HJ'), ligneHkIn: b.one('HK'),
    })
    return { lines: { HI: euros(r.ligneHi), HL: euros(r.ligneHl), HM: euros(r.ligneHm), HN: euros(r.ligneHn) } }
  })
}

// ---------------------------------------------------------------- 2058-A-SD

const A58_XE = ['WD', 'WE', 'WF', 'WG', 'RA'] as const
const A58_XW = ['WI', 'WJ', 'XX', 'XZ'] as const
const A58_K7 = ['WL', 'L7'] as const
const A58_REINTEGRATIONS = ['XY', 'I7', 'I8', 'ZN', 'WN', 'WO', 'XR', 'WQ', 'Y1', 'Y3'] as const
const A58_XF = ['HT', 'L2', 'L5', '0V', 'K3', 'PA', 'PP', '1F', 'XC', 'PC', 'PB'] as const
const A58_DEDUCTIONS = ['WT', 'WU', 'WV', 'WH', 'WP', 'WW', 'XB', 'I6', 'WZ', 'XA', 'ZX', 'ZY', 'XD', 'XS', 'XG', 'Y2'] as const
type A58In = (typeof A58_XE | typeof A58_XW | typeof A58_K7 | typeof A58_REINTEGRATIONS | typeof A58_XF | typeof A58_DEDUCTIONS)[number] | 'WB'

export interface Form2058A {
  lines: Euros<'WA' | 'XE' | 'XW' | 'K7' | 'WR' | 'WS' | 'XF' | 'XH' | 'XI' | 'XJ' | 'ZL' | 'XL' | 'XN' | 'XO'>
  /** Most that can be carried back: the previous profit within 1 000 000 €. */
  carryBackCeiling: number
  /** Most that the profit can absorb, in cents before rounding: 1 000 000 € plus 50 % of the profit above. */
  imputationCeilingCents: number
}

/**
 * 2058-A-SD, détermination du résultat fiscal: WA or WS, the sub-totals XE
 * (WD, WE, WF, WG, RA), XW (WI, WJ, XX, XZ), K7 (WL, L7) and XF (the
 * exemption boxes), total I (WR), total II (XH), the result before deficits
 * (XI or XJ), the carry-back ZL, the earlier deficits imputed XL and the tax
 * result (XN or XO). XA is the net deduction of the régime des sociétés
 * mères (the quote-part 2A is not a box of its own here).
 */
export function form2058ATaxResult(input: TaxResultInput<A58In>): ForMillesime<Form2058A> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-A-SD', input.boxes, [A58_XE, A58_XW, A58_K7, A58_REINTEGRATIONS, A58_XF, A58_DEDUCTIONS, ['WB']])
    const r = A58.resultatFiscal({
      resultatComptableIn: money(input.accountingResultCents, 'accountingResultCents'),
      ligneWbIn: b.one('WB'),
      chargesNonAdmisesIn: b.list(A58_XE),
      provisionsAmendesChargesFinancieresIn: b.list(A58_XW),
      quotesPartsIn: b.list(A58_K7),
      autresReintegrationsIn: b.list(A58_REINTEGRATIONS),
      abattementsEtExonerationsIn: b.list(A58_XF),
      autresDeductionsIn: b.list(A58_DEDUCTIONS),
      reportEnArriereDemandeIn: money(input.carryBackRequestedCents ?? 0, 'carryBackRequestedCents'),
      beneficeExercicePrecedentIn: money(input.previousYearProfitCents ?? 0, 'previousYearProfitCents'),
      deficitsAnterieursIn: money(input.earlierDeficitsCents ?? 0, 'earlierDeficitsCents'),
    })
    return {
      lines: {
        WA: euros(r.ligneWa), XE: euros(r.ligneXe), XW: euros(r.ligneXw), K7: euros(r.ligneK7), WR: euros(r.ligneWr), WS: euros(r.ligneWs), XF: euros(r.ligneXf),
        XH: euros(r.ligneXh), XI: euros(r.ligneXi), XJ: euros(r.ligneXj), ZL: euros(r.ligneZl), XL: euros(r.ligneXl), XN: euros(r.ligneXn), XO: euros(r.ligneXo),
      },
      carryBackCeiling: euros(r.plafondReportEnArriere),
      imputationCeilingCents: cents(r.plafondImputation),
    }
  })
}

// ---------------------------------------------------------------- 2058-B-SD, 2058-C-SD

/** 2058-B-SD, cadre I, suivi des déficits: K5 (XB + XL), K6 (K4 + K4 bis − K5), YJ (XO), YK (K6 + YJ). */
export function form2058BDeficits(input: { millesime: number; boxes: Boxes<'K4' | 'K4 bis' | 'XB' | 'XL' | 'XO'> }): ForMillesime<DeficitsFollowUp<'K5' | 'K6' | 'YJ' | 'YK'>> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-B-SD (I)', input.boxes, [['K4', 'K4 bis', 'XB', 'XL', 'XO']])
    const r = B58.suiviDesDeficits({ ligneK4In: b.one('K4'), ligneK4BisIn: b.one('K4 bis'), ligneXbIn: b.one('XB'), ligneXlIn: b.one('XL'), ligneXoIn: b.one('XO') })
    return { lines: { K5: euros(r.ligneK5), K6: euros(r.ligneK6), YJ: euros(r.ligneYj), YK: euros(r.ligneYk) }, excessImputation: r.imputationExcessive }
  })
}

const B58_DOTATIONS = ['ZV', '8X', '8Z', '9B', '9D', '9F', '9H', '9K', '9M', '9P', '9S'] as const
const B58_REPRISES = ['ZW', '8Y', '9A', '9C', '9E', '9G', '9J', '9L', '9N', '9R', '9T'] as const

/** 2058-B-SD, cadre III: totals YN (dotations ZV to 9S, carried to WI of the 2058-A-SD) and YO (reprises ZW to 9T, carried to WU). */
export function form2058BNonDeductibleProvisions(input: {
  millesime: number
  boxes: Boxes<(typeof B58_DOTATIONS | typeof B58_REPRISES)[number]>
}): ForMillesime<{ lines: Euros<'YN' | 'YO'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-B-SD (III)', input.boxes, [B58_DOTATIONS, B58_REPRISES])
    const r = B58.provisionsNonDeductibles({ dotationsIn: b.list(B58_DOTATIONS), reprisesIn: b.list(B58_REPRISES) })
    return { lines: { YN: euros(r.ligneYn), YO: euros(r.ligneYo) } }
  })
}

const C58_ORIGINS = ['0C', '0D', '0E'] as const
const C58_ALLOCATIONS = ['ZB', 'ZD', 'ZE', 'ZF', 'ZG'] as const

/** 2058-C-SD, affectation du résultat: total I (0F: 0C, 0D, 0E), total II (ZH: ZB, ZD, ZE, ZF, ZG), which must be equal. */
export function form2058CAllocation(input: {
  millesime: number
  boxes: Boxes<(typeof C58_ORIGINS | typeof C58_ALLOCATIONS)[number]>
}): ForMillesime<{ lines: Euros<'0F' | 'ZH'>; totalsEqual: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-C-SD', input.boxes, [C58_ORIGINS, C58_ALLOCATIONS])
    const r = C58.affectationDuResultat({ originesIn: b.list(C58_ORIGINS), affectationsIn: b.list(C58_ALLOCATIONS) })
    return { lines: { '0F': euros(r.ligne0f), ZH: euros(r.ligneZh) }, totalsEqual: r.totauxEgaux }
  })
}

const C58_EXTERNAL = ['YT', 'XQ', 'YU', 'SS', 'YV', 'ST'] as const
const C58_TAXES = ['YW', '9Z'] as const

/** 2058-C-SD, détail des postes: ZJ (line FW of the 2052-SD: YT, XQ, YU, SS, YV, ST) and YX (line FX: YW, 9Z). */
export function form2058CDetail(input: { millesime: number; boxes: Boxes<(typeof C58_EXTERNAL | typeof C58_TAXES)[number]> }): ForMillesime<{ lines: Euros<'ZJ' | 'YX'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-C-SD', input.boxes, [C58_EXTERNAL, C58_TAXES])
    const r = C58.detailDesPostes({ autresAchatsEtChargesExternesIn: b.list(C58_EXTERNAL), impotsEtTaxesIn: b.list(C58_TAXES) })
    return { lines: { ZJ: euros(r.ligneZj), YX: euros(r.ligneYx) } }
  })
}

// ---------------------------------------------------------------- 2065-SD, 2065 bis-SD

export interface FormContribution {
  /** The chiffre d'affaires reaches the threshold of the contribution. */
  liable: boolean
  /** Rate in percent (20.6 for 20,6 %). */
  ratePercent: number
  /** Base in whole euros: the average of the two years. */
  base: number
  /** FormContribution in whole euros, 0 when not liable. */
  contribution: number
}

const percent = (d: R.Decimal): number => Number((d.num * 100_000_000n) / d.den) / 1_000_000

/**
 * 2065-SD, cadre F: contribution exceptionnelle sur les bénéfices des grandes
 * entreprises, as its notice computes it. Rate on the higher chiffre
 * d'affaires of the two years: none up to 1 Md€, 20,6 % smoothed between 1
 * and 1,1 Md€, 20,6 % up to 3 Mds€, smoothed to 41,2 % between 3 and 3,1
 * Mds€, 41,2 % from there. Base: the average of the impôt sur les sociétés of
 * the two years.
 */
export function form2065ExceptionalContribution(input: {
  millesime: number
  turnoverCents: number
  previousTurnoverCents: number
  corporateTaxCents: number
  previousCorporateTaxCents: number
}): ForMillesime<FormContribution> {
  return held(input.millesime, SOURCES_2065, () => {
    const r = D2065.contributionExceptionnelleGrandesEntreprises({
      chiffreDAffairesExerciceIn: money(input.turnoverCents, 'turnoverCents'),
      chiffreDAffairesExercicePrecedentIn: money(input.previousTurnoverCents, 'previousTurnoverCents'),
      impotExerciceIn: money(input.corporateTaxCents, 'corporateTaxCents'),
      impotExercicePrecedentIn: money(input.previousCorporateTaxCents, 'previousCorporateTaxCents'),
    })
    return { liable: r.redevable, ratePercent: percent(r.taux), base: euros(r.base), contribution: euros(r.contribution) }
  })
}

/** 2065-SD, cadre I: contribution of the large shipping companies under the tonnage tax, 12 % of the average operating result of the two years, from 1 Md€ of chiffre d'affaires. */
export function form2065MaritimeContribution(input: {
  millesime: number
  turnoverCents: number
  operatingResultCents: number
  previousOperatingResultCents: number
}): ForMillesime<FormContribution> {
  return held(input.millesime, SOURCES_2065, () => {
    const r = D2065.contributionTransportMaritime({
      chiffreDAffairesIn: money(input.turnoverCents, 'turnoverCents'),
      resultatExploitationExerciceIn: money(input.operatingResultCents, 'operatingResultCents'),
      resultatExploitationExercicePrecedentIn: money(input.previousOperatingResultCents, 'previousOperatingResultCents'),
    })
    return { liable: r.redevable, ratePercent: percent(r.taux), base: euros(r.base), contribution: euros(r.contribution) }
  })
}

const BIS_DISTRIBUTIONS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

/** 2065 bis-SD, cadre G: montant des revenus répartis, total of lines a to h. */
export function form2065BisDistributions(input: { millesime: number; boxes: Boxes<(typeof BIS_DISTRIBUTIONS)[number]> }): ForMillesime<{ total: number }> {
  return held(input.millesime, SOURCES_2065, () => {
    const b = reader('2065 bis-SD (G)', input.boxes, [BIS_DISTRIBUTIONS])
    return { total: euros(Bis2065.repartitionDesDistributions({ distributionsIn: b.list(BIS_DISTRIBUTIONS) }).totalAAH) }
  })
}

/** 2065 bis-SD, cadre J (régime simplifié), for one rate (0 %, 15 % or 19 %): long-term loss left to carry forward, opening − imputed + realised. */
export function form2065BisLongTermLosses(input: {
  millesime: number
  openingCents: number
  imputedCents: number
  realisedCents: number
}): ForMillesime<{ carriedForward: number; excessImputation: boolean }> {
  return held(input.millesime, SOURCES_2065, () => {
    const r = Bis2065.moinsValuesALongTerme({
      aLOuvertureIn: money(input.openingCents, 'openingCents'),
      imputeeIn: money(input.imputedCents, 'imputedCents'),
      realiseeIn: money(input.realisedCents, 'realisedCents'),
    })
    return { carriedForward: euros(r.restantAReporter), excessImputation: r.imputationExcessive }
  })
}
