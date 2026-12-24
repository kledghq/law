/**
 * Plan comptable général (règlement ANC n° 2014-03): the list of accounts
 * (art. 1121-1) and its subdivisions (art. 1131-1), and the posting schemes
 * the functioning of the accounts fixes (book IV, title XII): VAT accounts
 * (art. 1214-44), suppliers and customers (art. 1214-40, 1214-41), disposal
 * of fixed assets (art. 1214-46, 1221-65, 1222-75), depreciation allowances
 * and reversals (art. 1212-28, 1221-68, 1222-78), bank accounts (art.
 * 1215-51), allocation of the result (art. 1211-10, 1211-11, 1211-12,
 * 1214-45), conversion differences (art. 420-8), taxes (art. 1214-44),
 * provisions and impairments (art. 1211-15, 1212-29, 1213-39, 1214-49,
 * 1215-59) and current accounts of partners and group (art. 1214-45).
 *
 * The PCG is read in the ANC consolidation of 1 January 2026, the only
 * version this package holds. `pcgAccount` takes the first day of the
 * fiscal year: the list holds from fiscal years opened on 1 January 2025
 * (règlement ANC n° 2022-06, art. 27). The posting schemes take no date,
 * like the other PCG functions. Accounts are strings of digits, each with
 * its label from the list.
 */

import { day, money, cents, type Dated, type LawSource } from '../commun/common.js'
import { PCG_2019_ACCOUNT_LIST, PCG_ACCOUNT_LIST, PCG_CLASSES } from './pcg-plan-de-comptes.js'
import * as Pcg11211 from '../../generated/Pcg_1121_1.js'
import * as Pcg2019_9321 from '../../generated/Pcg2019_932_1.js'
import * as Pcg121113 from '../../generated/Pcg_1211_13.js'
import * as Pcg122167 from '../../generated/Pcg_1221_67.js'
import * as Pcg122164 from '../../generated/Pcg_1221_64.js'
import * as Pcg123180 from '../../generated/Pcg_1231_80.js'
import * as Pcg123188 from '../../generated/Pcg_1231_88.js'
import * as Pcg123189 from '../../generated/Pcg_1231_89.js'
import * as Pcg11311 from '../../generated/Pcg_1131_1.js'
import * as Pcg11111 from '../../generated/Pcg_1111_1.js'
import * as Pcg121110 from '../../generated/Pcg_1211_10.js'
import * as Pcg121112 from '../../generated/Pcg_1211_12.js'
import * as Pcg121115 from '../../generated/Pcg_1211_15.js'
import * as Pcg121229 from '../../generated/Pcg_1212_29.js'
import * as Pcg121339 from '../../generated/Pcg_1213_39.js'
import * as Pcg121449 from '../../generated/Pcg_1214_49.js'
import * as Pcg121559 from '../../generated/Pcg_1215_59.js'
import * as Pcg121228 from '../../generated/Pcg_1212_28.js'
import * as Pcg121440 from '../../generated/Pcg_1214_40.js'
import * as Pcg121441 from '../../generated/Pcg_1214_41.js'
import * as Pcg121444 from '../../generated/Pcg_1214_44.js'
import * as Pcg121445 from '../../generated/Pcg_1214_45.js'
import * as Pcg121446 from '../../generated/Pcg_1214_46.js'
import * as Pcg121551 from '../../generated/Pcg_1215_51.js'
import * as Pcg122165 from '../../generated/Pcg_1221_65.js'
import * as Pcg122168 from '../../generated/Pcg_1221_68.js'
import * as Pcg122169 from '../../generated/Pcg_1221_69.js'
import * as Pcg122275 from '../../generated/Pcg_1222_75.js'
import * as Pcg122278 from '../../generated/Pcg_1222_78.js'
import * as Pcg4208 from '../../generated/Pcg_420_8.js'
import * as Pcg2019_94440 from '../../generated/Pcg2019_944_40.js'
import * as Pcg2019_94441 from '../../generated/Pcg2019_944_41.js'

const PCG_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/recueil/2026/PCG--1er-janvier-2026.pdf'

/** An article of the PCG (règlement ANC n° 2014-03), consolidation of 1 January 2026. */
const pcg = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num}`, url: `${PCG_PDF}#page=${page}` })

const LIST = pcg('1121-1', 133)

// The list of accounts (PCG art. 1121-1, 1131-1)

const LABELS: ReadonlyMap<string, string> = new Map(PCG_ACCOUNT_LIST)

/** An account of the list, with its label. */
export interface AccountRef {
  number: string
  label: string
}

/** An account of the list; throws when the number is not in it (a rule naming an account outside the list is a bug). */
function ref(n: bigint | number | string): AccountRef {
  const number = String(n)
  const label = LABELS.get(number)
  if (label === undefined) throw new Error(`account ${number} is not in the list of PCG art. 1121-1`)
  return { number, label }
}

const optionalRef = (o: { tag: 'Present'; value: bigint } | { tag: 'Absent'; value?: unknown }): AccountRef | null => (o.tag === 'Present' ? ref(o.value) : null)

export interface PcgAccount {
  number: string
  /** The number is an account of the list of art. 1121-1. */
  inList: boolean
  /** Its label in the list; null when it is not in the list. */
  label: string | null
  /** First digit, when it is a class of the list (1 to 7: the list has no class 8 account). */
  accountClass: number | null
  classLabel: string | null
  /**
   * The account of the list this number subdivides: the longest of its
   * first digits that is in the list (art. 1131-1, "commence toujours par
   * le numéro du compte [...] dont il constitue une subdivision"); null for a
   * two-digit account or a number no account of the list starts.
   */
  parent: AccountRef | null
  /** Not in the list, but a subdivision of an account of the list, which the entity may open (art. 1131-1). */
  subdivisionAllowed: boolean
  /** In the list and printed in italics: its use is optional (art. 1121-1, first paragraph). */
  optional: boolean
  /** In the list and printed in normal type: an account of the minimal plan. */
  minimalPlan: boolean
  /**
   * For an account of 70 (or a subdivision), what its label says it sells:
   * goods (701 to 703, 707), services (704 to 706), or nothing that tells
   * (70, 708 and its subdivisions: by operation); 709 follows its subdivision
   * (7091, 7092, 7097 goods; 7094 to 7096 services; 7098 by operation).
   * null outside 70.
   */
  salesNature: SalesNature | null
  /** A rebate granted (709), deducted from the sales. */
  salesRebate: boolean
}

/** What an account of 70 sells, read in the labels of the list. */
export type SalesNature = 'goods' | 'services' | 'byOperation'

const SALES_NATURE: Record<string, SalesNature | null> = { VenteDeBiens: 'goods', PrestationDeServices: 'services', SelonLOperation: 'byOperation', HorsDuCompte70: null }

/** The root (three digits) and subdivision (four digits, 0 when none) of a number, as NatureDesVentes takes them. */
function salesDigits(number: string): { racineIn: bigint; subdivisionIn: bigint } {
  const digits = /^\d*/.exec(number)?.[0] ?? ''
  // 70 alone, the heading, is read as 700: of 70, by operation.
  const racineIn = digits === '70' ? 700n : digits.length >= 3 ? BigInt(digits.slice(0, 3)) : -1n
  return { racineIn, subdivisionIn: digits.length >= 4 ? BigInt(digits.slice(0, 4)) : 0n }
}

/**
 * An account number under the list of accounts of the PCG (art. 1121-1) and
 * its subdivisions (art. 1131-1). `asOf` is the first day of the fiscal
 * year: before 1 January 2025 no list held here applies. The labels are
 * those of the consolidation of 1 January 2026; for fiscal years opened in
 * 2025, accounts 1045 and 16 read as before règlement ANC n° 2024-07
 * ("Bons de souscription d'actions", "Emprunts et dettes assimilées").
 * `optional` and `minimalPlan` follow the type the ANC's PDF prints the
 * account in (italics: optional; normal: the minimal plan), read by
 * law-tools/sync/anc_styles.sh. For fiscal years opened before 2025, see
 * `pcgAccountBefore2025`. A number that is not all digits, or starts with 0, is
 * never in the list; its leading digits still give its parent.
 */
export function pcgAccount(number: string, asOf: string): Dated<PcgAccount> {
  const date = day(asOf)
  const digits = /^\d*/.exec(number)?.[0] ?? ''
  const numeric = /^[1-9]\d*$/.test(number)
  const longest = numeric ? digits.length - 1 : digits.length
  const starts: bigint[] = []
  for (let k = longest; k >= 2; k--) if (digits[0] !== '0') starts.push(BigInt(digits.slice(0, k)))
  const r = Pcg11311.compteDivisionnaire({ dateAppreciationIn: date, numeroIn: numeric ? BigInt(number) : -1n, debutsDuNumeroIn: starts })
  if (!r.applicable) return { applicable: false, asOf }
  const plan = Pcg11211.compteDuPlan({ dateAppreciationIn: date, numeroIn: numeric ? BigInt(number) : -1n })
  const sales = Pcg11211.natureDesVentes({ dateAppreciationIn: date, ...salesDigits(number) })
  const first = Number(number[0])
  const classLabel = PCG_CLASSES.get(first) ?? null
  return {
    applicable: true,
    asOf,
    version: 'Consolidation2026',
    sources: [LIST, pcg('1131-1', 149)],
    number,
    inList: r.dansLaListe,
    label: r.dansLaListe ? (LABELS.get(number) ?? null) : null,
    accountClass: classLabel === null ? null : first,
    classLabel,
    parent: optionalRef(r.compteSubdivise),
    subdivisionAllowed: r.subdivisionAdmise,
    optional: plan.facultatif,
    minimalPlan: plan.duPlanMinimal,
    salesNature: SALES_NATURE[sales.nature.tag],
    salesRebate: sales.rabaisRemisesRistournes,
  }
}

/** The numbers of the list of art. 1121-1 that apply on the first day of a fiscal year, in the order of the text; empty before 2025. */
export function pcgAccountNumbers(asOf: string): string[] {
  return Pcg11211.planDeComptes({ dateAppreciationIn: day(asOf) }).comptes.map(String)
}

/**
 * The minimal plan of accounts on the first day of a fiscal year: the
 * accounts of the list printed in normal type, and the optional ones,
 * printed in italics (PCG art. 1121-1, first paragraph), in the order of
 * the text. Not applicable before fiscal years opened on 1 January 2025.
 */
export function pcgMinimalPlan(asOf: string): Dated<{ minimal: AccountRef[]; optional: AccountRef[] }> {
  const date = day(asOf)
  const t = Pcg11211.texteApplicable({ dateAppreciationIn: date }).texte
  if (t.tag === 'AucunTexte') return { applicable: false, asOf }
  const r = Pcg11211.planDeComptes({ dateAppreciationIn: date })
  return { applicable: true, asOf, version: t.tag, sources: [LIST], minimal: r.planMinimal.map(ref), optional: r.comptesEnItaliques.map(ref) }
}

// The list before règlement ANC n° 2022-06 (PCG art. 932-1, consolidation of 1 January 2019)

const PCG_2019_PDF = 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/Recueils/PCG_Janvier2019/PCG_2019.pdf'
const LIST_2019: LawSource = { label: 'PCG, art. 932-1 (consolidation of 1 January 2019)', url: `${PCG_2019_PDF}#page=171` }
const REG_2020_05: LawSource = {
  label: 'Règlement ANC n° 2020-05, art. 6',
  url: 'https://www.anc.gouv.fr/files/anc/files/1_Normes_fran%C3%A7aises/Reglements/2020/Reglt_2020_05/Reglt_2020_05_PSAN.pdf',
}
const LABELS_2019: ReadonlyMap<string, string> = new Map(PCG_2019_ACCOUNT_LIST.map((a) => [a.account, a.label]))

/** System of the PCG before 2025 (art. 932-1): abrégé (bold), de base (normal and bold), développé (all). */
export type PcgSystem = 'abridged' | 'base' | 'developed'

const SYSTEMS: Record<PcgSystem, Pcg2019_9321.Systeme> = {
  abridged: Pcg2019_9321.Systeme.Abrege(null),
  base: Pcg2019_9321.Systeme.DeBase(null),
  developed: Pcg2019_9321.Systeme.Developpe(null),
}

const sources2019 = (version: string): LawSource[] => (version === 'Reglement2020_05' ? [LIST_2019, REG_2020_05] : [LIST_2019])

/**
 * The accounts of a system of the PCG for a fiscal year opened from 1
 * January 2019 to 31 December 2024 (art. 932-1, with the accounts 4786, 4787
 * and 524 règlement ANC n° 2020-05 inserts from 1 January 2021), in the
 * order of the text. `asOf` is the first day of the fiscal year. Not
 * applicable before 2019 (the earlier lists are not held) nor from 2025
 * (`pcgAccountNumbers`).
 */
export function pcgAccountListBefore2025(input: { asOf: string; system: PcgSystem }): Dated<{ accounts: { number: string; label: string }[] }> {
  const r = Pcg2019_9321.planDeComptes({ dateAppreciationIn: day(input.asOf), systemeIn: SYSTEMS[input.system] })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  const t = Pcg2019_9321.texteApplicable({ dateAppreciationIn: day(input.asOf) }).texte
  const accounts = r.comptesDuSysteme.map((n) => ({ number: String(n), label: LABELS_2019.get(String(n)) ?? '' }))
  return { applicable: true, asOf: input.asOf, version: t.tag, sources: sources2019(t.tag), accounts }
}

/** An account number under the list of art. 932-1 (fiscal years opened from 2019 to 2024): whether it is in the list and in which systems. */
export function pcgAccountBefore2025(number: string, asOf: string): Dated<{ number: string; inList: boolean; label: string | null; abridged: boolean; base: boolean; developed: boolean; salesNature: SalesNature | null; salesRebate: boolean }> {
  const date = day(asOf)
  const numeric = /^[1-9]\d*$/.test(number)
  const r = Pcg2019_9321.compteDuPlan({ dateAppreciationIn: date, numeroIn: numeric ? BigInt(number) : -1n })
  if (!r.applicable) return { applicable: false, asOf }
  const sales = Pcg2019_9321.natureDesVentes({ dateAppreciationIn: date, ...salesDigits(number) })
  const t = Pcg2019_9321.texteApplicable({ dateAppreciationIn: date }).texte
  return {
    applicable: true,
    asOf,
    version: t.tag,
    sources: sources2019(t.tag),
    number,
    inList: r.dansLeSystemeDeveloppe,
    label: r.dansLeSystemeDeveloppe ? (LABELS_2019.get(number) ?? null) : null,
    abridged: r.dansLeSystemeAbrege,
    base: r.dansLeSystemeDeBase,
    developed: r.dansLeSystemeDeveloppe,
    salesNature: SALES_NATURE[sales.nature.tag],
    salesRebate: sales.rabaisRemisesRistournes,
  }
}

// Accounts named by their label (PCG art. 1121-1; art. 932-1 before 2025)

/** An account of the list named by what its label says it records. */
export type ListedAccountRole =
  | 'goodwill' // 207 Fonds commercial
  | 'goodwillImpairment' // 2907 Fonds commercial, under 290 (dépréciations)
  | 'exchangeLossProvision' // 1515 Provisions pour pertes de change
  | 'participatingInterests' // 261 Titres de participation
  | 'participatingInterestsImpairment' // 2961 Titres de participation, under 296 (dépréciations)
  | 'suppliers' // 40 Fournisseurs et comptes rattachés
  | 'customers' // 41 Clients et comptes rattachés
  | 'socialSecurity' // 431 Sécurité sociale
  | 'otherSocialBodies' // 437 Autres organismes sociaux
  | 'otherFinancialBodies' // 517 Autres organismes financiers
  | 'internalTransfers' // 58 Virements internes
  | 'insurancePremiums' // 616 Primes d'assurances
  | 'bankServices' // 627 Services bancaires et assimilés
  | 'otherServiceFees' // 6278 Autres frais et commissions sur prestations de services
  | 'nonRecoverableTurnoverTax' // 6352 Taxe sur le chiffre d'affaires non récupérables
  | 'otherOperatingCharges' // 658 Pénalités et autres charges (2019: Charges diverses de gestion courante)
  | 'bankInterest' // 6616 Intérêts bancaires et sur opérations de financement
  | 'financialExchangeLosses' // 666 Pertes de change financières
  | 'financialProvisionAllowances' // 6865 Dotations aux provisions financières
  | 'services' // 706 Prestations de services
  | 'otherOperatingIncome' // 758 Indemnités et autres produits (2019: Produits divers de gestion courante)
  | 'financialExchangeGains' // 766 Gains de change financiers
  | 'financialProvisionReversals' // 7865 Reprises sur provisions financières
  | 'regulatedProvisions' // 14 Provisions réglementées
  | 'derogatoryDepreciation' // 145 Amortissements dérogatoires
  | 'corporateIncomeTaxState' // 444 État - Impôts sur les bénéfices
  | 'turnoverTaxesState' // 445 État - Taxes sur le chiffre d'affaires
  | 'operatingProvisionAllowances' // 6815 Dotations aux provisions d'exploitation
  | 'fixedAssetImpairmentAllowances' // 6816 Dotations pour dépréciations des immobilisations incorporelles et corporelles
  | 'currentAssetImpairmentAllowances' // 6817 Dotations pour dépréciations des actifs circulants
  | 'financialImpairmentAllowances' // 6866 Dotations pour dépréciation des éléments financiers
  | 'regulatedProvisionAllowancesFixedAssets' // 6872 Dotations aux provisions réglementées (immobilisations)
  | 'regulatedProvisionAllowancesStocks' // 6873 Dotations aux provisions réglementées (stocks)
  | 'otherRegulatedProvisionAllowances' // 6874 Dotations aux autres provisions réglementées
  | 'exceptionalProvisionAllowances' // 6875 Dotations aux provisions exceptionnelles
  | 'exceptionalImpairmentAllowances' // 6876 Dotations pour dépréciations exceptionnelles
  | 'operatingProvisionReversals' // 7815 Reprises sur provisions d'exploitation
  | 'fixedAssetImpairmentReversals' // 7816 Reprises sur dépréciations des immobilisations incorporelles et corporelles
  | 'currentAssetImpairmentReversals' // 7817 Reprises sur dépréciations des actifs circulants
  | 'financialImpairmentReversals' // 7866 Reprises sur dépréciations des éléments financiers
  | 'regulatedProvisionReversalsFixedAssets' // 7872 Reprises sur provisions réglementées (immobilisations)
  | 'regulatedProvisionReversalsStocks' // 7873 Reprises sur provisions réglementées (stocks)
  | 'otherRegulatedProvisionReversals' // 7874 Reprises sur autres provisions réglementées
  | 'exceptionalProvisionReversals' // 7875 Reprises sur provisions exceptionnelles
  | 'exceptionalImpairmentReversals' // 7876 Reprises sur dépréciations exceptionnelles

const ROLES_2026: Record<ListedAccountRole, () => Pcg11211.Role> = {
  goodwill: () => Pcg11211.Role.FondsCommercial(null),
  goodwillImpairment: () => Pcg11211.Role.DepreciationDuFondsCommercial(null),
  exchangeLossProvision: () => Pcg11211.Role.ProvisionsPourPertesDeChange(null),
  participatingInterests: () => Pcg11211.Role.TitresDeParticipation(null),
  participatingInterestsImpairment: () => Pcg11211.Role.DepreciationDesTitresDeParticipation(null),
  suppliers: () => Pcg11211.Role.Fournisseurs(null),
  customers: () => Pcg11211.Role.Clients(null),
  socialSecurity: () => Pcg11211.Role.SecuriteSociale(null),
  otherSocialBodies: () => Pcg11211.Role.AutresOrganismesSociaux(null),
  otherFinancialBodies: () => Pcg11211.Role.AutresOrganismesFinanciers(null),
  internalTransfers: () => Pcg11211.Role.VirementsInternes(null),
  insurancePremiums: () => Pcg11211.Role.PrimesDAssurances(null),
  bankServices: () => Pcg11211.Role.ServicesBancaires(null),
  otherServiceFees: () => Pcg11211.Role.AutresFraisEtCommissionsSurPrestations(null),
  nonRecoverableTurnoverTax: () => Pcg11211.Role.TaxeSurLeChiffreDAffairesNonRecuperable(null),
  otherOperatingCharges: () => Pcg11211.Role.AutresChargesDeGestion(null),
  bankInterest: () => Pcg11211.Role.InteretsBancaires(null),
  financialExchangeLosses: () => Pcg11211.Role.PertesDeChangeFinancieres(null),
  financialProvisionAllowances: () => Pcg11211.Role.DotationsAuxProvisionsFinancieres(null),
  services: () => Pcg11211.Role.PrestationsDeServices(null),
  otherOperatingIncome: () => Pcg11211.Role.AutresProduitsDeGestion(null),
  financialExchangeGains: () => Pcg11211.Role.GainsDeChangeFinanciers(null),
  financialProvisionReversals: () => Pcg11211.Role.ReprisesSurProvisionsFinancieres(null),
  regulatedProvisions: () => Pcg11211.Role.ProvisionsReglementees(null),
  derogatoryDepreciation: () => Pcg11211.Role.AmortissementsDerogatoires(null),
  corporateIncomeTaxState: () => Pcg11211.Role.EtatImpotsSurLesBenefices(null),
  turnoverTaxesState: () => Pcg11211.Role.EtatTaxesSurLeChiffreDAffaires(null),
  operatingProvisionAllowances: () => Pcg11211.Role.DotationsAuxProvisionsDExploitation(null),
  fixedAssetImpairmentAllowances: () => Pcg11211.Role.DotationsPourDepreciationsDesImmobilisations(null),
  currentAssetImpairmentAllowances: () => Pcg11211.Role.DotationsPourDepreciationsDesActifsCirculants(null),
  financialImpairmentAllowances: () => Pcg11211.Role.DotationsPourDepreciationDesElementsFinanciers(null),
  regulatedProvisionAllowancesFixedAssets: () => Pcg11211.Role.DotationsAuxProvisionsReglementeesImmobilisations(null),
  regulatedProvisionAllowancesStocks: () => Pcg11211.Role.DotationsAuxProvisionsReglementeesStocks(null),
  otherRegulatedProvisionAllowances: () => Pcg11211.Role.DotationsAuxAutresProvisionsReglementees(null),
  exceptionalProvisionAllowances: () => Pcg11211.Role.DotationsAuxProvisionsExceptionnelles(null),
  exceptionalImpairmentAllowances: () => Pcg11211.Role.DotationsPourDepreciationsExceptionnelles(null),
  operatingProvisionReversals: () => Pcg11211.Role.ReprisesSurProvisionsDExploitation(null),
  fixedAssetImpairmentReversals: () => Pcg11211.Role.ReprisesSurDepreciationsDesImmobilisations(null),
  currentAssetImpairmentReversals: () => Pcg11211.Role.ReprisesSurDepreciationsDesActifsCirculants(null),
  financialImpairmentReversals: () => Pcg11211.Role.ReprisesSurDepreciationsDesElementsFinanciers(null),
  regulatedProvisionReversalsFixedAssets: () => Pcg11211.Role.ReprisesSurProvisionsReglementeesImmobilisations(null),
  regulatedProvisionReversalsStocks: () => Pcg11211.Role.ReprisesSurProvisionsReglementeesStocks(null),
  otherRegulatedProvisionReversals: () => Pcg11211.Role.ReprisesSurAutresProvisionsReglementees(null),
  exceptionalProvisionReversals: () => Pcg11211.Role.ReprisesSurProvisionsExceptionnelles(null),
  exceptionalImpairmentReversals: () => Pcg11211.Role.ReprisesSurDepreciationsExceptionnelles(null),
}

const ROLES_2019: Record<ListedAccountRole, () => Pcg2019_9321.Role> = {
  goodwill: () => Pcg2019_9321.Role.FondsCommercial(null),
  goodwillImpairment: () => Pcg2019_9321.Role.DepreciationDuFondsCommercial(null),
  exchangeLossProvision: () => Pcg2019_9321.Role.ProvisionsPourPertesDeChange(null),
  participatingInterests: () => Pcg2019_9321.Role.TitresDeParticipation(null),
  participatingInterestsImpairment: () => Pcg2019_9321.Role.DepreciationDesTitresDeParticipation(null),
  suppliers: () => Pcg2019_9321.Role.Fournisseurs(null),
  customers: () => Pcg2019_9321.Role.Clients(null),
  socialSecurity: () => Pcg2019_9321.Role.SecuriteSociale(null),
  otherSocialBodies: () => Pcg2019_9321.Role.AutresOrganismesSociaux(null),
  otherFinancialBodies: () => Pcg2019_9321.Role.AutresOrganismesFinanciers(null),
  internalTransfers: () => Pcg2019_9321.Role.VirementsInternes(null),
  insurancePremiums: () => Pcg2019_9321.Role.PrimesDAssurances(null),
  bankServices: () => Pcg2019_9321.Role.ServicesBancaires(null),
  otherServiceFees: () => Pcg2019_9321.Role.AutresFraisEtCommissionsSurPrestations(null),
  nonRecoverableTurnoverTax: () => Pcg2019_9321.Role.TaxeSurLeChiffreDAffairesNonRecuperable(null),
  otherOperatingCharges: () => Pcg2019_9321.Role.AutresChargesDeGestion(null),
  bankInterest: () => Pcg2019_9321.Role.InteretsBancaires(null),
  financialExchangeLosses: () => Pcg2019_9321.Role.PertesDeChangeFinancieres(null),
  financialProvisionAllowances: () => Pcg2019_9321.Role.DotationsAuxProvisionsFinancieres(null),
  services: () => Pcg2019_9321.Role.PrestationsDeServices(null),
  otherOperatingIncome: () => Pcg2019_9321.Role.AutresProduitsDeGestion(null),
  financialExchangeGains: () => Pcg2019_9321.Role.GainsDeChangeFinanciers(null),
  financialProvisionReversals: () => Pcg2019_9321.Role.ReprisesSurProvisionsFinancieres(null),
  regulatedProvisions: () => Pcg2019_9321.Role.ProvisionsReglementees(null),
  derogatoryDepreciation: () => Pcg2019_9321.Role.AmortissementsDerogatoires(null),
  corporateIncomeTaxState: () => Pcg2019_9321.Role.EtatImpotsSurLesBenefices(null),
  turnoverTaxesState: () => Pcg2019_9321.Role.EtatTaxesSurLeChiffreDAffaires(null),
  operatingProvisionAllowances: () => Pcg2019_9321.Role.DotationsAuxProvisionsDExploitation(null),
  fixedAssetImpairmentAllowances: () => Pcg2019_9321.Role.DotationsPourDepreciationsDesImmobilisations(null),
  currentAssetImpairmentAllowances: () => Pcg2019_9321.Role.DotationsPourDepreciationsDesActifsCirculants(null),
  financialImpairmentAllowances: () => Pcg2019_9321.Role.DotationsPourDepreciationDesElementsFinanciers(null),
  regulatedProvisionAllowancesFixedAssets: () => Pcg2019_9321.Role.DotationsAuxProvisionsReglementeesImmobilisations(null),
  regulatedProvisionAllowancesStocks: () => Pcg2019_9321.Role.DotationsAuxProvisionsReglementeesStocks(null),
  otherRegulatedProvisionAllowances: () => Pcg2019_9321.Role.DotationsAuxAutresProvisionsReglementees(null),
  exceptionalProvisionAllowances: () => Pcg2019_9321.Role.DotationsAuxProvisionsExceptionnelles(null),
  exceptionalImpairmentAllowances: () => Pcg2019_9321.Role.DotationsPourDepreciationsExceptionnelles(null),
  operatingProvisionReversals: () => Pcg2019_9321.Role.ReprisesSurProvisionsDExploitation(null),
  fixedAssetImpairmentReversals: () => Pcg2019_9321.Role.ReprisesSurDepreciationsDesImmobilisations(null),
  currentAssetImpairmentReversals: () => Pcg2019_9321.Role.ReprisesSurDepreciationsDesActifsCirculants(null),
  financialImpairmentReversals: () => Pcg2019_9321.Role.ReprisesSurDepreciationsDesElementsFinanciers(null),
  regulatedProvisionReversalsFixedAssets: () => Pcg2019_9321.Role.ReprisesSurProvisionsReglementeesImmobilisations(null),
  regulatedProvisionReversalsStocks: () => Pcg2019_9321.Role.ReprisesSurProvisionsReglementeesStocks(null),
  otherRegulatedProvisionReversals: () => Pcg2019_9321.Role.ReprisesSurAutresProvisionsReglementees(null),
  exceptionalProvisionReversals: () => Pcg2019_9321.Role.ReprisesSurProvisionsExceptionnelles(null),
  exceptionalImpairmentReversals: () => Pcg2019_9321.Role.ReprisesSurDepreciationsExceptionnelles(null),
}

/**
 * The account of the list that bears a label, by what it records: the
 * goodwill and its impairment (207, 2907), the provision for exchange
 * losses (1515), participating interests and their impairment (261, 2961),
 * the supplier and customer headings (40, 41), the social bodies (431,
 * 437), other financial bodies (517), internal transfers (58), insurance
 * premiums (616), bank services (627), other fees (6278), non-recoverable
 * turnover taxes (6352), other operating charges and income (658, 758),
 * bank interest (6616), financial exchange losses and gains (666, 766),
 * financial provisions and their reversals (6865, 7865), services (706);
 * the regulated provisions (14) and the derogatory depreciation (145), the
 * State accounts of corporate tax and turnover taxes (444, 445), and the
 * allowances and reversals by what they record: operating provisions (6815,
 * 7815), impairment of fixed assets (6816, 7816), of current assets (6817,
 * 7817), of financial items (6866, 7866), regulated provisions on fixed
 * assets, stocks and others (6872 to 6874, 7872 to 7874), exceptional
 * provisions and impairments (6875, 6876, 7875, 7876).
 * `asOf` is the first day of the fiscal year: the list of art. 1121-1 from
 * 2025, of art. 932-1 for fiscal years opened from 2019 to 2024 (same
 * numbers, other labels for 658 and 758); not applicable before 2019. Which
 * operation goes to such an account, when no article says it, stays the
 * caller's choice.
 */
export function listedAccountFor(role: ListedAccountRole, asOf: string): Dated<{ account: AccountRef }> {
  const date = day(asOf)
  const r = Pcg11211.compteDuRole({ dateAppreciationIn: date, roleIn: ROLES_2026[role]() })
  if (r.applicable) return { applicable: true, asOf, version: 'Consolidation2026', sources: [LIST], account: ref(r.numero) }
  const o = Pcg2019_9321.compteDuRole({ dateAppreciationIn: date, roleIn: ROLES_2019[role]() })
  if (!o.applicable) return { applicable: false, asOf }
  const t = Pcg2019_9321.texteApplicable({ dateAppreciationIn: date }).texte
  const number = String(o.numero)
  return { applicable: true, asOf, version: t.tag, sources: sources2019(t.tag), account: { number, label: LABELS_2019.get(number) ?? '' } }
}

// Special accounts, class 8 (PCG art. 1231-80, 1231-88, 1231-89)

/** Labels of the class 8 accounts, as art. 1231-80 to 1231-89 name them (the list of art. 1121-1 has no class 8). */
const CLASS_8_LABELS: ReadonlyMap<string, string> = new Map([
  ['80', 'Engagements'],
  ['801', "Engagements donnés par l'entité"],
  ['8011', 'Avals, cautions, garanties'],
  ['8014', "Effets circulant sous l'endos de l'entité"],
  ['8016', 'Redevances crédit-bail restant à courir'],
  ['80161', 'Crédit-bail mobilier'],
  ['80165', 'Crédit-bail immobilier'],
  ['8018', 'Autres engagements donnés'],
  ['802', "Engagements reçus par l'entité"],
  ['8021', 'Avals, cautions, garanties'],
  ['8024', 'Créances escomptées non échues'],
  ['8026', 'Engagements reçus pour utilisation en crédit-bail'],
  ['80261', 'Crédit-bail mobilier'],
  ['80265', 'Crédit-bail immobilier'],
  ['8028', 'Autres engagements reçus'],
  ['809', 'Contrepartie des engagements'],
  ['8091', 'Contrepartie 801'],
  ['8092', 'Contrepartie 802'],
  ['88', "Résultat en instance d'affectation"],
  ['89', 'Bilan'],
  ['890', "Bilan d'ouverture"],
  ['891', 'Bilan de clôture'],
])

function ref8(n: bigint | number | string): AccountRef {
  const number = String(n)
  const label = CLASS_8_LABELS.get(number)
  if (label === undefined) throw new Error(`account ${number} is not named by PCG art. 1231-80 to 1231-89`)
  return { number, label }
}

const optionalRef8 = (o: { tag: 'Present'; value: bigint } | { tag: 'Absent'; value?: unknown }): AccountRef | null => (o.tag === 'Present' ? ref8(o.value) : null)

export interface SpecialAccounts {
  /** Class 8, « comptes spéciaux » that have no place in classes 1 to 7 (art. 1111-1), as a chart heading. */
  specialClass: AccountRef
  /** 89 « Bilan » (art. 1231-89), the heading of 890 and 891. */
  balanceSheet: AccountRef | null
  /** Account 80 and its subdivisions (801 given, 802 received, 809 counterpart), in the order of art. 1231-80. */
  commitments: AccountRef[]
  /** 88, which the entity may use for the allocation of the result of the previous year. */
  resultPendingAllocation: AccountRef | null
  /** 890 and 891, which the entity may use to reopen and close the accounts. */
  openingBalance: AccountRef | null
  closingBalance: AccountRef | null
}

/** Class 8 of the cadre comptable (PCG art. 1111-1: « COMPTES SPECIAUX | Classe 8 »). */
function specialClass(): AccountRef {
  const c = Pcg11111.classeDeCompte({ classeIn: 8n })
  if (c.comptes.tag !== 'Present' || c.comptes.value.tag !== 'Speciaux') throw new Error('class 8 is not the class of special accounts')
  return { number: '8', label: 'Comptes spéciaux' }
}

/** The class 8 accounts on the first day of a fiscal year; not applicable before fiscal years opened on 1 January 2025 (old art. 948-80 to 948-89 not held). */
export function pcgSpecialAccounts(asOf: string): Dated<SpecialAccounts> {
  const date = day(asOf)
  const c = Pcg123180.comptesDEngagements({ dateAppreciationIn: date })
  if (!c.applicable) return { applicable: false, asOf }
  const r = Pcg123188.compte({ dateAppreciationIn: date })
  const b = Pcg123189.comptes({ dateAppreciationIn: date })
  return {
    applicable: true,
    asOf,
    version: 'Consolidation2026',
    sources: [pcg('1111-1', 131), pcg('1231-80', 182), pcg('1231-88', 183), pcg('1231-89', 183)],
    specialClass: specialClass(),
    balanceSheet: optionalRef8(b.compteBilan),
    commitments: c.comptes.map(ref8),
    resultPendingAllocation: optionalRef8(r.compte),
    openingBalance: optionalRef8(b.bilanDOuverture),
    closingBalance: optionalRef8(b.bilanDeCloture),
  }
}

/** The account of a commitment given (801) or received (802) and its counterpart (8091, 8092), PCG art. 1231-80. */
export function commitmentAccounts(input: { asOf: string; commitment: 'given' | 'received' }): Dated<{ account: AccountRef; counterpart: AccountRef }> {
  const r = Pcg123180.contrepartie({ dateAppreciationIn: day(input.asOf), engagementIn: input.commitment === 'given' ? Pcg123180.Engagement.Donne(null) : Pcg123180.Engagement.Recu(null) })
  if (!r.applicable) return { applicable: false, asOf: input.asOf }
  return { applicable: true, asOf: input.asOf, version: 'Consolidation2026', sources: [pcg('1231-80', 182)], account: ref8(r.compteDeLEngagement), counterpart: ref8(r.compteDeContrepartie) }
}

/** At the discount of a bill: debit 8024 (receivables discounted not due), credit 8014 (bills endorsed by the entity), PCG art. 1231-80. */
export function discountedBillCommitments(asOf: string): Dated<{ debit: AccountRef; credit: AccountRef }> {
  const r = Pcg123180.escompteDEffets({ dateAppreciationIn: day(asOf) })
  if (!r.applicable) return { applicable: false, asOf }
  return { applicable: true, asOf, version: 'Consolidation2026', sources: [pcg('1231-80', 182)], debit: ref8(r.compteDebite), credit: ref8(r.compteCredite) }
}

// VAT accounts (PCG art. 1214-44)

export type VatAccountKind =
  /** TVA collectée: 4457, subdivision 44571 of the list. */
  | 'collected'
  /** Taxes assimilées à la TVA collectées: 4457, subdivision 44578 of the list. */
  | 'collectedOtherTaxes'
  /** TVA sur immobilisations: 4456, subdivision 44562. */
  | 'deductibleFixedAssets'
  /** TVA sur autres biens et services: 4456, subdivision 44566. */
  | 'deductibleGoodsAndServices'
  /** Taxes assimilées à la TVA déductibles: 4456, subdivision 44568. */
  | 'deductibleOtherTaxes'
  /** TVA due intracommunautaire: 4452. */
  | 'intraCommunityDue'
  /** Self-assessed VAT to pay (autoliquidation): a sub-account of 4457 to open. */
  | 'reverseChargePayable'
  /** Self-assessed VAT to recover: a sub-account of 4456 to open. */
  | 'reverseChargeDeductible'
  /** TVA transférée par d'autres entités: 4456, subdivision 44563 of the list (debit, as the VAT to deduct). */
  | 'transferredByOtherEntities'
  /** VAT to pay for the month or quarter: 4455, subdivision 44551 of the list. */
  | 'toPay'
  /** Crédit de TVA à reporter: 44567 (list only). */
  | 'creditCarriedForward'
  /**
   * VAT to regularise or pending, VAT on receipts or payments included: 4458
   * (list only, no subdivision of the list for it: the entity opens one,
   * art. 1131-1).
   */
  | 'pending'
  /** Acomptes - régime simplifié d'imposition: 44581 (list only). */
  | 'simplifiedRegimeInstalments'
  /** Remboursement de taxes sur le chiffre d'affaires demandé: 44583 (list only). */
  | 'refundRequested'

const VAT_KINDS: Record<VatAccountKind, Pcg121444.Taxe> = {
  collected: Pcg121444.Taxe.Collectee(null),
  collectedOtherTaxes: Pcg121444.Taxe.AssimileeCollectee(null),
  deductibleFixedAssets: Pcg121444.Taxe.DeductibleSurImmobilisations(null),
  deductibleGoodsAndServices: Pcg121444.Taxe.DeductibleSurAutresBiensEtServices(null),
  deductibleOtherTaxes: Pcg121444.Taxe.AssimileeDeductible(null),
  intraCommunityDue: Pcg121444.Taxe.DueIntracommunautaire(null),
  reverseChargePayable: Pcg121444.Taxe.AutoliquideeAPayer(null),
  reverseChargeDeductible: Pcg121444.Taxe.AutoliquideeARecuperer(null),
  transferredByOtherEntities: Pcg121444.Taxe.TransfereeParDAutresEntites(null),
  toPay: Pcg121444.Taxe.ADecaisser(null),
  creditCarriedForward: Pcg121444.Taxe.CreditAReporter(null),
  pending: Pcg121444.Taxe.ARegulariserOuEnAttente(null),
  simplifiedRegimeInstalments: Pcg121444.Taxe.AcomptesRegimeSimplifie(null),
  refundRequested: Pcg121444.Taxe.RemboursementDemande(null),
}

const SIDES: Record<Pcg121444.Sens['tag'], 'debit' | 'credit' | null> = { Debit: 'debit', Credit: 'credit', NonPrecise: null }

export interface VatAccounts {
  /** The account the article (or, for the kinds it does not name, the list) gives. */
  account: AccountRef
  /** Debit or credit when the article says it. */
  side: 'debit' | 'credit' | null
  /** The subdivision named, by the article or by the list. */
  subdivision: AccountRef | null
  /** The subdivision comes from the list of accounts (art. 1121-1), not from art. 1214-44. */
  subdivisionFromList: boolean
  /** The article wants a sub-account it does not number (self-assessment). */
  subAccountToOpen: boolean
  sources: LawSource[]
}

/** The account of a VAT (or other turnover tax) movement (PCG art. 1214-44, with the list of art. 1121-1). */
export function vatAccountsFor(kind: VatAccountKind): VatAccounts {
  const r = Pcg121444.compteDeTaxe({ taxeIn: VAT_KINDS[kind] })
  return {
    account: ref(r.compte),
    side: SIDES[r.sens.tag],
    subdivision: optionalRef(r.subdivision),
    subdivisionFromList: r.subdivisionDeLaListe,
    subAccountToOpen: r.sousCompteAOuvrir,
    sources: [pcg('1214-44', 167), LIST],
  }
}

/** The VAT to pay for the month or quarter: credit of 4455, debit of 4457, credit of 4456 (PCG art. 1214-44). */
export function vatSettlementAccounts(): { debit: AccountRef; credit: AccountRef; toPay: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.liquidation({})
  return { debit: ref(r.compteDebite), credit: ref(r.compteCredite), toPay: ref(r.compteDeLaTaxeAVerser), sources: [pcg('1214-44', 167)] }
}

// Suppliers and customers (PCG art. 1214-40, 1214-41)

export type PurchaseNature = 'goodsOrServices' | 'intangibleAsset' | 'tangibleAsset'

const PURCHASE_NATURES: Record<PurchaseNature, Pcg121440.NatureDeLAchat> = {
  goodsOrServices: Pcg121440.NatureDeLAchat.BiensOuServices(null),
  intangibleAsset: Pcg121440.NatureDeLAchat.ImmobilisationIncorporelle(null),
  tangibleAsset: Pcg121440.NatureDeLAchat.ImmobilisationCorporelle(null),
}

/** Debit or credit. */
export type Side = 'debit' | 'credit'

export interface PurchaseSides {
  /** 401 or 404: credited by an invoice; 401 debited by a credit note received on goods or services; null for a credit note on a fixed asset, which the text does not cover. */
  supplier: Side | null
  /** The class 6 or fixed asset accounts, excluding recoverable taxes; null as for `supplier`. */
  counterpart: Side | null
  /** 4456, the recoverable taxes: debited by an invoice; null for a credit note (the text gives no side). */
  recoverableTaxes: Side | null
}

export interface PurchaseInvoiceAccounts {
  /** Credited with the amount including tax: 401, or 404 for a fixed asset. */
  supplier: AccountRef
  /** Debited with the amount excluding recoverable taxes. */
  counterpart: 'class6' | 'fixedAssets'
  /** Debited with the recoverable taxes: 4456. */
  recoverableTaxes: AccountRef
  /** Bills of exchange payable: 403, or 405. */
  billsPayable: AccountRef
  /** Advances and deposits paid on orders: 4091. */
  advancesPaid: AccountRef
  /** Where advances on orders of fixed assets go at the end of the fiscal year: 237 or 238; null for goods and services. */
  advancesAtYearEnd: AccountRef | null
  /** Invoices not received at the closing, taxes included, reversed on opening: 408. */
  invoicesNotReceived: AccountRef
  /** Rebates obtained outside invoices: 609. */
  rebatesOutsideInvoices: AccountRef
  /** Debit balances of supplier accounts: 4097. */
  otherCredits: AccountRef
  /**
   * The side of each account on an invoice and on a credit note received
   * (art. 1214-40; art. 944-40 of the 2019 consolidation for fiscal years
   * opened from 2019 to 2024); null for a fiscal year opened before 2019,
   * for which no text is held.
   */
  sides: { invoice: PurchaseSides; creditNote: PurchaseSides } | null
  /** The text that gave the sides: the consolidation of 2026 (art. 1214-40) or of 2019 (art. 944-40); null when none applies. */
  version: 'Consolidation2026' | 'Consolidation2019' | null
  sources: LawSource[]
}

const PCG_2019_PAGE = (num: string, page: number): LawSource => ({ label: `PCG, art. ${num} (consolidation of 1 January 2019)`, url: `${PCG_2019_PDF}#page=${page}` })

const SIDE = (s: { tag: 'Debit' | 'Credit' }): Side => (s.tag === 'Debit' ? 'debit' : 'credit')

/** Which text gives the posting schemes of a fiscal year: 2026 from 2025 (or no date), 2019 from 2019 to 2024, none before. */
function schemeText(fiscalYearStart: string | undefined): 'Consolidation2026' | 'Consolidation2019' | null {
  if (fiscalYearStart === undefined) return 'Consolidation2026'
  const d = day(fiscalYearStart)
  if (Pcg2019_94440.texteApplicable({ dateAppreciationIn: d }).texte.tag === 'Consolidation2019') return 'Consolidation2019'
  return fiscalYearStart >= '2025-01-01' ? 'Consolidation2026' : null
}

function purchaseSides(text: 'Consolidation2026' | 'Consolidation2019', fiscalYearStart: string | undefined, nature: PurchaseNature, creditNote: boolean): PurchaseSides {
  if (text === 'Consolidation2019') {
    const natures = { goodsOrServices: Pcg2019_94440.NatureDeLAchat.BiensOuServices, intangibleAsset: Pcg2019_94440.NatureDeLAchat.ImmobilisationIncorporelle, tangibleAsset: Pcg2019_94440.NatureDeLAchat.ImmobilisationCorporelle }
    const r = Pcg2019_94440.sensDesEcritures({ dateAppreciationIn: day(fiscalYearStart as string), natureIn: natures[nature](null), pieceIn: creditNote ? Pcg2019_94440.Piece.Avoir(null) : Pcg2019_94440.Piece.Facture(null) })
    return { supplier: optionalSide(r.sensDuCompteFournisseur), counterpart: optionalSide(r.sensDeLaContrepartie), recoverableTaxes: optionalSide(r.sensDesTaxesRecuperables) }
  }
  const { supplier, counterpart, recoverableTaxes } = purchaseInvoiceSides({ nature, creditNote })
  return { supplier, counterpart, recoverableTaxes }
}

/**
 * Accounts of a purchase invoice (PCG art. 1214-40), with the side of each
 * on an invoice and on a credit note received. `fiscalYearStart`, the
 * first day of the fiscal year, picks the text of the sides: art. 944-40 of
 * the 2019 consolidation for fiscal years opened from 2019 to 2024, art.
 * 1214-40 from 2025 (and when omitted); before 2019 `sides` is null. The
 * accounts are those of art. 1214-40, the same numbers as art. 944-40.
 */
export function purchaseInvoiceAccounts(nature: PurchaseNature, options: { fiscalYearStart?: string } = {}): PurchaseInvoiceAccounts {
  const r = Pcg121440.factureDAchat({ natureIn: PURCHASE_NATURES[nature] })
  const text = schemeText(options.fiscalYearStart)
  const sides = text === null ? null : { invoice: purchaseSides(text, options.fiscalYearStart, nature, false), creditNote: purchaseSides(text, options.fiscalYearStart, nature, true) }
  return {
    supplier: ref(r.compteFournisseur),
    counterpart: r.contrepartieHorsTaxes.tag === 'ComptesDeLaClasse6' ? 'class6' : 'fixedAssets',
    recoverableTaxes: ref(r.compteDesTaxesRecuperables),
    billsPayable: ref(r.compteDesEffetsAPayer),
    advancesPaid: ref(r.compteDesAvancesVersees),
    advancesAtYearEnd: optionalRef(r.compteDesAvancesEnFinDExercice),
    invoicesNotReceived: ref(r.compteDesFacturesNonParvenues),
    rebatesOutsideInvoices: ref(r.compteDesRabaisHorsFactures),
    otherCredits: ref(r.compteDesAutresAvoirs),
    sides,
    version: text,
    sources: text === 'Consolidation2019' ? [pcg('1214-40', 163), PCG_2019_PAGE('944-40', 207), LIST] : [pcg('1214-40', 163), LIST],
  }
}

export interface SalesSides {
  /** 411: debited by an invoice, credited by a credit note issued. */
  customer: Side
  /** The subdivision of 70, excluding collected taxes. */
  sales: Side
  /** 4457, the collected taxes: credited by an invoice; null for a credit note (the text gives no side). */
  collectedTaxes: Side | null
}

export interface SalesInvoiceAccounts {
  /** Debited with the amount including tax: 411. */
  customer: AccountRef
  /** A subdivision of 70 is credited with the amount excluding collected taxes. */
  sales: AccountRef
  /** Credited with the collected taxes: 4457. */
  collectedTaxes: AccountRef
  billsReceivable: AccountRef
  doubtfulCustomers: AccountRef
  retentions: AccountRef
  /** Income not yet invoiced at the closing, taxes included, reversed on opening: 418. */
  notYetInvoiced: AccountRef
  /** Advances and deposits received on orders: 4191, cleared by 411 once invoiced. */
  advancesReceived: AccountRef
  rebatesOutsideInvoices: AccountRef
  /**
   * The side of each account on an invoice and on a credit note issued
   * (art. 1214-41; art. 944-41 of the 2019 consolidation for fiscal years
   * opened from 2019 to 2024); null for a fiscal year opened before 2019.
   */
  sides: { invoice: SalesSides; creditNote: SalesSides } | null
  version: 'Consolidation2026' | 'Consolidation2019' | null
  sources: LawSource[]
}

function salesSides(text: 'Consolidation2026' | 'Consolidation2019', fiscalYearStart: string | undefined, creditNote: boolean): SalesSides {
  if (text === 'Consolidation2019') {
    const r = Pcg2019_94441.sensDesEcritures({ dateAppreciationIn: day(fiscalYearStart as string), pieceIn: creditNote ? Pcg2019_94441.Piece.Avoir(null) : Pcg2019_94441.Piece.Facture(null) })
    return { customer: SIDE(r.sensDuCompteClient), sales: SIDE(r.sensDesVentes), collectedTaxes: optionalSide(r.sensDesTaxesCollectees) }
  }
  const { customer, sales, collectedTaxes } = salesInvoiceSides({ creditNote })
  return { customer, sales, collectedTaxes }
}

/**
 * Accounts of a sales invoice (PCG art. 1214-41), with the side of each on
 * an invoice and on a credit note issued; `fiscalYearStart` picks the text
 * of the sides as for `purchaseInvoiceAccounts` (art. 944-41 for fiscal
 * years opened from 2019 to 2024).
 */
export function salesInvoiceAccounts(options: { fiscalYearStart?: string } = {}): SalesInvoiceAccounts {
  const r = Pcg121441.factureDeVente({})
  const text = schemeText(options.fiscalYearStart)
  const sides = text === null ? null : { invoice: salesSides(text, options.fiscalYearStart, false), creditNote: salesSides(text, options.fiscalYearStart, true) }
  return {
    customer: ref(r.compteClient),
    sales: ref(r.compteDesVentes),
    collectedTaxes: ref(r.compteDesTaxesCollectees),
    billsReceivable: ref(r.compteDesEffetsARecevoir),
    doubtfulCustomers: ref(r.compteDesClientsDouteux),
    retentions: ref(r.compteDesRetenuesDeGarantie),
    notYetInvoiced: ref(r.compteDesProduitsNonFactures),
    advancesReceived: ref(r.compteDesAvancesRecues),
    rebatesOutsideInvoices: ref(r.compteDesRabaisHorsFactures),
    sides,
    version: text,
    sources: text === 'Consolidation2019' ? [pcg('1214-41', 164), PCG_2019_PAGE('944-41', 208)] : [pcg('1214-41', 164)],
  }
}

const side = (o: { tag: string }): Side => (o.tag === 'Debit' ? 'debit' : 'credit')
const optionalSide = (o: { tag: 'Present'; value: { tag: string } } | { tag: 'Absent'; value?: unknown }): Side | null => (o.tag === 'Present' ? side(o.value) : null)

/**
 * Sides of the lines of a purchase invoice, or of a credit note received
 * (PCG art. 1214-40): 401 credited, the counterpart and the recoverable
 * taxes debited; a credit note on goods or services debits 401 and credits
 * the counterpart. The article gives no side for a credit note on an asset
 * nor for the taxes of a credit note (null).
 */
export function purchaseInvoiceSides(input: { nature: PurchaseNature; creditNote: boolean }): { supplier: Side | null; counterpart: Side | null; recoverableTaxes: Side | null; sources: LawSource[] } {
  const r = Pcg121440.sensDesLignes({ natureIn: PURCHASE_NATURES[input.nature], avoirIn: input.creditNote })
  return {
    supplier: optionalSide(r.sensDuCompteFournisseur),
    counterpart: optionalSide(r.sensDeLaContrepartie),
    recoverableTaxes: optionalSide(r.sensDesTaxesRecuperables),
    sources: [pcg('1214-40', 163)],
  }
}

/**
 * Sides of the lines of a sales invoice, or of a credit note issued (PCG
 * art. 1214-41): 411 debited, sales and collected taxes credited; a credit
 * note credits 411 and debits sales. The article gives no side for the
 * taxes of a credit note (null).
 */
export function salesInvoiceSides(input: { creditNote: boolean }): { customer: Side; sales: Side; collectedTaxes: Side | null; sources: LawSource[] } {
  const r = Pcg121441.sensDesLignes({ avoirIn: input.creditNote })
  return {
    customer: side(r.sensDuCompteClient),
    sales: side(r.sensDesVentes),
    collectedTaxes: optionalSide(r.sensDesTaxesCollectees),
    sources: [pcg('1214-41', 164)],
  }
}

// Disposal (PCG art. 1214-46, 1221-65, 1222-75)

export type DisposedAsset = 'intangibleOrTangible' | 'financial' | 'portfolioSecurities' | 'marketableSecurities'

const DISPOSED: Record<DisposedAsset, Pcg121446.ActifCede> = {
  intangibleOrTangible: Pcg121446.ActifCede.ImmobilisationIncorporelleOuCorporelle(null),
  financial: Pcg121446.ActifCede.ImmobilisationFinanciere(null),
  portfolioSecurities: Pcg121446.ActifCede.TitresDeLActiviteDePortefeuille(null),
  marketableSecurities: Pcg121446.ActifCede.ValeursMobilieresDePlacement(null),
}

export interface DisposalEntryAccounts {
  /** Debited with the price: 462, or 465 for marketable securities. */
  receivable: AccountRef
  /** Credited with the price: 757, 7671, or the net account (7672/6672, 7673/6673). */
  price: AccountRef
  /** Debited when the asset leaves: 657, 6671, or the same net account. */
  exit: AccountRef
  /** The asset account credited when the article names it (273, 50); null: the fixed asset account concerned. */
  asset: AccountRef | null
  /** Accumulated depreciation is deducted (intangible and tangible assets). */
  depreciationDeducted: boolean
  /** The gain or loss is booked net, in one account. */
  net: boolean
  sources: LawSource[]
}

/**
 * Accounts of a disposal (PCG art. 1214-46): `gain` tells, for portfolio
 * securities and marketable securities, whether the disposal makes a
 * profit (their result is booked net); it does not change the other kinds.
 */
export function disposalEntryAccounts(input: { asset: DisposedAsset; gain?: boolean }): DisposalEntryAccounts {
  const r = Pcg121446.cession({ actifIn: DISPOSED[input.asset], profitIn: input.gain ?? false })
  return {
    receivable: ref(r.compteDeCreance),
    price: ref(r.compteDuPrix),
    exit: ref(r.compteDeLaSortie),
    asset: optionalRef(r.compteDActif),
    depreciationDeducted: r.amortissementsDeduits,
    net: r.resultatNet,
    sources: [pcg('1214-46', 169), pcg('1221-65', 177), pcg('1222-75', 180)],
  }
}

/** Amount debited to 657 when an intangible or tangible asset is disposed of: gross value less depreciation (PCG art. 1221-65). */
export function disposedAssetBookValue(input: { grossCents: number; depreciationCents: number }): { account: AccountRef; bookValueCents: number; assetCreditCents: number; sources: LawSource[] } {
  const r = Pcg122165.valeurComptableCedee({ valeurBruteIn: money(input.grossCents, 'grossCents'), amortissementsIn: money(input.depreciationCents, 'depreciationCents') })
  return { account: ref(r.compte), bookValueCents: cents(r.montant), assetCreditCents: cents(r.compteDActifCrediteDe), sources: [pcg('1221-65', 177)] }
}

/**
 * Account of an irrecoverable receivable written off (PCG art. 1221-65): 654
 * only when such losses are habitual given the activity or the volume of
 * business, in 6541 for a receivable of the fiscal year, 6544 for an
 * earlier one (list of accounts); null when not habitual.
 */
export function badDebtAccount(input: { habitual: boolean; currentYear: boolean; exceptional?: boolean }): { account: AccountRef | null; sources: LawSource[] } {
  const r = Pcg122165.perteSurCreance({ caractereHabituelIn: input.habitual, creanceDeLExerciceIn: input.currentYear })
  if (r.auCompte654 || input.exceptional === undefined) return { account: optionalRef(r.subdivision), sources: [pcg('1221-65', 177), LIST] }
  // Not habitual: an exceptional charge goes to 678 (art. 1221-67); otherwise the PCG names no account.
  const e = exceptionalChargeAccount({ exceptional: input.exceptional, distinguishedWhenBooked: true })
  return { account: e.account, sources: [pcg('1221-65', 177), pcg('1221-67', 178), LIST] }
}

/**
 * The account of an exceptional charge (PCG art. 1221-67): a subdivision of
 * 678; when the entity could not tell it was exceptional when booking it,
 * the same subdivision is debited at the end of the fiscal year by the
 * credit of the charge account first used (`reclassifyAtYearEnd`). What is
 * exceptional (art. 513-5) is the entity's judgment. Charges of earlier
 * years may go to 672 during the period, to be reallocated at year end.
 */
export function exceptionalChargeAccount(input: { exceptional: boolean; distinguishedWhenBooked: boolean }): { account: AccountRef | null; reclassifyAtYearEnd: boolean; priorYearsInterimAccount: AccountRef; sources: LawSource[] } {
  const r = Pcg122167.chargeExceptionnelle({ exceptionnelleIn: input.exceptional, distingueeALEcritureIn: input.distinguishedWhenBooked })
  const p = Pcg122167.chargeSurExerciceAnterieur({})
  return { account: optionalRef(r.compte), reclassifyAtYearEnd: r.reclassementEnFinDExercice, priorYearsInterimAccount: ref(p.compteEnCoursDePeriode), sources: [pcg('1221-67', 178), LIST] }
}

// Investment grants (PCG art. 1211-13)

/**
 * Accounts of an investment grant (PCG art. 1211-13): 131 credited when
 * granted; each share taken into the result debits 139 and credits 747.
 * `heading` is 13 « Subventions d'investissement », whose only accounts in
 * the list of art. 1121-1 (fiscal years opened from 1 January 2025) are 131
 * and 139: the grant goes to 131, never to 139, and 138 « Autres subventions
 * d'investissement » of the former list is no longer an account of it.
 */
export function investmentGrantAccounts(input: { shareCents: number }): { heading: AccountRef; granted: AccountRef; shareDebit: AccountRef; shareCredit: AccountRef; shareCents: number; sources: LawSource[] } {
  const o = Pcg121113.octroi({})
  const r = Pcg121113.reprise({ quotePartIn: money(input.shareCents, 'shareCents') })
  return { heading: ref(o.rubrique), granted: ref(o.compteCredite), shareDebit: ref(r.compteDebite), shareCredit: ref(r.compteCredite), shareCents: cents(r.montant), sources: [pcg('1211-13', 154), LIST] }
}

/**
 * Whether 131 and 139 are closed against each other (PCG art. 1211-13: when
 * the credit of 131 equals the debit of 139), and for what amount. The PCG
 * says nothing of the balance of a grant whose asset leaves the books before
 * its transfer ends (CGI art. 42 septies does, for tax).
 */
export function investmentGrantClosing(input: { credit131Cents: number; debit139Cents: number }): { closed: boolean; amountCents: number; sources: LawSource[] } {
  const r = Pcg121113.solde({ credit131In: money(input.credit131Cents, 'credit131Cents'), debit139In: money(input.debit139Cents, 'debit139Cents') })
  return { closed: r.soldes, amountCents: cents(r.montant), sources: [pcg('1211-13', 154)] }
}

export type OtherOperatingIncome = 'disposalPrice' | 'insuranceTotalLossOrTheft' | 'insuranceOtherClaim' | 'royalties' | 'cooperativeRebates' | 'jointOperationsShare' | 'commercialExchangeGains'

const INCOMES: Record<OtherOperatingIncome, Pcg122275.Produit> = {
  disposalPrice: Pcg122275.Produit.PrixDeCessionDImmobilisation(null),
  insuranceTotalLossOrTheft: Pcg122275.Produit.IndemniteDestructionTotaleOuVol(null),
  insuranceOtherClaim: Pcg122275.Produit.IndemniteDAssuranceDeSinistre(null),
  royalties: Pcg122275.Produit.Redevances(null),
  cooperativeRebates: Pcg122275.Produit.RistournesDesCooperatives(null),
  jointOperationsShare: Pcg122275.Produit.QuotePartOperationsEnCommun(null),
  commercialExchangeGains: Pcg122275.Produit.GainsDeChangeCommerciaux(null),
}

/** Account of an income of class 75 (PCG art. 1222-75): an insurance indemnity for the total destruction or theft of a fixed asset goes to 757, like a disposal price. */
export function otherOperatingIncomeAccount(kind: OtherOperatingIncome): { account: AccountRef; counterpart: AccountRef | null; sources: LawSource[] } {
  const r = Pcg122275.produitDeGestion({ produitIn: INCOMES[kind] })
  return { account: ref(r.compte), counterpart: optionalRef(r.contrepartie), sources: [pcg('1222-75', 180)] }
}

// Depreciation allowances and reversals (PCG art. 1212-28, 1221-68, 1222-78)

export type AllowanceElement = 'depreciation' | 'impairment' | 'provision' | 'derogatoryDepreciation'
export type AllowanceLevel = 'operating' | 'financial' | 'exceptional'

const ELEMENTS: Record<AllowanceElement, Pcg122168.Element> = {
  depreciation: Pcg122168.Element.Amortissement(null),
  impairment: Pcg122168.Element.Depreciation(null),
  provision: Pcg122168.Element.Provision(null),
  derogatoryDepreciation: Pcg122168.Element.AmortissementDerogatoire(null),
}
const LEVELS: Record<AllowanceLevel, Pcg121228.Rubrique> = {
  operating: Pcg121228.Rubrique.Exploitation(null),
  financial: Pcg121228.Rubrique.Financiere(null),
  exceptional: Pcg121228.Rubrique.Exceptionnelle(null),
}

export interface AllowanceAccounts {
  /** Debited with the allowance: 681, 686, 687, or 6872 for derogatory depreciation. */
  debit: AccountRef
  /** The subdivision of the list for it (6811, 6871, 68725), when there is one. */
  debitSubdivision: AccountRef | null
  /** Credited: 28 for depreciation, 145 for derogatory depreciation; null when it depends on the item (29, 39, 49, 59, 15). */
  credit: AccountRef | null
  sources: LawSource[]
}

/** Accounts of an allowance of the fiscal year (PCG art. 1221-68, with art. 1212-28 for the depreciation accounts). */
export function depreciationAllowanceAccounts(input: { element: AllowanceElement; level: AllowanceLevel }): AllowanceAccounts {
  const r = Pcg122168.dotation({ elementIn: ELEMENTS[input.element], rubriqueIn: LEVELS[input.level] })
  return { debit: ref(r.compteDebite), debitSubdivision: optionalRef(r.subdivisionDebitee), credit: optionalRef(r.compteCredite), sources: [pcg('1221-68', 178), pcg('1212-28', 161), LIST] }
}

export type AllowanceItem = 'risks' | 'charges' | 'fixedAssets' | 'inventories' | 'thirdPartyAccounts' | 'financialAccounts'

const ITEMS: Record<AllowanceItem, Pcg122168.ObjetDeLaDotation> = {
  risks: Pcg122168.ObjetDeLaDotation.ProvisionPourRisques(null),
  charges: Pcg122168.ObjetDeLaDotation.ProvisionPourCharges(null),
  fixedAssets: Pcg122168.ObjetDeLaDotation.DepreciationDesImmobilisations(null),
  inventories: Pcg122168.ObjetDeLaDotation.DepreciationDesStocks(null),
  thirdPartyAccounts: Pcg122168.ObjetDeLaDotation.DepreciationDesComptesDeTiers(null),
  financialAccounts: Pcg122168.ObjetDeLaDotation.DepreciationDesComptesFinanciers(null),
}

/**
 * The account a subdivision of which is credited with an impairment or a
 * provision, by the item (PCG art. 1221-68, read with the accounts of the
 * list that bear its name): 151 risks, 152 charges, 29 fixed assets, 39
 * inventories, 49 third-party accounts, 59 financial accounts. The
 * subdivision is the entity's choice.
 */
export function allowanceCreditAccount(item: AllowanceItem): { account: AccountRef; sources: LawSource[] } {
  const r = Pcg122168.compteCredite({ objetIn: ITEMS[item] })
  return { account: ref(r.compte), sources: [pcg('1221-68', 178), LIST] }
}

export interface ReversalAccounts {
  /** Credited with the reversal: 781, 786, 787, or 7872 for derogatory depreciation reintegrated. */
  credit: AccountRef
  creditSubdivision: AccountRef | null
  /** Debited: 28, 145; null when it depends on the item. */
  debit: AccountRef | null
  sources: LawSource[]
}

/** Accounts of a reversal (PCG art. 1222-78). */
export function reversalAccounts(input: { element: AllowanceElement; level: AllowanceLevel }): ReversalAccounts {
  const r = Pcg122278.reprise({ elementIn: ELEMENTS[input.element], rubriqueIn: LEVELS[input.level] })
  return { credit: ref(r.compteCredite), creditSubdivision: optionalRef(r.subdivisionCreditee), debit: optionalRef(r.compteDebite), sources: [pcg('1222-78', 181), LIST] }
}

// Banks (PCG art. 1215-51)

/**
 * Balances of the subdivisions of 512, one per bank account (debit
 * positive), totalled without offsetting debit and credit balances (PCG art.
 * 1215-51).
 */
export function bankBalances(balancesCents: number[]): { account: AccountRef; debitBalancesCents: number; creditBalancesCents: number; sources: LawSource[] } {
  const r = Pcg121551.soldesBancaires({ soldesIn: balancesCents.map((c, i) => money(c, `balancesCents[${i}]`)) })
  return { account: ref(r.compte), debitBalancesCents: cents(r.soldesDebiteurs), creditBalancesCents: cents(r.soldesCrediteurs), sources: [pcg('1215-51', 173)] }
}

// Allocation of the result (PCG art. 1211-10, 1211-11, 1211-12, 1214-45)

export type ReserveKind = 'legal' | 'unavailable' | 'statutory' | 'regulated' | 'other'

const RESERVES: Record<ReserveKind, Pcg121110.NatureDeReserve> = {
  legal: Pcg121110.NatureDeReserve.ReserveLegale(null),
  unavailable: Pcg121110.NatureDeReserve.ReservesIndisponibles(null),
  statutory: Pcg121110.NatureDeReserve.ReservesStatutairesOuContractuelles(null),
  regulated: Pcg121110.NatureDeReserve.ReservesReglementees(null),
  other: Pcg121110.NatureDeReserve.AutresReserves(null),
}

export interface ResultAllocationInput {
  form: 'company' | 'soleProprietorship'
  profit: boolean
  /** The entity uses 120 and 129 rather than 12; default true. */
  uses120And129?: boolean
  /** Accounts 110 and 119 are open; default true. */
  retainedEarningsSplit?: boolean
}

export interface ResultAllocationAccounts {
  /** The result being allocated: 12, 120 or 129. */
  result: AccountRef
  /** What is neither distributed nor put in reserve: 110, 119 or 11 for a company, 101 for a sole proprietor. */
  unallocated: AccountRef
  /** Each reserve: 106 in the subdivision of the list (1061, 1062, 1063, 1064, 1068). */
  reserves: Record<ReserveKind, AccountRef>
  /** Dividends whose distribution is decided: 457, by the debit of 12, 11 or 106. */
  dividendsPayable: AccountRef
  /** Dividends taken on the retained earnings or on reserves: the account debited. */
  dividendsFromRetainedEarnings: AccountRef
  dividendsFromReserves: AccountRef
  /** Interim dividends (1209), cleared after the allocation decision. */
  interimDividends: AccountRef
  /** Optional account at the opening of the next fiscal year: 88 (not in the list of art. 1121-1, which has no class 8). */
  resultPendingAllocation: string
  sources: LawSource[]
}

/** Accounts of the allocation of the result (PCG art. 1211-10, 1211-11, 1211-12, 1214-45). */
export function resultAllocationAccounts(input: ResultAllocationInput): ResultAllocationAccounts {
  const r = Pcg121112.soldeDuResultat({
    formeIn: input.form === 'company' ? Pcg121112.FormeDeLEntite.Societe(null) : Pcg121112.FormeDeLEntite.EntrepriseIndividuelle(null),
    beneficeIn: input.profit,
    comptes120Et129In: input.uses120And129 ?? true,
    comptes110Et119In: input.retainedEarningsSplit ?? true,
  })
  const reserves = Object.fromEntries(
    (Object.keys(RESERVES) as ReserveKind[]).map((k) => [k, ref(Pcg121110.reserve({ reserveIn: RESERVES[k] }).subdivision)]),
  ) as Record<ReserveKind, AccountRef>
  const dividends = (o: Pcg121445.Origine) => Pcg121445.dividendesAPayer({ origineIn: o, distributionInterditeIn: false })
  const fromResult = dividends(Pcg121445.Origine.ResultatDeLExercice(null))
  return {
    result: ref(r.compteDuResultat),
    unallocated: ref(r.compteDuSoldeNonAffecte),
    reserves,
    dividendsPayable: ref(fromResult.compteCredite),
    dividendsFromRetainedEarnings: ref(dividends(Pcg121445.Origine.ReportANouveau(null)).compteDebite),
    dividendsFromReserves: ref(dividends(Pcg121445.Origine.Reserves(null)).compteDebite),
    interimDividends: ref(r.compteDesAcomptesSurDividendes),
    resultPendingAllocation: String(r.compteDuResultatEnInstance),
    sources: [pcg('1211-12', 154), pcg('1211-11', 154), pcg('1211-10', 153), pcg('1214-45', 168), LIST],
  }
}

/** Whether dividends may be booked to 457 from this origin: reserves whose distribution is forbidden may not (PCG art. 1214-45). */
export function dividendsPayableAccounts(input: { from: 'result' | 'retainedEarnings' | 'reserves'; distributionForbidden?: boolean }): { allowed: boolean; credit: AccountRef; debit: AccountRef; sources: LawSource[] } {
  const origin = input.from === 'result' ? Pcg121445.Origine.ResultatDeLExercice(null) : input.from === 'retainedEarnings' ? Pcg121445.Origine.ReportANouveau(null) : Pcg121445.Origine.Reserves(null)
  const r = Pcg121445.dividendesAPayer({ origineIn: origin, distributionInterditeIn: input.distributionForbidden ?? false })
  return { allowed: r.admis, credit: ref(r.compteCredite), debit: ref(r.compteDebite), sources: [pcg('1214-45', 168)] }
}

// Conversion differences (PCG art. 420-8)

/** Account of a conversion difference at the closing (PCG art. 420-8, accounts of the list): none for cash, which goes to the result (art. 420-7). */
export function conversionDifferenceAccount(input: { item: 'receivable' | 'debt' | 'cash'; increase: boolean }): { conversionDifference: boolean; account: AccountRef | null; subdivision: AccountRef | null; sources: LawSource[] } {
  const item = input.item === 'receivable' ? Pcg4208.ElementEnDevises.Creance(null) : input.item === 'debt' ? Pcg4208.ElementEnDevises.Dette(null) : Pcg4208.ElementEnDevises.Liquidites(null)
  const r = Pcg4208.ecartDeConversion({ elementIn: item, augmentationIn: input.increase })
  return { conversionDifference: r.ecartDeConversion, account: optionalRef(r.compte), subdivision: optionalRef(r.subdivision), sources: [pcg('420-8', 39), LIST] }
}

/**
 * Whether an account is one of the subdivisions of 512 the entity opens for
 * each bank account it holds (PCG art. 1215-51); 517 or 5121 under 51 is not
 * 512 but 5120 is.
 */
export function isBankAccount(account: string): { bankAccount: boolean; sources: LawSource[] } {
  if (!/^\d+$/.test(account)) throw new RangeError(`account must be digits, got ${account}`)
  const prefixes = Array.from({ length: account.length - 1 }, (_, i) => BigInt(account.slice(0, account.length - 1 - i)))
  const r = Pcg121551.compteBancaire({ debutsDuNumeroIn: prefixes })
  return { bankAccount: r.subdivisionDe512, sources: [pcg('1215-51', 173)] }
}

/**
 * The part of the balance of account 12 that is not the result of the
 * fiscal year (products minus charges): an earlier result the allocation
 * decision has not yet cleared (PCG art. 1211-12). Balances credit-positive.
 */
export function resultPendingAllocation(input: { account12BalanceCents: number; productsCents: number; chargesCents: number }): { resultOfYearCents: number; earlierResultCents: number; sources: LawSource[] } {
  const r = Pcg121112.resultatEnInstance({
    soldeDuCompte12In: money(input.account12BalanceCents, 'account12BalanceCents'),
    totalDesProduitsIn: money(input.productsCents, 'productsCents'),
    totalDesChargesIn: money(input.chargesCents, 'chargesCents'),
  })
  return { resultOfYearCents: cents(r.resultatDeLExercice), earlierResultCents: cents(r.resultatAnterieurEnInstance), sources: [pcg('1211-12', 154)] }
}

/** Funds put or left at the entity's disposal by its partners (455) and by the companies of its group (451), credited (PCG art. 1214-45). */
export function currentAccountAccounts(): { partners: AccountRef; group: AccountRef; sources: LawSource[] } {
  const r = Pcg121445.comptesCourants({})
  return { partners: ref(r.compteDesAssocies), group: ref(r.compteDuGroupe), sources: [pcg('1214-45', 168), LIST] }
}

// Taxes (PCG art. 1214-44)

/**
 * Impôt sur les bénéfices: charge 695 by the credit of 444, paid through a
 * cash account; the carry-back claim is credited to 699 (PCG art. 1214-44).
 * The charges and income of the tax group regime (intégration fiscale) go
 * to 698, charges to 6981 and income to 6989 (art. 1221-69).
 */
export function corporateTaxAccounts(): { state: AccountRef; charge: AccountRef; paidThroughCash: boolean; carryBack: AccountRef; taxGroup: AccountRef; taxGroupCharges: AccountRef; taxGroupIncome: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.impotSurLesBenefices({})
  const charges = Pcg122169.integrationFiscale({ natureIn: Pcg122169.Nature.Charge(null) })
  const income = Pcg122169.integrationFiscale({ natureIn: Pcg122169.Nature.Produit(null) })
  return {
    state: ref(r.compteDeLEtat),
    charge: ref(r.compteDeCharge),
    paidThroughCash: r.reglementParUnCompteDeTresorerie,
    carryBack: ref(r.compteDuReportEnArriere),
    taxGroup: ref(charges.compte),
    taxGroupCharges: ref(charges.subdivision),
    taxGroupIncome: ref(income.subdivision),
    sources: [pcg('1214-44', 167), pcg('1221-69', 178), LIST],
  }
}

export interface IncomeTaxChargeAccounts {
  /** 695: the tax due on the profits taxable in France and abroad (foreign tax on profits included); subdivisions may single out the reminders and relief of earlier exercices (`priorYearSubdivisions`). */
  tax: AccountRef
  priorYearSubdivisions: boolean
  /** 696: the supplement of IS due because of distributions. */
  distributionSupplement: AccountRef
  /** 698, with its charges in 6981 and its income in 6989: the tax group. */
  taxGroup: AccountRef
  taxGroupCharges: AccountRef
  taxGroupIncome: AccountRef
  /** 699: the income of the carry-back of deficits. */
  carryBack: AccountRef
  sources: LawSource[]
}

/** The accounts of the taxes on profits (PCG art. 1221-69): 695 (France and abroad), 696, 698 (6981, 6989), 699. */
export function incomeTaxChargeAccounts(): IncomeTaxChargeAccounts {
  const r = Pcg122169.impotsSurLesBenefices({})
  return {
    tax: ref(r.compteImpot),
    priorYearSubdivisions: r.subdivisionsExercicesAnterieurs,
    distributionSupplement: ref(r.compteSupplementDistributions),
    taxGroup: ref(r.compteIntegrationFiscale),
    taxGroupCharges: ref(r.compteIntegrationFiscaleCharges),
    taxGroupIncome: ref(r.compteIntegrationFiscaleProduits),
    carryBack: ref(r.compteReportEnArriere),
    sources: [pcg('1221-69', 178), LIST],
  }
}

/** The accounts of the employees' profit-sharing (PCG art. 1221-69): 691 debited by the credit of 4284 at the closing, then a subdivision of 424 once approved. */
export function profitSharingAccounts(): { charge: AccountRef; provisionedDebt: AccountRef; specialReserve: AccountRef; sources: LawSource[] } {
  const r = Pcg122169.participation({})
  return { charge: ref(r.compteCharge), provisionedDebt: ref(r.compteDetteProvisionnee), specialReserve: ref(r.compteReserveSpeciale), sources: [pcg('1221-69', 178), LIST] }
}

/**
 * The account of a pay (PCG art. 1221-64): 641 for every pay of the staff,
 * managers and directors of a company included; a sole trader may book in
 * 644 the pay and contributions of the exploitant and his family when no
 * other pay rewards the work (`useAccount644`), and then states how it is
 * computed and the profit before it (`disclose`). Reimbursements of staff
 * costs go to 649, staff made available and invoiced to 7084.
 */
export function payAccount(input: { soleTrader: boolean; exploitantWork: boolean; useAccount644?: boolean }): { account: AccountRef; disclose: boolean; reimbursements: AccountRef; staffMadeAvailable: AccountRef; sources: LawSource[] } {
  const r = Pcg122164.remuneration({ entrepriseIndividuelleIn: input.soleTrader, travailDeLExploitantIn: input.exploitantWork, choixDuCompte644In: input.useAccount644 ?? false })
  const b = Pcg122164.remboursements({})
  return { account: ref(r.compte), disclose: r.informationsAIndiquer, reimbursements: ref(b.compteRemboursements), staffMadeAvailable: ref(b.compteMiseADisposition), sources: [pcg('1221-64', 177), LIST] }
}

export type OtherTax = 'payrollTax' | 'cet' | 'propertyTax' | 'otherLocalTax' | 'companyVehicleTax' | 'registrationDuties'

const OTHER_TAXES: Record<OtherTax, Pcg121444.AutreImpot> = {
  payrollTax: Pcg121444.AutreImpot.TaxeSurLesSalaires(null),
  cet: Pcg121444.AutreImpot.ContributionEconomiqueTerritoriale(null),
  propertyTax: Pcg121444.AutreImpot.TaxesFoncieres(null),
  otherLocalTax: Pcg121444.AutreImpot.AutresImpotsLocaux(null),
  companyVehicleTax: Pcg121444.AutreImpot.TaxeSurLesVehiculesDesSocietes(null),
  registrationDuties: Pcg121444.AutreImpot.DroitsDEnregistrementEtDeTimbre(null),
}

/**
 * Another tax: credited to 447 « Autres impôts, taxes et versements
 * assimilés » (PCG art. 1214-44) by the debit of its charge account of the
 * list (6311 taxe sur les salaires, 63511 CET, 63512, 63513, 63514, 6354).
 */
export function otherTaxAccounts(tax: OtherTax): { credit: AccountRef; charge: AccountRef; sources: LawSource[] } {
  const r = Pcg121444.autresImpots({ impotIn: OTHER_TAXES[tax] })
  return { credit: ref(r.compteCredite), charge: ref(r.compteDeCharge), sources: [pcg('1214-44', 167), LIST] }
}

// Provisions and impairments (PCG art. 1211-15, 1212-29, 1213-39, 1214-49, 1215-59)

/** What the provision or impairment covers: a risk or charge (15), or the impairment of fixed assets (29), stocks (39), third-party accounts (49) or marketable securities (59). */
export type ProvisionItem = 'riskOrCharge' | 'fixedAssets' | 'stocks' | 'thirdParties' | 'securities'

export interface ProvisionAccounts {
  /** The account of the provision or impairment: 15, 29, 39, 49 or 590. */
  account: AccountRef
  /** The heading of the list it belongs to (59 for 590), when other than the account. */
  heading: AccountRef | null
  /** Debited with the allowance. */
  allowance: AccountRef
  /** Credited with the reversal. */
  reversal: AccountRef
  sources: LawSource[]
}

const RUBRIQUES_15: Record<AllowanceLevel, Pcg121115.Rubrique> = {
  operating: Pcg121115.Rubrique.Exploitation(null),
  financial: Pcg121115.Rubrique.Financiere(null),
  exceptional: Pcg121115.Rubrique.Exceptionnelle(null),
}
const RUBRIQUES_29: Record<AllowanceLevel, Pcg121229.Rubrique> = {
  operating: Pcg121229.Rubrique.Exploitation(null),
  financial: Pcg121229.Rubrique.Financiere(null),
  exceptional: Pcg121229.Rubrique.Exceptionnelle(null),
}

/**
 * Accounts of a provision (15) or an impairment (29, 39, 49, 59): the
 * account, the allowance and the reversal accounts the article of its class
 * names. `level` is read for 15 and 29 (681, 686 or 687; 781, 786, 787 or
 * 78) and for 49 (exceptional: 6876 and 7876, else 6817 and 7817); 39 is
 * always 68 and 78, 59 always 6866 and 7866.
 */
export function provisionAccounts(input: { item: ProvisionItem; level?: AllowanceLevel }): ProvisionAccounts {
  const level = input.level ?? 'operating'
  switch (input.item) {
    case 'riskOrCharge': {
      const r = Pcg121115.compteDeProvision({ rubriqueIn: RUBRIQUES_15[level] })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1211-15', 155), LIST] }
    }
    case 'fixedAssets': {
      const r = Pcg121229.compteDeDepreciation({ rubriqueIn: RUBRIQUES_29[level] })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1212-29', 161), LIST] }
    }
    case 'stocks': {
      const r = Pcg121339.compteDeDepreciation({})
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1213-39', 163), LIST] }
    }
    case 'thirdParties': {
      const r = Pcg121449.compteDeDepreciation({ exceptionnelleIn: level === 'exceptional' })
      return { account: ref(r.compte), heading: null, allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1214-49', 172), LIST] }
    }
    case 'securities': {
      const r = Pcg121559.compteDeDepreciation({})
      return { account: ref(r.compte), heading: ref(r.compteDeLaRubrique), allowance: ref(r.compteDeDotation), reversal: ref(r.compteDeReprise), sources: [pcg('1215-59', 174), LIST] }
    }
  }
}
