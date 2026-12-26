import { describe, expect, it } from 'vitest'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgi_39_quindecies from '../../src/modules/Cgi_39_quindecies.js'
import * as A33_25 from '../../src/modules/F2033_2025_2033_a.js'
import * as B33_25 from '../../src/modules/F2033_2025_2033_b.js'
import * as D33_25 from '../../src/modules/F2033_2025_2033_d.js'
import * as G33_25 from '../../src/modules/F2033_2025_2033_g.js'
import * as A33 from '../../src/modules/F2033_2026_2033_a.js'
import * as B33 from '../../src/modules/F2033_2026_2033_b.js'
import * as D33 from '../../src/modules/F2033_2026_2033_d.js'
import * as G33 from '../../src/modules/F2033_2026_2033_g.js'
import * as T2050_25 from '../../src/modules/F2050_2025_2050.js'
import * as T2051_25 from '../../src/modules/F2050_2025_2051.js'
import * as T2052_25 from '../../src/modules/F2050_2025_2052.js'
import * as T2053_25 from '../../src/modules/F2050_2025_2053.js'
import * as T2055_25 from '../../src/modules/F2050_2025_2055.js'
import * as T2056_25 from '../../src/modules/F2050_2025_2056.js'
import * as T2057_25 from '../../src/modules/F2050_2025_2057.js'
import * as C58_25 from '../../src/modules/F2050_2025_2058_c.js'
import * as G59_25 from '../../src/modules/F2050_2025_2059_g.js'
import * as T2050 from '../../src/modules/F2050_2026_2050.js'
import * as T2051 from '../../src/modules/F2050_2026_2051.js'
import * as T2052 from '../../src/modules/F2050_2026_2052.js'
import * as T2053 from '../../src/modules/F2050_2026_2053.js'
import * as T2055 from '../../src/modules/F2050_2026_2055.js'
import * as T2056 from '../../src/modules/F2050_2026_2056.js'
import * as T2057 from '../../src/modules/F2050_2026_2057.js'
import * as C58 from '../../src/modules/F2050_2026_2058_c.js'
import * as G59 from '../../src/modules/F2050_2026_2059_g.js'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Pcg2019_932_1 from '../../src/modules/Pcg2019_932_1.js'
import * as Pcg_821_1 from '../../src/modules/Pcg_821_1.js'
import { PCG_ACCOUNT_LIST } from '../../src/plan-comptable.js'
import { cents, date, int, percentOf, textInForce } from '../../src/valeurs.js'

type Millesime = 2025 | 2026
const pick = <A, B>(millesime: Millesime, m2025: A, m2026: B): A | B => (millesime === 2025 ? m2025 : m2026)
const code = (c: { tag: string }) => c.tag.replace(/^Case/, '')
/** The beginnings of an account number, as the rules read it: 2154 is [2, 21, 215, 2154]. */
const starts = (account: string) => Array.from({ length: account.length }, (_, k) => BigInt(account.slice(0, k + 1)))

interface Box { caseDuTableau: { tag: string }; role: { tag: string; value: unknown }; colonne: { tag: string } }
interface Formula { caseDuTableau: { tag: string }; termes: readonly { caseDuTableau: { tag: string }; retranche: boolean }[] }
interface Boxes { cases: readonly Box[]; formules: readonly Formula[]; resultatDeLExercice: { tag: string; value: unknown } }
type Table = '2050' | '2051' | '2052' | '2053' | '2033-A' | '2033-B'
const TABLES: Record<Table, [() => Boxes, () => Boxes]> = {
  '2050': [() => T2050_25.casesDuTableau({}), () => T2050.casesDuTableau({})],
  '2051': [() => T2051_25.casesDuTableau({}), () => T2051.casesDuTableau({})],
  '2052': [() => T2052_25.casesDuTableau({}), () => T2052.casesDuTableau({})],
  '2053': [() => T2053_25.casesDuTableau({}), () => T2053.casesDuTableau({})],
  '2033-A': [() => A33_25.casesDuTableau({}), () => A33.casesDuTableau({})],
  '2033-B': [() => B33_25.casesDuTableau({}), () => B33.casesDuTableau({})],
}
const boxesOf = (millesime: Millesime, table: Table) => pick(millesime, ...TABLES[table])()

describe('boxes of the statements (2050-SD to 2053-SD, 2033-A-SD, 2033-B-SD)', () => {
  it('gives the box of the result of the year', () => {
    for (const millesime of [2025, 2026] as const) {
      const year = (table: Table) => {
        const r = boxesOf(millesime, table).resultatDeLExercice
        return r.tag === 'Present' ? code(r.value as { tag: string }) : null
      }
      expect(year('2051')).toBe('DI')
      expect(year('2033-A')).toBe('136')
      expect(year('2053')).toBe('HN')
      expect(year('2033-B')).toBe('310')
      expect(year('2050')).toBeNull()
      expect(year('2052')).toBeNull()
    }
  })

  it('gives the result boxes with the boxes their line names', () => {
    const results = (table: Table) =>
      boxesOf(2026, table).formules.map((f) => ({
        box: code(f.caseDuTableau),
        plus: f.termes.filter((t) => !t.retranche).map((t) => code(t.caseDuTableau)),
        minus: f.termes.filter((t) => t.retranche).map((t) => code(t.caseDuTableau)),
      }))
    expect(results('2052')).toEqual([
      { box: 'GG', plus: ['FR'], minus: ['GF'] },
      { box: 'GV', plus: ['GP'], minus: ['GU'] },
      { box: 'GW', plus: ['FR', 'GH', 'GP'], minus: ['GF', 'GI', 'GU'] },
    ])
    expect(results('2033-B')).toEqual([
      { box: '270', plus: ['232'], minus: ['264'] },
      { box: '310', plus: ['232', '280', '290'], minus: ['264', '294', '300', '306'] },
    ])
    expect(results('2053')).toEqual([
      { box: 'HI', plus: ['HD'], minus: ['HH'] },
      { box: 'HN', plus: ['HL'], minus: ['HM'] },
    ])
  })

  it('marks the "dont" boxes with the box they are part of', () => {
    const dont = (table: Table) => boxesOf(2026, table).cases.filter((b) => b.role.tag === 'Dont')
    const ek = boxesOf(2026, '2051').cases.find((b) => code(b.caseDuTableau) === 'EK')!
    expect([ek.role.tag, code(ek.role.value as { tag: string }), ek.colonne.tag]).toEqual(['Dont', 'DC', 'Passif'])
    expect(dont('2051').map((b) => code(b.caseDuTableau))).toEqual(['EK', 'B1', 'EJ', 'EI'])
    expect(dont('2033-A').map((b) => [code(b.caseDuTableau), code(b.role.value as { tag: string })])).toEqual([['131', '132'], ['169', '172']])
    const b012 = boxesOf(2026, '2033-A').cases.find((b) => code(b.caseDuTableau) === '012')!
    expect([b012.role.tag, b012.colonne.tag]).toEqual(['Montant', 'AmortissementsEtDepreciations'])
  })

  it('follows the boxes of each millésime', () => {
    const boxes = (millesime: Millesime, table: Table) => boxesOf(millesime, table).cases.map((b) => code(b.caseDuTableau))
    expect(boxes(2025, '2053')).toContain('HA')
    expect(boxes(2026, '2053')).not.toContain('HA')
    expect(boxes(2026, '2051')).toContain('D1')
    expect(boxes(2025, '2051')).not.toContain('D1')
    expect(boxes(2025, '2050')).toContain('AY')
    expect(boxes(2026, '2050')).not.toContain('AY')
    expect(boxes(2026, '2050')).toContain('1A')
    expect(boxes(2026, '2052')).toContain('G3')
    expect(boxes(2026, '2033-B')).toContain('380')
    expect(boxes(2025, '2033-B')).not.toContain('380')
  })
})

describe('2052-SD, sales line of an account', () => {
  // The rubrique of the rules: Marchandises (FA, FB, FC), Biens (FD, FE, FF), Services (FG, FH, FI).
  const lines = (account: string, millesime: Millesime = 2026) =>
    pick(millesime, T2052_25, T2052)
      .rubriquesDesVentes({ debutsDuNumeroIn: starts(account) })
      .rubriques.map((x) => ({ line: x.rubrique.tag, deducted: x.enDeduction, conditional: x.sousCondition }))
  it('splits production sold into goods and services', () => {
    for (const millesime of [2025, 2026] as const) {
      expect(lines('707', millesime)).toEqual([{ line: 'Marchandises', deducted: false, conditional: false }])
      expect(lines('7011', millesime)).toEqual([{ line: 'Biens', deducted: false, conditional: false }])
      expect(lines('706', millesime)).toEqual([{ line: 'Services', deducted: false, conditional: false }])
    }
    expect(lines('703').map((p) => p.line)).toEqual(['Biens'])
    expect(lines('7083').map((p) => p.line)).toEqual(['Services'])
  })
  it('subtracts the rebates on their line and leaves works to the preparer', () => {
    expect(lines('7097')).toEqual([{ line: 'Marchandises', deducted: true, conditional: false }])
    expect(lines('7092').map((p) => [p.line, p.deducted])).toEqual([['Biens', true]])
    expect(lines('704').map((p) => [p.line, p.conditional])).toEqual([['Biens', true], ['Services', true]])
    expect(lines('7088').map((p) => [p.line, p.conditional])).toEqual([['Services', true]])
  })
  it('gives no line to other accounts', () => {
    expect(lines('7093')).toEqual([])
    expect(lines('758')).toEqual([])
  })
})

type Role = 'regulatedProvisions' | 'derogatoryDepreciation' | 'operatingProvisionAllowances' | 'fixedAssetImpairmentReversals' | 'regulatedProvisionAllowancesStocks' | 'exceptionalImpairmentReversals' | 'corporateIncomeTaxState' | 'turnoverTaxesState'
const ROLES_2026: Record<Role, () => Pcg_1121_1.Role> = {
  regulatedProvisions: () => Pcg_1121_1.Role.ProvisionsReglementees(null),
  derogatoryDepreciation: () => Pcg_1121_1.Role.AmortissementsDerogatoires(null),
  operatingProvisionAllowances: () => Pcg_1121_1.Role.DotationsAuxProvisionsDExploitation(null),
  fixedAssetImpairmentReversals: () => Pcg_1121_1.Role.ReprisesSurDepreciationsDesImmobilisations(null),
  regulatedProvisionAllowancesStocks: () => Pcg_1121_1.Role.DotationsAuxProvisionsReglementeesStocks(null),
  exceptionalImpairmentReversals: () => Pcg_1121_1.Role.ReprisesSurDepreciationsExceptionnelles(null),
  corporateIncomeTaxState: () => Pcg_1121_1.Role.EtatImpotsSurLesBenefices(null),
  turnoverTaxesState: () => Pcg_1121_1.Role.EtatTaxesSurLeChiffreDAffaires(null),
}
const ROLES_2019: Record<Role, () => Pcg2019_932_1.Role> = {
  regulatedProvisions: () => Pcg2019_932_1.Role.ProvisionsReglementees(null),
  derogatoryDepreciation: () => Pcg2019_932_1.Role.AmortissementsDerogatoires(null),
  operatingProvisionAllowances: () => Pcg2019_932_1.Role.DotationsAuxProvisionsDExploitation(null),
  fixedAssetImpairmentReversals: () => Pcg2019_932_1.Role.ReprisesSurDepreciationsDesImmobilisations(null),
  regulatedProvisionAllowancesStocks: () => Pcg2019_932_1.Role.DotationsAuxProvisionsReglementeesStocks(null),
  exceptionalImpairmentReversals: () => Pcg2019_932_1.Role.ReprisesSurDepreciationsExceptionnelles(null),
  corporateIncomeTaxState: () => Pcg2019_932_1.Role.EtatImpotsSurLesBenefices(null),
  turnoverTaxesState: () => Pcg2019_932_1.Role.EtatTaxesSurLeChiffreDAffaires(null),
}

describe('accounts of the list by what they record (provisions, State; PCG art. 1121-1 from 2025, 932-1 from 2019 to 2024)', () => {
  const number = (role: Role, day: string) => {
    const r = Pcg_1121_1.compteDuRole({ dateAppreciationIn: date(day), roleIn: ROLES_2026[role]() })
    if (r.applicable) return String(r.numero)
    const o = Pcg2019_932_1.compteDuRole({ dateAppreciationIn: date(day), roleIn: ROLES_2019[role]() })
    if (!o.applicable) return null
    return String(o.numero)
  }
  it('gives the regulated provisions and the allowances and reversals by nature', () => {
    for (const day of ['2025-01-01', '2026-12-13', '2019-01-01', '2024-12-31']) {
      expect(number('regulatedProvisions', day)).toBe('14')
      expect(number('derogatoryDepreciation', day)).toBe('145')
      expect(number('operatingProvisionAllowances', day)).toBe('6815')
      expect(number('fixedAssetImpairmentReversals', day)).toBe('7816')
      expect(number('regulatedProvisionAllowancesStocks', day)).toBe('6873')
      expect(number('exceptionalImpairmentReversals', day)).toBe('7876')
      expect(number('corporateIncomeTaxState', day)).toBe('444')
      expect(number('turnoverTaxesState', day)).toBe('445')
    }
    expect(Pcg_1121_1.compteDuRole({ dateAppreciationIn: date('2024-12-31'), roleIn: ROLES_2026.regulatedProvisions() }).applicable).toBe(false)
    expect(new Map(PCG_ACCOUNT_LIST).get(number('regulatedProvisions', '2026-01-01')!)).toBe('Provisions réglementées')
    expect(number('regulatedProvisions', '2018-12-31')).toBeNull()
  })
})

describe('depreciation and impairment accounts of a fixed asset (PCG 821-1 IR4, 1121-1)', () => {
  const correction = (account: string, day = '2026-01-01') => Pcg_821_1.comptesDeCorrection({ dateAppreciationIn: date(day), debutsDuNumeroIn: starts(account) })
  const of = (account: string) => {
    const r = correction(account)
    expect(r.applicable).toBe(true)
    return [r.amortissements.map(String), r.depreciations.map(String)]
  }
  it('repeats the digits of the asset account after 28 and 29', () => {
    expect(of('2154')).toEqual([['2815'], ['2915']])
    expect(of('207')).toEqual([['2807'], ['2907']])
    expect(of('261')).toEqual([[], ['2961']])
    expect(of('211')).toEqual([[], ['2911']])
    expect(of('2183')).toEqual([['2818'], ['2918']])
    expect(of('512')).toEqual([[], []])
    expect(new Map(PCG_ACCOUNT_LIST).get(String(correction('2154').depreciations[0]))).toBe('Installations techniques, matériels et outillages industriels')
    expect(correction('2154', '2024-12-31').applicable).toBe(false)
  })
})

interface Line {
  ligne: { tag: string }
  cadre: { tag: string }
  cases: readonly { tag: string }[]
  role: { tag: string; value: unknown }
  comptes: readonly bigint[]
  sauf: readonly bigint[]
  solde: { tag: string }
  sousCondition: boolean
}
type LinesTable = '2033-D' | '2055' | '2056' | '2057' | '2058-C'
interface LinesModule {
  lignesDuTableau(i: Record<string, never>): { lignes: readonly Line[] }
  lignesDuCompte(i: { debutsDuNumeroIn: readonly bigint[]; soldeDebiteurIn: boolean }): { lignes: readonly Line[] }
}
const LINES: Record<LinesTable, [LinesModule, LinesModule]> = {
  '2033-D': [D33_25, D33],
  '2055': [T2055_25, T2055],
  '2056': [T2056_25, T2056],
  '2057': [T2057_25, T2057],
  '2058-C': [C58_25, C58],
}

describe('lines, boxes and accounts of 2033-D-SD, 2056-SD and 2057-SD', () => {
  const linesOf = (table: LinesTable, millesime: Millesime = 2026) => pick(millesime, ...LINES[table]).lignesDuTableau({}).lignes
  const boxesOfLine = (l: Line) => l.cases.map(code)
  const of = (table: LinesTable, account: string, balance: 'debit' | 'credit' = 'credit', millesime: Millesime = 2026) =>
    pick(millesime, ...LINES[table])
      .lignesDuCompte({ debutsDuNumeroIn: starts(account), soldeDebiteurIn: balance === 'debit' })
      .lignes.map((l) => [l.ligne.tag, code(l.cases[0]!)])
  it('gives the boxes of cadre I of the 2033-D-SD', () => {
    for (const millesime of [2025, 2026] as const) {
      const lines = linesOf('2033-D', millesime)
      expect(lines.filter((l) => l.cadre.tag === 'CadreA').map((l) => code(l.cases[0]!))).toEqual(['600', '601', '610', '620', '630', '640', '650', '660', '680'])
      const first = lines[0]!
      expect({ line: first.ligne.tag, section: first.cadre.tag, boxes: boxesOfLine(first), role: first.role.tag, accounts: first.comptes.map(String), excluded: first.sauf.map(String), balance: first.solde.tag, conditional: first.sousCondition })
        .toEqual({ line: 'AmortissementsDerogatoires', section: 'CadreA', boxes: ['600', '602', '604', '606'], role: 'Montant', accounts: ['145'], excluded: [], balance: 'TousSoldes', conditional: false })
      expect([lines[1]!.role.tag, (lines[1]!.role.value as { tag: string }).tag]).toEqual(['Dont', 'AmortissementsDerogatoires'])
    }
    expect(of('2033-D', '1451')[0]).toEqual(['AmortissementsDerogatoires', '600'])
    expect(of('2033-D', '143')).toEqual([['AutresProvisionsReglementees', '610']])
    expect(of('2033-D', '4911', 'debit')).toEqual([['DepreciationSurComptesClients', '650']])
    expect(of('2033-D', '1511')).toEqual([['ProvisionsPourRisquesEtCharges', '620']])
  })
  it('places the subdivisions of 14, 15 and 29 on the lines of the 2056-SD', () => {
    expect(of('2056', '143')).toEqual([['HausseDesPrix', '3V']])
    expect(of('2056', '1511')).toEqual([['Litiges', '4A']])
    expect(of('2056', '1518')).toEqual([['AutresRisquesEtCharges', '5V']])
    expect(of('2056', '2932')).toEqual([['DepreciationIncorporelles', '6A']])
    expect(of('2056', '2962')).toEqual([['TitresMisEnEquivalence', '02']])
    expect(of('2056', '2974')).toEqual([['AutresImmobilisationsFinancieres', '06']])
    expect(linesOf('2056', 2025).map((l) => code(l.cases[0]!))).toContain('4J')
    expect(linesOf('2056', 2026).map((l) => code(l.cases[0]!))).not.toContain('4J')
    const total = linesOf('2056').find((l) => l.role.tag === 'Total' && l.ligne.tag === 'TotalGeneral')!
    expect(boxesOfLine(total)).toEqual(['7C', 'UB', 'UC', 'UD'])
  })
  it('places receivables and debts on the 2057-SD by the sense of their balance', () => {
    expect(of('2057', '4456', 'debit')).toEqual([['TaxeSurLaValeurAjoutee', 'VB']])
    expect(of('2057', '44571', 'credit')).toEqual([['TaxeSurLaValeurAjouteeDettes', 'VW']])
    expect(of('2057', '416', 'debit')).toEqual([['ClientsDouteux', 'VA']])
    expect(of('2057', '411', 'debit')).toEqual([['AutresCreancesClients', 'UX']])
    expect(of('2057', '421', 'credit')).toEqual([['PersonnelDettes', '8C']])
    expect(of('2057', '4562', 'debit')).toEqual([])
    expect(of('2057', '164', 'credit')).toEqual([['EmpruntsAUnAnAuPlusALOrigine', 'VG'], ['EmpruntsAPlusDUnAnALOrigine', 'VH']])
    expect(of('2057', '512', 'credit')).toEqual([['EmpruntsAUnAnAuPlusALOrigine', 'VG']])
    expect(of('2057', '4011', 'credit')).toEqual([['Fournisseurs', '8B']])
    expect(of('2057', '279', 'credit')).toEqual([['DettesSurImmobilisations', '8J']])
    expect(of('2057', '486', 'debit')).toEqual([['ChargesConstateesDAvance', 'VS']])
    expect(linesOf('2057').filter((l) => l.role.tag === 'Total').map(boxesOfLine)).toEqual([['VT', 'VU', 'VV'], ['VY', 'VZ']])
  })
  it('gives the accounts of cadre C of the 2055-SD and of the details of the 2058-C-SD', () => {
    for (const millesime of [2025, 2026] as const) {
      expect(of('2055', '481', 'debit', millesime)).toEqual([['FraisDEmissionDEmprunt', 'Z9']])
      expect(of('2055', '169', 'debit', millesime)).toEqual([['PrimesDeRemboursement', 'SP']])
      expect(linesOf('2055', millesime).map(boxesOfLine)).toEqual([['Z9', 'Z8'], ['SP', 'SR']])
    }
    expect(of('2058-C', '6110', 'debit')).toEqual([['SousTraitance', 'YT']])
    expect(of('2058-C', '6132', 'debit')).toEqual([['Locations', 'XQ']])
    expect(of('2058-C', '6226', 'debit')).toEqual([['Honoraires', 'SS']])
    expect(of('2058-C', '6224', 'debit')).toEqual([['Honoraires', 'SS']])
    expect(of('2058-C', '6251', 'debit')).toEqual([['AutresComptes', 'ST']])
    expect(of('2058-C', '63511', 'debit')).toEqual([['CfeEtCvae', 'YW']])
    expect(of('2058-C', '6333', 'debit')).toEqual([['AutresImpots', '9Z']])
    expect(of('2058-C', '80161', 'debit')).toEqual([['CreditBailMobilier', 'YQ']])
    expect(of('2058-C', '641', 'debit')).toEqual([])
    const retro = linesOf('2058-C').find((l) => l.ligne.tag === 'Retrocessions')!
    expect([boxesOfLine(retro), retro.comptes]).toEqual([['YV'], []])
  })
})

describe('2033-G-SD and 2059-G-SD listing threshold', () => {
  it('is 10 % in 2025 and 2026', () => {
    for (const millesime of [2025, 2026] as const) {
      expect(percentOf(pick(millesime, G33_25, G33).filialesEtParticipations({ detentionsIn: [] }).seuilDetention)).toBe(10)
      expect(percentOf(pick(millesime, G59_25, G59).filialesEtParticipations({ detentionsIn: [] }).seuilDetention)).toBe(10)
    }
  })
})

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('CGI 219, I, a sexies-0: cost price of the shares leaving the long-term regime', () => {
  it('is 22 800 000 € from 2023, not before the first version', () => {
    const price = (day: string) => cents(Cgi_219.tauxPlusValueLongTerme({ ...on(day), natureIn: Cgi_219.NatureGain.TitresPrixDeRevientEleve(null) }).prixDeRevientTitres)
    expect(price('2023-01-01')).toBe(2_280_000_000)
    expect(textInForce(Cgi_219, '2026-12-31')?.version).toBe('Cgi219_2026')
    expect(price('2026-12-31')).toBe(2_280_000_000)
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })
})

describe('CGI 39 quindecies, I, 2: carry-forward of long-term losses', () => {
  it('is ten exercices from 1979-07-01', () => {
    expect(Cgi_39_quindecies.reportDesMoinsValues(on('1979-06-30')).applicable).toBe(false)
    expect(textInForce(Cgi_39_quindecies, '1979-06-30')).toBeNull()
    const first = Cgi_39_quindecies.reportDesMoinsValues(on('1979-07-01'))
    expect([first.applicable, int(first.exercicesDeReport)]).toEqual([true, 10])
    const now = Cgi_39_quindecies.reportDesMoinsValues(on('2026-12-31'))
    expect([now.applicable, int(now.exercicesDeReport)]).toEqual([true, 10])
    expect(textInForce(Cgi_39_quindecies, '2026-12-31')?.version).toBe('Cgi39quindecies2018_01_01')
    expect(textInForce(Cgi_39_quindecies, '2026-12-31')?.text?.source).toBe('LEGIARTI000036428314')
  })
})

describe('CGI 219, IV', () => {
  it('is 19 % from 2023', () => {
    const rate = (day: string) => percentOf(Cgi_219.tauxPlusValueLongTerme({ ...on(day), natureIn: Cgi_219.NatureGain.AutreElementActif(null) }).tauxDuIv)
    expect(rate('2023-01-01')).toBe(19)
    expect(rate('2026-12-31')).toBe(19)
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })
})
