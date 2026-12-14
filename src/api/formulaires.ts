/**
 * Tax forms of the DGFiP: the arithmetic printed on the form and in its
 * notice, per millésime (the form of a year applies to the returns filed with
 * it). Inputs in cents, as Kledg's books hold them; outputs in whole euros, as
 * the form takes them.
 */

import { cents, money, type LawSource } from './common.js'
import * as Ca3CadreB from '../generated/Ca3_2026_cadre_b.js'
import * as Ca3CadreB_2025 from '../generated/Ca3_2025_cadre_b.js'
import * as BpfC from '../generated/Bpf_2026_cadre_c.js'
import * as BpfD from '../generated/Bpf_2026_cadre_d.js'
import * as T2052Works from '../generated/F2050_2026_2052.js'

/** No form of that millésime is held. */
export interface NoForm {
  available: false
  millesime: number
}

export interface FormHeld {
  available: true
  millesime: number
  sources: LawSource[]
}

export type ForMillesime<T> = NoForm | (FormHeld & T)

const CA3_SOURCES: Record<number, LawSource[]> = {
  2025: [
    {
      label: 'Formulaire 3310-CA3-SD (cerfa n° 10963*30), cadre B',
      url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2025/3310-ca3-sd_4931.pdf',
    },
    {
      label: 'Notice 3310-NOT-CA3-SD (n° 50449#28)',
      url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2025/3310-ca3-sd_5047.pdf',
    },
  ],
  2026: [
    {
      label: 'Formulaire 3310-CA3-SD (cerfa n° 10963*31), cadre B',
      url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2026/3310-ca3-sd_5377.pdf',
    },
    {
      label: 'Notice 3310-NOT-CA3-SD (n° 50449#29)',
      url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/3310-ca3-sd/2026/3310-ca3-sd_5426.pdf',
    },
  ],
}

export interface Ca3TotalsInput {
  millesime: number
  /** Tax of each gross VAT line, 08 to 5B (rates, imports, 15, 5B), in cents before rounding. */
  grossVatCents: number[]
  /** Lines 19, 20, 21, 22 and 2C, in cents before rounding. */
  deductibleVatCents: number[]
  /** Refund requested on form 3519 (line 26), default 0. */
  refundRequestedCents?: number
  /** Return of December or of the fourth quarter (threshold of line 26). */
  yearEnd?: boolean
  /** Member of a group that opted for the consolidated payment (CGI art. 1693 ter). */
  groupMember?: boolean
  /** Energy excise credits found, column (a) total (X1 to XA, M1 to M3). */
  exciseCreditCents?: number
  /** Line Z4: energy excise due. */
  exciseDueCents?: number
  /** Line 29: taxes of annex 3310 A. */
  assimilatedTaxesCents?: number
}

export interface Ca3Totals {
  /** A gross VAT line is negative: the notice says never to declare one (use line 21). */
  negativeGrossLine: boolean
  line16: number
  line23: number
  line25: number
  lineTD: number
  line26: number
  /** The credit reaches the refund threshold of line 26 (760 €, 150 € at year end). */
  refundThresholdReached: boolean
  lineAA: number
  line27: number
  /** Line X4: total of the energy excise credits found, carried to X5. */
  lineX4: number
  /** Line Z4: total of the energy excise due, carried to Z5. */
  lineZ4: number
  lineX5: number
  lineY4: number
  line28: number
  line29: number
  lineZ5: number
  lineAB: number
  line32: number
}

const euros = (m: bigint) => cents(m) / 100

/**
 * Cadre B of the CA3 (3310-CA3-SD): every amount rounded to the nearest euro,
 * then the totals the form prints next to its lines (16, 23, 25 or TD, 26,
 * 27, X5, 28, 32), for the millésimes held (2025, 2026).
 */
export function ca3Totals(input: Ca3TotalsInput): ForMillesime<Ca3Totals> {
  const sources = CA3_SOURCES[input.millesime]
  if (!sources) return { available: false, millesime: input.millesime }
  const r = (input.millesime === 2025 ? Ca3CadreB_2025 : Ca3CadreB).decompteTva({
    tvaBruteIn: input.grossVatCents.map((c, i) => money(c, `grossVatCents[${i}]`)),
    tvaDeductibleIn: input.deductibleVatCents.map((c, i) => money(c, `deductibleVatCents[${i}]`)),
    remboursementDemandeIn: money(input.refundRequestedCents ?? 0, 'refundRequestedCents'),
    finDAnneeIn: input.yearEnd ?? false,
    membreDUnGroupeIn: input.groupMember ?? false,
    creditAcciseConstateIn: money(input.exciseCreditCents ?? 0, 'exciseCreditCents'),
    acciseDueIn: money(input.exciseDueCents ?? 0, 'exciseDueCents'),
    taxesAssimileesIn: money(input.assimilatedTaxesCents ?? 0, 'assimilatedTaxesCents'),
  })
  return {
    available: true,
    millesime: input.millesime,
    sources,
    negativeGrossLine: r.montantNegatif,
    line16: euros(r.ligne16),
    line23: euros(r.ligne23),
    line25: euros(r.ligne25),
    lineTD: euros(r.ligneTd),
    line26: euros(r.ligne26),
    refundThresholdReached: r.seuilRemboursementAtteint,
    lineAA: euros(r.ligneAa),
    line27: euros(r.ligne27),
    lineX4: euros(r.ligneX4),
    lineZ4: euros(r.ligneZ4),
    lineX5: euros(r.ligneX5),
    lineY4: euros(r.ligneY4),
    line28: euros(r.ligne28),
    line29: euros(r.ligne29),
    lineZ5: euros(r.ligneZ5),
    lineAB: euros(r.ligneAb),
    line32: euros(r.ligne32),
  }
}

// Bilan pédagogique et financier (cerfa n° 10443*17, notice n° 50199#17), cadres C and D

const BPF_SOURCES: LawSource[] = [
  { label: 'Bilan pédagogique et financier (cerfa n° 10443*17), cadres C et D', url: 'https://www.formulaires.service-public.gouv.fr/cerfas/10443' },
  { label: 'Notice n° 50199#17 du bilan pédagogique et financier', url: 'https://www.formulaires.service-public.gouv.fr/cerfas/10443/notice/50199' },
  { label: 'Code du travail, art. R6352-22', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000039355607' },
]

/** Lines of cadre C, in the order of the form: products by funder and scheme. */
export const TRAINING_REPORT_C_LINES = [
  { line: '1', label: 'des entreprises pour la formation de leurs salariés' },
  { line: 'a', label: 'des contrats d’apprentissage' },
  { line: 'b', label: 'des contrats de professionnalisation' },
  { line: 'c', label: 'de la promotion ou de la reconversion par alternance' },
  { line: 'd', label: 'des projets de transition professionnelle' },
  { line: 'e', label: 'du compte personnel de formation' },
  { line: 'f', label: 'des dispositifs spécifiques pour les personnes en recherche d’emploi' },
  { line: 'g', label: 'des dispositifs spécifiques pour les travailleurs non-salariés' },
  { line: 'h', label: 'du plan de développement des compétences ou d’autres dispositifs' },
  { line: '3', label: 'des pouvoirs publics pour la formation de leurs agents (Etat, collectivités territoriales, établissements publics à caractère administratif)' },
  { line: '4', label: 'Instances européennes' },
  { line: '5', label: 'État' },
  { line: '6', label: 'Conseils régionaux' },
  { line: '7', label: 'France travail (ex Pôle emploi)' },
  { line: '8', label: 'Autres ressources publiques' },
  { line: '9', label: 'de contrats conclus avec des personnes à titre individuel et à leurs frais' },
  { line: '10', label: 'de contrats conclus avec d’autres organismes de formation (y compris CFA)' },
  { line: '11', label: 'Autres produits au titre de la formation professionnelle' },
] as const

export type TrainingReportCLine = (typeof TRAINING_REPORT_C_LINES)[number]['line']

export interface TrainingReportFrameC {
  /** Each line in whole euros (rounded to the nearest euro), and line 2 (a to h). */
  lines: Record<TrainingReportCLine | '2', number>
  /** Total of lines 1 to 11. */
  total: number
  /** Share of the global turnover made in training, whole percent (1 when below 1 % with an activity). */
  turnoverSharePercent: number
}

/**
 * Cadre C of the BPF (millésime 2026, cerfa n° 10443*17): products excluding
 * tax of the exercice by line, rounded to the nearest euro, line 2 (a to h),
 * total and share of the turnover. Line 10: products from another training
 * provider, for which the organisation worked as subcontractor. Classing a
 * product in a line is left to the declarant.
 */
export function trainingReportFrameC(input: { millesime: number; linesCents: Partial<Record<TrainingReportCLine, number>>; turnoverCents: number }): ForMillesime<TrainingReportFrameC> {
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  const l = (k: TrainingReportCLine) => money(input.linesCents[k] ?? 0, `linesCents.${k}`)
  const r = BpfC.cadreC({
    ligne1In: l('1'), ligneAIn: l('a'), ligneBIn: l('b'), ligneCIn: l('c'), ligneDIn: l('d'), ligneEIn: l('e'), ligneFIn: l('f'), ligneGIn: l('g'), ligneHIn: l('h'),
    ligne3In: l('3'), ligne4In: l('4'), ligne5In: l('5'), ligne6In: l('6'), ligne7In: l('7'), ligne8In: l('8'), ligne9In: l('9'), ligne10In: l('10'), ligne11In: l('11'),
    chiffreDAffairesGlobalIn: money(input.turnoverCents, 'turnoverCents'),
  })
  const e = (m: bigint) => cents(m) / 100
  return {
    available: true,
    millesime: 2026,
    sources: BPF_SOURCES,
    lines: {
      '1': e(r.case1), a: e(r.caseA), b: e(r.caseB), c: e(r.caseC), d: e(r.caseD), e: e(r.caseE), f: e(r.caseF), g: e(r.caseG), h: e(r.caseH), '2': e(r.case2),
      '3': e(r.case3), '4': e(r.case4), '5': e(r.case5), '6': e(r.case6), '7': e(r.case7), '8': e(r.case8), '9': e(r.case9), '10': e(r.case10), '11': e(r.case11),
    },
    total: e(r.total),
    turnoverSharePercent: Number(r.partDuChiffreDAffaires),
  }
}

/**
 * Cadre D of the BPF (millésime 2026): charges of the training activity,
 * of which the trainers' salaries (accounts 6411) and the purchases and fees
 * of training (604 and 6226), each rounded to the nearest euro. Which part
 * of those accounts concerns training is left to the declarant.
 */
export function trainingReportFrameD(input: { millesime: number; trainingChargesCents: number; trainerSalaries6411Cents: number; trainingPurchases604Cents: number; trainingFees6226Cents: number }): ForMillesime<{ totalCharges: number; trainerSalaries: number; purchasesAndFees: number }> {
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  const r = BpfD.cadreD({
    chargesDeFormationIn: money(input.trainingChargesCents, 'trainingChargesCents'),
    salairesDesFormateurs6411In: money(input.trainerSalaries6411Cents, 'trainerSalaries6411Cents'),
    achatsDeFormation604In: money(input.trainingPurchases604Cents, 'trainingPurchases604Cents'),
    honorairesDeFormation6226In: money(input.trainingFees6226Cents, 'trainingFees6226Cents'),
  })
  return { available: true, millesime: 2026, sources: BPF_SOURCES, totalCharges: cents(r.totalDesCharges) / 100, trainerSalaries: cents(r.dontSalairesDesFormateurs) / 100, purchasesAndFees: cents(r.dontAchatsEtHonoraires) / 100 }
}

// Works sold (704): goods or services (notice 2032-NOT-SD 2026, production vendue)

/**
 * Heading of the works sold on the income statement (millésime 2026): the
 * "production vendue de biens" (2052 FD/FE, 2033-B 214) takes "les travaux
 * effectués par les entreprises qui fournissent à la fois la main-d'œuvre,
 * les matériaux ou matières premières entrant à titre principal dans les
 * ouvrages exécutés"; the other works go to the "production vendue de
 * services" (FG/FH, 218). Whether the company supplies them is left to the
 * caller.
 */
export function worksSalesHeading(input: { millesime: number; suppliesLabourAndMaterials: boolean }): ForMillesime<{ heading: 'goods' | 'services'; codes2052: readonly string[]; line2033B: string }> {
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  const r = T2052Works.classementDesTravaux({ fournitMainDOeuvreEtMateriauxIn: input.suppliesLabourAndMaterials })
  const goods = r.rubrique.tag === 'ProductionVendueDeBiens'
  return {
    available: true,
    millesime: 2026,
    sources: [{ label: 'Notice 2032-NOT-SD 2026, production vendue de biens et de services', url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/2032-not-sd/2026/2032-not-sd_5323.pdf' }],
    heading: goods ? 'goods' : 'services',
    codes2052: goods ? ['FD', 'FE'] : ['FG', 'FH'],
    line2033B: goods ? '214' : '218',
  }
}

/**
 * Heading of a sales account (PCG 701 to 708, and a 709x rebate account,
 * which follows the 70x it reduces) on the income statement, millésime 2026:
 * ventes de marchandises (707: 2052 FA/FB, 2033-B 210), production vendue de
 * biens (701, 702, 703, and 704 when the company supplies labour and
 * materials: FD/FE, 214) or de services (705, 706, 708, and the other 704:
 * FG/FH, 218), from the definitions of the notice 2032-NOT-SD and the labels
 * of the accounts. Null for another account (7098 follows 708). This is the
 * split of goods and services the ceilings of CGI art. 293 B, I need.
 */
export function salesAccountHeading(input: { millesime: number; account: string; suppliesLabourAndMaterials?: boolean }): ForMillesime<{ heading: 'goods_resold' | 'goods' | 'services' | null; codes2052: readonly string[]; line2033B: string | null }> {
  if (input.millesime !== 2026) return { available: false, millesime: input.millesime }
  const m = /^70([1-8])\d*$/.exec(input.account) ?? /^709([1-8])\d*$/.exec(input.account)
  const r = T2052Works.rubriqueDuCompteDeVentes({ compteIn: m ? BigInt(700 + Number(m[1])) : -1n, fournitMainDOeuvreEtMateriauxIn: input.suppliesLabourAndMaterials ?? false })
  const tag = r.rubrique.tag === 'Present' ? r.rubrique.value.tag : null
  const [heading, codes2052, line2033B] =
    tag === 'VentesDeMarchandises' ? (['goods_resold', ['FA', 'FB'], '210'] as const)
    : tag === 'ProduitsVendusBiens' ? (['goods', ['FD', 'FE'], '214'] as const)
    : tag === 'ProduitsVendusServices' ? (['services', ['FG', 'FH'], '218'] as const)
    : ([null, [], null] as const)
  return {
    available: true,
    millesime: 2026,
    sources: [{ label: 'Notice 2032-NOT-SD 2026, ventes de marchandises, production vendue de biens et de services', url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/2032-not-sd/2026/2032-not-sd_5323.pdf' }],
    heading,
    codes2052,
    line2033B,
  }
}
