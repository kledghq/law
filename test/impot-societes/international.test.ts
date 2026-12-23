import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  controlledForeignCompany,
  overseasInvestmentDeclaration,
  transferPricingDocumentation,
  transferPricingDocumentationFine,
  transferPricingReturn,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const small = { turnoverCents: 100_000_000, grossAssetsCents: 0 }

describe('transferPricingReturn (CGI art. 223 quinquies B)', () => {
  it('has no rule before 2018', () => {
    expect(transferPricingReturn({ asOf: '2017-12-31', turnoverCents: 8_000_000_000, grossAssetsCents: 0 })).toEqual({ applicable: false, asOf: '2017-12-31' })
  })
  it('is due from 50 M€, six months after the result return', () => {
    const r = applied(transferPricingReturn({ asOf: '2024-12-31', turnoverCents: 5_000_000_000, grossAssetsCents: 0 }))
    expect(r).toMatchObject({ due: true, sizeTest: true, dueDate: '2025-11-05', filedByParent: false, transactionThresholdCents: 10_000_000, form: '2257-SD' })
    expect(r.sources[0].url).toContain('LEGIARTI000033613616')
    expect(applied(transferPricingReturn({ asOf: '2024-12-31', turnoverCents: 4_999_999_999, grossAssetsCents: 4_999_999_999 })).due).toBe(false)
    expect(applied(transferPricingReturn({ asOf: '2025-06-30', turnoverCents: 8_000_000_000, grossAssetsCents: 0 })).dueDate).toBe('2026-03-30')
  })
  it('reaches subsidiaries and tax groups of a large entity', () => {
    expect(applied(transferPricingReturn({ asOf: '2024-12-31', ...small, heldByLargeEntity: true }))).toMatchObject({ due: true, sizeTest: false })
    expect(applied(transferPricingReturn({ asOf: '2024-12-31', ...small, taxGroupMember: true, groupHasLargeEntity: true }))).toMatchObject({ due: true, filedByParent: true })
    expect(applied(transferPricingReturn({ asOf: '2024-12-31', ...small, taxGroupMember: true })).due).toBe(false)
  })
})

describe('transferPricingDocumentation (LPF L13 AA, L13 AB)', () => {
  it('has no rule before 2018', () => {
    expect(transferPricingDocumentation({ asOf: '2017-12-31', turnoverCents: 50_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: true }).applicable).toBe(false)
  })
  it('is due from 400 M€, 150 M€ for exercices opened from 2024', () => {
    const old = applied(transferPricingDocumentation({ asOf: '2023-12-31', turnoverCents: 20_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: true }))
    expect(old).toMatchObject({ due: false, thresholdCents: 40_000_000_000 })
    const r = applied(transferPricingDocumentation({ asOf: '2024-01-01', turnoverCents: 15_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: true, formalNoticeOn: '2026-03-01' }))
    expect(r).toMatchObject({ due: true, thresholdCents: 15_000_000_000, nonCooperativeStateFileDue: false, formalNoticeDeadline: '2026-03-31', version: 'Lpfl13aa2024_01_01' })
    expect(applied(transferPricingDocumentation({ asOf: '2024-01-01', turnoverCents: 50_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: false })).due).toBe(false)
  })
  it('adds the L13 AB file for a non-cooperative State', () => {
    const r = applied(transferPricingDocumentation({ asOf: '2025-01-01', ...small, heldByLargeEntity: true, foreignRelatedTransactions: true, nonCooperativeStateTransactions: true }))
    expect(r).toMatchObject({ due: true, nonCooperativeStateFileDue: true, formalNoticeDeadline: null })
    expect(r.sources.map((s) => s.label)).toEqual(['LPF, art. L13 AA', 'LPF, art. L13 AB'])
    expect(applied(transferPricingDocumentation({ asOf: '2025-01-01', ...small, foreignRelatedTransactions: true, nonCooperativeStateTransactions: true })).nonCooperativeStateFileDue).toBe(false)
  })
})

describe('transferPricingDocumentationFine (CGI art. 1735 ter)', () => {
  it('has no rule before 2018', () => {
    expect(transferPricingDocumentationFine({ asOf: '2017-12-31', transactionsCents: 100_000_000 }).applicable).toBe(false)
  })
  it('goes up to 0.5 % of the transactions or 5 % of the reassessments, at least 10 000 € then 50 000 €', () => {
    expect(applied(transferPricingDocumentationFine({ asOf: '2018-01-01', transactionsCents: 100_000_000 }))).toMatchObject({ minimumCents: 1_000_000, maximumCents: 1_000_000 })
    expect(applied(transferPricingDocumentationFine({ asOf: '2023-12-30', transactionsCents: 400_000_000 })).maximumCents).toBe(2_000_000)
    expect(applied(transferPricingDocumentationFine({ asOf: '2023-12-31', transactionsCents: 400_000_000 }))).toMatchObject({ minimumCents: 5_000_000, maximumCents: 5_000_000 })
    expect(applied(transferPricingDocumentationFine({ asOf: '2026-06-30', transactionsCents: 400_000_000, reassessmentsCents: 200_000_000 })).maximumCents).toBe(10_000_000)
    expect(applied(transferPricingDocumentationFine({ asOf: '2026-06-30', transactionsCents: 300_000_000_000, reassessmentsCents: 10_000_000_000 })).maximumCents).toBe(1_500_000_000)
  })
})

describe('controlledForeignCompany (CGI art. 209 B, ann. II art. 102 Z)', () => {
  const entity = { form: 'entity' as const, holdingPercent: 60, localTaxCents: 10_000_000, frenchTaxCents: 25_000_000, profitCents: 100_000_000, thirdStateWithholdingsCents: 1_000_000 }
  it('has no rule before 2018', () => {
    expect(controlledForeignCompany({ asOf: '2017-12-31', ...entity }).applicable).toBe(false)
  })
  it('taxes the share held of a controlled entity under a privileged regime', () => {
    const r = applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity }))
    expect(r).toMatchObject({ controlled: true, privilegedRegime: true, safeHarbour: null, taxable: true, taxableIncomeCents: 60_000_000, deemedReceivedOn: '2027-01-01', localTaxCreditCents: 6_000_000, withholdingCreditCents: 600_000, statement: 'full' })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 209 B', 'CGI, ann. II, art. 102 Z'])
  })
  it('needs more than 50 % (5 % with French linked holders) and a privileged regime', () => {
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, holdingPercent: 50 })).taxable).toBe(false)
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, holdingPercent: 6, heldByLinkedFrenchCompanies: true })).taxableIncomeCents).toBe(6_000_000)
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, localTaxCents: 15_000_100 })).privilegedRegime).toBe(false)
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, localTaxCents: 15_000_000 })).privilegedRegime).toBe(true)
    expect(applied(controlledForeignCompany({ asOf: '2019-12-31', ...entity, localTaxCents: 12_500_000 })).privilegedRegime).toBe(false)
  })
  it('is set aside in the EU without artificial arrangement or for an effective activity, with the reduced statement', () => {
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, inEu: true }))).toMatchObject({ safeHarbour: 'eu', taxable: false, statement: 'reduced' })
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, inEu: true, artificial: true })).taxable).toBe(true)
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, effectiveActivity: true }))).toMatchObject({ safeHarbour: 'purpose', taxable: false })
  })
  it('does not tax a loss; handles a branch and amounts above 2^31 cents', () => {
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, profitCents: -50_000_000 }))).toMatchObject({ taxable: true, taxableIncomeCents: 0, localTaxCreditCents: 0 })
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, form: 'branch', holdingPercent: undefined })).taxableIncomeCents).toBe(100_000_000)
    expect(applied(controlledForeignCompany({ asOf: '2026-12-31', ...entity, holdingPercent: 75, notTaxed: true, localTaxCents: 0, profitCents: 3_000_000_000 })).taxableIncomeCents).toBe(2_250_000_000)
  })
})

describe('overseasInvestmentDeclaration (CGI art. 242 sexies)', () => {
  it('has no rule before 2018', () => {
    expect(overseasInvestmentDeclaration({ asOf: '2017-12-31', scheme: '244 quater W' }).applicable).toBe(false)
  })
  it('is due with the result return for the schemes of each version', () => {
    expect(applied(overseasInvestmentDeclaration({ asOf: '2018-01-01', scheme: '244 quater W', leased: true }))).toMatchObject({ due: true, lesseeIdentity: true, dueDate: '2018-04-01', form: '2083-SD' })
    expect(applied(overseasInvestmentDeclaration({ asOf: '2018-12-30', scheme: '217 duodecies' })).due).toBe(false)
    expect(applied(overseasInvestmentDeclaration({ asOf: '2018-12-31', scheme: '217 duodecies' }))).toMatchObject({ due: true, dueDate: '2019-05-03' })
    expect(applied(overseasInvestmentDeclaration({ asOf: '2021-12-31', scheme: '244 quater Y' })).due).toBe(false)
    expect(applied(overseasInvestmentDeclaration({ asOf: '2022-01-01', scheme: '244 quater Y' })).due).toBe(true)
    expect(applied(overseasInvestmentDeclaration({ asOf: '2026-06-30', scheme: '217 undecies' })).dueDate).toBe('2026-09-30')
    expect(applied(overseasInvestmentDeclaration({ asOf: '2026-12-31', scheme: 'other' })).due).toBe(false)
  })
})
