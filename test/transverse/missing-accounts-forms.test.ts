import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as Ca12_2025_cadre_i from '../../src/modules/Ca12_2025_cadre_i.js'
import * as Ca12_2026_cadre_i from '../../src/modules/Ca12_2026_cadre_i.js'
import * as Ca3_2025_cadre_a from '../../src/modules/Ca3_2025_cadre_a.js'
import * as Ca3_2025_cadre_b from '../../src/modules/Ca3_2025_cadre_b.js'
import * as Ca3_2026_cadre_a from '../../src/modules/Ca3_2026_cadre_a.js'
import * as Ca3_2026_cadre_b from '../../src/modules/Ca3_2026_cadre_b.js'
import * as Cgi_1655_sexies from '../../src/modules/Cgi_1655_sexies.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_220_quinquies from '../../src/modules/Cgi_220_quinquies.js'
import * as Cgi_223_i from '../../src/modules/Cgi_223_i.js'
import * as Cgi_235_ter from '../../src/modules/Cgi_235_ter.js'
import * as Cgi_279 from '../../src/modules/Cgi_279.js'
import * as Cgi_39_a from '../../src/modules/Cgi_39_a.js'
import * as Cgian2_23 from '../../src/modules/Cgian2_23.js'
import * as Cgian3_369 from '../../src/modules/Cgian3_369.js'
import * as Cgian4_41_nonies from '../../src/modules/Cgian4_41_nonies.js'
import * as Cibs_a421_49 from '../../src/modules/Cibs_a421_49.js'
import * as Cibs_d161_27 from '../../src/modules/Cibs_d161_27.js'
import * as Cibs_d421_48 from '../../src/modules/Cibs_d421_48.js'
import * as Cibs_l213_262 from '../../src/modules/Cibs_l213_262.js'
import * as Cibs_l421_108 from '../../src/modules/Cibs_l421_108.js'
import * as F2033_2025_2033_b from '../../src/modules/F2033_2025_2033_b.js'
import * as F2033_2025_2033_d from '../../src/modules/F2033_2025_2033_d.js'
import * as F2033_2026_2033_b from '../../src/modules/F2033_2026_2033_b.js'
import * as F2033_2026_2033_d from '../../src/modules/F2033_2026_2033_d.js'
import * as F2050_2025_2058_a from '../../src/modules/F2050_2025_2058_a.js'
import * as F2050_2025_2058_b from '../../src/modules/F2050_2025_2058_b.js'
import * as F2050_2026_2058_a from '../../src/modules/F2050_2026_2058_a.js'
import * as F2050_2026_2058_b from '../../src/modules/F2050_2026_2058_b.js'
import * as Loi_2008_1443_29 from '../../src/modules/Loi_2008_1443_29.js'
import * as Loi_2025_127_62 from '../../src/modules/Loi_2025_127_62.js'
import * as Lpf_a47_a_1 from '../../src/modules/Lpf_a47_a_1.js'
import * as Pcg2019_932_1 from '../../src/modules/Pcg2019_932_1.js'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Solde2572_2025_releve from '../../src/modules/Solde2572_2025_releve.js'
import * as Solde2572_2026_releve from '../../src/modules/Solde2572_2026_releve.js'
import { PCG_2019_ACCOUNT_LIST, PCG_ACCOUNT_LIST } from '../../src/plan-comptable.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, optional, percentOf, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const TODAY = '2026-12-13'
const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('prélèvement de solidarité (CGI art. 235 ter)', () => {
  const levy = (asOf: string, revenus: Cgi_235_ter.Revenus, base: number) => Cgi_235_ter.prelevementDeSolidarite({ ...on(asOf), revenusIn: revenus, assietteIn: money(base) })
  it('is 7,5 % from 2019-01-01, not before', () => {
    const r = levy('2019-01-01', Cgi_235_ter.Revenus.RevenusDuPatrimoine(null), 100_000)
    expect(percentOf(r.taux)).toBe(7.5)
    expect(cents(r.prelevement)).toBe(7_500)
    expect(textInForce(Cgi_235_ter, '2018-12-31')).toBeNull()
  })
  it('keeps amounts above 2^31 cents', () => {
    expect(cents(levy(TODAY, Cgi_235_ter.Revenus.ProduitsDePlacement(null), 3_000_000_001).prelevement)).toBe(225_000_000)
  })
})

describe('créance de report en arrière (CGI art. 220 quinquies)', () => {
  const claim = (asOf: string, profit: number, carriedBack: number) =>
    Cgi_220_quinquies.montantDeLaCreance({
      ...on(asOf),
      dateCloturePrecedentIn: date('2025-12-31'),
      beneficeImposePrecedentIn: money(profit),
      deficitReporteEnArriereIn: money(carriedBack),
      chiffreAffairesPrecedentIn: money(2_000_000_000),
      dureeExercicePrecedentIn: Cgi_219.DureeExercice.MoisEntiers(integer(12)),
      capitalEntierementLibereIn: true,
      detentionPersonnesPhysiquesIn: false,
    })
  it('is the IS paid less the IS on the profit less the deficit carried back', () => {
    const r = claim(TODAY, 100_000_000, 30_000_000)
    expect(r.applicable).toBe(true)
    expect([r.impotPaye, r.impotRecalcule, r.creance].map(cents)).toEqual([25_000_000, 17_500_000, 7_500_000])
  })
  it('keeps amounts above 2^31 cents', () => {
    const r = claim(TODAY, 10_000_000_000, 100_000_000)
    expect([cents(r.impotPaye), cents(r.creance)]).toEqual([2_500_000_000, 25_000_000])
    expect(cents(r.impotPaye) > TWO_POW_31).toBe(true)
  })
  it('has no rule before 2013-06-07', () => {
    expect(textInForce(Cgi_220_quinquies, '2013-06-06')).toBeNull()
  })
})

describe('déficits antérieurs à l’entrée dans le groupe (CGI art. 223 I)', () => {
  const imputation = (asOf: string, result: number, deficits: number) => {
    const r = Cgi_223_i.deficitsAnterieurs({ ...on(asOf), resultatDeLaSocieteIn: money(result), profitsRetranchesIn: money(0), pertesAjouteesIn: money(0), deficitsAnterieursALEntreeIn: money(deficits), abandonsProcedureIn: money(0) })
    return [cents(r.deficitImpute), cents(r.deficitsRestants)]
  }
  it('imputes them on the member’s own profit within the limit of art. 209', () => {
    expect(imputation('2020-12-31', 2_000_000_000, 3_000_000_000)).toEqual([1_050_000_000, 1_950_000_000])
    expect(imputation(TODAY, 50_000_000, 20_000_000)).toEqual([20_000_000, 0])
  })
  it('has no rule the day before 2020-12-31', () => {
    expect(textInForce(Cgi_223_i, '2020-12-30')).toBeNull()
  })
})

describe('taxes sur les véhicules (CIBS L421-108, D421-48)', () => {
  const weighted = (asOf: string, periods: [string, string, number][]) => {
    const r = Cibs_l421_108.tarifMoyen({ ...on(asOf), periodesIn: periods.map(([from, to, tariff]) => ({ premierJour: date(from), dernierJour: date(to), tarif: money(tariff) })) })
    return { days: int(r.joursAffectation), several: r.plusieursTarifs, tariff: cents(r.tarifAnnuel) }
  }
  it('weights successive tariffs by their days', () => {
    expect(weighted(TODAY, [['2026-01-01', '2026-06-30', 100_000], ['2026-07-01', '2026-12-31', 200_000]])).toEqual({ days: 365, several: true, tariff: 150_411 })
  })
  it('keeps amounts above 2^31 cents, and has no rule before 2022', () => {
    expect(weighted('2022-01-01', [['2022-01-01', '2022-12-31', 3_000_000_000]])).toEqual({ days: 365, several: false, tariff: 3_000_000_000 })
    expect(textInForce(Cibs_l421_108, '2021-12-31')).toBeNull()
  })
  const period = (asOf: string, regime: Cibs_d161_27.Regime) => {
    const p = optional(Cibs_d421_48.periodeDeclarative({ ...on(asOf), regimeIn: regime }).periode)
    return p?.tag ?? null
  }
  it('files a calendar year under the monthly regime, from 2025', () => {
    expect(period('2025-01-01', Cibs_d161_27.Regime.Mensuel(null))).toBe('AnneeCivile')
    expect(period(TODAY, Cibs_d161_27.Regime.Simplifie(null))).toBe('ExerciceComptable')
    expect(textInForce(Cibs_d421_48, '2024-12-31')).toBeNull()
  })
  it('is due in January of the next year under the monthly, quarterly and annual regimes (CIBS A421-49)', () => {
    const due = (asOf: string, regime: Cibs_a421_49.Regime, periodEnd: string) => {
      const r = Cibs_a421_49.echeanceDeclarative({ ...on(asOf), regimeIn: regime, finPeriodeIn: date(periodEnd) })
      return { january: r.derogation, from: isoDate(r.premierJourDeLEcheance), by: isoDate(r.dernierJourDeLEcheance) }
    }
    const G = Cibs_a421_49.Regime
    expect(due('2026-01-15', G.Trimestriel(null), '2025-12-31')).toEqual({ january: true, from: '2026-01-01', by: '2026-01-31' })
    expect(due('2026-01-15', G.Annuel(null), '2025-12-31')).toMatchObject({ january: true, by: '2026-01-31' })
    expect(due('2026-01-15', G.Mensuel(null), '2026-01-15').january).toBe(true)
    expect(due('2026-05-05', G.Simplifie(null), '2025-12-31').january).toBe(false)
  })
})

describe('FEC (LPF art. A47 A-1)', () => {
  it('reads separators, the direction and numbers', () => {
    const E = Lpf_a47_a_1.SeparateurDEnregistrement
    const Z = Lpf_a47_a_1.SeparateurDeZone
    const separators = (record: Lpf_a47_a_1.SeparateurDEnregistrement, field: Lpf_a47_a_1.SeparateurDeZone) => {
      const r = Lpf_a47_a_1.separateurs({ ...on(TODAY), separateurDEnregistrementIn: record, separateurDeZoneIn: field })
      return [r.enregistrementAdmis, r.zoneAdmise]
    }
    // CRLF and '|'; LF and ';'.
    expect(separators(E.RetourChariotEtFinDeLigne(null), Z.BarreVerticale(null))).toEqual([true, true])
    expect(separators(E.FinDeLigne(null), Z.AutreSeparateurDeZone(null))).toEqual([true, false])
    const S = Lpf_a47_a_1.ValeurDeSens
    const side = (asOf: string, v: Lpf_a47_a_1.ValeurDeSens) => optional(Lpf_a47_a_1.sensDuMontant({ ...on(asOf), valeurIn: v }).cote)?.tag ?? null
    expect(side('2013-08-02', S.D(null))).toBe('AuDebit')
    expect(side(TODAY, S.MoinsUn(null))).toBe('AuCredit')
    expect(side(TODAY, S.AutreValeur(null))).toBeNull()
    const value = (negative: boolean, whole: number, decimals: number, places: number) => {
      const d = Lpf_a47_a_1.valeurNumerique({ ...on(TODAY), negatifIn: negative, partieEntiereIn: integer(whole), chiffresDecimauxIn: integer(decimals), nombreDeDecimalesIn: integer(places) }).valeur
      return Number((d.num * 100n) / d.den)
    }
    // '1234,56' and '-25000000,01'.
    expect(value(false, 1234, 56, 2)).toBe(123_456)
    expect(value(true, 25_000_000, 1, 2)).toBe(-2_500_000_001)
  })
  it('has no rule before 2013-08-02', () => {
    expect(textInForce(Lpf_a47_a_1, '2013-08-01')).toBeNull()
  })
})

describe('guichet unique OSS (CGI ann. IV art. 41 nonies)', () => {
  it('gives twenty days from 2015, the end of the next month from 2021-07-01', () => {
    const last = (asOf: string) => {
      const d = optional(Cgian4_41_nonies.delaiDeDepot(on(asOf)).dernierJour)
      return d === null ? null : isoDate(d)
    }
    expect(last('2015-03-31')).toBe('2015-04-20')
    expect(last('2026-09-30')).toBe('2026-10-31')
    expect(textInForce(Cgian4_41_nonies, '2014-12-31')).toBeNull()
  })
})

describe('entrepreneur individuel (CGI art. 1655 sexies)', () => {
  it('is at the IS only by the option', () => {
    const E = Cgi_1655_sexies.Entreprise
    const tax = (asOf: string, micro: boolean, opted: boolean) => {
      const r = Cgi_1655_sexies.impositionDeLEntrepreneur({ ...on(asOf), entrepriseIn: E.EntrepreneurIndividuel(null), microIn: micro, optionExerceeIn: opted, renonciationIn: false })
      return { option: r.optionPossible, is: r.impotSurLesSocietes }
    }
    expect(tax(TODAY, false, false)).toEqual({ option: true, is: false })
    expect(tax('2022-05-15', false, true).is).toBe(true)
    expect(tax('2022-05-14', false, true)).toEqual({ option: false, is: false })
    expect(tax(TODAY, true, true).is).toBe(false)
    expect(textInForce(Cgi_1655_sexies, '2010-12-31')).toBeNull()
  })
})

describe('taxe sur les salaires: relevés (CGI ann. III art. 369)', () => {
  it('carries a relevé with each monthly payment, none admitted for December', () => {
    const P = Cgian3_369.Periodicite
    const E = Cgian3_369.Evenement
    const statement = (asOf: string, frequency: Cgian3_369.Periodicite, periodEnd: string, event: Cgian3_369.Evenement = E.Aucun(null)) => {
      const r = Cgian3_369.releveDeVersement({ ...on(asOf), periodiciteIn: frequency, finPeriodeIn: date(periodEnd), evenementIn: event })
      return { byLaw: r.releveSelonLeTexte, admitted: r.releveSelonLaDoctrine }
    }
    expect(statement(TODAY, P.Mensuelle(null), '2026-11-30')).toEqual({ byLaw: true, admitted: true })
    // BOI-TPS-TS-40, § 260 et § 270 (doctrine).
    expect(statement(TODAY, P.Mensuelle(null), '2026-12-31')).toEqual({ byLaw: true, admitted: false })
    expect(statement('2020-06-23', P.Trimestrielle(null), '2019-12-31')).toEqual({ byLaw: true, admitted: true })
    expect(statement(TODAY, P.Annuelle(null), '2026-12-31').byLaw).toBe(false)
    expect(statement(TODAY, P.Mensuelle(null), '2026-06-30', E.CessionOuCessation(date('2026-06-15'))).byLaw).toBe(false)
    expect(textInForce(Cgian3_369, '2012-12-31')).toBeNull()
  })
})

describe('contribution complémentaire à la CVAE (loi n° 2025-127, art. 62)', () => {
  it('is 47,4 % of the CVAE of 2025 only', () => {
    const c = (asOf: string, year: number, cvae: number) => Loi_2025_127_62.contributionComplementaire({ ...on(asOf), anneeCotisationIn: integer(year), cotisationIn: money(cvae) })
    const r = c('2025-02-16', 2025, 1_000_000)
    expect([r.due, cents(r.contribution), isoDate(r.dateAcompte), isoDate(r.dateLiquidation)]).toEqual([true, 474_000, '2025-09-15', '2026-05-05'])
    expect([c(TODAY, 2026, 1_000_000).due, cents(c(TODAY, 2026, 1_000_000).contribution)]).toEqual([false, 0])
    expect(cents(c(TODAY, 2025, 5_000_000_000).contribution)).toBe(2_370_000_000)
    expect(textInForce(Loi_2025_127_62, '2025-02-15')).toBeNull()
  })
})

describe('accounts named by their label (PCG art. 1121-1, 932-1)', () => {
  const roles = ['FondsCommercial', 'DepreciationDuFondsCommercial', 'ProvisionsPourPertesDeChange', 'TitresDeParticipation', 'DepreciationDesTitresDeParticipation', 'Fournisseurs', 'Clients', 'SecuriteSociale', 'AutresOrganismesSociaux', 'AutresOrganismesFinanciers', 'VirementsInternes', 'PrimesDAssurances', 'ServicesBancaires', 'AutresFraisEtCommissionsSurPrestations', 'TaxeSurLeChiffreDAffairesNonRecuperable', 'AutresChargesDeGestion', 'InteretsBancaires', 'PertesDeChangeFinancieres', 'DotationsAuxProvisionsFinancieres', 'PrestationsDeServices', 'AutresProduitsDeGestion', 'GainsDeChangeFinanciers', 'ReprisesSurProvisionsFinancieres', 'AutresFormesDeParticipation', 'DiversComptesDebiteurs', 'DiversPourboiresDonsCourants', 'RemunerationsDuPersonnel'] as const
  type Role = (typeof roles)[number]
  const labels = new Map(PCG_ACCOUNT_LIST)
  const labels2019 = new Map(PCG_2019_ACCOUNT_LIST.map((a) => [a.account, a.label]))
  /** The account of the list of the day: art. 1121-1 from 2025, art. 932-1 before. */
  const account = (role: Role, asOf: string) => {
    const r = Pcg_1121_1.compteDuRole({ ...on(asOf), roleIn: Pcg_1121_1.Role[role](null) })
    if (r.applicable) return { number: String(r.numero), label: labels.get(String(r.numero)) ?? '' }
    const o = Pcg2019_932_1.compteDuRole({ ...on(asOf), roleIn: Pcg2019_932_1.Role[role](null) })
    if (!o.applicable) return null
    return { number: String(o.numero), label: labels2019.get(String(o.numero)) ?? '' }
  }
  it('names an account of each list', () => {
    for (const asOf of ['2019-01-01', '2024-12-31', '2025-01-01', TODAY]) {
      for (const role of roles) {
        const r = account(role, asOf)
        expect(r, `${role} ${asOf}`).not.toBeNull()
        expect(r?.label, `${role} ${asOf}`).not.toBe('')
      }
    }
  })
  it('gives the numbers and the labels of the year', () => {
    expect(account('DepreciationDuFondsCommercial', TODAY)?.number).toBe('2907')
    expect(account('AutresProduitsDeGestion', TODAY)).toEqual({ number: '758', label: 'Indemnités et autres produits' })
    expect(account('AutresProduitsDeGestion', '2024-12-31')).toEqual({ number: '758', label: 'Produits divers de gestion courante' })
    expect(account('Fournisseurs', '2025-01-01')?.number).toBe('40')
    expect(account('FondsCommercial', '2018-12-31')).toBeNull()
  })
})

describe('amortissement dégressif (CGI art. 39 A; ann. II art. 23)', () => {
  it('holds the coefficients from 2001', () => {
    const coefficient = (asOf: string, life: number) => Loi_2008_1443_29.biensConcernes({ ...on(asOf), dateAcquisitionIn: date(asOf), dureeNormaleIn: decimal(life) })
    const r = coefficient('2001-01-01', 4)
    expect([r.coefficientPrevu, decimalOf(r.coefficient), decimalOf(r.tauxDegressif)]).toEqual([true, 1.25, 0.3125])
    expect(textInForce(Cgi_39_a, '2000-12-31')).not.toBeNull()
    expect(coefficient('2000-12-31', 4).coefficientPrevu).toBe(false)
    expect(textInForce(Cgi_39_a, '2000-12-30')).toBeNull()
  })
  it('gives the annuity: prorata of the first exercice, switch to straight line', () => {
    const annuity = (i: { asOf: string; cost: number; residual: number; rate: number; first: boolean; acquired: string; opening: string; yearsLeft: number; straightLine: boolean }) => {
      const r = Cgian2_23.annuiteDegressive({
        ...on(i.asOf),
        prixDeRevientIn: money(i.cost),
        valeurResiduelleIn: money(i.residual),
        tauxIn: decimal(i.rate),
        premierExerciceIn: i.first,
        dateAcquisitionIn: date(i.acquired),
        ouvertureExerciceIn: date(i.opening),
        anneesRestantesIn: decimal(i.yearsLeft),
        optionLineaireIn: i.straightLine,
      })
      return { periodMonths: int(r.moisDeLaPeriode), exerciceMonths: int(r.moisDeLExercice), declining: cents(r.annuiteDegressive), straight: cents(r.annuiteLineaire), switchAllowed: r.passageAuLineairePossible, annuity: cents(r.annuite) }
    }
    expect(annuity({ asOf: '2002-12-31', cost: 1_000_000, residual: 1_000_000, rate: 0.35, first: true, acquired: '2002-04-15', opening: '2002-01-01', yearsLeft: 5, straightLine: true }))
      .toMatchObject({ periodMonths: 9, exerciceMonths: 12, annuity: 262_500 })
    expect(annuity({ asOf: TODAY, cost: 1_000_000, residual: 200_000, rate: 0.35, first: false, acquired: '2022-04-15', opening: '2026-01-01', yearsLeft: 2, straightLine: true }))
      .toMatchObject({ declining: 70_000, straight: 100_000, switchAllowed: true, annuity: 100_000 })
    expect(annuity({ asOf: '2002-03-31', cost: 4_000_000_000, residual: 4_000_000_000, rate: 0.225, first: true, acquired: '2002-01-10', opening: '2001-04-01', yearsLeft: 10, straightLine: false }))
      .toMatchObject({ periodMonths: 3, annuity: 225_000_000 })
    expect(textInForce(Cgian2_23, '2002-03-30')).toBeNull()
  })
})

describe('taux de la restauration (CGI art. 279, m et n; CIBS L213-262)', () => {
  it('is the intermediate rate, the normal rate for alcoholic drinks', () => {
    const V = Cgi_279.VenteDeRestauration
    const cgi = (asOf: string, alcohol: boolean) => {
      const r = Cgi_279.tauxDesVentesDeRestauration({ ...on(asOf), venteIn: V.AConsommerSurPlace(null), boissonAlcooliqueIn: alcohol })
      return { normal: r.tauxNormal, rate: percentOf(r.taux) }
    }
    expect(cgi('2014-01-01', false)).toEqual({ normal: false, rate: 10 })
    expect(cgi(TODAY, true)).toEqual({ normal: true, rate: 20 })
    const O = Cibs_l213_262.Operation
    const cibs = (op: Cibs_l213_262.Operation, alcohol: boolean) => percentOf(Cibs_l213_262.tauxDeRestauration({ ...on('2027-01-01'), operationIn: op, boissonAlcooliqueIn: alcohol }).taux)
    expect(textInForce(Cibs_l213_262, '2027-01-01')?.version).toBe('Cibsl213262_2027_01_01')
    expect(cibs(O.ProduitAlimentairePrepare(null), false)).toBe(10)
    expect(cibs(O.ServiceDeRestauration(null), true)).toBe(20)
    expect(textInForce(Cgi_279, '2013-12-31')).toBeNull()
  })
})

describe('lines of the forms', () => {
  const forms = [
    { s: F2033_2025_2033_b, n: F2050_2025_2058_a, ca3a: Ca3_2025_cadre_a, ca3b: Ca3_2025_cadre_b, ca12: Ca12_2025_cadre_i },
    { s: F2033_2026_2033_b, n: F2050_2026_2058_a, ca3a: Ca3_2026_cadre_a, ca3b: Ca3_2026_cadre_b, ca12: Ca12_2026_cadre_i },
  ] as const
  it('places the provisions, parent-subsidiary dividends and taxes on 2033-B and 2058-A', () => {
    for (const { s, n } of forms) {
      const simplified = (k: keyof typeof F2033_2026_2033_b.Retraitement) => {
        const r = s.ligneDuRetraitement({ retraitementIn: s.Retraitement[k](null) })
        return { line: r.ligne.tag, addBack: r.reintegration }
      }
      const normal = (k: keyof typeof F2050_2026_2058_a.Retraitement) => {
        const r = n.ligneDuRetraitement({ retraitementIn: n.Retraitement[k](null) })
        return { line: r.ligne.tag, dont: r.dontZi ? 'ZI' : r.case2a ? '2A' : r.dontM8 ? 'M8' : null, addBack: r.reintegration }
      }
      expect(simplified('ProvisionsNonDeductibles')).toEqual({ line: 'Ligne322', addBack: true })
      expect(simplified('ReprisesDeProvisionsNonDeductibles')).toEqual({ line: 'Ligne350', addBack: false })
      expect(simplified('ProduitsDesSocietesMeres')).toEqual({ line: 'Ligne350', addBack: false })
      expect(simplified('QuotePartDeFraisEtCharges')).toEqual({ line: 'Ligne330', addBack: true })
      expect(simplified('DegrevementDImpotSurLesSocietes')).toEqual({ line: 'Ligne350', addBack: false })
      expect(simplified('TaxeSurLesActifsNonProfessionnels')).toEqual({ line: 'Ligne324', addBack: true })
      expect(normal('ProvisionsNonDeductibles')).toMatchObject({ line: 'LigneWI', addBack: true })
      expect(normal('ReprisesDeProvisionsNonDeductibles')).toMatchObject({ line: 'LigneWU', addBack: false })
      expect(normal('ProduitsDesSocietesMeres')).toEqual({ line: 'LigneXA', dont: null, addBack: false })
      expect(normal('QuotePartDeFraisEtCharges')).toMatchObject({ line: 'LigneXA', dont: '2A' })
      expect(normal('DegrevementDImpotSurLesSocietes')).toEqual({ line: 'LigneXG', dont: null, addBack: false })
      expect(normal('TaxeSurLesActifsNonProfessionnels')).toMatchObject({ line: 'LigneWQ', addBack: true })
    }
  })
  it('places disposals and imports on the CA3 and the CA12', () => {
    for (const { ca3a, ca3b, ca12 } of forms) {
      const O = ca3a.OperationParticuliere
      expect(ca3a.ligneDeLOperation({ operationIn: O.CessionDImmobilisation(null) }).ligne.tag).toBe('LigneA2')
      expect(ca3a.ligneDeLOperation({ operationIn: O.Importation(null) }).ligne.tag).toBe('LigneA4')
      expect(ca3b.ligneDeLaTvaDeductibleSurImportations({}).ligne.tag).toBe('Ligne24')
      expect(ca12.ligneDesCessionsDImmobilisations({}).ligne.tag).toBe('Ligne11')
    }
  })
  it('prints the codes of the 2572-SD of each millésime', () => {
    expect(Solde2572_2025_releve.codeDeLaLigne({ ligneIn: Solde2572_2025_releve.LigneDuReleve.RIIC24(null) }).code.tag).toBe('IIC25')
    expect(Solde2572_2026_releve.codeDeLaLigne({ ligneIn: Solde2572_2026_releve.LigneDuReleve.RIIC24(null) }).code.tag).toBe('IIC24')
    expect(Solde2572_2025_releve.codeDeLaLigne({ ligneIn: Solde2572_2025_releve.LigneDuReleve.RIIA06(null) }).code.tag).toBe('IIA07')
    expect(Solde2572_2026_releve.codeDeLaLigne({ ligneIn: Solde2572_2026_releve.LigneDuReleve.RIIIA01(null) }).code.tag).toBe('IIIA01')
    expect(Solde2572_2026_releve.codeDeLaLigne({ ligneIn: Solde2572_2026_releve.LigneDuReleve.RIVA02(null) }).code.tag).toBe('IVA02')
  })
})

describe('2058-B-SD, cadre III boxes', () => {
  it('lists the boxes of each kind', () => {
    for (const m of [F2050_2025_2058_b, F2050_2026_2058_b]) {
      const N = m.NatureDuCadreIII
      const lines = (nature: F2050_2026_2058_b.NatureDuCadreIII) => m.casesDuCadreIII({ natureIn: nature }).lignes.map((l) => ({ dotation: l.dotation.tag, reprise: l.reprise.tag }))
      expect(lines(N.CongesAPayer(null))).toEqual([{ dotation: 'CaseZV', reprise: 'CaseZW' }])
      expect(lines(N.ChargesAPayer(null))).toEqual([{ dotation: 'Case9K', reprise: 'Case9L' }, { dotation: 'Case9M', reprise: 'Case9N' }, { dotation: 'Case9P', reprise: 'Case9R' }, { dotation: 'Case9S', reprise: 'Case9T' }])
      expect(lines(N.ProvisionsPourRisquesEtCharges(null)).map((l) => l.dotation)).toEqual(['Case8X', 'Case8Z', 'Case9B'])
    }
  })
})

describe('deficits tables of the liasse', () => {
  it('names the boxes of 2033-D and 2058-B', () => {
    const names = (m: { casesDesDeficits: (i: Record<string, never>) => { cases: readonly { tag: string }[] } }) => m.casesDesDeficits({}).cases.map((c) => c.tag)
    for (const [d, b] of [[F2033_2025_2033_d, F2050_2025_2058_b], [F2033_2026_2033_d, F2050_2026_2058_b]] as const) {
      expect(names(d)).toEqual(['Case982', 'Case982Bis', 'Case982Ter', 'Case983', 'Case984', 'Case860', 'Case870'])
      expect(names(b)).toEqual(['CaseK4', 'CaseK4Bis', 'CaseK4Ter', 'CaseK5', 'CaseK6', 'CaseYJ', 'CaseYK'])
    }
  })
})

describe('2033-D-SD, cadre IV (revenu brut social)', () => {
  const EXCEPTIONAL = ['655', '643', '645', '647', '648', '641', '990', '649'] as const
  type Box = '312' | '314' | '380' | '348' | '316' | '318' | '322' | '324' | '330' | '251' | '350' | '690' | '691' | '247' | (typeof EXCEPTIONAL)[number]
  const rbs = (manager: boolean, boxes: Partial<Record<Box, number>>) => {
    const b = (k: Box) => money(boxes[k] ?? 0)
    const r = F2033_2026_2033_d.revenuBrutSocial({
      ligne312In: b('312'), ligne314In: b('314'), ligne380In: b('380'), ligne348In: b('348'),
      ligne316In: b('316'), ligne318In: b('318'), ligne322In: b('322'), ligne324In: b('324'),
      ligne330In: b('330'), ligne251In: b('251'), ligne350In: b('350'),
      deductionsExceptionnellesIn: EXCEPTIONAL.map(b),
      ligne690In: b('690'), ligne691In: b('691'),
      gerantOuAssocieDeSocieteIn: manager, ligne247In: b('247'),
    })
    return { amount: cents(r.montant), '692': cents(r.ligne692) / 100, '693': cents(r.ligne693) / 100 }
  }
  it('follows the formula of the notice', () => {
    expect(rbs(false, { '312': 3_000_000_000, '380': 1_000_000, '350': 100_000, '655': 50_000, '691': 200_000 })).toEqual({ amount: 3_000_750_000, '692': 0, '693': 30_007_500 })
    expect(rbs(true, { '314': 500_000, '316': 100_000, '247': 30_000 })).toEqual({ amount: -530_000, '692': 5_300, '693': 0 })
    // Cadre IV first appears on the millésime 2026.
    expect('revenuBrutSocial' in F2033_2025_2033_d).toBe(false)
  })

  it('takes the boxes of the 2033-B-SD the formula names, and 690 and 691 of the 2033-D-SD', () => {
    const lines = (table: string) => {
      const text = readFileSync(new URL(`../../formulaires/dgfip/2033_sd/2026/article_2033_${table}.catala_fr`, import.meta.url), 'utf8')
      return text.slice(text.indexOf('### Formulaire'), text.indexOf('### Notice'))
    }
    const printedOn = (table: string, box: string) => new RegExp(`(^|[^0-9])${box}([^0-9]|$)`, 'm').test(lines(table))
    // « + 312 (bénéfice comptable) ou - 314 (déficit comptable) + 380 [...] + 251 [...] - 350 [...] + 655 + 643 + 645 + 647 + 648 + 641 + 990 + 649 », 316 and 247 for the managers and partners of a company.
    const from2033B = ['312', '314', '380', '348', '316', '318', '322', '324', '330', '251', '350', '655', '643', '645', '647', '648', '641', '990', '649', '247'] as const
    for (const box of from2033B) expect(printedOn('b', box), box).toBe(true)
    for (const box of ['690', '691', '692', '693']) expect(printedOn('d', box), box).toBe(true)
    // Each box counts once, with the sign of the formula: a deduction of the 2033-B (655...) is added back.
    const one = (box: (typeof from2033B)[number], manager = false) => rbs(manager, { [box]: 10_000 }).amount
    expect(from2033B.filter((b) => b !== '247').map((b) => one(b))).toEqual([10_000, -10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, -10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000])
    expect([one('316', true), one('247', true), one('247')]).toEqual([0, -10_000, 0])
  })
})
