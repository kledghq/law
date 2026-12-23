import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  accountsApprovalDeadline,
  civilCompanyDecision,
  civilCompanyWrittenConsultation,
  filingWorthApproval,
  saExtraordinaryMeetingVote,
  saOrdinaryMeetingVote,
  sarlAssociatesRequest,
  sarlOrdinaryVote,
  sarlRemoteParticipantsCounted,
  sarlStatutesAmendment,
  sarlWrittenConsultationAllowed,
  writtenConsultationEarliestDeadline,
  writtenConsultationLatestReceipt,
  sasDecisionFormAllowed,
  approvalRecords,
} from '../../src/api/societes/decisions.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('accountsApprovalDeadline', () => {
  const forms = ['SNC', 'SARL', 'EURL', 'SA', 'SASU'] as const

  it('gives six months after the closing, month end to month end', () => {
    for (const form of forms) {
      const deadline = (closing: string) => applied(accountsApprovalDeadline({ form, closing })).deadline
      expect(deadline('2025-12-31')).toBe('2026-06-30')
      expect(deadline('2025-06-30')).toBe('2025-12-31')
      expect(deadline('2025-08-31')).toBe('2026-02-28')
      expect(deadline('2023-08-31')).toBe('2024-02-29')
      expect(deadline('2024-02-29')).toBe('2024-08-31')
      expect(deadline('2025-03-15')).toBe('2025-09-15')
      expect(deadline('2025-08-30')).toBe('2026-02-28')
    }
  })

  it('gives the six months as a value, none for an SAS with several associés', () => {
    for (const form of forms) expect(applied(accountsApprovalDeadline({ form, closing: '2026-12-13' })).monthsAfterClosing).toBe(6)
    expect(applied(accountsApprovalDeadline({ form: 'SARL', closing: '2012-03-24' })).monthsAfterClosing).toBe(6)
    expect(accountsApprovalDeadline({ form: 'SARL', closing: '2012-03-23' }).applicable).toBe(false)
    expect(applied(accountsApprovalDeadline({ form: 'SAS', closing: '2026-12-13' })).monthsAfterClosing).toBeNull()
  })

  it('sets no legal deadline for an SAS with several associés', () => {
    const r = applied(accountsApprovalDeadline({ form: 'SAS', closing: '2025-12-31' }))
    expect(r.deadline).toBeNull()
    expect(r.sources[0].url).toContain('LEGIARTI000051322706')
  })

  it('cites the version in force on the closing day', () => {
    const id = (form: (typeof forms)[number] | 'SAS', closing: string) => applied(accountsApprovalDeadline({ form, closing })).sources[0].url.slice(-20)
    expect(id('SNC', '2020-12-31')).toBe('LEGIARTI000035255464')
    expect(id('SNC', '2021-01-01')).toBe('LEGIARTI000042339445')
    expect(id('SNC', '2025-01-01')).toBe('LEGIARTI000048535087')
    expect(id('SARL', '2024-12-31')).toBe('LEGIARTI000035181800')
    expect(id('SARL', '2025-12-31')).toBe('LEGIARTI000048535091')
    expect(id('EURL', '2025-12-31')).toBe('LEGIARTI000019291719')
    expect(id('SA', '2019-08-31')).toBe('LEGIARTI000035181737')
    expect(id('SA', '2019-09-30')).toBe('LEGIARTI000038610470')
    expect(id('SA', '2019-12-31')).toBe('LEGIARTI000039427445')
    expect(id('SA', '2021-12-31')).toBe('LEGIARTI000042339790')
    expect(id('SA', '2025-12-31')).toBe('LEGIARTI000048535138')
    expect(id('SASU', '2025-09-30')).toBe('LEGIARTI000019291762')
    expect(id('SASU', '2025-10-01')).toBe('LEGIARTI000051322706')
    expect(id('SNC', '2014-12-31')).toBe('LEGIARTI000006222502')
    expect(id('SNC', '2017-07-14')).toBe('LEGIARTI000035181810')
    expect(id('SARL', '2014-08-02')).toBe('LEGIARTI000025576512')
    expect(id('SARL', '2014-08-03')).toBe('LEGIARTI000029329309')
    expect(id('SA', '2014-12-31')).toBe('LEGIARTI000025576520')
    expect(id('SA', '2016-12-31')).toBe('LEGIARTI000033614139')
  })

  it('holds every version since 2014 and the court extension of the SARL from 2014-08-03', () => {
    for (const form of forms) expect(applied(accountsApprovalDeadline({ form, closing: '2014-01-01' })).deadline).toBe('2014-07-01')
    expect(applied(accountsApprovalDeadline({ form: 'SARL', closing: '2013-12-31' })).extendableByCourt).toBe(false)
    expect(applied(accountsApprovalDeadline({ form: 'SARL', closing: '2014-12-31' })).extendableByCourt).toBe(true)
    expect(applied(accountsApprovalDeadline({ form: 'SA', closing: '2014-12-31' })).extendableByCourt).toBe(true)
    expect(accountsApprovalDeadline({ form: 'SARL', closing: '2012-03-23' })).toEqual({ applicable: false, asOf: '2012-03-23' })
  })

  it('says which deadlines a court may extend', () => {
    expect(applied(accountsApprovalDeadline({ form: 'SARL', closing: '2025-12-31' })).extendableByCourt).toBe(true)
    expect(applied(accountsApprovalDeadline({ form: 'SA', closing: '2025-12-31' })).extendableByCourt).toBe(true)
    expect(applied(accountsApprovalDeadline({ form: 'SNC', closing: '2025-12-31' })).extendableByCourt).toBe(false)
  })

  it('has no rule before the first version held', () => {
    expect(accountsApprovalDeadline({ form: 'SNC', closing: '2004-12-21' }).applicable).toBe(false)
    expect(accountsApprovalDeadline({ form: 'SARL', closing: '2012-03-23' }).applicable).toBe(false)
    expect(accountsApprovalDeadline({ form: 'SA', closing: '2012-03-23' }).applicable).toBe(false)
  })

  it('refuses a day that does not exist', () => {
    expect(() => accountsApprovalDeadline({ form: 'SARL', closing: '2025-02-30' })).toThrow(RangeError)
  })
})

describe('filingWorthApproval', () => {
  it('EURL: the associé unique is the only gérant and files within six months', () => {
    const base = { form: 'EURL' as const, closing: '2025-12-31', soleAssociateIsOnlyManager: true }
    expect(applied(filingWorthApproval({ ...base, filedOn: '2026-06-30' }))).toMatchObject({ worthApproval: true, deadline: '2026-06-30' })
    expect(applied(filingWorthApproval({ ...base, filedOn: '2026-07-01' })).worthApproval).toBe(false)
    expect(applied(filingWorthApproval({ ...base, soleAssociateIsOnlyManager: false, filedOn: '2026-03-01' })).worthApproval).toBe(false)
  })

  it('SASU: the associé unique is a natural person and the président', () => {
    const base = { form: 'SASU' as const, closing: '2025-12-31', filedOn: '2026-05-15' }
    expect(applied(filingWorthApproval({ ...base, soleAssociateIsNaturalPerson: true, soleAssociateIsPresident: true })).worthApproval).toBe(true)
    expect(applied(filingWorthApproval({ ...base, soleAssociateIsNaturalPerson: false, soleAssociateIsPresident: true })).worthApproval).toBe(false)
    expect(applied(filingWorthApproval({ ...base, soleAssociateIsNaturalPerson: true, soleAssociateIsPresident: false })).worthApproval).toBe(false)
    expect(applied(filingWorthApproval({ ...base, filedOn: '2026-07-01', soleAssociateIsNaturalPerson: true, soleAssociateIsPresident: true })).worthApproval).toBe(false)
  })
})

describe('SARL meetings (L223-27)', () => {
  it('allows a written consultation on the accounts only from 14 September 2024', () => {
    const on = (asOf: string, accountsApproval = true, statutesAllowIt = true) => applied(sarlWrittenConsultationAllowed({ asOf, statutesAllowIt, accountsApproval })).allowed
    expect(on('2024-09-13')).toBe(false)
    expect(on('2024-09-14')).toBe(true)
    expect(on('2024-09-13', false)).toBe(true)
    expect(on('2026-06-30', true, false)).toBe(false)
    expect(applied(sarlWrittenConsultationAllowed({ asOf: '2026-06-30', statutesAllowIt: true, accountsApproval: true })).sources[0].url).toContain('LEGIARTI000049720548')
  })

  it('does not count remote participants when the assembly decides on the accounts', () => {
    expect(applied(sarlRemoteParticipantsCounted({ asOf: '2026-06-30', statutesProvideIt: true, decidesOnAccounts: true })).counted).toBe(false)
    expect(applied(sarlRemoteParticipantsCounted({ asOf: '2026-06-30', statutesProvideIt: true, decidesOnAccounts: false })).counted).toBe(true)
    expect(applied(sarlRemoteParticipantsCounted({ asOf: '2026-06-30', statutesProvideIt: false, decidesOnAccounts: false })).counted).toBe(false)
  })

  it('lets half of the parts, or a tenth held by a tenth of the associés, ask for an assembly', () => {
    const ask = (requestingParts: number, requestingAssociates: number, totalAssociates: number) =>
      applied(sarlAssociatesRequest({ asOf: '2026-06-30', requestingParts, totalParts: 1000, requestingAssociates, totalAssociates }))
    expect(ask(500, 1, 20)).toMatchObject({ mayRequestMeeting: true, mayAddAgendaItems: true })
    expect(ask(499, 1, 20)).toMatchObject({ mayRequestMeeting: false, mayAddAgendaItems: true })
    expect(ask(100, 2, 20).mayRequestMeeting).toBe(true)
    expect(ask(99, 2, 20).mayRequestMeeting).toBe(false)
    expect(ask(50, 1, 20).mayAddAgendaItems).toBe(true)
    expect(ask(49, 1, 20).mayAddAgendaItems).toBe(false)
  })
})

describe('sarlOrdinaryVote', () => {
  it('needs more than half of the parts', () => {
    expect(applied(sarlOrdinaryVote({ asOf: '2026-06-30', totalParts: 1000, votesFor: 500, votesAgainst: 0 })).adopted).toBe(false)
    expect(applied(sarlOrdinaryVote({ asOf: '2026-06-30', totalParts: 1000, votesFor: 501, votesAgainst: 499 })).adopted).toBe(true)
  })

  it('takes the majority of the votes cast on a second consultation, unless the statuts say otherwise', () => {
    const second = { asOf: '2026-06-30', totalParts: 1000, votesFor: 300, votesAgainst: 200, secondConsultation: true }
    expect(applied(sarlOrdinaryVote(second)).adopted).toBe(true)
    expect(applied(sarlOrdinaryVote({ ...second, votesAgainst: 300 })).adopted).toBe(false)
    expect(applied(sarlOrdinaryVote({ ...second, statutesExcludeSecondConsultation: true })).adopted).toBe(false)
  })

  it('cites the version of the day and handles counts above 2^31', () => {
    expect(applied(sarlOrdinaryVote({ asOf: '2019-07-20', totalParts: 10, votesFor: 6, votesAgainst: 4 })).sources[0].url).toContain('LEGIARTI000006223239')
    const r = applied(sarlOrdinaryVote({ asOf: '2026-06-30', totalParts: 5_000_000_000, votesFor: 2_500_000_001, votesAgainst: 2_499_999_999 }))
    expect(r.adopted).toBe(true)
    expect(r.sources[0].url).toContain('LEGIARTI000038799356')
  })

  it('refuses a count that is not a whole number', () => {
    expect(() => sarlOrdinaryVote({ asOf: '2026-06-30', totalParts: 10.5, votesFor: 6, votesAgainst: 4 })).toThrow(RangeError)
    expect(() => sarlOrdinaryVote({ asOf: '2026-06-30', totalParts: 10, votesFor: -1, votesAgainst: 4 })).toThrow(RangeError)
  })
})

describe('sarlStatutesAmendment', () => {
  const base = { asOf: '2026-06-30', decision: 'other' as const, totalParts: 1000 }

  it('2005 rule: quorum of a quarter then a fifth, two thirds of the parts present', () => {
    const recent = { ...base, formedOn: '2010-01-01' }
    expect(applied(sarlStatutesAmendment({ ...recent, presentParts: 300, votesFor: 200 }))).toMatchObject({ rule2005: true, quorumMet: true, adopted: true })
    expect(applied(sarlStatutesAmendment({ ...recent, presentParts: 300, votesFor: 199 })).adopted).toBe(false)
    expect(applied(sarlStatutesAmendment({ ...recent, presentParts: 249, votesFor: 249 }))).toMatchObject({ quorumMet: false, adopted: false })
    expect(applied(sarlStatutesAmendment({ ...recent, presentParts: 200, votesFor: 134, secondCall: true }))).toMatchObject({ quorumMet: true, adopted: true })
    expect(applied(sarlStatutesAmendment({ ...recent, presentParts: 199, votesFor: 199, secondCall: true })).quorumMet).toBe(false)
  })

  it('a SARL formed on or before 3 August 2005 needs three quarters of all the parts, unless it opted', () => {
    const old = { ...base, formedOn: '2005-08-03', presentParts: 800 }
    expect(applied(sarlStatutesAmendment({ ...old, votesFor: 750 }))).toMatchObject({ rule2005: false, quorumMet: true, adopted: true })
    expect(applied(sarlStatutesAmendment({ ...old, votesFor: 749 })).adopted).toBe(false)
    expect(applied(sarlStatutesAmendment({ ...old, votesFor: 749, optedFor2005Rule: true }))).toMatchObject({ rule2005: true, adopted: true })
    expect(applied(sarlStatutesAmendment({ ...old, formedOn: '2005-08-04', votesFor: 749 })).rule2005).toBe(true)
  })

  it('has its own majorities for the nationality, the registered office and the incorporation of reserves', () => {
    const one = { ...base, formedOn: '2010-01-01', presentParts: 1000 }
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'nationality', votesFor: 999 })).adopted).toBe(false)
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'nationality', votesFor: 1000 })).adopted).toBe(true)
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'registeredOffice', votesFor: 500 })).adopted).toBe(false)
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'registeredOffice', votesFor: 501 })).adopted).toBe(true)
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'reservesIncorporation', votesFor: 500 })).adopted).toBe(true)
    expect(applied(sarlStatutesAmendment({ ...one, decision: 'reservesIncorporation', votesFor: 499 })).adopted).toBe(false)
  })

  it('cites the version of the day', () => {
    expect(applied(sarlStatutesAmendment({ ...base, asOf: '2019-07-20', formedOn: '2010-01-01', presentParts: 300, votesFor: 200 })).sources[0].url).toContain('LEGIARTI000029946665')
    expect(applied(sarlStatutesAmendment({ ...base, formedOn: '2010-01-01', presentParts: 300, votesFor: 200 })).sources[0].url).toContain('LEGIARTI000038799345')
  })
})

describe('saOrdinaryMeetingVote', () => {
  const base = { votingShares: 10_000, presentShares: 2_000, votesFor: 900, votesAgainst: 800 }

  it('needs a fifth of the voting shares on first call, nothing on second call', () => {
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2026-06-30' }))).toMatchObject({ quorumMet: true, adopted: true })
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2026-06-30', presentShares: 1_999 }))).toMatchObject({ quorumMet: false, adopted: false })
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2026-06-30', presentShares: 10, votesFor: 6, votesAgainst: 4, secondCall: true }))).toMatchObject({ quorumMet: true, adopted: true })
  })

  it('counts abstentions against until 20 July 2019, not after', () => {
    const before = applied(saOrdinaryMeetingVote({ ...base, asOf: '2019-07-20' }))
    expect(before.adopted).toBe(false)
    expect(before.sources[0].url).toContain('LEGIARTI000020148456')
    const after = applied(saOrdinaryMeetingVote({ ...base, asOf: '2019-07-21' }))
    expect(after.adopted).toBe(true)
    expect(after.sources[0].url).toContain('LEGIARTI000038799445')
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2021-01-01' })).sources[0].url).toContain('LEGIARTI000042339455')
  })

  it('rejects a tie and handles counts above 2^31', () => {
    expect(applied(saOrdinaryMeetingVote({ asOf: '2026-06-30', votingShares: 10_000, presentShares: 5_000, votesFor: 2_500, votesAgainst: 2_500 })).adopted).toBe(false)
    expect(applied(saOrdinaryMeetingVote({ asOf: '2026-06-30', votingShares: 10_000_000_000, presentShares: 1_999_999_999, votesFor: 1_999_999_999, votesAgainst: 0 })).quorumMet).toBe(false)
    expect(applied(saOrdinaryMeetingVote({ asOf: '2026-06-30', votingShares: 10_000_000_000, presentShares: 2_000_000_000, votesFor: 1_999_999_999, votesAgainst: 1 })).adopted).toBe(true)
  })
})

describe('written consultation of a SARL (R223-22)', () => {
  it('gives fifteen days from the receipt of the draft resolutions', () => {
    const r = applied(writtenConsultationEarliestDeadline('2026-06-01'))
    expect(r.earliestDeadline).toBe('2026-06-16')
    expect(r.sources[0].url).toContain('LEGIARTI000006260426')
    expect(applied(writtenConsultationEarliestDeadline('2024-02-20')).earliestDeadline).toBe('2024-03-06')
  })

  it('gives the last day of receipt from the answer deadline', () => {
    expect(applied(writtenConsultationLatestReceipt('2026-06-30')).latestReceipt).toBe('2026-06-15')
    expect(applied(writtenConsultationLatestReceipt('2026-01-10')).latestReceipt).toBe('2025-12-26')
  })
})

describe('sociétés civiles', () => {
  it('needs the unanimity of the associés when the statuts are silent', () => {
    const r = applied(civilCompanyDecision({ asOf: '2026-06-30', statutesSetRule: false, totalAssociates: 3, associatesFor: 3 }))
    expect(r).toMatchObject({ unanimityRequired: true, adopted: true })
    expect(r.sources[0].url).toContain('LEGIARTI000006444292')
    expect(applied(civilCompanyDecision({ asOf: '2026-06-30', statutesSetRule: false, totalAssociates: 3, associatesFor: 2 })).adopted).toBe(false)
  })

  it('leaves the outcome to the statuts when they set a rule', () => {
    expect(applied(civilCompanyDecision({ asOf: '2026-06-30', statutesSetRule: true, totalAssociates: 3, associatesFor: 2 }))).toMatchObject({ unanimityRequired: false, adopted: null })
  })

  it('allows a written consultation only when the statuts provide it', () => {
    expect(applied(civilCompanyWrittenConsultation({ asOf: '2026-06-30', statutesProvideIt: false }))).toMatchObject({ allowed: false, electronicInTheText: false })
    const before = applied(civilCompanyWrittenConsultation({ asOf: '2024-09-13', statutesProvideIt: true }))
    expect(before).toMatchObject({ allowed: true, electronicInTheText: false })
    expect(before.sources[0].url).toContain('LEGIARTI000006444293')
    const after = applied(civilCompanyWrittenConsultation({ asOf: '2024-09-14', statutesProvideIt: true }))
    expect(after).toMatchObject({ allowed: true, electronicInTheText: true })
    expect(after.sources[0].url).toContain('LEGIARTI000049720558')
  })
})

describe('saOrdinaryMeetingVote with a quorum of the statuts (C. com. L225-98)', () => {
  const base = { votingShares: 10_000, presentShares: 2_500, votesFor: 2_500, votesAgainst: 0 }

  it('gives the legal quorum, a fifth, or none on second call', () => {
    const r = applied(saOrdinaryMeetingVote({ ...base, asOf: '2026-06-30' }))
    expect(r).toMatchObject({ legalQuorumPercent: 20, requiredQuorumPercent: 20, statutoryQuorumAllowed: true, quorumMet: true })
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2026-06-30', secondCall: true, statutoryQuorumPercent: 30 })).requiredQuorumPercent).toBe(0)
  })

  it('lets the statuts of a listed company raise it from 2021 only', () => {
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2020-12-31', statutoryQuorumPercent: 30, listed: true }))).toMatchObject({ statutoryQuorumAllowed: false, requiredQuorumPercent: 20, quorumMet: true })
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2021-01-01', statutoryQuorumPercent: 30, listed: true }))).toMatchObject({ statutoryQuorumAllowed: true, requiredQuorumPercent: 30, quorumMet: false })
    expect(applied(saOrdinaryMeetingVote({ ...base, asOf: '2014-06-30', statutoryQuorumPercent: 33.33 }))).toMatchObject({ requiredQuorumPercent: 33.33, quorumMet: false })
  })
})

describe('saExtraordinaryMeetingVote (C. com. L225-96)', () => {
  it('has no rule before 2009-04-01', () => {
    expect(saExtraordinaryMeetingVote({ asOf: '2009-03-31', votingShares: 1, presentShares: 1, votesFor: 1, votesAgainst: 0 })).toEqual({ applicable: false, asOf: '2009-03-31' })
  })

  it('asks a quarter on first call, a fifth on second call', () => {
    const vote = (presentShares: number, secondCall: boolean) =>
      applied(saExtraordinaryMeetingVote({ asOf: '2026-06-30', votingShares: 10_000, presentShares, votesFor: presentShares, votesAgainst: 0, secondCall }))
    expect(vote(2_500, false)).toMatchObject({ legalQuorumPercent: 25, quorumMet: true, adopted: true })
    expect(vote(2_499, false)).toMatchObject({ quorumMet: false, adopted: false })
    expect(vote(2_000, true)).toMatchObject({ legalQuorumPercent: 20, quorumMet: true })
    expect(vote(1_999, true).quorumMet).toBe(false)
  })

  it('counts two thirds of the votes present before 2019-07-21, of the votes cast from then', () => {
    const vote = (asOf: string) => applied(saExtraordinaryMeetingVote({ asOf, votingShares: 300, presentShares: 300, votesFor: 199, votesAgainst: 50 }))
    expect(vote('2019-07-20')).toMatchObject({ adopted: false, version: 'Ccoml22596_2009_04_01' })
    expect(vote('2019-07-21')).toMatchObject({ adopted: true, version: 'Ccoml22596_2019_07_21' })
    expect(applied(saExtraordinaryMeetingVote({ asOf: '2026-06-30', votingShares: 300, presentShares: 300, votesFor: 200, votesAgainst: 100 })).adopted).toBe(true)
    expect(applied(saExtraordinaryMeetingVote({ asOf: '2026-06-30', votingShares: 300, presentShares: 300, votesFor: 199, votesAgainst: 101 })).adopted).toBe(false)
  })

  it('applies a higher quorum of the statuts, in listed companies from 2021', () => {
    const vote = (asOf: string, listed: boolean) =>
      applied(saExtraordinaryMeetingVote({ asOf, votingShares: 10_000, presentShares: 3_000, votesFor: 3_000, votesAgainst: 0, statutoryQuorumPercent: 40, listed }))
    expect(vote('2020-12-31', true)).toMatchObject({ requiredQuorumPercent: 25, quorumMet: true })
    expect(vote('2021-01-01', true)).toMatchObject({ requiredQuorumPercent: 40, quorumMet: false })
    expect(vote('2014-06-30', false)).toMatchObject({ requiredQuorumPercent: 40, quorumMet: false })
    expect(vote('2021-01-01', true).sources[0].url).toContain('LEGIARTI000042339458')
  })

  it('counts above 2^31 shares', () => {
    const r = applied(saExtraordinaryMeetingVote({ asOf: '2026-06-30', votingShares: 10_000_000_000, presentShares: 2_500_000_000, votesFor: 1_666_666_667, votesAgainst: 833_333_333 }))
    expect(r).toMatchObject({ quorumMet: true, adopted: true })
  })
})

describe('sasDecisionFormAllowed (C. com. L227-9, al. 1 and 3)', () => {
  it('allows a form of decision only when the statuts provide it', () => {
    expect(applied(sasDecisionFormAllowed({ asOf: '2009-01-01', soleAssociate: false, statutesProvideForm: true })).allowed).toBe(true)
    expect(applied(sasDecisionFormAllowed({ asOf: '2026-12-13', soleAssociate: false, statutesProvideForm: false }))).toMatchObject({ allowed: false, soleAssociateRegister: false, version: 'Ccoml2279_2025_10_01' })
  })
  it('lets the associé unique decide alone, recorded in a register', () => {
    expect(applied(sasDecisionFormAllowed({ asOf: '2026-12-13', soleAssociate: true, statutesProvideForm: false }))).toMatchObject({ allowed: true, soleAssociateRegister: true })
  })
  it('has no rule before 2009', () => {
    expect(sasDecisionFormAllowed({ asOf: '2008-12-31', soleAssociate: false, statutesProvideForm: true }).applicable).toBe(false)
  })
})

describe('approvalRecords (C. com. R221-3, R223-24, R223-26, R225-95, R225-106)', () => {
  it('records a SARL decision in the special register, answers annexed after a written consultation', () => {
    expect(applied(approvalRecords({ asOf: '2020-01-01', form: 'SARL' }))).toMatchObject({ register: 'minutes', numberedAndInitialled: true, looseLeavesAllowed: true, electronicAllowed: true, signedBy: 'managers', writtenAnswersAnnexed: false })
    expect(applied(approvalRecords({ asOf: '2026-12-13', form: 'SARL', writtenConsultation: true })).writtenAnswersAnnexed).toBe(true)
    expect(approvalRecords({ asOf: '2019-12-31', form: 'SARL' }).applicable).toBe(false)
  })
  it('records an EURL decision in the register of the associé unique', () => {
    expect(applied(approvalRecords({ asOf: '2026-12-13', form: 'EURL' }))).toMatchObject({ register: 'soleAssociate', numberedAndInitialled: true, agreementsInRegister: true, signedBy: 'soleAssociate' })
    expect(approvalRecords({ asOf: '2019-12-31', form: 'EURL' }).applicable).toBe(false)
  })
  it('asks an SA for an attendance sheet, signed unless the assembly is held only remotely', () => {
    expect(applied(approvalRecords({ asOf: '2019-11-04', form: 'SA' }))).toMatchObject({ signedBy: 'bureau', attendanceSheet: true, attendanceSignatures: true })
    expect(applied(approvalRecords({ asOf: '2026-12-13', form: 'SA', remoteOnly: true }))).toMatchObject({ attendanceSheet: true, attendanceSignatures: false })
    expect(approvalRecords({ asOf: '2019-11-03', form: 'SA' }).applicable).toBe(false)
  })
})
