import { describe, expect, it } from 'vitest'
import * as Meal from '../../src/modules/Arrete_2025_02_25_254024_1.js'
import * as Housing from '../../src/modules/Arrete_2025_02_25_254024_2.js'
import * as Vehicle from '../../src/modules/Arrete_2025_02_25_254024_3.js'
import * as Ntic from '../../src/modules/Arrete_2025_02_25_254024_5.js'
import * as Pass2025 from '../../src/modules/Arrete_2024_12_19_854392_1.js'
import { CatalaError, cents, date, decimal, integer, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const noRevaluation = { tauxRevalorisationIn: [] }

describe('benefits in kind (arrêté du 25 février 2025)', () => {
  it('values meals (art. 1, revalued by art. 8)', () => {
    const r = Meal.forfaitNourriture({ ...on('2025-06-30'), ...noRevaluation })
    expect([r.applicable, cents(r.parJournee), cents(r.parRepas)]).toEqual([true, 1090, 545])
    // Fictitious rate of 1,3 % for 2026: 11,00 a day.
    const y2026 = Meal.forfaitNourriture({ ...on('2026-03-31'), tauxRevalorisationIn: [decimal(0.013)] })
    expect([cents(y2026.parJournee), cents(y2026.parRepas)]).toEqual([1100, 550])
    expect(textInForce(Meal, '2025-01-31')).toBeNull()
  })

  it('values housing by band and rooms (art. 2)', () => {
    const housing = (gross: number, ceiling: number, rooms: number) =>
      Housing.forfaitLogement({ ...on('2025-06-30'), ...noRevaluation, remunerationBruteMensuelleIn: money(gross), plafondMensuelIn: money(ceiling), nombrePiecesIn: integer(rooms) })
    const r = housing(180000, 392500, 3)
    expect([cents(r.mensuel), cents(r.hebdomadaire)]).toEqual([16290, 4070])
    expect(cents(housing(700000, 392500, 2).mensuel)).toBe(43230)
    // Ceiling of the arrêté of 19 December 2024 (3 925 € in 2025).
    const pass = Pass2025.plafondSecuriteSociale(on('2025-06-30')).valeurMensuelle
    expect(cents(pass)).toBe(392500)
    expect(cents(housing(353250, cents(pass), 1).mensuel)).toBe(14450)
  })

  it('values a company vehicle (art. 3)', () => {
    const vehicle = (input: { providedOn: string; method: 'flat' | 'actual'; leased: boolean; old: boolean; fuel: boolean; fuelInFlatRate?: boolean; electric?: boolean; purchase?: number; lease?: number; fuelCost?: number; maintenance?: number }) =>
      Vehicle.avantageVehicule({
        ...on('2025-06-30'),
        ...noRevaluation,
        dateMiseADispositionIn: date(input.providedOn),
        forfaitIn: input.method === 'flat',
        loueIn: input.leased,
        plusDeCinqAnsIn: input.old,
        carburantPayeIn: input.fuel,
        forfaitGlobalCarburantIn: input.fuelInFlatRate ?? false,
        electriqueEligibleIn: input.electric ?? false,
        coutAchatIn: money(input.purchase ?? 0),
        coutGlobalAnnuelIn: money(input.lease ?? 0),
        carburantAnnuelIn: money(input.fuelCost ?? 0),
        assuranceEntretienAnnuelsIn: money(input.maintenance ?? 0),
      })
    expect(cents(vehicle({ providedOn: '2025-03-01', method: 'flat', leased: false, old: false, fuel: false, purchase: 3000000 }).annuel)).toBe(450000)
    expect(cents(vehicle({ providedOn: '2025-03-01', method: 'flat', leased: true, old: false, fuel: true, fuelInFlatRate: true, lease: 900000, fuelCost: 200000 }).annuel)).toBe(737000)
    expect(cents(vehicle({ providedOn: '2024-01-01', method: 'flat', leased: false, old: true, fuel: true, purchase: 3000000, fuelCost: 200000 }).annuel)).toBe(380000)
    const electric = vehicle({ providedOn: '2025-03-01', method: 'flat', leased: true, old: false, fuel: false, electric: true, lease: 1500000 })
    expect([cents(electric.abattement), cents(electric.annuel)]).toEqual([458200, 291800])
    expect(cents(vehicle({ providedOn: '2025-03-01', method: 'actual', leased: false, old: false, fuel: true, purchase: 3000000, fuelCost: 200000, maintenance: 150000 }).annuel)).toBe(950000)
  })

  it('values NTIC tools (art. 5)', () => {
    expect(cents(Ntic.avantageOutilsNtic({ ...on('2025-06-30'), forfaitIn: true, coutIn: money(89900), depensesReellesIn: 0n }).annuel)).toBe(8990)
  })

  it('values the meals of a month, the contribution deducted (art. 1, AvantageNourritureDuMois)', () => {
    const month = (day: string, count: number, contribution: number, canteen: boolean, rates: number[] = []) =>
      Meal.avantageNourritureDuMois({ ...on(day), tauxRevalorisationIn: rates.map((r) => decimal(r)), nombreRepasIn: integer(count), participationParRepasIn: money(contribution), cantineIn: canteen })
    // What the payslip computed before: 20 meals at 5,45 € less 2 € paid, 69 €.
    const r = month('2025-06-15', 20, 200, false)
    expect([r.applicable, cents(r.parRepas), cents(r.avantageParRepas), cents(r.mensuel)]).toEqual([true, 545, 345, 6900])
    // In a canteen, 2,73 € paid is half the forfait or more: disregarded; 2,72 € is not.
    expect(cents(month('2025-06-15', 20, 273, true).mensuel)).toBe(0)
    expect(cents(month('2025-06-15', 20, 272, true).mensuel)).toBe(5460)
    expect(month('2025-01-31', 20, 0, false).applicable).toBe(false)
    // A negative count or contribution fails the module's assertions.
    expect(() => month('2025-06-15', -1, 0, false)).toThrow(CatalaError)
    expect(() => month('2025-06-15', 20, -1, false)).toThrow(CatalaError)
  })

  it('gives the monthly twelfth of a vehicle and NTIC tools (art. 3 and 5)', () => {
    const n = Ntic.avantageOutilsNtic({ ...on('2025-06-30'), forfaitIn: true, coutIn: money(89900), depensesReellesIn: money(0) })
    // Math.round(8990 / 12) = 749, as the payslip computed it.
    expect([cents(n.annuel), cents(n.mensuel)]).toEqual([8990, 749])
  })
})
