import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { vigilanceCertificateCurrent, vigilanceDocuments, vigilanceNextHandover, vigilanceThreshold } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

describe('vigilanceThreshold (C. trav. L8222-1, R8222-1)', () => {
  it('is due from 5 000 € HT for one contract since 2015-05-01', () => {
    const r = applied(vigilanceThreshold({ asOf: '2026-12-14', contractAmountCents: 500_000 }))
    expect(r.thresholdCents).toBe(500_000)
    expect(r.excludingTax).toBe(true)
    expect(r.checksRequired).toBe(true)
    expect(r.formalitiesCount).toBe(2)
    expect(r.sources.map((s) => s.url)).toContain('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000030422273')
    expect(applied(vigilanceThreshold({ asOf: '2026-12-14', contractAmountCents: 499_999 })).checksRequired).toBe(false)
  })

  it('takes 3 000 € before 2015-05-01, and nothing before L8222-1 of 2011', () => {
    const r = applied(vigilanceThreshold({ asOf: '2015-04-30', contractAmountCents: 300_000 }))
    expect(r.thresholdCents).toBe(300_000)
    expect(r.excludingTax).toBe(false)
    expect(r.checksRequired).toBe(true)
    expect(vigilanceThreshold({ asOf: '2011-06-17', contractAmountCents: 1_000_000 }).applicable).toBe(false)
  })

  it('asks one formality of a private individual, and handles amounts above 2^31 cents', () => {
    expect(applied(vigilanceThreshold({ asOf: '2026-12-14', contractAmountCents: 1_200_000, privateIndividual: true })).formalitiesCount).toBe(1)
    expect(applied(vigilanceThreshold({ asOf: '2026-12-14', contractAmountCents: 3_000_000_000 })).checksRequired).toBe(true)
  })
})

describe('vigilanceDocuments (C. trav. D8222-5)', () => {
  it('lists the attestation and the registration proofs of the 2023 version', () => {
    const r = applied(vigilanceDocuments({ asOf: '2023-01-01', registrationRequired: true }))
    expect(r.socialSecurityCertificate).toBe(true)
    expect(r.registrationProof).toBe(true)
    expect(r.accepted).toEqual({ rcsExtract: true, tradesRegisterExtract: true, quoteOrLetter: true, cfeReceipt: false, registryAcknowledgement: true })
    expect(r.renewalMonths).toBe(6)
    expect(r.certificateMaxAgeMonths).toBe(6)
    expect(r.version).toBe('Travaild82225_2023_01_01')
  })

  it('accepts the CFE receipt in 2022, asks no proof without compulsory registration, none before 2012', () => {
    expect(applied(vigilanceDocuments({ asOf: '2022-12-31', registrationRequired: true })).accepted.cfeReceipt).toBe(true)
    const r = applied(vigilanceDocuments({ asOf: '2026-12-14', registrationRequired: false }))
    expect(r.registrationProof).toBe(false)
    expect(r.socialSecurityCertificate).toBe(true)
    expect(vigilanceDocuments({ asOf: '2011-12-31', registrationRequired: true }).applicable).toBe(false)
    expect(vigilanceDocuments({ asOf: '2026-12-14', registrationRequired: true, privateIndividual: true }).applicable).toBe(false)
  })
})

describe('vigilanceNextHandover and vigilanceCertificateCurrent (C. trav. D8222-5)', () => {
  it('gives the next handover six months later, end of February from 31 August', () => {
    expect(applied(vigilanceNextHandover({ asOf: '2026-01-15' })).nextHandover).toBe('2026-07-15')
    expect(applied(vigilanceNextHandover({ asOf: '2026-08-31' })).nextHandover).toBe('2027-02-28')
    expect(vigilanceNextHandover({ asOf: '2011-12-31' }).applicable).toBe(false)
  })

  it('holds an attestation current while it is less than six months old', () => {
    expect(applied(vigilanceCertificateCurrent({ asOf: '2026-07-14', certificateDate: '2026-01-15' })).current).toBe(true)
    const r = applied(vigilanceCertificateCurrent({ asOf: '2026-07-15', certificateDate: '2026-01-15' }))
    expect(r.current).toBe(false)
    expect(r.expiresOn).toBe('2026-07-15')
  })
})
