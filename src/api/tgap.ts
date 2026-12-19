/**
 * Taxe générale sur les activités polluantes (TGAP) and the taxes on waste
 * that replace its waste components:
 *
 * - who owes it (C. douanes art. 266 sexies until 30 March 2026, CGI art. 299
 *   from 31 March 2026) and the operations taxed on waste from 1 March 2026
 *   (CIBS art. L433-45 storage, L433-74 thermal treatment);
 * - the rates (C. douanes art. 266 nonies, then CGI art. 299 quater; CIBS art.
 *   L433-57, L433-58, L433-86, L433-88, L433-90). Most rates are indexed each
 *   year on inflation and the indexed rate is not in the text: then
 *   `rateGiven` is false, the rate is the base the text gives, and the
 *   amount is left out of the total;
 * - the declaration and payment calendar (C. douanes art. 266 undecies, then
 *   CGI art. 299 septies). The number, days and amounts of the instalments
 *   from 2020 are set by a regulation not held here.
 *
 * The day (asOf) is the day of the taxable event (reception, emission,
 * delivery). Amounts in cents.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, type Dated, type LawSource } from './common.js'
import * as Sexies from '../generated/Douanes_266_sexies.js'
import * as Nonies from '../generated/Douanes_266_nonies.js'
import * as Undecies from '../generated/Douanes_266_undecies.js'
import * as C299 from '../generated/Cgi_299.js'
import * as C299q from '../generated/Cgi_299_quater.js'
import * as C299s from '../generated/Cgi_299_septies.js'
import * as L45 from '../generated/Cibs_l433_45.js'
import * as L57 from '../generated/Cibs_l433_57.js'
import * as L58 from '../generated/Cibs_l433_58.js'
import * as L74 from '../generated/Cibs_l433_74.js'
import * as L86 from '../generated/Cibs_l433_86.js'
import * as L88 from '../generated/Cibs_l433_88.js'
import * as L90 from '../generated/Cibs_l433_90.js'

const unit: R.Unit = null

const IDS: Readonly<Record<string, string>> = {
  Douanes266sexies_2018_01_01: 'LEGIARTI000036426724', Douanes266sexies_2019_01_01: 'LEGIARTI000037986355', Douanes266sexies_2019_03_06: 'LEGIARTI000038211055', Douanes266sexies_2020_01_01: 'LEGIARTI000041469025', Douanes266sexies_2020_12_31: 'LEGIARTI000042910917', Douanes266sexies_2022_01_01: 'LEGIARTI000041599261', Douanes266sexies_2023_01_01: 'LEGIARTI000046869416', Douanes266sexies_2023_12_31: 'LEGIARTI000048847421', Douanes266sexies_2025_02_16: 'LEGIARTI000051217856', Douanes266sexies_2025_03_01: 'LEGIARTI000051251616', Douanes266sexies_2026_03_01: 'LEGIARTI000053562996',
  Douanes266nonies_2018_01_01: 'LEGIARTI000036426719', Douanes266nonies_2019_01_01: 'LEGIARTI000037986352', Douanes266nonies_2019_12_30: 'LEGIARTI000041469020', Douanes266nonies_2020_12_31: 'LEGIARTI000042910922', Douanes266nonies_2021_12_03: 'LEGIARTI000044399907', Douanes266nonies_2023_12_31: 'LEGIARTI000048847406', Douanes266nonies_2025_01_01: 'LEGIARTI000048856821', Douanes266nonies_2025_02_16: 'LEGIARTI000051217848', Douanes266nonies_2025_03_01: 'LEGIARTI000051251729', Douanes266nonies_2026_01_01: 'LEGIARTI000048857037', Douanes266nonies_2026_03_01: 'LEGIARTI000053593204',
  Douanes266undecies_2017_01_01: 'LEGIARTI000031827043', Douanes266undecies_2020_01_01: 'LEGIARTI000037993338', Douanes266undecies_2022_01_01: 'LEGIARTI000044872602',
  Cgi299_2026_03_31: 'LEGIARTI000053189804', Cgi299quater_2026_03_31: 'LEGIARTI000053189794',
  Cgi299septies_2026_03_31: 'LEGIARTI000053189817', Cgi299septies_2026_07_01: 'LEGIARTI000054374033', Cgi299septies_2027_01_01: 'LEGIARTI000053370868',
  Cibsl43345_2026_03_01: 'LEGIARTI000053562808', Cibsl43357_2026_03_01: 'LEGIARTI000053562773', Cibsl43358_2026_03_01: 'LEGIARTI000053562771',
  Cibsl43374_2026_03_01: 'LEGIARTI000053562716', Cibsl43386_2026_03_01: 'LEGIARTI000053562680', Cibsl43388_2026_03_01: 'LEGIARTI000053562676', Cibsl43390_2026_03_01: 'LEGIARTI000053562669',
}
const source = (label: string, tag: string): LawSource => {
  const id = IDS[tag] ?? IDS[tag.replace(/([a-z])(\d{4}_\d{2}_\d{2})$/, '$1_$2')]
  if (!id) throw new Error(`No LEGIARTI id for version ${tag}`)
  return art(label, id)
}
const quantityOf = (x: number, name: string): number => {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(`${name} must be a number at least 0, got ${x}`)
  return x
}
const number = (d: R.Decimal): number => Number(d.num) / Number(d.den)
const rateCentsOf = (d: R.Decimal): number => Math.round(number(d) * 100)
const amountOf = (quantity: number, rateCents: number): number => {
  const a = Math.round(quantity * rateCents)
  if (!Number.isSafeInteger(a)) throw new RangeError('Amount out of the safe integer range')
  return a
}
/** The TGAP moved from the customs code to the CGI on 31 March 2026. */
const CGI_FROM = '2026-03-31'

// Who owes it

export type TgapComponent = 'waste-reception' | 'waste-transfer' | 'radioactive-metallic-waste' | 'emissions' | 'lubricants' | 'washing-products' | 'extraction-materials'

/**
 * Whether a person owes the TGAP for a component on `asOf`: it carries on the
 * activity (active), an installation emits above the thresholds of the
 * decree (aboveThresholds, emissions), a waste installation is not used only
 * for the operator's own waste (ownWasteOnly). Waste components end on 1
 * March 2026 (taxes on waste, see wasteTaxLiability).
 */
export function tgapLiability(input: { asOf: string; component: TgapComponent; active: boolean; aboveThresholds?: boolean; ownWasteOnly?: boolean }): Dated<{ componentProvided: boolean; liable: boolean }> {
  const { asOf } = input
  const d = day(asOf)
  if (asOf >= CGI_FROM) {
    const { texte } = C299.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    const comp = ({ emissions: C299.Composante.Emissions, 'washing-products': C299.Composante.Lessives, 'extraction-materials': C299.Composante.MateriauxExtraction } as Record<string, ((u: R.Unit) => C299.Composante) | undefined>)[input.component]
    const sources = [source('CGI, art. 299', texte.tag)]
    if (!comp) return { applicable: true, asOf, version: texte.tag, sources, componentProvided: false, liable: false }
    const r = C299.redevable({ dateAppreciationIn: d, composanteIn: comp(unit), activiteIn: input.active, auDelaDesSeuilsIn: input.aboveThresholds ?? false })
    return { applicable: true, asOf, version: texte.tag, sources, componentProvided: true, liable: r.redevable }
  }
  const { texte } = Sexies.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const comp = {
    'waste-reception': Sexies.Composante.ReceptionDechets, 'waste-transfer': Sexies.Composante.TransfertDechets, 'radioactive-metallic-waste': Sexies.Composante.DechetsRadioactifsMetalliques,
    emissions: Sexies.Composante.Emissions, lubricants: Sexies.Composante.Lubrifiants, 'washing-products': Sexies.Composante.Lessives, 'extraction-materials': Sexies.Composante.MateriauxExtraction,
  }[input.component]
  const r = Sexies.redevable({ dateAppreciationIn: d, composanteIn: comp(unit), activiteIn: input.active, auDelaDesSeuilsIn: input.aboveThresholds ?? false, dechetsPropresIn: input.ownWasteOnly ?? false })
  return { applicable: true, asOf, version: texte.tag, sources: [source('C. douanes, art. 266 sexies', texte.tag)], componentProvided: r.composantePrevue, liable: r.redevable }
}

// Rates

export type TgapOperation =
  | 'storage-iso14001' | 'storage-biogas' | 'storage-bioreactor' | 'storage-biogas-bioreactor' | 'storage-other'
  | 'incineration-iso50001' | 'incineration-nox' | 'incineration-efficiency' | 'incineration-iso50001-nox' | 'incineration-iso50001-efficiency'
  | 'incineration-nox-efficiency' | 'incineration-iso50001-nox-efficiency' | 'incineration-sorting-residues' | 'incineration-other'
  | 'hazardous-thermal' | 'hazardous-storage'
  | 'sulphur-oxides' | 'hydrochloric-acid' | 'nitrous-oxide' | 'nitrogen-oxides' | 'volatile-organic-compounds' | 'dust'
  | 'arsenic' | 'selenium' | 'mercury' | 'benzene' | 'polycyclic-aromatic-hydrocarbons' | 'lead' | 'zinc' | 'chromium' | 'copper' | 'nickel' | 'cadmium' | 'vanadium'
  | 'lubricants' | 'washing-phosphate-under-5' | 'washing-phosphate-5-to-30' | 'washing-phosphate-over-30' | 'extraction-materials'

const NONIES: Record<TgapOperation, (u: R.Unit) => Nonies.Operation> = {
  'storage-iso14001': Nonies.Operation.StockageIso14001, 'storage-biogas': Nonies.Operation.StockageBiogaz, 'storage-bioreactor': Nonies.Operation.StockageBioreacteur,
  'storage-biogas-bioreactor': Nonies.Operation.StockageBiogazBioreacteur, 'storage-other': Nonies.Operation.StockageAutre,
  'incineration-iso50001': Nonies.Operation.IncinerationIso50001, 'incineration-nox': Nonies.Operation.IncinerationNox, 'incineration-efficiency': Nonies.Operation.IncinerationRendement,
  'incineration-iso50001-nox': Nonies.Operation.IncinerationIso50001Nox, 'incineration-iso50001-efficiency': Nonies.Operation.IncinerationIso50001Rendement,
  'incineration-nox-efficiency': Nonies.Operation.IncinerationNoxRendement, 'incineration-iso50001-nox-efficiency': Nonies.Operation.IncinerationIso50001NoxRendement,
  'incineration-sorting-residues': Nonies.Operation.IncinerationTriPerformant, 'incineration-other': Nonies.Operation.IncinerationAutre,
  'hazardous-thermal': Nonies.Operation.DangereuxTraitementThermique, 'hazardous-storage': Nonies.Operation.DangereuxStockage,
  'sulphur-oxides': Nonies.Operation.OxydesDeSoufre, 'hydrochloric-acid': Nonies.Operation.AcideChlorhydrique, 'nitrous-oxide': Nonies.Operation.ProtoxydeDAzote,
  'nitrogen-oxides': Nonies.Operation.OxydesDAzote, 'volatile-organic-compounds': Nonies.Operation.ComposesOrganiquesVolatils, dust: Nonies.Operation.Poussieres,
  arsenic: Nonies.Operation.Arsenic, selenium: Nonies.Operation.Selenium, mercury: Nonies.Operation.Mercure, benzene: Nonies.Operation.Benzene,
  'polycyclic-aromatic-hydrocarbons': Nonies.Operation.HydrocarburesAromatiquesPolycycliques, lead: Nonies.Operation.Plomb, zinc: Nonies.Operation.Zinc,
  chromium: Nonies.Operation.Chrome, copper: Nonies.Operation.Cuivre, nickel: Nonies.Operation.Nickel, cadmium: Nonies.Operation.Cadmium, vanadium: Nonies.Operation.Vanadium,
  lubricants: Nonies.Operation.Lubrifiants, 'washing-phosphate-under-5': Nonies.Operation.LessivesMoinsDe5, 'washing-phosphate-5-to-30': Nonies.Operation.LessivesDe5A30,
  'washing-phosphate-over-30': Nonies.Operation.LessivesPlusDe30, 'extraction-materials': Nonies.Operation.MateriauxExtraction,
}
const QUATER: Partial<Record<TgapOperation, (u: R.Unit) => C299q.Operation>> = {
  'nitrous-oxide': C299q.Operation.ProtoxydeDAzote, 'nitrogen-oxides': C299q.Operation.OxydesDAzote, 'volatile-organic-compounds': C299q.Operation.ComposesOrganiquesVolatils,
  dust: C299q.Operation.Poussieres, arsenic: C299q.Operation.Arsenic, selenium: C299q.Operation.Selenium, mercury: C299q.Operation.Mercure, benzene: C299q.Operation.Benzene,
  'polycyclic-aromatic-hydrocarbons': C299q.Operation.HydrocarburesAromatiquesPolycycliques, lead: C299q.Operation.Plomb, zinc: C299q.Operation.Zinc, chromium: C299q.Operation.Chrome,
  copper: C299q.Operation.Cuivre, nickel: C299q.Operation.Nickel, cadmium: C299q.Operation.Cadmium, vanadium: C299q.Operation.Vanadium,
  'washing-phosphate-under-5': C299q.Operation.LessivesMoinsDe5, 'washing-phosphate-5-to-30': C299q.Operation.LessivesDe5A30,
  'washing-phosphate-over-30': C299q.Operation.LessivesPlusDe30, 'extraction-materials': C299q.Operation.MateriauxExtraction,
}

export interface TgapLine {
  operation: TgapOperation
  quantity: number
  /** The version applied has a rate for the operation. */
  provided: boolean
  /** The rate is the year's (false when indexed each year: the rate is then the base of the text). */
  rateGiven: boolean
  /** Euros per unit, in cents (0 when not provided). */
  rateCents: number
  unit: 'tonne' | 'kilogram'
  /** quantity × rate; null when the rate is not given. */
  amountCents: number | null
  /** quantity × the rate of the text, given or base. */
  baseAmountCents: number
}

/**
 * The TGAP of the components on `asOf`: per operation (quantity in tonnes,
 * or kilograms for metals, benzene and PAH) the rate, its unit and the
 * amount; the total of the amounts whose rate the text gives (complete when
 * every rate is given) and the annual minimum per waste installation (450 €
 * until 1 March 2026).
 */
export function tgap(input: { asOf: string; components: { operation: TgapOperation; quantity: number }[] }): Dated<{ lines: TgapLine[]; totalCents: number; complete: boolean; minimumPerInstallationCents: number }> {
  const { asOf } = input
  const d = day(asOf)
  const lines: TgapLine[] = []
  let version: string
  let sources: LawSource[]
  let minimumPerInstallationCents = 0
  if (asOf >= CGI_FROM) {
    const { texte } = C299q.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    version = texte.tag
    sources = [source('CGI, art. 299 quater', texte.tag)]
    for (const c of input.components) {
      const quantity = quantityOf(c.quantity, 'quantity')
      const op = QUATER[c.operation]
      if (!op) { lines.push({ operation: c.operation, quantity, provided: false, rateGiven: false, rateCents: 0, unit: 'tonne', amountCents: null, baseAmountCents: 0 }); continue }
      const r = C299q.tarifTgap({ dateAppreciationIn: d, operationIn: op(unit) })
      const rateCents = rateCentsOf(r.quotite)
      lines.push({ operation: c.operation, quantity, provided: r.prevu, rateGiven: r.tarifDonne, rateCents, unit: r.unite.tag === 'Kilogramme' ? 'kilogram' : 'tonne', amountCents: r.tarifDonne ? amountOf(quantity, rateCents) : null, baseAmountCents: amountOf(quantity, rateCents) })
    }
  } else {
    const { texte } = Nonies.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    version = texte.tag
    sources = [source('C. douanes, art. 266 nonies', texte.tag)]
    for (const c of input.components) {
      const quantity = quantityOf(c.quantity, 'quantity')
      const r = Nonies.tarifTgap({ dateAppreciationIn: d, operationIn: NONIES[c.operation](unit) })
      const rateCents = rateCentsOf(r.quotite)
      minimumPerInstallationCents = cents(r.montantMinimal)
      lines.push({ operation: c.operation, quantity, provided: r.prevu, rateGiven: r.tarifDonne, rateCents, unit: r.unite.tag === 'Kilogramme' ? 'kilogram' : 'tonne', amountCents: r.tarifDonne ? amountOf(quantity, rateCents) : null, baseAmountCents: amountOf(quantity, rateCents) })
    }
    if (input.components.length === 0) minimumPerInstallationCents = cents(Nonies.tarifTgap({ dateAppreciationIn: d, operationIn: Nonies.Operation.StockageAutre(unit) }).montantMinimal)
  }
  const totalCents = lines.reduce((s, l) => s + (l.amountCents ?? 0), 0)
  if (!Number.isSafeInteger(totalCents)) throw new RangeError('TGAP total out of the safe integer range')
  return { applicable: true, asOf, version, sources, lines, totalCents, complete: lines.every((l) => l.provided && l.rateGiven), minimumPerInstallationCents }
}

// Calendar

export type TgapReturn = 'annual-tgap-return' | 'vat-return-april' | 'vat-return-q1-or-april' | 'vat-annual-return' | 'collection-office'

/**
 * Where and by when the TGAP that became due on `asOf` is declared, and
 * how it is paid: the annual TGAP return by 31 May of the next year with
 * three instalments (31 May, 31 July, 31 October) until 2019, and for the
 * waste components until 2020; then with the VAT return (normal regime:
 * the one filed for the month after the first quarter, or from 2022 for the
 * first quarter; simplified regime: the annual return of the exercice; from
 * 2027, every VAT payer with the first quarter return), else at the
 * collection office by 25 April of the next year; at most three instalments
 * on the terms of a regulation not held here.
 */
export function tgapCalendar(input: { asOf: string; vatRegime: 'normal' | 'simplified' | 'none'; waste?: boolean }): Dated<{ return: TgapReturn; dueOn: string | null; instalmentsDueOn: string[]; maxInstalments: number; instalmentsByRegulation: boolean }> {
  const { asOf } = input
  const d = day(asOf)
  if (asOf >= CGI_FROM) {
    const { texte } = C299s.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    const regime = { normal: C299s.RegimeTva.ReelNormal, simplified: C299s.RegimeTva.ReelSimplifie, none: C299s.RegimeTva.AutreCas }[input.vatRegime]
    const r = C299s.declaration({ dateAppreciationIn: d, regimeTvaIn: regime(unit) })
    const ret = ({ TvaPremierTrimestreOuAvril: 'vat-return-q1-or-april', TvaAnnuelle: 'vat-annual-return', ServiceDeRecouvrement: 'collection-office' } as const)[r.support.tag]
    return { applicable: true, asOf, version: texte.tag, sources: [source('CGI, art. 299 septies', texte.tag)], return: ret, dueOn: r.dateLimite.tag === 'Present' ? iso(r.dateLimite.value) : null, instalmentsDueOn: [], maxInstalments: Number(r.nombreMaximalAcomptes), instalmentsByRegulation: r.acomptesReglementaires }
  }
  const { texte } = Undecies.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const regime = { normal: Undecies.RegimeTva.ReelNormal, simplified: Undecies.RegimeTva.ReelSimplifie, none: Undecies.RegimeTva.AutreCas }[input.vatRegime]
  const r = Undecies.declaration({ dateAppreciationIn: d, regimeTvaIn: regime(unit), dechetsIn: input.waste ?? false })
  const ret = ({ DeclarationAnnuelle: 'annual-tgap-return', TvaAvril: 'vat-return-april', TvaPremierTrimestreOuAvril: 'vat-return-q1-or-april', TvaAnnuelle: 'vat-annual-return', ServiceDeRecouvrement: 'collection-office' } as const)[r.support.tag]
  return { applicable: true, asOf, version: texte.tag, sources: [source('C. douanes, art. 266 undecies', texte.tag)], return: ret, dueOn: r.dateLimite.tag === 'Present' ? iso(r.dateLimite.value) : null, instalmentsDueOn: r.acomptes.map(iso), maxInstalments: Number(r.nombreMaximalAcomptes), instalmentsByRegulation: r.acomptesReglementaires }
}

// Taxes on waste (CIBS, from 1 March 2026)

export interface WasteTaxOperation {
  tonnes: number
  /** Cross-border transfer (2°) rather than a reception in France (1°). */
  transfer?: boolean
  hazardous?: boolean
  irregular?: boolean
  /** Exempted under L433-46 / L433-75 (not when irregular). */
  exempt?: boolean
  /** Thermal treatment: the energy performance of the installation, in % (deemed nil when irregular). */
  performancePercent?: number
  /** Thermal treatment: residues of an efficient sorting (L433-89), taxed under L433-90. */
  sortingResidue?: boolean
}

export interface WasteTaxLine {
  tonnes: number
  taxed: boolean
  rateGiven: boolean
  /** Euros per tonne, in cents: the tariff and the surcharge of an irregular operation. */
  rateCents: number
  surchargeCents: number
  /** tonnes × (rate + surcharge); null when the rate or the surcharge is indexed (not in the text). */
  amountCents: number | null
}

/**
 * The tax on the storage or the thermal treatment of waste on `asOf` (CIBS,
 * from 1 March 2026), operation by operation: taxed or not, the tariff of
 * the year, the surcharge of an irregular operation (200 € per tonne in
 * 2026) and the amount; the total of the amounts the text gives.
 */
export function wasteTax(input: { asOf: string; kind: 'storage' | 'thermal'; operations: WasteTaxOperation[] }): Dated<{ lines: WasteTaxLine[]; totalCents: number; complete: boolean }> {
  const { asOf } = input
  const d = day(asOf)
  const storage = input.kind === 'storage'
  const t = (storage ? L45 : L74).texteApplicable({ dateAppreciationIn: d }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf }
  const tags = new Set<string>([t.tag])
  const lines: WasteTaxLine[] = []
  for (const o of input.operations) {
    const tonnes = quantityOf(o.tonnes, 'tonnes')
    const irregular = o.irregular ?? false
    const op = o.transfer ? 'TransfertTransfrontalier' : 'Reception'
    const taxed = storage
      ? L45.operationTaxee({ dateAppreciationIn: d, operationIn: L45.Operation[op](unit), exempteeIn: (o.exempt ?? false) && !irregular }).taxee
      : L74.operationTaxee({ dateAppreciationIn: d, operationIn: L74.Operation[op](unit), exempteeIn: (o.exempt ?? false) && !irregular }).taxee
    let rate: { quotite: R.Decimal; tarifDonne: boolean }
    let maj: { majoration: R.Decimal; majorationDonnee: boolean }
    if (storage) {
      const r = L57.tarifStockage({ dateAppreciationIn: d, dangereuxIn: o.hazardous ?? false })
      tags.add(L57.texteApplicable({ dateAppreciationIn: d }).texte.tag)
      rate = r
      maj = L58.majoration({ dateAppreciationIn: d, irreguliereIn: irregular })
      tags.add(L58.texteApplicable({ dateAppreciationIn: d }).texte.tag)
    } else {
      if ((o.sortingResidue ?? false) && !irregular && !(o.hazardous ?? false) && (o.performancePercent ?? 0) >= 70) {
        rate = L90.tarifResidusDeTri({ dateAppreciationIn: d })
        tags.add(L90.texteApplicable({ dateAppreciationIn: d }).texte.tag)
      } else {
        const perf = irregular ? 0 : quantityOf(o.performancePercent ?? 0, 'performancePercent')
        rate = L86.tarifTraitementThermique({ dateAppreciationIn: d, dangereuxIn: o.hazardous ?? false, performanceIn: R.Decimal.of(String(perf)) })
        tags.add(L86.texteApplicable({ dateAppreciationIn: d }).texte.tag)
      }
      maj = L88.majoration({ dateAppreciationIn: d, irreguliereIn: irregular })
      tags.add(L88.texteApplicable({ dateAppreciationIn: d }).texte.tag)
    }
    const rateCents = rateCentsOf(rate.quotite)
    const surchargeCents = rateCentsOf(maj.majoration)
    const given = rate.tarifDonne && maj.majorationDonnee
    lines.push({ tonnes, taxed, rateGiven: given, rateCents: taxed ? rateCents : 0, surchargeCents: taxed ? surchargeCents : 0, amountCents: !taxed ? 0 : given ? amountOf(tonnes, rateCents + surchargeCents) : null })
  }
  const label = (tag: string): string => `CIBS, art. L433-${tag.slice(8, 10)}`
  const totalCents = lines.reduce((s, l) => s + (l.amountCents ?? 0), 0)
  if (!Number.isSafeInteger(totalCents)) throw new RangeError('Waste tax total out of the safe integer range')
  return { applicable: true, asOf, version: [...tags].join(' '), sources: [...tags].map((tag) => source(label(tag), tag)), lines, totalCents, complete: lines.every((l) => l.amountCents !== null) }
}
