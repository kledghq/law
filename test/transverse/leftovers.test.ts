import { describe, expect, it } from 'vitest'
import * as Bpf_2026_cadre_d from '../../src/modules/Bpf_2026_cadre_d.js'
import * as Cgian2_242_0_c from '../../src/modules/Cgian2_242_0_c.js'
import * as F2033_2025_2033_d from '../../src/modules/F2033_2025_2033_d.js'
import * as F2033_2026_2033_d from '../../src/modules/F2033_2026_2033_d.js'
import * as F2050_2025_2056 from '../../src/modules/F2050_2025_2056.js'
import * as F2050_2025_2057 from '../../src/modules/F2050_2025_2057.js'
import * as F2050_2025_2058_c from '../../src/modules/F2050_2025_2058_c.js'
import * as F2050_2026_2056 from '../../src/modules/F2050_2026_2056.js'
import * as F2050_2026_2057 from '../../src/modules/F2050_2026_2057.js'
import * as F2050_2026_2058_c from '../../src/modules/F2050_2026_2058_c.js'
import { date, textInForce } from '../../src/valeurs.js'

describe('accounts of cadre D of the BPF (BPF 2026, notice of cadre D)', () => {
  const accounts = (publicBody: boolean) => {
    const r = Bpf_2026_cadre_d.comptesDuCadreD({ organismeDeDroitPublicIn: publicBody })
    return { trainerSalaries: r.salairesDesFormateurs.map(String), trainingPurchases: r.achatsDeFormation.map(String), trainingFees: r.honorairesDeFormation.map(String), byLabel: r.correspondanceParLeLibelle }
  }
  it('names 6411, 604 and 6226', () => {
    expect(accounts(false)).toEqual({ trainerSalaries: ['6411'], trainingPurchases: ['604'], trainingFees: ['6226'], byLabel: false })
  })
  it('lets a body governed by public law match by label', () => {
    expect(accounts(true).byLabel).toBe(true)
  })
})

describe('the VAT refund request a return makes (CGI ann. II art. 242-0 A and 242-0 C)', () => {
  const D = Cgian2_242_0_c.Declaration
  const request = (asOf: string, form: 'ca3' | 'ca12', periodEnd: string) =>
    Cgian2_242_0_c.demandeDeLaDeclaration({
      dateAppreciationIn: date(asOf),
      declarationDeposeeIn: form === 'ca12' ? D.DeclarationAnnuelleDuRegimeSimplifie(null) : D.DeclarationDuRegimeNormal(null),
      finDePeriodeIn: date(periodEnd),
    }).demande.tag
  it('reads a CA3 of December or of the fourth quarter as the annual request', () => {
    expect(textInForce(Cgian2_242_0_c, '2026-12-31')?.version).toBe('Cgian22420c2015_01_01')
    expect(request('2026-12-31', 'ca3', '2026-12-31')).toBe('Annuelle')
  })
  it('reads any other CA3 as the request of II', () => {
    expect(request('2026-11-30', 'ca3', '2026-11-30')).toBe('RegimeNormal')
    expect(request('2026-09-30', 'ca3', '2026-09-30')).toBe('RegimeNormal')
  })
  it('reads the CA12 as the request of I, 2', () => {
    expect(request('2026-06-30', 'ca12', '2026-06-30')).toBe('RegimeSimplifie')
  })
  it('follows the versions held', () => {
    expect(textInForce(Cgian2_242_0_c, '2014-12-31')?.version).toBe('Cgian22420c2013_06_07')
    expect(request('2014-12-31', 'ca3', '2014-12-31')).toBe('Annuelle')
    expect(textInForce(Cgian2_242_0_c, '2013-06-07')).not.toBeNull()
    expect(textInForce(Cgian2_242_0_c, '2013-06-06')).toBeNull()
  })
})

describe('2057, 2056, 2058-C and 2033-D lines and accounts (PCG art. 821-1, forms and notices)', () => {
  type RawLine = {
    ligne: { tag: string }
    cadre: { tag: string }
    cases: readonly { tag: string }[]
    role: { tag: string; value: unknown }
    comptes: readonly bigint[]
    sousCondition: boolean
    selonCeQuIlsConcernent?: readonly bigint[]
  }
  type LinesModule = {
    lignesDuCompte(input: { debutsDuNumeroIn: readonly bigint[]; soldeDebiteurIn: boolean }): { lignes: readonly RawLine[] }
    lignesDuTableau(input: Record<string, never>): { lignes: readonly RawLine[] }
  }
  const tables: Record<'2057' | '2056' | '2058-C' | '2033-D', Record<2025 | 2026, LinesModule>> = {
    '2057': { 2025: F2050_2025_2057, 2026: F2050_2026_2057 },
    '2056': { 2025: F2050_2025_2056, 2026: F2050_2026_2056 },
    '2058-C': { 2025: F2050_2025_2058_c, 2026: F2050_2026_2058_c },
    '2033-D': { 2025: F2033_2025_2033_d, 2026: F2033_2026_2033_d },
  }
  const line = (l: RawLine) => ({
    line: l.ligne.tag,
    section: l.cadre.tag,
    boxes: l.cases.map((c) => c.tag.replace(/^Case/, '')),
    role: l.role.tag,
    of: l.role.tag === 'Dont' ? (l.role.value as { tag: string }).tag : null,
    accounts: l.comptes.map(String),
    conditional: l.sousCondition,
    byWhatItRelatesTo: (l.selonCeQuIlsConcernent ?? []).map(String),
  })
  // An account is matched by every start of its number (2768 is 2, 27, 276, 2768).
  const starts = (account: string) => Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))
  const of = (table: keyof typeof tables, account: string, balance: 'debit' | 'credit', millesime: 2025 | 2026 = 2026) =>
    tables[table][millesime].lignesDuCompte({ debutsDuNumeroIn: starts(account), soldeDebiteurIn: balance === 'debit' }).lignes.map(line)

  it('leaves 167, 4191 and 2768 itself off the 2057, both years', () => {
    for (const millesime of [2025, 2026] as const) {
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
    for (const form of [F2050_2025_2057, F2050_2026_2057]) {
      const footnotes = form.renvoisDuTableau({}).renvois.map((r) => ({ box: r.caseDuRenvoi.tag, lines: r.lignes.map((l) => l.tag), amount: r.montant.tag, partnersNaturalPersons: r.associesPersonnesPhysiques }))
      expect(footnotes.map((f) => f.box)).toEqual(['VD', 'VE', 'VF', 'VJ', 'VK', 'VL'])
      expect(footnotes[0]).toEqual({ box: 'VD', lines: ['Prets'], amount: 'AccordesOuSouscrits', partnersNaturalPersons: false })
      expect(footnotes[2]).toEqual({ box: 'VF', lines: ['Prets', 'GroupeEtAssocies'], amount: 'MontantALaCloture', partnersNaturalPersons: true })
      expect(footnotes[4]).toMatchObject({ box: 'VK', amount: 'Rembourses', lines: ['EmpruntsObligatairesConvertibles', 'AutresEmpruntsObligataires', 'EmpruntsAUnAnAuPlusALOrigine', 'EmpruntsAPlusDUnAnALOrigine', 'EmpruntsEtDettesFinancieresDivers'] })
      expect(footnotes[5]).toEqual({ box: 'VL', lines: ['EmpruntsEtDettesFinancieresDivers', 'GroupeEtAssociesDettes'], amount: 'MontantALaCloture', partnersNaturalPersons: true })
    }
  })
  it('gives the "Dont dotations et reprises" lines of the 2056', () => {
    for (const millesime of [2025, 2026] as const) {
      expect(of('2056', '68174', 'debit', millesime).map((l) => [l.line, l.boxes])).toEqual([['DontDExploitation', ['UE', 'UF']]])
      expect(of('2056', '7866', 'credit', millesime).map((l) => [l.line, l.boxes])).toEqual([['DontFinancieres', ['UG', 'UH']]])
      expect(of('2056', '78725', 'credit', millesime).map((l) => [l.line, l.boxes, l.role, l.of])).toEqual([['DontExceptionnelles', ['UJ', 'UK'], 'Dont', 'TotalGeneral']])
      expect(of('2056', '6811', 'debit', millesime)).toEqual([])
      expect(of('2056', '6871', 'debit', millesime)).toEqual([])
    }
  })
  it('puts 6281 on ES under condition, and no account on 0B', () => {
    for (const millesime of [2025, 2026] as const) {
      expect(of('2058-C', '6281', 'debit', millesime).map((l) => [l.boxes[0], l.conditional])).toEqual([['ST', false], ['ES', true]])
      expect(of('2058-C', '641', 'debit', millesime)).toEqual([])
    }
  })
  it('gives the lines of cadre I B of the 2033-D, 145 under condition, and none for cadre I C', () => {
    for (const millesime of [2025, 2026] as const) {
      const lines = tables['2033-D'][millesime].lignesDuTableau({}).lignes.map(line)
      const b = lines.filter((l) => l.section === 'CadreB')
      expect(b.map((l) => l.boxes)).toEqual([['681', '683'], ['700', '705'], ['710', '715'], ['720', '725'], ['730', '735'], ['740', '745'], ['750', '755'], ['760', '765'], ['770', '775']])
      expect(b[0]).toMatchObject({ line: 'FondsCommercial', role: 'Dont', of: 'AmortissementsDerogatoires', accounts: ['145'], conditional: true })
      expect(b.at(-1)).toMatchObject({ role: 'Total', accounts: [] })
      expect(lines.some((l) => l.boxes.includes('780'))).toBe(false)
      const of145 = of('2033-D', '1451', 'credit', millesime)
      expect(of145.filter((l) => !l.conditional).map((l) => l.boxes[0])).toEqual(['600'])
      expect(of145.filter((l) => l.conditional)).toHaveLength(8)
    }
  })
})
