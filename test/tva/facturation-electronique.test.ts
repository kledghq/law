import { describe, expect, it } from 'vitest'
import * as Cgi_240 from '../../src/modules/Cgi_240.js'
import * as Cgian2_242_nonies_a from '../../src/modules/Cgian2_242_nonies_a.js'
import * as Cgian2_242_nonies_m from '../../src/modules/Cgian2_242_nonies_m.js'
import * as Cgian2_242_nonies_o from '../../src/modules/Cgian2_242_nonies_o.js'
import * as Cgian2_242_nonies_p from '../../src/modules/Cgian2_242_nonies_p.js'
import * as Decret_2022_1299_3 from '../../src/modules/Decret_2022_1299_3.js'
import * as Travail_l6241_1_1 from '../../src/modules/Travail_l6241_1_1.js'
import * as Travail_l6241_2 from '../../src/modules/Travail_l6241_2.js'
import { date, int, isoDate, money, percentOf } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
type Category = keyof typeof Decret_2022_1299_3.CategorieDEntreprise
const calendar = (day: string, category: Category, singleTaxableMember = false) => {
  const r = Decret_2022_1299_3.datesDApplication({ ...on(day), categorieIn: Decret_2022_1299_3.CategorieDEntreprise[category](null), membreDUnAssujettiUniqueIn: singleTaxableMember })
  return { applicable: r.applicable, issuanceFrom: isoDate(r.facturesACompterDu), eReportingFrom: isoDate(r.donneesACompterDu), issuanceApplies: r.facturesElectroniquesApplicables, eReportingApplies: r.transmissionDesDonneesApplicable }
}
const tags = (xs: readonly { tag: string }[]) => xs.map((x) => x.tag)

describe('e-invoicing calendar (décret n° 2022-1299, art. 3)', () => {
  it('2027-09-01 for a micro company or a PME, 2026-09-01 otherwise', () => {
    expect(calendar('2026-12-14', 'Microentreprise')).toEqual({ applicable: true, issuanceFrom: '2027-09-01', eReportingFrom: '2027-09-01', issuanceApplies: false, eReportingApplies: false })
    expect(calendar('2027-09-01', 'PetiteEtMoyenneEntreprise')).toMatchObject({ issuanceApplies: true, eReportingApplies: true })
    expect(calendar('2026-12-14', 'PetiteEtMoyenneEntreprise', true)).toMatchObject({ issuanceFrom: '2026-09-01', issuanceApplies: true })
    expect(calendar('2026-08-31', 'EntrepriseDeTailleIntermediaire')).toMatchObject({ issuanceFrom: '2026-09-01', issuanceApplies: false })
  })
  it('has no rule before the version held', () => {
    expect(calendar('2024-03-27', 'GrandeEntreprise').applicable).toBe(false)
  })
})

describe('e-reporting (CGI ann. II 242 nonies M, O, P)', () => {
  it('four categories and the data of I (242 nonies M)', () => {
    expect(tags(Cgian2_242_nonies_m.categoriesDeTransaction(on('2027-09-01')).categories)).toEqual(['LivraisonsDeBiensSoumises', 'PrestationsDeServicesSoumises', 'OperationsNonSitueesEnFrance', 'RegimesDeLaMarge'])
    const data = (debits: boolean) => tags(Cgian2_242_nonies_m.donneesAttendues({ ...on('2027-09-01'), optionPourLesDebitsIn: debits }).donnees)
    expect(data(false)).toEqual(['NumeroDIdentification', 'Periode', 'CategorieDeTransaction', 'BaseEtTaxeParTaux', 'TaxeDueEnFranceEnEuros', 'Devise', 'DateDesTransactions'])
    expect(data(true)).toEqual(['NumeroDIdentification', 'Periode', 'OptionPourLesDebits', 'CategorieDeTransaction', 'BaseEtTaxeParTaux', 'TaxeDueEnFranceEnEuros', 'Devise', 'DateDesTransactions'])
  })
  it('periodicity by regime (242 nonies O and P, III)', () => {
    type Regime = keyof typeof Cgian2_242_nonies_o.RegimeDImposition
    const schedule = (day: string, regime: Regime) => {
      const o = Cgian2_242_nonies_o.periodicite({ ...on(day), regimeIn: Cgian2_242_nonies_o.RegimeDImposition[regime](null), transactionsDansLaPeriodeIn: true })
      const p = Cgian2_242_nonies_p.periodicite({ ...on(day), regimeIn: Cgian2_242_nonies_p.RegimeDImposition[regime](null) })
      return { applicable: o.applicable && p.applicable, transactions: o.frequence.tag, payments: p.frequence.tag, transactionsPerYear: int(o.transmissionsParAn), paymentsPerYear: int(p.transmissionsParAn) }
    }
    expect(schedule('2027-09-01', 'ReelNormalMensuel')).toMatchObject({ transactions: 'TroisParMois', payments: 'UneParMois', transactionsPerYear: 36, paymentsPerYear: 12 })
    expect(schedule('2027-09-01', 'ReelNormalTrimestriel')).toMatchObject({ transactions: 'UneParMois', payments: 'UneParMois' })
    expect(schedule('2027-09-01', 'RegimeSimplifie')).toMatchObject({ transactions: 'UneParMois', payments: 'UneParMois', transactionsPerYear: 12 })
    expect(schedule('2027-09-01', 'FranchiseEnBase')).toMatchObject({ transactions: 'UneParBimestreCivil', payments: 'UneParBimestreCivil', paymentsPerYear: 6 })
    expect(schedule('2026-07-28', 'RegimeSimplifie').applicable).toBe(false)
  })
  it('payment data (242 nonies P, I)', () => {
    const data = (eInvoice: boolean) => tags(Cgian2_242_nonies_p.donneesDePaiement({ ...on('2027-09-01'), factureElectroniqueIn: eInvoice, operationDonnantLieuAFactureIn: eInvoice }).donnees)
    expect(data(true)).toEqual(['NumeroDIdentification', 'DateDeLaFacture', 'DateDEncaissementEffectif', 'MontantEncaisseEnEurosParTaux', 'NumeroDeFacture'])
    expect(data(false)).toEqual(['NumeroDIdentification', 'Periode', 'DateDEncaissementEffectif', 'MontantEncaisseEnEurosParTaux'])
  })
})

describe('fees return (CGI 240, 1 and 1 bis)', () => {
  it('the natures of 1 and the separate amounts of 1 bis', () => {
    const r = Cgi_240.montantsDistincts(on('2026-12-14'))
    expect(tags(r.naturesDesSommes)).toEqual(['Commissions', 'Courtages', 'RistournesCommercialesOuAutres', 'Vacations', 'Honoraires', 'Gratifications', 'AutresRemunerations'])
    expect(tags(r.montantsDistincts)).toEqual(['IndemnitesOuRemboursementsPourFrais', 'AvantagesEnNature'])
    expect(Cgi_240.montantsDistincts(on('2016-01-31')).applicable).toBe(false)
  })
})

describe('apprenticeship tax rates (C. trav. L6241-1-1 and L6241-2)', () => {
  it('0,59 % and 0,09 % from 2022', () => {
    const t = Travail_l6241_1_1.taxe({ ...on('2026-03-31'), revenuActiviteIn: money(25_000_000), remunerationsApprentisIn: money(0), moinsDeOnzeSalariesIn: true, mutuelleIn: false, alsaceMoselleIn: false })
    const p = Travail_l6241_2.parts({ ...on('2026-03-31'), assietteIn: t.assiette, taxeIn: t.montant })
    expect(percentOf(p.tauxPartPrincipale)).toBe(0.59)
    expect(percentOf(p.tauxSolde)).toBe(0.09)
  })
})

describe('mentions added by the reform (CGI ann. II 242 nonies A, I; décret n° 2022-1299, art. 3)', () => {
  const mentions = (day: string, goods: boolean, services: boolean, more: { deliveryAddressDiffers?: boolean; debitsOption?: boolean } = {}) => {
    const r = Cgian2_242_nonies_a.mentionsAjoutees({ ...on(day), livraisonsDeBiensIn: goods, prestationsDeServicesIn: services, adresseDeLivraisonDifferenteIn: more.deliveryAddressDiffers ?? false, optionPourLesDebitsIn: more.debitsOption ?? false })
    return { nature: r.nature.tag, mentions: tags(r.mentions) }
  }
  it('due from 2027-09-01 for a micro company', () => {
    expect(calendar('2027-08-31', 'Microentreprise')).toMatchObject({ issuanceApplies: false, issuanceFrom: '2027-09-01' })
    expect(mentions('2027-08-31', false, true).nature).toBe('ExclusivementDesPrestationsDeServices')
    expect(calendar('2027-09-01', 'Microentreprise').issuanceApplies).toBe(true)
    expect(mentions('2027-09-01', true, true, { deliveryAddressDiffers: true, debitsOption: true })).toEqual({
      nature: 'LesDeuxCategories',
      mentions: ['NumeroDIdentificationDuClient', 'AdresseDeLivraison', 'NatureDesOperationsMentionnee', 'OptionPourLesDebits'],
    })
  })
  it('no delivery address (7° bis) for services only: 1° and 8° bis', () => {
    expect(mentions('2027-09-01', false, true, { deliveryAddressDiffers: true }).mentions).toEqual(['NumeroDIdentificationDuClient', 'NatureDesOperationsMentionnee'])
  })
})
