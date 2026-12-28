import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import * as Ccom_l441_10 from '../../src/modules/Ccom_l441_10.js'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_287 from '../../src/modules/Cgi_287.js'
import * as Cgi_293_b from '../../src/modules/Cgi_293_b.js'
import * as Cibs_l233_3 from '../../src/modules/Cibs_l233_3.js'
import { CatalaError, absent, cents, date, integer, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const on = (day: string) => ({ dateAppreciationIn: date(day) })

// Every generated module, read from disk: a new article in Catala is tested without editing this list.
const GENERATED = new URL('../../src/generated/', import.meta.url)
const MODULES = await Promise.all(
  readdirSync(GENERATED)
    .filter((f) => f.endsWith('.ts') && !f.endsWith('_internal.ts'))
    .sort()
    .map(async (f) => [f.slice(0, -3), (await import(new URL(f, GENERATED).href)) as { __tests?: Record<string, () => unknown> }] as const),
)

describe('Catala test scopes (results of the Catala interpreter, embedded by --autotest)', () => {
  it('finds the modules of the articles in Catala', () => {
    expect(MODULES.filter(([, m]) => m.__tests).length).toBeGreaterThanOrEqual(19)
  })
  for (const [module, { __tests: tests }] of MODULES) {
    for (const [scope, run] of Object.entries(tests ?? {})) {
      it(`${module}.${scope}`, () => {
        expect(() => run()).not.toThrow()
      })
    }
  }
})


type Turnover = { toutesOperations: bigint; prestationsDeServices: bigint; operationsMetiers: bigint; autresOperations: bigint }
const general = (all: number, services = 0): Turnover => ({ toutesOperations: money(all), prestationsDeServices: money(services), operationsMetiers: money(0), autresOperations: money(0) })
const lawyer = (professional: number, other = 0): Turnover => ({ toutesOperations: money(professional + other), prestationsDeServices: money(0), operationsMetiers: money(professional), autresOperations: money(other) })
const ceiling = (p: { anneeCivilePrecedente: bigint; anneeEnCours: bigint }) => ({ previousYearCents: cents(p.anneeCivilePrecedente), currentYearCents: cents(p.anneeEnCours) })

/** The franchise en base: CGI 293 B until 2026, CIBS L233-3 (with L233-9 and L233-10) from 2027. */
function franchise(day: string, previous: Turnover, current: Turnover, o: { lawyer?: boolean; territory?: boolean; waived?: boolean } = {}) {
  const input = {
    ...on(day),
    territoireIn: o.territory ?? true,
    renonciationIn: o.waived ?? false,
    chiffreAffairesAnneePrecedenteIn: previous,
    chiffreAffairesAnneeEnCoursIn: current,
    debutActiviteIn: absent,
  }
  if (textInForce(Cibs_l233_3, day)) {
    const A = Cibs_l233_3.Activite
    return Cibs_l233_3.entrepriseFranchisee({ ...input, activiteIn: o.lawyer ? A.AvocatAuteurArtisteInterprete(null) : A.Generale(null) })
  }
  const A = Cgi_293_b.Activite
  return Cgi_293_b.entrepriseFranchisee({ ...input, chiffreAffairesPenultiemeAnneeIn: general(0), activiteOcculteIn: false, outreMerIn: false, activiteIn: o.lawyer ? A.AvocatAuteurArtisteInterprete(null) : A.Generale(null) })
}

describe('franchise en base (CGI art. 293 B; CIBS art. L233-3, L233-9 and L233-10)', () => {
  it('has no rule before 2002-03-31, the first version held', () => {
    expect(textInForce(Cgi_293_b, '2002-03-30')).toBeNull()
    expect(textInForce(Cgi_293_b, '2002-03-31')?.version).toBe('Cgi293b2002_03_31')
    expect(textInForce(Cgi_293_b, '2017-05-04')?.version).toBe('Cgi293b2017_03_02')
    expect(textInForce(Cgi_293_b, '2017-05-05')?.version).toBe('Cgi293b2017_05_05')
    expect(textInForce(Cibs_l233_3, '2025-02-28')).toBeNull()
    expect(textInForce(Cgi_293_b, '2025-03-01')?.version).toBe('Cgi293B')
  })

  it('reads the ceilings of 2019 to 2024, with the higher ceiling when the year before last stayed under the base one', () => {
    const r = Cgi_293_b.entrepriseFranchisee({ ...on('2024-06-30'), activiteIn: Cgi_293_b.Activite.Generale(null), territoireIn: true, renonciationIn: false, chiffreAffairesPenultiemeAnneeIn: general(9_000_000), chiffreAffairesAnneePrecedenteIn: general(9_500_000), chiffreAffairesAnneeEnCoursIn: general(0), activiteOcculteIn: false, outreMerIn: false, debutActiviteIn: absent })
    expect(ceiling(r.plafondPrincipal)).toEqual({ previousYearCents: 10_100_000, currentYearCents: 10_100_000 })
    expect(r).toMatchObject({ franchisee: true, effetAuPremierJourDuMois: true })
  })

  it('applies CGI 293 B up to 2026-12-31 and the CIBS from 2027-01-01, with the same ceilings', () => {
    expect(textInForce(Cgi_293_b, '2026-12-31')?.version).toBe('Cgi293B')
    expect(textInForce(Cibs_l233_3, '2026-12-31')).toBeNull()
    expect(textInForce(Cgi_293_b, '2027-01-01')).toBeNull()
    expect(textInForce(Cibs_l233_3, '2027-01-01')?.version).toBe('Cibs')
    for (const day of ['2026-12-31', '2027-01-01']) {
      const r = franchise(day, general(8_500_000, 3_750_000), general(9_350_000, 4_125_000))
      expect(r.franchisee).toBe(true)
      expect(ceiling(r.plafondPrincipal)).toEqual({ previousYearCents: 8_500_000, currentYearCents: 9_350_000 })
      expect(ceiling(r.plafondSecondaire)).toEqual({ previousYearCents: 3_750_000, currentYearCents: 4_125_000 })
      expect(franchise(day, general(8_500_001), general(0))).toMatchObject({ franchisee: false, depassementAnneePrecedente: true })
      expect(franchise(day, general(0), general(5_000_000, 4_125_001))).toMatchObject({ franchisee: false, depassementAnneeEnCours: true })
    }
  })

  it('uses the ceilings of 293 B, I bis, then of L233-10, for avocats, auteurs and artistes-interprètes', () => {
    for (const day of ['2026-06-30', '2027-06-30']) {
      const ok = franchise(day, lawyer(5_000_000, 3_500_000), lawyer(5_500_000, 3_850_000), { lawyer: true })
      expect(ok.franchisee).toBe(true)
      expect(ceiling(ok.plafondPrincipal)).toEqual({ previousYearCents: 5_000_000, currentYearCents: 5_500_000 })
      expect(ceiling(ok.plafondSecondaire)).toEqual({ previousYearCents: 3_500_000, currentYearCents: 3_850_000 })
      expect(franchise(day, lawyer(0, 3_500_001), lawyer(0), { lawyer: true }).franchisee).toBe(false)
    }
  })

  it('applies the territory and renonciation conditions', () => {
    expect(franchise('2027-01-01', general(0), general(0)).franchisee).toBe(true)
    expect(franchise('2027-01-01', general(0), general(0), { territory: false }).franchisee).toBe(false)
    expect(franchise('2027-01-01', general(0), general(0), { waived: true }).franchisee).toBe(false)
  })

  it('handles turnovers above 2^31 cents exactly', () => {
    expect(franchise('2027-02-01', general(TWO_POW_31 + 1), general(3_000_000_000_000))).toMatchObject({ franchisee: false, depassementAnneePrecedente: true, depassementAnneeEnCours: true })
  })

  it('never guesses in the generated code either: the main scope fails without a version', () => {
    const zero = general(0)
    expect(() =>
      Cgi_293_b.entrepriseFranchisee({ ...on('2002-03-30'), activiteIn: Cgi_293_b.Activite.Generale(null), territoireIn: true, renonciationIn: false, chiffreAffairesPenultiemeAnneeIn: zero, chiffreAffairesAnneePrecedenteIn: zero, chiffreAffairesAnneeEnCoursIn: zero, activiteOcculteIn: false, outreMerIn: false, debutActiviteIn: absent }),
    ).toThrow(CatalaError)
  })
})

const ca3 = (day: string, previous: number, current: number, annualVat = 0, monthlyOption = false) =>
  Cgi_287.periodiciteCA3({ ...on(day), chiffreAffairesAnneePrecedenteIn: money(previous), chiffreAffairesAnneeEnCoursIn: money(current), taxeExigibleAnnuelleIn: money(annualVat), optionMensuelleIn: monthlyOption })
const centsOrNull = (o: Parameters<typeof optional<bigint>>[0]) => {
  const v = optional(o)
  return v === null ? null : cents(v)
}

describe('CA3 periodicity (CGI art. 287, 2 until 2026; 3 and 3 bis from 2027)', () => {
  it('has no rule before 2002-03-31, and from 2002 applies the 4 000 € rule of 287, 2', () => {
    expect(textInForce(Cgi_287, '2002-03-30')).toBeNull()
    expect(textInForce(Cgi_287, '2010-12-01')?.version).toBe('Cgi287_2010_01_01')
    expect(ca3('2002-04-01', 0, 0, 399_999).periodicite.tag).toBe('Trimestrielle')
    expect(textInForce(Cgi_287, '2014-10-01')?.version).toBe('Cgi287_2011_01_01')
    const r = ca3('2014-10-01', 0, 0, 399_999)
    expect(r.periodicite.tag).toBe('Trimestrielle')
    expect(centsOrNull(r.seuilTaxeAnnuelle)).toBe(400_000)
    expect(textInForce(Cgi_287, '2024-12-01')?.version).toBe('Cgi287_2022_01_01')
    expect(ca3('2024-12-01', 0, 0, 400_000).periodicite.tag).toBe('Mensuelle')
    expect(textInForce(Cgi_287, '2024-12-01')?.text?.source).toBe('LEGIARTI000044983781')
  })

  it('in 2026, is quarterly under 4 000 € of annual VAT, whatever the turnover', () => {
    expect(textInForce(Cgi_287, '2026-10-01')?.version).toBe('Cgi287_2026')
    const r = ca3('2026-10-01', 200_000_000, 150_000_000, 399_999)
    expect(r.periodicite.tag).toBe('Trimestrielle')
    expect(centsOrNull(r.seuilTaxeAnnuelle)).toBe(400_000)
    expect(centsOrNull(r.seuilAnneePrecedente)).toBeNull()
    expect(centsOrNull(r.seuilAnneeEnCours)).toBeNull()
    expect(ca3('2026-12-01', 0, 0, 400_000).periodicite.tag).toBe('Mensuelle')
    expect(ca3('2026-12-01', 0, 0, 0, true).periodicite.tag).toBe('Mensuelle')
  })

  it('needs no annual VAT from 2027', () => {
    expect(ca3('2027-01-01', 0, 0).periodicite.tag).toBe('Trimestrielle')
  })

  it('switches on 2027-01-01: the same company goes from monthly (VAT of 4 000 €) to quarterly (turnover under 1 000 000 €)', () => {
    expect(textInForce(Cgi_287, '2026-12-01')?.version).toBe('Cgi287_2026')
    expect(ca3('2026-12-01', 5_000_000, 0, 400_000).periodicite.tag).toBe('Mensuelle')
    expect(textInForce(Cgi_287, '2027-01-01')?.version).toBe('Cgi287_2027')
    const r = ca3('2027-01-01', 5_000_000, 0, 400_000)
    expect(r.periodicite.tag).toBe('Trimestrielle')
    expect(centsOrNull(r.seuilTaxeAnnuelle)).toBeNull()
    expect(centsOrNull(r.seuilAnneePrecedente)).toBe(100_000_000)
    expect(centsOrNull(r.seuilAnneeEnCours)).toBe(110_000_000)
  })

  it('from 2027, applies the turnover thresholds and the option', () => {
    const r = ca3('2027-01-01', 100_000_000, 110_000_000)
    expect(r.periodicite.tag).toBe('Trimestrielle')
    expect(r.conditionsTrimestriellesRemplies).toBe(true)
    expect(ca3('2027-01-01', 100_000_001, 0).periodicite.tag).toBe('Mensuelle')
    const excess = ca3('2027-09-01', 0, 110_000_001)
    expect(excess.periodicite.tag).toBe('Mensuelle')
    expect(excess.depassementEnCoursDAnnee).toBe(true)
    expect(ca3('2027-04-01', 0, 0, 0, true).periodicite.tag).toBe('Mensuelle')
  })

  it('handles turnovers above 2^31 cents exactly', () => {
    expect(ca3('2027-01-01', 50_000_000_000, TWO_POW_31 * 4).periodicite.tag).toBe('Mensuelle')
    expect(ca3('2026-01-01', 50_000_000_000, 0, TWO_POW_31).periodicite.tag).toBe('Mensuelle')
  })
})

const corporateTax = (day: string, profit: number, turnover: number, length: Cgi_219.DureeExercice = Cgi_219.DureeExercice.MoisEntiers(integer(12)), heldByNaturalPersons75 = true) =>
  Cgi_219.impotSurLesSocietes({ ...on(day), beneficeImposableIn: money(profit), chiffreAffairesIn: money(turnover), dureeExerciceIn: length, capitalEntierementLibereIn: true, detentionPersonnesPhysiquesIn: heldByNaturalPersons75 })
const amounts = (r: ReturnType<typeof corporateTax>) => ({
  roundedProfitCents: cents(r.beneficeArrondi),
  turnoverTwelveMonthsCents: cents(r.chiffreAffairesDouzeMois),
  reducedRateApplies: r.tauxReduitApplicable,
  reducedRateCeilingCents: cents(r.plafondTauxReduit),
  reducedBaseCents: cents(r.baseTauxReduit),
  normalBaseCents: cents(r.baseTauxNormal),
  reducedTaxCents: cents(r.impotTauxReduit),
  normalTaxCents: cents(r.impotTauxNormal),
  taxCents: cents(r.impot),
})

describe('impôt sur les sociétés (CGI art. 219, I; art. 1657, 1 for the rounding)', () => {
  it('has no rule for an exercice closed before 2023-01-01', () => {
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })

  it('names the version of art. 219 in force at the closing date, with the same rates', () => {
    for (const [day, version] of [['2025-12-31', 'Cgi219_2023'], ['2026-02-20', 'Cgi219_2023'], ['2026-02-21', 'Cgi219_2026'], ['2027-12-31', 'Cgi219_2026']] as const) {
      expect(textInForce(Cgi_219, day)?.version).toBe(version)
      expect(amounts(corporateTax(day, 10_000_000, 200_000_000))).toMatchObject({ reducedBaseCents: 4_250_000, normalBaseCents: 5_750_000, reducedTaxCents: 637_500, normalTaxCents: 1_437_500, taxCents: 2_075_000 })
    }
  })

  it('prorates the ceiling and annualizes the turnover of a short exercice', () => {
    expect(amounts(corporateTax('2027-06-30', 3_000_049, 600_000_000, Cgi_219.DureeExercice.MoisEntiers(integer(6))))).toMatchObject({ roundedProfitCents: 3_000_000, turnoverTwelveMonthsCents: 1_200_000_000, reducedRateApplies: false, reducedRateCeilingCents: 2_125_000, taxCents: 750_000 })
  })

  it('keeps 10 000 000 € of turnover inside the reduced rate (n’excédant pas)', () => {
    expect(corporateTax('2026-12-31', 100_000, 1_000_000_000).tauxReduitApplicable).toBe(true)
    expect(corporateTax('2026-12-31', 100_000, 1_000_000_001).tauxReduitApplicable).toBe(false)
  })

  it('rounds the profit to the euro, 0,50 € counting for one, and taxes nothing on a loss', () => {
    const days365 = Cgi_219.DureeExercice.Jours(integer(365))
    expect(cents(corporateTax('2027-12-31', 1_050, 0, days365).beneficeArrondi)).toBe(1_100)
    expect(cents(corporateTax('2027-12-31', 1_049, 0, days365).beneficeArrondi)).toBe(1_000)
    expect(cents(corporateTax('2027-12-31', -500_000, 0).impot)).toBe(0)
  })

  it('handles profits above 2^31 cents exactly', () => {
    expect(cents(corporateTax('2027-12-31', 5_000_000_000, 40_000_000_000, Cgi_219.DureeExercice.Jours(integer(365)), false).impot)).toBe(1_250_000_000)
    const big = corporateTax('2026-12-31', 123_456_789_012, 0)
    expect(cents(big.impot)).toBe(637_500 + Math.round(((123_456_789_000 - 4_250_000) * 0.25) / 100) * 100)
  })
})

const maxDue = (day: string, periodic = false) => {
  const r = Ccom_l441_10.delaiMaximalPaiement({ ...on(day), facturePeriodiqueIn: periodic })
  return {
    maxDueDate: isoDate(r.echeanceMaximale),
    sixtyDays: isoDate(r.soixanteJours),
    fortyFiveDaysThenEndOfMonth: isoDate(r.quaranteCinqJoursPuisFinDeMois),
    endOfMonthThenFortyFiveDays: isoDate(r.finDeMoisPuisQuaranteCinqJours),
  }
}

describe('maximum payment term (Code de commerce art. L441-10, I)', () => {
  it('has no rule before 2019-04-26', () => {
    expect(textInForce(Ccom_l441_10, '2019-04-25')).toBeNull()
  })

  it('takes the latest of 60 days and the two readings of 45 days end of month', () => {
    expect(textInForce(Ccom_l441_10, '2026-01-10')?.version).toBe('Ccom2019')
    expect(maxDue('2026-01-10')).toEqual({ sixtyDays: '2026-03-11', fortyFiveDaysThenEndOfMonth: '2026-02-28', endOfMonthThenFortyFiveDays: '2026-03-17', maxDueDate: '2026-03-17' })
    expect(maxDue('2028-02-29')).toEqual({ sixtyDays: '2028-04-29', fortyFiveDaysThenEndOfMonth: '2028-04-30', endOfMonthThenFortyFiveDays: '2028-04-14', maxDueDate: '2028-04-30' })
  })

  it('reads the 2019 version up to 2026-12-31 and the 2027 version after, 45 days for a periodic invoice', () => {
    expect(textInForce(Ccom_l441_10, '2026-12-31')?.version).toBe('Ccom2019')
    expect(maxDue('2026-12-31').maxDueDate).toBe('2027-03-01')
    expect(maxDue('2026-12-31', true).maxDueDate).toBe('2027-02-14')
    expect(textInForce(Ccom_l441_10, '2027-01-01')).toMatchObject({ version: 'Ccom2027', text: { source: 'LEGIARTI000054567689' } })
    expect(maxDue('2027-01-01', true).maxDueDate).toBe('2027-02-15')
  })
})

const term = (day: string, receivedOrPerformedOn: string, o: { agreedDueDate?: string; periodic?: boolean; endOfMonthExpresslyAgreed?: boolean } = {}) => {
  const r = Ccom_l441_10.delaiDeReglement({
    ...on(day),
    dateReceptionOuExecutionIn: date(receivedOrPerformedOn),
    delaiConvenuIn: o.agreedDueDate !== undefined,
    echeanceConvenueIn: date(o.agreedDueDate ?? day),
    facturePeriodiqueIn: o.periodic ?? false,
    finDeMoisStipuleeIn: o.endOfMonthExpresslyAgreed ?? false,
  })
  return { defaultDueDate: isoDate(r.echeanceSuppletive), agreedTermCap: isoDate(r.plafondDuDelaiConvenu), dueDate: isoDate(r.echeance), withinCap: r.dansLesPlafonds }
}

describe('payment term (Code de commerce art. L441-10, I)', () => {
  it('runs the default 30 days from the receipt or the performance, not the invoice', () => {
    expect(term('2026-01-10', '2026-01-05')).toEqual({ defaultDueDate: '2026-02-04', dueDate: '2026-02-04', withinCap: true, agreedTermCap: '2026-03-11' })
  })

  it('applies an agreed due date within its cap', () => {
    expect(term('2026-01-10', '2026-01-05', { agreedDueDate: '2026-03-11' })).toMatchObject({ dueDate: '2026-03-11', withinCap: true })
    expect(term('2026-01-10', '2026-01-05', { agreedDueDate: '2026-03-12' }).withinCap).toBe(false)
    expect(term('2026-01-10', '2026-01-05', { agreedDueDate: '2026-03-17', endOfMonthExpresslyAgreed: true })).toMatchObject({ agreedTermCap: '2026-03-17', withinCap: true })
  })

  it('caps a periodic invoice at 45 days, in the 2027 version too', () => {
    expect(textInForce(Ccom_l441_10, '2027-01-01')?.version).toBe('Ccom2027')
    expect(term('2027-01-01', '2026-12-31', { agreedDueDate: '2027-02-16', periodic: true })).toMatchObject({ agreedTermCap: '2027-02-15', withinCap: false })
  })
})
