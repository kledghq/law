import { describe, expect, it } from 'vitest'
import {
  form2057Footnotes,
  liasseLinesOfAccount,
  liasseTableLines,
  trainingReportFrameDAccounts,
  vatRefundRequestOfReturn,
  type FormHeld,
  type ForMillesime,
} from '../../src/index.js'

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe('trainingReportFrameDAccounts (BPF 2026, notice of cadre D)', () => {
  it('names 6411, 604 and 6226', () => {
    expect(held(trainingReportFrameDAccounts({ millesime: 2026 }))).toMatchObject({ trainerSalaries: ['6411'], trainingPurchases: ['604'], trainingFees: ['6226'], byLabel: false })
  })
  it('lets a body governed by public law match by label', () => {
    expect(held(trainingReportFrameDAccounts({ millesime: 2026, publicBody: true })).byLabel).toBe(true)
  })
  it('holds no other millésime', () => {
    expect(trainingReportFrameDAccounts({ millesime: 2025 }).available).toBe(false)
  })
})

describe('vatRefundRequestOfReturn (CGI ann. II art. 242-0 A and 242-0 C)', () => {
  it('reads a CA3 of December or of the fourth quarter as the annual request', () => {
    expect(vatRefundRequestOfReturn({ asOf: '2026-12-31', form: 'ca3', periodEnd: '2026-12-31' })).toMatchObject({ applicable: true, request: 'annual', version: 'Cgian22420c2015_01_01' })
  })
  it('reads any other CA3 as the request of II', () => {
    expect(vatRefundRequestOfReturn({ asOf: '2026-11-30', form: 'ca3', periodEnd: '2026-11-30' })).toMatchObject({ request: 'periodic' })
    expect(vatRefundRequestOfReturn({ asOf: '2026-09-30', form: 'ca3', periodEnd: '2026-09-30' })).toMatchObject({ request: 'periodic' })
  })
  it('reads the CA12 as the request of I, 2', () => {
    expect(vatRefundRequestOfReturn({ asOf: '2026-06-30', form: 'ca12', periodEnd: '2026-06-30' })).toMatchObject({ request: 'simplified' })
  })
  it('follows the versions held', () => {
    expect(vatRefundRequestOfReturn({ asOf: '2014-12-31', form: 'ca3', periodEnd: '2014-12-31' })).toMatchObject({ request: 'annual', version: 'Cgian22420c2013_06_07' })
    expect(vatRefundRequestOfReturn({ asOf: '2013-06-07', form: 'ca3', periodEnd: '2013-06-30' }).applicable).toBe(true)
    expect(vatRefundRequestOfReturn({ asOf: '2013-06-06', form: 'ca3', periodEnd: '2013-05-31' }).applicable).toBe(false)
  })
})

describe('2057, 2056, 2058-C and 2033-D lines and accounts (PCG art. 821-1, forms and notices)', () => {
  const of = (table: Parameters<typeof liasseLinesOfAccount>[0]['table'], account: string, balance: 'debit' | 'credit', millesime = 2026) => {
    const r = liasseLinesOfAccount({ millesime, table, account, balance })
    if (!r.available) throw new Error('not available')
    return r.lines
  }
  it('leaves 167, 4191 and 2768 itself off the 2057, both years', () => {
    for (const millesime of [2025, 2026]) {
      expect(of('2057', '1673', 'credit', millesime)).toEqual([])
      expect(of('2057', '167', 'debit', millesime)).toEqual([])
      expect(of('2057', '4191', 'credit', millesime)).toEqual([])
      expect(of('2057', '2768', 'debit', millesime)).toEqual([])
      expect(of('2057', '169', 'debit', millesime)).toEqual([])
      expect(of('2057', '27684', 'debit', millesime).map((l) => l.boxes[0])).toEqual(['UP'])
      expect(of('2057', '27685', 'debit', millesime).map((l) => l.boxes[0])).toEqual(['UT'])
    }
  })
  it('keeps a 401 debit balance on 8B and a 411 credit balance on UX', () => {
    expect(of('2057', '4011', 'debit').map((l) => l.boxes[0])).toEqual(['8B'])
    expect(of('2057', '411', 'credit').map((l) => l.boxes[0])).toEqual(['UX'])
    expect(of('2057', '416', 'credit').map((l) => l.boxes[0])).toEqual(['VA'])
    expect(of('2057', '512', 'debit')).toEqual([])
  })
  it('puts 4088 on 8B or 8J by what it relates to', () => {
    const lines = of('2057', '4088', 'credit')
    expect(lines.map((l) => l.boxes[0])).toEqual(['8B', '8J'])
    for (const l of lines) expect(l.byWhatItRelatesTo).toEqual(['4088'])
    expect(of('2057', '4011', 'credit')[0].byWhatItRelatesTo).toEqual(['4088'])
    expect(of('2057', '421', 'credit')[0].byWhatItRelatesTo).toEqual([])
  })
  it('gives the renvois of the 2057 and the lines they cover', () => {
    for (const millesime of [2025, 2026]) {
      const r = form2057Footnotes({ millesime })
      if (!r.available) throw new Error('not available')
      expect(r.footnotes.map((f) => f.box)).toEqual(['VD', 'VE', 'VF', 'VJ', 'VK', 'VL'])
      expect(r.footnotes[0]).toEqual({ box: 'VD', lines: ['Prets'], amount: 'granted-or-taken', partnersNaturalPersons: false })
      expect(r.footnotes[2]).toEqual({ box: 'VF', lines: ['Prets', 'GroupeEtAssocies'], amount: 'closing', partnersNaturalPersons: true })
      expect(r.footnotes[4]).toMatchObject({ box: 'VK', amount: 'repaid', lines: ['EmpruntsObligatairesConvertibles', 'AutresEmpruntsObligataires', 'EmpruntsAUnAnAuPlusALOrigine', 'EmpruntsAPlusDUnAnALOrigine', 'EmpruntsEtDettesFinancieresDivers'] })
      expect(r.footnotes[5]).toEqual({ box: 'VL', lines: ['EmpruntsEtDettesFinancieresDivers', 'GroupeEtAssociesDettes'], amount: 'closing', partnersNaturalPersons: true })
    }
    expect(form2057Footnotes({ millesime: 2024 }).available).toBe(false)
  })
  it('gives the "Dont dotations et reprises" lines of the 2056', () => {
    for (const millesime of [2025, 2026]) {
      expect(of('2056', '68174', 'debit', millesime).map((l) => [l.line, l.boxes])).toEqual([['DontDExploitation', ['UE', 'UF']]])
      expect(of('2056', '7866', 'credit', millesime).map((l) => [l.line, l.boxes])).toEqual([['DontFinancieres', ['UG', 'UH']]])
      expect(of('2056', '78725', 'credit', millesime).map((l) => [l.line, l.boxes, l.role, l.of])).toEqual([['DontExceptionnelles', ['UJ', 'UK'], 'of', 'TotalGeneral']])
      expect(of('2056', '6811', 'debit', millesime)).toEqual([])
      expect(of('2056', '6871', 'debit', millesime)).toEqual([])
    }
  })
  it('puts 6281 on ES under condition, and no account on 0B', () => {
    for (const millesime of [2025, 2026]) {
      const lines = of('2058-C', '6281', 'debit', millesime)
      expect(lines.map((l) => [l.boxes[0], l.conditional])).toEqual([['ST', false], ['ES', true]])
      expect(of('2058-C', '641', 'debit', millesime)).toEqual([])
    }
  })
  it('gives the lines of cadre I B of the 2033-D, 145 under condition, and none for cadre I C', () => {
    for (const millesime of [2025, 2026]) {
      const r = liasseTableLines({ millesime, table: '2033-D' })
      if (!r.available) throw new Error('not available')
      const b = r.lines.filter((l) => l.section === 'B')
      expect(b.map((l) => l.boxes)).toEqual([['681', '683'], ['700', '705'], ['710', '715'], ['720', '725'], ['730', '735'], ['740', '745'], ['750', '755'], ['760', '765'], ['770', '775']])
      expect(b[0]).toMatchObject({ line: 'FondsCommercial', label: 'Fonds commercial', role: 'of', of: 'AmortissementsDerogatoires', accounts: ['145'], conditional: true })
      expect(b.at(-1)).toMatchObject({ role: 'total', accounts: [] })
      expect(r.lines.some((l) => l.boxes.includes('780'))).toBe(false)
      const of145 = of('2033-D', '1451', 'credit', millesime)
      expect(of145.filter((l) => !l.conditional).map((l) => l.boxes[0])).toEqual(['600'])
      expect(of145.filter((l) => l.conditional)).toHaveLength(8)
    }
  })
})
