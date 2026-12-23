import { describe, expect, it } from 'vitest'
import { employerThresholds, headcountThresholds, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('headcountThresholds', () => {
  it('gives the threshold of each measure from its article', () => {
    const r = applied(headcountThresholds({ asOf: '2026-06-30' }))
    const by = Object.fromEntries(r.thresholds.map((t) => [t.measure, t.threshold]))
    expect(by).toEqual({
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
    expect(r.thresholds.find((t) => t.measure === 'apprenticeship_tax_apprentices')?.fiveYearRule).toBe(false)
    expect(r.thresholds.find((t) => t.measure === 'fnal_full_rate')?.source.label).toBe('CCH, art. L813-5')
  })
  it('follows the versions: FNAL at 20 employees in 2019, no taxe d’apprentissage rule before 2022', () => {
    const r = applied(headcountThresholds({ asOf: '2019-10-01' }))
    expect(r.thresholds.find((t) => t.measure === 'fnal_full_rate')?.threshold).toBe(20)
    expect(r.thresholds.find((t) => t.measure === 'apprenticeship_tax_apprentices')).toBeUndefined()
    expect(r.thresholds.find((t) => t.measure === 'housing_contribution')?.threshold).toBe(20)
    expect(headcountThresholds({ asOf: '2012-01-01' }).applicable).toBe(false)
  })
})

describe('employerThresholds', () => {
  const measure = (r: ReturnType<typeof employerThresholds>, m: string) => applied(r).thresholds.find((t) => t.measure === m)
  it('applies a threshold reached five years in a row (CSS L130-1, II)', () => {
    const r = employerThresholds({ asOf: '2026-06-30', headcount: 12, previousFiveYears: [12, 12, 12, 12, 12] })
    expect(measure(r, 'training_contribution')).toMatchObject({ reachedThisYear: true, applies: true })
    expect(measure(r, 'fnal_full_rate')).toMatchObject({ reachedThisYear: false, applies: false })
  })
  it('does not apply it the first year it is reached, except where the year counts alone', () => {
    const r = employerThresholds({ asOf: '2026-06-30', headcount: 12, previousFiveYears: [5, 5, 5, 5, 5] })
    expect(measure(r, 'training_contribution')).toMatchObject({ reachedThisYear: true, applies: false })
    expect(measure(r, 'forfait_social_supplementary_benefits')?.applies).toBe(false)
    expect(measure(r, 'apprenticeship_tax_apprentices')).toMatchObject({ reachedThisYear: true, applies: true })
    expect(applied(r).sources.some((s) => s.label === 'CSS, art. L130-1, II')).toBe(true)
  })
})
