import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../src/api/formulaires.js'
import {
  form2050Assets,
  form2051Liabilities,
  form2053Result,
  form2054FixedAssets,
  form2056Provisions,
  form2058ATaxResult,
  form2058BLeaveAndComponents,
  form2058CMiscellaneous,
  form2058CSocialGrossIncome,
  form2059EValueAdded,
} from '../src/index.js'

const EUR = 100
/** 30 000 000,50 €, in cents: above 2^31 cents, rounds up to 30 000 001 €. */
const BIG = 3_000_000_050

function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`no form for ${r.millesime}`)
  return r
}

describe.each([2025, 2026])('liasse 2050, « dont » boxes, millésime %i', (m) => {
  it('2050-SD renvois CP and CR, checked against the net of their lines', () => {
    const r = held(form2050Assets({ millesime: m, boxes: { CS: 1_000 * EUR, CT: 200 * EUR, BX: 500 * EUR, BY: 99 * EUR }, renvois: { CP: 800 * EUR, CR: 40_050 } }))
    expect(r.renvois?.lines).toEqual({ CP: 800, CR: 401 })
    expect(r.renvois?.parts.find((p) => p.box === 'CP')).toMatchObject({ partOfAmount: 800, within: true })
    expect(r.renvois?.allWithin).toBe(true)
    const over = held(form2050Assets({ millesime: m, boxes: { CS: 1_000 * EUR, CT: 200 * EUR }, renvois: { CP: 801 * EUR } }))
    expect(over.renvois?.allWithin).toBe(false)
    expect(held(form2050Assets({ millesime: m, boxes: {} })).renvois).toBeUndefined()
  })

  it('2051-SD renvois 1B to EH; EG within the total EC computed', () => {
    const debts = { DS: 300 * EUR, DU: 200 * EUR }
    const r = held(form2051Liabilities({ millesime: m, boxes: { DA: 100 * EUR, DC: 50 * EUR, DD: 10 * EUR, DF: 5 * EUR, ...debts }, netAssetsCents: 0, renvois: { '1B': 100 * EUR, '1C': 20 * EUR, '1D': 20 * EUR, '1E': 10 * EUR, EF: 15 * EUR, EG: 500 * EUR, EH: BIG } }))
    expect(r.renvois?.lines).toMatchObject({ '1B': 100, EG: 500, EH: 30_000_001 })
    expect(r.renvois?.parts.filter((p) => !p.within).map((p) => p.box)).toEqual(['EH'])
    expect(r.renvois?.allWithin).toBe(false)
  })

  it('2053-SD renvois, the boxes of the 2052-SD given with them', () => {
    const hh = m === 2025 ? 'HG' : 'HH'
    const r = held(
      form2053Result({
        millesime: m,
        boxes: { FR: 1_000 * EUR, [hh]: 300 * EUR },
        renvois: { HY: 600 * EUR, '1G': 400 * EUR, FZ: 1_000 * EUR, A2: 700 * EUR, A5: 300 * EUR, RC: 300 * EUR, FW: 50 * EUR, HX: 350 * EUR },
      }),
    )
    expect(r.renvois?.parts.find((p) => p.box === 'HY')).toMatchObject({ amount: 600, partOfAmount: 1_000, within: true })
    expect(r.renvois?.parts.find((p) => p.box === 'RC')).toMatchObject({ partOf: [hh], partOfAmount: 300, within: true })
    expect(r.renvois?.parts.find((p) => p.box === 'HX')).toMatchObject({ partOfAmount: 350, within: true })
    expect(r.renvois?.parts.find((p) => p.box === 'A5')).toMatchObject({ partOfAmount: 700, within: true })
    expect(r.renvois?.allWithin).toBe(true)
    const over = held(form2053Result({ millesime: m, boxes: {}, renvois: { HO: 1, FQ: 0 } }))
    expect(over.renvois?.allWithin).toBe(true)
    expect(held(form2053Result({ millesime: m, boxes: {}, renvois: { HO: 60, FQ: 0 } })).renvois?.allWithin).toBe(false)
  })

  it('2053-SD renvois of the millésime: A1, A6, A7, A9 on 2025; A10, A11 on 2026', () => {
    const r = held(form2053Result({ millesime: m, boxes: {}, renvois: {} }))
    const boxes = r.renvois?.parts.map((p) => p.box) ?? []
    expect(boxes.includes('A1')).toBe(m === 2025)
    expect(boxes.includes('A10')).toBe(m === 2026)
    expect(boxes).toHaveLength(m === 2025 ? 21 : 19)
  })

  it('2054-SD « dont composants » L9 to M3, part of the gross value at the opening', () => {
    const r = held(form2054FixedAssets({ millesime: m, boxes: { KJ: 1_000 * EUR, KM: 500 * EUR }, components: { L9: 400 * EUR, M1: 600 * EUR } }))
    expect(r.components?.lines).toEqual({ L9: 400, M1: 600, M2: 0, M3: 0 })
    expect(r.components?.parts.map((p) => p.within)).toEqual([true, false, true, true])
  })

  it('2056-SD box 10, titres mis en équivalence, rounded', () => {
    expect(held(form2056Provisions({ millesime: m, boxes: {}, equityMethodDepreciationCents: BIG })).line10).toBe(30_000_001)
    expect(held(form2056Provisions({ millesime: m, boxes: {} })).line10).toBeUndefined()
  })

  it('2058-A-SD « dont » boxes: RB in RA, SW and SU in WQ, X9 to YL in XG', () => {
    const r = held(
      form2058ATaxResult({
        millesime: m,
        accountingResultCents: 0,
        boxes: { RA: 100 * EUR, WQ: 100 * EUR, XG: 50 * EUR },
        parts: { RB: 100 * EUR, SW: 60 * EUR, SU: 40 * EUR, X9: 30 * EUR, YL: 51 * EUR },
      }),
    )
    expect(r.parts?.parts.filter((p) => !p.within).map((p) => p.box)).toEqual(['YL'])
    expect(r.parts?.lines).toMatchObject({ RB: 100, SW: 60, SU: 40, X9: 30, YL: 51, YH: 0 })
  })

  it('2058-B-SD ZT, L1 and the net amount of the méthode par composants', () => {
    expect(held(form2058BLeaveAndComponents({ millesime: m, paidLeaveDotationsCents: BIG, componentsOpeningCents: -1_000 * EUR, componentsImputationsCents: -250 * EUR }))).toMatchObject({
      lines: { ZT: 30_000_001, L1: -1_000 },
      componentsNetClosing: -750,
    })
  })

  it('2058-C-SD renseignements divers: ZK, ZR, RG, RH, group boxes, JH', () => {
    const r = held(form2058CMiscellaneous({ millesime: m, highestInterestRatePercent: 3.5, subsidiariesAndHoldings: true, boxes: { RG: BIG, JA: 1_000 * EUR, JF: 2_000 * EUR }, groupRole: 'subsidiary' }))
    expect(r).toMatchObject({ ZK: 3.5, ZR: 1, JH: 2, lines: { RG: 30_000_001, RH: 0, JA: 1_000, JF: 2_000 } })
    expect(held(form2058CMiscellaneous({ millesime: m, subsidiariesAndHoldings: false }))).toMatchObject({ ZK: 0, ZR: 0, JH: 0 })
    expect(held(form2058CMiscellaneous({ millesime: m, subsidiariesAndHoldings: false, groupRole: 'parent' })).JH).toBe(1)
    expect(() => form2058CMiscellaneous({ millesime: m, highestInterestRatePercent: 3.456, subsidiariesAndHoldings: false })).toThrow(RangeError)
  })

  it('2059-E-SD workforce YP, EV and the waiver of the 1330-CVAE-SD, GX brought to twelve months, EY, HX', () => {
    const waiver = {
      singleCfeEstablishment: true, employeesOffSiteOverThreeMonths: false, civilSocietyOfMeans: false, severalActivitiesOfDifferentKinds: false,
      severalExercicesClosed: false, merger: false, buildingsWithoutEmployeeNorEstablishment: false, exerciceOverTwelveMonthsAfterCreation: false, microEnterprise: false,
    }
    const r = held(
      form2059EValueAdded({
        millesime: m,
        boxes: { OA: 36_000_000 * EUR },
        workforce: { quarterEndHeadcounts: [10, 11, 12, 13], apprentices: 1, disabled: 0.5, singleEstablishment: true, waiver, months: 18, taxYear: m, cvaeWorkforce: 12, groupTurnoverCents: BIG },
      }),
    )
    expect(r.lines.OX).toBe(36_000_000)
    expect(r.workforce).toEqual({ workforce: { YP: 11.5, YF: 1, YG: 0.5, RL: 0 }, withinAverage: true, cvae1330Waived: true, lines: { GX: 24_000_000, HX: 30_000_001, EY: 12 } })
    const noWaiver = held(form2059EValueAdded({ millesime: m, boxes: {}, workforce: { quarterEndHeadcounts: [], apprentices: 1, singleEstablishment: true, waiver: { ...waiver, merger: true }, months: 12, taxYear: m } }))
    expect(noWaiver.workforce).toMatchObject({ workforce: { YP: 0 }, withinAverage: false, cvae1330Waived: false })
    expect(held(form2059EValueAdded({ millesime: m, boxes: {} })).workforce).toBeUndefined()
  })
})

describe('2058-C-SD revenu brut social (millésime 2026)', () => {
  it('sole trader: WR − XH + add-backs + exceptional deductions + JQ − JR, positive in JT', () => {
    const r = held(form2058CSocialGrossIncome({ millesime: 2026, boxes: { WR: BIG, XH: 1_000 * EUR, RD: 1_000 * EUR, X9: 2_500 * EUR }, companyManagerOrPartner: false }))
    expect(r.lines).toEqual({ JS: 0, JT: 30_002_501 })
    // Each box rounded to the euro first: WR is 30 000 001 €.
    expect(r.amountCents).toBe((30_000_001 + 2_500) * EUR)
  })

  it('manager or partner: WB, WD and SU deducted; negative in JS', () => {
    const r = held(form2058CSocialGrossIncome({ millesime: 2026, boxes: { WR: 1_000 * EUR, WB: 5_000 * EUR, WD: 2_000 * EUR, SU: 300 * EUR }, companyManagerOrPartner: true }))
    expect(r.lines).toEqual({ JS: 6_300, JT: 0 })
  })

  it('not on the millésime 2025', () => {
    expect(form2058CSocialGrossIncome({ millesime: 2025, boxes: {}, companyManagerOrPartner: false })).toEqual({ available: false, millesime: 2025 })
  })
})
