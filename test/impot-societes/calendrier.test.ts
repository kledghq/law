import { describe, expect, it } from 'vitest'
import * as Cgi_1668 from '../../src/modules/Cgi_1668.js'
import * as Cgi_209 from '../../src/modules/Cgi_209.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgian3_359 from '../../src/modules/Cgian3_359.js'
import * as Cgian3_360_bis from '../../src/modules/Cgian3_360_bis.js'
import { cents, date, decimal, decimalOf, int, isoDate, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

/** The day after `day`: the opening of the exercice, the day CGI ann. III art. 360 bis is read on. */
function dayAfter(day: string): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

function instalmentDates(previousClosing: string, closing: string) {
  const r = Cgian3_360_bis.echeancesAcomptes({ ...on(dayAfter(previousClosing)), clotureExercicePrecedentIn: date(previousClosing), clotureExerciceIn: date(closing) })
  return { firstDue: isoDate(r.premierAcompte), count: int(r.nombreAcomptes), dueDates: r.echeances.map(isoDate) }
}

describe('due days of the acomptes (CGI ann. III art. 360 bis)', () => {
  it('gives the four quarterly days of a calendar exercice', () => {
    expect(textInForce(Cgian3_360_bis, '2026-01-01')?.text?.source).toBe('LEGIARTI000006299585')
    expect(instalmentDates('2025-12-31', '2026-12-31')).toEqual({ firstDue: '2026-03-15', count: 4, dueDates: ['2026-03-15', '2026-06-15', '2026-09-15', '2026-12-15'] })
  })

  it('follows the table of art. 360 bis at its bounds (19th and 20th)', () => {
    expect(instalmentDates('2026-02-19', '2027-02-19').dueDates).toEqual(['2026-03-15', '2026-06-15', '2026-09-15', '2026-12-15'])
    expect(instalmentDates('2026-02-20', '2027-02-20').dueDates).toEqual(['2026-06-15', '2026-09-15', '2026-12-15', '2027-03-15'])
    expect(instalmentDates('2025-11-20', '2026-11-20').firstDue).toBe('2026-03-15')
  })

  it('counts the quarterly days within a short or long exercice (BOI-IS-DECLA-20-10 § 70)', () => {
    expect(instalmentDates('2026-02-28', '2026-11-30').dueDates).toEqual(['2026-06-15', '2026-09-15', '2026-12-15'])
    const long = instalmentDates('2026-01-31', '2027-12-31')
    expect(long.count).toBe(8)
    expect(long.dueDates.at(-1)).toBe('2027-12-15')
  })

  it('has no rule before 2005', () => {
    expect(textInForce(Cgian3_360_bis, dayAfter('2003-12-31'))).toBeNull()
  })
})

describe('balance of the IS (CGI art. 1668, 2)', () => {
  it('is 15 May after a closing on 31 December, the 15th of the fourth month otherwise', () => {
    expect(isoDate(Cgi_1668.dateSolde(on('2026-12-31')).dateLimite)).toBe('2027-05-15')
    expect(isoDate(Cgi_1668.dateSolde(on('2026-06-30')).dateLimite)).toBe('2026-10-15')
    expect(isoDate(Cgi_1668.dateSolde(on('2026-03-31')).dateLimite)).toBe('2026-07-15')
  })

  it('has no rule before 2020', () => {
    expect(textInForce(Cgi_1668, '2019-12-31')).toBeNull()
  })
})

describe('liquidation of the IS (CGI art. 1668, 2)', () => {
  const settle = (taxDue: number, paid: number, otherTaxes: number) =>
    Cgi_1668.liquidation({ ...on('2026-12-31'), impotDuIn: money(taxDue), acomptesVersesIn: money(paid), autresImpotsDirectsDusIn: money(otherTaxes), dateDepotIn: date('2027-05-15') })

  it('asks the balance, or refunds the excess within thirty days', () => {
    const due = settle(1_200_000, 900_000, 0)
    expect(cents(due.complement)).toBe(300_000)
    expect(cents(due.excedentRestitue)).toBe(0)
    const refund = settle(0, 900_000, 100_000)
    expect(cents(refund.complement)).toBe(0)
    expect(cents(refund.excedentRestitue)).toBe(800_000)
    expect(isoDate(refund.dateLimiteRestitution)).toBe('2027-06-14')
  })

  it('handles amounts above 2^31 cents', () => {
    expect(cents(settle(3_000_000_000, 2_500_000_001, 0).complement)).toBe(499_999_999)
  })
})

describe('reference exercice of an acompte (CGI ann. III art. 359, 1)', () => {
  it('uses the exercice before the last until the return of the last is due, then regularises', () => {
    const before = Cgian3_359.exerciceDeReference({ ...on('2026-03-15'), clotureDernierExerciceIn: date('2025-12-31'), dateLimiteDeclarationIn: date('2026-05-05') })
    expect(before.dernierExerciceClosRetenu).toBe(false)
    expect(before.regulariseALAcompteSuivant).toBe(true)
    const after = Cgian3_359.exerciceDeReference({ ...on('2026-06-15'), clotureDernierExerciceIn: date('2025-12-31'), dateLimiteDeclarationIn: date('2026-05-05') })
    expect(after.dernierExerciceClosRetenu).toBe(true)
    expect(after.regulariseALAcompteSuivant).toBe(false)
  })
})

describe('capital conditions of the reduced rate (CGI art. 219, I, b)', () => {
  const capital = (input: { uncalled?: number; naturalPersons: number; companies?: { share: number; naturalPersons: number }[]; ventureCapital?: number }) =>
    Cgi_219.detentionCapital({
      ...on('2026-12-31'),
      capitalSouscritNonAppeleIn: money(input.uncalled ?? 0),
      capitalAppeleNonVerseIn: money(0),
      partPersonnesPhysiquesIn: decimal(input.naturalPersons),
      societesIn: (input.companies ?? []).map((c) => ({ part: decimal(c.share), chiffreAffairesConforme: true, capitalEntierementLibere: true, partPersonnesPhysiques: decimal(c.naturalPersons) })),
      partCapitalRisqueSansDependanceIn: decimal(input.ventureCapital ?? 0),
    })

  it('counts natural persons directly and through a qualifying company', () => {
    const r = capital({ naturalPersons: 0.2, companies: [{ share: 0.6, naturalPersons: 0.8 }] })
    expect(r.capitalEntierementLibere).toBe(true)
    expect(decimalOf(r.partRetenue)).toBe(0.8)
    expect(r.detentionPersonnesPhysiques).toBe(true)
    expect(capital({ naturalPersons: 0.2, companies: [{ share: 0.6, naturalPersons: 0.74 }] }).detentionPersonnesPhysiques).toBe(false)
  })

  it('sets venture capital aside and needs the capital fully paid up', () => {
    expect(capital({ naturalPersons: 0.6, ventureCapital: 0.2 }).detentionPersonnesPhysiques).toBe(true)
    expect(capital({ uncalled: 2_500_000_000, naturalPersons: 1 }).capitalEntierementLibere).toBe(false)
  })

  it('has no rule before 2023', () => {
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })
})

describe('first IS period (CGI art. 209, I, second paragraph)', () => {
  const first = (created: string, firstClosing: string, balanceSheetInFirstYear = false) => {
    const r = Cgi_209.premierePeriode({ ...on(firstClosing), dateCreationIn: date(created), bilanDressePremiereAnneeIn: balanceSheetInFirstYear })
    return { ruleApplies: r.regleApplicable, firstPeriodEnd: isoDate(r.finPremierePeriode), twoPeriods: r.deuxPeriodes }
  }

  it('ends the first period on 31 December of the year after creation', () => {
    expect(first('2026-03-01', '2028-03-31')).toEqual({ ruleApplies: true, firstPeriodEnd: '2027-12-31', twoPeriods: true })
    expect(first('2026-03-01', '2027-06-30')).toMatchObject({ firstPeriodEnd: '2027-06-30', twoPeriods: false })
    expect(first('2026-03-01', '2026-12-31', true)).toMatchObject({ ruleApplies: false, twoPeriods: false })
  })
  it('has no rule held for closings before 1 January 2013', () => {
    expect(textInForce(Cgi_209, '2012-12-31')).toBeNull()
    expect(first('2012-03-01', '2013-06-30')).toEqual({ ruleApplies: true, firstPeriodEnd: '2013-06-30', twoPeriods: false })
  })
})
