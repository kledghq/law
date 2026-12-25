import { describe, expect, it } from 'vitest'
import type { FormHeld, ForMillesime } from '../../src/api/formulaires/formulaires.js'
import { cfeDeclaration1447, cvaeInstalment1329Ac, cvaeLiquidation1329Def, cvaeReference1330, type Cfe1447CCadresInput, type Cfe1447MCadresInput } from '../../src/index.js'

const E = 100
function held<T>(r: ForMillesime<T>): FormHeld & T {
  if (!r.available) throw new Error(`millésime ${r.millesime} not held`)
  return r
}

describe('1330-CVAE-SD: boxes WW, A2, B6, A4 to A8, B1 to B4', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: single establishment, no group`, () => {
      const r = held(cvaeReference1330({ millesime, turnoverCents: 600_000 * E, boxes: { valueAddedCents: 120_000_50, establishmentEmployees: [4] } }))
      expect(r.boxes).toEqual({
        boxWW: null, cessationFilingDeadline: null, boxA2: 120_001, boxB6: null,
        boxA8: [4], boxB4: [], totalEmployees: 4, employeeSplitRequired: false,
      })
    })
    it(`millésime ${millesime}: group above 7 630 000 €, cessation, amounts above 2^31 cents`, () => {
      const r = held(cvaeReference1330({
        millesime, turnoverCents: 30_000_000 * E,
        boxes: { cessationDate: '2026-03-15', valueAddedCents: 25_000_000_40, groupTurnoversCents: [5_000_000 * E, 30_000_000 * E], establishmentEmployees: [4, 2], outsideEmployees: [3] },
      }))
      expect(r.boxes).toEqual({
        boxWW: '2026-03-15', cessationFilingDeadline: '2026-05-14', boxA2: 25_000_000, boxB6: 35_000_000,
        boxA8: [4, 2], boxB4: [3], totalEmployees: 9, employeeSplitRequired: true,
      })
    })
    it(`millésime ${millesime}: group below 7 630 000 €, no consolidation`, () => {
      const r = held(cvaeReference1330({ millesime, turnoverCents: 0, boxes: { groupTurnoversCents: [5_000_000 * E, 2_629_999 * E] } }))
      expect(r.boxes?.boxB6).toBeNull()
    })
  }
  it('no boxes without the input', () => {
    expect(held(cvaeReference1330({ millesime: 2026, turnoverCents: 0 })).boxes).toBeUndefined()
  })
})

describe('1329-AC-SD: numbered lines 01 to 18 and N0', () => {
  const input = {
    turnoverCents: 1_000_000_40, actualTurnoverCents: 750_000 * E, groupTurnoverCents: 8_000_000 * E, addedValueCents: 500_000 * E,
    exemptionsCents: 31 * E, increaseCents: 1_000 * E, exemptFromAdditionalTax: true,
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: lines are the boxes`, () => {
      const r = held(cvaeInstalment1329Ac({ millesime, ...input, period: 'september' }))
      expect(r.lines['01']).toBe(1_000_000)
      expect(r.lines['02']).toBe(750_000)
      expect(r.lines['03']).toBe(8_000_000)
      expect(r.lines['04']).toBe(r.boxB)
      expect([r.lines['05'], r.lines['06'], r.lines['07'], r.lines['08']]).toEqual([r.boxC, r.boxD, r.boxE, r.boxF])
      expect([r.lines['09'], r.lines['10'], r.lines['11'], r.lines['12'], r.lines['13']]).toEqual([31, 0, r.boxI, 1_000, 0])
      expect([r.lines['14'], r.lines['15'], r.lines['16'], r.lines['17'], r.lines['18']]).toEqual([r.boxL, r.boxM, 0, r.boxO, r.boxP])
      expect(r.boxN0).toBe(false)
    })
    it(`millésime ${millesime}: above 2^31 cents`, () => {
      const r = held(cvaeInstalment1329Ac({ millesime, turnoverCents: 60_000_000 * E, addedValueCents: 30_000_000_60 }))
      expect([r.lines['01'], r.lines['02'], r.lines['03'], r.lines['05'], r.lines['06']]).toEqual([60_000_000, 0, 0, 30_000_001, 51_000_000])
    })
  }
})

describe('1329-DEF: numbered lines 01 to 26 and K0', () => {
  for (const millesime of [2024, 2025]) {
    it(`millésime ${millesime}: lines are the boxes`, () => {
      const r = held(cvaeLiquidation1329Def({
        millesime, turnoverCents: 1_000_000_40, actualTurnoverCents: 750_000 * E, groupTurnoverCents: 8_000_000 * E, addedValueCents: 500_000 * E,
        exemptionsCents: 31 * E, cvaeInstalmentsCents: 100 * E,
      }))
      expect([r.lines['01'], r.lines['02'], r.lines['03'], r.lines['04']]).toEqual([1_000_000, 750_000, 8_000_000, r.boxB])
      expect([r.lines['05'], r.lines['06'], r.lines['07'], r.lines['08'], r.lines['09'], r.lines['10']]).toEqual([r.boxC, r.boxD, r.boxE, r.boxF, 31, 0])
      expect([r.lines['11'], r.lines['12'], r.lines['13'], r.lines['14']]).toEqual([r.boxI1, r.boxI2, r.boxI3, r.boxI4])
      expect([r.lines['15'], r.lines['16'], r.lines['17'], r.lines['18'], r.lines['19']]).toEqual([r.boxJ1, r.boxJ2, r.boxJ3, r.boxJ4, 0])
      expect([r.lines['20'], r.lines['21'], r.lines['22'], r.lines['23']]).toEqual([r.boxL1, r.boxL2, r.boxL3, r.boxL4])
      expect([r.lines['24'], r.lines['25'], r.lines['26']]).toEqual([r.boxM, r.boxN, r.boxO])
      expect(r.boxK0).toBe(false)
    })
    it(`millésime ${millesime}: above 2^31 cents`, () => {
      const r = held(cvaeLiquidation1329Def({ millesime, turnoverCents: 60_000_000 * E, addedValueCents: 30_000_000_60 }))
      expect([r.lines['01'], r.lines['05'], r.lines['06']]).toEqual([60_000_000, 30_000_001, 51_000_000])
    })
  }
})

describe('1447-C-SD: cadres A1 to D3', () => {
  const cadres: Cfe1447CCadresInput = {
    origin: 'creation',
    b1: { created: true, creationDate: '2026-03-01', employees: 3, apprentices: 1, turnoverCents: 30_000_000_50, bareRentalCents: 100_000 * E },
    b2: { principal: true, employees: 3, operatingWeeks: 40, seasonalWeeks: 20, hydraulicPercent: 12.34 },
    properties: [{ occupiedFrom: '2026-03-01', totalArea: 120, professional: 100, dwelling: 20, shop: 60, offices: 40, occupation: 'tenant', parkingPlaces: 2, reductionPercent: 75 }],
    exemption: { kind: 'priorityDistrict', percent: 50 },
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: consistent declaration, amounts above 2^31 cents`, () => {
      const r = held(cfeDeclaration1447({ millesime, form: 'C', receiptsCents: 0, cadres1447C: cadres }))
      expect(r.cadres1447C).toEqual({
        b1EmployeesConsistent: true, exemptFromMinimumContribution: false, bareRentalTaxable: true, seasonal: true,
        hydraulicPercentValid: true, b2Due: true, propertiesConsistent: true, exemptionValid: true,
      })
    })
    it(`millésime ${millesime}: inconsistent declaration`, () => {
      const r = held(cfeDeclaration1447({
        millesime, form: 'C', receiptsCents: 0,
        cadres1447C: {
          ...cadres, homeArea: 15,
          b1: { created: false, creationDate: '2010-01-01', employees: 1, apprentices: 2, turnoverCents: 5_000 * E, bareRentalCents: 99_999 * E },
          b2: { seasonalWeeks: 42, hydraulicPercent: 100.01 },
          properties: [{ occupiedFrom: '2026-03-01', totalArea: 120, professional: 100, shop: 60, offices: 40, occupation: 'owner', reductionPercent: 30 }],
          exemption: { kind: 'priorityDistrict', percent: 120 },
        },
      }))
      expect(r.cadres1447C).toEqual({
        b1EmployeesConsistent: false, exemptFromMinimumContribution: true, bareRentalTaxable: false, seasonal: false,
        hydraulicPercentValid: false, b2Due: false, propertiesConsistent: false, exemptionValid: false,
      })
    })
  }
  it('form M takes no cadres1447C', () => {
    expect(held(cfeDeclaration1447({ millesime: 2026, form: 'M', receiptsCents: 0, cadres1447C: cadres })).cadres1447C).toBeUndefined()
  })
})

describe('1447-M-SD: motifs and cadres A1 to D3', () => {
  const cadres: Cfe1447MCadresInput = {
    reasons: [{ kind: 'bareRentalThreshold' }, { kind: 'areaIncrease' }],
    b1: { creationDate: '2020-03-01', employees: 3, apprentices: 1, turnoverCents: 30_000_000_50, bareRentalCents: 100_000 * E },
    b2: { principal: true, seasonalWeeks: 20, hydraulicPercent: 12.34 },
    properties: [{ occupiedFrom: '2020-03-01', totalArea: 120, professional: 100, dwelling: 20, shop: 60, offices: 40, occupation: 'tenant', parkingPlaces: 2, reductionPercent: 75, firstYear: 2024 }],
    exemption: { kind: 'creationExtension', percent: 50, cfe: true },
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: consistent declaration, amounts above 2^31 cents`, () => {
      const r = held(cfeDeclaration1447({ millesime, form: 'M', receiptsCents: 0, cadres1447M: cadres }))
      expect(r.cadres1447M).toEqual({
        b1EmployeesConsistent: true, exemptFromMinimumContribution: false, bareRentalTaxable: true, bareRentalReasonInconsistent: false,
        seasonal: true, hydraulicPercentValid: true, cDue: true, propertiesConsistent: true, exemptionValid: true,
      })
    })
    it(`millésime ${millesime}: inconsistent declaration`, () => {
      const r = held(cfeDeclaration1447({
        millesime, form: 'M', receiptsCents: 0,
        cadres1447M: {
          reasons: [{ kind: 'bareRentalThreshold' }, { kind: 'cessation', date: '2026-06-30' }], homeArea: 15,
          b1: { creationDate: '2010-01-01', employees: 1, apprentices: 2, turnoverCents: 5_000 * E, bareRentalCents: 99_999 * E },
          b2: { seasonalWeeks: 42, hydraulicPercent: 100.01 },
          properties: [{ occupiedFrom: '2020-03-01', totalArea: 120, professional: 100, shop: 60, offices: 40, occupation: 'owner', reductionPercent: 30 }],
          exemption: { kind: millesime === 2025 ? 'newCompany44Sexies' : 'newCompany' },
        },
      }))
      expect(r.cadres1447M).toEqual({
        b1EmployeesConsistent: false, exemptFromMinimumContribution: true, bareRentalTaxable: false, bareRentalReasonInconsistent: true,
        seasonal: false, hydraulicPercentValid: false, cDue: false, propertiesConsistent: false, exemptionValid: false,
      })
    })
  }
  it('a property given up keeps cadre C due with A2 ticked', () => {
    const r = held(cfeDeclaration1447({
      millesime: 2026, form: 'M', receiptsCents: 0,
      cadres1447M: { ...cadres, homeArea: 10, properties: [{ ...cadres.properties![0], occupiedUntil: '2026-01-31' }] },
    }))
    expect(r.cadres1447M?.cDue).toBe(true)
  })
  it('a 2025 exemption line is refused on 2026', () => {
    // The exemptions of both millésimes are one enumeration (Cfe1447m_declaration_types):
    // the 2026 cadre D does not print this one, so it is not a valid demand there.
    const r = held(cfeDeclaration1447({ millesime: 2026, form: 'M', receiptsCents: 0, cadres1447M: { ...cadres, exemption: { kind: 'ruralRevitalisation', cfe: true } } }))
    expect(r.cadres1447M?.exemptionValid).toBe(false)
  })
})
