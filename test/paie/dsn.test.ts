import { describe, expect, it } from 'vitest'
import * as Arrete_2016_02_25_106923_1 from '../../src/modules/Arrete_2016_02_25_106923_1.js'
import * as Securite_sociale_r133_14 from '../../src/modules/Securite_sociale_r133_14.js'
import * as Securite_sociale_r243_6 from '../../src/modules/Securite_sociale_r243_6.js'
import * as Arrete_2013_07_02_683422_1 from '../../src/modules/Arrete_2013_07_02_683422_1.js'
import * as Securite_sociale_l241_2_1 from '../../src/modules/Securite_sociale_l241_2_1.js'
import * as Securite_sociale_d242_3 from '../../src/modules/Securite_sociale_d242_3.js'
import * as Securite_sociale_l241_6_1 from '../../src/modules/Securite_sociale_l241_6_1.js'
import * as Securite_sociale_d241_3_1 from '../../src/modules/Securite_sociale_d241_3_1.js'
import * as Travail_l5422_9 from '../../src/modules/Travail_l5422_9.js'
import * as Ags_taux from '../../src/modules/Ags_taux.js'
import * as Travail_d2135_34 from '../../src/modules/Travail_d2135_34.js'
import * as Securite_sociale_l911_7 from '../../src/modules/Securite_sociale_l911_7.js'
import { cents, date, decimal, integer, int, isoDate, money, optional, percentOf, textInForce, type CDate, type Option } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const iso = (o: Option<CDate>) => {
  const d = optional(o)
  return d === null ? null : isoDate(d)
}

describe('socialNetAmount (arrêté du 25 février 2016, art. 1, II)', () => {
  const net = (day: string, gross: number, contributions: number, allowances = 0, health = 0) =>
    Arrete_2016_02_25_106923_1.montantNetSocial({
      ...on(day),
      sommesDuesIn: money(eur(gross)),
      indemnitesJournalieresSubrogeesIn: money(eur(allowances)),
      financementSanteL911_7In: money(eur(health)),
      cotisationsSalarialesIn: money(eur(contributions)),
    })
  it('has no montant net social before 8 February 2023', () => {
    expect(net('2023-02-07', 3_000, 700).applicable).toBe(false)
  })
  it('takes the sums due less the subrogated daily allowances and the health cover payment, less the employee contributions', () => {
    const r = net('2026-12-31', 3_265, 612.34, 400, 15)
    expect(r.applicable).toBe(true)
    expect(cents(r.sommesRetenues)).toBe(eur(2_850))
    expect(cents(r.montantNetSocial)).toBe(eur(2_237.66))
    expect(textInForce(Arrete_2016_02_25_106923_1, '2026-12-31')?.version).toBe('Arrete201602251069231_2024_06_30')
    expect(textInForce(Arrete_2016_02_25_106923_1, '2026-12-31')?.text?.source).toBe('LEGIARTI000049854119')
    expect(cents(net('2023-02-08', 3_000, 700).montantNetSocial)).toBe(eur(2_300))
  })
})

describe('exemptOvertimeNet (arrêté du 25 février 2016, art. 1, IV; CGI 154 quinquies)', () => {
  it('takes 6,8 points of CSG off the exempt hours, and none off the net taxable amount', () => {
    const r = Arrete_2016_02_25_106923_1.montantNetHeuresExonerees({ ...on('2026-12-31'), remunerationHeuresIn: money(eur(1_000)), assietteCsgIn: money(eur(982.5)), tauxCsgIn: decimal(0.092) })
    expect(cents(r.csgDeductible)).toBe(eur(66.81))
    expect(cents(r.montantNetHeures)).toBe(eur(933.19))
    expect(cents(r.csgNonDeductibleDuNetImposable)).toBe(eur(90.39))
    expect(textInForce(Arrete_2016_02_25_106923_1, '2018-12-31')).toBeNull()
  })
})

describe('contributionDueDate and dsnDeadline (CSS R243-6, R133-14)', () => {
  const due = (day: string, headcount: number, paidInSameMonth: boolean) => {
    const r = Securite_sociale_r243_6.echeanceVersement({ ...on(day), effectifIn: integer(headcount), paieMemeMoisIn: paidInSameMonth })
    return { dayOfMonth: int(r.jourDuMois), dueDate: iso(r.echeance) }
  }
  const dsn = (day: string, headcount: number, paidInSameMonth = true) => {
    const r = Securite_sociale_r133_14.echeanceDsn({ ...on(day), effectifIn: integer(headcount), paieMemeMoisIn: paidInSameMonth })
    const dueDate = iso(r.echeanceR243_6)
    const deadline = iso(r.dateLimite)
    return { dueDate, deadline, postponed: deadline !== dueDate }
  }
  it('is the 5th for 50 employees or more paid within the month, the 15th otherwise', () => {
    expect(due('2026-07-15', 50, true)).toEqual({ dayOfMonth: 5, dueDate: '2026-08-05' })
    expect(due('2026-07-15', 49, true)).toEqual({ dayOfMonth: 15, dueDate: '2026-08-15' })
    expect(due('2026-12-31', 300, false)).toEqual({ dayOfMonth: 15, dueDate: '2027-01-15' })
  })
  it('moves a deadline on a holiday or a weekend to the next working day', () => {
    expect(dsn('2024-07-31', 10)).toEqual({ dueDate: '2024-08-15', deadline: '2024-08-16', postponed: true })
    expect(dsn('2025-02-28', 10)).toEqual({ dueDate: '2025-03-15', deadline: '2025-03-17', postponed: true })
    expect(dsn('2026-07-01', 60)).toMatchObject({ deadline: '2026-08-05', postponed: false })
    expect(textInForce(Securite_sociale_r133_14, '2026-07-01')?.version).toBe('Securitesocialer13314_2026_07_01')
    expect(textInForce(Securite_sociale_r133_14, '2026-07-01')?.text?.source).toBe('LEGIARTI000054167679')
  })
  it('cites the rédactions of the décret 2026-1214, with the same deadline', () => {
    expect(dsn('2026-12-23', 10)).toEqual({ dueDate: '2027-01-15', deadline: '2027-01-15', postponed: false })
    expect(textInForce(Securite_sociale_r133_14, '2026-12-23')?.version).toBe('Securitesocialer13314_2026_12_23')
    expect(textInForce(Securite_sociale_r133_14, '2026-12-23')?.text?.source).toBe('LEGIARTI000055315251')
    expect(dsn('2027-07-01', 60)).toMatchObject({ deadline: '2027-08-05', postponed: false })
    expect(textInForce(Securite_sociale_r133_14, '2027-07-01')?.version).toBe('Securitesocialer13314_2027_07_01')
    expect(textInForce(Securite_sociale_r133_14, '2027-07-01')?.text?.source).toBe('LEGIARTI000055315451')
  })
  it('has no rule before 2024 here', () => {
    expect(textInForce(Securite_sociale_r133_14, '2023-12-31')).toBeNull()
  })
})

describe('healthContributionSplit and familyContributionSplit (CSS L241-2-1, L241-6-1)', () => {
  const smic2025 = { smicPeriodeIn: money(180_180), smic31Decembre2023In: money(174_721), smic1erJanvier2025In: money(180_180) }
  // The employer rate less the points of the reduction on every pay, and the
  // points as a complement when the reduction does not apply (D242-3, D241-3-1).
  const health = (day: string, pay: number, eligible = true) => {
    const r = Securite_sociale_l241_2_1.reductionTauxMaladie({ ...on(day), revenusActiviteIn: money(eur(pay)), ...smic2025, employeurEligibleIn: eligible })
    const line = (reduction: number) => Securite_sociale_d242_3.cotisationMaladie({ ...on(day), assietteIn: money(eur(pay)), salarieArticleL131_9In: false, reductionTauxEmployeurIn: decimal(reduction) })
    const points = percentOf(r.pointsReduction) / 100
    const full = percentOf(line(0).tauxEmployeur) / 100
    const reduced = line(points)
    const complement = r.reductionApplicable ? null : line(Number((full - points).toFixed(6)))
    const complementCents = complement ? cents(complement.cotisationEmployeur) : 0
    return {
      reductionApplies: r.reductionApplicable,
      payLimitCents: cents(r.plafondRevenus),
      reducedRate: percentOf(reduced.tauxEmployeur),
      reducedCents: cents(reduced.cotisationEmployeur),
      complementRate: complement ? percentOf(complement.tauxEmployeur) : 0,
      complementCents,
      totalCents: cents(reduced.cotisationEmployeur) + complementCents,
    }
  }
  const family = (day: string, pay: number) => {
    const r = Securite_sociale_l241_6_1.reductionTauxAllocationsFamiliales({ ...on(day), revenusActiviteIn: money(eur(pay)), ...smic2025, employeurEligibleIn: true })
    const line = (reduction: number) => Securite_sociale_d241_3_1.cotisationAllocationsFamiliales({ ...on(day), assietteIn: money(eur(pay)), reductionTauxIn: decimal(reduction) })
    const points = percentOf(r.pointsReduction) / 100
    const full = percentOf(line(0).taux) / 100
    const reduced = line(points)
    const complement = r.reductionApplicable ? null : line(Number((full - points).toFixed(6)))
    const complementCents = complement ? cents(complement.cotisation) : 0
    return {
      reductionApplies: r.reductionApplicable,
      reducedRate: percentOf(reduced.taux),
      reducedCents: cents(reduced.cotisation),
      complementRate: complement ? percentOf(complement.taux) : 0,
      complementCents,
      totalCents: cents(reduced.cotisation) + complementCents,
    }
  }
  it('puts every pay at the reduced rate, and the complement only above the limit', () => {
    expect(health('2025-06-30', 3_000)).toMatchObject({ reductionApplies: true, reducedRate: 7, reducedCents: eur(210), complementRate: 0, complementCents: 0, totalCents: eur(210) })
    expect(health('2025-06-30', 5_000)).toMatchObject({ reductionApplies: false, payLimitCents: 405_405, reducedRate: 7, reducedCents: eur(350), complementRate: 6, complementCents: eur(300), totalCents: eur(650) })
    expect(family('2025-06-30', 5_000)).toMatchObject({ reductionApplies: true, reducedRate: 3.45, reducedCents: eur(172.5), complementCents: 0 })
    expect(family('2025-06-30', 7_000)).toMatchObject({ reductionApplies: false, reducedCents: eur(241.5), complementRate: 1.8, complementCents: eur(126), totalCents: eur(367.5) })
  })
  it('gives the complement to an employer outside L241-13, II', () => {
    expect(health('2024-06-30', 2_000, false)).toMatchObject({ reductionApplies: false, reducedCents: eur(140), complementCents: eur(120) })
  })
  it('has no rule from 2026, the reductions being repealed', () => {
    expect(textInForce(Securite_sociale_l241_2_1, '2026-01-01')).toBeNull()
    expect(textInForce(Securite_sociale_l241_6_1, '2026-01-01')).toBeNull()
  })
})

describe('unemploymentInsuranceRates (C. trav. L5422-9, L3253-18)', () => {
  const rates = (day: string) => {
    const r = Travail_l5422_9.contributionEmployeur({ ...on(day), remunerationBruteIn: money(0), plafondSecuriteSocialeIn: money(0) })
    return { applicable: r.applicable, employerRate: percentOf(r.tauxEmployeur), ceilingMultiple: int(r.multiplePlafond), text: r.texteDesTaux.tag }
  }
  const ags = (day: string) => percentOf(Ags_taux.tauxCotisation(on(day)).taux)
  it('gives the rates up to four ceilings', () => {
    expect(rates('2025-04-30')).toEqual({ applicable: true, employerRate: 4.05, ceilingMultiple: 4, text: 'Reglement2019' })
    expect(ags('2025-04-30')).toBe(0.25)
    expect(rates('2026-06-30')).toMatchObject({ employerRate: 4, text: 'Reglement2024' })
    expect(ags('2026-06-30')).toBe(0.25)
    expect(ags('2024-06-30')).toBe(0.2)
    expect(ags('2023-12-31')).toBe(0.15)
    expect(textInForce(Travail_l5422_9, '2018-12-31')).toBeNull()
  })
  it('gives the employer contribution on a pay', () => {
    const r = Travail_l5422_9.contributionEmployeur({ ...on('2026-06-30'), remunerationBruteIn: money(eur(3_000)), plafondSecuriteSocialeIn: money(400_500) })
    expect(percentOf(r.tauxEmployeur)).toBe(4)
    expect(cents(r.contribution)).toBe(eur(120))
  })
})

describe('dialogueSocialContribution (C. trav. D2135-34)', () => {
  it('is 0,016 % of the pay', () => {
    const r = Travail_d2135_34.contributionDialogueSocial({ ...on('2026-12-31'), assietteIn: money(eur(2_500)) })
    expect(percentOf(r.taux)).toBe(0.016)
    expect(cents(r.contribution)).toBe(40)
    expect(textInForce(Travail_d2135_34, '2020-01-31')).not.toBeNull()
    expect(textInForce(Travail_d2135_34, '2014-12-31')).toBeNull()
  })
})

describe('healthCoverEmployerShare (CSS L911-7, III)', () => {
  const share = (day: string, total: number, employer: number) => Securite_sociale_l911_7.financementEmployeur({ ...on(day), financementTotalIn: money(eur(total)), partEmployeurIn: money(eur(employer)) })
  it('requires the employer to finance at least half', () => {
    const r = share('2026-12-31', 100, 50)
    expect(percentOf(r.partMinimale)).toBe(50)
    expect(cents(r.minimumEmployeur)).toBe(eur(50))
    expect(r.conforme).toBe(true)
    expect(share('2026-12-31', 100, 49.99).conforme).toBe(false)
    expect(textInForce(Securite_sociale_l911_7, '2015-12-31')).toBeNull()
  })
})

describe('event DSN deadlines (CSS R133-14, II; arrêté du 2 juillet 2013)', () => {
  const small = { effectifIn: integer(10), paieMemeMoisIn: true }
  const stoppage = (day: string, subrogated: boolean, opts: { withheld?: boolean; headcount?: number } = {}) => {
    const r = Securite_sociale_r133_14.signalementArret({
      dateEvenementIn: date(day),
      employeurSubrogeIn: subrogated,
      retenueMoisDebutArretIn: opts.withheld ?? true,
      effectifIn: integer(opts.headcount ?? 10),
      paieMemeMoisIn: true,
    })
    return { applicable: r.applicable, shortDeadline: r.delaiCourt, deadline: iso(r.dateLimite), monthlyDsnDeadline: iso(r.dateLimiteDsnMensuelle), previousMonthDsnDeadline: iso(r.dateLimiteDsnMoisPrecedent) }
  }
  const endOfContract = (day: string, temporary = false, askedShort = false) => {
    const r = Securite_sociale_r133_14.signalementFinContrat({ dateFinIn: date(day), missionInterimOuUsageIn: temporary, salarieDemandeDelaiCourtIn: askedShort, ...small })
    return { applicable: r.applicable, shortDeadline: r.delaiCourt, deadline: iso(r.dateLimite) }
  }

  it('work stoppage: 5 jours ouvrés when the employer is not subrogated', () => {
    expect(stoppage('2026-12-14', false)).toEqual({ applicable: true, shortDeadline: true, deadline: '2026-12-21', monthlyDsnDeadline: '2027-01-15', previousMonthDsnDeadline: null })
    expect(int(Arrete_2013_07_02_683422_1.delaiEvenements(on('2026-12-14')).joursOuvres)).toBe(5)
    expect(textInForce(Arrete_2013_07_02_683422_1, '2026-12-14')?.text?.source).toBe('LEGIARTI000027684779')
    // 25 December is a public holiday; 1 and 8 May too.
    expect(stoppage('2026-12-22', false).deadline).toBe('2026-12-30')
    expect(stoppage('2025-04-30', false).deadline).toBe('2025-05-09')
  })

  it('work stoppage: with the monthly DSN when subrogated or without deduction', () => {
    expect(stoppage('2026-03-10', true)).toMatchObject({ shortDeadline: false, deadline: '2026-04-15' })
    expect(stoppage('2026-03-10', false, { withheld: false })).toMatchObject({ shortDeadline: false, deadline: '2026-04-15' })
  })

  it('brings the previous monthly DSN forward (R133-14, I, second paragraph)', () => {
    expect(stoppage('2026-03-02', false).previousMonthDsnDeadline).toBe('2026-03-09')
    expect(stoppage('2026-03-02', false, { headcount: 60 }).previousMonthDsnDeadline).toBe('2026-03-05')
    expect(stoppage('2026-03-10', false).previousMonthDsnDeadline).toBeNull()
  })

  it('return to work: the same deadline as the start of the stoppage (R133-14, II)', () => {
    // The report is due only on a return before the expected end: a rule of
    // the DSN cahier technique, not of a legal text, so not checked here.
    expect(stoppage('2026-12-14', false)).toMatchObject({ shortDeadline: true, deadline: '2026-12-21' })
  })

  it('end of contract: 5 jours ouvrés, temporary work with the monthly DSN', () => {
    expect(endOfContract('2026-12-14')).toEqual({ applicable: true, shortDeadline: true, deadline: '2026-12-21' })
    expect(endOfContract('2026-12-14', true)).toMatchObject({ shortDeadline: false, deadline: '2027-01-15' })
    expect(endOfContract('2026-12-14', true, true).deadline).toBe('2026-12-21')
  })

  it('no rule before 2024', () => {
    expect(textInForce(Securite_sociale_r133_14, '2023-12-01')).toBeNull()
  })
})
