/**
 * Rules written in Catala last, from several areas: the assets open to
 * declining depreciation (CGI ann. II art. 22), the payment and filing of
 * the taxe sur les salaires (CGI ann. III art. 369), the floor of the CSG on
 * unemployment allowances (CSS art. L136-1-2, II, 4°) and the rates of
 * long-term capital gains at the impôt sur les sociétés (CGI art. 219, I, a
 * to a sexies). The day of the VAT return before 2025 (CGI ann. IV art. 39)
 * is in `vatFilingDay` (tva/tva.ts).
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Declining from '../../generated/Cgian2_22.js'
import * as PayrollTax from '../../generated/Cgian3_369.js'
import * as Csg from '../../generated/Securite_sociale_l136_1_2.js'
import * as Is from '../../generated/Cgi_219.js'
import * as Ltl from '../../generated/Cgi_39_quindecies.js'

type Versions<T extends { tag: string }> = Record<Exclude<T['tag'], 'AucunTexte'>, string>

/** A Catala decimal as basis points (15 % is 1 500), exact for the rates of these articles. */
const basisPoints = (d: R.Decimal): number => Number((d.num * 10_000n) / d.den)

function nonNegative(n: number, name: string): R.Money {
  const m = money(n, name)
  if (m < 0n) throw new RangeError(`${name} must be zero or more, got ${n}`)
  return m
}

// Declining depreciation: assets it is open to (CGI ann. II art. 22)

const DECLINING_SOURCE = art('CGI, annexe II, art. 22', 'LEGIARTI000006293688')

export interface DecliningDepreciationAllowed {
  /** Listed category, not used when acquired, normal duration of use of three years at least. */
  allowed: boolean
  minimumDurationYears: number
  excludedAsUsed: boolean
  excludedByDuration: boolean
}

/**
 * Whether an asset may be depreciated by the declining method. Whether it
 * belongs to one of the categories the article lists (industrial equipment
 * and tools, handling equipment, office machines, and so on) is the
 * caller's judgment (`listedCategory`).
 */
export function decliningDepreciationAllowed(input: { asOf: string; listedCategory: boolean; usedWhenAcquired: boolean; normalDurationYears: number }): Dated<DecliningDepreciationAllowed> {
  const asOf = day(input.asOf)
  const { texte } = Declining.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  if (!Number.isFinite(input.normalDurationYears) || input.normalDurationYears <= 0) throw new RangeError(`normalDurationYears must be a positive number, got ${input.normalDurationYears}`)
  const r = Declining.amortissementDegressifOuvert({
    dateAppreciationIn: asOf,
    categorieEnumereeIn: input.listedCategory,
    bienUsageALAcquisitionIn: input.usedWhenAcquired,
    dureeNormaleIn: R.Decimal.of(String(input.normalDurationYears)),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [DECLINING_SOURCE],
    allowed: r.ouvert,
    minimumDurationYears: Number(r.dureeMinimale.num) / Number(r.dureeMinimale.den),
    excludedAsUsed: r.excluBienUsage,
    excludedByDuration: r.excluDuree,
  }
}

// Taxe sur les salaires: payment and filing (CGI ann. III art. 369)

const PAYROLL_TAX_SOURCE = (part: string): LawSource => art(`CGI, annexe III, art. 369, ${part}`, 'LEGIARTI000026848794')

const PAYROLL_TAX_TOLERANCE_SOURCE: LawSource = { label: 'BOI-TPS-TS-40, § 50 et § 280 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/6683-PGP.html/identifiant=BOI-TPS-TS-40-20200624' }

function payrollTaxVersion(asOf: string): string | null {
  const { texte } = PayrollTax.texteApplicable({ dateAppreciationIn: day(asOf) })
  return texte.tag === 'AucunTexte' ? null : texte.tag
}

export type PayrollTaxPaymentFrequency = 'annual' | 'quarterly' | 'monthly'

/** How often the taxe sur les salaires of a year is paid, from the tax paid the year before: yearly under 4 000 €, quarterly from 4 000 € to 10 000 €, monthly above (369, 1). */
export function payrollTaxPaymentFrequency(input: { asOf: string; previousYearTaxCents: number }): Dated<{ frequency: PayrollTaxPaymentFrequency; quarterlyFromCents: number; monthlyAboveCents: number }> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const r = PayrollTax.periodiciteVersements({ dateAppreciationIn: day(input.asOf), taxeAnneePrecedenteIn: nonNegative(input.previousYearTaxCents, 'previousYearTaxCents') })
  const frequency = ({ Annuelle: 'annual', Trimestrielle: 'quarterly', Mensuelle: 'monthly' } as const)[r.periodicite.tag]
  return { applicable: true, asOf: input.asOf, version, sources: [PAYROLL_TAX_SOURCE('1')], frequency, quarterlyFromCents: cents(r.seuilTrimestriel), monthlyAboveCents: cents(r.seuilMensuel) }
}

/** The last day to pay the tax on the pay of a year, a quarter or a month: the 15th day after its end (369, 1). `periodEnd` is the last day of the period; a weekend or a holiday is not applied. */
export function payrollTaxPaymentDueDate(input: { asOf: string; periodEnd: string }): Dated<{ dueDate: string }> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const r = PayrollTax.dateLimiteVersement({ dateAppreciationIn: day(input.asOf), finPeriodeIn: day(input.periodEnd) })
  return { applicable: true, asOf: input.asOf, version, sources: [PAYROLL_TAX_SOURCE('1')], dueDate: iso(r.dateLimite) }
}

export interface PayrollTaxPaymentRules {
  /** Days after the year, quarter or month to pay (1: « dans les quinze premiers jours », 15). The thresholds are payrollTaxPaymentFrequency's, the return delays payrollTaxAnnualReturnRules'. */
  paymentWithinDays: number
}

/** Days within which the taxe sur les salaires of a year, quarter or month is paid (CGI ann. III art. 369, 1) on `asOf`, as payrollTaxPaymentDueDate applies them. */
export function payrollTaxPaymentRules(input: { asOf: string }): Dated<PayrollTaxPaymentRules> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const asOf = day(input.asOf)
  const p = PayrollTax.dateLimiteVersement({ dateAppreciationIn: asOf, finPeriodeIn: asOf })
  return { applicable: true, asOf: input.asOf, version, sources: [PAYROLL_TAX_SOURCE('1')], paymentWithinDays: Number(p.joursDePaiement) }
}

/** A transfer or an end of business (369, 4, b) or the death of the employer (4, c), and its day. */
export interface PayrollTaxEvent {
  kind: 'transfer_or_end' | 'death'
  date: string
}

/**
 * The last day to file the annual return of the taxe sur les salaires of
 * `year`: 15 January of the following year (369, 3); sixty days after a
 * transfer or an end of business, six months after the death of the
 * employer, and 15 January of the following year at the latest (4, b and c).
 * `admittedDueDate`: the day the administration admits instead (BOI-TPS-TS-40,
 * § 50 and § 280, publication of 24 June 2020): 31 January of the following
 * year, or the sixty days or six months when they end before; null when
 * `asOf` is before that publication.
 */
export function payrollTaxAnnualReturnDueDate(input: { asOf: string; year: number; event?: PayrollTaxEvent }): Dated<{
  dueDate: string
  admittedDueDate: string | null
  /** The delays of 369, 3 and 4 as values: the day of January of the next year (15), days after a transfer or an end of business (60), months after a death (6). */
  januaryDay: number
  daysAfterTransfer: number
  monthsAfterDeath: number
}> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  if (!Number.isInteger(input.year) || input.year < 1 || input.year > 9998) throw new RangeError(`year must be a calendar year, got ${input.year}`)
  const E = PayrollTax.Evenement
  let event = E.Aucun(null)
  if (input.event) {
    const d = day(input.event.date)
    if (d.year !== input.year) throw new RangeError(`event.date must be in ${input.year}, got ${input.event.date}`)
    event = input.event.kind === 'death' ? E.Deces(d) : E.CessionOuCessation(d)
  }
  const r = PayrollTax.declarationAnnuelle({ dateAppreciationIn: day(input.asOf), anneeTaxeIn: BigInt(input.year), evenementIn: event })
  const t = PayrollTax.toleranceDeclarationAnnuelle({ dateAppreciationIn: day(input.asOf), anneeTaxeIn: BigInt(input.year), evenementIn: event })
  const p = PayrollTax.parametresDeclarationAnnuelle({ dateAppreciationIn: day(input.asOf) })
  const sources = [PAYROLL_TAX_SOURCE(input.event ? '3 et 4' : '3')]
  if (t.applicable) sources.push(PAYROLL_TAX_TOLERANCE_SOURCE)
  return { applicable: true, asOf: input.asOf, version, sources, dueDate: iso(r.dateLimite), admittedDueDate: t.applicable ? iso(t.dateAdmise) : null, januaryDay: Number(p.jourJanvier), daysAfterTransfer: Number(p.joursCession), monthsAfterDeath: Number(p.moisDeces) }
}

/** Delays of the annual payroll-tax return, form 2502 (CGI ann. III art. 369, 3 and 4): by the 15th of January of the next year, within sixty days of a transfer or end of business, within six months of the employer's death (each by 15 January at the latest). */
export function payrollTaxAnnualReturnRules(input: { asOf: string }): Dated<{ januaryDay: number; daysAfterTransferOrCessation: number; monthsAfterDeath: number }> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const r = PayrollTax.parametresDeclarationAnnuelle({ dateAppreciationIn: day(input.asOf) })
  return { applicable: true, asOf: input.asOf, version, sources: [PAYROLL_TAX_SOURCE('3 et 4')], januaryDay: Number(r.jourJanvier), daysAfterTransferOrCessation: Number(r.joursCession), monthsAfterDeath: Number(r.moisDeces) }
}

/**
 * Whether the payment of a period carries the relevé of 369, 2: each
 * monthly or quarterly payment does (`byLaw`), never the annual payment
 * (1, a), nor a period ending on or after a transfer or end of business or
 * the death of the employer, settled with the return of 4, b and c (a move
 * of the seat, 4, a, changes nothing). `admitted`: as the administration
 * admits (BOI-TPS-TS-40, § 260 and § 270, publication of 24 June 2020), no
 * relevé for the last month or quarter of the year either, paid with the
 * annual return; equal to `byLaw` before that publication. The dispensation
 * of 369, 5 is `payrollTaxFilingExemption`.
 */
export function payrollTaxStatementRequired(input: { asOf: string; frequency: PayrollTaxPaymentFrequency; periodEnd: string; event?: PayrollTaxEvent }): Dated<{ byLaw: boolean; admitted: boolean }> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const E = PayrollTax.Evenement
  const event = input.event ? (input.event.kind === 'death' ? E.Deces(day(input.event.date)) : E.CessionOuCessation(day(input.event.date))) : E.Aucun(null)
  const P = PayrollTax.Periodicite
  const frequency = { annual: P.Annuelle, quarterly: P.Trimestrielle, monthly: P.Mensuelle }[input.frequency](null)
  const r = PayrollTax.releveDeVersement({ dateAppreciationIn: day(input.asOf), periodiciteIn: frequency, finPeriodeIn: day(input.periodEnd), evenementIn: event })
  const sources = [PAYROLL_TAX_SOURCE(input.event ? '2 et 4' : '2')]
  if (r.releveSelonLeTexte !== r.releveSelonLaDoctrine) sources.push({ label: 'BOI-TPS-TS-40, § 260 et § 270 (doctrine)', url: 'https://bofip.impots.gouv.fr/bofip/6683-PGP.html/identifiant=BOI-TPS-TS-40-20200624' })
  return { applicable: true, asOf: input.asOf, version, sources, byLaw: r.releveSelonLeTexte, admitted: r.releveSelonLaDoctrine }
}

/**
 * Whether nothing is to be filed (369, 5): the tax of the year does not
 * exceed the franchise of CGI art. 1679 or, for the employers of art.
 * 1679 A, the abattement. With the tax the employer expects, no monthly or
 * quarterly relevé; with the tax of the year, no annual return. Leave
 * `abatementCents` out for an employer art. 1679 A does not name.
 */
export function payrollTaxFilingExemption(input: { asOf: string; annualTaxCents: number; franchiseCents: number; abatementCents?: number }): Dated<{ exempt: boolean }> {
  const version = payrollTaxVersion(input.asOf)
  if (!version) return { applicable: false, asOf: input.asOf }
  const r = PayrollTax.dispenseDepot({
    dateAppreciationIn: day(input.asOf),
    taxeAnnuelleIn: nonNegative(input.annualTaxCents, 'annualTaxCents'),
    franchiseIn: nonNegative(input.franchiseCents, 'franchiseCents'),
    beneficieAbattementIn: input.abatementCents !== undefined,
    abattementIn: nonNegative(input.abatementCents ?? 0, 'abatementCents'),
  })
  return { applicable: true, asOf: input.asOf, version, sources: [PAYROLL_TAX_SOURCE('5')], exempt: r.dispense }
}

// CSG on unemployment allowances: floor of the SMIC (CSS art. L136-1-2, II, 4°)

const CSG_IDS: Versions<Csg.Texte> = {
  Securitesocialel13612_2018_09_01: 'LEGIARTI000037065622',
  Securitesocialel13612_2019_10_01: 'LEGIARTI000038836947',
  Securitesocialel13612_2020_12_16: 'LEGIARTI000042683588',
  Securitesocialel13612_2023_03_11: 'LEGIARTI000047288526',
  Securitesocialel13612_2023_07_01: 'LEGIARTI000047770460',
  Securitesocialel13612_2025_02_28: 'LEGIARTI000051289679',
}

export interface CsgMinimumWageFloor {
  /** The part of the amount above the salaire minimum de croissance: the most the contribution can take. */
  maximumContributionCents: number
  dueCents: number
  netCents: number
}

/**
 * The contribution due on an unemployment allowance, which cannot bring it
 * (added to the pay, for a partial stop of work) under the salaire minimum
 * de croissance of the same period. The 1,75 % reduction of the base of
 * earned income is not here: it is in CSS art. L136-2, I.
 */
export function csgMinimumWageFloor(input: { asOf: string; amountBeforeContributionCents: number; computedContributionCents: number; minimumWageCents: number }): Dated<CsgMinimumWageFloor> {
  const asOf = day(input.asOf)
  const { texte } = Csg.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const r = Csg.plancherSmic({
    dateAppreciationIn: asOf,
    montantAvantContributionIn: nonNegative(input.amountBeforeContributionCents, 'amountBeforeContributionCents'),
    contributionCalculeeIn: nonNegative(input.computedContributionCents, 'computedContributionCents'),
    salaireMinimumIn: nonNegative(input.minimumWageCents, 'minimumWageCents'),
  })
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [art('Code de la sécurité sociale, art. L136-1-2, II, 4°', CSG_IDS[texte.tag])],
    maximumContributionCents: cents(r.contributionMaximale),
    dueCents: cents(r.contributionDue),
    netCents: cents(r.montantNet),
  }
}

// Long-term capital gains at the impôt sur les sociétés (CGI art. 219, I, a to a sexies, and IV)

const IS_IDS: Versions<Is.Texte> = {
  Cgi219_2023: 'LEGIARTI000046868562',
  Cgi219_2026: 'LEGIARTI000053542939',
}

/**
 * What the gain comes from:
 * - venture_capital_units: units of FCPR, FPCI or shares of SCR held for five years at least (a; a ter), 15 %;
 * - venture_capital_eligible_part: the part of their distributions or gains that comes from shares held two years by a fund holding 5 % of the issuer (a sexies), 0 %;
 * - patent_income: the net result of CGI art. 238, on option (a, second paragraph), 10 %;
 * - listed_real_estate_shares: shares of listed real-estate companies (a, third paragraph; IV), 19 %;
 * - broadcasting_licence_shares: shares of companies holding a digital terrestrial television licence (a, fourth to sixth paragraphs), 25 %;
 * - participation_shares: titres de participation (a quinquies), 0 % and a share of costs of 12 % of the gross gains;
 * - high_cost_shares: shares costing 22 800 000 € at least without 5 % of the capital (a sexies-0), outside the regime;
 * - unlisted_real_estate_shares: shares of unlisted real-estate companies (a sexies-0 bis), outside the regime;
 * - non_cooperative_state_shares: shares of companies of a non-cooperative State or territory (a sexies-0 ter), outside the regime;
 * - other_asset: any other asset (a ter, a quater), outside the regime.
 */
export type LongTermGainKind =
  | 'venture_capital_units'
  | 'venture_capital_eligible_part'
  | 'patent_income'
  | 'listed_real_estate_shares'
  | 'broadcasting_licence_shares'
  | 'participation_shares'
  | 'high_cost_shares'
  | 'unlisted_real_estate_shares'
  | 'non_cooperative_state_shares'
  | 'other_asset'

const KINDS: Record<LongTermGainKind, Is.NatureGain> = {
  venture_capital_units: Is.NatureGain.PartsDeCapitalRisque(null),
  venture_capital_eligible_part: Is.NatureGain.FractionCapitalRisqueEligible(null),
  patent_income: Is.NatureGain.ResultatNetArticle238(null),
  listed_real_estate_shares: Is.NatureGain.TitresPreponderanceImmobiliereCotes(null),
  broadcasting_licence_shares: Is.NatureGain.TitresAutorisationAudiovisuelle(null),
  participation_shares: Is.NatureGain.TitresDeParticipation(null),
  high_cost_shares: Is.NatureGain.TitresPrixDeRevientEleve(null),
  unlisted_real_estate_shares: Is.NatureGain.TitresPreponderanceImmobiliereNonCotes(null),
  non_cooperative_state_shares: Is.NatureGain.TitresEtatNonCooperatif(null),
  other_asset: Is.NatureGain.AutreElementActif(null),
}

function kindOf(kind: LongTermGainKind): Is.NatureGain {
  const k = KINDS[kind]
  if (!k) throw new TypeError(`unknown kind of gain: ${String(kind)}`)
  return k
}

function isVersion(asOf: string): { version: string; sources: LawSource[] } | null {
  const { texte } = Is.texteApplicable({ dateAppreciationIn: day(asOf) })
  if (texte.tag === 'AucunTexte') return null
  return { version: texte.tag, sources: [art('CGI, art. 219, I, a à a sexies, et IV', IS_IDS[texte.tag])] }
}

export interface LongTermGainRate {
  /** False: the gain is part of the result taxed at the normal rate (or at the reduced rate of 219, I, b). */
  longTermRegime: boolean
  /** Rate of the separate taxation; the normal rate outside the regime. */
  rateBp: number
  /** Share of costs added to the ordinary result, on the gross gains (1 200 for titres de participation, else 0). */
  costShareBp: number
}

/** The rate of a long-term capital gain of a company at the impôt sur les sociétés, by what it comes from. `asOf` is the closing of the exercice. */
export function longTermGainRate(input: { asOf: string; kind: LongTermGainKind }): Dated<LongTermGainRate> {
  const nature = kindOf(input.kind)
  const v = isVersion(input.asOf)
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Is.tauxPlusValueLongTerme({ dateAppreciationIn: day(input.asOf), natureIn: nature })
  return { applicable: true, asOf: input.asOf, ...v, longTermRegime: r.regimeLongTerme, rateBp: basisPoints(r.taux), costShareBp: basisPoints(r.tauxQuotePart) }
}

/**
 * The rate of CGI art. 219, IV (19 %): gains of 221, 2, 223 F, 208 C, IV and
 * 208 C ter on real estate, the "autres plus-values imposables à 19 %" of the
 * 2065-SD (the long-term gains at 19 % are `longTermGainRate`, kind
 * listed_real_estate_shares). `asOf` is the closing of the exercice.
 */
export function article219IVRate(input: { asOf: string }): Dated<{ rateBp: number }> {
  const v = isVersion(input.asOf)
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Is.tauxPlusValueLongTerme({ dateAppreciationIn: day(input.asOf), natureIn: Is.NatureGain.AutreElementActif(null) })
  return { applicable: true, asOf: input.asOf, version: v.version, sources: [art('CGI, art. 219, IV', IS_IDS[v.version as keyof typeof IS_IDS])], rateBp: basisPoints(r.tauxDuIv) }
}

/**
 * The cost price from which shares that meet the conditions of the
 * parent-company regime other than the holding of 5 % of the capital leave
 * the long-term regime (CGI art. 219, I, a sexies-0: 22 800 000 €; such
 * shares are the kind high_cost_shares of `longTermGainRate`). `asOf` is the
 * closing of the exercice.
 */
export function highCostSharesThreshold(input: { asOf: string }): Dated<{ costPriceCents: number }> {
  const v = isVersion(input.asOf)
  if (!v) return { applicable: false, asOf: input.asOf }
  const r = Is.tauxPlusValueLongTerme({ dateAppreciationIn: day(input.asOf), natureIn: Is.NatureGain.TitresPrixDeRevientEleve(null) })
  return { applicable: true, asOf: input.asOf, ...v, costPriceCents: cents(r.prixDeRevientTitres) }
}

const LTL_IDS: Versions<Ltl.Texte> = {
  Cgi39quindecies1979_07_01: 'LEGIARTI000006307707',
  Cgi39quindecies1980_12_31: 'LEGIARTI000006307708',
  Cgi39quindecies1985_01_01: 'LEGIARTI000006307709',
  Cgi39quindecies1986_07_12: 'LEGIARTI000006307710',
  Cgi39quindecies1987_06_18: 'LEGIARTI000006307711',
  Cgi39quindecies1989_07_14: 'LEGIARTI000006307712',
  Cgi39quindecies1991_06_24: 'LEGIARTI000006307713',
  Cgi39quindecies1991_12_31: 'LEGIARTI000006307714',
  Cgi39quindecies2000_03_31: 'LEGIARTI000006307715',
  Cgi39quindecies2018_01_01: 'LEGIARTI000036428314',
}

/**
 * The number of exercices after the one where it arose on whose long-term
 * gains an excess of long-term losses can be set off (CGI art. 39
 * quindecies, I, 2: ten, in every version since 1979-07-01). `asOf` is the
 * closing of the exercice.
 */
export function longTermLossCarryForward(input: { asOf: string }): Dated<{ exercices: number }> {
  const { texte } = Ltl.texteApplicable({ dateAppreciationIn: day(input.asOf) })
  const r = Ltl.reportDesMoinsValues({ dateAppreciationIn: day(input.asOf) })
  if (!r.applicable || texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [art('CGI, art. 39 quindecies, I, 2', LTL_IDS[texte.tag])], exercices: Number(r.exercicesDeReport) }
}

export interface LongTermGainTax extends LongTermGainRate {
  /** Separate tax on the net gain, to the cent; 0 for a net loss or outside the regime. The rounding of the tax (CGI art. 1657) is the caller's. */
  separateTaxCents: number
  /** 12 % of the gross gains on titres de participation, due even when the net amount is a loss. */
  costShareCents: number
  /** What goes into the result taxed at the normal rate: the gain outside the regime (negative for a loss), or the share of costs. */
  normalRateBaseCents: number
}

/**
 * The separate taxation of a net long-term gain. `netGainCents` is the net
 * amount of the gains and losses of this kind (negative for a net loss),
 * after the caller's set-off of earlier losses; `grossGainsCents` the gross
 * amount of the gains on titres de participation (default: the net gain
 * when positive).
 */
export function longTermGainTax(input: { asOf: string; kind: LongTermGainKind; netGainCents: number; grossGainsCents?: number }): Dated<LongTermGainTax> {
  const nature = kindOf(input.kind)
  const v = isVersion(input.asOf)
  if (!v) return { applicable: false, asOf: input.asOf }
  const net = money(input.netGainCents, 'netGainCents')
  const gross = input.grossGainsCents === undefined ? (net > 0n ? net : 0n) : nonNegative(input.grossGainsCents, 'grossGainsCents')
  const asOf = day(input.asOf)
  const rate = Is.tauxPlusValueLongTerme({ dateAppreciationIn: asOf, natureIn: nature })
  const r = Is.impositionPlusValueLongTerme({ dateAppreciationIn: asOf, natureIn: nature, montantNetIn: net, plusValuesBrutesIn: gross })
  return {
    applicable: true,
    asOf: input.asOf,
    ...v,
    longTermRegime: r.regimeLongTerme,
    rateBp: basisPoints(r.taux),
    costShareBp: basisPoints(rate.tauxQuotePart),
    separateTaxCents: cents(r.impotSepare),
    costShareCents: cents(r.quotePartFraisEtCharges),
    normalRateBaseCents: cents(r.montantAuTauxNormal),
  }
}
