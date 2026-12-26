import { describe, expect, it } from 'vitest'
import * as Cgi_302_septies_a from '../../src/modules/Cgi_302_septies_a.js'
import * as Cgi_302_septies_a_bis from '../../src/modules/Cgi_302_septies_a_bis.js'
import * as Cgian2_242_0_c from '../../src/modules/Cgian2_242_0_c.js'
import * as Cgian2_242_0_e from '../../src/modules/Cgian2_242_0_e.js'
import * as Cgian2_242_0_i from '../../src/modules/Cgian2_242_0_i.js'
import * as Cibs_a162_7 from '../../src/modules/Cibs_a162_7.js'
import * as Cibs_l162_4 from '../../src/modules/Cibs_l162_4.js'
import * as Cibs_l162_5 from '../../src/modules/Cibs_l162_5.js'
import * as Cibs_l162_6 from '../../src/modules/Cibs_l162_6.js'
import * as Cibs_l233_14 from '../../src/modules/Cibs_l233_14.js'
import * as Cibs_l233_21 from '../../src/modules/Cibs_l233_21.js'
import { cents, date, integer, money, textInForce } from '../../src/valeurs.js'

type Activity = 'sales_lodging' | 'other'

/** CGI art. 302 septies A, I and II: the thresholds of the text of the day, with its LEGIARTI. */
const cgi302 = (day: string, activity: Activity) => {
  const r = Cgi_302_septies_a.seuils({ dateAppreciationIn: date(day), activiteIn: activity === 'sales_lodging' ? Cgi_302_septies_a.Activite.VenteOuLogement(null) : Cgi_302_septies_a.Activite.Autres(null) })
  expect(r.fixes).toBe(true)
  return [cents(r.seuil), cents(r.seuilMajore), textInForce(Cgi_302_septies_a, day)?.text?.source]
}

/** CIBS art. L162-4 and L162-5: the two conditions for the thresholds of `year`. */
const cibs = (day: string, activity: Activity, previous = 0, current = 0, year = Number(day.slice(0, 4))) => {
  const d = date(day)
  const p = Cibs_l162_4.conditionAnneePrecedente({
    dateAppreciationIn: d,
    anneeIn: integer(year),
    activiteIn: activity === 'sales_lodging' ? Cibs_l162_4.Activite.VenteRestaurationLogement(null) : Cibs_l162_4.Activite.Autres(null),
    montantOperationsAnneePrecedenteIn: money(previous),
  })
  const c = Cibs_l162_5.conditionAnneeEnCours({
    dateAppreciationIn: d,
    anneeIn: integer(year),
    activiteIn: activity === 'sales_lodging' ? Cibs_l162_5.Activite.VenteRestaurationLogement(null) : Cibs_l162_5.Activite.Autres(null),
    montantOperationsAnneeEnCoursIn: money(current),
  })
  return { known: p.seuilConnu && c.seuilConnu, previousYearCents: cents(p.seuil), currentYearCents: cents(c.seuil), previousYearConditionMet: p.conditionRemplie, currentYearConditionMet: c.conditionRemplie }
}

describe('simplified regime thresholds', () => {
  it('reads each version of CGI art. 302 septies A', () => {
    expect(cgi302('2014-01-01', 'sales_lodging')).toEqual([77_700_000, 85_600_000, 'LEGIARTI000024189090'])
    expect(cgi302('2014-05-29', 'other')).toEqual([23_400_000, 26_500_000, 'LEGIARTI000024189090'])
    expect(cgi302('2014-05-30', 'sales_lodging')).toEqual([78_300_000, 86_300_000, 'LEGIARTI000029042581'])
    expect(cgi302('2015-01-01', 'other')).toEqual([23_600_000, 26_700_000, 'LEGIARTI000028447677'])
    expect(cgi302('2017-05-05', 'sales_lodging')).toEqual([78_900_000, 86_900_000, 'LEGIARTI000034596854'])
    expect(cgi302('2020-07-24', 'other')).toEqual([23_800_000, 26_900_000, 'LEGIARTI000034596854'])
    expect(cgi302('2020-07-25', 'sales_lodging')).toEqual([81_800_000, 90_100_000, 'LEGIARTI000042159557'])
    expect(cgi302('2021-12-31', 'other')).toEqual([24_700_000, 27_900_000, 'LEGIARTI000042159557'])
  })
  it('moves to the CIBS (L162-4 and L162-5) in 2022 with the same values', () => {
    expect(Cgi_302_septies_a.seuils({ dateAppreciationIn: date('2022-01-01'), activiteIn: Cgi_302_septies_a.Activite.VenteOuLogement(null) }).fixes).toBe(false)
    expect(cibs('2022-01-01', 'sales_lodging')).toMatchObject({ known: true, previousYearCents: 81_800_000, currentYearCents: 90_100_000 })
    expect(textInForce(Cibs_l162_4, '2022-01-01')).toMatchObject({ version: 'Cibsl1624_2022_01_01', text: { source: 'LEGIARTI000044604089' } })
    expect(textInForce(Cibs_l162_5, '2022-01-01')?.text?.source).toBe('LEGIARTI000044604087')
  })
  it('gives the indexed values of 2023 to 2025 and of 2026 (CIBS art. A162-7)', () => {
    expect(cibs('2025-06-30', 'sales_lodging')).toMatchObject({ known: true, previousYearCents: 84_000_000, currentYearCents: 92_500_000 })
    expect(cibs('2025-06-30', 'other', 0, 0, 2023)).toMatchObject({ known: true, previousYearCents: 25_400_000, currentYearCents: 28_700_000 })
    expect(cibs('2026-12-12', 'sales_lodging')).toMatchObject({ known: true, previousYearCents: 94_500_000, currentYearCents: 104_000_000 })
    expect(textInForce(Cibs_l162_4, '2026-12-12')).toMatchObject({ version: 'Cibsl1624_2025_03_01', text: { source: 'LEGIARTI000051216656' } })
    expect(textInForce(Cibs_l162_5, '2026-12-12')?.text?.source).toBe('LEGIARTI000051216648')
    expect(textInForce(Cibs_a162_7, '2026-12-12')?.text?.source).toBe('LEGIARTI000053410100')
    expect(cibs('2026-01-29', 'other')).toMatchObject({ known: true, previousYearCents: 28_600_000, currentYearCents: 32_300_000 })
  })
  it('has no value when the indexed threshold is not in the code yet, nor from 2027', () => {
    expect(cibs('2023-06-30', 'other').known).toBe(false)
    expect(cibs('2024-12-31', 'other').known).toBe(false)
    expect(cibs('2026-01-28', 'other').known).toBe(false)
    expect(cibs('2026-06-30', 'other', 0, 0, 2025).known).toBe(false)
    expect(textInForce(Cibs_l162_4, '2027-01-01')).toBeNull()
    expect(textInForce(Cibs_l162_5, '2027-01-01')).toBeNull()
  })
})

describe('simplified regime conditions (CIBS art. L162-4 and L162-5)', () => {
  it('compares each turnover with its threshold, the threshold included', () => {
    expect(cibs('2026-06-30', 'other', 28_600_000, 32_300_001)).toMatchObject({ previousYearConditionMet: true, currentYearConditionMet: false, previousYearCents: 28_600_000, currentYearCents: 32_300_000 })
    expect(cibs('2025-06-30', 'sales_lodging', 84_000_001, 92_500_000)).toMatchObject({ previousYearConditionMet: false, currentYearConditionMet: true })
  })
  it('handles turnovers above 2^31 cents', () => {
    expect(cibs('2026-06-30', 'sales_lodging', 2 ** 33, 2 ** 33)).toMatchObject({ previousYearConditionMet: false, currentYearConditionMet: false })
  })
  it('is not applicable before 2022 nor from 2027', () => {
    expect(textInForce(Cibs_l162_4, '2021-12-31')).toBeNull()
    expect(textInForce(Cibs_l162_5, '2021-12-31')).toBeNull()
    expect(textInForce(Cibs_l162_4, '2027-01-01')).toBeNull()
  })
})

const cgiRegime = (day: string, activity: Activity, twoYearsBefore: number, previous: number, current: number) =>
  Cgi_302_septies_a.regimeSimplifie({
    dateAppreciationIn: date(day),
    activiteIn: activity === 'sales_lodging' ? Cgi_302_septies_a.Activite.VenteOuLogement(null) : Cgi_302_septies_a.Activite.Autres(null),
    chiffreAffairesAvantDerniereAnneeIn: money(twoYearsBefore),
    chiffreAffairesAnneePrecedenteIn: money(previous),
    chiffreAffairesAnneeEnCoursIn: money(current),
  })

describe('simplified regime under CGI art. 302 septies A, I and II', () => {
  it('reads the previous year from 2015 and keeps the regime one year after the excess', () => {
    expect(cgiRegime('2021-06-30', 'sales_lodging', 0, 81_800_000, 0)).toMatchObject({ dePleinDroit: true, maintien: false, applicable: true })
    expect(cgiRegime('2021-06-30', 'sales_lodging', 80_000_000, 81_800_001, 90_100_000)).toMatchObject({ dePleinDroit: false, maintien: true, applicable: true })
    expect(cgiRegime('2021-06-30', 'sales_lodging', 80_000_000, 81_800_001, 90_100_001)).toMatchObject({ maintien: false, depassementSeuilMajore: true, applicable: false })
    expect(cgiRegime('2021-06-30', 'sales_lodging', 83_000_000, 84_000_000, 85_000_000).applicable).toBe(false)
  })
  it('reads the current year until 2014', () => {
    const r = cgiRegime('2014-12-31', 'other', 0, 99_000_000, 23_600_000)
    expect(r.dePleinDroit).toBe(true)
    expect([cents(r.seuil), cents(r.seuilMajore)]).toEqual([23_600_000, 26_700_000])
    expect(cgiRegime('2014-12-31', 'other', 0, 20_000_000, 26_700_000)).toMatchObject({ dePleinDroit: false, maintien: true })
  })
  it('refers to the CIBS from 2022', () => {
    expect(textInForce(Cgi_302_septies_a, '2022-01-01')?.version).toBe('Cgi302septiesa2022_01_01')
  })
})

const prorated = (day: string, year: number, start: string | undefined, end: string | undefined, threshold: number) => ({
  dateAppreciationIn: date(day),
  anneeIn: integer(year),
  debutExploitationIn: date(start ?? `${year}-01-01`),
  finExploitationIn: date(end ?? `${year}-12-31`),
  seuilIn: money(threshold),
})

describe('CIBS art. L162-6', () => {
  it('nets the turnover of exceptional receipts and taxes', () => {
    const r = Cibs_l162_6.montantRetenu({ dateAppreciationIn: date('2026-06-30'), montantOperationsIn: money(30_000_000), recettesExceptionnellesIn: money(2_000_000), impositionsExigiblesIn: money(1_234_567) })
    expect(cents(r.montant)).toBe(26_765_433)
  })
  it('prorates a threshold by the days of activity', () => {
    const at = (...a: Parameters<typeof prorated>) => cents(Cibs_l162_6.seuilCorrige(prorated(...a)).seuilCorrige)
    expect(at('2026-06-30', 2026, '2026-07-01', undefined, 94_500_000)).toBe(47_638_356)
    expect(at('2026-06-30', 2026, undefined, '2026-03-31', 28_600_000)).toBe(7_052_055)
    expect(at('2026-06-30', 2026, undefined, undefined, 2 ** 33)).toBe(2 ** 33)
    expect(at('2026-12-13', 2026, '2026-07-02', undefined, 25_400_000)).toBe(12_734_795)
    expect(textInForce(Cibs_l162_6, '2026-12-13')?.version).toBe('Cibsl1626_2022_01_01')
  })
  it('from 2027, adjusts the threshold of CGI 302 septies A bis, III, c by the days of activity', () => {
    expect(textInForce(Cibs_l162_6, '2027-01-01')).toBeNull()
    expect(textInForce(Cgi_302_septies_a_bis, '2027-01-01')).toMatchObject({ version: 'Cgi302septiesabis2027_01_01', text: { source: 'LEGIARTI000051221167' } })
    const r = Cgi_302_septies_a_bis.seuilAjuste(prorated('2027-01-01', 2026, '2026-07-02', undefined, 25_400_000))
    expect(r.applicable).toBe(true)
    expect(cents(r.seuilAjuste)).toBe(12_734_795)
    expect(cents(Cgi_302_septies_a_bis.seuilAjuste(prorated('2027-01-01', 2027, undefined, undefined, 2 ** 33)).seuilAjuste)).toBe(2 ** 33)
    expect(textInForce(Cibs_l162_6, '2016-12-31')).toBeNull()
    expect(Cgi_302_septies_a_bis.seuilAjuste(prorated('2016-12-31', 2016, undefined, undefined, 1)).applicable).toBe(false)
  })
})

const D = Cgian2_242_0_c.Demande
const minimum = (day: string, request: Cgian2_242_0_c.Demande, credit: number, groupMember = false) => {
  const r = Cgian2_242_0_c.montantMinimal({ dateAppreciationIn: date(day), demandeIn: request, membreDeGroupeIn: groupMember, creditIn: money(credit) })
  return { minimumCents: cents(r.montantMinimal), admissible: r.recevable }
}

describe('refund of a VAT credit: minimum (CGI ann. II art. 242-0 C)', () => {
  it('asks 150 € a year and 760 € on a periodic return', () => {
    expect(minimum('2026-01-15', D.Annuelle(null), 15_000)).toEqual({ minimumCents: 15_000, admissible: true })
    expect(minimum('2026-05-04', D.RegimeSimplifie(null), 14_999)).toEqual({ minimumCents: 15_000, admissible: false })
    expect(minimum('2026-12-12', D.RegimeNormal(null), 75_999)).toEqual({ minimumCents: 76_000, admissible: false })
    expect(minimum('2014-06-30', D.AcomptesImmobilisations(null), 76_000)).toEqual({ minimumCents: 76_000, admissible: true })
    expect(textInForce(Cgian2_242_0_c, '2014-06-30')?.text?.source).toBe('LEGIARTI000027518867')
    expect(minimum('2026-12-12', D.RegimeNormal(null), 2 ** 33).admissible).toBe(true)
  })
  it('waives the minimum for a VAT group member, except on fixed assets under the instalments regime', () => {
    expect(minimum('2026-12-12', D.RegimeNormal(null), 1, true)).toEqual({ minimumCents: 0, admissible: true })
    expect(minimum('2026-12-12', D.AcomptesImmobilisations(null), 1, true)).toEqual({ minimumCents: 76_000, admissible: false })
  })
  it('has no rule before the version of 2013', () => {
    expect(textInForce(Cgian2_242_0_c, '2013-06-06')).toBeNull()
  })
})

describe('VAT credit after a refund request (CGI ann. II art. 242-0 E)', () => {
  it('carries forward only what is not requested', () => {
    const after = (credit: number, requested: number) => {
      const r = Cgian2_242_0_e.creditApresDemande({ dateAppreciationIn: date('2026-12-12'), creditIn: money(credit), remboursementDemandeIn: money(requested) })
      return { refundCents: cents(r.remboursementRetenu), carryForwardCents: cents(r.creditImputable) }
    }
    expect(after(120_000, 76_000)).toEqual({ refundCents: 76_000, carryForwardCents: 44_000 })
    expect(after(120_000, 150_000)).toEqual({ refundCents: 120_000, carryForwardCents: 0 })
    expect(after(2 ** 33, 2 ** 32).carryForwardCents).toBe(2 ** 32)
  })
})

describe('leasing company VAT credit (CGI ann. II art. 242-0 I)', () => {
  it('asks 760 € a quarter', () => {
    const q = (credit: number) => Cgian2_242_0_i.demandeTrimestrielle({ dateAppreciationIn: date('2026-12-12'), creditIn: money(credit) })
    expect(q(76_000).recevable).toBe(true)
    expect(q(75_999).recevable).toBe(false)
    expect(cents(q(75_999).montantMinimal)).toBe(76_000)
  })
})

describe('franchise from 2027', () => {
  it('adds the operations of the other member states for the European ceiling (CIBS art. L233-14)', () => {
    const amounts = (national: number, others: number) => {
      const r = Cibs_l233_14.montantsDeReference({ dateAppreciationIn: date('2027-01-01'), operationsTerritoiresNationauxIn: money(national), operationsAutresEtatsMembresIn: money(others) })
      return { french: cents(r.montantPlafondFrancais), european: cents(r.montantPlafondEuropeen) }
    }
    expect(amounts(6_000_000, 4_500_050)).toEqual({ french: 6_000_000, european: 10_500_050 })
    expect(amounts(2 ** 33, 2 ** 33).european).toBe(2 ** 34)
    expect(textInForce(Cibs_l233_14, '2026-12-31')).toBeNull()
  })
  it('qualifies the franchise operation as an exonération dérogatoire (CIBS art. L233-21)', () => {
    const exempt = (under: boolean) => Cibs_l233_21.operationFranchisee({ dateAppreciationIn: date('2027-01-01'), soumiseALaFranchiseFrancaiseIn: under }).exonerationDerogatoire
    expect(exempt(true)).toBe(true)
    expect(exempt(false)).toBe(false)
    expect(textInForce(Cibs_l233_21, '2026-12-31')).toBeNull()
  })
})
