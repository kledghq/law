import { describe, expect, it } from 'vitest'
import * as B33_25 from '../../src/modules/F2033_2025_2033_b.js'
import * as B33 from '../../src/modules/F2033_2026_2033_b.js'
import * as D33 from '../../src/modules/F2033_2026_2033_d.js'
import * as A58_25 from '../../src/modules/F2050_2025_2058_a.js'
import * as C58_25 from '../../src/modules/F2050_2025_2058_c.js'
import * as A58 from '../../src/modules/F2050_2026_2058_a.js'
import { cents, money, optional, type Money } from '../../src/valeurs.js'

const eur = (x: Money) => cents(x) / 100
const code = (c: { tag: string }) => c.tag.replace(/^Ligne/, '')
const MODULES = { 2025: { B33: B33_25, A58: A58_25 }, 2026: { B33, A58 } } as const

describe('lines of the adjustments (2033-B-SD, 2058-A-SD)', () => {
  it.each([2025, 2026] as const)('places the adjustments of the simplified regime, millésime %i', (m) => {
    const b33 = MODULES[m].B33
    const line = (adjustment: keyof typeof b33.Retraitement) => {
      const r = b33.ligneDuRetraitement({ retraitementIn: b33.Retraitement[adjustment](null) })
      const dont = optional(r.dont)
      return { line: code(r.ligne), dont: dont ? code(dont) : null, addBack: r.reintegration }
    }
    expect(line('ImpotSurLesSocietes').addBack).toBe(true)
    expect(line('AmendesEtPenalites')).toMatchObject({ line: '330', addBack: true })
    expect(line('CreanceDeReportEnArriere').addBack).toBe(false)
    expect(line('PlusValueNetteParticipations')).toMatchObject({ line: '350', dont: null, addBack: false })
    expect(line('MoinsValueNetteParticipations')).toMatchObject({ line: '330', addBack: true })
    expect(line('QuotePartSurPlusValues')).toMatchObject({ line: '330', dont: null, addBack: true })
  })

  const normal = (m: 2025 | 2026, adjustment: keyof typeof A58.Retraitement) => {
    const a58 = MODULES[m].A58
    const r = a58.ligneDuRetraitement({ retraitementIn: a58.Retraitement[adjustment](null) })
    return { line: code(r.ligne), dont: r.dontZi ? 'ZI' : r.case2a ? '2A' : r.dontM8 ? 'M8' : null, addBack: r.reintegration }
  }

  it.each([2025, 2026] as const)('places the long-term items of the 0 %% rate on the 2058-A, millésime %i', (m) => {
    expect(normal(m, 'PlusValueNetteParticipations')).toMatchObject({ line: 'WH', dont: null, addBack: false })
    expect(normal(m, 'MoinsValueNetteParticipations')).toMatchObject({ line: 'ZN', dont: null, addBack: true })
    expect(normal(m, 'QuotePartSurPlusValues')).toMatchObject({ line: 'WQ', dont: 'M8', addBack: true })
  })

  it('places the adjustments of the normal regime', () => {
    expect(normal(2026, 'ImpotSurLesSocietes')).toMatchObject({ line: 'I7', addBack: true })
    expect(normal(2026, 'CreanceDeReportEnArriere').addBack).toBe(false)
  })
})

describe('2033-D cadre III and 2058-C VAT', () => {
  it('rounds the amounts, above 2^31 cents', () => {
    const r = D33.divers({
      cotisationsFacultativesIn: money(100_050),
      dont154BisIn: money(200_000),
      dontPlansDEpargneRetraiteIn: money(0),
      tvaCollecteeIn: money(3_000_000_049),
      tvaDeductibleBiensEtServicesIn: money(2_500_000_050),
      prelevementsPersonnelsIn: money(0),
      aides238BisIn: money(0),
      investissement217OctiesIn: money(0),
    })
    expect([eur(r.ligne381), eur(r.ligne374), eur(r.ligne378)]).toEqual([1001, 30_000_000, 25_000_001])
    expect(r.dontExcessif).toBe(true)
    const v = C58_25.montantsDeTva({ tvaCollecteeIn: money(3_000_000_050), tvaDeductibleBiensEtServicesIn: money(2_200_000_000) })
    expect([eur(v.ligneYy), eur(v.ligneYz)]).toEqual([30_000_001, 22_000_000])
  })
})
