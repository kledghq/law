import { describe, expect, it } from 'vitest'
import * as Ccom_r123_221 from '../../src/modules/Ccom_r123_221.js'
import * as Cgian3_38 from '../../src/modules/Cgian3_38.js'
import { CatalaError, date, int, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('documents attached to the return (CGI ann. III, art. 38)', () => {
  const documents = (day: string, normal: boolean, o: { valueAdded?: boolean; revaluation?: boolean } = {}) =>
    Cgian3_38.documentsJoints({
      ...on(day),
      regimeIn: normal ? Cgian3_38.Regime.ReelNormal(null) : Cgian3_38.Regime.ReelSimplifie(null),
      personneMoraleIn: true,
      valeurAjouteeADeclarerIn: o.valueAdded ?? false,
      ecartsDeReevaluationIn: o.revaluation ?? false,
    }).documents.map((d) => d.tag)

  it('lists the documents of the simplified regime for a company', () => {
    expect(documents('2025-12-31', false)).toEqual([
      'BilanSimplifie', 'CompteDeResultatSimplifie', 'TableauDesImmobilisations', 'TableauDesAmortissements', 'TableauDesPlusValuesEtMoinsValues',
      'ReleveDesProvisions', 'ReleveDesProvisionsNonDeductibles', 'EtatDesDeficits', 'ListeDesDetenteursDAuMoinsDixPourCent', 'ListeDesFilialesEtParticipations',
    ])
  })

  it('adds the value-added table and the revaluation differences when they apply (normal regime)', () => {
    const normal = documents('2026-12-31', true, { valueAdded: true, revaluation: true })
    expect(normal).toHaveLength(15)
    expect(normal).toContain('TableauDeLaValeurAjoutee')
    expect(textInForce(Cgian3_38, '2012-09-05')).toBeNull()
  })
})

describe('SIREN and SIRET (Code de commerce art. R123-221)', () => {
  // The SIREN and the establishment number (the SIRET less its SIREN), as R123-221 reads them.
  const form = (day: string, siren: string, complement = '') =>
    Ccom_r123_221.formeDuNumero({
      ...on(day),
      seulementDesChiffresIn: /^\d+$/.test(siren),
      nombreDeChiffresIn: BigInt(siren.length),
      complementSeulementDesChiffresIn: /^\d*$/.test(complement),
      chiffresDuComplementIn: BigInt(complement.length),
    })

  it('wants nine digits, then a five-digit establishment number from 2023', () => {
    expect(form('2026-01-01', '123456789', '00012')).toMatchObject({ sirenConforme: true, siretConforme: true })
    expect(form('2026-01-01', '123456789', '012').siretConforme).toBe(false)
    expect(form('2022-12-31', '123456789', '012').siretConforme).toBe(true)
    expect(textInForce(Ccom_r123_221, '2022-12-31')?.version).toBe('Ccomr123221_2007_03_27')
    expect(form('2026-01-01', '12345678A').sirenConforme).toBe(false)
    expect(textInForce(Ccom_r123_221, '2007-03-26')).toBeNull()
  })

  // The SIRET starts with the SIREN of its legal unit, as a caller reads the typed digits.
  const establishment = (day: string, siren: string, siret: string) =>
    Ccom_r123_221.numeroDeLEtablissement({
      ...on(day),
      numeroUniteLegaleIn: BigInt(siren),
      numeroEtablissementIn: BigInt(siret),
      chiffresDuNumeroEtablissementIn: BigInt(siret.length),
    })

  it('says whether a SIRET is an establishment of the SIREN (« composé des neuf chiffres »)', () => {
    // What a caller checks today with siret.startsWith(siren), on the same numbers.
    for (const [siren, siret] of [['732829320', '73282932000074'], ['005420120', '00542012000014'], ['732829321', '73282932000074'], ['732829320', '7328293200007']]) {
      expect(establishment('2026-12-31', siren, siret).deLUniteLegale, `${siren} ${siret}`).toBe(siret.length > 9 && siret.startsWith(siren))
    }
    expect(int(establishment('2026-12-31', '005420120', '00542012000014').numeroComplementaire)).toBe(14)
    expect(establishment('2022-12-31', '732829320', '73282932012').deLUniteLegale).toBe(true)
    expect(establishment('2007-03-26', '732829320', '73282932000074')).toMatchObject({ applicable: false, deLUniteLegale: false })
  })

  it('refuses a negative number', () => {
    expect(() => establishment('2026-12-31', '-1', '73282932000074')).toThrow(CatalaError)
  })
})
