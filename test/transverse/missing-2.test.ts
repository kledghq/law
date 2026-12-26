import { describe, expect, it } from 'vitest'
import * as Cgi_235_ter_c from '../../src/modules/Cgi_235_ter_c.js'
import * as Cgi_244_quater_f from '../../src/modules/Cgi_244_quater_f.js'
import * as Cgi_80_duodecies from '../../src/modules/Cgi_80_duodecies.js'
import * as Cgi_83 from '../../src/modules/Cgi_83.js'
import * as Cir2069a_2026_credits from '../../src/modules/Cir2069a_2026_credits.js'
import * as Construction_et_de_l_habitation_l313_1 from '../../src/modules/Construction_et_de_l_habitation_l313_1.js'
import * as F2033_2025_2033_b from '../../src/modules/F2033_2025_2033_b.js'
import * as F2033_2026_2033_b from '../../src/modules/F2033_2026_2033_b.js'
import * as F2050_2025_2058_a from '../../src/modules/F2050_2025_2058_a.js'
import * as F2050_2026_2058_a from '../../src/modules/F2050_2026_2058_a.js'
import * as Securite_sociale_l136_1_1 from '../../src/modules/Securite_sociale_l136_1_1.js'
import * as Travail_d5212_8 from '../../src/modules/Travail_d5212_8.js'
import * as Travail_l3322_2 from '../../src/modules/Travail_l3322_2.js'
import * as Travail_l5212_1 from '../../src/modules/Travail_l5212_1.js'
import * as Travail_l6242_1 from '../../src/modules/Travail_l6242_1.js'
import * as Travail_r4163_8 from '../../src/modules/Travail_r4163_8.js'
import { cents, date, int, integer, isoDate, money, optional, percentOf, textInForce, type Money } from '../../src/valeurs.js'

const PASS_2026 = 48_060_00
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const month = (d: Parameters<typeof isoDate>[0]) => isoDate(d).slice(0, 7)

describe('2033-B and 2058-A: other adjustments and CFC profits', () => {
  it('places them on 330 / 350 and WQ / XG / L7', () => {
    for (const [s, n] of [[F2033_2025_2033_b, F2050_2025_2058_a], [F2033_2026_2033_b, F2050_2026_2058_a]] as const) {
      const simplified = (k: 'ReintegrationDiverse' | 'DeductionDiverse' | 'BeneficesArticle209B') => {
        const r = s.ligneDuRetraitement({ retraitementIn: s.Retraitement[k](null) })
        return { line: r.ligne.tag, dont: optional(r.dont)?.tag ?? null, addBack: r.reintegration }
      }
      const normal = (k: 'ReintegrationDiverse' | 'DeductionDiverse' | 'BeneficesArticle209B') => {
        const r = n.ligneDuRetraitement({ retraitementIn: n.Retraitement[k](null) })
        return { line: r.ligne.tag, dont: r.dontZi || r.case2a || r.dontM8, addBack: r.reintegration }
      }
      expect(simplified('ReintegrationDiverse')).toEqual({ line: 'Ligne330', dont: null, addBack: true })
      expect(simplified('DeductionDiverse')).toEqual({ line: 'Ligne350', dont: null, addBack: false })
      expect(simplified('BeneficesArticle209B')).toMatchObject({ line: 'Ligne330', addBack: true })
      expect(normal('ReintegrationDiverse')).toEqual({ line: 'LigneWQ', dont: false, addBack: true })
      expect(normal('DeductionDiverse')).toEqual({ line: 'LigneXG', dont: false, addBack: false })
      expect(normal('BeneficesArticle209B')).toEqual({ line: 'LigneL7', dont: false, addBack: true })
    }
  })
})

describe('2069-A-SD 2026', () => {
  // The lines the declarant fills, as the form names them.
  const INPUTS = [
    '1', '1JusquAu14Fevrier', '2', '3a', '3aJusquAu14Fevrier', '3b', '3bJusquAu14Fevrier', '4', '4JusquAu14Fevrier', '5', '8', '9', '10', '11', '12', '13',
    '15a', '15b', '16a', '16b', '23a', '23b', '24', '25', '26b', '27', '28', '30', '31', '32', '33b', '37', '41', '43', '65', '66', '67', '68', '69',
    '72', '73', '74', '75', '76b', '76c', '76d', '78', '81', '82a', '82b', '84', '85', '87', '89',
  ]
  const credits = (lines: Record<string, number>) => {
    const args: Record<string, Money> = {}
    for (const l of INPUTS) args[`ligne${l}In`] = money(lines[l] ?? 0)
    return Cir2069a_2026_credits.creditsRecherche(args as unknown as Parameters<typeof Cir2069a_2026_credits.creditsRecherche>[0])
  }
  // Whole euros out.
  const euros = (r: ReturnType<typeof credits>, lines: string[]) => Object.fromEntries(lines.map((l) => [l, cents(r[`ligne${l}` as keyof typeof r] as Money) / 100]))

  it('computes the research, innovation and collaborative credits', () => {
    const r = credits({ '1': 10_000_00, '1JusquAu14Fevrier': 1_000_00, '3a': 100_000_00, '3aJusquAu14Fevrier': 10_000_00, '13': 80_000_00, '16a': 50_000_00, '23a': 5_000_00, '65': 500_000_00, '82a': 100_000_00, '87': 100_000_00 })
    expect(r.cadreIiiB).toBe(false)
    expect(euros(r, ['6', '7', '13Retenue', '14', '20', '26a', '36', '46a', '71', '79a', '80a', '90'])).toEqual({ '6': 47_800, '7': 157_800, '13Retenue': 60_000, '14': 217_800, '20': 50_000, '26a': 262_800, '36': 78_840, '46a': 78_840, '71': 400_000, '79a': 80_000, '80a': 158_840, '90': 50_000 })
  })
  it('caps the outsourced research and the de minimis collection credit, above 2^31 cents', () => {
    const r = credits({ '3a': 30_000_000_00, '15a': 5_000_000_00, '16a': 60_000_000_00, '26b': 1_000_000_00, '27': 2_000_000_00, '43': 250_000_00, '82a': 8_000_000_00 })
    expect(euros(r, ['18', '19', '20', '21', '36', '38b', '45a', '83', '88'])).toEqual({ '18': 65_000_000, '19': 2_000_000, '20': 10_000_000, '21': 10_000_000, '36': 15_800_000, '38b': 500_000, '45a': 50_000, '83': 6_000_000, '88': 2_400_000 })
  })
  it('leaves cadre III, B to the declarant', () => {
    const r = credits({ '3a': 80_000_000_00, '82a': 1_000_000_00 })
    expect(r.cadreIiiB).toBe(true)
    expect(euros(r, ['46a', '80a'])).toEqual({ '46a': 0, '80a': 0 })
  })
})

describe('credit d\'impot famille (CGI 244 quater F)', () => {
  const credit = (asOf: string, input: Partial<Record<'etablissements' | 'aide' | 'formation' | 'subventionsEtablissements', number>>) =>
    Cgi_244_quater_f.creditImpotFamille({
      ...on(asOf),
      depensesEtablissementsIn: money(input.etablissements ?? 0),
      depensesAideFinanciereIn: money(input.aide ?? 0),
      depensesFormationEtCongesIn: money(input.formation ?? 0),
      subventionsEtablissementsIn: money(input.subventionsEtablissements ?? 0),
      subventionsAideFinanciereIn: money(0),
      subventionsFormationEtCongesIn: money(0),
      quotePartSocietesDePersonnesIn: money(0),
    })
  it('applies the three rates and the ceiling', () => {
    expect(textInForce(Cgi_244_quater_f, '2026-12-31')?.version).toBe('Cgi244quaterf2023_12_20')
    const r = credit('2026-12-31', { etablissements: 20_000_00, subventionsEtablissements: 2_000_00, aide: 20_000_00, formation: 15_000_00 })
    expect([r.tauxEtablissements, r.tauxAideFinanciere, r.tauxFormationEtConges].map(percentOf)).toEqual([50, 25, 10])
    expect(cents(r.credit)).toBe(15_500_00)
    const big = credit('2026-12-31', { etablissements: 30_000_000_00 })
    expect([big.creditAvantPlafond, big.plafond, big.credit].map(cents)).toEqual([15_000_000_00, 500_000_00, 500_000_00])
    expect(textInForce(Cgi_244_quater_f, '2023-12-19')?.version).toBe('Cgi244quaterf2009_01_01')
    expect(textInForce(Cgi_244_quater_f, '2008-12-31')).toBeNull()
  })
})

describe('taxe sur les actifs non professionnels: filing (CGI 235 ter C)', () => {
  it('is paid with the balance of the corporate tax', () => {
    const r = Cgi_235_ter_c.paiement(on('2026-12-31'))
    expect(r.annexeALaDeclarationDeResultat).toBe(true)
    expect(isoDate(r.dateLimiteDePaiement)).toBe('2027-05-15')
    expect(isoDate(Cgi_235_ter_c.paiement(on('2027-06-30')).dateLimiteDePaiement)).toBe('2027-10-15')
    expect(textInForce(Cgi_235_ter_c, '2026-02-20')).toBeNull()
  })
})

describe('termination indemnities', () => {
  it('splits the taxable part (CGI 80 duodecies)', () => {
    const N = Cgi_80_duodecies.NatureIndemnite
    const split = (input: { asOf?: string; nature: Cgi_80_duodecies.NatureIndemnite; indemnity: number; gross?: number; pension?: boolean }) => {
      const r = Cgi_80_duodecies.partNonImposable({
        ...on(input.asOf ?? '2026-06-30'),
        natureIn: input.nature,
        indemniteIn: money(input.indemnity),
        remunerationAnnuelleBruteIn: money(input.gross ?? 100_000_00),
        montantConventionnelOuLegalIn: money(50_000_00),
        plafondAnnuelIn: money(PASS_2026),
        droitAPensionIn: input.pension ?? false,
      })
      return { nonTaxable: cents(r.partNonImposable), taxable: cents(r.partImposable) }
    }
    expect(split({ nature: N.Licenciement(null), indemnity: 400_000_00 })).toEqual({ nonTaxable: 200_000_00, taxable: 200_000_00 })
    expect(split({ nature: N.RuptureConventionnelle(null), indemnity: 50_000_00, pension: true })).toEqual({ nonTaxable: 0, taxable: 50_000_00 })
    expect(split({ nature: N.Licenciement(null), indemnity: 30_000_000_00, gross: 200_000_00 }).nonTaxable).toBe(288_360_00)
    expect(textInForce(Cgi_80_duodecies, '2022-12-31')).toBeNull()
  })
  it('gives the CSG base (CSS L136-1-1, III, 5°)', () => {
    const base = (asOf: string, severance: number, legal: number, nonTaxable: number) => {
      const r = Securite_sociale_l136_1_1.indemnitesRupture({
        ...on(asOf),
        indemnitesRuptureIn: money(severance),
        montantLegalOuConventionnelIn: money(legal),
        partNonImposableRuptureIn: money(nonTaxable),
        indemnitesCessationFonctionsIn: money(0),
        partNonImposableCessationIn: money(0),
        plafondAnnuelIn: money(PASS_2026),
      })
      return { fullySubject: r.ruptureIntegralementAssujetties, excluded: cents(r.partExclue), subject: cents(r.partAssujettie) }
    }
    expect(base('2026-06-30', 60_000_00, 20_000_00, 60_000_00)).toEqual({ fullySubject: false, excluded: 20_000_00, subject: 40_000_00 })
    expect(base('2026-06-30', 500_000_00, 100_000_00, 200_000_00)).toEqual({ fullySubject: true, excluded: 0, subject: 500_000_00 })
    expect(textInForce(Securite_sociale_l136_1_1, '2024-11-30')).toBeNull()
  })
})

describe('employer health contributions (CGI 83, 1 quater)', () => {
  it('adds the health share and the excess to the taxable pay', () => {
    const r = Cgi_83.prevoyanceComplementaire({
      ...on('2026-06-30'),
      remunerationAnnuelleBruteIn: money(40_000_00),
      plafondAnnuelIn: money(PASS_2026),
      cotisationsEmployeurSanteIn: money(600_00),
      cotisationsEmployeurAutresIn: money(400_00),
      cotisationsSalarieIn: money(300_00),
    })
    expect(cents(r.limite)).toBe(3_203_00)
    expect(cents(r.montantAjoute)).toBe(600_00 + cents(r.excedent))
  })
})

describe('yearly obligations: thresholds and DSN periods', () => {
  it('gives the headcount thresholds (L5212-1, L3322-2, CCH L313-1, L6242-1)', () => {
    const threshold = (r: { applicable: boolean; seuil: bigint }) => (r.applicable ? int(r.seuil) : null)
    expect(threshold(Travail_l5212_1.seuilEffectif(on('2026-01-01')))).toBe(20)
    expect(threshold(Travail_l3322_2.seuilEffectif(on('2026-01-01')))).toBe(50)
    expect(threshold(Construction_et_de_l_habitation_l313_1.seuilEffectif(on('2019-12-31')))).toBe(20)
    expect(threshold(Construction_et_de_l_habitation_l313_1.seuilEffectif(on('2020-01-01')))).toBe(50)
    expect(threshold(Travail_l6242_1.seuilTauxMajore(on('2026-01-01')))).toBe(2000)
    expect(textInForce(Travail_l6242_1, '2021-12-31')).toBeNull()
  })
  it('gives the DSN of the employment obligation of disabled workers (D5212-8)', () => {
    const period = (asOf: string, year: number) => month(Travail_d5212_8.periodeDeDeclaration({ ...on(asOf), anneeIn: integer(year) }).periodeDEmploi)
    expect(period('2021-01-01', 2020)).toBe('2021-02')
    expect(period('2023-04-22', 2022)).toBe('2023-02')
    expect(textInForce(Travail_d5212_8, '2027-01-15')?.version).toBe('Travaild52128_2023_04_23')
    expect(period('2027-01-15', 2026)).toBe('2027-04')
    expect(textInForce(Travail_d5212_8, '2020-12-31')).toBeNull()
  })
  it('gives the pay of the declaration of risk factors (R4163-8)', () => {
    const declaration = (asOf: string, year: number, running: boolean, end: string, oneMonth: boolean, the5th: boolean) => {
      const r = Travail_r4163_8.declaration({ ...on(asOf), anneeIn: integer(year), contratEnCoursFinAnneeIn: running, finDuContratIn: date(end), dureeAuMoinsUnMoisIn: oneMonth, echeanceLe5In: the5th })
      return { due: r.declarationDue, latestPayPeriod: month(r.paieAuPlusTard), correctionDeadline: isoDate(r.rectificationJusquAu) }
    }
    expect(declaration('2026-12-31', 2026, true, '2026-12-31', true, true)).toEqual({ due: true, latestPayPeriod: '2026-12', correctionDeadline: '2027-04-05' })
    expect(declaration('2026-06-15', 2026, false, '2026-06-15', true, false)).toEqual({ due: true, latestPayPeriod: '2026-06', correctionDeadline: '2027-04-15' })
    expect(declaration('2026-06-15', 2026, false, '2026-06-15', false, false).due).toBe(false)
    expect(textInForce(Travail_r4163_8, '2018-12-31')).toBeNull()
  })
})
