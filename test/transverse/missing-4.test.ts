import { describe, expect, it } from 'vitest'
import * as Arrete_10_13 from '../../src/modules/Arrete_2022_12_13_820130_10_13.js'
import * as Arrete_10_14 from '../../src/modules/Arrete_2022_12_13_820130_10_14.js'
import * as Arrete_10_16 from '../../src/modules/Arrete_2022_12_13_820130_10_16.js'
import * as Bpf_2026_cadre_e from '../../src/modules/Bpf_2026_cadre_e.js'
import * as Bpf_2026_cadre_f from '../../src/modules/Bpf_2026_cadre_f.js'
import * as Bpf_2026_cadre_g from '../../src/modules/Bpf_2026_cadre_g.js'
import * as Cgi_1586_septies from '../../src/modules/Cgi_1586_septies.js'
import * as Cgi_1600 from '../../src/modules/Cgi_1600.js'
import * as Cgi_1770_duodecies from '../../src/modules/Cgi_1770_duodecies.js'
import * as Cgi_286 from '../../src/modules/Cgi_286.js'
import * as Cgi_299_quater from '../../src/modules/Cgi_299_quater.js'
import * as Cibs_a161_28 from '../../src/modules/Cibs_a161_28.js'
import * as Cibs_d161_27 from '../../src/modules/Cibs_d161_27.js'
import * as Cibs_l216_40 from '../../src/modules/Cibs_l216_40.js'
import * as Cibs_l433_103 from '../../src/modules/Cibs_l433_103.js'
import * as Cibs_l433_70 from '../../src/modules/Cibs_l433_70.js'
import * as Decret_2020_442_5 from '../../src/modules/Decret_2020_442_5.js'
import * as Decret_2020_442_6 from '../../src/modules/Decret_2020_442_6.js'
import * as Decret_2020_442_7 from '../../src/modules/Decret_2020_442_7.js'
import * as Douanes_266_nonies from '../../src/modules/Douanes_266_nonies.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, optional, textInForce, type Decimal } from '../../src/valeurs.js'

const E = 100
const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** A rate in euros per unit, in cents. */
const rateCents = (d: Decimal) => Math.round(decimalOf(d) * 100)

describe('TGAP: 2026 rates of the arrêté du 13 décembre 2022', () => {
  const N = Douanes_266_nonies.Operation
  /** The rate of the year the arrete states for an indexed rate of 266 nonies or 299 quater (art. 10-13, 10-14, 10-16), or null. */
  const stated = (asOf: string, op: Douanes_266_nonies.Operation) => {
    for (const m of [Arrete_10_13, Arrete_10_14, Arrete_10_16]) {
      const r = m.tarifDeLAnnee({ ...on(asOf), operationIn: op })
      if (r.constate) return rateCents(r.tarif)
    }
    return null
  }

  it('storage on 2026-01-31: 66,20 € per tonne, given', () => {
    const r = Douanes_266_nonies.tarifTgap({ ...on('2026-01-31'), operationIn: N.StockageAutre(null) })
    expect(r.prevu).toBe(true)
    expect(10 * rateCents(r.quotite)).toBe(65_000)
    expect(r.tarifDonne).toBe(false)
    expect(stated('2026-01-31', N.StockageAutre(null))).toBe(6620)
    expect(Arrete_10_13.tarifDeLAnnee({ ...on('2026-01-31'), operationIn: N.StockageAutre(null) }).constate).toBe(true)
  })
  it('2025 rate stays the one of 266 nonies', () => {
    const r = Douanes_266_nonies.tarifTgap({ ...on('2025-12-31'), operationIn: N.StockageAutre(null) })
    expect(r.tarifDonne).toBe(true)
    expect(rateCents(r.quotite)).toBe(6500)
  })
  it('B table under 299 quater from 2026-03-31, amounts above 2^31 cents', () => {
    const rate = (op: Cgi_299_quater.Operation, nonies: Douanes_266_nonies.Operation) => {
      const r = Cgi_299_quater.tarifTgap({ ...on('2026-03-31'), operationIn: op })
      const s = r.prevu && !r.tarifDonne ? stated('2026-03-31', nonies) : null
      return { given: r.tarifDonne || s !== null, rate: s ?? rateCents(r.quotite), unit: r.unite.tag }
    }
    const dust = rate(Cgi_299_quater.Operation.Poussieres(null), N.Poussieres(null))
    expect(dust).toMatchObject({ given: true, rate: 31_780 })
    expect(100_000 * dust.rate).toBe(3_178_000_000)
    const mercury = rate(Cgi_299_quater.Operation.Mercure(null), N.Mercure(null))
    expect(mercury).toEqual({ given: true, rate: 122_291, unit: 'Kilogramme' })
    expect(100_000 * dust.rate + 2 * mercury.rate).toBe(3_178_000_000 + 244_582)
  })
  it('2027: no arrêté rate, indexed rate not given', () => {
    const r = Cgi_299_quater.tarifTgap({ ...on('2027-01-01'), operationIn: Cgi_299_quater.Operation.Poussieres(null) })
    expect(r.tarifDonne).toBe(false)
    expect(stated('2027-01-01', N.Poussieres(null))).toBeNull()
  })
})

describe('TGAP: components of the operations', () => {
  const N = Douanes_266_nonies.Operation
  const nonies = (asOf: string, op: Douanes_266_nonies.Operation) => Douanes_266_nonies.composantesDeLOperation({ ...on(asOf), operationIn: op }).composantes.map((c) => c.tag)
  it('waste lines belong to reception and transfer', () => {
    expect(nonies('2026-01-31', N.StockageAutre(null))).toEqual(['ReceptionDechets', 'TransfertDechets'])
  })
  it('substances, washing products, extraction materials', () => {
    expect(nonies('2024-01-01', N.Mercure(null))).toEqual(['Emissions'])
    expect(nonies('2020-06-01', N.Lubrifiants(null))).toEqual(['Lubrifiants'])
    const washing = Cgi_299_quater.composanteDeLOperation({ ...on('2026-04-01'), operationIn: Cgi_299_quater.Operation.LessivesPlusDe30(null) })
    expect([washing.prevue, washing.composante.tag]).toEqual([true, 'Lessives'])
    // Storage is not an operation of CGI 299 quater (waste went to the CIBS on 1 March 2026).
    expect('StockageAutre' in Cgi_299_quater.Operation).toBe(false)
  })
  it('before 2018: not applicable', () => {
    expect(textInForce(Douanes_266_nonies, '2017-12-31')).toBeNull()
  })
})

describe('TGAP: instalment (décret n° 2020-442)', () => {
  type Component = { previous: number; oils?: boolean; reducedTo?: number; final?: number }
  const instalment = (asOf: string, year: number, regime: 'ReelNormal' | 'ReelSimplifie' | 'AutresCas', inflation: number, components: Component[], cessation = false) => {
    const n = Decret_2020_442_5.nombreDAcomptes({ ...on(asOf), cessationAvantLaDateDeLAcompteIn: cessation })
    const r = Decret_2020_442_6.acompte({
      ...on(asOf),
      tauxDu1BisIn: decimal(inflation),
      composantesIn: components.map((c) => ({
        montantAnneePrecedente: money(c.previous),
        porteSurLesHuiles: c.oils ?? false,
        minoree: c.reducedTo !== undefined,
        valeurMinoree: money(c.reducedTo ?? 0),
        montantFinalementDu: money(c.final ?? 0),
      })),
    })
    const v = Decret_2020_442_7.versementDeLAcompte({ ...on(asOf), anneeIn: integer(year), regimeIn: Decret_2020_442_7.Regime[regime](null) })
    return { n, r, v }
  }
  it('2025, simplified regime: one instalment by 24 October, amounts above 2^31 cents', () => {
    const { n, r, v } = instalment('2025-10-01', 2025, 'ReelSimplifie', 0.02, [{ previous: 30_000_000 * E }])
    expect(int(n.nombreDAcomptes)).toBe(1)
    expect(cents(r.acompte)).toBe(3_060_000_000)
    expect([isoDate(v.dateLimite), v.dateFixee, v.modalite.tag]).toEqual(['2025-10-24', true, 'FormulaireADate'])
  })
  it('2020: oils outside the instalment, normal regime with the September return', () => {
    const { r, v } = instalment('2020-09-01', 2020, 'ReelNormal', 0, [{ previous: 1_000 * E, oils: true }, { previous: 500 * E }])
    expect(cents(r.acompte)).toBe(500 * E)
    expect(v.modalite.tag).toBe('AnnexeALaDeclarationDeSeptembre')
    expect(v.dateFixee).toBe(false)
  })
  it('reduction not admitted: penalty base', () => {
    const { r, v } = instalment('2026-10-01', 2026, 'AutresCas', 0, [{ previous: 1_000 * E, reducedTo: 500 * E, final: 601 * E }])
    const line = r.valeurs[0]!
    expect([cents(line.verse), line.minorationAdmise, cents(line.baseDesPenalites)]).toEqual([500 * E, false, 500 * E])
    expect(isoDate(v.dateLimite)).toBe('2026-10-25')
  })
  it('cessation before the instalment: none, tax established at once', () => {
    const { n } = instalment('2025-06-30', 2025, 'ReelNormal', 0, [{ previous: 1_000 * E }], true)
    expect([int(n.nombreDAcomptes), n.etablieImmediatement, int(n.delaiADefautEnJours)]).toEqual([0, true, 60])
  })
  it('before 19 April 2020: not applicable', () => {
    expect(textInForce(Decret_2020_442_6, '2020-04-18')).toBeNull()
  })
})

describe('Taxes on waste: calendar (CIBS L433-70, L433-103, D161-27, A161-28)', () => {
  it('storage, monthly regime: paid by instalments, period the month', () => {
    expect(Cibs_l433_70.paiement(on('2026-03-15')).parAcomptes).toBe(true)
    const p = Cibs_d161_27.periodeDeclarative({ ...on('2026-03-15'), regimeIn: Cibs_d161_27.Regime.Mensuel(null), periodePropreIn: false })
    expect(optional(p.periode)?.tag).toBe('MoisCivil')
    const due = Cibs_a161_28.echeanceDeclarative({
      ...on('2026-03-15'),
      regimeIn: Cibs_a161_28.Regime.MensuelOuTrimestriel(null),
      periodeIn: Cibs_a161_28.Periode.MoisCivil(null),
      finPeriodeIn: date('2026-03-31'),
      clotureExerciceIn: date('2026-03-31'),
      jourA161_29In: integer(19),
    })
    expect(optional(due.echeance)).not.toBeNull()
  })
  it('before 1 March 2026: not applicable', () => {
    expect(textInForce(Cibs_l433_103, '2026-02-28')).toBeNull()
  })
})

describe('Cash register software (CGI 286, I, 3 bis; CIBS L216-40; CGI 1770 duodecies)', () => {
  const cgi = (asOf: string, franchise293B = false, franchise293BBis = false) =>
    Cgi_286.logicielDeCaisse({ ...on(asOf), operationsSansFactureIn: true, enregistreesParLogicielOuCaisseIn: true, franchise293BIn: franchise293B, franchise293BBisIn: franchise293BBis, remboursementForfaitaireIn: false, exclusivementExonereesIn: false })
  it('2022: required, four conditions, certificate or attestation', () => {
    const r = cgi('2022-01-01')
    expect(r).toMatchObject({ obligation: true, dispense: false, certificatAdmis: true, attestationDeLEditeurAdmise: true, restitutionAuFormatDeLAdministration: false })
    expect(r.conditions.map((c) => c.tag)).toEqual(['Inalterabilite', 'Securisation', 'Conservation', 'Archivage'])
  })
  it('2025-02-16 to 2026-02-20: certificate only', () => {
    expect(cgi('2025-02-16').attestationDeLEditeurAdmise).toBe(false)
    expect(cgi('2026-02-21').attestationDeLEditeurAdmise).toBe(true)
  })
  it('from 2026-06-27: archived data in the format of the administration', () => {
    expect(cgi('2026-06-27').restitutionAuFormatDeLAdministration).toBe(true)
  })
  it('franchise 293 B exempt; 293 B bis from 2025', () => {
    expect(cgi('2026-12-19', true).obligation).toBe(false)
    expect(cgi('2024-12-31', false, true).obligation).toBe(true)
    expect(cgi('2025-01-01', false, true).dispense).toBe(true)
  })
  it('from 2027: CIBS L216-40, characteristics by decree, certificate', () => {
    expect(textInForce(Cibs_l216_40, '2027-01-01')).not.toBeNull()
    const r = Cibs_l216_40.procedes({ ...on('2027-01-01'), operationsSansFacturationIn: true, discothequeOuSpectacleSurBilletIn: true })
    expect(r).toMatchObject({ obligation: true, caracteristiquesFixeesParDecret: true, adaptees: true })
    // The publisher's attestation is no longer accepted as proof (CGI 1770 duodecies).
    expect(Cgi_1770_duodecies.amende({ ...on('2027-01-01'), logicielsNonJustifiesIn: integer(0), pointDeDepartIn: date('2027-01-01'), misEnConformiteIn: true }).attestationAdmise).toBe(false)
  })
  it('before 2022: not applicable', () => {
    expect(textInForce(Cgi_286, '2021-12-31')).toBeNull()
  })
  it('fine: 7 500 € per software, sixty days, amounts above 2^31 cents', () => {
    const fine = (n: number, complied = false) => Cgi_1770_duodecies.amende({ ...on('2026-12-19'), logicielsNonJustifiesIn: integer(n), pointDeDepartIn: date('2026-12-19'), misEnConformiteIn: complied })
    const r = fine(2)
    expect([cents(r.amendeParLogiciel), cents(r.amende), int(r.delaiEnJours), isoDate(r.finDuDelai), r.nouvelleAmendeEncourue]).toEqual([750_000, 1_500_000, 60, '2027-02-17', true])
    const many = fine(300_000, true)
    expect([cents(many.amende), many.nouvelleAmendeEncourue]).toEqual([225_000_000_000, false])
    expect(textInForce(Cgi_1770_duodecies, '2017-12-31')).toBeNull()
  })
})

describe('CVAE: rates printed on the 1329-DEF and 1329-AC (CGI 1600, III)', () => {
  it('taxe additionnelle 13,84 % in 2025, 9,23 % in 2024 and 2026', () => {
    // The rate is a number of percent (13,84).
    const rate = (year: number) => decimalOf(Cgi_1600.taxeAdditionnelleCvae({ ...on(`${year}-01-01`), cotisationIn: money(0) }).taux)
    expect(rate(2025)).toBe(13.84)
    expect(rate(2024)).toBe(9.23)
    expect(rate(2026)).toBe(9.23)
  })
})

describe('CVAE: settlement of the year (CGI art. 1586 septies, liquidation of the year)', () => {
  const settle = (input: { year: number; turnover: number; valueAdded: number; paid?: number; exemptions?: number; reduction?: number; chamberExempt?: boolean }) =>
    Cgi_1586_septies.liquidationDeLAnnee({
      anneeIn: integer(input.year),
      chiffreAffairesDeLaPeriodeIn: money(input.turnover),
      chiffreAffairesDeDouzeMoisIn: money(input.turnover),
      valeurAjouteeIn: money(input.valueAdded),
      sansPlafondIn: false,
      exonerationsIn: money(input.exemptions ?? 0),
      reductionIn: money(input.reduction ?? 0),
      valeurAjouteeIntegralementExonereeIn: false,
      taxeAdditionnelleExonereeIn: input.chamberExempt ?? false,
      acomptesCotisationIn: money(input.paid ?? 0),
      acomptesTaxeAdditionnelleIn: money(0),
      acomptesContributionComplementaireIn: money(0),
    })
  const opt = (o: Parameters<typeof optional<bigint>>[0]) => {
    const v = optional(o)
    return v === null ? null : cents(v)
  }
  it('2021: minimum, chamber tax 3,46 %, balance', () => {
    const r = settle({ year: 2021, turnover: 60_000_000 * E, valueAdded: 20_000_000 * E, paid: 10_000 * E })
    const due = cents(r.cotisationDue)
    expect(due).toBeGreaterThan(0)
    expect(due % 100).toBe(0)
    expect(opt(r.taxeAdditionnelle)).toBe(Math.round((due * 0.0346) / 100) * 100)
    expect(cents(r.solde)).toBe(Math.max(0, due - 10_000 * E))
    expect(opt(r.aPayer)).not.toBeNull()
  })
  it('2018: chamber tax rate not given by the law, no total', () => {
    const r = settle({ year: 2018, turnover: 60_000_000 * E, valueAdded: 20_000_000 * E })
    expect(opt(r.taxeAdditionnelle)).toBeNull()
    expect(opt(r.aPayer)).toBeNull()
  })
  it('2025: contribution complémentaire, exemptions and reduction deducted, amounts above 2^31 cents', () => {
    const r = settle({ year: 2025, turnover: 100_000_000 * E, valueAdded: 80_000_000 * E, exemptions: 1_000 * E, reduction: 500 * E, chamberExempt: true })
    const before = cents(r.avantReduction)
    expect(before).toBe(Math.round(80_000_000 * E * 0.0019))
    const due = cents(r.cotisationDue)
    expect(due).toBe(before - 1_500 * E)
    expect(opt(r.taxeAdditionnelle)).toBe(0)
    expect(cents(r.contributionComplementaire)).toBe(Math.round((due * 0.474) / 100) * 100)
    expect(opt(r.aPayer)).toBe(due + cents(r.contributionComplementaire))
  })
  it('2024: franchise of 63 €', () => {
    expect(cents(settle({ year: 2024, turnover: 600_000 * E, valueAdded: 100_000 * E }).cotisationDue)).toBe(0)
  })
})

describe('BPF: cadres E, F and G', () => {
  const line = (people: number, hours: number) => ({ stagiaires: integer(people), heures: decimal(hours) })
  const out = (l: { stagiaires: bigint; heures: Decimal }) => ({ people: int(l.stagiaires), hours: decimalOf(l.heures) })
  const zero = line(0, 0)

  it('E: hours rounded', () => {
    const r = Bpf_2026_cadre_e.cadreE({ deLOrganismeIn: { personnes: integer(3), heures: decimal(1200.5) }, exterieuresIn: { personnes: integer(2), heures: decimal(40.4) } })
    const o = (l: { personnes: bigint; heures: Decimal }) => ({ people: int(l.personnes), hours: decimalOf(l.heures) })
    expect(o(r.ligneOrganisme)).toEqual({ people: 3, hours: 1201 })
    expect(o(r.ligneExterieures)).toEqual({ people: 2, hours: 40 })
  })

  const frameF = (input: Partial<Record<keyof Bpf_2026_cadre_f.CadreFIn, ReturnType<typeof line>>>, specialities: [number, number, number][]) =>
    Bpf_2026_cadre_f.cadreF({
      salariesDEmployeursPrivesIn: zero, apprentisIn: zero, personnesEnRechercheDEmploiIn: zero, particuliersALeursFraisIn: zero, autresStagiairesIn: zero,
      activiteSousTraiteeIn: zero,
      rncpIn: zero, dontNiveau6A8In: zero, dontNiveau5In: zero, dontNiveau4In: zero, dontNiveau3In: zero, dontNiveau2In: zero, dontCqpSansNiveauIn: zero,
      repertoireSpecifiqueIn: zero, cqpNonEnregistreIn: zero, autresFormationsIn: zero, bilansDeCompetencesIn: zero, validationDesAcquisIn: zero,
      ...input,
      specialitesIn: specialities.map(([code, people, hours]) => ({ code: integer(code), ...line(people, hours) })),
    } as Bpf_2026_cadre_f.CadreFIn)

  it('F: totals, five main specialities and the rest', () => {
    const r = frameF(
      {
        salariesDEmployeursPrivesIn: line(10, 70.4), apprentisIn: line(2, 800), particuliersALeursFraisIn: line(3, 30),
        activiteSousTraiteeIn: line(1, 7.5),
        rncpIn: line(2, 800), dontNiveau5In: line(2, 800), autresFormationsIn: line(13, 100.4),
      },
      [[314, 2, 800], [326, 4, 40], [315, 3, 20], [312, 2, 20], [136, 2, 10.4], [100, 1, 5], [200, 1, 5]],
    )
    expect(out(r.total1)).toEqual({ people: 15, hours: 900 })
    expect(out(r.total3)).toEqual({ people: 15, hours: 900 })
    expect(out(r.total4)).toEqual({ people: 15, hours: 900 })
    expect(out(r.ligne2)).toEqual({ people: 1, hours: 8 })
    expect(r.principalesSpecialites.map((s) => int(s.code))).toEqual([314, 326, 315, 312, 136])
    expect(out(r.autresSpecialites)).toEqual({ people: 2, hours: 10 })
    expect(r.totauxEgaux).toBe(true)
    expect(r.dontInclusDansA).toBe(true)
  })
  it('F: totals that disagree', () => {
    const r = frameF({ autresStagiairesIn: line(1, 3_000_000_000) }, [])
    expect(out(r.total1).hours).toBe(3_000_000_000)
    expect(r.totauxEgaux).toBe(false)
  })
  it('G: line (5)', () => {
    expect(out(Bpf_2026_cadre_g.cadreG({ formationsConfieesIn: line(12, 84.5), produitsLigne10In: money(0) }).ligne5)).toEqual({ people: 12, hours: 85 })
  })
})
