import { describe, expect, it } from 'vitest'
import { lowValueAsset } from '../../src/api/comptabilite/pcg.js'
import {
  accountNumber,
  accountsPresentation,
  acquisitionCost,
  assetImpairment,
  balanceSheetTotals,
  closingLiability,
  currentValue,
  debtMaturity,
  depreciationPlanRevision,
  entryRecordingDate,
  entryValuation,
  foreignCashClosing,
  foreignCurrencyClosing,
  impairmentMovement,
  impairmentTest,
  investmentGrantTransfer,
  liabilityRecognition,
  majorMaintenanceComponent,
  netBookValue,
  periodClosingDeadline,
  receivableMaturity,
  relatedPartyTransactions,
} from '../../src/api/comptabilite/pcg.js'

const TWO_POW_31 = 2 ** 31
const eur = (n: number) => Math.round(n * 100)

describe('entryValuation (PCG art. 213-1)', () => {
  it('gives the basis by the way the asset entered', () => {
    expect(entryValuation({ mode: 'purchase' }).basis).toBe('acquisitionCost')
    expect(entryValuation({ mode: 'production' }).basis).toBe('productionCost')
    expect(entryValuation({ mode: 'gift' }).basis).toBe('marketValue')
    expect(entryValuation({ mode: 'exchange' }).basis).toBe('marketValue')
  })

  it('does not apply to assets constantly renewed', () => {
    expect(entryValuation({ mode: 'purchase' }).applicable).toBe(true)
    expect(entryValuation({ mode: 'purchase', constantlyRenewed: true }).applicable).toBe(false)
    expect(entryValuation({ mode: 'purchase' }).sources[0].label).toBe('PCG, art. 213-1')
  })
})

describe('acquisitionCost (PCG art. 213-8)', () => {
  it('adds the elements of the cost, fees attached by default', () => {
    const r = acquisitionCost({
      purchasePriceCents: eur(100_000),
      nonRecoverableTaxesCents: eur(2_000),
      discountsCents: eur(5_000),
      directlyAttributableCents: eur(3_000),
      trainingCents: eur(1_000),
      acquisitionFeesCents: eur(8_000),
      dismantlingCents: eur(4_000),
      borrowingCostsCents: eur(500),
    })
    // Training is expensed unless the option is taken; acquisition fees follow the reference method
    expect(r.costCents).toBe(eur(112_500))
    expect(r.expensedCents).toBe(eur(1_000))
  })

  it('takes each option separately', () => {
    const base = { purchasePriceCents: eur(10_000), trainingCents: eur(300), acquisitionFeesCents: eur(700) }
    expect(acquisitionCost({ ...base, trainingCapitalised: true, acquisitionFeesCapitalised: false })).toMatchObject({ costCents: eur(10_300), expensedCents: eur(700) })
    expect(acquisitionCost({ ...base, trainingCapitalised: false, acquisitionFeesCapitalised: false })).toMatchObject({ costCents: eur(10_000), expensedCents: eur(1_000) })
    expect(acquisitionCost({ ...base, trainingCapitalised: true, acquisitionFeesCapitalised: true })).toMatchObject({ costCents: eur(11_000), expensedCents: 0 })
  })

  it('handles amounts above 2^31 cents and refuses fractions of a cent', () => {
    const r = acquisitionCost({ purchasePriceCents: TWO_POW_31 + 1, acquisitionFeesCents: TWO_POW_31 })
    expect(r.costCents).toBe(2 * TWO_POW_31 + 1)
    expect(() => acquisitionCost({ purchasePriceCents: 10.5 })).toThrow(RangeError)
  })
})

describe('netBookValue, currentValue (PCG art. 214-6)', () => {
  it('subtracts depreciation and impairments from the gross value', () => {
    expect(netBookValue({ grossCents: eur(30_000), depreciationCents: eur(6_000), impairmentCents: eur(1_000) }).netBookValueCents).toBe(eur(23_000))
    expect(netBookValue({ grossCents: 3 * TWO_POW_31, depreciationCents: TWO_POW_31 }).netBookValueCents).toBe(2 * TWO_POW_31)
  })

  it('takes the higher of the market value and the value in use', () => {
    expect(currentValue({ marketValueCents: eur(8_000), valueInUseCents: eur(9_500) }).currentValueCents).toBe(eur(9_500))
    expect(currentValue({ marketValueCents: eur(9_500.01), valueInUseCents: eur(9_500) }).currentValueCents).toBe(eur(9_500.01))
    expect(currentValue({ marketValueCents: eur(9_500), valueInUseCents: eur(9_500) }).currentValueCents).toBe(eur(9_500))
  })
})

describe('impairmentTest (PCG art. 214-15)', () => {
  it('is due on an indication of loss, and every year for goodwill with an unlimited life', () => {
    expect(impairmentTest({ indicationOfLoss: false }).required).toBe(false)
    expect(impairmentTest({ indicationOfLoss: true })).toMatchObject({ required: true, level: 'asset' })
    expect(impairmentTest({ indicationOfLoss: false, goodwillWithUnlimitedLife: true }).required).toBe(true)
  })

  it('tests the group of assets when the asset alone cannot be valued', () => {
    expect(impairmentTest({ indicationOfLoss: true, currentValueOfAssetDeterminable: false }).level).toBe('assetGroup')
  })
})

describe('assetImpairment (PCG art. 214-17)', () => {
  it('brings the net book value down to the current value', () => {
    expect(assetImpairment({ netBookValueBeforeImpairmentCents: eur(60_000), currentValueCents: eur(45_000), depreciable: true })).toMatchObject({
      impairmentCents: eur(15_000),
      netBookValueCents: eur(45_000),
      depreciableBaseRevised: true,
    })
  })

  it('books nothing when the current value is not below the net book value', () => {
    expect(assetImpairment({ netBookValueBeforeImpairmentCents: eur(60_000), currentValueCents: eur(60_000), depreciable: true })).toMatchObject({ impairmentCents: 0, depreciableBaseRevised: false })
    expect(assetImpairment({ netBookValueBeforeImpairmentCents: eur(60_000), currentValueCents: eur(59_999.99), depreciable: false })).toMatchObject({ impairmentCents: 1, depreciableBaseRevised: false })
  })

  it('handles amounts above 2^31 cents', () => {
    expect(assetImpairment({ netBookValueBeforeImpairmentCents: 3 * TWO_POW_31, currentValueCents: TWO_POW_31, depreciable: true }).impairmentCents).toBe(2 * TWO_POW_31)
  })
})

describe('impairmentMovement (PCG art. 214-19)', () => {
  it('charges or reverses the difference', () => {
    expect(impairmentMovement({ bookedCents: eur(15_000), requiredCents: eur(4_000), goodwill: false })).toMatchObject({ chargeCents: 0, reversalCents: eur(11_000), reversalRefused: false })
    expect(impairmentMovement({ bookedCents: eur(4_000), requiredCents: eur(15_000), goodwill: false })).toMatchObject({ chargeCents: eur(11_000), reversalCents: 0 })
    expect(impairmentMovement({ bookedCents: eur(4_000), requiredCents: eur(4_000), goodwill: false })).toMatchObject({ chargeCents: 0, reversalCents: 0, reversalRefused: false })
  })

  it('never reverses an impairment of goodwill, but still charges it', () => {
    expect(impairmentMovement({ bookedCents: eur(15_000), requiredCents: 0, goodwill: true })).toMatchObject({ chargeCents: 0, reversalCents: 0, reversalRefused: true })
    expect(impairmentMovement({ bookedCents: 0, requiredCents: 2 * TWO_POW_31, goodwill: true })).toMatchObject({ chargeCents: 2 * TWO_POW_31, reversalRefused: false })
  })
})

describe('majorMaintenanceComponent (PCG art. 214-10)', () => {
  it('is a component when no provision was booked, and then rules the provision out', () => {
    expect(majorMaintenanceComponent({ multiYearProgramme: true, provisionBooked: false })).toMatchObject({ separateComponent: true, provisionExcluded: true })
    expect(majorMaintenanceComponent({ multiYearProgramme: true, provisionBooked: true })).toMatchObject({ separateComponent: false, provisionExcluded: false })
    expect(majorMaintenanceComponent({ multiYearProgramme: false, provisionBooked: false }).separateComponent).toBe(false)
    expect(majorMaintenanceComponent({ multiYearProgramme: true, provisionBooked: false, recognitionConditionsMet: false }).separateComponent).toBe(false)
  })
})

describe('depreciationPlanRevision (PCG art. 214-14)', () => {
  it('revises the plan on a change of use or an impairment, for the future only', () => {
    const r = depreciationPlanRevision({ significantChangeOfUse: false, impairmentBookedOrReversed: true, grossCents: eur(100_000), depreciationCents: eur(40_000), impairmentCents: eur(15_000) })
    expect(r).toMatchObject({ revised: true, remainingDepreciableCents: eur(45_000) })
    expect(depreciationPlanRevision({ significantChangeOfUse: true, impairmentBookedOrReversed: false, grossCents: eur(50_000), residualCents: eur(5_000), depreciationCents: eur(20_000) })).toMatchObject({
      revised: true,
      remainingDepreciableCents: eur(25_000),
    })
  })

  it('leaves nothing to depreciate below zero', () => {
    expect(depreciationPlanRevision({ significantChangeOfUse: false, impairmentBookedOrReversed: false, grossCents: eur(1_000), depreciationCents: eur(1_000), impairmentCents: eur(200) })).toMatchObject({
      revised: false,
      remainingDepreciableCents: 0,
    })
  })
})

describe('investmentGrantTransfer (PCG art. 312-1)', () => {
  it('follows the depreciation of the financed asset', () => {
    const r = investmentGrantTransfer({ amountCents: eur(10_000), asset: { depreciableBaseCents: eur(40_000), depreciationCents: eur(12_000) } })
    expect(r).toMatchObject({ method: 'assetDepreciation', cumulativeCents: eur(3_000) })
    expect(investmentGrantTransfer({ amountCents: eur(10_000), asset: { depreciableBaseCents: eur(40_000), depreciationCents: 0 } }).cumulativeCents).toBe(0)
    expect(investmentGrantTransfer({ amountCents: eur(10_000), asset: { depreciableBaseCents: eur(40_000), depreciationCents: eur(40_000) } }).cumulativeCents).toBe(eur(10_000))
    expect(investmentGrantTransfer({ amountCents: eur(10_000), asset: { depreciableBaseCents: eur(40_000), depreciationCents: eur(41_000) } }).cumulativeCents).toBe(eur(10_000))
  })

  it('rounds to the nearest cent, half up', () => {
    expect(investmentGrantTransfer({ amountCents: eur(1_000), asset: { depreciableBaseCents: eur(3_000), depreciationCents: eur(2_000) } }).cumulativeCents).toBe(66_667)
    expect(investmentGrantTransfer({ amountCents: 1, asset: { depreciableBaseCents: 2, depreciationCents: 1 } }).cumulativeCents).toBe(1)
  })

  it('spreads over the years of inalienability, or by tenths without a clause', () => {
    expect(investmentGrantTransfer({ amountCents: eur(20_000), asset: null, inalienabilityYears: 8, yearsElapsed: 3 })).toMatchObject({ method: 'inalienability', cumulativeCents: eur(7_500) })
    expect(investmentGrantTransfer({ amountCents: eur(20_000), asset: null, inalienabilityYears: null, yearsElapsed: 1 })).toMatchObject({ method: 'tenths', cumulativeCents: eur(2_000) })
    expect(investmentGrantTransfer({ amountCents: eur(20_000), asset: null, inalienabilityYears: null, yearsElapsed: 10 }).cumulativeCents).toBe(eur(20_000))
    expect(investmentGrantTransfer({ amountCents: eur(20_000), asset: null, inalienabilityYears: null, yearsElapsed: 11 }).cumulativeCents).toBe(eur(20_000))
    expect(investmentGrantTransfer({ amountCents: eur(20_000), asset: null, inalienabilityYears: null, yearsElapsed: 0 }).cumulativeCents).toBe(0)
  })

  it('handles amounts above 2^31 cents', () => {
    expect(investmentGrantTransfer({ amountCents: 4 * TWO_POW_31, asset: { depreciableBaseCents: 8 * TWO_POW_31, depreciationCents: 2 * TWO_POW_31 } }).cumulativeCents).toBe(TWO_POW_31)
    expect(investmentGrantTransfer({ amountCents: 10 * TWO_POW_31, asset: null, inalienabilityYears: null, yearsElapsed: 3 }).cumulativeCents).toBe(3 * TWO_POW_31)
  })
})

describe('liabilityRecognition, closingLiability (PCG art. 322-1, 322-2)', () => {
  const yes = { obligationToThirdParty: true, outflowProbableOrCertain: true, equivalentConsiderationExpected: false }

  it('needs an obligation, a probable outflow and no equivalent consideration', () => {
    expect(liabilityRecognition(yes).recognised).toBe(true)
    expect(liabilityRecognition({ ...yes, obligationToThirdParty: false }).recognised).toBe(false)
    expect(liabilityRecognition({ ...yes, outflowProbableOrCertain: false }).recognised).toBe(false)
    expect(liabilityRecognition({ ...yes, equivalentConsiderationExpected: true }).recognised).toBe(false)
  })

  it('reserves the cases of art. 322-4 and 322-13', () => {
    expect(liabilityRecognition({ ...yes, amountNotMeasurable: true }).recognised).toBe(false)
    expect(liabilityRecognition({ ...yes, pensionNotProvided: true }).recognised).toBe(false)
  })

  it('requires the obligation to exist on the closing day', () => {
    const at = (obligationDate: string) => closingLiability({ closingDate: '2025-12-31', obligationDate, outflowProbableOrCertain: true, equivalentConsiderationExpected: false })
    expect(at('2025-12-31')).toMatchObject({ obligationExistsAtClosing: true, recognised: true })
    expect(at('2026-01-01')).toMatchObject({ obligationExistsAtClosing: false, recognised: false })
    expect(() => at('2025-02-30')).toThrow(RangeError)
  })
})

describe('foreignCurrencyClosing (PCG art. 420-5)', () => {
  it('books an unrealised loss on the asset side, with a provision', () => {
    const r = foreignCurrencyClosing({ kind: 'receivable', foreignAmount: '1000', closingRate: '0.90', bookedCents: eur(950) })
    expect(r).toMatchObject({ convertedCents: eur(900), difference: 'unrealisedLoss', assetDifferenceCents: eur(50), liabilityDifferenceCents: 0, provisionCents: eur(50) })
    const debt = foreignCurrencyClosing({ kind: 'debt', foreignAmount: '1000', closingRate: '0.98', bookedCents: eur(950) })
    expect(debt).toMatchObject({ difference: 'unrealisedLoss', assetDifferenceCents: eur(30), provisionCents: eur(30) })
  })

  it('books an unrealised gain on the liability side, without a provision', () => {
    expect(foreignCurrencyClosing({ kind: 'receivable', foreignAmount: '1000', closingRate: '0.98', bookedCents: eur(950) })).toMatchObject({
      difference: 'unrealisedGain',
      assetDifferenceCents: 0,
      liabilityDifferenceCents: eur(30),
      provisionCents: 0,
    })
    expect(foreignCurrencyClosing({ kind: 'debt', foreignAmount: '1000', closingRate: '0.90', bookedCents: eur(950) })).toMatchObject({ difference: 'unrealisedGain', liabilityDifferenceCents: eur(50) })
  })

  it('rounds the converted amount to the nearest cent', () => {
    // 123.45 x 0.8765 = 108.203925
    expect(foreignCurrencyClosing({ kind: 'receivable', foreignAmount: '123.45', closingRate: '0.8765', bookedCents: 10_820 })).toMatchObject({ convertedCents: 10_820, difference: 'none' })
    // 0.5 cent rounds up
    expect(foreignCurrencyClosing({ kind: 'receivable', foreignAmount: '1', closingRate: '0.005', bookedCents: 0 }).convertedCents).toBe(1)
  })

  it('handles amounts above 2^31 cents and refuses malformed decimals', () => {
    const r = foreignCurrencyClosing({ kind: 'debt', foreignAmount: '40000000', closingRate: '0.925', bookedCents: eur(36_000_000) })
    expect(r).toMatchObject({ convertedCents: eur(37_000_000), assetDifferenceCents: eur(1_000_000) })
    expect(() => foreignCurrencyClosing({ kind: 'debt', foreignAmount: '1 000', closingRate: '0.9', bookedCents: 0 })).toThrow(RangeError)
    expect(() => foreignCurrencyClosing({ kind: 'debt', foreignAmount: '1000', closingRate: '0,9', bookedCents: 0 })).toThrow(RangeError)
    expect(() => foreignCurrencyClosing({ kind: 'debt', foreignAmount: '-5', closingRate: '0.9', bookedCents: 0 })).toThrow(RangeError)
  })
})

describe('foreignCashClosing (PCG art. 420-7)', () => {
  it('takes the difference to the result', () => {
    expect(foreignCashClosing({ foreignAmount: '10000', spotRate: '0.95', bookedCents: eur(9_200) })).toMatchObject({ convertedCents: eur(9_500), exchangeGainCents: eur(300), exchangeLossCents: 0, inResult: true })
    expect(foreignCashClosing({ foreignAmount: '50000000', spotRate: '0.90', bookedCents: eur(46_000_000) })).toMatchObject({ exchangeGainCents: 0, exchangeLossCents: eur(1_000_000) })
  })

  it('leaves a hedged position out', () => {
    expect(foreignCashClosing({ foreignAmount: '10000', spotRate: '0.95', bookedCents: eur(9_200), hedged: true })).toMatchObject({ exchangeGainCents: 0, exchangeLossCents: 0, inResult: false })
  })
})

describe('accountsPresentation (PCG art. 811-5)', () => {
  it('opens the abridged system to micro and small companies, the simplified income statement to medium ones', () => {
    expect(accountsPresentation({ category: 'micro' })).toMatchObject({ abridgedSystemAllowed: true, simplifiedIncomeStatementAllowed: false, baseSystemAllowed: true })
    expect(accountsPresentation({ category: 'small' })).toMatchObject({ abridgedSystemAllowed: true, simplifiedIncomeStatementAllowed: false })
    expect(accountsPresentation({ category: 'medium' })).toMatchObject({ abridgedSystemAllowed: false, simplifiedIncomeStatementAllowed: true })
    expect(accountsPresentation({ category: 'large' })).toMatchObject({ abridgedSystemAllowed: false, simplifiedIncomeStatementAllowed: false, baseSystemAllowed: true })
  })
})

describe('balanceSheetTotals (PCG art. 821-1)', () => {
  const zero = {
    uncalledCapitalCents: 0,
    formationCostsCents: 0,
    fixedAssetsCents: 0,
    currentAssetsCents: 0,
    loanIssueCostsCents: 0,
    loanRedemptionPremiumsCents: 0,
    conversionDifferencesAssetCents: 0,
    equityCents: 0,
    otherEquityCents: 0,
    provisionsCents: 0,
    debtsCents: 0,
    conversionDifferencesLiabilityCents: 0,
  }

  it('adds the seven headings of the assets and the five of the liabilities', () => {
    const r = balanceSheetTotals({
      uncalledCapitalCents: 1,
      formationCostsCents: 2,
      fixedAssetsCents: 4,
      currentAssetsCents: 8,
      loanIssueCostsCents: 16,
      loanRedemptionPremiumsCents: 32,
      conversionDifferencesAssetCents: 64,
      equityCents: 100,
      otherEquityCents: 20,
      provisionsCents: 3,
      debtsCents: 3,
      conversionDifferencesLiabilityCents: 1,
    })
    expect(r).toMatchObject({ totalAssetsCents: 127, totalLiabilitiesCents: 127, balanced: true })
  })

  it('sees a difference of one cent, negative equity and amounts above 2^31 cents', () => {
    expect(balanceSheetTotals({ ...zero, fixedAssetsCents: eur(15_000), equityCents: eur(-2_000), debtsCents: eur(16_999.99) })).toMatchObject({
      totalAssetsCents: eur(15_000),
      totalLiabilitiesCents: eur(14_999.99),
      balanced: false,
    })
    expect(balanceSheetTotals({ ...zero, fixedAssetsCents: 2 * TWO_POW_31, currentAssetsCents: TWO_POW_31, equityCents: 3 * TWO_POW_31 })).toMatchObject({ totalAssetsCents: 3 * TWO_POW_31, balanced: true })
  })
})

describe('receivableMaturity, debtMaturity (PCG art. 832-9, 832-15)', () => {
  it('counts the anniversary of the closing within one year', () => {
    expect(receivableMaturity({ closingDate: '2025-12-31', dueDate: '2026-12-31', grossCents: 1200 })).toMatchObject({ withinOneYearCents: 1200, overOneYearCents: 0 })
    expect(receivableMaturity({ closingDate: '2025-12-31', dueDate: '2027-01-01', grossCents: 1200 })).toMatchObject({ withinOneYearCents: 0, overOneYearCents: 1200 })
    expect(receivableMaturity({ closingDate: '2025-08-31', dueDate: '2026-08-31', grossCents: 1200 }).withinOneYearCents).toBe(1200)
    expect(receivableMaturity({ closingDate: '2025-08-31', dueDate: '2026-09-01', grossCents: 1200 }).overOneYearCents).toBe(1200)
  })

  it('takes 28 February as the anniversary of a closing on 29 February', () => {
    expect(receivableMaturity({ closingDate: '2024-02-29', dueDate: '2025-02-28', grossCents: 500 }).withinOneYearCents).toBe(500)
    expect(receivableMaturity({ closingDate: '2024-02-29', dueDate: '2025-03-01', grossCents: 500 }).overOneYearCents).toBe(500)
    expect(debtMaturity({ closingDate: '2024-02-29', dueDate: '2029-02-28', grossCents: 700 }).oneToFiveYearsCents).toBe(700)
    expect(debtMaturity({ closingDate: '2024-02-29', dueDate: '2029-03-01', grossCents: 700 }).overFiveYearsCents).toBe(700)
    // A closing on 28 February of the year before a leap year: 29 February is past the anniversary
    expect(receivableMaturity({ closingDate: '2023-02-28', dueDate: '2024-02-29', grossCents: 500 }).overOneYearCents).toBe(500)
  })

  it('splits debts at one year and at five years', () => {
    const at = (dueDate: string) => debtMaturity({ closingDate: '2025-12-31', dueDate, grossCents: 2 * TWO_POW_31 })
    expect(at('2025-06-30')).toMatchObject({ withinOneYearCents: 2 * TWO_POW_31, oneToFiveYearsCents: 0, overFiveYearsCents: 0 })
    expect(at('2026-12-31')).toMatchObject({ withinOneYearCents: 2 * TWO_POW_31, oneToFiveYearsCents: 0, overFiveYearsCents: 0 })
    expect(at('2027-01-01')).toMatchObject({ withinOneYearCents: 0, oneToFiveYearsCents: 2 * TWO_POW_31, overFiveYearsCents: 0 })
    expect(at('2030-12-31')).toMatchObject({ withinOneYearCents: 0, oneToFiveYearsCents: 2 * TWO_POW_31, overFiveYearsCents: 0 })
    expect(at('2031-01-01')).toMatchObject({ withinOneYearCents: 0, oneToFiveYearsCents: 0, overFiveYearsCents: 2 * TWO_POW_31 })
  })
})

describe('relatedPartyTransactions (PCG art. 834-2)', () => {
  const t = { transactionSignificant: true, normalMarketConditions: false }

  it('applies to sociétés anonymes that are small or under the simplified regime', () => {
    expect(relatedPartyTransactions({ societeAnonyme: true, smallCompany: true, simplifiedRegime: false, ...t })).toMatchObject({ applicable: true, toDisclose: true })
    expect(relatedPartyTransactions({ societeAnonyme: true, smallCompany: false, simplifiedRegime: true, ...t })).toMatchObject({ applicable: true, toDisclose: true })
    expect(relatedPartyTransactions({ societeAnonyme: true, smallCompany: false, simplifiedRegime: false, ...t })).toMatchObject({ applicable: false, toDisclose: false })
    expect(relatedPartyTransactions({ societeAnonyme: false, smallCompany: true, simplifiedRegime: true, ...t })).toMatchObject({ applicable: false, toDisclose: false })
  })

  it('lists only significant transactions outside normal market conditions', () => {
    const sa = { societeAnonyme: true, smallCompany: true, simplifiedRegime: false }
    expect(relatedPartyTransactions({ ...sa, transactionSignificant: false, normalMarketConditions: false }).toDisclose).toBe(false)
    expect(relatedPartyTransactions({ ...sa, transactionSignificant: true, normalMarketConditions: true }).toDisclose).toBe(false)
  })
})

describe('periodClosingDeadline, entryRecordingDate (PCG art. 1031-4)', () => {
  it('closes a period before the next one expires', () => {
    // January 2024 is closed on 29 February 2024 at the latest
    expect(periodClosingDeadline({ nextPeriodEnd: '2024-02-29', closedOn: '2024-02-29' })).toMatchObject({ lastDay: '2024-02-29', inTime: true })
    expect(periodClosingDeadline({ nextPeriodEnd: '2024-02-29', closedOn: '2024-03-01' }).inTime).toBe(false)
    expect(periodClosingDeadline({ nextPeriodEnd: '2025-09-30', closedOn: '2025-09-01' }).inTime).toBe(true)
  })

  it('records an operation of a closed period on the first open day', () => {
    expect(entryRecordingDate({ operationDate: '2025-08-31', firstOpenDay: '2025-09-01' })).toMatchObject({ recordedOn: '2025-09-01', occurrenceDateRequired: true })
    expect(entryRecordingDate({ operationDate: '2025-09-01', firstOpenDay: '2025-09-01' })).toMatchObject({ recordedOn: '2025-09-01', occurrenceDateRequired: false })
    expect(entryRecordingDate({ operationDate: '2025-10-15', firstOpenDay: '2025-09-01' })).toMatchObject({ recordedOn: '2025-10-15', occurrenceDateRequired: false })
  })
})

describe('accountNumber (PCG art. 1111-1, 1131-2 to 1131-4)', () => {
  it('reads the class', () => {
    expect(accountNumber('101')).toMatchObject({ accountClass: 1, inFramework: true, kind: 'balanceSheet' })
    expect(accountNumber('512')).toMatchObject({ accountClass: 5, kind: 'balanceSheet' })
    expect(accountNumber('606')).toMatchObject({ accountClass: 6, kind: 'incomeStatement' })
    expect(accountNumber('706')).toMatchObject({ accountClass: 7, kind: 'incomeStatement' })
    expect(accountNumber('801')).toMatchObject({ accountClass: 8, kind: 'special' })
  })

  it('has no class 9 and no class 0', () => {
    expect(accountNumber('921')).toMatchObject({ accountClass: 9, inFramework: false, kind: null, ending: 'none' })
    expect(accountNumber('012')).toMatchObject({ accountClass: 0, inFramework: false, kind: null })
    expect(accountNumber('A12')).toMatchObject({ accountClass: null, inFramework: false })
    expect(() => accountNumber('')).toThrow(RangeError)
  })

  it('reads two-digit accounts', () => {
    expect(accountNumber('41').ending).toBe('grouping')
    expect(accountNumber('28').ending).toBe('depreciation')
    expect(accountNumber('29').ending).toBe('impairment')
    expect(accountNumber('39').ending).toBe('impairment')
    expect(accountNumber('49').ending).toBe('impairment')
    expect(accountNumber('59').ending).toBe('impairment')
    expect(accountNumber('69').ending).toBe('none')
    expect(accountNumber('10').ending).toBe('none')
    expect(accountNumber('48').ending).toBe('grouping')
    expect(accountNumber('4').ending).toBe('none')
  })

  it('reads the last digit of longer accounts', () => {
    expect(accountNumber('4111').ending).toBe('detail')
    expect(accountNumber('408').ending).toBe('accruals')
    expect(accountNumber('4181').ending).toBe('detail')
    expect(accountNumber('4688').ending).toBe('accruals')
    expect(accountNumber('218').ending).toBe('detail')
    expect(accountNumber('409').ending).toBe('contra')
    expect(accountNumber('7097').ending).toBe('detail')
    expect(accountNumber('709').ending).toBe('contra')
    expect(accountNumber('1209').ending).toBe('contra')
    expect(accountNumber('401000').ending).toBe('globalZero')
    expect(accountNumber('410', { siblingsExist: true }).ending).toBe('groupingZero')
    expect(accountNumber('41A').ending).toBe('none')
  })
})

describe('lowValueAsset (PCG art. 212-6, BOI-BIC-CHG-20-30-10)', () => {
  const at = (input: Partial<Parameters<typeof lowValueAsset>[0]>) => {
    const r = lowValueAsset({ asOf: '2026-12-13', kind: 'tools', unitValueExclTaxCents: 0, ...input })
    if (!r.applicable) throw new Error('no rule')
    return r
  }

  it('expenses an asset of 500 € excluding tax at most', () => {
    expect(at({ unitValueExclTaxCents: 50_000 })).toMatchObject({ thresholdExclTaxCents: 50_000, expensed: true })
    expect(at({ unitValueExclTaxCents: 50_001 }).expensed).toBe(false)
    expect(at({ kind: 'software', unitValueExclTaxCents: 49_999 }).expensed).toBe(true)
    expect(at({ unitValueExclTaxCents: 2_147_483_649 }).expensed).toBe(false)
  })

  it('not when using the asset is the very object of the business', () => {
    expect(at({ unitValueExclTaxCents: 8_000, coreActivity: true }).expensed).toBe(false)
  })

  it('office furniture: a current renewal, or an initial equipment of 500 € at most', () => {
    expect(at({ kind: 'office', unitValueExclTaxCents: 45_000 }).expensed).toBe(true)
    expect(at({ kind: 'office', unitValueExclTaxCents: 45_000, initialOrCompleteRenewal: true, wholeExclTaxCents: 2_147_483_649 }).expensed).toBe(false)
    expect(at({ kind: 'office', unitValueExclTaxCents: 20_000, initialOrCompleteRenewal: true, wholeExclTaxCents: 50_000 }).expensed).toBe(true)
    // The initial equipment question is about furniture only
    expect(at({ kind: 'tools', unitValueExclTaxCents: 20_000, initialOrCompleteRenewal: true, wholeExclTaxCents: 900_000 }).expensed).toBe(true)
  })

  it('reads the publication of 1 March 2017, no rule before', () => {
    expect(lowValueAsset({ asOf: '2017-02-28', kind: 'tools', unitValueExclTaxCents: 100 }).applicable).toBe(false)
    const r = at({ asOf: '2017-03-01', unitValueExclTaxCents: 100 })
    expect(r.version).toBe('BOI-BIC-CHG-20-30-10-20170301')
    expect(r.sources.map((s) => s.label)).toEqual(['PCG, art. 212-6', 'BOI-BIC-CHG-20-30-10, § 1, 20, 30 et 40 (doctrine)'])
  })
})
