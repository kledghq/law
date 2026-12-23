import { describe, expect, it } from 'vitest'
import { cibsTaxRoundedToEuro, taxRoundedToEuro } from '../../src/api/fiscalite-locale/impots-locaux.js'
import type { Applicable, Dated } from '../../src/api/commun/common.js'
import {
  cetCap,
  cetCapMicroValueAdded,
  cfeBareRental,
  cfeBase,
  cfeDeclarationsDue,
  cfeInstalment,
  cfeMinimumBase,
  cfeYearSituation,
  cvae,
  cvaeChamberTax,
  cvaeDue,
  cvaeDeclarationDue,
  cvaeEventDeclarationDue,
  cvaeFullYearTurnover,
  cvaeInstalments,
  cvaeLiability,
  cvaeRate,
  cvaeValueAddedCap,
  vehicleCo2TariffNedc,
  vehicleCo2TariffPower,
  vehicleCo2TariffWltp,
  vehicleE85Allowance,
  vehiclePollutantTariff,
  vehicleTaxAmount,
} from '../../src/api/fiscalite-locale/impots-locaux.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => Math.round(n * 100)

describe('cvaeLiability', () => {
  it('starts above 152 500 € of turnover', () => {
    const at = applied(cvaeLiability({ year: 2026, turnoverCents: eur(152_500) }))
    expect(at).toMatchObject({ thresholdCents: eur(152_500), liable: false, rateSetByArticle: false, ratePercent: 0, asOf: '2026-01-01' })
    expect(at.sources[0].url).toContain('LEGIARTI000048847020')
    expect(applied(cvaeLiability({ year: 2026, turnoverCents: eur(152_500) + 1 })).liable).toBe(true)
  })

  it('gives the rate of the value added the article set until 2022', () => {
    expect(applied(cvaeLiability({ year: 2020, turnoverCents: eur(1_000_000) }))).toMatchObject({ rateSetByArticle: true, ratePercent: 1.5 })
    expect(applied(cvaeLiability({ year: 2022, turnoverCents: eur(1_000_000) }))).toMatchObject({ rateSetByArticle: true, ratePercent: 0.75 })
  })

  it('has the version of 2027 and no rule from 2030', () => {
    expect(applied(cvaeLiability({ year: 2027, turnoverCents: 0 })).sources[0].url).toContain('LEGIARTI000053188762')
    expect(cvaeLiability({ year: 2030, turnoverCents: eur(1_000_000) }).applicable).toBe(false)
  })
})

describe('cvaeRate and cvae', () => {
  it('gives the highest rate of each year above 50 M€', () => {
    const top = (year: number) => applied(cvaeRate({ year, turnoverCents: eur(60_000_000) })).ratePercent
    expect([2019, 2022, 2024, 2025, 2026, 2027, 2028, 2029].map(top)).toEqual([1.5, 0.75, 0.28, 0.19, 0.28, 0.28, 0.19, 0.09])
  })

  it('rounds the progressive rate to the hundredth', () => {
    // 0,094 x (2 700 000 - 500 000) / 2 500 000 = 0,0827
    const r = applied(cvaeRate({ year: 2026, turnoverCents: eur(2_700_000) }))
    expect(r).toMatchObject({ ratePercent: 0.08, reliefCents: 0, version: 'Cgi1586quater2026_01_01' })
    expect(r.sources[0].url).toContain('LEGIARTI000048860944')
    // 0,063 x 0,88 = 0,0554
    expect(applied(cvaeRate({ year: 2025, turnoverCents: eur(2_700_000) })).ratePercent).toBe(0.06)
    expect(applied(cvaeRate({ year: 2026, turnoverCents: eur(499_999) })).ratePercent).toBe(0)
    expect(applied(cvaeRate({ year: 2026, turnoverCents: eur(499_999) })).zeroRateBelowCents).toBe(50_000_000)
    expect(applied(cvaeRate({ year: 2024, turnoverCents: eur(60_000_000) })).zeroRateBelowCents).toBe(50_000_000)
  })

  it('gives the dégrèvement of each year under 2 M€ of turnover', () => {
    const relief = (year: number) => applied(cvaeRate({ year, turnoverCents: eur(1_000_000) })).reliefCents
    expect([2019, 2022, 2023, 2024, 2025, 2026, 2028, 2029].map(relief)).toEqual([eur(1000), eur(500), eur(250), eur(188), eur(125), eur(188), eur(125), eur(63)])
    expect(applied(cvaeRate({ year: 2026, turnoverCents: eur(2_000_000) })).reliefCents).toBe(0)
  })

  it('computes the CVAE of a value added above 2^31 cents', () => {
    expect(applied(cvae({ year: 2026, turnoverCents: eur(60_000_000), valueAddedCents: eur(100_000_000) }))).toMatchObject({ ratePercent: 0.28, beforeReliefCents: eur(280_000), reliefCents: 0, cvaeCents: eur(280_000) })
  })

  it('takes the dégrèvement off, not below 0', () => {
    // 0,094 x 500 000 / 2 500 000 = 0,0188, so 0,02 % of 800 000 € = 160 €, under the 188 € of dégrèvement
    expect(applied(cvae({ year: 2026, turnoverCents: eur(1_000_000), valueAddedCents: eur(800_000) }))).toMatchObject({ ratePercent: 0.02, beforeReliefCents: eur(160), cvaeCents: 0 })
  })
})

describe('cvaeFullYearTurnover', () => {
  it('brings a short period to twelve months', () => {
    expect(applied(cvaeFullYearTurnover({ year: 2026, turnoverCents: eur(600_000), months: 6 }))).toMatchObject({ corrected: true, fullYearTurnoverCents: eur(1_200_000) })
    expect(applied(cvaeFullYearTurnover({ year: 2026, turnoverCents: eur(600_000), months: 12 }))).toMatchObject({ corrected: false, fullYearTurnoverCents: eur(600_000) })
  })

  it('has no rule from 2030', () => {
    expect(cvaeFullYearTurnover({ year: 2030, turnoverCents: 0, months: 12 }).applicable).toBe(false)
  })
})

describe('cvaeValueAddedCap', () => {
  it('caps at 80 % up to 7,6 M€ of turnover, 85 % above', () => {
    const r = applied(cvaeValueAddedCap({ year: 2026, turnoverCents: eur(1_000_000), valueAddedCents: eur(900_000) }))
    expect(r).toMatchObject({ capPercent: 80, capCents: eur(800_000), capped: true, valueAddedCents: eur(800_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000043048297')
    expect(applied(cvaeValueAddedCap({ year: 2026, turnoverCents: eur(7_600_000), valueAddedCents: 0 })).capPercent).toBe(80)
    expect(applied(cvaeValueAddedCap({ year: 2026, turnoverCents: eur(7_600_000) + 1, valueAddedCents: 0 })).capPercent).toBe(85)
  })
})

describe('CVAE dates', () => {
  it('puts the declaration on the second working day after 1 May of the next year', () => {
    const r = applied(cvaeDeclarationDue({ year: 2025 }))
    expect(r.dueOn).toBe('2026-05-05')
    expect(r.sources[0].url).toContain('LEGIARTI000042909509')
    expect(applied(cvaeDeclarationDue({ year: 2029 })).dueOn).toBe('2030-05-03')
    expect(cvaeDeclarationDue({ year: 2030 }).applicable).toBe(false)
  })

  it('gives 60 days after a transfer or a cessation', () => {
    expect(applied(cvaeEventDeclarationDue({ asOf: '2026-01-10' })).dueOn).toBe('2026-03-11')
  })

  it('asks for two instalments above 1 500 € of CVAE the year before (3 000 € until 2020)', () => {
    expect(applied(cvaeInstalments({ year: 2026, previousYearCvaeCents: eur(1500), referenceCvaeCents: eur(4000) }))).toMatchObject({ thresholdCents: eur(1500), due: false })
    const r = applied(cvaeInstalments({ year: 2026, previousYearCvaeCents: eur(1500) + 1, referenceCvaeCents: eur(4000) }))
    expect(r).toMatchObject({ due: true, instalmentCents: eur(2000), firstDueOn: '2026-06-15', secondDueOn: '2026-09-15', settlementDueOn: '2027-05-04' })
    expect(r.sources[0].url).toContain('LEGIARTI000042908204')
    expect(applied(cvaeInstalments({ year: 2020, previousYearCvaeCents: eur(3000), referenceCvaeCents: eur(4000) }))).toMatchObject({ thresholdCents: eur(3000), due: false })
    expect(cvaeInstalments({ year: 2030, previousYearCvaeCents: eur(5000), referenceCvaeCents: eur(5000) }).applicable).toBe(false)
  })
})

describe('cetCap', () => {
  it('gives the rate of each year', () => {
    const rate = (year: number) => applied(cetCap({ year, valueAddedCents: eur(1_000_000), cfeCents: 0, cvaeCents: 0, minimumCfeCents: 0 })).ratePercent
    expect([2020, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map(rate)).toEqual([3, 2, 1.625, 1.531, 1.438, 1.531, 1.531, 1.438, 1.344, 1.25])
  })

  it('takes the excess off the CFE', () => {
    const r = applied(cetCap({ year: 2026, valueAddedCents: eur(1_000_000), cfeCents: eur(20_000), cvaeCents: 0, minimumCfeCents: eur(500) }))
    expect(r).toMatchObject({ capCents: eur(15_310), reliefCents: eur(4690), contributionCents: eur(20_000) })
    expect(r.sources[0].url).toContain('LEGIARTI000048860555')
    expect(applied(cetCap({ year: 2026, valueAddedCents: eur(1_000_000), cfeCents: eur(10_000), cvaeCents: 0, minimumCfeCents: eur(500) })).reliefCents).toBe(0)
  })

  it('takes 80 % of receipts less purchases for a micro regime', () => {
    expect(applied(cetCapMicroValueAdded({ year: 2026, receiptsCents: eur(100_000), purchasesCents: eur(20_000) })).valueAddedCents).toBe(eur(64_000))
  })
})

describe('CFE', () => {
  it('leaves bare rentals under 100 000 € of receipts, and housing, out', () => {
    const r = applied(cfeBareRental({ year: 2026, residential: false, receiptsCents: eur(100_000), months: 12 }))
    expect(r).toMatchObject({ thresholdCents: eur(100_000), due: true })
    expect(r.sources[0].url).toContain('LEGIARTI000023380872')
    expect(applied(cfeBareRental({ year: 2027, residential: false, receiptsCents: eur(100_000), months: 12 })).sources[0].url).toContain('LEGIARTI000053544997')
    expect(applied(cfeBareRental({ year: 2026, residential: false, receiptsCents: eur(100_000) - 1, months: 12 })).due).toBe(false)
    expect(applied(cfeBareRental({ year: 2026, residential: false, receiptsCents: eur(60_000), months: 6 }))).toMatchObject({ receiptsTwelveMonthsCents: eur(120_000), due: true })
    expect(applied(cfeBareRental({ year: 2026, residential: true, receiptsCents: eur(500_000), months: 12 })).due).toBe(false)
  })

  it('takes 30 % off industrial rental values', () => {
    const r = applied(cfeBase({ year: 2026, industrialRentalValueCents: eur(10_000), otherRentalValueCents: eur(2000) }))
    expect(r).toMatchObject({ industrialRentalValueKeptCents: eur(7000), baseCents: eur(9000) })
    expect(r.sources[0].url).toContain('LEGIARTI000048835773')
  })

  it('dates the declarations', () => {
    const r = applied(cfeDeclarationsDue({ year: 2026 }))
    expect(r).toMatchObject({ changesDueOn: '2026-05-05', creationDueOn: '2026-12-31' })
    expect(r.sources[0].url).toContain('LEGIARTI000030752139')
  })

  it('owes nothing the year of creation and half the base the next', () => {
    expect(applied(cfeYearSituation({ year: 2026, creationYear: 2026 }))).toMatchObject({ situation: 'creation-year', due: false, baseShare: 0 })
    const first = applied(cfeYearSituation({ year: 2027, creationYear: 2026 }))
    expect(first).toMatchObject({ situation: 'first-taxed-year', due: true, baseShare: 0.5, baseAtEndOfCreationYear: true })
    expect(first.sources[0].url).toContain('LEGIARTI000053544711')
    expect(applied(cfeYearSituation({ year: 2029, creationYear: 2026 }))).toMatchObject({ situation: 'normal-year', baseShare: 1, baseAtEndOfCreationYear: false })
    expect(applied(cfeYearSituation({ year: 2025, creationYear: 2026 })).situation).toBe('before-creation')
  })

  it('gives the band of the minimum base and the exemption up to 5 000 €', () => {
    const r = applied(cfeMinimumBase({ asOf: '2026-12-12', turnoverCents: eur(5000), months: 12 }))
    expect(r).toMatchObject({ band: 1, floorCents: eur(250), ceilingCents: eur(597), exemptionProvided: true, exempt: true })
    expect(r.sources[0].url).toContain('LEGIARTI000054373077')
    expect(applied(cfeMinimumBase({ asOf: '2026-12-12', turnoverCents: eur(5000) + 1, months: 12 })).exempt).toBe(false)
    expect(applied(cfeMinimumBase({ asOf: '2026-12-12', turnoverCents: eur(30_000), months: 6 }))).toMatchObject({ turnoverTwelveMonthsCents: eur(60_000), band: 3, ceilingCents: eur(2509) })
    expect(applied(cfeMinimumBase({ asOf: '2026-12-12', turnoverCents: eur(600_000), months: 12 }))).toMatchObject({ band: 6, ceilingCents: eur(7769) })
    expect(applied(cfeMinimumBase({ asOf: '2018-12-31', turnoverCents: eur(1000), months: 12 }))).toMatchObject({ exemptionProvided: false, exempt: false })
    expect(cfeMinimumBase({ asOf: '2013-12-31', turnoverCents: 0, months: 12 }).applicable).toBe(false)
  })

  it('asks for an instalment of half the CFE of the year before from 3 000 €', () => {
    const r = applied(cfeInstalment({ year: 2026, previousYearCfeCents: eur(3000) }))
    expect(r).toMatchObject({ thresholdCents: eur(3000), due: true, instalmentCents: eur(1500), payableFrom: '2026-05-31', dueOn: '2026-06-15', balancePayableFrom: '2026-12-01' })
    expect(r.sources[0].url).toContain('LEGIARTI000033812199')
    expect(applied(cfeInstalment({ year: 2026, previousYearCfeCents: eur(3000) - 1 }))).toMatchObject({ due: false, instalmentCents: 0 })
    // Half of 3 001 € is 1 500,50 €, rounded to 1 501 €.
    expect(applied(cfeInstalment({ year: 2026, previousYearCfeCents: eur(3001) })).instalmentCents).toBe(eur(1501))
  })
})

describe('vehicle taxes', () => {
  it('sums the fractions of the WLTP scale since 2024, and reads the table before', () => {
    const r = applied(vehicleCo2TariffWltp({ asOf: '2026-12-12', emissions: 100 }))
    expect(r).toMatchObject({ marginalScale: true, tariffCents: eur(213), version: 'Cibsl421120_2026_01_01' })
    expect(r.sources.map((s) => s.url.slice(-20))).toEqual(['LEGIARTI000048886472', 'LEGIARTI000048802414'])
    expect(applied(vehicleCo2TariffWltp({ asOf: '2024-01-01', emissions: 100 })).tariffCents).toBe(eur(173))
    expect(applied(vehicleCo2TariffWltp({ asOf: '2025-01-01', emissions: 100 })).tariffCents).toBe(eur(193))
    expect(applied(vehicleCo2TariffWltp({ asOf: '2027-01-01', emissions: 100 })).tariffCents).toBe(eur(232))
    expect(applied(vehicleCo2TariffWltp({ asOf: '2025-01-01', emissions: 79.8 })).tariffCents).toBe(eur(122.4))
    const before = applied(vehicleCo2TariffWltp({ asOf: '2023-06-30', emissions: 100 }))
    expect(before).toMatchObject({ marginalScale: false, tariffCents: eur(150) })
    expect(before.sources).toHaveLength(1)
    expect(vehicleCo2TariffWltp({ asOf: '2021-12-31', emissions: 100 }).applicable).toBe(false)
  })

  it('sums the fractions of the NEDC scale', () => {
    expect(applied(vehicleCo2TariffNedc({ asOf: '2026-12-12', emissions: 100 })).tariffCents).toBe(eur(324))
    expect(applied(vehicleCo2TariffNedc({ asOf: '2027-01-01', emissions: 100 })).tariffCents).toBe(eur(403))
    expect(applied(vehicleCo2TariffNedc({ asOf: '2023-06-30', emissions: 121 }))).toMatchObject({ marginalScale: false, tariffCents: eur(786.5) })
  })

  it('sums the fractions of the scale in administrative power', () => {
    const r = applied(vehicleCo2TariffPower({ asOf: '2026-12-12', horsepower: 7 }))
    expect(r.tariffCents).toBe(eur(19_500))
    expect(r.sources[0].url).toContain('LEGIARTI000048886543')
    expect(applied(vehicleCo2TariffPower({ asOf: '2023-06-30', horsepower: 5 })).tariffCents).toBe(eur(1400))
  })

  it('takes 40 % off the emissions and 2 CV off the power for E85, since 2025', () => {
    expect(applied(vehicleE85Allowance({ asOf: '2026-01-01', e85: true, emissions: 133, horsepower: 7 }))).toMatchObject({ allowanceProvided: true, emissions: 79.8, horsepower: 5 })
    expect(applied(vehicleE85Allowance({ asOf: '2026-01-01', e85: true, emissions: 251, horsepower: 13 }))).toMatchObject({ emissions: 251, horsepower: 13 })
    expect(applied(vehicleE85Allowance({ asOf: '2024-12-31', e85: true, emissions: 133, horsepower: 7 }))).toMatchObject({ allowanceProvided: false, emissions: 133, horsepower: 7 })
  })

  it('gives the tariff on pollutants, raised on 1 March 2026 and in 2027', () => {
    expect(applied(vehiclePollutantTariff({ asOf: '2026-02-28', category: '1' })).tariffCents).toBe(eur(100))
    const r = applied(vehiclePollutantTariff({ asOf: '2026-03-01', category: '1' }))
    expect(r).toMatchObject({ tariffProvided: true, tariffCents: eur(130) })
    expect(r.sources[0].url).toContain('LEGIARTI000053545036')
    expect(applied(vehiclePollutantTariff({ asOf: '2026-12-12', category: 'most-polluting' })).tariffCents).toBe(eur(650))
    expect(applied(vehiclePollutantTariff({ asOf: '2027-01-01', category: 'most-polluting' })).tariffCents).toBe(eur(800))
    expect(applied(vehiclePollutantTariff({ asOf: '2027-01-01', category: 'E' })).tariffCents).toBe(0)
    expect(applied(vehiclePollutantTariff({ asOf: '2023-06-30', category: 'most-polluting' }))).toMatchObject({ tariffProvided: false, tariffCents: 0 })
  })

  it('takes the tariff in proportion of the days of use', () => {
    const r = applied(vehicleTaxAmount({ asOf: '2026-01-01', daysUsed: 100, yearlyTariffCents: eur(4258) }))
    expect(r).toMatchObject({ daysInYear: 365, amountCents: eur(1166.58) })
    expect(r.sources[0].url).toContain('LEGIARTI000044603019')
    expect(applied(vehicleTaxAmount({ asOf: '2024-07-01', daysUsed: 183, yearlyTariffCents: eur(173) }))).toMatchObject({ daysInYear: 366, amountCents: eur(86.5) })
    expect(vehicleTaxAmount({ asOf: '2021-12-31', daysUsed: 10, yearlyTariffCents: eur(100) }).applicable).toBe(false)
  })

  it('rejects inputs that are not whole cents or days', () => {
    expect(() => vehicleTaxAmount({ asOf: '2026-01-01', daysUsed: 1.5, yearlyTariffCents: 100 })).toThrow(RangeError)
    expect(() => cvaeRate({ year: 2026.5, turnoverCents: 0 })).toThrow(RangeError)
    expect(() => vehicleCo2TariffWltp({ asOf: '2026-01-01', emissions: -1 })).toThrow(RangeError)
  })
})

describe('cvaeDue (art. 1586 septies)', () => {
  it('raises the CVAE to the minimum of the year above 500 000 € of turnover until 2023', () => {
    const due = (year: number) => applied(cvaeDue({ year, turnoverCents: eur(600_000), cvaeCents: eur(40) })).dueCents
    expect([2014, 2020, 2021, 2022, 2023].map(due)).toEqual([eur(250), eur(250), eur(125), eur(125), eur(63)])
    expect(applied(cvaeDue({ year: 2020, turnoverCents: eur(500_000), cvaeCents: eur(40) }))).toMatchObject({ minimumCents: 0, minimumApplied: false, dueCents: eur(40) })
    expect(applied(cvaeDue({ year: 2021, turnoverCents: eur(600_000), cvaeCents: eur(40) })).sources[0].url).toContain('LEGIARTI000042908052')
  })

  it('does not ask a CVAE of 63 € or less from 2024, and has no rule before 2010 nor from 2030', () => {
    expect(applied(cvaeDue({ year: 2024, turnoverCents: eur(600_000), cvaeCents: eur(63) }))).toMatchObject({ franchise: true, dueCents: 0 })
    expect(applied(cvaeDue({ year: 2026, turnoverCents: eur(600_000), cvaeCents: eur(63) + 1 }))).toMatchObject({ franchise: false, dueCents: eur(63) + 1 })
    expect(cvaeDue({ year: 2009, turnoverCents: 0, cvaeCents: 0 }).applicable).toBe(false)
    expect(cvaeDue({ year: 2030, turnoverCents: 0, cvaeCents: 0 }).applicable).toBe(false)
  })
})

describe('cvaeChamberTax (art. 1600, III)', () => {
  it('gives the rate of each year the text sets', () => {
    const rate = (year: number) => applied(cvaeChamberTax({ year, cvaeCents: eur(10_000) })).ratePercent
    expect([2014, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029].map(rate)).toEqual([5.59, 1.73, 3.46, 3.46, 6.92, 9.23, 13.84, 9.23, 9.23, 13.84, 27.68])
    expect(applied(cvaeChamberTax({ year: 2024, cvaeCents: eur(1_234.56) })).taxCents).toBe(eur(113.95))
  })

  it('cites the versions of 2027 and 2028 in force since the DILA replaced them', () => {
    expect(applied(cvaeChamberTax({ year: 2027, cvaeCents: eur(10_000) })).sources.map((s) => s.url)).toEqual([expect.stringContaining('LEGIARTI000055235535')])
    expect(applied(cvaeChamberTax({ year: 2028, cvaeCents: eur(10_000) })).sources.map((s) => s.url)).toEqual([expect.stringContaining('LEGIARTI000055235690')])
  })

  it('gives no rate from 2015 to 2019, and no rule before 2014 nor from 2030', () => {
    expect(applied(cvaeChamberTax({ year: 2017, cvaeCents: eur(10_000) }))).toMatchObject({ rateSetByLaw: false, ratePercent: null, taxCents: null })
    expect(cvaeChamberTax({ year: 2013, cvaeCents: eur(10_000) }).applicable).toBe(false)
    expect(cvaeChamberTax({ year: 2030, cvaeCents: eur(10_000) }).applicable).toBe(false)
  })
})

describe('cvae with art. 1586 septies and 1600', () => {
  it('gives the CVAE due and the taxe additionnelle', () => {
    const r = applied(cvae({ year: 2024, turnoverCents: eur(60_000_000), valueAddedCents: eur(100_000_000) }))
    expect(r).toMatchObject({ cvaeCents: eur(280_000), dueCents: eur(280_000), minimumCents: 0, franchise: false, chamberTaxRatePercent: 9.23, chamberTaxCents: eur(25_844) })
    expect(r.sources.map((s) => s.label)).toEqual(['CGI, art. 1586 quater', 'CGI, art. 1586 septies', 'CGI, art. 1600, III'])
  })

  it('applies the minimum before 2024', () => {
    // 2020: 0,02 % of 100 000 € = 20 €, under the 1 000 € of dégrèvement; minimum 250 €
    expect(applied(cvae({ year: 2020, turnoverCents: eur(600_000), valueAddedCents: eur(100_000) }))).toMatchObject({ cvaeCents: 0, dueCents: eur(250), minimumCents: eur(250), chamberTaxRatePercent: 1.73, chamberTaxCents: 0 })
    expect(applied(cvae({ year: 2018, turnoverCents: eur(60_000_000), valueAddedCents: eur(100_000_000) }))).toMatchObject({ cvaeCents: eur(1_500_000), chamberTaxRatePercent: null, chamberTaxCents: null })
  })
})

describe('taxRoundedToEuro (CGI art. 1724)', () => {
  it('rounds to the nearest euro, 0,50 € counted as 1', () => {
    expect(applied(taxRoundedToEuro({ asOf: '2026-12-13', amountCents: 12_549 })).amountCents).toBe(12_500)
    expect(applied(taxRoundedToEuro({ asOf: '2026-12-13', amountCents: 12_550 })).amountCents).toBe(12_600)
    expect(applied(taxRoundedToEuro({ asOf: '2026-12-13', amountCents: 0 })).amountCents).toBe(0)
  })

  it('holds no rule before 31 March 2002', () => {
    expect(taxRoundedToEuro({ asOf: '2002-03-30', amountCents: 100 }).applicable).toBe(false)
    expect(applied(taxRoundedToEuro({ asOf: '2002-03-31', amountCents: 18_249 }))).toMatchObject({ version: 'Cgi1724_2002_03_31', amountCents: 18_200 })
  })

  it('takes amounts above 2^31 cents', () => {
    expect(applied(taxRoundedToEuro({ asOf: '2026-12-13', amountCents: 2_147_483_698 })).amountCents).toBe(2_147_483_700)
  })

  it('refuses a negative amount or a fraction of a cent', () => {
    expect(() => taxRoundedToEuro({ asOf: '2026-12-13', amountCents: -1 })).toThrow(RangeError)
    expect(() => taxRoundedToEuro({ asOf: '2026-12-13', amountCents: 1.5 })).toThrow(RangeError)
  })
})

describe('cibsTaxRoundedToEuro (CIBS art. L171-3)', () => {
  it('rounds each CIBS tax as art. 1724 says, from 2022', () => {
    expect(cibsTaxRoundedToEuro({ asOf: '2021-12-31', amountCents: 18_350 }).applicable).toBe(false)
    const r = applied(cibsTaxRoundedToEuro({ asOf: '2022-01-01', amountCents: 18_350 }))
    expect(r.amountCents).toBe(18_400)
    expect(r.sources.map((s) => s.label)).toEqual(['CIBS, art. L171-3', 'CGI, art. 1724'])
    expect(applied(cibsTaxRoundedToEuro({ asOf: '2026-12-31', amountCents: 12_515 })).amountCents).toBe(12_500)
    expect(applied(cibsTaxRoundedToEuro({ asOf: '2026-12-31', amountCents: 2_147_483_649 })).amountCents).toBe(2_147_483_600)
  })
})
