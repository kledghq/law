/**
 * Tax forms of the DGFiP for VAT, corporate tax, CVAE, CFE and the payroll
 * tax: the arithmetic printed on each form and in its notice, per millésime.
 * Inputs in integer cents; outputs in whole euros, as the forms take them
 * (rates in percent, as printed).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type LawSource } from '../commun/common.js'
import { decimalOf, percentOf } from '../commun/decimals.js'
import type { ForMillesime } from './formulaires.js'
import * as Arrondis from '../../generated/Ca3_2026_arrondis.js'
import * as Ca3A from '../../generated/Ca3_2026_cadre_a.js'
import * as Ca3B from '../../generated/Ca3_2026_cadre_b.js'
import * as A3310 from '../../generated/A3310_2026_taxes.js'
import * as Ca12I from '../../generated/Ca12_2026_cadre_i.js'
import * as Ca12II from '../../generated/Ca12_2026_cadre_ii.js'
import * as Ca12III from '../../generated/Ca12_2026_cadre_iii.js'
import * as Ca12IV from '../../generated/Ca12_2026_cadre_iv.js'
import * as Ca12VI from '../../generated/Ca12_2026_cadre_vi.js'
import * as Ca12VII from '../../generated/Ca12_2026_cadre_vii.js'
import * as Ca12Imports from '../../generated/Ca12_2026_importations.js'
import * as Avis3514 from '../../generated/Avis3514_2015_avis.js'
import * as Demande3519 from '../../generated/Demande3519_2017_demande.js'
import * as Solde2572 from '../../generated/Solde2572_2026_releve.js'
import * as Acompte2571 from '../../generated/Acompte2571_2026_releve.js'
import * as Cvae1330 from '../../generated/Cvae1330_2026_declaration.js'
import * as Cvae1329ac from '../../generated/Cvae1329ac_2026_releve.js'
import * as Cvae1329ac2025 from '../../generated/Cvae1329ac_2025_releve.js'
import * as Cvae1329def from '../../generated/Cvae1329def_2025_declaration.js'
import * as Cfe1447c from '../../generated/Cfe1447c_2026_declaration.js'
import * as Cfe1447m from '../../generated/Cfe1447m_2026_declaration.js'
import * as Ts2502 from '../../generated/Ts2502_2026_declaration.js'
import * as Rad2039 from '../../generated/Rad2039_2027_declaration.js'
// The millésimes before: same scopes, their own rates and boxes.
import * as Ca3A_2025 from '../../generated/Ca3_2025_cadre_a.js'
import * as Ca3B_2025 from '../../generated/Ca3_2025_cadre_b.js'
import * as A3310_2025 from '../../generated/A3310_2025_taxes.js'
import * as Ca12I_2025 from '../../generated/Ca12_2025_cadre_i.js'
import * as Ca12II_2025 from '../../generated/Ca12_2025_cadre_ii.js'
import * as Ca12III_2025 from '../../generated/Ca12_2025_cadre_iii.js'
import * as Ca12IV_2025 from '../../generated/Ca12_2025_cadre_iv.js'
import * as Ca12VI_2025 from '../../generated/Ca12_2025_cadre_vi.js'
import * as Ca12VII_2025 from '../../generated/Ca12_2025_cadre_vii.js'
import * as Ca12Imports_2025 from '../../generated/Ca12_2025_importations.js'
import * as Solde2572_2025 from '../../generated/Solde2572_2025_releve.js'
import * as Acompte2571_2025 from '../../generated/Acompte2571_2025_releve.js'
import * as Cvae1330_2025 from '../../generated/Cvae1330_2025_declaration.js'
import * as Cvae1329def_2024 from '../../generated/Cvae1329def_2024_declaration.js'
import * as Cfe1447c_2025 from '../../generated/Cfe1447c_2025_declaration.js'
import * as Cfe1447m_2025 from '../../generated/Cfe1447m_2025_declaration.js'
import * as Ts2502_2025 from '../../generated/Ts2502_2025_declaration.js'

const PDF = 'https://www.impots.gouv.fr/sites/default/files/formulaires/'
const src = (label: string, path: string): LawSource => ({ label, url: `${PDF}${path}` })

const SOURCES = {
  ca3: {
    2025: [
      src('Formulaire 3310-CA3-SD (cerfa n° 10963*30), cadre A', '3310-ca3-sd/2025/3310-ca3-sd_4931.pdf'),
      src('Notice 3310-NOT-CA3-SD (n° 50449#28)', '3310-ca3-sd/2025/3310-ca3-sd_5047.pdf'),
    ],
    2026: [
      src('Formulaire 3310-CA3-SD (cerfa n° 10963*31), cadre A', '3310-ca3-sd/2026/3310-ca3-sd_5377.pdf'),
      src('Notice 3310-NOT-CA3-SD (n° 50449#29)', '3310-ca3-sd/2026/3310-ca3-sd_5426.pdf'),
    ],
  },
  a3310: {
    2025: [
      src('Formulaire 3310-A-SD (cerfa n° 10960*35)', '3310-a-sd/2025/3310-a-sd_4932.pdf'),
      src('Notice 3310-NOT-CA3-SD (n° 50449#28), VI', '3310-ca3-sd/2025/3310-ca3-sd_5047.pdf'),
    ],
    2026: [
      src('Formulaire 3310-A-SD (cerfa n° 10960*36)', '3310-a-sd/2026/3310-a-sd_5392.pdf'),
      src('Notice 3310-NOT-CA3-SD (n° 50449#29), VI', '3310-ca3-sd/2026/3310-ca3-sd_5426.pdf'),
    ],
  },
  ca12: {
    2025: [
      src('Formulaire 3517-S-SD CA12 / CA12E (cerfa n° 11417*26)', '3517-s-sd/2025/3517-s-sd_4911.pdf'),
      src('Notice 3517-S-NOT-SD (n° 51306#17)', '3517-s-sd/2025/3517-s-sd_4980.pdf'),
    ],
    2026: [
      src('Formulaire 3517-S-SD CA12 / CA12E (cerfa n° 11417*27)', '3517-s-sd/2026/3517-s-sd_5291.pdf'),
      src('Notice 3517-S-NOT-SD (n° 51306#18)', '3517-s-sd/2026/3517-s-sd_5424.pdf'),
    ],
  },
  avis3514: { 2015: [src('Formulaire 3514-SD (cerfa n° 11744*10)', '3514-sd/2015/3514-sd_741.pdf')] },
  demande3519: { 2017: [src('Formulaire 3519-SD (cerfa n° 11255*16)', '3519-sd/2017/3519-sd_1854.pdf')] },
  solde2572: {
    2025: [
      src('Formulaire 2572-SD (cerfa n° 12404*22)', '2572-sd/2025/2572-sd_4905.pdf'),
      src('Notice 2572-NOT-SD (n° 51017#22)', '2572-sd/2025/2572-sd_4906.pdf'),
    ],
    2026: [
      src('Formulaire 2572-SD (cerfa n° 12404*23)', '2572-sd/2026/2572-sd_5285.pdf'),
      src('Notice 2572-NOT-SD (n° 51017#23)', '2572-sd/2026/2572-sd_5286.pdf'),
    ],
  },
  acompte2571: {
    2025: [
      src('Formulaire 2571-SD (cerfa n° 12403*23)', '2571-sd/2025/2571-sd_5223.pdf'),
      src('Notice 2571-NOT-SD (n° 51016#23)', '2571-sd/2025/2571-sd_5224.pdf'),
    ],
    2026: [
      src('Formulaire 2571-SD (cerfa n° 12403*24)', '2571-sd/2026/2571-sd_5288.pdf'),
      src('Notice 2571-NOT-SD (n° 51016#24)', '2571-sd/2026/2571-sd_5289.pdf'),
    ],
  },
  cvae1330: {
    2025: [
      src('Formulaire 1330-CVAE-SD (cerfa n° 14030*14)', '1330-cvae-sd/2025/1330-cvae-sd_5053.pdf'),
      src('Notice 1330-CVAE-NOT-SD (n° 51409#13)', '1330-cvae-sd/2025/1330-cvae-sd_5056.pdf'),
    ],
    2026: [
      src('Formulaire 1330-CVAE-SD (cerfa n° 14030*14)', '1330-cvae-sd/2026/1330-cvae-sd_5407.pdf'),
      src('Notice 1330-CVAE-NOT-SD (n° 51409#14)', '1330-cvae-sd/2026/1330-cvae-sd_5410.pdf'),
    ],
  },
  cvae1329ac: {
    2025: [
      src('Formulaire 1329-AC-SD (cerfa n° 14044*16), CVAE 2025', '1329-ac-sd/2025/1329-ac-sd_5113.pdf'),
      src('Notice 1329-AC-NOT (n° 51533#15)', '1329-ac-sd/2025/1329-ac-sd_5114.pdf'),
      art('Loi n° 2025-127 du 14 février 2025 de finances pour 2025, art. 62, V (contribution complémentaire)', 'LEGIARTI000051173263'),
    ],
    2026: [
      src('Formulaire 1329-AC-SD (cerfa n° 14044*17)', '1329-ac-sd/2026/1329-ac-sd_5491.pdf'),
      src('Notice 1329-AC-NOT-SD (n° 51533#16)', '1329-ac-sd/2026/1329-ac-sd_5492.pdf'),
    ],
  },
  cvae1329def: {
    2024: [
      src('Formulaire 1329-DEF (cerfa n° 14357*15), CVAE 2024', '1329-def/2025/1329-def_5085.pdf'),
      src('Notice 1329-DEF-NOT-SD (n° 51516#15)', '1329-def/2025/1329-def_5086.pdf'),
    ],
    2025: [
      src('Formulaire 1329-DEF (cerfa n° 14357*16), CVAE 2025', '1329-def/2026/1329-def_5225.pdf'),
      src('Notice 1329-DEF-NOT (n° 51516#16)', '1329-def/2026/1329-def_5417.pdf'),
    ],
  },
  cfe1447c: {
    2025: [
      src('Formulaire 1447-C-SD (cerfa n° 14187*16)', '1447-c-sd/2025/1447-c-sd_5226.pdf'),
      src('Notice 1447-C-NOT-SD (n° 51447#15)', '1447-c-sd/2025/1447-c-sd_5228.pdf'),
    ],
    2026: [
      src('Formulaire 1447-C-SD (cerfa n° 14187*17)', '1447-c-sd/2026/1447-c-sd_5568.pdf'),
      src('Notice 1447-C-NOT-SD (n° 51447#16)', '1447-c-sd/2026/1447-c-sd_5570.pdf'),
    ],
  },
  cfe1447m: {
    2025: [
      src('Formulaire 1447-M-SD (cerfa n° 14031*15)', '1447-m-sd/2025/1447-m-sd_5066.pdf'),
      src('Notice 1447-M-NOT-SD (n° 51410#15)', '1447-m-sd/2025/1447-m-sd_5078.pdf'),
    ],
    2026: [
      src('Formulaire 1447-M-SD (cerfa n° 14031*16)', '1447-m-sd/2026/1447-m-sd_5427.pdf'),
      src('Notice 1447-M-NOT-SD (n° 51410#16)', '1447-m-sd/2026/1447-m-sd_5439.pdf'),
    ],
  },
  rad2039: {
    2027: [
      src('Formulaire 2039-SD (cerfa n° 14471*16), millésime 2027', '2039-sd/2027/2039-sd_5623.pdf'),
      src('Notice 2039-NOT-SD (n° 51546#16)', '2039-sd/2027/2039-sd_5624.pdf'),
      art('CGI, art. 220 quinquies', 'LEGIARTI000053560738'),
      art('CGI, ann. III, art. 46 quater-0 W', 'LEGIARTI000055125024'),
    ],
  },
  ts2502: {
    2025: [
      src('Formulaire 2502-SD (cerfa n° 11824*25), année 2025', '2502-sd/2025/2502-sd_5240.pdf'),
      src('Notice 2502-NOT-SD (n° 50937#24)', '2502-sd/2025/2502-sd_5241.pdf'),
    ],
    2026: [
      src('Formulaire 2502-SD (cerfa n° 11824*26), année 2026', '2502-sd/2026/2502-sd_5581.pdf'),
      src('Notice 2502-NOT-SD (n° 50937#25)', '2502-sd/2026/2502-sd_5582.pdf'),
    ],
  },
} satisfies Record<string, Record<number, LawSource[]>>

const sourcesOf = (form: keyof typeof SOURCES, millesime: number): LawSource[] | undefined =>
  (SOURCES[form] as Record<number, LawSource[]>)[millesime]

/** The latest millésime held for a form. */
const latestMillesime = (form: keyof typeof SOURCES): number => Math.max(...Object.keys(SOURCES[form]).map(Number))
const euros = (m: R.Money) => cents(m) / 100
const m0 = (c: number | undefined, name: string) => money(c ?? 0, name)
const list = (cs: number[] | undefined, name: string) => (cs ?? []).map((c, i) => money(c, `${name}[${i}]`))
/** The nearest euro, half away from zero (notice of the CA3, « Les arrondis fiscaux »). */
const rounded = (c: number | undefined, name: string) => Arrondis.arrondiFiscal({ montantIn: m0(c, name) }).montantArrondi
const whole = (n: number, name: string): R.Integer => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number, zero or more, got ${n}`)
  return BigInt(n)
}
const decimal = (x: number, name: string): R.Decimal => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number, zero or more, got ${x}`)
  return R.Decimal.of(String(x))
}
/** A rate given in percent, to four decimals at most, as a share (20.6 gives 0,206). */
const share = (percent: number, name: string): R.Decimal => {
  const tenThousandths = Math.round(percent * 10_000)
  if (!Number.isFinite(percent) || percent < 0 || percent > 100 || Math.abs(tenThousandths - percent * 10_000) > 1e-6) {
    throw new RangeError(`${name} must be a percentage from 0 to 100 with four decimals at most, got ${percent}`)
  }
  return new R.Decimal(BigInt(tenThousandths), 1_000_000n)
}
/** A rate in percent held to the hundredth (0.28 for 0,28 %). */
const hundredths = (d: R.Decimal) => Number((d.num * 100n) / d.den) / 100

// --- 3310-CA3-SD, cadre A -------------------------------------------------

export interface Ca3CadreAInput {
  millesime: number
  /** Lines A1 to B4, in the order of the form, in cents before rounding. */
  taxedCents?: number[]
  /** Line B5: adjustments of taxed operations. */
  lineB5Cents?: number
  /** Lines E1 to F7 and F9, in the order of the form, in cents before rounding. */
  untaxedCents?: number[]
  /** Line F8: adjustments of untaxed operations. */
  lineF8Cents?: number
}

export interface Ca3CadreA {
  taxed: number[]
  lineB5: number
  untaxed: number[]
  lineF8: number
  /** Line B5 or F8 is negative: the notice says never to declare a negative amount there. */
  negativeAdjustment: boolean
}

/** Cadre A of the CA3: every base rounded to the nearest euro; the form adds nothing there. */
export function ca3CadreA(input: Ca3CadreAInput): ForMillesime<Ca3CadreA> {
  const sources = sourcesOf('ca3', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? Ca3A_2025 : Ca3A).operationsRealisees({
    operationsTaxeesIn: list(input.taxedCents, 'taxedCents'),
    ligneB5In: m0(input.lineB5Cents, 'lineB5Cents'),
    operationsNonTaxeesIn: list(input.untaxedCents, 'untaxedCents'),
    ligneF8In: m0(input.lineF8Cents, 'lineF8Cents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    taxed: r.operationsTaxeesArrondies.map(euros),
    lineB5: euros(r.ligneB5Arrondie),
    untaxed: r.operationsNonTaxeesArrondies.map(euros),
    lineF8: euros(r.ligneF8Arrondie),
    negativeAdjustment: r.regularisationNegative,
  }
}

export interface Ca3ReverseChargeFineInput {
  millesime: number
  /** Deductible VAT that was reverse-charged and not declared. */
  undeclaredDeductibleCents: number
  /** Self-supply (CGI art. 257): the fine follows the share of costs that bore no VAT. */
  selfSupply?: boolean
  untaxedCostsCents?: number
  baseCents?: number
}

/** The fine the CA3 notice recalls under line B5: 5 % of the undeclared deductible VAT (CGI art. 1788 A, 4), in cents. */
export function ca3ReverseChargeFine(input: Ca3ReverseChargeFineInput): ForMillesime<{ fineCents: number }> {
  const sources = sourcesOf('ca3', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? Ca3A_2025 : Ca3A).amendeTaxeAutoliquideeNonDeclaree({
    droitsADeductionNonDeclaresIn: money(input.undeclaredDeductibleCents, 'undeclaredDeductibleCents'),
    livraisonASoiMemeIn: input.selfSupply ?? false,
    coutsNonGrevesIn: m0(input.untaxedCostsCents, 'untaxedCostsCents'),
    baseDImpositionIn: m0(input.baseCents, 'baseCents'),
  })
  return { available: true, millesime: input.millesime, sources, fineCents: cents(r.amende) }
}

// --- 3310-A-SD --------------------------------------------------------------

export interface Annex3310AInput {
  millesime: number
  /**
   * Tax of each other line served (47 to 133), in cents before rounding:
   * every line the annex does not compute here. A line whose base is given
   * below (47, 90A and, millésime 2025, 51) enters the total from its base:
   * do not repeat it in `taxesCents`, or it counts twice.
   */
  taxesCents?: number[]
  /** Line 47: base of the tax on printed advertising (1 %). */
  printedAdvertisingBaseCents?: number
  /** Line 90A: bases of the tax on plant protection products at 0,9 % (a) and 0,1 % (b). */
  plantProtectionBaseACents?: number
  plantProtectionBaseBCents?: number
  /** Line 51 (millésime 2025 only, the form prints its rate, 8 %): base of the tax on capital reductions (CGI art. 235 ter XB). */
  capitalReductionBaseCents?: number
}

export interface Annex3310A {
  /**
   * Total of lines 47 to 133, to carry to line 29 of the CA3: lines 47, 90A
   * (and 51 in 2025) computed from their bases, plus `taxesCents`, each
   * rounded to the euro.
   */
  totalLines47To133: number
  line47: number
  line90A: number
  /** Line 51 at 8 %: millésime 2025 only (the 2026 form prints no rate for it). */
  line51?: number
}

/**
 * Annex 3310-A-SD: its total (lines 47 to 133, to line 29 of the CA3) and
 * the lines whose rate it prints. Since @kledg/law 0.40 the total includes
 * the lines computed from the bases given (47, 90A, 51 in 2025); before, it
 * summed `taxesCents` only and a caller added line 47 to `taxesCents`
 * itself. A call that gives no base totals `taxesCents` as before.
 */
export function annex3310A(input: Annex3310AInput): ForMillesime<Annex3310A> {
  const sources = sourcesOf('a3310', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  if (input.millesime !== 2025 && input.capitalReductionBaseCents !== undefined) {
    throw new RangeError(`the 3310-A-SD ${input.millesime} prints no rate for line 51: capitalReductionBaseCents is for the millésime 2025`)
  }
  const bases = {
    baseLigne47In: m0(input.printedAdvertisingBaseCents, 'printedAdvertisingBaseCents'),
    baseLigne90aAIn: m0(input.plantProtectionBaseACents, 'plantProtectionBaseACents'),
    baseLigne90aBIn: m0(input.plantProtectionBaseBCents, 'plantProtectionBaseBCents'),
    autresTaxesIn: list(input.taxesCents, 'taxesCents'),
  }
  if (input.millesime === 2025) {
    const r = A3310_2025.totalDeLAnnexe({ ...bases, baseLigne51In: m0(input.capitalReductionBaseCents, 'capitalReductionBaseCents') })
    return { available: true, millesime: input.millesime, sources, line51: euros(r.ligne51), totalLines47To133: euros(r.totalLignes47A133), line47: euros(r.ligne47), line90A: euros(r.ligne90a) }
  }
  const r = A3310.totalDeLAnnexe(bases)
  return { available: true, millesime: input.millesime, sources, totalLines47To133: euros(r.totalLignes47A133), line47: euros(r.ligne47), line90A: euros(r.ligne90a) }
}

/** The line and box code of the tax on printed advertising: line 47, code 4213, on the annex 3310-A and on the CA12 (3517-S). */
export function printedAdvertisingTaxLine(input: { form: '3310-A' | '3517-S'; millesime: number }): ForMillesime<{ line: string; code: number }> {
  const sources = sourcesOf(input.form === '3310-A' ? 'a3310' : 'ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.form === '3310-A' ? (input.millesime === 2025 ? A3310_2025 : A3310) : input.millesime === 2025 ? Ca12IV_2025 : Ca12IV
  const r = m.ligneDeTaxeSurLaPubliciteImprimee({})
  return { available: true, millesime: input.millesime, sources, line: lineName(r.ligne.tag), code: Number(r.code) }
}

export interface Annex3310APenaltiesInput {
  millesime: number
  /** The sum the penalties apply to. */
  sumCents: number
  /** The rates of boxes 9007 and 9006, in percent (the form leaves them blank). */
  rate9007Percent?: number
  rate9006Percent?: number
}

/** Boxes 9005 (5 %), 9007 and 9006 of the 3310-A-SD cadre « Pénalités », reserved to the administration (annex filed without a CA3), whole euros. */
export function annex3310APenalties(input: Annex3310APenaltiesInput): ForMillesime<{ box9005: number; box9007: number; box9006: number }> {
  const sources = sourcesOf('a3310', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? A3310_2025 : A3310).penalitesDuCadreReserve({
    sommeDueIn: money(input.sumCents, 'sumCents'),
    taux9007In: share(input.rate9007Percent ?? 0, 'rate9007Percent'),
    taux9006In: share(input.rate9006Percent ?? 0, 'rate9006Percent'),
  })
  return { available: true, millesime: input.millesime, sources, box9005: euros(r.case9005), box9007: euros(r.case9007), box9006: euros(r.case9006) }
}

// --- 3517-S-SD (CA12) -------------------------------------------------------

/** Line 58 of the CA12: the July and December instalments deducted at line 30, with their year; consistent when a box is ticked exactly when line 30 carries an amount. */
export function ca12InstalmentsDeducted(input: { millesime: number; julyYear?: number; decemberYear?: number; line30Cents: number }): ForMillesime<{ line58July: boolean; line58December: boolean; consistent: boolean }> {
  const sources = sourcesOf('ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const year = (v: number | undefined, name: string) => (v === undefined ? R.absent : R.present(whole(v, name)))
  const r = (input.millesime === 2025 ? Ca12VI_2025 : Ca12VI).acomptesDeduits({
    anneeDeJuilletIn: year(input.julyYear, 'julyYear'),
    anneeDeDecembreIn: year(input.decemberYear, 'decemberYear'),
    ligne30In: money(input.line30Cents, 'line30Cents'),
  })
  return { available: true, millesime: input.millesime, sources, line58July: r.ligne58Juillet, line58December: r.ligne58Decembre, consistent: r.ligne58Coherente }
}

export interface Ca12TotalsInput {
  millesime: number
  /** Tax due of each line 5A to 13 (lines 11 and 12 included), in cents before rounding. */
  taxDueCents?: number[]
  /** Lines 11 and 12 (sales of fixed assets, self-supplies of fixed assets), also counted in taxDueCents: taken off the base of the instalments. */
  line11Cents?: number
  line12Cents?: number
  /** Line 17: provisional refunds obtained during the year. */
  provisionalRefundsCents?: number
  /** Line 18: VAT deducted earlier, to pay back. */
  vatToRepayCents?: number
  /** Line AD. */
  amountsToAddCents?: number
  /** Lines 20, 21, 23, 24, 25 and AE. */
  invoiceDeductionsCents?: number
  flatDeductionsCents?: number
  fixedAssetsVatCents?: number
  priorCreditCents?: number
  extraDeductionsCents?: number
  amountsToImputeCents?: number
  /** Line 30: instalments paid (column 1) and still to pay (column 2). */
  instalmentsPaidCents?: number
  instalmentsRemainingCents?: number
  /** Cadre VII, d: refund requested. */
  refundRequestedCents?: number
  /** Transfer of the business, death, or entry into a VAT group: a credit under 150 € is refundable. */
  transferDeathOrGroupEntry?: boolean
  /** Day the request is filed (with the return): when given, `refundAdmissible` applies the minimum of CGI ann. II art. 242-0 C on that day. */
  asOf?: string
  /** Line 52: credit set against the next instalments. */
  creditOnNextInstalmentsCents?: number
  /** Line X4: energy excise credits found; line Z4: energy excise due. */
  exciseCreditCents?: number
  exciseDueCents?: number
  /** Line 55: total of lines 36 to 94. */
  assimilatedTaxesCents?: number
}

export interface Ca12Totals {
  /** A line of cadre I is negative. */
  negativeLine: boolean
  line16: number
  line17: number
  line18: number
  lineAD: number
  line19: number
  line20: number
  line21: number
  line22: number
  line23: number
  line24: number
  line25: number
  lineAE: number
  line26: number
  line28: number
  line29: number
  line30: number
  line33: number
  line34: number
  line35: number
  line49: number
  line50: number
  line51: number
  line52: number
  /** Line X4: total of the energy excise credits found, carried to X5. */
  lineX4: number
  /** Line Z4: total of the energy excise due, carried to Z5. */
  lineZ4: number
  lineX5: number
  lineY5: number
  line54: number
  line55: number
  lineZ5: number
  line56: number
  /** Base of the instalments of the next year: 16 − (11 + 12 + 22). */
  line57: number
  /** 55 % and 40 % of line 57. */
  julyInstalment: number
  decemberInstalment: number
  /** Cadre VII, a to e. */
  boxA: number
  boxB: number
  boxC: number
  boxD: number
  boxE: number
  /** Credit of line 29 under 150 €, not refundable. */
  nonRefundableCredit: number
  /**
   * The request of box d, as asked: within box c (maximum refundable) and,
   * for what exceeds the overpayment of box b, at least the minimum of CGI
   * ann. II art. 242-0 C (150 €, I, 2) on `asOf`; null when `asOf` is not
   * given or the article does not apply on that day. A zero request is not
   * admissible.
   */
  refundAdmissible: boolean | null
  /** The request asked is above box c; null when `asOf` is not given. */
  refundAboveMaximum: boolean | null
  /** Above the overpayment of box b and under the minimum of art. 242-0 C; null as `refundAdmissible`. */
  refundUnderMinimum: boolean | null
  /** The minimum of art. 242-0 C on `asOf`, in euros; null as `refundAdmissible`. */
  refundMinimum: number | null
}

/**
 * CA12 / CA12E (3517-S-SD): every amount rounded to the nearest euro, then the
 * totals the form prints (16, 19, 22, 26, 28 or 29, 30, 33 or 34, 35, 49 to
 * 57, cadre VII a to e) and the two instalments of the next year.
 */
export function ca12Totals(input: Ca12TotalsInput): ForMillesime<Ca12Totals> {
  const sources = sourcesOf('ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const [Ca12IM, Ca12IIM, Ca12IIIM, Ca12VIM, Ca12VIIM] =
    input.millesime === 2025 ? [Ca12I_2025, Ca12II_2025, Ca12III_2025, Ca12VI_2025, Ca12VII_2025] : [Ca12I, Ca12II, Ca12III, Ca12VI, Ca12VII]
  const i = Ca12IM.tvaBrute({
    taxesLignes5aA13In: list(input.taxDueCents, 'taxDueCents'),
    remboursementsProvisionnelsIn: m0(input.provisionalRefundsCents, 'provisionalRefundsCents'),
    tvaAReverserIn: m0(input.vatToRepayCents, 'vatToRepayCents'),
    sommesAAjouterIn: m0(input.amountsToAddCents, 'amountsToAddCents'),
  })
  const ii = Ca12IIM.tvaDeductible({
    deductionsSurFacturesIn: m0(input.invoiceDeductionsCents, 'invoiceDeductionsCents'),
    deductionsForfaitairesIn: m0(input.flatDeductionsCents, 'flatDeductionsCents'),
    tvaSurImmobilisationsIn: m0(input.fixedAssetsVatCents, 'fixedAssetsVatCents'),
    creditAnterieurIn: m0(input.priorCreditCents, 'priorCreditCents'),
    complementsDeDeductionsIn: m0(input.extraDeductionsCents, 'extraDeductionsCents'),
    sommesAImputerIn: m0(input.amountsToImputeCents, 'amountsToImputeCents'),
  })
  const iii = Ca12IIIM.tvaNette({
    ligne19In: i.ligne19,
    ligne26In: ii.ligne26,
    acomptesPayesIn: m0(input.instalmentsPaidCents, 'instalmentsPaidCents'),
    acomptesRestantAPayerIn: m0(input.instalmentsRemainingCents, 'instalmentsRemainingCents'),
  })
  const vii = Ca12VIIM.demandeDeRemboursement({
    ligne29In: iii.ligne29,
    ligne34In: iii.ligne34,
    remboursementDemandeIn: m0(input.refundRequestedCents, 'refundRequestedCents'),
    cessionDecesOuEntreeDansUnGroupeIn: input.transferDeathOrGroupEntry ?? false,
  })
  const admissibility = input.asOf === undefined ? null : Ca12VIIM.recevabiliteDeLaDemande({
    dateAppreciationIn: day(input.asOf),
    ligne29In: iii.ligne29,
    ligne34In: iii.ligne34,
    remboursementDemandeIn: m0(input.refundRequestedCents, 'refundRequestedCents'),
    cessionDecesOuEntreeDansUnGroupeIn: input.transferDeathOrGroupEntry ?? false,
  })
  const applies = admissibility !== null && admissibility.applicable
  const vi = Ca12VIM.recapitulation({
    ligne11In: rounded(input.line11Cents, 'line11Cents'),
    ligne12In: rounded(input.line12Cents, 'line12Cents'),
    ligne16In: i.ligne16,
    ligne22In: ii.ligne22,
    ligne33In: iii.ligne33,
    ligne35In: iii.ligne35,
    remboursementDemandeIn: vii.caseD,
    creditAImputerSurAcomptesIn: m0(input.creditOnNextInstalmentsCents, 'creditOnNextInstalmentsCents'),
    creditAcciseConstateIn: m0(input.exciseCreditCents, 'exciseCreditCents'),
    acciseDueIn: m0(input.exciseDueCents, 'exciseDueCents'),
    taxesAssimileesIn: m0(input.assimilatedTaxesCents, 'assimilatedTaxesCents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    negativeLine: i.montantNegatif,
    line16: euros(i.ligne16),
    line17: euros(i.ligne17),
    line18: euros(i.ligne18),
    lineAD: euros(i.ligneAd),
    line19: euros(i.ligne19),
    line20: euros(ii.ligne20),
    line21: euros(ii.ligne21),
    line22: euros(ii.ligne22),
    line23: euros(ii.ligne23),
    line24: euros(ii.ligne24),
    line25: euros(ii.ligne25),
    lineAE: euros(ii.ligneAe),
    line26: euros(ii.ligne26),
    line28: euros(iii.ligne28),
    line29: euros(iii.ligne29),
    line30: euros(iii.ligne30),
    line33: euros(iii.ligne33),
    line34: euros(iii.ligne34),
    line35: euros(iii.ligne35),
    line49: euros(vi.ligne49),
    line50: euros(vi.ligne50),
    line51: euros(vi.ligne51),
    line52: euros(vi.ligne52),
    lineX4: euros(vi.ligneX4),
    lineZ4: euros(vi.ligneZ4),
    lineX5: euros(vi.ligneX5),
    lineY5: euros(vi.ligneY5),
    line54: euros(vi.ligne54),
    line55: euros(vi.ligne55),
    lineZ5: euros(vi.ligneZ5),
    line56: euros(vi.ligne56),
    line57: euros(vi.ligne57),
    julyInstalment: euros(vi.acompteDeJuillet),
    decemberInstalment: euros(vi.acompteDeDecembre),
    boxA: euros(vii.caseA),
    boxB: euros(vii.caseB),
    boxC: euros(vii.caseC),
    boxD: euros(vii.caseD),
    boxE: euros(vii.caseE),
    nonRefundableCredit: euros(vii.creditNonRemboursable),
    refundAdmissible: applies ? admissibility.recevable : null,
    refundAboveMaximum: admissibility === null ? null : admissibility.auDelaDuMaximum,
    refundUnderMinimum: applies ? admissibility.sousLeMinimum : null,
    refundMinimum: applies ? euros(admissibility.montantMinimal) : null,
  }
}

// --- 3514-SD ------------------------------------------------------------------

export interface VatInstalment3514Input {
  /** 2015: the latest form published. */
  millesime: number
  /** Line 57 of the last CA12. */
  previousYearVatCents: number
  /** Line 01: instalment expected, or modulated. */
  instalmentCents: number
  /** Line 02: credit or surplus of the last CA12 to deduct. */
  creditToDeductCents?: number
  /** Lines 05 and 06: VAT collected and deductible over the half-year. */
  collectedVatCents?: number
  deductibleVatCents?: number
  /** Line 08: refund of VAT on investments requested. */
  refundRequestedCents?: number
  /** Line 04 (notice, point D): the VAT estimated for the current year and the instalments already paid; when given, `suspension` is returned. */
  suspension?: { estimatedYearVatCents: number; instalmentsPaidCents: number }
}

export interface VatInstalment3514 {
  /** No instalment: line 57 of the last CA12 is under 1 000 €. */
  exempt: boolean
  line01: number
  line02: number
  line03: number
  /** Credit above the instalment, to set against the next one. */
  creditCarriedForward: number
  line07: number
  line08: number
  /** Line 08 is above 760 € and within line 07. */
  refundAdmissible: boolean
  /** 5 % of line 03, due when it is paid late (CGI art. 1731, 1). */
  latePenalty: number
  /** Line 04: what is left to pay of the estimated VAT, and whether line 01 (reduced, not zero) settles it, so that the box is ticked. */
  suspension?: { remainingVat: number; line04: boolean }
}

/**
 * Millésime of the 3514-SD form held (formulaires/dgfip/3514_sd/2015, the
 * latest one the DGFiP published): pass it as `millesime` to
 * vatInstalment3514.
 */
export const VAT_INSTALMENT_3514_MILLESIME: number = latestMillesime('avis3514')

/** Avis d'acompte 3514-SD of the simplified VAT regime: lines 03 and 07, the 1 000 € exemption, the 760 € refund threshold. */
export function vatInstalment3514(input: VatInstalment3514Input): ForMillesime<VatInstalment3514> {
  const sources = sourcesOf('avis3514', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = Avis3514.avisDAcompte({
    tvaDeLExercicePrecedentIn: money(input.previousYearVatCents, 'previousYearVatCents'),
    acompteAttenduOuModuleIn: money(input.instalmentCents, 'instalmentCents'),
    creditADeduireIn: m0(input.creditToDeductCents, 'creditToDeductCents'),
    tvaCollecteeDuSemestreIn: m0(input.collectedVatCents, 'collectedVatCents'),
    tvaDeductibleDuSemestreIn: m0(input.deductibleVatCents, 'deductibleVatCents'),
    remboursementDemandeIn: m0(input.refundRequestedCents, 'refundRequestedCents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    exempt: r.dispenseDePaiement,
    line01: euros(r.ligne01),
    line02: euros(r.ligne02),
    line03: euros(r.ligne03),
    creditCarriedForward: euros(r.reliquatDeCredit),
    line07: euros(r.ligne07),
    line08: euros(r.ligne08),
    refundAdmissible: r.remboursementRecevable,
    latePenalty: euros(Avis3514.majorationDeRetard({ acompteIn: r.ligne03 }).majoration),
    ...(input.suspension ? { suspension: suspension3514(input.instalmentCents, input.suspension) } : {}),
  }
}

function suspension3514(instalmentCents: number, s: NonNullable<VatInstalment3514Input['suspension']>): NonNullable<VatInstalment3514['suspension']> {
  const r = Avis3514.suspensionDeLAcompte({
    tvaEstimeeDeLExerciceIn: money(s.estimatedYearVatCents, 'suspension.estimatedYearVatCents'),
    acomptesDejaVersesIn: money(s.instalmentsPaidCents, 'suspension.instalmentsPaidCents'),
    acompteMinoreIn: money(instalmentCents, 'instalmentCents'),
  })
  return { remainingVat: euros(r.acompteSuffisant), line04: r.ligne04 }
}

// --- 3519-SD ------------------------------------------------------------------

/**
 * Millésime of the 3519-SD form held (formulaires/dgfip/3519_sd/2017, the
 * latest one the DGFiP published): pass it as `millesime` to vatRefund3519.
 */
export const VAT_REFUND_3519_MILLESIME: number = latestMillesime('demande3519')

export interface VatRefund3519Input {
  /** 2017: the latest form published. */
  millesime: number
  /** 'interim': first eleven months or three quarters; 'yearEnd': December or fourth quarter; 'simplified': fixed assets under the simplified regime. */
  filing: 'interim' | 'yearEnd' | 'simplified'
  refundRequestedCents: number
  /** Line 25 of the CA3 (line 07 of the 3514 under the simplified regime). */
  creditCents: number
}

export interface VatRefund3519 {
  /** Box R, to carry to line 26 of the CA3. */
  boxR: number
  /** 760 € or 150 €. */
  threshold: number
  /** Box R reaches the threshold and stays within the credit. */
  admissible: boolean
  /** Above 5 300 €, the mandate of a representative must be an acte authentique. */
  notarisedMandateRequired: boolean
  /**
   * The sum (whole euros) above which a refund made in the name of the
   * representative needs a mandate in the form of an acte authentique,
   * as page 2 of the form prints it (5 300 €). No article of the CGI or
   * of the LPF states it.
   */
  notarisedMandateAbove: number
}

const DEPOT = {
  interim: R.inj('EnCoursDAnnee', R.UNIT, 0),
  yearEnd: R.inj('FinDAnnee', R.UNIT, 1),
  simplified: R.inj('RegimeSimplifie', R.UNIT, 2),
} satisfies Record<VatRefund3519Input['filing'], Demande3519.Depot>

/** Refund request 3519-SD: the thresholds printed on the form (760 €, 150 € at year end) and the cap at the credit. */
export function vatRefund3519(input: VatRefund3519Input): ForMillesime<VatRefund3519> {
  const sources = sourcesOf('demande3519', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const depot: Demande3519.Depot | undefined = DEPOT[input.filing]
  if (!depot) throw new RangeError(`filing must be interim, yearEnd or simplified, got ${String(input.filing)}`)
  const r = Demande3519.demandeDeRemboursement({
    depotIn: depot,
    remboursementDemandeIn: money(input.refundRequestedCents, 'refundRequestedCents'),
    creditIn: money(input.creditCents, 'creditCents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    boxR: euros(r.caseR),
    threshold: euros(r.seuil),
    admissible: r.recevable,
    notarisedMandateRequired: r.acteAuthentiqueExige,
    notarisedMandateAbove: euros(r.seuilDeLActeAuthentique),
  }
}

// --- 2572-SD ------------------------------------------------------------------

export interface IsBalance2572Input {
  millesime: number
  /** Profit taxed at 25 % (I-A01) and at 15 % (I-A02). */
  normalRateBaseCents?: number
  reducedRateBaseCents?: number
  /** I-A03 and I-A04: tax on net long-term gains, other tax at a special rate. */
  capitalGainsTaxCents?: number
  specialRateTaxCents?: number
  /** II-A01 to II-A04 (2026); II-A01 to II-A05 (2025, with the press réduction PRE at II-A04). */
  nonCarriedCreditsCents?: number[]
  /** II-B01 to II-B20 without II-B12, net of pre-financing. */
  carriedCreditsCents?: number[]
  /** II-C01 to II-C22 (2026), II-C01 to II-C23 (2025), net of pre-financing. */
  refundableCreditsCents?: number[]
  /** II-D01: instalments paid less refunds obtained. */
  isPaidCents?: number
  /** III: base of the social contribution (tax less the 763 000 € allowance), foreign tax credits, payments. */
  socialContributionBaseCents?: number
  socialContributionForeignCreditsCents?: number
  socialContributionPaidCents?: number
  /** IV: rents subject to the contribution on rental income, payments. */
  rentalIncomeCents?: number
  rentalContributionPaidCents?: number
  /** V (2026 only, the 2025 form has no cadre V): base, rate in percent (20.6, 41.2 or the smoothed rate), foreign tax credits, advance payment. */
  exceptionalBaseCents?: number
  exceptionalRatePercent?: number
  exceptionalForeignCreditsCents?: number
  exceptionalPaidCents?: number
  /** VI (2026 only, the 2025 form has no cadre VI): base and advance payment of the contribution of shipping companies. */
  shippingBaseCents?: number
  shippingPaidCents?: number
  /** Case 13 requested, and amount set against a future payment of another tax. */
  surplusOnFirstInstalmentCents?: number
  surplusOnOtherTaxCents?: number
  /** II-B20 (code 50): the new carried credit, included in `carriedCreditsCents`. */
  newCarriedCreditCents?: number
  /** II-C22 in 2026, II-C23 in 2025 (code 49): the new refundable credit, included in `refundableCreditsCents`. */
  newRefundableCreditCents?: number
  /** II-E01 (code 38): tax excluded from the calculation of next year's instalments. */
  excludedFromInstalmentsCents?: number
  /** V-A01 and VI-A01 (2026 only): turnover for the exceptional contribution and for the shipping contribution. */
  exceptionalTurnoverCents?: number
  shippingTurnoverCents?: number
}

/** The lines of the 2572-SD that the summary does not give, whole euros; balances signed: positive to pay, negative a surplus. */
export interface IsBalance2572Lines {
  /** II-B21 and II-C23 (2026) / II-C24 (2025): the name of the new credit is to be written. */
  lineIIB21Required: boolean
  newRefundableCreditNameRequired: boolean
  lineIID02: number
  lineIIE01: number
  /** III-A01 (code 36) and III-A02 (code 19). */
  line36: number
  line19: number
  lineIVA03: number
  lineIVA04: number
  /** 2026 only. */
  lineVA01?: number
  /** V-A04 (code A6) and V-A05 (code A7). */
  lineA6?: number
  lineA7?: number
  lineVA07?: number
  lineVA08?: number
  lineVIA01?: number
  lineVIA05?: number
  lineVIA06?: number
}

export interface IsBalance2572 {
  lineIA01: number
  lineIA02: number
  lineIA05: number
  /** Subtotal of section II-A and tax due after it: II-A05 and II-A06 in 2026, II-A06 and II-A07 in 2025. */
  lineIIA05: number
  lineIIA06: number
  lineIIB22: number
  lineIIB23: number
  /** Subtotal of section II-C and tax due after it: II-C24 and II-C25 in 2026, II-C25 and II-C26 in 2025. */
  lineIIC24: number
  lineIIC25: number
  lineIID01: number
  lineIIIA01: number
  lineIIIA03: number
  lineIVA02: number
  /** Cadres V and VI and boxes A0, A3, A2, A4: 2026 only, absent from the 2025 form. */
  lineVA04?: number
  lineVA06?: number
  lineVIA04?: number
  box01: number
  box06: number
  box03: number
  box08: number
  box04: number
  box09: number
  boxA0?: number
  boxA3?: number
  boxA2?: number
  boxA4?: number
  box05: number
  box10: number
  box11: number
  box12: number
  box13: number
  box14: number
  lines: IsBalance2572Lines
}

/** Relevé de solde 2572-SD: gross tax, credits set off in the order of the form, each contribution, and the summary (boxes 01 to 14). */
export function isBalance2572(input: IsBalance2572Input): ForMillesime<IsBalance2572> {
  const sources = sourcesOf('solde2572', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const common = {
    baseTauxNormalIn: m0(input.normalRateBaseCents, 'normalRateBaseCents'),
    baseTauxReduitIn: m0(input.reducedRateBaseCents, 'reducedRateBaseCents'),
    impotPlusValuesIn: m0(input.capitalGainsTaxCents, 'capitalGainsTaxCents'),
    impotTauxParticulierIn: m0(input.specialRateTaxCents, 'specialRateTaxCents'),
    creancesNonReportablesIn: list(input.nonCarriedCreditsCents, 'nonCarriedCreditsCents'),
    creancesReportablesIn: list(input.carriedCreditsCents, 'carriedCreditsCents'),
    creancesRestituablesIn: list(input.refundableCreditsCents, 'refundableCreditsCents'),
    versementsIsIn: m0(input.isPaidCents, 'isPaidCents'),
    baseContributionSocialeIn: m0(input.socialContributionBaseCents, 'socialContributionBaseCents'),
    creditsEtrangersContributionSocialeIn: m0(input.socialContributionForeignCreditsCents, 'socialContributionForeignCreditsCents'),
    versementsContributionSocialeIn: m0(input.socialContributionPaidCents, 'socialContributionPaidCents'),
    recettesRevenusLocatifsIn: m0(input.rentalIncomeCents, 'rentalIncomeCents'),
    versementsRevenusLocatifsIn: m0(input.rentalContributionPaidCents, 'rentalContributionPaidCents'),
    excedentAImputerSurPremierAcompteIn: m0(input.surplusOnFirstInstalmentCents, 'surplusOnFirstInstalmentCents'),
    imputationSurEcheanceFutureIn: m0(input.surplusOnOtherTaxCents, 'surplusOnOtherTaxCents'),
  }
  const extra = {
    nouvelleCreanceReportableIn: m0(input.newCarriedCreditCents, 'newCarriedCreditCents'),
    nouvelleCreanceRestituableIn: m0(input.newRefundableCreditCents, 'newRefundableCreditCents'),
    montantExcluDesAcomptesIn: m0(input.excludedFromInstalmentsCents, 'excludedFromInstalmentsCents'),
  }
  const lines2572 = (l: Solde2572_2025.LignesComplementaires | Solde2572.LignesComplementaires): IsBalance2572Lines => ({
    lineIIB21Required: l.iiB21,
    newRefundableCreditNameRequired: 'iiC23' in l ? l.iiC23 : l.typeDeCreanceRestituableAIndiquer,
    lineIID02: euros(l.iiD02),
    lineIIE01: euros(l.iiE01),
    line36: euros(l.ligne36),
    line19: euros(l.ligne19),
    lineIVA03: euros(l.ivA03),
    lineIVA04: euros(l.ivA04),
    ...('vA01' in l ? {
      lineVA01: euros(l.vA01), lineA6: euros(l.ligneA6), lineA7: euros(l.ligneA7), lineVA07: euros(l.vA07),
      lineVA08: euros(l.vA08), lineVIA01: euros(l.viA01), lineVIA05: euros(l.viA05), lineVIA06: euros(l.viA06),
    } : {}),
  })
  const summary = (r: Solde2572_2025.ReleveDeSolde | Solde2572.ReleveDeSolde) => ({
    available: true as const,
    millesime: input.millesime,
    sources,
    lineIA01: euros(r.iA01),
    lineIA02: euros(r.iA02),
    lineIA05: euros(r.iA05),
    lineIIA05: euros(r.iiA05),
    lineIIA06: euros(r.iiA06),
    lineIIB22: euros(r.iiB22),
    lineIIB23: euros(r.iiB23),
    lineIIC24: euros(r.iiC24),
    lineIIC25: euros(r.iiC25),
    lineIID01: euros(r.iiD01),
    lineIIIA01: euros(r.iiiA01),
    lineIIIA03: euros(r.iiiA03),
    lineIVA02: euros(r.ivA02),
    box01: euros(r.case01),
    box06: euros(r.case06),
    box03: euros(r.case03),
    box08: euros(r.case08),
    box04: euros(r.case04),
    box09: euros(r.case09),
    box05: euros(r.case05),
    box10: euros(r.case10),
    box11: euros(r.case11),
    box12: euros(r.case12),
    box13: euros(r.case13),
    box14: euros(r.case14),
  })
  if (input.millesime === 2025) {
    const only2026 = ['exceptionalBaseCents', 'exceptionalRatePercent', 'exceptionalForeignCreditsCents', 'exceptionalPaidCents', 'shippingBaseCents', 'shippingPaidCents'] as const
    for (const k of only2026) {
      if (input[k]) throw new RangeError(`the 2572-SD 2025 has no cadre V or VI: ${k} is for the millésime 2026`)
    }
    if (input.exceptionalTurnoverCents || input.shippingTurnoverCents) throw new RangeError('the 2572-SD 2025 has no cadre V or VI: the turnovers are for the millésime 2026')
    const l = Solde2572_2025.lignesComplementaires({ ...common, ...extra })
    return { ...summary(Solde2572_2025.releveDeSolde(common)), lines: lines2572(l) }
  }
  const args2026 = {
    ...common,
    assietteCesIn: m0(input.exceptionalBaseCents, 'exceptionalBaseCents'),
    tauxCesIn: share(input.exceptionalRatePercent ?? 0, 'exceptionalRatePercent'),
    creditsEtrangersCesIn: m0(input.exceptionalForeignCreditsCents, 'exceptionalForeignCreditsCents'),
    versementAnticipeCesIn: m0(input.exceptionalPaidCents, 'exceptionalPaidCents'),
    assietteCtmIn: m0(input.shippingBaseCents, 'shippingBaseCents'),
    versementAnticipeCtmIn: m0(input.shippingPaidCents, 'shippingPaidCents'),
  }
  const r = Solde2572.releveDeSolde(args2026)
  const l = Solde2572.lignesComplementaires({
    ...args2026, ...extra,
    chiffreDAffairesCesIn: m0(input.exceptionalTurnoverCents, 'exceptionalTurnoverCents'),
    chiffreDAffairesCtmIn: m0(input.shippingTurnoverCents, 'shippingTurnoverCents'),
  })
  return {
    ...summary(r),
    lines: lines2572(l),
    lineVA04: euros(r.vA04),
    lineVA06: euros(r.vA06),
    lineVIA04: euros(r.viA04),
    boxA0: euros(r.caseA0),
    boxA3: euros(r.caseA3),
    boxA2: euros(r.caseA2),
    boxA4: euros(r.caseA4),
  }
}

// --- 2571-SD ------------------------------------------------------------------

export interface IsInstalment2571Input {
  millesime: number
  /** Reference profit taxed at the normal rate, at the reduced rate, net income of patent licences. */
  normalRateProfitCents?: number
  reducedRateProfitCents?: number
  patentIncomeCents?: number
  /** A05: adjustment of the first instalment, positive to add, negative to take off. */
  firstInstalmentAdjustmentCents?: number
  /** A07 to A16: credits to deduct and surplus of the previous year. */
  creditsCents?: number[]
  /** B01: rents subject to the contribution on rental income. */
  rentalIncomeCents?: number
  /** B03: reference tax of the social contribution, after the allowance. */
  socialContributionReferenceTaxCents?: number
  /** B04: adjustment of the first instalment of the social contribution. */
  socialContributionAdjustmentCents?: number
  /** B07: exceptional contribution of large companies, as estimated. */
  exceptionalContributionCents?: number
  /** B10: base of the contribution of shipping companies. */
  shippingBaseCents?: number
  /** B09: turnover of the exercice of a shipping company (tonnage tax, CGI art. 209-0 B), brought to twelve months by the caller. */
  shippingTurnoverCents?: number
  /** C02: capital gain of article 208 C. */
  siicGainCents?: number
  /** Box 04 (CGI art. 1668 modulation): the corporate tax estimated for the year; with `isInstalmentsAlreadyPaidCents`, the instalments paid before this one. */
  estimatedCorporateTaxCents?: number
  isInstalmentsAlreadyPaidCents?: number
  /** Box 09: the social contribution estimated for the year, and its instalments paid before this one. */
  estimatedSocialContributionCents?: number
  socialContributionInstalmentsAlreadyPaidCents?: number
}

export interface IsInstalment2571 {
  lineA01: number
  lineA02: number
  lineA03: number
  lineA04: number
  lineA06: number
  lineA17: number
  lineA18: number
  lineB01: number
  /** Line B01 as payable: zero when it does not exceed 100 €. */
  rentalContributionPayable: number
  lineB03: number
  lineB05: number
  lineB08: number
  /** B09: the shipping company's turnover, whole euros; null when `shippingTurnoverCents` is not given. */
  lineB09: number | null
  /** B09 above 1 milliard € (« supérieur à 1 milliard d’euros »): the contribution of shipping companies is due; null without B09. */
  shippingTurnoverConditionMet: boolean | null
  lineB10: number
  lineB11: number
  lineC01: number
  lineC03: number
  /** The boxes of page 1, whole euros: 01 (A17), 03 (A18), 07 (B02), 08 (B05), 35 (B08), 36 (B11); boxes 04 and 09 ticked when the instalments paid, this one included, reach the estimated tax. */
  boxes: { '01': number; '03': number; '04': boolean; '07': number; '08': number; '09': boolean; '35': number; '36': number }
}

/** Relevé d'acompte 2571-SD: the calculation aid of page 2 (A01 to C03) with the rates of the notice; B09 and its condition when `shippingTurnoverCents` is given (B10 is computed on the base given whatever B09). */
export function isInstalment2571(input: IsInstalment2571Input): ForMillesime<IsInstalment2571> {
  const sources = sourcesOf('acompte2571', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const mod = input.millesime === 2025 ? Acompte2571_2025 : Acompte2571
  const args = {
    beneficeTauxNormalIn: m0(input.normalRateProfitCents, 'normalRateProfitCents'),
    beneficeTauxReduitIn: m0(input.reducedRateProfitCents, 'reducedRateProfitCents'),
    resultatBrevetsIn: m0(input.patentIncomeCents, 'patentIncomeCents'),
    regularisationPremierAcompteIn: m0(input.firstInstalmentAdjustmentCents, 'firstInstalmentAdjustmentCents'),
    imputationsIn: list(input.creditsCents, 'creditsCents'),
    recettesRevenusLocatifsIn: m0(input.rentalIncomeCents, 'rentalIncomeCents'),
    impotDeReferenceContributionSocialeIn: m0(input.socialContributionReferenceTaxCents, 'socialContributionReferenceTaxCents'),
    regularisationContributionSocialeIn: m0(input.socialContributionAdjustmentCents, 'socialContributionAdjustmentCents'),
    contributionExceptionnelleEstimeeIn: m0(input.exceptionalContributionCents, 'exceptionalContributionCents'),
    assietteTransportMaritimeIn: m0(input.shippingBaseCents, 'shippingBaseCents'),
    plusValueSiicIn: m0(input.siicGainCents, 'siicGainCents'),
  }
  const r = mod.releveDAcompte(args)
  const opt = (v: number | undefined, name: string) => (v === undefined ? R.absent : R.present(money(v, name)))
  const c = mod.casesDuReleve({
    ...args,
    impotSurLesSocietesEstimeIn: opt(input.estimatedCorporateTaxCents, 'estimatedCorporateTaxCents'),
    acomptesDIsDejaVersesIn: m0(input.isInstalmentsAlreadyPaidCents, 'isInstalmentsAlreadyPaidCents'),
    contributionSocialeEstimeeIn: opt(input.estimatedSocialContributionCents, 'estimatedSocialContributionCents'),
    acomptesDeContributionSocialeDejaVersesIn: m0(input.socialContributionInstalmentsAlreadyPaidCents, 'socialContributionInstalmentsAlreadyPaidCents'),
  })
  const b09 = input.shippingTurnoverCents === undefined ? null : mod.ligneB09({ chiffreDAffairesIn: money(input.shippingTurnoverCents, 'shippingTurnoverCents') })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    lineA01: euros(r.a01),
    lineA02: euros(r.a02),
    lineA03: euros(r.a03),
    lineA04: euros(r.a04),
    lineA06: euros(r.a06),
    lineA17: euros(r.a17),
    lineA18: euros(r.a18),
    lineB01: euros(r.b01),
    rentalContributionPayable: euros(r.b02),
    lineB03: euros(r.b03),
    lineB05: euros(r.b05),
    lineB08: euros(r.b08),
    lineB09: b09 === null ? null : euros(b09.b09),
    shippingTurnoverConditionMet: b09 === null ? null : b09.conditionRemplie,
    lineB10: euros(r.b10),
    lineB11: euros(r.b11),
    lineC01: euros(r.c01),
    lineC03: euros(r.c03),
    boxes: {
      '01': euros(c.ligne01), '03': euros(c.ligne03), '04': c.case04, '07': euros(c.ligne07),
      '08': euros(c.ligne08), '09': c.case09, '35': euros(c.ligne35), '36': euros(c.ligne36),
    },
  }
}

// --- CVAE: 1330-CVAE-SD, 1329-AC-SD, 1329-DEF -------------------------------

export interface CvaeReference1330Input {
  millesime: number
  turnoverCents: number
  /** Length of the reference period in months (12 by default). */
  months?: number
  /** The other boxes of the declaration; when given, `boxes` is returned. */
  boxes?: Cvae1330BoxesInput
}

export interface Cvae1330BoxesInput {
  /** WW: date of the cessation (or sale, universal transfer, opening of a collective procedure), yyyy-mm-dd. */
  cessationDate?: string
  /** A2: value added of the E table of the liasse (2059-E SA, 2033-E 117, 2035-E JU, 2072-E D12), in cents. */
  valueAddedCents?: number
  /** B6: the turnover of each company of the economic group (CGI art. 223 A, I), the declarant included, in cents. */
  groupTurnoversCents?: number[]
  /** Cadre III A: one entry per establishment, its employees (A8); A4 to A7 are texts the declarant writes. */
  establishmentEmployees?: number[]
  /** Cadre III B: one entry per place of work outside the company for more than three months, its employees (B4); B1 to B3 are texts. */
  outsideEmployees?: number[]
}

export interface Cvae1330Boxes {
  /** WW: the cessation date given. */
  boxWW: string | null
  /** Filing deadline after a cessation: 60 days after the event. */
  cessationFilingDeadline: string | null
  /** A2: value added, whole euros. */
  boxA2: number
  /** B6: group turnover, whole euros; null outside a group or when the sum is below 7 630 000 € (no consolidation). */
  boxB6: number | null
  /** A8 per establishment and B4 per outside place. */
  boxA8: number[]
  boxB4: number[]
  totalEmployees: number
  /** False for a single establishment without employees working outside more than three months (dispensed). */
  employeeSplitRequired: boolean
}


export interface CvaeReference1330 {
  /** Box A3: turnover brought to a full year, to carry to box A1 of the 1329-DEF. */
  boxA3: number
  /** Turnover above 152 500 €: the declaration is due. */
  declarationRequired: boolean
  /** Millésime 2025 only: reference turnover of 500 000 € at most, the CVAE is relieved in full (notice 2025, généralités). */
  automaticFullRelief?: boolean
  /** The other boxes, when `boxes` is given. */
  boxes?: Cvae1330Boxes
}

function cvae1330Boxes(millesime: number, b: Cvae1330BoxesInput): Cvae1330Boxes {
  const place = (n: number, name: string) => ({ nombreDeSalaries: whole(n, name) })
  const args = {
    dateDeCessationIn: b.cessationDate === undefined ? R.absent : R.present(day(b.cessationDate)),
    valeurAjouteeIn: money(b.valueAddedCents ?? 0, 'valueAddedCents'),
    chiffresDAffairesDuGroupeIn: (b.groupTurnoversCents ?? []).map((c, i) => money(c, `groupTurnoversCents[${i}]`)),
    etablissementsIn: (b.establishmentEmployees ?? []).map((n, i) => place(n, `establishmentEmployees[${i}]`)),
    lieuxHorsDeLEntrepriseIn: (b.outsideEmployees ?? []).map((n, i) => place(n, `outsideEmployees[${i}]`)),
  }
  const r = millesime === 2025 ? Cvae1330_2025.casesDeLaDeclaration(args) : Cvae1330.casesDeLaDeclaration(args)
  return {
    boxWW: r.caseWw.tag === 'Present' ? iso(r.caseWw.value) : null,
    cessationFilingDeadline: r.dateLimiteDeDepotApresCessation.tag === 'Present' ? iso(r.dateLimiteDeDepotApresCessation.value) : null,
    boxA2: euros(r.caseA2),
    boxB6: r.caseB6.tag === 'Present' ? euros(r.caseB6.value) : null,
    boxA8: r.caseA8.map(Number),
    boxB4: r.caseB4.map(Number),
    totalEmployees: Number(r.nombreTotalDeSalaries),
    employeeSplitRequired: r.repartitionDesSalariesDue,
  }
}

/** 1330-CVAE-SD: the reference turnover brought to twelve months and the 152 500 € threshold. */
export function cvaeReference1330(input: CvaeReference1330Input): ForMillesime<CvaeReference1330> {
  const sources = sourcesOf('cvae1330', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const args = { chiffreDAffairesIn: money(input.turnoverCents, 'turnoverCents'), dureeEnMoisIn: whole(input.months ?? 12, 'months') }
  if (input.millesime === 2025) {
    const r = Cvae1330_2025.chiffreDAffairesDeReference(args)
    return {
      available: true,
      millesime: input.millesime,
      sources,
      boxA3: euros(r.caseA3),
      declarationRequired: r.declarationObligatoire,
      automaticFullRelief: r.degrevementAutomatiqueTotal,
      ...(input.boxes ? { boxes: cvae1330Boxes(2025, input.boxes) } : {}),
    }
  }
  const r = Cvae1330.chiffreDAffairesDeReference(args)
  return {
    available: true, millesime: input.millesime, sources, boxA3: euros(r.caseA3), declarationRequired: r.declarationObligatoire,
    ...(input.boxes ? { boxes: cvae1330Boxes(input.millesime, input.boxes) } : {}),
  }
}

interface CvaeBaseInput {
  millesime: number
  /** A1: turnover of the reference period. */
  turnoverCents: number
  /** A2: actual turnover, when the reference period is not twelve months. */
  actualTurnoverCents?: number
  /** A3: reference turnover of the group (taken from 7 630 000 €). */
  groupTurnoverCents?: number
  /** C: added value produced. */
  addedValueCents: number
  /** D0: financial company and the like, no cap on the added value. */
  noAddedValueCap?: boolean
  /** G and H: exemptions, additional reduction. */
  exemptionsCents?: number
  additionalReductionCents?: number
  /** Exempt from the additional tax (M0 on the 1329-AC, J0 on the 1329-DEF). */
  exemptFromAdditionalTax?: boolean
}

export interface CvaeInstalment1329AcInput extends CvaeBaseInput {
  /** J and K: adjustment of the first instalment. */
  increaseCents?: number
  decreaseCents?: number
  /** Period of the instalment (box « PÉRIODE DE L'ACOMPTE »); only the 2025 form uses it: box O is due in September. */
  period?: 'june' | 'september'
}

export interface IsInstalment2571Rates {
  /** A01 (normal rate, a quarter of 25 %), A02 (reduced rate, a quarter of 15 %), A03 (patents, 2,5 %). */
  normalRatePercent: number
  reducedRatePercent: number
  patentRatePercent: number
  /** B01: contribution on rental income (2,5 %), none to pay up to `rentalExemptUpToCents` (100 €). */
  rentalRatePercent: number
  rentalExemptUpToCents: number
  /** B03: instalment of the social contribution (0,825 % of the reference IS). */
  socialContributionRatePercent: number
  /** B08 and B11: share of the estimated exceptional contributions (98 %). */
  exceptionalSharePercent: number
  /** B10: rate of the exceptional contribution of shipping companies (12 %). */
  shippingRatePercent: number
  /** B09: turnover above which the contribution of shipping companies is due (1 milliard €, strictly above). */
  shippingTurnoverThresholdCents: number
}

/** The rates the notice of the relevé d'acompte 2571-SD gives for each line, for the form of `millesime`. */
export function isInstalment2571Rates(input: { millesime: number }): ForMillesime<IsInstalment2571Rates> {
  const sources = sourcesOf('acompte2571', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? Acompte2571_2025 : Acompte2571).releveDAcompte({
    beneficeTauxNormalIn: 0n, beneficeTauxReduitIn: 0n, resultatBrevetsIn: 0n, regularisationPremierAcompteIn: 0n, imputationsIn: [],
    recettesRevenusLocatifsIn: 0n, impotDeReferenceContributionSocialeIn: 0n, regularisationContributionSocialeIn: 0n,
    contributionExceptionnelleEstimeeIn: 0n, assietteTransportMaritimeIn: 0n, plusValueSiicIn: 0n,
  })
  return {
    available: true, millesime: input.millesime, sources,
    normalRatePercent: percentOf(r.tauxA01), reducedRatePercent: percentOf(r.tauxA02), patentRatePercent: percentOf(r.tauxA03),
    rentalRatePercent: percentOf(r.tauxB01), rentalExemptUpToCents: cents(r.dispenseB01),
    socialContributionRatePercent: percentOf(r.tauxB03), exceptionalSharePercent: percentOf(r.tauxB08), shippingRatePercent: percentOf(r.tauxB10),
    shippingTurnoverThresholdCents: cents((input.millesime === 2025 ? Acompte2571_2025 : Acompte2571).ligneB09({ chiffreDAffairesIn: 0n }).seuilB09),
  }
}

export interface CvaeInstalment1329AcRates {
  /** M: additional tax for the chambers of commerce (13,84 % in 2025, 9,23 % in 2026). */
  additionalTaxPercent: number
  /** O, 2025 only: complementary contribution (47,4 %); null on the 2026 form. */
  complementaryContributionPercent: number | null
  /** No payment when the total (P) does not exceed this (750 €). */
  exemptUpToCents: number
}

/** The rates and the payment threshold printed on the relevé d'acompte 1329-AC-SD of `millesime`. */
export function cvaeInstalment1329AcRates(input: { millesime: number }): ForMillesime<CvaeInstalment1329AcRates> {
  const sources = sourcesOf('cvae1329ac', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const common = {
    chiffreDAffairesA1In: 0n, periodeDifferenteDeDouzeMoisIn: false, chiffreDAffairesReelA2In: 0n, membreDUnGroupeIn: false, chiffreDAffairesGroupeA3In: 0n,
    valeurAjouteeIn: 0n, caseD0In: false, exonerationsIn: 0n, reductionSupplementaireIn: 0n, augmentationIn: 0n, diminutionIn: 0n, caseM0In: false,
  }
  if (input.millesime === 2025) {
    const r = Cvae1329ac2025.releveDAcompte({ ...common, acompteDeSeptembreIn: false })
    return { available: true, millesime: input.millesime, sources, additionalTaxPercent: percentOf(r.tauxTaxeAdditionnelle), complementaryContributionPercent: percentOf(r.tauxContributionComplementaire), exemptUpToCents: cents(r.seuilDispense) }
  }
  const r = Cvae1329ac.releveDAcompte(common)
  return { available: true, millesime: input.millesime, sources, additionalTaxPercent: percentOf(r.tauxTaxeAdditionnelle), complementaryContributionPercent: null, exemptUpToCents: cents(r.seuilDispense) }
}

export interface CvaeInstalment1329Ac {
  /** B, in percent, to the hundredth. */
  boxB: number
  boxC: number
  boxD: number
  boxE: number
  boxF: number
  boxI: number
  boxL: number
  boxM: number
  /** 2025 only: one-off instalment of the complementary contribution, L x 2 x 47,4 %, in September; 0 otherwise. */
  boxO: number
  boxP: number
  /** The total to pay (box P) does not exceed 750 €: no payment (printed on the 2025 and 2026 forms). */
  exempt: boolean
  line19: number
  /**
   * The numbered lines 01 to 18 of the relevé, whole euros (line 04 is box B, in percent): 01 A1, 02 A2 (0 when the period is
   * twelve months), 03 A3 (0 outside a group), 05 C, 06 D, 07 E, 08 F, 09 G, 10 H, 11 I, 12 J, 13 K, 14 L, 15 M,
   * 16 N (reserved, 0), 17 O (2025: complementary contribution; 2026: reserved, 0), 18 P.
   */
  lines: Record<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18', number>
  /** N0: reserved box, never ticked. */
  boxN0: boolean
}

/**
 * Relevé d'acompte 1329-AC-SD. 2026: 2026 scale (up to 0,28 %), 188 € relief, additional tax 9,23 %.
 * 2025: 2025 scale (up to 0,19 %), 125 € relief, additional tax 13,84 %, and in September the one-off
 * instalment of the complementary contribution (box O, L x 2 x 47,4 %; loi n° 2025-127, art. 62, V).
 */
export function cvaeInstalment1329Ac(input: CvaeInstalment1329AcInput): ForMillesime<CvaeInstalment1329Ac> {
  const sources = sourcesOf('cvae1329ac', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const common = {
    chiffreDAffairesA1In: money(input.turnoverCents, 'turnoverCents'),
    periodeDifferenteDeDouzeMoisIn: input.actualTurnoverCents !== undefined,
    chiffreDAffairesReelA2In: m0(input.actualTurnoverCents, 'actualTurnoverCents'),
    membreDUnGroupeIn: input.groupTurnoverCents !== undefined,
    chiffreDAffairesGroupeA3In: m0(input.groupTurnoverCents, 'groupTurnoverCents'),
    valeurAjouteeIn: money(input.addedValueCents, 'addedValueCents'),
    caseD0In: input.noAddedValueCap ?? false,
    exonerationsIn: m0(input.exemptionsCents, 'exemptionsCents'),
    reductionSupplementaireIn: m0(input.additionalReductionCents, 'additionalReductionCents'),
    augmentationIn: m0(input.increaseCents, 'increaseCents'),
    diminutionIn: m0(input.decreaseCents, 'decreaseCents'),
    caseM0In: input.exemptFromAdditionalTax ?? false,
  }
  const r =
    input.millesime === 2025
      ? Cvae1329ac2025.releveDAcompte({ ...common, acompteDeSeptembreIn: input.period === 'september' })
      : { ...Cvae1329ac.releveDAcompte(common), cadreO: 0n }
  const l =
    input.millesime === 2025
      ? Cvae1329ac2025.lignesDuReleve({ ...common, acompteDeSeptembreIn: input.period === 'september' })
      : Cvae1329ac.lignesDuReleve(common)
  return {
    available: true,
    millesime: input.millesime,
    sources,
    boxB: hundredths(r.cadreB),
    boxC: euros(r.cadreC),
    boxD: euros(r.cadreD),
    boxE: euros(r.cadreE),
    boxF: euros(r.cadreF),
    boxI: euros(r.cadreI),
    boxL: euros(r.cadreL),
    boxM: euros(r.cadreM),
    boxO: euros(r.cadreO),
    boxP: euros(r.cadreP),
    exempt: r.dispenseDePaiement,
    line19: euros(r.ligne19),
    lines: {
      '01': euros(l.ligne01), '02': euros(l.ligne02), '03': euros(l.ligne03), '04': hundredths(l.ligne04),
      '05': euros(l.ligne05), '06': euros(l.ligne06), '07': euros(l.ligne07), '08': euros(l.ligne08), '09': euros(l.ligne09),
      '10': euros(l.ligne10), '11': euros(l.ligne11), '12': euros(l.ligne12), '13': euros(l.ligne13), '14': euros(l.ligne14),
      '15': euros(l.ligne15), '16': euros(l.ligne16), '17': euros(l.ligne17), '18': euros(l.ligne18),
    },
    boxN0: l.caseN0,
  }
}

export interface CvaeLiquidation1329DefInput extends CvaeBaseInput {
  /** I2, J2 and L2: instalments paid. */
  cvaeInstalmentsCents?: number
  additionalTaxInstalmentsCents?: number
  complementaryContributionInstalmentCents?: number
}

export interface CvaeLiquidation1329Def {
  /** B, in percent, to the hundredth. */
  boxB: number
  boxC: number
  boxD: number
  boxE: number
  boxF: number
  boxI1: number
  boxI2: number
  boxI3: number
  boxI4: number
  boxJ1: number
  boxJ2: number
  boxJ3: number
  boxJ4: number
  boxL1: number
  boxL2: number
  boxL3: number
  boxL4: number
  boxM: number
  boxN: number
  boxO: number
  line27: number
  line28: number
  /**
   * The numbered lines 01 to 26 of the declaration, whole euros (line 04 is box B, in percent): 01 A1, 02 A2 (0 when the
   * period is twelve months), 03 A3 (0 outside a group), 05 C, 06 D, 07 E, 08 F, 09 G, 10 H, 11 to 14 I1 to I4, 15 to 18 J1
   * to J4, 19 K (reserved, 0), 20 to 23 L1 to L4, 24 M, 25 N, 26 O.
   */
  lines: Record<Lines1329Def, number>
  /** K0: reserved box, never ticked. */
  boxK0: boolean
}

type Lines1329Def = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25' | '26'

/**
 * 1329-DEF (millésime: the year of the CVAE, 2024 or 2025): the scale of the year, relief (188 € in 2024, 125 € in 2025),
 * 63 € franchise, additional tax (9,23 % in 2024, 13,84 % in 2025), complementary contribution (47,4 %, 2025 only: L1 to L4
 * are 0 in 2024, whose lines 20 to 23 stay blank), balance.
 */
export function cvaeLiquidation1329Def(input: CvaeLiquidation1329DefInput): ForMillesime<CvaeLiquidation1329Def> {
  const sources = sourcesOf('cvae1329def', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const args = {
    chiffreDAffairesA1In: money(input.turnoverCents, 'turnoverCents'),
    periodeDifferenteDeDouzeMoisIn: input.actualTurnoverCents !== undefined,
    chiffreDAffairesReelA2In: m0(input.actualTurnoverCents, 'actualTurnoverCents'),
    membreDUnGroupeIn: input.groupTurnoverCents !== undefined,
    chiffreDAffairesGroupeA3In: m0(input.groupTurnoverCents, 'groupTurnoverCents'),
    valeurAjouteeIn: money(input.addedValueCents, 'addedValueCents'),
    caseD0In: input.noAddedValueCap ?? false,
    exonerationsIn: m0(input.exemptionsCents, 'exemptionsCents'),
    reductionSupplementaireIn: m0(input.additionalReductionCents, 'additionalReductionCents'),
    acomptesCvaeIn: m0(input.cvaeInstalmentsCents, 'cvaeInstalmentsCents'),
    acomptesTaxeAdditionnelleIn: m0(input.additionalTaxInstalmentsCents, 'additionalTaxInstalmentsCents'),
    acompteContributionComplementaireIn: m0(input.complementaryContributionInstalmentCents, 'complementaryContributionInstalmentCents'),
    caseJ0In: input.exemptFromAdditionalTax ?? false,
  }
  const mod = input.millesime === 2024 ? Cvae1329def_2024 : Cvae1329def
  const r = mod.liquidation(args)
  const l = mod.lignesDeLaDeclaration(args)
  const lines = Object.fromEntries(
    (['01', '02', '03', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26'] as const)
      .map((k) => [k, euros(l[`ligne${k}` as const])]),
  ) as Record<Exclude<Lines1329Def, '04'>, number>
  return {
    available: true,
    millesime: input.millesime,
    sources,
    boxB: hundredths(r.cadreB),
    boxC: euros(r.cadreC),
    boxD: euros(r.cadreD),
    boxE: euros(r.cadreE),
    boxF: euros(r.cadreF),
    boxI1: euros(r.cadreI1),
    boxI2: euros(r.cadreI2),
    boxI3: euros(r.cadreI3),
    boxI4: euros(r.cadreI4),
    boxJ1: euros(r.cadreJ1),
    boxJ2: euros(r.cadreJ2),
    boxJ3: euros(r.cadreJ3),
    boxJ4: euros(r.cadreJ4),
    boxL1: euros(r.cadreL1),
    boxL2: euros(r.cadreL2),
    boxL3: euros(r.cadreL3),
    boxL4: euros(r.cadreL4),
    boxM: euros(r.cadreM),
    boxN: euros(r.cadreN),
    boxO: euros(r.cadreO),
    line27: euros(r.ligne27),
    line28: euros(r.ligne28),
    lines: { ...lines, '04': hundredths(l.ligne04) },
    boxK0: l.caseK0,
  }
}

// --- IS: 2039-SD, report en arrière des déficits ----------------------------

/** Lines 2 to 5 and 8 of one column (rate) of the 2039-SD, in cents. */
export interface Form2039ColumnInput {
  /** Line 2: profit of N-1 taxed at the rate of the column. */
  profitCents?: number
  /** Line 3: distributions made out of that profit. */
  distributionsCents?: number
  /** Line 4: IS paid with tax credits on investment income, share of the column. */
  investmentIncomeCreditsCents?: number
  /** Line 5: IS paid with other credits or reductions, share of the column. */
  otherCreditsCents?: number
  /** Line 8: RES credit (CGI art. 220 quater, 220 quater A), share of the column. */
  resCreditCents?: number
}

export interface Form2039Input {
  millesime: number
  /** Closing day of the exercice of the deficit (yyyy-mm-dd): the date CGI art. 220 quinquies is read at. */
  closingDate: string
  /** Column 25 % (normal rate) and column 15 % (reduced rate of art. 219, I, b). */
  normal: Form2039ColumnInput
  reduced?: Form2039ColumnInput
  /** Line 16: deficit of the exercice, as a positive amount. */
  deficitCents: number
  /** Amount the option is exercised on; defaults to the whole deficit. */
  optionCents?: number
  /** Exercice of a sale or total cessation, merger or similar operation, or liquidation judgment (art. 220 quinquies, II). */
  optionExcluded?: boolean
  /** Line 20: RES credit obtained for exercice N. */
  resCreditYearNCents?: number
}

/** Lines 6 to 13 and 14 of one column, in euros. */
export interface Form2039Column {
  line6: number
  line7: number
  line9: number
  line10: number
  /** Excluded profit: lines 3 + 7 + 10. */
  line11: number
  /** Profit the deficit may be set against: line 2 - line 11. */
  line12: number
  /** Part of the deficit carried back to this column (25 % first). */
  line13: number
  /** Claim: line 13 x the rate of the column. */
  line14: number
}

export interface Form2039 {
  normal: Form2039Column
  reduced: Form2039Column
  /** Deficit carried back (CGI art. 220 quinquies, module Cgi_220_quinquies). */
  line15: number
  line16: number
  line17: number
  /** Deficit carried forward: line 16 - line 17. */
  line18: number
  /** Claim on the State: total of lines 14. */
  line19: number
  line20: number
}

/**
 * Déclaration 2039-SD (millésime 2027): profit of N-1 the deficit may be set against, per rate (25 % and 15 %),
 * the deficit carried back as CGI art. 220 quinquies limits it, the claim and the deficit carried forward.
 * The deficit is set against the 25 % profit first. Amounts in whole euros.
 */
export function form2039(input: Form2039Input): ForMillesime<Form2039> {
  const sources = sourcesOf('rad2039', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const col = (c: Form2039ColumnInput | undefined, name: string) => ({
    benefice: m0(c?.profitCents, `${name}.profitCents`),
    distributions: m0(c?.distributionsCents, `${name}.distributionsCents`),
    revenus: m0(c?.investmentIncomeCreditsCents, `${name}.investmentIncomeCreditsCents`),
    autres: m0(c?.otherCreditsCents, `${name}.otherCreditsCents`),
    res: m0(c?.resCreditCents, `${name}.resCreditCents`),
  })
  const n = col(input.normal, 'normal')
  const red = col(input.reduced, 'reduced')
  const r = Rad2039.declaration({
    dateClotureIn: day(input.closingDate),
    beneficeNormalIn: n.benefice,
    distributionsNormalIn: n.distributions,
    creditsRevenusMobiliersNormalIn: n.revenus,
    autresCreditsNormalIn: n.autres,
    creditResNormalIn: n.res,
    beneficeReduitIn: red.benefice,
    distributionsReduitIn: red.distributions,
    creditsRevenusMobiliersReduitIn: red.revenus,
    autresCreditsReduitIn: red.autres,
    creditResReduitIn: red.res,
    deficitIn: money(input.deficitCents, 'deficitCents'),
    montantOptionIn: money(input.optionCents ?? input.deficitCents, 'optionCents'),
    optionExclueIn: input.optionExcluded ?? false,
    creditResExerciceNIn: m0(input.resCreditYearNCents, 'resCreditYearNCents'),
  })
  const column = (c: Rad2039.Colonne, l13: R.Money, l14: R.Money): Form2039Column => ({
    line6: euros(c.ligne6),
    line7: euros(c.ligne7),
    line9: euros(c.ligne9),
    line10: euros(c.ligne10),
    line11: euros(c.ligne11),
    line12: euros(c.ligne12),
    line13: euros(l13),
    line14: euros(l14),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    normal: column(r.normal, r.ligne13Normal, r.ligne14Normal),
    reduced: column(r.reduit, r.ligne13Reduit, r.ligne14Reduit),
    line15: euros(r.ligne15),
    line16: euros(r.ligne16),
    line17: euros(r.ligne17),
    line18: euros(r.ligne18),
    line19: euros(r.ligne19),
    line20: euros(r.ligne20),
  }
}

// --- CFE: 1447-C-SD, 1447-M-SD ----------------------------------------------

export interface CfeDeclaration1447Input {
  millesime: number
  /** 'C': initial declaration 1447-C-SD; 'M': amending declaration 1447-M-SD. */
  form: 'C' | 'M'
  /** Turnover or receipts of the reference period, before tax. */
  receiptsCents: number
  /** Length of the reference period in months (12 by default). */
  months?: number
  /** Weeks open in the year, for a seasonal business. */
  openWeeks?: number
  /** Omissions or inaccuracies found in the declaration. */
  omissions?: number
  /** Form C only: the cadres A1 to D3 of the 1447-C-SD; when given, `cadres1447C` is returned. */
  cadres1447C?: Cfe1447CCadresInput
  /** Form M only: the motifs and cadres A1 to D3 of the 1447-M-SD; when given, `cadres1447M` is returned. */
  cadres1447M?: Cfe1447MCadresInput
}

/** One property of cadre C of the 1447-M-SD (lines 6 to 33; the text lines 1 to 5, 19, 21, 22, 24 to 26 and 28 SIREN are not taken). */
export interface Cfe1447MProperty extends Omit<Cfe1447CProperty, 'occupation'> {
  /** 7: end of occupation, yyyy-mm-dd, for a property given up. */
  occupiedUntil?: string
  /** 17 to 25. */
  occupation: 'owner' | 'tenant' | 'subtenant' | 'domiciliation'
  /** 33: first year of the property in the base (CGI art. 1518 A bis). */
  firstYear?: number
}

export type Cfe1447MReason =
  | { kind: 'areaIncrease' | 'areaDecrease' | 'employeesChange' | 'taxElementChange' | 'bareRentalThreshold' | 'other' }
  | { kind: 'cessation'; date: string }

export interface Cfe1447MCadresInput {
  /** Motif(s) du dépôt. */
  reasons?: Cfe1447MReason[]
  /** A1 line 7. */
  craftRegistered?: boolean
  /** A2: the area used at home, m². */
  homeArea?: number
  /** B1, lines 1 to 7. */
  b1: { creationDate: string; employees: number; apprentices?: number; disabled?: number; craft?: number; turnoverCents: number; bareRentalCents?: number }
  /** B2, lines 8 to 13. */
  b2?: { principal?: boolean; seasonalWeeks?: number; partTime?: boolean; windTurbine?: boolean; gridConnection?: string; hydraulicPercent?: number }
  properties?: Cfe1447MProperty[]
  /**
   * D: the one exemption asked, its CFE and CVAE columns. creationExtension (1 to 4) and priorityDistrict (8 to 11) take the percent;
   * newCompany (5, 6) is the 2026 line, newCompany44Sexies (5a, 6a), newCompany44Quindecies (5b, 6b) and ruralRevitalisation (19, 20)
   * those of 2025.
   */
  exemption?: {
    kind: 'creationExtension' | 'priorityDistrict' | 'newCompany' | 'newCompany44Sexies' | 'newCompany44Quindecies' | 'ruralRevitalisationFrance' | 'furnished' | 'regionalAid' | 'smeInvestmentAid' | 'ruralRevitalisation'
    percent?: number
    cfe?: boolean
    cvae?: boolean
  }
}

export interface Cfe1447MCadres {
  b1EmployeesConsistent: boolean
  exemptFromMinimumContribution: boolean
  bareRentalTaxable: boolean
  /** The 100 000 € bare rental reason is ticked while line 7 is below 100 000 €. */
  bareRentalReasonInconsistent: boolean
  seasonal: boolean
  hydraulicPercentValid: boolean
  /** C is due unless A2 is ticked, or a property was given up (line 7). */
  cDue: boolean
  propertiesConsistent: boolean
  /** D: a column ticked, the percent between 0 and 100. */
  exemptionValid: boolean
}

function cfe1447MCadres(millesime: number, c: Cfe1447MCadresInput): Cfe1447MCadres {
  const unit = R.UNIT
  const mod = millesime === 2025 ? Cfe1447m_2025 : Cfe1447m
  const opt = <T>(v: T | undefined, f: (v: T) => unknown) => (v === undefined ? R.absent : R.present(f(v) as never))
  const M = mod.MotifDuDepot
  const reason = (m: Cfe1447MReason) => {
    switch (m.kind) {
      case 'cessation': return M.Cessation(day(m.date))
      case 'areaIncrease': return M.AugmentationDeLaSurface(unit)
      case 'areaDecrease': return M.DiminutionDeLaSurface(unit)
      case 'employeesChange': return M.VariationDuNombreDeSalaries(unit)
      case 'taxElementChange': return M.VariationDUnElementDImposition(unit)
      case 'bareRentalThreshold': return M.FranchissementDuSeuilDeLocationNue(unit)
      case 'other': return M.AutreMotif(unit)
    }
  }
  const O = mod.Occupation
  const occupations = { owner: O.Proprietaire, tenant: O.Locataire, subtenant: O.SousLocataire, domiciliation: O.Domiciliation }
  const F = mod.MeubleLoue
  const furnished = { tourism: F.MeubleDeTourisme, ownDwelling: F.HabitationPersonnelle, otherPremises: F.AutreLocal }
  const exemption = (e: NonNullable<Cfe1447MCadresInput['exemption']>) => {
    const X = mod.ExonerationDuCadreD as Record<string, (v: unknown) => unknown>
    const pct = () => dec2(e.percent ?? 0, 'exemption.percent')
    const names: Record<string, string> = {
      creationExtension: 'CreationEtExtension', priorityDistrict: 'QuartierPrioritaire', newCompany: 'EntreprisesNouvelles',
      newCompany44Sexies: 'EntreprisesNouvelles44Sexies', newCompany44Quindecies: 'EntreprisesNouvelles44Quindecies',
      ruralRevitalisationFrance: 'FranceRuralitesRevitalisation', furnished: 'LocationsEnMeuble', regionalAid: 'AideAFinaliteRegionale',
      smeInvestmentAid: 'AideALInvestissementDesPME', ruralRevitalisation: 'RevitalisationRurale',
    }
    const ctor = X[names[e.kind]]
    if (!ctor) throw new RangeError(`exemption ${e.kind} is not on the 1447-M-SD ${millesime}`)
    return { exoneration: ctor(e.kind === 'creationExtension' || e.kind === 'priorityDistrict' ? pct() : unit), cfe: e.cfe ?? false, cvae: e.cvae ?? false }
  }
  const b2 = c.b2 ?? {}
  const args = {
    motifsIn: (c.reasons ?? []).map(reason),
    inscriteAuRegistreDeLArtisanatIn: c.craftRegistered ?? false,
    surfaceAuDomicileIn: opt(c.homeArea, (v) => dec2(v, 'homeArea')),
    cadreB1In: {
      dateDeCreation: day(c.b1.creationDate),
      salaries: dec2(c.b1.employees, 'b1.employees'), apprentis: dec2(c.b1.apprentices ?? 0, 'b1.apprentices'),
      handicapes: dec2(c.b1.disabled ?? 0, 'b1.disabled'), affectesALArtisanat: dec2(c.b1.craft ?? 0, 'b1.craft'),
      chiffreDAffaires: money(c.b1.turnoverCents, 'b1.turnoverCents'), recettesDeLocationNue: money(c.b1.bareRentalCents ?? 0, 'b1.bareRentalCents'),
    },
    cadreB2In: {
      etablissementPrincipal: b2.principal ?? false,
      dureeSaisonniereEnSemaines: opt(b2.seasonalWeeks, (v) => whole(v, 'b2.seasonalWeeks')),
      tempsPartiel: b2.partTime ?? false, eolienne: b2.windTurbine ?? false,
      dateDeRaccordement: opt(b2.gridConnection, day), prorataHydraulique: opt(b2.hydraulicPercent, (v) => dec2(v, 'b2.hydraulicPercent')),
    },
    biensIn: (c.properties ?? []).map((p, i) => ({
      debutDOccupation: day(p.occupiedFrom), finDOccupation: opt(p.occupiedUntil, day),
      superficieTotale: dec2(p.totalArea, `properties[${i}].totalArea`),
      professionnel: dec2(p.professional ?? 0, 'professional'), industriel: dec2(p.industrial ?? 0, 'industrial'),
      commercial: dec2(p.commercial ?? 0, 'commercial'), habitation: dec2(p.dwelling ?? 0, 'dwelling'),
      magasin: dec2(p.shop ?? 0, 'shop'), entrepot: dec2(p.warehouse ?? 0, 'warehouse'), bureaux: dec2(p.offices ?? 0, 'offices'), autres: dec2(p.other ?? 0, 'other'),
      occupation: occupations[p.occupation](unit), placesDeParking: whole(p.parkingPlaces ?? 0, 'parkingPlaces'),
      surfacePrivativeScm: opt(p.scmPrivateArea, (v) => dec2(v, 'scmPrivateArea')),
      meuble: opt(p.furnished, (v) => furnished[v](unit)),
      pourcentageDeReduction: opt(p.reductionPercent, (v) => whole(v, 'reductionPercent')),
      premiereAnnee: opt(p.firstYear, (v) => whole(v, 'firstYear')),
    })),
    exonerationIn: opt(c.exemption, exemption),
  }
  const r = mod.casesDeLaDeclaration(args as never)
  return {
    b1EmployeesConsistent: r.b1SalariesCoherents, exemptFromMinimumContribution: r.exonereDeCotisationMinimum, bareRentalTaxable: r.locationNueSoumise,
    bareRentalReasonInconsistent: r.motifDeLocationNueIncoherent, seasonal: r.activiteSaisonniere, hydraulicPercentValid: r.prorataHydrauliqueValide,
    cDue: r.cadreCDu, propertiesConsistent: r.biensCoherents, exemptionValid: r.exonerationValide,
  }
}

/** A number of m², employees or percent, with at most two decimals. */
const dec2 = (n: number, name: string): R.Decimal => {
  const h = Math.round(n * 100)
  if (!Number.isFinite(n) || Math.abs(n * 100 - h) > 1e-6) throw new RangeError(`${name} must have at most two decimals, got ${n}`)
  return new R.Decimal(BigInt(h), 100n)
}

/** One property of cadre C of the 1447-C-SD (lines 6 to 27; the text lines 1 to 5 and 21 are not taken). */
export interface Cfe1447CProperty {
  /** 6: start of occupation, yyyy-mm-dd. */
  occupiedFrom: string
  /** 7: total area, m². */
  totalArea: number
  /** 8 to 11: professional, industrial, commercial, dwelling areas. */
  professional?: number
  industrial?: number
  commercial?: number
  dwelling?: number
  /** 12 to 15: use of the professional area: shop, warehouse, offices, other. */
  shop?: number
  warehouse?: number
  offices?: number
  other?: number
  /** 16 to 20. */
  occupation: 'owner' | 'tenant' | 'subtenant' | 'commercialDomiciliation' | 'freeDomiciliation'
  /** 22: parking places. */
  parkingPlaces?: number
  /** 23: private area of a SCM, SCP or SEL member, m². */
  scmPrivateArea?: number
  /** 24 to 26: furnished letting. */
  furnished?: 'tourism' | 'ownDwelling' | 'otherPremises'
  /** 27: reduction of CGI art. 1518 A bis, percent (100, 75, 50 or 25). */
  reductionPercent?: number
}

export interface Cfe1447CCadresInput {
  /** A1 line 7: registered as a craft business. */
  craftRegistered?: boolean
  /** A2: activity at home or with clients, no other premises: the area used, m². */
  homeArea?: number
  /** A3. */
  origin: 'creation' | 'start' | 'transfer' | 'acquisition' | 'contribution' | 'split' | 'merger'
  /** B1: column « entreprise créée » (lines 1 to 7) when true, else « entreprise existante » (8 to 14). */
  b1: {
    created: boolean
    /** 1 / 8, yyyy-mm-dd. */
    creationDate: string
    /** 2 / 9 employees; 3 / 10 apprentices, 4 / 11 disabled, 5 / 12 craft (of which). */
    employees: number
    apprentices?: number
    disabled?: number
    craft?: number
    /** 6 / 13 turnover; 7 / 14 bare rental receipts, cents. */
    turnoverCents: number
    bareRentalCents?: number
  }
  /** B2, lines 1 to 9 (not due when A2 is ticked). */
  b2?: {
    principal?: boolean
    employees?: number
    operatingWeeks?: number
    seasonalWeeks?: number
    microEntrepreneurFrom?: string
    partTime?: boolean
    windTurbine?: boolean
    gridConnection?: string
    hydraulicPercent?: number
  }
  /** C: one entry per property. */
  properties?: Cfe1447CProperty[]
  /** D1 to D3: the one exemption asked (lines 1, 2, 3, 4 with line 6 percent, 8, 9, 10, 11). */
  exemption?:
    | { kind: 'newCompany' | 'ruralRevitalisation' | 'establishmentCreation' | 'furnishedClassified' | 'furnishedOwnDwelling' | 'regionalAid' | 'smeInvestmentAid' }
    | { kind: 'priorityDistrict'; percent: number }
}

export interface Cfe1447CCadres {
  /** B1: apprentices, disabled and craft employees within the employees. */
  b1EmployeesConsistent: boolean
  /** B1 lines 6 / 13 and 7 / 14 over twelve months: 5 000 € and 100 000 € thresholds. */
  exemptFromMinimumContribution: boolean
  bareRentalTaxable: boolean
  /** B2 line 4: seasonal (12 to 41 weeks). */
  seasonal: boolean
  /** B2 line 9 between 0 and 100 %. */
  hydraulicPercentValid: boolean
  /** B2 is due unless A2 is ticked. */
  b2Due: boolean
  /** C: 8 + 9 + 10 + 11 = 7, 12 + 13 + 14 + 15 = 8, line 27 among 100, 75, 50, 25, for each property. */
  propertiesConsistent: boolean
  /** D2 line 6 between 0 and 100 %. */
  exemptionValid: boolean
}

function cfe1447CCadres(millesime: number, c: Cfe1447CCadresInput): Cfe1447CCadres {
  const unit = R.UNIT
  const opt = <T>(v: T | undefined, f: (v: T) => unknown) => (v === undefined ? R.absent : R.present(f(v) as never))
  const origins = {
    creation: Cfe1447c.OrigineDeLEtablissement.CreationDEtablissement, start: Cfe1447c.OrigineDeLEtablissement.DebutDActivite,
    transfer: Cfe1447c.OrigineDeLEtablissement.TransfertDActivite, acquisition: Cfe1447c.OrigineDeLEtablissement.AcquisitionDEtablissement,
    contribution: Cfe1447c.OrigineDeLEtablissement.Apport, split: Cfe1447c.OrigineDeLEtablissement.Scission, merger: Cfe1447c.OrigineDeLEtablissement.Fusion,
  }
  const occupations = {
    owner: Cfe1447c.Occupation.Proprietaire, tenant: Cfe1447c.Occupation.Locataire, subtenant: Cfe1447c.Occupation.SousLocataire,
    commercialDomiciliation: Cfe1447c.Occupation.DomiciliationCommerciale, freeDomiciliation: Cfe1447c.Occupation.DomiciliationGratuite,
  }
  const furnished = { tourism: Cfe1447c.MeubleLoue.MeubleDeTourisme, ownDwelling: Cfe1447c.MeubleLoue.HabitationPersonnelle, otherPremises: Cfe1447c.MeubleLoue.AutreLocal }
  const X = Cfe1447c.ExonerationDuCadreD
  const exemption = (e: NonNullable<Cfe1447CCadresInput['exemption']>) => {
    switch (e.kind) {
      case 'priorityDistrict': return X.QuartierPrioritaire(dec2(e.percent, 'exemption.percent'))
      case 'newCompany': return X.EntreprisesNouvelles(unit)
      case 'ruralRevitalisation': return X.FranceRuralitesRevitalisation(unit)
      case 'establishmentCreation': return X.CreationsDEtablissement(unit)
      case 'furnishedClassified': return X.MeubleClasse(unit)
      case 'furnishedOwnDwelling': return X.MeubleHabitationPersonnelle(unit)
      case 'regionalAid': return X.AideAFinaliteRegionale(unit)
      case 'smeInvestmentAid': return X.AideALInvestissementDesPME(unit)
    }
  }
  const b2 = c.b2 ?? {}
  const args: Cfe1447c.CasesDeLaDeclarationIn = {
    inscriteAuRegistreDeLArtisanatIn: c.craftRegistered ?? false,
    surfaceAuDomicileIn: opt(c.homeArea, (v) => dec2(v, 'homeArea')),
    origineIn: origins[c.origin](unit),
    cadreB1In: {
      entrepriseCreee: c.b1.created, dateDeCreation: day(c.b1.creationDate),
      salaries: dec2(c.b1.employees, 'b1.employees'), apprentis: dec2(c.b1.apprentices ?? 0, 'b1.apprentices'),
      handicapes: dec2(c.b1.disabled ?? 0, 'b1.disabled'), affectesALArtisanat: dec2(c.b1.craft ?? 0, 'b1.craft'),
      chiffreDAffaires: money(c.b1.turnoverCents, 'b1.turnoverCents'), recettesDeLocationNue: money(c.b1.bareRentalCents ?? 0, 'b1.bareRentalCents'),
    },
    cadreB2In: {
      etablissementPrincipal: b2.principal ?? false, salaries: dec2(b2.employees ?? 0, 'b2.employees'),
      dureeDExploitationEnSemaines: whole(b2.operatingWeeks ?? 0, 'b2.operatingWeeks'),
      dureeSaisonniereEnSemaines: opt(b2.seasonalWeeks, (v) => whole(v, 'b2.seasonalWeeks')),
      entreeMicroEntrepreneur: opt(b2.microEntrepreneurFrom, day), tempsPartiel: b2.partTime ?? false, eolienne: b2.windTurbine ?? false,
      dateDeRaccordement: opt(b2.gridConnection, day), prorataHydraulique: opt(b2.hydraulicPercent, (v) => dec2(v, 'b2.hydraulicPercent')),
    },
    biensIn: (c.properties ?? []).map((p, i) => ({
      debutDOccupation: day(p.occupiedFrom), superficieTotale: dec2(p.totalArea, `properties[${i}].totalArea`),
      professionnel: dec2(p.professional ?? 0, 'professional'), industriel: dec2(p.industrial ?? 0, 'industrial'),
      commercial: dec2(p.commercial ?? 0, 'commercial'), habitation: dec2(p.dwelling ?? 0, 'dwelling'),
      magasin: dec2(p.shop ?? 0, 'shop'), entrepot: dec2(p.warehouse ?? 0, 'warehouse'), bureaux: dec2(p.offices ?? 0, 'offices'), autres: dec2(p.other ?? 0, 'other'),
      occupation: occupations[p.occupation](unit), placesDeParking: whole(p.parkingPlaces ?? 0, 'parkingPlaces'),
      surfacePrivativeScm: opt(p.scmPrivateArea, (v) => dec2(v, 'scmPrivateArea')),
      meuble: opt(p.furnished, (v) => furnished[v](unit)),
      pourcentageDeReduction: opt(p.reductionPercent, (v) => whole(v, 'reductionPercent')),
    })),
    exonerationIn: opt(c.exemption, exemption),
  }
  const r = (millesime === 2025 ? Cfe1447c_2025 : Cfe1447c).casesDeLaDeclaration(args)
  return {
    b1EmployeesConsistent: r.b1SalariesCoherents, exemptFromMinimumContribution: r.exonereDeCotisationMinimum, bareRentalTaxable: r.locationNueSoumise,
    seasonal: r.activiteSaisonniere, hydraulicPercentValid: r.prorataHydrauliqueValide, b2Due: r.cadreB2Du,
    propertiesConsistent: r.biensCoherents, exemptionValid: r.exonerationValide,
  }
}

export interface CfeDeclaration1447 {
  /** Receipts brought to twelve months. */
  receiptsOverTwelveMonths: number
  /** At most 5 000 €: no minimum contribution. */
  exemptFromMinimumContribution: boolean
  /** Bare rental: within the CFE from 100 000 € of receipts. */
  bareRentalTaxable: boolean
  /** Open twelve to forty-one weeks (CGI art. 1478, V); null when openWeeks is not given. */
  seasonal: boolean | null
  /** 15 € per omission, at least 60 €, at most 10 000 € (CGI art. 1729 B, 2). */
  omissionsFine: number
  /** Form C, when `cadres1447C` is given. */
  cadres1447C?: Cfe1447CCadres
  /** Form M, when `cadres1447M` is given. */
  cadres1447M?: Cfe1447MCadres
}

/** 1447-C-SD and 1447-M-SD: the declarations compute no tax; receipts over twelve months, the 5 000 € and 100 000 € thresholds, the seasonal test and the fine they print. */
export function cfeDeclaration1447(input: CfeDeclaration1447Input): ForMillesime<CfeDeclaration1447> {
  if (input.form !== 'C' && input.form !== 'M') throw new RangeError(`form must be C or M, got ${String(input.form)}`)
  const sources = sourcesOf(input.form === 'C' ? 'cfe1447c' : 'cfe1447m', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const mod = input.form === 'C' ? (input.millesime === 2025 ? Cfe1447c_2025 : Cfe1447c) : input.millesime === 2025 ? Cfe1447m_2025 : Cfe1447m
  const r = mod.recettesDeReference({
    recettesIn: money(input.receiptsCents, 'receiptsCents'),
    dureeEnMoisIn: whole(input.months ?? 12, 'months'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    receiptsOverTwelveMonths: euros(r.recettesAjusteesADouzeMois),
    exemptFromMinimumContribution: r.exonereDeCotisationMinimum,
    bareRentalTaxable: r.locationNueSoumise,
    seasonal: input.openWeeks === undefined ? null : mod.activiteSaisonniere({ semainesDOuvertureIn: whole(input.openWeeks, 'openWeeks') }).saisonniere,
    omissionsFine: euros(mod.amendeOmissions({ omissionsOuInexactitudesIn: whole(input.omissions ?? 0, 'omissions') }).amende),
    ...(input.form === 'C' && input.cadres1447C ? { cadres1447C: cfe1447CCadres(input.millesime, input.cadres1447C) } : {}),
    ...(input.form === 'M' && input.cadres1447M ? { cadres1447M: cfe1447MCadres(input.millesime, input.cadres1447M) } : {}),
  }
}

/**
 * Employees of the establishment over the calendar year for the 1447-C-SD
 * (cadre B1, note 2; cadre B2, note 6): those employed full time all year
 * count one each; the others (part time, seasonal, hired or leaving during
 * the year, intermittent) count the months, days or hours they worked
 * divided by the average annual working time in the company, in the same
 * unit (0 when that average is not positive). Not rounded: the box takes
 * decimals (pass the result, at two decimals, as `employees`).
 */
export function cfe1447EmployeeCount(input: { millesime: number; fullYearFullTime: number; otherWork: number; averageAnnualDuration: number }): ForMillesime<{ employees: number }> {
  const sources = sourcesOf('cfe1447c', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const mod = input.millesime === 2025 ? Cfe1447c_2025 : Cfe1447c
  const r = mod.salariesDeLAnnee({
    salariesATempsPleinTouteLAnneeIn: whole(input.fullYearFullTime, 'fullYearFullTime'),
    travailDesAutresSalariesIn: decimal(input.otherWork, 'otherWork'),
    dureeMoyenneAnnuelleDeTravailIn: decimal(input.averageAnnualDuration, 'averageAnnualDuration'),
  })
  return { available: true, millesime: input.millesime, sources, employees: decimalOf(r.salaries) }
}

// --- 2502-SD ------------------------------------------------------------------

export interface PayrollTax2502Input {
  /** The year of the wages (2025 or 2026). */
  millesime: number
  /** Lines 01 to 05: bases A, A1, A2 (mainland), B and C (overseas). */
  baseACents?: number
  baseA1Cents?: number
  baseA2Cents?: number
  baseBCents?: number
  baseCCents?: number
  /** Line 12, H, in percent (100 by default). */
  taxablePercent?: number
  /** Employer of article 1679 A of the CGI (associations and the like): allowance of line 16. */
  article1679AEmployer?: boolean
  /** Line 18: instalments paid or surplus carried over. */
  instalmentsPaidCents?: number
  /** Lines 26 and 27, when a first 2502 was filed for the period. */
  balanceAlreadyPaidCents?: number
  refundAlreadyRequestedCents?: number
  /** Lines 22, 22 bis and 23: how the surplus of line 21 is used; when given, `surplus` is returned. */
  surplus?: { refundCents?: number; imputationCents?: number; carryForwardCents?: number }
}

export interface PayrollTax2502 {
  /** Bases of lines A, A1, A2 (mainland), B and C (overseas), rounded to the euro as the form takes them. */
  lineA: number
  lineA1: number
  lineA2: number
  lineB: number
  lineC: number
  lineD0: number
  lineD1: number
  lineD2: number
  lineE: number
  lineF: number
  lineG: number
  /** Line 13. */
  lineI: number
  /** Lines 14, 15 and 16: franchise, décote, allowance. */
  lineJ: number
  lineK: number
  lineL: number
  /** Line 17: net tax. */
  lineM: number
  /** Line 18. */
  lineN: number
  /** Line 20: balance to pay; line 21: surplus. */
  lineP: number
  lineQ: number
  /** Payments of the next year, from line 17: under 4 000 €, 4 000 € to 10 000 €, above. */
  nextYearPeriodicity: 'annual' | 'quarterly' | 'monthly'
  /** Lines 22 (refund), 22 bis (imputation on a future due date) and 23 (carried to the 2501 of next year), whole euros; fullyAllocated: 22 and 22 bis not both, and with 23 they make line 21. */
  surplus?: { line22: number; line22bis: number; line23: number; fullyAllocated: boolean }
}

const PERIODICITY = { Annuelle: 'annual', Trimestrielle: 'quarterly', Mensuelle: 'monthly' } as const

/** 2502-SD: the bases A to C rounded to the euro, the tax of each base at the printed rates, franchise (1 200 €), décote (2 040 €), allowance (24 256 € in 2026, 24 041 € in 2025), net tax, balance or surplus. */
export function payrollTax2502(input: PayrollTax2502Input): ForMillesime<PayrollTax2502> {
  const sources = sourcesOf('ts2502', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? Ts2502_2025 : Ts2502).liquidation({
    baseAIn: m0(input.baseACents, 'baseACents'),
    baseA1In: m0(input.baseA1Cents, 'baseA1Cents'),
    baseA2In: m0(input.baseA2Cents, 'baseA2Cents'),
    baseBIn: m0(input.baseBCents, 'baseBCents'),
    baseCIn: m0(input.baseCCents, 'baseCCents'),
    pourcentageDImpositionIn: decimal(input.taxablePercent ?? 100, 'taxablePercent'),
    employeurArticle1679AIn: input.article1679AEmployer ?? false,
    acomptesVersesIn: m0(input.instalmentsPaidCents, 'instalmentsPaidCents'),
    soldeDejaVerseIn: m0(input.balanceAlreadyPaidCents, 'balanceAlreadyPaidCents'),
    remboursementDejaDemandeIn: m0(input.refundAlreadyRequestedCents, 'refundAlreadyRequestedCents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    lineA: euros(r.ligneA),
    lineA1: euros(r.ligneA1),
    lineA2: euros(r.ligneA2),
    lineB: euros(r.ligneB),
    lineC: euros(r.ligneC),
    lineD0: euros(r.ligneD0),
    lineD1: euros(r.ligneD1),
    lineD2: euros(r.ligneD2),
    lineE: euros(r.ligneE),
    lineF: euros(r.ligneF),
    lineG: euros(r.ligneG),
    lineI: euros(r.ligneI),
    lineJ: euros(r.ligneJ),
    lineK: euros(r.ligneK),
    lineL: euros(r.ligneL),
    lineM: euros(r.ligneM),
    lineN: euros(r.ligneN),
    lineP: euros(r.ligneP),
    lineQ: euros(r.ligneQ),
    nextYearPeriodicity: PERIODICITY[r.periodiciteDeLAnneeSuivante.tag],
    ...(input.surplus ? { surplus: surplus2502(input.millesime, r.ligneQ, input.surplus) } : {}),
  }
}

function surplus2502(millesime: number, lineQ: R.Money, s: NonNullable<PayrollTax2502Input['surplus']>): NonNullable<PayrollTax2502['surplus']> {
  const e = (millesime === 2025 ? Ts2502_2025 : Ts2502).excedentDeVersement({
    ligneQIn: lineQ, remboursementIn: m0(s.refundCents, 'surplus.refundCents'),
    imputationIn: m0(s.imputationCents, 'surplus.imputationCents'), reportIn: m0(s.carryForwardCents, 'surplus.carryForwardCents'),
  })
  return { line22: euros(e.ligne22), line22bis: euros(e.ligne22Bis), line23: euros(e.ligne23), fullyAllocated: e.excedentReparti }
}

// --- Box letters of the CVAE forms (1329-AC, 1329-DEF) -----------------------

/** A box of a CVAE form: its letter, the numbered line it sits on (null when unnumbered), its wording on the form and what it holds. */
export interface CvaeFormBox {
  box: string
  line: string | null
  /** The wording printed on the line, or the heading above an unworded line; quoted from the form. */
  label: string
  kind: 'amount' | 'rate' | 'checkbox' | 'reserved'
}

type BoxRow = [box: string, line: string | null, label: string, kind?: CvaeFormBox['kind']]
const boxes = (rows: BoxRow[]): CvaeFormBox[] => rows.map(([box, line, label, kind]) => ({ box, line, label, kind: kind ?? 'amount' }))

const CA_ROWS: BoxRow[] = [
  ['A1', '01', 'Montant du CA de la période de référence'],
  ['A2', '02', 'Montant du CA réel si la période de référence est différente de 12 mois'],
  ['A3', '03', 'Montant du CA de référence du groupe'],
  ['B', '04', 'Taux exprimé en pourcentage et arrondi au centième le plus proche', 'rate'],
  ['C', '05', 'VALEUR AJOUTÉE PRODUITE'],
  ['D0', null, 'Pour certaines entreprises notamment à caractère financier (Cf. notice), cochez la case ci-contre et ne remplissez pas la case D.', 'checkbox'],
  ['D', '06', 'LIMITATION DE LA VALEUR AJOUTÉE'],
  ['E', '07', 'MONTANT DE LA CVAE BRUTE'],
]

const DEF_ROWS = (chamberRate: string, contribution: boolean): BoxRow[] => [
  ...CA_ROWS,
  ['F', '08', 'Cotisation avant réduction'],
  ['G', '09', 'Exonérations'],
  ['H', '10', 'Réduction supplémentaire'],
  ['I1', '11', 'CVAE due (F - G – H) (Cf. notice)'],
  ['I2', '12', 'Acomptes de CVAE versés'],
  ['I3', '13', 'Solde de CVAE à payer (I1 - I2)'],
  ['I4', '14', 'Excédent de CVAE constaté (I2 - I1)'],
  ['J0', null, 'Si vous êtes exonéré du paiement de la taxe additionnelle (Cf. notice), cochez la case ci-contre :', 'checkbox'],
  ['J1', '15', `Taxe additionnelle due (I1 x ${chamberRate} %)`],
  ['J2', '16', 'Acomptes de taxe additionnelle versés'],
  ['J3', '17', 'Solde de taxe additionnelle à payer (J1 - J2 )'],
  ['J4', '18', 'Excédent de taxe additionnelle constaté (J2 - J1)'],
  ['K0', null, 'CADRE RÉSERVÉ', 'reserved'],
  ['K', '19', 'CADRE RÉSERVÉ', 'reserved'],
  ...(contribution
    ? [
        ['L1', '20', 'Contribution complémentaire due (I1 x 47,4 %)'],
        ['L2', '21', 'Acompte de contribution complémentaire versé'],
        ['L3', '22', 'Solde de contribution complémentaire à payer (L1 – L2)'],
        ['L4', '23', 'Excédent de contribution complémentaire constaté (L2 - L1)'],
        ['M', '24', 'Total des acomptes versés (I2 + J2 + L2)'],
        ['N', '25', 'TOTAL À PAYER (I3 + J3 + L3)'],
        ['O', '26', 'TOTAL DES EXCÉDENTS (I4 + J4 + L4)'],
      ] as BoxRow[]
    : [
        ['L1', '20', 'FRAIS DE GESTION', 'reserved'],
        ['L2', '21', 'FRAIS DE GESTION', 'reserved'],
        ['L3', '22', 'FRAIS DE GESTION', 'reserved'],
        ['L4', '23', 'FRAIS DE GESTION', 'reserved'],
        ['M', '24', 'Total des acomptes versés (I2 + J2)'],
        ['N', '25', 'TOTAL À PAYER (I3 + J3)'],
        ['O', '26', 'TOTAL DES EXCÉDENTS (I4 + J4)'],
      ] as BoxRow[]),
  ['Y', '27', 'CVAE DUE (Ligne 25 - ligne 26)'],
  ['Z', '28', 'EXCÉDENT DE VERSEMENT (Ligne 26 - ligne 25)'],
]

const AC_ROWS = (chamberRate: string, contribution: boolean): BoxRow[] => [
  ['JUIN', null, 'PÉRIODE DE L\'ACOMPTE : JUIN', 'checkbox'],
  ['SEPTEMBRE', null, 'PÉRIODE DE L\'ACOMPTE : SEPTEMBRE', 'checkbox'],
  ['Z', '19', 'MONTANT TOTAL À PAYER (*) Report de la ligne 18, page 3'],
  ...CA_ROWS.map((r): BoxRow => (r[0] === 'D0' ? ['D0', null, 'Pour certaines entreprises à caractère financier (Cf. notice), cochez la case ci-contre et ne remplissez pas la case D', 'checkbox'] : r)),
  ['F', '08', 'Acompte avant réduction'],
  ['G', '09', 'Exonérations'],
  ['H', '10', 'Réduction supplémentaire'],
  ['I', '11', 'Acompte dû (F - G - H )'],
  ['J', '12', 'Augmentation'],
  ['K', '13', 'Diminution'],
  ['L', '14', 'Acompte à verser (I + J - K)'],
  ['M0', null, 'Si vous êtes exonéré du paiement de la taxe additionnelle (Cf. notice), cochez la case ci-contre :', 'checkbox'],
  ['M', '15', `Taxe additionnelle (L x ${chamberRate} %)`],
  ['N0', null, 'CADRE RÉSERVÉ', 'reserved'],
  ['N', '16', 'CADRE RÉSERVÉ', 'reserved'],
  contribution ? ['O', '17', 'Acompte de contribution complémentaire (L x 2 x 47,4 %)'] : ['O', '17', 'CADRE RÉSERVÉ', 'reserved'],
  ['P', '18', contribution ? 'TOTAL À PAYER (L + M + O)' : 'TOTAL À PAYER (L + M)'],
]

/**
 * The boxes of the 1329-DEF (millésime: the year of the CVAE, 2024 or 2025) by letter: the numbered line, the wording quoted
 * from the form, and whether the box holds an amount, the rate (B), a checkbox (D0, J0) or is reserved to the
 * administration (K0, K; L1 to L4 in 2024). G and H are the declarant's: the optional exemptions kept from before 2024
 * (CGI art. 1586 nonies) and any other reduction.
 */
export function cvae1329DefBoxes(input: { millesime: number }): ForMillesime<{ boxes: CvaeFormBox[] }> {
  const sources = sourcesOf('cvae1329def', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  return { available: true, millesime: input.millesime, sources, boxes: boxes(input.millesime === 2024 ? DEF_ROWS('9,23', false) : DEF_ROWS('13,84', true)) }
}

/**
 * The boxes of the 1329-AC relevé d'acompte (millésime 2025 or 2026) by letter: the period boxes, line 19 (Z), the lines
 * 01 to 18 (A1 to P) with the adjustment of the first instalment (J increase, K decrease), the checkboxes D0 and M0 and the
 * reserved boxes N0 and N (and O in 2026).
 */
export function cvae1329AcBoxes(input: { millesime: number }): ForMillesime<{ boxes: CvaeFormBox[] }> {
  const sources = sourcesOf('cvae1329ac', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  return { available: true, millesime: input.millesime, sources, boxes: boxes(input.millesime === 2025 ? AC_ROWS('13,84', true) : AC_ROWS('9,23', false)) }
}

// --- Box codes and lines of the VAT returns ---------------------------------

/** Every constructor of a line enumeration, with the code the form prints next to it (without leading zeros: 0979 is 979), keyed by the line as printed ('A1', '08', '9B'). */
function codesOf<E extends { tag: string }>(lines: Record<string, (v: null) => E>, codeOf: (line: E) => bigint): Record<string, number> {
  return Object.fromEntries(Object.values(lines).map((ctor) => {
    const line = ctor(null)
    return [line.tag.replace(/^Ligne/, ''), Number(codeOf(line))]
  }))
}

const lineName = (tag: string) => tag.replace(/^Ligne/, '')

/** A rate in percent (20, 5.5, 2.1) as the decimal the forms print. */
const percent = (x: number, name: string): R.Decimal => decimal(x, name)

/**
 * The box codes of the CA3 (3310-CA3-SD), cadres A and B, by line: the
 * code of each line the form numbers (A1 0979 ... F9 0061; 08 0207 ... 32
 * 9992), as the EDI-TVA and EFI channels take them. Codes without leading
 * zeros.
 */
export function ca3BoxCodes(millesime: number): ForMillesime<{ codes: Record<string, number> } & VatReturnLines> {
  const sources = sourcesOf('ca3', millesime)
  if (!sources) return { available: false, millesime }
  const a = millesime === 2025 ? Ca3A_2025 : Ca3A
  const b = millesime === 2025 ? Ca3B_2025 : Ca3B
  const w = b.ouSeDeclarent({})
  return {
    available: true,
    millesime,
    sources,
    codes: {
      ...codesOf(a.LigneDuCadreA, (l) => a.codeDeCase({ ligneIn: l }).code),
      ...codesOf(b.LigneDuCadreB, (l) => b.codeDeCase({ ligneIn: l }).code),
    },
    refund: {
      line: lineName(w.ligneDuRemboursement.tag),
      form: w.formulaireDeLaDemande.tag === 'Formulaire3519' ? '3519' : null,
      cadre: null,
      creditLine: lineName(w.ligneDuCredit.tag),
      statementLine: lineName(w.ligneDuCredit.tag),
      carriedLine: lineName(w.ligneDuCreditReporte.tag),
      nextReturnLine: lineName(w.ligneDuReportSuivant.tag),
      unit: 'euro',
    },
    excise: {
      creditTotalLine: lineName(w.totalDuCreditDAccise.tag),
      imputedLine: lineName(w.ligneDuCreditDAcciseImpute.tag),
      remainderTotalLine: lineName(w.totalDuReliquatDAccise.tag),
      dueTotalLine: lineName(w.totalDeLAcciseDue.tag),
      dueLine: lineName(w.ligneDeLAcciseDue.tag),
    },
    assimilatedTaxes: { line: lineName(w.ligneDesTaxesAssimilees.tag), annex: w.annexeDesTaxesAssimilees.tag === 'Annexe3310A' ? '3310 A' : null },
    instalmentBaseLine: null,
    payment: {
      dueLine: lineName(w.ligneDeLaTvaDue.tag),
      netDueLine: lineName(w.ligneDeLaTvaNetteDue.tag),
      totalLine: lineName(w.ligneDuTotalAPayer.tag),
      groupCreditTransferLine: lineName(w.ligneDuCreditTransfereAuGroupe.tag),
      groupPaidLine: lineName(w.ligneAcquitteeParLaTeteDeGroupe.tag),
    },
    labels: millesime === 2025 ? CA3_LABELS_2025 : CA3_LABELS_2026,
  }
}

/**
 * Where a VAT return (CA3 or CA12) puts the refund request and its
 * neighbours, per millésime, as the Catala of the form says
 * (`OùSeDéclarent`): lines as printed ('26', 'X4').
 */
export interface VatReturnLines {
  refund: {
    /** The line of the refund requested: CA3 26, CA12 50. */
    line: string
    /** The form the request is made on: 3519 for the CA3; null on the CA12, which holds it. */
    form: '3519' | null
    /** The cadre of the return that holds the request: VII on the CA12; null on the CA3. */
    cadre: 'VII' | null
    /** The credit the request may not exceed: CA3 25, CA12 49 (report of line 35). */
    creditLine: string
    /** The line of the statement the credit comes from: CA3 25, CA12 35. */
    statementLine: string
    /** The credit carried forward: CA3 27, CA12 51. */
    carriedLine: string
    /** Where the credit carried goes on the next return: CA3 22, CA12 24. */
    nextReturnLine: string
    /** The unit of the amounts: the euro (each amount rounded to the nearest euro, arrondis fiscaux of the notice). */
    unit: 'euro'
  }
  /** Energy excise totals the declarant reports (X4, Y4, Z4) and where they go (X5, Z5). */
  excise: { creditTotalLine: string; imputedLine: string; remainderTotalLine: string; dueTotalLine: string; dueLine: string }
  /** The line of the assimilated taxes (CA3 29, CA12 55) and the annex that computes them on the CA3 (3310 A). */
  assimilatedTaxes: { line: string; annex: '3310 A' | null }
  /** CA12: the line of the base of the next year's instalments (57); null on the CA3. */
  instalmentBaseLine: string | null
  /**
   * The lines of the payment. dueLine: the VAT due before the energy excise
   * credit (CA3 TD, 16 – 23; CA12 33, solde dû of cadre III, after the
   * instalments); netDueLine: the VAT due after it (CA3 28, TD – X5; CA12
   * 54, 33 – X5); totalLine: the total to pay with the assimilated taxes
   * and the excise (CA3 32; CA12 56). groupCreditTransferLine and
   * groupPaidLine: on the CA3 of a member of a VAT group (CGI art. 1693
   * ter), the credit transferred to the head of the group (AA) and the total
   * it pays (AB); null on the CA12, which has no such line.
   */
  payment: { dueLine: string; netDueLine: string; totalLine: string; groupCreditTransferLine: string | null; groupPaidLine: string | null }
  /** The label printed next to each line of the statement and of the refund, by line, as the form prints it. */
  labels: Readonly<Record<string, string>>
}

const CA3_LABELS_COMMON: Record<string, string> = {
  '16': 'Total de la TVA brute due (lignes 08 à 5B)',
  '22': 'Report du crédit apparaissant ligne 27 de la précédente déclaration',
  '23': 'Total TVA déductible (ligne 19 à 2C)',
  '25': 'Crédit de TVA (ligne 23 – ligne 16)',
  TD: 'TVA due (ligne 16 – ligne 23)',
  '26': 'Remboursement de crédit de TVA demandé sur formulaire n°3519',
  AA: 'Crédit de TVA transféré à la société tête de groupe sur la déclaration récapitulative 3310 CA3G',
  '27': 'Crédit de TVA à reporter (ligne 25 – ligne 26) (Cette somme est à reporter ligne 22 de la prochaine déclaration)',
  X5: 'Crédit d’accise sur les énergies des consommateurs imputé sur la TVA (report de la ligne X4)',
  '28': 'TVA nette due (ligne TD – ligne X5)',
  '29': 'Taxes assimilées calculées sur l’annexe n° 3310 A',
  Y5: 'Remboursement de reliquat d’accise sur les énergies demandé par les consommateurs (report de la ligne Y4)',
  Z5: 'Total de l’accise sur les énergies dû par les consommateurs (report de la ligne Z4)',
  Y6: 'Remboursement de reliquat d’accise sur les énergies demandé par les consommateurs, transféré à la société tête de groupe sur la déclaration récapitulative 3310-CA3G (report de la ligne Y4)',
  AB: 'Total à payer acquitté par la société tête de groupe sur la déclaration récapitulative 3310-CA3G (lignes 28 + 29 + Z5)',
  '32': 'Total à payer (lignes 28 + 29 + Z5 – AB)',
}

/** Labels of cadre B of the 3310-CA3-SD 2025 (cerfa n° 10963*30), as printed. */
const CA3_LABELS_2025: Readonly<Record<string, string>> = {
  ...CA3_LABELS_COMMON,
  X4: 'TOTAL (X1 + X2 + X3 + M1 + M2 + M3 + XA) à reporter ligne X5',
  Y4: 'TOTAL (Y1 + Y2 + Y3 + M4 + M5 + M6 + YA) à reporter ligne Y5 ou Y6',
  Z4: 'TOTAL (Z1 + Z2 + Z3 + M7 + M8 + M9 + ZB) à reporter ligne Z5',
}

/** Labels of cadre B of the 3310-CA3-SD 2026 (cerfa n° 10963*31), as printed. */
const CA3_LABELS_2026: Readonly<Record<string, string>> = {
  ...CA3_LABELS_COMMON,
  X4: 'TOTAL (X1 + X2 + X3 + XA + M1 + M2 + M3) à reporter ligne X5',
  Y4: 'TOTAL (Y1 + Y2 + Y3 + YA + M4 + M5 + M6) à reporter ligne Y5 ou Y6',
  Z4: 'TOTAL (Z1 + Z2 + Z3 + ZB + M7 + M8 + M9) à reporter ligne Z5',
}

/** Labels of cadres III, VI and VII of the 3517-S-SD (2025 and 2026 print the same), as printed. */
const CA12_LABELS: Readonly<Record<string, string>> = {
  '28': 'TVA due : ( Ligne 19 – ligne 26 )',
  '29': 'CRÉDIT : ( Ligne 26 – ligne 19 )',
  '30': 'Acomptes payés et / ou restant dus (Tot. 1 + Tot. 2)',
  '33': 'SOLDE DÛ si ligne 28 – (lignes 29 + 30) ≥ 0',
  '34': 'EXCÉDENT DE VERSEMENT : si ligne 30 – ligne 28 ≥ 0',
  '35': 'SOLDE EXCÉDENTAIRE : (lignes 29 + 34)',
  '49': 'Solde excédentaire (report de la ligne 35)',
  '50': 'Remboursement de crédit de TVA demandé au cadre VII',
  '51': 'Crédit à reporter (cette somme est à reporter ligne 24 de la prochaine déclaration CA 12 / CA 12 E)',
  '52': 'Crédit imputé sur les prochains acomptes',
  X5: 'Crédit d’accise sur les énergies des consommateurs imputé sur la TVA (report de la ligne X4)',
  Y5: 'Remboursement de reliquat d’accise sur les énergies demandé par les consommateurs (report de la ligne Y4)',
  '54': 'TVA nette due (ligne 33 – ligne X5)',
  '55': 'Taxes assimilées (total lignes 36 à 94)',
  Z5: 'Total de l’accise sur les énergies dû par les consommateurs (report de la ligne Z4)',
  '56': 'TOTAL À PAYER (lignes 54 + 55 + Z5)',
  '57': 'TVA [ligne 16 – (lignes 11 + 12 + 22)]',
  a: 'Crédit remboursable dégagé à la clôture de l’année ou de l’exercice (≥ 150 €, ou, < à 150 € uniquement en cas de cession, décès, entrée dans un groupe TVA) (ligne 29)',
  b: 'Excédent de versement dégagé (ligne 34)',
  c: 'Maximum remboursable (a + b)',
  d: 'Remboursement demandé',
  e: 'Crédit reportable (c – d)',
}

export type Ca3Place = 'mainland' | 'corsica' | 'overseas' | 'import' | 'petroleum'

const CA3_PLACES = (m: typeof Ca3B | typeof Ca3B_2025): Record<Ca3Place, Ca3B.Lieu> => ({
  mainland: m.Lieu.FranceContinentale(null),
  corsica: m.Lieu.Corse(null),
  overseas: m.Lieu.Dom(null),
  import: m.Lieu.Importation(null),
  petroleum: m.Lieu.ProduitsPetroliers(null),
})

/**
 * The gross VAT line of cadre B of the CA3 for a rate and a place: 08 (20 %),
 * 09 (5,5 %), 9B (10 %), T6 (2,1 %) in mainland France; TC, T3, T4, T5 in
 * Corsica; 10, 11, T1, T2 overseas; I1 to I6 for imports; P1, P2 for
 * petroleum products. null when no line names the rate (line 13, « Anciens
 * taux », is left to the declarant).
 */
export function ca3RateLine(input: { millesime: number; place: Ca3Place; ratePercent: number }): ForMillesime<{ line: string | null }> {
  const sources = sourcesOf('ca3', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Ca3B_2025 : Ca3B
  const r = m.ligneDuTaux({ lieuIn: CA3_PLACES(m)[input.place], tauxIn: percent(input.ratePercent, 'ratePercent') })
  return { available: true, millesime: input.millesime, sources, line: r.ligne.tag === 'Present' ? lineName(r.ligne.value.tag) : null }
}

/** A VAT regularisation, as the notices of the CA3 and the CA12 sort them. */
export type VatRegularisation = 'deductedVatToRepay' | 'additionalDeduction' | 'collectedVatToRecover' | 'flatRateCoefficient'

/**
 * Where a regularisation goes on the CA3: 15 (VAT deducted before, to repay),
 * 21 (additional deduction; VAT collected wrongly or on unpaid sales, shown
 * under « dont régularisation sur de la TVA collectée »), or the frame of line
 * 22A for the flat-rate coefficient, which has no amount box.
 */
export function ca3RegularisationLine(input: { millesime: number; regularisation: VatRegularisation }): ForMillesime<{ line: string | null; frame22A: boolean; collectedVat: boolean }> {
  const sources = sourcesOf('ca3', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Ca3B_2025 : Ca3B
  const kinds: Record<VatRegularisation, Ca3B.Regularisation> = {
    deductedVatToRepay: m.Regularisation.ReversementDeTaxeDeduite(null),
    additionalDeduction: m.Regularisation.ComplementDeDeduction(null),
    collectedVatToRecover: m.Regularisation.TaxeCollecteeARecuperer(null),
    flatRateCoefficient: m.Regularisation.CoefficientDeTaxationForfaitaire(null),
  }
  const r = m.ligneDeRegularisation({ regularisationIn: kinds[input.regularisation] })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    line: r.ligne.tag === 'Present' ? lineName(r.ligne.value.tag) : null,
    frame22A: r.cadre22a,
    collectedVat: r.dontTvaCollectee,
  }
}

/**
 * The box codes of the CA12 / CA12E (3517-S-SD), cadres I, II, III and VI,
 * by line, without leading zeros. The extraction of the millésime 2025 form
 * holds no code for cadre III: those are left out for 2025.
 */
export function ca12BoxCodes(millesime: number): ForMillesime<{ codes: Record<string, number> } & VatReturnLines> {
  const sources = sourcesOf('ca12', millesime)
  if (!sources) return { available: false, millesime }
  const i = millesime === 2025 ? Ca12I_2025 : Ca12I
  const ii = millesime === 2025 ? Ca12II_2025 : Ca12II
  const vi = millesime === 2025 ? Ca12VI_2025 : Ca12VI
  const w = vi.ouSeDeclarent({})
  const l = (line: { tag: string }) => line.tag.replace(/^L/, '')
  return {
    refund: {
      line: l(w.ligneDuRemboursement),
      form: null,
      cadre: w.cadreDeLaDemande.tag === 'CadreVII' ? 'VII' : null,
      creditLine: l(w.ligneDuSoldeExcedentaire),
      statementLine: l(w.ligneDuDecompte),
      carriedLine: l(w.ligneDuCreditReporte),
      nextReturnLine: l(w.ligneDuReportSuivant),
      unit: 'euro',
    },
    excise: {
      creditTotalLine: l(w.totalDuCreditDAccise),
      imputedLine: l(w.ligneDuCreditDAcciseImpute),
      remainderTotalLine: l(w.totalDuReliquatDAccise),
      dueTotalLine: l(w.totalDeLAcciseDue),
      dueLine: l(w.ligneDeLAcciseDue),
    },
    assimilatedTaxes: { line: l(w.ligneDesTaxesAssimilees), annex: null },
    instalmentBaseLine: l(w.ligneDeLaBaseDesAcomptes),
    payment: {
      dueLine: l(w.ligneDeLaTvaDue),
      netDueLine: l(w.ligneDeLaTvaNetteDue),
      totalLine: l(w.ligneDuTotalAPayer),
      groupCreditTransferLine: null,
      groupPaidLine: null,
    },
    labels: CA12_LABELS,
    available: true,
    millesime,
    sources,
    codes: {
      ...codesOf(i.LigneDuCadreI, (l) => i.codeDeCase({ ligneIn: l }).code),
      ...codesOf(ii.LigneDuCadreII, (l) => ii.codeDeCase({ ligneIn: l }).code),
      ...(millesime === 2025
        ? codesOf(Ca12IV_2025.LigneDuResultatNet, (l) => Ca12IV_2025.codeDuResultatNet({ ligneIn: l }).code)
        : codesOf(Ca12III.LigneDuCadreIII, (l) => Ca12III.codeDeCase({ ligneIn: l }).code)),
      ...codesOf(vi.LigneDuCadreVI, (l) => vi.codeDeCase({ ligneIn: l }).code),
    },
  }
}

export type Ca12Place = 'metropolitan' | 'overseas' | 'petroleum'

/** The gross VAT line of cadre I of the CA12 for a rate (5A to 13, per the notice of line 09); null when no line names it. */
export function ca12RateLine(input: { millesime: number; place: Ca12Place; corsica?: boolean; ratePercent: number }): ForMillesime<{ line: string | null }> {
  const sources = sourcesOf('ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Ca12I_2025 : Ca12I
  const places: Record<Ca12Place, Ca12I.Lieu> = {
    metropolitan: m.Lieu.FranceMetropolitaine(null),
    overseas: m.Lieu.Dom(null),
    petroleum: m.Lieu.ProduitsPetroliers(null),
  }
  const r = m.ligneDuTaux({ lieuIn: places[input.place], corseIn: input.corsica ?? false, tauxIn: percent(input.ratePercent, 'ratePercent') })
  return { available: true, millesime: input.millesime, sources, line: r.ligne.tag === 'Present' ? lineName(r.ligne.value.tag) : null }
}

/**
 * Where the VAT on imports (self-assessed, CGI 1695, II) goes for a company
 * under the simplified regime: on no line of the CA12. The notice of the
 * 3517-S-SD sends importers to « une déclaration de TVA selon le régime réel
 * normal (CGI, art. 287) », the CA3 (`form` '3310-CA3-SD'): the base on
 * line A4 and the deductible VAT on line 24 (ca3OperationLine with
 * `import`), the VAT due on lines I1 to I6 (ca3RateLine with place
 * `import`); simplifiedRegimeFiling (acquisitionsOrImports) gives how often
 * (CGI 287, 3 ter). Line 01 of the CA12 takes only imports free of tax
 * (CGI 275).
 */
export function ca12ImportLine(millesime: number): ForMillesime<{ line: null; form: '3310-CA3-SD' }> {
  const sources = sourcesOf('ca12', millesime)
  if (!sources) return { available: false, millesime }
  const m = millesime === 2025 ? Ca12Imports_2025 : Ca12Imports
  const r = m.declarationDesImportations({})
  if (r.ligneDeLaCa12 || r.formulaire.tag !== 'DeclarationDuRegimeReelNormal') throw new Error('unexpected CA12 import rule')
  return { available: true, millesime, sources, line: null, form: '3310-CA3-SD' }
}

/** Where a regularisation goes on the CA12: line 18 of cadre I, line 25 of cadre II, or the frame of line 25A (flat-rate coefficient). */
export function ca12RegularisationLine(input: { millesime: number; regularisation: VatRegularisation }): ForMillesime<{ line: '18' | '25' | '25A' }> {
  const sources = sourcesOf('ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Ca12II_2025 : Ca12II
  const kinds: Record<VatRegularisation, Ca12II.Regularisation> = {
    deductedVatToRepay: m.Regularisation.ReversementDeTaxeDeduite(null),
    additionalDeduction: m.Regularisation.ComplementDeDeduction(null),
    collectedVatToRecover: m.Regularisation.TaxeCollecteeARecuperer(null),
    flatRateCoefficient: m.Regularisation.CoefficientDeTaxationForfaitaire(null),
  }
  const r = m.ligneDeLaRegularisation({ regularisationIn: kinds[input.regularisation] })
  const lines = { Ligne18DuCadreI: '18', Ligne25DuCadreII: '25', CadreDeLaLigne25A: '25A' } as const
  return { available: true, millesime: input.millesime, sources, line: lines[r.ligne.tag] }
}

export type TouristVehicleTax = 'co2' | 'pollutants'

/**
 * The line and code of the taxes on the use of tourist vehicles for economic
 * purposes (CIBS): on the annex 3310-A, 117 (CO2, code 4323) and 118 (air
 * pollutants, 4313); on the CA12, 70B and 70C, same codes.
 */
export function touristVehicleTaxLine(input: { form: '3310-A' | '3517-S'; millesime: number; tax: TouristVehicleTax }): ForMillesime<{ line: string; code: number }> {
  const sources = sourcesOf(input.form === '3310-A' ? 'a3310' : 'ca12', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.form === '3310-A' ? (input.millesime === 2025 ? A3310_2025 : A3310) : input.millesime === 2025 ? Ca12IV_2025 : Ca12IV
  const taxe = input.tax === 'co2' ? m.TaxeSurLesVehiculesDeTourisme.EmissionsDeDioxydeDeCarbone(null) : m.TaxeSurLesVehiculesDeTourisme.EmissionsDePolluantsAtmospheriques(null)
  const r = m.ligneDeTaxeSurLesVehicules({ taxeIn: taxe })
  return { available: true, millesime: input.millesime, sources, line: lineName(r.ligne.tag), code: Number(r.code) }
}

export type InstalmentCredit =
  | 'cice' | 'carryBack' | 'corsicaInvestment' | 'research' | 'patronage' | 'overseas'
  | 'collaborativeResearch' | 'intermediateHousing' | 'zeroRateMobilityLoan' | 'previousYearSurplus'

/**
 * The line (A07 to A16) and code of the relevé d'acompte 2571-SD on which a
 * credit or a surplus is imputed, and whether the notice allows it on the
 * first instalment only.
 */
export function isInstalmentCreditLine(input: { millesime: number; credit: InstalmentCredit }): ForMillesime<{ line: string; code: number; firstInstalmentOnly: boolean }> {
  const sources = sourcesOf('acompte2571', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Acompte2571_2025 : Acompte2571
  const kinds: Record<InstalmentCredit, Acompte2571.Imputation> = {
    cice: m.Imputation.CreditDImpotCompetitiviteEmploi(null),
    carryBack: m.Imputation.ReportEnArriereDeDeficit(null),
    corsicaInvestment: m.Imputation.CreditDImpotInvestissementCorse(null),
    research: m.Imputation.CreditDImpotRecherche(null),
    patronage: m.Imputation.ReductionDImpotMecenat(null),
    overseas: m.Imputation.ReductionDImpotOutreMer(null),
    collaborativeResearch: m.Imputation.CreditDImpotRechercheCollaborative(null),
    intermediateHousing: m.Imputation.CreanceLogementLocatifIntermediaire(null),
    zeroRateMobilityLoan: m.Imputation.ReductionDImpotPretATauxZeroMobilite(null),
    previousYearSurplus: m.Imputation.ExcedentDuPrecedentExercice(null),
  }
  const r = m.ligneDImputation({ imputationIn: kinds[input.credit] })
  return { available: true, millesime: input.millesime, sources, line: lineName(r.ligne.tag), code: Number(r.code), firstInstalmentOnly: r.premierAcompteSeulement }
}

/**
 * An operation whose line the notices of the CA3 and the CA12 name:
 * - `fixedAssetDisposal` (A2), `import` other than petroleum products (A4);
 * - `serviceFromNonEstablished`: services bought from a supplier not
 *   established in France and taxable in France (CGI 259, 1° and 283, 2), A3;
 * - `intraEuAcquisition`: taxable intra-EU acquisitions, B2, their VAT line 17;
 * - `purchaseFromNonEstablished283_1`: goods or services of CGI 259 A bought
 *   from a taxable person not established in France, the buyer liable
 *   (283, 1, second paragraph), B4;
 * - `serviceToForeignCustomer`: services to a customer established abroad,
 *   even taxed there (E2);
 * - `distanceSaleTaxedElsewhere`: distance sales taxable in the member
 *   state of arrival (E3);
 * - `intraEuSupply`: exempt intra-EU supplies of goods to taxable persons (F2).
 */
export type VatReturnOperation =
  | 'fixedAssetDisposal'
  | 'import'
  | 'serviceFromNonEstablished'
  | 'intraEuAcquisition'
  | 'purchaseFromNonEstablished283_1'
  | 'serviceToForeignCustomer'
  | 'distanceSaleTaxedElsewhere'
  | 'intraEuSupply'

/**
 * Where the CA3 places an operation (cadre A), as its notice says: the base
 * of a disposal of a fixed asset on A2 (« opérations taxables particulières
 * qui ne constituent pas votre chiffre d'affaires courant, notamment : les
 * cessions d'immobilisations »), the base of an import (other than petroleum
 * products) on A4, whose deductible VAT goes to line 24 (`deductibleVatLine`,
 * null otherwise), services bought from a supplier not established in
 * France on A3, intra-EU acquisitions on B2 with their VAT on line 17
 * (`dueVatLine`, null otherwise), purchases of CGI 283, 1 on B4, services to
 * a customer established abroad on E2, distance sales taxable in another
 * member state on E3, intra-EU supplies on F2.
 */
export function ca3OperationLine(input: { millesime: number; operation: VatReturnOperation }): ForMillesime<{ baseLine: string; deductibleVatLine: string | null; dueVatLine: string | null }> {
  const sources = sourcesOf('ca3', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const a = input.millesime === 2025 ? Ca3A_2025 : Ca3A
  const b = input.millesime === 2025 ? Ca3B_2025 : Ca3B
  const O = a.OperationParticuliere
  const operation = {
    fixedAssetDisposal: O.CessionDImmobilisation,
    import: O.Importation,
    serviceFromNonEstablished: O.AchatDePrestationsAUnNonEtabli,
    intraEuAcquisition: O.AcquisitionIntracommunautaire,
    purchaseFromNonEstablished283_1: O.AchatAUnNonEtabliArticle283_1,
    serviceToForeignCustomer: O.PrestationAUnPreneurEtabliALEtranger,
    distanceSaleTaxedElsewhere: O.VenteADistanceTaxableDansUnAutreEtat,
    intraEuSupply: O.LivraisonIntracommunautaire,
  }[input.operation](null)
  const r = a.ligneDeLOperation({ operationIn: operation })
  const deductible = input.operation === 'import' ? lineName(b.ligneDeLaTvaDeductibleSurImportations({}).ligne.tag) : null
  const due = input.operation === 'intraEuAcquisition' ? lineName(b.ligneDeLaTvaDesAcquisitionsIntracommunautaires({}).ligne.tag) : null
  return { available: true, millesime: input.millesime, sources, baseLine: lineName(r.ligne.tag), deductibleVatLine: deductible, dueVatLine: due }
}

/**
 * The line of the CA12 (cadre I) for the VAT due on disposals of fixed
 * assets: 11, which the base of the next instalments (line 57) leaves out.
 */
export function ca12DisposalLine(millesime: number): ForMillesime<{ line: string }> {
  const sources = sourcesOf('ca12', millesime)
  if (!sources) return { available: false, millesime }
  const m = millesime === 2025 ? Ca12I_2025 : Ca12I
  return { available: true, millesime, sources, line: lineName(m.ligneDesCessionsDImmobilisations({}).ligne.tag) }
}

/** A line `isBalance2572` returns, by its field name (the code of the millésime 2026). */
export type IsBalance2572Line = 'IA01' | 'IA02' | 'IA05' | 'IIA05' | 'IIA06' | 'IIB22' | 'IIB23' | 'IIC24' | 'IIC25' | 'IID01' | 'IIIA01' | 'IIIA03' | 'IVA02'

/**
 * The code the relevé de solde 2572-SD of a millésime prints for a line
 * `isBalance2572` returns ('II-C25' for `lineIIC24` in 2025, 'II-C24' in
 * 2026): the 2025 form has one more line in II-A and in II-C.
 */
export function isBalance2572LineCode(input: { millesime: number; line: IsBalance2572Line }): ForMillesime<{ code: string }> {
  const sources = sourcesOf('solde2572', input.millesime)
  if (!sources) return { available: false, millesime: input.millesime }
  const m = input.millesime === 2025 ? Solde2572_2025 : Solde2572
  const r = m.codeDeLaLigne({ ligneIn: m.LigneDuReleve[`R${input.line}`](null) })
  const code = r.code.tag.replace(/^(IV|III|II|I)([A-D])(\d\d)$/, '$1-$2$3')
  return { available: true, millesime: input.millesime, sources, code }
}
