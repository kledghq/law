import { describe, expect, it } from 'vitest'
import * as Das2 from '../../src/modules/Das2_etat.js'
import { Nature, Zone } from '../../src/modules/Das2_etat_types.js'
import { CatalaError, cents, int, integer, money, UNIT } from '../../src/valeurs.js'

const m = (y: number) => ({ millesimeIn: integer(y) })

describe('das2 columns (form DAS2-T-SD)', () => {
  it('lists the natures of the case Nat., then zones 6 to 9', () => {
    const r = Das2.colonnesDeLEtat(m(2026))
    expect(int(r.anneeDeVersement)).toBe(2026)
    const codes = r.natures.map((n) => Das2.caseNat({ ...m(2026), natureIn: n }).code.tag)
    expect(codes).toEqual(['CodeH', 'CodeC', 'CodeCO', 'CodeR', 'CodeJP', 'CodeDA', 'CodeDI', 'CodeAR'])
    expect(r.natures.map((n) => n.tag)).toEqual([
      'HonorairesEtVacations', 'Commissions', 'Courtages', 'Ristournes', 'JetonsDePresence', 'DroitsDAuteur', 'DroitsDInventeur', 'AutresRemunerations',
    ])
    expect(r.zones.map((z) => z.tag)).toEqual([
      'Zone4Montant', 'Zone5Montant', 'Zone6AvantagesEnNature', 'Zone7IndemnitesEtRemboursements', 'Zone8TvaNetteSurDroitsDAuteur', 'Zone9RetenueALaSource',
    ])
  })
  it('puts honoraires and vacations in one nature, and gives each zone what it receives and whether it is totalled', () => {
    const zone = (z: Zone) => Das2.zoneDeLEtat({ ...m(2026), zoneIn: z })
    expect(Das2.caseNat({ ...m(2026), natureIn: Nature.HonorairesEtVacations(UNIT) }).code.tag).toBe('CodeH')
    expect(Das2.caseNat({ ...m(2026), natureIn: Nature.AutresRemunerations(UNIT) }).code.tag).toBe('CodeAR')
    for (const z of [Zone.Zone4Montant(UNIT), Zone.Zone5Montant(UNIT), Zone.Zone6AvantagesEnNature(UNIT), Zone.Zone7IndemnitesEtRemboursements(UNIT)]) {
      expect(zone(z)).toMatchObject({ assiette: { tag: 'SommesVerseesToutesTaxesComprises' }, totalisee: true })
    }
    expect(zone(Zone.Zone8TvaNetteSurDroitsDAuteur(UNIT))).toMatchObject({ assiette: { tag: 'TvaNetteVerseeAuTresor' }, totalisee: false })
    expect(zone(Zone.Zone9RetenueALaSource(UNIT))).toMatchObject({ assiette: { tag: 'MontantDeLaRetenue' }, totalisee: true })
  })
  it('gives the year of payment of millésime 2025', () => {
    expect(int(Das2.colonnesDeLEtat(m(2025)).anneeDeVersement)).toBe(2025)
  })
  it('holds no other millésime', () => {
    expect(Das2.millesimesDisponibles({}).millesimes.map(int)).toEqual([2025, 2026])
    expect(() => Das2.colonnesDeLEtat(m(2024))).toThrow(CatalaError)
    expect(() => Das2.colonnesDeLEtat(m(2027))).toThrow(CatalaError)
  })
})

describe('das2 amount to declare (remarks, zones 4 to 7)', () => {
  const amount = (y: number, taxIncluded: number, withholding = 0) =>
    cents(Das2.montantADeclarer({ ...m(y), sommesToutesTaxesComprisesIn: money(taxIncluded), retenueALaSourceIn: money(withholding) }).montant)
  it('declares the sums VAT included, after the withholding', () => {
    expect(amount(2026, 300_000)).toBe(300_000)
    expect(amount(2025, 1_000_000, 150_000)).toBe(850_000)
  })
  it('takes amounts above 2^31 cents', () => {
    expect(amount(2026, 3_000_000_000, 1)).toBe(2_999_999_999)
  })
  it('is not available outside the millésimes held', () => {
    expect(() => amount(2024, 1)).toThrow(CatalaError)
  })
})

describe('das2 beneficiary listed (sums above 2 400 euros a year)', () => {
  const listed = (y: number, yearCents: number) => Das2.sommesAIndiquer({ ...m(y), sommesDeLAnneeIn: money(yearCents) })
  it('lists sums above 2 400 euros a year', () => {
    const r = listed(2026, 240_000)
    expect(cents(r.seuil)).toBe(240_000)
    expect(r.aIndiquer).toBe(false)
    expect(listed(2026, 240_001).aIndiquer).toBe(true)
    expect(listed(2025, 3_000_000_000).aIndiquer).toBe(true)
  })
})
