import { describe, expect, it } from 'vitest'
import { returnAttachments, sireneNumberForm } from '../../src/index.js'

describe('documents attached to the return (CGI ann. III, art. 38)', () => {
  it('lists the documents of the simplified regime for a company', () => {
    const r = returnAttachments({ asOf: '2025-12-31', regime: 'simplified', legalPerson: true })
    if (!r.applicable) throw new Error('applicable')
    expect(r.documents).toEqual([
      'simplifiedBalanceSheet', 'simplifiedIncomeStatement', 'fixedAssets', 'depreciation', 'capitalGains',
      'provisionsStatement', 'nonDeductibleProvisions', 'deficits', 'holdersOfTenPercent', 'subsidiariesAndHoldings',
    ])
  })

  it('adds the value-added table and the revaluation differences when they apply (normal regime)', () => {
    const r = returnAttachments({ asOf: '2026-12-31', regime: 'normal', legalPerson: true, valueAddedDeclarant: true, revaluation: true })
    if (!r.applicable) throw new Error('applicable')
    expect(r.documents).toHaveLength(15)
    expect(r.documents).toContain('valueAdded')
    expect(returnAttachments({ asOf: '2012-09-05', regime: 'normal', legalPerson: true })).toEqual({ applicable: false, asOf: '2012-09-05' })
  })
})

describe('SIREN and SIRET (Code de commerce art. R123-221)', () => {
  it('wants nine digits, then a five-digit establishment number from 2023', () => {
    expect(sireneNumberForm({ asOf: '2026-01-01', siren: '123456789', siret: '12345678900012' })).toMatchObject({ sirenConforming: true, siretConforming: true })
    expect(sireneNumberForm({ asOf: '2026-01-01', siren: '123456789', siret: '123456789012' })).toMatchObject({ siretConforming: false })
    expect(sireneNumberForm({ asOf: '2022-12-31', siren: '123456789', siret: '123456789012' })).toMatchObject({ siretConforming: true, version: 'Ccomr123221_2007_03_27' })
    expect(sireneNumberForm({ asOf: '2026-01-01', siren: '12345678A' })).toMatchObject({ sirenConforming: false, siretConforming: null })
    expect(sireneNumberForm({ asOf: '2026-01-01', siren: '123456789', siret: '98765432100012' })).toMatchObject({ siretConforming: false })
    expect(sireneNumberForm({ asOf: '2007-03-26', siren: '123456789' }).applicable).toBe(false)
  })
})
