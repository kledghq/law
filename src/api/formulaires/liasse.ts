/**
 * Liasse fiscale of the companies at the impôt sur les sociétés, millésimes
 * 2025 and 2026: the arithmetic printed on the declaration n° 2065-SD, its annexe
 * 2065 bis-SD, the tables 2033-A-SD to 2033-G-SD (régime simplifié) and the
 * tables 2050-SD to 2059-G-SD (régime réel normal), and in their notices.
 *
 * Inputs: the value of each box in integer cents, keyed
 * by the code printed on the form ('010', 'WA'; the slashed zero of the form
 * is a zero: 'ØC' is '0C'). A box left out counts for 0; a code the table
 * does not take throws. Outputs: whole euros, as the tables take them, keyed
 * the same way. Every amount is rounded to the nearest euro (0,50 € counts
 * for 1 €) before the totals, which add the rounded amounts.
 */

import * as R from '@kledg/catala-runtime'
import { cents, count, day, iso, money, type LawSource } from '../commun/common.js'
import { percentOf } from '../commun/decimals.js'
import type { ForMillesime } from './formulaires.js'
import * as A33 from '../../generated/F2033_2026_2033_a.js'
import * as B33 from '../../generated/F2033_2026_2033_b.js'
import * as C33 from '../../generated/F2033_2026_2033_c.js'
import * as D33 from '../../generated/F2033_2026_2033_d.js'
import * as E33 from '../../generated/F2033_2026_2033_e.js'
import * as F33 from '../../generated/F2033_2026_2033_f.js'
import * as G33 from '../../generated/F2033_2026_2033_g.js'
import * as T2050 from '../../generated/F2050_2026_2050.js'
import * as T2051 from '../../generated/F2050_2026_2051.js'
import * as T2052 from '../../generated/F2050_2026_2052.js'
import * as T2053 from '../../generated/F2050_2026_2053.js'
import * as T2054 from '../../generated/F2050_2026_2054.js'
import * as Bis2054 from '../../generated/F2050_2026_2054_bis.js'
import * as T2055 from '../../generated/F2050_2026_2055.js'
import * as T2056 from '../../generated/F2050_2026_2056.js'
import * as T2057 from '../../generated/F2050_2026_2057.js'
import * as A58 from '../../generated/F2050_2026_2058_a.js'
import * as B58 from '../../generated/F2050_2026_2058_b.js'
import * as C58 from '../../generated/F2050_2026_2058_c.js'
import * as A59 from '../../generated/F2050_2026_2059_a.js'
import * as B59 from '../../generated/F2050_2026_2059_b.js'
import * as C59 from '../../generated/F2050_2026_2059_c.js'
import * as D59 from '../../generated/F2050_2026_2059_d.js'
import * as E59 from '../../generated/F2050_2026_2059_e.js'
import * as F59 from '../../generated/F2050_2026_2059_f.js'
import * as G59 from '../../generated/F2050_2026_2059_g.js'
import * as D2065 from '../../generated/F2065_2026_2065.js'
import * as Bis2065 from '../../generated/F2065_2026_2065_bis.js'
// Millésime 2025: the same scopes, with the boxes of that year.
import * as A33_25 from '../../generated/F2033_2025_2033_a.js'
import * as B33_25 from '../../generated/F2033_2025_2033_b.js'
import * as C33_25 from '../../generated/F2033_2025_2033_c.js'
import * as D33_25 from '../../generated/F2033_2025_2033_d.js'
import * as E33_25 from '../../generated/F2033_2025_2033_e.js'
import * as F33_25 from '../../generated/F2033_2025_2033_f.js'
import * as G33_25 from '../../generated/F2033_2025_2033_g.js'
import * as T2050_25 from '../../generated/F2050_2025_2050.js'
import * as T2051_25 from '../../generated/F2050_2025_2051.js'
import * as T2052_25 from '../../generated/F2050_2025_2052.js'
import * as T2053_25 from '../../generated/F2050_2025_2053.js'
import * as T2054_25 from '../../generated/F2050_2025_2054.js'
import * as Bis2054_25 from '../../generated/F2050_2025_2054_bis.js'
import * as T2055_25 from '../../generated/F2050_2025_2055.js'
import * as T2056_25 from '../../generated/F2050_2025_2056.js'
import * as T2057_25 from '../../generated/F2050_2025_2057.js'
import * as A58_25 from '../../generated/F2050_2025_2058_a.js'
import * as B58_25 from '../../generated/F2050_2025_2058_b.js'
import * as C58_25 from '../../generated/F2050_2025_2058_c.js'
import * as A59_25 from '../../generated/F2050_2025_2059_a.js'
import * as B59_25 from '../../generated/F2050_2025_2059_b.js'
import * as C59_25 from '../../generated/F2050_2025_2059_c.js'
import * as D59_25 from '../../generated/F2050_2025_2059_d.js'
import * as E59_25 from '../../generated/F2050_2025_2059_e.js'
import * as F59_25 from '../../generated/F2050_2025_2059_f.js'
import * as G59_25 from '../../generated/F2050_2025_2059_g.js'
import * as Bis2065_25 from '../../generated/F2065_2025_2065_bis.js'
import * as D2065_25 from '../../generated/F2065_2025_2065.js'
import * as Cgi219 from '../../generated/Cgi_219.js'
import { FORM_BOX_LABEL_PARTS } from './liasse-libelles.js'

const DGFIP = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'

const SOURCES_2033: Record<number, LawSource[]> = {
  2025: [
    { label: 'Liasse n° 2033-SD 2025 (cerfa n° 15948*07), tableaux n° 2033-A-SD à 2033-G-SD', url: `${DGFIP}2033-sd/2025/2033-sd_5015.pdf` },
    { label: 'Notice n° 2033-NOT-SD 2025 (n° 50448#27)', url: `${DGFIP}2033-sd/2025/2033-sd_5016.pdf` },
  ],
  2026: [
    { label: 'Liasse n° 2033-SD 2026 (cerfa n° 15948*08), tableaux n° 2033-A-SD à 2033-G-SD', url: `${DGFIP}2033-sd/2026/2033-sd_5394.pdf` },
    { label: 'Notice n° 2033-NOT-SD 2026 (n° 50448#28)', url: `${DGFIP}2033-sd/2026/2033-sd_5395.pdf` },
  ],
}
const SOURCES_2050: Record<number, LawSource[]> = {
  2025: [
    { label: 'Liasse n° 2050 2025 (cerfa n° 15949*07), tableaux n° 2050-SD à 2059-G-SD', url: `${DGFIP}2050-liasse/2025/2050-liasse_5013.pdf` },
    { label: 'Notice n° 2032-NOT-SD 2025 (n° 50446#27)', url: `${DGFIP}2032-not-sd/2025/2032-not-sd_5014.pdf` },
  ],
  2026: [
    { label: 'Liasse n° 2050 2026 (cerfa n° 15949*08), tableaux n° 2050-SD à 2059-G-SD', url: `${DGFIP}2050-liasse/2026/2050-liasse_5320.pdf` },
    { label: 'Notice n° 2032-NOT-SD 2026 (n° 50446#28)', url: `${DGFIP}2032-not-sd/2026/2032-not-sd_5323.pdf` },
  ],
}
const SOURCES_2065: Record<number, LawSource[]> = {
  2025: [{ label: 'Formulaire n° 2065-SD 2025 (cerfa n° 11084*26), annexe n° 2065 bis-SD et notice', url: `${DGFIP}2065-sd/2025/2065-sd_4994.pdf` }],
  2026: [{ label: 'Formulaire n° 2065-SD 2026 (cerfa n° 11084*28), annexe n° 2065 bis-SD et notice', url: `${DGFIP}2065-sd/2026/2065-sd_5381.pdf` }],
}
/** Cadres F (CES) and I (CTM) of the 2065-SD: first printed on the millésime 2026 (exercices closed from 31 December 2025). */
const SOURCES_2065_CONTRIBUTIONS: Record<number, LawSource[]> = { 2026: SOURCES_2065[2026] }

/** The module of the millésime: 2025, else 2026 (held() has checked the millésime is held). */
const pick = <A, B>(millesime: number, m2025: A, m2026: B): A | B => (millesime === 2025 ? m2025 : m2026)

/** Values of the boxes of a table, in cents, by the code printed on the form. */
export type Boxes<K extends string> = Partial<Record<K, number>>
/** Computed boxes of a table, in whole euros, by the code printed on the form. */
export type Euros<K extends string> = Record<K, number>

const euros = (m: bigint) => cents(m) / 100

function held<T>(millesime: number, held: Record<number, LawSource[]>, compute: () => T): ForMillesime<T> {
  const sources = held[millesime]
  if (!sources) return { available: false, millesime }
  return { available: true, millesime, sources, ...compute() }
}

/**
 * A result of a table: the box that holds it and the boxes it adds and
 * subtracts, as the formula printed next to the box says (« 1 – RÉSULTAT
 * D'EXPLOITATION (I – II) | GG »).
 */
export interface ResultBox<K extends string = string> {
  box: K
  plus: readonly string[]
  minus: readonly string[]
}

/** Every box of a table on the millésime: those it takes, then those it computes, in the order of the form. */
const boxList = (...groups: readonly (readonly string[])[]): string[] => [...new Set(groups.flat())]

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

/**
 * A "dont" box: a part of the amount of another box (a renvoi, a « dont »
 * printed beside a line), as the declarant gives it, rounded to the euro.
 */
export interface PartOfBox<K extends string = string> {
  box: K
  /** Its amount, in whole euros. */
  amount: number
  /** The boxes it is part of: added, or subtracted when written '-CT'. */
  partOf: readonly string[]
  /** The amount of those boxes, in whole euros. */
  partOfAmount: number
  /** The part does not exceed the box it is part of. */
  within: boolean
}

/** The "dont" boxes of a table: each rounded to the euro, and whether it fits in its box. */
export interface PartsOfBoxes<K extends string> {
  lines: Euros<K>
  parts: PartOfBox<K>[]
  /** Every part fits in its box. */
  allWithin: boolean
}

interface CatalaPart {
  caseDuRenvoi: { tag: string }
  montant: R.Money
  montantDeLaCase: R.Money
  comprise: boolean
}

/** The input name the generated scope gives a box: 'HO' → 'ligneHoIn', '1G' → 'ligne1gIn', 'A10' → 'ligneA10In'. */
const catalaInput = (code: string) => `ligne${code.charAt(0).toUpperCase()}${code.slice(1).toLowerCase()}In`

/**
 * Runs a Catala scope of "dont" boxes (Renvois, DontComposants, CasesDont):
 * `spec` gives, for each box in the order of the form, the boxes it is part
 * of; `value` the amount in cents of a box, the parts and their boxes alike.
 */
function partsOfBoxes<K extends string>(
  spec: Readonly<Record<K, readonly string[]>>,
  value: (code: string) => R.Money,
  run: (input: never) => { renvois: readonly CatalaPart[]; renvoisCompris: boolean },
): PartsOfBoxes<K> {
  const codes = Object.keys(spec) as K[]
  const parents = [...new Set(codes.flatMap((c) => spec[c].map((p) => p.replace(/^-/, ''))))].filter((p) => !(codes as string[]).includes(p))
  const input = Object.fromEntries([...codes, ...parents].map((c) => [catalaInput(c), value(c)]))
  const r = run(input as never)
  const parts = r.renvois.map((p): PartOfBox<K> => {
    const box = p.caseDuRenvoi.tag.replace(/^Ligne/, '') as K
    return { box, amount: euros(p.montant), partOf: spec[box], partOfAmount: euros(p.montantDeLaCase), within: p.comprise }
  })
  return { lines: Object.fromEntries(parts.map((p) => [p.box, p.amount])) as Euros<K>, parts, allWithin: r.renvoisCompris }
}

/** A decimal from a number with at most two decimals (an average workforce, a rate in percent). */
const hundredths = (n: number, name: string): R.Decimal => {
  const h = Math.round(n * 100)
  if (!Number.isFinite(n) || Math.abs(n * 100 - h) > 1e-6 || !Number.isSafeInteger(h)) throw new RangeError(`${name} must have at most two decimals, got ${n}`)
  return new R.Decimal(BigInt(h), 100n)
}
const decimalNumber = (d: R.Decimal): number => Number(d.num) / Number(d.den)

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
  /** The line of the poste « Résultat de l'exercice » among the equity boxes: 136. */
  resultLine: (typeof A33_EQUITY)[number]
  /** Every box of the table on the millésime (taken and computed), in the order of the form; the "dont" boxes of the renvois are not listed. */
  boxes: string[]
  /** The renvois 193, 195, 197, 199, when given. */
  renvois?: PartsOfBoxes<keyof typeof A33_RENVOIS>
  /** 182 and 184, when `fixedAssets` is given. */
  fixedAssets?: Euros<'182' | '184'>
}

/**
 * Renvois (1) to (4) of the 2033-A-SD and the boxes each is part of: 193 in
 * the net financial fixed assets (040 − 042), 197 in the net receivables
 * (068 − 070 + 072 − 074), 199 in the net other receivables (072 − 074), 195
 * in the debts (156 to 175, without the deferred income 174).
 */
export const A33_RENVOIS = {
  '193': ['040', '-042'], '197': ['068', '-070', '072', '-074'], '199': ['072', '-074'], '195': ['156', '164', '166', '172', '173', '175'],
} as const

/**
 * 2033-A-SD, bilan simplifié: totals 044, 048, 096, 098, 110, 112 (assets), 142, 176, 180 (liabilities); `resultLine`: the line of the poste « Résultat de l'exercice » (136).
 * `renvois` (193, 195, 197, 199, in cents): each rounded and checked against the lines of `boxes` that carry it (A33_RENVOIS).
 * `fixedAssets`: renvoi (5), 182 (cost of the fixed assets acquired or created in the exercice) and 184 (sale price of those disposed of, box 584 of the 2033-C-SD).
 */
export function form2033ABalanceSheet(input: {
  millesime: number
  boxes: Boxes<A33In>
  renvois?: Boxes<keyof typeof A33_RENVOIS>
  fixedAssets?: { acquisitionsCostCents: number; disposalsSalePriceCents: number }
}): ForMillesime<Form2033A> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-A-SD', input.boxes, [A33_FIXED_GROSS, A33_FIXED_DEPRECIATION, A33_CURRENT_GROSS, A33_CURRENT_DEPRECIATION, A33_EQUITY, A33_DEBTS, ['154']])
    const r = pick(input.millesime, A33_25, A33).bilanSimplifie({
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
      resultLine: pick(input.millesime, A33_25, A33).resultatDeLExercice({}).ligne.tag.replace(/^Ligne/, '') as (typeof A33_EQUITY)[number],
      boxes: boxList(A33_FIXED_GROSS, ['044'], A33_FIXED_DEPRECIATION, ['048'], A33_CURRENT_GROSS, ['096'], A33_CURRENT_DEPRECIATION, ['098', '110', '112'], A33_EQUITY, ['142', '154', '156'], A33_DEBTS, ['176', '180']),
      ...(input.renvois && {
        renvois: (() => {
          const codes = Object.keys(A33_RENVOIS) as (keyof typeof A33_RENVOIS)[]
          const rv = reader('2033-A-SD (renvois)', input.renvois, [codes])
          const value = (c: string) => ((codes as string[]).includes(c) ? rv.one(c as keyof typeof A33_RENVOIS) : b.one(c as A33In))
          return partsOfBoxes(A33_RENVOIS, value, (i) => (input.millesime === 2025 ? A33_25.renvois(i) : A33.renvois(i)))
        })(),
      }),
      ...(input.fixedAssets && {
        fixedAssets: (() => {
          const f = pick(input.millesime, A33_25, A33).immobilisationsAcquisesEtCedees({
            coutDeRevientDesAcquisitionsIn: money(input.fixedAssets.acquisitionsCostCents, 'fixedAssets.acquisitionsCostCents'),
            ligne584In: money(input.fixedAssets.disposalsSalePriceCents, 'fixedAssets.disposalsSalePriceCents'),
          })
          return { '182': euros(f.ligne182), '184': euros(f.ligne184) }
        })(),
      }),
    }
  })
}

// ---------------------------------------------------------------- 2033-B-SD

const B33_OPERATING_INCOME = ['210', '214', '218', '222', '224', '226', '230'] as const
const B33_OPERATING_CHARGES = ['234', '236', '238', '240', '242', '244', '250', '252', '254', '256', '262'] as const
const B33_OTHER = ['280', '290', '294', '300', '306'] as const
type B33AIn = (typeof B33_OPERATING_INCOME | typeof B33_OPERATING_CHARGES | typeof B33_OTHER)[number]

/** 2033-B-SD, cadre A: totals 232, 264, operating result 270 and profit or loss 310 (signed). */
export function form2033BAccountingResult(input: {
  millesime: number
  boxes: Boxes<B33AIn>
  /** Box 018: the form is filed for the income tax (impôt sur le revenu). */
  incomeTaxReturn?: boolean
}): ForMillesime<{
  /** Box 018 ticked, when `incomeTaxReturn` is given. */
  box018?: boolean
  lines: Euros<'232' | '264' | '270' | '310'>
  /** « 1 – RÉSULTAT D'EXPLOITATION (I – II) | 270 » and « 2 – BÉNÉFICES OU PERTES : Produits (I + III + IV) – Charges (II + V + VI + VII) | 310 ». */
  results: { operating: ResultBox<'270'>; profitOrLoss: ResultBox<'310'> }
  /** Every box of cadre A on the millésime (taken and computed), in the order of the form. */
  boxes: string[]
}> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-B-SD (A)', input.boxes, [B33_OPERATING_INCOME, B33_OPERATING_CHARGES, B33_OTHER])
    const r = pick(input.millesime, B33_25, B33).resultatComptable({
      produitsDExploitationIn: b.list(B33_OPERATING_INCOME),
      chargesDExploitationIn: b.list(B33_OPERATING_CHARGES),
      ligne280In: b.one('280'),
      ligne290In: b.one('290'),
      ligne294In: b.one('294'),
      ligne300In: b.one('300'),
      ligne306In: b.one('306'),
    })
    return {
      lines: { '232': euros(r.ligne232), '264': euros(r.ligne264), '270': euros(r.ligne270), '310': euros(r.ligne310) },
      results: {
        operating: { box: '270' as const, plus: ['232'], minus: ['264'] },
        profitOrLoss: { box: '310' as const, plus: ['232', '280', '290'], minus: ['264', '294', '300', '306'] },
      },
      boxes: boxList(B33_OPERATING_INCOME, ['232'], B33_OPERATING_CHARGES, ['264', '270', '280', '290', '294', '300', '306', '310']),
      ...(input.incomeTaxReturn !== undefined && {
        box018: pick(input.millesime, B33_25, B33).formulaireDeposeAuTitreDeLIR({ impotSurLeRevenuIn: input.incomeTaxReturn }).ligne018,
      }),
    }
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

/** The exemptions and allowances of the 2033-B-SD that make box 342 (CGI art. 44 sexies to 44 septdecies, 217 undecies and duodecies). */
export const B33_EXEMPTIONS = ['987', '986', '989', '127', '138', '991', '181', '345', '344', '992', '993'] as const
/** The « dont » boxes of the 2033-B-SD and the box each is part of: 248 in 330; the exceptional deductions of art. 39 decies to 39 decies G in 350. */
export const B33_PARTS = {
  '248': ['330'], '655': ['350'], '643': ['350'], '645': ['350'], '647': ['350'], '648': ['350'], '641': ['350'], '990': ['350'], '649': ['350'],
} as const

export interface Form2033BTaxResult {
  /** Box 342 from its detail, when `exemptions` is given. */
  exemptions?: Euros<'342'>
  /** The « dont » boxes, when `parts` is given. */
  parts?: PartsOfBoxes<keyof typeof B33_PARTS>
  lines: Euros<'312' | '314' | '352' | '354' | '356' | '360' | '370' | '372'>
  /** Most that can be carried back: the previous profit within 1 000 000 €. */
  carryBackCeiling: number
  /** Most that the profit can absorb, in cents before rounding: 1 000 000 € plus 50 % of the profit above. */
  imputationCeilingCents: number
}

/**
 * 2033-B-SD, cadre B: from the accounting result (312, 314) to the tax result before (352, 354) and after deficits (356, 360, 370, 372).
 * `exemptions` (987 to 993, in cents): box 342 is their sum, each rounded; it is taken among the deductions when `boxes` has no 342.
 * `parts` (248, 655 to 649): each rounded and checked against 330 or 350 of `boxes`.
 */
export function form2033BTaxResult(
  input: TaxResultInput<(typeof B33_REINTEGRATIONS | typeof B33_DEDUCTIONS)[number]> & {
    exemptions?: Boxes<(typeof B33_EXEMPTIONS)[number]>
    parts?: Boxes<keyof typeof B33_PARTS>
  },
): ForMillesime<Form2033BTaxResult> {
  return held(input.millesime, SOURCES_2033, () => {
    const m = pick(input.millesime, B33_25, B33)
    const exemptions = input.exemptions && (() => {
      const e = reader('2033-B-SD (exonérations)', input.exemptions, [B33_EXEMPTIONS])
      return m.exonerationsEtAbattements(Object.fromEntries(B33_EXEMPTIONS.map((c) => [catalaInput(c), e.one(c)])) as never).ligne342 as R.Money
    })()
    const boxes = exemptions !== undefined && input.boxes?.['342'] === undefined ? { ...input.boxes, '342': cents(exemptions) } : input.boxes
    const b = reader('2033-B-SD (B)', boxes, [B33_REINTEGRATIONS, B33_DEDUCTIONS])
    const r = m.resultatFiscal({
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
      ...(exemptions !== undefined && { exemptions: { '342': euros(exemptions) } }),
      ...(input.parts && {
        parts: (() => {
          const codes = Object.keys(B33_PARTS) as (keyof typeof B33_PARTS)[]
          const pv = reader('2033-B-SD (dont)', input.parts, [codes])
          const value = (c: string) => ((codes as string[]).includes(c) ? pv.one(c as keyof typeof B33_PARTS) : b.one(c as (typeof B33_REINTEGRATIONS | typeof B33_DEDUCTIONS)[number]))
          return partsOfBoxes(B33_PARTS, value, (i) => (input.millesime === 2025 ? B33_25.casesDont(i) : B33.casesDont(i)))
        })(),
      }),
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
  return held(input.millesime, SOURCES_2033, () => movements(input, ['490', '492', '494', '496'], pick(input.millesime, C33_25, C33).immobilisations))
}

/** 2033-C-SD, cadre II, amortissements: totals 570, 572, 574, 576. */
export function form2033CDepreciation(input: MovementsInput): ForMillesime<{ lines: Euros<'570' | '572' | '574' | '576'> }> {
  return held(input.millesime, SOURCES_2033, () => movements(input, ['570', '572', '574', '576'], pick(input.millesime, C33_25, C33).amortissements))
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
  /** Box 579: the gains taxable at 19 % under CGI art. 210 F and 208 C, in cents. */
  taxableAt19Cents?: number
}

export interface Form2033CGains {
  lines: Euros<'578' | '580' | '582' | '584' | '586' | '581' | '587' | '589' | '596' | '597' | '599'>
  /** Sale prices minus residual values. */
  gainOrLoss: number
  /** Columns 5 to 8 add up to the gain or loss. */
  fullySplit: boolean
  /** Box 579, rounded, when `taxableAt19Cents` is given. */
  line579?: number
}

/** 2033-C-SD, cadre III, plus-values et moins-values: totals of the columns and totals after régularisations (585 is left to the declarant). */
export function form2033CGains(input: Form2033CGainsInput): ForMillesime<Form2033CGains> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-C-SD (III)', input.boxes, [['590', '594', '595']])
    const column = (pick: (d: Form2033CGainsInput['disposals'][number]) => number | undefined, name: string) =>
      input.disposals.map((d, i) => money(pick(d) ?? 0, `disposals[${i}].${name}`))
    const r = pick(input.millesime, C33_25, C33).plusValues({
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
      ...(input.taxableAt19Cents !== undefined && {
        line579: euros(pick(input.millesime, C33_25, C33).plusValuesTaxablesA19PourCent({ plusValuesIn: money(input.taxableAt19Cents, 'taxableAt19Cents') }).ligne579),
      }),
    }
  })
}

/** 2033-D-SD, cadre I-A, provisions: totals 680 (opening), 682 (dotations), 684 (reprises), 686 (closing). */
export function form2033DProvisions(input: MovementsInput): ForMillesime<{ lines: Euros<'680' | '682' | '684' | '686'> }> {
  return held(input.millesime, SOURCES_2033, () => movements(input, ['680', '682', '684', '686'], pick(input.millesime, D33_25, D33).provisions))
}

/** 2033-D-SD, cadre I-B, amortissements dérogatoires: totals 770 (dotations) and 775 (reprises). */
export function form2033DDerogatoryDepreciation(input: { millesime: number; dotationsCents: number[]; reprisesCents: number[] }): ForMillesime<{ lines: Euros<'770' | '775'> }> {
  return held(input.millesime, SOURCES_2033, () => {
    const r = pick(input.millesime, D33_25, D33).amortissementsDerogatoires({ dotationsIn: amounts(input.dotationsCents, 'dotationsCents'), reprisesIn: amounts(input.reprisesCents, 'reprisesCents') })
    return { lines: { '770': euros(r.ligne770), '775': euros(r.ligne775) } }
  })
}

/** 2033-D-SD, cadre I-C: total 780 of the non-deductible provisions and accrued charges, carried to line 322 of the 2033-B-SD. */
export function form2033DNonDeductibleProvisions(input: { millesime: number; dotationsCents: number[] }): ForMillesime<{ lines: Euros<'780'> }> {
  return held(input.millesime, SOURCES_2033, () => ({ lines: { '780': euros(pick(input.millesime, D33_25, D33).provisionsNonDeductibles({ dotationsIn: amounts(input.dotationsCents, 'dotationsCents') }).ligne780) } }))
}

export interface DeficitsFollowUp<K extends string> {
  lines: Euros<K>
  /** More deficits imputed than were left to carry forward. */
  excessImputation: boolean
}

export interface Form2033DMiscellaneousInput {
  millesime: number
  /** 381: optional social contributions of the operator; 325 and 327: of which Madelin (CGI art. 154 bis) and retirement savings plans. */
  optionalContributionsCents?: number
  madelinCents?: number
  retirementPlanCents?: number
  /** 374: VAT collected; 378: VAT deductible on goods and services. */
  collectedVatCents?: number
  deductibleVatCents?: number
  /** 399: personal withdrawals of the operator. */
  withdrawalsCents?: number
  /** 398: aids of CGI art. 238 bis; 397: investment of art. 217 octies. */
  patronageAidsCents?: number
  investment217OctiesCents?: number
  /** Millésime 2025 only: 380, the compulsory personal contributions of the operator, and 326, of which deductible (without CSG-CRDS). */
  compulsoryContributionsCents?: number
  compulsoryDeductibleCents?: number
}

export interface Form2033DMiscellaneous {
  lines: Euros<'381' | '325' | '327' | '374' | '378' | '399' | '398' | '397'>
  /** A « dont » (325 or 327) exceeds 381. */
  dontExceeds: boolean
  /** Millésime 2025, when 380 or 326 is given: both rounded, and whether 326 fits in 380. */
  compulsory?: { lines: Euros<'380' | '326'>; within: boolean }
}

/** 2033-D-SD, cadre III (divers): each amount rounded to the euro; 325 and 327 are part of 381. */
export function form2033DMiscellaneous(input: Form2033DMiscellaneousInput): ForMillesime<Form2033DMiscellaneous> {
  return held(input.millesime, SOURCES_2033, () => {
    const m0 = (c: number | undefined, name: string) => money(c ?? 0, name)
    const r = pick(input.millesime, D33_25, D33).divers({
      cotisationsFacultativesIn: m0(input.optionalContributionsCents, 'optionalContributionsCents'),
      dont154BisIn: m0(input.madelinCents, 'madelinCents'),
      dontPlansDEpargneRetraiteIn: m0(input.retirementPlanCents, 'retirementPlanCents'),
      tvaCollecteeIn: m0(input.collectedVatCents, 'collectedVatCents'),
      tvaDeductibleBiensEtServicesIn: m0(input.deductibleVatCents, 'deductibleVatCents'),
      prelevementsPersonnelsIn: m0(input.withdrawalsCents, 'withdrawalsCents'),
      aides238BisIn: m0(input.patronageAidsCents, 'patronageAidsCents'),
      investissement217OctiesIn: m0(input.investment217OctiesCents, 'investment217OctiesCents'),
    })
    return {
      lines: {
        '381': euros(r.ligne381), '325': euros(r.ligne325), '327': euros(r.ligne327), '374': euros(r.ligne374),
        '378': euros(r.ligne378), '399': euros(r.ligne399), '398': euros(r.ligne398), '397': euros(r.ligne397),
      },
      dontExceeds: r.dontExcessif,
      ...(input.millesime === 2025 &&
        (input.compulsoryContributionsCents !== undefined || input.compulsoryDeductibleCents !== undefined) && {
          compulsory: (() => {
            const c = D33_25.cotisationsObligatoires({
              cotisationsObligatoiresIn: m0(input.compulsoryContributionsCents, 'compulsoryContributionsCents'),
              dontDeductiblesIn: m0(input.compulsoryDeductibleCents, 'compulsoryDeductibleCents'),
            })
            return { lines: { '380': euros(c.ligne380), '326': euros(c.ligne326) }, within: c.dontCompris }
          })(),
        }),
    }
  })
}

const RBS_BOXES = ['312', '314', '380', '348', '316', '318', '322', '324', '330', '251', '350', '690', '691', '247'] as const
const RBS_EXCEPTIONAL = ['655', '643', '645', '647', '648', '641', '990', '649'] as const

/**
 * 2033-D-SD, cadre IV (travailleurs indépendants, millésime 2026 only): the
 * revenu brut social by the formula of notice 2033-NOT-SD, +312 or −314,
 * the add-backs 380, 348, 316, 318, 322, 324, 330, 251, −350, the
 * exceptional deductions 655, 643, 645, 647, 648, 641, 990, 649, +690,
 * −691; for managers and partners of a company (not a sole trader nor an
 * EURL) 316 and 247 also deducted. Positive in 693, negative in 692. Boxes
 * in cents, each rounded to the euro.
 */
export function form2033DSocialGrossIncome(input: {
  millesime: number
  boxes: Boxes<(typeof RBS_BOXES)[number] | (typeof RBS_EXCEPTIONAL)[number]>
  companyManagerOrPartner: boolean
}): ForMillesime<{ amountCents: number; lines: Euros<'692' | '693'> }> {
  // Cadre IV first appears on the millésime 2026.
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-D-SD (IV)', input.boxes, [RBS_BOXES, RBS_EXCEPTIONAL])
    const r = D33.revenuBrutSocial({
      ligne312In: b.one('312'), ligne314In: b.one('314'), ligne380In: b.one('380'), ligne348In: b.one('348'),
      ligne316In: b.one('316'), ligne318In: b.one('318'), ligne322In: b.one('322'), ligne324In: b.one('324'),
      ligne330In: b.one('330'), ligne251In: b.one('251'), ligne350In: b.one('350'),
      deductionsExceptionnellesIn: b.list(RBS_EXCEPTIONAL),
      ligne690In: b.one('690'), ligne691In: b.one('691'),
      gerantOuAssocieDeSocieteIn: input.companyManagerOrPartner, ligne247In: b.one('247'),
    })
    return { amountCents: cents(r.montant), lines: { '692': euros(r.ligne692), '693': euros(r.ligne693) } }
  })
}

/** 2033-D-SD, cadre II, déficits reportables: 984 (982 + 982 bis − 983) and 870 (984 + 860). */
export function form2033DDeficits(input: { millesime: number; boxes: Boxes<'982' | '982 bis' | '983' | '860'> }): ForMillesime<DeficitsFollowUp<'984' | '870'>> {
  return held(input.millesime, SOURCES_2033, () => {
    const b = reader('2033-D-SD (II)', input.boxes, [['982', '982 bis', '983', '860']])
    const r = pick(input.millesime, D33_25, D33).deficitsReportables({ ligne982In: b.one('982'), ligne982BisIn: b.one('982 bis'), ligne983In: b.one('983'), ligne860In: b.one('860') })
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
// Millésime 2025: box 105 (refacturations de frais) in total 1, box 116 (transferts de charges) in total 2.
const E33_TURNOVER_2025 = ['108', '118', '119', '105'] as const
const E33_OTHER_INCOME_2025 = ['115', '143', '113', '111', '116', '153'] as const
const E33_CHARGES = ['121', '145', '125', '310', '133', '148', '128', '135', '150'] as const

export interface Form2033EWorkforce {
  /** 376 the average workforce; 657, 651, 861 as given. */
  workforce: { '376': number; '657': number; '651': number; '861': number }
  /** 657, 651 and 861 each within 376. */
  withinAverage: boolean
  /** Box 020 ticked and every condition of the waiver met: form 1330-CVAE-SD need not be filed. */
  cvae1330Waived: boolean
  /** 022: 106 brought to twelve months (CGI art. 1586 quinquies), 026 rounded, in whole euros; 023 as given. */
  lines: Euros<'022' | '026'> & { '023': number }
  /** 024 and 016: the reference period, yyyy-mm-dd; `ordered` its end is not before its start. */
  referencePeriod: { '024': string; '016': string; ordered: boolean }
}

/** The quarter-end workforce, checked. */
const headcountList = (values: readonly number[]) =>
  values.map((n, i) => {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`quarterEndHeadcounts[${i}] must be a whole number, got ${n}`)
    return BigInt(n)
  })

/** The conditions of the waiver of form 1330-CVAE-SD, as the scopes of the 2033-E-SD and 2059-E-SD take them. */
const waiverInputs = (v: Form2059EWorkforceInput['waiver']) => ({
  unSeulEtablissementAuSensDeLaCfeIn: v?.singleCfeEstablishment ?? false,
  salariesPlusDeTroisMoisHorsDeLEntrepriseIn: v?.employeesOffSiteOverThreeMonths ?? false,
  societeCivileDeMoyensIn: v?.civilSocietyOfMeans ?? false,
  plusieursActivitesDeNaturesDifferentesIn: v?.severalActivitiesOfDifferentKinds ?? false,
  plusieursExercicesClosDansLaPeriodeIn: v?.severalExercicesClosed ?? false,
  fusionDansLaPeriodeIn: v?.merger ?? false,
  immeublesSansSalarieNiEtablissementEnFranceIn: v?.buildingsWithoutEmployeeNorEstablishment ?? false,
  exerciceDePlusDe12MoisHorsCreationIn: v?.exerciceOverTwelveMonthsAfterCreation ?? false,
  regimeDesMicroEntreprisesIn: v?.microEnterprise ?? false,
})

/**
 * 2033-E-SD: totals 106, 144, 152 and value added 137 (total 1 + total 2 − total 3). Box 310 is the rents line (146 in the notice).
 * Boxes 105 and 116 (transferts de charges) are on the millésime 2025 only.
 * `workforce`: 376 (average of the quarter-end workforce), 657, 651, 861, the box 020 and the waiver of the 1330-CVAE-SD, 022 (106 of
 * this call brought to twelve months), 023, 026 and the reference period 024 to 016 (yyyy-mm-dd).
 */
export function form2033EValueAdded(input: {
  millesime: number
  boxes: Boxes<(typeof E33_TURNOVER_2025 | typeof E33_OTHER_INCOME_2025 | typeof E33_CHARGES)[number] | '117'>
  workforce?: Form2059EWorkforceInput & { referencePeriod: { start: string; end: string } }
}): ForMillesime<ValueAdded<'106' | '144' | '152' | '137'> & { workforce?: Form2033EWorkforce }> {
  return held(input.millesime, SOURCES_2033, () => {
    const [turnover, other] = input.millesime === 2025 ? [E33_TURNOVER_2025, E33_OTHER_INCOME_2025] : [E33_TURNOVER, E33_OTHER_INCOME]
    const b = reader('2033-E-SD', input.boxes, [turnover, other, E33_CHARGES, ['117']])
    const r = pick(input.millesime, E33_25, E33).valeurAjoutee({ chiffreDAffairesIn: b.list(turnover), autresProduitsIn: b.list(other), chargesIn: b.list(E33_CHARGES), ligne117In: b.one('117') })
    const w = input.workforce
    const workforce = (): Form2033EWorkforce | undefined => {
      if (!w) return undefined
      const e = pick(input.millesime, E33_25, E33).effectifsEtMonoEtablissement({
        effectifsALaFinDesTrimestresIn: headcountList(w.quarterEndHeadcounts),
        ligne657In: hundredths(w.apprentices ?? 0, 'apprentices'),
        ligne651In: hundredths(w.disabled ?? 0, 'disabled'),
        ligne861In: hundredths(w.craftWorkforce ?? 0, 'craftWorkforce'),
        ligne020In: w.singleEstablishment,
        ...waiverInputs(w.waiver),
        ligne106In: r.ligne106,
        dureeMoisIn: count(w.months, 'months'),
        dateAppreciationIn: day(`${String(w.taxYear).padStart(4, '0')}-01-01`),
        ligne023In: BigInt(w.cvaeWorkforce ?? 0),
        chiffreAffairesDuGroupeIn: money(w.groupTurnoverCents ?? 0, 'groupTurnoverCents'),
        debutDeLaPeriodeDeReferenceIn: day(w.referencePeriod.start),
        finDeLaPeriodeDeReferenceIn: day(w.referencePeriod.end),
      })
      return {
        workforce: { '376': decimalNumber(e.ligne376), '657': w.apprentices ?? 0, '651': w.disabled ?? 0, '861': w.craftWorkforce ?? 0 },
        withinAverage: e.effectifsCompris,
        cvae1330Waived: e.dispenseDu1330Cvae,
        lines: { '022': euros(e.ligne022), '026': euros(e.ligne026), '023': w.cvaeWorkforce ?? 0 },
        referencePeriod: { '024': w.referencePeriod.start, '016': iso(e.ligne016), ordered: e.periodeOrdonnee },
      }
    }
    const wf = workforce()
    return {
      lines: { '106': euros(r.ligne106), '144': euros(r.ligne144), '152': euros(r.ligne152), '137': euros(r.ligne137) },
      carriedToCadreC: euros(r.reportCadreC),
      cvaeReturnDue: r.depot1330Cvae,
      ...(wf && { workforce: wf }),
    }
  })
}

const E59_TURNOVER = ['OA', 'OK', 'OL'] as const
const E59_OTHER_INCOME = ['OH', 'OE', 'OF', 'OD', 'XT'] as const
// Millésime 2025: box OT (refacturations de frais) in total 1, box OI (transferts de charges) in total 2.
const E59_TURNOVER_2025 = ['OA', 'OK', 'OL', 'OT'] as const
const E59_OTHER_INCOME_2025 = ['OH', 'OE', 'OF', 'OD', 'OI', 'XT'] as const
const E59_CHARGES = ['ON', 'OQ', 'OR', 'OS', 'OZ', 'OW', 'OU', 'O9', 'OY'] as const

/** The declaration of the workforce and the cadre of the mono-établissement of the 2059-E-SD. */
export interface Form2059EWorkforceInput {
  /** The workforce at the end of each quarter of the exercice (YP is their average). */
  quarterEndHeadcounts: number[]
  /** YF (apprentices), YG (disabled workers), RL (workforce of the craft activity): at most two decimals. */
  apprentices?: number
  disabled?: number
  craftWorkforce?: number
  /** EV: the box « Mono-établissement au sens de la CVAE », ticked. */
  singleEstablishment: boolean
  /**
   * The other conditions of the waiver of form 1330-CVAE-SD (notice): a
   * single establishment for the CFE; no employee working more than three
   * months outside the company; not an SCM; not several activities needing
   * returns of different kinds; not several exercices closed in the
   * reference period; no merger in it; not a company letting or selling
   * buildings in France without employee nor establishment there; no
   * exercice longer than 12 months other than the first; not under the
   * micro-entreprise régime.
   */
  waiver?: {
    singleCfeEstablishment: boolean
    employeesOffSiteOverThreeMonths: boolean
    civilSocietyOfMeans: boolean
    severalActivitiesOfDifferentKinds: boolean
    severalExercicesClosed: boolean
    merger: boolean
    buildingsWithoutEmployeeNorEstablishment: boolean
    exerciceOverTwelveMonthsAfterCreation: boolean
    microEnterprise: boolean
  }
  /** Length of the exercice in months, for GX (OX brought to twelve months). */
  months: number
  /** Year of imposition of the CVAE: CGI art. 1586 quinquies is read on its 1 January. */
  taxYear: number
  /** EY: workforce in the sense of the CVAE. */
  cvaeWorkforce?: number
  /** HX: turnover of the economic group (CGI art. 223 A), in cents. */
  groupTurnoverCents?: number
}

export interface Form2059EWorkforce {
  /** YP the average workforce; YF, YG, RL as given. */
  workforce: { YP: number; YF: number; YG: number; RL: number }
  /** YF, YG and RL each within YP. */
  withinAverage: boolean
  /** EV ticked and every condition of the waiver met: form 1330-CVAE-SD need not be filed. */
  cvae1330Waived: boolean
  /** GX: OX brought to twelve months (CGI art. 1586 quinquies), HX rounded, in whole euros; EY as given. */
  lines: Euros<'GX' | 'HX'> & { EY: number }
}

/**
 * 2059-E-SD: totals OX, OM, OJ and value added OG (total 1 + total 2 − total 3). Boxes OT and OI are on the millésime 2025 only.
 * `workforce`: YP (average of the quarter-end workforce), YF, YG, RL, the box EV and the waiver of the 1330-CVAE-SD, GX (OX of this
 * call brought to twelve months), EY and HX.
 */
export function form2059EValueAdded(input: {
  millesime: number
  boxes: Boxes<(typeof E59_TURNOVER_2025 | typeof E59_OTHER_INCOME_2025 | typeof E59_CHARGES)[number] | 'SA'>
  workforce?: Form2059EWorkforceInput
}): ForMillesime<ValueAdded<'OX' | 'OM' | 'OJ' | 'OG'> & { workforce?: Form2059EWorkforce }> {
  return held(input.millesime, SOURCES_2050, () => {
    const [turnover, other] = input.millesime === 2025 ? [E59_TURNOVER_2025, E59_OTHER_INCOME_2025] : [E59_TURNOVER, E59_OTHER_INCOME]
    const b = reader('2059-E-SD', input.boxes, [turnover, other, E59_CHARGES, ['SA']])
    const r = pick(input.millesime, E59_25, E59).valeurAjoutee({ chiffreDAffairesIn: b.list(turnover), autresProduitsIn: b.list(other), chargesIn: b.list(E59_CHARGES), ligneSaIn: b.one('SA') })
    const w = input.workforce
    const workforce = (): Form2059EWorkforce | undefined => {
      if (!w) return undefined
      const e = pick(input.millesime, E59_25, E59).effectifsEtMonoEtablissement({
        effectifsALaFinDesTrimestresIn: headcountList(w.quarterEndHeadcounts),
        ligneYfIn: hundredths(w.apprentices ?? 0, 'apprentices'),
        ligneYgIn: hundredths(w.disabled ?? 0, 'disabled'),
        ligneRlIn: hundredths(w.craftWorkforce ?? 0, 'craftWorkforce'),
        ligneEvIn: w.singleEstablishment,
        ...waiverInputs(w.waiver),
        ligneOxIn: r.ligneOx,
        dureeMoisIn: count(w.months, 'months'),
        dateAppreciationIn: day(`${String(w.taxYear).padStart(4, '0')}-01-01`),
        ligneEyIn: BigInt(w.cvaeWorkforce ?? 0),
        chiffreAffairesDuGroupeIn: money(w.groupTurnoverCents ?? 0, 'groupTurnoverCents'),
      })
      return {
        workforce: { YP: decimalNumber(e.ligneYp), YF: w.apprentices ?? 0, YG: w.disabled ?? 0, RL: w.craftWorkforce ?? 0 },
        withinAverage: e.effectifsCompris,
        cvae1330Waived: e.dispenseDu1330Cvae,
        lines: { GX: euros(e.ligneGx), HX: euros(e.ligneHx), EY: w.cvaeWorkforce ?? 0 },
      }
    }
    const wf = workforce()
    return {
      lines: { OX: euros(r.ligneOx), OM: euros(r.ligneOm), OJ: euros(r.ligneOj), OG: euros(r.ligneOg) },
      carriedToCadreC: euros(r.reportCadreC),
      cvaeReturnDue: r.depot1330Cvae,
      ...(wf && { workforce: wf }),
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
    const r = pick(input.millesime, F33_25, F33).compositionDuCapital({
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
    const r = pick(input.millesime, F59_25, F59).compositionDuCapital({
      ligneP1In: shares(input.legalHolders, 'legalHolders'),
      ligneP3In: shares(input.legalShares, 'legalShares'),
      ligneP2In: shares(input.naturalHolders, 'naturalHolders'),
      ligneP4In: shares(input.naturalShares, 'naturalShares'),
      detentionsIn: (input.holdingsHundredths ?? []).map((h, i) => holding(h, `holdingsHundredths[${i}]`)),
    })
    return capital(r.ligneP5, r.ligneP6, r.aLister)
  })
}

/** Share of the capital from which a holder is listed on the 2033-F-SD (10 %). */
export function form2033FListingThreshold(input: { millesime: number }): ForMillesime<{ thresholdPercent: number }> {
  return held(input.millesime, SOURCES_2033, () => {
    const r = pick(input.millesime, F33_25, F33).compositionDuCapital({ ligne901In: 0n, ligne902In: 0n, ligne903In: 0n, ligne904In: 0n, detentionsIn: [] })
    return { thresholdPercent: percentOf(r.seuilDetention) }
  })
}

/** Share of the capital from which a holder is listed on the 2059-F-SD (10 %). */
export function form2059FListingThreshold(input: { millesime: number }): ForMillesime<{ thresholdPercent: number }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, F59_25, F59).compositionDuCapital({ ligneP1In: 0n, ligneP3In: 0n, ligneP2In: 0n, ligneP4In: 0n, detentionsIn: [] })
    return { thresholdPercent: percentOf(r.seuilDetention) }
  })
}

/** Share of the capital held directly from which a company is listed on the 2033-G-SD (10 %, included). */
export function form2033GListingThreshold(input: { millesime: number }): ForMillesime<{ thresholdPercent: number }> {
  return held(input.millesime, SOURCES_2033, () => ({ thresholdPercent: percentOf(pick(input.millesime, G33_25, G33).filialesEtParticipations({ detentionsIn: [] }).seuilDetention) }))
}

/** Share of the capital held directly from which a company is listed on the 2059-G-SD (10 %, included). */
export function form2059GListingThreshold(input: { millesime: number }): ForMillesime<{ thresholdPercent: number }> {
  return held(input.millesime, SOURCES_2050, () => ({ thresholdPercent: percentOf(pick(input.millesime, G59_25, G59).filialesEtParticipations({ detentionsIn: [] }).seuilDetention) }))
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
    const r = pick(input.millesime, G33_25, G33).filialesEtParticipations({ detentionsIn: input.holdingsHundredths.map((h, i) => holding(h, `holdingsHundredths[${i}]`)) })
    return { listed: [...r.aDeclarer], count: Number(r.ligne905) }
  })
}

/** 2059-G-SD, filiales et participations: the companies held directly at 10 % at least and their number (P5). */
export function form2059GSubsidiaries(input: { millesime: number; holdingsHundredths: number[] }): ForMillesime<Subsidiaries> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, G59_25, G59).filialesEtParticipations({ detentionsIn: input.holdingsHundredths.map((h, i) => holding(h, `holdingsHundredths[${i}]`)) })
    return { listed: [...r.aDeclarer], count: Number(r.ligneP5) }
  })
}

// ---------------------------------------------------------------- 2050-SD to 2053-SD

const T2050_FIXED_GROSS = ['AB', 'CX', 'AF', 'AH', 'AJ', 'AL', 'AN', 'AP', 'AR', 'AT', 'AV', 'CS', 'CU', 'BB', 'BD', 'BF', 'BH'] as const
const T2050_FIXED_DEPRECIATION = ['AC', 'CQ', 'AG', 'AI', 'AK', 'AM', 'AO', 'AQ', 'AS', 'AU', 'AW', 'CT', 'CV', 'BC', 'BE', 'BG', 'BI'] as const
const T2050_CURRENT_GROSS = ['BL', 'BN', 'BP', 'BR', 'BT', 'BV', 'BX', 'BZ', 'CB', 'CD', 'CF', 'CH'] as const
const T2050_CURRENT_DEPRECIATION = ['BM', 'BO', 'BQ', 'BS', 'BU', 'BW', 'BY', 'CA', 'CC', 'CE', 'CG', 'CI'] as const
const T2050_OTHER = ['AA', 'CW', 'CM', 'CN'] as const
// Millésime 2025: « Avances et acomptes » on tangible assets have their own line, AX (gross) and AY (depreciation).
const T2050_FIXED_GROSS_2025 = ['AB', 'CX', 'AF', 'AH', 'AJ', 'AL', 'AN', 'AP', 'AR', 'AT', 'AV', 'AX', 'CS', 'CU', 'BB', 'BD', 'BF', 'BH'] as const
const T2050_FIXED_DEPRECIATION_2025 = ['AC', 'CQ', 'AG', 'AI', 'AK', 'AM', 'AO', 'AQ', 'AS', 'AU', 'AW', 'AY', 'CT', 'CV', 'BC', 'BE', 'BG', 'BI'] as const
type T2050In =
  | (typeof T2050_FIXED_GROSS_2025 | typeof T2050_FIXED_DEPRECIATION_2025 | typeof T2050_CURRENT_GROSS | typeof T2050_CURRENT_DEPRECIATION | typeof T2050_OTHER)[number]

/**
 * Renvois of the 2050-SD and the boxes each is part of: (2) CP, the part at
 * less than one year of the net financial fixed assets (CS to BI, column 1
 * minus column 2); (3) CR, the part at more than one year of the receivables
 * (BX, BZ, CH net).
 */
export const T2050_RENVOIS = {
  CP: ['CS', '-CT', 'CU', '-CV', 'BB', '-BC', 'BD', '-BE', 'BF', '-BG', 'BH', '-BI'],
  CR: ['BX', '-BY', 'BZ', '-CA', 'CH', '-CI'],
} as const

/**
 * 2050-SD, bilan actif: totals BJ, BK (II), CJ, CK (III), CO and 1A (I to VI), and the net grand total. Boxes AX and AY are on the millésime 2025 only.
 * `renvois` (CP, CR, in cents): each rounded to the euro and checked against the net of the lines that carry the renvoi (T2050_RENVOIS).
 */
export function form2050Assets(input: { millesime: number; boxes: Boxes<T2050In>; renvois?: Boxes<keyof typeof T2050_RENVOIS> }): ForMillesime<{
  lines: Euros<'BJ' | 'BK' | 'CJ' | 'CK' | 'CO' | '1A'>
  netTotal: number
  /** Every box of column 1 (brut) on the millésime, taken and computed, in the order of the form. */
  grossBoxes: string[]
  /** Every box of column 2 (amortissements, dépréciations) on the millésime, in the order of the form. */
  depreciationBoxes: string[]
  /** The renvois CP and CR, when given. */
  renvois?: PartsOfBoxes<keyof typeof T2050_RENVOIS>
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const [gross, depreciation] = input.millesime === 2025 ? [T2050_FIXED_GROSS_2025, T2050_FIXED_DEPRECIATION_2025] : [T2050_FIXED_GROSS, T2050_FIXED_DEPRECIATION]
    const b = reader('2050-SD', input.boxes, [gross, depreciation, T2050_CURRENT_GROSS, T2050_CURRENT_DEPRECIATION, T2050_OTHER])
    const r = pick(input.millesime, T2050_25, T2050).bilanActif({
      ligneAaIn: b.one('AA'),
      actifImmobiliseBrutIn: b.list(gross),
      actifImmobiliseAmortissementsIn: b.list(depreciation),
      actifCirculantBrutIn: b.list(T2050_CURRENT_GROSS),
      actifCirculantAmortissementsIn: b.list(T2050_CURRENT_DEPRECIATION),
      ligneCwIn: b.one('CW'),
      ligneCmIn: b.one('CM'),
      ligneCnIn: b.one('CN'),
    })
    return {
      lines: { BJ: euros(r.ligneBj), BK: euros(r.ligneBk), CJ: euros(r.ligneCj), CK: euros(r.ligneCk), CO: euros(r.ligneCo), '1A': euros(r.ligne1a) },
      netTotal: euros(r.netTotalGeneral),
      grossBoxes: boxList(['AA'], gross, ['BJ'], T2050_CURRENT_GROSS, ['CJ', 'CW', 'CM', 'CN', 'CO']),
      depreciationBoxes: boxList(depreciation, ['BK'], T2050_CURRENT_DEPRECIATION, ['CK', '1A']),
      ...(input.renvois && {
        renvois: (() => {
          const rv = reader('2050-SD (renvois)', input.renvois, [['CP', 'CR'] as const])
          return partsOfBoxes(T2050_RENVOIS, (c) => (c === 'CP' || c === 'CR' ? rv.one(c) : b.one(c as T2050In)), (i) => pick(input.millesime, T2050_25, T2050).renvois(i))
        })(),
      }),
    }
  })
}

const T2051_EQUITY = ['DA', 'DB', 'DC', 'DD', 'DE', 'DF', 'DG', 'DH', 'DI', 'DJ', 'DK'] as const
const T2051_OTHER_EQUITY = ['DM', 'DN'] as const
const T2051_PROVISIONS = ['DP', 'DQ'] as const
const T2051_DEBTS = ['DS', 'DT', 'DU', 'DV', 'D1', 'DW', 'DX', 'DY', 'DZ', 'EA', 'EB'] as const
// Millésime 2025: no box D1 (instruments financiers à terme).
const T2051_DEBTS_2025 = ['DS', 'DT', 'DU', 'DV', 'DW', 'DX', 'DY', 'DZ', 'EA', 'EB'] as const
type T2051In = (typeof T2051_EQUITY | typeof T2051_OTHER_EQUITY | typeof T2051_PROVISIONS | typeof T2051_DEBTS)[number] | 'ED'

/**
 * Renvois of the 2051-SD and the boxes each is part of: (1) 1B in DA; (2)
 * 1C, 1D, 1E in DC; (3) EF in DD and DF; (4) EG, debts and deferred income
 * within one year, in EC (total IV); (5) EH in DU.
 */
export const T2051_RENVOIS = {
  '1B': ['DA'], '1C': ['DC'], '1D': ['DC'], '1E': ['DC'], EF: ['DD', 'DF'], EG: ['EC'], EH: ['DU'],
} as const

/**
 * 2051-SD, bilan passif: totals DL (I), DO (II), DR (III), EC (IV), EE (I to V), compared with the net total of the assets; `resultBox`: the box of the poste « RÉSULTAT DE L'EXERCICE » (DI). Box D1 is on the millésime 2026 only.
 * `renvois` (1B to EH, in cents): each rounded to the euro and checked against its poste (T2051_RENVOIS; EG against the total EC computed here).
 */
export function form2051Liabilities(input: {
  millesime: number
  boxes: Boxes<T2051In>
  /** Net grand total of the 2050-SD, in cents. */
  netAssetsCents: number
  renvois?: Boxes<keyof typeof T2051_RENVOIS>
}): ForMillesime<{
  lines: Euros<'DL' | 'DO' | 'DR' | 'EC' | 'EE'>
  balanced: boolean
  /** The box of « RÉSULTAT DE L'EXERCICE (bénéfice ou perte) »: DI, which the table takes. */
  resultBox: (typeof T2051_EQUITY)[number]
  /** Every box of the table on the millésime (taken and computed), in the order of the form; the "dont" box EK is not one. */
  boxes: string[]
  /** The renvois 1B to EH, when given. */
  renvois?: PartsOfBoxes<keyof typeof T2051_RENVOIS>
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const debts = input.millesime === 2025 ? T2051_DEBTS_2025 : T2051_DEBTS
    const b = reader('2051-SD', input.boxes, [T2051_EQUITY, T2051_OTHER_EQUITY, T2051_PROVISIONS, debts, ['ED']])
    const r = pick(input.millesime, T2051_25, T2051).bilanPassif({
      capitauxPropresIn: b.list(T2051_EQUITY),
      autresFondsPropresIn: b.list(T2051_OTHER_EQUITY),
      provisionsIn: b.list(T2051_PROVISIONS),
      dettesIn: b.list(debts),
      ligneEdIn: b.one('ED'),
      totalNetActifIn: money(input.netAssetsCents, 'netAssetsCents'),
    })
    // The box of the poste « RÉSULTAT DE L'EXERCICE (bénéfice ou perte) »: DI
    const resultBox = pick(input.millesime, T2051_25, T2051).resultatDeLExercice({}).case__1.tag.replace(/^Case/, '') as (typeof T2051_EQUITY)[number]
    return {
      lines: { DL: euros(r.ligneDl), DO: euros(r.ligneDo), DR: euros(r.ligneDr), EC: euros(r.ligneEc), EE: euros(r.ligneEe) },
      balanced: r.equilibre,
      resultBox,
      boxes: boxList(T2051_EQUITY, ['DL'], T2051_OTHER_EQUITY, ['DO'], T2051_PROVISIONS, ['DR'], debts, ['EC', 'ED', 'EE']),
      ...(input.renvois && {
        renvois: (() => {
          const codes = Object.keys(T2051_RENVOIS) as (keyof typeof T2051_RENVOIS)[]
          const rv = reader('2051-SD (renvois)', input.renvois, [codes])
          const value = (c: string) => (c === 'EC' ? r.ligneEc : (codes as string[]).includes(c) ? rv.one(c as keyof typeof T2051_RENVOIS) : b.one(c as T2051In))
          return partsOfBoxes(T2051_RENVOIS, value, (i) => pick(input.millesime, T2051_25, T2051).renvois(i))
        })(),
      }),
    }
  })
}

const T2052_SALES_FRANCE = ['FA', 'FD', 'FG'] as const
const T2052_SALES_EXPORT = ['FB', 'FE', 'FH'] as const
const T2052_OTHER_INCOME = ['FM', 'FN', 'FO', 'FP', 'F1', 'FQ'] as const
const T2052_CHARGES = ['FS', 'FT', 'FU', 'FV', 'FW', 'FX', 'FY', 'FZ', 'GA', 'GB', 'GC', 'GD', 'G1', 'GE'] as const
const T2052_FINANCIAL_INCOME = ['GJ', 'GK', 'GL', 'GM', 'GN', 'GO', 'G2'] as const
const T2052_FINANCIAL_CHARGES = ['GQ', 'GR', 'GS', 'G3', 'GT'] as const
// Millésime 2025: no boxes F1, G1, G2, G3 (disposals of assets go to the exceptional result, 2053-SD).
const without = <K extends string>(codes: readonly K[], gone: readonly string[]) => codes.filter((c) => !gone.includes(c))
const T2052_2025 = ['F1', 'G1', 'G2', 'G3']
type T2052In =
  | (typeof T2052_SALES_FRANCE | typeof T2052_SALES_EXPORT | typeof T2052_OTHER_INCOME | typeof T2052_CHARGES | typeof T2052_FINANCIAL_INCOME | typeof T2052_FINANCIAL_CHARGES)[number]
  | 'GH'
  | 'GI'
type T2052Out = 'FC' | 'FF' | 'FI' | 'FJ' | 'FK' | 'FL' | 'FR' | 'GF' | 'GG' | 'GP' | 'GU' | 'GV' | 'GW'

/** 2052-SD, compte de résultat: sales totals (FC, FF, FI, FJ, FK, FL), FR, GF, GG, GP, GU, GV and the résultat courant avant impôts GW. Boxes F1, G1, G2, G3 are on the millésime 2026 only. */
export function form2052IncomeStatement(input: { millesime: number; boxes: Boxes<T2052In> }): ForMillesime<{
  lines: Euros<T2052Out>
  /**
   * « 1 – RÉSULTAT D'EXPLOITATION (I – II) | GG », « 2 – RÉSULTAT FINANCIER
   * (V – VI) | GV », « 3 – RÉSULTAT COURANT AVANT IMPÔTS (I – II + III – IV
   * + V – VI) | GW ».
   */
  results: { operating: ResultBox<'GG'>; financial: ResultBox<'GV'>; currentBeforeTax: ResultBox<'GW'> }
  /** Every box of the table on the millésime (taken and computed), in the order of the form; the "dont" boxes of the renvois are not listed. */
  boxes: string[]
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const gone = input.millesime === 2025 ? T2052_2025 : []
    const [otherIncome, charges, financialIncome, financialCharges] = [T2052_OTHER_INCOME, T2052_CHARGES, T2052_FINANCIAL_INCOME, T2052_FINANCIAL_CHARGES].map((codes) => without<T2052In>(codes, gone))
    const b = reader<T2052In>('2052-SD', input.boxes, [T2052_SALES_FRANCE, T2052_SALES_EXPORT, otherIncome, charges, financialIncome, financialCharges, ['GH', 'GI']])
    const r = pick(input.millesime, T2052_25, T2052).compteDeResultat({
      ventesFranceIn: b.list(T2052_SALES_FRANCE),
      ventesExportIn: b.list(T2052_SALES_EXPORT),
      autresProduitsDExploitationIn: b.list(otherIncome),
      chargesDExploitationIn: b.list(charges),
      ligneGhIn: b.one('GH'),
      ligneGiIn: b.one('GI'),
      produitsFinanciersIn: b.list(financialIncome),
      chargesFinancieresIn: b.list(financialCharges),
    })
    const [fc, ff, fi] = r.totauxDesVentes.map(euros)
    return {
      lines: {
        FC: fc, FF: ff, FI: fi, FJ: euros(r.ligneFj), FK: euros(r.ligneFk), FL: euros(r.ligneFl), FR: euros(r.ligneFr), GF: euros(r.ligneGf),
        GG: euros(r.ligneGg), GP: euros(r.ligneGp), GU: euros(r.ligneGu), GV: euros(r.ligneGv), GW: euros(r.ligneGw),
      },
      results: {
        operating: { box: 'GG' as const, plus: ['FR'], minus: ['GF'] },
        financial: { box: 'GV' as const, plus: ['GP'], minus: ['GU'] },
        currentBeforeTax: { box: 'GW' as const, plus: ['FR', 'GH', 'GP'], minus: ['GF', 'GI', 'GU'] },
      },
      boxes: boxList(
        ['FA', 'FB', 'FC', 'FD', 'FE', 'FF', 'FG', 'FH', 'FI', 'FJ', 'FK', 'FL'], otherIncome, ['FR'], charges, ['GF', 'GG', 'GH', 'GI'],
        financialIncome, ['GP'], financialCharges, ['GU', 'GV', 'GW'],
      ),
    }
  })
}

/**
 * Renvois (1) to (14) of the 2053-SD, millésime 2026, and the boxes each is
 * part of (2052-SD boxes, or HH, or another renvoi): HO in FQ, HY and 1G in
 * FR, HP and HQ in FW, 1H in GF, 1J in GJ + GK + GL, 1K in GR, HX in FW +
 * HH, RC and RD in HH, A2 in FZ, A5 in A2, A3 in FQ, A4 in GE, A8 in A2,
 * A10 and A11 in A8, HS in GA.
 */
export const T2053_RENVOIS = {
  HO: ['FQ'], HY: ['FR'], '1G': ['FR'], HP: ['FW'], HQ: ['FW'], '1H': ['GF'], '1J': ['GJ', 'GK', 'GL'], '1K': ['GR'],
  HX: ['FW', 'HH'], RC: ['HH'], RD: ['HH'], A2: ['FZ'], A5: ['A2'], A3: ['FQ'], A4: ['GE'], A8: ['A2'], A10: ['A8'], A11: ['A8'], HS: ['GA'],
} as const
/**
 * Renvois of the 2053-SD, millésime 2025: the dotations exceptionnelles HG
 * instead of HH for HX, RC and RD; (9) A1 in FP; (13) A6 (facultatives) and
 * A9 (obligatoires) in A2, A7 (Madelin) and A8 (plans d'épargne retraite) in
 * A6.
 */
export const T2053_RENVOIS_2025 = {
  HO: ['FQ'], HY: ['FR'], '1G': ['FR'], HP: ['FW'], HQ: ['FW'], '1H': ['GF'], '1J': ['GJ', 'GK', 'GL'], '1K': ['GR'],
  HX: ['FW', 'HG'], RC: ['HG'], RD: ['HG'], A1: ['FP'], A2: ['FZ'], A5: ['A2'], A3: ['FQ'], A4: ['GE'], A6: ['A2'], A9: ['A2'], HS: ['GA'], A7: ['A6'], A8: ['A6'],
} as const
type T2053Renvoi = keyof typeof T2053_RENVOIS | keyof typeof T2053_RENVOIS_2025
/** The boxes of the 2052-SD (and HH, HG of the 2053-SD) the renvois are part of. */
type T2053RenvoiPartOf = 'FP' | 'FQ' | 'FR' | 'FW' | 'GF' | 'GJ' | 'GK' | 'GL' | 'GR' | 'HH' | 'HG' | 'FZ' | 'GE' | 'GA'

/**
 * 2053-SD, compte de résultat (suite): exceptional result HI, total income HL, total charges HM, profit or loss HN (signed).
 * Millésime 2026: the exceptional income HD and charges HH are given. Millésime 2025: they are computed from their lines,
 * HD = HA + HB + HC and HH = HE + HF + HG, and returned.
 * `renvois`: the renvoi boxes of the millésime (T2053_RENVOIS, T2053_RENVOIS_2025) and the boxes they are part of, in cents
 * (FR, GF, HH, HG default to those of `boxes`); each rounded to the euro and checked against its box.
 */
export function form2053Result(input: {
  millesime: number
  boxes: Boxes<'FR' | 'GH' | 'GP' | 'GF' | 'GI' | 'GU' | 'HD' | 'HH' | 'HA' | 'HB' | 'HC' | 'HE' | 'HF' | 'HG' | 'HJ' | 'HK'>
  renvois?: Boxes<T2053Renvoi | T2053RenvoiPartOf>
}): ForMillesime<{
  lines: Euros<'HI' | 'HL' | 'HM' | 'HN'> & Partial<Euros<'HD' | 'HH'>>
  /**
   * « 4 – RÉSULTAT EXCEPTIONNEL (VII – VIII) | HI », « TOTAL DES PRODUITS
   * (I + III + V + VII) | HL », « TOTAL DES CHARGES (II + IV + VI + VIII + IX
   * + X) | HM », « 5 – BÉNÉFICE OU PERTE (Total des produits – Total des
   * charges) | HN ».
   */
  results: { exceptional: ResultBox<'HI'>; totalIncome: ResultBox<'HL'>; totalCharges: ResultBox<'HM'>; profitOrLoss: ResultBox<'HN'> }
  /** Every box of the table on the millésime (taken and computed), in the order of the form, without those of the 2052-SD it reads and the "dont" boxes of the renvois (HO, HY, ...). */
  boxes: string[]
  /** The renvois, when given. */
  renvois?: PartsOfBoxes<T2053Renvoi>
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const results = {
      exceptional: { box: 'HI' as const, plus: ['HD'], minus: ['HH'] },
      totalIncome: { box: 'HL' as const, plus: ['FR', 'GH', 'GP', 'HD'], minus: [] },
      totalCharges: { box: 'HM' as const, plus: ['GF', 'GI', 'GU', 'HH', 'HJ', 'HK'], minus: [] },
      profitOrLoss: { box: 'HN' as const, plus: ['HL'], minus: ['HM'] },
    }
    const common = ['FR', 'GH', 'GP', 'GF', 'GI', 'GU', 'HJ', 'HK'] as const
    const renvois = () => {
      if (!input.renvois) return {}
      const spec = input.millesime === 2025 ? T2053_RENVOIS_2025 : T2053_RENVOIS
      const codes = Object.keys(spec) as T2053Renvoi[]
      const partOf = [...new Set(Object.values<readonly string[]>(spec).flat())].filter((c) => !(codes as string[]).includes(c)) as T2053RenvoiPartOf[]
      const rv = reader('2053-SD (renvois)', input.renvois, [codes, partOf])
      const main = input.boxes as Record<string, number | undefined>
      const value = (c: string) => (input.renvois?.[c as T2053Renvoi] === undefined && main[c] !== undefined ? money(main[c] as number, `2053-SD ${c}`) : rv.one(c as T2053Renvoi))
      const run = (i: never) => (input.millesime === 2025 ? T2053_25.renvois(i) : T2053.renvois(i))
      return { renvois: partsOfBoxes<T2053Renvoi>(spec as unknown as Record<T2053Renvoi, readonly string[]>, value, run) }
    }
    if (input.millesime === 2025) {
      const b = reader('2053-SD', input.boxes, [common, ['HA', 'HB', 'HC', 'HE', 'HF', 'HG']])
      const r = T2053_25.beneficeOuPerte({
        ligneFrIn: b.one('FR'), ligneGhIn: b.one('GH'), ligneGpIn: b.one('GP'), ligneGfIn: b.one('GF'), ligneGiIn: b.one('GI'), ligneGuIn: b.one('GU'),
        ligneHaIn: b.one('HA'), ligneHbIn: b.one('HB'), ligneHcIn: b.one('HC'), ligneHeIn: b.one('HE'), ligneHfIn: b.one('HF'), ligneHgIn: b.one('HG'),
        ligneHjIn: b.one('HJ'), ligneHkIn: b.one('HK'),
      })
      return {
        lines: { HD: euros(r.ligneHd), HH: euros(r.ligneHh), HI: euros(r.ligneHi), HL: euros(r.ligneHl), HM: euros(r.ligneHm), HN: euros(r.ligneHn) },
        results,
        boxes: ['HA', 'HB', 'HC', 'HD', 'HE', 'HF', 'HG', 'HH', 'HI', 'HJ', 'HK', 'HL', 'HM', 'HN'],
        ...renvois(),
      }
    }
    const b = reader('2053-SD', input.boxes, [common, ['HD', 'HH']])
    const r = T2053.beneficeOuPerte({
      ligneFrIn: b.one('FR'), ligneGhIn: b.one('GH'), ligneGpIn: b.one('GP'), ligneGfIn: b.one('GF'), ligneGiIn: b.one('GI'),
      ligneGuIn: b.one('GU'), ligneHdIn: b.one('HD'), ligneHhIn: b.one('HH'), ligneHjIn: b.one('HJ'), ligneHkIn: b.one('HK'),
    })
    return { lines: { HI: euros(r.ligneHi), HL: euros(r.ligneHl), HM: euros(r.ligneHm), HN: euros(r.ligneHn) }, results, boxes: ['HD', 'HH', 'HI', 'HJ', 'HK', 'HL', 'HM', 'HN'], ...renvois() }
  })
}

/** The PCG accounts of a renvoi of the 2053-SD. */
export interface Form2053RenvoiAccounts {
  box: T2053Renvoi
  /** The accounts of the list of PCG art. 1121-1 whose balance goes to the box (with their subdivisions); none when no account bears its label. */
  accounts: string[]
  /** Only part of the balance goes there, by a fact the number does not tell. */
  conditional: boolean
}

const renvoiBox = (tag: string): T2053Renvoi => (tag.startsWith('Ligne') ? tag.slice(5) : tag) as T2053Renvoi
const renvoiAccounts = (r: { caseDuRenvoi: { tag: string }; comptes: readonly bigint[]; sousCondition: boolean }): Form2053RenvoiAccounts => ({
  box: renvoiBox(r.caseDuRenvoi.tag),
  accounts: r.comptes.map(String),
  conditional: r.sousCondition,
})

/**
 * The PCG accounts (art. 1121-1 list, consolidation of 2026-01-01) of each
 * renvoi of the 2053-SD, in the order of the form. Neither the form nor
 * notice 2032-NOT-SD names them: a renvoi gets the account of the list that
 * bears its label, conditional when the account's label is wider. HP 6122
 * and HQ 6125 (crédit-bail), A2 646 (cotisations personnelles de
 * l'exploitant); conditional: HY (7083, 752), HX (6238), RC and RD (6871),
 * A3 (751), A4 (651), HS (68111, the part of the fonds commercial) and the
 * parts of A2 (A5, A8, A10, A11; 2025: A5, A6, A7, A8, A9 on 646). None: HO,
 * 1G and 1H (672 and 772 hold prior-exercice items only during the
 * exercice), 1J and 1K (no account names the entreprises liées), 2025 A1
 * (the list has no transferts de charges any more). Sum the balances of the
 * unconditional ones into the `renvois` of form2053Result; the conditional
 * ones need the part the caller knows.
 */
export function form2053RenvoiAccounts(input: { millesime: number }): ForMillesime<{ renvois: Form2053RenvoiAccounts[] }> {
  return held(input.millesime, SOURCES_2050, () => ({
    renvois: pick(input.millesime, T2053_25, T2053).comptesDesRenvois({}).renvois.map(renvoiAccounts),
  }))
}

/** The renvois of form2053RenvoiAccounts an account goes to. */
export function form2053RenvoisOfAccount(input: { millesime: number; account: string }): ForMillesime<{ renvois: Form2053RenvoiAccounts[] }> {
  const starts = accountStarts(input.account)
  return held(input.millesime, SOURCES_2050, () => ({
    renvois: pick(input.millesime, T2053_25, T2053).renvoisDuCompte({ debutsDuNumeroIn: starts }).renvois.map(renvoiAccounts),
  }))
}

// ---------------------------------------------------------------- 2054-SD

/** Writes the values of a list under the codes of a column of the form. */
const keyed = <K extends string>(codes: readonly K[], values: readonly bigint[]): Euros<K> =>
  Object.fromEntries(codes.map((code, i) => [code, euros(values[i] ?? 0n)])) as Euros<K>

// Lines in the order of the form: total I and total II; terrains to avances et acomptes; the four financial lines.
const T2054_INTANGIBLE = {
  opening: ['CZ', 'KD'], revaluation: ['D8', 'KE'], increase: ['D9', 'KF'],
  transferOut: ['IN', 'IO'], disposal: ['C0', 'LV'], closing: ['D0', 'LW'], origin: ['D7', '1X'],
} as const
const T2054_TANGIBLE = {
  opening: ['KG', 'KJ', 'KM', 'KP', 'KS', 'KV', 'KY', 'LB', 'LE', 'LH', 'LK'],
  revaluation: ['KH', 'KK', 'KN', 'KQ', 'KT', 'KW', 'KZ', 'LC', 'LF', 'LI', 'LL'],
  increase: ['KI', 'KL', 'KO', 'KR', 'KU', 'KX', 'LA', 'LD', 'LG', 'LJ', 'LM'],
  transferOut: ['IP', 'IQ', 'IR', 'IS', 'IT', 'IU', 'IV', 'IW', 'IX', 'MY', 'NC'],
  disposal: ['LX', 'MA', 'MD', 'MG', 'MJ', 'MM', 'MP', 'MS', 'MV', 'MZ', 'ND'],
  closing: ['LY', 'MB', 'ME', 'MH', 'MK', 'MN', 'MQ', 'MT', 'MW', 'NA', 'NE'],
  origin: ['LZ', 'MC', 'MF', 'MI', 'ML', 'MO', 'MR', 'MU', 'MX', 'NB', 'NF'],
} as const
const T2054_FINANCIAL = {
  opening: ['8G', '8U', '1P', '1T'], revaluation: ['8M', '8V', '1R', '1U'], increase: ['8T', '8W', '1S', '1V'],
  transferOut: ['IZ', 'I0', 'I1', 'I2'], disposal: ['0U', '0X', '2B', '2E'], closing: ['M7', '0Y', '2C', '2F'], origin: ['0W', '0Z', '2D', '2G'],
} as const
type T2054Group = typeof T2054_INTANGIBLE | typeof T2054_TANGIBLE | typeof T2054_FINANCIAL
type T2054Taken = 'opening' | 'revaluation' | 'increase' | 'transferOut' | 'disposal' | 'origin'
type T2054In = T2054Group[T2054Taken][number]
type T2054Out =
  | T2054Group['closing'][number]
  | 'LN' | 'LO' | 'LP' | 'IY' | 'NG' | 'NH' | 'NI'
  | 'LQ' | 'LR' | 'LS' | 'I3' | 'NJ' | 'NK' | '2H'
  | '0G' | '0H' | '0J' | 'I4' | '0K' | '0L' | '0M'

/**
 * 2054-SD, immobilisations: the gross value at the end of each line (cadre
 * B, column 3: opening + revaluation + acquisitions − transfers − disposals),
 * total III (LN, LO, LP, IY, NG, NH, NI), total IV (LQ, LR, LS, I3, NJ, NK,
 * 2H) and the grand total (0G, 0H, 0J, I4, 0K, 0L, 0M). The boxes taken are
 * those of columns 1 to 3 of cadre A and 1, 2 and 4 of cadre B; the "dont
 * composants" boxes (L9, M1, M2, M3) are not taken.
 */
/**
 * The « dont composants » boxes of the 2054-SD and the box each is part of.
 * The form prints them before column 1 of cadre A and the notice says
 * nothing: read as the part of the components in the gross value at the
 * opening of the line (KJ, KM, KP, KS).
 */
export const T2054_COMPONENTS = { L9: ['KJ'], M1: ['KM'], M2: ['KP'], M3: ['KS'] } as const

/** `components` (L9, M1, M2, M3, in cents): each rounded to the euro and checked against the opening gross value of its line. */
export function form2054FixedAssets(input: { millesime: number; boxes: Boxes<T2054In>; components?: Boxes<keyof typeof T2054_COMPONENTS> }): ForMillesime<{
  lines: Euros<T2054Out>
  negativeValue: boolean
  /** The « dont composants » boxes, when given. */
  components?: PartsOfBoxes<keyof typeof T2054_COMPONENTS>
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const taken: T2054Taken[] = ['opening', 'revaluation', 'increase', 'transferOut', 'disposal', 'origin']
    const groups = [T2054_INTANGIBLE, T2054_TANGIBLE, T2054_FINANCIAL] as const
    const b = reader<T2054In>('2054-SD', input.boxes, groups.flatMap((g) => taken.map((column): readonly T2054In[] => g[column])))
    const r = pick(input.millesime, T2054_25, T2054).immobilisations({
      incorporellesDebutIn: b.list(T2054_INTANGIBLE.opening),
      incorporellesReevaluationsIn: b.list(T2054_INTANGIBLE.revaluation),
      incorporellesAcquisitionsIn: b.list(T2054_INTANGIBLE.increase),
      incorporellesVirementsIn: b.list(T2054_INTANGIBLE.transferOut),
      incorporellesCessionsIn: b.list(T2054_INTANGIBLE.disposal),
      incorporellesOrigineIn: b.list(T2054_INTANGIBLE.origin),
      corporellesDebutIn: b.list(T2054_TANGIBLE.opening),
      corporellesReevaluationsIn: b.list(T2054_TANGIBLE.revaluation),
      corporellesAcquisitionsIn: b.list(T2054_TANGIBLE.increase),
      corporellesVirementsIn: b.list(T2054_TANGIBLE.transferOut),
      corporellesCessionsIn: b.list(T2054_TANGIBLE.disposal),
      corporellesOrigineIn: b.list(T2054_TANGIBLE.origin),
      financieresDebutIn: b.list(T2054_FINANCIAL.opening),
      financieresReevaluationsIn: b.list(T2054_FINANCIAL.revaluation),
      financieresAcquisitionsIn: b.list(T2054_FINANCIAL.increase),
      financieresVirementsIn: b.list(T2054_FINANCIAL.transferOut),
      financieresCessionsIn: b.list(T2054_FINANCIAL.disposal),
      financieresOrigineIn: b.list(T2054_FINANCIAL.origin),
    })
    const t3 = r.corporelles
    const t4 = r.financieres
    return {
      lines: {
        ...keyed(T2054_INTANGIBLE.closing, r.incorporelles.fin),
        ...keyed(T2054_TANGIBLE.closing, t3.fin),
        ...keyed(T2054_FINANCIAL.closing, t4.fin),
        LN: euros(t3.totalDebut), LO: euros(t3.totalReevaluations), LP: euros(t3.totalAcquisitions), IY: euros(t3.totalVirements),
        NG: euros(t3.totalCessions), NH: euros(t3.totalFin), NI: euros(t3.totalOrigine),
        LQ: euros(t4.totalDebut), LR: euros(t4.totalReevaluations), LS: euros(t4.totalAcquisitions), I3: euros(t4.totalVirements),
        NJ: euros(t4.totalCessions), NK: euros(t4.totalFin), '2H': euros(t4.totalOrigine),
        '0G': euros(r.ligne0g), '0H': euros(r.ligne0h), '0J': euros(r.ligne0j), I4: euros(r.ligneI4),
        '0K': euros(r.ligne0k), '0L': euros(r.ligne0l), '0M': euros(r.ligne0m),
      },
      negativeValue: r.valeurNegative,
      ...(input.components && {
        components: (() => {
          const codes = Object.keys(T2054_COMPONENTS) as (keyof typeof T2054_COMPONENTS)[]
          const cv = reader('2054-SD (composants)', input.components, [codes])
          const value = (c: string) => ((codes as string[]).includes(c) ? cv.one(c as keyof typeof T2054_COMPONENTS) : b.one(c as T2054In))
          const run = (i: never) => (input.millesime === 2025 ? T2054_25.dontComposants(i) : T2054.dontComposants(i))
          return partsOfBoxes(T2054_COMPONENTS, value, run)
        })(),
      }),
    }
  })
}

// ---------------------------------------------------------------- 2054 bis-SD

/** One of the lines 1 to 9 of cadre A of the 2054 bis-SD, in cents. */
export interface RevaluationRow {
  /** Column 1: increase of the gross amount. */
  grossIncreaseCents: number
  /** Column 2: increase of the depreciation. */
  depreciationIncreaseCents?: number
  /** Column 3: extra depreciation of the year. */
  extraDepreciationCents?: number
  /** Column 4: residual fraction of the items sold. */
  residualFractionCents?: number
  /** Column 5 of the previous year, for the items still held at the opening. */
  previousCumulativeCents?: number
}

export interface Form2054Bis {
  /** By line: column 1 − column 2, column 5 and column 6. */
  rows: Array<{ gap: number; cumulative: number; specialProvision: number }>
  /** Line 10: totals of columns 1 to 6. The total of column 6 goes to "Provisions réglementées" of the 2051-SD. */
  totals: [number, number, number, number, number, number]
  /** A line has used more than its gap. */
  negativeProvision: boolean
}

/** 2054 bis-SD, cadre A: gap (col. 1 − col. 2), cumulative use at the end (col. 5: previous + col. 3 + col. 4), special provision (col. 6: gap − col. 5) and line 10. */
export function form2054BisRevaluation(input: { millesime: number; rows: RevaluationRow[] }): ForMillesime<Form2054Bis> {
  return held(input.millesime, SOURCES_2050, () => {
    const column = (pick: (row: RevaluationRow) => number | undefined, name: string) => input.rows.map((row, i) => money(pick(row) ?? 0, `rows[${i}].${name}`))
    const r = pick(input.millesime, Bis2054_25, Bis2054).ecartsDeReevaluation({
      augmentationsDuBrutIn: column((x) => x.grossIncreaseCents, 'grossIncreaseCents'),
      augmentationsDesAmortissementsIn: column((x) => x.depreciationIncreaseCents, 'depreciationIncreaseCents'),
      supplementsDAmortissementIn: column((x) => x.extraDepreciationCents, 'extraDepreciationCents'),
      fractionsResiduellesIn: column((x) => x.residualFractionCents, 'residualFractionCents'),
      cumulsPrecedentsIn: column((x) => x.previousCumulativeCents, 'previousCumulativeCents'),
    })
    return {
      rows: r.ecarts.map((gap, i) => ({ gap: euros(gap), cumulative: euros(r.cumulsFin[i]), specialProvision: euros(r.provisionsSpeciales[i]) })),
      totals: [euros(r.totalColonne1), euros(r.totalColonne2), euros(r.totalColonne3), euros(r.totalColonne4), euros(r.totalColonne5), euros(r.totalColonne6)],
      negativeProvision: r.provisionNegative,
    }
  })
}

/**
 * 2054 bis-SD, cadre B: line 2 (columns 3 and 4 of cadre A times the deficit
 * imputed over the provision it was imputed on, both fixed at the
 * imputation) and line 3 (line 1 − line 2).
 */
export function form2054BisImputedDeficits(input: {
  millesime: number
  /** Line 1. */
  openingFractionCents: number
  column3TotalCents: number
  column4TotalCents: number
  imputedDeficitCents: number
  provisionAtImputationCents: number
}): ForMillesime<{ line2: number; line3: number }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, Bis2054_25, Bis2054).deficitsImputesSurLaProvisionSpeciale({
      ligne1In: money(input.openingFractionCents, 'openingFractionCents'),
      totalColonne3In: money(input.column3TotalCents, 'column3TotalCents'),
      totalColonne4In: money(input.column4TotalCents, 'column4TotalCents'),
      deficitImputeIn: money(input.imputedDeficitCents, 'imputedDeficitCents'),
      provisionALImputationIn: money(input.provisionAtImputationCents, 'provisionAtImputationCents'),
    })
    return { line2: euros(r.ligne2), line3: euros(r.ligne3) }
  })
}

// ---------------------------------------------------------------- 2055-SD

const T2055_INTANGIBLE = { opening: ['CY', 'RE', 'PE'], allowance: ['EL', 'RF', 'PF'], decrease: ['EM', 'RI', 'PG'], closing: ['EN', 'RJ', 'PH'] } as const
const T2055_TANGIBLE = {
  opening: ['PI', 'PM', 'PR', 'PV', 'PZ', 'QD', 'QH', 'QL', 'QP'],
  allowance: ['PJ', 'PN', 'PS', 'PW', 'QA', 'QE', 'QI', 'QM', 'QR'],
  decrease: ['PK', 'PO', 'PT', 'PX', 'QB', 'QF', 'QJ', 'QN', 'QS'],
  closing: ['PL', 'PQ', 'PU', 'PY', 'QC', 'QG', 'QK', 'QO', 'QT'],
} as const
type T2055Group = typeof T2055_INTANGIBLE | typeof T2055_TANGIBLE
type T2055In = T2055Group['opening' | 'allowance' | 'decrease'][number]
type T2055Out = T2055Group['closing'][number] | 'RK' | 'RM' | 'RN' | 'RO' | 'QU' | 'QV' | 'QW' | 'QX' | '0N' | '0P' | '0Q' | '0R'

/** 2055-SD, cadre A, amortissements techniques: the amount at the end of each line (opening + dotations − decreases), total I (RK, RM, RN, RO), total II (QU, QV, QW, QX) and the grand total (0N, 0P, 0Q, 0R). */
export function form2055Depreciation(input: { millesime: number; boxes: Boxes<T2055In> }): ForMillesime<{ lines: Euros<T2055Out>; negativeAmount: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const i = T2055_INTANGIBLE
    const t = T2055_TANGIBLE
    const b = reader<T2055In>('2055-SD (A)', input.boxes, [i.opening, i.allowance, i.decrease, t.opening, t.allowance, t.decrease])
    const r = pick(input.millesime, T2055_25, T2055).amortissementsTechniques({
      incorporellesDebutIn: b.list(i.opening),
      incorporellesDotationsIn: b.list(i.allowance),
      incorporellesDiminutionsIn: b.list(i.decrease),
      corporellesDebutIn: b.list(t.opening),
      corporellesDotationsIn: b.list(t.allowance),
      corporellesDiminutionsIn: b.list(t.decrease),
    })
    const [t1, t2] = [r.incorporelles, r.corporelles]
    return {
      lines: {
        ...keyed(i.closing, t1.fin),
        ...keyed(t.closing, t2.fin),
        RK: euros(t1.totalDebut), RM: euros(t1.totalDotations), RN: euros(t1.totalDiminutions), RO: euros(t1.totalFin),
        QU: euros(t2.totalDebut), QV: euros(t2.totalDotations), QW: euros(t2.totalDiminutions), QX: euros(t2.totalFin),
        '0N': euros(r.ligne0n), '0P': euros(r.ligne0p), '0Q': euros(r.ligne0q), '0R': euros(r.ligne0r),
      },
      negativeAmount: r.montantNegatif,
    }
  })
}

// Cadre B, by column (dotations 1 to 3, reprises 4 to 6, net movement), lines in the order of the form.
const T2055B_INTANGIBLE = [['M9', 'RP', 'N7'], ['N1', 'RQ', 'N8'], ['N2', 'RR', 'P6'], ['N3', 'RS', 'P7'], ['N4', 'RT', 'P8'], ['N5', 'RU', 'P9'], ['N6', 'RV', 'Q1']] as const
const T2055B_TANGIBLE = [
  ['Q2', 'Q9', 'R7', 'S5', 'T3', 'U1', 'U8', 'V6', 'W4'],
  ['Q3', 'R1', 'R8', 'S6', 'T4', 'U2', 'U9', 'V7', 'W5'],
  ['Q4', 'R2', 'R9', 'S7', 'T5', 'U3', 'V1', 'V8', 'W6'],
  ['Q5', 'R3', 'S1', 'S8', 'T6', 'U4', 'V2', 'V9', 'W7'],
  ['Q6', 'R4', 'S2', 'S9', 'T7', 'U5', 'V3', 'W1', 'W8'],
  ['Q7', 'R5', 'S3', 'T1', 'T8', 'U6', 'V4', 'W2', 'W9'],
  ['Q8', 'R6', 'S4', 'T2', 'T9', 'U7', 'V5', 'W3', 'X1'],
] as const
type T2055BGroup = typeof T2055B_INTANGIBLE | typeof T2055B_TANGIBLE
type T2055BIn = T2055BGroup[0 | 1 | 2 | 3 | 4 | 5][number] | 'NL' | 'NM'
type T2055BOut =
  | T2055BGroup[6][number]
  | 'RW' | 'RX' | 'RY' | 'RZ' | 'SB' | 'SC' | 'SD'
  | 'X2' | 'X3' | 'X4' | 'X5' | 'X6' | 'X7' | 'X8'
  | 'NO' | 'NP' | 'NQ' | 'NR' | 'NS' | 'NT' | 'NU' | 'NV' | 'NW' | 'NY' | 'NZ'

/** A column of the 2055-SD cadre B: dotations (1 to 3) or reprises (4 to 6), and their origin, with the heading the form prints. */
export interface DerogatoryColumn {
  column: 1 | 2 | 3 | 4 | 5 | 6
  movement: 'allowance' | 'reversal'
  /** Différentiel de durée et autres; mode dégressif; amortissement fiscal exceptionnel. */
  origin: 'durationAndOther' | 'decliningBalance' | 'exceptional'
  label: string
}

const DEROGATORY_ORIGINS = { DifferentielDeDureeEtAutres: 'durationAndOther', ModeDegressif: 'decliningBalance', AmortissementFiscalExceptionnel: 'exceptional' } as const
const DEROGATORY_LABELS = { durationAndOther: 'Différentiel de durée et autres', decliningBalance: 'Mode dégressif', exceptional: 'Amortissement fiscal exceptionnel' } as const

/**
 * 2055-SD, cadre B, amortissements dérogatoires: the net movement of each
 * line (columns 1 to 3 minus columns 4 to 6), total I (RW to SD), total II
 * (X2 to X8), total III (NO: NL − NM), the grand total (NP to NV) and the
 * totals NW (NP + NQ + NR), NY (NS + NT + NU) and NZ (NW − NY).
 * `matches2056`: NZ is TM − TN of the 2056-SD, when those two are given.
 */
export function form2055DerogatoryDepreciation(input: {
  millesime: number
  boxes: Boxes<T2055BIn>
  /** Boxes TM (dotations) and TN (reprises) of the 2056-SD, in cents. */
  provisions2056?: { TM: number; TN: number }
}): ForMillesime<{
  lines: Euros<T2055BOut>
  matches2056: boolean | null
  /** Columns 1 to 6, what each receives (the same for any figures: call with empty boxes for a description). */
  columns: DerogatoryColumn[]
  /** The row of the acquisition costs of titres de participations (total III), served in columns 1 and 4: NL the allowance, NM the reversal, NO the net movement. */
  acquisitionCosts: { allowanceBox: 'NL'; reversalBox: 'NM'; netBox: 'NO'; allowanceColumn: number; reversalColumn: number }
}> {
  return held(input.millesime, SOURCES_2050, () => {
    const m = pick(input.millesime, T2055_25, T2055)
    const columns = ([1, 2, 3, 4, 5, 6] as const).map((column): DerogatoryColumn => {
      const c = m.colonnesDuCadreB({ colonneIn: BigInt(column) })
      const origin = DEROGATORY_ORIGINS[c.origine.tag]
      return { column, movement: c.mouvement.tag === 'Dotation' ? 'allowance' : 'reversal', origin, label: DEROGATORY_LABELS[origin] }
    })
    const f = m.colonnesDuCadreB({ colonneIn: 1n })
    const box = (b: { tag: 'CaseNL' | 'CaseNM' | 'CaseNO' }) => b.tag.slice(4)
    const acquisitionCosts = {
      allowanceBox: box(f.caseDeLaDotationDesFrais) as 'NL',
      reversalBox: box(f.caseDeLaRepriseDesFrais) as 'NM',
      netBox: box(f.caseDuMouvementNetDesFrais) as 'NO',
      allowanceColumn: Number(f.colonneDeLaDotationDesFrais),
      reversalColumn: Number(f.colonneDeLaRepriseDesFrais),
    }
    const i = T2055B_INTANGIBLE
    const t = T2055B_TANGIBLE
    const b = reader<T2055BIn>('2055-SD (B)', input.boxes, [i[0], i[1], i[2], i[3], i[4], i[5], t[0], t[1], t[2], t[3], t[4], t[5], ['NL', 'NM']])
    const r = pick(input.millesime, T2055_25, T2055).amortissementsDerogatoires({
      incorporellesDotationsDureeIn: b.list(i[0]),
      incorporellesDotationsDegressifIn: b.list(i[1]),
      incorporellesDotationsExceptionnelIn: b.list(i[2]),
      incorporellesReprisesDureeIn: b.list(i[3]),
      incorporellesReprisesDegressifIn: b.list(i[4]),
      incorporellesReprisesExceptionnelIn: b.list(i[5]),
      corporellesDotationsDureeIn: b.list(t[0]),
      corporellesDotationsDegressifIn: b.list(t[1]),
      corporellesDotationsExceptionnelIn: b.list(t[2]),
      corporellesReprisesDureeIn: b.list(t[3]),
      corporellesReprisesDegressifIn: b.list(t[4]),
      corporellesReprisesExceptionnelIn: b.list(t[5]),
      ligneNlIn: b.one('NL'),
      ligneNmIn: b.one('NM'),
      ligneTmIn: money(input.provisions2056?.TM ?? 0, 'provisions2056.TM'),
      ligneTnIn: money(input.provisions2056?.TN ?? 0, 'provisions2056.TN'),
    })
    const [t1, t2] = [r.incorporelles, r.corporelles]
    return {
      lines: {
        ...keyed(i[6], t1.mouvementsNets),
        ...keyed(t[6], t2.mouvementsNets),
        RW: euros(t1.totalDotationsDuree), RX: euros(t1.totalDotationsDegressif), RY: euros(t1.totalDotationsExceptionnel),
        RZ: euros(t1.totalReprisesDuree), SB: euros(t1.totalReprisesDegressif), SC: euros(t1.totalReprisesExceptionnel), SD: euros(t1.totalMouvementNet),
        X2: euros(t2.totalDotationsDuree), X3: euros(t2.totalDotationsDegressif), X4: euros(t2.totalDotationsExceptionnel),
        X5: euros(t2.totalReprisesDuree), X6: euros(t2.totalReprisesDegressif), X7: euros(t2.totalReprisesExceptionnel), X8: euros(t2.totalMouvementNet),
        NO: euros(r.ligneNo), NP: euros(r.ligneNp), NQ: euros(r.ligneNq), NR: euros(r.ligneNr), NS: euros(r.ligneNs), NT: euros(r.ligneNt),
        NU: euros(r.ligneNu), NV: euros(r.ligneNv), NW: euros(r.ligneNw), NY: euros(r.ligneNy), NZ: euros(r.ligneNz),
      },
      matches2056: input.provisions2056 ? r.concordeAvecLe2056 : null,
      columns,
      acquisitionCosts,
    }
  })
}

/** Columns 1 and 2 of a line of cadre C of the 2055-SD, in cents: net amount at the opening, increases. */
export interface DeferredCharge {
  openingCents?: number
  increasesCents?: number
}

/** 2055-SD, cadre C, charges réparties sur plusieurs exercices: the net amount at the end, Z8 (frais d'émission d'emprunt) and SR (primes de remboursement), col. 1 + col. 2 − col. 3 (Z9, SP). */
export function form2055DeferredCharges(input: {
  millesime: number
  issueCosts?: DeferredCharge
  redemptionPremiums?: DeferredCharge
  boxes?: Boxes<'Z9' | 'SP'>
}): ForMillesime<{ lines: Euros<'Z8' | 'SR'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2055-SD (C)', input.boxes, [['Z9', 'SP']])
    const r = pick(input.millesime, T2055_25, T2055).chargesReparties({
      fraisDEmissionDebutIn: money(input.issueCosts?.openingCents ?? 0, 'issueCosts.openingCents'),
      fraisDEmissionAugmentationsIn: money(input.issueCosts?.increasesCents ?? 0, 'issueCosts.increasesCents'),
      ligneZ9In: b.one('Z9'),
      primesDebutIn: money(input.redemptionPremiums?.openingCents ?? 0, 'redemptionPremiums.openingCents'),
      primesAugmentationsIn: money(input.redemptionPremiums?.increasesCents ?? 0, 'redemptionPremiums.increasesCents'),
      ligneSpIn: b.one('SP'),
    })
    return { lines: { Z8: euros(r.ligneZ8), SR: euros(r.ligneSr) } }
  })
}

// ---------------------------------------------------------------- 2056-SD

const T2056_REGULATED = { opening: ['3T', '3U', '3V', '3X', 'IJ', '3Y'], dotations: ['TA', 'TD', 'TG', 'TM', 'IK', 'TP'], reprises: ['TB', 'TE', 'TH', 'TN', 'IL', 'TQ'], closing: ['TC', 'TF', 'TI', 'TO', 'IM', 'TR'] } as const
const T2056_RISKS = {
  opening: ['4A', '4E', '4N', '4T', '4X', '5B', '5F', 'EO', '5R', '5V'],
  dotations: ['4B', '4F', '4P', '4U', '4Y', '5C', '5H', 'EP', '5S', '5W'],
  reprises: ['4C', '4G', '4R', '4V', '4Z', '5D', '5J', 'EQ', '5T', '5X'],
  closing: ['4D', '4H', '4S', '4W', '5A', '5E', '5K', 'ER', '5U', '5Y'],
} as const
// Millésime 2025: one more line of risk provisions, « Provisions pour pertes sur marchés à terme » (4J, 4K, 4L, 4M).
const T2056_RISKS_2025 = {
  opening: ['4A', '4E', '4J', '4N', '4T', '4X', '5B', '5F', 'EO', '5R', '5V'],
  dotations: ['4B', '4F', '4K', '4P', '4U', '4Y', '5C', '5H', 'EP', '5S', '5W'],
  reprises: ['4C', '4G', '4L', '4R', '4V', '4Z', '5D', '5J', 'EQ', '5T', '5X'],
  closing: ['4D', '4H', '4M', '4S', '4W', '5A', '5E', '5K', 'ER', '5U', '5Y'],
} as const
const T2056_IMPAIRMENT = {
  opening: ['6A', '6E', '02', '9U', '06', '6N', '6T', '6X'],
  dotations: ['6B', '6F', '03', '9V', '07', '6P', '6U', '6Y'],
  reprises: ['6C', '6G', '04', '9W', '08', '6R', '6V', '6Z'],
  closing: ['6D', '6H', '05', '9X', '09', '6S', '6W', '7A'],
} as const
const T2056_OTHER = ['D3', 'D4', 'D5', 'UE', 'UG', 'UJ', 'UF', 'UH', 'UK'] as const
type T2056Group = typeof T2056_REGULATED | typeof T2056_RISKS_2025 | typeof T2056_IMPAIRMENT
type T2056In = T2056Group['opening' | 'dotations' | 'reprises'][number] | (typeof T2056_OTHER)[number]
type T2056Out = T2056Group['closing'][number] | 'D6' | '3Z' | 'TS' | 'TT' | 'TU' | '5Z' | 'TV' | 'TW' | 'TX' | '7B' | 'TY' | 'TZ' | 'UA' | '7C' | 'UB' | 'UC' | 'UD'

export interface Form2056 {
  /** Box 4M (with 4J, 4K, 4L in the input) is on the millésime 2025 only. */
  lines: Euros<Exclude<T2056Out, '4M'>> & Partial<Euros<'4M'>>
  /** UE + UG + UJ make the total of the dotations (UB). */
  dotationsSplit: boolean
  /** UF + UH + UK make the total of the reprises (UC). */
  reprisesSplit: boolean
  /** A line ends below zero: more reprises than the provision. */
  negativeAmount: boolean
  /** Box 10, when `equityMethodDepreciationCents` is given: the depreciation of the titres mis en équivalence at the closing, computed by the rules of CGI art. 39, 1, 5°, rounded to the euro. */
  line10?: number
}

/**
 * 2056-SD, provisions inscrites au bilan: the amount at the end of each line
 * (opening + dotations − reprises), D6 (the "dont majorations de 30 %" line,
 * not added to total I), total I (3Z, TS, TT, TU), total II (5Z, TV, TW, TX),
 * total III (7B, TY, TZ, UA) and the grand total (7C, UB, UC, UD).
 */
export function form2056Provisions(input: {
  millesime: number
  boxes: Boxes<T2056In>
  /** Box 10: depreciation of the titres mis en équivalence at the closing (CGI art. 39, 1, 5°), as the declarant computes it, in cents. */
  equityMethodDepreciationCents?: number
}): ForMillesime<Form2056> {
  return held(input.millesime, SOURCES_2050, () => {
    const [g1, g2, g3] = [T2056_REGULATED, input.millesime === 2025 ? T2056_RISKS_2025 : T2056_RISKS, T2056_IMPAIRMENT]
    const b = reader<T2056In>('2056-SD', input.boxes, [g1.opening, g1.dotations, g1.reprises, g2.opening, g2.dotations, g2.reprises, g3.opening, g3.dotations, g3.reprises, T2056_OTHER])
    const r = pick(input.millesime, T2056_25, T2056).provisionsInscritesAuBilan({
      reglementeesDebutIn: b.list(g1.opening),
      reglementeesDotationsIn: b.list(g1.dotations),
      reglementeesReprisesIn: b.list(g1.reprises),
      ligneD3In: b.one('D3'),
      ligneD4In: b.one('D4'),
      ligneD5In: b.one('D5'),
      risquesDebutIn: b.list(g2.opening),
      risquesDotationsIn: b.list(g2.dotations),
      risquesReprisesIn: b.list(g2.reprises),
      depreciationsDebutIn: b.list(g3.opening),
      depreciationsDotationsIn: b.list(g3.dotations),
      depreciationsReprisesIn: b.list(g3.reprises),
      ligneUeIn: b.one('UE'),
      ligneUgIn: b.one('UG'),
      ligneUjIn: b.one('UJ'),
      ligneUfIn: b.one('UF'),
      ligneUhIn: b.one('UH'),
      ligneUkIn: b.one('UK'),
    })
    const [t1, t2, t3] = [r.reglementees, r.risques, r.depreciations]
    return {
      lines: {
        ...keyed(g1.closing, t1.fin),
        ...keyed(g2.closing, t2.fin),
        ...keyed(g3.closing, t3.fin),
        D6: euros(r.ligneD6),
        '3Z': euros(t1.totalDebut), TS: euros(t1.totalDotations), TT: euros(t1.totalReprises), TU: euros(t1.totalFin),
        '5Z': euros(t2.totalDebut), TV: euros(t2.totalDotations), TW: euros(t2.totalReprises), TX: euros(t2.totalFin),
        '7B': euros(t3.totalDebut), TY: euros(t3.totalDotations), TZ: euros(t3.totalReprises), UA: euros(t3.totalFin),
        '7C': euros(r.ligne7c), UB: euros(r.ligneUb), UC: euros(r.ligneUc), UD: euros(r.ligneUd),
      },
      dotationsSplit: r.dotationsVentilees,
      reprisesSplit: r.reprisesVentilees,
      negativeAmount: r.montantNegatif,
      ...(input.equityMethodDepreciationCents !== undefined && {
        line10: euros(
          pick(input.millesime, T2056_25, T2056).titresMisEnEquivalence({
            montantDeLaDepreciationIn: money(input.equityMethodDepreciationCents, 'equityMethodDepreciationCents'),
          }).ligne10,
        ),
      }),
    }
  })
}

// ---------------------------------------------------------------- 2057-SD

const T2057_RECEIVABLES = ['UL', 'UP', 'UT', 'VA', 'UX', 'Z1', 'UY', 'UZ', 'VM', 'VB', 'VN', 'VP', 'VC', 'VR', 'VS'] as const
const T2057_DEBTS = ['7Y', '7Z', 'VG', 'VH', '8A', '8B', '8C', '8D', '8E', 'VW', 'VX', 'VQ', '8J', 'VI', '8K', 'Z2', '8L'] as const
type T2057Receivable = (typeof T2057_RECEIVABLES)[number]
type T2057Debt = (typeof T2057_DEBTS)[number]

/**
 * 2057-SD, cadre A, état des créances. The form prints a code for the gross
 * amount of each line only (and for the split of the first three): every
 * column is keyed here by the code of the gross amount of its line. Gives
 * the part at more than one year of each line (gross − within one year),
 * the totals VT, VU and VV, and UN, US and UW (the part at more than one
 * year of UL, UP and UT).
 */
export function form2057Receivables(input: {
  millesime: number
  gross: Boxes<T2057Receivable>
  withinOneYear?: Boxes<T2057Receivable>
}): ForMillesime<{ lines: Euros<'VT' | 'VU' | 'VV' | 'UN' | 'US' | 'UW'>; overOneYear: Euros<T2057Receivable>; excessMaturity: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, T2057_25, T2057).etatDesCreances({
      brutIn: reader('2057-SD (A), montant brut', input.gross, [T2057_RECEIVABLES]).list(T2057_RECEIVABLES),
      aUnAnAuPlusIn: reader('2057-SD (A), à 1 an au plus', input.withinOneYear, [T2057_RECEIVABLES]).list(T2057_RECEIVABLES),
    })
    const overOneYear = keyed(T2057_RECEIVABLES, r.aPlusDUnAn)
    return {
      lines: { VT: euros(r.ligneVt), VU: euros(r.ligneVu), VV: euros(r.ligneVv), UN: overOneYear.UL, US: overOneYear.UP, UW: overOneYear.UT },
      overOneYear,
      excessMaturity: r.echeanceExcessive,
    }
  })
}

/**
 * 2057-SD, cadre B, état des dettes, every column keyed by the code of the
 * gross amount of its line: the part at more than five years of each line
 * (gross − within one year − one to five years), the totals VY and VZ and
 * those of columns 3 and 4, which have no code.
 */
export function form2057Debts(input: {
  millesime: number
  gross: Boxes<T2057Debt>
  withinOneYear?: Boxes<T2057Debt>
  oneToFiveYears?: Boxes<T2057Debt>
}): ForMillesime<{ lines: Euros<'VY' | 'VZ'>; overFiveYears: Euros<T2057Debt>; oneToFiveYearsTotal: number; overFiveYearsTotal: number; excessMaturity: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, T2057_25, T2057).etatDesDettes({
      brutIn: reader('2057-SD (B), montant brut', input.gross, [T2057_DEBTS]).list(T2057_DEBTS),
      aUnAnAuPlusIn: reader('2057-SD (B), à 1 an au plus', input.withinOneYear, [T2057_DEBTS]).list(T2057_DEBTS),
      aPlusDUnAnEtCinqAnsAuPlusIn: reader("2057-SD (B), à plus d'1 an et 5 ans au plus", input.oneToFiveYears, [T2057_DEBTS]).list(T2057_DEBTS),
    })
    return {
      lines: { VY: euros(r.ligneVy), VZ: euros(r.ligneVz) },
      overFiveYears: keyed(T2057_DEBTS, r.aPlusDeCinqAns),
      oneToFiveYearsTotal: euros(r.totalAPlusDUnAnEtCinqAnsAuPlus),
      overFiveYearsTotal: euros(r.totalAPlusDeCinqAns),
      excessMaturity: r.echeanceExcessive,
    }
  })
}

// ---------------------------------------------------------------- 2059-A-SD to 2059-D-SD

/** Columns 9, 10 and 11 of a line of the 2059-A-SD, in cents: a gain is positive, a loss negative. */
export interface GainQualification {
  shortTermCents?: number
  longTerm19Cents?: number
  /** 15 % or 12,80 %. */
  longTerm15Cents?: number
  longTerm0Cents?: number
  /** Column 11: gain taxable at 19 % (CGI art. 208 C). */
  taxableAt19Cents?: number
}

export interface Form2059AInput {
  millesime: number
  /** Lines 1 to 12, one entry per asset sold: columns 2, 3, 4, 5 and 7, then its qualification. */
  disposals: Array<
    GainQualification & {
      originalValueCents: number
      /** Column 3; left out or 0 when the asset was not revalued. */
      revaluedNetValueCents?: number
      taxFreeDepreciationCents?: number
      otherDepreciationCents?: number
      salePriceCents: number
    }
  >
  /** Lines 13 to 20 (autres éléments). */
  otherItems?: GainQualification[]
}

export interface Form2059A {
  /** By asset sold: column 6 (revalued net value if given, else original value, minus columns 4 and 5) and column 8 (sale price − column 6). */
  disposals: Array<{ residualValue: number; gainOrLoss: number }>
  /** Columns 9, 10 and 11 add up to column 8 on every line 1 to 12. */
  fullyQualified: boolean
  /** Cadre A: total of column 9, lines 1 to 20. */
  netShortTerm: number
  /** Cadre B: total of column 10, lines 1 to 20, and its split by rate. */
  netLongTerm: { total: number; at19: number; at15: number; at0: number }
  /** Cadre C: total of column 11. */
  otherTaxableAt19: number
}

/** 2059-A-SD, détermination des plus et moins-values: residual value and gain or loss of each asset sold, cadres A, B and C. */
export function form2059AGains(input: Form2059AInput): ForMillesime<Form2059A> {
  return held(input.millesime, SOURCES_2050, () => {
    type Disposal = Form2059AInput['disposals'][number]
    const column = (pick: (d: Disposal) => number | undefined, name: string) => input.disposals.map((d, i) => money(pick(d) ?? 0, `disposals[${i}].${name}`))
    const other = (pick: (d: GainQualification) => number | undefined, name: string) => (input.otherItems ?? []).map((d, i) => money(pick(d) ?? 0, `otherItems[${i}].${name}`))
    const r = pick(input.millesime, A59_25, A59).plusEtMoinsValues({
      valeursDOrigineIn: column((d) => d.originalValueCents, 'originalValueCents'),
      valeursNettesReevalueesIn: column((d) => d.revaluedNetValueCents, 'revaluedNetValueCents'),
      amortissementsEnFranchiseIn: column((d) => d.taxFreeDepreciationCents, 'taxFreeDepreciationCents'),
      autresAmortissementsIn: column((d) => d.otherDepreciationCents, 'otherDepreciationCents'),
      prixDeVenteIn: column((d) => d.salePriceCents, 'salePriceCents'),
      courtTermeIn: column((d) => d.shortTermCents, 'shortTermCents'),
      longTerme19In: column((d) => d.longTerm19Cents, 'longTerm19Cents'),
      longTerme15In: column((d) => d.longTerm15Cents, 'longTerm15Cents'),
      longTerme0In: column((d) => d.longTerm0Cents, 'longTerm0Cents'),
      taxablesA19In: column((d) => d.taxableAt19Cents, 'taxableAt19Cents'),
      autresCourtTermeIn: other((d) => d.shortTermCents, 'shortTermCents'),
      autresLongTerme19In: other((d) => d.longTerm19Cents, 'longTerm19Cents'),
      autresLongTerme15In: other((d) => d.longTerm15Cents, 'longTerm15Cents'),
      autresLongTerme0In: other((d) => d.longTerm0Cents, 'longTerm0Cents'),
      autresTaxablesA19In: other((d) => d.taxableAt19Cents, 'taxableAt19Cents'),
    })
    return {
      disposals: r.valeursResiduelles.map((v, i) => ({ residualValue: euros(v), gainOrLoss: euros(r.plusOuMoinsValues[i]) })),
      fullyQualified: r.qualificationComplete,
      netShortTerm: euros(r.cadreA),
      netLongTerm: { total: euros(r.cadreB), at19: euros(r.cadreB19), at15: euros(r.cadreB15), at0: euros(r.cadreB0) },
      otherTaxableAt19: euros(r.cadreC),
    }
  })
}

export interface Form2059B {
  /** By line: amount left to reintegrate. */
  remaining: number[]
  /** Totals of the four columns (TOTAL 1, TOTAL 2 or TOTAL of cadre B). */
  totals: { netGains: number; previouslyReintegrated: number; reintegratedThisYear: number; remaining: number }
  /** A line has reintegrated more than its gain. */
  excessReintegration: boolean
}

/**
 * 2059-B-SD, for one group of lines (gains of the year, TOTAL 1; gains of
 * earlier years, TOTAL 2; cadre B, TOTAL): the amount left to reintegrate
 * (gain at the origin − reintegrated earlier − reintegrated this year) and
 * the totals of the four columns.
 */
export function form2059BDeferredGains(input: {
  millesime: number
  rows: Array<{ netGainCents: number; previouslyReintegratedCents?: number; reintegratedThisYearCents?: number }>
}): ForMillesime<Form2059B> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, B59_25, B59).suiviDesPlusValues({
      montantsNetsIn: input.rows.map((x, i) => money(x.netGainCents, `rows[${i}].netGainCents`)),
      anterieurementReintegresIn: input.rows.map((x, i) => money(x.previouslyReintegratedCents ?? 0, `rows[${i}].previouslyReintegratedCents`)),
      rapportesAuResultatIn: input.rows.map((x, i) => money(x.reintegratedThisYearCents ?? 0, `rows[${i}].reintegratedThisYearCents`)),
    })
    return {
      remaining: r.restantAReintegrer.map(euros),
      totals: {
        netGains: euros(r.totalMontantsNets),
        previouslyReintegrated: euros(r.totalAnterieurementReintegres),
        reintegratedThisYear: euros(r.totalRapportesAuResultat),
        remaining: euros(r.totalRestantAReintegrer),
      },
      excessReintegration: r.reintegrationExcessive,
    }
  })
}

export interface LongTermLosses<T> {
  /** By line (N, then N − 1 to N − 10): balance left. */
  balances: number[]
  /** Totals of the columns, which the table does not print. */
  totals: T
  /** A line has imputed more than its losses. */
  excessImputation: boolean
  /** The imputations on long-term gains stay within the long-term gain of the year. */
  withinYearGain: boolean
}

/** 2059-C-SD, cadre I (impôt sur le revenu): balance of the losses at 12,8 % of each line, column 1 − column 2. */
export function form2059CIncomeTaxLosses(input: {
  millesime: number
  /** Long-term gain of the year at 12,8 %, recalled at the top of the table. */
  yearGainCents: number
  rows: Array<{ lossesCents: number; imputedCents?: number }>
}): ForMillesime<LongTermLosses<{ losses: number; imputed: number; balance: number }>> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, C59_25, C59).moinsValuesImpotSurLeRevenu({
      plusValueDeLExerciceIn: money(input.yearGainCents, 'yearGainCents'),
      moinsValuesIn: input.rows.map((x, i) => money(x.lossesCents, `rows[${i}].lossesCents`)),
      imputationsIn: input.rows.map((x, i) => money(x.imputedCents ?? 0, `rows[${i}].imputedCents`)),
    })
    return {
      balances: r.soldes.map(euros),
      totals: { losses: euros(r.totalMoinsValues), imputed: euros(r.totalImputations), balance: euros(r.totalSoldes) },
      excessImputation: r.imputationExcessive,
      withinYearGain: r.imputationsDansLaLimite,
    }
  })
}

/** 2059-C-SD, cadre II (impôt sur les sociétés): balance to carry forward of each line, column 6 = 2 + 3 − 4 − 5. */
export function form2059CCorporateTaxLosses(input: {
  millesime: number
  /** Long-term gain of the year at 15 % (or 19 %), recalled at the top of the table. */
  yearGainCents: number
  /** Columns 2 to 5. */
  rows: Array<{ lossesCents?: number; lossesImputableOnResultCents?: number; imputedOnGainsCents?: number; imputedOnResultCents?: number }>
}): ForMillesime<LongTermLosses<{ losses: number; lossesImputableOnResult: number; imputedOnGains: number; imputedOnResult: number; balance: number }>> {
  return held(input.millesime, SOURCES_2050, () => {
    type Row = (typeof input.rows)[number]
    const column = (pick: (x: Row) => number | undefined, name: string) => input.rows.map((x, i) => money(pick(x) ?? 0, `rows[${i}].${name}`))
    const r = pick(input.millesime, C59_25, C59).moinsValuesImpotSurLesSocietes({
      plusValueDeLExerciceIn: money(input.yearGainCents, 'yearGainCents'),
      moinsValuesIn: column((x) => x.lossesCents, 'lossesCents'),
      moinsValuesImputablesSurLeResultatIn: column((x) => x.lossesImputableOnResultCents, 'lossesImputableOnResultCents'),
      imputationsSurLesPlusValuesIn: column((x) => x.imputedOnGainsCents, 'imputedOnGainsCents'),
      imputationsSurLeResultatIn: column((x) => x.imputedOnResultCents, 'imputedOnResultCents'),
    })
    return {
      balances: r.soldes.map(euros),
      totals: {
        losses: euros(r.totalMoinsValues),
        lossesImputableOnResult: euros(r.totalMoinsValuesImputablesSurLeResultat),
        imputedOnGains: euros(r.totalImputationsSurLesPlusValues),
        imputedOnResult: euros(r.totalImputationsSurLeResultat),
        balance: euros(r.totalSoldes),
      },
      excessImputation: r.imputationExcessive,
      withinYearGain: r.imputationsDansLaLimite,
    }
  })
}

/** Sub-accounts of the réserve spéciale, by the rate their gains were taxed at. */
const D59_RATES = ['10', '15', '18', '19', '25'] as const
type D59Rate = (typeof D59_RATES)[number]

/** Lines 1, 2, 4 and 5 of a sub-account of cadre I of the 2059-D-SD, in cents. */
export interface SpecialReserveAccount {
  previousClosingCents?: number
  absorbedCents?: number
  withdrawnWithTaxCents?: number
  withdrawnWithoutTaxCents?: number
}

/** 2059-D-SD, cadre I, by sub-account ('10', '15', '18', '19', '25'): line 3 (1 + 2), line 6 (4 + 5) and line 7 (3 − 6). */
export function form2059DSpecialReserve(input: {
  millesime: number
  accounts: Partial<Record<D59Rate, SpecialReserveAccount>>
}): ForMillesime<{ accounts: Record<D59Rate, { line3: number; line6: number; line7: number }>; excessWithdrawal: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    for (const rate of Object.keys(input.accounts)) {
      if (!(D59_RATES as readonly string[]).includes(rate)) throw new RangeError(`2059-D-SD has no sub-account at ${rate} %`)
    }
    const line = (pick: (a: SpecialReserveAccount) => number | undefined, name: string) => D59_RATES.map((rate) => money(pick(input.accounts[rate] ?? {}) ?? 0, `accounts[${rate}].${name}`))
    const r = pick(input.millesime, D59_25, D59).reserveSpecialeDesPlusValues({
      ligne1In: line((a) => a.previousClosingCents, 'previousClosingCents'),
      ligne2In: line((a) => a.absorbedCents, 'absorbedCents'),
      ligne4In: line((a) => a.withdrawnWithTaxCents, 'withdrawnWithTaxCents'),
      ligne5In: line((a) => a.withdrawnWithoutTaxCents, 'withdrawnWithoutTaxCents'),
    })
    const accounts = Object.fromEntries(D59_RATES.map((rate, i) => [rate, { line3: euros(r.ligne3[i]), line6: euros(r.ligne6[i]), line7: euros(r.ligne7[i]) }])) as Record<D59Rate, { line3: number; line6: number; line7: number }>
    return { accounts, excessWithdrawal: r.prelevementExcessif }
  })
}

/**
 * 2059-D-SD, cadre I: the sub-accounts of the réserve spéciale des
 * plus-values à long terme, by the rate printed on the form ("Taxées à 10 %
 * | 15 % | 18 % | 19 % | 25 %"), in percent and in the order of the columns.
 * They are the reduced rates of the impôt sur les sociétés at which the
 * long-term gains carried to the reserve were taxed (CGI art. 219 I a, former
 * versions); the form is the text that fixes the columns.
 */
export function form2059DReserveRates(millesime: number): ForMillesime<{ ratesPercent: number[] }> {
  return held(millesime, SOURCES_2050, () => ({ ratesPercent: pick(millesime, D59_25, D59).sousComptesDeLaReserve({}).taux.map(percent) }))
}

/** 2059-D-SD, cadre II, réserve spéciale des provisions pour fluctuation des cours: closing = opening + absorbed − withdrawn (columns 3 and 4). */
export function form2059DPriceFluctuationReserve(input: {
  millesime: number
  openingCents: number
  absorbedCents?: number
  withdrawnWithTaxCents?: number
  withdrawnWithoutTaxCents?: number
}): ForMillesime<{ closing: number; excessWithdrawal: boolean }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, D59_25, D59).reserveSpecialeFluctuationDesCours({
      ouvertureIn: money(input.openingCents, 'openingCents'),
      societesAbsorbeesIn: money(input.absorbedCents ?? 0, 'absorbedCents'),
      prelevesAvecComplementIn: money(input.withdrawnWithTaxCents ?? 0, 'withdrawnWithTaxCents'),
      prelevesSansComplementIn: money(input.withdrawnWithoutTaxCents ?? 0, 'withdrawnWithoutTaxCents'),
    })
    return { closing: euros(r.cloture), excessWithdrawal: r.prelevementExcessif }
  })
}

// ------------------------------------------- 2059-E-SD, 2033-E-SD: accounts

export interface ValueAddedBox {
  /** The box, as printed on the form ('OA', '108'). */
  box: string
  /**
   * The notice puts a condition the account number does not tell: a disposal
   * that belongs to the normal and current activity, a rental of more than
   * six months, a tax on turnover... The preparer decides whether the
   * amount, or which part of it, goes to the box.
   */
  conditional: boolean
}

/** Numbers formed by the first digits of an account number, from the first digit to the whole number. */
function accountStarts(account: string): bigint[] {
  if (!/^[1-9]\d{0,17}$/.test(account)) throw new RangeError(`account must be an account number (digits, not starting with 0), got ${account}`)
  return Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))
}

/**
 * The boxes of the value added table, 2059-E-SD (régime réel) or 2033-E-SD
 * (régime simplifié), that the notice (2032-NOT-SD, 2033-NOT-SD) gives for an
 * account of the PCG. `balance` is the sense of the balance; for accounts 603
 * and 713, the notice takes the balance of the two together (OD/111 when
 * credit, OQ/145 when debit). An account the notice names for no box gives
 * none: the notices name accounts only for this table, not for the other
 * tables of the liasse.
 */
export function valueAddedBoxes(input: { millesime: number; form: '2059-E' | '2033-E'; account: string; balance: 'debit' | 'credit' }): ForMillesime<{ boxes: ValueAddedBox[] }> {
  if (input.form !== '2059-E' && input.form !== '2033-E') throw new RangeError(`form must be '2059-E' or '2033-E', got ${String(input.form)}`)
  if (input.balance !== 'debit' && input.balance !== 'credit') throw new RangeError(`balance must be 'debit' or 'credit', got ${String(input.balance)}`)
  const sources = input.form === '2059-E' ? SOURCES_2050 : SOURCES_2033
  return held(input.millesime, sources, () => {
    const args = { debutsDuNumeroIn: accountStarts(input.account), soldeDebiteurIn: input.balance === 'debit' }
    const cases =
      input.form === '2059-E' ? pick(input.millesime, E59_25, E59).casesDuCompte(args).cases.map((c) => ({ box: c.caseDuTableau.tag as string, conditional: c.sousCondition })) : pick(input.millesime, E33_25, E33).casesDuCompte(args).cases.map((c) => ({ box: (c.caseDuTableau.tag as string).replace(/^Case/, ''), conditional: c.sousCondition }))
    return { boxes: cases }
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

/**
 * The « dont » boxes of the 2058-A-SD that the totals do not add, and the box
 * each is part of: RB (rents exempt from reintegration, art. 239 sexies D) in
 * RA; SW (zone d'entreprises) and SU (excess interest, art. 39-1-3° and 212)
 * in WQ; the exceptional deductions of art. 39 decies to 39 decies G (X9, YH,
 * YA, YC, YB, YD, YI, YL) in XG. M8 and ZI are placed by liasseAdjustmentLine.
 */
export const A58_PARTS = {
  RB: ['RA'], SW: ['WQ'], SU: ['WQ'], X9: ['XG'], YH: ['XG'], YA: ['XG'], YC: ['XG'], YB: ['XG'], YD: ['XG'], YI: ['XG'], YL: ['XG'],
} as const

export interface Form2058A {
  /** The « dont » boxes (A58_PARTS), when `parts` is given. */
  parts?: PartsOfBoxes<keyof typeof A58_PARTS>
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
export function form2058ATaxResult(input: TaxResultInput<A58In> & { parts?: Boxes<keyof typeof A58_PARTS> }): ForMillesime<Form2058A> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-A-SD', input.boxes, [A58_XE, A58_XW, A58_K7, A58_REINTEGRATIONS, A58_XF, A58_DEDUCTIONS, ['WB']])
    const r = pick(input.millesime, A58_25, A58).resultatFiscal({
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
      ...(input.parts && {
        parts: (() => {
          const codes = Object.keys(A58_PARTS) as (keyof typeof A58_PARTS)[]
          const pv = reader('2058-A-SD (dont)', input.parts, [codes])
          const value = (c: string) => ((codes as string[]).includes(c) ? pv.one(c as keyof typeof A58_PARTS) : b.one(c as A58In))
          const run = (i: never) => (input.millesime === 2025 ? A58_25.casesDont(i) : A58.casesDont(i))
          return partsOfBoxes(A58_PARTS, value, run)
        })(),
      }),
    }
  })
}

// ---------------------------------------------------------------- 2058-B-SD, 2058-C-SD

/** 2058-B-SD, cadre I, suivi des déficits: K5 (XB + XL), K6 (K4 + K4 bis − K5), YJ (XO), YK (K6 + YJ). */
export function form2058BDeficits(input: { millesime: number; boxes: Boxes<'K4' | 'K4 bis' | 'XB' | 'XL' | 'XO'> }): ForMillesime<DeficitsFollowUp<'K5' | 'K6' | 'YJ' | 'YK'>> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-B-SD (I)', input.boxes, [['K4', 'K4 bis', 'XB', 'XL', 'XO']])
    const r = pick(input.millesime, B58_25, B58).suiviDesDeficits({ ligneK4In: b.one('K4'), ligneK4BisIn: b.one('K4 bis'), ligneXbIn: b.one('XB'), ligneXlIn: b.one('XL'), ligneXoIn: b.one('XO') })
    return { lines: { K5: euros(r.ligneK5), K6: euros(r.ligneK6), YJ: euros(r.ligneYj), YK: euros(r.ligneYk) }, excessImputation: r.imputationExcessive }
  })
}

const B58_DOTATIONS = ['ZV', '8X', '8Z', '9B', '9D', '9F', '9H', '9K', '9M', '9P', '9S'] as const
const B58_REPRISES = ['ZW', '8Y', '9A', '9C', '9E', '9G', '9J', '9L', '9N', '9R', '9T'] as const

/**
 * The boxes of the deficits table of the liasse, in the order the form
 * prints them: 2033-D-SD cadre II (`simplified`: 982, 982 bis, 982 ter,
 * 983, 984, 860, 870) or 2058-B-SD cadre I (`normal`: K4, K4 bis, K4 ter,
 * K5, K6, YJ, YK); opening, transferred by right, number of transfers,
 * imputed, reportable, deficit of the exercice, total left to carry.
 */
export function deficitTableBoxes(input: { millesime: number; regime: 'simplified' | 'normal' }): ForMillesime<{ opening: string; transferred: string; operations: string; imputed: string; reportable: string; created: string; total: string }> {
  const sources = input.regime === 'simplified' ? SOURCES_2033 : SOURCES_2050
  return held(input.millesime, sources, () => {
    const m = input.regime === 'simplified' ? pick(input.millesime, D33_25, D33) : pick(input.millesime, B58_25, B58)
    const boxes = m.casesDesDeficits({}).cases.map((c: { tag: string }) => c.tag.replace(/^Case/, '').replace(/Bis$/, ' bis').replace(/Ter$/, ' ter'))
    const [opening, transferred, operations, imputed, reportable, created, total] = boxes
    return { opening, transferred, operations, imputed, reportable, created, total }
  })
}

/** A kind of non-deductible provision or accrued charge of cadre III of the 2058-B-SD. */
export type Form2058BProvisionKind = 'paidLeave' | 'risksAndCharges' | 'impairment' | 'accruedCharges'

/**
 * The boxes cadre III of the 2058-B-SD prints for a kind, in the order of
 * the table: paid leave ZV / ZW (one line), provisions for risks and
 * charges 8X / 8Y to 9B / 9C (three), impairment 9D / 9E to 9H / 9J
 * (three), accrued charges 9K / 9L to 9S / 9T (four); `dotation` the box of
 * the allowance of the exercice, `reprise` that of the reversal.
 */
export function form2058BProvisionBoxes(input: { millesime: number; kind: Form2058BProvisionKind }): ForMillesime<{ lines: { dotation: (typeof B58_DOTATIONS)[number]; reprise: (typeof B58_REPRISES)[number] }[] }> {
  return held(input.millesime, SOURCES_2050, () => {
    const m = pick(input.millesime, B58_25, B58)
    const N = m.NatureDuCadreIII
    const nature = { paidLeave: N.CongesAPayer, risksAndCharges: N.ProvisionsPourRisquesEtCharges, impairment: N.ProvisionsPourDepreciation, accruedCharges: N.ChargesAPayer }[input.kind](null)
    const box = (c: { tag: string }) => c.tag.replace(/^Case/, '')
    const r = m.casesDuCadreIII({ natureIn: nature })
    return { lines: r.lignes.map((l) => ({ dotation: box(l.dotation) as (typeof B58_DOTATIONS)[number], reprise: box(l.reprise) as (typeof B58_REPRISES)[number] })) }
  })
}

/** 2058-B-SD, cadre III: totals YN (dotations ZV to 9S, carried to WI of the 2058-A-SD) and YO (reprises ZW to 9T, carried to WU). */
export function form2058BNonDeductibleProvisions(input: {
  millesime: number
  boxes: Boxes<(typeof B58_DOTATIONS | typeof B58_REPRISES)[number]>
}): ForMillesime<{ lines: Euros<'YN' | 'YO'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-B-SD (III)', input.boxes, [B58_DOTATIONS, B58_REPRISES])
    const r = pick(input.millesime, B58_25, B58).provisionsNonDeductibles({ dotationsIn: b.list(B58_DOTATIONS), reprisesIn: b.list(B58_REPRISES) })
    return { lines: { YN: euros(r.ligneYn), YO: euros(r.ligneYo) } }
  })
}

/**
 * 2058-B-SD, cadre II and the consequences of the méthode par composants
 * (CGI art. 237 septies): ZT, the deductible amount of the paid-leave rights
 * acquired by the employees, dotations of the exercice (régime of CGI art.
 * 39, 1, 1° bis, first paragraph), rounded to the euro; L1, the amount of
 * the reintegration (positive) or deduction (negative) at the opening of the
 * exercice (the form prints only this box of the three columns), and the
 * net amount at the end (opening − imputations of the exercice).
 */
export function form2058BLeaveAndComponents(input: {
  millesime: number
  paidLeaveDotationsCents: number
  componentsOpeningCents?: number
  componentsImputationsCents?: number
}): ForMillesime<{ lines: Euros<'ZT' | 'L1'>; componentsNetClosing: number }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, B58_25, B58).cadreIIEtComposants({
      dotationsCongesPayesIn: money(input.paidLeaveDotationsCents, 'paidLeaveDotationsCents'),
      montantAuDebutIn: money(input.componentsOpeningCents ?? 0, 'componentsOpeningCents'),
      imputationsIn: money(input.componentsImputationsCents ?? 0, 'componentsImputationsCents'),
    })
    return { lines: { ZT: euros(r.ligneZt), L1: euros(r.ligneL1) }, componentsNetClosing: euros(r.montantNetALaFin) }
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
    const r = pick(input.millesime, C58_25, C58).affectationDuResultat({ originesIn: b.list(C58_ORIGINS), affectationsIn: b.list(C58_ALLOCATIONS) })
    return { lines: { '0F': euros(r.ligne0f), ZH: euros(r.ligneZh) }, totalsEqual: r.totauxEgaux }
  })
}

const C58_EXTERNAL = ['YT', 'XQ', 'YU', 'SS', 'YV', 'ST'] as const
const C58_TAXES = ['YW', '9Z'] as const

/** 2058-C-SD, détail des postes: ZJ (line FW of the 2052-SD: YT, XQ, YU, SS, YV, ST) and YX (line FX: YW, 9Z). */
export function form2058CDetail(input: { millesime: number; boxes: Boxes<(typeof C58_EXTERNAL | typeof C58_TAXES)[number]> }): ForMillesime<{ lines: Euros<'ZJ' | 'YX'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-C-SD', input.boxes, [C58_EXTERNAL, C58_TAXES])
    const r = pick(input.millesime, C58_25, C58).detailDesPostes({ autresAchatsEtChargesExternesIn: b.list(C58_EXTERNAL), impotsEtTaxesIn: b.list(C58_TAXES) })
    return { lines: { ZJ: euros(r.ligneZj), YX: euros(r.ligneYx) } }
  })
}

/** 2058-C-SD, renseignements divers: YY (TVA collectée) and YZ (TVA déductible sur biens et services), rounded to the euro. */
export function form2058CVat(input: { millesime: number; collectedVatCents: number; deductibleVatCents: number }): ForMillesime<{ lines: Euros<'YY' | 'YZ'> }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, C58_25, C58).montantsDeTva({
      tvaCollecteeIn: money(input.collectedVatCents, 'collectedVatCents'),
      tvaDeductibleBiensEtServicesIn: money(input.deductibleVatCents, 'deductibleVatCents'),
    })
    return { lines: { YY: euros(r.ligneYy), YZ: euros(r.ligneYz) } }
  })
}

const C58_GROUP = ['JA', 'JK', 'JL', 'JM', 'JC', 'JD', 'JN', 'JO', 'JP', 'JF'] as const

/**
 * 2058-C-SD, cadres « Divers » and « Régime de groupe »: ZK (the highest
 * interest rate paid to the associés, in percent; given, or computed from
 * `partnerSums`), ZR (1 when the company
 * has subsidiaries and holdings to list on the 2059-G-SD, else 0), RG (aid
 * received that gave the donor the reduction of CGI art. 238 bis, 4), RH
 * (investment received that gave the investor the exceptional depreciation
 * of art. 217 octies), the group boxes (the company as if it had never been
 * a member: JA, JK, JL, JM, JC; the group: JD, JN, JO, JP, JF), rounded to
 * the euro, and JH (1 the parent, 2 a subsidiary, 0 outside the group
 * régime: the box stays empty). The SIRET of the parent (JJ) is text the
 * caller writes.
 */
export function form2058CMiscellaneous(input: {
  millesime: number
  /** ZK, in percent, at most two decimals (3.5 for 3,50 %). */
  highestInterestRatePercent?: number
  /**
   * Instead of `highestInterestRatePercent`: the sums the associés put at
   * the company's disposal (current accounts, loans, advances...), each with
   * its remuneration rate and its indexation rate, in percent with at most
   * two decimals; ZK is the highest of their sums (notice 2032-NOT-SD: « Le
   * taux d'intérêt comprend, le cas échéant, le taux d'indexation et le taux
   * de rémunération proprement dit »), 0 with none.
   */
  partnerSums?: { remunerationRatePercent: number; indexationRatePercent?: number }[]
  subsidiariesAndHoldings: boolean
  boxes?: Boxes<'RG' | 'RH' | (typeof C58_GROUP)[number]>
  groupRole?: 'none' | 'parent' | 'subsidiary'
}): ForMillesime<{ lines: Euros<'RG' | 'RH' | (typeof C58_GROUP)[number]>; ZK: number; ZR: 0 | 1; JH: 0 | 1 | 2 }> {
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-C-SD (divers)', input.boxes, [['RG', 'RH'], C58_GROUP])
    const m = pick(input.millesime, C58_25, C58)
    const Q = m.QualiteDansLeGroupe
    const role = { none: Q.HorsDuRegimeDeGroupe, parent: Q.SocieteMere, subsidiary: Q.SocieteFiliale }[input.groupRole ?? 'none'](null)
    if (input.partnerSums && input.highestInterestRatePercent !== undefined) throw new RangeError('give highestInterestRatePercent or partnerSums, not both')
    const zk = input.partnerSums
      ? m.tauxServiAuxAssocies({
          sommesIn: input.partnerSums.map((x, i) => ({
            tauxDeRemuneration: hundredths(x.remunerationRatePercent, `partnerSums[${i}].remunerationRatePercent`),
            tauxDIndexation: hundredths(x.indexationRatePercent ?? 0, `partnerSums[${i}].indexationRatePercent`),
          })),
        }).ligneZk
      : hundredths(input.highestInterestRatePercent ?? 0, 'highestInterestRatePercent')
    const r = m.renseignementsDivers({
      ligneZkIn: zk,
      filialesEtParticipationsIn: input.subsidiariesAndHoldings,
      aidesPercuesIn: b.one('RG'),
      investissementRecuIn: b.one('RH'),
      societeJaIn: b.one('JA'), societeJkIn: b.one('JK'), societeJlIn: b.one('JL'), societeJmIn: b.one('JM'), societeJcIn: b.one('JC'),
      groupeJdIn: b.one('JD'), groupeJnIn: b.one('JN'), groupeJoIn: b.one('JO'), groupeJpIn: b.one('JP'), groupeJfIn: b.one('JF'),
      qualiteDansLeGroupeIn: role,
    })
    return {
      lines: {
        RG: euros(r.ligneRg), RH: euros(r.ligneRh),
        JA: euros(r.ligneJa), JK: euros(r.ligneJk), JL: euros(r.ligneJl), JM: euros(r.ligneJm), JC: euros(r.ligneJc),
        JD: euros(r.ligneJd), JN: euros(r.ligneJn), JO: euros(r.ligneJo), JP: euros(r.ligneJp), JF: euros(r.ligneJf),
      },
      ZK: decimalNumber(zk),
      ZR: Number(r.ligneZr) as 0 | 1,
      JH: Number(r.ligneJh) as 0 | 1 | 2,
    }
  })
}

const C58_RBS_BOXES = ['WR', 'XH', 'RD', 'A2', 'SW', 'ZY', 'XD', 'XF', 'JQ', 'JR', 'WB', 'WD', 'SU'] as const
const C58_RBS_EXCEPTIONAL = ['X9', 'YH', 'YA', 'YB', 'YC', 'YD', 'YI', 'YL'] as const

/**
 * 2058-C-SD, travailleurs indépendants (millésime 2026 only): the revenu
 * brut social by the formula of notice 2032-NOT-SD, WR − XH + RD + A2 − SW
 * + ZY + XD + XF + X9 + YH + YA + YB + YC + YD + YI + YL + JQ − JR (the « ou »
 * between WR and XH read as the tax result WR − XH); for managers and
 * partners of a company (not a sole trader nor an EURL) WB, WD and SU also
 * deducted. Positive in JT, negative in JS. Boxes in cents, each rounded to
 * the euro.
 */
export function form2058CSocialGrossIncome(input: {
  millesime: number
  boxes: Boxes<(typeof C58_RBS_BOXES)[number] | (typeof C58_RBS_EXCEPTIONAL)[number]>
  companyManagerOrPartner: boolean
}): ForMillesime<{ amountCents: number; lines: Euros<'JS' | 'JT'> }> {
  // Lines JQ to JT first appear on the millésime 2026.
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  return held(input.millesime, SOURCES_2050, () => {
    const b = reader('2058-C-SD (revenu brut social)', input.boxes, [C58_RBS_BOXES, C58_RBS_EXCEPTIONAL])
    const r = C58.revenuBrutSocial({
      ligneWrIn: b.one('WR'), ligneXhIn: b.one('XH'), ligneRdIn: b.one('RD'), ligneA2In: b.one('A2'), ligneSwIn: b.one('SW'),
      ligneZyIn: b.one('ZY'), ligneXdIn: b.one('XD'), ligneXfIn: b.one('XF'),
      deductionsExceptionnellesIn: b.list(C58_RBS_EXCEPTIONAL),
      ligneJqIn: b.one('JQ'), ligneJrIn: b.one('JR'),
      gerantOuAssocieDeSocieteIn: input.companyManagerOrPartner,
      ligneWbIn: b.one('WB'), ligneWdIn: b.one('WD'), ligneSuIn: b.one('SU'),
    })
    return { amountCents: cents(r.montant), lines: { JS: euros(r.ligneJs), JT: euros(r.ligneJt) } }
  })
}

// ---------------------------------------------------------------- 2033-B-SD and 2058-A-SD: where an adjustment goes

/** An adjustment from the accounting result to the tax result, by what it comes from. */
export type LiasseAdjustment =
  | 'corporateTax'
  | 'companyVehicleTax'
  | 'excessDepreciation'
  | 'nonDeductiblePersonalBenefits'
  | 'finesAndPenalties'
  | 'excessCurrentAccountInterest'
  | 'carryBackClaim'
  | 'nonDeductibleProvisions'
  | 'nonDeductibleProvisionReversals'
  | 'parentSubsidiaryDividends'
  | 'parentSubsidiaryCostShare'
  | 'corporateTaxRefund'
  | 'nonProfessionalAssetsTax'
  /** Net long-term gain on participations taxed at 0 % (deducted). */
  | 'participationNetGain'
  /** Net long-term loss under the 0 % rate (added back). */
  | 'participationNetLoss'
  /** Share of costs of 12 % of the gross gains under the 0 % rate (added back). */
  | 'participationCostShare'
  /** Any other add-back the table does not name (« Divers à réintégrer », « Réintégrations diverses »). */
  | 'otherAddBack'
  /** Any other deduction the table does not name (« Divers à déduire », « Déductions diverses »). */
  | 'otherDeduction'
  /** Profits of an entity established in a privileged tax country (CGI art. 209 B), added back. */
  | 'controlledForeignCompanyProfit'
  /** Sumptuary expenses of CGI art. 39-4 (hunting, fishing, residences, pleasure boats), added back. */
  | 'sumptuaryExpenses'

export interface LiasseAdjustmentLine {
  /** The line of the table: 316, 318, 322, 324, 330, 350 (2033-B); I7, L7, WD, WE, WF, WG, WH, WI, WJ, WQ, WU, XA, XZ, XG, ZN (2058-A). */
  line: string
  /** The « dont » box the amount is also shown in: 247 or 346 (2033-B), ZI (2058-A, under XG), 2A (2058-A, the cost share netted in XA) or M8 (2058-A, under WQ); null when none. */
  dont: string | null
  /** Added back (réintégration); false for a deduction. */
  addBack: boolean
}

/**
 * The line of the tax result table (2033-B-SD, régime simplifié; 2058-A-SD,
 * régime réel normal) on which an adjustment is added back or deducted, as
 * the tables and their notices name it: also non-deductible provisions
 * (322; WI) and their reversals (WU), parent-subsidiary dividends (350; XA)
 * and their 5 % or 1 % cost share (330; box 2A of XA, which reduces the
 * deduction: `addBack` true), the taxe sur les actifs non professionnels
 * (324). Readings, where no line names them: fines and penalties go to 330
 * (« Divers à réintégrer »); the reversal of a provision on the 2033-B and a
 * corporate tax refund booked as income to 350 / XG; the taxe sur les actifs
 * non professionnels to WQ on the 2058-A.
 * The long-term items of the 0 % rate: net gain WH / 350 (deducted), net
 * loss ZN / 330, share of costs of 12 % WQ dont M8 / 330 (notices
 * 2032-NOT-SD and 2033-NOT-SD).
 * Any other add-back or deduction: 330 / WQ and 350 / XG. The profits of
 * article 209 B of the CGI: L7 on the 2058-A (« Résultats bénéficiaires
 * visés à l'article 209 B du CGI », part of K7); on the 2033-B, which names
 * no line for them, 330 (reading). The sumptuary expenses of article 39-4
 * of the CGI: WF on the 2058-A (« Autres charges et dépenses somptuaires
 * (art. 39-4 du CGI) »); on the 2033-B, 330, whose notice lists the charges
 * of hunting, fishing, residences and pleasure boats among the « Divers à
 * réintégrer ».
 */
export function liasseAdjustmentLine(input: { millesime: number; regime: 'simplified' | 'normal'; adjustment: LiasseAdjustment }): ForMillesime<LiasseAdjustmentLine> {
  if (input.regime === 'simplified') {
    return held(input.millesime, SOURCES_2033, () => {
      const m = pick(input.millesime, B33_25, B33)
      const kinds: Record<LiasseAdjustment, B33.Retraitement> = {
        corporateTax: m.Retraitement.ImpotSurLesSocietes(null),
        companyVehicleTax: m.Retraitement.TaxeSurLesVehiculesDesSocietes(null),
        excessDepreciation: m.Retraitement.AmortissementsExcedentaires(null),
        nonDeductiblePersonalBenefits: m.Retraitement.AvantagesPersonnelsNonDeductibles(null),
        finesAndPenalties: m.Retraitement.AmendesEtPenalites(null),
        excessCurrentAccountInterest: m.Retraitement.InteretsExcedentairesDesComptesCourants(null),
        carryBackClaim: m.Retraitement.CreanceDeReportEnArriere(null),
        nonDeductibleProvisions: m.Retraitement.ProvisionsNonDeductibles(null),
        nonDeductibleProvisionReversals: m.Retraitement.ReprisesDeProvisionsNonDeductibles(null),
        parentSubsidiaryDividends: m.Retraitement.ProduitsDesSocietesMeres(null),
        parentSubsidiaryCostShare: m.Retraitement.QuotePartDeFraisEtCharges(null),
        corporateTaxRefund: m.Retraitement.DegrevementDImpotSurLesSocietes(null),
        nonProfessionalAssetsTax: m.Retraitement.TaxeSurLesActifsNonProfessionnels(null),
        participationNetGain: m.Retraitement.PlusValueNetteParticipations(null),
        participationNetLoss: m.Retraitement.MoinsValueNetteParticipations(null),
        participationCostShare: m.Retraitement.QuotePartSurPlusValues(null),
        otherAddBack: m.Retraitement.ReintegrationDiverse(null),
        otherDeduction: m.Retraitement.DeductionDiverse(null),
        controlledForeignCompanyProfit: m.Retraitement.BeneficesArticle209B(null),
        sumptuaryExpenses: m.Retraitement.DepensesSomptuaires(null),
      }
      const r = m.ligneDuRetraitement({ retraitementIn: kinds[input.adjustment] })
      return { line: r.ligne.tag.replace(/^Ligne/, ''), dont: r.dont.tag === 'Present' ? r.dont.value.tag.replace(/^Ligne/, '') : null, addBack: r.reintegration }
    })
  }
  return held(input.millesime, SOURCES_2050, () => {
    const m = pick(input.millesime, A58_25, A58)
    const kinds: Record<LiasseAdjustment, A58.Retraitement> = {
      corporateTax: m.Retraitement.ImpotSurLesSocietes(null),
      companyVehicleTax: m.Retraitement.TaxeSurLesVehiculesDesSocietes(null),
      excessDepreciation: m.Retraitement.AmortissementsExcedentaires(null),
      nonDeductiblePersonalBenefits: m.Retraitement.AvantagesPersonnelsNonDeductibles(null),
      finesAndPenalties: m.Retraitement.AmendesEtPenalites(null),
      excessCurrentAccountInterest: m.Retraitement.InteretsExcedentairesDesComptesCourants(null),
      carryBackClaim: m.Retraitement.CreanceDeReportEnArriere(null),
      nonDeductibleProvisions: m.Retraitement.ProvisionsNonDeductibles(null),
      nonDeductibleProvisionReversals: m.Retraitement.ReprisesDeProvisionsNonDeductibles(null),
      parentSubsidiaryDividends: m.Retraitement.ProduitsDesSocietesMeres(null),
      parentSubsidiaryCostShare: m.Retraitement.QuotePartDeFraisEtCharges(null),
      corporateTaxRefund: m.Retraitement.DegrevementDImpotSurLesSocietes(null),
      nonProfessionalAssetsTax: m.Retraitement.TaxeSurLesActifsNonProfessionnels(null),
      participationNetGain: m.Retraitement.PlusValueNetteParticipations(null),
      participationNetLoss: m.Retraitement.MoinsValueNetteParticipations(null),
      participationCostShare: m.Retraitement.QuotePartSurPlusValues(null),
      otherAddBack: m.Retraitement.ReintegrationDiverse(null),
      otherDeduction: m.Retraitement.DeductionDiverse(null),
      controlledForeignCompanyProfit: m.Retraitement.BeneficesArticle209B(null),
      sumptuaryExpenses: m.Retraitement.DepensesSomptuaires(null),
    }
    const r = m.ligneDuRetraitement({ retraitementIn: kinds[input.adjustment] })
    return { line: r.ligne.tag.replace(/^Ligne/, ''), dont: r.dontZi ? 'ZI' : r.case2a ? '2A' : r.dontM8 ? 'M8' : null, addBack: r.reintegration }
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
  return held(input.millesime, SOURCES_2065_CONTRIBUTIONS, () => {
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
  return held(input.millesime, SOURCES_2065_CONTRIBUTIONS, () => {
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
    return { total: euros(pick(input.millesime, Bis2065_25, Bis2065).repartitionDesDistributions({ distributionsIn: b.list(BIS_DISTRIBUTIONS) }).totalAAH) }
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
    const r = pick(input.millesime, Bis2065_25, Bis2065).moinsValuesALongTerme({
      aLOuvertureIn: money(input.openingCents, 'openingCents'),
      imputeeIn: money(input.imputedCents, 'imputedCents'),
      realiseeIn: money(input.realisedCents, 'realisedCents'),
    })
    return { carriedForward: euros(r.restantAReporter), excessImputation: r.imputationExcessive }
  })
}

/** Cadre C, 3 of the 2065-SD: « Abattements sur le bénéfice et exonérations », in the order of the form. */
export const FORM_2065_RELIEFS = {
  '44_sexies': 'EntrepriseNouvelle',
  '44_sexies_0_a': 'JeuneEntrepriseInnovante',
  '44_quindecies_a': 'FranceRuralitesRevitalisation',
  '44_quaterdecies': 'ZoneFrancheNouvelleGeneration',
  '44_terdecies': 'ZoneDeRestructurationDeLaDefense',
  '44_sexdecies': 'BassinsUrbainsADynamiser',
  '44_quindecies': 'ZoneDeRevitalisationRurale',
  '44_octies_a': 'ZoneFrancheUrbaine',
  '44_duodecies': 'BassinsDEmploiARedynamiser',
  '44_septdecies': 'ZoneDeDeveloppementPrioritaire',
  siic: 'SocieteDInvestissementImmobilierCotee',
  exempt_profit_or_loss: 'BeneficeOuDeficitExonere',
  exempt_gains_15: 'PlusValuesExonereesA15',
} as const
export type Form2065Relief = keyof typeof FORM_2065_RELIEFS

export interface Form2065Input {
  millesime: number
  /** Exercice ouvert le, clos le (yyyy-mm-dd). */
  openedOn: string
  closedOn: string
  /** Length of the exercice, for the 42 500 € ceiling of the 15 % rate (CGI 219, I, b): whole months or days. */
  length: { months: number } | { days: number }
  regime: 'simplified' | 'normal'
  groupResult?: boolean
  innovativeSme?: boolean
  tonnageTax?: boolean
  /** Date d'entrée dans le groupe (yyyy-mm-dd). */
  joinedGroupOn?: string | null
  changedActivity?: boolean
  /** Résultat fiscal, cents, negative for a loss, without the 10 % patent result and the gains. */
  taxResultCents: number
  /** Chiffre d'affaires HT of the exercice (sum of the members for a group parent), cents. */
  turnoverCents: number
  /** Capital fully paid up, and held for 75 % at least by natural persons (CGI 219, I, b). Default true. */
  capitalFullyPaid?: boolean
  heldByNaturalPersons?: boolean
  patentResultCents?: number
  /** C2, cents. */
  longTermGains15Cents?: number
  longTermGains19Cents?: number
  exemptGains238QuindeciesCents?: number
  otherGains19Cents?: number
  longTermGains0Cents?: number
  /** C3, cents by relief (the exempt profit or loss may be negative). */
  reliefs?: Partial<Record<Form2065Relief, number>>
  /** C4: option for the overseas tax credit (244 quater W). */
  overseasCreditOption?: boolean
  /** Millésime 2026, cadres F (CES) and I (CTM), cents. */
  ces?: { previousTurnoverCents: number; corporateTaxCents: number; previousCorporateTaxCents: number }
  ctm?: { operatingResultCents: number; previousOperatingResultCents: number }
  /** Cadre D, imputations 1 and 2, cents. */
  imputationSecuritiesCents?: number
  imputationTreatyCreditCents?: number
  /** Cadre E: net rental receipts subject to the 2,5 % contribution, cents. */
  rentalReceiptsCents?: number
  /** Cadre F: computerised accounting (default true). */
  computerisedAccounting?: boolean
  /** Millésime 2026: date of the examen de conformité fiscale. */
  ecfDate?: string | null
  /** Millésime 2025: the OGA/OMGA or viseur conventionné box. */
  approvedBody?: 'none' | 'oga_omga' | 'viseur'
}

export interface Form2065 {
  openedOn: string
  closedOn: string
  simplifiedRegimeBox: boolean
  normalRegimeBox: boolean
  groupResultBox: boolean
  innovativeSmeBox: boolean
  tonnageTaxBox: boolean
  joinedGroupOn: string | null
  changedActivityBox: boolean
  /** C1, whole euros: the profit at the normal rate and at 15 % (CGI 219), the loss, the 10 % patent result. */
  profitNormalRate: number
  profit15: number
  loss: number
  patentResult10: number
  /** C2, whole euros. */
  longTermGains15: number
  longTermGains19: number
  exemptGains238Quindecies: number
  otherGains19: number
  longTermGains0: number
  /** C3, whole euros, and their total (2058-A-SD XF or 2033-B-SD 342). */
  reliefs: Record<Form2065Relief, number>
  reliefsTotal: number
  overseasCreditOptionBox: boolean
  /** Cadre F (CES) and I (CTM), millésime 2026 only: whole euros, rates in percent. */
  ces: { base: number; turnover: number; ratePercent: number; contribution: number } | null
  ctm: { base: number; ratePercent: number; contribution: number } | null
  /** Cadre D, whole euros. */
  imputation1: number
  imputation2: number
  /** Cadre E: receipts and the 2,5 % contribution (CGI 234 quindecies), whole euros. */
  rentalReceipts: number
  rentalContribution: number
  computerisedAccountingYes: boolean
  computerisedAccountingNo: boolean
  /** 2026: date of the ECF; 2025: OGA/OMGA and viseur boxes. */
  ecfDate: string | null
  ogaOmgaBox: boolean
  viseurBox: boolean
}

const optDay = (d: string | null | undefined): R.Option<R.CDate> => (d == null ? R.absent : R.present(day(d)))
const optIso = (o: R.Option<R.CDate>): string | null => (o.tag === 'Absent' ? null : iso(o.value))
const wholeCount = (n: number, name: string): bigint => {
  if (!Number.isSafeInteger(n) || n <= 0) throw new RangeError(`${name} must be a positive whole number, got ${n}`)
  return BigInt(n)
}

/**
 * Every box of the declaration n° 2065-SD (millésimes 2025 and 2026). C1 is
 * computed: the profit split between the 15 % rate and the normal rate by
 * CGI 219 (Cgi_219.ImpôtSurLesSociétés: chiffre d'affaires threshold, capital
 * conditions, ceiling prorated to the length of the exercice; before 2023,
 * when 219 is not in Catala, all at the normal rate), the loss. Cadre E gives
 * the contribution of CGI 234 quindecies; cadres F and I (2026) the CES and
 * CTM. The other boxes are the inputs rounded to the nearest euro.
 */
export function form2065Boxes(input: Form2065Input): ForMillesime<Form2065> {
  return held(input.millesime, SOURCES_2065, () => {
    const opt = (c: number | undefined, name: string) => money(c ?? 0, name)
    const dispositifs = D2065.Dispositif
    const reliefs = Object.entries(input.reliefs ?? {}).map(([k, v]) => {
      if (!(k in FORM_2065_RELIEFS)) throw new RangeError(`reliefs: no relief ${k}`)
      return { dispositif: dispositifs[FORM_2065_RELIEFS[k as Form2065Relief]](null), montant: money(v ?? 0, `reliefs.${k}`) }
    })
    const common = {
      exerciceOuvertLeIn: day(input.openedOn),
      exerciceClosLeIn: day(input.closedOn),
      dureeExerciceIn:
        'months' in input.length
          ? Cgi219.DureeExercice.MoisEntiers(wholeCount(input.length.months, 'length.months'))
          : Cgi219.DureeExercice.Jours(wholeCount(input.length.days, 'length.days')),
      regimeIn: input.regime === 'simplified' ? D2065.RegimeDImposition.RegimeSimplifieDImposition(null) : D2065.RegimeDImposition.RegimeReelNormal(null),
      resultatDEnsembleDuGroupeIn: input.groupResult ?? false,
      pmeInnovanteIn: input.innovativeSme ?? false,
      taxationAuTonnageIn: input.tonnageTax ?? false,
      dateDEntreeDansLeGroupeIn: optDay(input.joinedGroupOn),
      changementDActiviteIn: input.changedActivity ?? false,
      resultatFiscalIn: money(input.taxResultCents, 'taxResultCents'),
      chiffreDAffairesIn: money(input.turnoverCents, 'turnoverCents'),
      capitalEntierementLibereIn: input.capitalFullyPaid ?? true,
      detentionPersonnesPhysiquesIn: input.heldByNaturalPersons ?? true,
      resultatNetDesBrevetsIn: opt(input.patentResultCents, 'patentResultCents'),
      pvLongTerme15In: opt(input.longTermGains15Cents, 'longTermGains15Cents'),
      pvLongTerme19In: opt(input.longTermGains19Cents, 'longTermGains19Cents'),
      pvExonerees238QuindeciesIn: opt(input.exemptGains238QuindeciesCents, 'exemptGains238QuindeciesCents'),
      autresPv19In: opt(input.otherGains19Cents, 'otherGains19Cents'),
      pvLongTerme0In: opt(input.longTermGains0Cents, 'longTermGains0Cents'),
      abattementsIn: reliefs,
      option244QuaterWIn: input.overseasCreditOption ?? false,
      imputationRevenusMobiliersIn: opt(input.imputationSecuritiesCents, 'imputationSecuritiesCents'),
      imputationCreditDImpotConventionnelIn: opt(input.imputationTreatyCreditCents, 'imputationTreatyCreditCents'),
      recettesNettesLocativesIn: opt(input.rentalReceiptsCents, 'rentalReceiptsCents'),
      comptabiliteInformatiseeIn: input.computerisedAccounting ?? true,
    }
    const visas = { none: D2065_25.Visa.AucunVisa, oga_omga: D2065_25.Visa.OgaOmga, viseur: D2065_25.Visa.ViseurConventionne }
    const r25 = input.millesime === 2025 ? D2065_25.declaration({ ...common, visaIn: visas[input.approvedBody ?? 'none'](null) } as D2065_25.DeclarationIn) : null
    const r26 =
      input.millesime === 2025
        ? null
        : D2065.declaration({
            ...common,
            cesChiffreDAffairesExercicePrecedentIn: opt(input.ces?.previousTurnoverCents, 'ces.previousTurnoverCents'),
            cesImpotExerciceIn: opt(input.ces?.corporateTaxCents, 'ces.corporateTaxCents'),
            cesImpotExercicePrecedentIn: opt(input.ces?.previousCorporateTaxCents, 'ces.previousCorporateTaxCents'),
            ctmResultatExploitationExerciceIn: opt(input.ctm?.operatingResultCents, 'ctm.operatingResultCents'),
            ctmResultatExploitationExercicePrecedentIn: opt(input.ctm?.previousOperatingResultCents, 'ctm.previousOperatingResultCents'),
            dateDeLExamenDeConformiteIn: optDay(input.ecfDate),
          })
    const r = (r25 ?? r26)!
    const reliefBoxes: Record<Form2065Relief, bigint> = {
      '44_sexies': r.entrepriseNouvelle44Sexies,
      '44_sexies_0_a': r.jeuneEntrepriseInnovante44Sexies0A,
      '44_quindecies_a': r.franceRuralitesRevitalisation44QuindeciesA,
      '44_quaterdecies': r.zoneFrancheNouvelleGeneration44Quaterdecies,
      '44_terdecies': r.zoneRestructurationDefense44Terdecies,
      '44_sexdecies': r.bassinsUrbains44Sexdecies,
      '44_quindecies': r.zoneRevitalisationRurale44Quindecies,
      '44_octies_a': r.zoneFrancheUrbaine44OctiesA,
      '44_duodecies': r.bassinsEmploi44Duodecies,
      '44_septdecies': r.zoneDeveloppementPrioritaire44Septdecies,
      siic: r.societeInvestissementImmobilierCotee,
      exempt_profit_or_loss: r.beneficeOuDeficitExonere,
      exempt_gains_15: r.plusValuesExonerees15,
    }
    return {
      openedOn: iso(r.caseExerciceOuvertLe),
      closedOn: iso(r.caseExerciceClosLe),
      simplifiedRegimeBox: r.caseRegimeSimplifie,
      normalRegimeBox: r.caseRegimeReelNormal,
      groupResultBox: r.caseResultatDEnsembleDuGroupe,
      innovativeSmeBox: r.casePmeInnovantes,
      tonnageTaxBox: r.caseTaxationAuTonnage,
      joinedGroupOn: optIso(r.caseDateDEntreeDansLeGroupe),
      changedActivityBox: r.caseChangementDActivite,
      profitNormalRate: euros(r.beneficeImposableAuTauxNormal),
      profit15: euros(r.beneficeImposableA15),
      loss: euros(r.deficit),
      patentResult10: euros(r.resultatNetDesBrevets10),
      longTermGains15: euros(r.casePvLongTerme15),
      longTermGains19: euros(r.casePvLongTerme19),
      exemptGains238Quindecies: euros(r.casePvExonerees238Quindecies),
      otherGains19: euros(r.caseAutresPv19),
      longTermGains0: euros(r.casePvLongTerme0),
      reliefs: Object.fromEntries(Object.entries(reliefBoxes).map(([k, v]) => [k, euros(v)])) as Record<Form2065Relief, number>,
      reliefsTotal: euros(r.totalAbattementsEtExonerations),
      overseasCreditOptionBox: r.caseOption244QuaterW,
      ces: r26 ? { base: euros(r26.cesBase), turnover: euros(r26.cesChiffreDAffaires), ratePercent: percent(r26.cesTaux), contribution: euros(r26.cesContribution) } : null,
      ctm: r26 ? { base: euros(r26.ctmBase), ratePercent: percent(r26.ctmTaux), contribution: euros(r26.ctmContribution) } : null,
      imputation1: euros(r.imputation1),
      imputation2: euros(r.imputation2),
      rentalReceipts: euros(r.recettesNettesSoumisesALaContribution),
      rentalContribution: euros(r.contributionSurLesRevenusLocatifs),
      computerisedAccountingYes: r.caseComptabiliteInformatiseeOui,
      computerisedAccountingNo: r.caseComptabiliteInformatiseeNon,
      ecfDate: r26 ? optIso(r26.caseDateDeLExamenDeConformite) : null,
      ogaOmgaBox: r25 ? r25.caseOgaOmga : false,
      viseurBox: r25 ? r25.caseViseurConventionne : false,
    }
  })
}

export interface Form2065BisMember {
  /** Columns 2 and 3: shares held, year of the payment. */
  shares: number
  year: number
  /** Columns 4 to 8, cents. */
  salaryCents: number
  representationAllowancesCents?: number
  representationRefundsCents?: number
  professionalAllowancesCents?: number
  professionalRefundsCents?: number
}

export interface Form2065Bis {
  /** Cadre G, lines a to j and total (a à h), whole euros. */
  distributions: Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j', number>
  total: number
  /** Cadre H, columns 2 to 8 of each line, amounts in whole euros. */
  members: { shares: number; year: number; salary: number; representationAllowances: number; representationRefunds: number; professionalAllowances: number; professionalRefunds: number }[]
  /** Cadre J: salaries (a), rétrocessions (b), and the four lines of the long-term losses for each rate, whole euros. */
  salaries: number
  retrocessions: number
  longTermLosses: Record<'0' | '15' | '19', { opening: number; imputed: number; realised: number; carriedForward: number; excessImputation: boolean }>
  /** Cadre K: gifts (whole euros) and number of receipts. */
  gifts: number
  receipts: number
}

/** Every box of the annexe n° 2065 bis-SD (millésimes 2025 and 2026), rounded to the nearest euro; the total of cadre G and the long-term losses carried forward are computed. */
export function form2065BisBoxes(input: {
  millesime: number
  /** Cadre G, lines a to j, cents. */
  distributions?: Partial<Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j', number>>
  members?: Form2065BisMember[]
  salariesCents?: number
  retrocessionsCents?: number
  longTermLosses?: Partial<Record<'0' | '15' | '19', { openingCents: number; imputedCents: number; realisedCents: number }>>
  giftsCents?: number
  receipts?: number
}): ForMillesime<Form2065Bis> {
  return held(input.millesime, SOURCES_2065, () => {
    const d = (k: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j') => money(input.distributions?.[k] ?? 0, `distributions.${k}`)
    const losses = (rate: '0' | '15' | '19') => {
      const l = input.longTermLosses?.[rate]
      return {
        aLOuverture: money(l?.openingCents ?? 0, `longTermLosses.${rate}.openingCents`),
        imputee: money(l?.imputedCents ?? 0, `longTermLosses.${rate}.imputedCents`),
        realisee: money(l?.realisedCents ?? 0, `longTermLosses.${rate}.realisedCents`),
      }
    }
    const r = pick(input.millesime, Bis2065_25, Bis2065).annexe({
      ligneAIn: d('a'),
      ligneBIn: d('b'),
      ligneCIn: d('c'),
      ligneDIn: d('d'),
      ligneEIn: d('e'),
      ligneFIn: d('f'),
      ligneGIn: d('g'),
      ligneHIn: d('h'),
      ligneIIn: d('i'),
      ligneJIn: d('j'),
      remunerationsIn: (input.members ?? []).map((m, i) => ({
        nombreDeParts: shares(m.shares, `members[${i}].shares`),
        annee: shares(m.year, `members[${i}].year`),
        traitements: money(m.salaryCents, `members[${i}].salaryCents`),
        fraisDeRepresentationIndemnites: money(m.representationAllowancesCents ?? 0, `members[${i}].representationAllowancesCents`),
        fraisDeRepresentationRemboursements: money(m.representationRefundsCents ?? 0, `members[${i}].representationRefundsCents`),
        fraisProfessionnelsIndemnites: money(m.professionalAllowancesCents ?? 0, `members[${i}].professionalAllowancesCents`),
        fraisProfessionnelsRemboursements: money(m.professionalRefundsCents ?? 0, `members[${i}].professionalRefundsCents`),
      })),
      salairesIn: money(input.salariesCents ?? 0, 'salariesCents'),
      retrocessionsIn: money(input.retrocessionsCents ?? 0, 'retrocessionsCents'),
      moinsValues0In: losses('0'),
      moinsValues15In: losses('15'),
      moinsValues19In: losses('19'),
      donsIn: money(input.giftsCents ?? 0, 'giftsCents'),
      nombreDeRecusIn: shares(input.receipts, 'receipts'),
    })
    const loss = (rate: '0' | '15' | '19', m: { restantAReporter: bigint; imputationExcessive: boolean }) => {
      const l = losses(rate)
      return {
        opening: Math.round(cents(l.aLOuverture) / 100),
        imputed: Math.round(cents(l.imputee) / 100),
        realised: Math.round(cents(l.realisee) / 100),
        carriedForward: euros(m.restantAReporter),
        excessImputation: m.imputationExcessive,
      }
    }
    return {
      distributions: {
        a: euros(r.caseA),
        b: euros(r.caseB),
        c: euros(r.caseC),
        d: euros(r.caseD),
        e: euros(r.caseE),
        f: euros(r.caseF),
        g: euros(r.caseG),
        h: euros(r.caseH),
        i: euros(r.caseI),
        j: euros(r.caseJ),
      },
      total: euros(r.totalAAH),
      members: r.lignesH.map((m) => ({
        shares: Number(m.nombreDeParts),
        year: Number(m.annee),
        salary: euros(m.traitements),
        representationAllowances: euros(m.fraisDeRepresentationIndemnites),
        representationRefunds: euros(m.fraisDeRepresentationRemboursements),
        professionalAllowances: euros(m.fraisProfessionnelsIndemnites),
        professionalRefunds: euros(m.fraisProfessionnelsRemboursements),
      })),
      salaries: euros(r.caseSalairesA),
      retrocessions: euros(r.caseRetrocessionsB),
      longTermLosses: { '0': loss('0', r.mvlt0), '15': loss('15', r.mvlt15), '19': loss('19', r.mvlt19) },
      gifts: euros(r.caseDons),
      receipts: Number(r.caseNombreDeRecus),
    }
  })
}

// ---------------------------------------------------------------- Boxes of the statements: 2050-SD to 2053-SD, 2033-A-SD, 2033-B-SD

/** A table of the liasse whose boxes `formBoxes` lists. */
export type StatementTable = '2050' | '2051' | '2052' | '2053' | '2033-A' | '2033-B'

/**
 * What a box carries: an amount the preparer reports, a total the table
 * prints, an intermediate result ("RÉSULTAT D'EXPLOITATION"...), the result
 * of the year (bénéfice ou perte), or a "dont" box, a part of the amount of
 * another box (`of`) that enters no total.
 */
export type BoxRole = 'amount' | 'total' | 'result' | 'resultOfTheYear' | 'of'

/** The column of a box: brut and amortissements (2050-SD, 2033-A-SD assets), the liabilities, France, exports and total (sales of the 2052-SD), or the one column of the table. */
export type BoxColumn = 'gross' | 'depreciation' | 'liabilities' | 'france' | 'exports' | 'total' | 'single'

export interface StatementBox {
  /** As printed on the form ('DI', '136'; '1A'). */
  box: string
  role: BoxRole
  /** For a "dont" box, the box whose amount it is a part of. */
  of: string | null
  column: BoxColumn
}

/** A result box and the boxes its line names: `plus` added, `minus` subtracted ("1 – RÉSULTAT D'EXPLOITATION (I – II)": GG = FR − GF). */
export interface ResultFormula {
  box: string
  plus: string[]
  minus: string[]
}

const BOX_ROLES: Record<string, BoxRole> = { Montant: 'amount', Total: 'total', Resultat: 'result', ResultatDeLExercice: 'resultOfTheYear', Dont: 'of' }
const BOX_COLUMNS: Record<string, BoxColumn> = {
  Brut: 'gross',
  AmortissementsEtDepreciations: 'depreciation',
  Passif: 'liabilities',
  France: 'france',
  Exportations: 'exports',
  TotalDesColonnes: 'total',
  ColonneUnique: 'single',
}

type BoxesScope = () => {
  cases: readonly { caseDuTableau: { tag: string }; role: { tag: string; value: unknown }; colonne: { tag: string } }[]
  formules: readonly { caseDuTableau: { tag: string }; termes: readonly { caseDuTableau: { tag: string }; retranche: boolean }[] }[]
  resultatDeLExercice: { tag: 'Present'; value: { tag: string } } | { tag: 'Absent'; value: unknown }
}

const boxCode = (c: { tag: string }) => c.tag.replace(/^Case/, '')

/**
 * The boxes of the body of a table, in the order of the form (the renvois
 * printed at its foot are not listed), with what each carries and its
 * column; the result boxes with the boxes their line names; and the box of
 * the result of the year: DI (2051-SD), HN (2053-SD), 136 (2033-A-SD), 310
 * (2033-B-SD), none for 2050-SD and 2052-SD. Read from the forms of the
 * millésime (2050-LIASSE, cerfa 15949; 2033-SD, cerfa 15948): in 2026 the
 * 2053-SD prints HD and HH alone (HA to HC and HE to HG are gone), the
 * 2051-SD adds D1, the 2052-SD F1, G1, G2 and G3, the 2050-SD drops AX and
 * AY, the 2033-B-SD adds the "dont" box 380.
 */
export function formBoxes(input: { millesime: number; table: StatementTable }): ForMillesime<{ boxes: StatementBox[]; results: ResultFormula[]; resultOfTheYear: string | null }> {
  const scopes: Record<StatementTable, [Record<number, LawSource[]>, BoxesScope, BoxesScope]> = {
    '2050': [SOURCES_2050, () => T2050_25.casesDuTableau({}), () => T2050.casesDuTableau({})],
    '2051': [SOURCES_2050, () => T2051_25.casesDuTableau({}), () => T2051.casesDuTableau({})],
    '2052': [SOURCES_2050, () => T2052_25.casesDuTableau({}), () => T2052.casesDuTableau({})],
    '2053': [SOURCES_2050, () => T2053_25.casesDuTableau({}), () => T2053.casesDuTableau({})],
    '2033-A': [SOURCES_2033, () => A33_25.casesDuTableau({}), () => A33.casesDuTableau({})],
    '2033-B': [SOURCES_2033, () => B33_25.casesDuTableau({}), () => B33.casesDuTableau({})],
  }
  const s = scopes[input.table]
  if (!s) throw new RangeError(`table must be one of ${Object.keys(scopes).join(', ')}, got ${String(input.table)}`)
  return held(input.millesime, s[0], () => {
    const r = pick(input.millesime, s[1], s[2])()
    return {
      boxes: r.cases.map((c) => ({
        box: boxCode(c.caseDuTableau),
        role: BOX_ROLES[c.role.tag],
        of: c.role.tag === 'Dont' ? boxCode(c.role.value as { tag: string }) : null,
        column: BOX_COLUMNS[c.colonne.tag],
      })),
      results: r.formules.map((f) => ({
        box: boxCode(f.caseDuTableau),
        plus: f.termes.filter((t) => !t.retranche).map((t) => boxCode(t.caseDuTableau)),
        minus: f.termes.filter((t) => t.retranche).map((t) => boxCode(t.caseDuTableau)),
      })),
      resultOfTheYear: r.resultatDeLExercice.tag === 'Present' ? boxCode(r.resultatDeLExercice.value) : null,
    }
  })
}

/** A table of the liasse whose box labels `formBoxLabels` gives. */
export type LabelledTable = keyof typeof FORM_BOX_LABEL_PARTS

/**
 * The label of each box of the body of a table 2050-SD to 2053-SD (the
 * boxes `formBoxes` lists, in the same order), as the form of the millésime
 * prints it: « Chiffres d'affaires nets » for FJ, FK and FL of the 2052-SD.
 * The boxes of one line share its label; their column is in `formBoxes`.
 * The asterisk that sends to the notice, the renvois (« (3) ») and the
 * dotted fields are left out; a line that continues a heading printed with
 * it starts with the heading (FD: « Production vendue – Biens »; GA: « Sur
 * immobilisations – dotations aux amortissements »). The labels change with
 * the millésime: 2052-SD FZ is « Charges sociales » in 2025, « Cotisations
 * sociales » in 2026.
 */
export function formBoxLabels(input: { millesime: number; table: LabelledTable }): ForMillesime<{ labels: Readonly<Record<string, string>> }> {
  const t = FORM_BOX_LABEL_PARTS[input.table]
  if (!t) throw new RangeError(`table must be one of ${Object.keys(FORM_BOX_LABEL_PARTS).join(', ')}, got ${String(input.table)}`)
  return held(input.millesime, SOURCES_2050, () => {
    const parts = t[input.millesime] ?? {}
    return { labels: Object.fromEntries(Object.entries(parts).map(([box, p]) => [box, p.join(' – ')])) }
  })
}

// ---------------------------------------------------------------- 2052-SD: the sales line of an account

/** The sales lines of the 2052-SD: ventes de marchandises (FA, FB, FC), production vendue de biens (FD, FE, FF), de services (FG, FH, FI). */
export type SalesLine = 'goodsForResale' | 'producedGoods' | 'services'

const SALES_LINES: Record<string, { line: SalesLine; boxes: { france: string; exports: string; total: string } }> = {
  Marchandises: { line: 'goodsForResale', boxes: { france: 'FA', exports: 'FB', total: 'FC' } },
  Biens: { line: 'producedGoods', boxes: { france: 'FD', exports: 'FE', total: 'FF' } },
  Services: { line: 'services', boxes: { france: 'FG', exports: 'FH', total: 'FI' } },
}

export interface SalesLinePlacement {
  line: SalesLine
  /** The boxes of the line, by column: France, or exports and intra-EU deliveries (the customer decides, not the account), and the total. */
  boxes: { france: string; exports: string; total: string }
  /** A rebate, discount or refund granted (709x): subtracted from the line ("présentés après déduction des rabais, remises et ristournes accordés"). */
  deducted: boolean
  /** The line depends on a fact the account number does not tell (704 and 7094 works: goods when the company supplies both labour and the main materials, else services; 7087, 7088, 7098): the preparer decides. */
  conditional: boolean
}

/**
 * The sales line of the 2052-SD an account of the PCG (list of art. 1121-1)
 * goes to, from the definitions of the notice 2032-NOT-SD: 707 (and its
 * rebates 7097) on ventes de marchandises; 701, 702, 703 (7091, 7092) on
 * production vendue de biens; 705, 706, 7081 to 7086 (7095, 7096) on
 * services; 704 and 7094 on goods or services depending on the materials;
 * 7087, 7088 and 7098 on services, conditional. An account outside these
 * (not a sale) has no line. The PCG has no account 7093 since règlement ANC
 * n° 2022-06; a 7093 kept from an older chart starts with 709 only and gets
 * no line.
 */
export function form2052SalesLine(input: { millesime: number; account: string }): ForMillesime<{ placements: SalesLinePlacement[] }> {
  return held(input.millesime, SOURCES_2050, () => {
    const r = pick(input.millesime, T2052_25, T2052).rubriquesDesVentes({ debutsDuNumeroIn: accountStarts(input.account) })
    return {
      placements: r.rubriques.map((x) => ({ ...SALES_LINES[x.rubrique.tag], deducted: x.enDeduction, conditional: x.sousCondition })),
    }
  })
}

// ---------------------------------------------------------------- Lines and accounts: 2033-D-SD (cadre I), 2056-SD, 2057-SD

/** A table whose lines `liasseTableLines` gives with their accounts. */
export type LinesTable = '2033-D' | '2055' | '2056' | '2057' | '2058-C'

const LINE_LABELS: Record<LinesTable, Record<string, string>> = {
  "2033-D": {
    "AmortissementsDerogatoires": "Amortissements dérogatoires",
    "MajorationsExceptionnelles": "Dont majorations exceptionnelles de 30 %",
    "AutresProvisionsReglementees": "Autres provisions réglementées",
    "ProvisionsPourRisquesEtCharges": "Provisions pour risques et charges",
    "DepreciationSurImmobilisations": "Provisions pour dépréciation sur immobilisations",
    "DepreciationSurStocks": "Provisions pour dépréciation sur stocks et en cours",
    "DepreciationSurComptesClients": "Provisions pour dépréciation sur comptes clients",
    "AutresProvisionsPourDepreciation": "Autres provisions pour dépréciation",
    "TotalDuReleve": "TOTAL",
    "FondsCommercial": "Fonds commercial",
    "AutresImmobilisationsIncorporelles": "Autres immobilisations incorporelles",
    "Terrains": "Terrains",
    "Constructions": "Constructions",
    "InstallationsTechniques": "Installations techniques, matériel et outillage",
    "InstallationsGenerales": "Inst. générales, agencements et aménagements divers",
    "MaterielDeTransport": "Matériel de transport",
    "AutresImmobilisationsCorporelles": "Autres immobilisations corporelles",
    "TotalDesAmortissementsDerogatoires": "TOTAL"
  },
  "2055": {
    "FraisDEmissionDEmprunt": "Frais d'émission d'emprunt à étaler",
    "PrimesDeRemboursement": "Primes de remboursement des obligations"
  },
  "2056": {
    "ReconstitutionDesGisements": "Provisions pour reconstitution des gisements miniers et pétroliers",
    "ProvisionsPourInvestissement": "Provisions pour investissement (art. 237 bis A-II du CGI)",
    "HausseDesPrix": "Provisions pour hausse des prix",
    "AmortissementsDerogatoires": "Amortissements dérogatoires",
    "MajorationsExceptionnelles": "Dont majorations exceptionnelles de 30 %",
    "PretsDInstallation": "Provisions pour prêts d'installation (art. 39 quinquies H du CGI)",
    "AutresProvisionsReglementees": "Autres provisions réglementées",
    "TotalI": "TOTAL I",
    "Litiges": "Provisions pour litiges",
    "GarantiesDonneesAuxClients": "Provisions pour garanties données aux clients",
    "PertesSurMarchesATerme": "Provisions pour pertes sur marchés à terme",
    "AmendesEtPenalites": "Provisions pour amendes et pénalités",
    "PertesDeChange": "Provisions pour pertes de change",
    "Pensions": "Provisions pour pensions et obligations similaires",
    "Impots": "Provisions pour impôts",
    "RenouvellementDesImmobilisations": "Provisions pour renouvellement des immobilisations",
    "GrosEntretien": "Provisions pour gros entretien et grandes révisions",
    "CongesAPayer": "Provisions pour charges sociales et fiscales sur congés à payer",
    "AutresRisquesEtCharges": "Autres provisions pour risques et charges",
    "TotalII": "TOTAL II",
    "DepreciationIncorporelles": "Dépréciation sur immobilisations incorporelles",
    "DepreciationCorporelles": "Dépréciation sur immobilisations corporelles",
    "TitresMisEnEquivalence": "Dépréciation des titres mis en équivalence",
    "TitresDeParticipation": "Dépréciation des titres de participations",
    "AutresImmobilisationsFinancieres": "Dépréciation des autres immobilisations financières",
    "DepreciationSurStocks": "Dépréciation sur stocks et en cours",
    "DepreciationSurComptesClients": "Dépréciation sur comptes clients",
    "AutresProvisionsPourDepreciation": "Autres provisions pour dépréciation",
    "TotalIII": "TOTAL III",
    "TotalGeneral": "TOTAL GÉNÉRAL (I + II + III)",
    "DontDExploitation": "Dont dotations et reprises - d'exploitation",
    "DontFinancieres": "Dont dotations et reprises - financières",
    "DontExceptionnelles": "Dont dotations et reprises - exceptionnelles"
  },
  "2057": {
    "CreancesRattacheesADesParticipations": "Créances rattachées à des participations",
    "Prets": "Prêts",
    "AutresImmobilisationsFinancieres": "Autres immobilisations financières",
    "ClientsDouteux": "Clients douteux ou litigieux",
    "AutresCreancesClients": "Autres créances clients",
    "CreanceRepresentativeDeTitresPretes": "Créance représentative de titres prêtés ou remis en garantie",
    "ProvisionsSurTitresPretes": "Provisions pour dépréciation antérieurement constituée",
    "Personnel": "Personnel et comptes rattachés",
    "SecuriteSociale": "Sécurité sociale et autres organismes sociaux",
    "ImpotsSurLesBenefices": "État et autres collectivités publiques : Impôts sur les bénéfices",
    "TaxeSurLaValeurAjoutee": "État et autres collectivités publiques : Taxe sur la valeur ajoutée",
    "AutresImpots": "État et autres collectivités publiques : Autres impôts, taxes et versements assimilés",
    "EtatDivers": "État et autres collectivités publiques : Divers",
    "GroupeEtAssocies": "Groupe et associés",
    "DebiteursDivers": "Débiteurs divers",
    "ChargesConstateesDAvance": "Charges constatées d'avance",
    "TotalDesCreances": "TOTAUX",
    "EmpruntsObligatairesConvertibles": "Emprunts obligataires convertibles",
    "AutresEmpruntsObligataires": "Autres emprunts obligataires",
    "EmpruntsAUnAnAuPlusALOrigine": "Emprunts et dettes auprès des établissements de crédit à 1 an maximum à l'origine",
    "EmpruntsAPlusDUnAnALOrigine": "Emprunts et dettes auprès des établissements de crédit à plus d'1 an à l'origine",
    "EmpruntsEtDettesFinancieresDivers": "Emprunts et dettes financières divers",
    "Fournisseurs": "Fournisseurs et comptes rattachés",
    "PersonnelDettes": "Personnel et comptes rattachés",
    "SecuriteSocialeDettes": "Sécurité sociale et autres organismes sociaux",
    "ImpotsSurLesBeneficesDettes": "Impôts sur les bénéfices",
    "TaxeSurLaValeurAjouteeDettes": "Taxe sur la valeur ajoutée",
    "ObligationsCautionnees": "Obligations cautionnées",
    "AutresImpotsDettes": "Autres impôts, taxes et assimilés",
    "DettesSurImmobilisations": "Dettes sur immobilisations et comptes rattachés",
    "GroupeEtAssociesDettes": "Groupe et associés",
    "AutresDettes": "Autres dettes",
    "DetteRepresentativeDeTitresEmpruntes": "Dette représentative de titres empruntés ou remis en garantie",
    "ProduitsConstatesDAvance": "Produits constatés d'avance",
    "TotalDesDettes": "TOTAUX"
  },
  "2058-C": {
    "CreditBailMobilier": "Engagements de crédit-bail mobilier",
    "PrixDeRevientDesBiensEnCreditBail": "Précisez le prix de revient des biens pris en crédit-bail",
    "CreditBailImmobilier": "Engagements de crédit-bail immobilier",
    "EffetsEscomptesNonEchus": "Effets portés à l'escompte et non échus",
    "SousTraitance": "Sous-traitance",
    "Locations": "Locations, charges locatives et de copropriété",
    "LoyersDePlusDeSixMois": "dont montant des loyers des biens pris en location pour une durée > 6 mois",
    "PersonnelExterieur": "Personnel extérieur à l'entreprise",
    "Honoraires": "Rémunérations d'intermédiaires et honoraires (hors rétrocessions)",
    "Retrocessions": "Rétrocessions d'honoraires, commissions et courtage",
    "AutresComptes": "Autres comptes",
    "CotisationsSyndicales": "dont cotisations versées aux organisations syndicales et professionnelles",
    "TotalDesChargesExternes": "Total du poste correspondant à la ligne FW du tableau n° 2052-SD",
    "CfeEtCvae": "CFE et CVAE",
    "AutresImpots": "Autres impôts, taxes et versements assimilés",
    "TaxeInterieureDeConsommation": "dont taxe intérieure de consommation sur les produits énergétiques",
    "TotalDesImpots": "Total du poste correspondant à la ligne FX du tableau n° 2052-SD"
  }
}

export interface LiasseLine {
  /** The line, as the Catala rule names it ('AmortissementsDerogatoires'; in the 2057-SD a line of cadre B named like one of cadre A ends with 'Dettes'). */
  line: string
  /** Its label on the form. */
  label: string
  /** Cadre A or B (2057-SD: A the receivables, B the debts; 2033-D-SD: A cadre I A, B cadre I B), C (2055-SD cadre C, 2058-C-SD renseignements divers), else A. */
  section: 'A' | 'B' | 'C'
  /** The boxes of the line in the order of the columns (2033-D cadre I A, 2056: opening, allowances, reversals, closing; 2033-D cadre I B and the three "Dont dotations et reprises" lines of the 2056 (UE to UK): allowances, reversals; 2057: gross, within one year, over one year; 2055 cadre C: allowances, closing). */
  boxes: string[]
  /** An amount, a total, or a "dont" part of the amount of another line (`of`). */
  role: 'amount' | 'total' | 'of'
  of: string | null
  /** The accounts of the list of PCG art. 1121-1 whose balance goes to the line (with their subdivisions), and those excluded. */
  accounts: string[]
  excluded: string[]
  /** The sense of the balance the line takes. */
  balance: 'any' | 'debit' | 'credit'
  /** The line depends on a fact the account does not tell (2057: the term of a bank loan at its origin; 2033-D cadre I B: the asset a derogatory depreciation relates to; 2058-C ES: the part of 6281 paid to trade unions and professional bodies). */
  conditional: boolean
  /**
   * 2057-SD: the accounts this line cites with another one, each subdivision
   * going to the line of the poste it relates to (PCG art. 821-1, note (c):
   * 4088 on "Fournisseurs" and "Dettes sur immobilisations"); empty elsewhere.
   */
  byWhatItRelatesTo: string[]
}

type LinesScope = {
  ligne: { tag: string }
  cadre: { tag: string }
  cases: readonly { tag: string }[]
  role: { tag: string; value: unknown }
  comptes: readonly bigint[]
  sauf: readonly bigint[]
  solde: { tag: string }
  sousCondition: boolean
  selonCeQuIlsConcernent?: readonly bigint[]
}

const LINE_BALANCES: Record<string, LiasseLine['balance']> = { TousSoldes: 'any', SoldeDebiteur: 'debit', SoldeCrediteur: 'credit' }

function liasseLine(table: LinesTable, l: LinesScope): LiasseLine {
  return {
    line: l.ligne.tag,
    label: LINE_LABELS[table][l.ligne.tag] ?? '',
    section: l.cadre.tag === 'CadreB' ? 'B' : l.cadre.tag === 'CadreC' ? 'C' : 'A',
    boxes: l.cases.map(boxCode),
    role: l.role.tag === 'Total' ? 'total' : l.role.tag === 'Dont' ? 'of' : 'amount',
    of: l.role.tag === 'Dont' ? (l.role.value as { tag: string }).tag : null,
    accounts: l.comptes.map(String),
    excluded: l.sauf.map(String),
    balance: LINE_BALANCES[l.solde.tag],
    conditional: l.sousCondition,
    byWhatItRelatesTo: (l.selonCeQuIlsConcernent ?? []).map(String),
  }
}

const LINES_MODULES = {
  '2033-D': [SOURCES_2033, D33_25, D33],
  '2055': [SOURCES_2050, T2055_25, T2055],
  '2056': [SOURCES_2050, T2056_25, T2056],
  '2057': [SOURCES_2050, T2057_25, T2057],
  '2058-C': [SOURCES_2050, C58_25, C58],
} as const

function linesModule(table: LinesTable) {
  const m = LINES_MODULES[table]
  if (!m) throw new RangeError(`table must be one of ${Object.keys(LINES_MODULES).join(', ')}, got ${String(table)}`)
  return m
}

/**
 * The lines of a table of the liasse, in the order of the form, with their
 * boxes and the accounts whose balance goes to each: 2033-D-SD cadre I (the
 * provisions and derogatory depreciation, boxes 600 to 686), 2056-SD (the
 * provisions, 3T to UD; 4J to 4M in 2025 only) and 2057-SD (the receivables
 * and debts by term, UL to VZ), 2055-SD cadre C (charges spread over several
 * exercices: Z9, Z8 on 481; SP, SR on 169) and the renseignements divers of
 * the 2058-C-SD (commitments YQ, YR, YS on the class 8 accounts of PCG art.
 * 1231-80; detail of the external charges YT to ST and of the taxes YW, 9Z).
 * Neither the forms nor their notices name
 * the accounts: a line gets the account of the list of PCG art. 1121-1
 * that bears its label (2056 "Provisions pour litiges": 1511; 2057
 * "Personnel et comptes rattachés": 42), or the accounts the IR4 table of
 * PCG art. 821-1 puts on the poste of the same name (2057 "Prêts": 274,
 * 27684), or for an "autres" line the other accounts of its heading (2033-D
 * "Autres provisions réglementées": 14 without 145). A line no account
 * bears (2056 "Provisions pour reconstitution des gisements", 2057 "Créance
 * représentative de titres prêtés") has none. Read with PCG art. 821-1:
 * an account the IR4 table cites without (D) or (C) goes to its poste
 * whatever the sense of its balance (2057: 401 debit lowers "Fournisseurs",
 * 411 credit lowers "Autres créances clients"); 4088 is on two lines
 * (`byWhatItRelatesTo`); 167 (other equity), 4191 (advances received, a
 * poste the 2057 lacks), 4091, 169 and 2768 itself (only its subdivisions
 * are cited) go to no line of the 2057. The 2033-D cadre I B lines take 145
 * as `conditional` (the asset it relates to); cadre I C has no line (no
 * account tells whether a provision is deductible). The 2056 "Dont
 * dotations et reprises" lines (UE to UK) take the 681/686/687 and
 * 781/786/787 accounts of provisions and depreciation, allowances in the
 * first box and reversals in the second. The 2058-C ES takes 6281 as
 * `conditional`; its box ØB (gross wages) is read in the DSN, not in an
 * account. The renvois at the foot of the 2057 are in `form2057Footnotes`.
 */
export function liasseTableLines(input: { millesime: number; table: LinesTable }): ForMillesime<{ lines: LiasseLine[] }> {
  const [sources, m2025, m2026] = linesModule(input.table)
  return held(input.millesime, sources, () => ({ lines: pick(input.millesime, m2025, m2026).lignesDuTableau({}).lignes.map((l) => liasseLine(input.table, l)) }))
}

/** The lines of `liasseTableLines` an account goes to, for the sense of its balance (2057-SD: receivables when debit, debts when credit). */
export function liasseLinesOfAccount(input: { millesime: number; table: LinesTable; account: string; balance: 'debit' | 'credit' }): ForMillesime<{ lines: LiasseLine[] }> {
  if (input.balance !== 'debit' && input.balance !== 'credit') throw new RangeError(`balance must be 'debit' or 'credit', got ${String(input.balance)}`)
  const [sources, m2025, m2026] = linesModule(input.table)
  return held(input.millesime, sources, () => ({
    lines: pick(input.millesime, m2025, m2026)
      .lignesDuCompte({ debutsDuNumeroIn: accountStarts(input.account), soldeDebiteurIn: input.balance === 'debit' })
      .lignes.map((l) => liasseLine(input.table, l)),
  }))
}

/** A renvoi at the foot of the 2057-SD. */
export interface Form2057Footnote {
  /** VD, VE, VF (cadre A) or VJ, VK, VL (cadre B). */
  box: 'VD' | 'VE' | 'VF' | 'VJ' | 'VK' | 'VL'
  /** The lines of `liasseTableLines` (table '2057') where the form calls the renvoi; the accounts are theirs. */
  lines: string[]
  /** Loans granted or borrowings taken out during the exercice, repayments during the exercice, or the amount at closing. */
  amount: 'granted-or-taken' | 'repaid' | 'closing'
  /** Only the part that concerns partners who are natural persons, a fact the account does not tell (VF, VL). */
  partnersNaturalPersons: boolean
}

const FOOTNOTE_AMOUNTS: Record<string, Form2057Footnote['amount']> = { AccordesOuSouscrits: 'granted-or-taken', Rembourses: 'repaid', MontantALaCloture: 'closing' }

/**
 * The renvois at the foot of the 2057-SD and the lines each one covers, from
 * the renvoi calls printed on the form: (1) of cadre A on "Prêts" (VD loans
 * granted, VE repayments obtained during the exercice); (2) of cadre A on
 * "Prêts" and "Groupe et associés" (VF loans and advances to partners who
 * are natural persons); (1) of cadre B on the bond, bank and "divers" loan
 * lines (VJ borrowings taken out, VK repaid during the exercice); (2) of
 * cadre B on "Emprunts et dettes financières divers" and "Groupe et associés"
 * (VL). The accounts are those of the lines (169 is on none of them). No
 * text says whether accrued interest (1688, 27684) or bank overdrafts (51)
 * count as loans granted, taken out or repaid: the caller decides.
 */
export function form2057Footnotes(input: { millesime: number }): ForMillesime<{ footnotes: Form2057Footnote[] }> {
  return held(input.millesime, SOURCES_2050, () => ({
    footnotes: pick(input.millesime, T2057_25, T2057).renvoisDuTableau({}).renvois.map((r) => ({
      box: r.caseDuRenvoi.tag as Form2057Footnote['box'],
      lines: r.lignes.map((l) => l.tag),
      amount: FOOTNOTE_AMOUNTS[r.montant.tag],
      partnersNaturalPersons: r.associesPersonnesPhysiques,
    })),
  }))
}

// ---------------------------------------------------------------- 2054-SD, 2055-SD, 2033-C-SD: the boxes of each line

/** A table of fixed assets or depreciation whose boxes `fixedAssetFormBoxes` gives by line. */
export type FixedAssetForm = '2054' | '2055' | '2033C-assets' | '2033C-depreciation'

/**
 * A line of the table: `line` names the poste (establishment, otherIntangible,
 * goodwill, land, buildingsOwn, buildingsOther, buildings, buildingFixtures,
 * equipment, generalFixtures, transport, office, otherTangible, inProgress,
 * advances, equityMethod, otherParticipations, otherSecurities, loans,
 * financial, and the totals intangibleTotal, tangibleTotal, financialTotal,
 * grandTotal); `boxes` the box printed on that line for each column, as on the
 * form (« Ø » written 0).
 */
export interface FixedAssetFormLine {
  line: string
  boxes: Record<string, string>
}

const POSTE_IDS: Record<string, string> = {
  FraisDEtablissement: 'establishment', AutresIncorporelles: 'otherIntangible', FondsCommercial: 'goodwill', Terrains: 'land',
  ConstructionsSurSolPropre: 'buildingsOwn', ConstructionsSurSolDAutrui: 'buildingsOther', Constructions: 'buildings',
  AmenagementsDesConstructions: 'buildingFixtures', InstallationsTechniques: 'equipment', AmenagementsDivers: 'generalFixtures',
  MaterielDeTransport: 'transport', MaterielDeBureau: 'office', AutresCorporelles: 'otherTangible', CorporellesEnCours: 'inProgress',
  AvancesEtAcomptes: 'advances', TotalCorporelles: 'tangibleTotal', TotalIncorporelles: 'intangibleTotal', MiseEnEquivalence: 'equityMethod',
  AutresParticipations: 'otherParticipations', AutresTitres: 'otherSecurities', PretsEtAutres: 'loans', TotalFinancieres: 'financialTotal',
  TotalGeneral: 'grandTotal', Financieres: 'financial',
}
const COLUMN_IDS: Record<string, string> = {
  Debut: 'opening', Reevaluations: 'revaluation', Augmentations: 'increase', Virements: 'transferOut', Cessions: 'disposal',
  Fin: 'closing', ValeurDOrigine: 'origin', Dotations: 'allowance', Diminutions: 'decrease',
}

function tableLines<P extends { tag: string }, C extends { tag: string }>(
  postes: Record<string, (v: null) => P>,
  colonnes: Record<string, (v: null) => C>,
  boxOf: (p: P, c: C) => string,
  renameIncrease?: string,
): FixedAssetFormLine[] {
  return Object.values(postes).map((p) => {
    const poste = p(null)
    const boxes: Record<string, string> = {}
    for (const c of Object.values(colonnes)) {
      const col = c(null)
      const id = COLUMN_IDS[col.tag]!
      boxes[id === 'increase' && renameIncrease ? renameIncrease : id] = boxOf(poste, col)
    }
    return { line: POSTE_IDS[poste.tag]!, boxes }
  })
}

/**
 * The box of each line and column of a table of fixed assets (2054-SD,
 * columns opening, revaluation, increase, transferOut, disposal, closing,
 * origin), of depreciation (2055-SD cadre A; 2033-C-SD cadre II: opening,
 * allowance, decrease, closing) or of the simplified fixed assets (2033-C-SD
 * cadre I: opening, increase, decrease, closing), in the order of the form.
 * Which account goes on which line is the declarant's: neither the tables
 * nor the notices give accounts.
 */
export function fixedAssetFormBoxes(input: { millesime: number; table: FixedAssetForm }): ForMillesime<{ lines: FixedAssetFormLine[] }> {
  const caseOf = (tag: string) => tag.replace(/^Case/, '')
  const pad = (n: bigint) => String(n).padStart(3, '0')
  if (input.table === '2054') {
    return held(input.millesime, SOURCES_2050, () => {
      const m = pick(input.millesime, T2054_25, T2054)
      return { lines: tableLines(m.PosteDuTableau, m.ColonneDuTableau, (p, c) => caseOf(m.caseDuPoste({ posteIn: p, colonneIn: c }).case__1.tag)) }
    })
  }
  if (input.table === '2055') {
    return held(input.millesime, SOURCES_2050, () => {
      const m = pick(input.millesime, T2055_25, T2055)
      return { lines: tableLines(m.PosteDuCadreA, m.ColonneDuCadreA, (p, c) => caseOf(m.caseDuPoste({ posteIn: p, colonneIn: c }).case__1.tag)) }
    })
  }
  return held(input.millesime, SOURCES_2033, () => {
    const m = pick(input.millesime, C33_25, C33)
    if (input.table === '2033C-assets') return { lines: tableLines(m.PosteDesImmobilisations, m.ColonneDuCadre, (p, c) => pad(m.caseDesImmobilisations({ posteIn: p, colonneIn: c }).code)) }
    return { lines: tableLines(m.PosteDesAmortissements, m.ColonneDuCadre, (p, c) => pad(m.caseDesAmortissements({ posteIn: p, colonneIn: c }).code), 'allowance') }
  })
}
