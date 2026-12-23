/**
 * Taxe générale sur les activités polluantes (TGAP) and the taxes on waste
 * that replace its waste components:
 *
 * - who owes it (C. douanes art. 266 sexies until 30 March 2026, CGI art. 299
 *   from 31 March 2026) and the operations taxed on waste from 1 March 2026
 *   (CIBS art. L433-45 storage, L433-74 thermal treatment);
 * - the rates (C. douanes art. 266 nonies, then CGI art. 299 quater; CIBS art.
 *   L433-57, L433-58, L433-86, L433-88, L433-90). Most rates are indexed each
 *   year on inflation and the indexed rate is not in the code: for 2026 the
 *   arrêté du 13 décembre 2022 (art. 10-13, 10-14, 10-16) states it, and it
 *   is applied; otherwise `rateGiven` is false, the rate is the base the
 *   text gives, and the amount is left out of the total;
 * - the components each operation belongs to (tgapOperationComponents);
 * - the declaration and payment calendar (C. douanes art. 266 undecies, then
 *   CGI art. 299 septies) and, from 2020, the single instalment, its amount
 *   and its day (décret n° 2020-442, art. 5 to 7: tgapInstalment);
 * - the calendar of the taxes on waste from 1 March 2026: paid by
 *   instalments (CIBS art. L433-70, L433-103), declared on the common return
 *   of the taxes on goods and services (D161-27, A161-28): wasteTaxCalendar.
 *
 * The day (asOf) is the day of the taxable event (reception, emission,
 * delivery). Amounts in cents.
 */

import * as R from '@kledg/catala-runtime'
import { art, cents, day, iso, money, type Dated, type LawSource } from '../commun/common.js'
import * as Sexies from '../../generated/Douanes_266_sexies.js'
import * as Nonies from '../../generated/Douanes_266_nonies.js'
import * as Undecies from '../../generated/Douanes_266_undecies.js'
import * as C299 from '../../generated/Cgi_299.js'
import * as C299q from '../../generated/Cgi_299_quater.js'
import * as C299s from '../../generated/Cgi_299_septies.js'
import * as L45 from '../../generated/Cibs_l433_45.js'
import * as L57 from '../../generated/Cibs_l433_57.js'
import * as L58 from '../../generated/Cibs_l433_58.js'
import * as L74 from '../../generated/Cibs_l433_74.js'
import * as L86 from '../../generated/Cibs_l433_86.js'
import * as L88 from '../../generated/Cibs_l433_88.js'
import * as L90 from '../../generated/Cibs_l433_90.js'
import * as L70 from '../../generated/Cibs_l433_70.js'
import * as L103 from '../../generated/Cibs_l433_103.js'
import * as A1013 from '../../generated/Arrete_2022_12_13_820130_10_13.js'
import * as A1014 from '../../generated/Arrete_2022_12_13_820130_10_14.js'
import * as A1016 from '../../generated/Arrete_2022_12_13_820130_10_16.js'
import * as D5 from '../../generated/Decret_2020_442_5.js'
import * as D6 from '../../generated/Decret_2020_442_6.js'
import * as D7 from '../../generated/Decret_2020_442_7.js'
import * as FilingPeriod from '../../generated/Cibs_d161_27.js'
import { vatReturnDueDate, type FilingPeriodKind } from '../tva/echeances.js'

const unit: R.Unit = null

const IDS: Readonly<Record<string, string>> = {
  Douanes266sexies_2018_01_01: 'LEGIARTI000036426724', Douanes266sexies_2019_01_01: 'LEGIARTI000037986355', Douanes266sexies_2019_03_06: 'LEGIARTI000038211055', Douanes266sexies_2020_01_01: 'LEGIARTI000041469025', Douanes266sexies_2020_12_31: 'LEGIARTI000042910917', Douanes266sexies_2022_01_01: 'LEGIARTI000041599261', Douanes266sexies_2023_01_01: 'LEGIARTI000046869416', Douanes266sexies_2023_12_31: 'LEGIARTI000048847421', Douanes266sexies_2025_02_16: 'LEGIARTI000051217856', Douanes266sexies_2025_03_01: 'LEGIARTI000051251616', Douanes266sexies_2026_03_01: 'LEGIARTI000053562996',
  Douanes266nonies_2018_01_01: 'LEGIARTI000036426719', Douanes266nonies_2019_01_01: 'LEGIARTI000037986352', Douanes266nonies_2019_12_30: 'LEGIARTI000041469020', Douanes266nonies_2020_12_31: 'LEGIARTI000042910922', Douanes266nonies_2021_12_03: 'LEGIARTI000044399907', Douanes266nonies_2023_12_31: 'LEGIARTI000048847406', Douanes266nonies_2025_01_01: 'LEGIARTI000048856821', Douanes266nonies_2025_02_16: 'LEGIARTI000051217848', Douanes266nonies_2025_03_01: 'LEGIARTI000051251729', Douanes266nonies_2026_01_01: 'LEGIARTI000048857037', Douanes266nonies_2026_03_01: 'LEGIARTI000053593204',
  Douanes266undecies_2017_01_01: 'LEGIARTI000031827043', Douanes266undecies_2020_01_01: 'LEGIARTI000037993338', Douanes266undecies_2022_01_01: 'LEGIARTI000044872602',
  Cgi299_2026_03_31: 'LEGIARTI000053189804', Cgi299quater_2026_03_31: 'LEGIARTI000053189794',
  Cgi299septies_2026_03_31: 'LEGIARTI000053189817', Cgi299septies_2026_07_01: 'LEGIARTI000054374033', Cgi299septies_2027_01_01: 'LEGIARTI000053370868',
  Cibsl43345_2026_03_01: 'LEGIARTI000053562808', Cibsl43357_2026_03_01: 'LEGIARTI000053562773', Cibsl43358_2026_03_01: 'LEGIARTI000053562771',
  Cibsl43374_2026_03_01: 'LEGIARTI000053562716', Cibsl43386_2026_03_01: 'LEGIARTI000053562680', Cibsl43388_2026_03_01: 'LEGIARTI000053562676', Cibsl43390_2026_03_01: 'LEGIARTI000053562669',
  Cibsl43370_2026_03_01: 'LEGIARTI000053562736', Cibsl433103_2026_03_01: 'LEGIARTI000053562634',
  Arrete202212138201301013_2026_01_29: 'LEGIARTI000053409982', Arrete202212138201301013_2026_03_31: 'LEGIARTI000053410170',
  Arrete202212138201301014_2026_01_29: 'LEGIARTI000053409984', Arrete202212138201301014_2026_03_31: 'LEGIARTI000053410211',
  Arrete202212138201301016_2026_01_29: 'LEGIARTI000053409988', Arrete202212138201301016_2026_03_31: 'LEGIARTI000053410265',
  Decret20204425_2020_04_19: 'LEGIARTI000041808958', Decret20204425_2026_03_31: 'LEGIARTI000053189919',
  Decret20204426_2020_04_19: 'LEGIARTI000041808956', Decret20204426_2021_04_18: 'LEGIARTI000043394048', Decret20204426_2026_03_31: 'LEGIARTI000053189968',
  Decret20204427_2020_04_19: 'LEGIARTI000041808960', Decret20204427_2021_04_18: 'LEGIARTI000043394044', Decret20204427_2022_01_01: 'LEGIARTI000044948905',
}
const ARRETE = 'Arrêté du 13 décembre 2022 constatant divers tarifs, art.'
const DECRET = 'Décret n° 2020-442 du 16 avril 2020, art.'

/**
 * The 2026 rate the arrêté du 13 décembre 2022 states for an operation of
 * 266 nonies or 299 quater (art. 10-13 storage, 10-14 thermal treatment,
 * 10-16 the B table): read for any taxable event of 2026, even before its
 * publication on 29 January 2026. Null when the arrêté states none.
 */
function statedRate(d: R.CDate, op: Nonies.Operation): { rateCents: number; tag: string; label: string } | null {
  for (const [m, n] of [[A1013, '10-13'], [A1014, '10-14'], [A1016, '10-16']] as const) {
    const r = m.tarifDeLAnnee({ dateAppreciationIn: d, operationIn: op })
    if (r.constate) return { rateCents: rateCentsOf(r.tarif), tag: r.texte.tag, label: `${ARRETE} ${n}` }
  }
  return null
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
  /** The rate is the year's: given by the code, or stated by the arrêté for 2026 (false when indexed and not stated: the rate is then the base of the text). */
  rateGiven: boolean
  /** Euros per unit, in cents (0 when not provided): the stated rate when the arrêté gives one, else the figure of the code. */
  rateCents: number
  unit: 'tonne' | 'kilogram'
  /** quantity × rate; null when the rate is not given. */
  amountCents: number | null
  /** quantity × the figure of the code (266 nonies or 299 quater), given or base. */
  baseAmountCents: number
}

/**
 * The TGAP of the components on `asOf`: per operation (quantity in tonnes,
 * or kilograms for metals, benzene and PAH) the rate, its unit and the
 * amount; the total of the amounts whose rate is given (complete when every
 * rate is given) and the annual minimum per waste installation (450 € until
 * 1 March 2026). For a 2026 event an indexed rate is the one the arrêté du
 * 13 décembre 2022 states (66,20 € per tonne for storage, for example),
 * with the arrêté in the sources and its version tag after the code's.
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
      const baseCents = rateCentsOf(r.quotite)
      const stated = r.prevu && !r.tarifDonne ? statedRate(d, NONIES[c.operation](unit)) : null
      if (stated) { sources.push(source(stated.label, stated.tag)); version += ` ${stated.tag}` }
      const given = r.tarifDonne || stated !== null
      const rateCents = stated ? stated.rateCents : baseCents
      lines.push({ operation: c.operation, quantity, provided: r.prevu, rateGiven: given, rateCents, unit: r.unite.tag === 'Kilogramme' ? 'kilogram' : 'tonne', amountCents: given ? amountOf(quantity, rateCents) : null, baseAmountCents: amountOf(quantity, baseCents) })
    }
  } else {
    const { texte } = Nonies.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    version = texte.tag
    sources = [source('C. douanes, art. 266 nonies', texte.tag)]
    for (const c of input.components) {
      const quantity = quantityOf(c.quantity, 'quantity')
      const r = Nonies.tarifTgap({ dateAppreciationIn: d, operationIn: NONIES[c.operation](unit) })
      const baseCents = rateCentsOf(r.quotite)
      minimumPerInstallationCents = cents(r.montantMinimal)
      const stated = r.prevu && !r.tarifDonne ? statedRate(d, NONIES[c.operation](unit)) : null
      if (stated) { sources.push(source(stated.label, stated.tag)); version += ` ${stated.tag}` }
      const given = r.tarifDonne || stated !== null
      const rateCents = stated ? stated.rateCents : baseCents
      lines.push({ operation: c.operation, quantity, provided: r.prevu, rateGiven: given, rateCents, unit: r.unite.tag === 'Kilogramme' ? 'kilogram' : 'tonne', amountCents: given ? amountOf(quantity, rateCents) : null, baseAmountCents: amountOf(quantity, baseCents) })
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

// Components of the operations

const SEXIES_COMPONENT: Record<string, TgapComponent> = {
  ReceptionDechets: 'waste-reception', TransfertDechets: 'waste-transfer', DechetsRadioactifsMetalliques: 'radioactive-metallic-waste',
  Emissions: 'emissions', Lubrifiants: 'lubricants', Lessives: 'washing-products', MateriauxExtraction: 'extraction-materials',
}
const C299_COMPONENT: Record<string, TgapComponent> = { Emissions: 'emissions', Lessives: 'washing-products', MateriauxExtraction: 'extraction-materials' }

/**
 * The components of the TGAP (C. douanes art. 266 sexies, then CGI art.
 * 299) an operation of the tariff table belongs to on `asOf`: the waste of
 * the A and the first two lines of the B, « réceptionnés » in an
 * installation or « transférés » to one in another State, to the reception
 * and the transfer of waste; the substances emitted into the air to the
 * emissions; lubricants, washing products and extraction materials to their
 * own. `provided` says whether the table has a rate for it on that day
 * (tgap). Before 2018: not applicable; from 31 March 2026 only the
 * operations of CGI art. 299 quater (others: no component).
 */
export function tgapOperationComponents(input: { asOf: string; operation: TgapOperation }): Dated<{ components: TgapComponent[]; provided: boolean }> {
  const { asOf } = input
  const d = day(asOf)
  if (asOf >= CGI_FROM) {
    const { texte } = C299q.texteApplicable({ dateAppreciationIn: d })
    if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
    const op = QUATER[input.operation]
    const sources = [source('CGI, art. 299 quater', texte.tag)]
    if (!op) return { applicable: true, asOf, version: texte.tag, sources, components: [], provided: false }
    const r = C299q.composanteDeLOperation({ dateAppreciationIn: d, operationIn: op(unit) })
    return { applicable: true, asOf, version: texte.tag, sources, components: r.prevue ? [C299_COMPONENT[r.composante.tag]!] : [], provided: C299q.tarifTgap({ dateAppreciationIn: d, operationIn: op(unit) }).prevu }
  }
  const { texte } = Nonies.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const op = NONIES[input.operation](unit)
  const r = Nonies.composantesDeLOperation({ dateAppreciationIn: d, operationIn: op })
  return { applicable: true, asOf, version: texte.tag, sources: [source('C. douanes, art. 266 nonies', texte.tag)], components: r.composantes.map((c) => SEXIES_COMPONENT[c.tag]!), provided: Nonies.tarifTgap({ dateAppreciationIn: d, operationIn: op }).prevu }
}

// Instalment (décret n° 2020-442, art. 5 to 7)

export interface TgapInstalmentComponent {
  component: TgapComponent
  /** Amount of the component that became due in the previous year. */
  previousYearCents: number
  /** The payer reduces the value of the component (art. 6, III) to this amount. */
  reducedToCents?: number
  /** Amount finally due for the component, once known (to check the reduction). */
  finalCents?: number
}

export interface TgapInstalmentLine {
  component: TgapComponent
  /** Previous year's amount × (1 + the 1 bis rate), to the cent. */
  valueCents: number
  /** The component counts in the instalment (not the oils one until 17 April 2021). */
  counted: boolean
  paidCents: number
  /** The reduction is admitted: the final amount is not more than 20 % above the reduced value. */
  reductionAdmitted: boolean
  /** Base of the late interest (CGI art. 1727) and the surcharge (art. 1731) when the reduction is not admitted. */
  penaltyBaseCents: number
}

/**
 * The instalment of the TGAP paid in `year` (décret n° 2020-442, from 19
 * April 2020): one instalment (art. 5), none on a cessation before its day,
 * the tax of the year being then established at once and declared with VAT
 * or within sixty days; its amount, the sum over the components of the
 * previous year's amount raised by the rate of the 1 bis of 266 nonies
 * (then 299 quater), that is the inflation of the year, not in the text:
 * `inflationRate` (art. 6), with the reductions and their penalty base; its
 * day by the VAT regime (art. 7): normal regime, with the VAT return filed
 * in October (the annex to the September return in 2020); simplified, by 24
 * October; others, by 25 October. `asOf` is the day of the payment.
 */
export function tgapInstalment(input: { asOf: string; year: number; vatRegime: 'normal' | 'simplified' | 'none'; inflationRate: number; components: TgapInstalmentComponent[]; cessationBeforeInstalment?: boolean }): Dated<{
  count: number
  establishedAtOnce: boolean
  fallbackDays: number
  lines: TgapInstalmentLine[]
  instalmentCents: number
  withoutReductionCents: number
  dueBy: string
  /** False for the normal regime: the day is the one of the VAT return filed in October (dueBy is then 31 October, the bound of that month). */
  dayFixed: boolean
  with: 'september-vat-return-annex' | 'form-by-october-vat-return-deadline' | 'form-by-date'
}> {
  const { asOf } = input
  const d = day(asOf)
  const { texte } = D6.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  if (!Number.isInteger(input.year)) throw new RangeError(`year must be a whole year, got ${input.year}`)
  if (!Number.isFinite(input.inflationRate) || input.inflationRate < 0) throw new RangeError(`inflationRate must be a number at least 0, got ${input.inflationRate}`)
  const n = D5.nombreDAcomptes({ dateAppreciationIn: d, cessationAvantLaDateDeLAcompteIn: input.cessationBeforeInstalment ?? false })
  const r = D6.acompte({
    dateAppreciationIn: d,
    tauxDu1BisIn: R.Decimal.of(String(input.inflationRate)),
    composantesIn: input.components.map((c) => ({
      montantAnneePrecedente: money(c.previousYearCents, 'previousYearCents'),
      porteSurLesHuiles: c.component === 'lubricants',
      minoree: c.reducedToCents !== undefined,
      valeurMinoree: money(c.reducedToCents ?? 0, 'reducedToCents'),
      montantFinalementDu: money(c.finalCents ?? 0, 'finalCents'),
    })),
  })
  const v = D7.versementDeLAcompte({ dateAppreciationIn: d, anneeIn: BigInt(input.year), regimeIn: { normal: D7.Regime.ReelNormal, simplified: D7.Regime.ReelSimplifie, none: D7.Regime.AutresCas }[input.vatRegime](unit) })
  const none = n.nombreDAcomptes === 0n
  const lines = r.valeurs.map((x, i) => ({ component: input.components[i]!.component, valueCents: cents(x.valeur), counted: x.compteDansLAcompte, paidCents: none ? 0 : cents(x.verse), reductionAdmitted: x.minorationAdmise, penaltyBaseCents: none ? 0 : cents(x.baseDesPenalites) }))
  const tags = [n.texte.tag, r.texte.tag, v.texte.tag]
  return {
    applicable: true, asOf, version: tags.join(' '),
    sources: tags.filter((t) => t !== 'AucunTexte').map((t) => source(`${DECRET} ${t.slice(13, 14)}`, t)),
    count: Number(n.nombreDAcomptes), establishedAtOnce: n.etablieImmediatement, fallbackDays: Number(n.delaiADefautEnJours),
    lines, instalmentCents: none ? 0 : cents(r.acompte), withoutReductionCents: none ? 0 : cents(r.acompteSansMinoration),
    dueBy: iso(v.dateLimite), dayFixed: v.dateFixee,
    with: ({ AnnexeALaDeclarationDeSeptembre: 'september-vat-return-annex', FormulaireAvantLaDateLimiteDeLaDeclarationDOctobre: 'form-by-october-vat-return-deadline', FormulaireADate: 'form-by-date' } as const)[v.modalite.tag],
  }
}

// Calendar of the taxes on waste (from 1 March 2026)

export type CibsWasteRegime = 'monthly' | 'quarterly' | 'agricultural' | 'simplified' | 'annual'

/**
 * How the tax on the storage or the thermal treatment of waste that becomes
 * due on `asOf` is declared and paid (CIBS, from 1 March 2026): paid by
 * instalments (L433-70, L433-103), whose number, days and amounts a decree
 * sets (L172-3, D172-2), not held (`instalmentsByRegulation`); declared on
 * the common return of the taxes on goods and services for the period of
 * the payer's regime (D161-27) and due on the day of A161-28 for that
 * period (`periodEnd`, last day of the period; `filingDay` from 15 to 24 for
 * the monthly or quarterly regime, `exerciceEnd` for the simplified one).
 */
export function wasteTaxCalendar(input: { asOf: string; kind: 'storage' | 'thermal'; regime: CibsWasteRegime; periodEnd: string; exerciceEnd?: string; filingDay?: number }): Dated<{
  paidByInstalments: boolean
  instalmentsByRegulation: boolean
  period: 'calendar_month' | 'calendar_quarter' | 'calendar_year' | 'exercice'
  dueOn: string | null
}> {
  const { asOf } = input
  const d = day(asOf)
  const m = input.kind === 'storage' ? L70 : L103
  const { texte } = m.texteApplicable({ dateAppreciationIn: d })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf }
  const pay = m.paiement({ dateAppreciationIn: d })
  const G = FilingPeriod.Regime
  const p = FilingPeriod.periodeDeclarative({ dateAppreciationIn: d, regimeIn: { monthly: G.Mensuel, quarterly: G.Trimestriel, agricultural: G.Agricole, simplified: G.Simplifie, annual: G.Annuel }[input.regime](unit), periodePropreIn: false })
  const pTag = FilingPeriod.texteApplicable({ dateAppreciationIn: d }).texte.tag
  if (p.periode.tag !== 'Present' || p.periode.value.tag === 'PeriodePropre') return { applicable: false, asOf }
  const period = ({ MoisCivil: 'calendar_month', TrimestreCivil: 'calendar_quarter', AnneeCivile: 'calendar_year', ExerciceComptable: 'exercice' } as const)[p.periode.value.tag]
  const kind: FilingPeriodKind = period === 'exercice' ? 'other' : period
  const due = vatReturnDueDate({ asOf, regime: input.regime === 'monthly' || input.regime === 'quarterly' ? 'monthly_or_quarterly' : input.regime, period: kind, periodEnd: input.periodEnd, exerciceEnd: input.exerciceEnd, filingDay: input.filingDay })
  const label = input.kind === 'storage' ? 'CIBS, art. L433-70' : 'CIBS, art. L433-103'
  const sources = [source(label, texte.tag), art('CIBS, art. L172-3', 'LEGIARTI000051214399'), art('CIBS, art. D161-27', 'LEGIARTI000049803714')]
  if (due.applicable) sources.push(...due.sources)
  return {
    applicable: true, asOf, version: [texte.tag, pTag, due.applicable ? due.version : ''].filter(Boolean).join(' '), sources,
    paidByInstalments: pay.parAcomptes, instalmentsByRegulation: pay.parAcomptes, period, dueOn: due.applicable ? due.dueDate : null,
  }
}
