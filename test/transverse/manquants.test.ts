import { describe, expect, it } from 'vitest'
import {
  accountsConfidentialityDeclaration,
  accountsFilingSanction,
  companyBorneVehicleMinoration,
  companyBorneVehicleShare,
  corporateGovernanceReport,
  dividendAbatementEligibility,
  equityBelowHalfPublicity,
  exploitantMeal,
  paymentDelaysReport,
  rentalIncomeContribution,
  rentalIncomeContributionInstalment,
  rentalIncomeScope,
  soleAssociate,
  sumptuaryExpensesApproval,
  trainingReportFrameC,
  trainingReportFrameD,
  vehicleTaxExemption,
  worksSalesHeading,
  type Applicable,
  type Dated,
} from '../../src/index.js'

function applied<T>(r: Dated<T>): Applicable & T {
  if (!r.applicable) throw new Error(`no rule on ${r.asOf}`)
  return r
}
const eur = (n: number) => n * 100
const BIG = 3_000_000_000 // above 2^31 cents

describe('contribution sur les revenus locatifs (CGI 234 nonies to 234 quindecies)', () => {
  it('takes 2,5 % of the base from 2005-12-31', () => {
    expect(rentalIncomeContribution({ asOf: '2005-12-30', baseCents: eur(1000) }).applicable).toBe(false)
    expect(applied(rentalIncomeContribution({ asOf: '2005-12-31', baseCents: eur(1000) }))).toMatchObject({ ratePercent: 2.5, contributionCents: eur(25) })
    const r = applied(rentalIncomeContribution({ asOf: '2026-12-13', baseCents: BIG }))
    expect(r.contributionCents).toBe(75_000_000)
    expect(r.sources[0].url).toContain('LEGIARTI000006303828')
  })

  it('puts a rental of a building of fifteen years in the scope, unless exempt', () => {
    expect(rentalIncomeScope({ asOf: '2019-08-31', completedOn: '2000-01-01', yearlyRentCents: eur(24_000), subjectToVat: false }).applicable).toBe(false)
    expect(applied(rentalIncomeScope({ asOf: '2019-09-01', completedOn: '2000-01-01', yearlyRentCents: eur(24_000), subjectToVat: false }))).toMatchObject({ buildingOfFifteenYears: true, exemption: null, liable: true, thresholdPerPremisesCents: eur(1830) })
    expect(applied(rentalIncomeScope({ asOf: '2026-12-13', completedOn: '2000-01-01', yearlyRentCents: eur(1830), subjectToVat: false }))).toMatchObject({ exemption: 'rent-at-most-threshold', liable: false })
    expect(applied(rentalIncomeScope({ asOf: '2026-12-13', completedOn: '2000-01-01', yearlyRentCents: BIG, subjectToVat: true }))).toMatchObject({ exemption: 'subject-to-vat', liable: false })
    expect(applied(rentalIncomeScope({ asOf: '2026-12-13', completedOn: '2000-01-01', yearlyRentCents: BIG, subjectToVat: false, otherExemption: 'holiday-village' }))).toMatchObject({ exemption: 'holiday-village', liable: false })
    expect(applied(rentalIncomeScope({ asOf: '2026-12-13', completedOn: '2015-06-01', yearlyRentCents: BIG, subjectToVat: false })).liable).toBe(false)
  })

  it('pays an instalment of 2,5 % of the net income of the previous exercice', () => {
    expect(rentalIncomeContributionInstalment({ asOf: '2013-12-31', filesArticle223Return: true, taxedUnder219Bis: false, previousNetIncomeCents: eur(10_000) }).applicable).toBe(false)
    expect(applied(rentalIncomeContributionInstalment({ asOf: '2014-01-01', filesArticle223Return: true, taxedUnder219Bis: false, previousNetIncomeCents: eur(10_000) }))).toMatchObject({ lessorOfI: true, ratePercent: 2.5, instalmentCents: eur(250), paymentCents: eur(250) })
    expect(applied(rentalIncomeContributionInstalment({ asOf: '2026-12-13', filesArticle223Return: true, taxedUnder219Bis: false, previousNetIncomeCents: BIG, expectedContributionCents: eur(100) })).paymentCents).toBe(eur(100))
  })
})

describe('sumptuaryExpensesApproval (CGI 223 quater)', () => {
  it('asks the meeting to approve the expenses of 39, 4', () => {
    expect(sumptuaryExpensesApproval({ asOf: '1980-01-18', liableToCorporateTax: true, expensesCents: eur(5000) }).applicable).toBe(false)
    expect(applied(sumptuaryExpensesApproval({ asOf: '1980-01-19', liableToCorporateTax: true, expensesCents: eur(5000) }))).toMatchObject({ separateAccount: true, meetingApproval: true })
    expect(applied(sumptuaryExpensesApproval({ asOf: '2026-12-13', liableToCorporateTax: true, expensesCents: 0 })).meetingApproval).toBe(false)
    expect(applied(sumptuaryExpensesApproval({ asOf: '2026-12-13', liableToCorporateTax: false, expensesCents: BIG })).meetingApproval).toBe(false)
  })
})

describe('dividendAbatementEligibility (CGI 158, 3, 2° and 3°)', () => {
  it('opens the abatement to distributions of companies at the IS', () => {
    const base = { distributorLiableToCorporateTax: true, seatInEuOrConventionState: true, regularDecision: true }
    expect(applied(dividendAbatementEligibility({ asOf: '2026-12-13', ...base })).eligible).toBe(true)
    expect(applied(dividendAbatementEligibility({ asOf: '2026-12-13', ...base, distributorLiableToCorporateTax: false })).eligible).toBe(false)
    expect(applied(dividendAbatementEligibility({ asOf: '2026-12-13', ...base, excludedCase: true })).eligible).toBe(false)
  })
})

describe('vehicle taxes (CIBS L421-110, L421-111, L421-123 to L421-144)', () => {
  it('exempts by ground from 2022', () => {
    expect(vehicleTaxExemption({ asOf: '2021-12-31', tax: 'co2', ground: 'sole-proprietor' }).applicable).toBe(false)
    expect(applied(vehicleTaxExemption({ asOf: '2022-01-01', tax: 'co2', ground: 'sole-proprietor' })).exempt).toBe(true)
    const p = applied(vehicleTaxExemption({ asOf: '2026-12-13', tax: 'pollutants', ground: 'sole-proprietor' }))
    expect(p.exempt).toBe(true)
    expect(p.sources[0].label).toBe('CIBS, art. L421-139')
    expect(applied(vehicleTaxExemption({ asOf: '2026-12-13', tax: 'co2', ground: 'electric-hydrogen' })).exempt).toBe(true)
    expect(vehicleTaxExemption({ asOf: '2026-12-13', tax: 'pollutants', ground: 'electric-hydrogen' }).applicable).toBe(false)
    expect(applied(vehicleTaxExemption({ asOf: '2027-01-01', tax: 'co2', ground: 'vat-exempt-activity' })).sources[0].url).toContain('LEGIARTI000053150476')
  })

  it('weighs the vehicles whose costs the company bears by the distance', () => {
    expect(companyBorneVehicleShare({ asOf: '2021-12-31', yearlyKm: 20_000 }).applicable).toBe(false)
    expect(applied(companyBorneVehicleShare({ asOf: '2022-01-01', yearlyKm: 20_000 })).percent).toBe(25)
    expect(applied(companyBorneVehicleShare({ asOf: '2026-12-13', yearlyKm: 15_000 })).percent).toBe(0)
    expect(applied(companyBorneVehicleShare({ asOf: '2026-12-13', yearlyKm: 45_001 })).percent).toBe(100)
  })

  it('takes 15 000 € off the cumulated taxes', () => {
    expect(companyBorneVehicleMinoration({ asOf: '2021-12-31', cumulatedTaxesCents: eur(18_000) }).applicable).toBe(false)
    expect(applied(companyBorneVehicleMinoration({ asOf: '2022-01-01', cumulatedTaxesCents: eur(18_000) })).dueCents).toBe(eur(3000))
    expect(applied(companyBorneVehicleMinoration({ asOf: '2026-12-13', cumulatedTaxesCents: eur(12_000) })).dueCents).toBe(0)
    expect(applied(companyBorneVehicleMinoration({ asOf: '2026-12-13', cumulatedTaxesCents: BIG })).dueCents).toBe(BIG - eur(15_000))
  })
})

describe('exploitantMeal (CGI 93, 1; BOI-BNC-BASE-40-60-60)', () => {
  it('deducts the extra cost of a meal up to the limit', () => {
    expect(exploitantMeal({ asOf: '2021-12-31', paidCents: 1500 }).applicable).toBe(false)
    expect(applied(exploitantMeal({ asOf: '2022-01-01', paidCents: 1500 })).deductibleCents).toBe(1000)
    const r = applied(exploitantMeal({ asOf: '2026-12-13', paidCents: 2500 }))
    expect(r).toMatchObject({ homeMealCents: 550, limitCents: 2140, deductibleCents: 1590, personalCents: 910 })
    expect(r.sources[1].label).toContain('18/02/2026')
    expect(applied(exploitantMeal({ asOf: '2024-06-30', paidCents: 2000 })).deductibleCents).toBe(1465)
    expect(exploitantMeal({ asOf: '2027-01-01', paidCents: 2000 }).applicable).toBe(false)
    expect(applied(exploitantMeal({ asOf: '2026-12-13', paidCents: BIG })).personalCents).toBe(BIG - 1590)
  })
})

describe('company law', () => {
  it('paymentDelaysReport (L441-14, D441-6)', () => {
    expect(paymentDelaysReport({ asOf: '2019-04-25', certifiedAccounts: true }).applicable).toBe(false)
    expect(applied(paymentDelaysReport({ asOf: '2019-04-26', certifiedAccounts: true }))).toMatchObject({ required: true, presentation: 'none' })
    expect(applied(paymentDelaysReport({ asOf: '2026-12-13', certifiedAccounts: true }))).toMatchObject({ required: true, auditorAttestation: true, presentation: 'unpaid-at-closing', delayBands: true, delaysReference: 'legal' })
    expect(applied(paymentDelaysReport({ asOf: '2026-12-13', certifiedAccounts: true, derogatoryPresentation: true, specificContractualDelays: true }))).toMatchObject({ presentation: 'late-during-exercice', delaysReference: 'contractual' })
    expect(applied(paymentDelaysReport({ asOf: '2026-12-13', certifiedAccounts: false })).required).toBe(false)
  })

  it('corporateGovernanceReport (L225-37)', () => {
    expect(corporateGovernanceReport({ asOf: '2017-07-13', boardOfDirectors: true }).applicable).toBe(false)
    expect(applied(corporateGovernanceReport({ asOf: '2017-07-14', boardOfDirectors: true }))).toMatchObject({ required: true, mayBeSectionOfManagementReport: true })
    expect(applied(corporateGovernanceReport({ asOf: '2026-12-13', boardOfDirectors: false })).required).toBe(false)
  })

  it('equityBelowHalfPublicity (R223-36, R225-166)', () => {
    expect(equityBelowHalfPublicity({ asOf: '2020-02-11', form: 'SARL', equityBelowHalfCapital: true }).applicable).toBe(false)
    expect(applied(equityBelowHalfPublicity({ asOf: '2020-02-12', form: 'SARL', equityBelowHalfCapital: true }))).toMatchObject({ legalNotice: true, filingAtGreffe: true, rcsRegistration: true })
    expect(applied(equityBelowHalfPublicity({ asOf: '2026-12-13', form: 'SAS', equityBelowHalfCapital: true })).sources[0].label).toContain('R225-166')
  })

  it('accountsFilingSanction (R247-3, C. pén. 131-13, L123-5-1)', () => {
    expect(accountsFilingSanction({ asOf: '2007-03-26', filingMissing: true }).applicable).toBe(false)
    expect(applied(accountsFilingSanction({ asOf: '2007-03-27', filingMissing: true }))).toMatchObject({ fifthClassContravention: true, maximumFineCents: eur(1500), injunctionPossible: true })
    expect(applied(accountsFilingSanction({ asOf: '2026-12-13', filingMissing: true, recidivism: true })).maximumFineCents).toBe(eur(3000))
  })

  it('accountsConfidentialityDeclaration (A123-61-1)', () => {
    expect(accountsConfidentialityDeclaration({ asOf: '2014-10-17', category: 'micro' }).applicable).toBe(false)
    expect(applied(accountsConfidentialityDeclaration({ asOf: '2014-10-18', category: 'micro' }))).toMatchObject({ model: 'annexe-1-5', accountsNotPublic: true, attestsNotHoldingActivity: true, attestsOutsideGroup: false })
    expect(applied(accountsConfidentialityDeclaration({ asOf: '2015-06-30', category: 'small' })).model).toBe(null)
    expect(applied(accountsConfidentialityDeclaration({ asOf: '2026-12-13', category: 'small' }))).toMatchObject({ model: 'annexe-1-5-1', incomeStatementNotPublic: true, attestsOutsideGroup: true })
    expect(applied(accountsConfidentialityDeclaration({ asOf: '2026-12-13', category: 'medium' }))).toMatchObject({ model: 'annexe-1-5-2', simplifiedBalanceSheetAndNotes: true })
  })

  it('soleAssociate (L223-1, L227-1)', () => {
    expect(soleAssociate({ asOf: '2008-12-31', form: 'SARL', associates: 1 }).applicable).toBe(false)
    expect(applied(soleAssociate({ asOf: '2009-01-01', form: 'SARL', associates: 1 }))).toMatchObject({ soleAssociate: true, exercisesCollectivePowers: true })
    expect(applied(soleAssociate({ asOf: '2026-12-13', form: 'SAS', associates: 2 })).soleAssociate).toBe(false)
    expect(applied(soleAssociate({ asOf: '2026-12-13', form: 'SAS', associates: 1 })).sources[0].url).toContain('LEGIARTI000048535177')
  })
})

describe('forms', () => {
  it('trainingReportFrameC (BPF 2026)', () => {
    expect(trainingReportFrameC({ millesime: 2025, linesCents: {}, turnoverCents: 0 }).available).toBe(false)
    const r = trainingReportFrameC({ millesime: 2026, linesCents: { '1': 1_200_040, b: 100_050, e: 299_949, h: 50_000, '9': 30_000, '10': BIG }, turnoverCents: 2 * BIG })
    if (!r.available) throw new Error('no form')
    expect(r.lines).toMatchObject({ '1': 12_000, b: 1001, e: 2999, '2': 4500, '10': 30_000_000 })
    expect(r.total).toBe(30_016_800)
    expect(r.turnoverSharePercent).toBe(50)
  })

  it('trainingReportFrameD (BPF 2026)', () => {
    const r = trainingReportFrameD({ millesime: 2026, trainingChargesCents: BIG + 49, trainerSalaries6411Cents: 2_000_050, trainingPurchases604Cents: 100_030, trainingFees6226Cents: 200_030 })
    if (!r.available) throw new Error('no form')
    expect(r).toMatchObject({ totalCharges: 30_000_000, trainerSalaries: 20_001, purchasesAndFees: 3001 })
  })

  it('worksSalesHeading (2052 / 2033-B 2026)', () => {
    expect(worksSalesHeading({ millesime: 2026, suppliesLabourAndMaterials: true })).toMatchObject({ heading: 'goods', line2033B: '214' })
    expect(worksSalesHeading({ millesime: 2026, suppliesLabourAndMaterials: false })).toMatchObject({ heading: 'services', codes2052: ['FG', 'FH'] })
    expect(worksSalesHeading({ millesime: 2025, suppliesLabourAndMaterials: true }).available).toBe(false)
  })
})
