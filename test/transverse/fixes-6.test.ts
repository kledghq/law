import { describe, expect, it } from 'vitest'
import * as Acompte2571_2025_releve from '../../src/modules/Acompte2571_2025_releve.js'
import * as Acompte2571_2026_releve from '../../src/modules/Acompte2571_2026_releve.js'
import * as Bpf_2026_cadre_f from '../../src/modules/Bpf_2026_cadre_f.js'
import * as Bpf_2026_cadre_g from '../../src/modules/Bpf_2026_cadre_g.js'
import * as Cgi_1586_septies from '../../src/modules/Cgi_1586_septies.js'
import * as Cgi_1679_septies from '../../src/modules/Cgi_1679_septies.js'
import * as Cgi_299_quater from '../../src/modules/Cgi_299_quater.js'
import * as Douanes_266_nonies from '../../src/modules/Douanes_266_nonies.js'
import * as Travail_l3242_1 from '../../src/modules/Travail_l3242_1.js'
import { cents, date, decimal, decimalOf, integer, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const E = 100
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const opt = (o: Parameters<typeof optional<bigint>>[0]) => {
  const v = optional(o)
  return v === null ? null : cents(v)
}

describe('monthly payment of the salary (C. trav. L3242-1): last day of each month', () => {
  const payment = (asOf: string, pay: number, previous: string, paid: string, advance = false) => {
    const r = Travail_l3242_1.paiementMensuel({ ...on(asOf), salarieExcluIn: false, remunerationMensuelleIn: money(pay), acompteDemandeIn: advance, datePaiementPrecedentIn: date(previous), datePaiementIn: date(paid) })
    return { latest: isoDate(r.dernierJourAdmis), compliant: r.conforme, advance: cents(r.acompte) }
  }
  it('30 April then 31 May is monthly', () => {
    expect(payment('2026-05-31', 300_000, '2026-04-30', '2026-05-31')).toMatchObject({ latest: '2026-05-31', compliant: true })
  })
  it('28 February then 31 March; 30 April then 1 June is late; 29 April admits 29 May', () => {
    expect(payment('2026-03-31', 300_000, '2026-02-28', '2026-03-31').compliant).toBe(true)
    expect(payment('2026-06-01', 300_000, '2026-04-30', '2026-06-01').compliant).toBe(false)
    expect(payment('2026-05-31', 300_000, '2026-04-29', '2026-05-31')).toMatchObject({ latest: '2026-05-29', compliant: false })
  })
  it('31 January admits 28 February only; the advance is half the pay, above 2^31 cents', () => {
    expect(payment('2026-02-28', 3_000_000_000_000, '2026-01-31', '2026-02-28', true)).toMatchObject({ latest: '2026-02-28', advance: 1_500_000_000_000 })
  })
})

describe('CVAE settlement (CGI art. 1586 septies, liquidation of the year): two turnovers, rounding of the 1329-DEF', () => {
  const settle = (input: { year: number; turnover: number; periodTurnover?: number; valueAdded: number; wholeExempt?: boolean; paid?: number; chamberPaid?: number }) =>
    Cgi_1586_septies.liquidationDeLAnnee({
      anneeIn: integer(input.year),
      chiffreAffairesDeLaPeriodeIn: money(input.periodTurnover ?? input.turnover),
      chiffreAffairesDeDouzeMoisIn: money(input.turnover),
      valeurAjouteeIn: money(input.valueAdded),
      sansPlafondIn: false,
      exonerationsIn: money(0),
      reductionIn: money(0),
      valeurAjouteeIntegralementExonereeIn: input.wholeExempt ?? false,
      taxeAdditionnelleExonereeIn: false,
      acomptesCotisationIn: money(input.paid ?? 0),
      acomptesTaxeAdditionnelleIn: money(input.chamberPaid ?? 0),
      acomptesContributionComplementaireIn: money(0),
    })

  it('caps on the turnover of the period, rates on the turnover brought to twelve months', () => {
    // 2026, eight months: 1 000 000 € made, 1 500 000 € over twelve months. Cap 80 % x 1 000 000 €;
    // rate 0,04 % (on 1 500 000 €); E 320 €, F 132 € (degrevement 188 €), J1 132 x 9,23 % = 12,18 €: 12 €.
    const r = settle({ year: 2026, turnover: 1_500_000 * E, periodTurnover: 1_000_000 * E, valueAdded: 900_000 * E })
    expect(r.applicable).toBe(true)
    expect(cents(r.valeurAjouteeArrondie)).toBe(900_000 * E)
    expect(opt(r.plafond)).toBe(800_000 * E)
    expect(cents(r.valeurAjouteeRetenue)).toBe(800_000 * E)
    expect(decimalOf(r.taux)).toBe(0.04)
    expect([r.cotisationBrute, r.avantReduction, r.cotisationDue].map(cents)).toEqual([320 * E, 132 * E, 132 * E])
    expect(opt(r.taxeAdditionnelle)).toBe(12 * E)
    expect(opt(r.aPayer)).toBe(144 * E)
    expect(opt(r.tropVerse)).toBe(0)
    // Without the turnover of the period, the cap is on A1.
    expect(cents(settle({ year: 2026, turnover: 1_500_000 * E, valueAdded: 900_000 * E }).valeurAjouteeRetenue)).toBe(900_000 * E)
  })

  it('every box in whole euros, inputs rounded too', () => {
    const r = settle({ year: 2025, turnover: 100_000_000 * E + 49, valueAdded: 80_000_000 * E + 50, paid: 10_000 * E + 50, chamberPaid: 1_000 * E + 49 })
    const boxes = [r.valeurAjouteeArrondie, r.valeurAjouteeRetenue, r.cotisationBrute, r.avantReduction, r.cotisationDue, r.solde, r.contributionComplementaire].map(cents)
    for (const v of [...boxes, opt(r.taxeAdditionnelle) ?? 0, opt(r.aPayer) ?? 0]) expect(v % 100).toBe(0)
    expect(cents(r.valeurAjouteeArrondie)).toBe(80_000_001 * E)
    // I1 152 000 € (0,19 % of 80 000 001 €, rounded); J1 13,84 %; L1 47,4 %; balances on the rounded boxes.
    expect(cents(r.cotisationDue)).toBe(152_000 * E)
    expect(opt(r.taxeAdditionnelle)).toBe(21_037 * E)
    expect(cents(r.contributionComplementaire)).toBe(72_048 * E)
    expect(cents(r.solde)).toBe(152_000 * E - 10_001 * E)
    // J3 (chamber balance): J1 less J2 rounded (1 000 €).
    expect(opt(r.taxeAdditionnelle)! - 1_000 * E).toBe(21_037 * E - 1_000 * E)
    expect(opt(r.aPayer)).toBe(141_999 * E + 20_037 * E + 72_048 * E)
  })

  it('no minimum when the whole value added is exempt (to 2023)', () => {
    expect(cents(settle({ year: 2023, turnover: 600_000 * E, valueAdded: 0 }).cotisationDue)).toBe(63 * E)
    const r = settle({ year: 2023, turnover: 600_000 * E, valueAdded: 0, wholeExempt: true })
    expect(cents(r.cotisationDue)).toBe(0)
    expect(opt(r.taxeAdditionnelle)).toBe(0)
    const due = (exempt: boolean) => Cgi_1586_septies.cotisationDue({ ...on('2022-01-01'), chiffreAffairesIn: money(600_000 * E), cotisationIn: money(0), valeurAjouteeIntegralementExonereeIn: exempt })
    expect(due(true).minimumApplique).toBe(false)
    expect(cents(due(false).cotisationDue)).toBe(125 * E)
  })
})

describe('adjustment of the second instalment of CVAE (CGI 1679 septies)', () => {
  const adjust = (year: number, previous: number, secondReference: number, firstPaid: number) => {
    const r = Cgi_1679_septies.ajustementSecondAcompte({ ...on(`${year}-01-01`), cotisationAnneePrecedenteIn: money(previous), cotisationDeReferenceSecondAcompteIn: money(secondReference), premierAcompteVerseIn: money(firstPaid) })
    return { due: r.acomptesDus, corrected: cents(r.acompteCorrige), increase: cents(r.augmentation), decrease: cents(r.diminution), second: cents(r.secondAcompte) }
  }
  it('raises or lowers the second instalment so that the first matches the new value added', () => {
    expect(adjust(2026, 2_000 * E, 3_000 * E, 1_000 * E)).toEqual({ due: true, corrected: 1_500 * E, increase: 500 * E, decrease: 0, second: 2_000 * E })
    expect(adjust(2026, 3_000 * E, 1_000 * E, 1_500 * E)).toMatchObject({ decrease: 1_000 * E, second: 0 })
  })
  it('nothing when no instalment is due; above 2^31 cents; no rule from 2030', () => {
    expect(adjust(2026, 1_500 * E, 3_000 * E, 0).second).toBe(0)
    expect(adjust(2021, 8_589_934_592, 8_589_934_592, 2_147_483_648).second).toBe(6_442_450_944)
    expect(textInForce(Cgi_1679_septies, '2030-01-01')).toBeNull()
    expect(textInForce(Cgi_1679_septies, '2013-01-01')).toBeNull()
  })
})

describe('components of the TGAP operations from 31 March 2026 (CGI 299, 299 quater)', () => {
  it('emissions keep their component; substances no longer in the table get none', () => {
    for (const asOf of ['2026-03-31', '2026-12-31']) {
      for (const op of [Cgi_299_quater.Operation.Poussieres, Cgi_299_quater.Operation.OxydesDAzote]) {
        const r = Cgi_299_quater.composanteDeLOperation({ ...on(asOf), operationIn: op(null) })
        expect(r.prevue).toBe(true)
        expect(r.composante.tag).toBe('Emissions')
      }
    }
    // Sulphur oxides are not an operation of CGI art. 299 quater.
    expect('OxydesDeSoufre' in Cgi_299_quater.Operation).toBe(false)
    expect(Douanes_266_nonies.composantesDeLOperation({ ...on('2026-03-30'), operationIn: Douanes_266_nonies.Operation.Poussieres(null) }).composantes.map((c) => c.tag)).toEqual(['Emissions'])
  })
})

describe('BPF: F-2 within F-1, cadre G and line 10 of cadre C', () => {
  const line = (people: number, hours: number) => ({ stagiaires: integer(people), heures: decimal(hours) })
  const zero = line(0, 0)
  const frameF = (subcontracted: { stagiaires: bigint; heures: ReturnType<typeof decimal> }) => Bpf_2026_cadre_f.cadreF({
    salariesDEmployeursPrivesIn: line(2, 14), apprentisIn: zero, personnesEnRechercheDEmploiIn: zero, particuliersALeursFraisIn: zero, autresStagiairesIn: zero,
    activiteSousTraiteeIn: subcontracted,
    rncpIn: zero, dontNiveau6A8In: zero, dontNiveau5In: zero, dontNiveau4In: zero, dontNiveau3In: zero, dontNiveau2In: zero, dontCqpSansNiveauIn: zero,
    repertoireSpecifiqueIn: zero, cqpNonEnregistreIn: zero, autresFormationsIn: line(2, 14), bilansDeCompetencesIn: zero, validationDesAcquisIn: zero,
    specialitesIn: [{ code: integer(326), ...line(2, 14) }],
  })
  it('line (2) does not exceed total (1)', () => {
    expect(frameF(line(1, 7)).ligne2IncluseDansTotal1).toBe(true)
    expect(frameF(line(3, 14)).ligne2IncluseDansTotal1).toBe(false)
    expect(frameF(line(2, 14.6)).ligne2IncluseDansTotal1).toBe(false)
  })
  it('cadre G: trainees required when line 10 has products, and only then', () => {
    const frameG = (entrusted: ReturnType<typeof line>, line10: number) => {
      const r = Bpf_2026_cadre_g.cadreG({ formationsConfieesIn: entrusted, produitsLigne10In: money(line10) })
      return { traineesRequired: r.stagiairesRequis, matchesLine10: r.coherentAvecLigne10 }
    }
    expect(frameG(line(4, 21), 3_000_000_000_000)).toEqual({ traineesRequired: true, matchesLine10: true })
    expect(frameG(zero, 1)).toEqual({ traineesRequired: true, matchesLine10: false })
    expect(frameG(line(4, 21), 0)).toEqual({ traineesRequired: false, matchesLine10: false })
  })
})

describe('2571-SD line B09', () => {
  it('turnover of a shipping company and its condition, both millesimes', () => {
    for (const form of [Acompte2571_2025_releve, Acompte2571_2026_releve]) {
      const b09 = (c: number) => form.ligneB09({ chiffreDAffairesIn: money(c) })
      expect(cents(b09(1_000_000_000 * E + 40).b09)).toBe(1_000_000_000 * E)
      expect(b09(1_000_000_000 * E + 40).conditionRemplie).toBe(false)
      expect(cents(b09(1_000_000_000 * E + 50).b09)).toBe(1_000_000_001 * E)
      expect(b09(1_000_000_000 * E + 50).conditionRemplie).toBe(true)
      expect(cents(b09(0).seuilB09)).toBe(1_000_000_000 * E)
      const releve = form.releveDAcompte({
        beneficeTauxNormalIn: money(0), beneficeTauxReduitIn: money(0), resultatBrevetsIn: money(0), regularisationPremierAcompteIn: money(0), imputationsIn: [],
        recettesRevenusLocatifsIn: money(0), impotDeReferenceContributionSocialeIn: money(0), regularisationContributionSocialeIn: money(0),
        contributionExceptionnelleEstimeeIn: money(0), assietteTransportMaritimeIn: money(1_000 * E), plusValueSiicIn: money(0),
      })
      expect(cents(releve.b10)).toBe(120 * E)
    }
  })
})
