import { describe, expect, it } from 'vitest'
import * as Cgi_299 from '../../src/modules/Cgi_299.js'
import * as Cgi_299_quater from '../../src/modules/Cgi_299_quater.js'
import * as Cgi_299_septies from '../../src/modules/Cgi_299_septies.js'
import * as Cibs_l433_45 from '../../src/modules/Cibs_l433_45.js'
import * as Cibs_l433_56 from '../../src/modules/Cibs_l433_56.js'
import * as Cibs_l433_57 from '../../src/modules/Cibs_l433_57.js'
import * as Cibs_l433_58 from '../../src/modules/Cibs_l433_58.js'
import * as Cibs_l433_74 from '../../src/modules/Cibs_l433_74.js'
import * as Cibs_l433_85 from '../../src/modules/Cibs_l433_85.js'
import * as Cibs_l433_86 from '../../src/modules/Cibs_l433_86.js'
import * as Cibs_l433_90 from '../../src/modules/Cibs_l433_90.js'
import * as Douanes_266_nonies from '../../src/modules/Douanes_266_nonies.js'
import * as Douanes_266_sexies from '../../src/modules/Douanes_266_sexies.js'
import { CatalaError, UNIT, cents, date, decimal, isoDate, optional, percentOf, textInForce, type Decimal } from '../../src/valeurs.js'

// A tariff in euros per unit with cents, as cents.
const rateCents = (d: Decimal) => percentOf(d)
const Op = Douanes_266_nonies.Operation

describe('TGAP liability (C. douanes art. 266 sexies, CGI art. 299)', () => {
  const C = Douanes_266_sexies.Composante
  const liable = (day: string, c: Douanes_266_sexies.Composante, aboveThresholds = false) =>
    Cgi_299.redevableALaDate({ dateAppreciationIn: date(day), composanteIn: c, activiteIn: true, auDelaDesSeuilsIn: aboveThresholds, dechetsPropresIn: false })
  it('waste components end on 1 March 2026', () => {
    expect(liable('2026-02-28', C.ReceptionDechets(UNIT)).redevable).toBe(true)
    expect(liable('2026-03-01', C.ReceptionDechets(UNIT)).composantePrevue).toBe(false)
  })
  it('emissions above the thresholds, in the CGI from 31 March 2026', () => {
    const r = liable('2026-04-01', C.Emissions(UNIT), true)
    expect(r.redevable).toBe(true)
    expect(r.code.tag).toBe('CodeGeneralDesImpots')
    expect(liable('2026-03-30', C.Emissions(UNIT), true).code.tag).toBe('CodeDesDouanes')
  })
  it('no rule before 2018', () => {
    expect(textInForce(Douanes_266_sexies, '2017-12-31')).toBeNull()
  })
})

describe('TGAP rates (C. douanes art. 266 nonies, CGI art. 299 quater, arrete du 13 decembre 2022)', () => {
  const rate = (day: string, op: Douanes_266_nonies.Operation) => Cgi_299_quater.tarifALaDate({ dateAppreciationIn: date(day), operationIn: op })
  it('2024 storage rate given by the text, lessives indexed', () => {
    const storage = rate('2024-06-01', Op.StockageAutre(UNIT))
    expect(storage.tarifDonne).toBe(true)
    expect(rateCents(storage.quotite)).toBe(6300)
    // 100 000 000 tonnes at 63 euros.
    expect(100_000_000 * rateCents(storage.quotite)).toBe(630_000_000_000)
    expect(cents(storage.montantMinimal)).toBe(45000)
    const washing = rate('2024-06-01', Op.LessivesMoinsDe5(UNIT))
    expect(washing.prevu).toBe(true)
    expect(washing.tarifDonne).toBe(false)
    expect(washing.tarifConstateParLArrete).toBe(false)
    expect(rateCents(washing.quotite)).toBe(3951)
  })
  it('kilograms for metals; CGI 299 quater from 31 March 2026', () => {
    const mercury = rate('2026-04-01', Op.Mercure(UNIT))
    // The code's figure is 1 000 euros/kg; the arrete du 13 decembre 2022 (art. 10-16) states 1 222,91 euros for 2026.
    expect(mercury.prevu).toBe(true)
    expect(mercury.tarifConstateParLArrete).toBe(true)
    expect(rateCents(mercury.quotite)).toBe(122291)
    expect(rateCents(mercury.quotiteDuCode)).toBe(100000)
    expect(mercury.unite.tag).toBe('Kilogramme')
    expect(mercury.code.tag).toBe('Article299Quater')
    expect(rate('2026-04-01', Op.OxydesDeSoufre(UNIT)).prevu).toBe(false)
    expect(textInForce(Cgi_299_quater, '2026-04-01')?.version).toBe('Cgi299quater2026_03_31')
  })
})

describe('TGAP calendar (C. douanes art. 266 undecies, CGI art. 299 septies)', () => {
  const R = Cgi_299_septies.RegimeTva
  const calendar = (day: string, regime: Cgi_299_septies.RegimeTva) => Cgi_299_septies.declarationALaDate({ dateAppreciationIn: date(day), regimeTvaIn: regime, dechetsIn: false })
  it('2019: annual return by 31 May and three instalments', () => {
    const r = calendar('2019-12-31', R.ReelNormal(UNIT))
    expect(r.support.tag).toBe('DeclarationAnnuelle')
    const due = optional(r.dateLimite)
    expect(due && isoDate(due)).toBe('2020-05-31')
    expect(r.acomptes.map(isoDate)).toEqual(['2019-05-31', '2019-07-31', '2019-10-31'])
  })
  it('without VAT: 25 April of the next year', () => {
    const due = optional(calendar('2023-06-30', R.AutreCas(UNIT)).dateLimite)
    expect(due && isoDate(due)).toBe('2024-04-25')
  })
  it('simplified regime: annual VAT return, then from 2027 the first quarter return', () => {
    expect(calendar('2026-12-31', R.ReelSimplifie(UNIT)).support.tag).toBe('TvaAnnuelle')
    expect(calendar('2027-01-01', R.ReelSimplifie(UNIT)).support.tag).toBe('TvaPremierTrimestreOuAvril')
  })
})

describe('taxes on waste (CIBS art. L433-45, L433-57, L433-58, L433-74, L433-86, L433-90)', () => {
  it('storage 2026, irregular surcharge, a total above 2^31 cents', () => {
    const d = date('2026-06-01')
    expect(Cibs_l433_45.operationTaxee({ dateAppreciationIn: d, operationIn: Cibs_l433_45.Operation.Reception(UNIT), exempteeIn: false }).taxee).toBe(true)
    const tariff = Cibs_l433_57.tarifStockage({ dateAppreciationIn: d, dangereuxIn: false })
    expect(tariff.tarifDonne).toBe(true)
    expect(rateCents(tariff.quotite)).toBe(6900)
    const regular = Cibs_l433_58.majoration({ dateAppreciationIn: d, irreguliereIn: false })
    const irregular = Cibs_l433_58.majoration({ dateAppreciationIn: d, irreguliereIn: true })
    expect(rateCents(regular.majoration)).toBe(0)
    expect(rateCents(irregular.majoration)).toBe(20000)
    // tonnes x (tariff + surcharge)
    const first = 1_000_000 * (rateCents(tariff.quotite) + rateCents(regular.majoration))
    const second = 10 * (rateCents(tariff.quotite) + rateCents(irregular.majoration))
    expect(first).toBe(6_900_000_000)
    expect(second).toBe(269000)
    expect(first + second).toBe(6_900_269_000)
  })
  it('thermal treatment by performance and sorting residues', () => {
    const d = date('2027-03-01')
    const thermal = (performance: number) => rateCents(Cibs_l433_86.tarifTraitementThermique({ dateAppreciationIn: d, dangereuxIn: false, performanceIn: decimal(performance) }).quotite)
    expect(thermal(80)).toBe(1700)
    expect(thermal(50)).toBe(3300)
    // Residues of an efficient sorting in an installation of 75 % performance: CIBS L433-90.
    expect(rateCents(Cibs_l433_90.tarifResidusDeTri({ dateAppreciationIn: d }).quotite)).toBe(850)
  })
  it('hazardous waste from 2027: indexed, no amount', () => {
    expect(Cibs_l433_57.tarifStockage({ dateAppreciationIn: date('2027-01-01'), dangereuxIn: true }).tarifDonne).toBe(false)
  })
  it('no rule before 1 March 2026', () => {
    expect(textInForce(Cibs_l433_74, '2026-02-28')).toBeNull()
  })
})

describe('TGAP of the declared operations (CGI art. 299 quater, C. douanes art. 266 nonies)', () => {
  const tgap = (day: string, operations: [Douanes_266_nonies.Operation, number][]) =>
    Cgi_299_quater.tgapALaDate({ dateAppreciationIn: date(day), operationsIn: operations.map(([operation, q]) => ({ operation, quantite: decimal(q) })) })
  it('tonnes x rate per line, rounded to the cent, the total not rounded to the euro', () => {
    const r = tgap('2025-06-30', [[Op.StockageAutre(UNIT), 1000], [Op.OxydesDAzote(UNIT), 10], [Op.MateriauxExtraction(UNIT), 50_000_000]])
    expect(r.lignes.map((l) => cents(l.montant))).toEqual([6_500_000, 0, 0])
    expect(r.lignes.map((l) => l.montantDonne)).toEqual([true, false, false])
    // The base of the third line, above 2^31 cents.
    expect(cents(r.lignes[2]!.montantSurLaQuotiteDuCode)).toBe(1_000_000_000)
    expect(cents(r.total)).toBe(6_500_000)
    expect(r.complet).toBe(false)
    expect(cents(r.montantMinimal)).toBe(45_000)
    expect(cents(tgap('2026-02-28', [[Op.StockageAutre(UNIT), 1500.5]]).total)).toBe(9_933_310)
  })
  it('a negative quantity is refused', () => {
    expect(() => tgap('2025-06-30', [[Op.StockageAutre(UNIT), -1]])).toThrow(CatalaError)
  })
  it('no rule before 2018', () => {
    expect(tgap('2017-12-31', []).code.tag).toBe('AucunCodeDuTarif')
  })
})

describe('taxes on waste of the declared operations (CIBS art. L433-56 and L433-85)', () => {
  const storage = (masse: number, irreguliere = false) => ({ transfertTransfrontalier: false, dangereux: false, irreguliere, exemptee: false, masse: decimal(masse) })
  const thermal = (masse: number, performance: number) => ({ transfertTransfrontalier: false, dangereux: false, irreguliere: false, exemptee: false, performance: decimal(performance), installationDeDechetsNonDangereux: true, residuDeTriPerformant: false, masse: decimal(masse) })
  it('storage: lines and total above 2^31 cents', () => {
    const r = Cibs_l433_56.taxeDesOperations({ dateAppreciationIn: date('2026-12-31'), operationsIn: [storage(1000), storage(10, true), storage(1_000_000)] })
    expect(r.applicable).toBe(true)
    expect(r.lignes.map((l) => cents(l.montant))).toEqual([6_900_000, 269_000, 6_900_000_000])
    expect(cents(r.total)).toBe(6_907_169_000)
    expect(r.complet).toBe(true)
  })
  it('a negative mass or performance is refused; no rule before 1 March 2026', () => {
    const d = date('2026-12-31')
    expect(() => Cibs_l433_56.taxeDesOperations({ dateAppreciationIn: d, operationsIn: [storage(-1)] })).toThrow(CatalaError)
    expect(() => Cibs_l433_85.taxeDesOperations({ dateAppreciationIn: d, operationsIn: [thermal(-1, 80)] })).toThrow(CatalaError)
    expect(() => Cibs_l433_85.taxeDesOperations({ dateAppreciationIn: d, operationsIn: [thermal(1, -1)] })).toThrow(CatalaError)
    expect(Cibs_l433_85.taxeDesOperations({ dateAppreciationIn: date('2026-02-28'), operationsIn: [] }).applicable).toBe(false)
  })
})
