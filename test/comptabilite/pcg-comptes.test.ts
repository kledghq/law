import { describe, expect, it } from 'vitest'
import {
  bankBalances,
  badDebtAccount,
  conversionDifferenceAccount,
  depreciationAllowanceAccounts,
  disposalEntryAccounts,
  disposedAssetBookValue,
  dividendsPayableAccounts,
  otherOperatingIncomeAccount,
  pcgAccount,
  pcgAccountBefore2025,
  pcgAccountNumbers,
  purchaseInvoiceAccounts,
  resultAllocationAccounts,
  reversalAccounts,
  salesInvoiceAccounts,
  vatAccountsFor,
  vatSettlementAccounts,
  type VatAccountKind,
} from '../../src/api/comptabilite/pcg-comptes.js'
import { PCG_ACCOUNT_LIST, PCG_CLASSES } from '../../src/api/comptabilite/pcg-plan-de-comptes.js'

const TWO_POW_31 = 2 ** 31

describe('list of accounts (PCG art. 1121-1)', () => {
  it('holds the same numbers in Catala and in the labels, in the order of the text', () => {
    expect(pcgAccountNumbers('2026-01-01')).toEqual(PCG_ACCOUNT_LIST.map(([n]) => n))
    expect(PCG_ACCOUNT_LIST).toHaveLength(831)
    expect([...PCG_CLASSES.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('applies from fiscal years opened on 1 January 2025 (règlement ANC 2022-06, art. 27)', () => {
    expect(pcgAccountNumbers('2024-12-31')).toEqual([])
    expect(pcgAccount('512', '2024-12-31')).toEqual({ applicable: false, asOf: '2024-12-31' })
    expect(pcgAccount('512', '2025-01-01').applicable).toBe(true)
  })

  it('gives the label, class and parent of an account of the list', () => {
    const a = pcgAccount('44566', '2026-01-01')
    if (!a.applicable) throw new Error('applicable')
    expect(a).toMatchObject({
      inList: true,
      label: 'TVA sur autres biens et services',
      accountClass: 4,
      classLabel: 'COMPTES DE TIERS',
      parent: { number: '4456', label: "Taxes sur le chiffre d'affaires déductibles" },
      subdivisionAllowed: false,
      version: 'Consolidation2026',
    })
    expect(a.sources[0].label).toBe('PCG, art. 1121-1')
  })

  it('reads labels split by the page layout and ranges of the text', () => {
    const at = (n: string) => {
      const a = pcgAccount(n, '2026-01-01')
      return a.applicable ? a.label : null
    }
    expect(at('512')).toBe('Banques')
    expect(at('781')).toBe("Reprises sur amortissements, dépréciations et provisions (à inscrire dans les produits d'exploitation)")
    expect(at('472')).toBe("Comptes d'attente")
    expect(at('6037')).toBe('Variation des stocks de marchandises')
  })

  it('tells a subdivision the entity may open from a number outside the list (art. 1131-1)', () => {
    const pending = pcgAccount('44588', '2026-01-01')
    expect(pending).toMatchObject({ inList: false, label: null, parent: { number: '4458' }, subdivisionAllowed: true })
    expect(pcgAccount('44574', '2026-01-01')).toMatchObject({ inList: false, parent: { number: '4457' }, subdivisionAllowed: true })
    expect(pcgAccount('512001', '2026-01-01')).toMatchObject({ parent: { number: '512' }, subdivisionAllowed: true })
    expect(pcgAccount('401ACME', '2026-01-01')).toMatchObject({ inList: false, parent: { number: '401' }, subdivisionAllowed: true })
    expect(pcgAccount('9999', '2026-01-01')).toMatchObject({ inList: false, accountClass: null, parent: null, subdivisionAllowed: false })
    expect(pcgAccount('10', '2026-01-01')).toMatchObject({ inList: true, parent: null })
    expect(pcgAccount('88', '2026-01-01')).toMatchObject({ inList: false, accountClass: null })
  })

  it('knows the accounts Kledg posts to', () => {
    const inList = (n: string) => {
      const a = pcgAccount(n, '2026-01-01')
      return a.applicable && a.inList
    }
    for (const n of ['401', '404', '411', '4191', '4091', '238', '4452', '44551', '44562', '44566', '44567', '44571', '44583', '44581', '462', '657', '757', '6671', '7671', '6811', '658', '758', '1061', '1063', '1068', '110', '119', '120', '129', '1209', '457']) {
      expect(inList(n), n).toBe(true)
    }
    for (const n of ['44574', '44588', '44579', '44526']) expect(inList(n), n).toBe(false)
  })
})

describe('salesNature: goods or services by the labels of 70 (PCG art. 1121-1, 932-1)', () => {
  it('reads goods in 701 to 703 and 707, services in 704 to 706, 708 by operation, 709 by its subdivision', () => {
    const nature = (n: string) => {
      const a = pcgAccount(n, '2026-12-13')
      return a.applicable ? [a.salesNature, a.salesRebate] : null
    }
    expect(nature('701')).toEqual(['goods', false])
    expect(nature('7071')).toEqual(['goods', false])
    expect(nature('704')).toEqual(['services', false])
    expect(nature('705')).toEqual(['services', false])
    expect(nature('706100')).toEqual(['services', false])
    expect(nature('7083')).toEqual(['byOperation', false])
    expect(nature('70')).toEqual(['byOperation', false])
    expect(nature('7097')).toEqual(['goods', true])
    expect(nature('7096')).toEqual(['services', true])
    expect(nature('7098')).toEqual(['byOperation', true])
    expect(nature('512')).toEqual([null, false])
    expect(nature('6061')).toEqual([null, false])
  })

  it('reads the list of art. 932-1 for fiscal years opened from 2019 to 2024, nothing before', () => {
    expect(pcgAccount('706', '2025-01-01')).toMatchObject({ applicable: true, salesNature: 'services' })
    expect(pcgAccount('706', '2024-12-31').applicable).toBe(false)
    expect(pcgAccountBefore2025('707', '2024-12-31')).toMatchObject({ applicable: true, salesNature: 'goods', salesRebate: false })
    expect(pcgAccountBefore2025('7092', '2019-01-01')).toMatchObject({ applicable: true, salesNature: 'goods', salesRebate: true })
    expect(pcgAccountBefore2025('706', '2018-12-31').applicable).toBe(false)
  })
})

describe('vatAccountsFor (PCG art. 1214-44)', () => {
  it('gives 44563, VAT transferred by other entities, under 4456 on the debit side (list of art. 1121-1)', () => {
    expect(vatAccountsFor('transferredByOtherEntities')).toMatchObject({ account: { number: '4456' }, side: 'debit', subdivision: { number: '44563', label: 'TVA transférée par d\'autres entités' }, subdivisionFromList: true, subAccountToOpen: false })
  })

  it('gives the account, side and subdivision of each kind', () => {
    expect(vatAccountsFor('collected')).toMatchObject({ account: { number: '4457' }, side: 'credit', subdivision: { number: '44571' }, subdivisionFromList: true })
    expect(vatAccountsFor('deductibleFixedAssets')).toMatchObject({ account: { number: '4456' }, side: 'debit', subdivision: { number: '44562' }, subdivisionFromList: false })
    expect(vatAccountsFor('deductibleGoodsAndServices').subdivision?.number).toBe('44566')
    expect(vatAccountsFor('intraCommunityDue')).toMatchObject({ account: { number: '4452' }, side: 'credit', subdivision: null })
    expect(vatAccountsFor('toPay')).toMatchObject({ account: { number: '4455' }, subdivision: { number: '44551' } })
    expect(vatAccountsFor('creditCarriedForward').subdivision?.number).toBe('44567')
  })

  it('puts self-assessed VAT in sub-accounts of 4457 and 4456, not 4452', () => {
    expect(vatAccountsFor('reverseChargePayable')).toMatchObject({ account: { number: '4457' }, side: 'credit', subAccountToOpen: true })
    expect(vatAccountsFor('reverseChargeDeductible')).toMatchObject({ account: { number: '4456' }, side: 'debit', subAccountToOpen: true })
  })

  it('has no account of the list for VAT on receipts: 4458, a subdivision to open', () => {
    expect(vatAccountsFor('pending')).toMatchObject({ account: { number: '4458', label: "Taxes sur le chiffre d'affaires à régulariser ou en attente" }, side: null, subdivision: null })
  })

  it('names an account of the list for every kind', () => {
    const kinds: VatAccountKind[] = ['collected', 'collectedOtherTaxes', 'deductibleFixedAssets', 'deductibleGoodsAndServices', 'deductibleOtherTaxes', 'intraCommunityDue', 'reverseChargePayable', 'reverseChargeDeductible', 'transferredByOtherEntities', 'toPay', 'creditCarriedForward', 'pending', 'simplifiedRegimeInstalments', 'refundRequested']
    for (const k of kinds) expect(() => vatAccountsFor(k)).not.toThrow()
  })

  it('settles the period: debit 4457, credit 4456, credit 4455', () => {
    expect(vatSettlementAccounts()).toMatchObject({ debit: { number: '4457' }, credit: { number: '4456' }, toPay: { number: '4455' } })
  })
})

describe('purchaseInvoiceAccounts and salesInvoiceAccounts (PCG art. 1214-40, 1214-41)', () => {
  it('uses 401 for goods and services, 404 for fixed assets', () => {
    expect(purchaseInvoiceAccounts('goodsOrServices')).toMatchObject({ supplier: { number: '401' }, counterpart: 'class6', recoverableTaxes: { number: '4456' }, advancesAtYearEnd: null })
    expect(purchaseInvoiceAccounts('tangibleAsset')).toMatchObject({ supplier: { number: '404' }, counterpart: 'fixedAssets', advancesPaid: { number: '4091' }, advancesAtYearEnd: { number: '238' } })
    expect(purchaseInvoiceAccounts('intangibleAsset').advancesAtYearEnd?.number).toBe('237')
  })

  it('debits 411 and credits 70 and 4457 on a sale', () => {
    expect(salesInvoiceAccounts()).toMatchObject({ customer: { number: '411' }, sales: { number: '70' }, collectedTaxes: { number: '4457' }, advancesReceived: { number: '4191' }, notYetInvoiced: { number: '418' } })
  })

  it('gives the sides of an invoice and, where the text says them, of a credit note', () => {
    const invoice = { supplier: 'credit', counterpart: 'debit', recoverableTaxes: 'debit' }
    expect(purchaseInvoiceAccounts('goodsOrServices').sides).toEqual({ invoice, creditNote: { supplier: 'debit', counterpart: 'credit', recoverableTaxes: null } })
    expect(purchaseInvoiceAccounts('tangibleAsset', { fiscalYearStart: '2026-12-13' })).toMatchObject({ version: 'Consolidation2026', sides: { invoice, creditNote: { supplier: null, counterpart: null, recoverableTaxes: null } } })
    expect(salesInvoiceAccounts({ fiscalYearStart: '2026-12-13' }).sides).toEqual({
      invoice: { customer: 'debit', sales: 'credit', collectedTaxes: 'credit' },
      creditNote: { customer: 'credit', sales: 'debit', collectedTaxes: null },
    })
    expect(purchaseInvoiceAccounts('tangibleAsset', { fiscalYearStart: '2024-12-31' }).sides?.creditNote).toEqual({ supplier: null, counterpart: null, recoverableTaxes: null })
    expect(salesInvoiceAccounts({ fiscalYearStart: '2024-12-31' }).sides?.creditNote.collectedTaxes).toBeNull()
  })

  it('reads art. 944-40 and 944-41 for fiscal years opened from 2019 to 2024, nothing before', () => {
    expect(purchaseInvoiceAccounts('goodsOrServices', { fiscalYearStart: '2025-01-01' }).version).toBe('Consolidation2026')
    const y2024 = purchaseInvoiceAccounts('goodsOrServices', { fiscalYearStart: '2024-12-31' })
    expect(y2024).toMatchObject({ version: 'Consolidation2019', sides: { invoice: { supplier: 'credit' }, creditNote: { supplier: 'debit' } } })
    expect(y2024.sources.map((s) => s.label)).toContain('PCG, art. 944-40 (consolidation of 1 January 2019)')
    expect(salesInvoiceAccounts({ fiscalYearStart: '2019-01-01' })).toMatchObject({ version: 'Consolidation2019', sides: { creditNote: { customer: 'credit', sales: 'debit' } } })
    expect(purchaseInvoiceAccounts('goodsOrServices', { fiscalYearStart: '2018-12-31' })).toMatchObject({ version: null, sides: null })
    expect(salesInvoiceAccounts({ fiscalYearStart: '2018-12-31' }).sides).toBeNull()
  })
})

describe('disposal (PCG art. 1214-46, 1221-65, 1222-75)', () => {
  it('books an intangible or tangible asset through 462, 757 and 657', () => {
    expect(disposalEntryAccounts({ asset: 'intangibleOrTangible' })).toMatchObject({ receivable: { number: '462' }, price: { number: '757' }, exit: { number: '657' }, asset: null, depreciationDeducted: true, net: false })
    expect(disposalEntryAccounts({ asset: 'financial' })).toMatchObject({ price: { number: '7671' }, exit: { number: '6671' }, depreciationDeducted: false })
  })

  it('books portfolio and marketable securities net, by gain or loss', () => {
    expect(disposalEntryAccounts({ asset: 'portfolioSecurities', gain: true })).toMatchObject({ price: { number: '7672' }, exit: { number: '7672' }, asset: { number: '273' }, net: true })
    expect(disposalEntryAccounts({ asset: 'marketableSecurities', gain: false })).toMatchObject({ receivable: { number: '465' }, price: { number: '6673' }, asset: { number: '50' } })
  })

  it('debits 657 with the gross value less depreciation, above 2^31 cents', () => {
    expect(disposedAssetBookValue({ grossCents: 3 * TWO_POW_31, depreciationCents: TWO_POW_31 })).toMatchObject({ account: { number: '657' }, bookValueCents: 2 * TWO_POW_31, assetCreditCents: 3 * TWO_POW_31 })
  })

  it('puts an insurance indemnity for total destruction or theft in 757', () => {
    expect(otherOperatingIncomeAccount('insuranceTotalLossOrTheft').account.number).toBe('757')
    expect(otherOperatingIncomeAccount('insuranceOtherClaim').account.number).toBe('7587')
    expect(otherOperatingIncomeAccount('disposalPrice').counterpart?.number).toBe('462')
  })

  it('books habitual bad debts in 6541 or 6544', () => {
    expect(badDebtAccount({ habitual: true, currentYear: true }).account?.number).toBe('6541')
    expect(badDebtAccount({ habitual: true, currentYear: false }).account?.number).toBe('6544')
    expect(badDebtAccount({ habitual: false, currentYear: true }).account).toBeNull()
  })
})

describe('depreciation allowances and reversals (PCG art. 1212-28, 1221-68, 1222-78)', () => {
  it('debits 6811 and credits 28 for operating depreciation', () => {
    expect(depreciationAllowanceAccounts({ element: 'depreciation', level: 'operating' })).toMatchObject({ debit: { number: '681' }, debitSubdivision: { number: '6811' }, credit: { number: '28' } })
    expect(depreciationAllowanceAccounts({ element: 'depreciation', level: 'exceptional' })).toMatchObject({ debit: { number: '687' }, debitSubdivision: { number: '6871' } })
  })

  it('books derogatory depreciation through 6872 and 145, reversed by 7872', () => {
    expect(depreciationAllowanceAccounts({ element: 'derogatoryDepreciation', level: 'exceptional' })).toMatchObject({ debit: { number: '6872' }, debitSubdivision: { number: '68725' }, credit: { number: '145' } })
    expect(reversalAccounts({ element: 'derogatoryDepreciation', level: 'exceptional' })).toMatchObject({ credit: { number: '7872' }, creditSubdivision: { number: '78725' }, debit: { number: '145' } })
  })

  it('leaves the credited account of an impairment to the item', () => {
    expect(depreciationAllowanceAccounts({ element: 'impairment', level: 'financial' })).toMatchObject({ debit: { number: '686' }, credit: null })
    expect(reversalAccounts({ element: 'provision', level: 'operating' })).toMatchObject({ credit: { number: '781' }, debit: null })
  })
})

describe('bankBalances (PCG art. 1215-51)', () => {
  it('does not offset debit and credit balances', () => {
    expect(bankBalances([3 * TWO_POW_31, -150_000, 0, 25_000])).toMatchObject({ account: { number: '512' }, debitBalancesCents: 3 * TWO_POW_31 + 25_000, creditBalancesCents: 150_000 })
  })
})

describe('resultAllocationAccounts (PCG art. 1211-10 to 1211-12, 1214-45)', () => {
  it('gives the accounts of a company allocating a profit', () => {
    const r = resultAllocationAccounts({ form: 'company', profit: true })
    expect(r.result.number).toBe('120')
    expect(r.unallocated.number).toBe('110')
    expect(r.reserves.legal.number).toBe('1061')
    expect(r.reserves.statutory.number).toBe('1063')
    expect(r.reserves.other.number).toBe('1068')
    expect(r.dividendsPayable.number).toBe('457')
    expect(r.dividendsFromRetainedEarnings.number).toBe('11')
    expect(r.dividendsFromReserves.number).toBe('106')
    expect(r.interimDividends.number).toBe('1209')
    expect(r.resultPendingAllocation).toBe('88')
  })

  it('sends a loss to 119, or to 11 when not subdivided, and a sole proprietor to 101', () => {
    expect(resultAllocationAccounts({ form: 'company', profit: false }).unallocated.number).toBe('119')
    expect(resultAllocationAccounts({ form: 'company', profit: false, uses120And129: false, retainedEarningsSplit: false })).toMatchObject({ result: { number: '12' }, unallocated: { number: '11' } })
    expect(resultAllocationAccounts({ form: 'soleProprietorship', profit: true }).unallocated.number).toBe('101')
  })

  it('refuses dividends from reserves whose distribution is forbidden', () => {
    expect(dividendsPayableAccounts({ from: 'reserves', distributionForbidden: true }).allowed).toBe(false)
    expect(dividendsPayableAccounts({ from: 'reserves' })).toMatchObject({ allowed: true, credit: { number: '457' }, debit: { number: '106' } })
  })
})

describe('conversionDifferenceAccount (PCG art. 420-8)', () => {
  it('puts unrealised losses in 476 and gains in 477, never cash', () => {
    expect(conversionDifferenceAccount({ item: 'receivable', increase: false })).toMatchObject({ account: { number: '476' }, subdivision: { number: '4761' } })
    expect(conversionDifferenceAccount({ item: 'debt', increase: false })).toMatchObject({ account: { number: '477' }, subdivision: { number: '4772' } })
    expect(conversionDifferenceAccount({ item: 'cash', increase: true })).toMatchObject({ conversionDifference: false, account: null })
  })
})
