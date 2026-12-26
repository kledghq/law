import { describe, expect, it } from 'vitest'
import * as Cgian2_242_nonies_o from '../../src/modules/Cgian2_242_nonies_o.js'
import * as Cgian2_242_nonies_p from '../../src/modules/Cgian2_242_nonies_p.js'
import * as Cgian4_41_septies_c from '../../src/modules/Cgian4_41_septies_c.js'
import * as Cgian4_41_septies_d from '../../src/modules/Cgian4_41_septies_d.js'
import * as Cgian4_41_septies_g from '../../src/modules/Cgian4_41_septies_g.js'
import * as Cgian4_41_septies_m from '../../src/modules/Cgian4_41_septies_m.js'
import * as Cgian4_41_septies_p from '../../src/modules/Cgian4_41_septies_p.js'
import * as Decret_2008_1354_3 from '../../src/modules/Decret_2008_1354_3.js'
import * as Decret_2022_1299_3 from '../../src/modules/Decret_2022_1299_3.js'
import * as Loi_2004_575_1_1 from '../../src/modules/Loi_2004_575_1_1.js'
import * as Loi_2022_1157_26 from '../../src/modules/Loi_2022_1157_26.js'
import { date, decimal, isoDate, money, optional, type CDate, type Option } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const tags = (xs: readonly { tag: string }[]) => xs.map((x) => x.tag)
const day = (o: Option<CDate>) => {
  const d = optional(o)
  return d === null ? null : isoDate(d)
}

describe('size category (décret n° 2008-1354, art. 3)', () => {
  const category = (asOf: string, employees: number, revenueCents: number, totalAssetsCents: number) => {
    const r = Decret_2008_1354_3.categorieDEntreprise({ ...on(asOf), effectifIn: decimal(employees), chiffreDAffairesIn: money(revenueCents), totalDeBilanIn: money(totalAssetsCents) })
    return { applicable: r.applicable, category: r.categorie.tag }
  }
  it('limits: fewer than, not exceeding', () => {
    expect(category('2025-01-01', 9.5, 200_000_000, 900_000_000)).toEqual({ applicable: true, category: 'Microentreprise' })
    expect(category('2025-01-01', 10, 100, 100).category).toBe('PetiteEtMoyenneEntreprise')
    expect(category('2025-01-01', 100, 8_000_000_000, 4_300_000_000).category).toBe('PetiteEtMoyenneEntreprise')
    expect(category('2025-01-01', 250, 150_000_000_000, 300_000_000_000).category).toBe('EntrepriseDeTailleIntermediaire')
    expect(category('2025-01-01', 100, 150_000_000_001, 200_000_000_001).category).toBe('GrandeEntreprise')
    expect(category('2025-01-01', 5000, 1, 1).category).toBe('GrandeEntreprise')
  })
  it('no rule before 2008-12-21', () => {
    expect(category('2008-12-20', 1, 1, 1).applicable).toBe(false)
  })
})

describe('reference fiscal year (loi n° 2022-1157, art. 26, III, A)', () => {
  const reference = (asOf: string, closings: string[]) => {
    const r = Loi_2022_1157_26.exerciceDeReference({ ...on(asOf), datesDeClotureIn: closings.map(date) })
    return { applicable: r.applicable, assessedOn: isoDate(r.dateDAppreciationDeLaCategorie), referenceClosing: day(r.clotureDeLExerciceDeReference), firstClosedFromThatDay: r.premierExerciceClosApres }
  }
  it('last year closed before 2025-01-01, else the first closed from it', () => {
    expect(reference('2026-12-14', ['2023-12-31', '2024-12-31', '2025-12-31'])).toEqual({ applicable: true, assessedOn: '2025-01-01', referenceClosing: '2024-12-31', firstClosedFromThatDay: false })
    expect(reference('2026-12-14', ['2026-03-31', '2025-12-31'])).toMatchObject({ referenceClosing: '2025-12-31', firstClosedFromThatDay: true })
    expect(reference('2025-06-01', []).referenceClosing).toBeNull()
    expect(Loi_2022_1157_26.exerciceDeReference({ ...on('2023-12-30'), datesDeClotureIn: [] }).applicable).toBe(false)
  })
})

describe('e-invoicing calendar, reception (loi n° 2022-1157, art. 26, III)', () => {
  type Category = keyof typeof Decret_2008_1354_3.Categorie
  const reception = (asOf: string, category: Category) => {
    const r = Loi_2022_1157_26.calendrierDeLaReforme({ ...on(asOf), categorieIn: Decret_2008_1354_3.Categorie[category](null), membreDUnAssujettiUniqueIn: false })
    return { receptionFrom: isoDate(r.facturesRecuesACompterDu), receptionApplies: r.receptionElectroniqueApplicable }
  }
  const issuance = (asOf: string, category: keyof typeof Decret_2022_1299_3.CategorieDEntreprise) => {
    const r = Decret_2022_1299_3.datesDApplication({ ...on(asOf), categorieIn: Decret_2022_1299_3.CategorieDEntreprise[category](null), membreDUnAssujettiUniqueIn: false })
    return { issuanceFrom: isoDate(r.facturesACompterDu), issuanceApplies: r.facturesElectroniquesApplicables }
  }
  it('every company receives from 2026-09-01', () => {
    expect(reception('2026-09-01', 'Microentreprise')).toEqual({ receptionFrom: '2026-09-01', receptionApplies: true })
    expect(issuance('2026-09-01', 'Microentreprise')).toEqual({ issuanceFrom: '2027-09-01', issuanceApplies: false })
    expect(reception('2026-08-31', 'GrandeEntreprise').receptionApplies).toBe(false)
    expect(issuance('2026-08-31', 'GrandeEntreprise').issuanceFrom).toBe('2026-09-01')
  })
})

describe('e-invoice formats (CGI ann. IV 41 septies C)', () => {
  it('2022 and 2026 versions', () => {
    const v1 = Cgian4_41_septies_c.formatsDeFacture(on('2026-07-28'))
    expect(tags(v1.formats)).toEqual(['Cii', 'Ubl', 'MixteCii16bEtPdfA3'])
    expect(v1.conversionDUnAutreFormatAdmise).toBe(true)
    expect(tags(Cgian4_41_septies_c.formatsDeFacture(on('2026-07-29')).formats)).toEqual(['CiiProfilEn16931', 'CiiProfilExtendedCtcFr', 'UblProfilEn16931', 'UblProfilExtendedCtcFr', 'MixteCiiEtPdfA3'])
    expect(Cgian4_41_septies_c.formatsDeFacture(on('2022-10-09')).applicable).toBe(false)
  })
})

describe('operation category of an e-invoice (CGI ann. IV 41 septies D)', () => {
  const category = (issueDate: string, goods: boolean, services: boolean) => {
    const r = Cgian4_41_septies_d.donneesDeLaFacture({ ...on(issueDate), livraisonsDeBiensIn: goods, prestationsDeServicesIn: services })
    return { code: r.categorie.tag, baseDataFrom: day(r.donneesDuIACompterDu), additionalDataFrom: day(r.donneesDuIiACompterDu), baseDataRequired: r.donneesDuIExigees, additionalDataRequired: r.donneesDuIiExigees }
  }
  it('LB, PS, LBPS and the days of I and II', () => {
    expect(category('2026-09-01', true, false)).toMatchObject({ code: 'LivraisonDeBiens', baseDataRequired: true, additionalDataRequired: false, additionalDataFrom: '2027-09-01' })
    expect(category('2027-09-01', false, true)).toMatchObject({ code: 'PrestationDeServices', additionalDataRequired: true })
    expect(category('2027-09-01', true, true).code).toBe('Double')
    expect(category('2026-07-28', true, false)).toMatchObject({ baseDataFrom: '2024-07-01', additionalDataFrom: '2026-01-01' })
  })
})

describe('statuses of an e-invoice (CGI ann. IV 41 septies G)', () => {
  const statuses = (asOf: string, cashBasisServices: boolean) =>
    Cgian4_41_septies_g.statutsDeTraitement({ ...on(asOf), operationDeLArticle290AIn: cashBasisServices }).statuts.map((s) => ({ status: s.tag, setBy: Cgian4_41_septies_g.auteurDuStatut({ ...on(asOf), statutIn: s }).auteur.tag }))
  it('four statuses, encaissée for 290 A operations', () => {
    expect(statuses('2026-09-01', true)).toEqual([
      { status: 'Depot', setBy: 'Plateforme' },
      { status: 'Rejet', setBy: 'Plateforme' },
      { status: 'Refus', setBy: 'Destinataire' },
      { status: 'Encaissee', setBy: 'Emetteur' },
    ])
    expect(statuses('2026-09-01', false).map((s) => s.status)).toEqual(['Depot', 'Rejet', 'Refus'])
  })
})

describe('due days of the e-reporting transmissions (CGI ann. IV 41 septies M and P)', () => {
  const window = (r: { applicable: boolean; debutDeLaPeriode: CDate; finDeLaPeriode: CDate; auPlusTot: CDate; auPlusTard: CDate }) =>
    ({ applicable: r.applicable, periodStart: isoDate(r.debutDeLaPeriode), periodEnd: isoDate(r.finDeLaPeriode), earliest: isoDate(r.auPlusTot), latest: isoDate(r.auPlusTard) })
  const transactions = (d: string, regime: keyof typeof Cgian2_242_nonies_o.RegimeDImposition) => window(Cgian4_41_septies_m.echeanceDeTransmission({ ...on(d), regimeIn: Cgian2_242_nonies_o.RegimeDImposition[regime](null) }))
  const payments = (d: string, regime: keyof typeof Cgian2_242_nonies_p.RegimeDImposition) => window(Cgian4_41_septies_p.echeanceDeTransmission({ ...on(d), regimeIn: Cgian2_242_nonies_p.RegimeDImposition[regime](null) }))
  it('transaction data (41 septies M)', () => {
    expect(transactions('2026-09-05', 'ReelNormalMensuel')).toMatchObject({ periodStart: '2026-09-01', periodEnd: '2026-09-10', latest: '2026-09-20' })
    expect(transactions('2026-09-21', 'ReelNormalMensuel')).toMatchObject({ periodStart: '2026-09-21', periodEnd: '2026-09-30', latest: '2026-10-10' })
    expect(transactions('2027-01-15', 'RegimeSimplifie')).toMatchObject({ earliest: '2027-02-25', latest: '2027-02-28' })
    expect(transactions('2027-10-01', 'FranchiseEnBase')).toMatchObject({ periodStart: '2027-09-01', periodEnd: '2027-10-31', earliest: '2027-11-25', latest: '2027-11-30' })
  })
  it('payment data (41 septies P)', () => {
    expect(payments('2026-09-05', 'ReelNormalMensuel')).toMatchObject({ periodEnd: '2026-09-30', latest: '2026-10-10' })
    expect(payments('2027-02-10', 'RemboursementForfaitaire')).toMatchObject({ periodStart: '2027-01-01', latest: '2027-03-30' })
    expect(Cgian4_41_septies_p.echeanceDeTransmission({ ...on('2022-10-09'), regimeIn: Cgian2_242_nonies_p.RegimeDImposition.RegimeSimplifie(null) }).applicable).toBe(false)
  })
})

describe('website publisher notice (LCEN, art. 1-1)', () => {
  const notice = (asOf: string, legalPerson: boolean, registered: boolean, nonProfessionalAnonymous = false) => {
    const r = Loi_2004_575_1_1.mentionsDeLEditeur({ ...on(asOf), personneMoraleIn: legalPerson, inscriptionAuRegistreIn: registered, responsableDeLaRedactionIn: false, stockageParDesTiersIn: false, anonymatNonProfessionnelIn: nonProfessionalAnonymous })
    return { applicable: r.applicable, openStandard: r.standardOuvert, items: tags(r.mentions) }
  }
  it('a registered company', () => {
    expect(notice('2026-12-14', true, true)).toEqual({
      applicable: true,
      openStandard: true,
      items: ['DenominationOuRaisonSociale', 'AdresseDuSiegeSocial', 'NumeroDeTelephone', 'NumeroDInscription', 'CapitalSocial', 'DirecteurDeLaPublication', 'HebergeurNomOuDenomination', 'HebergeurAdresse', 'HebergeurTelephone'],
    })
    expect(notice('2026-12-14', false, false, true).items).toEqual(['HebergeurNomOuDenomination', 'HebergeurAdresse'])
    expect(notice('2024-05-22', true, true).applicable).toBe(false)
  })
})

describe('data of an e-invoice (CGI ann. IV 41 septies D)', () => {
  it('the data of I and II', () => {
    const r = Cgian4_41_septies_d.listeDesDonnees(on('2026-12-14'))
    expect(r.donneesDuI.length).toBe(26)
    expect(r.donneesDuI[8].tag).toBe('CategorieDeLOperation')
    expect(tags(r.donneesDuIi)).toEqual(['MinorationDePrix', 'MajorationDePrix', 'DenominationPrecise', 'Quantite', 'PrixHorsTaxeUnitaire', 'AdresseDeLivraison', 'DateDEmissionDeLaFactureRectifiee', 'MentionDEscompte', 'EcoParticipation'])
    expect(Cgian4_41_septies_d.listeDesDonnees(on('2026-07-28')).donneesDuIi.length).toBe(8)
  })
})
