import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import {
  CASH_REGISTER_ATTESTATION_MODEL, cashRegisterSoftware, cashRegisterSoftwareFine, cvae1329AcBoxes, cvae1329DefBoxes, cvaeSettlement,
  tgap, tgapInstalment, tgapOperationComponents, trainingReportFrameE, trainingReportFrameF, trainingReportFrameG, wasteTaxCalendar,
} from '../../src/index.js'

const E = 100
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}
function ok<T extends { applicable: boolean }>(r: T): Extract<T, { applicable: true }> {
  if (!r.applicable) throw new Error('not applicable')
  return r as Extract<T, { applicable: true }>
}

describe('TGAP: 2026 rates of the arrêté du 13 décembre 2022', () => {
  it('storage on 2026-01-31: 66,20 € per tonne, given', () => {
    const r = ok(tgap({ asOf: '2026-01-31', components: [{ operation: 'storage-other', quantity: 10 }] }))
    expect(r.lines[0]).toMatchObject({ provided: true, rateGiven: true, rateCents: 6620, amountCents: 66_200, baseAmountCents: 65_000 })
    expect(r.sources.some((s) => /arrêté du 13 décembre 2022.*10-13/i.test(s.label))).toBe(true)
    expect(r.complete).toBe(true)
  })
  it('2025 rate stays the one of 266 nonies', () => {
    const r = ok(tgap({ asOf: '2025-12-31', components: [{ operation: 'storage-other', quantity: 1 }] }))
    expect(r.lines[0]).toMatchObject({ rateGiven: true, rateCents: 6500 })
  })
  it('B table under 299 quater from 2026-03-31, amounts above 2^31 cents', () => {
    const r = ok(tgap({ asOf: '2026-03-31', components: [{ operation: 'dust', quantity: 100_000 }, { operation: 'mercury', quantity: 2 }] }))
    expect(r.lines[0]).toMatchObject({ rateGiven: true, rateCents: 31_780, amountCents: 3_178_000_000 })
    expect(r.lines[1]).toMatchObject({ rateGiven: true, rateCents: 122_291, unit: 'kilogram' })
    expect(r.totalCents).toBe(3_178_000_000 + 244_582)
  })
  it('2027: no arrêté rate, indexed rate not given', () => {
    const r = ok(tgap({ asOf: '2027-01-01', components: [{ operation: 'dust', quantity: 1 }] }))
    expect(r.lines[0]!.rateGiven).toBe(false)
  })
})

describe('TGAP: components of the operations', () => {
  it('waste lines belong to reception and transfer', () => {
    expect(ok(tgapOperationComponents({ asOf: '2026-01-31', operation: 'storage-other' })).components).toEqual(['waste-reception', 'waste-transfer'])
  })
  it('substances, washing products, extraction materials', () => {
    expect(ok(tgapOperationComponents({ asOf: '2024-01-01', operation: 'mercury' })).components).toEqual(['emissions'])
    expect(ok(tgapOperationComponents({ asOf: '2020-06-01', operation: 'lubricants' })).components).toEqual(['lubricants'])
    expect(ok(tgapOperationComponents({ asOf: '2026-04-01', operation: 'washing-phosphate-over-30' })).components).toEqual(['washing-products'])
    expect(ok(tgapOperationComponents({ asOf: '2026-04-01', operation: 'storage-other' })).components).toEqual([])
  })
  it('before 2018: not applicable', () => {
    expect(tgapOperationComponents({ asOf: '2017-12-31', operation: 'dust' }).applicable).toBe(false)
  })
})

describe('TGAP: instalment (décret n° 2020-442)', () => {
  it('2025, simplified regime: one instalment by 24 October, amounts above 2^31 cents', () => {
    const r = ok(tgapInstalment({ asOf: '2025-10-01', year: 2025, vatRegime: 'simplified', inflationRate: 0.02, components: [{ component: 'emissions', previousYearCents: 30_000_000 * E }] }))
    expect(r).toMatchObject({ count: 1, instalmentCents: 3_060_000_000, dueBy: '2025-10-24', dayFixed: true, with: 'form-by-date' })
  })
  it('2020: oils outside the instalment, normal regime with the September return', () => {
    const r = ok(tgapInstalment({ asOf: '2020-09-01', year: 2020, vatRegime: 'normal', inflationRate: 0, components: [{ component: 'lubricants', previousYearCents: 1_000 * E }, { component: 'emissions', previousYearCents: 500 * E }] }))
    expect(r.instalmentCents).toBe(500 * E)
    expect(r.with).toBe('september-vat-return-annex')
    expect(r.dayFixed).toBe(false)
  })
  it('reduction not admitted: penalty base', () => {
    const r = ok(tgapInstalment({ asOf: '2026-10-01', year: 2026, vatRegime: 'none', inflationRate: 0, components: [{ component: 'emissions', previousYearCents: 1_000 * E, reducedToCents: 500 * E, finalCents: 601 * E }] }))
    expect(r.lines[0]).toMatchObject({ paidCents: 500 * E, reductionAdmitted: false, penaltyBaseCents: 500 * E })
    expect(r.dueBy).toBe('2026-10-25')
  })
  it('cessation before the instalment: none, tax established at once', () => {
    const r = ok(tgapInstalment({ asOf: '2025-06-30', year: 2025, vatRegime: 'normal', inflationRate: 0, cessationBeforeInstalment: true, components: [{ component: 'emissions', previousYearCents: 1_000 * E }] }))
    expect(r).toMatchObject({ count: 0, establishedAtOnce: true, fallbackDays: 60, instalmentCents: 0 })
  })
  it('before 19 April 2020: not applicable', () => {
    expect(tgapInstalment({ asOf: '2020-04-18', year: 2020, vatRegime: 'normal', inflationRate: 0, components: [] }).applicable).toBe(false)
  })
})

describe('Taxes on waste: calendar', () => {
  it('storage, monthly regime: paid by instalments, period the month', () => {
    const r = ok(wasteTaxCalendar({ asOf: '2026-03-15', kind: 'storage', regime: 'monthly', periodEnd: '2026-03-31', filingDay: 19 }))
    expect(r).toMatchObject({ paidByInstalments: true, instalmentsByRegulation: true, period: 'calendar_month' })
    expect(r.dueOn).not.toBeNull()
  })
  it('before 1 March 2026: not applicable', () => {
    expect(wasteTaxCalendar({ asOf: '2026-02-28', kind: 'thermal', regime: 'monthly', periodEnd: '2026-02-28', filingDay: 19 }).applicable).toBe(false)
  })
})

describe('Cash register software', () => {
  const base = { salesWithoutInvoice: true, recordedBySoftware: true }
  it('2022: required, four conditions, certificate or attestation', () => {
    const r = ok(cashRegisterSoftware({ asOf: '2022-01-01', ...base }))
    expect(r).toMatchObject({ required: true, exempt: false, certificateAccepted: true, publisherAttestationAccepted: true, archivedDataInAdministrationFormat: false })
    expect(r.conditions).toEqual(['inalterability', 'security', 'conservation', 'archiving'])
  })
  it('2025-02-16 to 2026-02-20: certificate only', () => {
    expect(ok(cashRegisterSoftware({ asOf: '2025-02-16', ...base })).publisherAttestationAccepted).toBe(false)
    expect(ok(cashRegisterSoftware({ asOf: '2026-02-21', ...base })).publisherAttestationAccepted).toBe(true)
  })
  it('from 2026-06-27: archived data in the format of the administration', () => {
    expect(ok(cashRegisterSoftware({ asOf: '2026-06-27', ...base })).archivedDataInAdministrationFormat).toBe(true)
  })
  it('franchise 293 B exempt; 293 B bis from 2025', () => {
    expect(ok(cashRegisterSoftware({ asOf: '2026-12-19', ...base, franchise293B: true })).required).toBe(false)
    expect(ok(cashRegisterSoftware({ asOf: '2024-12-31', ...base, franchise293BBis: true })).required).toBe(true)
    expect(ok(cashRegisterSoftware({ asOf: '2025-01-01', ...base, franchise293BBis: true })).exempt).toBe(true)
  })
  it('from 2027: CIBS L216-40, characteristics by decree, certificate', () => {
    const r = ok(cashRegisterSoftware({ asOf: '2027-01-01', ...base, nightclubOrTicketedShow: true }))
    expect(r).toMatchObject({ required: true, characteristicsByDecree: true, adapted: true, certificateAccepted: true, publisherAttestationAccepted: false })
    expect(r.sources.map((s) => s.label)).toContain('CIBS, art. L216-40')
  })
  it('before 2022: not applicable', () => {
    expect(cashRegisterSoftware({ asOf: '2021-12-31', ...base }).applicable).toBe(false)
  })
  it('fine: 7 500 € per software, sixty days, amounts above 2^31 cents', () => {
    expect(ok(cashRegisterSoftwareFine({ asOf: '2026-12-19', unjustifiedSoftware: 2, from: '2026-12-19' }))).toMatchObject({ finePerSoftwareCents: 750_000, fineCents: 1_500_000, complyWithinDays: 60, complyBy: '2027-02-17', newFineIfNotComplied: true })
    expect(ok(cashRegisterSoftwareFine({ asOf: '2026-12-19', unjustifiedSoftware: 300_000, from: '2026-12-19', compliedInTime: true }))).toMatchObject({ fineCents: 225_000_000_000, newFineIfNotComplied: false })
    expect(cashRegisterSoftwareFine({ asOf: '2017-12-31', unjustifiedSoftware: 1, from: '2017-12-31' }).applicable).toBe(false)
  })
  it('attestation model: two parts, valid only with part 2', () => {
    expect(CASH_REGISTER_ATTESTATION_MODEL.parts.map((p) => p.filledBy)).toEqual(['publisher', 'user'])
    expect(CASH_REGISTER_ATTESTATION_MODEL.validOnlyWithPart2).toBe(true)
    expect(CASH_REGISTER_ATTESTATION_MODEL.falseAttestationPenalty.fineCents).toBe(4_500_000)
  })
})

describe('CVAE: box letters of the 1329-DEF and 1329-AC', () => {
  it('1329-DEF 2025: D0, G, H, J0, K0, L1', () => {
    const b = held(cvae1329DefBoxes({ millesime: 2025 })).boxes
    const by = Object.fromEntries(b.map((x) => [x.box, x]))
    expect(by.D0).toMatchObject({ line: null, kind: 'checkbox' })
    expect(by.G).toMatchObject({ line: '09', label: 'Exonérations' })
    expect(by.H).toMatchObject({ line: '10', label: 'Réduction supplémentaire' })
    expect(by.J1!.label).toBe('Taxe additionnelle due (I1 x 13,84 %)')
    expect(by.K0!.kind).toBe('reserved')
    expect(by.L1!.line).toBe('20')
  })
  it('1329-DEF 2024: 9,23 %, L1 to L4 reserved', () => {
    const by = Object.fromEntries(held(cvae1329DefBoxes({ millesime: 2024 })).boxes.map((x) => [x.box, x]))
    expect(by.J1!.label).toBe('Taxe additionnelle due (I1 x 9,23 %)')
    expect(by.L1!.kind).toBe('reserved')
  })
  it('1329-AC: J and K, M0', () => {
    for (const millesime of [2025, 2026]) {
      const by = Object.fromEntries(held(cvae1329AcBoxes({ millesime })).boxes.map((x) => [x.box, x]))
      expect(by.J).toMatchObject({ line: '12', label: 'Augmentation' })
      expect(by.K).toMatchObject({ line: '13', label: 'Diminution' })
      expect(by.M0!.kind).toBe('checkbox')
    }
  })
  it('other millésimes not held', () => {
    expect(cvae1329DefBoxes({ millesime: 2023 }).available).toBe(false)
    expect(cvae1329AcBoxes({ millesime: 2024 }).available).toBe(false)
  })
})

describe('CVAE: settlement composed from the law', () => {
  it('2021: minimum, chamber tax 3,46 %, balance', () => {
    const r = ok(cvaeSettlement({ year: 2021, turnoverCents: 60_000_000 * E, valueAddedCents: 20_000_000 * E, instalmentsPaidCents: 10_000 * E }))
    expect(r.dueCents).toBeGreaterThan(0)
    expect(r.dueCents % 100).toBe(0)
    expect(r.chamberTaxCents).toBe(Math.round((r.dueCents * 0.0346) / 100) * 100)
    expect(r.balanceCents).toBe(Math.max(0, r.dueCents - 10_000 * E))
    expect(r.toPayCents).not.toBeNull()
  })
  it('2018: chamber tax rate not given by the law, no total', () => {
    const r = ok(cvaeSettlement({ year: 2018, turnoverCents: 60_000_000 * E, valueAddedCents: 20_000_000 * E }))
    expect(r.chamberTaxCents).toBeNull()
    expect(r.toPayCents).toBeNull()
  })
  it('2025: contribution complémentaire, exemptions and reduction deducted, amounts above 2^31 cents', () => {
    const r = ok(cvaeSettlement({ year: 2025, turnoverCents: 100_000_000 * E, valueAddedCents: 80_000_000 * E, exemptionsCents: 1_000 * E, extraReductionCents: 500 * E, chamberTaxExempt: true }))
    expect(r.beforeReductionCents).toBe(Math.round(80_000_000 * E * 0.0019))
    expect(r.dueCents).toBe(r.beforeReductionCents - 1_500 * E)
    expect(r.chamberTaxCents).toBe(0)
    expect(r.complementaryCents).toBe(Math.round((r.dueCents * 0.474) / 100) * 100)
    expect(r.toPayCents).toBe(r.dueCents + r.complementaryCents)
  })
  it('2024: franchise of 63 €', () => {
    const r = ok(cvaeSettlement({ year: 2024, turnoverCents: 600_000 * E, valueAddedCents: 100_000 * E }))
    expect(r.dueCents).toBe(0)
  })
})

describe('BPF: cadres E, F and G', () => {
  it('E: hours rounded', () => {
    const r = held(trainingReportFrameE({ millesime: 2026, ownTrainers: { people: 3, hours: 1200.5 }, outsideTrainers: { people: 2, hours: 40.4 } }))
    expect(r.ownTrainers).toEqual({ people: 3, hours: 1201 })
    expect(r.outsideTrainers).toEqual({ people: 2, hours: 40 })
  })
  it('F: totals, five main specialities and the rest', () => {
    const r = held(trainingReportFrameF({
      millesime: 2026,
      f1: { privateEmployees: { people: 10, hours: 70.4 }, apprentices: { people: 2, hours: 800 }, individuals: { people: 3, hours: 30 } },
      subcontracted: { people: 1, hours: 7.5 },
      f3: { rncp: { people: 2, hours: 800 }, rncpLevel5: { people: 2, hours: 800 }, otherTraining: { people: 13, hours: 100.4 } },
      specialities: [
        { code: 314, people: 2, hours: 800 }, { code: 326, people: 4, hours: 40 }, { code: 315, people: 3, hours: 20 },
        { code: 312, people: 2, hours: 20 }, { code: 136, people: 2, hours: 10.4 }, { code: 100, people: 1, hours: 5 }, { code: 200, people: 1, hours: 5 },
      ],
    }))
    expect(r.total1).toEqual({ people: 15, hours: 900 })
    expect(r.total3).toEqual({ people: 15, hours: 900 })
    expect(r.total4).toEqual({ people: 15, hours: 900 })
    expect(r.line2).toEqual({ people: 1, hours: 8 })
    expect(r.mainSpecialities.map((s) => s.code)).toEqual([314, 326, 315, 312, 136])
    expect(r.otherSpecialities).toEqual({ people: 2, hours: 10 })
    expect(r.totalsEqual).toBe(true)
    expect(r.levelsWithinRncp).toBe(true)
  })
  it('F: totals that disagree', () => {
    const r = held(trainingReportFrameF({ millesime: 2026, f1: { others: { people: 1, hours: 3_000_000_000 } }, f3: {}, specialities: [] }))
    expect(r.total1.hours).toBe(3_000_000_000)
    expect(r.totalsEqual).toBe(false)
  })
  it('G: line (5)', () => {
    expect(held(trainingReportFrameG({ millesime: 2026, entrusted: { people: 12, hours: 84.5 } })).line5).toEqual({ people: 12, hours: 85 })
  })
  it('other millésimes not held', () => {
    expect(trainingReportFrameG({ millesime: 2025, entrusted: { people: 1, hours: 1 } }).available).toBe(false)
  })
})
