import { describe, expect, it } from 'vitest'
import * as Cgi_1668 from '../../src/modules/Cgi_1668.js'
import * as Cgi_209 from '../../src/modules/Cgi_209.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_220_quinquies from '../../src/modules/Cgi_220_quinquies.js'
import * as Cgi_223 from '../../src/modules/Cgi_223.js'
import * as Cgi_235_ter_zc from '../../src/modules/Cgi_235_ter_zc.js'
import * as Cgian3_359 from '../../src/modules/Cgian3_359.js'
import * as Travail_l3133_1 from '../../src/modules/Travail_l3133_1.js'
import { cents, date, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => n * 100
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const months = (n: number) => Cgi_219.DureeExercice.MoisEntiers(integer(n))

describe('deficits carried forward (CGI art. 209, I)', () => {
  const deficits = (asOf: string, taxResult: number, openingDeficits: number, procedureWaivers = 0, article39Waivers = 0) =>
    Cgi_209.imputationDeficits({ ...on(asOf), resultatFiscalIn: money(taxResult), deficitsAnterieursIn: money(openingDeficits), abandonsProcedureIn: money(procedureWaivers), abandonsArticle39In: money(article39Waivers) })

  it('has no rule before 2013-01-01', () => {
    expect(textInForce(Cgi_209, '2012-12-31')).toBeNull()
  })

  it('answers for the versions of 2013 to 2020 (1 M€ plus 50 %, art. 39 waivers from 2020-04-26)', () => {
    const first = deficits('2013-01-01', eur(3_000_000), eur(5_000_000), eur(400_000), eur(200_000))
    expect(textInForce(Cgi_209, '2013-01-01')?.version).toBe('Cgi209_2013_01_01')
    expect(textInForce(Cgi_209, '2013-01-01')?.text?.source).toBe('LEGIARTI000026947313')
    expect(cents(first.limite)).toBe(eur(1_400_000))
    expect(cents(first.plafond)).toBe(eur(2_200_000))
    const y2019 = deficits('2019-12-31', eur(3_000_000), eur(5_000_000))
    expect(textInForce(Cgi_209, '2019-12-31')?.version).toBe('Cgi209_2019_01_01')
    expect(cents(y2019.plafond)).toBe(eur(2_000_000))
    expect(cents(y2019.deficitsReportables)).toBe(eur(3_000_000))
    expect(cents(deficits('2020-04-25', eur(3_000_000), 0, 0, eur(200_000)).limite)).toBe(eur(1_000_000))
    expect(cents(deficits('2020-04-26', eur(3_000_000), 0, 0, eur(200_000)).limite)).toBe(eur(1_200_000))
    expect(cents(deficits('2020-12-30', 2 ** 33, eur(100_000_000)).plafond)).toBe(4_344_967_296)
    expect(textInForce(Cgi_209, '2026-12-13')?.version).toBe('Cgi209_2023_12_31')
  })

  it('caps the deduction at 1 M€ plus 50 % above', () => {
    const r = deficits('2025-12-31', eur(3_000_000), eur(5_000_000))
    expect(cents(r.plafond)).toBe(eur(2_000_000))
    expect(cents(r.deficitImpute)).toBe(eur(2_000_000))
    expect(cents(r.beneficeImposable)).toBe(eur(1_000_000))
    expect(cents(r.deficitsReportables)).toBe(eur(3_000_000))
    expect(textInForce(Cgi_209, '2025-12-31')?.text?.source).toBe('LEGIARTI000048847486')
  })

  it('raises the limit by debt waivers, those of art. 39 until 2023 only', () => {
    expect(cents(deficits('2025-12-31', eur(3_000_000), eur(5_000_000), eur(400_000)).plafond)).toBe(eur(2_200_000))
    expect(cents(deficits('2023-06-30', eur(3_000_000), 0, 0, eur(200_000)).limite)).toBe(eur(1_200_000))
    expect(cents(deficits('2024-06-30', eur(3_000_000), 0, 0, eur(200_000)).limite)).toBe(eur(1_000_000))
  })

  it('adds a loss to the deficits carried forward', () => {
    const r = deficits('2025-12-31', -eur(120_000), eur(50_000))
    expect(cents(r.deficitImpute)).toBe(0)
    expect(cents(r.deficitDeLExercice)).toBe(eur(120_000))
    expect(cents(r.deficitsReportables)).toBe(eur(170_000))
  })

  it('handles amounts above 2^31 cents', () => {
    const r = deficits('2025-12-31', 2 ** 33, eur(100_000_000))
    expect(cents(r.plafond)).toBe(4_344_967_296)
    expect(cents(r.beneficeImposable)).toBe(4_244_967_296)
  })
})

describe('contribution sociale (CGI art. 235 ter ZC)', () => {
  const contribution = (i: { asOf?: string; length?: number; heldByNaturalPersons75?: boolean; corporateTax: number; turnover: number }) =>
    Cgi_235_ter_zc.contributionSociale({
      ...on(i.asOf ?? '2025-12-31'),
      impotSurLesSocietesIn: money(i.corporateTax),
      chiffreAffairesIn: money(i.turnover),
      dureeExerciceIn: months(i.length ?? 12),
      capitalEntierementLibereIn: true,
      detentionPersonnesPhysiquesIn: i.heldByNaturalPersons75 ?? false,
    })
  it('charges 3,3 % above the allowance, rounded to the euro', () => {
    const r = contribution({ corporateTax: eur(2_000_000), turnover: eur(50_000_000) })
    expect(r.exoneree).toBe(false)
    expect(cents(r.base)).toBe(eur(1_237_000))
    expect(cents(r.contribution)).toBe(eur(40_821))
  })
  it('exempts small companies held by natural persons', () => {
    expect(cents(contribution({ heldByNaturalPersons75: true, corporateTax: eur(2_000_000), turnover: eur(7_000_000) }).contribution)).toBe(0)
  })
  it('prorates the allowance and annualizes the turnover', () => {
    const r = contribution({ asOf: '2025-06-30', length: 6, heldByNaturalPersons75: true, corporateTax: eur(1_000_000), turnover: eur(4_000_000) })
    expect(cents(r.chiffreAffairesDouzeMois)).toBe(eur(8_000_000))
    expect(r.exoneree).toBe(false)
    expect(cents(r.abattement)).toBe(eur(381_500))
    expect(cents(r.contribution)).toBe(eur(20_411))
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(contribution({ corporateTax: 2 ** 34, turnover: eur(1_000_000_000) }).contribution)).toBe(eur(5_644_178))
  })
})

describe('carry-back (CGI art. 220 quinquies, I and II)', () => {
  const carryBack = (i: { asOf: string; deficit: number; option?: number; previousProfit: number; distributed?: number; excluded?: number; creditPaidProfit?: number; optionExcluded?: boolean }) =>
    Cgi_220_quinquies.reportEnArriere({
      ...on(i.asOf),
      deficitIn: money(i.deficit),
      montantOptionIn: money(i.option ?? i.deficit),
      beneficePrecedentIn: money(i.previousProfit),
      beneficeDistribueIn: money(i.distributed ?? 0),
      beneficeExcluIn: money(i.excluded ?? 0),
      beneficeImpotPayeParCreditsIn: money(i.creditPaidProfit ?? 0),
      optionExclueIn: i.optionExcluded ?? false,
    })
  it('caps at 1 M€ and the declared profit', () => {
    const r = carryBack({ asOf: '2025-12-31', deficit: eur(2_500_000), previousProfit: eur(3_000_000) })
    expect(cents(r.limite)).toBe(eur(1_000_000))
    expect(cents(r.deficitReporteEnArriere)).toBe(eur(1_000_000))
    expect(cents(r.deficitReportableEnAvant)).toBe(eur(1_500_000))
  })
  it('keeps to the undistributed, non-excluded profit and the option amount', () => {
    expect(cents(carryBack({ asOf: '2024-06-30', deficit: eur(500_000), previousProfit: eur(800_000), distributed: eur(600_000) }).deficitReporteEnArriere)).toBe(eur(200_000))
    const r = carryBack({ asOf: '2026-12-31', deficit: eur(500_000), option: eur(100_000), previousProfit: eur(800_000), excluded: eur(50_000) })
    expect(cents(r.limite)).toBe(eur(750_000))
    expect(cents(r.deficitReporteEnArriere)).toBe(eur(100_000))
  })
  it('is excluded in a merger year, and not held before 2013-06-07', () => {
    expect(cents(carryBack({ asOf: '2026-12-31', deficit: eur(500_000), previousProfit: eur(800_000), optionExcluded: true }).deficitReporteEnArriere)).toBe(0)
    expect(textInForce(Cgi_220_quinquies, '2013-06-06')).toBeNull()
    expect(cents(carryBack({ asOf: '2016-12-31', deficit: eur(500_000), previousProfit: eur(800_000) }).deficitReporteEnArriere)).toBe(eur(500_000))
    expect(textInForce(Cgi_220_quinquies, '2016-12-31')?.version).toBe('Cgi220quinquies2014_05_30')
    expect(textInForce(Cgi_220_quinquies, '2016-12-31')?.text?.source).toBe('LEGIARTI000029041994')
  })
  it('takes off only the undistributed part of the profit whose tax was paid with credits, as form 2039', () => {
    // 200 000 € of profit, 50 000 € distributed, 30 000 € paid with credits: 30 000 x 150 000 / 200 000 = 22 500 €
    const r = carryBack({ asOf: '2026-12-31', deficit: eur(500_000), previousProfit: eur(200_000), distributed: eur(50_000), creditPaidProfit: eur(30_000) })
    expect(cents(r.beneficeCreditsExclu)).toBe(eur(22_500))
    expect(cents(r.limite)).toBe(eur(127_500))
    expect(cents(r.deficitReporteEnArriere)).toBe(eur(127_500))
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(carryBack({ asOf: '2025-12-31', deficit: 2 ** 33, previousProfit: 2 ** 33 }).deficitReportableEnAvant)).toBe(2 ** 33 - eur(1_000_000))
  })
})

describe('carry-back claim (CGI art. 220 quinquies, I, fifth and sixth paragraphs)', () => {
  const use = (asOf: string, available: number, exerciceClosing: string, taxDue: number) =>
    Cgi_220_quinquies.utilisationDeLaCreance({ ...on(asOf), creanceDisponibleIn: money(available), dateClotureExerciceIn: date(exerciceClosing), impotDuIn: money(taxDue) })
  it('pays the IS of the exercices closed in the five following years', () => {
    const r = use('2024-12-31', eur(50_000), '2025-12-31', eur(30_000))
    expect(isoDate(r.premiereCloture)).toBe('2025-01-01')
    expect(isoDate(r.derniereCloture)).toBe('2029-12-31')
    expect(r.utilisable).toBe(true)
    expect(cents(r.creanceUtilisee)).toBe(eur(30_000))
    expect(cents(r.creanceRestante)).toBe(eur(20_000))
    const late = use('2024-12-31', eur(50_000), '2030-01-01', eur(30_000))
    expect(late.utilisable).toBe(false)
    expect(cents(late.creanceUtilisee)).toBe(0)
    expect(cents(late.creanceRestante)).toBe(eur(50_000))
    expect(textInForce(Cgi_220_quinquies, '2013-06-06')).toBeNull()
  })
  it('refunds the unused part after five years, early on a procedure', () => {
    const at = (requestOn: string, procedureOpen = false) =>
      Cgi_220_quinquies.remboursementDeLaCreance({ ...on('2020-12-31'), creanceIn: money(eur(100_000)), creanceUtiliseeIn: money(eur(40_000)), dateDemandeIn: date(requestOn), procedureOuverteIn: procedureOpen, procedureDeConciliationIn: false })
    const atTerm = at('2025-12-31')
    expect(isoDate(atTerm.dateTerme)).toBe('2025-12-31')
    expect(cents(atTerm.creanceNonUtilisee)).toBe(eur(60_000))
    expect(atTerm.remboursableAuTerme).toBe(false)
    expect(cents(atTerm.montantRemboursable)).toBe(0)
    expect(at('2026-01-01').remboursableAuTerme).toBe(true)
    expect(cents(at('2026-01-01').montantRemboursable)).toBe(eur(60_000))
    expect(at('2023-06-30', true).remboursementAnticipePossible).toBe(true)
    expect(cents(at('2023-06-30', true).montantRemboursable)).toBe(eur(60_000))
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(use('2024-12-31', 2 ** 33, '2026-12-31', 2 ** 32).creanceRestante)).toBe(2 ** 32)
  })
})

describe('IS acomptes (CGI ann. III art. 359; CGI art. 1668, 1)', () => {
  const instalment = (asOf: string, referenceProfit: number, length: number, reducedRate: boolean) =>
    Cgian3_359.acompte({ ...on(asOf), beneficeReferenceIn: money(referenceProfit), dureeExerciceIn: months(length), tauxReduitIn: reducedRate })
  it('is a quarter of the reference IS, rounded to the euro', () => {
    const r = instalment('2026-03-15', eur(100_000), 12, true)
    expect(cents(r.impotReference)).toBe(eur(20_750))
    expect(r.dispense).toBe(false)
    expect(cents(r.acompte)).toBe(eur(5_188))
  })
  it('is not due at 3 000 € of reference IS or less', () => {
    const r = instalment('2026-06-15', eur(20_000), 12, true)
    expect(r.dispense).toBe(true)
    expect(cents(r.acompte)).toBe(0)
  })
  it('brings a long exercice to twelve months, above 2^31 cents too', () => {
    expect(cents(instalment('2026-09-15', eur(150_000), 18, false).acompte)).toBe(eur(6_250))
    expect(cents(instalment('2026-12-15', 2 ** 35, 12, false).acompte)).toBe(eur(21_474_837))
  })
  it('sets the last acompte of large companies', () => {
    const r = Cgi_1668.dernierAcompte({ ...on('2026-12-15'), chiffreAffairesDouzeMoisIn: money(eur(500_000_000)), impotEstimeIn: money(eur(40_000_000)), acomptesVersesIn: money(eur(27_000_000)) })
    expect(percentOf(r.fraction)).toBe(95)
    expect(cents(r.montantMinimal)).toBe(eur(11_000_000))
  })
  it('exempts small non-profits and first exercices', () => {
    const exempt = (i: { nonProfit?: boolean; lastTurnover?: number; firstExercice?: boolean }) =>
      Cgi_1668.dispenseAcomptes({
        ...on('2026-03-15'),
        premierExerciceIn: i.firstExercice ?? false,
        organismeSansButLucratifIn: i.nonProfit ?? false,
        chiffreAffairesDernierExerciceIn: money(i.lastTurnover ?? 0),
        tauxArticle219BisIn: false,
        acomptesCouvrentLImpotIn: false,
      }).dispense
    expect(exempt({ nonProfit: true, lastTurnover: eur(50_000) })).toBe(true)
    expect(exempt({ firstExercice: true })).toBe(true)
    expect(exempt({})).toBe(false)
  })
})

describe('return of the IS (CGI art. 223, 1) and public holidays (C. trav. L3133-1)', () => {
  const dueDate = (closing: string) => isoDate(Cgi_223.delaiDeclaration(on(closing)).dateLimite)
  it('gives the second working day after 1 May for a calendar year', () => {
    expect(dueDate('2025-12-31')).toBe('2026-05-05')
    expect(dueDate('2027-12-31')).toBe('2028-05-03')
  })
  it('answers for the versions of 223 in force from 2009', () => {
    expect(dueDate('2014-12-31')).toBe('2015-05-05')
    expect(textInForce(Cgi_223, '2014-12-31')?.version).toBe('Cgi223_2009_01_01')
    expect(dueDate('2016-12-31')).toBe('2017-05-03')
    expect(textInForce(Cgi_223, '2016-12-31')?.version).toBe('Cgi223_2015_06_20')
    expect(textInForce(Cgi_223, '2016-12-31')?.text?.source).toBe('LEGIARTI000030752113')
    expect(dueDate('2017-01-31')).toBe('2017-04-30')
    expect(textInForce(Cgi_223, '2017-01-31')?.version).toBe('Cgi223_2015_06_20')
    expect(dueDate('2008-12-31')).toBe('2009-03-31')
    expect(textInForce(Cgi_223, '2008-12-31')?.version).toBe('Cgi223_1999_03_31')
  })
  it('gives three months after the closing otherwise, month ends kept', () => {
    expect(dueDate('2026-09-30')).toBe('2026-12-31')
    expect(dueDate('2026-02-15')).toBe('2026-05-15')
  })
  it('lists the eleven holidays', () => {
    const r = Travail_l3133_1.joursFeries(on('2026-01-01'))
    expect(isoDate(r.paques)).toBe('2026-04-05')
    expect(r.jours.map(isoDate)).toEqual(['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-08', '2026-05-14', '2026-05-25', '2026-07-14', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25'])
  })
})
