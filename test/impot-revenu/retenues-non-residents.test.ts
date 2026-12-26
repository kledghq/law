import { describe, expect, it } from 'vitest'
import * as Cgi_119_bis from '../../src/modules/Cgi_119_bis.js'
import * as Cgi_1671_a from '../../src/modules/Cgi_1671_a.js'
import * as Cgi_182_a from '../../src/modules/Cgi_182_a.js'
import * as Cgi_182_a_bis from '../../src/modules/Cgi_182_a_bis.js'
import * as Cgi_182_a_ter from '../../src/modules/Cgi_182_a_ter.js'
import * as Cgi_182_b from '../../src/modules/Cgi_182_b.js'
import * as Cgi_187 from '../../src/modules/Cgi_187.js'
import * as Cgi_197_a from '../../src/modules/Cgi_197_a.js'
import * as Cgian3_38_septdecies from '../../src/modules/Cgian3_38_septdecies.js'
import * as Cgian3_41_v_bis from '../../src/modules/Cgian3_41_v_bis.js'
import * as Ras2494 from '../../src/modules/Ras2494_2026_declaration.js'
import { cents, date, decimal, integer, isoDate, money, optional, percentOf, textInForce, type Money } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

// --- CGI art. 1671 A: payment, return and the 8 € threshold -------------------

const payment = (day: string, monthCents: number, feeWithholding = false) =>
  Cgi_1671_a.versement({ dateAppreciationIn: date(day), retenuesDuMoisIn: money(monthCents), retenueDeLArticle182BIn: feeWithholding })

/** The withholding of a scope, with its payment under 1671 A (withheld, due date, transfer). */
const withPayment = (day: string, inScope: boolean, withholding: Money, otherCents = 0, feeWithholding = false) => {
  const p = Cgi_1671_a.retenueEtVersement({
    dateAppreciationIn: date(day),
    dansLeChampIn: inScope,
    retenuesDuMoisIn: money(cents(withholding) + otherCents),
    retenueDeLArticle182BIn: feeWithholding,
  })
  const due = optional(p.dateLimite)
  return { withheld: p.operee, dueDate: due === null ? null : isoDate(due), byTransfer: p.parVirement }
}

describe('Cgi_1671_a.versement (CGI art. 1671 A)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_1671_a, '2017-12-31')).toBeNull()
  })
  it('is due on the 15th of the month after the calendar quarter of the payment', () => {
    const r = payment('2022-01-01', 10_000)
    expect(isoDate(r.dateLimite)).toBe('2022-04-15')
    expect(r.operee).toBe(true)
    expect(r.parVirement).toBe(false)
    expect(textInForce(Cgi_1671_a, '2022-01-01')?.version).toBe('Cgi1671a2022_01_01')
    expect(textInForce(Cgi_1671_a, '2022-01-01')?.text?.source).toBe('LEGIARTI000044981619')
    expect(isoDate(payment('2026-03-31', 10_000).dateLimite)).toBe('2026-04-15')
    expect(isoDate(payment('2026-04-01', 10_000).dateLimite)).toBe('2026-07-15')
    expect(isoDate(payment('2026-12-31', 10_000).dateLimite)).toBe('2027-01-15')
  })
  it('is paid by transfer to the Treasury from 2026-02-21', () => {
    expect(payment('2026-02-20', 10_000).parVirement).toBe(false)
    expect(payment('2026-02-21', 10_000).parVirement).toBe(true)
    expect(textInForce(Cgi_1671_a, '2026-02-21')).toMatchObject({ version: 'Cgi1671a2026_02_21', text: { source: 'LEGIARTI000053546848' } })
  })
  it('is neither withheld nor paid when the month does not exceed 8 €', () => {
    expect(payment('2026-06-15', 800).operee).toBe(false)
    expect(payment('2026-06-15', 801).operee).toBe(true)
    expect(payment('2026-06-15', TWO_POW_31 + 1).operee).toBe(true)
  })
})

// --- CGI art. 182 B: fees, royalties, services --------------------------------

type FeeKind = 'ActiviteNonCommerciale' | 'ProduitsDeLaPropriete' | 'Prestations' | 'PrestationsSportives' | 'AutreSomme'
type Territory = 'Cooperatif' | 'NonCooperatifDu2DuDeuxBis' | 'NonCooperatif'
interface FeeFacts {
  day: string
  kind: FeeKind
  grossCents: number
  euEeaCompany?: boolean
  territory?: Territory
  salary?: boolean
  payerProof?: boolean
  payerActiveInFrance?: boolean
  noPermanentEstablishmentInFrance?: boolean
  otherMonthWithholdingCents?: number
}

const fee = (f: FeeFacts) => {
  const r = Cgi_182_b.retenue({
    dateAppreciationIn: date(f.day),
    natureIn: Cgi_182_b.Nature[f.kind](null),
    debiteurExercantEnFranceIn: f.payerActiveInFrance ?? true,
    sansInstallationPermanenteEnFranceIn: f.noPermanentEstablishmentInFrance ?? true,
    montantBrutIn: money(f.grossCents),
    salaireIn: f.salary ?? false,
    personneMoraleNonTransparenteIn: f.euEeaCompany ?? false,
    siegeDansLUnionAvecConventionIn: f.euEeaCompany ?? false,
    territoireIn: Cgi_182_b.Territoire[f.territory ?? 'Cooperatif'](null),
    preuveDuDebiteurIn: f.payerProof ?? false,
  })
  return {
    applicable: r.applicable,
    inScope: r.dansLeChamp,
    basisCents: cents(r.base),
    ratePercent: percentOf(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    ...withPayment(f.day, r.dansLeChamp, r.retenue, f.otherMonthWithholdingCents, true),
  }
}

describe('Cgi_182_b.retenue (CGI art. 182 B) with CGI art. 1671 A', () => {
  const services = { kind: 'Prestations' as const, grossCents: 100_000 }
  it('has no rule before 2022-05-07', () => {
    expect(textInForce(Cgi_182_b, '2022-05-06')).toBeNull()
  })
  it('has no rate before 2023 but for sports (the 219 rate is written from 2023)', () => {
    expect(fee({ ...services, day: '2022-12-31' }).applicable).toBe(false)
    expect(fee({ kind: 'PrestationsSportives', grossCents: 100_000, day: '2022-12-31', salary: true })).toMatchObject({ applicable: true, ratePercent: 15, withholdingCents: 15_000 })
  })
  it('withholds the 219 normal rate on services used in France', () => {
    expect(fee({ ...services, day: '2023-01-01' })).toMatchObject({ applicable: true, inScope: true, basisCents: 100_000, ratePercent: 25, withholdingCents: 25_000, final: false, withheld: true, dueDate: '2023-04-15', byTransfer: false })
    expect(textInForce(Cgi_182_b, '2023-01-01')).toMatchObject({ version: 'Cgi182b2022_05_07', text: { source: 'LEGIARTI000045765660' } })
  })
  it('follows 1671 A on both sides of 2026-02-21', () => {
    expect(fee({ ...services, day: '2026-02-20' }).byTransfer).toBe(false)
    expect(fee({ ...services, day: '2026-02-21' })).toMatchObject({ byTransfer: true, dueDate: '2026-04-15' })
  })
  it('takes 10 % off the base for an EU or EEA company in a cooperative State', () => {
    expect(fee({ kind: 'ProduitsDeLaPropriete', grossCents: 100_000, day: '2026-06-15', euEeaCompany: true })).toMatchObject({ basisCents: 90_000, withholdingCents: 22_500 })
    expect(fee({ kind: 'ProduitsDeLaPropriete', grossCents: 100_000, day: '2026-06-15', euEeaCompany: true, territory: 'NonCooperatifDu2DuDeuxBis' })).toMatchObject({ basisCents: 100_000, ratePercent: 25 })
  })
  it('withholds 75 % (final) in a non-cooperative State, unless the payer proves otherwise or it is a salary', () => {
    expect(fee({ kind: 'ActiviteNonCommerciale', grossCents: 100_000, day: '2026-06-15', territory: 'NonCooperatif' })).toMatchObject({ ratePercent: 75, withholdingCents: 75_000, final: true })
    expect(fee({ kind: 'ActiviteNonCommerciale', grossCents: 100_000, day: '2026-06-15', territory: 'NonCooperatif', payerProof: true })).toMatchObject({ ratePercent: 25, final: false })
    expect(fee({ kind: 'PrestationsSportives', grossCents: 100_000, day: '2026-06-15', territory: 'NonCooperatif', salary: true }).ratePercent).toBe(15)
  })
  it('applies the 8 € monthly threshold of 1671 A', () => {
    expect(fee({ kind: 'Prestations', grossCents: 3_200, day: '2026-06-15' })).toMatchObject({ withholdingCents: 800, withheld: false, dueDate: null })
    expect(fee({ kind: 'Prestations', grossCents: 3_204, day: '2026-06-15' })).toMatchObject({ withholdingCents: 801, withheld: true, dueDate: '2026-07-15' })
    expect(fee({ kind: 'Prestations', grossCents: 3_200, day: '2026-06-15', otherMonthWithholdingCents: 1 }).withheld).toBe(true)
  })
  it('leaves out other sums and beneficiaries with an installation in France', () => {
    expect(fee({ kind: 'AutreSomme', grossCents: 100_000, day: '2026-06-15' })).toMatchObject({ inScope: false, withholdingCents: 0, withheld: false, dueDate: null })
    expect(fee({ ...services, day: '2026-06-15', noPermanentEstablishmentInFrance: false }).inScope).toBe(false)
    expect(fee({ ...services, day: '2026-06-15', payerActiveInFrance: false }).inScope).toBe(false)
  })
  it('computes amounts above 2^31 cents', () => {
    expect(fee({ kind: 'Prestations', grossCents: 3_000_000_001, day: '2026-06-15' })).toMatchObject({ basisCents: 3_000_000_001, withholdingCents: 750_000_000 })
    expect(fee({ kind: 'Prestations', grossCents: 2 * TWO_POW_31, day: '2026-06-15', euEeaCompany: true }).basisCents).toBe(Math.round(2 * TWO_POW_31 * 0.9))
  })
})

// --- CGI art. 182 A bis: artists ----------------------------------------------

interface ArtistFacts {
  day: string
  grossCents: number
  salary?: boolean
  nonCooperativeState?: boolean
  payerProof?: boolean
  artisticPerformanceInFrance?: boolean
}

const artist = (f: ArtistFacts) => {
  const r = Cgi_182_a_bis.retenue({
    dateAppreciationIn: date(f.day),
    prestationArtistiqueEnFranceIn: f.artisticPerformanceInFrance ?? true,
    debiteurExercantEnFranceIn: true,
    sansInstallationPermanenteEnFranceIn: true,
    montantBrutIn: money(f.grossCents),
    salaireIn: f.salary ?? false,
    etatNonCooperatifIn: f.nonCooperativeState ?? false,
    preuveDuDebiteurIn: f.payerProof ?? false,
  })
  return {
    applicable: r.applicable,
    inScope: r.dansLeChamp,
    basisCents: cents(r.base),
    ratePercent: percentOf(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    ...withPayment(f.day, r.dansLeChamp, r.retenue),
  }
}

describe('Cgi_182_a_bis.retenue (CGI art. 182 A bis) with CGI art. 1671 A', () => {
  it('has no rule before 2020-12-31', () => {
    expect(textInForce(Cgi_182_a_bis, '2020-12-30')).toBeNull()
  })
  it('withholds 15 % after a 10 % allowance, due by the 15th after the quarter', () => {
    expect(artist({ day: '2020-12-31', grossCents: 100_000 })).toMatchObject({ inScope: true, basisCents: 90_000, ratePercent: 15, withholdingCents: 13_500, withheld: true, dueDate: '2021-01-15' })
    expect(textInForce(Cgi_182_a_bis, '2020-12-31')?.version).toBe('Cgi182abis2020_12_31')
    expect(artist({ day: '2026-05-02', grossCents: 100_000, salary: true })).toMatchObject({ withholdingCents: 13_500, dueDate: '2026-07-15', byTransfer: true })
  })
  it('withholds 75 % in a non-cooperative State, but not on salaries nor with the payer proof', () => {
    expect(artist({ day: '2026-06-15', grossCents: 100_000, nonCooperativeState: true })).toMatchObject({ ratePercent: 75, withholdingCents: 67_500, final: true })
    expect(artist({ day: '2026-06-15', grossCents: 100_000, nonCooperativeState: true, salary: true }).ratePercent).toBe(15)
    expect(artist({ day: '2026-06-15', grossCents: 100_000, nonCooperativeState: true, payerProof: true }).ratePercent).toBe(15)
  })
  it('leaves out other sums', () => {
    expect(artist({ day: '2026-06-15', grossCents: 100_000, artisticPerformanceInFrance: false })).toMatchObject({ inScope: false, basisCents: 0, withheld: false })
  })
  it('computes amounts above 2^31 cents', () => {
    expect(artist({ day: '2026-06-15', grossCents: 4_000_000_010 })).toMatchObject({ basisCents: 3_600_000_009, withholdingCents: 540_000_001 })
  })
})

// --- CGI art. 119 bis, 2 at the rate of CGI art. 187 ---------------------------

interface DividendFacts {
  day: string
  grossCents: number
  beneficiary: 'PersonneMorale' | 'PersonnePhysique'
  beneficiaryAbroad: boolean
  beneficialOwnerAbroad?: boolean
  foreignInvestmentFund?: boolean
  nonCooperativeState?: boolean
  article111aSums?: boolean
  ventureCapitalExemptDistribution?: boolean
  distributedIncome?: boolean
}

const dividend = (f: DividendFacts) => {
  const r = Cgi_119_bis.retenueSurLesProduitsDistribues({
    dateAppreciationIn: date(f.day),
    produitsDesArticles108A117BisIn: f.distributedIncome ?? true,
    montantBrutIn: money(f.grossCents),
    beneficiaireHorsDeFranceIn: f.beneficiaryAbroad,
    beneficiaireEffectifHorsDeFranceIn: f.beneficialOwnerAbroad ?? f.beneficiaryAbroad,
    organismeDePlacementCollectifEtrangerIn: f.foreignInvestmentFund ?? false,
    payeDansUnEtatNonCooperatifIn: f.nonCooperativeState ?? false,
    sommesDuADeLArticle111In: f.article111aSums ?? false,
    distributionDeSocieteDeCapitalRisqueIn: f.ventureCapitalExemptDistribution ?? false,
    beneficiaireIn: Cgi_187.Beneficiaire[f.beneficiary](null),
    produitIn: Cgi_187.Produit.AutresRevenus(null),
    preuveDuDebiteurIn: false,
  })
  return { applicable: r.applicable, inScope: r.dansLeChamp, ratePercent: percentOf(r.taux), withholdingCents: cents(r.retenue) }
}

describe('Cgi_119_bis.retenueSurLesProduitsDistribues (CGI art. 119 bis, 2 and 187)', () => {
  const pp = { grossCents: 100_000, beneficiary: 'PersonnePhysique' as const, beneficiaryAbroad: true }
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_119_bis, '2017-12-31')).toBeNull()
  })
  it('withholds 12,8 % on dividends paid to a non-resident natural person', () => {
    expect(dividend({ ...pp, day: '2018-01-01' })).toMatchObject({ applicable: true, inScope: true, ratePercent: 12.8, withholdingCents: 12_800 })
    expect(textInForce(Cgi_119_bis, '2018-01-01')?.version).toBe('Cgi119bis2018_01_01')
    expect(textInForce(Cgi_187, '2018-01-01')?.text?.source).toBe('LEGIARTI000036427428')
  })
  it('has no rate for a legal person before 2023 (219 not written), then 25 %', () => {
    expect(dividend({ ...pp, beneficiary: 'PersonneMorale', day: '2022-12-31' }).applicable).toBe(false)
    expect(dividend({ ...pp, beneficiary: 'PersonneMorale', day: '2023-01-01' })).toMatchObject({ applicable: true, ratePercent: 25, withholdingCents: 25_000 })
  })
  it('looks at the beneficial owner from 2025-02-16', () => {
    const viaResident = { ...pp, beneficiaryAbroad: false, beneficialOwnerAbroad: true }
    expect(dividend({ ...viaResident, day: '2025-02-15' })).toMatchObject({ inScope: false, withholdingCents: 0 })
    expect(dividend({ ...viaResident, day: '2025-02-16' })).toMatchObject({ inScope: true, withholdingCents: 12_800 })
    expect(textInForce(Cgi_119_bis, '2025-02-16')?.version).toBe('Cgi119bis2025_02_16')
  })
  it('leaves out residents, but not payments in a non-cooperative State (75 %)', () => {
    expect(dividend({ ...pp, beneficiaryAbroad: false, day: '2026-06-15' })).toMatchObject({ inScope: false, ratePercent: 0, withholdingCents: 0 })
    expect(dividend({ ...pp, beneficiaryAbroad: false, nonCooperativeState: true, day: '2026-06-15' })).toMatchObject({ inScope: true, ratePercent: 75, withholdingCents: 75_000 })
  })
  it('leaves out foreign funds, advances of 111 a and exempt venture capital distributions', () => {
    expect(dividend({ ...pp, foreignInvestmentFund: true, day: '2026-06-15' }).inScope).toBe(false)
    expect(dividend({ ...pp, article111aSums: true, day: '2026-06-15' }).inScope).toBe(false)
    expect(dividend({ ...pp, ventureCapitalExemptDistribution: true, day: '2026-06-15' }).inScope).toBe(false)
    expect(dividend({ ...pp, distributedIncome: false, day: '2026-06-15' }).inScope).toBe(false)
  })
  it('computes amounts above 2^31 cents', () => {
    expect(dividend({ ...pp, grossCents: 5_000_000_003, day: '2026-06-15' }).withholdingCents).toBe(640_000_000)
  })
})

describe('Cgi_1671_a.versement, versions before 2022 (CGI art. 1671 A)', () => {
  it('is held from 2018 and covers 182 B under 8 € only from 2020-12-31', () => {
    const r = payment('2018-01-01', 500)
    expect(r.operee).toBe(false)
    expect(isoDate(r.dateLimite)).toBe('2018-04-15')
    expect(textInForce(Cgi_1671_a, '2018-01-01')).toMatchObject({ version: 'Cgi1671a2016_01_01', text: { source: 'LEGIARTI000030752181' } })
    expect(payment('2020-12-30', 500, true).operee).toBe(true)
    expect(payment('2020-12-31', 500, true).operee).toBe(false)
    expect(textInForce(Cgi_1671_a, '2020-12-31')).toMatchObject({ version: 'Cgi1671a2020_12_31', text: { source: 'LEGIARTI000042907704' } })
  })
})

// --- CGI art. 182 A and 197 A: salaries of a non-resident ---------------------

interface SalaryFacts {
  day: string
  netCents: number
  period?: 'Annee' | 'Trimestre' | 'Mois' | 'Semaine' | 'Journee'
  periods?: number
  nonResident?: boolean
  artistSalary?: boolean
  gain163BisH?: boolean
  overseas?: boolean
}

const salary = (f: SalaryFacts) => {
  const r = Cgi_182_a.retenue({
    dateAppreciationIn: date(f.day),
    baseIn: money(f.netCents),
    periodeIn: Cgi_182_a.Periode[f.period ?? 'Mois'](null),
    nombreDePeriodesIn: integer(f.periods ?? 1),
    sommesDeSourceFrancaiseIn: true,
    beneficiaireNonDomicilieIn: f.nonResident ?? true,
    salairesDeLArticle182ABisIn: f.artistSalary ?? false,
    gainDuIvDeLArticle163BisHIn: f.gain163BisH ?? false,
    outreMerIn: f.overseas ?? false,
  })
  return {
    applicable: r.applicable,
    inScope: r.dansLeChamp,
    lowerLimitCents: cents(r.limiteBasse),
    upperLimitCents: cents(r.limiteHaute),
    withholdingCents: cents(r.retenue),
    ...withPayment(f.day, r.dansLeChamp, r.retenue),
  }
}

describe('Cgi_182_a.retenue (CGI art. 182 A) with CGI art. 1671 A', () => {
  it('has no rule before 2018 nor for 2027 (limits not written yet)', () => {
    expect(salary({ day: '2017-12-31', netCents: 500_000 }).applicable).toBe(false)
    expect(salary({ day: '2027-01-01', netCents: 500_000 }).applicable).toBe(false)
  })
  it('applies the monthly tariff of the year of payment, with the 1671 A due date', () => {
    expect(salary({ day: '2026-03-31', netCents: 500_000 })).toMatchObject({ applicable: true, inScope: true, lowerLimitCents: 144_000, upperLimitCents: 417_600, withholdingCents: 49_312, withheld: true, dueDate: '2026-04-15' })
    expect(salary({ day: '2026-03-31', netCents: 500_000, overseas: true }).withholdingCents).toBe(33_754)
  })
  it('divides the limits by the period (BOFiP examples of 2019)', () => {
    expect(salary({ day: '2019-04-15', netCents: 382_500, period: 'Trimestre' })).toMatchObject({ lowerLimitCents: 371_000, withholdingCents: 1_380 })
    expect(salary({ day: '2019-02-28', netCents: 49_500, period: 'Journee', periods: 10 })).toMatchObject({ lowerLimitCents: 48_000, withholdingCents: 180, withheld: false, dueDate: null })
    expect(salary({ day: '2019-02-08', netCents: 33_300, period: 'Semaine' }).withholdingCents).toBe(576)
  })
  it('leaves out residents, artists and, from 2026-02-21, the 163 bis H gain', () => {
    expect(salary({ day: '2026-03-31', netCents: 500_000, nonResident: false }).inScope).toBe(false)
    expect(salary({ day: '2026-03-31', netCents: 500_000, artistSalary: true }).inScope).toBe(false)
    expect(salary({ day: '2026-02-20', netCents: 500_000, gain163BisH: true }).inScope).toBe(true)
    expect(salary({ day: '2026-02-21', netCents: 500_000, gain163BisH: true }).inScope).toBe(false)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(salary({ day: '2026-12-31', netCents: 3_000_000_000, period: 'Annee' }).withholdingCents).toBe(599_391_804)
    expect(TWO_POW_31).toBeLessThan(3_000_000_000)
  })
})

const minimumTax = (day: string, income: number, scaleTax: number, withholdings = 0, worldwideRatePercent?: number) =>
  Cgi_197_a.impotMinimum({
    dateAppreciationIn: date(day),
    revenuNetImposableIn: money(income),
    outreMerIn: false,
    tauxMondialJustifieIn: worldwideRatePercent !== undefined,
    tauxMondialIn: decimal((worldwideRatePercent ?? 0) / 100),
    impotBaremeIn: money(scaleTax),
    retenuesIn: money(withholdings),
  })

describe('Cgi_197_a.impotMinimum (CGI art. 197 A)', () => {
  it('has no rule before 2018-12-31', () => {
    expect(minimumTax('2018-12-30', 5_000_000, 0).applicable).toBe(false)
  })
  it('takes 20 % up to the second bracket, 30 % above, less the withholdings', () => {
    const r = minimumTax('2026-05-01', 5_000_000, 700_000, 400_000)
    expect(r.applicable).toBe(true)
    expect([cents(r.impotMinimum), cents(r.impot), cents(r.resteDu), cents(r.excedentDeRetenue)]).toEqual([1_204_210, 1_204_210, 804_210, 0])
    expect(cents(minimumTax('2026-02-20', 5_000_000, 700_000).impotMinimum)).toBe(1_206_850)
    expect(cents(minimumTax('2026-05-01', 5_000_000, 2_000_000).impot)).toBe(2_000_000)
    expect(cents(minimumTax('2026-05-01', 5_000_000, 0, 0, 10).impotMinimum)).toBe(500_000)
  })
})

// --- CGI art. 182 A ter: stock options, free shares, BSPCE --------------------

interface EquityFacts {
  day: string
  kind: 'AvantageALaCession' | 'DifferenceALaLevee' | 'AttributionPreferentielle' | 'GainDeBspce' | 'AutreSomme'
  amountCents: number
  earlierGainsOfYearCents?: number
  threeYearsInCompany?: boolean
  salaryOption?: boolean
  territory?: Territory
  payerProof?: boolean
}

const equity = (f: EquityFacts) => {
  const r = Cgi_182_a_ter.retenue({
    dateAppreciationIn: date(f.day),
    avantageIn: Cgi_182_a_ter.Avantage[f.kind](null),
    deSourceFrancaiseIn: true,
    beneficiaireNonDomicilieIn: true,
    montantIn: money(f.amountCents),
    gainsAnterieursDeLAnneeIn: money(f.earlierGainsOfYearCents ?? 0),
    activiteDepuisTroisAnsIn: f.threeYearsInCompany ?? true,
    optionTraitementsEtSalairesIn: f.salaryOption ?? false,
    outreMerIn: false,
    territoireIn: Cgi_182_a_ter.Territoire[f.territory ?? 'Cooperatif'](null),
    preuveDuDebiteurIn: f.payerProof ?? false,
  })
  return {
    applicable: r.applicable,
    inScope: r.dansLeChamp,
    atTariff: r.auTarif,
    ratePercent: percentOf(r.taux),
    withholdingCents: cents(r.retenue),
    final: r.liberatoire,
    nonRefundable: r.nonRemboursable,
    ...withPayment(f.day, r.dansLeChamp, r.retenue),
  }
}

describe('Cgi_182_a_ter.retenue (CGI art. 182 A ter)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_182_a_ter, '2017-12-31')).toBeNull()
  })
  it('withholds BSPCE gains at 12.8 % or 30 %, final', () => {
    expect(equity({ day: '2018-01-01', kind: 'GainDeBspce', amountCents: 1_000_000 })).toMatchObject({ applicable: true, ratePercent: 12.8, withholdingCents: 128_000, final: true })
    expect(textInForce(Cgi_182_a_ter, '2018-01-01')?.version).toBe('Cgi182ater2018_01_01')
    expect(equity({ day: '2024-06-30', kind: 'GainDeBspce', amountCents: 1_000_000, threeYearsInCompany: false }).withholdingCents).toBe(300_000)
    expect(equity({ day: '2025-02-16', kind: 'GainDeBspce', amountCents: 2_000_000, salaryOption: true })).toMatchObject({ atTariff: true, withholdingCents: 34_536, final: false })
  })
  it('applies the 182 A tariff to the year total with the payer', () => {
    expect(equity({ day: '2026-03-31', kind: 'DifferenceALaLevee', amountCents: 2_000_000 })).toMatchObject({ atTariff: true, withholdingCents: 32_700, dueDate: '2026-04-15' })
    expect(equity({ day: '2026-09-30', kind: 'AvantageALaCession', amountCents: 2_000_000, earlierGainsOfYearCents: 4_000_000 }).withholdingCents).toBe(319_104)
  })
  it('takes 75 % in a non-cooperative State, unless the payer proves otherwise from 2018-12-01', () => {
    expect(equity({ day: '2018-11-30', kind: 'AvantageALaCession', amountCents: 1_000_000, territory: 'NonCooperatifDu2DuDeuxBis', payerProof: true })).toMatchObject({ ratePercent: 75, nonRefundable: true })
    expect(equity({ day: '2018-12-01', kind: 'AvantageALaCession', amountCents: 1_000_000, territory: 'NonCooperatif', payerProof: true }).atTariff).toBe(true)
    expect(equity({ day: '2026-01-15', kind: 'AttributionPreferentielle', amountCents: 1_000_000, territory: 'NonCooperatif' }).withholdingCents).toBe(750_000)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(equity({ day: '2026-01-15', kind: 'GainDeBspce', amountCents: 3_000_000_000 }).withholdingCents).toBe(384_000_000)
  })
})

// --- CGI ann. III art. 38 septdecies and 41 V bis: individual statements -------

describe('Cgian3_38_septdecies and Cgian3_41_v_bis.etatIndividuel (CGI ann. III art. 38 septdecies, 41 V bis)', () => {
  const never = date('9999-12-31')
  it('has no rule before 2018', () => {
    expect(textInForce(Cgian3_41_v_bis, '2017-12-31')).toBeNull()
    expect(textInForce(Cgian3_38_septdecies, '2017-12-31')).toBeNull()
  })
  it('is due to the beneficiary by 1 March of the next year', () => {
    const r = Cgian3_38_septdecies.etatIndividuel({
      dateAppreciationIn: date('2026-06-15'),
      objetIn: Cgian3_38_septdecies.Objet.OptionsSurTitres(null),
      dateAttributionIn: date('2020-01-10'),
      transmisDansLaDeclaration87In: true,
      compteTenuParUnAutreEtablissementIn: false,
      dateCessionIn: never,
    })
    expect(r).toMatchObject({ applicable: true, etatADelivrer: true, duplicataAuServiceDesImpots: false, copieAuTeneurDeCompte: false })
    expect(isoDate(r.dateLimite)).toBe('2027-03-01')
    const b = Cgian3_41_v_bis.etatIndividuel({
      dateAppreciationIn: date('2026-06-15'),
      transmisDansLaDeclaration87In: false,
      compteTenuParUnAutreEtablissementIn: true,
      dateCessionIn: date('2026-11-02'),
    })
    expect(b).toMatchObject({ etatADelivrer: true, duplicataAuServiceDesImpots: true, copieAuTeneurDeCompte: true })
    expect(isoDate(b.dateLimite)).toBe('2027-03-01')
    expect(isoDate(b.dateLimiteCopie)).toBe('2026-11-02')
  })
})

// --- Return n° 2494-SD, millésime 2026 ----------------------------------------

type Page3Line = { amountCents: number; basisCents: number; at0Cents: number; at12Cents: number; at20Cents: number; overseas?: boolean }
type Page4Line = { grossCents: number; basisCents: number; ratePercent: number; withholdingCents: number; column: 'PrestationsArtistiquesOuSportives' | 'AutresRevenus' }

const form2494 = (year: number, quarter: number, salaryLines: Page3Line[], lines: Page4Line[], paidByCheque = false) =>
  Ras2494.declaration({
    anneeIn: integer(year),
    trimestreIn: integer(quarter),
    lignesPage3In: salaryLines.map((l) => ({ montant: money(l.amountCents), base: money(l.basisCents), fractionA0: money(l.at0Cents), fractionA12: money(l.at12Cents), fractionA20: money(l.at20Cents), outreMer: l.overseas ?? false })),
    lignesPage4In: lines.map((l) => ({ montantBrut: money(l.grossCents), base: money(l.basisCents), taux: decimal(l.ratePercent / 100), retenue: money(l.withholdingCents), colonne: Ras2494.ColonneDeLaRetenue[l.column](null) })),
    payeParChequeIn: paidByCheque,
  })

describe('Ras2494_2026_declaration.declaration (2494-SD, millésime 2026)', () => {
  it('fills pages 3 and 4 and the recapitulation from the withholdings', () => {
    expect(Ras2494.formulaire.millesime).toBe(2026)
    const royalties = fee({ day: '2026-05-10', grossCents: 100_040, kind: 'ProduitsDeLaPropriete' })
    const art = artist({ day: '2026-05-12', grossCents: 200_000 })
    expect(art).toMatchObject({ basisCents: 180_000, ratePercent: 15, withholdingCents: 27_000 })
    const r = form2494(
      2026,
      2,
      [{ amountCents: 2_000_000, basisCents: 1_800_000, at0Cents: 1_727_500, at12Cents: 72_500, at20Cents: 0 }],
      [
        { grossCents: 100_040, basisCents: royalties.basisCents, ratePercent: royalties.ratePercent, withholdingCents: royalties.withholdingCents, column: 'AutresRevenus' },
        { grossCents: 200_000, basisCents: art.basisCents, ratePercent: art.ratePercent, withholdingCents: art.withholdingCents, column: 'PrestationsArtistiquesOuSportives' },
      ],
    )
    const p3 = r.page3[0]
    expect([cents(p3.colonne9), cents(p3.colonne10), cents(p3.colonne11)]).toEqual([8_700, 0, 8_700])
    expect(cents(r.totalColonne11Page3)).toBe(8_700)
    expect(cents(r.totalColonne6Page4)).toBe(27_000)
    // 1 000,40 € at 25 %: 250,10 €, carried as 250 €.
    expect(royalties.withholdingCents).toBe(25_010)
    expect(cents(r.totalColonne7Page4)).toBe(25_000)
    expect(cents(r.totalAPayer)).toBe(8_700 + 27_000 + 25_000)
    expect(cents(r.totauxPage4.colonne3)).toBe(300_000)
    expect(isoDate(r.dateLimite)).toBe('2026-07-15')
    expect(cents(r.majorationCheque)).toBe(0)
  })
  it('applies the overseas rates, the January due date and the 60 € minimum surcharge', () => {
    const r = form2494(2026, 4, [{ amountCents: 6_000_000, basisCents: 5_400_000, at0Cents: 0, at12Cents: 100_000, at20Cents: 100_300, overseas: true }], [], true)
    expect([cents(r.totalColonne11Page3), cents(r.totalAPayer), cents(r.majorationCheque)]).toEqual([22_400, 22_400, 6_000])
    expect(isoDate(r.dateLimite)).toBe('2027-01-15')
  })
  it('works above 2^31 cents', () => {
    const r = form2494(2026, 1, [], [{ grossCents: 2 ** 33, basisCents: 2 ** 33, ratePercent: 25, withholdingCents: 2 ** 31, column: 'AutresRevenus' }], true)
    expect([cents(r.totalColonne7Page4), cents(r.totalAPayer), cents(r.majorationCheque)]).toEqual([2_147_483_600, 2_147_483_600, 4_294_967])
    expect(isoDate(r.dateLimite)).toBe('2026-04-15')
    expect(percentOf(r.page4[0].colonne5)).toBe(25)
  })
})
