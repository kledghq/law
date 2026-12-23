import { describe, expect, it } from 'vitest'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  balanceSheetWaiver,
  deductibleCsg,
  electronicFilingSurcharge,
  feesReturnDue,
  highIncomeContribution,
  highIncomeDifferentialContribution,
  managerPay,
  microCeilings,
  mileageAllowance,
  microExclusion,
  microProfit,
  microRegime,
  optionalContributionCaps,
  priorDividendsRecall,
  simplifiedRegime,
  simplifiedRegimeCeilings,
  smallBusinessGainExemption,
  thirdPartyReturnPaperFine,
  undeclaredSumsFine,
  vatPaymentDay,
} from '../../src/api/impot-revenu/ir-regimes.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)
const none = { salesCents: 0, otherCents: 0 }

describe('microCeilings', () => {
  it('has no rule before 2018', () => {
    expect(microCeilings({ asOf: '2017-12-31' }).applicable).toBe(false)
  })

  it('gives the ceilings of each triennial period at 31 December', () => {
    const pairs = [
      ['2019-12-31', 170_000, 70_000, 'LEGIARTI000036426875'],
      ['2020-12-31', 176_200, 72_600, 'LEGIARTI000042159220'],
      ['2022-12-31', 176_200, 72_600, 'LEGIARTI000044978433'],
      ['2023-12-31', 188_700, 77_700, 'LEGIARTI000048844097'],
      ['2025-12-31', 188_700, 77_700, 'LEGIARTI000051219252'],
      ['2026-12-31', 203_100, 83_600, 'LEGIARTI000054373853'],
    ] as const
    for (const [asOf, sales, other, id] of pairs) {
      const r = applied(microCeilings({ asOf }))
      expect(r).toMatchObject({ salesCeilingCents: eur(sales), otherCeilingCents: eur(other), salesAllowanceBp: 7_100, otherAllowanceBp: 5_000, minimumAllowanceCents: eur(305) })
      expect(r.sources[0].url).toContain(id)
    }
  })

  it('has the 15 000 € ceiling of tourist lettings from 2023-12-31 only', () => {
    expect(applied(microCeilings({ asOf: '2023-12-30' }))).toMatchObject({ touristLettingsCeilingCents: null, touristLettingsAllowanceBp: null })
    expect(applied(microCeilings({ asOf: '2023-12-31' }))).toMatchObject({ touristLettingsCeilingCents: eur(15_000), touristLettingsAllowanceBp: 3_000 })
  })

  it('carries the new ceilings from the day of the codification decree', () => {
    expect(applied(microCeilings({ asOf: '2026-06-30' })).salesCeilingCents).toBe(eur(188_700))
    expect(applied(microCeilings({ asOf: '2026-07-01' })).salesCeilingCents).toBe(eur(203_100))
  })

  it('rejects a day that does not exist', () => {
    expect(() => microCeilings({ asOf: '2026-02-30' })).toThrow(RangeError)
  })
})

describe('microRegime', () => {
  it('applies at the ceiling and not one cent above two years running', () => {
    expect(applied(microRegime({ asOf: '2026-12-31', previousYear: { salesCents: 0, otherCents: eur(83_600) }, yearBefore: { salesCents: 0, otherCents: eur(90_000) } }))).toMatchObject({ previousYearWithinLimits: true, yearBeforeWithinLimits: false, applies: true })
    expect(applied(microRegime({ asOf: '2026-12-31', previousYear: { salesCents: 0, otherCents: eur(83_600) + 1 }, yearBefore: { salesCents: 0, otherCents: eur(83_600) + 1 } })).applies).toBe(false)
  })

  it('keeps the regime when only the previous year is above', () => {
    expect(applied(microRegime({ asOf: '2025-12-31', previousYear: { salesCents: eur(200_000), otherCents: 0 }, yearBefore: { salesCents: eur(150_000), otherCents: 0 } })).applies).toBe(true)
  })

  it('checks the whole turnover and the services of a mixed business', () => {
    const yearBefore = { salesCents: eur(500_000), otherCents: 0 }
    expect(applied(microRegime({ asOf: '2025-12-31', previousYear: { salesCents: eur(120_000), otherCents: eur(60_000) }, yearBefore })).applies).toBe(true)
    expect(applied(microRegime({ asOf: '2025-12-31', previousYear: { salesCents: eur(20_000), otherCents: eur(80_000) }, yearBefore })).applies).toBe(false)
    expect(applied(microRegime({ asOf: '2025-12-31', previousYear: { salesCents: eur(150_000), otherCents: eur(60_000) }, yearBefore })).applies).toBe(false)
  })

  it('counts tourist lettings in the 2° before the 1° bis existed', () => {
    const lettings = { salesCents: 0, touristLettingsCents: eur(20_000), otherCents: 0 }
    expect(applied(microRegime({ asOf: '2022-12-31', previousYear: lettings, yearBefore: lettings })).applies).toBe(true)
    expect(applied(microRegime({ asOf: '2025-12-31', previousYear: lettings, yearBefore: lettings })).applies).toBe(false)
  })

  it('handles amounts above 2^31 cents', () => {
    expect(applied(microRegime({ asOf: '2026-12-31', previousYear: { salesCents: 2 ** 33, otherCents: 0 }, yearBefore: none })).applies).toBe(true)
    expect(applied(microRegime({ asOf: '2026-12-31', previousYear: { salesCents: 2 ** 33, otherCents: 0 }, yearBefore: { salesCents: 2 ** 33, otherCents: 0 } })).applies).toBe(false)
  })
})

describe('microProfit', () => {
  it('deducts 71 % and 50 %', () => {
    expect(applied(microProfit({ asOf: '2025-12-31', turnover: { salesCents: eur(100_000), otherCents: eur(40_000) } }))).toMatchObject({ salesAllowanceCents: eur(71_000), otherAllowanceCents: eur(20_000), taxableProfitCents: eur(49_000) })
  })

  it('applies the 305 € minimum, capped at the turnover', () => {
    expect(applied(microProfit({ asOf: '2025-12-31', turnover: { salesCents: 0, otherCents: eur(400) } }))).toMatchObject({ otherAllowanceCents: eur(305), taxableProfitCents: eur(95) })
    expect(applied(microProfit({ asOf: '2025-12-31', turnover: { salesCents: eur(200), otherCents: 0 } })).taxableProfitCents).toBe(0)
  })

  it('deducts 30 % on tourist lettings of the 1° bis, 50 % before it existed', () => {
    const t = { salesCents: 0, touristLettingsCents: eur(10_000), otherCents: 0 }
    expect(applied(microProfit({ asOf: '2025-12-31', turnover: t })).taxableProfitCents).toBe(eur(7_000))
    expect(applied(microProfit({ asOf: '2022-12-31', turnover: t })).taxableProfitCents).toBe(eur(5_000))
  })
})

describe('microExclusion', () => {
  const base = { asOf: '2026-12-31', partnership: false, singleMemberSarlRunByItsOwner: false, subjectToCorporateTax: false }
  it('excludes partnerships and companies under IS, not the EURL run by its owner', () => {
    expect(applied(microExclusion(base)).excluded).toBe(false)
    expect(applied(microExclusion({ ...base, partnership: true })).excluded).toBe(true)
    expect(applied(microExclusion({ ...base, partnership: true, singleMemberSarlRunByItsOwner: true })).excluded).toBe(false)
    expect(applied(microExclusion({ ...base, partnership: true, singleMemberSarlRunByItsOwner: true, subjectToCorporateTax: true })).excluded).toBe(true)
  })
})

describe('managerPay', () => {
  const base = { asOf: '2026-12-31', deductible: true, payCents: eur(60_000), deductibleContributionsCents: eur(18_500.5) }
  it('taxes the pay of a majority gérant of SARL as a salary, after contributions', () => {
    const r = applied(managerPay({ ...base, kind: 'sarl_majority_manager' }))
    expect(r).toMatchObject({ underArticle62: true, amountBeforeSalaryRulesCents: eur(41_499.5) })
    expect(r.sources[0].url).toContain('LEGIARTI000019288260')
  })

  it('leaves out the SARL taxed as a partnership, the président of SAS and non-deductible pay', () => {
    expect(applied(managerPay({ ...base, kind: 'sarl_majority_manager', sarlTaxedAsPartnership: true })).underArticle62).toBe(false)
    expect(applied(managerPay({ ...base, kind: 'other' })).underArticle62).toBe(false)
    expect(applied(managerPay({ ...base, kind: 'sca_manager', deductible: false })).underArticle62).toBe(false)
  })

  it('covers the partner of a partnership only under IS', () => {
    expect(applied(managerPay({ ...base, kind: 'partnership_partner' })).underArticle62).toBe(false)
    expect(applied(managerPay({ ...base, kind: 'partnership_partner', partnershipUnderCorporateTax: true })).underArticle62).toBe(true)
  })
})

describe('smallBusinessGainExemption', () => {
  const base = { asOf: '2026-06-30', activity: 'other' as const, netGainCents: eur(10_000), activityHeldFiveYears: true }
  it('exempts in full up to 90 000 €, in part up to 126 000 €', () => {
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(90_000) }))).toMatchObject({ exemptRate: 1, exemptCents: eur(10_000), taxableCents: 0 })
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(108_000) }))).toMatchObject({ exemptRate: 0.5, exemptCents: eur(5_000), taxableCents: eur(5_000) })
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(126_000) }))).toMatchObject({ exemptRate: 0, exemptCents: 0 })
  })

  it('requires five years of activity, except after an expropriation', () => {
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(50_000), activityHeldFiveYears: false })).exemptCents).toBe(0)
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(50_000), activityHeldFiveYears: false, expropriationOrInsurance: true })).exemptCents).toBe(eur(10_000))
  })

  it('gives farming its own thresholds from 2023-12-31 and the young-farmer ones from 2025-02-16', () => {
    const farm = { ...base, activity: 'farming' as const, yearlyReceiptsCents: eur(300_000) }
    const before = applied(smallBusinessGainExemption({ ...farm, asOf: '2023-12-30' }))
    expect(before).toMatchObject({ fullExemptionCeilingCents: eur(250_000), exemptRate: 0.5 })
    expect(before.sources[0].url).toContain('LEGIARTI000036591469')
    expect(applied(smallBusinessGainExemption({ ...farm, asOf: '2023-12-31' }))).toMatchObject({ fullExemptionCeilingCents: eur(350_000), exemptRate: 1 })
    const young = { ...base, activity: 'farming_transfer_to_young_farmer' as const, yearlyReceiptsCents: eur(450_000) }
    expect(applied(smallBusinessGainExemption({ ...young, asOf: '2025-02-15' })).exemptRate).toBe(0)
    expect(applied(smallBusinessGainExemption({ ...young, asOf: '2025-02-16' }))).toMatchObject({ exemptRate: 1, noExemptionFloorCents: eur(550_000) })
  })

  it('handles a gain above 2^31 cents and a loss', () => {
    expect(applied(smallBusinessGainExemption({ ...base, activity: 'sales_or_accommodation', yearlyReceiptsCents: eur(275_000), netGainCents: eur(40_000_000) }))).toMatchObject({ exemptRate: 0.75, exemptCents: eur(30_000_000), taxableCents: eur(10_000_000) })
    expect(applied(smallBusinessGainExemption({ ...base, yearlyReceiptsCents: eur(50_000), netGainCents: -eur(5_000) }))).toMatchObject({ exemptCents: 0, taxableCents: -eur(5_000) })
  })
})

describe('optionalContributionCaps', () => {
  const pass = eur(48_060)
  it('computes the three caps', () => {
    const r = applied(optionalContributionCaps({ asOf: '2026-12-31', taxableProfitCents: eur(100_000), socialSecurityCeilingCents: pass }))
    expect(r).toMatchObject({ retirementCapCents: eur(17_791), providentCapCents: eur(7_114.2), jobLossCapCents: eur(1_875) })
    expect(r.sources[0].url).toContain('LEGIARTI000047288764')
  })

  it('falls back on the shares of the ceiling for a small profit or a loss', () => {
    expect(applied(optionalContributionCaps({ asOf: '2026-12-31', taxableProfitCents: eur(20_000), socialSecurityCeilingCents: pass }))).toMatchObject({ retirementCapCents: eur(4_806), providentCapCents: eur(4_114.2), jobLossCapCents: eur(1_201.5) })
    expect(applied(optionalContributionCaps({ asOf: '2019-01-01', taxableProfitCents: -eur(15_000), socialSecurityCeilingCents: eur(40_524) }))).toMatchObject({ retirementCapCents: eur(4_052.4), providentCapCents: eur(2_836.68), jobLossCapCents: eur(1_013.1) })
  })

  it('caps a profit above 2^31 cents at eight ceilings', () => {
    expect(applied(optionalContributionCaps({ asOf: '2026-12-31', taxableProfitCents: 2 ** 33, socialSecurityCeilingCents: pass }))).toMatchObject({ retirementCapCents: eur(88_911), providentCapCents: eur(11_534.4), jobLossCapCents: eur(7_209) })
  })

  it('reduces the retirement cap by the exempt company payments', () => {
    expect(applied(optionalContributionCaps({ asOf: '2026-12-31', taxableProfitCents: eur(100_000), socialSecurityCeilingCents: pass, exemptCompanyPaymentsCents: eur(7_791) })).retirementCapCents).toBe(eur(10_000))
    expect(applied(optionalContributionCaps({ asOf: '2026-12-31', taxableProfitCents: eur(100_000), socialSecurityCeilingCents: pass, exemptCompanyPaymentsCents: eur(20_000) })).retirementCapCents).toBe(0)
  })

  it('has no rule before 2018-12-31', () => {
    expect(optionalContributionCaps({ asOf: '2018-12-30', taxableProfitCents: 0, socialSecurityCeilingCents: pass }).applicable).toBe(false)
  })
})

describe('deductibleCsg', () => {
  it('deducts 6,8 points on dividends taxed on the scale and on activity income', () => {
    const r = applied(deductibleCsg({ asOf: '2026-12-31', income: 'capital_on_scale', baseCents: eur(10_000) }))
    expect(r).toMatchObject({ deductibleBp: 680, deductibleCents: eur(680), version: 'Cgi154quinquies2026_06_27' })
    expect(r.sources[0]).toMatchObject({ label: 'CGI, art. 154 quinquies, II' })
    expect(r.sources[0].url).toContain('LEGIARTI000054336634')
    expect(applied(deductibleCsg({ asOf: '2026-06-26', income: 'activity', baseCents: 2 ** 33 })).deductibleCents).toBe(584_115_552)
  })

  it('deducts 3,8, 4,2 and 5,9 points on replacement income', () => {
    expect(applied(deductibleCsg({ asOf: '2025-12-31', income: 'replacement_3_8', baseCents: eur(12_345.67) })).deductibleCents).toBe(eur(469.14))
    expect(applied(deductibleCsg({ asOf: '2025-12-31', income: 'replacement_6_2', baseCents: eur(10_000) })).deductibleBp).toBe(380)
    expect(applied(deductibleCsg({ asOf: '2025-12-31', income: 'replacement_6_6', baseCents: eur(10_000) })).deductibleBp).toBe(420)
    expect(applied(deductibleCsg({ asOf: '2019-01-01', income: 'replacement_8_3', baseCents: eur(10_000) })).deductibleBp).toBe(590)
  })
})

describe('highIncomeContribution', () => {
  it('applies 3 % then 4 %, with doubled thresholds for joint taxation', () => {
    expect(applied(highIncomeContribution({ asOf: '2026-12-31', referenceIncomeCents: eur(250_000), jointTaxation: false })).contributionCents).toBe(0)
    expect(applied(highIncomeContribution({ asOf: '2026-12-31', referenceIncomeCents: eur(400_000), jointTaxation: false })).contributionCents).toBe(eur(4_500))
    expect(applied(highIncomeContribution({ asOf: '2026-12-31', referenceIncomeCents: eur(600_000), jointTaxation: false })).contributionCents).toBe(eur(11_500))
    expect(applied(highIncomeContribution({ asOf: '2026-12-31', referenceIncomeCents: eur(600_000), jointTaxation: true })).contributionCents).toBe(eur(3_000))
    expect(applied(highIncomeContribution({ asOf: '2019-01-01', referenceIncomeCents: eur(30_000_000), jointTaxation: true })).contributionCents).toBe(eur(1_175_000))
  })

  it('smooths an exceptional income', () => {
    const base = { asOf: '2026-12-31', referenceIncomeCents: eur(700_000), jointTaxation: false, previousYearIncomeCents: eur(250_000), yearBeforeIncomeCents: eur(150_000), liableBothPreviousYears: true }
    expect(applied(highIncomeContribution(base))).toMatchObject({ smoothingApplies: true, withoutSmoothingCents: eur(15_500), contributionCents: eur(12_000) })
    expect(applied(highIncomeContribution({ ...base, previousYearIncomeCents: eur(250_000) + 1 }))).toMatchObject({ smoothingApplies: false, contributionCents: eur(15_500) })
    expect(applied(highIncomeContribution({ ...base, liableBothPreviousYears: false })).smoothingApplies).toBe(false)
    expect(applied(highIncomeContribution({ ...base, referenceIncomeCents: eur(299_999) }))).toMatchObject({ smoothingApplies: false, contributionCents: eur(1_499.97) })
  })

  it('does not smooth without the two previous incomes', () => {
    expect(applied(highIncomeContribution({ asOf: '2026-12-31', referenceIncomeCents: eur(700_000), jointTaxation: false, liableBothPreviousYears: true }))).toMatchObject({ smoothingApplies: false, contributionCents: eur(15_500) })
  })
})

describe('feesReturnDue', () => {
  it('is due on 31 January of the next year, or with the results return', () => {
    const r = applied(feesReturnDue({ asOf: '2026-12-31', paymentYear: 2026, resultsReturnDue: '2027-05-04' }))
    expect(r).toMatchObject({ due: '2027-01-31', dueWithResultsReturn: '2027-05-04' })
    expect(r.sources[0].url).toContain('LEGIARTI000030751913')
  })

  it('has no rule before 2016-02-01', () => {
    expect(feesReturnDue({ asOf: '2016-01-31', paymentYear: 2015, resultsReturnDue: '2016-05-03' }).applicable).toBe(false)
  })
})

describe('undeclaredSumsFine', () => {
  const base = { asOf: '2026-12-31', undeclaredCents: eur(12_345.67), firstBreach: true, madeGoodWithinYear: false }
  it('is 50 % of the undeclared sums', () => {
    const r = applied(undeclaredSumsFine(base))
    expect(r).toMatchObject({ rateBp: 5_000, waived: false, fineCents: eur(6_172.84) })
    expect(r.sources[0].url).toContain('LEGIARTI000054373979')
  })

  it('is waived for a first breach made good within the year, or a regularisation', () => {
    expect(applied(undeclaredSumsFine({ ...base, madeGoodWithinYear: true }))).toMatchObject({ waived: true, fineCents: 0 })
    expect(applied(undeclaredSumsFine({ ...base, firstBreach: false, madeGoodWithinYear: true })).waived).toBe(false)
    expect(applied(undeclaredSumsFine({ ...base, firstBreach: false, regularisationAccepted: true })).fineCents).toBe(0)
  })

  it('names each version and handles sums above 2^31 cents', () => {
    expect(applied(undeclaredSumsFine({ ...base, asOf: '2019-01-01' })).sources[0].url).toContain('LEGIARTI000037526138')
    expect(applied(undeclaredSumsFine({ ...base, asOf: '2026-06-30' })).sources[0].url).toContain('LEGIARTI000054335329')
    const r = applied(undeclaredSumsFine({ ...base, asOf: '2030-01-01', undeclaredCents: 2 ** 33 }))
    expect(r.fineCents).toBe(2 ** 32)
    expect(r.sources[0].url).toContain('LEGIARTI000047006062')
    expect(undeclaredSumsFine({ ...base, asOf: '2018-12-31' }).applicable).toBe(false)
  })
})

describe('thirdPartyReturnPaperFine and electronicFilingSurcharge', () => {
  it('fines 15 € per beneficiary', () => {
    expect(applied(thirdPartyReturnPaperFine({ asOf: '2026-12-31', beneficiaries: 7 }))).toMatchObject({ perBeneficiaryCents: eur(15), fineCents: eur(105) })
    expect(applied(thirdPartyReturnPaperFine({ asOf: '2026-12-31', beneficiaries: 0 })).fineCents).toBe(0)
    expect(() => thirdPartyReturnPaperFine({ asOf: '2026-12-31', beneficiaries: -1 })).toThrow(RangeError)
  })

  it('charges 0,2 % of the duties, 60 € at least', () => {
    expect(applied(electronicFilingSurcharge({ asOf: '2026-12-31', dutiesCents: eur(10_000), documents: 1 })).surchargeCents).toBe(eur(60))
    expect(applied(electronicFilingSurcharge({ asOf: '2026-12-31', dutiesCents: eur(30_000_000), documents: 1 })).surchargeCents).toBe(eur(60_000))
  })

  it('charges 15 € per document without duties, between 60 € and 150 €', () => {
    expect(applied(electronicFilingSurcharge({ asOf: '2026-12-31', dutiesCents: 0, documents: 1 })).surchargeCents).toBe(eur(60))
    expect(applied(electronicFilingSurcharge({ asOf: '2026-12-31', dutiesCents: 0, documents: 6 })).surchargeCents).toBe(eur(90))
    expect(applied(electronicFilingSurcharge({ asOf: '2026-12-31', dutiesCents: 0, documents: 12 })).surchargeCents).toBe(eur(150))
  })
})

describe('priorDividendsRecall', () => {
  it('recalls three exercices and splits the dividends', () => {
    expect(applied(priorDividendsRecall({ asOf: '2026-06-30', distributedCents: eur(40_000_000), eligibleCents: eur(10_000_000.5) }))).toMatchObject({ exercices: 3, allowanceBp: 4_000, notEligibleCents: eur(29_999_999.5) })
  })
})

describe('simplifiedRegimeCeilings, simplifiedRegime and balanceSheetWaiver', () => {
  it('sets the ceilings in the article from 2027 only', () => {
    expect(applied(simplifiedRegimeCeilings({ asOf: '2026-12-31' }))).toMatchObject({ salesCeilingCents: null, otherCeilingCents: null })
    const r = applied(simplifiedRegimeCeilings({ asOf: '2027-01-01' }))
    expect(r).toMatchObject({ salesCeilingCents: eur(840_000), otherCeilingCents: eur(254_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000051221167')
  })

  it('keeps the regime the first year after the ceiling is passed', () => {
    const base = { asOf: '2026-12-31', ceilingCents: eur(840_000) }
    expect(applied(simplifiedRegime({ ...base, previousYearTurnoverCents: eur(840_000), yearBeforeTurnoverCents: eur(900_000) }))).toMatchObject({ withinCeiling: true, open: true })
    expect(applied(simplifiedRegime({ ...base, previousYearTurnoverCents: eur(840_000) + 1, yearBeforeTurnoverCents: eur(800_000) }))).toMatchObject({ withinCeiling: false, keptAfterExcess: true, open: true })
    expect(applied(simplifiedRegime({ ...base, previousYearTurnoverCents: eur(840_000) + 1, yearBeforeTurnoverCents: eur(800_000), activityChanged: true })).open).toBe(false)
    expect(applied(simplifiedRegime({ ...base, previousYearTurnoverCents: 2 ** 33, yearBeforeTurnoverCents: 2 ** 33 })).open).toBe(false)
  })

  it('waives the balance sheet of small sole traders, by triennial threshold', () => {
    const base = { activity: 'sales_or_accommodation' as const, soleTraderUnderIncomeTax: true }
    expect(applied(balanceSheetWaiver({ ...base, asOf: '2019-12-31', previousYearTurnoverCents: eur(158_000) }))).toMatchObject({ thresholdCents: eur(158_000), waived: true })
    expect(applied(balanceSheetWaiver({ ...base, asOf: '2022-12-31', previousYearTurnoverCents: eur(164_000) + 1 }))).toMatchObject({ thresholdCents: eur(164_000), waived: false })
    expect(applied(balanceSheetWaiver({ ...base, asOf: '2025-12-31', activity: 'other', previousYearTurnoverCents: eur(61_000) }))).toMatchObject({ thresholdCents: eur(61_000), waived: true })
    expect(applied(balanceSheetWaiver({ ...base, asOf: '2027-12-31', previousYearTurnoverCents: eur(189_000) }))).toMatchObject({ thresholdCents: eur(189_000), waived: true })
    expect(applied(balanceSheetWaiver({ ...base, asOf: '2026-12-31', soleTraderUnderIncomeTax: false, previousYearTurnoverCents: 0 })).waived).toBe(false)
  })
})

describe('vatPaymentDay', () => {
  it('is the filing day, under the CGI until 2026 and the CIBS from 2027', () => {
    const cgi = applied(vatPaymentDay({ asOf: '2026-12-31', filedOn: '2026-12-24' }))
    expect(cgi).toMatchObject({ payOnFiling: true, payOn: '2026-12-24', version: 'Cgi1692_2010_03_11' })
    expect(cgi.sources[0].url).toContain('LEGIARTI000021957554')
    const cibs = applied(vatPaymentDay({ asOf: '2027-01-01', filedOn: '2027-01-19' }))
    expect(cibs).toMatchObject({ payOnFiling: true, payOn: '2027-01-19', version: 'Cibsl1712_2027_01_01' })
    expect(cibs.sources[0].url).toContain('LEGIARTI000053150402')
  })

  it('leaves a customs declaration to the customs rules from 2027', () => {
    expect(applied(vatPaymentDay({ asOf: '2027-02-24', filedOn: '2027-02-24', customsDeclaration: true })).payOnFiling).toBe(false)
  })

  it('has no rule before 2010-03-11', () => {
    expect(vatPaymentDay({ asOf: '2010-03-10', filedOn: '2010-03-10' }).applicable).toBe(false)
  })
})

describe('highIncomeDifferentialContribution', () => {
  // BOI-IR-CDHR-10, § 380: married couple, one dependant, CDHR 31 074 €
  const example = { incomeYear: 2026, referenceIncomeCents: eur(800_000), excludedCents: eur(60_000), jointTaxation: true, dependants: 1, incomeTaxCents: eur(98_621), addedBackCents: eur(1_980), takenOffCents: eur(6_000), withholdingCents: 0 }

  it('gives the example of the BOFiP', () => {
    const r = applied(highIncomeDifferentialContribution(example))
    expect(r).toMatchObject({ asOf: '2026-12-31', incomeCents: eur(740_000), liable: true, twentyPercentCents: eur(148_000), decoteCents: 0, highIncomeContributionCents: eur(8_325), incomeTaxKeptCents: eur(94_601), taxesCents: eur(116_926), contributionCents: eur(31_074) })
    expect(r.sources[0].url).toContain('LEGIARTI000053561826')
  })

  it('does not take the excluded share off the art. 223 sexies contribution for the income of 2025', () => {
    const r = applied(highIncomeDifferentialContribution({ ...example, incomeYear: 2025 }))
    expect(r).toMatchObject({ highIncomeContributionCents: eur(9_000), contributionCents: eur(30_399) })
    expect(r.sources[0].url).toContain('LEGIARTI000051200465')
  })

  it('applies the threshold and the décote, and has no rule before the income of 2025', () => {
    const single = { ...example, jointTaxation: false, dependants: 0, excludedCents: 0, incomeTaxCents: 0, addedBackCents: 0, takenOffCents: 0 }
    expect(applied(highIncomeDifferentialContribution({ ...single, referenceIncomeCents: eur(250_000) }))).toMatchObject({ liable: false, contributionCents: 0 })
    expect(applied(highIncomeDifferentialContribution({ ...single, referenceIncomeCents: eur(300_000) }))).toMatchObject({ decoteCents: eur(18_750), contributionCents: eur(39_750) })
    expect(highIncomeDifferentialContribution({ ...example, incomeYear: 2024 }).applicable).toBe(false)
  })
})

describe('mileageAllowance', () => {
  it('applies the scale of 27 March 2023 from the trips of 2022 to 2026', () => {
    for (const year of [2022, 2023, 2024, 2025, 2026]) {
      expect(applied(mileageAllowance({ year, vehicle: 'car', fiscalPower: 5, distanceKm: 4_000, electric: false })).amountCents).toBe(eur(2_544))
    }
    expect(applied(mileageAllowance({ year: 2026, vehicle: 'car', fiscalPower: 5, distanceKm: 5_001, electric: false }))).toMatchObject({ band: 2, rate: 0.357, fixedCents: eur(1_395), amountCents: eur(3_180.36) })
    expect(applied(mileageAllowance({ year: 2026, vehicle: 'motorcycle', fiscalPower: 4, distanceKm: 4_000, electric: false })).amountCents).toBe(eur(1_486))
    expect(applied(mileageAllowance({ year: 2026, vehicle: 'moped', fiscalPower: 0, distanceKm: 2_500, electric: false })).amountCents).toBe(eur(787.5))
  })

  it('adds 20 % for an electric vehicle from the income of 2020', () => {
    expect(applied(mileageAllowance({ year: 2026, vehicle: 'car', fiscalPower: 3, distanceKm: 10_000, electric: true }))).toMatchObject({ scaleCents: eur(4_225), electricIncreaseCents: eur(845), amountCents: eur(5_070) })
    expect(applied(mileageAllowance({ year: 2020, vehicle: 'car', fiscalPower: 4, distanceKm: 3_000, electric: true })).electricIncreaseCents).toBe(eur(313.8))
    expect(applied(mileageAllowance({ year: 2019, vehicle: 'car', fiscalPower: 4, distanceKm: 3_000, electric: true })).electricIncreaseCents).toBe(0)
  })

  it('takes the scale of each year, and has none before the income of 2012', () => {
    expect(applied(mileageAllowance({ year: 2021, vehicle: 'car', fiscalPower: 4, distanceKm: 10_000, electric: false })).amountCents).toBe(eur(4_492))
    expect(applied(mileageAllowance({ year: 2018, vehicle: 'moped', fiscalPower: 0, distanceKm: 2_500, electric: false })).amountCents).toBe(eur(569.5))
    expect(applied(mileageAllowance({ year: 2012, vehicle: 'car', fiscalPower: 5, distanceKm: 4_000, electric: false })).sources[0].url).toContain('LEGIARTI000027287493')
    expect(mileageAllowance({ year: 2011, vehicle: 'car', fiscalPower: 5, distanceKm: 4_000, electric: false }).applicable).toBe(false)
  })
})
