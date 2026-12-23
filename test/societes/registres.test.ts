import { describe, expect, it } from 'vitest'
import {
  beneficialOwnerDeclarationContents,
  beneficialOwnerFallback,
  beneficialOwnerThreshold,
  beneficialOwnerUpdateDeadline,
  sasDecisionRegisterForm,
  sasRegulatedAgreements,
  shareRegister,
} from '../../src/index.js'

describe('shareRegister (CMF L211-3, C. com. R228-8)', () => {
  it('a SASU keeps its shares in account; a chronological register is allowed, not required', () => {
    expect(shareRegister({ asOf: '2026-12-14', legalType: 'SASU' })).toMatchObject({
      applicable: true,
      required: true,
      keptByCompanyAllowed: true,
      chronologicalAllowed: true,
      durableMediumAllowed: true,
      alphabeticalFilesProveAgainstRegisters: false,
    })
    expect(shareRegister({ asOf: '2026-12-14', legalType: 'SARL' })).toMatchObject({ required: false })
  })
  it('has no rule before the version of L211-3 held', () => {
    expect(shareRegister({ asOf: '2024-12-29', legalType: 'SAS' })).toEqual({ applicable: false, asOf: '2024-12-29' })
  })
})

describe('sasRegulatedAgreements (C. com. L227-10)', () => {
  it('a mention in the register with one associé, a report with several', () => {
    expect(sasRegulatedAgreements({ asOf: '2026-12-14', associates: 1 })).toMatchObject({ mentionInRegister: true, reportToAssociates: false })
    expect(sasRegulatedAgreements({ asOf: '2026-12-14', associates: 2 })).toMatchObject({ mentionInRegister: false, reportToAssociates: true })
    expect(sasRegulatedAgreements({ asOf: '2017-05-05', associates: 1 })).toEqual({ applicable: false, asOf: '2017-05-05' })
  })
})

describe('sasDecisionRegisterForm (C. com. R227-1-1)', () => {
  it('an advanced signature and a time-stamp when the statuts set no terms', () => {
    expect(sasDecisionRegisterForm({ asOf: '2026-12-14', electronicPerStatutes: true })).toMatchObject({ advancedSignatureRequired: true, timestampRequired: true, numberedAndInitialledRequired: false })
    expect(sasDecisionRegisterForm({ asOf: '2026-12-14', electronicPerStatutes: true, statutesSetTerms: true })).toMatchObject({ advancedSignatureRequired: false })
    expect(sasDecisionRegisterForm({ asOf: '2026-12-14', electronicPerStatutes: false })).toMatchObject({ timestampRequired: false })
  })
})

describe('beneficial owners (CMF R561-1, R561-55, R561-56)', () => {
  it('more than 25 %, strictly', () => {
    expect(beneficialOwnerThreshold({ asOf: '2026-12-14', capitalShare: 0.25 })).toMatchObject({ thresholdPercent: 25, strictlyAbove: true, beneficialOwner: false })
    expect(beneficialOwnerThreshold({ asOf: '2026-12-14', capitalShare: 1 })).toMatchObject({ beneficialOwner: true })
    expect(beneficialOwnerThreshold({ asOf: '2026-12-14', votingShare: 0.3 })).toMatchObject({ beneficialOwner: true })
    expect(beneficialOwnerThreshold({ asOf: '2018-04-20' })).toEqual({ applicable: false, asOf: '2018-04-20' })
  })
  it('falls back on the président and the directeur général of an SAS', () => {
    expect(beneficialOwnerFallback({ asOf: '2026-12-14', form: 'SASU' })).toMatchObject({ titles: ['président', 'directeur général'], legalPersonLookThrough: true })
    expect(beneficialOwnerFallback({ asOf: '2026-12-14', form: 'SA' })).toMatchObject({ titles: ['directeur général'], legalPersonLookThrough: false })
    expect(beneficialOwnerFallback({ asOf: '2026-12-14', form: 'EURL' })).toMatchObject({ titles: ['gérant'] })
  })
  it('updates within thirty days', () => {
    expect(beneficialOwnerUpdateDeadline({ changedOn: '2026-12-14' })).toMatchObject({ dueDate: '2027-01-13', days: 30 })
    expect(beneficialOwnerUpdateDeadline({ changedOn: '2023-01-01' })).toMatchObject({ dueDate: '2023-01-31' })
    expect(beneficialOwnerUpdateDeadline({ changedOn: '2022-12-31' })).toEqual({ applicable: false, asOf: '2022-12-31' })
  })
  it('declares the pseudonym from 2026-04-26', () => {
    const r = beneficialOwnerDeclarationContents({ asOf: '2026-12-14' })
    expect(r.applicable && r.company.map((f) => f.id)).toEqual(['name', 'legalForm', 'seat', 'registration'])
    expect(r.applicable && r.owner.map((f) => f.id)).toEqual(['surname', 'usageName', 'pseudonym', 'firstNames', 'birth', 'nationality', 'address', 'control', 'since'])
    expect(beneficialOwnerDeclarationContents({ asOf: '2026-04-25' })).toEqual({ applicable: false, asOf: '2026-04-25' })
  })
})
