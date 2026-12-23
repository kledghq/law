import { describe, expect, it } from 'vitest'
import {
  businessPapersMentions,
  capitalReductionOpposition,
  cashIncreaseAllowed,
  cashSharesPayUp,
  changeFilingDeadline,
  changeNoticeContents,
  seatTransferByPresident,
  seatTransferRegistration,
} from '../../src/index.js'

describe('changeFilingDeadline (C. com. R123-66, R123-105)', () => {
  it('is one month after the decision, day for day, the month end when the day is missing', () => {
    expect(changeFilingDeadline({ decidedOn: '2026-03-31' })).toMatchObject({
      applicable: true,
      registrationDueDate: '2026-04-30',
      filingDueDate: '2026-04-30',
      dueDate: '2026-04-30',
      afterLegalNotice: true,
      updatedStatutesAttached: true,
    })
    expect(changeFilingDeadline({ decidedOn: '2024-01-31', amendsStatutes: false })).toMatchObject({ dueDate: '2024-02-29', updatedStatutesAttached: false })
  })
  it('names both articles', () => {
    const r = changeFilingDeadline({ decidedOn: '2026-12-14' })
    expect(r.applicable && r.sources.map((s) => s.label)).toEqual(['C. com., art. R123-66', 'C. com., art. R123-105'])
  })
  it('has no rule before 2023 (R123-66)', () => {
    expect(changeFilingDeadline({ decidedOn: '2022-12-31' })).toEqual({ applicable: false, asOf: '2022-12-31' })
  })
})

describe('changeNoticeContents (C. com. R210-9, R210-3)', () => {
  it('lists 1° to 6°, signed by the legal representatives, in the department of the seat', () => {
    const r = changeNoticeContents({ asOf: '2026-12-14' })
    expect(r).toMatchObject({ applicable: true, required: true, seatDepartment: true, formerSeatDepartment: false, signedBy: 'legal-representatives' })
    expect(r.applicable && r.indications.map((i) => i.id)).toEqual(['name', 'legalForm', 'capital', 'seat', 'registration', 'changes'])
  })
  it('is signed by the notary of a notarial deed, and not due without a lapsed mention', () => {
    expect(changeNoticeContents({ asOf: '2026-12-14', notarialDeed: true })).toMatchObject({ signedBy: 'notary' })
    expect(changeNoticeContents({ asOf: '2026-12-14', lapsedMention: false })).toMatchObject({ required: false, indications: [] })
  })
})

describe('seat transfer (C. com. L225-36 by L227-1, R123-72)', () => {
  it('L225-36 does not reach an SAS', () => {
    expect(seatTransferByPresident({ asOf: '2026-12-14' })).toMatchObject({ applicable: true, boardRuleApplies: false, ratificationRequiredByLaw: false })
    expect(seatTransferByPresident({ asOf: '2008-12-31' })).toEqual({ applicable: false, asOf: '2008-12-31' })
  })
  it('asks a new registration within a month in the area of another greffe', () => {
    expect(seatTransferRegistration({ transferredOn: '2026-01-31', otherGreffe: true })).toMatchObject({ newRegistration: true, registrationTransformation: false, dueDate: '2026-02-28' })
    expect(seatTransferRegistration({ transferredOn: '2026-01-15', otherGreffe: true, alreadyRegisteredThere: true })).toMatchObject({ newRegistration: false, registrationTransformation: true, dueDate: '2026-02-15' })
  })
  it('is an inscription modificative within the same greffe', () => {
    expect(seatTransferRegistration({ transferredOn: '2026-06-10', otherGreffe: false })).toMatchObject({ newRegistration: false, dueDate: '2026-07-10' })
  })
})

describe('cashSharesPayUp (C. com. L225-3, L225-144, L227-1)', () => {
  it('half at the incorporation, the rest within five years of the registration, called by the président', () => {
    expect(cashSharesPayUp({ origin: 'incorporation', form: 'SASU', subscribedOn: '2026-03-02', startsOn: '2026-03-16', nominalCents: 100_001 })).toMatchObject({
      applicable: true,
      minimumNumerator: 1,
      minimumDenominator: 2,
      premiumInFull: false,
      minimumCents: 50_001,
      deadline: '2031-03-16',
      calledBy: 'president',
    })
  })
  it('a quarter and the whole premium at an increase, above 2^31 cents', () => {
    expect(cashSharesPayUp({ origin: 'increase', form: 'SAS', subscribedOn: '2026-12-14', startsOn: '2028-02-29', nominalCents: 2_147_483_651, premiumCents: 3_000_000_000 })).toMatchObject({
      minimumDenominator: 4,
      premiumInFull: true,
      minimumCents: 3_536_870_913,
      deadline: '2033-02-28',
    })
  })
  it('names L227-1 for an SAS, not for an SA', () => {
    const sas = cashSharesPayUp({ origin: 'incorporation', form: 'SAS', subscribedOn: '2026-01-05', startsOn: '2026-01-20', nominalCents: 100_000 })
    const sa = cashSharesPayUp({ origin: 'incorporation', form: 'SA', subscribedOn: '2026-01-05', startsOn: '2026-01-20', nominalCents: 100_000 })
    expect(sas.applicable && sas.sources.some((s) => s.label.startsWith('C. com., art. L227-1'))).toBe(true)
    expect(sa).toMatchObject({ calledBy: 'board' })
    expect(sa.applicable && sa.sources.some((s) => s.label.startsWith('C. com., art. L227-1'))).toBe(false)
  })
  it('has no rule for an SAS before 2009 (L227-1)', () => {
    expect(cashSharesPayUp({ origin: 'incorporation', form: 'SAS', subscribedOn: '2008-12-31', startsOn: '2009-01-10', nominalCents: 100_000 })).toEqual({ applicable: false, asOf: '2008-12-31' })
  })
})

describe('cashIncreaseAllowed (C. com. L225-131)', () => {
  it('only once the capital is fully paid up', () => {
    expect(cashIncreaseAllowed({ asOf: '2026-12-14', unpaidCapitalCents: 0 })).toMatchObject({ applicable: true, allowed: true })
    expect(cashIncreaseAllowed({ asOf: '2026-12-14', unpaidCapitalCents: 1 })).toMatchObject({ allowed: false })
    expect(cashIncreaseAllowed({ asOf: '2026-12-14', unpaidCapitalCents: 2_147_483_648 })).toMatchObject({ allowed: false })
  })
  it('has no rule before the version held (2019-10-23)', () => {
    expect(cashIncreaseAllowed({ asOf: '2019-10-22', unpaidCapitalCents: 0 })).toEqual({ applicable: false, asOf: '2019-10-22' })
  })
})

describe('capitalReductionOpposition (C. com. L225-205, R225-152)', () => {
  it('20 days after the filing, the operations from the next day', () => {
    expect(capitalReductionOpposition({ filedOn: '2026-12-14', reason: 'repayment' })).toMatchObject({ applies: true, days: 20, lastDay: '2027-01-03', earliestRealisation: '2027-01-04' })
  })
  it('no opposition for a reduction motivated by losses', () => {
    expect(capitalReductionOpposition({ filedOn: '2026-12-14', reason: 'losses' })).toMatchObject({ applies: false, days: 0, earliestRealisation: '2026-12-14' })
  })
})

describe('businessPapersMentions (C. com. R123-237, R123-238)', () => {
  it('gives the mentions of a SASU, its capital rounded down to the euro', () => {
    expect(businessPapersMentions({ asOf: '2026-12-14', form: 'SASU', capitalCents: 100_099 })).toMatchObject({
      applicable: true,
      documents: ['siren', 'rcs', 'seat'],
      website: ['rcs', 'siren', 'seat'],
      registryWord: 'RCS',
      legalForm: { words: 'société par actions simplifiées', initials: 'SAS' },
      capitalRequired: true,
      capitalRoundingDownAllowed: true,
      capitalStatedCents: 100_000,
    })
  })
  it('keeps the cents of a SARL and adds the liquidation', () => {
    expect(businessPapersMentions({ asOf: '2026-12-14', form: 'EURL', capitalCents: 100_099, inLiquidation: true })).toMatchObject({
      documents: ['siren', 'rcs', 'seat', 'liquidation'],
      legalForm: { initials: 'SARL' },
      capitalRoundingDownAllowed: false,
      capitalStatedCents: 100_099,
    })
  })
  it('has no form for a société civile and no rule before 2022-05-15', () => {
    expect(businessPapersMentions({ asOf: '2026-12-14', form: 'other' })).toMatchObject({ legalForm: null, capitalRequired: false, capitalStatedCents: null })
    expect(businessPapersMentions({ asOf: '2022-05-14', form: 'SAS' })).toEqual({ applicable: false, asOf: '2022-05-14' })
  })
  it('rounds a capital above 2^31 cents', () => {
    expect(businessPapersMentions({ asOf: '2026-12-14', form: 'SA', capitalCents: 2_147_483_698 })).toMatchObject({ capitalStatedCents: 2_147_483_600 })
  })
})
