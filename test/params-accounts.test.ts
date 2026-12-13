import { describe, expect, it } from 'vitest'
import { article219IVRate, fixedAssetCorrectionAccounts, vatExemption, franchiseDeduction, pcgSpecialAccounts, longTermLossCarryForward, highCostSharesThreshold, form2033GListingThreshold, form2059GListingThreshold, form2052SalesLine, formBoxes, liasseLinesOfAccount, liasseTableLines, listedAccountFor } from '../src/index.js'

describe('boxes of the statements (2050-SD to 2053-SD, 2033-A-SD, 2033-B-SD)', () => {
  it('gives the box of the result of the year', () => {
    for (const millesime of [2025, 2026]) {
      const year = (table: Parameters<typeof formBoxes>[0]['table']) => {
        const r = formBoxes({ millesime, table })
        if (!r.available) throw new Error('not available')
        return r.resultOfTheYear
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
    const r = formBoxes({ millesime: 2026, table: '2052' })
    if (!r.available) throw new Error('not available')
    expect(r.results).toEqual([
      { box: 'GG', plus: ['FR'], minus: ['GF'] },
      { box: 'GV', plus: ['GP'], minus: ['GU'] },
      { box: 'GW', plus: ['FR', 'GH', 'GP'], minus: ['GF', 'GI', 'GU'] },
    ])
    const b = formBoxes({ millesime: 2026, table: '2033-B' })
    if (!b.available) throw new Error('not available')
    expect(b.results).toEqual([
      { box: '270', plus: ['232'], minus: ['264'] },
      { box: '310', plus: ['232', '280', '290'], minus: ['264', '294', '300', '306'] },
    ])
    const e = formBoxes({ millesime: 2026, table: '2053' })
    if (!e.available) throw new Error('not available')
    expect(e.results).toEqual([
      { box: 'HI', plus: ['HD'], minus: ['HH'] },
      { box: 'HN', plus: ['HL'], minus: ['HM'] },
    ])
  })

  it('marks the "dont" boxes with the box they are part of', () => {
    const p = formBoxes({ millesime: 2026, table: '2051' })
    if (!p.available) throw new Error('not available')
    expect(p.boxes.find((b) => b.box === 'EK')).toEqual({ box: 'EK', role: 'of', of: 'DC', column: 'liabilities' })
    expect(p.boxes.filter((b) => b.role === 'of').map((b) => b.box)).toEqual(['EK', 'B1', 'EJ', 'EI'])
    const a = formBoxes({ millesime: 2026, table: '2033-A' })
    if (!a.available) throw new Error('not available')
    expect(a.boxes.filter((b) => b.role === 'of').map((b) => [b.box, b.of])).toEqual([['131', '132'], ['169', '172']])
    expect(a.boxes.find((b) => b.box === '012')).toMatchObject({ role: 'amount', column: 'depreciation' })
  })

  it('follows the boxes of each millésime', () => {
    const boxes = (millesime: number, table: Parameters<typeof formBoxes>[0]['table']) => {
      const r = formBoxes({ millesime, table })
      if (!r.available) throw new Error('not available')
      return r.boxes.map((b) => b.box)
    }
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
    expect(formBoxes({ millesime: 2024, table: '2051' }).available).toBe(false)
  })
})

describe('2052-SD, sales line of an account', () => {
  const lines = (account: string, millesime = 2026) => {
    const r = form2052SalesLine({ millesime, account })
    if (!r.available) throw new Error('not available')
    return r.placements
  }
  it('splits production sold into goods and services', () => {
    for (const millesime of [2025, 2026]) {
      expect(lines('707', millesime)).toEqual([{ line: 'goodsForResale', boxes: { france: 'FA', exports: 'FB', total: 'FC' }, deducted: false, conditional: false }])
      expect(lines('7011', millesime)).toEqual([{ line: 'producedGoods', boxes: { france: 'FD', exports: 'FE', total: 'FF' }, deducted: false, conditional: false }])
      expect(lines('706', millesime)).toEqual([{ line: 'services', boxes: { france: 'FG', exports: 'FH', total: 'FI' }, deducted: false, conditional: false }])
    }
    expect(lines('703').map((p) => p.line)).toEqual(['producedGoods'])
    expect(lines('7083').map((p) => p.line)).toEqual(['services'])
  })
  it('subtracts the rebates on their line and leaves works to the preparer', () => {
    expect(lines('7097')).toEqual([{ line: 'goodsForResale', boxes: { france: 'FA', exports: 'FB', total: 'FC' }, deducted: true, conditional: false }])
    expect(lines('7092').map((p) => [p.line, p.deducted])).toEqual([['producedGoods', true]])
    expect(lines('704').map((p) => [p.line, p.conditional])).toEqual([['producedGoods', true], ['services', true]])
    expect(lines('7088').map((p) => [p.line, p.conditional])).toEqual([['services', true]])
  })
  it('gives no line to other accounts and none before 2025', () => {
    expect(lines('7093')).toEqual([])
    expect(lines('758')).toEqual([])
    expect(form2052SalesLine({ millesime: 2024, account: '707' }).available).toBe(false)
  })
})

describe('accounts of the list by what they record (provisions, State)', () => {
  const number = (role: Parameters<typeof listedAccountFor>[0], asOf: string) => {
    const r = listedAccountFor(role, asOf)
    if (!r.applicable) throw new Error('not applicable')
    return r.account
  }
  it('gives the regulated provisions and the allowances and reversals by nature', () => {
    for (const asOf of ['2025-01-01', '2026-12-13', '2019-01-01', '2024-12-31']) {
      expect(number('regulatedProvisions', asOf).number).toBe('14')
      expect(number('derogatoryDepreciation', asOf).number).toBe('145')
      expect(number('operatingProvisionAllowances', asOf).number).toBe('6815')
      expect(number('fixedAssetImpairmentReversals', asOf).number).toBe('7816')
      expect(number('regulatedProvisionAllowancesStocks', asOf).number).toBe('6873')
      expect(number('exceptionalImpairmentReversals', asOf).number).toBe('7876')
      expect(number('corporateIncomeTaxState', asOf).number).toBe('444')
      expect(number('turnoverTaxesState', asOf).number).toBe('445')
    }
    expect(number('regulatedProvisions', '2026-01-01')).toEqual({ number: '14', label: 'Provisions réglementées' })
    expect(listedAccountFor('regulatedProvisions', '2018-12-31').applicable).toBe(false)
  })
})

describe('depreciation and impairment accounts of a fixed asset (PCG 821-1 IR4, 1121-1)', () => {
  const of = (account: string) => {
    const r = fixedAssetCorrectionAccounts({ asOf: '2026-01-01', account })
    if (!r.applicable) throw new Error('not applicable')
    return [r.depreciation.map((a) => a.number), r.impairment.map((a) => a.number)]
  }
  it('repeats the digits of the asset account after 28 and 29', () => {
    expect(of('2154')).toEqual([['2815'], ['2915']])
    expect(of('207')).toEqual([['2807'], ['2907']])
    expect(of('261')).toEqual([[], ['2961']])
    expect(of('211')).toEqual([[], ['2911']])
    expect(of('2183')).toEqual([['2818'], ['2918']])
    expect(of('512')).toEqual([[], []])
    const r = fixedAssetCorrectionAccounts({ asOf: '2026-01-01', account: '2154' })
    expect(r.applicable && r.impairment[0]).toEqual({ number: '2915', label: 'Installations techniques, matériels et outillages industriels' })
    expect(fixedAssetCorrectionAccounts({ asOf: '2024-12-31', account: '2154' }).applicable).toBe(false)
  })
})

describe('lines, boxes and accounts of 2033-D-SD, 2056-SD and 2057-SD', () => {
  const linesOf = (table: Parameters<typeof liasseTableLines>[0]['table'], millesime = 2026) => {
    const r = liasseTableLines({ millesime, table })
    if (!r.available) throw new Error('not available')
    return r.lines
  }
  const of = (table: Parameters<typeof liasseTableLines>[0]['table'], account: string, balance: 'debit' | 'credit' = 'credit', millesime = 2026) => {
    const r = liasseLinesOfAccount({ millesime, table, account, balance })
    if (!r.available) throw new Error('not available')
    return r.lines.map((l) => [l.line, l.boxes[0]])
  }
  it('gives the boxes of cadre I of the 2033-D-SD', () => {
    for (const millesime of [2025, 2026]) {
      const lines = linesOf('2033-D', millesime)
      expect(lines.map((l) => l.boxes[0])).toEqual(['600', '601', '610', '620', '630', '640', '650', '660', '680'])
      expect(lines[0]).toEqual({ line: 'AmortissementsDerogatoires', label: 'Amortissements dérogatoires', section: 'A', boxes: ['600', '602', '604', '606'], role: 'amount', of: null, accounts: ['145'], excluded: [], balance: 'any', conditional: false })
      expect(lines[1]).toMatchObject({ role: 'of', of: 'AmortissementsDerogatoires' })
    }
    expect(of('2033-D', '1451')).toEqual([['AmortissementsDerogatoires', '600']])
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
    expect(linesOf('2056', 2025).map((l) => l.boxes[0])).toContain('4J')
    expect(linesOf('2056', 2026).map((l) => l.boxes[0])).not.toContain('4J')
    expect(linesOf('2056').at(-1)).toMatchObject({ line: 'TotalGeneral', boxes: ['7C', 'UB', 'UC', 'UD'], role: 'total' })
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
    expect(linesOf('2057').filter((l) => l.role === 'total').map((l) => l.boxes)).toEqual([['VT', 'VU', 'VV'], ['VY', 'VZ']])
    expect(liasseTableLines({ millesime: 2024, table: '2057' }).available).toBe(false)
  })
  it('gives the accounts of cadre C of the 2055-SD and of the details of the 2058-C-SD', () => {
    for (const millesime of [2025, 2026]) {
      expect(of('2055', '481', 'debit', millesime)).toEqual([['FraisDEmissionDEmprunt', 'Z9']])
      expect(of('2055', '169', 'debit', millesime)).toEqual([['PrimesDeRemboursement', 'SP']])
      expect(linesOf('2055', millesime).map((l) => l.boxes)).toEqual([['Z9', 'Z8'], ['SP', 'SR']])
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
    expect(linesOf('2058-C').find((l) => l.line === 'Retrocessions')).toMatchObject({ boxes: ['YV'], accounts: [] })
  })
})

describe('2033-G-SD and 2059-G-SD listing threshold', () => {
  it('is 10 % in 2025 and 2026, not before', () => {
    for (const millesime of [2025, 2026]) {
      expect(form2033GListingThreshold({ millesime })).toMatchObject({ available: true, thresholdPercent: 10 })
      expect(form2059GListingThreshold({ millesime })).toMatchObject({ available: true, thresholdPercent: 10 })
    }
    expect(form2033GListingThreshold({ millesime: 2024 }).available).toBe(false)
  })
})

describe('CGI 219, I, a sexies-0: cost price of the shares leaving the long-term regime', () => {
  it('is 22 800 000 € from 2023, not before the first version', () => {
    expect(highCostSharesThreshold({ asOf: '2023-01-01' })).toMatchObject({ applicable: true, costPriceCents: 2_280_000_000 })
    expect(highCostSharesThreshold({ asOf: '2026-12-31' })).toMatchObject({ applicable: true, version: 'Cgi219_2026', costPriceCents: 2_280_000_000 })
    expect(highCostSharesThreshold({ asOf: '2022-12-31' }).applicable).toBe(false)
  })
})

describe('CGI 39 quindecies, I, 2: carry-forward of long-term losses', () => {
  it('is ten exercices from 1979-07-01', () => {
    expect(longTermLossCarryForward({ asOf: '1979-06-30' }).applicable).toBe(false)
    expect(longTermLossCarryForward({ asOf: '1979-07-01' })).toMatchObject({ applicable: true, exercices: 10 })
    const now = longTermLossCarryForward({ asOf: '2026-12-31' })
    expect(now).toMatchObject({ applicable: true, version: 'Cgi39quindecies2018_01_01', exercices: 10 })
    if (now.applicable) expect(now.sources[0].url).toContain('LEGIARTI000036428314')
  })
})

describe('PCG class 8 and account 89', () => {
  it('names the class and 89', () => {
    expect(pcgSpecialAccounts('2026-01-01')).toMatchObject({ applicable: true, specialClass: { number: '8', label: 'Comptes spéciaux' }, balance: { number: '89', label: 'Bilan' } })
    expect(pcgSpecialAccounts('2024-12-31').applicable).toBe(false)
  })
})

describe('CGI 293 E: no deduction under the franchise', () => {
  it('holds from 1991-06-24', () => {
    expect(franchiseDeduction({ asOf: '1991-06-23' }).applicable).toBe(false)
    expect(franchiseDeduction({ asOf: '1991-06-24' })).toMatchObject({ applicable: true, noDeduction: true })
    expect(franchiseDeduction({ asOf: '2024-12-31' })).toMatchObject({ version: 'Cgi293e1999_03_31', noDeduction: true })
    expect(franchiseDeduction({ asOf: '2026-12-31' })).toMatchObject({ version: 'Cgi293e2025_01_01', noDeduction: true })
  })
})

describe('VAT exemption of stamps sold at face value', () => {
  it('is 261 C, 3° until 2026 and CIBS L213-123 from 2027', () => {
    expect(vatExemption({ asOf: '2026-12-31', operation: { kind: 'stamps', atFaceValue: true } })).toMatchObject({ applicable: true, exempt: true, provision: 'article 261 C, 3° du CGI' })
    expect(vatExemption({ asOf: '2026-12-31', operation: { kind: 'stamps', atFaceValue: false } })).toMatchObject({ exempt: false })
    expect(vatExemption({ asOf: '2027-01-01', operation: { kind: 'stamps', atFaceValue: true } })).toMatchObject({ exempt: true, provision: 'article L. 213-123 du CIBS', invoiceMention: 'Exonération de TVA, article L. 213-123 du CIBS' })
    expect(vatExemption({ asOf: '2027-01-01', operation: { kind: 'stamps', atFaceValue: false } })).toMatchObject({ exempt: false })
    expect(vatExemption({ asOf: '2019-12-31', operation: { kind: 'stamps', atFaceValue: true } }).applicable).toBe(false)
  })
})

describe('CGI 219, IV', () => {
  it('is 19 % from 2023', () => {
    expect(article219IVRate({ asOf: '2023-01-01' })).toMatchObject({ applicable: true, rateBp: 1900 })
    expect(article219IVRate({ asOf: '2026-12-31' })).toMatchObject({ applicable: true, rateBp: 1900 })
    expect(article219IVRate({ asOf: '2022-12-31' }).applicable).toBe(false)
  })
})
