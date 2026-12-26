import { describe, expect, it } from 'vitest'
import * as Cgi_261 from '../../src/modules/Cgi_261.js'
import * as Cgi_261_d from '../../src/modules/Cgi_261_d.js'
import * as Cgi_298_septies from '../../src/modules/Cgi_298_septies.js'
import * as Cgian2_207 from '../../src/modules/Cgian2_207.js'
import * as Cgian2_209 from '../../src/modules/Cgian2_209.js'
import * as Cgian4_28_00_a from '../../src/modules/Cgian4_28_00_a.js'
import * as Cibs_l213_212 from '../../src/modules/Cibs_l213_212.js'
import * as Cibs_l223_24 from '../../src/modules/Cibs_l223_24.js'
import * as Cibs_l223_25 from '../../src/modules/Cibs_l223_25.js'
import * as Cibs_l223_26 from '../../src/modules/Cibs_l223_26.js'
import * as Cibs_l231_22 from '../../src/modules/Cibs_l231_22.js'
import * as Cibs_l231_23 from '../../src/modules/Cibs_l231_23.js'
import * as Cibs_l231_31 from '../../src/modules/Cibs_l231_31.js'
import { cents, date, decimal, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const pct = (x: number) => decimal(x / 100)

// Coefficients in whole percents: liability, taxation, admission.
type Coefficients = { liability: number; taxation: number; admission: number }
const full: Coefficients = { liability: 100, taxation: 100, admission: 100 }
const taxation = (t: number): Coefficients => ({ ...full, taxation: t })

const N = Cgian2_207.NatureBien
const movable = N.BienMeuble(null)
const immovable = N.Immeuble(null)

describe('regularisation period (CGI ann. II art. 207, II, 1 and 3)', () => {
  it('is 5 years, 20 for a building, the lease years capped at 20', () => {
    const years = (natureIn: Cgian2_207.NatureBien) => int(Cgian2_207.periodeRegularisation({ ...on('2026-12-31'), natureIn }).duree)
    expect(years(movable)).toBe(5)
    expect(years(immovable)).toBe(20)
    expect(years(N.ImmeubleCreditBail(integer(12)))).toBe(12)
    expect(years(N.ImmeubleCreditBail(integer(25)))).toBe(20)
  })
  it('has no rule before 2010-09-13', () => {
    expect(textInForce(Cgian2_207, '2010-09-12')).toBeNull()
  })
})

const annual = (day: string, natureIn: Cgian2_207.NatureBien, vatCents: number, year: Coefficients, reference: Coefficients, singleTaxablePersonOption = false) =>
  Cgian2_207.regularisationAnnuelle({
    ...on(day),
    natureIn,
    taxeInitialeIn: money(vatCents),
    assujettissementAnneeIn: pct(year.liability),
    taxationAnneeIn: pct(year.taxation),
    admissionAnneeIn: pct(year.admission),
    assujettissementReferenceIn: pct(reference.liability),
    taxationReferenceIn: pct(reference.taxation),
    admissionReferenceIn: pct(reference.admission),
    membreAssujettiUniqueAvecOptionIn: singleTaxablePersonOption,
  })

describe('yearly regularisation (CGI ann. II art. 207, II)', () => {
  it('gives a fifth of the VAT times the gap of the coefficients', () => {
    const r = annual('2025-12-31', movable, 1_000_000, taxation(80), taxation(60))
    expect(r.regularisationDue).toBe(true)
    expect(cents(r.regularisation)).toBe(40_000)
    expect(percentOf(r.coefficientAnnee)).toBe(80)
    expect(percentOf(r.coefficientReference)).toBe(60)
    expect(isoDate(r.dateLimite)).toBe('2026-04-24')
    expect(textInForce(Cgian2_207, '2025-12-31')).toMatchObject({ version: 'Cgian2207_2023_01_01', text: { source: 'LEGIARTI000046086720' } })
  })
  it('gives a negative amount to pay back, and the version of the day', () => {
    const r = annual('2014-12-31', movable, 1_000_000, taxation(40), taxation(60))
    expect(cents(r.regularisation)).toBe(-40_000)
    expect(isoDate(r.dateLimite)).toBe('2015-04-24')
    expect(textInForce(Cgian2_207, '2014-12-31')?.version).toBe('Cgian2207_2010_09_13')
    expect(textInForce(Cgian2_207, '2015-12-31')?.version).toBe('Cgian2207_2015_08_06')
    expect(textInForce(Cgian2_207, '2022-12-31')?.version).toBe('Cgian2207_2016_01_01')
  })
  it('does nothing when the gap is a tenth or less', () => {
    const r = annual('2025-12-31', movable, 1_000_000, taxation(70), taxation(60))
    expect(r.regularisationDue).toBe(false)
    expect(cents(r.regularisation)).toBe(0)
    expect(cents(annual('2025-12-31', movable, 1_000_000, taxation(71), taxation(60)).regularisation)).toBe(22_000)
  })
  it('does nothing when the reference liability coefficient is nil', () => {
    expect(annual('2025-12-31', movable, 1_000_000, full, { ...full, liability: 0 }).regularisationDue).toBe(false)
  })
  it('uses twentieths for a building, above 2^31 cents', () => {
    expect(cents(annual('2025-12-31', immovable, 2 ** 33, taxation(57), taxation(25)).regularisation)).toBe(137_438_953)
  })
  it('gives 24 May to the member of an assujetti unique, from 2023 only', () => {
    expect(isoDate(annual('2025-12-31', movable, 1_000_000, taxation(80), taxation(60), true).dateLimite)).toBe('2026-05-24')
    expect(isoDate(annual('2022-12-31', movable, 1_000_000, taxation(80), taxation(60), true).dateLimite)).toBe('2023-04-24')
  })
})

const E = Cgian2_207.Evenement
const global = (day: string, natureIn: Cgian2_207.NatureBien, vatCents: number, firstYear: number, evenementIn: Cgian2_207.Evenement, reference: Coefficients, exempted = false) => {
  const r = Cgian2_207.regularisationGlobale({
    ...on(day),
    natureIn,
    taxeInitialeIn: money(vatCents),
    anneeDebutIn: integer(firstYear),
    evenementIn,
    assujettissementReferenceIn: pct(reference.liability),
    taxationReferenceIn: pct(reference.taxation),
    admissionReferenceIn: pct(reference.admission),
    dispenseIn: exempted,
  })
  return { remainingYears: int(r.anneesRestantes), regularisationCents: cents(r.regularisation), certificateVatCents: cents(r.taxeAttestation) }
}

describe('global regularisation (CGI ann. II art. 207, III)', () => {
  it('pays back the years left on a sale without VAT, and gives the VAT of the attestation', () => {
    expect(global('2025-07-01', movable, 1_000_000, 2023, E.CessionNonSoumise(null), full)).toEqual({ remainingYears: 2, regularisationCents: -400_000, certificateVatCents: 400_000 })
  })
  it('deducts more on a sale with VAT of an asset partly deducted', () => {
    expect(global('2025-07-01', movable, 1_000_000, 2023, E.CessionSoumise(null), taxation(40))).toMatchObject({ regularisationCents: 240_000, certificateVatCents: 0 })
  })
  it('counts the years after the year of the event (BOI-TVA-DED-60-20-10: 7 years for N+12 of 20)', () => {
    expect(global('2022-03-15', immovable, 20_000_000, 2010, E.CessationOperationsImposables(null), full)).toMatchObject({ remainingYears: 7, regularisationCents: -7_000_000 })
  })
  it('applies a new taxation coefficient to the years left', () => {
    expect(global('2024-02-01', movable, 1_000_000, 2023, E.ModificationTaxation(pct(25)), full).regularisationCents).toBe(-450_000)
  })
  it('is nil the last year of the period and for an exempted transfer', () => {
    expect(global('2027-12-31', movable, 1_000_000, 2023, E.CessionNonSoumise(null), full)).toMatchObject({ remainingYears: 0, regularisationCents: 0 })
    expect(global('2025-07-01', movable, 1_000_000, 2023, E.CessionNonSoumise(null), full, true)).toMatchObject({ regularisationCents: 0, certificateVatCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(global('2026-06-30', immovable, 2 ** 33, 2020, E.CessionNonSoumise(null), full)).toEqual({ remainingYears: 13, regularisationCents: -5_583_457_485, certificateVatCents: 5_583_457_485 })
  })
})

describe('repayment deadline (CGI ann. II art. 207, VI)', () => {
  it('is the 24th of the following month', () => {
    expect(isoDate(Cgian2_207.dateLimiteReversement(on('2026-03-10')).dateLimite)).toBe('2026-04-24')
    expect(isoDate(Cgian2_207.dateLimiteReversement(on('2026-12-31')).dateLimite)).toBe('2027-01-24')
  })
})

// One year of the deduction period of an investment good, from 2027 (CIBS L223-24, L223-25, L223-26, L231-31).
const investmentYear = (day: string, o: { vatCents: number; immovable: boolean; firstYear: number; deductiblePercent: number; firstYearDeductiblePercent?: number; changeTakenIntoAccount?: boolean }) => {
  const d = date(day)
  const period = Cibs_l223_24.periodeDeduction({ dateAppreciationIn: d, anneeDebutIn: integer(o.firstYear), immeubleIn: o.immovable, anneeIn: integer(d.year) })
  const kept = Cibs_l223_26.proportionRetenue({
    dateAppreciationIn: d,
    proportionPremiereAnneeIn: pct(o.firstYearDeductiblePercent ?? o.deductiblePercent),
    proportionAnneeIn: pct(o.deductiblePercent),
    anneeDePriseEnCompteIn: o.changeTakenIntoAccount ?? false,
  })
  const r = Cibs_l223_25.taxeDeductibleAnnee({ dateAppreciationIn: d, taxeIn: money(o.vatCents), immeubleIn: o.immovable, proportionDeductibleIn: kept.proportionRetenue })
  return {
    inPeriod: period.dansLaPeriode,
    lastYear: int(period.derniereAnnee),
    allocatedCents: cents(r.montantImpute),
    deemedIdentical: kept.reputeeIdentique,
    appliedPercent: percentOf(kept.proportionRetenue),
    // Outside the period, nothing is deductible for the year.
    deductibleCents: period.dansLaPeriode ? cents(r.taxeDeductible) : 0,
  }
}

describe('investment goods from 2027 (CIBS L223-24, L223-25, L223-26, L231-31)', () => {
  it('has no rule before 2027', () => {
    expect(textInForce(Cibs_l223_25, '2026-12-31')).toBeNull()
  })
  it('allocates 20 % a year, times the share of the year', () => {
    expect(investmentYear('2027-12-31', { vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 80 })).toMatchObject({ inPeriod: true, lastYear: 2031, allocatedCents: 200_000, appliedPercent: 80, deductibleCents: 160_000 })
    for (const m of [Cibs_l223_24, Cibs_l223_25, Cibs_l223_26]) expect(textInForce(m, '2027-12-31')).not.toBeNull()
  })
  it('keeps the share of the first year when the gap is 10 points or less', () => {
    expect(investmentYear('2028-12-31', { vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 70, firstYearDeductiblePercent: 60 })).toMatchObject({ deemedIdentical: true, appliedPercent: 60, deductibleCents: 120_000 })
    expect(investmentYear('2028-12-31', { vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 71, firstYearDeductiblePercent: 60 })).toMatchObject({ deemedIdentical: false, deductibleCents: 142_000 })
    expect(investmentYear('2028-12-31', { vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 65, firstYearDeductiblePercent: 60, changeTakenIntoAccount: true })).toMatchObject({ deemedIdentical: false, appliedPercent: 65 })
  })
  it('allocates 5 % a year over 20 years for a building, and nothing after the period', () => {
    expect(investmentYear('2046-06-30', { vatCents: 20_000_000, immovable: true, firstYear: 2027, deductiblePercent: 50 })).toMatchObject({ inPeriod: true, lastYear: 2046, allocatedCents: 1_000_000, deductibleCents: 500_000 })
    expect(textInForce(Cibs_l231_31, '2046-06-30')?.version).toBe('Cibsl23131_2027_01_01')
    expect(investmentYear('2032-06-30', { vatCents: 1_000_000, immovable: false, firstYear: 2027, deductiblePercent: 100 })).toMatchObject({ inPeriod: false, deductibleCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(investmentYear('2027-12-31', { vatCents: 2 ** 33, immovable: false, firstYear: 2027, deductiblePercent: 57 })).toMatchObject({ allocatedCents: 1_717_986_918, deductibleCents: 979_252_543 })
  })
})

describe('book value of fixed assets and sales to members (CGI ann. II art. 209)', () => {
  const bookValue = (price: number, deduction: number, regularisations = 0) =>
    cents(Cgian2_209.inscriptionImmobilisation({ ...on('2026-12-31'), prixTaxeCompriseIn: money(price), deductionIn: money(deduction), regularisationsIn: money(regularisations) }).valeurInscription)
  it('records the asset at its price less the deduction, corrected by regularisations (209, II)', () => {
    expect(bookValue(1_200_000, 200_000)).toBe(1_000_000)
    expect(bookValue(1_200_000, 90_000)).toBe(1_110_000)
    expect(bookValue(1_200_000, 200_000, -40_000)).toBe(1_040_000)
    expect(bookValue(10_307_921_510, 1_717_986_918)).toBe(2 ** 33)
  })
  it('splits sales to members at 10 % of the receipts (209, I, 4°, a)', () => {
    const r = Cgian2_209.ventesAuxMembres({ ...on('2026-12-31'), ventesAuxMembresIn: money(800_000), recettesTotalesIn: money(5_000_000) })
    expect([cents(r.limite), cents(r.ventesDansLaLimite), cents(r.ventesAuDela)]).toEqual([500_000, 500_000, 300_000])
    expect(textInForce(Cgian2_209, '2011-06-11')).toBeNull()
  })
})

describe('gifts of very low value (CGI ann. IV art. 28-00 A)', () => {
  const gift = (day: string, valueCents: number) => {
    const r = Cgian4_28_00_a.cadeauTresFaibleValeur({ ...on(day), valeurToutesTaxesComprisesIn: money(valueCents) })
    return { ceilingCents: cents(r.plafond), lowValue: r.tresFaibleValeur }
  }
  it('follows the ceilings of 65, 69 and 73 euros', () => {
    expect(gift('2016-06-12', 6_500)).toEqual({ ceilingCents: 6_500, lowValue: true })
    expect(textInForce(Cgian4_28_00_a, '2016-06-12')?.version).toBe('Cgian42800a2011_06_12')
    expect(gift('2016-06-13', 6_900)).toEqual({ ceilingCents: 6_900, lowValue: true })
    expect(gift('2021-06-11', 7_300)).toEqual({ ceilingCents: 6_900, lowValue: false })
    expect(gift('2026-12-12', 7_300)).toEqual({ ceilingCents: 7_300, lowValue: true })
    expect(textInForce(Cgian4_28_00_a, '2026-12-12')?.text?.source).toBe('LEGIARTI000043644622')
    expect(gift('2026-12-12', 7_301).lowValue).toBe(false)
    expect(gift('2026-12-12', 2 ** 33).lowValue).toBe(false)
  })
  it('has no rule before 2011-06-12', () => {
    expect(textInForce(Cgian4_28_00_a, '2011-06-11')).toBeNull()
  })
})

describe('VAT rate of the press (CGI art. 298 septies; CIBS L213-212 from 2027)', () => {
  const S = Cgi_298_septies.Support
  const press = (day: string, overseas: boolean, conditionsMet = true, support: Cgi_298_septies.Support = S.PublicationImprimee(null)) => {
    const r = Cgi_298_septies.tauxPresse({
      ...on(day),
      supportIn: support,
      territoireIn: overseas ? Cgi_298_septies.Territoire.GuadeloupeMartiniqueReunion(null) : Cgi_298_septies.Territoire.FranceMetropolitaine(null),
      conditionsRempliesIn: conditionsMet,
    })
    return { eligible: r.eligible, percent: percentOf(r.taux) }
  }
  it('is 2,1 % on the mainland and 1,05 % in Guadeloupe, Martinique and La Réunion', () => {
    expect(press('2026-12-31', false)).toEqual({ eligible: true, percent: 2.1 })
    expect(textInForce(Cgi_298_septies, '2026-12-31')).toMatchObject({ version: 'Cgi298septies2022_01_01', text: { source: 'LEGIARTI000044983740' } })
    expect(press('2021-06-30', true).percent).toBe(1.05)
    expect(press('2026-12-31', false, false)).toEqual({ eligible: false, percent: 0 })
  })
  it('covers online press from 2014-02-01 and digitised versions from 2018-03-01', () => {
    expect(press('2014-01-31', false, true, S.ServiceDePresseEnLigne(null)).eligible).toBe(false)
    expect(press('2014-02-01', false, true, S.ServiceDePresseEnLigne(null)).percent).toBe(2.1)
    expect(press('2018-02-28', false, true, S.VersionNumerisee(null)).eligible).toBe(false)
    expect(press('2018-03-01', true, true, S.VersionNumerisee(null)).percent).toBe(1.05)
  })
  it('follows CIBS L213-212 from 2027, with its other lines', () => {
    const O = Cibs_l213_212.Operation
    const cibs = (op: Cibs_l213_212.Operation, overseas: boolean) => {
      const r = Cibs_l213_212.tauxPresse({
        ...on('2027-01-01'),
        operationIn: op,
        territoireIn: overseas ? Cibs_l213_212.Territoire.GuadeloupeMartiniqueReunion(null) : Cibs_l213_212.Territoire.Metropole(null),
        conditionsRempliesIn: true,
      })
      return { eligible: r.eligible, percent: percentOf(r.taux) }
    }
    expect(textInForce(Cibs_l213_212, '2027-01-01')?.version).toBe('Cibsl213212_2027_01_01')
    expect(cibs(O.PublicationDePresse(null), false).percent).toBe(2.1)
    expect(cibs(O.PublicationDePresse(null), true).percent).toBe(1.05)
    expect(cibs(O.CompositionImpression(null), false).percent).toBe(10)
    expect(cibs(O.CompositionImpression(null), true).percent).toBe(2.1)
    expect(cibs(O.DistributionAgentDeLaVente(null), false)).toEqual({ eligible: true, percent: 0 })
    expect(textInForce(Cibs_l213_212, '2026-12-31')).toBeNull()
  })
})

describe('non-profit bodies (CGI 261, 7, 1°)', () => {
  it('follows the indexed limit of the franchise (b)', () => {
    const limits: [string, number][] = [
      ['2014-01-01', 60_000],
      ['2015-06-06', 60_540],
      ['2016-06-13', 61_145],
      ['2017-05-05', 61_634],
      ['2018-06-23', 62_250],
      ['2019-06-08', 63_059],
      ['2020-01-01', 72_000],
      ['2021-06-12', 72_432],
      ['2022-05-07', 73_518],
      ['2023-06-03', 76_679],
      ['2024-06-02', 78_596],
      ['2025-06-19', 80_011],
      ['2026-06-30', 80_011],
      ['2026-07-01', 81_051],
    ]
    const franchise = (day: string, receiptsCents: number) => Cgi_261.franchiseActivitesLucratives({ ...on(day), recettesAnneePrecedenteIn: money(receiptsCents) })
    for (const [day, euros] of limits) {
      const r = franchise(day, euros * 100)
      expect(cents(r.limite), day).toBe(euros * 100)
      expect(r.exonere, day).toBe(true)
      expect(franchise(day, euros * 100 + 1).exonere, day).toBe(false)
    }
    expect(franchise('2026-12-12', 2 ** 33).exonere).toBe(false)
    expect(textInForce(Cgi_261, '2026-12-12')?.text?.source).toBe('LEGIARTI000054374042')
    expect(textInForce(Cgi_261, '2013-07-23')).toBeNull()
  })
  it('ends the franchise on the first day of the month after the limit is exceeded (b)', () => {
    expect(isoDate(Cgi_261.finFranchiseEnCoursDAnnee(on('2026-06-17')).premierJourSansExoneration)).toBe('2026-07-01')
    expect(isoDate(Cgi_261.finFranchiseEnCoursDAnnee(on('2025-12-03')).premierJourSansExoneration)).toBe('2026-01-01')
  })
  it('exempts sales to members within 10 % of the receipts (a)', () => {
    const sales = (memberCents: number, totalCents: number) => {
      const r = Cgi_261.ventesAuxMembres({ ...on('2026-12-12'), ventesAuxMembresIn: money(memberCents), recettesTotalesIn: money(totalCents) })
      return { limitCents: cents(r.limite), withinLimitCents: cents(r.ventesExonerees), aboveLimitCents: cents(r.ventesAuDela) }
    }
    expect(sales(800_000, 5_000_000)).toEqual({ limitCents: 500_000, withinLimitCents: 500_000, aboveLimitCents: 300_000 })
    expect(sales(3_000_000_000, 2 ** 33)).toMatchObject({ limitCents: 858_993_459, aboveLimitCents: 2_141_006_541 })
  })
  it('allows 1, 2 or 3 paid directors above 200 000, 500 000 and 1 000 000 euros (d)', () => {
    const directors = (resourcesCents: number) => int(Cgi_261.dirigeantsRemunerables({ ...on('2026-12-12'), ressourcesMoyennesIn: money(resourcesCents) }).nombreDirigeants)
    expect(directors(20_000_000)).toBe(0)
    expect(directors(20_000_001)).toBe(1)
    expect(directors(50_000_001)).toBe(2)
    expect(directors(100_000_000)).toBe(2)
    expect(directors(2 ** 33)).toBe(3)
  })
})

describe('furnished lettings (CGI art. 261 D, 4°) and accommodation services (CIBS L231-22 and L231-23)', () => {
  type Services = { breakfast: boolean; regularCleaning: boolean; linen: boolean; reception: boolean }
  const none: Services = { breakfast: false, regularCleaning: false, linen: false, reception: false }
  const three: Services = { breakfast: true, regularCleaning: true, linen: true, reception: false }
  const rental = (day: string, s: Services, habitual: boolean, hotelSector: boolean, nights: number) =>
    Cgi_261_d.locationMeublee({
      ...on(day),
      petitDejeunerIn: s.breakfast,
      nettoyageRegulierIn: s.regularCleaning,
      lingeDeMaisonIn: s.linen,
      receptionIn: s.reception,
      habituelleIn: habitual,
      secteurHotelierIn: hotelSector,
      nuiteesOffertesIn: integer(nights),
    })
  const accommodation = (day: string, s: Services, hotelSector: boolean, nights: number) => {
    const a = Cibs_l231_22.prestationHebergement({ ...on(day), logementMeubleIn: true, petitDejeunerIn: s.breakfast, nettoyageRegulierIn: s.regularCleaning, lingeDeMaisonIn: s.linen, receptionIn: s.reception })
    const t = Cibs_l231_23.usageTouristiqueOuProfessionnel({ ...on(day), prestationHebergementIn: a.prestationHebergement, secteurHotelierIn: hotelSector, nuiteesProposeesIn: integer(nights) })
    return { services: int(a.nombreServices), accommodation: a.prestationHebergement, touristOrBusinessUse: t.usageTouristiqueOuProfessionnel }
  }
  it('exempts a furnished letting without services', () => {
    const r = rental('2026-12-12', none, true, false, 7)
    expect(int(r.nombrePrestations)).toBe(0)
    expect(r.exoneree).toBe(true)
  })
  it('taxes three services given habitually, until 2023-12-30', () => {
    expect(rental('2023-12-30', three, true, true, 90).exoneree).toBe(false)
    expect(textInForce(Cgi_261_d, '2023-12-30')?.version).toBe('Cgi261d2017_05_05')
    expect(rental('2022-06-30', three, false, true, 7).exoneree).toBe(true)
  })
  it('taxes hotel-like stays of 30 nights at most and serviced residences, from 2023-12-31', () => {
    expect(rental('2023-12-31', three, false, true, 30).exoneree).toBe(false)
    expect(rental('2024-06-30', three, true, true, 31).exoneree).toBe(true)
    expect(rental('2026-12-12', three, true, false, 365).exoneree).toBe(false)
  })
  it('has no rule from 2027, when the CIBS takes over', () => {
    expect(textInForce(Cgi_261_d, '2027-01-01')).toBeNull()
    expect(textInForce(Cibs_l231_22, '2026-12-31')).toBeNull()
    expect(accommodation('2027-01-01', three, true, 30)).toEqual({ services: 3, accommodation: true, touristOrBusinessUse: true })
    expect(accommodation('2027-01-01', three, true, 31)).toMatchObject({ accommodation: true, touristOrBusinessUse: false })
    expect(accommodation('2027-01-01', none, true, 3)).toMatchObject({ accommodation: false, touristOrBusinessUse: false })
  })
})
