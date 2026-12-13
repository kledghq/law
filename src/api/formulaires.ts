/**
 * Tax forms of the DGFiP: the arithmetic printed on the form and in its
 * notice, per millésime (the form of a year applies to the returns filed with
 * it). Inputs in cents, as Kledg's books hold them; outputs in whole euros, as
 * the form takes them.
 */

import { cents, money, type LawSource } from './common.js'
import * as Ca3CadreB from '../generated/Ca3_2026_cadre_b.js'
import * as Ca3CadreB_2025 from '../generated/Ca3_2025_cadre_b.js'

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
    lineX5: euros(r.ligneX5),
    lineY4: euros(r.ligneY4),
    line28: euros(r.ligne28),
    line29: euros(r.ligne29),
    lineZ5: euros(r.ligneZ5),
    lineAB: euros(r.ligneAb),
    line32: euros(r.ligne32),
  }
}
