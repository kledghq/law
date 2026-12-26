import { describe, expect, it } from 'vitest'
import * as Pcg_1211_12 from '../../src/modules/Pcg_1211_12.js'
import * as Pcg_1211_15 from '../../src/modules/Pcg_1211_15.js'
import * as Pcg_1212_29 from '../../src/modules/Pcg_1212_29.js'
import * as Pcg_1213_39 from '../../src/modules/Pcg_1213_39.js'
import * as Pcg_1214_44 from '../../src/modules/Pcg_1214_44.js'
import * as Pcg_1214_45 from '../../src/modules/Pcg_1214_45.js'
import * as Pcg_1214_49 from '../../src/modules/Pcg_1214_49.js'
import * as Pcg_1215_51 from '../../src/modules/Pcg_1215_51.js'
import * as Pcg_1215_59 from '../../src/modules/Pcg_1215_59.js'
import * as Pcg_1221_69 from '../../src/modules/Pcg_1221_69.js'
import { PCG_ACCOUNT_LIST } from '../../src/plan-comptable.js'
import { cents, int, money } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const LABELS = new Map(PCG_ACCOUNT_LIST)

/** The accounts of a result, as numbers. */
const accounts = <K extends string>(r: Record<K, unknown>, keys: K[]) => Object.fromEntries(keys.map((k) => [k, int(r[k] as bigint)]))

describe('taxes (PCG art. 1214-44)', () => {
  it('books the impôt sur les bénéfices to 695 by the credit of 444, the carry-back claim to 699', () => {
    const r = Pcg_1214_44.impotSurLesBenefices({})
    expect(int(r.compteDeLEtat)).toBe(444)
    expect(int(r.compteDeCharge)).toBe(695)
    expect(int(r.compteDuReportEnArriere)).toBe(699)
    expect(r.reglementParUnCompteDeTresorerie).toBe(true)
  })

  it('books the tax group charges and income to 698, 6981 and 6989 (art. 1221-69)', () => {
    const charges = Pcg_1221_69.integrationFiscale({ natureIn: Pcg_1221_69.Nature.Charge(null) })
    expect(int(charges.compte)).toBe(698)
    expect(LABELS.get('698')).toBe('Intégration fiscale')
    expect(int(charges.subdivision)).toBe(6981)
    expect(int(Pcg_1221_69.integrationFiscale({ natureIn: Pcg_1221_69.Nature.Produit(null) }).subdivision)).toBe(6989)
  })

  it('credits the other taxes to 447 by the debit of their charge account', () => {
    const tax = (impot: Pcg_1214_44.AutreImpot) => accounts(Pcg_1214_44.autresImpots({ impotIn: impot }), ['compteCredite', 'compteDeCharge'])
    expect(tax(Pcg_1214_44.AutreImpot.TaxeSurLesSalaires(null))).toEqual({ compteCredite: 447, compteDeCharge: 6311 })
    expect(tax(Pcg_1214_44.AutreImpot.ContributionEconomiqueTerritoriale(null)).compteDeCharge).toBe(63511)
    expect(tax(Pcg_1214_44.AutreImpot.TaxesFoncieres(null)).compteDeCharge).toBe(63512)
    expect(tax(Pcg_1214_44.AutreImpot.AutresImpotsLocaux(null)).compteDeCharge).toBe(63513)
    expect(tax(Pcg_1214_44.AutreImpot.TaxeSurLesVehiculesDesSocietes(null)).compteDeCharge).toBe(63514)
    expect(tax(Pcg_1214_44.AutreImpot.DroitsDEnregistrementEtDeTimbre(null)).compteDeCharge).toBe(6354)
  })
})

describe('provisions and impairments (PCG art. 1211-15, 1212-29, 1213-39, 1214-49, 1215-59)', () => {
  const keys: ('compte' | 'compteDeDotation' | 'compteDeReprise')[] = ['compte', 'compteDeDotation', 'compteDeReprise']

  it('gives 15 with 681, 686 or 687 and 781, 786 or 787 by level', () => {
    const p = (rubrique: Pcg_1211_15.Rubrique) => accounts(Pcg_1211_15.compteDeProvision({ rubriqueIn: rubrique }), keys)
    expect(p(Pcg_1211_15.Rubrique.Exploitation(null))).toEqual({ compte: 15, compteDeDotation: 681, compteDeReprise: 781 })
    expect(p(Pcg_1211_15.Rubrique.Financiere(null))).toMatchObject({ compteDeDotation: 686, compteDeReprise: 786 })
    expect(p(Pcg_1211_15.Rubrique.Exceptionnelle(null))).toMatchObject({ compteDeDotation: 687, compteDeReprise: 787 })
  })

  it('gives 29, 39, 49 and 590 for the impairments', () => {
    expect(accounts(Pcg_1212_29.compteDeDepreciation({ rubriqueIn: Pcg_1212_29.Rubrique.Financiere(null) }), keys)).toMatchObject({ compte: 29, compteDeDotation: 686 })
    expect(accounts(Pcg_1213_39.compteDeDepreciation({}), keys)).toEqual({ compte: 39, compteDeDotation: 68, compteDeReprise: 78 })
    expect(accounts(Pcg_1214_49.compteDeDepreciation({ exceptionnelleIn: false }), keys)).toEqual({ compte: 49, compteDeDotation: 6817, compteDeReprise: 7817 })
    expect(accounts(Pcg_1214_49.compteDeDepreciation({ exceptionnelleIn: true }), keys)).toMatchObject({ compteDeDotation: 6876, compteDeReprise: 7876 })
    expect(accounts(Pcg_1215_59.compteDeDepreciation({}), [...keys, 'compteDeLaRubrique'])).toEqual({ compte: 590, compteDeLaRubrique: 59, compteDeDotation: 6866, compteDeReprise: 7866 })
  })
})

describe('current accounts, banks, result pending allocation', () => {
  it('credits partners to 455 and the group to 451 (PCG art. 1214-45)', () => {
    expect(accounts(Pcg_1214_45.comptesCourants({}), ['compteDesAssocies', 'compteDuGroupe'])).toEqual({ compteDesAssocies: 455, compteDuGroupe: 451 })
  })

  it('holds a bank account in a subdivision of 512 (PCG art. 1215-51)', () => {
    // The leading digits of the number, longest first, the number itself excluded.
    const bank = (account: string) =>
      Pcg_1215_51.compteBancaire({ debutsDuNumeroIn: Array.from({ length: account.length - 1 }, (_, i) => BigInt(account.slice(0, account.length - 1 - i))) }).subdivisionDe512
    expect(bank('51201')).toBe(true)
    expect(bank('512')).toBe(false)
    expect(bank('5171')).toBe(false)
  })

  it('separates the earlier result still in 12 from the result of the year, above 2^31 cents (PCG art. 1211-12)', () => {
    const r = Pcg_1211_12.resultatEnInstance({ soldeDuCompte12In: money(2_500_000_000), totalDesProduitsIn: money(4_000_000_000), totalDesChargesIn: money(4_500_000_000) })
    expect(cents(r.resultatDeLExercice)).toBe(-500_000_000)
    expect(cents(r.resultatAnterieurEnInstance)).toBe(3_000_000_000)
    expect(cents(r.resultatAnterieurEnInstance)).toBeGreaterThan(TWO_POW_31)
  })
})
