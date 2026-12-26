import { describe, expect, it } from 'vitest'
import * as Ags from '../../src/modules/Ags_taux.js'
import * as Agirc_arrco_35 from '../../src/modules/Agirc_arrco_35.js'
import * as AgircArrco from '../../src/modules/Agirc_arrco_circulaire_fiche_4.js'
import * as Apec from '../../src/modules/Agirc_arrco_apec.js'
import * as Pass2019 from '../../src/modules/Arrete_2018_12_11_814803_1.js'
import * as Pass2020 from '../../src/modules/Arrete_2019_12_02_440180_1.js'
import * as Pass2021 from '../../src/modules/Arrete_2020_12_22_748904_1.js'
import * as Pass2022 from '../../src/modules/Arrete_2021_12_15_514684_1.js'
import * as Pass2023 from '../../src/modules/Arrete_2022_12_09_745084_1.js'
import * as Pass2024 from '../../src/modules/Arrete_2023_12_19_708693_1.js'
import * as Pass2025 from '../../src/modules/Arrete_2024_12_19_854392_1.js'
import * as Pass2026 from '../../src/modules/Arrete_2025_12_22_143451_1.js'
import * as Pass2027 from '../../src/modules/Arrete_2026_11_18_159295_1.js'
import * as Cgi_1679 from '../../src/modules/Cgi_1679.js'
import * as Cgi_1679_a from '../../src/modules/Cgi_1679_a.js'
import * as Cgi_204_h from '../../src/modules/Cgi_204_h.js'
import * as Cgi_231 from '../../src/modules/Cgi_231.js'
import * as Cgi_231_a from '../../src/modules/Cgi_231_a.js'
import * as PrevoyanceCadres from '../../src/modules/Prevoyance_cadres_1er.js'
import * as Reglement_chomage_2019_50_1 from '../../src/modules/Reglement_chomage_2019_50_1.js'
import * as Securite_sociale_l130_1 from '../../src/modules/Securite_sociale_l130_1.js'
import * as Securite_sociale_r130_1 from '../../src/modules/Securite_sociale_r130_1.js'
import * as Travail_l5422_9 from '../../src/modules/Travail_l5422_9.js'
import * as Travail_l6241_1 from '../../src/modules/Travail_l6241_1.js'
import * as Travail_l6241_1_1 from '../../src/modules/Travail_l6241_1_1.js'
import * as Travail_l6241_2 from '../../src/modules/Travail_l6241_2.js'
import * as Travail_l6242_1 from '../../src/modules/Travail_l6242_1.js'
import * as Travail_l6331_1 from '../../src/modules/Travail_l6331_1.js'
import * as Travail_l6331_3 from '../../src/modules/Travail_l6331_3.js'
import * as Travail_l6331_6 from '../../src/modules/Travail_l6331_6.js'
import * as Unedic_2017_4 from '../../src/modules/Unedic_2017_4.js'
import * as Unedic_2024_reglement_50_1 from '../../src/modules/Unedic_2024_reglement_50_1.js'
import { cents, date, decimal, integer, isoDate, money, percentOf, textInForce, type Money } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => Math.round(n * 100)
const m = (n: number) => money(eur(n))

/** The monthly plafond de la sécurité sociale on `day`: the arrêté of the year in force (from 2019). */
const PASS_ORDERS = [Pass2027, Pass2026, Pass2025, Pass2024, Pass2023, Pass2022, Pass2021, Pass2020, Pass2019]
function pass(day: string): Money {
  for (const a of PASS_ORDERS) {
    const r = a.plafondSecuriteSociale(on(day))
    if (r.enVigueur) return r.valeurMensuelle
  }
  throw new Error(`no PASS on ${day}`)
}

/** Unemployment insurance (Code du travail art. L5422-9 and the rates of the conventions), and the AGS rate (decisions of its board). */
function unemployment(day: string, gross: Money, plafond: Money = pass(day)) {
  const r = Travail_l5422_9.contributionEmployeur({ ...on(day), remunerationBruteIn: gross, plafondSecuriteSocialeIn: plafond })
  const ags = Ags.tauxCotisation(on(day))
  // The AGS rate applies to the same base (Code du travail art. L3253-18): base x rate, to the cent.
  const agsCents = Math.round((cents(r.assiette) * percentOf(ags.taux)) / 100)
  return { ...r, ags, agsCents }
}

describe('unemployment insurance (Code du travail art. L5422-9, L3253-18)', () => {
  it('caps the base at four monthly ceilings (4 005 € in 2026)', () => {
    expect(cents(pass('2026-06-30'))).toBe(eur(4_005))
    const r = unemployment('2026-06-30', m(20_000))
    // AGS 0,25 % since 1 July 2024 (decision of the board of 18 June 2024).
    expect(r.applicable).toBe(true)
    expect(cents(r.assiette)).toBe(eur(16_020))
    expect(cents(r.contribution)).toBe(eur(640.8))
    expect(r.agsCents).toBe(eur(40.05))
    expect(textInForce(Travail_l5422_9, '2026-06-30')?.text?.source).toBe('LEGIARTI000038951969')
    expect(r.texteDesTaux.tag).toBe('Reglement2024')
    expect(textInForce(Unedic_2024_reglement_50_1, '2026-06-30')?.text?.source).toBe('KALIARTI000051474222')
  })

  it('lowers the employer rate from 4,05 % to 4 % on 1 May 2025', () => {
    expect(cents(unemployment('2025-04-30', m(3_000)).contribution)).toBe(eur(121.5))
    expect(cents(unemployment('2025-05-01', m(3_000)).contribution)).toBe(eur(120))
  })

  it('raises the AGS rate from 0,15 % to 0,20 % on 1 January 2024, then to 0,25 % on 1 July 2024', () => {
    expect(unemployment('2023-12-31', m(3_000)).agsCents).toBe(eur(4.5))
    expect(unemployment('2024-01-01', m(3_000)).agsCents).toBe(eur(6))
    expect(unemployment('2024-06-30', m(3_000)).agsCents).toBe(eur(6))
    expect(unemployment('2024-07-01', m(3_000)).agsCents).toBe(eur(7.5))
    expect(percentOf(Ags.tauxCotisation(on('2024-07-01')).taux)).toBe(0.25)
  })

  it('takes 4 % plus the temporary 0,05 % of the 2017 convention until October 2019, then the 4,05 % of the 2019 règlement', () => {
    const r2019 = unemployment('2019-10-31', m(3_000))
    expect(r2019.texteDesTaux.tag).toBe('Convention2017')
    expect(percentOf(r2019.tauxEmployeur)).toBe(4.05)
    expect(cents(r2019.contribution)).toBe(eur(121.5))
    expect(r2019.agsCents).toBe(eur(4.5))
    expect(textInForce(Unedic_2017_4, '2019-10-31')?.text?.source).toBe('UNEDIC-CNV-2017-04-14-4')
    const r2020 = unemployment('2019-11-01', m(3_000))
    expect(r2020.texteDesTaux.tag).toBe('Reglement2019')
    expect(percentOf(r2020.tauxEmployeur)).toBe(4.05)
    expect(textInForce(Reglement_chomage_2019_50_1, '2019-11-01')?.text?.source).toBe('LEGIARTI000038869392')
  })

  it('counts amounts above 2^31 cents', () => {
    const r = unemployment('2026-06-30', m(100_000_000), m(30_000_000))
    expect(cents(r.assiette)).toBe(eur(100_000_000))
    expect(cents(r.contribution)).toBe(eur(4_000_000))
    expect(r.agsCents).toBe(eur(250_000))
  })

  it('takes the ceiling of the pay period when given, and has no rule before 2019', () => {
    expect(cents(unemployment('2026-06-30', m(20_000), m(2_002.5)).assiette)).toBe(eur(8_010))
    expect(textInForce(Travail_l5422_9, '2018-12-31')).toBeNull()
    expect(Travail_l5422_9.contributionEmployeur({ ...on('2018-12-31'), remunerationBruteIn: m(3_000), plafondSecuriteSocialeIn: m(3_311) }).applicable).toBe(false)
  })
})

/** AGIRC-ARRCO contributions of a pay (agreement of 17 November 2017, art. 32 to 38; circular 2019-1-DRJ, fiche 4; APEC circulars). */
const pension = (day: string, gross: Money, cadre: boolean, plafond: Money = pass(day)) =>
  AgircArrco.cotisations({ ...on(day), remunerationIn: gross, plafondIn: plafond, cadreIn: cadre })
const amounts = (x: AgircArrco.Montants) => ({
  tranche1Cents: cents(x.tranche1),
  tranche2Cents: cents(x.tranche2),
  cegTranche1Cents: cents(x.cegTranche1),
  cegTranche2Cents: cents(x.cegTranche2),
  cetCents: cents(x.cet),
  apecCents: cents(x.apec),
})

describe('AGIRC-ARRCO complementary pension', () => {
  it('splits a cadre pay of 5 000 € into tranche 1 and tranche 2', () => {
    const r = pension('2026-06-30', m(5_000), true)
    expect(r.applicable).toBe(true)
    expect([cents(r.assietteTranche1), cents(r.assietteTranche2)]).toEqual([eur(4_005), eur(995)])
    expect(textInForce(Agirc_arrco_35, '2026-06-30')?.text?.source).toBe('KALIARTI000052361578')
    // 4,72 % and 12,95 %; CEG 1,29 % and 1,62 %; CET 0,21 % of 5 000 €; APEC 0,036 %.
    expect(amounts(r.employeur)).toEqual({ tranche1Cents: eur(189.04), tranche2Cents: eur(128.85), cegTranche1Cents: eur(51.66), cegTranche2Cents: eur(16.12), cetCents: eur(10.5), apecCents: eur(1.8) })
    // 3,15 % and 8,64 %; CEG 0,86 % and 1,08 %; CET 0,14 %; APEC 0,024 %.
    expect(amounts(r.salarie)).toEqual({ tranche1Cents: eur(126.16), tranche2Cents: eur(85.97), cegTranche1Cents: eur(34.44), cegTranche2Cents: eur(10.75), cetCents: eur(7), apecCents: eur(1.2) })
  })

  it('owes no CET up to the ceiling and no APEC for a non-cadre', () => {
    const low = amounts(pension('2026-06-30', m(3_000), true).employeur)
    expect(low).toMatchObject({ tranche1Cents: eur(141.6), tranche2Cents: 0, cetCents: 0, apecCents: eur(1.08) })
    const high = pension('2026-06-30', m(50_000), false)
    // Tranche 2 stops at eight ceilings: 28 035 €.
    expect(cents(high.assietteTranche2)).toBe(eur(28_035))
    expect(amounts(high.employeur)).toMatchObject({ tranche2Cents: eur(3_630.53), cetCents: eur(67.28), apecCents: 0 })
  })

  it('takes the APEC rates of the Agirc-Arrco circulars from 2021', () => {
    const r = pension('2026-06-30', m(5_000), true)
    expect([cents(r.employeur.apec), cents(r.salarie.apec)]).toEqual([eur(1.8), eur(1.2)])
    expect(textInForce(Apec, '2026-06-30')?.text?.source).toBe('AGIRC-ARRCO-CIRC-2025-16-SG-DRJ')
    // Up to four ceilings: 16 020 € in 2026.
    expect(cents(pension('2026-06-30', m(50_000), true).employeur.apec)).toBe(eur(5.77))
    expect(cents(pension('2021-01-01', m(5_000), true).employeur.apec)).toBe(eur(1.8))
    expect(textInForce(Apec, '2025-01-01')?.text?.source).toBe('AGIRC-ARRCO-CIRC-2024-18-DRJ')
    // No circular held for 2019 and 2020: no APEC.
    expect(textInForce(Apec, '2020-12-31')).toBeNull()
    expect(cents(pension('2020-12-31', m(5_000), true).employeur.apec)).toBe(0)
  })

  it('counts amounts above 2^31 cents', () => {
    const r = pension('2026-06-30', m(100_000_000), false, m(30_000_000))
    expect([cents(r.assietteTranche1), cents(r.assietteTranche2)]).toEqual([eur(30_000_000), eur(70_000_000)])
    expect(cents(r.employeur.tranche1)).toBe(eur(1_416_000))
  })

  it('has no rule before 2019', () => {
    expect(pension('2018-12-31', m(3_000), true, m(3_311)).applicable).toBe(false)
  })
})

describe('death cover of cadres (ANI of 17 November 2017 on the prévoyance des cadres, art. 1er)', () => {
  it('is 1,50 % of tranche 1', () => {
    const r = PrevoyanceCadres.cotisation({ ...on('2026-06-30'), remunerationIn: m(5_000), plafondIn: pass('2026-06-30') })
    expect(r.applicable).toBe(true)
    expect([cents(r.assiette), percentOf(r.taux), cents(r.montant)]).toEqual([eur(4_005), 1.5, eur(60.08)])
    expect(cents(PrevoyanceCadres.cotisation({ ...on('2026-06-30'), remunerationIn: m(2_000), plafondIn: pass('2026-06-30') }).montant)).toBe(eur(30))
  })
})

describe('contribution à la formation professionnelle (Code du travail art. L6331-1, L6331-3)', () => {
  it('is 0,55 % without apprentices under eleven employees, 1 % from eleven', () => {
    const small = Travail_l6331_1.contribution({ ...on('2026-06-30'), revenuActiviteIn: m(10_000), remunerationsApprentisIn: m(1_000), remunerations231BisLIn: 0n })
    expect([percentOf(small.taux), cents(small.assiette), cents(small.montant)]).toEqual([0.55, eur(9_000), eur(49.5)])
    expect(textInForce(Travail_l6331_1, '2026-06-30')?.text?.source).toBe('LEGIARTI000044981927')
    const large = Travail_l6331_3.contribution({ ...on('2026-06-30'), revenuActiviteIn: m(10_000), remunerations231BisLIn: 0n })
    expect([percentOf(large.taux), cents(large.assiette), cents(large.montant)]).toEqual([1, eur(10_000), eur(100)])
    expect(textInForce(Travail_l6331_3, '2026-06-30')?.text?.source).toBe('LEGIARTI000044981918')
  })

  it('has no rule before 2019', () => {
    expect(textInForce(Travail_l6331_3, '2018-06-30')).toBeNull()
    expect(textInForce(Travail_l6331_1, '2018-06-30')).toBeNull()
  })
})

describe('CPF-CDD contribution (Code du travail art. L6331-6)', () => {
  it('is 1 % of the pay of fixed-term contracts', () => {
    const r = Travail_l6331_6.contribution({ ...on('2026-06-30'), revenuActiviteCddIn: m(2_500) })
    expect([percentOf(r.taux), cents(r.montant)]).toEqual([1, eur(25)])
  })
})

/** Taxe d'apprentissage (Code du travail art. L6241-1-1) and its split (art. L6241-2). */
function apprenticeship(day: string, input: { pay: number; apprentices?: number; underEleven: boolean; mutual?: boolean; alsaceMoselle?: boolean }) {
  return Travail_l6241_1_1.taxe({
    ...on(day),
    revenuActiviteIn: m(input.pay),
    remunerationsApprentisIn: m(input.apprentices ?? 0),
    moinsDeOnzeSalariesIn: input.underEleven,
    mutuelleIn: input.mutual ?? false,
    alsaceMoselleIn: input.alsaceMoselle ?? false,
  })
}

describe('taxe d’apprentissage (Code du travail art. L6241-1-1, L6241-2)', () => {
  it('is 0,68 %, split into 0,59 % and 0,09 %, declared in euros', () => {
    const r = apprenticeship('2026-06-30', { pay: 10_000.5, apprentices: 1_000, underEleven: false })
    expect(percentOf(r.taux)).toBe(0.68)
    expect(r.apprentisExoneres).toBe(false)
    expect([cents(r.montant), cents(r.assietteDeclaree), cents(r.montantDeclare)]).toEqual([eur(68), eur(10_001), eur(68)])
    const parts = Travail_l6241_2.parts({ ...on('2026-06-30'), assietteIn: r.assiette, taxeIn: r.montant })
    expect([cents(parts.partPrincipale), cents(parts.solde)]).toEqual([eur(59), eur(9)])
    expect(textInForce(Travail_l6241_1_1, '2026-06-30')?.text?.source).toBe('LEGIARTI000051227941')
  })

  it('leaves apprentices out under eleven employees, and for a mutuelle from 16 February 2025', () => {
    expect(cents(apprenticeship('2026-06-30', { pay: 10_000, apprentices: 1_000, underEleven: true }).assiette)).toBe(eur(9_000))
    expect(cents(apprenticeship('2025-02-15', { pay: 10_000, apprentices: 1_000, underEleven: false, mutual: true }).assiette)).toBe(eur(10_000))
    expect(cents(apprenticeship('2025-02-16', { pay: 10_000, apprentices: 1_000, underEleven: false, mutual: true }).assiette)).toBe(eur(9_000))
  })

  it('is 0,44 % in Alsace-Moselle (no split under art. L6241-2)', () => {
    const r = apprenticeship('2026-06-30', { pay: 10_000, underEleven: false, alsaceMoselle: true })
    expect([percentOf(r.taux), cents(r.montant)]).toEqual([0.44, eur(44)])
  })

  it('has no rule in the Code du travail before 2022', () => {
    expect(textInForce(Travail_l6241_1_1, '2021-12-31')).toBeNull()
  })
})

describe('monthly exemption of the taxe d’apprentissage (Code du travail art. L6241-1, IV)', () => {
  const exemption = (day: string, hasApprentice: boolean, pay: number, smic: number) =>
    Travail_l6241_1.exonerationMensuelle({ ...on(day), occupeUnApprentiIn: hasApprentice, remunerationsDuMoisIn: m(pay), smicMensuelIn: m(smic) })
  it('exempts a month up to six times the monthly SMIC', () => {
    const r = exemption('2026-03-31', true, 10_938.18, 1_823.03)
    expect([r.regleDansCeTexte, r.exoneration, cents(r.plafond)]).toEqual([true, true, eur(10_938.18)])
    expect(exemption('2026-03-31', true, 10_938.19, 1_823.03).exoneration).toBe(false)
    expect(exemption('2026-03-31', false, 5_000, 1_823.03).exoneration).toBe(false)
    expect(exemption('2021-03-31', true, 5_000, 1_554.58).regleDansCeTexte).toBe(false)
  })
})

describe('contribution supplémentaire à l’apprentissage (Code du travail art. L6242-1)', () => {
  const surcharge = (input: { asOf?: string; atLeast250?: boolean; above2000?: boolean; headcount?: number; workStudy: number; previous: number; alsaceMoselle?: boolean }) =>
    Travail_l6242_1.contribution({
      ...on(input.asOf ?? '2026-12-31'),
      auMoins250SalariesIn: input.atLeast250 ?? true,
      plusDe2000SalariesIn: input.above2000 ?? false,
      effectifIn: decimal(input.headcount ?? 1000),
      effectifAlternantsIn: decimal(input.workStudy),
      effectifAlternantsAnneePrecedenteIn: decimal(input.previous),
      assietteIn: m(1_000_000),
      alsaceMoselleIn: input.alsaceMoselle ?? false,
    })
  it('follows the scale of the share of work-study employees', () => {
    const r = surcharge({ workStudy: 9.99, previous: 9.99 })
    expect([r.regleDansCeTexte, r.redevable, percentOf(r.taux), cents(r.montant)]).toEqual([true, true, 0.4, eur(4_000)])
    expect(percentOf(surcharge({ above2000: true, headcount: 3000, workStudy: 10, previous: 10 }).taux)).toBe(0.6)
    const mid = surcharge({ workStudy: 15, previous: 15 })
    expect([percentOf(mid.quotient), percentOf(mid.taux), cents(mid.montant)]).toEqual([1.5, 0.2, eur(2_000)])
    expect(percentOf(surcharge({ workStudy: 20, previous: 20 }).taux)).toBe(0.1)
    expect(percentOf(surcharge({ workStudy: 49.99, previous: 49 }).taux)).toBe(0.05)
    const none = surcharge({ workStudy: 50, previous: 50 })
    expect([none.redevable, cents(none.montant)]).toEqual([false, 0])
  })

  it('exempts a 10 % progress from 3 %, a company under 250, and cuts the rate to 52 % in Alsace-Moselle', () => {
    const progress = surcharge({ workStudy: 33, previous: 30 })
    expect([progress.exonerationProgression, progress.redevable]).toEqual([true, false])
    expect(surcharge({ atLeast250: false, workStudy: 0, previous: 0 }).redevable).toBe(false)
    const alsace = surcharge({ alsaceMoselle: true, workStudy: 0, previous: 0 })
    expect([percentOf(alsace.taux), cents(alsace.montant)]).toEqual([0.208, eur(2_080)])
  })

  it('has no rule in the Code du travail from 23 August 2019 to 2021', () => {
    expect(surcharge({ asOf: '2020-12-31', workStudy: 0, previous: 0 }).regleDansCeTexte).toBe(false)
  })
})

describe('headcount (CSS art. L130-1 and R130-1)', () => {
  const decimals = (xs: readonly number[]) => xs.map((x) => decimal(x))
  it('averages the months with employees, cut to two decimals (R130-1, I)', () => {
    // 120 over eleven months: 10,909…
    const r = Securite_sociale_r130_1.effectifAnnuel({ ...on('2026-01-01'), effectifsMensuelsIn: decimals([10, 10, 10, 11, 11, 11, 12, 12, 12, 10.5, 10.5, 0]) })
    expect(percentOf(r.effectif) / 100).toBe(10.9)
  })

  it('counts a part-time employee present half a month (R130-1, II)', () => {
    const r = Securite_sociale_r130_1.partDuSalarie({ ...on('2026-01-01'), quotiteIn: decimal(0.8), joursEmployesIn: integer(15), joursDuMoisIn: integer(30) })
    expect(percentOf(r.part)).toBe(40)
  })

  it('applies a threshold once reached for five consecutive years (L130-1, II)', () => {
    const crossing = (day: string, headcount: number, previous: number[]) =>
      Securite_sociale_l130_1.franchissementSeuil({ ...on(day), seuilIn: decimal(11), effectifAnneeIn: decimal(headcount), effectifsCinqAnneesPrecedentesIn: decimals(previous) })
    expect(crossing('2026-01-01', 12, [11, 11, 11, 12, 12])).toMatchObject({ seuilAtteintCetteAnnee: true, seuilPrisEnCompte: true })
    expect(crossing('2026-01-01', 12, [9, 11, 11, 12, 12])).toMatchObject({ seuilAtteintCetteAnnee: true, seuilPrisEnCompte: false })
    expect(crossing('2026-01-01', 10, [11, 11, 11, 12, 12]).seuilAtteintCetteAnnee).toBe(false)
    expect(textInForce(Securite_sociale_l130_1, '2019-12-31')).toBeNull()
  })
})

describe('taxe sur les salaires (CGI art. 231, 231 A, 1679, 1679 A)', () => {
  it('gives the limits of each year since 2019 (art. 231, 2 bis)', () => {
    const expected: Record<number, [number, number, string]> = {
      2019: [7_924, 15_822, 'LEGIARTI000038687036'],
      2020: [8_004, 15_981, 'LEGIARTI000042159738'],
      2021: [8_020, 16_013, 'LEGIARTI000043662490'],
      2022: [8_133, 16_237, 'LEGIARTI000045764651'],
      2023: [8_573, 17_114, 'LEGIARTI000048684800'],
      2024: [8_985, 17_936, 'LEGIARTI000049641628'],
      2025: [9_147, 18_259, 'LEGIARTI000051764961'],
      2026: [9_229, 18_423, 'LEGIARTI000054370158'],
    }
    for (const [y, [low, high, id]] of Object.entries(expected)) {
      const r = Cgi_231.seuils({ millesimeIn: integer(Number(y)) })
      expect([r.seuilsConnus, cents(r.seuilBas), cents(r.seuilHaut)]).toEqual([true, eur(low), eur(high)])
      expect(r.texte.tag === 'AucunTexte' ? null : Cgi_231.versions[r.texte.tag].source).toBe(id)
    }
    expect(Cgi_231.seuils({ millesimeIn: integer(2018) }).seuilsConnus).toBe(false)
    expect(Cgi_231.seuils({ millesimeIn: integer(2027) }).seuilsConnus).toBe(false)
  })

  const individual = (year: number, territory: Cgi_231.Territoire = Cgi_231.Territoire.Metropole(null)) =>
    Cgi_231.taxeIndividuelle({ millesimeIn: integer(year), territoireIn: territory, remunerationAnnuelleIn: m(30_000) })

  it('taxes 30 000 € of 2026 at 4,25 %, 8,50 % and 13,60 %', () => {
    // 9 229 x 4,25 % + 9 194 x 8,50 % + 11 577 x 13,60 % = 392,23 + 781,49 + 1 574,47.
    const r = individual(2026)
    expect([percentOf(r.tauxNormal), cents(r.baseTauxNormal), cents(r.basePremierTauxMajore), cents(r.baseSecondTauxMajore), cents(r.taxe)]).toEqual([4.25, eur(9_229), eur(9_194), eur(11_577), eur(2_748.19)])
  })

  it('applies one reduced rate overseas (art. 231, 5)', () => {
    const antilles = individual(2026, Cgi_231.Territoire.GuadeloupeMartiniqueReunion(null))
    expect([percentOf(antilles.tauxNormal), cents(antilles.basePremierTauxMajore), cents(antilles.taxe)]).toEqual([2.95, 0, eur(885)])
    const guyane = individual(2026, Cgi_231.Territoire.GuyaneMayotte(null))
    expect([percentOf(guyane.tauxNormal), cents(guyane.baseSecondTauxMajore), cents(guyane.taxe)]).toEqual([2.55, 0, eur(765)])
  })

  it('makes liable above 10 % of receipts without right to deduct, except within the VAT franchise (art. 231, 1)', () => {
    const liability = (total: number, nonDeductible: number, franchise: boolean) =>
      Cgi_231.assujettissement({ ...on('2026-06-30'), recettesTotalesIn: m(total), recettesSansDroitADeductionIn: m(nonDeductible), dansLimitesFranchiseIn: franchise })
    const r = liability(100_000, 25_000, false)
    expect([r.redevable, percentOf(r.rapport)]).toEqual([true, 25])
    expect(liability(100_000, 10_000, false).redevable).toBe(false)
    expect(liability(30_000, 30_000, true)).toMatchObject({ redevable: false, exonerationFranchise: true })
  })

  it('applies the franchise of 1 200 € and the décote up to 2 040 € (art. 1679)', () => {
    const relief = (tax: number) => Cgi_1679.liquidation({ ...on('2026-06-30'), montantAnnuelIn: m(tax) })
    expect([relief(1_200).franchise, cents(relief(1_200).taxeDue)]).toEqual([true, 0])
    // (2 040 - 1 600) x 3/4 = 330.
    const r = relief(1_600)
    expect([r.franchise, cents(r.decote), cents(r.taxeDue)]).toEqual([false, eur(330), eur(1_270)])
    expect(textInForce(Cgi_1679, '2026-06-30')?.text?.source).toBe('LEGIARTI000026950015')
    expect([cents(relief(2_040.01).decote), cents(relief(2_040.01).taxeDue)]).toEqual([0, eur(2_040.01)])
  })

  it('gives the abatement of associations for each year (art. 1679 A)', () => {
    const expected: Record<number, [number, string]> = {
      2018: [20_507, 'LEGIARTI000037100453'],
      2019: [20_835, 'LEGIARTI000038686407'],
      2020: [21_044, 'LEGIARTI000042160214'],
      2021: [21_086, 'LEGIARTI000043662848'],
      2022: [21_381, 'LEGIARTI000045764814'],
      2023: [22_535, 'LEGIARTI000047623343'],
      2024: [23_616, 'LEGIARTI000049641164'],
      2025: [24_041, 'LEGIARTI000053278878'],
      2026: [24_256, 'LEGIARTI000054373070'],
    }
    const abatement = (year: number, tax: number) => Cgi_1679_a.abattement({ millesimeIn: integer(year), taxeIn: m(tax) })
    for (const [y, [amount, id]] of Object.entries(expected)) {
      const r = abatement(Number(y), 30_000)
      expect([r.montantConnu, cents(r.abattement), cents(r.taxeExigible)]).toEqual([true, eur(amount), eur(30_000 - amount)])
      expect(r.texte.tag === 'AucunTexte' ? null : Cgi_1679_a.versions[r.texte.tag].source).toBe(id)
    }
    expect(cents(abatement(2026, 20_000).taxeExigible)).toBe(0)
    expect(abatement(2027, 30_000).montantConnu).toBe(false)
  })

  const member = (day: string, liableOnItsOwn: boolean, deductible: Money, taxable: Money) =>
    Cgi_231_a.exonerationMembre({ ...on(day), redevableHorsAssujettiUniqueIn: liableOnItsOwn, chiffreAffairesOuvrantDroitADeductionIn: deductible, chiffreAffairesImposableIn: taxable })

  it('exempts the member of a VAT group at 90 % of deductible turnover, from 16 February 2025 (art. 231 A)', () => {
    expect(member('2026-06-30', false, m(90), m(100)).exoneration).toBe(true)
    expect(member('2026-06-30', false, m(89.99), m(100)).exoneration).toBe(false)
    expect(member('2026-06-30', true, m(95), m(100)).exoneration).toBe(false)
    expect(textInForce(Cgi_231_a, '2025-02-15')).toBeNull()
  })

  it('gives the first day of art. 231 A', () => {
    const r = member('2025-02-16', false, 3_000_000_000n, 3_000_000_000n)
    expect([isoDate(r.premierJour), r.exoneration]).toEqual(['2025-02-16', true])
    expect(isoDate(member('2026-12-13', false, 3_000_000_000n, 3_000_000_000n).premierJour)).toBe('2025-02-16')
  })
})

/** Withholding at the default rate (CGI art. 204 H, III). */
function withholding(day: string, base: number, input: { territory?: Cgi_204_h.Territoire; periodMonths?: number; halfMonthlyMinimumWageCents?: number } = {}) {
  return Cgi_204_h.tauxNeutre({
    ...on(day),
    territoireIn: input.territory ?? Cgi_204_h.Territoire.Metropole(null),
    baseIn: money(base),
    proportionPeriodeIn: decimal(input.periodMonths ?? 1),
    contratCourtIn: input.halfMonthlyMinimumWageCents !== undefined,
    demiSmicMensuelIn: money(input.halfMonthlyMinimumWageCents ?? 0),
  })
}

describe('withholding at the default rate (CGI art. 204 H, III)', () => {
  it('reads the mainland grid of each year at its first limit', () => {
    // First limit of the mainland grid and the day used: 0 % below, 0,5 % from it.
    const first: [string, number, string][] = [
      ['2019-06-30', 1_404, 'Grille2019'],
      ['2020-06-30', 1_418, 'Grille2020'],
      ['2021-06-30', 1_420, 'Grille2021'],
      ['2022-06-30', 1_440, 'Grille2022'],
      ['2023-06-30', 1_518, 'Grille2023'],
      ['2024-06-30', 1_591, 'Grille2024'],
      ['2025-06-30', 1_620, 'Grille2025'],
      ['2026-06-30', 1_635, 'Grille2026'],
    ]
    for (const [day, limit, grid] of first) {
      const below = withholding(day, eur(limit) - 1)
      expect([below.grille.tag, percentOf(below.taux), cents(below.retenue)]).toEqual([grid, 0, 0])
      const at = withholding(day, eur(limit))
      expect([at.grille.tag, percentOf(at.taux)]).toEqual([grid, 0.5])
    }
  })

  it('switches grid on 1 May in 2025 and 2026, on 1 January before', () => {
    expect(withholding('2025-04-30', eur(1_600)).grille.tag).toBe('Grille2024')
    expect(withholding('2025-05-01', eur(1_600)).grille.tag).toBe('Grille2025')
    expect(percentOf(withholding('2026-04-30', eur(1_620)).taux)).toBe(0.5)
    expect(percentOf(withholding('2026-05-01', eur(1_620)).taux)).toBe(0)
    expect(withholding('2020-12-31', eur(1_419)).grille.tag).toBe('Grille2020')
    expect(withholding('2021-01-01', eur(1_419)).grille.tag).toBe('Grille2021')
    expect(withholding('2018-12-31', eur(4_200)).grille.tag).toBe('AucuneGrille')
  })

  it('withholds 13,8 % on 4 200 € in June 2026, 43 % at the top', () => {
    const r = withholding('2026-06-30', eur(4_200))
    expect([percentOf(r.taux), cents(r.retenue)]).toEqual([13.8, eur(579.6)])
    const top = withholding('2026-06-30', eur(85_899_345.92))
    expect([percentOf(top.taux), cents(top.retenue)]).toEqual([43, eur(36_936_718.75)])
  })

  it('reads the overseas grids', () => {
    const antilles = Cgi_204_h.Territoire.GuadeloupeReunionMartinique(null)
    const guyane = Cgi_204_h.Territoire.GuyaneMayotte(null)
    const r = withholding('2026-06-30', eur(3_500), { territory: antilles })
    expect([percentOf(r.taux), cents(r.retenue)]).toEqual([7.5, eur(262.5)])
    expect(percentOf(withholding('2026-06-30', eur(3_500), { territory: guyane }).taux)).toBe(7.5)
    expect(percentOf(withholding('2026-06-30', eur(1_874.99), { territory: antilles }).taux)).toBe(0)
    expect(percentOf(withholding('2026-06-30', eur(2_007.99), { territory: guyane }).taux)).toBe(0)
  })

  it('prorates the limits to the period, and abates short contracts without proration', () => {
    const quarter = withholding('2026-06-30', eur(7_500), { periodMonths: 3 })
    expect([percentOf(quarter.taux), cents(quarter.retenue)]).toEqual([5.3, eur(397.5)])
    const short = withholding('2026-06-30', eur(2_500), { halfMonthlyMinimumWageCents: eur(700) })
    expect([cents(short.baseApresAbattement), percentOf(short.taux), cents(short.retenue)]).toEqual([eur(1_800), 1.3, eur(23.4)])
  })
})

describe('training contribution and taxe d’apprentissage by headcount', () => {
  /** The threshold of art. L6331-3 and its crossing over five years (CSS art. L130-1, II), then the contribution of art. L6331-1 or L6331-3. */
  function training(pay: Money, headcount: number, previous: number[]) {
    const seuil = Travail_l6331_3.seuilEffectif(on('2026-06-30'))
    expect([seuil.applicable, Number(seuil.seuil), seuil.regleDesCinqAns]).toEqual([true, 11, true])
    const crossing = Securite_sociale_l130_1.franchissementSeuil({ ...on('2026-06-30'), seuilIn: decimal(Number(seuil.seuil)), effectifAnneeIn: decimal(headcount), effectifsCinqAnneesPrecedentesIn: previous.map((x) => decimal(x)) })
    return Travail_l6331_3.contributionSelonEffectif({ ...on('2026-06-30'), onzeSalariesOuPlusIn: crossing.seuilPrisEnCompte, revenuActiviteIn: pay, remunerationsApprentisIn: 0n, remunerations231BisLIn: 0n })
  }
  it('reads the threshold of eleven employees and its crossing over five years', () => {
    const settled = training(m(10_000), 12, [12, 12, 12, 12, 12])
    expect([percentOf(settled.taux), cents(settled.montant)]).toEqual([1, eur(100)])
    const crossing = training(m(10_000), 12, [8, 9, 9, 10, 10])
    expect([percentOf(crossing.taux), cents(crossing.montant)]).toEqual([0.55, eur(55)])
    expect(cents(training(money(2 ** 33), 3, []).montant)).toBe(Math.round((2 ** 33 * 55) / 10_000))
  })
  it('compares the headcount of the year for the apprentices of the taxe d’apprentissage', () => {
    const seuil = Travail_l6241_1_1.seuilEffectif(on('2026-06-30'))
    expect([Number(seuil.seuil), seuil.regleDesCinqAns]).toEqual([11, false])
    const base = (headcount: number) => cents(apprenticeship('2026-06-30', { pay: 10_000, apprentices: 1_000, underEleven: headcount < Number(seuil.seuil) }).assiette)
    expect(base(10.5)).toBe(eur(9_000))
    expect(base(11)).toBe(eur(10_000))
  })
})

describe('AGIRC-ARRCO rates (agreement of 17 November 2017, circular 2019-1-DRJ)', () => {
  const pct = (p: AgircArrco.Parts) => [percentOf(p.employeur), percentOf(p.salarie)]
  it('gives the AGIRC-ARRCO rates of 2019 onwards', () => {
    const r = AgircArrco.tauxRepartis(on('2026-06-30'))
    expect(r.applicable).toBe(true)
    expect([pct(r.tranche1), pct(r.tranche2), pct(r.cegTranche1), pct(r.cegTranche2), pct(r.cet)]).toEqual([[4.72, 3.15], [12.95, 8.64], [1.29, 0.86], [1.62, 1.08], [0.21, 0.14]])
    const apec = Apec.cotisation({ ...on('2026-06-30'), remunerationIn: 0n, plafondIn: 0n })
    expect([percentOf(apec.tauxEmployeur), percentOf(apec.tauxSalarie)]).toEqual([0.036, 0.024])
    // Employer rate of tranche 1 in the réduction générale (pension and CEG): 6,01 %.
    expect(percentOf(pension('2026-06-30', 0n, false).tauxEmployeurTranche1)).toBe(6.01)
    expect(pct(pension('2019-01-01', 0n, true, pass('2019-01-01')).tauxApec)).toEqual([0, 0])
  })
  it('agrees with the amounts of the contributions', () => {
    const rates = AgircArrco.tauxRepartis(on('2026-06-30'))
    const amounts = pension('2026-06-30', m(4_005), false)
    expect(cents(amounts.employeur.tranche1)).toBe(Math.round((eur(4_005) * percentOf(rates.tranche1.employeur)) / 100))
  })
  it('has no rule before 2019', () => {
    expect(AgircArrco.tauxRepartis(on('2018-12-31')).applicable).toBe(false)
  })
})
