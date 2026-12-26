/**
 * The figures of the rules, read from the Catala that applies them: for each,
 * the first day in force, the day before, and today (2026-12-13).
 */

import { describe, expect, it } from 'vitest'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_235_ter_zc from '../../src/modules/Cgi_235_ter_zc.js'
import * as Cgi_209 from '../../src/modules/Cgi_209.js'
import * as Cgi_220_quinquies from '../../src/modules/Cgi_220_quinquies.js'
import * as Cgian3_359 from '../../src/modules/Cgian3_359.js'
import * as Cgi_1668 from '../../src/modules/Cgi_1668.js'
import * as Cgi_1668_d from '../../src/modules/Cgi_1668_d.js'
import * as Cgi_145 from '../../src/modules/Cgi_145.js'
import * as Cgi_39_a from '../../src/modules/Cgi_39_a.js'
import * as Loi_2008_1443_29 from '../../src/modules/Loi_2008_1443_29.js'
import * as Cgi_1586_quater from '../../src/modules/Cgi_1586_quater.js'
import * as Cgi_1586_sexies from '../../src/modules/Cgi_1586_sexies.js'
import * as Cgi_1586_septies from '../../src/modules/Cgi_1586_septies.js'
import * as Cgi_1647_d from '../../src/modules/Cgi_1647_d.js'
import * as Cgi_1679_quinquies from '../../src/modules/Cgi_1679_quinquies.js'
import * as Cibs_l421_125 from '../../src/modules/Cibs_l421_125.js'
import * as Cgi_231 from '../../src/modules/Cgi_231.js'
import * as Cgi_231_a from '../../src/modules/Cgi_231_a.js'
import * as Cgi_1679 from '../../src/modules/Cgi_1679.js'
import * as Securite_sociale_l136_3 from '../../src/modules/Securite_sociale_l136_3.js'
import * as Cgi_83 from '../../src/modules/Cgi_83.js'
import * as Cgi_158 from '../../src/modules/Cgi_158.js'
import * as Cgi_223_sexies from '../../src/modules/Cgi_223_sexies.js'
import * as Cgi_224 from '../../src/modules/Cgi_224.js'
import * as Cgian4_6_b from '../../src/modules/Cgian4_6_b.js'
import * as Ccom_l232_10 from '../../src/modules/Ccom_l232_10.js'
import * as Ccom_l233_1 from '../../src/modules/Ccom_l233_1.js'
import * as Ccom_l223_30 from '../../src/modules/Ccom_l223_30.js'
import * as F2033_2025_2033_f from '../../src/modules/F2033_2025_2033_f.js'
import * as F2033_2026_2033_f from '../../src/modules/F2033_2026_2033_f.js'
import * as F2050_2025_2059_f from '../../src/modules/F2050_2025_2059_f.js'
import * as F2050_2026_2059_f from '../../src/modules/F2050_2026_2059_f.js'
import * as Acompte2571_2025_releve from '../../src/modules/Acompte2571_2025_releve.js'
import * as Acompte2571_2026_releve from '../../src/modules/Acompte2571_2026_releve.js'
import * as Cvae1329ac_2025_releve from '../../src/modules/Cvae1329ac_2025_releve.js'
import * as Cvae1329ac_2026_releve from '../../src/modules/Cvae1329ac_2026_releve.js'
import { UNIT, cents, date, decimal, decimalOf, int, integer, money, percentOf, textInForce } from '../../src/valeurs.js'

const TODAY = '2026-12-13'
const E = 100 // one euro in cents

const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** The first day of a year, the day the rules of local taxes of that year are read. */
const year = (y: number) => on(`${y}-01-01`)

describe('corporate tax figures', () => {
  it('corporateTaxRates: 25 %, 15 % up to 42 500 €, turnover up to 10 M€ (CGI art. 219)', () => {
    const is = (day: string) => Cgi_219.impotSurLesSocietes({ ...on(day), beneficeImposableIn: money(0), chiffreAffairesIn: money(0), dureeExerciceIn: Cgi_219.DureeExercice.MoisEntiers(integer(12)), capitalEntierementLibereIn: true, detentionPersonnesPhysiquesIn: true })
    const naturalPersons = (day: string) => percentOf(Cgi_219.detentionCapital({ ...on(day), capitalSouscritNonAppeleIn: money(0), capitalAppeleNonVerseIn: money(0), partPersonnesPhysiquesIn: decimal(0), societesIn: [], partCapitalRisqueSansDependanceIn: decimal(0) }).partMinimalePersonnesPhysiques)
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
    expect(textInForce(Cgi_219, '2023-01-01')?.version).toBe('Cgi219_2023')
    const first = is('2023-01-01')
    expect([percentOf(first.tauxNormal), percentOf(first.tauxReduit), cents(first.plafondBeneficeDouzeMois), cents(first.plafondChiffreAffaires)]).toEqual([25, 15, 42_500 * E, 10_000_000 * E])
    expect(naturalPersons('2023-01-01')).toBe(75)
    expect(textInForce(Cgi_219, '2026-02-20')?.version).toBe('Cgi219_2023')
    expect(textInForce(Cgi_219, TODAY)?.version).toBe('Cgi219_2026')
    const today = is(TODAY)
    expect([percentOf(today.tauxNormal), percentOf(today.tauxReduit), cents(today.plafondBeneficeDouzeMois)]).toEqual([25, 15, 42_500 * E])
    expect(naturalPersons(TODAY)).toBe(75)
    expect(textInForce(Cgi_219, TODAY)?.text?.source).toBe('LEGIARTI000053542939')
  })

  it('socialContributionRates: 3,3 %, 763 000 €, 7 630 000 € (CGI art. 235 ter ZC, I)', () => {
    expect(textInForce(Cgi_235_ter_zc, '2015-08-07')).toBeNull()
    for (const day of ['2015-08-08', TODAY]) {
      const r = Cgi_235_ter_zc.parametresContributionSociale(on(day))
      expect([percentOf(r.taux), cents(r.abattementDouzeMois), cents(r.seuilExoneration)]).toEqual([3.3, 763_000 * E, 7_630_000 * E])
    }
  })

  it('deficitCarryForwardLimits: 1 000 000 € and 50 % (CGI art. 209, I)', () => {
    const limits = (day: string) => {
      const r = Cgi_209.parametresImputationDeficits(on(day))
      return [textInForce(Cgi_209, day)?.version, cents(r.montantFixe), percentOf(r.fractionExcedent)]
    }
    expect(textInForce(Cgi_209, '2012-12-31')).toBeNull()
    expect(limits('2013-01-01')).toEqual(['Cgi209_2013_01_01', 1_000_000 * E, 50])
    expect(limits('2020-12-30')).toEqual(['Cgi209_2020_04_26', 1_000_000 * E, 50])
    expect(limits('2020-12-31')).toEqual(['Cgi209_2020_12_31', 1_000_000 * E, 50])
    expect(textInForce(Cgi_209, '2023-12-30')?.version).toBe('Cgi209_2020_12_31')
    expect(limits(TODAY)).toEqual(['Cgi209_2023_12_31', 1_000_000 * E, 50])
  })

  it('carryBackCap: 1 000 000 € (CGI art. 220 quinquies, I)', () => {
    expect(textInForce(Cgi_220_quinquies, '2013-06-06')).toBeNull()
    expect(cents(Cgi_220_quinquies.parametresReportEnArriere(on('2013-06-07')).montantMaximal)).toBe(1_000_000 * E)
    expect(textInForce(Cgi_220_quinquies, TODAY)?.version).toBe('Cgi220quinquies2026_02_21')
    expect(cents(Cgi_220_quinquies.parametresReportEnArriere(on(TODAY)).montantMaximal)).toBe(1_000_000 * E)
  })

  it('corporateTaxInstalmentRates: a quarter, none up to 3 000 € (CGI ann. III art. 359)', () => {
    expect(textInForce(Cgian3_359, '2006-12-31')).toBeNull()
    for (const day of ['2007-01-01', TODAY]) {
      const r = Cgian3_359.parametresAcompte(on(day))
      expect([percentOf(r.fractionDeLImpot), cents(r.seuilDispense)]).toEqual([25, 3_000 * E])
    }
  })

  it('lastInstalmentMinimum: 95 % of the estimated IS from 250 M€ of turnover (CGI art. 1668, 1, a)', () => {
    const r = Cgi_1668.dernierAcompte({ ...on(TODAY), chiffreAffairesDouzeMoisIn: money(300_000_000 * E), impotEstimeIn: money(1_000_000 * E), acomptesVersesIn: money(0) })
    expect(percentOf(r.fraction)).toBe(95)
  })

  it('socialContributionInstalmentRates: 3,3 %, four versements (CGI art. 1668 D, I)', () => {
    expect(textInForce(Cgi_1668_d, '2010-04-30')).toBeNull()
    for (const day of ['2010-05-01', TODAY]) {
      const r = Cgi_1668_d.parametresVersementsAnticipes(on(day))
      expect([percentOf(r.taux), int(r.nombreDeVersements)]).toEqual([3.3, 4])
    }
  })

  it('parentSubsidiaryThresholds: 5 %, 2,5 % and 5 %, two and five years (CGI art. 145, 1, b and c)', () => {
    expect(textInForce(Cgi_145, '2018-12-31')).toBeNull()
    const thresholds = (day: string) => {
      const r = Cgi_145.parametresRegimeSocietesMeres(on(day))
      return [percentOf(r.seuilCapital), percentOf(r.seuilCapitalDerogatoire), percentOf(r.seuilDroitsDeVoteDerogatoire), int(r.delaiDeConservationEnAnnees), int(r.delaiDerogatoireEnAnnees)]
    }
    expect(thresholds('2019-01-01')).toEqual([5, 2.5, 5, 2, 5])
    expect(thresholds(TODAY)).toEqual([5, 2.5, 5, 2, 5])
    expect(textInForce(Cgi_145, TODAY)?.version).toBe('Cgi145_2025_02_16')
  })

  it('decliningBalanceCoefficients: the table agrees with the coefficient of each duration (CGI art. 39 A, 1; loi n° 2008-1443, art. 29)', () => {
    const table = (day: string) => Cgi_39_a.amortissementDegressif({ ...on(day), dureeNormaleIn: decimal(1) })
    const coefficients = (day: string) => {
      const r = table(day)
      return [decimalOf(r.coefficientCourt), decimalOf(r.coefficientMoyen), decimalOf(r.coefficientLong)]
    }
    expect(textInForce(Cgi_39_a, '2000-12-30')).toBeNull()
    expect(textInForce(Cgi_39_a, '2004-06-30')?.text?.source).toMatch(/LEGIARTI\d{12}/)
    const first = table('2006-12-31')
    expect(decimalOf(first.dureeMinimale)).toBe(3)
    expect(coefficients('2006-12-31')).toEqual([1.25, 1.75, 2.25])
    expect([decimalOf(first.dureeTrancheMoyenne), decimalOf(first.dureeTrancheLongue)]).toEqual([5, 6])
    // Acquired on 2008-12-04: the version of that day raises the coefficients by 0,5.
    expect(textInForce(Cgi_39_a, '2008-12-04')?.version).toBe('Cgi39a2008_12_04')
    expect(coefficients('2008-12-04')).toEqual([1.75, 2.25, 2.75])
    expect(coefficients('2008-12-03')[0]).toBe(1.25)
    expect(coefficients(TODAY)).toEqual([1.25, 1.75, 2.25])
    for (const [years, band] of [[3, 0], [4, 0], [5, 1], [6, 1], [7, 2]] as const) {
      const loi = Loi_2008_1443_29.biensConcernes({ ...on(TODAY), dateAcquisitionIn: date(TODAY), dureeNormaleIn: decimal(years) })
      expect(decimalOf(loi.coefficient)).toBe(coefficients(TODAY)[band])
    }
  })
})

describe('local tax figures', () => {
  it('cvaeRateScale: bands of 1586 quater, as the rate of a turnover applies them', () => {
    const scale = (y: number) => Cgi_1586_quater.tauxCvae({ ...year(y), chiffreAffairesIn: money(0) })
    expect(textInForce(Cgi_1586_quater, '2010-01-01')).toBeNull()
    const y2011 = scale(2011)
    // The points added across bands b, c and d (a and e are flat).
    expect([y2011.tauxB, y2011.tauxC, y2011.tauxD].map(decimalOf)).toEqual([0.5, 0.9, 0.1])
    expect(cents(y2011.degrevementPetiteEntreprise)).toBe(1_000 * E)
    expect(decimalOf(scale(2025).tauxE)).toBe(0.19)
    const y2026 = scale(2026)
    expect([y2026.seuilTauxNul, y2026.seuilB, y2026.seuilC, y2026.seuilD].map(cents)).toEqual([500_000 * E, 3_000_000 * E, 10_000_000 * E, 50_000_000 * E])
    expect([y2026.tauxB, y2026.baseD, y2026.tauxE].map(decimalOf)).toEqual([0.094, 0.263, 0.28])
    expect([cents(y2026.degrevementPetiteEntreprise), cents(y2026.seuilDegrevement)]).toEqual([188 * E, 2_000_000 * E])
    // Above 50 M€ the rate is flat: the rule gives the same.
    expect(decimalOf(Cgi_1586_quater.tauxCvae({ ...year(2026), chiffreAffairesIn: money(60_000_000 * E) }).taux)).toBe(0.28)
  })

  it('cvaeValueAddedCapRates: 80 % up to 7,6 M€, 85 % above (CGI art. 1586 sexies, I, 7)', () => {
    expect(textInForce(Cgi_1586_sexies, '2013-01-01')).toBeNull()
    for (const y of [2014, 2026]) {
      const r = Cgi_1586_sexies.plafondValeurAjoutee({ ...year(y), chiffreAffairesIn: money(0), valeurAjouteeIn: money(0) })
      expect([cents(r.seuilChiffreAffaires), percentOf(r.pourcentageJusquAuSeuil), percentOf(r.pourcentageAuDelaDuSeuil)]).toEqual([7_600_000 * E, 80, 85])
    }
  })

  it('cvaeMinimumRules: minimum to 2023, franchise from 2024 (CGI art. 1586 septies)', () => {
    const rules = (y: number) => {
      const r = Cgi_1586_septies.cotisationDue({ ...year(y), chiffreAffairesIn: money(0), cotisationIn: money(0), valeurAjouteeIntegralementExonereeIn: false })
      return { minimumCents: cents(r.minimumPrevu), minimumAboveTurnoverCents: cents(r.seuilChiffreAffairesMinimum), franchiseProvided: r.franchisePrevue, franchiseUpToCents: cents(r.seuilFranchise) }
    }
    expect(textInForce(Cgi_1586_septies, '2009-01-01')).toBeNull()
    expect(rules(2010)).toMatchObject({ minimumCents: 250 * E, minimumAboveTurnoverCents: 500_000 * E, franchiseProvided: false })
    expect(rules(2023)).toMatchObject({ minimumCents: 63 * E, franchiseProvided: false })
    expect(rules(2024)).toMatchObject({ minimumCents: 0, franchiseProvided: true, franchiseUpToCents: 63 * E })
    expect(rules(2026)).toMatchObject({ franchiseProvided: true, franchiseUpToCents: 63 * E })
  })

  it('cfeMinimumBaseTable: the six bands, revalued on 2026-07-01 (CGI art. 1647 D, I, 1)', () => {
    const table = (day: string) => Cgi_1647_d.baseMinimum({ ...on(day), chiffreAffairesIn: money(0), dureeMoisIn: integer(12) })
    expect(textInForce(Cgi_1647_d, '2013-12-31')).toBeNull()
    // One floor for all the bands, then the six ceilings.
    expect(table('2026-06-30').bareme.map(cents)).toEqual([247, 589, 1_179, 2_477, 4_129, 5_897, 7_669].map((x) => x * E))
    const first = table('2026-07-01')
    const scale = first.bareme.map(cents)
    expect(scale).toHaveLength(7)
    expect([scale[0], scale[1], scale[6]]).toEqual([250 * E, 597 * E, 7_769 * E])
    const limits = first.bornesTranches.map(cents)
    expect([limits[0], limits.at(-1)]).toEqual([10_000 * E, 500_000 * E])
    expect(first.exonerationPrevue).toBe(true)
    expect(cents(first.seuilExoneration)).toBe(5_000 * E)
    const today = table(TODAY).bareme.map(cents)
    const r = Cgi_1647_d.baseMinimum({ ...on(TODAY), chiffreAffairesIn: money(50_000 * E), dureeMoisIn: integer(12) })
    expect([cents(r.baseMinimumPlancher), cents(r.baseMinimumPlafond)]).toEqual([today[0], today[int(r.tranche)]])
  })

  it('cfeInstalmentRules: 50 % from 3 000 € (CGI art. 1679 quinquies)', () => {
    expect(textInForce(Cgi_1679_quinquies, '2010-01-01')).toBeNull()
    for (const y of [2011, 2019, 2026]) {
      const r = Cgi_1679_quinquies.acompteCfe({ ...year(y), cotisationAnneePrecedenteIn: money(0) })
      expect([percentOf(r.fractionAcompte), cents(r.seuil)]).toEqual([50, 3_000 * E])
    }
  })

  it('vehicleE85AllowanceRules: 40 % up to 250 g/km, 2 CV up to 12 CV from 2025 (CIBS art. L421-125)', () => {
    const rules = (day: string) => {
      const r = Cibs_l421_125.abattementE85({ ...on(day), superethanolE85In: true, emissionsIn: decimal(0), puissanceIn: integer(0) })
      return { allowanceProvided: r.abattementPrevu, emissionsAllowancePercent: percentOf(r.tauxAbattementEmissions), maxEmissions: decimalOf(r.emissionsMaximales), horsepowerAllowance: int(r.abattementPuissance), maxHorsepower: int(r.puissanceMaximale) }
    }
    expect(textInForce(Cibs_l421_125, '2021-12-31')).toBeNull()
    expect(rules('2024-12-31')).toMatchObject({ allowanceProvided: false, emissionsAllowancePercent: 0, horsepowerAllowance: 0 })
    const expected = { allowanceProvided: true, emissionsAllowancePercent: 40, maxEmissions: 250, horsepowerAllowance: 2, maxHorsepower: 12 }
    expect(rules('2025-01-01')).toEqual(expected)
    expect(rules(TODAY)).toEqual(expected)
  })
})

describe('payroll and managers figures', () => {
  const rates = (y: number, territory = Cgi_231.Territoire.Metropole(UNIT)) => Cgi_231.taxeIndividuelle({ millesimeIn: integer(y), territoireIn: territory, remunerationAnnuelleIn: money(0) })

  it('payrollTaxRates: 4,25 %, 8,50 %, 13,60 % and the limits of the year (CGI art. 231, 1 and 2 bis)', () => {
    expect(rates(2018).seuilsConnus).toBe(false)
    expect(Cgi_231.seuils({ millesimeIn: integer(2018) }).seuilsConnus).toBe(false)
    for (const y of [2019, 2026]) {
      const r = rates(y)
      expect(r.seuilsConnus).toBe(true)
      expect(Cgi_231.seuils({ millesimeIn: integer(y) }).seuilsConnus).toBe(true)
      expect([percentOf(r.tauxNormal), r.tauxMajoresApplicables, percentOf(r.tauxPremierMajore), percentOf(r.tauxSecondMajore)]).toEqual([4.25, true, 8.5, 13.6])
    }
    expect(percentOf(rates(2026, Cgi_231.Territoire.GuyaneMayotte(UNIT)).tauxNormal)).toBe(2.55)
  })

  it('payrollTaxRates: no higher rates overseas (art. 231, 2 bis, second alinéa)', () => {
    for (const territory of [Cgi_231.Territoire.GuadeloupeMartiniqueReunion(UNIT), Cgi_231.Territoire.GuyaneMayotte(UNIT)]) {
      for (const y of [2019, 2026]) {
        const r = rates(y, territory)
        expect([r.tauxMajoresApplicables, percentOf(r.tauxPremierMajore), percentOf(r.tauxSecondMajore)]).toEqual([false, 0, 0])
      }
    }
    expect(percentOf(rates(2026, Cgi_231.Territoire.GuadeloupeMartiniqueReunion(UNIT)).tauxNormal)).toBe(2.95)
  })

  it('payrollTaxLiabilityShare: 90 % deductible, liable above 10 % (CGI art. 231, 1)', () => {
    const liability = (day: string, nonDeductible: number) => Cgi_231.assujettissement({ ...on(day), recettesTotalesIn: money(100), recettesSansDroitADeductionIn: money(nonDeductible), dansLimitesFranchiseIn: false })
    expect(textInForce(Cgi_231, '2018-12-31')).toBeNull()
    for (const day of ['2019-01-01', TODAY]) {
      expect(percentOf(liability(day, 0).partAssujettieMinimale)).toBe(90)
      // Liable when more than 10 % of the receipts open no right to deduct.
      expect(liability(day, 10).redevable).toBe(false)
      expect(liability(day, 11).redevable).toBe(true)
    }
  })

  it('payrollTaxReliefRules: 1 200 €, 2 040 €, three quarters (CGI art. 1679)', () => {
    expect(textInForce(Cgi_1679, '2013-12-31')).toBeNull()
    for (const day of ['2014-01-01', TODAY]) {
      const r = Cgi_1679.liquidation({ ...on(day), montantAnnuelIn: money(0) })
      expect([cents(r.seuilFranchise), cents(r.seuilDecote), percentOf(r.fractionDecote)]).toEqual([1_200 * E, 2_040 * E, 75])
    }
  })

  it('payrollTaxVatGroupShare: 90 % from 2025-02-16 (CGI art. 231 A)', () => {
    const member = (day: string) => Cgi_231_a.exonerationMembre({ ...on(day), redevableHorsAssujettiUniqueIn: false, chiffreAffairesOuvrantDroitADeductionIn: money(100), chiffreAffairesImposableIn: money(100) })
    expect(textInForce(Cgi_231_a, '2025-02-15')).toBeNull()
    for (const day of ['2025-02-16', TODAY]) expect(percentOf(member(day).partMinimale)).toBe(90)
  })

  it('selfEmployedDividendThreshold: 10 % from 2023-12-28 (CSS L136-3, II, 2°)', () => {
    for (const day of ['2023-12-28', TODAY]) {
      expect(textInForce(Securite_sociale_l136_3, day)).not.toBeNull()
      const r = Securite_sociale_l136_3.partDividendesAssujettie({ ...on(day), dividendesIn: money(0), capitalEtPrimesIn: money(0), comptesCourantsIn: money(0) })
      expect(percentOf(r.fractionSeuil)).toBe(10)
    }
  })

  it('flatRateExpenseDeductionRules: 10 % (CGI art. 83, 3°)', () => {
    const rules = (day: string) => Cgi_83.deductionForfaitaire({ ...on(day), revenuBrutIn: money(0) })
    expect(textInForce(Cgi_83, '2018-12-30')).toBeNull()
    expect(percentOf(rules('2018-12-31').taux)).toBe(10)
    const today = rules(TODAY)
    expect([percentOf(today.taux), cents(today.plafond), cents(today.plancher)]).toEqual([10, 14_555 * E, 509 * E])
  })

  it('dividendAbatementRate: 40 % (CGI art. 158, 3, 2°)', () => {
    expect(textInForce(Cgi_158, '2018-12-30')).toBeNull()
    for (const day of ['2018-12-31', TODAY]) expect(percentOf(Cgi_158.abattementDividendes({ ...on(day), dividendesIn: money(0) }).tauxAbattement)).toBe(40)
  })

  it('highIncomeContributionScale: 3 % and 4 % (CGI art. 223 sexies, I, 1)', () => {
    expect(textInForce(Cgi_223_sexies, '2017-12-31')).toBeNull()
    for (const day of ['2018-01-01', TODAY]) {
      const r = Cgi_223_sexies.contributionHautsRevenus({ ...on(day), revenuFiscalDeReferenceIn: money(0), impositionCommuneIn: false, revenuAnneePrecedenteIn: money(0), revenuPenultiemeAnneeIn: money(0), passibleDeuxAnneesPrecedentesIn: false })
      expect([r.premierSeuilPersonneSeule, r.secondSeuilPersonneSeule, r.premierSeuilImpositionCommune, r.secondSeuilImpositionCommune].map(cents)).toEqual([250_000 * E, 500_000 * E, 500_000 * E, 1_000_000 * E])
      expect([percentOf(r.premierTaux), percentOf(r.secondTaux)]).toEqual([3, 4])
    }
  })

  it('highIncomeDifferentialRules: from the income of 2025 (CGI art. 224)', () => {
    const rules = (incomeYear: number) => {
      const r = Cgi_224.contributionDifferentielle({
        ...on(`${incomeYear}-12-31`), revenuFiscalDeReferenceIn: money(100), elementsExclusIn: money(0), impositionCommuneIn: false, personnesAChargeIn: integer(0),
        impotSurLeRevenuIn: money(0), avantagesReintegresIn: money(0), impositionsRetrancheesIn: money(0), prelevementsLiberatoiresIn: money(0),
      })
      return [
        cents(r.seuilPersonneSeule), cents(r.seuilImpositionCommune), percentOf(r.taux),
        cents(r.seuilDecotePersonneSeule), cents(r.seuilDecoteImpositionCommune), percentOf(r.tauxDecote),
        cents(r.majorationParPersonneACharge), cents(r.majorationImpositionCommune),
      ]
    }
    expect(textInForce(Cgi_224, '2024-12-31')).toBeNull()
    const expected = [250_000 * E, 500_000 * E, 20, 330_000 * E, 660_000 * E, 82.5, 1_500 * E, 12_500 * E]
    expect(textInForce(Cgi_224, '2025-12-31')?.version).toBe('Cgi224_2025_02_16')
    expect(rules(2025)).toEqual(expected)
    expect(textInForce(Cgi_224, '2026-12-31')?.version).toBe('Cgi224_2026_02_21')
    expect(rules(2026)).toEqual(expected)
  })

  it('mileageScale: the table the allowance reads (CGI ann. IV art. 6 B; the scale of a year is in force on 31 December of the next)', () => {
    const scale = (incomeYear: number) => Cgian4_6_b.fraisKilometriques({ ...on(`${incomeYear + 1}-12-31`), categorieIn: Cgian4_6_b.Categorie.Automobile(UNIT), puissanceIn: integer(3), distanceIn: decimal(0), electriqueIn: false })
    expect(textInForce(Cgian4_6_b, '2012-12-31')).toBeNull()
    expect(percentOf(scale(2021).tauxMajorationElectrique)).toBe(20)
    const r = scale(2025)
    const b = r.bareme
    expect([r.premierSeuilAutomobile, r.secondSeuilAutomobile, r.premierSeuilMotocyclette, r.secondSeuilMotocyclette, b.seuilCyclo1, b.seuilCyclo2].map(decimalOf)).toEqual([5000, 20000, 3000, 6000, 3000, 6000])
    expect([decimalOf(b.auto3.premier), decimalOf(b.auto3.second), cents(b.auto3.fixe), decimalOf(b.auto3.troisieme)]).toEqual([0.529, 0.316, 1_065 * E, 0.37])
    // 5 CV, 10 000 km: the second band of the 5 CV row.
    const a = Cgian4_6_b.fraisKilometriques({ ...on('2026-12-31'), categorieIn: Cgian4_6_b.Categorie.Automobile(UNIT), puissanceIn: integer(5), distanceIn: decimal(10_000), electriqueIn: false })
    expect(int(a.tranche)).toBe(2)
    expect(decimalOf(a.ligne.second)).toBe(decimalOf(b.auto5.second))
    expect(cents(a.ligne.fixe)).toBe(cents(b.auto5.fixe))
  })
})

describe('company law figures', () => {
  it('legalReserveRates: a twentieth until a tenth (C. com. L232-10)', () => {
    expect(textInForce(Ccom_l232_10, '2000-09-20')).toBeNull()
    for (const day of ['2000-09-21', '2025-10-01', TODAY]) {
      const r = Ccom_l232_10.reserveLegale({ ...on(day), societeSoumiseIn: true, beneficeIn: money(0), pertesAnterieuresIn: money(0), reserveLegaleIn: money(0), capitalSocialIn: money(0) })
      expect([percentOf(r.fractionDuBenefice), percentOf(r.fractionDuCapital)]).toEqual([5, 10])
    }
  })

  it('subsidiaryThreshold: more than half (C. com. L233-1)', () => {
    expect(textInForce(Ccom_l233_1, '2015-12-31')).toBeNull()
    for (const day of ['2016-01-01', TODAY]) expect(percentOf(Ccom_l233_1.filiale({ ...on(day), fractionDuCapitalIn: decimal(0) }).seuil)).toBe(50)
  })

  it('sarlStatutesAmendmentRules: quarter, fifth, two thirds, three quarters (C. com. L223-30)', () => {
    expect(textInForce(Ccom_l223_30, '2014-12-21')).toBeNull()
    for (const day of ['2014-12-22', '2019-07-21', TODAY]) {
      const r = Ccom_l223_30.modificationStatuts({
        ...on(day), decisionIn: Ccom_l223_30.Decision.AutreModification(UNIT), dateConstitutionIn: date(day), optionPourLeRegimeDe2005In: false,
        partsTotalesIn: integer(100), partsPresentesIn: integer(100), voixPourIn: integer(100), deuxiemeConvocationIn: false,
      })
      expect([percentOf(r.quorumPremiereConvocation), percentOf(r.quorumDeuxiemeConvocation), percentOf(r.majoriteRegimeAnterieur)]).toEqual([25, 20, 75])
      expect(percentOf(r.majoriteRegimeDe2005)).toBeCloseTo(66.6667, 3)
    }
  })
})

describe('form figures', () => {
  it('listing threshold of the 2033-F and 2059-F: 10 %', () => {
    for (const F of [F2033_2025_2033_f, F2033_2026_2033_f]) {
      expect(percentOf(F.compositionDuCapital({ ligne901In: integer(0), ligne902In: integer(0), ligne903In: integer(0), ligne904In: integer(0), detentionsIn: [] }).seuilDetention)).toBe(10)
    }
    for (const F of [F2050_2025_2059_f, F2050_2026_2059_f]) {
      expect(percentOf(F.compositionDuCapital({ ligneP1In: integer(0), ligneP3In: integer(0), ligneP2In: integer(0), ligneP4In: integer(0), detentionsIn: [] }).seuilDetention)).toBe(10)
    }
  })

  it('isInstalment2571Rates: the rates of the notice of the 2571-SD', () => {
    for (const F of [Acompte2571_2025_releve, Acompte2571_2026_releve]) {
      const r = F.releveDAcompte({
        beneficeTauxNormalIn: money(0), beneficeTauxReduitIn: money(0), resultatBrevetsIn: money(0), regularisationPremierAcompteIn: money(0), imputationsIn: [],
        recettesRevenusLocatifsIn: money(0), impotDeReferenceContributionSocialeIn: money(0), regularisationContributionSocialeIn: money(0),
        contributionExceptionnelleEstimeeIn: money(0), assietteTransportMaritimeIn: money(0), plusValueSiicIn: money(0),
      })
      expect([r.tauxA01, r.tauxA02, r.tauxA03, r.tauxB01].map(percentOf)).toEqual([6.25, 3.75, 2.5, 2.5])
      expect(cents(r.dispenseB01)).toBe(100 * E)
      expect([r.tauxB03, r.tauxB08, r.tauxB10].map(percentOf)).toEqual([0.825, 98, 12])
    }
  })

  it('cvaeInstalment1329AcRates: additional tax, complementary contribution in 2025, 750 €', () => {
    const common = {
      chiffreDAffairesA1In: money(0), periodeDifferenteDeDouzeMoisIn: false, chiffreDAffairesReelA2In: money(0), membreDUnGroupeIn: false, chiffreDAffairesGroupeA3In: money(0),
      valeurAjouteeIn: money(0), caseD0In: false, exonerationsIn: money(0), reductionSupplementaireIn: money(0), augmentationIn: money(0), diminutionIn: money(0), caseM0In: false,
    }
    const y2025 = Cvae1329ac_2025_releve.releveDAcompte({ ...common, acompteDeSeptembreIn: false })
    expect([percentOf(y2025.tauxTaxeAdditionnelle), percentOf(y2025.tauxContributionComplementaire), cents(y2025.seuilDispense)]).toEqual([13.84, 47.4, 750 * E])
    const y2026 = Cvae1329ac_2026_releve.releveDAcompte(common)
    expect([percentOf(y2026.tauxTaxeAdditionnelle), cents(y2026.seuilDispense)]).toEqual([9.23, 750 * E])
    expect(y2026).not.toHaveProperty('tauxContributionComplementaire')
  })
})

