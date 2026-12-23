import { describe, expect, it } from 'vitest'
import {
  agreementDismissalIndemnity,
  agreementMinimumWage,
  agreementNoticePeriod,
  agreementWorkingTimePayFloor,
  collectiveAgreements,
  minimumWage,
  socialSecurityCeiling,
  type AgreementAnswer,
  type Applicable,
} from '../../src/index.js'

function ok<T>(r: AgreementAnswer<T>): Applicable & T {
  if (!r.available) throw new Error(`not available: ${r.reason}`)
  return r
}

const etam = (coefficient: number) => ({ category: 'etam' as const, coefficient })
const ic = (coefficient: number) => ({ category: 'ic' as const, coefficient })

describe('collectiveAgreements', () => {
  it('lists the IDCC held with their name and dates', () => {
    const list = collectiveAgreements()
    expect(list.map((a) => a.idcc)).toEqual([1486, 1979, 2216])
    expect(list[0].name).toContain('Syntec')
    expect(list[0].minimumWage.from).toBe('2022-08-01')
    expect(list[1].minimumWage.period).toBe('hour')
    expect(list[2].minimumWage.versionsFrom.at(-1)).toBe('2026-08-01')
    expect(list[1].noticePeriod).toBeNull()
  })
  it('returns copies', () => {
    collectiveAgreements()[0].minimumWage.versionsFrom.push('x')
    expect(collectiveAgreements()[0].minimumWage.versionsFrom).not.toContain('x')
  })
})

describe('agreementMinimumWage, IDCC 1486', () => {
  it('gives the ETAM grid of each salary agreement from its date of effect', () => {
    expect(agreementMinimumWage({ idcc: 1486, asOf: '2022-07-31', classification: etam(240) }).available).toBe(false)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2022-08-01', classification: etam(230) })).minimumCents).toBe(163_500)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2022-12-31', classification: etam(240) })).minimumCents).toBe(164_300)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2023-01-01', classification: etam(240) })).minimumCents).toBe(171_500)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2024-12-31', classification: etam(500) })).minimumCents).toBe(241_500)
    const r = ok(agreementMinimumWage({ idcc: 1486, asOf: '2025-01-01', classification: etam(500) }))
    expect(r.minimumCents).toBe(249_000)
    expect(r.version).toBe('Idcc1486salaires2025_01_01')
    expect(r.sources[0].url).toBe('https://www.legifrance.gouv.fr/conv_coll/id/KALIARTI000050228718')
    expect(r.period).toBe('month')
  })
  it('refuses a coefficient removed from the grid', () => {
    const r = agreementMinimumWage({ idcc: 1486, asOf: '2023-01-01', classification: etam(230) })
    expect(r.available).toBe(false)
    if (!r.available) expect(r.reason).toContain('coefficient 230')
  })
  it('gives the IC grid, the two coefficients of position 2.1 apart', () => {
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2024-06-01', classification: ic(105) })).minimumCents).toBe(224_100)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2024-06-01', classification: ic(115) })).minimumCents).toBe(245_400)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2026-12-19', classification: ic(270) })).minimumCents).toBe(575_500)
  })
  it('compares with the SMIC, which prevails when higher', () => {
    const r = ok(agreementMinimumWage({ idcc: 1486, asOf: '2026-12-19', classification: etam(240) }))
    const smic = minimumWage({ asOf: '2026-12-19' })
    if (!smic.applicable) throw new Error('no SMIC')
    expect(r.smicCents).toBe(smic.monthlyCents)
    expect(r.floorCents).toBe(Math.max(181_500, smic.monthlyCents!))
  })
  it('checks a pay, amounts above 2^31 cents included', () => {
    const low = ok(agreementMinimumWage({ idcc: 1486, asOf: '2025-03-01', classification: ic(95), payCents: 213_000 }))
    expect(low.compliant).toBe(false)
    expect(low.shortfallCents).toBe(500)
    const big = ok(agreementMinimumWage({ idcc: 1486, asOf: '2025-03-01', classification: ic(95), payCents: 2_147_483_648 }))
    expect(big.compliant).toBe(true)
    expect(big.shortfallCents).toBe(0)
    expect(ok(agreementMinimumWage({ idcc: 1486, asOf: '2025-03-01', classification: ic(95) })).compliant).toBeNull()
  })
  it('asks for the classification', () => {
    const r = agreementMinimumWage({ idcc: 1486, asOf: '2025-03-01', classification: { level: 2 } })
    expect(r.available).toBe(false)
    if (!r.available) expect(r.reason).toContain('category, coefficient')
  })
})

describe('agreementMinimumWage, IDCC 1979 and 2216', () => {
  it('gives the HCR hourly grid by niveau and échelon', () => {
    expect(agreementMinimumWage({ idcc: 1979, asOf: '2022-03-31', classification: { level: 1, echelon: 1 } }).available).toBe(false)
    expect(ok(agreementMinimumWage({ idcc: 1979, asOf: '2022-04-01', classification: { level: 1, echelon: 1 } })).minimumCents).toBe(1_101)
    expect(ok(agreementMinimumWage({ idcc: 1979, asOf: '2023-10-01', classification: { level: 5, echelon: 3 } })).minimumCents).toBe(2_781)
    const r = ok(agreementMinimumWage({ idcc: 1979, asOf: '2024-12-01', classification: { level: 2, echelon: 2 }, payCents: 1_254 }))
    expect(r.period).toBe('hour')
    expect(r.minimumCents).toBe(1_255)
    expect(r.compliant).toBe(false)
    expect(r.shortfallCents).toBe(1)
    expect(agreementMinimumWage({ idcc: 1979, asOf: '2024-12-01', classification: { level: 6, echelon: 1 } }).available).toBe(false)
  })
  it('gives the 2216 grid, période d\'accueil apart', () => {
    expect(agreementMinimumWage({ idcc: 2216, asOf: '2022-08-31', classification: { level: 1, welcomePeriod: true } }).available).toBe(false)
    const a = ok(agreementMinimumWage({ idcc: 2216, asOf: '2022-09-01', classification: { level: 1, welcomePeriod: true } }))
    expect(a.minimumCents).toBe(168_487)
    expect(a.monthly151Cents).toBe(160_467)
    expect(a.annualGuaranteedCents).toBe(2_190_300)
    expect(a.hourlyRateCents).toBe(1_058)
    const b = ok(agreementMinimumWage({ idcc: 2216, asOf: '2026-08-01', classification: { level: 5 } }))
    expect(b.hourlyRateCents).toBe(1_360.8)
    expect(b.minimumCents).toBe(216_703)
    expect(ok(agreementMinimumWage({ idcc: 2216, asOf: '2026-07-31', classification: { level: 4, welcomePeriod: false } })).version).toBe('Idcc2216salaires2025_08_01')
  })
  it('refuses niveau 9 and an unknown step', () => {
    const r = agreementMinimumWage({ idcc: 2216, asOf: '2026-08-01', classification: { level: 9 } })
    expect(r.available).toBe(false)
    if (!r.available) expect(r.reason).toContain('hors grille')
    expect(agreementMinimumWage({ idcc: 2216, asOf: '2026-08-01', classification: { level: 2 } }).available).toBe(false)
  })
  it('refuses an IDCC not held', () => {
    const r = agreementMinimumWage({ idcc: 3248, asOf: '2026-08-01', classification: { level: 1 } })
    expect(r.available).toBe(false)
    expect(r.applicable).toBe(false)
  })
})

describe('agreementNoticePeriod', () => {
  it('follows the 1987 convention, then the convention of 2021', () => {
    const before = ok(agreementNoticePeriod({ idcc: 1486, asOf: '2023-04-30', classification: etam(240), seniorityMonths: 24 }))
    expect(before.months).toBe(2)
    expect(before.version).toBe('Idcc1486ccn1987_1991_07_05')
    const after = ok(agreementNoticePeriod({ idcc: 1486, asOf: '2023-05-01', classification: etam(240), seniorityMonths: 23 }))
    expect(after.months).toBe(1)
    expect(after.version).toBe('Idcc1486ccn2023_05_01')
    expect(ok(agreementNoticePeriod({ idcc: 1486, asOf: '2026-12-19', classification: etam(400), seniorityMonths: 1 })).months).toBe(2)
    expect(ok(agreementNoticePeriod({ idcc: 1486, asOf: '2026-12-19', classification: ic(95), seniorityMonths: 1 })).months).toBe(3)
    const grave = ok(agreementNoticePeriod({ idcc: 1486, asOf: '2026-12-19', classification: ic(95), seniorityMonths: 60, noNotice: true }))
    expect(grave.noticeDue).toBe(false)
    expect(grave.months).toBe(0)
  })
  it('is unavailable where not held', () => {
    expect(agreementNoticePeriod({ idcc: 1486, asOf: '1991-07-04', classification: ic(95), seniorityMonths: 1 }).available).toBe(false)
    expect(agreementNoticePeriod({ idcc: 1979, asOf: '2026-12-19', classification: { level: 1, echelon: 1 }, seniorityMonths: 1 }).available).toBe(false)
    expect(agreementNoticePeriod({ idcc: 1486, asOf: '2026-12-19', classification: { category: 'etam' }, seniorityMonths: 1 }).available).toBe(false)
  })
})

describe('agreementDismissalIndemnity', () => {
  it('pays the higher of the conventional and legal indemnities (art. 4.5)', () => {
    const r = ok(agreementDismissalIndemnity({ idcc: 1486, asOf: '2026-12-19', classification: ic(130), seniorityMonths: 24, fullYears: 2, last12MonthsCents: 6_000_000 }))
    expect(r.monthsOfPay).toBeCloseTo(2 / 3)
    expect(r.conventionalCents).toBe(333_333)
    expect(r.legalCents).toBe(250_000)
    expect(r.indemnityCents).toBe(333_333)
    // The legal reference takes the last 3 months when higher (R1234-4).
    const l = ok(agreementDismissalIndemnity({ idcc: 1486, asOf: '2026-12-19', classification: etam(240), seniorityMonths: 60, fullYears: 5, last12MonthsCents: 3_600_000, last3MonthsCents: 1_080_000 }))
    expect(l.conventionalCents).toBe(375_000)
    expect(l.legalCents).toBe(450_000)
    expect(l.indemnityCents).toBe(450_000)
  })
  it('follows arts. 18 and 19 of 1987 before 1 May 2023', () => {
    const r = ok(agreementDismissalIndemnity({ idcc: 1486, asOf: '2023-04-30', classification: ic(130), seniorityMonths: 36, fullYears: 3, last12MonthsCents: 6_000_000 }))
    expect(r.version).toBe('Idcc1486ccn1987_1996_01_25')
    expect(r.conventionalCents).toBe(500_000)
    expect(r.legalCents).toBe(375_000)
    expect(r.indemnityCents).toBe(500_000)
    // Under 2 years, only the legal indemnity.
    const y = ok(agreementDismissalIndemnity({ idcc: 1486, asOf: '2023-04-30', classification: ic(130), seniorityMonths: 12, fullYears: 1, last12MonthsCents: 6_000_000 }))
    expect(y.conventionalCents).toBe(0)
    expect(y.legalCents).toBe(125_000)
    expect(y.indemnityCents).toBe(125_000)
    expect(y.due).toBe(true)
  })
  it('handles amounts above 2^31 cents', () => {
    const r = ok(agreementDismissalIndemnity({ idcc: 1486, asOf: '2026-12-19', classification: ic(270), seniorityMonths: 36, fullYears: 3, last12MonthsCents: 30_000_000_000 }))
    expect(r.conventionalCents).toBe(2_500_000_000)
    expect(r.indemnityCents).toBe(2_500_000_000)
  })
  it('is unavailable where not held', () => {
    expect(agreementDismissalIndemnity({ idcc: 2216, asOf: '2026-12-19', classification: { level: 1 }, seniorityMonths: 36, fullYears: 3, last12MonthsCents: 1 }).available).toBe(false)
    expect(agreementDismissalIndemnity({ idcc: 1486, asOf: '1996-01-24', classification: ic(130), seniorityMonths: 36, fullYears: 3, last12MonthsCents: 1 }).available).toBe(false)
  })
})

describe('agreementWorkingTimePayFloor', () => {
  it('gives the forfait jours floor, 122 % at position 2.3 from 1 July 2024', () => {
    const before = ok(agreementWorkingTimePayFloor({ idcc: 1486, asOf: '2024-06-30', arrangement: 'forfait-jours', classification: ic(150), annualPayCents: 4_609_440 }))
    expect(before.rate).toBe(1.2)
    expect(before.floorCents).toBe(4_609_440)
    expect(before.compliant).toBe(true)
    const after = ok(agreementWorkingTimePayFloor({ idcc: 1486, asOf: '2024-07-01', arrangement: 'forfait-jours', classification: ic(150), annualPayCents: 4_609_440 }))
    expect(after.rate).toBe(1.22)
    expect(after.floorCents).toBe(4_686_264)
    expect(after.compliant).toBe(false)
  })
  it('gives the réalisation de missions floor, with the plafond de la sécurité sociale', () => {
    const pass = socialSecurityCeiling({ asOf: '2026-12-19' })
    if (!pass.applicable) throw new Error('no PASS')
    const r = ok(agreementWorkingTimePayFloor({ idcc: 1486, asOf: '2026-12-19', arrangement: 'missions', classification: ic(115), annualPayCents: 2_147_483_648 }))
    expect(r.rate).toBe(1.15)
    expect(r.ceilingCents).toBe(pass.yearlyCents)
    expect(r.floorCents).toBe(Math.max(Math.round(253_000 * 12 * 1.15), pass.yearlyCents))
    expect(r.compliant).toBe(true)
  })
  it('is unavailable elsewhere', () => {
    expect(agreementWorkingTimePayFloor({ idcc: 1979, asOf: '2026-12-19', arrangement: 'missions', classification: { level: 1, echelon: 1 }, annualPayCents: 0 }).available).toBe(false)
    expect(agreementWorkingTimePayFloor({ idcc: 1486, asOf: '2026-12-19', arrangement: 'missions', classification: ic(999), annualPayCents: 0 }).available).toBe(false)
  })
})
