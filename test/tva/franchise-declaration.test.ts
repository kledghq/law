import { describe, expect, it } from 'vitest'
import * as Cgi_287 from '../../src/modules/Cgi_287.js'
import * as Cgi_293_b from '../../src/modules/Cgi_293_b.js'
import * as Cibs_l233_21 from '../../src/modules/Cibs_l233_21.js'
import * as Cibs_l233_3 from '../../src/modules/Cibs_l233_3.js'
import * as Ordonnance_2025_1247_49 from '../../src/modules/Ordonnance_2025_1247_49.js'
import { UNIT, absent, date, money, textInForce } from '../../src/valeurs.js'

// General activity: all operations and, among them, the services.
const turnover = (c: number) => ({ toutesOperations: money(c), prestationsDeServices: money(c), operationsMetiers: money(0), autresOperations: money(0) })
const small = turnover(2_000_000)
const big = turnover(2 ** 31 + 1)

const franchise293B = (day: string, previous = small, current = small, waived = false) =>
  Cgi_293_b.entrepriseFranchisee({
    dateAppreciationIn: date(day),
    activiteIn: Cgi_293_b.Activite.Generale(null),
    territoireIn: true,
    renonciationIn: waived,
    chiffreAffairesAnneePrecedenteIn: previous,
    chiffreAffairesAnneeEnCoursIn: current,
    chiffreAffairesPenultiemeAnneeIn: turnover(0),
    activiteOcculteIn: false,
    outreMerIn: false,
    debutActiviteIn: absent,
  })

describe('franchise en base: no VAT paid (CGI art. 293 B, I; CIBS L233-21)', () => {
  it('waives the payment of VAT under the franchise, first day and today', () => {
    for (const day of ['2025-03-01', '2026-12-13']) {
      expect(textInForce(Cgi_293_b, day)?.version).toBe('Cgi293B')
      const r = franchise293B(day)
      expect(r.franchisee).toBe(true)
      expect(r.dispenseDuPaiement).toBe(true)
    }
  })
  it('no waiver above the ceilings (amounts above 2^31 cents) or after the option for payment', () => {
    expect(franchise293B('2026-12-13', big, small).dispenseDuPaiement).toBe(false)
    expect(franchise293B('2026-12-13', small, small, true).dispenseDuPaiement).toBe(false)
  })
  it('from 2027, the exonération dérogatoire of CIBS L233-21', () => {
    expect(textInForce(Cgi_293_b, '2027-01-01')).toBeNull()
    expect(textInForce(Cibs_l233_3, '2027-01-01')?.version).toBe('Cibs')
    expect(textInForce(Cibs_l233_21, '2027-01-01')?.text?.source).toBe('LEGIARTI000054524534')
    const r = Cibs_l233_3.entrepriseFranchisee({
      dateAppreciationIn: date('2027-01-01'),
      activiteIn: Cibs_l233_3.Activite.Generale(null),
      territoireIn: true,
      renonciationIn: false,
      chiffreAffairesAnneePrecedenteIn: small,
      chiffreAffairesAnneeEnCoursIn: small,
      debutActiviteIn: absent,
    })
    expect(r.franchisee).toBe(true)
    const e = Cibs_l233_21.operationFranchisee({ dateAppreciationIn: date('2027-01-01'), soumiseALaFranchiseFrancaiseIn: r.franchisee })
    expect(e.exonerationDerogatoire).toBe(true)
  })
  it('waives it under the versions from 31 March 2002, and has no rule before', () => {
    expect(textInForce(Cgi_293_b, '2025-02-28')?.version).toBe('Cgi293b2025_01_01')
    expect(franchise293B('2019-01-01').dispenseDuPaiement).toBe(true)
    expect(franchise293B('2024-12-31', small, big).dispenseDuPaiement).toBe(false)
    expect(textInForce(Cgi_293_b, '2017-05-04')?.text?.source).toBe('LEGIARTI000034111370')
    expect(franchise293B('2005-06-30').dispenseDuPaiement).toBe(true)
    expect(franchise293B('2005-06-30', turnover(7_630_001)).dispenseDuPaiement).toBe(false)
    expect(franchise293B('2010-06-30', small, big).dispenseDuPaiement).toBe(false)
    expect(textInForce(Cgi_293_b, '2002-03-31')?.version).toBe('Cgi293b2002_03_31')
    expect(textInForce(Cgi_293_b, '2002-03-30')).toBeNull()
    expect(textInForce(Cibs_l233_3, '2025-02-28')).toBeNull()
  })
  // The franchise, no turnover given, collects no VAT on any day held: the
  // code of the day (CGI 293 B until 2026, CIBS from 2027) and its dispense.
  it('collects no VAT under the franchise from 31 March 2002, with the code in force', () => {
    const none = { toutesOperations: money(0), prestationsDeServices: money(0), operationsMetiers: money(0), autresOperations: money(0) }
    const collectsNoVat = (day: string) => {
      const r = Ordonnance_2025_1247_49.franchise({
        dateAppreciationIn: date(day), territoireIn: true, renonciationIn: false, chiffreAffairesAnneePrecedenteIn: none, chiffreAffairesAnneeEnCoursIn: none,
        chiffreAffairesPenultiemeAnneeIn: none, activiteOcculteIn: false, outreMerIn: false, debutActiviteIn: absent, activiteIn: Cibs_l233_3.Activite.Generale(UNIT),
      })
      return { code: r.code.tag, dispense: r.dispenseDuPaiement }
    }
    for (const day of ['2002-03-31', '2008-07-01', '2016-12-31', '2017-05-04', '2017-05-05', '2026-12-31']) {
      expect(collectsNoVat(day)).toEqual({ code: 'CodeGeneralDesImpots', dispense: true })
    }
    expect(collectsNoVat('2002-03-30').code).toBe('AucunCode')
  })
})

const returnDue = (day: string, identified: boolean, allUnderFranchise: boolean) =>
  Cgi_287.declarationDue({ dateAppreciationIn: date(day), redevableIdentifieIn: identified, operationsToutesEnFranchiseIn: allUnderFranchise })

describe('declarationDue (CGI art. 287, 1 and 6, c)', () => {
  it('a redevable files a return, from the first day of the 2025 version to 2027', () => {
    for (const day of ['2025-01-01', '2026-12-13', '2027-01-01']) {
      expect(returnDue(day, true, false)).toMatchObject({ applicable: true, declarationDue: true, operationsEnFranchiseDeclarees: false })
    }
  })
  it('nothing to file when every operation is under the franchise, nor for a company that is not a redevable', () => {
    expect(returnDue('2026-12-13', true, true).declarationDue).toBe(false)
    expect(returnDue('2026-12-13', false, false).declarationDue).toBe(false)
    expect(returnDue('2027-01-01', true, true).declarationDue).toBe(false)
    expect(textInForce(Cgi_287, '2027-01-01')?.version).toBe('Cgi287_2027')
  })
  it('reads the versions from 2011: a redevable files, none when every operation is under the franchise', () => {
    expect(returnDue('2024-12-31', true, false)).toMatchObject({ applicable: true, declarationDue: true })
    expect(returnDue('2019-01-01', true, true)).toMatchObject({ applicable: true, declarationDue: false })
    expect(returnDue('2021-12-31', false, false).declarationDue).toBe(false)
  })
  it('reads the versions from 31 March 2002 the same way', () => {
    for (const day of ['2002-03-31', '2005-12-31', '2010-12-31']) {
      expect(returnDue(day, true, false)).toMatchObject({ applicable: true, declarationDue: true })
      expect(returnDue(day, true, true).declarationDue).toBe(false)
      expect(returnDue(day, false, false).declarationDue).toBe(false)
    }
    expect(textInForce(Cgi_287, '2010-12-31')?.version).toBe('Cgi287_2010_01_01')
  })
  it('has no rule before 31 March 2002', () => {
    expect(returnDue('2002-03-30', true, false)).toMatchObject({ applicable: false, declarationDue: false })
  })
})
