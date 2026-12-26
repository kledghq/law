import { describe, expect, it } from 'vitest'
import * as Ccom_d441_5 from '../../src/modules/Ccom_d441_5.js'
import * as Ccom_l441_9 from '../../src/modules/Ccom_l441_9.js'
import * as Ccom_l441_12 from '../../src/modules/Ccom_l441_12.js'
import * as Ccom_r123_221 from '../../src/modules/Ccom_r123_221.js'
import { cents, date, int, isoDate, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('latePaymentMentions (C. com. L441-9, I; D441-5)', () => {
  const mentions = (day: string, professional: boolean, o: { purchaseOrder?: boolean; repeated?: boolean } = {}) =>
    Ccom_l441_9.mentionsDeReglement({ ...on(day), activiteProfessionnelleIn: professional, bonDeCommandeEtabliIn: o.purchaseOrder ?? false, personneMoraleIn: true, reiterationIn: o.repeated ?? false })
  const paymentMentions = (r: Ccom_l441_9.MentionsDeReglement) => r.dateDeReglement && r.tauxDesPenalites && r.indemniteForfaitaire && r.conditionsDEscompte

  it('requires the payment mentions and a 40 € indemnity on professional sales', () => {
    const r = mentions('2026-06-30', true)
    expect(r.applicable).toBe(true)
    expect(paymentMentions(r)).toBe(true)
    expect(r.numeroBonDeCommande).toBe(false)
    expect(cents(Ccom_d441_5.indemniteForfaitaire(on('2026-06-30')).montant)).toBe(4000)
    expect(cents(r.amendeMaximale)).toBe(37_500_000)
    const r2027 = mentions('2027-01-01', true, { purchaseOrder: true, repeated: true })
    expect(r2027.numeroBonDeCommande).toBe(true)
    expect(cents(r2027.amendeMaximale)).toBe(75_000_000)
    expect(textInForce(Ccom_l441_9, '2027-01-01')?.version).toBe('Ccoml4419_2027_01_01')
  })
  it('does not apply to a sale to a consumer, nor before 26 April 2019', () => {
    expect(paymentMentions(mentions('2026-06-30', false))).toBe(false)
    expect(mentions('2019-04-25', true).applicable).toBe(false)
    expect(textInForce(Ccom_l441_9, '2019-04-25')).toBeNull()
  })
})

describe('sireneNumberForm (C. com. R123-221)', () => {
  // The SIREN and the establishment number (the SIRET less its SIREN), as R123-221 reads them.
  const form = (day: string, siren: string, complement = '') =>
    Ccom_r123_221.formeDuNumero({
      ...on(day),
      seulementDesChiffresIn: /^\d+$/.test(siren),
      nombreDeChiffresIn: BigInt(siren.length),
      complementSeulementDesChiffresIn: /^\d*$/.test(complement),
      chiffresDuComplementIn: BigInt(complement.length),
    })
  const lengths = (day: string) => {
    const p = Ccom_r123_221.parametresNumero(on(day))
    return { sirenDigits: int(p.chiffresSiren), siretDigitsMin: int(p.chiffresSiren + p.chiffresComplementMinimum), siretDigitsMax: int(p.chiffresSiren + p.chiffresComplementMaximum) }
  }

  it('checks nine digits and the five-digit establishment number', () => {
    expect(form('2026-06-30', '732829320', '00074')).toMatchObject({ sirenConforme: true, siretConforme: true })
    // SIRET 7328293200007 on SIREN 73282932: establishment 00007.
    expect(form('2026-06-30', '73282932', '00007')).toMatchObject({ sirenConforme: false, siretConforme: false })
    expect(form('2026-06-30', '732 829 320').sirenConforme).toBe(false)
  })
  it('admitted two to five digits before 2023', () => {
    expect(form('2022-12-31', '732829320', '001').siretConforme).toBe(true)
    expect(form('2023-01-01', '732829320', '001').siretConforme).toBe(false)
  })
  it('gives the lengths: SIREN 9, SIRET 14 from 2023, 11 to 14 before', () => {
    expect(lengths('2026-12-13')).toEqual({ sirenDigits: 9, siretDigitsMin: 14, siretDigitsMax: 14 })
    expect(lengths('2023-01-01')).toEqual({ sirenDigits: 9, siretDigitsMin: 14, siretDigitsMax: 14 })
    expect(lengths('2022-12-31')).toEqual({ sirenDigits: 9, siretDigitsMin: 11, siretDigitsMax: 14 })
    expect(lengths('2007-03-27').sirenDigits).toBe(9)
    expect(textInForce(Ccom_r123_221, '2007-03-26')).toBeNull()
  })
})

describe('exportPurchasePaymentTerm (C. com. L441-12)', () => {
  const term = (day: string, largeCompany: boolean, expresslyStipulated: boolean) =>
    Ccom_l441_12.delaiExport({ ...on(day), achatEnFranchisePourExportIn: true, grandeEntrepriseIn: largeCompany, delaiStipuleExpressementIn: expresslyStipulated, biensExportesEnLEtatIn: true })
  it('allows 90 days, not for large companies', () => {
    const r = term('2026-03-01', false, true)
    expect(r.derogation).toBe(true)
    expect(isoDate(r.echeanceMaximale)).toBe('2026-05-30')
    expect(r.penalitesExigibles).toBe(false)
    expect(term('2026-03-01', false, false).penalitesExigibles).toBe(true)
    expect(term('2027-03-01', true, true).derogation).toBe(false)
  })
})
