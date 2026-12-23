/**
 * The fichier des écritures comptables (FEC) of LPF art. A47 A-1: its
 * fields and their order, the checks of a header and of one line, the
 * convention of the "Sens" field, which entries the file holds and in what
 * order, and its name.
 *
 * Catala has no strings: the reading of characters (a date AAAAMMJJ, a
 * number with a decimal comma) is done here, in TypeScript, as the article
 * says (XII); what each field must hold, which may be blank, the order of
 * the entries and the numbering are decided by the rule in Catala
 * (codes/livre_des_procedures_fiscales/.../article_a47_a_1.catala_fr).
 */

import * as R from '@kledg/catala-runtime'
import { art, day, iso, type Dated } from '../commun/common.js'
import * as Fec from '../../generated/Lpf_a47_a_1.js'

const SOURCE = art('LPF, art. A47 A-1', 'LEGIARTI000027804775')
const noRule = (asOf: string) => ({ applicable: false as const, asOf })

/**
 * VII: accounts kept under commercial law (the general case). VIII 3°:
 * non-commercial (BNC) or agricultural (BA) profits with commercial-law
 * accounts; 5° and 7°: BA and BNC with cash accounting.
 */
export type FecRegime = 'commercial' | 'bncOrBaCommercial' | 'baCash' | 'bncCash'
/** Debit and credit columns, or "Montant" and "Sens" (VII 2°, VIII 4°, 6°, 8°). */
export type FecPresentation = 'debitCredit' | 'amountDirection'
export type FecFieldType = 'alphanumeric' | 'date' | 'numeric'

/** Field names as the article's tables write them. */
const FIELD_NAMES: Record<Fec.Champ['tag'], string> = {
  JournalCode: 'JournalCode',
  JournalLib: 'JournalLib',
  EcritureNum: 'EcritureNum',
  EcritureDate: 'EcritureDate',
  CompteNum: 'CompteNum',
  CompteLib: 'CompteLib',
  CompAuxNum: 'CompAuxNum',
  CompAuxLib: 'CompAuxLib',
  PieceRef: 'PieceRef',
  PieceDate: 'PieceDate',
  EcritureLib: 'EcritureLib',
  Debit: 'Debit',
  Credit: 'Credit',
  // VIII 7° names field 13 "Crédit".
  CreditAccentue: 'Crédit',
  EcritureLet: 'EcritureLet',
  DateLet: 'DateLet',
  ValidDate: 'ValidDate',
  Montantdevise: 'Montantdevise',
  Idevise: 'Idevise',
  Montant: 'Montant',
  Sens: 'Sens',
  DateRglt: 'DateRglt',
  ModeRglt: 'ModeRglt',
  NatOp: 'NatOp',
  IdClient: 'IdClient',
}
const FIELDS_BY_NAME = new Map(Object.entries(FIELD_NAMES).map(([tag, name]) => [name, tag as Fec.Champ['tag']]))
const TYPES: Record<Fec.TypeDeChamp['tag'], FecFieldType> = { Alphanumerique: 'alphanumeric', DateAAAAMMJJ: 'date', Numerique: 'numeric' }

function regime(r: FecRegime = 'commercial'): Fec.Regime {
  switch (r) {
    case 'commercial':
      return Fec.Regime.DroitCommercial(R.UNIT)
    case 'bncOrBaCommercial':
      return Fec.Regime.BncOuBaDroitCommercial(R.UNIT)
    case 'baCash':
      return Fec.Regime.BaTresorerie(R.UNIT)
    case 'bncCash':
      return Fec.Regime.BncTresorerie(R.UNIT)
  }
}

function presentation(p: FecPresentation = 'debitCredit'): Fec.Presentation {
  return p === 'debitCredit' ? Fec.Presentation.DebitEtCredit(R.UNIT) : Fec.Presentation.MontantEtSens(R.UNIT)
}

export interface FecOptions {
  /** Closing date of the fiscal year (yyyy-mm-dd), the day the article is read on. */
  asOf: string
  regime?: FecRegime
  presentation?: FecPresentation
}

export interface FecField {
  /** 1-based position in the line. */
  rank: number
  name: string
  type: FecFieldType
  /** "(à blanc si non utilisé)". */
  optional: boolean
}

export interface FecFieldSpec {
  fields: FecField[]
  /** VI 1° c: zones separated by a tab or "|". */
  separators: ['\t', '|']
  /** XII 4°. */
  dateFormat: 'AAAAMMJJ'
  /** XII 2°: the comma separates the decimals; no thousands separator. */
  decimalSeparator: ','
}

/** The fields every line of the FEC starts with, in order (VII 1° and 2°, VIII 3° to 8°). More fields may follow. */
export function fecFieldSpec(options: FecOptions): Dated<FecFieldSpec> {
  const asOf = day(options.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(options.asOf)
  const r = Fec.champs({ dateAppreciationIn: asOf, regimeIn: regime(options.regime), presentationIn: presentation(options.presentation) })
  return {
    applicable: true,
    asOf: options.asOf,
    version: texte.tag,
    sources: [SOURCE],
    fields: r.informations.map((i) => ({ rank: Number(i.rang), name: FIELD_NAMES[i.champ.tag], type: TYPES[i.typeDeChamp.tag], optional: i.facultative })),
    separators: ['\t', '|'],
    dateFormat: 'AAAAMMJJ',
    decimalSeparator: ',',
  }
}

/** Ranks (1-based) where the first line of a flat file does not name the expected field (VII 4°, VIII 9°). */
export function fecHeaderErrors(options: FecOptions & { header: string[] }): Dated<{ conforming: boolean; mismatchedRanks: number[] }> {
  const asOf = day(options.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(options.asOf)
  const noms = options.header.map((name) => {
    const tag = FIELDS_BY_NAME.get(name)
    return tag === undefined ? R.absent : R.present(R.inj(tag, R.UNIT) as Fec.Champ)
  })
  const r = Fec.enTete({ dateAppreciationIn: asOf, regimeIn: regime(options.regime), presentationIn: presentation(options.presentation), nomsIn: noms })
  return { applicable: true, asOf: options.asOf, version: texte.tag, sources: [SOURCE], conforming: r.conforme, mismatchedRanks: r.ecarts.map(Number) }
}

/** A date AAAAMMJJ, no separator, that is a calendar day (XII 4°). */
export function isFecDate(value: string): boolean {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(value)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate()
}

/**
 * A number as XII 2° writes it: decimal digits, the comma before the
 * decimals, no thousands separator, possibly signed by its first character
 * or by its last one, right of the decimals.
 */
export function isFecNumber(value: string): boolean {
  return /^[+-]?\d+(,\d+)?$/.test(value) || /^\d+(,\d+)?[+-]$/.test(value)
}

const SENS: Record<string, Fec.ValeurDeSens['tag']> = { D: 'D', C: 'C', '+1': 'PlusUn', '-1': 'MoinsUn' }
const sensOf = (v: string | undefined): Fec.ValeurDeSens => R.inj(SENS[v ?? ''] ?? 'AutreValeur', R.UNIT) as Fec.ValeurDeSens

export type FecLineErrorKind = 'missingField' | 'blank' | 'malformed' | 'accountNotInChart' | 'unknownDirection'
const KINDS: Record<Fec.NatureDErreur['tag'], FecLineErrorKind> = {
  ZoneManquante: 'missingField',
  ZoneABlanc: 'blank',
  ValeurMalFormee: 'malformed',
  CompteHorsPlan: 'accountNotInChart',
  SensInconnu: 'unknownDirection',
}

export interface FecLineError {
  rank: number
  field: string
  kind: FecLineErrorKind
}

/**
 * The errors of one line of a FEC, its zones already split on the separator
 * (`fields`): a required zone missing or blank, a date or a number not
 * written as XII says, an account number whose first three characters are
 * not digits (VII 1°, information 5), a "Sens" other than D, C, +1 or -1 (X).
 * Zones beyond those of the table are allowed.
 */
export function fecLineErrors(options: FecOptions & { fields: string[] }): Dated<{ errors: FecLineError[] }> {
  const asOf = day(options.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(options.asOf)
  const spec = Fec.champs({ dateAppreciationIn: asOf, regimeIn: regime(options.regime), presentationIn: presentation(options.presentation) }).informations
  const zones = options.fields.map((value, i) => {
    const info = spec[i]
    const v = value.trim()
    const type = info?.typeDeChamp.tag
    return {
      renseignee: v !== '',
      bienFormee: type === 'DateAAAAMMJJ' ? isFecDate(v) : type === 'Numerique' ? isFecNumber(v) : true,
      troisPremiersChiffres: /^\d{3}/.test(v),
    }
  })
  const sensRank = spec.find((i) => i.champ.tag === 'Sens')?.rang
  const sens = sensOf(sensRank === undefined ? undefined : options.fields[Number(sensRank) - 1]?.trim())
  const r = Fec.ligne({
    dateAppreciationIn: asOf,
    regimeIn: regime(options.regime),
    presentationIn: presentation(options.presentation),
    zonesIn: zones,
    sensIn: sens,
  })
  return {
    applicable: true,
    asOf: options.asOf,
    version: texte.tag,
    sources: [SOURCE],
    errors: r.erreurs.map((e) => ({ rank: Number(e.rang), field: FIELD_NAMES[e.champ.tag], kind: KINDS[e.nature.tag] })),
  }
}

/** Whether the "Sens" values of a file keep to one of the two conventions of X: D and C, or +1 and -1 (no space). */
export function fecDirectionConvention(input: { asOf: string; values: string[] }): Dated<{ conforming: boolean; letters: boolean; digits: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = Fec.conventionDeSens({ dateAppreciationIn: asOf, valeursIn: input.values.map((v) => sensOf(v.trim())) })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], conforming: r.conforme, letters: r.lettres, digits: r.chiffres }
}

export interface FecEntry {
  /** Position of EcritureNum in its sequence (a whole number). */
  number: number
  /** Validation day (yyyy-mm-dd). */
  validatedOn: string
  /** Entry carrying forward the balances of the previous fiscal year (à-nouveaux). */
  opening?: boolean
  /** Centralisation entry of an auxiliary journal. */
  centralisation?: boolean
  /** Entry that closes the income and expense accounts (classes 6 and 7) into the result. */
  incomeExpenseClosing?: boolean
}

export interface FecEntryOrder {
  conforming: boolean
  /** Indexes of the entries the file must not hold: centralisation, closing of income and expense accounts (VII 1°). */
  excluded: number[]
  /** Indexes of the entries validated before the previous one: the file is in chronological order of validation (VII 1°). */
  outOfValidationOrder: number[]
  /** Numbers after which the sequence skips or repeats a number ("séquence continue", information 3). */
  sequenceBreaks: number[]
  /** Numbers of opening entries that are not among the first numbers (VII 3°). */
  misnumberedOpenings: number[]
}

/**
 * Which entries the FEC holds and in what order (VII 1° and 3°, VIII 1° and
 * 2°), `entries` in file order. A numbering per journal is checked journal
 * by journal: call once per journal with its entries.
 */
export function fecEntryOrder(input: { asOf: string; entries: FecEntry[] }): Dated<FecEntryOrder> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = Fec.ecritures({
    dateAppreciationIn: asOf,
    ecrituresIn: input.entries.map((e, i) => {
      if (!Number.isSafeInteger(e.number)) throw new RangeError(`entries[${i}].number must be a whole number, got ${e.number}`)
      return {
        numero: BigInt(e.number),
        dateDeValidation: day(e.validatedOn),
        repriseDesSoldes: e.opening ?? false,
        centralisation: e.centralisation ?? false,
        soldeDesChargesEtProduits: e.incomeExpenseClosing ?? false,
      }
    }),
  })
  const toIndex = (ranks: readonly R.Integer[]) => ranks.map((x) => Number(x) - 1)
  return {
    applicable: true,
    asOf: input.asOf,
    version: texte.tag,
    sources: [SOURCE],
    conforming: r.conforme,
    excluded: toIndex(r.exclues),
    outOfValidationOrder: toIndex(r.horsOrdreDeValidation),
    sequenceBreaks: r.rupturesDeSequence.map(Number),
    misnumberedOpenings: r.reprisesMalNumerotees.map(Number),
  }
}

/** Name of the FEC (IX): SirenFECAAAAMMJJ, the SIREN of the taxpayer and the closing date of the fiscal year. */
export function fecFileName(input: { siren: string; closingDate: string }): Dated<{ fileName: string }> {
  if (!/^\d{9}$/.test(input.siren)) throw new RangeError(`siren must be 9 digits, got ${input.siren}`)
  const asOf = day(input.closingDate)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.closingDate)
  const r = Fec.nomDuFichier({ dateAppreciationIn: asOf })
  return { applicable: true, asOf: input.closingDate, version: texte.tag, sources: [SOURCE], fileName: `${input.siren}FEC${iso(r.dateDuNom).replace(/-/g, '')}` }
}

export type FecCharacterSet = 'ascii' | 'iso8859-15' | 'utf8' | 'ebcdic' | 'other'

const CHARSETS: Record<FecCharacterSet, Fec.JeuDeCaracteres> = {
  ascii: Fec.JeuDeCaracteres.Ascii(null),
  'iso8859-15': Fec.JeuDeCaracteres.Iso8859_15(null),
  utf8: Fec.JeuDeCaracteres.Utf8(null),
  ebcdic: Fec.JeuDeCaracteres.Ebcdic(null),
  other: Fec.JeuDeCaracteres.AutreJeu(null),
}

/**
 * Whether the FEC may be encoded in this character set (XII 1°): ASCII,
 * ISO 8859-15 or UTF-8. EBCDIC (III 1°) is for the copies of I, not for the
 * file. `asOf`: the day the file is handed over.
 */
export function fecCharacterSet(input: { asOf: string; characterSet: FecCharacterSet }): Dated<{ allowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = Fec.codageDesCaracteres({ dateAppreciationIn: asOf, jeuIn: CHARSETS[input.characterSet] })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], allowed: r.admis }
}

/** Which optional fields of one line are filled. */
export interface FecOptionalFields {
  compAuxNum?: boolean
  compAuxLib?: boolean
  ecritureLet?: boolean
  dateLet?: boolean
  montantdevise?: boolean
  idevise?: boolean
}

/**
 * The paired fields of a line (VII 1°, fields 7 and 8, 14 and 15, 17 and
 * 18): the auxiliary account label goes with its number, the lettering date
 * with the lettering, the currency with the amount in currency. Reading: the
 * text describes each by the other, each « à blanc si non utilisé »; one
 * filled without the other is reported, by the field names of the article.
 */
export function fecPairedFields(input: { asOf: string; fields: FecOptionalFields }): Dated<{ conforming: boolean; unpaired: string[] }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const f = input.fields
  const r = Fec.zonesLiees({
    dateAppreciationIn: asOf,
    zonesIn: {
      compAuxNum: f.compAuxNum ?? false,
      compAuxLib: f.compAuxLib ?? false,
      ecritureLet: f.ecritureLet ?? false,
      dateLet: f.dateLet ?? false,
      montantdevise: f.montantdevise ?? false,
      idevise: f.idevise ?? false,
    },
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], conforming: r.conforme, unpaired: r.zonesSeules.map((c) => FIELD_NAMES[c.tag]) }
}

const RECORD_SEPARATORS: Record<string, Fec.SeparateurDEnregistrement['tag']> = { '\r': 'RetourChariot', '\n': 'FinDeLigne', '\r\n': 'RetourChariotEtFinDeLigne' }
const FIELD_SEPARATORS: Record<string, Fec.SeparateurDeZone['tag']> = { '\t': 'Tabulation', '|': 'BarreVerticale' }

/**
 * Whether the separators of a flat FEC are those of VI 1°: records
 * separated by carriage return and/or line feed ("\r", "\n" or "\r\n",
 * a), zones by a tab or "|" (c).
 */
export function fecSeparators(input: { asOf: string; recordSeparator: string; fieldSeparator: string }): Dated<{ recordSeparatorAllowed: boolean; fieldSeparatorAllowed: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = Fec.separateurs({
    dateAppreciationIn: asOf,
    separateurDEnregistrementIn: R.inj(RECORD_SEPARATORS[input.recordSeparator] ?? 'AutreSeparateurDEnregistrement', R.UNIT) as Fec.SeparateurDEnregistrement,
    separateurDeZoneIn: R.inj(FIELD_SEPARATORS[input.fieldSeparator] ?? 'AutreSeparateurDeZone', R.UNIT) as Fec.SeparateurDeZone,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], recordSeparatorAllowed: r.enregistrementAdmis, fieldSeparatorAllowed: r.zoneAdmise }
}

/** The side a "Sens" value gives the amount (X): "D" and "+1" debit, "C" and "-1" credit; any other value (spaces inside included), none. */
export function fecDirectionSide(input: { asOf: string; value: string }): Dated<{ side: 'debit' | 'credit' | null }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const r = Fec.sensDuMontant({ dateAppreciationIn: asOf, valeurIn: sensOf(input.value.trim()) })
  const side = r.cote.tag === 'Present' ? (r.cote.value.tag === 'AuDebit' ? 'debit' : 'credit') : null
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], side }
}

/**
 * The value of a number of the FEC (XII 2°): decimal digits, the comma
 * before the decimals, no thousands separator, signed by its first
 * character or by the last one right of the decimals. `cents` is the value
 * in cents when it has no more than two significant decimals and is a safe
 * integer, else null (the text sets no number of decimals); `value` is the
 * exact value as a decimal string with a point. Null when the value is not
 * a FEC number (`isFecNumber`).
 */
export function fecNumberValue(input: { asOf: string; value: string }): Dated<{ value: string; cents: number | null }> | null {
  const v = input.value.trim()
  const m = /^([+-]?)(\d+)(?:,(\d+))?$/.exec(v) ?? /^()(\d+)(?:,(\d+))?([+-])$/.exec(v)
  if (!m) return null
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return noRule(input.asOf)
  const sign = m[1] || m[4] || ''
  const decimals = m[3] ?? ''
  const r = Fec.valeurNumerique({
    dateAppreciationIn: asOf,
    negatifIn: sign === '-',
    partieEntiereIn: BigInt(m[2]),
    chiffresDecimauxIn: BigInt(decimals === '' ? '0' : decimals),
    nombreDeDecimalesIn: BigInt(decimals.length),
  })
  const d = r.valeur
  // Exact decimal string of num/den (den is a power of 2 and 5 here).
  const negative = d.num < 0n
  const abs = negative ? -d.num : d.num
  let den = d.den
  let scale = 0
  while (den !== 1n && scale < 64) {
    if ((10n ** BigInt(scale)) % den === 0n) break
    scale++
  }
  const scaled = (abs * 10n ** BigInt(scale)) / den
  const digits = scaled.toString().padStart(scale + 1, '0')
  const value = (negative ? '-' : '') + (scale === 0 ? digits : `${digits.slice(0, -scale)}.${digits.slice(-scale)}`)
  const hundred = d.num * 100n
  const exact = hundred % d.den === 0n
  const c = exact ? hundred / d.den : null
  const cents = c !== null && c <= BigInt(Number.MAX_SAFE_INTEGER) && c >= -BigInt(Number.MAX_SAFE_INTEGER) ? Number(c) : null
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], value, cents }
}

/**
 * Number of the next entry of the file of an exercice: the one after the
 * highest number given (« séquence continue », LPF art. A47 A-1, VII and
 * VIII), 1 for the first. `openingBalance`: the entry to number takes up the
 * balances of the exercice before; `openingBalanceNumbersFirst` says whether
 * it is still among the first numbers, which VII 3° keeps for those entries
 * (`openingNumbers`: the numbers already given to them). Reserving number 1
 * for that entry before any other is the caller's choice.
 */
export function nextEntryNumber(input: { asOf: string; numbers: number[]; openingNumbers?: number[]; openingBalance?: boolean }): Dated<{ number: number; openingBalanceNumbersFirst: boolean }> {
  const asOf = day(input.asOf)
  const { texte } = Fec.texteApplicable({ dateAppreciationIn: asOf })
  if (texte.tag === 'AucunTexte') return { applicable: false, asOf: input.asOf }
  const whole = (n: number, name: string): bigint => {
    if (!Number.isSafeInteger(n)) throw new RangeError(`${name} must be a whole number, got ${n}`)
    return BigInt(n)
  }
  const r = Fec.prochainNumero({
    dateAppreciationIn: asOf,
    numerosIn: input.numbers.map((n, i) => whole(n, `numbers[${i}]`)),
    numerosDeRepriseIn: (input.openingNumbers ?? []).map((n, i) => whole(n, `openingNumbers[${i}]`)),
    repriseDesSoldesIn: input.openingBalance ?? false,
  })
  return { applicable: true, asOf: input.asOf, version: texte.tag, sources: [SOURCE], number: Number(r.numero), openingBalanceNumbersFirst: r.repriseParmiLesPremiers }
}
