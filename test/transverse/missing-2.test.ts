import { describe, expect, it } from 'vitest'
import {
  disabledEmploymentDeclarationPeriod,
  dsnContributionCodes,
  employerHealthTaxableShare,
  familyTaxCredit,
  form2069ALines,
  liasseAdjustmentLine,
  nonProfessionalAssetsTaxFiling,
  riskExposureDeclaration,
  severanceCsgBase,
  severanceIncomeTaxExemption,
  yearlyObligationThreshold,
} from '../../src/index.js'

const PASS_2026 = 48_060_00

describe('2033-B and 2058-A: other adjustments and CFC profits', () => {
  it('places them on 330 / 350 and WQ / XG / L7', () => {
    for (const millesime of [2025, 2026]) {
      const s = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => liasseAdjustmentLine({ millesime, regime: 'simplified', adjustment })
      const n = (adjustment: Parameters<typeof liasseAdjustmentLine>[0]['adjustment']) => liasseAdjustmentLine({ millesime, regime: 'normal', adjustment })
      expect(s('otherAddBack')).toMatchObject({ available: true, line: '330', dont: null, addBack: true })
      expect(s('otherDeduction')).toMatchObject({ line: '350', dont: null, addBack: false })
      expect(s('controlledForeignCompanyProfit')).toMatchObject({ line: '330', addBack: true })
      expect(n('otherAddBack')).toMatchObject({ line: 'WQ', dont: null, addBack: true })
      expect(n('otherDeduction')).toMatchObject({ line: 'XG', dont: null, addBack: false })
      expect(n('controlledForeignCompanyProfit')).toMatchObject({ line: 'L7', dont: null, addBack: true })
    }
    expect(liasseAdjustmentLine({ millesime: 2024, regime: 'normal', adjustment: 'otherAddBack' }).available).toBe(false)
  })
})

describe('2069-A-SD 2026', () => {
  it('computes the research, innovation and collaborative credits', () => {
    const r = form2069ALines({
      millesime: 2026,
      linesCents: { '1': 10_000_00, '1_to_14_02': 1_000_00, '3a': 100_000_00, '3a_to_14_02': 10_000_00, '13': 80_000_00, '16a': 50_000_00, '23a': 5_000_00, '65': 500_000_00, '82a': 100_000_00, '87': 100_000_00 },
    })
    if (!r.available) throw new Error('2026 held')
    expect(r.frameIIIB).toBe(false)
    expect(r.lines).toMatchObject({ '6': 47_800, '7': 157_800, '13_retained': 60_000, '14': 217_800, '20': 50_000, '26a': 262_800, '36': 78_840, '46a': 78_840, '71': 400_000, '79a': 80_000, '80a': 158_840, '90': 50_000 })
  })
  it('caps the outsourced research and the de minimis collection credit, above 2^31 cents', () => {
    const r = form2069ALines({ millesime: 2026, linesCents: { '3a': 30_000_000_00, '15a': 5_000_000_00, '16a': 60_000_000_00, '26b': 1_000_000_00, '27': 2_000_000_00, '43': 250_000_00, '82a': 8_000_000_00 } })
    if (!r.available) throw new Error('2026 held')
    expect(r.lines).toMatchObject({ '18': 65_000_000, '19': 2_000_000, '20': 10_000_000, '21': 10_000_000, '36': 15_800_000, '38b': 500_000, '45a': 50_000, '83': 6_000_000, '88': 2_400_000 })
  })
  it('leaves cadre III, B to the declarant', () => {
    const r = form2069ALines({ millesime: 2026, linesCents: { '3a': 80_000_000_00, '82a': 1_000_000_00 } })
    expect(r).toMatchObject({ frameIIIB: true, lines: { '46a': 0, '80a': 0 } })
    expect(form2069ALines({ millesime: 2025, linesCents: {} }).available).toBe(false)
    expect(() => form2069ALines({ millesime: 2026, linesCents: { '1': -1 } })).toThrow(RangeError)
  })
})

describe('crédit d\'impôt famille (CGI 244 quater F)', () => {
  it('applies the three rates and the ceiling', () => {
    expect(familyTaxCredit({ asOf: '2026-12-31', childcareCents: 20_000_00, childcareGrantsCents: 2_000_00, personalServicesAidCents: 20_000_00, trainingAndLeaveCents: 15_000_00 })).toMatchObject({
      applicable: true,
      version: 'Cgi244quaterf2023_12_20',
      childcareRatePercent: 50,
      personalServicesRatePercent: 25,
      trainingAndLeaveRatePercent: 10,
      creditCents: 15_500_00,
    })
    expect(familyTaxCredit({ asOf: '2026-12-31', childcareCents: 30_000_000_00 })).toMatchObject({ creditBeforeCeilingCents: 15_000_000_00, ceilingCents: 500_000_00, creditCents: 500_000_00 })
    expect(familyTaxCredit({ asOf: '2023-12-19' })).toMatchObject({ version: 'Cgi244quaterf2009_01_01' })
    expect(familyTaxCredit({ asOf: '2008-12-31' }).applicable).toBe(false)
  })
})

describe('taxe sur les actifs non professionnels: filing', () => {
  it('is paid with the balance of the corporate tax', () => {
    expect(nonProfessionalAssetsTaxFiling({ asOf: '2026-12-31' })).toMatchObject({ applicable: true, annexToResultReturn: true, paymentDeadline: '2027-05-15' })
    expect(nonProfessionalAssetsTaxFiling({ asOf: '2027-06-30' })).toMatchObject({ paymentDeadline: '2027-10-15' })
    expect(nonProfessionalAssetsTaxFiling({ asOf: '2026-02-20' }).applicable).toBe(false)
  })
})

describe('termination indemnities', () => {
  it('splits the taxable part (CGI 80 duodecies)', () => {
    const base = { asOf: '2026-06-30', annualGrossPayCents: 100_000_00, legalOrConventionalCents: 50_000_00, yearlyCeilingCents: PASS_2026 }
    expect(severanceIncomeTaxExemption({ ...base, kind: 'dismissal', indemnityCents: 400_000_00 })).toMatchObject({ applicable: true, nonTaxableCents: 200_000_00, taxableCents: 200_000_00 })
    expect(severanceIncomeTaxExemption({ ...base, kind: 'agreed_termination', indemnityCents: 50_000_00, pensionEntitlement: true })).toMatchObject({ nonTaxableCents: 0, taxableCents: 50_000_00 })
    expect(severanceIncomeTaxExemption({ ...base, kind: 'dismissal', indemnityCents: 30_000_000_00, annualGrossPayCents: 200_000_00 })).toMatchObject({ nonTaxableCents: 288_360_00 })
    expect(severanceIncomeTaxExemption({ ...base, asOf: '2022-12-31', kind: 'dismissal', indemnityCents: 1 }).applicable).toBe(false)
  })
  it('gives the CSG base (CSS L136-1-1, III, 5°)', () => {
    const r = severanceCsgBase({ asOf: '2026-06-30', severanceCents: 60_000_00, legalOrConventionalCents: 20_000_00, nonTaxableCents: 60_000_00, yearlyCeilingCents: PASS_2026 })
    expect(r).toMatchObject({ applicable: true, fullySubject: false, excludedCents: 20_000_00, subjectCents: 40_000_00 })
    expect(severanceCsgBase({ asOf: '2026-06-30', severanceCents: 500_000_00, legalOrConventionalCents: 100_000_00, nonTaxableCents: 200_000_00, yearlyCeilingCents: PASS_2026 })).toMatchObject({ fullySubject: true, excludedCents: 0, subjectCents: 500_000_00 })
    expect(severanceCsgBase({ asOf: '2024-11-30', severanceCents: 1, legalOrConventionalCents: 0, nonTaxableCents: 0, yearlyCeilingCents: PASS_2026 }).applicable).toBe(false)
  })
})

describe('employer health contributions (CGI 83, 1° quater)', () => {
  it('adds the health share and the excess to the taxable pay', () => {
    const r = employerHealthTaxableShare({ asOf: '2026-06-30', annualGrossPayCents: 40_000_00, yearlyCeilingCents: PASS_2026, employerHealthCents: 600_00, employerOtherCents: 400_00, employeeCents: 300_00 })
    expect(r).toMatchObject({ applicable: true, limitCents: 3_203_00 })
    if (!r.applicable) throw new Error('held')
    expect(r.addedToTaxablePayCents).toBe(600_00 + r.excessCents)
  })
})

describe('yearly obligations: thresholds and DSN periods', () => {
  it('gives the headcount thresholds', () => {
    expect(yearlyObligationThreshold({ asOf: '2026-01-01', obligation: 'disabled_employment' })).toMatchObject({ applicable: true, threshold: 20, strictlyAbove: false })
    expect(yearlyObligationThreshold({ asOf: '2026-01-01', obligation: 'profit_sharing' })).toMatchObject({ threshold: 50 })
    expect(yearlyObligationThreshold({ asOf: '2019-12-31', obligation: 'housing_contribution' })).toMatchObject({ threshold: 20 })
    expect(yearlyObligationThreshold({ asOf: '2020-01-01', obligation: 'housing_contribution' })).toMatchObject({ threshold: 50 })
    expect(yearlyObligationThreshold({ asOf: '2026-01-01', obligation: 'apprenticeship_contribution_higher_rate' })).toMatchObject({ threshold: 2000, strictlyAbove: true })
    expect(yearlyObligationThreshold({ asOf: '2021-12-31', obligation: 'apprenticeship_contribution_higher_rate' }).applicable).toBe(false)
  })
  it('gives the DSN of the employment obligation of disabled workers', () => {
    expect(disabledEmploymentDeclarationPeriod({ asOf: '2021-01-01', year: 2020 })).toMatchObject({ applicable: true, period: '2021-02' })
    expect(disabledEmploymentDeclarationPeriod({ asOf: '2023-04-22', year: 2022 })).toMatchObject({ period: '2023-02' })
    expect(disabledEmploymentDeclarationPeriod({ asOf: '2027-01-15', year: 2026 })).toMatchObject({ version: 'Travaild52128_2023_04_23', period: '2027-04' })
    expect(disabledEmploymentDeclarationPeriod({ asOf: '2020-12-31', year: 2020 }).applicable).toBe(false)
  })
  it('gives the pay of the declaration of risk factors', () => {
    expect(riskExposureDeclaration({ asOf: '2026-12-31', year: 2026, runningAtYearEnd: true, dsnDueOnThe5th: true })).toMatchObject({ due: true, latestPayPeriod: '2026-12', correctionDeadline: '2027-04-05' })
    expect(riskExposureDeclaration({ asOf: '2026-06-15', year: 2026, runningAtYearEnd: false, contractEnd: '2026-06-15', lastedOneMonth: true, dsnDueOnThe5th: false })).toMatchObject({ due: true, latestPayPeriod: '2026-06', correctionDeadline: '2027-04-15' })
    expect(riskExposureDeclaration({ asOf: '2026-06-15', year: 2026, runningAtYearEnd: false, contractEnd: '2026-06-15', lastedOneMonth: false, dsnDueOnThe5th: false })).toMatchObject({ due: false })
    expect(riskExposureDeclaration({ asOf: '2018-12-31', year: 2018, runningAtYearEnd: true, dsnDueOnThe5th: true }).applicable).toBe(false)
  })
})

describe('DSN codes', () => {
  it('gives the codes of the forfait social at 20 % and of the L137-12 contribution', () => {
    expect(dsnContributionCodes({ asOf: '2026-03-01', contribution: 'forfait_social_20' })).toMatchObject({ applicable: true, version: 'CT2026', individualContributionCode: '071', baseCode: '14', establishmentContributionCode: '045', ctp: '012' })
    expect(dsnContributionCodes({ asOf: '2027-01-01', contribution: 'termination_employer_contribution' })).toMatchObject({ version: 'CT2027', individualContributionCode: '093', ctp: '719' })
    expect(dsnContributionCodes({ asOf: '2025-12-31', contribution: 'forfait_social_20' }).applicable).toBe(false)
  })
})
