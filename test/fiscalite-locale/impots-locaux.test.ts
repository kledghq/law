import { describe, expect, it } from 'vitest'
import * as Cgi_1447 from '../../src/modules/Cgi_1447.js'
import * as Cgi_1467 from '../../src/modules/Cgi_1467.js'
import * as Cgi_1477 from '../../src/modules/Cgi_1477.js'
import * as Cgi_1478 from '../../src/modules/Cgi_1478.js'
import * as Cgi_1586_octies from '../../src/modules/Cgi_1586_octies.js'
import * as Cgi_1586_quater from '../../src/modules/Cgi_1586_quater.js'
import * as Cgi_1586_quinquies from '../../src/modules/Cgi_1586_quinquies.js'
import * as Cgi_1586_septies from '../../src/modules/Cgi_1586_septies.js'
import * as Cgi_1586_sexies from '../../src/modules/Cgi_1586_sexies.js'
import * as Cgi_1586_ter from '../../src/modules/Cgi_1586_ter.js'
import * as Cgi_1600 from '../../src/modules/Cgi_1600.js'
import * as Cgi_1647_b_sexies from '../../src/modules/Cgi_1647_b_sexies.js'
import * as Cgi_1647_d from '../../src/modules/Cgi_1647_d.js'
import * as Cgi_1679_quinquies from '../../src/modules/Cgi_1679_quinquies.js'
import * as Cgi_1679_septies from '../../src/modules/Cgi_1679_septies.js'
import * as Cgi_1724 from '../../src/modules/Cgi_1724.js'
import * as Cibs_l171_3 from '../../src/modules/Cibs_l171_3.js'
import * as Cibs_l421_107 from '../../src/modules/Cibs_l421_107.js'
import * as Cibs_l421_120 from '../../src/modules/Cibs_l421_120.js'
import * as Cibs_l421_121 from '../../src/modules/Cibs_l421_121.js'
import * as Cibs_l421_122 from '../../src/modules/Cibs_l421_122.js'
import * as Cibs_l421_125 from '../../src/modules/Cibs_l421_125.js'
import * as Cibs_l421_135 from '../../src/modules/Cibs_l421_135.js'
import { CatalaError, UNIT, cents, date, decimal, decimalOf, int, integer, isoDate, money, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const jan1 = (year: number) => date(`${year}-01-01`)

// CVAE rules are read on 1 January of the year of imposition.
const liability = (year: number, turnoverCents: number) => Cgi_1586_ter.assujettissement({ dateAppreciationIn: jan1(year), chiffreAffairesIn: money(turnoverCents) })
const rate = (year: number, turnoverCents: number) => Cgi_1586_quater.tauxCvae({ dateAppreciationIn: jan1(year), chiffreAffairesIn: money(turnoverCents) })
const cotisation = (year: number, turnoverCents: number, valueAddedCents: number) =>
  Cgi_1586_quater.cotisationCvae({ dateAppreciationIn: jan1(year), chiffreAffairesIn: money(turnoverCents), valeurAjouteeIn: money(valueAddedCents) })
const due = (year: number, turnoverCents: number, cvaeCents: number) =>
  Cgi_1586_septies.cotisationDue({ dateAppreciationIn: jan1(year), chiffreAffairesIn: money(turnoverCents), cotisationIn: money(cvaeCents), valeurAjouteeIntegralementExonereeIn: false })
const chamberTax = (year: number, cvaeCents: number) => Cgi_1600.taxeAdditionnelleCvae({ dateAppreciationIn: jan1(year), cotisationIn: money(cvaeCents) })

describe('CVAE liability (CGI art. 1586 ter)', () => {
  it('starts above 152 500 euros of turnover', () => {
    const at = liability(2026, eur(152_500))
    expect(cents(at.seuil)).toBe(eur(152_500))
    expect(at.soumise).toBe(false)
    expect(at.tauxFixeParLArticle).toBe(false)
    expect(decimalOf(at.taux)).toBe(0)
    expect(textInForce(Cgi_1586_ter, '2026-01-01')?.text?.source).toBe('LEGIARTI000048847020')
    expect(liability(2026, eur(152_500) + 1).soumise).toBe(true)
  })

  it('gives the rate of the value added the article set until 2022', () => {
    const r2020 = liability(2020, eur(1_000_000))
    expect(r2020.tauxFixeParLArticle).toBe(true)
    expect(decimalOf(r2020.taux)).toBe(1.5)
    const r2022 = liability(2022, eur(1_000_000))
    expect(r2022.tauxFixeParLArticle).toBe(true)
    expect(decimalOf(r2022.taux)).toBe(0.75)
  })

  it('has the version of 2027 and no rule from 2030', () => {
    expect(textInForce(Cgi_1586_ter, '2027-01-01')?.text?.source).toBe('LEGIARTI000053188762')
    expect(textInForce(Cgi_1586_ter, '2030-01-01')).toBeNull()
  })
})

describe('CVAE rate and amount (CGI art. 1586 quater)', () => {
  it('gives the highest rate of each year above 50 M euros', () => {
    const top = (year: number) => decimalOf(rate(year, eur(60_000_000)).taux)
    expect([2019, 2022, 2024, 2025, 2026, 2027, 2028, 2029].map(top)).toEqual([1.5, 0.75, 0.28, 0.19, 0.28, 0.28, 0.19, 0.09])
  })

  it('rounds the progressive rate to the hundredth', () => {
    // 0,094 x (2 700 000 - 500 000) / 2 500 000 = 0,0827
    const r = rate(2026, eur(2_700_000))
    expect(decimalOf(r.taux)).toBe(0.08)
    expect(cents(r.degrevement)).toBe(0)
    expect(textInForce(Cgi_1586_quater, '2026-01-01')?.version).toBe('Cgi1586quater2026_01_01')
    expect(textInForce(Cgi_1586_quater, '2026-01-01')?.text?.source).toBe('LEGIARTI000048860944')
    // 0,063 x 0,88 = 0,0554
    expect(decimalOf(rate(2025, eur(2_700_000)).taux)).toBe(0.06)
    expect(decimalOf(rate(2026, eur(499_999)).taux)).toBe(0)
    expect(cents(rate(2026, eur(499_999)).seuilTauxNul)).toBe(50_000_000)
    expect(cents(rate(2024, eur(60_000_000)).seuilTauxNul)).toBe(50_000_000)
  })

  it('gives the degrevement of each year under 2 M euros of turnover', () => {
    const relief = (year: number) => cents(rate(year, eur(1_000_000)).degrevement)
    expect([2019, 2022, 2023, 2024, 2025, 2026, 2028, 2029].map(relief)).toEqual([eur(1000), eur(500), eur(250), eur(188), eur(125), eur(188), eur(125), eur(63)])
    expect(cents(rate(2026, eur(2_000_000)).degrevement)).toBe(0)
  })

  it('computes the CVAE of a value added above 2^31 cents', () => {
    const r = cotisation(2026, eur(60_000_000), eur(100_000_000))
    expect(decimalOf(r.taux)).toBe(0.28)
    expect(cents(r.cotisationAvantDegrevement)).toBe(eur(280_000))
    expect(cents(r.degrevement)).toBe(0)
    expect(cents(r.cotisation)).toBe(eur(280_000))
  })

  it('takes the degrevement off, not below 0', () => {
    // 0,094 x 500 000 / 2 500 000 = 0,0188, so 0,02 % of 800 000 euros = 160 euros, under the 188 euros of degrevement
    const r = cotisation(2026, eur(1_000_000), eur(800_000))
    expect(decimalOf(r.taux)).toBe(0.02)
    expect(cents(r.cotisationAvantDegrevement)).toBe(eur(160))
    expect(cents(r.cotisation)).toBe(0)
  })
})

describe('CVAE turnover of a full year (CGI art. 1586 quinquies)', () => {
  const fullYear = (turnoverCents: number, months: number) =>
    Cgi_1586_quinquies.chiffreAffairesAnneePleine({ dateAppreciationIn: jan1(2026), chiffreAffairesIn: money(turnoverCents), dureeMoisIn: integer(months) })
  it('brings a short period to twelve months', () => {
    const short = fullYear(eur(600_000), 6)
    expect(short.corrige).toBe(true)
    expect(cents(short.chiffreAffairesAnneePleine)).toBe(eur(1_200_000))
    const year = fullYear(eur(600_000), 12)
    expect(year.corrige).toBe(false)
    expect(cents(year.chiffreAffairesAnneePleine)).toBe(eur(600_000))
  })

  it('has no rule from 2030', () => {
    expect(textInForce(Cgi_1586_quinquies, '2030-01-01')).toBeNull()
  })
})

describe('CVAE cap of the value added (CGI art. 1586 sexies, I, 7)', () => {
  const cap = (turnoverCents: number, valueAddedCents: number) =>
    Cgi_1586_sexies.plafondValeurAjoutee({ dateAppreciationIn: jan1(2026), chiffreAffairesIn: money(turnoverCents), valeurAjouteeIn: money(valueAddedCents) })
  it('caps at 80 % up to 7,6 M euros of turnover, 85 % above', () => {
    const r = cap(eur(1_000_000), eur(900_000))
    expect(decimalOf(r.pourcentage) * 100).toBe(80)
    expect(cents(r.plafond)).toBe(eur(800_000))
    expect(r.plafonnee).toBe(true)
    expect(cents(r.valeurAjouteeRetenue)).toBe(eur(800_000))
    expect(textInForce(Cgi_1586_sexies, '2026-01-01')?.text?.source).toBe('LEGIARTI000043048297')
    expect(decimalOf(cap(eur(7_600_000), 0).pourcentage) * 100).toBe(80)
    expect(decimalOf(cap(eur(7_600_000) + 1, 0).pourcentage) * 100).toBe(85)
  })
})

describe('CVAE dates (CGI art. 1586 octies, 1679 septies)', () => {
  it('puts the declaration on the second working day after 1 May of the next year', () => {
    expect(isoDate(Cgi_1586_octies.declarationValeurAjoutee({ dateAppreciationIn: jan1(2025) }).dateLimite)).toBe('2026-05-05')
    expect(textInForce(Cgi_1586_octies, '2025-01-01')?.text?.source).toBe('LEGIARTI000042909509')
    expect(isoDate(Cgi_1586_octies.declarationValeurAjoutee({ dateAppreciationIn: jan1(2029) }).dateLimite)).toBe('2030-05-03')
    expect(textInForce(Cgi_1586_octies, '2030-01-01')).toBeNull()
  })

  it('gives 60 days after a transfer or a cessation', () => {
    expect(isoDate(Cgi_1586_octies.delaiEvenement({ dateAppreciationIn: date('2026-01-10') }).dateLimite)).toBe('2026-03-11')
  })

  it('asks for two instalments above 1 500 euros of CVAE the year before (3 000 euros until 2020)', () => {
    const instalments = (year: number, previousCents: number, referenceCents: number) =>
      Cgi_1679_septies.acomptesCvae({ dateAppreciationIn: jan1(year), cotisationAnneePrecedenteIn: money(previousCents), cotisationDeReferenceIn: money(referenceCents) })
    const at = instalments(2026, eur(1500), eur(4000))
    expect(cents(at.seuil)).toBe(eur(1500))
    expect(at.acomptesDus).toBe(false)
    const r = instalments(2026, eur(1500) + 1, eur(4000))
    expect(r.acomptesDus).toBe(true)
    expect(cents(r.montantAcompte)).toBe(eur(2000))
    expect(isoDate(r.datePremierAcompte)).toBe('2026-06-15')
    expect(isoDate(r.dateSecondAcompte)).toBe('2026-09-15')
    expect(isoDate(r.dateLiquidation)).toBe('2027-05-04')
    expect(textInForce(Cgi_1679_septies, '2026-01-01')?.text?.source).toBe('LEGIARTI000042908204')
    const r2020 = instalments(2020, eur(3000), eur(4000))
    expect(cents(r2020.seuil)).toBe(eur(3000))
    expect(r2020.acomptesDus).toBe(false)
    expect(textInForce(Cgi_1679_septies, '2030-01-01')).toBeNull()
  })
})

describe('plafonnement of the CET (CGI art. 1647 B sexies)', () => {
  const cap = (year: number, valueAddedCents: number, cfeCents: number, minimumCfeCents: number) =>
    Cgi_1647_b_sexies.plafonnement({
      dateAppreciationIn: jan1(year), valeurAjouteeIn: money(valueAddedCents), cotisationFonciereIn: money(cfeCents), cotisationValeurAjouteeIn: money(0), cotisationMinimumIn: money(minimumCfeCents),
    })
  it('gives the rate of each year', () => {
    // The rate is a percent (1.531 is 1,531 %), read exactly.
    const r = (year: number) => {
      const t = cap(year, eur(1_000_000), 0, 0).taux
      return Number(t.num) / Number(t.den)
    }
    expect([2020, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map(r)).toEqual([3, 2, 1.625, 1.531, 1.438, 1.531, 1.531, 1.438, 1.344, 1.25])
  })

  it('takes the excess off the CFE', () => {
    const r = cap(2026, eur(1_000_000), eur(20_000), eur(500))
    expect(cents(r.plafond)).toBe(eur(15_310))
    expect(cents(r.degrevement)).toBe(eur(4690))
    expect(cents(r.contributionPlafonnee)).toBe(eur(20_000))
    expect(textInForce(Cgi_1647_b_sexies, '2026-01-01')?.text?.source).toBe('LEGIARTI000048860555')
    expect(cents(cap(2026, eur(1_000_000), eur(10_000), eur(500)).degrevement)).toBe(0)
  })

  it('takes 80 % of receipts less purchases for a micro regime', () => {
    const r = Cgi_1647_b_sexies.valeurAjouteeMicro({ dateAppreciationIn: jan1(2026), recettesIn: money(eur(100_000)), achatsIn: money(eur(20_000)) })
    expect(cents(r.valeurAjoutee)).toBe(eur(64_000))
  })
})

describe('CFE (CGI art. 1447, 1467, 1477, 1478, 1647 D, 1679 quinquies)', () => {
  it('leaves bare rentals under 100 000 euros of receipts, and housing, out (art. 1447, I)', () => {
    const bare = (year: number, residential: boolean, receiptsCents: number, months: number) =>
      Cgi_1447.locationImmeublesNus({ dateAppreciationIn: jan1(year), usageHabitationIn: residential, recettesIn: money(receiptsCents), dureeMoisIn: integer(months) })
    const r = bare(2026, false, eur(100_000), 12)
    expect(cents(r.seuil)).toBe(eur(100_000))
    expect(r.cotisationDue).toBe(true)
    expect(textInForce(Cgi_1447, '2026-01-01')?.text?.source).toBe('LEGIARTI000023380872')
    expect(textInForce(Cgi_1447, '2027-01-01')?.text?.source).toBe('LEGIARTI000053544997')
    expect(bare(2026, false, eur(100_000) - 1, 12).cotisationDue).toBe(false)
    const half = bare(2026, false, eur(60_000), 6)
    expect(cents(half.recettesSurDouzeMois)).toBe(eur(120_000))
    expect(half.cotisationDue).toBe(true)
    expect(bare(2026, true, eur(500_000), 12).cotisationDue).toBe(false)
  })

  it('takes 30 % off industrial rental values (art. 1467)', () => {
    const r = Cgi_1467.baseImposition({ dateAppreciationIn: jan1(2026), valeurLocativeIndustrielleIn: money(eur(10_000)), valeurLocativeAutreIn: money(eur(2000)) })
    expect(cents(r.valeurLocativeIndustrielleRetenue)).toBe(eur(7000))
    expect(cents(r.base)).toBe(eur(9000))
    expect(textInForce(Cgi_1467, '2026-01-01')?.text?.source).toBe('LEGIARTI000048835773')
  })

  it('dates the declarations (art. 1477)', () => {
    const r = Cgi_1477.declarationsCfe({ dateAppreciationIn: jan1(2026) })
    expect(isoDate(r.dateLimiteDeclaration)).toBe('2026-05-05')
    expect(isoDate(r.dateLimiteDeclarationProvisoire)).toBe('2026-12-31')
    expect(textInForce(Cgi_1477, '2026-01-01')?.text?.source).toBe('LEGIARTI000030752139')
  })

  it('owes nothing the year of creation and half the base the next (art. 1478, II)', () => {
    const situation = (year: number, creationYear: number) => Cgi_1478.situationAnnee({ dateAppreciationIn: jan1(year), anneeCreationIn: integer(creationYear) })
    const creation = situation(2026, 2026)
    expect(creation.situation.tag).toBe('AnneeDeCreation')
    expect(creation.cotisationDue).toBe(false)
    expect(decimalOf(creation.partDeLaBase)).toBe(0)
    const first = situation(2027, 2026)
    expect(first.situation.tag).toBe('PremiereAnneeImposition')
    expect(first.cotisationDue).toBe(true)
    expect(decimalOf(first.partDeLaBase)).toBe(0.5)
    expect(first.baseAu31DecembreDeLaCreation).toBe(true)
    expect(textInForce(Cgi_1478, '2027-01-01')?.text?.source).toBe('LEGIARTI000053544711')
    const normal = situation(2029, 2026)
    expect(normal.situation.tag).toBe('AnneeNormale')
    expect(decimalOf(normal.partDeLaBase)).toBe(1)
    expect(normal.baseAu31DecembreDeLaCreation).toBe(false)
    expect(situation(2025, 2026).situation.tag).toBe('AvantCreation')
  })

  it('gives the band of the minimum base and the exemption up to 5 000 euros (art. 1647 D)', () => {
    const minimum = (day: string, turnoverCents: number, months: number) =>
      Cgi_1647_d.baseMinimum({ dateAppreciationIn: date(day), chiffreAffairesIn: money(turnoverCents), dureeMoisIn: integer(months) })
    const r = minimum('2026-12-12', eur(5000), 12)
    expect(int(r.tranche)).toBe(1)
    expect(cents(r.baseMinimumPlancher)).toBe(eur(250))
    expect(cents(r.baseMinimumPlafond)).toBe(eur(597))
    expect(r.exonerationPrevue).toBe(true)
    expect(r.exonere).toBe(true)
    expect(textInForce(Cgi_1647_d, '2026-12-12')?.text?.source).toBe('LEGIARTI000054373077')
    expect(minimum('2026-12-12', eur(5000) + 1, 12).exonere).toBe(false)
    const half = minimum('2026-12-12', eur(30_000), 6)
    expect(cents(half.chiffreAffairesSurDouzeMois)).toBe(eur(60_000))
    expect(int(half.tranche)).toBe(3)
    expect(cents(half.baseMinimumPlafond)).toBe(eur(2509))
    const top = minimum('2026-12-12', eur(600_000), 12)
    expect(int(top.tranche)).toBe(6)
    expect(cents(top.baseMinimumPlafond)).toBe(eur(7769))
    const r2018 = minimum('2018-12-31', eur(1000), 12)
    expect(r2018.exonerationPrevue).toBe(false)
    expect(r2018.exonere).toBe(false)
    expect(textInForce(Cgi_1647_d, '2013-12-31')).toBeNull()
  })

  it('asks for an instalment of half the CFE of the year before from 3 000 euros (art. 1679 quinquies)', () => {
    const instalment = (previousCents: number) => Cgi_1679_quinquies.acompteCfe({ dateAppreciationIn: jan1(2026), cotisationAnneePrecedenteIn: money(previousCents) })
    const r = instalment(eur(3000))
    expect(cents(r.seuil)).toBe(eur(3000))
    expect(r.acompteDu).toBe(true)
    expect(cents(r.acompte)).toBe(eur(1500))
    expect(isoDate(r.dateExigibiliteAcompte)).toBe('2026-05-31')
    expect(r.dateLimiteConnue).toBe(true)
    expect(isoDate(r.dateLimiteAcompte)).toBe('2026-06-15')
    expect(isoDate(r.dateExigibiliteSolde)).toBe('2026-12-01')
    expect(textInForce(Cgi_1679_quinquies, '2026-01-01')?.text?.source).toBe('LEGIARTI000033812199')
    const below = instalment(eur(3000) - 1)
    expect(below.acompteDu).toBe(false)
    expect(cents(below.acompte)).toBe(0)
    // Half of 3 001 euros is 1 500,50 euros, rounded to 1 501 euros.
    expect(cents(instalment(eur(3001)).acompte)).toBe(eur(1501))
  })
})

describe('vehicle taxes (CIBS art. L421-107, L421-120 to L421-122, L421-125, L421-135)', () => {
  it('sums the fractions of the WLTP scale since 2024, and reads the table before', () => {
    const wltp = (day: string, emissions: number) => Cibs_l421_120.tarifWltp({ dateAppreciationIn: date(day), emissionsIn: decimal(emissions) })
    const r = wltp('2026-12-12', 100)
    expect(r.baremeMarginal).toBe(true)
    expect(cents(r.tarif)).toBe(eur(213))
    expect(textInForce(Cibs_l421_120, '2026-12-12')?.version).toBe('Cibsl421120_2026_01_01')
    expect(textInForce(Cibs_l421_120, '2026-12-12')?.text?.source).toBe('LEGIARTI000048886472')
    expect(cents(wltp('2024-01-01', 100).tarif)).toBe(eur(173))
    expect(cents(wltp('2025-01-01', 100).tarif)).toBe(eur(193))
    expect(cents(wltp('2027-01-01', 100).tarif)).toBe(eur(232))
    expect(cents(wltp('2025-01-01', 79.8).tarif)).toBe(eur(122.4))
    const before = wltp('2023-06-30', 100)
    expect(before.baremeMarginal).toBe(false)
    expect(cents(before.tarif)).toBe(eur(150))
    expect(textInForce(Cibs_l421_120, '2021-12-31')).toBeNull()
  })

  it('sums the fractions of the NEDC scale', () => {
    const nedc = (day: string, emissions: number) => Cibs_l421_121.tarifNedc({ dateAppreciationIn: date(day), emissionsIn: decimal(emissions) })
    expect(cents(nedc('2026-12-12', 100).tarif)).toBe(eur(324))
    expect(cents(nedc('2027-01-01', 100).tarif)).toBe(eur(403))
    const before = nedc('2023-06-30', 121)
    expect(before.baremeMarginal).toBe(false)
    expect(cents(before.tarif)).toBe(eur(786.5))
  })

  it('sums the fractions of the scale in administrative power', () => {
    const power = (day: string, cv: number) => Cibs_l421_122.tarifPuissance({ dateAppreciationIn: date(day), puissanceIn: integer(cv) })
    expect(cents(power('2026-12-12', 7).tarif)).toBe(eur(19_500))
    expect(textInForce(Cibs_l421_122, '2026-12-12')?.text?.source).toBe('LEGIARTI000048886543')
    expect(cents(power('2023-06-30', 5).tarif)).toBe(eur(1400))
  })

  it('takes 40 % off the emissions and 2 CV off the power for E85, since 2025', () => {
    const e85 = (day: string, emissions: number, cv: number) =>
      Cibs_l421_125.abattementE85({ dateAppreciationIn: date(day), superethanolE85In: true, emissionsIn: decimal(emissions), puissanceIn: integer(cv) })
    const r = e85('2026-01-01', 133, 7)
    expect(r.abattementPrevu).toBe(true)
    expect(decimalOf(r.emissionsRetenues)).toBe(79.8)
    expect(int(r.puissanceRetenue)).toBe(5)
    const above = e85('2026-01-01', 251, 13)
    expect(decimalOf(above.emissionsRetenues)).toBe(251)
    expect(int(above.puissanceRetenue)).toBe(13)
    const before = e85('2024-12-31', 133, 7)
    expect(before.abattementPrevu).toBe(false)
    expect(decimalOf(before.emissionsRetenues)).toBe(133)
    expect(int(before.puissanceRetenue)).toBe(7)
  })

  it('refuses negative CO2 emissions or power', () => {
    const d = date('2026-12-12')
    expect(() => Cibs_l421_120.tarifWltp({ dateAppreciationIn: d, emissionsIn: decimal(-1) })).toThrow(CatalaError)
    expect(() => Cibs_l421_121.tarifNedc({ dateAppreciationIn: d, emissionsIn: decimal(-1) })).toThrow(CatalaError)
    expect(() => Cibs_l421_122.tarifPuissance({ dateAppreciationIn: d, puissanceIn: integer(-1) })).toThrow(CatalaError)
    expect(() => Cibs_l421_125.abattementE85({ dateAppreciationIn: d, superethanolE85In: true, emissionsIn: decimal(-1), puissanceIn: integer(7) })).toThrow(CatalaError)
  })

  it('gives the tariff on pollutants, raised on 1 March 2026 and in 2027', () => {
    const C = Cibs_l421_135.CategoriePolluants
    const pollutants = (day: string, c: Cibs_l421_135.CategoriePolluants) => Cibs_l421_135.tarifPolluants({ dateAppreciationIn: date(day), categorieIn: c })
    expect(cents(pollutants('2026-02-28', C.Categorie1(UNIT)).tarif)).toBe(eur(100))
    const r = pollutants('2026-03-01', C.Categorie1(UNIT))
    expect(r.tarifPrevu).toBe(true)
    expect(cents(r.tarif)).toBe(eur(130))
    expect(textInForce(Cibs_l421_135, '2026-03-01')?.text?.source).toBe('LEGIARTI000053545036')
    expect(cents(pollutants('2026-12-12', C.PlusPolluants(UNIT)).tarif)).toBe(eur(650))
    expect(cents(pollutants('2027-01-01', C.PlusPolluants(UNIT)).tarif)).toBe(eur(800))
    expect(cents(pollutants('2027-01-01', C.CategorieE(UNIT)).tarif)).toBe(0)
    const before = pollutants('2023-06-30', C.PlusPolluants(UNIT))
    expect(before.tarifPrevu).toBe(false)
    expect(cents(before.tarif)).toBe(0)
  })

  it('takes the tariff in proportion of the days of use', () => {
    const amount = (day: string, days: number, tariffCents: number) =>
      Cibs_l421_107.montantTaxe({ dateAppreciationIn: date(day), joursAffectationIn: integer(days), tarifAnnuelIn: money(tariffCents) })
    const r = amount('2026-01-01', 100, eur(4258))
    expect(int(r.joursAnnee)).toBe(365)
    expect(cents(r.montant)).toBe(eur(1166.58))
    expect(textInForce(Cibs_l421_107, '2026-01-01')?.text?.source).toBe('LEGIARTI000044603019')
    const leap = amount('2024-07-01', 183, eur(173))
    expect(int(leap.joursAnnee)).toBe(366)
    expect(cents(leap.montant)).toBe(eur(86.5))
    expect(textInForce(Cibs_l421_107, '2021-12-31')).toBeNull()
  })
})

describe('CVAE due (CGI art. 1586 septies)', () => {
  it('raises the CVAE to the minimum of the year above 500 000 euros of turnover until 2023', () => {
    const dueCents = (year: number) => cents(due(year, eur(600_000), eur(40)).cotisationDue)
    expect([2014, 2020, 2021, 2022, 2023].map(dueCents)).toEqual([eur(250), eur(250), eur(125), eur(125), eur(63)])
    const at = due(2020, eur(500_000), eur(40))
    expect(cents(at.montantMinimum)).toBe(0)
    expect(at.minimumApplique).toBe(false)
    expect(cents(at.cotisationDue)).toBe(eur(40))
    expect(textInForce(Cgi_1586_septies, '2021-01-01')?.text?.source).toBe('LEGIARTI000042908052')
  })

  it('does not ask a CVAE of 63 euros or less from 2024, and has no rule before 2010 nor from 2030', () => {
    const at = due(2024, eur(600_000), eur(63))
    expect(at.franchise).toBe(true)
    expect(cents(at.cotisationDue)).toBe(0)
    const above = due(2026, eur(600_000), eur(63) + 1)
    expect(above.franchise).toBe(false)
    expect(cents(above.cotisationDue)).toBe(eur(63) + 1)
    expect(textInForce(Cgi_1586_septies, '2009-01-01')).toBeNull()
    expect(textInForce(Cgi_1586_septies, '2030-01-01')).toBeNull()
  })
})

describe('taxe additionnelle a la CVAE (CGI art. 1600, III)', () => {
  it('gives the rate of each year the text sets', () => {
    const r = (year: number) => decimalOf(chamberTax(year, eur(10_000)).taux)
    expect([2014, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029].map(r)).toEqual([5.59, 1.73, 3.46, 3.46, 6.92, 9.23, 13.84, 9.23, 9.23, 13.84, 27.68])
    expect(cents(chamberTax(2024, eur(1_234.56)).taxe)).toBe(eur(113.95))
  })

  it('cites the versions of 2027 and 2028 in force since the DILA replaced them', () => {
    expect(textInForce(Cgi_1600, '2027-01-01')?.text?.source).toBe('LEGIARTI000055235535')
    expect(textInForce(Cgi_1600, '2028-01-01')?.text?.source).toBe('LEGIARTI000055235690')
  })

  it('gives no rate from 2015 to 2019, and no tax before 2014 nor from 2030', () => {
    const r2017 = chamberTax(2017, eur(10_000))
    expect(r2017.taxeExiste).toBe(true)
    expect(r2017.tauxFixe).toBe(false)
    expect(textInForce(Cgi_1600, '2013-01-01')).toBeNull()
    expect(chamberTax(2030, eur(10_000)).taxeExiste).toBe(false)
  })
})

describe('CVAE with art. 1586 septies and 1600', () => {
  it('gives the CVAE due and the taxe additionnelle', () => {
    const cvae = cents(cotisation(2024, eur(60_000_000), eur(100_000_000)).cotisation)
    expect(cvae).toBe(eur(280_000))
    const d = due(2024, eur(60_000_000), cvae)
    expect(cents(d.cotisationDue)).toBe(eur(280_000))
    expect(cents(d.montantMinimum)).toBe(0)
    expect(d.franchise).toBe(false)
    const t = chamberTax(2024, cvae)
    expect(decimalOf(t.taux)).toBe(9.23)
    expect(cents(t.taxe)).toBe(eur(25_844))
  })

  it('applies the minimum before 2024', () => {
    // 2020: 0,02 % of 100 000 euros = 20 euros, under the 1 000 euros of degrevement; minimum 250 euros
    const cvae2020 = cents(cotisation(2020, eur(600_000), eur(100_000)).cotisation)
    expect(cvae2020).toBe(0)
    const d = due(2020, eur(600_000), cvae2020)
    expect(cents(d.cotisationDue)).toBe(eur(250))
    expect(cents(d.montantMinimum)).toBe(eur(250))
    const t = chamberTax(2020, cvae2020)
    expect(decimalOf(t.taux)).toBe(1.73)
    expect(cents(t.taxe)).toBe(0)
    const cvae2018 = cents(cotisation(2018, eur(60_000_000), eur(100_000_000)).cotisation)
    expect(cvae2018).toBe(eur(1_500_000))
    expect(chamberTax(2018, cvae2018).tauxFixe).toBe(false)
  })
})

describe('rounding to the euro (CGI art. 1724)', () => {
  const rounded = (day: string, amountCents: number) => cents(Cgi_1724.arrondiEuro({ dateAppreciationIn: date(day), montantIn: money(amountCents) }).montantArrondi)
  it('rounds to the nearest euro, 0,50 euro counted as 1', () => {
    expect(rounded('2026-12-13', 12_549)).toBe(12_500)
    expect(rounded('2026-12-13', 12_550)).toBe(12_600)
    expect(rounded('2026-12-13', 0)).toBe(0)
  })

  it('refuses a negative amount: a sum to be received', () => {
    expect(() => rounded('2026-12-13', -12_550)).toThrow(CatalaError)
  })

  it('holds no rule before 31 March 2002', () => {
    expect(textInForce(Cgi_1724, '2002-03-30')).toBeNull()
    expect(textInForce(Cgi_1724, '2002-03-31')?.version).toBe('Cgi1724_2002_03_31')
    expect(rounded('2002-03-31', 18_249)).toBe(18_200)
  })

  it('takes amounts above 2^31 cents', () => {
    expect(rounded('2026-12-13', 2_147_483_698)).toBe(2_147_483_700)
  })
})

describe('rounding of the CIBS taxes (CIBS art. L171-3)', () => {
  const rounded = (day: string, amountCents: number) => cents(Cibs_l171_3.arrondiMontantAcquitte({ dateAppreciationIn: date(day), montantIn: money(amountCents) }).montantArrondi)
  it('rounds each CIBS tax as art. 1724 says, from 2022', () => {
    expect(textInForce(Cibs_l171_3, '2021-12-31')).toBeNull()
    expect(rounded('2022-01-01', 18_350)).toBe(18_400)
    expect(rounded('2026-12-31', 12_515)).toBe(12_500)
    expect(rounded('2026-12-31', 2_147_483_649)).toBe(2_147_483_600)
  })
})
