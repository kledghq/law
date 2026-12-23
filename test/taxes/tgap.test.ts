import { describe, expect, it } from 'vitest'
import { tgap, tgapCalendar, tgapLiability, wasteTax } from '../../src/index.js'
import type { Applicable } from '../../src/api/commun/common.js'

function ok<T>(r: { applicable: boolean } & Partial<T>): Applicable & T {
  if (!r.applicable) throw new Error('rule not applicable')
  return r as Applicable & T
}

describe('tgapLiability', () => {
  it('waste components end on 1 March 2026', () => {
    expect(ok<{ liable: boolean }>(tgapLiability({ asOf: '2026-02-28', component: 'waste-reception', active: true })).liable).toBe(true)
    expect(ok<{ componentProvided: boolean }>(tgapLiability({ asOf: '2026-03-01', component: 'waste-reception', active: true })).componentProvided).toBe(false)
  })
  it('emissions above the thresholds, in the CGI from 31 March 2026', () => {
    const r = ok<{ liable: boolean }>(tgapLiability({ asOf: '2026-04-01', component: 'emissions', active: true, aboveThresholds: true }))
    expect(r.liable).toBe(true)
    expect(r.sources[0].label).toBe('CGI, art. 299')
  })
  it('no rule before 2018', () => {
    expect(tgapLiability({ asOf: '2017-12-31', component: 'lubricants', active: true }).applicable).toBe(false)
  })
})

describe('tgap', () => {
  it('2024 storage rate given by the text, lessives indexed', () => {
    const r = ok<{ lines: { rateGiven: boolean; rateCents: number; amountCents: number | null }[]; totalCents: number; complete: boolean; minimumPerInstallationCents: number }>(
      tgap({ asOf: '2024-06-01', components: [{ operation: 'storage-other', quantity: 100_000_000 }, { operation: 'washing-phosphate-under-5', quantity: 10 }] }),
    )
    expect(r.lines[0]).toMatchObject({ rateGiven: true, rateCents: 6300, amountCents: 630_000_000_000 })
    expect(r.lines[1]).toMatchObject({ rateGiven: false, rateCents: 3951, amountCents: null })
    expect(r.totalCents).toBe(630_000_000_000)
    expect(r.complete).toBe(false)
    expect(r.minimumPerInstallationCents).toBe(45000)
  })
  it('kilograms for metals; CGI 299 quater from 31 March 2026', () => {
    const r = ok<{ lines: { unit: string; rateCents: number; provided: boolean }[] }>(
      tgap({ asOf: '2026-04-01', components: [{ operation: 'mercury', quantity: 2 }, { operation: 'sulphur-oxides', quantity: 1 }] }),
    )
    // The code's figure is 1 000 €/kg; the arrêté du 13 décembre 2022 (art. 10-16) states 1 222,91 € for 2026.
    expect(r.lines[0]).toMatchObject({ unit: 'kilogram', rateCents: 122291, provided: true })
    expect(r.lines[1].provided).toBe(false)
    expect(r.version.split(' ')[0]).toBe('Cgi299quater2026_03_31')
  })
})

describe('tgapCalendar', () => {
  it('2019: annual return by 31 May and three instalments', () => {
    const r = ok<{ return: string; dueOn: string | null; instalmentsDueOn: string[] }>(tgapCalendar({ asOf: '2019-12-31', vatRegime: 'normal' }))
    expect(r.return).toBe('annual-tgap-return')
    expect(r.dueOn).toBe('2020-05-31')
    expect(r.instalmentsDueOn).toEqual(['2019-05-31', '2019-07-31', '2019-10-31'])
  })
  it('without VAT: 25 April of the next year', () => {
    expect(ok<{ dueOn: string | null }>(tgapCalendar({ asOf: '2023-06-30', vatRegime: 'none' })).dueOn).toBe('2024-04-25')
  })
  it('simplified regime: annual VAT return, then from 2027 the first quarter return', () => {
    expect(ok<{ return: string }>(tgapCalendar({ asOf: '2026-12-31', vatRegime: 'simplified' })).return).toBe('vat-annual-return')
    expect(ok<{ return: string }>(tgapCalendar({ asOf: '2027-01-01', vatRegime: 'simplified' })).return).toBe('vat-return-q1-or-april')
  })
})

describe('wasteTax', () => {
  it('storage 2026, irregular surcharge, a total above 2^31 cents', () => {
    const r = ok<{ lines: { rateCents: number; surchargeCents: number; amountCents: number | null }[]; totalCents: number }>(
      wasteTax({ asOf: '2026-06-01', kind: 'storage', operations: [{ tonnes: 1_000_000 }, { tonnes: 10, irregular: true }] }),
    )
    expect(r.lines[0]).toMatchObject({ rateCents: 6900, amountCents: 6_900_000_000 })
    expect(r.lines[1]).toMatchObject({ surchargeCents: 20000, amountCents: 269000 })
    expect(r.totalCents).toBe(6_900_269_000)
  })
  it('thermal treatment by performance and sorting residues', () => {
    const r = ok<{ lines: { rateCents: number }[] }>(
      wasteTax({ asOf: '2027-03-01', kind: 'thermal', operations: [{ tonnes: 1, performancePercent: 80 }, { tonnes: 1, performancePercent: 50 }, { tonnes: 1, performancePercent: 75, sortingResidue: true }] }),
    )
    expect(r.lines.map((l) => l.rateCents)).toEqual([1700, 3300, 850])
  })
  it('hazardous waste from 2027: indexed, no amount', () => {
    const r = ok<{ lines: { amountCents: number | null }[]; complete: boolean }>(wasteTax({ asOf: '2027-01-01', kind: 'storage', operations: [{ tonnes: 5, hazardous: true }] }))
    expect(r.lines[0].amountCents).toBeNull()
    expect(r.complete).toBe(false)
  })
  it('no rule before 1 March 2026', () => {
    expect(wasteTax({ asOf: '2026-02-28', kind: 'thermal', operations: [] }).applicable).toBe(false)
  })
})
