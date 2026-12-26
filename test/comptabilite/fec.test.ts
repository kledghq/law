import { describe, expect, it } from 'vitest'
import * as Fec from '../../src/modules/Lpf_a47_a_1.js'
import { absent, CatalaError, date, int, integer, isoDate, optional, present, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const commercial = Fec.Regime.DroitCommercial(null)
const debitCredit = Fec.Presentation.DebitEtCredit(null)

// The 18 fields of VII 1°, by the case of the Champ enumeration (the article's names).
const HEADER = [
  'JournalCode',
  'JournalLib',
  'EcritureNum',
  'EcritureDate',
  'CompteNum',
  'CompteLib',
  'CompAuxNum',
  'CompAuxLib',
  'PieceRef',
  'PieceDate',
  'EcritureLib',
  'Debit',
  'Credit',
  'EcritureLet',
  'DateLet',
  'ValidDate',
  'Montantdevise',
  'Idevise',
] as const

const champs = (regime = commercial, presentation = debitCredit) => Fec.champs({ ...on('2025-12-31'), regimeIn: regime, presentationIn: presentation }).informations

describe('fields of the FEC (LPF art. A47 A-1, VII and VIII)', () => {
  it('gives the 18 fields in order', () => {
    const r = champs()
    expect(r.map((f) => f.champ.tag)).toEqual(HEADER)
    expect(r.filter((f) => f.facultative).map((f) => int(f.rang))).toEqual([7, 8, 14, 15, 17, 18])
    expect(r.filter((f) => f.typeDeChamp.tag === 'DateAAAAMMJJ').map((f) => f.champ.tag)).toEqual(['EcritureDate', 'PieceDate', 'DateLet', 'ValidDate'])
    expect(r.filter((f) => f.typeDeChamp.tag === 'Numerique').map((f) => f.champ.tag)).toEqual(['Debit', 'Credit', 'Montantdevise'])
    expect(textInForce(Fec, '2025-12-31')?.version).toBe('Lpfa47a1_2013_08_02')
  })

  it('separates the zones by a tab or "|" (VI 1° c)', () => {
    const sep = (zone: Fec.SeparateurDeZone) =>
      Fec.separateurs({ ...on('2025-12-31'), separateurDEnregistrementIn: Fec.SeparateurDEnregistrement.FinDeLigne(null), separateurDeZoneIn: zone }).zoneAdmise
    expect(sep(Fec.SeparateurDeZone.Tabulation(null))).toBe(true)
    expect(sep(Fec.SeparateurDeZone.BarreVerticale(null))).toBe(true)
    expect(sep(Fec.SeparateurDeZone.AutreSeparateurDeZone(null))).toBe(false)
  })

  it('follows the regime and the presentation', () => {
    expect(
      champs(commercial, Fec.Presentation.MontantEtSens(null))
        .slice(11, 13)
        .map((f) => f.champ.tag),
    ).toEqual(['Montant', 'Sens'])
    const bnc = champs(Fec.Regime.BncTresorerie(null))
    expect(bnc).toHaveLength(22)
    // VIII 7° names field 13 "Crédit".
    expect(bnc[12].champ.tag).toBe('CreditAccentue')
    expect(bnc.slice(18).map((f) => f.champ.tag)).toEqual(['DateRglt', 'ModeRglt', 'NatOp', 'IdClient'])
    expect(champs(Fec.Regime.BaTresorerie(null))).toHaveLength(21)
    expect(
      champs(Fec.Regime.BncOuBaDroitCommercial(null))
        .filter((f) => f.facultative)
        .map((f) => int(f.rang)),
    ).toEqual([1, 2, 5, 7, 8, 14, 15, 17, 18])
  })

  it('has no rule before 2 August 2013', () => {
    expect(textInForce(Fec, '2013-08-01')).toBeNull()
  })
})

describe('header of the file (VII 4°)', () => {
  const enTete = (names: readonly string[]) =>
    Fec.enTete({
      ...on('2025-12-31'),
      regimeIn: commercial,
      presentationIn: debitCredit,
      nomsIn: names.map((n) => (n in Fec.Champ ? present(Fec.Champ[n as keyof typeof Fec.Champ](null)) : absent)),
    })

  it('accepts the names in order, and more zones after them', () => {
    expect(enTete([...HEADER, 'Analytique']).conforme).toBe(true)
  })

  it('reports swapped and missing names', () => {
    const header = [...HEADER.slice(0, 11), 'Credit', 'Debit', ...HEADER.slice(13, 16)]
    expect(enTete(header).ecarts.map(int)).toEqual([12, 13, 17, 18])
  })
})

describe('errors of one line (VII, X, XII)', () => {
  // A zone as the caller reads it: filled or blank, written as XII says (the
  // reading of characters is the caller's), its first three characters digits.
  const zone = (value: string, wellFormed = true): Fec.Zone => ({ renseignee: value.trim() !== '', bienFormee: wellFormed, troisPremiersChiffres: /^\d{3}/.test(value) })
  const line = ['VE', 'Ventes', '42', '20250115', '411000', 'Clients', '', '', 'F2025-001', '20250115', 'Facture 1', '1200,00', '0,00', '', '', '20250116', '', '']
  const ligne = (zones: Fec.Zone[], presentation = debitCredit, sens: Fec.ValeurDeSens = Fec.ValeurDeSens.AutreValeur(null)) =>
    Fec.ligne({ ...on('2025-12-31'), regimeIn: commercial, presentationIn: presentation, zonesIn: zones, sensIn: sens }).erreurs.map((e) => ({ rank: int(e.rang), field: e.champ.tag, kind: e.nature.tag }))

  it('accepts a well-formed line', () => {
    expect(ligne(line.map((v) => zone(v)))).toEqual([])
  })

  it('reports blank, malformed, account and missing zones', () => {
    // PieceDate "2025-01-15" and Debit "1 200,00" are not written as XII says.
    const bad = [...line.slice(0, 4), 'ABC', 'Clients', '', '', 'F1', '2025-01-15', '', '1 200,00', '0', '', '', '20250116']
    const zones = bad.map((v, i) => zone(v, i !== 9 && i !== 11))
    expect(ligne(zones)).toEqual([
      { rank: 5, field: 'CompteNum', kind: 'CompteHorsPlan' },
      { rank: 10, field: 'PieceDate', kind: 'ValeurMalFormee' },
      { rank: 11, field: 'EcritureLib', kind: 'ZoneABlanc' },
      { rank: 12, field: 'Debit', kind: 'ValeurMalFormee' },
      { rank: 17, field: 'Montantdevise', kind: 'ZoneManquante' },
      { rank: 18, field: 'Idevise', kind: 'ZoneManquante' },
    ])
  })

  it('checks the Sens of the Montant and Sens presentation', () => {
    const zones = [...line.slice(0, 11), '1200,00', '+1', ...line.slice(13)].map((v) => zone(v))
    const montantSens = Fec.Presentation.MontantEtSens(null)
    expect(ligne(zones, montantSens, Fec.ValeurDeSens.PlusUn(null))).toEqual([])
    // "+ 1": a space inside is none of D, C, +1, -1.
    expect(ligne(zones, montantSens, Fec.ValeurDeSens.AutreValeur(null))).toEqual([{ rank: 13, field: 'Sens', kind: 'SensInconnu' }])
  })
})

describe('convention of the Sens (X)', () => {
  it('refuses a mix of the two conventions', () => {
    const conforme = (valeurs: Fec.ValeurDeSens[]) => Fec.conventionDeSens({ ...on('2025-12-31'), valeursIn: valeurs }).conforme
    expect(conforme([Fec.ValeurDeSens.D(null), Fec.ValeurDeSens.C(null)])).toBe(true)
    expect(conforme([Fec.ValeurDeSens.D(null), Fec.ValeurDeSens.MoinsUn(null)])).toBe(false)
  })
})

describe('entries of the file and their order (VII 1° and 3°)', () => {
  const ecriture = (numero: number, validatedOn: string, flags: { opening?: boolean; incomeExpenseClosing?: boolean } = {}): Fec.Ecriture => ({
    numero: integer(numero),
    dateDeValidation: date(validatedOn),
    repriseDesSoldes: flags.opening ?? false,
    centralisation: false,
    soldeDesChargesEtProduits: flags.incomeExpenseClosing ?? false,
  })

  it('finds excluded entries, order, gaps and misnumbered openings', () => {
    const r = Fec.ecritures({
      ...on('2025-12-31'),
      ecrituresIn: [ecriture(1, '2025-03-01'), ecriture(2, '2025-03-02'), ecriture(4, '2025-02-01', { opening: true }), ecriture(5, '2026-01-10', { incomeExpenseClosing: true })],
    })
    expect(r.conforme).toBe(false)
    // Ranks in the file (1-based): the 4th entry is excluded, the 3rd is out of order.
    expect(r.exclues.map(int)).toEqual([4])
    expect(r.horsOrdreDeValidation.map(int)).toEqual([3])
    expect(r.rupturesDeSequence.map(int)).toEqual([2])
    expect(r.reprisesMalNumerotees.map(int)).toEqual([4])
  })

  it('accepts openings first, then entries in validation order', () => {
    const r = Fec.ecritures({ ...on('2025-12-31'), ecrituresIn: [ecriture(1, '2025-01-15', { opening: true }), ecriture(2, '2025-01-15'), ecriture(3, '2025-02-01')] })
    expect(r.conforme).toBe(true)
  })
})

describe('name of the file (IX)', () => {
  it('names the file after the SIREN and the closing date', () => {
    // SirenFECAAAAMMJJ: the date of the name is the closing date.
    expect(isoDate(Fec.nomDuFichier(on('2026-06-30')).dateDuNom)).toBe('2026-06-30')
  })
})

describe('numbers and dates of the zones (XII 2° and 4°)', () => {
  const amount = (day: string, negative: boolean, whole: bigint, decimals: string) =>
    Fec.valeurNumerique({ ...on(day), negatifIn: negative, partieEntiereIn: whole, chiffresDecimauxIn: BigInt(decimals || '0'), nombreDeDecimalesIn: BigInt(decimals.length) })
  const day = (d: string, yyyymmdd: string) =>
    Fec.dateAAAAMMJJ({ ...on(d), aaaaIn: BigInt(yyyymmdd.slice(0, 4)), mmIn: BigInt(yyyymmdd.slice(4, 6)), jjIn: BigInt(yyyymmdd.slice(6, 8)) })

  it('gives the amount of a number that falls on the cent', () => {
    // « 1234,56 »: 123 456 cents, as a caller computes them from the value.
    expect(optional(amount('2026-12-31', false, 1234n, '56').montantAuCentime)).toBe(123_456n)
    expect(optional(amount('2026-12-31', true, 1234n, '56').montantAuCentime)).toBe(-123_456n)
    // Beyond 2^31 cents.
    expect(optional(amount('2026-12-31', false, 30_000_000n, '12').montantAuCentime)).toBe(3_000_000_012n)
    expect(optional(amount('2026-12-31', false, 12n, '500').montantAuCentime)).toBe(1_250n)
    // Three significant decimals: no amount in cents (the text sets no number of decimals).
    expect(optional(amount('2026-12-31', false, 12n, '505').montantAuCentime)).toBeNull()
    expect(optional(amount('2013-08-01', false, 1n, '').montantAuCentime)).toBeNull()
  })

  it('refuses a negative whole part (the sign is given apart)', () => {
    expect(() => amount('2026-12-31', false, -1n, '')).toThrow(CatalaError)
  })

  it('tells a calendar day from eight digits that are not one', () => {
    expect(isoDate(optional(day('2026-12-31', '20251231').jourDesigne)!)).toBe('2025-12-31')
    expect(day('2026-12-31', '20240229').jourDuCalendrier).toBe(true)
    // « 20250230 », a PieceDate a caller refuses.
    for (const d of ['20250230', '20250229', '21000229', '20260431', '20261301', '20260100', '00000101']) expect(day('2026-12-31', d).jourDuCalendrier, d).toBe(false)
    expect(day('2013-08-01', '20130801')).toMatchObject({ applicable: false, jourDuCalendrier: false })
  })
})

