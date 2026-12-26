import { describe, expect, it } from 'vitest'
import * as A3310_2025_taxes from '../../src/modules/A3310_2025_taxes.js'
import * as A3310_2026_taxes from '../../src/modules/A3310_2026_taxes.js'
import * as Cgi_1000 from '../../src/modules/Cgi_1000.js'
import * as Cgi_1001 from '../../src/modules/Cgi_1001.js'
import * as Cgi_1530 from '../../src/modules/Cgi_1530.js'
import * as Cgi_1635_quater_g from '../../src/modules/Cgi_1635_quater_g.js'
import * as Cgi_1635_quater_h from '../../src/modules/Cgi_1635_quater_h.js'
import * as Cgi_1635_quater_i from '../../src/modules/Cgi_1635_quater_i.js'
import * as Cgi_1635_quater_l from '../../src/modules/Cgi_1635_quater_l.js'
import * as Cgi_1635_quater_m from '../../src/modules/Cgi_1635_quater_m.js'
import * as Cgi_1635_quater_p from '../../src/modules/Cgi_1635_quater_p.js'
import * as Cgi_1649_bis_c from '../../src/modules/Cgi_1649_bis_c.js'
import * as Cgi_1736 from '../../src/modules/Cgi_1736.js'
import * as Cgi_235_ter_zg from '../../src/modules/Cgi_235_ter_zg.js'
import * as Cgi_302_bis_ma from '../../src/modules/Cgi_302_bis_ma.js'
import * as Cgian3_390 from '../../src/modules/Cgian3_390.js'
import * as Cibs_d161_27 from '../../src/modules/Cibs_d161_27.js'
import * as Cibs_d454_9 from '../../src/modules/Cibs_d454_9.js'
import * as Cibs_l421_132_2 from '../../src/modules/Cibs_l421_132_2.js'
import * as Cibs_l421_3_1 from '../../src/modules/Cibs_l421_3_1.js'
import * as Cibs_l421_94 from '../../src/modules/Cibs_l421_94.js'
import * as Cibs_l454_37 from '../../src/modules/Cibs_l454_37.js'
import * as Environnement_l224_6_2 from '../../src/modules/Environnement_l224_6_2.js'
import * as Loi_72_657_3 from '../../src/modules/Loi_72_657_3.js'
import * as Loi_72_657_4 from '../../src/modules/Loi_72_657_4.js'
import * as Securite_sociale_l137_30 from '../../src/modules/Securite_sociale_l137_30.js'
import * as Securite_sociale_l137_35 from '../../src/modules/Securite_sociale_l137_35.js'
import * as Securite_sociale_l651_1 from '../../src/modules/Securite_sociale_l651_1.js'
import { CatalaError, UNIT, absent, cents, date, decimal, decimalOf, int, integer, isoDate, money, optional, percentOf, present, textInForce, type CDate, type Option } from '../../src/valeurs.js'

const day = (o: Option<CDate>) => {
  const d = optional(o)
  return d === null ? null : isoDate(d)
}

describe('3916-bis (CGI art. 1649 bis C) and its fine (art. 1736, X)', () => {
  const declaration = (d: string, o: { holder?: Cgi_1649_bis_c.Personne; foreignAccounts?: boolean; nft?: boolean } = {}) =>
    Cgi_1649_bis_c.obligationDeclarative({
      dateAppreciationIn: date(d), personneIn: o.holder ?? Cgi_1649_bis_c.Personne.SocieteCommerciale(UNIT), domicilieeOuEtablieEnFranceIn: true,
      comptesALEtrangerIn: o.foreignAccounts ?? true, cryptoActifsNonFongiblesALEtrangerIn: o.nft ?? false,
    }).tenue
  const fine = (d: string, undeclared: number, omissions: number, highestValueCents: number) =>
    Cgi_1736.amendeActifsNumeriques({ dateAppreciationIn: date(d), nonDeclaresIn: integer(undeclared), omissionsOuInexactitudesIn: integer(omissions), valeurVenaleMaximaleIn: money(highestValueCents) })
  it('binds a SAS only from 31 December 2023', () => {
    expect(textInForce(Cgi_1649_bis_c, '2019-12-31')).toBeNull()
    expect(declaration('2023-12-30')).toBe(false)
    expect(declaration('2023-12-31')).toBe(true)
    expect(textInForce(Cgi_1649_bis_c, '2023-12-31')?.text?.source).toBe('LEGIARTI000048844130')
    expect(declaration('2020-01-01', { holder: Cgi_1649_bis_c.Personne.SocieteSansFormeCommerciale(UNIT) })).toBe(true)
  })
  it('adds non-fungible crypto-assets from 1 July 2026', () => {
    expect(declaration('2026-06-30', { foreignAccounts: false, nft: true })).toBe(false)
    expect(declaration('2026-07-01', { foreignAccounts: false, nft: true })).toBe(true)
  })
  it('fines 750 euros per account, 1 500 euros above 50 000 euros, capped at 10 000 euros', () => {
    expect(fine('2019-12-31', 2, 0, 100_000).applicable).toBe(false)
    expect(cents(fine('2020-01-01', 2, 1, 100_000).amende)).toBe(162_500)
    expect(cents(fine('2024-05-15', 1, 1, 5_000_000).amende)).toBe(87_500)
    expect(cents(fine('2025-05-15', 1, 1, 5_000_001).amende)).toBe(175_000)
    const capped = fine('2030-01-01', 3, 2, 2_500_000_000)
    expect(cents(capped.amende)).toBe(500_000)
    expect(cents(capped.plafond)).toBe(1_000_000)
  })
})

describe('C3S (CSS art. L137-30 to L137-35, L651-1 to L651-5-3)', () => {
  const F = Securite_sociale_l137_30.FormeJuridique
  const c3s = (year: number, form: Securite_sociale_l137_30.FormeJuridique, turnoverCents: number) =>
    Securite_sociale_l137_35.c3SDeLAnnee({ anneeIn: integer(year), formeJuridiqueIn: form, chiffreAffairesIn: money(turnoverCents) })
  it('reads the 2018 rules from CSS art. L651', () => {
    const r = c3s(2018, F.SAS(UNIT), 2_500_000_000)
    expect(r.texte.tag).toBe('ArticlesL651_1L651_3L651_5_3')
    expect(cents(r.contribution)).toBe(960_000)
    expect(day(r.dateLimite)).toBe('2018-05-15')
  })
  it('charges 0.16 % above 19 M euros, declared by 15 May', () => {
    const small = c3s(2026, F.SAS(UNIT), 80_000_000)
    expect(cents(small.contribution)).toBe(0)
    expect(small.declarationRequise).toBe(false)
    expect(c3s(2026, F.SAS(UNIT), 1_900_000_000).declarationRequise).toBe(false)
    const big = c3s(2026, F.SAS(UNIT), 2_500_000_000)
    expect(big.texte.tag).toBe('ArticlesL137_30L137_32L137_35')
    expect(percentOf(big.taux)).toBe(0.16)
    expect(cents(big.assiette)).toBe(600_000_000)
    expect(cents(big.contribution)).toBe(960_000)
    expect(big.declarationRequise).toBe(true)
    expect(day(big.dateLimite)).toBe('2026-05-15')
    const paper = Securite_sociale_l137_35.declarationEtPaiement({
      dateAppreciationIn: date('2027-01-01'), chiffreAffairesIn: money(2_500_000_000), contributionIn: money(960_000), declarationDematerialiseeIn: false, sommesVerseesAutrementIn: money(960_000),
    })
    expect(cents(paper.majorationDeclaration)).toBe(1_920)
    expect(cents(paper.majorationPaiement)).toBe(1_920)
    expect(Securite_sociale_l137_30.redevable({ dateAppreciationIn: date('2026-01-01'), formeIn: Securite_sociale_l137_30.Forme.AutreForme(UNIT) }).redevable).toBe(false)
  })
})

describe('TASCOM (loi n 72-657, art. 3 and 4)', () => {
  const shop = { salesAreaM2: 1000, turnoverCents: 200_000_000, fuelSales: false, fuelPositions: 0, priorityDistrict: false }
  const tascom = (year: number, o: Partial<typeof shop> = {}) => {
    const i = { ...shop, ...o }
    return Loi_72_657_3.taxe({
      dateAppreciationIn: date(`${year}-01-01`), surfaceDeVenteIn: decimal(i.salesAreaM2), ouvertAPartirDe1960In: true, reseauDePlusDe4000MetresCarresIn: false,
      chiffreAffairesIn: money(i.turnoverCents), venteReparationAutomobileIn: false, activiteCarburantsIn: i.fuelSales, positionsDeRavitaillementIn: integer(i.fuelPositions),
      professionAGrandeSurfaceIn: false, quartierPrioritaireIn: i.priorityDistrict, coefficientModulationIn: decimal(1),
    })
  }
  const due = (year: number, r: Loi_72_657_3.Taxe) =>
    Loi_72_657_4.echeance({ dateAppreciationIn: date(`${year}-01-01`), taxeMajoreeIn: r.majorationAdditionnelle > 0n, montantDeLaTaxeIn: r.taxe })
  it('has no rule before 2015', () => {
    expect(textInForce(Loi_72_657_3, '2014-01-01')).toBeNull()
  })
  it('applies the thresholds of 400 m2 and 460 000 euros', () => {
    expect(tascom(2018, { salesAreaM2: 400 }).assujetti).toBe(false)
    expect(tascom(2018, { salesAreaM2: 500, turnoverCents: 45_999_999 }).assujetti).toBe(false)
    expect(tascom(2018, { salesAreaM2: 500, turnoverCents: 46_000_000 }).assujetti).toBe(true)
  })
  it('computes the rate per m2 and the increases', () => {
    const low = tascom(2018)
    expect(decimalOf(low.taux)).toBe(5.74)
    expect(cents(low.taxe)).toBe(574_000)
    expect(isoDate(due(2018, low).dernierJour)).toBe('2018-06-14')
    const mid = tascom(2020, { turnoverCents: 800_000_000 })
    expect(decimalOf(mid.taux)).toBe(21.49)
    expect(cents(mid.taxe)).toBe(2_149_000)
    const large = tascom(2026, { salesAreaM2: 10000, turnoverCents: 15_000_000_000 })
    expect(cents(large.montantDeBase)).toBe(44_356_000)
    expect(cents(large.majorationAdditionnelle)).toBe(22_178_000)
    expect(cents(large.taxe)).toBe(66_534_000)
    expect(cents(due(2026, large).acompte)).toBe(33_267_000)
    const fuel = tascom(2024, { salesAreaM2: 930, fuelSales: true, fuelPositions: 1 })
    expect(decimalOf(fuel.surfaceTaxable)).toBe(1000)
    expect(cents(fuel.taxe)).toBe(832_000)
    const qpv = tascom(2026, { salesAreaM2: 500, turnoverCents: 100_000_000, priorityDistrict: true })
    expect(percentOf(qpv.reduction)).toBe(20)
    expect(cents(qpv.franchise)).toBe(150_000)
    expect(cents(qpv.taxe)).toBe(79_600)
  })
})

describe('taxe sur les friches commerciales (CGI art. 1530)', () => {
  const tax = (d: string, rank: number, beyondControl = false) =>
    Cgi_1530.taxeFriches({
      dateAppreciationIn: date(d), institueeIn: true, evalueArticle1498In: true, anneesSansActiviteIn: integer(2), resteInoccupeIn: true,
      absenceIndependanteDeLaVolonteIn: beyondControl, rangAnneeImpositionIn: integer(rank), coefficientMajorationIn: decimal(1), baseIn: money(3_000_000_000),
    })
  it('rises from 10 % to 20 % with the year of imposition', () => {
    expect(textInForce(Cgi_1530, '2013-12-31')).toBeNull()
    expect(cents(tax('2026-01-01', 2).taxe)).toBe(450_000_000)
    expect(tax('2026-01-01', 1, true).due).toBe(false)
  })
})

describe("taxe d'amenagement and taxe d'archeologie preventive (CGI art. 1635 quater G to P, 235 ter ZG)", () => {
  // A warehouse of 200 m2 outside Ile-de-France, completed on 1 March 2025.
  const warehouse = (permitDate: string, areaM2: number, communalPercent: number, instalments = false) => {
    const permit = date(permitDate)
    const completion = date('2025-03-01')
    const value = Cgi_1635_quater_h.valeurForfaitaire({ dateAppreciationIn: permit, ileDeFranceIn: false, surfaceIn: decimal(areaM2) })
    const base = Cgi_1635_quater_i.assietteConstruction({ dateAppreciationIn: permit, ileDeFranceIn: false, surfaceIn: decimal(areaM2), locauxIn: Cgi_1635_quater_i.Locaux.IndustrielArtisanalEntrepotOuParc(UNIT) })
    const rates = Cgi_1635_quater_m.limitesDesTaux({ dateAppreciationIn: permit, tauxCommuneIn: decimal(communalPercent / 100), tauxDepartementIn: decimal(0.025), tauxRegionIn: decimal(0) })
    const archaeology = Cgi_235_ter_zg.taxe({ dateAppreciationIn: permit, affecteLeSousSolIn: true, exonereeIn: false, assietteIn: base.assiette, redevanceDeduiteIn: money(0) })
    const due = Cgi_1635_quater_g.exigibilite({ dateAppreciationIn: completion, dateAchevementIn: completion, constateParProcesVerbalIn: false, dateProcesVerbalIn: completion })
    const filing = Cgi_1635_quater_p.declaration({ dateAppreciationIn: completion, dateExigibiliteIn: due.exigibleLe, redevableDesAcomptesIn: instalments, dateAutorisationIn: permit })
    return { value, base, rates, archaeology, due, filing }
  }
  it('has no rule in the CGI before 1 September 2022', () => {
    expect(textInForce(Cgi_1635_quater_h, '2022-08-31')).toBeNull()
  })
  it('halves the value for a warehouse and declares within 90 days of completion', () => {
    const r = warehouse('2024-07-01', 200, 5)
    expect(cents(r.value.valeurParMetreCarre)).toBe(91_400)
    expect(cents(r.base.valeurAbattue)).toBe(45_700)
    expect(cents(r.base.assiette)).toBe(9_140_000)
    expect(cents(r.archaeology.taxe)).toBe(36_560)
    expect(r.rates.dansLesBornes).toBe(true)
    expect(isoDate(r.due.exigibleLe)).toBe('2025-03-01')
    expect(isoDate(r.filing.dateLimite)).toBe('2025-05-30')
  })
  it('handles large sites and rates out of bounds', () => {
    const r = warehouse('2026-07-01', 60000, 6, true)
    expect(cents(r.base.assiette)).toBe(2_676_000_000)
    expect(r.rates.dansLesBornes).toBe(false)
    expect(isoDate(r.filing.dateLimiteAcomptes)).toBe('2027-01-31')
  })
})

describe('taxe sur les conventions d assurances paid by the insured (CGI art. 1000, 1001; CGI ann. III art. 390)', () => {
  const C = Cgi_1001.Categorie
  const rate = (d: string, premiumsCents: number, category: Cgi_1001.Categorie = C.IncendieBiensIndustrielsCommerciauxArtisanaux(UNIT)) =>
    Cgi_1001.tarif({ dateAppreciationIn: date(d), categorieIn: category, risqueAMayotteIn: false, primesIn: money(premiumsCents) })
  const exempt = (d: string, s: Cgi_1000.SituationDuRisque) => Cgi_1000.exoneration({ dateAppreciationIn: date(d), situationIn: s, souscripteurEtabliEnFranceIn: true }).exonere
  const payer = (d: string, insurerPays: boolean) => Cgian3_390.versementParLAssure({ dateAppreciationIn: date(d), assureurTenuAuPaiementIn: insurerPays, intermediaireTenuAuPaiementIn: false })
  it('moves the professional fire rate from 7 % to 12 % on 16 February 2025', () => {
    expect(textInForce(Cgi_1001, '2014-12-31')).toBeNull()
    const before = rate('2025-02-15', 123_456)
    expect(percentOf(before.taux)).toBe(7)
    expect(cents(before.taxe)).toBe(8_642)
    expect(exempt('2025-02-15', Cgi_1000.SituationDuRisque.RisqueSitueEnFrance(UNIT))).toBe(false)
    const p = payer('2025-02-15', false)
    expect(p.verseeParLAssure).toBe(true)
    expect(isoDate(p.dateLimite)).toBe('2025-03-15')
    expect(cents(rate('2025-02-16', 123_456).taxe)).toBe(14_815)
  })
  it('exempts risks abroad and leaves the tax to a French insurer', () => {
    expect(exempt('2026-01-31', Cgi_1000.SituationDuRisque.RisqueSitueHorsDeFrance(UNIT))).toBe(true)
    expect(payer('2026-01-31', true).verseeParLAssure).toBe(false)
    expect(cents(rate('2026-07-01', 3_000_000_000, C.AutresAssurances(UNIT)).taxe)).toBe(270_000_000)
  })
})

describe('taxe sur les imprimes publicitaires (CGI art. 302 bis MA; CIBS art. L454-36, L454-37)', () => {
  const tax = (year: number, expensesCents: number, turnoverExpensesYearCents: number, turnoverYearBeforeCents: number) =>
    Cibs_l454_37.taxeDesDepensesDeLAnnee({
      anneeDesDepensesIn: integer(year), depensesIn: money(expensesCents), chiffreAffairesAnneeDesDepensesIn: money(turnoverExpensesYearCents),
      chiffreAffairesAnneePrecedenteIn: money(turnoverYearBeforeCents), assujettiALaTvaIn: true,
    })
  it('uses CGI art. 302 bis MA for expenses up to 2023, the CIBS from 2024', () => {
    const old = tax(2023, 1_234_567, 76_300_001, 0)
    expect(old.texte.tag).toBe('Article302BisMA')
    expect(cents(old.taxe)).toBe(12_346)
    expect(day(old.moisDeDeclaration)).toBe('2024-03-01')
    expect(tax(2023, 1_234_567, 76_300_000, 0).due).toBe(false)
    const cibs = tax(2024, 1_234_567, 0, 200_000_000)
    expect(cibs.texte.tag).toBe('ArticlesL454_36EtL454_37')
    expect(cents(cibs.taxe)).toBe(12_346)
  })
  it('exempts exactly 763 000 euros only from 2027', () => {
    expect(cents(tax(2026, 1_000_000, 0, 76_300_000).taxe)).toBe(10_000)
    expect(tax(2027, 1_000_000, 0, 76_300_000).due).toBe(false)
    expect(cents(tax(2027, 3_000_000_000, 0, 50_000_000_000).taxe)).toBe(30_000_000)
  })
})

describe('taxe incitative vehicules a faibles emissions (CIBS art. L421-94, L421-132-2 to L421-132-6)', () => {
  const tax = (year: number, o: { fleet: number; tle: number; tlc: number; ole: number; olc: number; integrated: number; days: number; renewal?: number }) =>
    Cibs_l421_132_2.taxe({
      dateAppreciationIn: date(`${year}-12-31`), tailleFlotteIn: decimal(o.fleet), tourismeFaiblesEmissionsIn: decimal(o.tle), tourismeFaibleEmpreinteIn: decimal(o.tlc),
      autreFaiblesEmissionsIn: decimal(o.ole), autreFaibleEmpreinteIn: decimal(o.olc), vehiculesIntegresIn: integer(o.integrated), joursLocationsCourtesIn: decimal(o.days),
      tailleFlotteRenouvellementIn: decimal(o.renewal ?? o.fleet),
    })
  const liable = (year: number, vehicles: number) => Cibs_l421_94.taxeFlotte({ dateAppreciationIn: date(`${year}-12-31`), vehiculesIn: integer(vehicles) }).soumise
  it('multiplies tariff, gap and renewal rate', () => {
    expect(textInForce(Cibs_l421_132_2, '2024-12-31')).toBeNull()
    expect(liable(2025, 125)).toBe(true)
    const r = tax(2025, { fleet: 120, tle: 4, tlc: 2, ole: 1.5, olc: 2, integrated: 20, days: 1825, renewal: 125 })
    expect(decimalOf(r.tailleFaiblesEmissionsAjustee)).toBe(15)
    expect(decimalOf(r.ecart)).toBe(3)
    expect(decimalOf(r.tauxRenouvellement)).toBe(0.2)
    expect(cents(r.taxe)).toBe(120_000)
    expect(cents(tax(2027, { fleet: 100, tle: 30, tlc: 0, ole: 0, olc: 0, integrated: 30, days: 0 }).taxe)).toBe(0)
    // Under the threshold of CIBS L421-94 the company is not subject, whatever the amount.
    expect(liable(2026, 10)).toBe(false)
  })
})

describe('return of the tax on printed advertising (CIBS art. D454-9, D161-27, A161-28; CGI art. 302 bis MA, V)', () => {
  const G = Cibs_d161_27.Regime
  const due = (year: number, regime: Cibs_d161_27.Regime, exerciceEnd: string, filingDay = 15) =>
    Cibs_d454_9.declarationDesDepensesDeLAnnee({ anneeDesDepensesIn: integer(year), regimeIn: regime, clotureExerciceIn: date(exerciceEnd), jourA161_29In: integer(filingDay) })
  it('puts the expenses from 2025 on the CA3 of March or of the first quarter, due between the 15 and the 24 April', () => {
    const r = due(2025, G.Mensuel(UNIT), '2025-12-31', 19)
    expect(r.texteApplique.tag).toBe('ArticleD454_9')
    expect(day(r.echeance)).toBe('2026-04-19')
    // Line 47, code 4213 of the 3310-A of 2026 (expenses of 2025).
    const line = A3310_2026_taxes.ligneDeTaxeSurLaPubliciteImprimee({})
    expect(line.ligne.tag).toBe('Ligne47')
    expect(int(line.code)).toBe(4213)
    expect(textInForce(Cibs_d454_9, '2025-12-31')).not.toBeNull()
  })
  it('refuses a filing day of 25 (A161-28: between the 15 and the 24)', () => {
    expect(() => due(2025, G.Mensuel(UNIT), '2025-12-31', 25)).toThrow(CatalaError)
  })
  it('puts them on the CA12 of the exercice running on 31 December at the simplified regime', () => {
    expect(day(due(2026, G.Simplifie(UNIT), '2026-12-31').echeance)).toBe('2027-05-04')
    expect(day(due(2025, G.Simplifie(UNIT), '2026-06-30').echeance)).toBe('2026-09-30')
  })
  it('keeps the March return of CGI art. 302 bis MA for the expenses up to 2024', () => {
    const r = due(2024, G.Mensuel(UNIT), '2024-12-31', 20)
    expect(r.texteApplique.tag).toBe('Article302BisMAV')
    expect(day(r.echeance)).toBe('2025-04-20')
    const line = A3310_2025_taxes.ligneDeTaxeSurLaPubliciteImprimee({})
    expect(line.ligne.tag).toBe('Ligne47')
    expect(int(line.code)).toBe(4213)
    expect(textInForce(Cgi_302_bis_ma, '2024-12-31')?.text?.source).toBe('LEGIARTI000050084828')
    expect(day(due(2024, G.Simplifie(UNIT), '2025-12-31').echeance)).toBe('2026-05-05')
    // Expenses of 2023 at the quarterly regime: no due day held before CIBS A161-28.
    const old = due(2023, G.Trimestriel(UNIT), '2023-12-31', 16)
    expect(old.texteApplique.tag).toBe('Article302BisMAV')
    expect(day(old.echeance)).toBeNull()
    expect(textInForce(Cgi_302_bis_ma, '2023-12-31')?.text?.source).toBe('LEGIARTI000006304574')
    expect(textInForce(Cgi_302_bis_ma, '2000-12-31')).toBeNull()
  })
})

describe('amount of the taxe d amenagement (CGI art. 1635 quater L to N)', () => {
  const amount = (permitDate: string, baseCents: number, o: { communal: number | null; byRight?: boolean; raised?: boolean; departmental: number; regional?: number }) =>
    Cgi_1635_quater_l.montantDeLaTaxe({
      dateAppreciationIn: date(permitDate), assietteIn: money(baseCents),
      tauxCommuneVoteIn: o.communal === null ? absent : present(decimal(o.communal / 100)),
      institutionDePleinDroitIn: o.byRight ?? true, secteurMajoreIn: o.raised ?? false, tauxDepartementIn: decimal(o.departmental / 100), tauxRegionIn: decimal((o.regional ?? 0) / 100),
    })
  it('has no rule before 1 September 2022', () => {
    expect(textInForce(Cgi_1635_quater_l, '2022-08-31')).toBeNull()
  })
  it('multiplies the base by each rate voted', () => {
    const r = amount('2024-07-01', 4_460_000, { communal: 5, departmental: 2.5, regional: 1 })
    expect(percentOf(r.tauxCommune)).toBe(5)
    expect(cents(r.partCommunale)).toBe(223_000)
    expect(cents(r.partDepartementale)).toBe(111_500)
    expect(cents(r.partRegionale)).toBe(44_600)
    expect(cents(r.taxe)).toBe(379_100)
    expect(percentOf(r.tauxCommuneMinimal)).toBe(1)
    expect(percentOf(r.tauxCommuneMaximal)).toBe(5)
    expect(percentOf(r.tauxDepartementMaximal)).toBe(2.5)
    expect(percentOf(r.tauxRegionMaximal)).toBe(1)
    expect(r.dansLesBornes).toBe(true)
    expect(textInForce(Cgi_1635_quater_l, '2024-07-01')?.text?.source).toBe('LEGIARTI000047623408')
    expect(textInForce(Cgi_1635_quater_l, '2023-06-02')?.text?.source).toBe('LEGIARTI000045913783')
  })
  it('applies 1 % without a deliberation where the tax is instituted by right, nothing elsewhere', () => {
    const byRight = Cgi_1635_quater_l.montantDeLaTaxe({
      dateAppreciationIn: date('2026-01-01'), assietteIn: money(4_460_000), tauxCommuneVoteIn: absent, institutionDePleinDroitIn: true, secteurMajoreIn: false,
      tauxDepartementIn: decimal(0.015), tauxRegionIn: decimal(0),
    })
    expect(percentOf(byRight.tauxCommune)).toBe(1)
    expect(cents(byRight.partCommunale)).toBe(44_600)
    expect(cents(byRight.taxe)).toBe(111_500)
    const none = amount('2026-01-01', 4_460_000, { communal: null, byRight: false, departmental: 1.5 })
    expect(percentOf(none.tauxCommune)).toBe(0)
    expect(cents(none.partCommunale)).toBe(0)
    expect(cents(none.taxe)).toBe(66_900)
    expect(none.dansLesBornes).toBe(true)
  })
  it('allows up to 20 % in a raised sector (CGI art. 1635 quater N)', () => {
    expect(amount('2026-01-01', 4_460_000, { communal: 20, departmental: 2.5 }).dansLesBornes).toBe(false)
    const raised = amount('2026-01-01', 4_460_000, { communal: 20, raised: true, departmental: 2.5 })
    expect(percentOf(raised.tauxCommuneMaximal)).toBe(20)
    expect(raised.dansLesBornes).toBe(true)
    expect(cents(raised.partCommunale)).toBe(892_000)
  })
  it('computes above 2^31 cents', () => {
    const r = amount('2026-07-01', 5_000_000_010, { communal: 4.5, departmental: 2.5, regional: 1 })
    expect(cents(r.partCommunale)).toBe(225_000_000)
    expect(cents(r.partDepartementale)).toBe(125_000_000)
    expect(cents(r.partRegionale)).toBe(50_000_000)
    expect(cents(r.taxe)).toBe(400_000_000)
  })
})

describe('legal forms liable to the C3S (CSS art. L137-30, L651-1)', () => {
  const F = Securite_sociale_l137_30.FormeJuridique
  const form = (year: number, f: Securite_sociale_l137_30.FormeJuridique) => Securite_sociale_l137_30.formeVisee({ dateAppreciationIn: date(`${year}-01-01`), formeJuridiqueIn: f })
  const expectForm = (r: { forme: { tag: string }; redevable: boolean }, tag: string, liable: boolean) => {
    expect(r.forme.tag).toBe(tag)
    expect(r.redevable).toBe(liable)
  }
  it('reads a SASU as a SAS, an EURL as a SARL, an SCS as a societe en commandite', () => {
    expectForm(form(2026, F.SASU(UNIT)), 'SocieteParActionsSimplifiee', true)
    expectForm(form(2026, F.SELAS(UNIT)), 'SocieteParActionsSimplifiee', true)
    expectForm(form(2026, F.EURL(UNIT)), 'SocieteAResponsabiliteLimitee', true)
    expectForm(form(2027, F.SELARL(UNIT)), 'SocieteAResponsabiliteLimitee', true)
    expectForm(form(2026, F.SCS(UNIT)), 'SocieteEnCommandite', true)
    expectForm(form(2026, F.GIE(UNIT)), 'GroupementDInteretEconomique', true)
    expectForm(form(2026, F.SocieteCivile(UNIT)), 'AutreForme', false)
    expect(textInForce(Securite_sociale_l137_30, '2026-01-01')?.text?.source).toBe('LEGIARTI000037054263')
    expect(form(2026, F.EntrepreneurIndividuel(UNIT)).redevable).toBe(false)
  })
  it('reads CSS art. L651-1 for 2018 and nothing before 8 April 2017', () => {
    expect(textInForce(Securite_sociale_l137_30, '2018-01-01')).toBeNull()
    const r = Securite_sociale_l651_1.formeVisee({ dateAppreciationIn: date('2018-01-01'), formeJuridiqueIn: Securite_sociale_l651_1.FormeJuridique.SASU(UNIT) })
    expectForm(r, 'SocieteParActionsSimplifiee', true)
    expect(textInForce(Securite_sociale_l651_1, '2017-01-01')?.version).not.toBe('Securitesocialel6511_2017_04_08')
    const sasu = Securite_sociale_l137_35.c3SDeLAnnee({ anneeIn: integer(2026), formeJuridiqueIn: F.SASU(UNIT), chiffreAffairesIn: money(2_500_000_000) })
    expect(cents(sasu.contribution)).toBe(960_000)
  })
})

describe('low emission vehicles (CIBS art. L421-3-1; C. env. art. L224-6-2 and L224-6-4)', () => {
  const C = Environnement_l224_6_2.Categorie
  const E = Environnement_l224_6_2.SourceDEnergie
  const phev = { category: C.M1(UNIT), wltp: true, co2: 30, pollutants80: true, energy: E.AutreSource(UNIT), euro: true }
  const vehicle = (d: string, o: Partial<typeof phev> = {}) => {
    const i = { ...phev, ...o }
    return Cibs_l421_3_1.vehiculeLeger({
      dateAppreciationIn: date(d), categorieIn: i.category, immatriculeWltpIn: i.wltp, emissionsCo2In: integer(i.co2), polluantsAuPlus80PourCentIn: i.pollutants80,
      releveDuReglement715_2007In: i.euro, sourceDEnergieIn: i.energy,
    })
  }
  it('has no rule before 1 March 2025', () => {
    expect(textInForce(Cibs_l421_3_1, '2025-02-28')).toBeNull()
  })
  it('takes WLTP at most 50 g/km with pollutants within 80 % of the limit', () => {
    const r = vehicle('2025-03-01')
    expect(r.faiblesEmissions).toBe(true)
    expect(r.tresFaiblesEmissions).toBe(false)
    expect(vehicle('2025-12-31', { category: C.N1(UNIT), co2: 50 }).faiblesEmissions).toBe(true)
    expect(vehicle('2025-12-31', { co2: 51 }).faiblesEmissions).toBe(false)
    expect(vehicle('2025-12-31', { pollutants80: false }).faiblesEmissions).toBe(false)
    expect(vehicle('2025-12-31', { category: C.AutreCategorie(UNIT), euro: false }).faiblesEmissions).toBe(false)
  })
  it('takes electric and hydrogen vehicles, very low emission', () => {
    // An electric or hydrogen vehicle without a CO2 figure is read at 0 g/km.
    const ev = vehicle('2026-06-30', { co2: 0, energy: E.Electricite(UNIT) })
    expect(ev.faiblesEmissions).toBe(true)
    expect(ev.tresFaiblesEmissions).toBe(true)
    expect(vehicle('2026-06-30', { category: C.N1(UNIT), wltp: false, co2: 0, pollutants80: false, energy: E.Hydrogene(UNIT) }).tresFaiblesEmissions).toBe(true)
    expect(vehicle('2026-06-30', { wltp: false, co2: 40 }).faiblesEmissions).toBe(false)
  })
  it('adds L6e and L7e on 1 March 2026', () => {
    const quad = { category: C.L7e(UNIT), wltp: false, co2: 0, pollutants80: false, energy: E.Electricite(UNIT), euro: false }
    expect(vehicle('2026-02-28', quad).faiblesEmissions).toBe(false)
    expect(vehicle('2026-03-01', quad).faiblesEmissions).toBe(true)
    expect(textInForce(Environnement_l224_6_2, '2026-03-01')?.text?.source).toBe('LEGIARTI000053545044')
  })
})
