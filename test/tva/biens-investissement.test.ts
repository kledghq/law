import { describe, expect, it } from 'vitest'
import * as Cibs_l223_25 from '../../src/modules/Cibs_l223_25.js'
import * as Cibs_l223_29 from '../../src/modules/Cibs_l223_29.js'
import * as Cibs_l223_32 from '../../src/modules/Cibs_l223_32.js'
import * as Cibs_l223_33 from '../../src/modules/Cibs_l223_33.js'
import * as Cibs_l223_34 from '../../src/modules/Cibs_l223_34.js'
import * as Cibs_l223_35 from '../../src/modules/Cibs_l223_35.js'
import * as Cibs_l223_37 from '../../src/modules/Cibs_l223_37.js'
import * as Cibs_l223_38 from '../../src/modules/Cibs_l223_38.js'
import * as Cibs_l223_39 from '../../src/modules/Cibs_l223_39.js'
import * as Cibs_l223_40 from '../../src/modules/Cibs_l223_40.js'
import * as Cibs_l223_41 from '../../src/modules/Cibs_l223_41.js'
import * as Cibs_l223_42 from '../../src/modules/Cibs_l223_42.js'
import { cents, date, decimal, int, integer, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** A whole percent as a Catala share. */
const share = (percent: number) => decimal(String(percent / 100))

// 10 000 € of VAT on a movable good used from 2027: 2 000 € allocated to each year 2027 to 2031.
const good = { vatCents: 1_000_000, immovable: false, firstYear: 2027 }
type Good = typeof good

/** What was deducted on the remaining years at a share, by the yearly rule of CIBS art. L223-25. */
const previousDeductible = (asOf: string, g: Good, percent: number, years: number) =>
  cents(Cibs_l223_25.taxeDeductibleAnnee({ ...on(asOf), taxeIn: money(g.vatCents), immeubleIn: g.immovable, proportionDeductibleIn: share(percent) }).taxeDeductible) * years

// Reallocations (CIBS art. L223-27 to L223-29, L223-35, L223-37 to L223-42)

type Kind = keyof typeof Cibs_l223_35.Evenement
const reallocation = (asOf: string, g: Good, kind: Kind, opts: { rightToDeduct?: boolean; buyerHolds?: boolean; newUseStart?: string } = {}) => {
  const d = on(asOf)
  const evenementIn = Cibs_l223_35.Evenement[kind](null)
  const rightToDeduct = opts.rightToDeduct ?? false
  const buyerHolds = opts.buyerHolds ?? false
  const r = Cibs_l223_29.taxeResiduelle({ ...d, taxeIn: money(g.vatCents), immeubleIn: g.immovable, anneeDebutIn: integer(g.firstYear) })
  const full = Cibs_l223_41.reaffectationOuvrantDroit({ ...d, evenementIn, operationOuvrantDroitADeductionIn: rightToDeduct, taxeResiduelleIn: r.taxeResiduelle })
  const period = Cibs_l223_39.nouvellePeriode({ ...d, evenementIn, operationOuvrantDroitADeductionIn: rightToDeduct, destinataireBienDInvestissementIn: buyerHolds, debutNouvelleUtilisationIn: date(opts.newUseStart ?? asOf) })
  return {
    residual: r.taxeResiduelle,
    reallocation: Cibs_l223_35.reaffectation({ ...d, evenementIn }).reaffectation,
    inScope: r.dansLeChamp,
    periodLastYear: int(Cibs_l223_37.finAnticipee(d).derniereAnnee),
    yearOfTakingIntoAccount: int(r.anneeDePriseEnCompte),
    remainingYears: int(r.anneesRestantes),
    allocatedCents: cents(r.montantImpute),
    residualCents: cents(r.taxeResiduelle),
    fullyDeductible: full.integralementDeductible,
    deductibleCents: cents(full.taxeDeductible),
    newPeriod: period.nouvellePeriode,
    transferredToBuyer: period.transfertAuDestinataire,
    newPeriodFirstYear: int(period.anneeDebut),
    asOtherGoods: Cibs_l223_38.perteQualification({ ...d, evenementIn }).deductibleCommeAutresBiens,
    notDeductible: Cibs_l223_42.taxeResiduelleNonDeductible({ ...d, evenementIn, operationOuvrantDroitADeductionIn: rightToDeduct, destinataireBienDInvestissementIn: buyerHolds }).nonDeductible,
  }
}
const buyer = (asOf: string, g: Good, residual: ReturnType<typeof reallocation>['residual'], firstUseYear: number, losesStatusBeforeUse = false) => {
  const b = Cibs_l223_40.taxeResiduelleDuDestinataire({ ...on(asOf), conditionsRempliesIn: true, taxeResiduelleIn: residual, immeubleIn: g.immovable, anneeDebutUtilisationIn: integer(firstUseYear), perteQualificationAvantUtilisationIn: losesStatusBeforeUse })
  return { transferredCents: cents(b.taxeSupporteeParLeDestinataire), firstYear: int(b.premiereAnnee), lastYear: int(b.derniereAnnee) }
}

describe('residual tax on a reallocation (CIBS art. L223-27 to L223-42)', () => {
  it('has no rule before 2027', () => {
    expect(textInForce(Cibs_l223_29, '2026-12-31')).toBeNull()
  })
  it('makes the residual tax fully deductible on a sale that opens a right to deduct (L223-41), the regularisation following L226-5', () => {
    expect(textInForce(Cibs_l223_29, '2028-07-01')).toEqual({ version: 'Cibsl22329_2027_01_01', text: expect.objectContaining({ source: 'LEGIARTI000054525097' }) })
    const r = reallocation('2028-07-01', good, 'TransmissionOnereuse', { rightToDeduct: true })
    expect(r).toMatchObject({
      reallocation: true,
      inScope: true,
      periodLastYear: 2028,
      yearOfTakingIntoAccount: 2029,
      remainingYears: 3,
      allocatedCents: 200_000,
      residualCents: 600_000,
      fullyDeductible: true,
      deductibleCents: 600_000,
      transferredToBuyer: false,
      newPeriod: false,
    })
    const previous = previousDeductible('2028-07-01', good, 60, r.remainingYears)
    expect(previous).toBe(360_000)
    expect(r.deductibleCents - previous).toBe(240_000)
  })
  it('passes the residual tax to a buyer holding the good as an investment good, after a sale without a right to deduct (L223-39, 2°, L223-40, L223-24)', () => {
    const r = reallocation('2028-07-01', good, 'TransmissionOnereuse', { buyerHolds: true })
    expect(r).toMatchObject({ fullyDeductible: false, transferredToBuyer: true, newPeriodFirstYear: 2029 })
    expect(buyer('2028-07-01', good, r.residual, 2028)).toEqual({ transferredCents: 600_000, firstYear: 2028, lastYear: 2032 })
    // Nothing is deducted by the seller: the regularisation is minus what was deducted at 100 %.
    expect(0 - previousDeductible('2028-07-01', good, 100, r.remainingYears)).toBe(-600_000)
    const lost = buyer('2028-07-01', good, r.residual, 2028, true)
    expect(lost.transferredCents).toBe(600_000)
    expect(lost.firstYear).toBe(0)
  })
  it('makes it not deductible on a sale without a right to deduct to anyone else, and on a broken link (L223-42)', () => {
    const sale = reallocation('2028-07-01', good, 'TransmissionOnereuse')
    expect(sale).toMatchObject({ fullyDeductible: false, transferredToBuyer: false, newPeriod: false, asOtherGoods: false, notDeductible: true })
    expect(0 - previousDeductible('2028-07-01', good, 100, sale.remainingYears)).toBe(-600_000)
    expect(reallocation('2028-07-01', good, 'RuptureDuLien')).toMatchObject({ residualCents: 600_000, fullyDeductible: false, newPeriod: false, asOtherGoods: false, notDeductible: true })
  })
  it('leaves a good that loses its status to the rules of other goods (L223-38)', () => {
    expect(reallocation('2028-07-01', good, 'PerteQualification')).toMatchObject({ fullyDeductible: false, newPeriod: false, asOtherGoods: true, notDeductible: false })
  })
  it('opens a new period after a transfer between sectors or a deemed supply (L223-39, 1°)', () => {
    expect(reallocation('2028-07-01', good, 'TransfertEntreSecteurs')).toMatchObject({ fullyDeductible: false, newPeriod: true, newPeriodFirstYear: 2029 })
    expect(reallocation('2028-07-01', good, 'OperationAssimilee', { newUseStart: '2030-03-01' })).toMatchObject({ newPeriod: true, newPeriodFirstYear: 2030 })
  })
  it('leaves no residual tax in the last year of the period (L223-27)', () => {
    expect(reallocation('2031-05-01', good, 'TransmissionOnereuse', { rightToDeduct: true })).toMatchObject({ inScope: false, remainingYears: 0, residualCents: 0, deductibleCents: 0 })
    expect(reallocation('2030-12-31', good, 'TransmissionOnereuse', { rightToDeduct: true })).toMatchObject({ inScope: true, remainingYears: 1, residualCents: 200_000 })
  })
  it('handles amounts above 2^31 cents, twentieths for a building', () => {
    const building = { vatCents: 2 ** 33, immovable: true, firstYear: 2027 }
    const r = reallocation('2030-05-01', building, 'TransmissionOnereuse', { rightToDeduct: true })
    expect(r).toMatchObject({ remainingYears: 16, allocatedCents: 429_496_730, residualCents: 6_871_947_680, deductibleCents: 6_871_947_680 })
    const previous = previousDeductible('2030-05-01', building, 50, r.remainingYears)
    expect(previous).toBe(3_435_973_840)
    expect(r.deductibleCents - previous).toBe(3_435_973_840)
  })
})

// Changes of use (CIBS art. L223-32 to L223-34)

const residualDeductible = (asOf: string, g: Good, percent: number) => {
  const r = Cibs_l223_34.taxeResiduelleDeductible({ ...on(asOf), taxeIn: money(g.vatCents), immeubleIn: g.immovable, anneeDebutIn: integer(g.firstYear), proportionNouvelleIn: share(percent) })
  return {
    inScope: r.dansLeChamp,
    yearOfTakingIntoAccount: int(r.anneeDePriseEnCompte),
    remainingYears: int(r.anneesRestantes),
    allocatedCents: cents(r.montantImpute),
    residualCents: cents(r.taxeResiduelle),
    deductiblePerYearCents: cents(r.taxeDeductibleParAnnee),
    deductibleCents: cents(r.taxeResiduelleDeductible),
  }
}
const isChangeOfUse = (asOf: string, kind: keyof typeof Cibs_l223_32.Evenement) => Cibs_l223_32.modificationUtilisation({ ...on(asOf), evenementIn: Cibs_l223_32.Evenement[kind](null), ruptureDuLienIn: false }).modification

describe('residual tax after a change of use (CIBS art. L223-32 to L223-34)', () => {
  it('has no rule before 2027', () => {
    expect(textInForce(Cibs_l223_34, '2026-12-31')).toBeNull()
  })
  it('recomputes each remaining year with the new share', () => {
    expect(textInForce(Cibs_l223_34, '2028-05-01')?.version).toBe('Cibsl22334_2027_01_01')
    expect(isChangeOfUse('2028-05-01', 'FinUtilisationOuvrantDroit')).toBe(true)
    const r = residualDeductible('2028-05-01', good, 25)
    expect(r).toMatchObject({ inScope: true, yearOfTakingIntoAccount: 2029, remainingYears: 3, residualCents: 600_000, deductiblePerYearCents: 50_000, deductibleCents: 150_000 })
    const before = residualDeductible('2028-05-01', good, 100).deductibleCents
    expect(before).toBe(600_000)
    expect(r.deductibleCents - before).toBe(-450_000)
  })
  it('deducts more when the good starts serving operations with a right to deduct', () => {
    expect(isChangeOfUse('2028-05-01', 'DebutUtilisationOuvrantDroit')).toBe(true)
    expect(residualDeductible('2028-05-01', good, 100).deductibleCents - residualDeductible('2028-05-01', good, 0).deductibleCents).toBe(600_000)
  })
  it('treats a change of the exclusion rules as a change of use (L223-33)', () => {
    expect(Cibs_l223_33.evenementAssimile({ ...on('2029-01-01'), evolutionDesExclusionsIn: true, debutOuFinDeRegimeParticulierIn: false }).assimile).toBe(true)
    expect(isChangeOfUse('2029-01-01', 'EvenementAssimile')).toBe(true)
    expect(residualDeductible('2029-01-01', good, 0)).toMatchObject({ remainingYears: 2, deductibleCents: 0 })
  })
  it('does nothing in the last year of the period', () => {
    expect(residualDeductible('2031-05-01', good, 25)).toMatchObject({ inScope: false, residualCents: 0, deductibleCents: 0 })
    expect(residualDeductible('2031-05-01', good, 100).deductibleCents).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(Cibs_l223_33.evenementAssimile({ ...on('2027-06-01'), evolutionDesExclusionsIn: false, debutOuFinDeRegimeParticulierIn: true }).assimile).toBe(true)
    expect(residualDeductible('2027-06-01', { vatCents: 2 ** 33, immovable: false, firstYear: 2027 }, 57)).toMatchObject({ remainingYears: 4, deductiblePerYearCents: 979_252_543, deductibleCents: 3_917_010_172 })
  })
})

describe('VAT deductible for a year after a change of use (CIBS art. L223-34, L223-25, L223-26, L223-31)', () => {
  const year = (asOf: string, g: Good, y: number, takingIntoAccountYearPercent: number, deductiblePercent: number) => {
    const r = Cibs_l223_34.taxeDeductibleAnneeRestante({ ...on(asOf), taxeIn: money(g.vatCents), immeubleIn: g.immovable, anneeDebutIn: integer(g.firstYear), anneeIn: integer(y), proportionAnneeDePriseEnCompteIn: share(takingIntoAccountYearPercent), proportionAnneeIn: share(deductiblePercent) })
    return { remainingYear: r.anneeRestante, deemedIdentical: r.reputeeIdentique, appliedPercent: percentOf(r.proportionRetenue), deductibleCents: cents(r.taxeDeductible) }
  }
  it('has no rule before 2027', () => {
    expect(textInForce(Cibs_l223_34, '2026-05-01')).toBeNull()
  })
  it('takes the share of the year of taking into account, without the 10 % rule', () => {
    expect(year('2028-05-01', good, 2029, 25, 25)).toEqual({ remainingYear: true, deemedIdentical: false, appliedPercent: 25, deductibleCents: 50_000 })
  })
  it('keeps that share for a later year within 10 points', () => {
    expect(year('2028-05-01', good, 2030, 25, 35)).toEqual({ remainingYear: true, deemedIdentical: true, appliedPercent: 25, deductibleCents: 50_000 })
    expect(year('2028-05-01', good, 2030, 25, 40)).toEqual({ remainingYear: true, deemedIdentical: false, appliedPercent: 40, deductibleCents: 80_000 })
  })
  it('gives nothing for the year of the change', () => {
    expect(year('2028-05-01', good, 2028, 25, 25)).toMatchObject({ remainingYear: false, deductibleCents: 0 })
  })
  it('handles amounts above 2^31 cents', () => {
    expect(year('2028-05-01', { vatCents: 2 ** 33, immovable: false, firstYear: 2027 }, 2031, 57, 57).deductibleCents).toBe(979_252_543)
  })
})
