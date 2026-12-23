import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  cfe1447EmployeeCount, exemptionReference, ifuBoxes, individualisationFine, interestQualificationFine, liasseAdjustmentLine,
  officialAssessment, reassessmentLimit, undeclaredSumsFine,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('reassessment limits of the taxe sur les salaires, the withholdings and the vehicle taxes', () => {
  it('taxe sur les salaires: L169 A, third year, a hidden activity does not extend it', () => {
    const r = applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'payroll-tax', periodEnd: '2025-12-31' }))
    expect(r).toMatchObject({ article: 'L169 A', lastDay: '2028-12-31', version: 'Lpfl169a2025_02_16' })
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'payroll-tax', periodEnd: '2025-12-31', hiddenActivity: true })).lastDay).toBe('2028-12-31')
    expect(r.sources.map((s) => s.label)).toContain('LPF, art. L169 A')
  })
  it('version edge of L169 A on 2025-02-16', () => {
    expect(applied(reassessmentLimit({ asOf: '2025-02-15', tax: 'payroll-tax', periodEnd: '2024-06-30' })).version).toBe('Lpfl169a2018_01_01')
    expect(applied(reassessmentLimit({ asOf: '2025-02-16', tax: 'payroll-tax', periodEnd: '2024-06-30' })).version).toBe('Lpfl169a2025_02_16')
    expect(reassessmentLimit({ asOf: '2017-12-31', tax: 'payroll-tax', periodEnd: '2016-12-31' }).applicable).toBe(false)
  })
  it('withholdings: 117 quater by default, 119 bis ten years when hidden, 182 B by the doctrine', () => {
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'withholding', periodEnd: '2025-05-15' }))).toMatchObject({ article: 'L169 A', lastDay: '2028-12-31' })
    expect(applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'withholding', withholding: 'withholding-119-bis', periodEnd: '2024-05-15', hiddenActivity: true })).lastDay).toBe('2034-12-31')
    const nr = applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'withholding', withholding: 'non-resident-182', periodEnd: '2025-03-15' }))
    expect(nr).toMatchObject({ article: 'L169', lastDay: '2028-12-31' })
    expect(nr.sources.some((s) => /BOI-CF-PGR-10-20/.test(s.label))).toBe(true)
  })
  it('vehicle taxes: CIBS L180-1 then L176, from 2022', () => {
    const r = applied(reassessmentLimit({ asOf: '2026-12-19', tax: 'vehicle-taxes', periodEnd: '2026-01-31' }))
    expect(r).toMatchObject({ article: 'L176', lastDay: '2029-12-31' })
    expect(r.sources[0].label).toMatch(/CIBS, art. L180-1/)
    expect(reassessmentLimit({ asOf: '2021-12-31', tax: 'vehicle-taxes', periodEnd: '2021-01-31' }).applicable).toBe(false)
    expect(applied(reassessmentLimit({ asOf: '2027-01-01', tax: 'vehicle-taxes', periodEnd: '2026-01-31' })).sources[0].label).toBe('CIBS, art. L180-1')
  })
})

describe('taxation d\'office of the vehicle taxes (LPF L66, 3° by CIBS L180-1)', () => {
  it('opens without notice from 2022, not before', () => {
    const r = applied(officialAssessment({ asOf: '2026-12-19', returnKind: 'vehicle-taxes', dueDate: '2026-05-05' }))
    expect(r.formalNoticeRequired).toBe(false)
    expect(r.taxationOfficeOpen).toBe(true)
    expect(r.sources.some((s) => /L180-1/.test(s.label))).toBe(true)
    expect(officialAssessment({ asOf: '2021-12-31', returnKind: 'vehicle-taxes', dueDate: '2021-01-25' }).applicable).toBe(false)
    expect(applied(officialAssessment({ asOf: '2027-01-01', returnKind: 'vehicle-taxes', dueDate: '2026-05-05' })).taxationOfficeOpen).toBe(true)
  })
})

describe('CGI 1736, I, 2 to 4', () => {
  it('caps the 50 % fine at 750 € for income wrongly declared not eligible', () => {
    const base = { asOf: '2026-12-19', undeclaredCents: 5_000_000_000, firstBreach: false, madeGoodWithinYear: false }
    expect(applied(undeclaredSumsFine(base))).toMatchObject({ fineCents: 2_500_000_000, capCents: null })
    expect(applied(undeclaredSumsFine({ ...base, wronglyDeclaredIneligible: true }))).toMatchObject({ fineCents: 75_000, capCents: 75_000 })
    expect(applied(undeclaredSumsFine({ ...base, undeclaredCents: 100_000, wronglyDeclaredIneligible: true })).fineCents).toBe(50_000)
    expect(undeclaredSumsFine({ ...base, asOf: '2018-12-31', wronglyDeclaredIneligible: true }).applicable).toBe(false)
  })
  it('25 000 € for the qualification of interest', () => {
    expect(applied(interestQualificationFine({ asOf: '2026-07-01', erroneousInformation: true })).fineCents).toBe(2_500_000)
    expect(applied(interestQualificationFine({ asOf: '2030-01-01', erroneousInformation: false })).fineCents).toBe(0)
  })
  it('150 € per item, 500 € per return, none on the information supplied', () => {
    expect(applied(individualisationFine({ asOf: '2026-06-27', items: 3 }))).toMatchObject({ fineCents: 45_000, perItemCents: 15_000, capCents: 50_000 })
    expect(applied(individualisationFine({ asOf: '2026-06-26', items: 4 })).fineCents).toBe(50_000)
    expect(applied(individualisationFine({ asOf: '2026-06-27', items: 4, onInformationSupplied: true })).fineCents).toBe(0)
    expect(() => individualisationFine({ asOf: '2026-06-27', items: -1 })).toThrow(RangeError)
  })
})

describe('1447-C-SD: employees of the year', () => {
  it('full-time all year plus the others pro rata of the average duration', () => {
    for (const millesime of [2025, 2026]) {
      expect(held(cfe1447EmployeeCount({ millesime, fullYearFullTime: 2, otherWork: 1205.25, averageAnnualDuration: 1607 })).employees).toBe(2.75)
      expect(held(cfe1447EmployeeCount({ millesime, fullYearFullTime: 1, otherWork: 6, averageAnnualDuration: 0 })).employees).toBe(1)
    }
    expect(cfe1447EmployeeCount({ millesime: 2024, fullYearFullTime: 1, otherWork: 0, averageAnnualDuration: 12 }).available).toBe(false)
  })
})

describe('2561: payments to a non-resident in BN and BP', () => {
  it('the example of the notice, and amounts above 2^31 cents', () => {
    const r = held(ifuBoxes({ millesime: 2026, payments: [], nonResidentPayments: [{ grossCents: 10_000, withholdingCents: 1_280 }], beneficiary: 'legal_person' }))
    expect(r.zones.BN).toBe(10_000)
    expect(r.zones.BP).toBe(1_300)
    const big = held(ifuBoxes({ millesime: 2026, payments: [], nonResidentPayments: [{ grossCents: 3_000_000_040, withholdingCents: 0 }, { grossCents: 20, withholdingCents: 0 }] }))
    expect(big.zones.BN).toBe(3_000_000_100)
    expect(big.zones.BP).toBe(0)
    expect(held(ifuBoxes({ millesime: 2026, payments: [] })).zones.BN).toBe(0)
  })
})

describe('242 nonies A, I, 12°: exemption reference', () => {
  it('CGI until 2026, CIBS from 2027, the directive article; none for a service outside France', () => {
    expect(applied(exemptionReference({ issueDate: '2026-12-31', operation: 'intra-eu-supply' }))).toMatchObject({ required: true, provision: 'CGI, art. 262 ter, I', directiveArticle: 'Directive 2006/112/CE, art. 138' })
    expect(applied(exemptionReference({ issueDate: '2027-01-01', operation: 'intra-eu-supply' })).provision).toBe('CIBS, art. L. 213-12, 1°')
    expect(applied(exemptionReference({ issueDate: '2026-12-31', operation: 'export' }))).toMatchObject({ provision: 'CGI, art. 262, I', directiveArticle: 'Directive 2006/112/CE, art. 146' })
    expect(applied(exemptionReference({ issueDate: '2027-01-01', operation: 'export' })).provision).toBe('CIBS, art. L. 213-12, 2°')
    expect(applied(exemptionReference({ issueDate: '2026-06-01', operation: 'service-outside-france' }))).toMatchObject({ required: false, provision: null, directiveArticle: null })
    expect(exemptionReference({ issueDate: '2013-04-25', operation: 'export' }).applicable).toBe(false)
  })
})

describe('sumptuary expenses (CGI 39-4) in the tax result table', () => {
  it('WF on the 2058-A, 330 on the 2033-B', () => {
    for (const millesime of [2025, 2026]) {
      expect(held(liasseAdjustmentLine({ millesime, regime: 'normal', adjustment: 'sumptuaryExpenses' }))).toMatchObject({ line: 'WF', dont: null, addBack: true })
      expect(held(liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment: 'sumptuaryExpenses' }))).toMatchObject({ line: '330', dont: null, addBack: true })
    }
  })
})
