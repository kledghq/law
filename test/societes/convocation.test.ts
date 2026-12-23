import { describe, expect, it } from 'vitest'
import { civilCompanyAccountsDocuments, civilCompanyManagementReport, conveningDelay, saMeetingTellers, sarlMeetingDocuments } from '../../src/index.js'

describe('conveningDelay', () => {
  it('SARL: 15 days, 8 on the death of the sole gérant (R223-20)', () => {
    expect(conveningDelay({ form: 'sarl', meetingDate: '2026-06-30' })).toMatchObject({ minDays: 15, lastDayToConvene: '2026-06-15' })
    expect(conveningDelay({ form: 'sarl', meetingDate: '2026-06-30', deathOfSoleManager: true })).toMatchObject({ minDays: 8, lastDayToConvene: '2026-06-22' })
  })
  it('SA: 15 days, 10 on second call, 6 before 26 June 2010 (R225-69)', () => {
    expect(conveningDelay({ form: 'sa', meetingDate: '2026-06-30' })).toMatchObject({ minDays: 15 })
    expect(conveningDelay({ form: 'sa', meetingDate: '2026-06-30', secondCall: true })).toMatchObject({ minDays: 10, lastDayToConvene: '2026-06-20' })
    expect(conveningDelay({ form: 'sa', meetingDate: '2010-06-25', secondCall: true })).toMatchObject({ minDays: 6 })
    expect(conveningDelay({ form: 'sa', meetingDate: '2026-06-30', takeoverBid: true, secondCall: true })).toMatchObject({ minDays: 4 })
  })
  it('société civile: 15 days (décret 78-704, art. 40)', () => {
    expect(conveningDelay({ form: 'civile', meetingDate: '2026-03-31' })).toMatchObject({ minDays: 15, lastDayToConvene: '2026-03-16' })
  })
  it('has no rule before the codified decree', () => {
    expect(conveningDelay({ form: 'sarl', meetingDate: '2007-03-26' }).applicable).toBe(false)
  })
})

describe('meeting documents', () => {
  it('SARL documents and inventory (R223-18)', () => {
    expect(sarlMeetingDocuments({ meetingDate: '2026-06-30', sustainabilityReport: true })).toMatchObject({ lastDayToSend: '2026-06-15', inventoryAtHeadOfficeFrom: '2026-06-15', inventoryCopyAllowed: false, sendSustainabilityReport: true })
    expect(sarlMeetingDocuments({ meetingDate: '2024-06-30', sustainabilityReport: true })).toMatchObject({ sendSustainabilityReport: false })
  })
  it('société civile report (décret 78-704, art. 41)', () => {
    expect(civilCompanyAccountsDocuments({ meetingDate: '2026-03-31', managersAccount: true })).toMatchObject({ sendReport: true, lastDayToSend: '2026-03-16' })
  })
})

describe('saMeetingTellers (R225-101)', () => {
  it('takes the two accepting members with the most votes', () => {
    expect(saMeetingTellers({ asOf: '2026-06-30', members: [{ votes: 5000, accepts: false }, { votes: 1200, accepts: true }, { votes: 3000, accepts: true }, { votes: 1200, accepts: true }] })).toMatchObject({ tellers: [1, 2] })
  })
})

describe('civilCompanyManagementReport (C. civ. 1856)', () => {
  it('requires a written report at least once a year', () => {
    expect(civilCompanyManagementReport({ asOf: '2026-06-30', lastAccount: '2025-06-30' })).toMatchObject({ writtenReportRequired: true, nextAtTheLatest: '2026-06-30', due: true })
    expect(civilCompanyManagementReport({ asOf: '2026-06-29', lastAccount: '2025-06-30' })).toMatchObject({ due: false })
  })
})
