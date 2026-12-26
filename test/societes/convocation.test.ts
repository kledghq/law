import { describe, expect, it } from 'vitest'
import * as Ccom_r223_18 from '../../src/modules/Ccom_r223_18.js'
import * as Ccom_r223_20 from '../../src/modules/Ccom_r223_20.js'
import * as Ccom_r225_69 from '../../src/modules/Ccom_r225_69.js'
import * as Ccom_r225_101 from '../../src/modules/Ccom_r225_101.js'
import * as Civil_1856 from '../../src/modules/Civil_1856.js'
import * as Decret_78_704_40 from '../../src/modules/Decret_78_704_40.js'
import * as Decret_78_704_41 from '../../src/modules/Decret_78_704_41.js'
import { date, int, isoDate } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('conveningDelay', () => {
  const sarl = (day: string, deathOfSoleManager = false) => Ccom_r223_20.convocation({ ...on(day), decesDuGerantUniqueIn: deathOfSoleManager })
  const sa = (day: string, secondCall = false, takeoverBid = false) => Ccom_r225_69.convocation({ ...on(day), convocationSuivanteIn: secondCall, offrePubliqueIn: takeoverBid })

  it('SARL: 15 days, 8 on the death of the sole gérant (R223-20)', () => {
    const r = sarl('2026-06-30')
    expect(int(r.delaiJours)).toBe(15)
    expect(isoDate(r.dernierJourDEnvoi)).toBe('2026-06-15')
    const death = sarl('2026-06-30', true)
    expect(int(death.delaiJours)).toBe(8)
    expect(isoDate(death.dernierJourDEnvoi)).toBe('2026-06-22')
  })
  it('SA: 15 days, 10 on second call, 6 before 26 June 2010 (R225-69)', () => {
    expect(int(sa('2026-06-30').delaiJours)).toBe(15)
    const second = sa('2026-06-30', true)
    expect(int(second.delaiJours)).toBe(10)
    expect(isoDate(second.dernierJourDeConvocation)).toBe('2026-06-20')
    expect(int(sa('2010-06-25', true).delaiJours)).toBe(6)
    expect(int(sa('2026-06-30', true, true).delaiJours)).toBe(4)
  })
  it('société civile: 15 days (décret 78-704, art. 40)', () => {
    const r = Decret_78_704_40.convocation(on('2026-03-31'))
    expect(int(r.delaiJours)).toBe(15)
    expect(isoDate(r.dernierJourDEnvoi)).toBe('2026-03-16')
  })
  it('has no rule before the codified decree', () => {
    expect(sarl('2007-03-26').applicable).toBe(false)
  })
})

describe('meeting documents', () => {
  it('SARL documents and inventory (R223-18)', () => {
    const r = Ccom_r223_18.documents({ ...on('2026-06-30'), rapportDurabiliteIn: true })
    expect(isoDate(r.dernierJourDEnvoi)).toBe('2026-06-15')
    expect(isoDate(r.inventaireAuSiegeDes)).toBe('2026-06-15')
    expect(r.copieDeLInventaire).toBe(false)
    expect(r.rapportDurabiliteAEnvoyer).toBe(true)
    expect(Ccom_r223_18.documents({ ...on('2024-06-30'), rapportDurabiliteIn: true }).rapportDurabiliteAEnvoyer).toBe(false)
  })
  it('société civile report (décret 78-704, art. 41)', () => {
    const r = Decret_78_704_41.documents({ ...on('2026-03-31'), redditionDeCompteIn: true })
    expect(r.rapportDEnsembleAEnvoyer).toBe(true)
    expect(isoDate(r.dernierJourDEnvoi)).toBe('2026-03-16')
  })
})

describe('saMeetingTellers (R225-101)', () => {
  it('takes the two accepting members with the most votes', () => {
    const members = [{ votes: 5000, accepts: false }, { votes: 1200, accepts: true }, { votes: 3000, accepts: true }, { votes: 1200, accepts: true }]
    const r = Ccom_r225_101.scrutateurs({ ...on('2026-06-30'), membresIn: members.map((m, i) => ({ rang: BigInt(i), voix: BigInt(m.votes), accepte: m.accepts })) })
    expect(r.scrutateurs.map(int)).toEqual([1, 2])
  })
})

describe('civilCompanyManagementReport (C. civ. 1856)', () => {
  it('requires a written report at least once a year', () => {
    const r = Civil_1856.redditionDeCompte({ ...on('2026-06-30'), derniereRedditionIn: date('2025-06-30') })
    expect(r.rapportEcritRequis).toBe(true)
    expect(isoDate(r.prochaineAuPlusTard)).toBe('2026-06-30')
    expect(r.redditionDue).toBe(true)
    expect(Civil_1856.redditionDeCompte({ ...on('2026-06-29'), derniereRedditionIn: date('2025-06-30') }).redditionDue).toBe(false)
  })
})
