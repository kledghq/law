import { describe, expect, it } from 'vitest'
import { ifer } from '../../src/index.js'
import type { Applicable } from '../../src/api/commun/common.js'

function ok<T>(r: { applicable: boolean } & Partial<T>): Applicable & T {
  if (!r.applicable) throw new Error('rule not applicable')
  return r as Applicable & T
}

describe('ifer', () => {
  it('has no rule before the versions of May 2017', () => {
    expect(ifer({ year: 2016, installations: [{ kind: 'wind', powerKw: 1000 }] }).applicable).toBe(false)
  })

  it('wind turbines: tariff per kW of the year, declaration on the second working day after 1 May', () => {
    const r = ok<{ lines: { amountCents: number; tariffCents: number; tariffYear: number; subject: boolean }[]; totalCents: number; declarationDueOn: string }>(
      ifer({ year: 2026, installations: [{ kind: 'wind', powerKw: 12000 }] }),
    )
    expect(r.lines[0]).toMatchObject({ subject: true, tariffCents: 862, tariffYear: 2026, amountCents: 10344000 })
    expect(r.totalCents).toBe(10344000)
    expect(r.declarationDueOn).toBe('2026-05-05')
    expect(r.version).toContain('Cgi1519d2026_07_01')
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 1635-0 quinquies', 'CGI, art. 1519 D'])
  })

  it('tariff year: the last version published in the year', () => {
    const r = ok<{ lines: { tariffCents: number; tariffYear: number }[] }>(ifer({ year: 2018, installations: [{ kind: 'wind', powerKw: 100 }] }))
    expect(r.lines[0]).toMatchObject({ tariffCents: 747, tariffYear: 2018 })
  })

  it('below 100 kW nothing is due', () => {
    const r = ok<{ lines: { subject: boolean; amountCents: number }[] }>(ifer({ year: 2024, installations: [{ kind: 'photovoltaic', powerKw: 99, commissionedOn: '2015-01-01' }] }))
    expect(r.lines[0]).toMatchObject({ subject: false, amountCents: 0 })
  })

  it('photovoltaic plant commissioned after 2021: reduced tariff', () => {
    const r = ok<{ lines: { reducedTariff: boolean }[] }>(ifer({ year: 2024, installations: [{ kind: 'photovoltaic', powerKw: 500, commissionedOn: '2022-06-01' }] }))
    expect(r.lines[0].reducedTariff).toBe(true)
  })

  it('adds the installations, a total above 2^31 cents', () => {
    const r = ok<{ lines: unknown[]; totalCents: number }>(
      ifer({
        year: 2026,
        installations: [
          { kind: 'wind', powerKw: 3_000_000 },
          { kind: 'transformer', publicNetwork: true, upstreamVoltageKv: 400 },
          { kind: 'radio-station', category: 'station' },
          { kind: 'thermal', powerMw: 100 },
        ],
      }),
    )
    expect(r.lines).toHaveLength(4)
    expect(r.totalCents).toBeGreaterThan(2 ** 31)
    expect(r.totalCents).toBe(862 * 3_000_000 + 17058700 + r.lines.slice(2).reduce((s: number, l) => s + (l as { amountCents: number }).amountCents, 0))
  })

  it('a transformer of 50 kV or less owes nothing', () => {
    const r = ok<{ lines: { amountCents: number }[] }>(ifer({ year: 2026, installations: [{ kind: 'transformer', publicNetwork: true, upstreamVoltageKv: 50 }] }))
    expect(r.lines[0].amountCents).toBe(0)
  })
})
