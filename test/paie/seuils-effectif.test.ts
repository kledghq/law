import { describe, expect, it } from 'vitest'
import * as Travail_l6331_3 from '../../src/modules/Travail_l6331_3.js'
import * as Travail_l6241_1_1 from '../../src/modules/Travail_l6241_1_1.js'
import * as Travail_l6242_1 from '../../src/modules/Travail_l6242_1.js'
import * as Securite_sociale_l137_15 from '../../src/modules/Securite_sociale_l137_15.js'
import * as Construction_et_de_l_habitation_l813_5 from '../../src/modules/Construction_et_de_l_habitation_l813_5.js'
import * as General_des_collectivites_territoriales_l2333_64 from '../../src/modules/General_des_collectivites_territoriales_l2333_64.js'
import * as Travail_l5212_1 from '../../src/modules/Travail_l5212_1.js'
import * as Travail_l3322_2 from '../../src/modules/Travail_l3322_2.js'
import * as Construction_et_de_l_habitation_l313_1 from '../../src/modules/Construction_et_de_l_habitation_l313_1.js'
import * as Securite_sociale_l130_1 from '../../src/modules/Securite_sociale_l130_1.js'
import { date, decimal, int, textInForce, type CDate, type Integer } from '../../src/valeurs.js'

interface ThresholdModule {
  seuilEffectif(input: { dateAppreciationIn: CDate }): { applicable: boolean; seuil: Integer; regleDesCinqAns: boolean }
}

// Each measure and the article that sets its headcount threshold.
const MEASURES = {
  training_contribution: Travail_l6331_3, // C. trav. L6331-3
  apprenticeship_tax_apprentices: Travail_l6241_1_1, // C. trav. L6241-1-1
  additional_apprenticeship_contribution: Travail_l6242_1, // C. trav. L6242-1
  forfait_social_supplementary_benefits: Securite_sociale_l137_15, // CSS L137-15
  fnal_full_rate: Construction_et_de_l_habitation_l813_5, // CCH L813-5
  mobility_payment: General_des_collectivites_territoriales_l2333_64, // CGCT L2333-64
  disabled_employment: Travail_l5212_1, // C. trav. L5212-1
  profit_sharing: Travail_l3322_2, // C. trav. L3322-2
  housing_contribution: Construction_et_de_l_habitation_l313_1, // CCH L313-1
} satisfies Record<string, ThresholdModule>
type Measure = keyof typeof MEASURES

/** The thresholds in force on `day`, one per measure whose article applies. */
function thresholds(day: string): Partial<Record<Measure, { threshold: number; fiveYearRule: boolean }>> {
  const out: Partial<Record<Measure, { threshold: number; fiveYearRule: boolean }>> = {}
  for (const [m, mod] of Object.entries(MEASURES) as [Measure, ThresholdModule][]) {
    const r = mod.seuilEffectif({ dateAppreciationIn: date(day) })
    if (r.applicable) out[m] = { threshold: int(r.seuil), fiveYearRule: r.regleDesCinqAns }
  }
  return out
}

/** Whether the employer reaches the threshold of `m` this year, and whether it applies (CSS L130-1, II). */
function employer(day: string, m: Measure, headcount: number, previousFiveYears: number[]) {
  const t = thresholds(day)[m]
  if (!t) throw new Error(`no threshold for ${m} on ${day}`)
  const reached = headcount >= t.threshold
  if (!t.fiveYearRule || textInForce(Securite_sociale_l130_1, day) === null) return { reachedThisYear: reached, applies: reached }
  const r = Securite_sociale_l130_1.franchissementSeuil({
    dateAppreciationIn: date(day),
    seuilIn: decimal(t.threshold),
    effectifAnneeIn: decimal(headcount),
    effectifsCinqAnneesPrecedentesIn: previousFiveYears.map((n) => decimal(n)),
  })
  return { reachedThisYear: r.seuilAtteintCetteAnnee, applies: r.seuilPrisEnCompte }
}

describe('headcountThresholds', () => {
  it('gives the threshold of each measure from its article', () => {
    const r = thresholds('2026-06-30')
    expect(Object.fromEntries(Object.entries(r).map(([m, t]) => [m, t.threshold]))).toEqual({
      training_contribution: 11,
      apprenticeship_tax_apprentices: 11,
      additional_apprenticeship_contribution: 250,
      forfait_social_supplementary_benefits: 11,
      fnal_full_rate: 50,
      mobility_payment: 11,
      disabled_employment: 20,
      profit_sharing: 50,
      housing_contribution: 50,
    })
    expect(r.apprenticeship_tax_apprentices?.fiveYearRule).toBe(false)
    expect(r.training_contribution?.fiveYearRule).toBe(true)
    // CCH L813-5, version of 1 January 2020.
    expect(textInForce(Construction_et_de_l_habitation_l813_5, '2026-06-30')?.text?.source).toBe('LEGIARTI000038839912')
  })
  it('follows the versions: FNAL at 20 employees in 2019, no taxe d’apprentissage rule before 2022', () => {
    const r = thresholds('2019-10-01')
    expect(r.fnal_full_rate?.threshold).toBe(20)
    expect(r.apprenticeship_tax_apprentices).toBeUndefined()
    expect(r.housing_contribution?.threshold).toBe(20)
    expect(thresholds('2012-01-01')).toEqual({})
  })
})

describe('employerThresholds', () => {
  it('applies a threshold reached five years in a row (CSS L130-1, II)', () => {
    expect(employer('2026-06-30', 'training_contribution', 12, [12, 12, 12, 12, 12])).toEqual({ reachedThisYear: true, applies: true })
    expect(employer('2026-06-30', 'fnal_full_rate', 12, [12, 12, 12, 12, 12])).toEqual({ reachedThisYear: false, applies: false })
  })
  it('does not apply it the first year it is reached, except where the year counts alone', () => {
    const prev = [5, 5, 5, 5, 5]
    expect(employer('2026-06-30', 'training_contribution', 12, prev)).toEqual({ reachedThisYear: true, applies: false })
    expect(employer('2026-06-30', 'forfait_social_supplementary_benefits', 12, prev).applies).toBe(false)
    expect(employer('2026-06-30', 'apprenticeship_tax_apprentices', 12, prev)).toEqual({ reachedThisYear: true, applies: true })
    expect(textInForce(Securite_sociale_l130_1, '2026-06-30')).not.toBeNull()
  })
})
