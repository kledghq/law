import { describe, expect, it } from 'vitest'
import { energySubscriptionVatRate, type Applicable, type Dated } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('energySubscriptionVatRate (CGI art. 278-0 bis, B; loi n° 2025-127, art. 20)', () => {
  it('takes electricity of 36 kVA at most and natural gas subscriptions at 5,5 % until 31 July 2025', () => {
    expect(applied(energySubscriptionVatRate({ asOf: '2025-07-31', subscription: { energy: 'electricity', powerKva: 36 } }))).toMatchObject({ reducedRate: true, rateBasisPoints: 550, version: 'Cgi2780bis2025_03_01' })
    expect(applied(energySubscriptionVatRate({ asOf: '2025-07-31', subscription: { energy: 'electricity', powerKva: 36.5 } }))).toMatchObject({ reducedRate: false, rateBasisPoints: 2000 })
    expect(applied(energySubscriptionVatRate({ asOf: '2025-07-31', subscription: { energy: 'natural_gas' } })).reducedRate).toBe(true)
  })

  it('takes them at the normal rate from 1 August 2025, heat networks staying at 5,5 %', () => {
    for (const asOf of ['2025-08-01', '2026-12-13']) {
      const e = applied(energySubscriptionVatRate({ asOf, subscription: { energy: 'electricity', powerKva: 6 } }))
      expect(e).toMatchObject({ reducedRate: false, rateBasisPoints: 2000 })
      expect(e.sources.map((s) => s.label)).toEqual(['CGI, art. 278-0 bis', 'CGI, art. 278'])
      expect(applied(energySubscriptionVatRate({ asOf, subscription: { energy: 'natural_gas' } })).reducedRate).toBe(false)
      expect(applied(energySubscriptionVatRate({ asOf, subscription: { energy: 'heat' } }))).toMatchObject({ reducedRate: true, rateBasisPoints: 550 })
    }
  })

  it('has no rule before 2014 nor from 2027 (CIBS)', () => {
    expect(energySubscriptionVatRate({ asOf: '2013-12-31', subscription: { energy: 'natural_gas' } }).applicable).toBe(false)
    expect(energySubscriptionVatRate({ asOf: '2027-01-01', subscription: { energy: 'heat' } }).applicable).toBe(false)
    expect(() => energySubscriptionVatRate({ asOf: '2026-12-13', subscription: { energy: 'electricity', powerKva: -1 } })).toThrow(RangeError)
  })
})
