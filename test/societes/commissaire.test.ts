import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import { auditorRequired, participationsDisclosure, provisionalDocumentCommunication, provisionalDocuments } from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}

const M = 100_000_000 // one million euros, in cents

describe('statutory auditor of a SAS (C. com. L227-9-1)', () => {
  it('requires one above two of the 2024 thresholds, with amounts above 2^31 cents', () => {
    const r = applied(auditorRequired({ asOf: '2026-12-31', form: 'SASU', balanceSheetTotalCents: 6 * M, turnoverCents: 25 * M, averageHeadcount: 30 }))
    expect(r.thresholds).toEqual({ balanceSheetTotalCents: 5 * M, turnoverCents: 10 * M, averageHeadcount: 50 })
    expect(r.required).toBe(true)
    expect(r.grounds).toEqual(['thresholds'])
    expect(r.mandateExercices).toBe(6)
    expect(r.threeExerciceMandatePossible).toBe(false)
    expect(r.courtAppointmentPossible).toBe(false)
    expect(r.sources.map((s) => s.label)).toContain('C. com., art. L821-44')
  })

  it('does not count a figure equal to the threshold', () => {
    const r = applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', balanceSheetTotalCents: 5 * M, turnoverCents: 10 * M, averageHeadcount: 60 }))
    expect(r.thresholdsExceeded).toBe(false)
    expect(r.required).toBe(false)
    expect(r.voluntaryAppointmentPossible).toBe(true)
    expect(r.courtAppointmentPossible).toBe(true)
    expect(r.threeExerciceMandatePossible).toBe(true)
  })

  it('keeps the Pacte thresholds for an exercice opened in 2023', () => {
    const r = applied(auditorRequired({ asOf: '2023-12-31', form: 'SAS', balanceSheetTotalCents: 4.5 * M, turnoverCents: 9 * M, averageHeadcount: 10 }))
    expect(r.thresholds.turnoverCents).toBe(8 * M)
    expect(r.required).toBe(true)
    const y2024 = applied(auditorRequired({ asOf: '2024-12-31', form: 'SAS', balanceSheetTotalCents: 4.5 * M, turnoverCents: 9 * M, averageHeadcount: 10 }))
    expect(y2024.required).toBe(false)
  })

  it('applies R227-1 and the control rule to exercices closed until 27 May 2019', () => {
    const r = applied(auditorRequired({ asOf: '2019-05-27', form: 'SAS', balanceSheetTotalCents: 1.5 * M, turnoverCents: 3 * M, averageHeadcount: 5 }))
    expect(r.thresholds).toEqual({ balanceSheetTotalCents: 1 * M, turnoverCents: 2 * M, averageHeadcount: 20 })
    expect(r.required).toBe(true)
    const pacte = applied(auditorRequired({ asOf: '2019-05-28', form: 'SAS', balanceSheetTotalCents: 1.5 * M, turnoverCents: 3 * M, averageHeadcount: 5 }))
    expect(pacte.thresholds.balanceSheetTotalCents).toBe(4 * M)
    expect(pacte.required).toBe(false)
    const controlled = applied(auditorRequired({ asOf: '2018-12-31', form: 'SASU', balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0, controlledBy: { groupHeadRequired: false } }))
    expect(controlled.grounds).toEqual(['control'])
  })

  it('requires the head of a small group and the controlled company above its thresholds', () => {
    const head = applied(auditorRequired({
      asOf: '2026-12-31', form: 'SASU', balanceSheetTotalCents: 1 * M, turnoverCents: 1 * M, averageHeadcount: 2,
      controls: { group: { balanceSheetTotalCents: 6 * M, turnoverCents: 12 * M, averageHeadcount: 60 } },
    }))
    expect(head.grounds).toEqual(['group-head'])
    expect(head.threeExerciceMandatePossible).toBe(true)
    const sub = applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', balanceSheetTotalCents: 3 * M, turnoverCents: 6 * M, averageHeadcount: 10, controlledBy: { groupHeadRequired: true } }))
    expect(sub.grounds).toEqual(['controlled-company'])
    const small = applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', balanceSheetTotalCents: 2 * M, turnoverCents: 4 * M, averageHeadcount: 10, controlledBy: { groupHeadRequired: true } }))
    expect(small.required).toBe(false)
  })

  it('gives a three-exercice mandate on the request of a third of the capital since 21 July 2019', () => {
    const r = applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0, associatesRequest: true }))
    expect(r.grounds).toEqual(['associates-request'])
    expect(r.threeExerciceMandate).toBe(true)
    expect(r.noLongerRequiredAtMandateExpiry).toBeNull()
    const before = applied(auditorRequired({ asOf: '2019-07-20', form: 'SAS', balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0, associatesRequest: true }))
    expect(before.required).toBe(false)
  })

  it('ends the obligation when two exercices stay below the thresholds', () => {
    const small = { balanceSheetTotalCents: 1 * M, turnoverCents: 2 * M, averageHeadcount: 5 }
    expect(applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', ...small, previousExercice: small })).noLongerRequiredAtMandateExpiry).toBe(true)
    const big = { balanceSheetTotalCents: 6 * M, turnoverCents: 12 * M, averageHeadcount: 5 }
    expect(applied(auditorRequired({ asOf: '2026-12-31', form: 'SAS', ...small, previousExercice: big })).noLongerRequiredAtMandateExpiry).toBe(false)
  })

  it('holds no rule for other forms nor before 2009', () => {
    expect(auditorRequired({ asOf: '2026-12-31', form: 'SARL', balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0 }).applicable).toBe(false)
    expect(auditorRequired({ asOf: '2008-12-31', form: 'SAS', balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0 }).applicable).toBe(false)
  })
})

describe('documents de gestion prévisionnelle (C. com. L232-2, R232-2 to R232-7)', () => {
  it('lists the documents and their last days for a company of 300 employees', () => {
    const r = applied(provisionalDocuments({ asOf: '2025-12-31', employees: 300, turnoverCents: 25 * M }))
    expect(r.criterionMet).toBe(true)
    expect(r.required).toBe(true)
    const due = Object.fromEntries(r.documents.map((d) => [d.kind, d.dueBy]))
    expect(due).toEqual({
      'forecast-financing-plan': '2026-04-30',
      'forecast-income-statement': '2026-04-30',
      'liquidity-statement-first-half': '2026-10-31',
      'forecast-income-statement-revision': '2026-10-31',
      'liquidity-statement-second-half': '2027-04-30',
      'financing-table': '2027-04-30',
    })
    expect(r.documents[0].communicateBy).toBe('2026-05-08')
  })

  it('counts 18 M€ of turnover and keeps a subject company until two exercices are below', () => {
    expect(applied(provisionalDocuments({ asOf: '2025-12-31', employees: 10, turnoverCents: 18 * M })).required).toBe(true)
    expect(applied(provisionalDocuments({ asOf: '2025-12-31', employees: 299, turnoverCents: 18 * M - 1 })).required).toBe(false)
    const stays = applied(provisionalDocuments({ asOf: '2025-12-31', employees: 10, turnoverCents: 1 * M, previouslySubject: true, previousExercice: { employees: 320, turnoverCents: 0 } }))
    expect(stays.required).toBe(true)
    expect(stays.criterionMet).toBe(false)
  })

  it('gives eight days to send a document', () => {
    expect(applied(provisionalDocumentCommunication({ asOf: '2026-04-30' })).lastDay).toBe('2026-05-08')
  })
})

describe('participations in the report and the annex (C. com. L233-6, L233-13, L233-15)', () => {
  it('mentions stakes, the annex table and the holders', () => {
    const r = applied(participationsDisclosure({
      asOf: '2026-12-31',
      stakes: [
        { name: 'Filiale', openingBasisPoints: 0, closingBasisPoints: 6000, seatInFrance: true, controlTaken: true },
        { name: 'Petite', openingBasisPoints: 100, closingBasisPoints: 300, seatInFrance: true },
      ],
      holders: [
        { name: 'Associé unique', openingBasisPoints: 10_000, closingBasisPoints: 10_000 },
        { name: 'Minoritaire', openingBasisPoints: 0, closingBasisPoints: 400 },
      ],
    }))
    expect(r.stakesToMention).toEqual([{ name: 'Filiale', thresholdExceeded: 'half', controlTaken: true }])
    expect(r.annexTableRequired).toBe(true)
    expect(r.holdersToMention).toEqual([{ name: 'Associé unique', thresholdExceeded: 'nineteen-twentieths', changedDuringYear: false, controlledCompanyShareMentioned: false }])
  })

  it('needs no table below a tenth and holds no table rule before 2016', () => {
    expect(applied(participationsDisclosure({ asOf: '2026-12-31', stakes: [{ name: 'X', openingBasisPoints: 900, closingBasisPoints: 900, seatInFrance: true }] })).annexTableRequired).toBe(false)
    expect(applied(participationsDisclosure({ asOf: '2015-12-31', stakes: [] })).annexTableRequired).toBeNull()
  })
})
