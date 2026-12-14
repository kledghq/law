/**
 * The état DAS2-T-SD (honoraires, vacations, commissions... paid in a year,
 * CGI art. 240 and 241), per millésime: the millésime is the year the sums
 * were paid (DAS2-T-SD 2026: « payés pendant l'année 2026 », filed in 2027).
 * The form prints its own remarks (the feuillet 2460-2-SD and the notice
 * 2460-NOT-SD say the same for the employers who file the 2460). Inputs in
 * cents, as Kledg's books hold them.
 */

import { cents, money } from './common.js'
import type { ForMillesime } from './formulaires.js'
import type { FeeNatureOfText, FeeSeparateAmount } from './ir-regimes.js'
import type { LawSource } from './common.js'
import * as Das2_2025 from '../generated/Das2_2025_etat.js'
import * as Das2_2026 from '../generated/Das2_2026_etat.js'

const MODULES = { 2025: Das2_2025, 2026: Das2_2026 } as const
type Held = keyof typeof MODULES

const DAS2_SOURCES: Record<Held, LawSource[]> = {
  2025: [{ label: 'Formulaire DAS2-T-SD (cerfa n° 10144*30), état et remarques', url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/das2/2025/das2_5236.pdf' }],
  2026: [{ label: 'Formulaire DAS2-T-SD (cerfa n° 10144*31), état et remarques', url: 'https://www.impots.gouv.fr/sites/default/files/formulaires/das2/2026/das2_5607.pdf' }],
}

function held(millesime: number): Held | null {
  return millesime === 2025 || millesime === 2026 ? millesime : null
}

/** The code of the case « Nat. » of zones 4 and 5. */
export type Das2NatureCode = 'H' | 'C' | 'CO' | 'R' | 'JP' | 'DA' | 'DI' | 'AR'
/** The amount zones of a beneficiary on the form. */
export type Das2Zone = 4 | 5 | 6 | 7 | 8 | 9
/**
 * What a zone receives: zones 4 to 7 the sums paid « toutes taxes comprises »
 * after deduction of the withholding (the net VAT on author rights
 * included; « nettes de taxe » for a beneficiary not liable to VAT); zone 8
 * the net VAT paid to the Treasury for the author; zone 9 the withholding.
 */
export type Das2Basis = 'paidTaxIncludedAfterWithholding' | 'netVatPaidToTreasury' | 'withholding'
/** The columns of the declaration: the natures of the case « Nat. », then zones 6 to 9. */
export type Das2ColumnId =
  | 'fees' | 'commissions' | 'brokerage' | 'rebates' | 'directorsFees' | 'authorRights' | 'inventorRights' | 'other'
  | 'benefitsInKind' | 'allowances' | 'authorRightsNetVat' | 'withholding'

export interface Das2Column {
  id: Das2ColumnId
  /** The words of the form. */
  label: string
  /** The zones the column fills: 4 or 5 (two natures per beneficiary at most) for a nature, else its own. */
  zones: Das2Zone[]
  /** The code of the case « Nat. », for the natures of zones 4 and 5. */
  natureCode: Das2NatureCode | null
  /**
   * The natures of CGI art. 240, 1 (feesReturnAmounts) or the amounts of
   * 1 bis the column holds. H holds the honoraires and the vacations (the
   * form says so); AR the gratifications with the other remunerations (a
   * reading: the form names no gratifications, art. 240 lists « gratifications
   * et autres rémunérations » together); JP, DA, DI and zones 8 and 9 hold
   * nothing art. 240 names.
   */
  textNatures: Array<FeeNatureOfText | FeeSeparateAmount>
  /** PCG accounts the form names for the column: none, on every millésime held. */
  accounts: string[]
  basis: Das2Basis
  /** Taken up by the line « Totaux généraux des sommes versées » (not zone 8). */
  totalled: boolean
}

type Module = (typeof MODULES)[Held]
type Nature = ReturnType<Module['colonnesDeLEtat']>['natures'][number]
type Zone = ReturnType<Module['colonnesDeLEtat']>['zones'][number]

const NATURES: Record<Nature['tag'], { id: Das2ColumnId; label: string; textNatures: Das2Column['textNatures'] }> = {
  HonorairesEtVacations: { id: 'fees', label: 'Honoraires et vacations', textNatures: ['fees', 'attendanceFees'] },
  Commissions: { id: 'commissions', label: 'Commissions', textNatures: ['commissions'] },
  Courtages: { id: 'brokerage', label: 'Courtages', textNatures: ['brokerage'] },
  Ristournes: { id: 'rebates', label: 'Ristournes', textNatures: ['rebates'] },
  JetonsDePresence: { id: 'directorsFees', label: 'Jetons de présence', textNatures: [] },
  DroitsDAuteur: { id: 'authorRights', label: 'Droits d’auteur', textNatures: [] },
  DroitsDInventeur: { id: 'inventorRights', label: 'Droits d’inventeur', textNatures: [] },
  AutresRemunerations: { id: 'other', label: 'Autres rémunérations', textNatures: ['bonuses', 'other'] },
}
const CODES: Record<string, Das2NatureCode> = {
  CodeH: 'H', CodeC: 'C', CodeCO: 'CO', CodeR: 'R', CodeJP: 'JP', CodeDA: 'DA', CodeDI: 'DI', CodeAR: 'AR',
}
const ZONES: Record<Zone['tag'], { zone: Das2Zone; id?: Das2ColumnId; label?: string; textNatures?: Das2Column['textNatures'] }> = {
  Zone4Montant: { zone: 4 },
  Zone5Montant: { zone: 5 },
  Zone6AvantagesEnNature: { zone: 6, id: 'benefitsInKind', label: 'Avantages en nature', textNatures: ['benefitsInKind'] },
  Zone7IndemnitesEtRemboursements: { zone: 7, id: 'allowances', label: 'Indemnités et remboursements', textNatures: ['allowances'] },
  Zone8TvaNetteSurDroitsDAuteur: { zone: 8, id: 'authorRightsNetVat', label: 'TVA nette sur droits d’auteur', textNatures: [] },
  Zone9RetenueALaSource: { zone: 9, id: 'withholding', label: 'Retenue à la source (domicile hors de France)', textNatures: [] },
}
const BASES: Record<string, Das2Basis> = {
  SommesVerseesToutesTaxesComprises: 'paidTaxIncludedAfterWithholding',
  TvaNetteVerseeAuTresor: 'netVatPaidToTreasury',
  MontantDeLaRetenue: 'withholding',
}

/**
 * The columns of the DAS2 of the sums paid in `millesime` (form DAS2-T-SD,
 * its remarks): one per nature of the case « Nat. » of zones 4 and 5 (H,
 * C, CO, R, JP, DA, DI, AR, in the order of the form), then zones 6 to 9,
 * each with what it receives, whether the totals take it up, and the
 * accounts the form names (none). Replaces Kledg's FEE_NATURES,
 * feesColumnLabel and FORM_ONLY_COLUMNS (lib/fees-return/law-missing.ts);
 * which account feeds which column is the declarant's (no text maps them).
 */
export function das2Columns(input: { millesime: number }): ForMillesime<{ paymentYear: number; columns: Das2Column[] }> {
  const y = held(input.millesime)
  if (y === null) return { available: false, millesime: input.millesime }
  const m = MODULES[y]
  const r = m.colonnesDeLEtat({})
  const zone = (z: Zone) => (m.zoneDeLEtat as (i: { zoneIn: Zone }) => { assiette: { tag: string }; totalisee: boolean })({ zoneIn: z })
  const natureZones = r.zones.filter((z) => ZONES[z.tag].id === undefined)
  const natures: Das2Column[] = r.natures.map((n) => {
    const code = (m.caseNat as (i: { natureIn: Nature }) => { code: { tag: string } })({ natureIn: n }).code.tag
    const z = zone(natureZones[0])
    return {
      ...NATURES[n.tag], zones: natureZones.map((x) => ZONES[x.tag].zone), natureCode: CODES[code], accounts: [],
      basis: BASES[z.assiette.tag], totalled: natureZones.every((x) => zone(x).totalisee),
    }
  })
  const others: Das2Column[] = r.zones.filter((z) => ZONES[z.tag].id !== undefined).map((z) => {
    const d = ZONES[z.tag]
    const s = zone(z)
    return {
      id: d.id!, label: d.label!, zones: [d.zone], natureCode: null, textNatures: d.textNatures!, accounts: [],
      basis: BASES[s.assiette.tag], totalled: s.totalisee,
    }
  })
  return { available: true, millesime: y, sources: DAS2_SOURCES[y], paymentYear: Number(r.anneeDeVersement), columns: [...natures, ...others] }
}

/**
 * The amount of a zone 4 to 7 (form DAS2-T-SD, remarks « Zones 4 à 7 »):
 * the sum due to the beneficiary for the year, VAT included (the net VAT
 * on author rights included, where relevant), less the withholding of a
 * beneficiary domiciled outside France.
 */
export function das2AmountToDeclare(input: { millesime: number; taxIncludedCents: number; withholdingCents?: number }): ForMillesime<{ amountCents: number }> {
  const y = held(input.millesime)
  if (y === null) return { available: false, millesime: input.millesime }
  const r = MODULES[y].montantADeclarer({
    sommesToutesTaxesComprisesIn: money(input.taxIncludedCents, 'taxIncludedCents'),
    retenueALaSourceIn: money(input.withholdingCents ?? 0, 'withholdingCents'),
  })
  return { available: true, millesime: y, sources: DAS2_SOURCES[y], amountCents: cents(r.montant) }
}

/**
 * Whether the sums of the year to one beneficiary go on the DAS2: the form
 * asks for those « supérieures à 2 400 euros par an et par bénéficiaire »,
 * a figure it takes from BOI-BIC-DECLA-30-70-20, § 140 (feesReturnThreshold
 * gives the same doctrine by year of payment).
 */
export function das2BeneficiaryListed(input: { millesime: number; yearCents: number }): ForMillesime<{ thresholdCents: number; listed: boolean }> {
  const y = held(input.millesime)
  if (y === null) return { available: false, millesime: input.millesime }
  const r = MODULES[y].sommesAIndiquer({ sommesDeLAnneeIn: money(input.yearCents, 'yearCents') })
  return { available: true, millesime: y, sources: DAS2_SOURCES[y], thresholdCents: cents(r.seuil), listed: r.aIndiquer }
}
