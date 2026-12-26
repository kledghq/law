import { describe, expect, it } from 'vitest'
import * as Ccom_d123_200 from '../../src/modules/Ccom_d123_200.js'
import * as Ccom_l123_16 from '../../src/modules/Ccom_l123_16.js'
import * as Ccom_l123_16_1 from '../../src/modules/Ccom_l123_16_1.js'
import * as Pcg_214_13 from '../../src/modules/Pcg_214_13.js'
import * as Pcg_214_3 from '../../src/modules/Pcg_214_3.js'
import * as Pcg_214_4 from '../../src/modules/Pcg_214_4.js'
import * as Pcg_811_7 from '../../src/modules/Pcg_811_7.js'
import * as Pcg_811_8 from '../../src/modules/Pcg_811_8.js'
import * as Pcg_811_9 from '../../src/modules/Pcg_811_9.js'
import { absent, CatalaError, cents, date, int, integer, money, optional, present, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const eur = (n: number) => n * 100

/**
 * The figures of a fiscal year (C. com. D123-200): total assets, revenue,
 * average headcount (unknown counts as above every threshold, a prudent
 * reading), length in months.
 */
const year = (assets: number, revenue: number, employees: number | null, months = 12): Ccom_l123_16_1.Exercice => ({
  totalBilan: money(eur(assets)),
  chiffreAffaires: money(eur(revenue)),
  salaries: employees === null ? BigInt(Number.MAX_SAFE_INTEGER) : integer(employees),
  dureeMois: integer(months),
})
/** The size of the company for the fiscal year opened on `day` (C. com. L123-16, L123-16-1, D123-200). */
const size = (day: string, y: Ccom_l123_16_1.Exercice, previous: Ccom_l123_16_1.Exercice | null) =>
  Ccom_l123_16.tailleDeLEntreprise({ dateAppreciationIn: date(day), exerciceIn: y, exercicePrecedentIn: previous === null ? absent : present(previous) })
const seuils = (day: string) => Ccom_d123_200.seuils({ dateAppreciationIn: date(day) })
const threshold = (s: Ccom_d123_200.Seuil) => ({ totalAssetsCents: cents(s.totalBilan), revenueCents: cents(s.chiffreAffaires), employees: int(s.salaries) })
const versionOn = (day: string) => textInForce(Ccom_d123_200, day)?.version

describe('size of the company (C. com. L123-16, L123-16-1, D123-200)', () => {
  it('has no rule for fiscal years opened before 2014-02-20', () => {
    expect(textInForce(Ccom_d123_200, '2014-02-19')).toBeNull()
    expect(size('2014-02-19', year(1, 1, 1), null).applicable).toBe(false)
  })

  it('reads the 2014 thresholds, without medium companies, until 2019-05-30', () => {
    const r = size('2016-01-01', year(5_000_000, 10_000_000, 30), year(5_000_000, 10_000_000, 30))
    expect(versionOn('2016-01-01')).toBe('Ccom2014')
    const s = seuils('2016-01-01')
    expect(threshold(s.petite)).toEqual({ totalAssetsCents: eur(4_000_000), revenueCents: eur(8_000_000), employees: 50 })
    expect(optional(s.moyenne)).toBeNull()
    expect(r.categorie.tag).toBe('Grande')
    expect(textInForce(Ccom_l123_16, '2016-01-01')?.text?.source).toBe('LEGIARTI000028556283')
    expect(textInForce(Ccom_l123_16_1, '2016-01-01')?.text?.source).toBe('LEGIARTI000028556285')
    expect(textInForce(Ccom_d123_200, '2016-01-01')?.text?.source).toBe('LEGIARTI000028620622')
    expect(versionOn('2019-05-30')).toBe('Ccom2014')
  })

  it('reads the 2019 thresholds for fiscal years opened from 2019-05-31 to 2020-02-08', () => {
    const r = size('2019-06-01', year(5_000_000, 10_000_000, 30), year(5_000_000, 10_000_000, 30))
    expect(versionOn('2019-06-01')).toBe('Ccom2019')
    const s = seuils('2019-06-01')
    expect(cents(s.petite.totalBilan)).toBe(eur(6_000_000))
    const medium = optional(s.moyenne)
    expect(medium && threshold(medium)).toEqual({ totalAssetsCents: eur(20_000_000), revenueCents: eur(40_000_000), employees: 250 })
    expect(r.categorie.tag).toBe('Petite')
    expect(versionOn('2020-02-08')).toBe('Ccom2019')
    expect(versionOn('2020-02-09')).toBe('Ccom2020')
  })

  it('compares amounts above 2^31 cents with the 2014 thresholds', () => {
    expect(size('2015-01-01', year(3_999_999, 30_000_000, 60), null).categorieDeLExercice.tag).toBe('Grande')
    expect(size('2015-01-01', year(3_999_999, 7_999_999, 60), null).categorieDeLExercice.tag).toBe('Petite')
  })

  it('reads the thresholds of D123-200 at the opening day of the fiscal year', () => {
    expect(versionOn('2023-01-01')).toBe('Ccom2020')
    expect(threshold(seuils('2023-01-01').micro)).toEqual({ totalAssetsCents: eur(350_000), revenueCents: eur(700_000), employees: 10 })
    expect(size('2023-01-01', year(400_000, 800_000, 5), null).categorie.tag).toBe('Petite')
    // Opened on 1 January 2024, before the décret came into force: 2024 thresholds (its article 4).
    expect(versionOn('2024-01-01')).toBe('Ccom2024')
    const medium = optional(seuils('2024-01-01').moyenne)
    expect(medium && threshold(medium)).toEqual({ totalAssetsCents: eur(25_000_000), revenueCents: eur(50_000_000), employees: 250 })
    expect(size('2024-01-01', year(400_000, 800_000, 5), null).categorie.tag).toBe('Micro')
    expect(textInForce(Ccom_d123_200, '2024-01-01')?.text?.source).toBe('LEGIARTI000049216681')
  })

  it('needs two of three thresholds exceeded', () => {
    expect(size('2025-01-01', year(500_000, 900_000, 10), null).categorie.tag).toBe('Micro')
    expect(size('2025-01-01', year(500_000, 900_001, 10), null).categorie.tag).toBe('Petite')
  })

  it('brings revenue to twelve months', () => {
    const r = size('2025-01-01', year(500_000, 600_000, 3, 6), null)
    expect(cents(r.chiffreAffairesAnnuel)).toBe(eur(1_200_000))
    expect(r.categorie.tag).toBe('Petite')
  })

  it('counts an unknown headcount as exceeded', () => {
    expect(size('2025-01-01', year(100_000, 950_000, null), null).categorie.tag).toBe('Petite')
    expect(size('2025-01-01', year(100_000, 850_000, null), null).categorie.tag).toBe('Micro')
  })

  it('keeps the category when the thresholds are crossed on one fiscal year only', () => {
    const r = size('2025-01-01', year(8_000_000, 16_000_000, 30), year(5_000_000, 10_000_000, 30))
    expect(r.categorieDeLExercice.tag).toBe('Moyenne')
    expect(r.categorie.tag).toBe('Petite')
  })

  it('changes category after two consecutive fiscal years', () => {
    expect(size('2025-01-01', year(8_000_000, 16_000_000, 30), year(7_600_000, 15_500_000, 30)).categorie.tag).toBe('Moyenne')
  })

  it('takes the previous category when given', () => {
    // Medium until now; one small year then one medium year: still medium.
    const r = Ccom_l123_16.categorieEntreprise({
      dateAppreciationIn: date('2025-01-01'),
      exerciceIn: year(8_000_000, 16_000_000, 30),
      exercicePrecedentIn: present(year(5_000_000, 10_000_000, 30)),
      categorieAnterieureIn: Ccom_l123_16.Categorie.Moyenne(null),
    })
    expect(r.categorie.tag).toBe('Moyenne')
  })

  it('handles amounts above 2^31 cents', () => {
    const big: Ccom_l123_16_1.Exercice = { totalBilan: money(30 * TWO_POW_31), chiffreAffaires: money(30 * TWO_POW_31 + 17), salaries: 300n, dureeMois: 12n }
    expect(30 * TWO_POW_31 + 17).toBeGreaterThan(eur(50_000_000))
    const r = size('2025-01-01', big, big)
    expect(r.categorie.tag).toBe('Grande')
    expect(cents(r.chiffreAffairesAnnuel)).toBe(30 * TWO_POW_31 + 17)
  })

  it('has no annual revenue for a fiscal year of zero months', () => {
    expect(() => size('2025-01-01', year(1, 1, 1, 0), null)).toThrow(CatalaError)
  })
})

describe('annex of the annual accounts (C. com. L123-16-1, PCG 811-7 to 811-9)', () => {
  const article = (a: Pcg_811_8.ArticleAnnexe) => `${a.chapitre}-${a.numero}${a.etSuivants ? ' et suivants' : ''}`

  it('makes the annex optional for a micro company (PCG 811-7)', () => {
    const r = Pcg_811_7.annexeMicroEntreprise({ dispenseeDAnnexeIn: true, sansAnnexeIn: true })
    expect(r.annexeFacultative).toBe(true)
    expect(r.mentionsALaSuiteDuBilan.map((m) => m.tag)).toEqual([
      'ReferenceAuReglement',
      'EngagementsFinanciersGarantiesSuretes',
      'EngagementsDeRetraite',
      'EngagementsEntitesLiees',
      'AvancesEtCreditsAuxDirigeants',
      'ActionsPropres',
    ])
  })

  it('requires an annex from a micro company managing securities (L123-16-1)', () => {
    const micro = (gestionDeTitres: boolean) =>
      Ccom_l123_16_1.microEntreprise({ dateAppreciationIn: date('2025-01-01'), exerciceIn: year(100_000, 200_000, 2), exercicePrecedentIn: absent, microAnterieurementIn: true, gestionDeTitresIn: gestionDeTitres })
    expect(micro(false)).toMatchObject({ micro: true, dispenseeDAnnexe: true })
    expect(micro(true)).toMatchObject({ micro: true, dispenseeDAnnexe: false })
    expect(Pcg_811_7.annexeMicroEntreprise({ dispenseeDAnnexeIn: false, sansAnnexeIn: true }).annexeFacultative).toBe(false)
    // Then the list of a small company (811-9).
    expect(Pcg_811_9.annexePetiteEntreprise({ petiteEntrepriseIn: true }).applicable).toBe(true)
  })

  it('gives the lists of 811-8 and 811-9', () => {
    const simplified = Pcg_811_8.annexeRegimeSimplifie({ regimeReelSimplifieIn: true })
    expect(simplified.applicable).toBe(true)
    expect(simplified.informations.map(article)).toEqual(['831-1', '831-2', '832-1', '832-3', '832-8', '832-9', '832-12', '832-13', '832-15', '834-2', '836-1', '836-3', '836-5', '838-1 et suivants'])
    expect(Pcg_811_8.annexeRegimeSimplifie({ regimeReelSimplifieIn: false }).applicable).toBe(false)
    const small = Pcg_811_9.annexePetiteEntreprise({ petiteEntrepriseIn: true })
    expect(small.informations).toHaveLength(30)
    expect(article(small.informations[small.informations.length - 1])).toBe('838-1 et suivants')
    // A medium company: neither list, the full annex.
    expect(Pcg_811_9.annexePetiteEntreprise({ petiteEntrepriseIn: false }).applicable).toBe(false)
  })
})

describe('depreciation (PCG 214-3, 214-4, 214-13)', () => {
  const period = (nature: Pcg_214_3.Nature, estimatedYears: number | null, limited = false, tenYears = false) => {
    const r = Pcg_214_3.dureeAmortissement({ natureIn: nature, dureeEstimeeIn: estimatedYears === null ? absent : present(integer(estimatedYears)), dureeLimiteeIn: limited, optionDixAnsIn: tenYears })
    const years = optional(r.dureeAnnees)
    return { depreciated: r.amorti, years: years === null ? null : int(years) }
  }
  const dev = Pcg_214_3.Nature.FraisDeDeveloppement(null)
  const goodwill = Pcg_214_3.Nature.FondsCommercial(null)

  it('caps development costs at 5 years and limited goodwill at 10', () => {
    expect(period(dev, null).years).toBe(5)
    expect(period(dev, 3).years).toBe(3)
    expect(period(goodwill, null)).toEqual({ depreciated: false, years: null })
    expect(period(goodwill, null, true).years).toBe(10)
    expect(period(goodwill, 7, false, true).years).toBe(10)
  })

  it('deducts a significant and measurable residual value', () => {
    const amount = (gross: number, residual: number, significant: boolean) =>
      cents(Pcg_214_4.montantAmortissable({ valeurBruteIn: money(gross), valeurResiduelleIn: money(residual), residuelleSignificativeEtMesurableIn: significant }).montant)
    expect(amount(eur(30_000), eur(6_000), true)).toBe(eur(24_000))
    expect(amount(eur(30_000), eur(6_000), false)).toBe(eur(30_000))
    expect(amount(3 * TWO_POW_31, TWO_POW_31, true)).toBe(2 * TWO_POW_31)
  })

  it('defaults to straight line and allows the tax useful life to small companies', () => {
    const plan = (better: boolean, individual: boolean, small: boolean) => {
      const r = Pcg_214_13.planAmortissement({ modeMieuxAdapteIn: better, comptesIndividuelsIn: individual, petiteEntrepriseALEntreeIn: small })
      return { method: r.mode.tag, taxUsefulLifeAllowed: r.dureeDUsageAdmise }
    }
    expect(plan(false, true, true)).toEqual({ method: 'Lineaire', taxUsefulLifeAllowed: true })
    expect(plan(true, true, false)).toEqual({ method: 'MieuxAdapte', taxUsefulLifeAllowed: false })
  })
})
