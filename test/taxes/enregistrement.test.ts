import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  businessPurchaseDuty,
  corporateActRegistration,
  registrationDutyPayer,
  shareTransferDuty,
  vatBusinessTransfer,
  vatCessation,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const TWO_POW_31 = 2 ** 31

describe('shareTransferDuty (CGI art. 726, 635, 639, 674, 675, 1712)', () => {
  it('has no rule before 2024', () => {
    expect(shareTransferDuty({ asOf: '2023-12-31', shares: { kind: 'shares' }, priceCents: 100_000_00, byAct: true })).toEqual({ applicable: false, asOf: '2023-12-31' })
  })
  it('taxes SAS shares at 0,1 %, a declaration 2759 within the month without act, borne by the buyer', () => {
    const r = applied(shareTransferDuty({ asOf: '2024-01-01', shares: { kind: 'shares' }, priceCents: 240_000_00, byAct: false }))
    expect(r).toMatchObject({ version: 'Cgi726_2024_01_01', ratePercent: 0.1, dutyCents: 240_00, amountDueCents: 240_00, levied: true, borneBy: 'new-owner' })
    expect(r.filing).toEqual({ required: true, deadline: '2024-02-01', by: 'declaration', form: '2759' })
    expect(r.sources[0].url).toContain('LEGIARTI000048845731')
  })
  it('registers an act within one month, last day to last day', () => {
    const r = applied(shareTransferDuty({ asOf: '2026-06-30', shares: { kind: 'shares' }, priceCents: 10_000_00, byAct: true }))
    expect(r.filing).toEqual({ required: true, deadline: '2026-07-31', by: 'act', form: null })
    expect(r.dutyCents).toBe(10_00)
    expect(r.amountDueCents).toBe(25_00)
  })
  it('applies 3 % and the prorated 23 000 € allowance to parts sociales (BOI-ENR-DMTOM-40-10-20)', () => {
    const r = applied(shareTransferDuty({ asOf: '2026-12-15', shares: { kind: 'parts', transferred: 600, total: 1000 }, priceCents: 240_000_00, byAct: true }))
    expect(r).toMatchObject({ ratePercent: 3, allowanceCents: 13_800_00, taxableBaseCents: 226_200_00, dutyCents: 6_786_00 })
  })
  it('levies 5 % on a real-estate company even within a group, nothing on shares within a group', () => {
    expect(applied(shareTransferDuty({ asOf: '2026-12-15', shares: { kind: 'real-estate-company' }, case: 'same-group', priceCents: 240_000_00, byAct: true })).dutyCents).toBe(12_000_00)
    const g = applied(shareTransferDuty({ asOf: '2026-12-15', shares: { kind: 'shares' }, case: 'same-group', priceCents: 240_000_00, byAct: true }))
    expect(g).toMatchObject({ levied: false, dutyCents: 0, amountDueCents: 0 })
  })
  it('takes the higher estimate and handles amounts above 2^31 cents', () => {
    const r = applied(shareTransferDuty({ asOf: '2026-12-15', shares: { kind: 'shares' }, priceCents: TWO_POW_31 * 10, chargesCents: 0, estimateCents: TWO_POW_31 * 20, byAct: true }))
    expect(r.baseCents).toBe(TWO_POW_31 * 20)
    expect(r.dutyCents).toBe(Math.round(TWO_POW_31 * 20 * 0.001 / 100) * 100)
  })
  it('does not ask a declaration for listed shares without act', () => {
    expect(applied(shareTransferDuty({ asOf: '2026-12-15', shares: { kind: 'shares', listed: true }, priceCents: 1_000_00, byAct: false })).filing.required).toBe(false)
  })
})

describe('corporateActRegistration (CGI art. 635, 638 A, 810 to 816)', () => {
  it('has no rule before 2021', () => {
    expect(corporateActRegistration({ asOf: '2020-12-31', act: 'transformation', byAct: true }).applicable).toBe(false)
  })
  it('registers a transformation within one month, free of duty', () => {
    const r = applied(corporateActRegistration({ asOf: '2026-03-10', act: 'transformation', byAct: true }))
    expect(r.filing).toMatchObject({ required: true, deadline: '2026-04-10', by: 'act' })
    expect(r.duty).toEqual({ kind: 'not-covered' })
  })
  it('requires no registration of a cash increase, free registration of an increase by reserves', () => {
    expect(applied(corporateActRegistration({ asOf: '2026-03-10', act: 'capital-increase-cash', byAct: true })).filing.required).toBe(false)
    const r = applied(corporateActRegistration({ asOf: '2026-03-10', act: 'capital-increase-reserves', byAct: true }))
    expect(r.filing.required).toBe(false)
    expect(r.duty).toEqual({ kind: 'free' })
  })
  it('asks a declaration for a formation without act, and taxes a contribution of CGI 809', () => {
    const r = applied(corporateActRegistration({ asOf: '2026-05-31', act: 'formation', byAct: false }))
    expect(r.filing).toMatchObject({ required: true, deadline: '2026-06-30', by: 'declaration' })
    expect(r.duty).toEqual({ kind: 'free' })
    const b = applied(corporateActRegistration({ asOf: '2026-05-31', act: 'capital-increase-in-kind', byAct: true, article809: { object: 'business', threeYearHolding: false } }))
    expect(b.filing.required).toBe(true)
    expect(b.duty).toEqual({ kind: 'business-scale' })
    expect(applied(corporateActRegistration({ asOf: '2026-05-31', act: 'formation', byAct: true, article809: { object: 'building', threeYearHolding: true } })).duty).toEqual({ kind: 'rate', ratePercent: 2.2 })
  })
  it('registers free a dissolution without transfer and a merger between IS companies', () => {
    expect(applied(corporateActRegistration({ asOf: '2026-12-15', act: 'dissolution', byAct: true })).duty).toEqual({ kind: 'free' })
    expect(applied(corporateActRegistration({ asOf: '2026-12-15', act: 'dissolution-with-transfer', byAct: true })).duty).toEqual({ kind: 'not-covered' })
    expect(applied(corporateActRegistration({ asOf: '2026-12-15', act: 'merger', byAct: true, allParticipantsAtIS: true })).duty).toEqual({ kind: 'free' })
    expect(applied(corporateActRegistration({ asOf: '2026-12-15', act: 'capital-reduction', byAct: true })).duty).toEqual({ kind: 'free' })
  })
})

describe('businessPurchaseDuty (CGI art. 719, 722 bis, 1595, 1584, 1595 bis, 638)', () => {
  it('has no rule before 2022 (CGI 1584)', () => {
    expect(businessPurchaseDuty({ asOf: '2021-12-31', taxableValueCents: 250_000_00, communeOver5000: true, byAct: true }).applicable).toBe(false)
  })
  it('gives 7 810 € on 250 000 € (BOI-ENR-DMTOM-10-20-20), a 2672 without act', () => {
    const r = applied(businessPurchaseDuty({ asOf: '2026-11-30', taxableValueCents: 250_000_00, communeOver5000: true, byAct: false }))
    expect(r).toMatchObject({ stateDutyCents: 3_538_00, departmentalTaxCents: 2_506_00, communalTaxCents: 1_766_00, totalCents: 7_810_00, amountDueCents: 7_810_00, borneBy: 'new-owner' })
    expect(r.filing).toEqual({ required: true, deadline: '2026-12-31', by: 'declaration', form: '2672' })
  })
  it('applies 1595 bis in a small commune, the 722 bis zone and the 25 € minimum', () => {
    expect(applied(businessPurchaseDuty({ asOf: '2026-12-15', taxableValueCents: 250_000_00, communeOver5000: false, byAct: true })).communalTaxCents).toBe(1_766_00)
    const z = applied(businessPurchaseDuty({ asOf: '2026-12-15', taxableValueCents: 250_000_00, communeOver5000: true, byAct: true, zone: 'frr', fiveYearUndertaking: true, deMinimisRespected: true }))
    expect(z).toMatchObject({ reducedRate: true, stateDutyCents: 1_858_00 })
    expect(applied(businessPurchaseDuty({ asOf: '2026-12-15', taxableValueCents: 250_000_00, communeOver5000: true, byAct: true, zone: 'zfu', fiveYearUndertaking: true, deMinimisRespected: true })).reducedRate).toBe(false)
    expect(applied(businessPurchaseDuty({ asOf: '2026-12-15', taxableValueCents: 20_000_00, communeOver5000: true, byAct: true })).amountDueCents).toBe(25_00)
  })
  it('handles amounts above 2^31 cents', () => {
    const r = applied(businessPurchaseDuty({ asOf: '2026-12-15', taxableValueCents: 30_000_000_00, communeOver5000: true, byAct: true }))
    expect(r.stateDutyCents).toBe(777_038_00)
    expect(30_000_000_00).toBeGreaterThan(TWO_POW_31)
    expect(r).toMatchObject({ departmentalTaxCents: 419_006_00, communalTaxCents: 299_266_00, totalCents: 1_495_310_00, amountDueCents: 1_495_310_00 })
  })
})

describe('registrationDutyPayer (CGI art. 1705)', () => {
  it('makes the parties pay for a private act, the notary for a notarial one', () => {
    expect(applied(registrationDutyPayer({ asOf: '2026-12-15', form: 'private' })).payer).toBe('parties')
    expect(applied(registrationDutyPayer({ asOf: '2026-12-15', form: 'notarial' })).payer).toBe('notary')
    expect(registrationDutyPayer({ asOf: '2003-12-30', form: 'private' }).applicable).toBe(false)
  })
})

describe('vatCessation (CGI art. 286, 287, 4)', () => {
  it('has no rule before 2011', () => {
    expect(vatCessation({ asOf: '2010-12-31', simplifiedRegime: false })).toEqual({ applicable: false, asOf: '2010-12-31' })
  })
  it('gives thirty days, sixty at the simplified regime, and the declaration of cessation', () => {
    const n = applied(vatCessation({ asOf: '2026-12-15', simplifiedRegime: false }))
    expect(n).toMatchObject({ version: 'Cgi287_2026', returnDays: 30, returnDeadline: '2027-01-14', cessationDeclarationRequired: true })
    expect(n.sources[0].url).toContain('LEGIARTI000048826856')
    expect(applied(vatCessation({ asOf: '2026-12-15', simplifiedRegime: true })).returnDeadline).toBe('2027-02-13')
    expect(applied(vatCessation({ asOf: '2027-01-01', simplifiedRegime: false })).version).toBe('Cgi287_2027')
    expect(applied(vatCessation({ asOf: '2021-12-31', simplifiedRegime: false })).cessationDeclarationRequired).toBe(false)
  })
})

describe('vatBusinessTransfer (CGI art. 257 bis, CIBS L211-107 and L211-108)', () => {
  it('has no rule before 2023', () => {
    expect(vatBusinessTransfer({ asOf: '2022-12-31', continuesActivity: true, sufficientForAutonomousActivity: true, betweenTaxablePersons: true }).applicable).toBe(false)
  })
  it('needs persons liable to VAT until 2026, not from 2027', () => {
    const a = applied(vatBusinessTransfer({ asOf: '2026-12-31', continuesActivity: true, sufficientForAutonomousActivity: true, betweenTaxablePersons: false }))
    expect(a).toMatchObject({ version: 'Cgi257bis2023_01_01', noSupply: false })
    const b = applied(vatBusinessTransfer({ asOf: '2027-01-01', continuesActivity: true, sufficientForAutonomousActivity: true, betweenTaxablePersons: false }))
    expect(b).toMatchObject({ version: 'Cibsl211108_2027_01_01', noSupply: true, beneficiaryContinues: true })
    expect(applied(vatBusinessTransfer({ asOf: '2026-06-30', continuesActivity: true, sufficientForAutonomousActivity: false, betweenTaxablePersons: true })).noSupply).toBe(false)
  })
})
