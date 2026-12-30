import { describe, expect, it } from 'vitest'
import * as Cvae1330 from '../../src/modules/Cvae1330_declaration.js'
import * as Cvae1329ac from '../../src/modules/Cvae1329ac_releve.js'
import * as Cvae1329def from '../../src/modules/Cvae1329def_declaration.js'
import * as Cfe1447c from '../../src/modules/Cfe1447c_declaration.js'
import * as Cfe1447m from '../../src/modules/Cfe1447m_declaration.js'
import * as C from '../../src/modules/Cfe1447c_declaration_types.js'
import * as M from '../../src/modules/Cfe1447m_declaration_types.js'
import { absent, cents, date, decimal, decimalOf, int, integer, isoDate, money, optional, present, UNIT, type Money } from '../../src/valeurs.js'

const E = 100
const euros = (m: Money) => cents(m) / 100
const y = (millesime: number) => ({ millesimeIn: integer(millesime) })

describe('1330-CVAE-SD: boxes WW, A2, B6, A4 to A8, B1 to B4', () => {
  const boxes = (millesime: number, b: { cessationDate?: string; valueAddedCents?: number; groupTurnoversCents?: number[]; establishmentEmployees?: number[]; outsideEmployees?: number[] }) => {
    const r = Cvae1330.casesDeLaDeclaration({
      ...y(millesime),
      dateDeCessationIn: b.cessationDate === undefined ? absent : present(date(b.cessationDate)),
      valeurAjouteeIn: money(b.valueAddedCents ?? 0),
      chiffresDAffairesDuGroupeIn: (b.groupTurnoversCents ?? []).map((c) => money(c)),
      etablissementsIn: (b.establishmentEmployees ?? []).map((n) => ({ nombreDeSalaries: integer(n) })),
      lieuxHorsDeLEntrepriseIn: (b.outsideEmployees ?? []).map((n) => ({ nombreDeSalaries: integer(n) })),
    })
    const ww = optional(r.caseWw)
    const deadline = optional(r.dateLimiteDeDepotApresCessation)
    const b6 = optional(r.caseB6)
    return {
      boxWW: ww === null ? null : isoDate(ww), cessationFilingDeadline: deadline === null ? null : isoDate(deadline),
      boxA2: euros(r.caseA2), boxB6: b6 === null ? null : euros(b6),
      boxA8: r.caseA8.map(int), boxB4: r.caseB4.map(int), totalEmployees: int(r.nombreTotalDeSalaries), employeeSplitRequired: r.repartitionDesSalariesDue,
    }
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: single establishment, no group`, () => {
      expect(boxes(millesime, { valueAddedCents: 120_000_50, establishmentEmployees: [4] })).toEqual({
        boxWW: null, cessationFilingDeadline: null, boxA2: 120_001, boxB6: null,
        boxA8: [4], boxB4: [], totalEmployees: 4, employeeSplitRequired: false,
      })
    })
    it(`millésime ${millesime}: group above 7 630 000 euros, cessation, amounts above 2^31 cents`, () => {
      const r = boxes(millesime, { cessationDate: '2026-03-15', valueAddedCents: 25_000_000_40, groupTurnoversCents: [5_000_000 * E, 30_000_000 * E], establishmentEmployees: [4, 2], outsideEmployees: [3] })
      expect(r).toEqual({
        boxWW: '2026-03-15', cessationFilingDeadline: '2026-05-14', boxA2: 25_000_000, boxB6: 35_000_000,
        boxA8: [4, 2], boxB4: [3], totalEmployees: 9, employeeSplitRequired: true,
      })
    })
    it(`millésime ${millesime}: group below 7 630 000 euros, no consolidation`, () => {
      expect(boxes(millesime, { groupTurnoversCents: [5_000_000 * E, 2_629_999 * E] }).boxB6).toBeNull()
    })
  }
})

interface CvaeBase {
  turnoverCents: number; actualTurnoverCents?: number; groupTurnoverCents?: number; addedValueCents: number; exemptionsCents?: number
}
const cvaeCommon = (i: CvaeBase) => ({
  chiffreDAffairesA1In: money(i.turnoverCents),
  periodeDifferenteDeDouzeMoisIn: i.actualTurnoverCents !== undefined,
  chiffreDAffairesReelA2In: money(i.actualTurnoverCents ?? 0),
  membreDUnGroupeIn: i.groupTurnoverCents !== undefined,
  chiffreDAffairesGroupeA3In: money(i.groupTurnoverCents ?? 0),
  valeurAjouteeIn: money(i.addedValueCents),
  caseD0In: false,
  exonerationsIn: money(i.exemptionsCents ?? 0),
  reductionSupplementaireIn: money(0),
})

describe('1329-AC-SD: numbered lines 01 to 18 and N0', () => {
  const instalment = (millesime: number, i: CvaeBase & { increaseCents?: number; exemptFromAdditionalTax?: boolean; september?: boolean }) => {
    const args = {
      ...y(millesime), ...cvaeCommon(i), acompteDeSeptembreIn: i.september ?? false,
      augmentationIn: money(i.increaseCents ?? 0), diminutionIn: money(0), caseM0In: i.exemptFromAdditionalTax ?? false,
    }
    return { r: Cvae1329ac.releveDAcompte(args), l: Cvae1329ac.lignesDuReleve(args) }
  }
  const input = {
    turnoverCents: 1_000_000_40, actualTurnoverCents: 750_000 * E, groupTurnoverCents: 8_000_000 * E, addedValueCents: 500_000 * E,
    exemptionsCents: 31 * E, increaseCents: 1_000 * E, exemptFromAdditionalTax: true,
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: lines are the boxes`, () => {
      const { r, l } = instalment(millesime, { ...input, september: true })
      expect([l.ligne01, l.ligne02, l.ligne03].map(euros)).toEqual([1_000_000, 750_000, 8_000_000])
      expect(decimalOf(l.ligne04)).toBe(decimalOf(r.cadreB))
      expect([l.ligne05, l.ligne06, l.ligne07, l.ligne08]).toEqual([r.cadreC, r.cadreD, r.cadreE, r.cadreF])
      expect([l.ligne09, l.ligne10, l.ligne11, l.ligne12, l.ligne13].map(euros)).toEqual([31, 0, euros(r.cadreI), 1_000, 0])
      // Line 17 is box O on 2025 (complementary contribution), reserved (0) on 2026.
      expect([l.ligne14, l.ligne15, l.ligne16, l.ligne17, l.ligne18].map(euros)).toEqual([euros(r.cadreL), euros(r.cadreM), 0, euros(optional(r.cadreO) ?? money(0)), euros(r.cadreP)])
      expect(l.caseN0).toBe(false)
    })
    it(`millésime ${millesime}: above 2^31 cents`, () => {
      const { l } = instalment(millesime, { turnoverCents: 60_000_000 * E, addedValueCents: 30_000_000_60 })
      expect([l.ligne01, l.ligne02, l.ligne03, l.ligne05, l.ligne06].map(euros)).toEqual([60_000_000, 0, 0, 30_000_001, 51_000_000])
    })
  }
})

describe('1329-DEF: numbered lines 01 to 26 and K0', () => {
  const liquidation = (millesime: number, i: CvaeBase & { cvaeInstalmentsCents?: number }) => {
    const args = {
      ...y(millesime), ...cvaeCommon(i), acomptesCvaeIn: money(i.cvaeInstalmentsCents ?? 0),
      acomptesTaxeAdditionnelleIn: money(0), acompteContributionComplementaireIn: money(0), caseJ0In: false,
    }
    return { r: Cvae1329def.liquidation(args), l: Cvae1329def.lignesDeLaDeclaration(args) }
  }
  for (const millesime of [2024, 2025]) {
    it(`millésime ${millesime}: lines are the boxes`, () => {
      const { r, l } = liquidation(millesime, {
        turnoverCents: 1_000_000_40, actualTurnoverCents: 750_000 * E, groupTurnoverCents: 8_000_000 * E, addedValueCents: 500_000 * E,
        exemptionsCents: 31 * E, cvaeInstalmentsCents: 100 * E,
      })
      expect([l.ligne01, l.ligne02, l.ligne03].map(euros)).toEqual([1_000_000, 750_000, 8_000_000])
      expect(decimalOf(l.ligne04)).toBe(decimalOf(r.cadreB))
      expect([l.ligne05, l.ligne06, l.ligne07, l.ligne08]).toEqual([r.cadreC, r.cadreD, r.cadreE, r.cadreF])
      expect([euros(l.ligne09), euros(l.ligne10)]).toEqual([31, 0])
      expect([l.ligne11, l.ligne12, l.ligne13, l.ligne14]).toEqual([r.cadreI1, r.cadreI2, r.cadreI3, r.cadreI4])
      expect([l.ligne15, l.ligne16, l.ligne17, l.ligne18]).toEqual([r.cadreJ1, r.cadreJ2, r.cadreJ3, r.cadreJ4])
      expect(euros(l.ligne19)).toBe(0)
      expect([l.ligne20, l.ligne21, l.ligne22, l.ligne23]).toEqual([r.cadreL1, r.cadreL2, r.cadreL3, r.cadreL4])
      expect([l.ligne24, l.ligne25, l.ligne26]).toEqual([r.cadreM, r.cadreN, r.cadreO])
      expect(l.caseK0).toBe(false)
    })
    it(`millésime ${millesime}: above 2^31 cents`, () => {
      const { l } = liquidation(millesime, { turnoverCents: 60_000_000 * E, addedValueCents: 30_000_000_60 })
      expect([l.ligne01, l.ligne05, l.ligne06].map(euros)).toEqual([60_000_000, 30_000_001, 51_000_000])
    })
  }
})

const consistentProperty = {
  totalArea: 120, professional: 100, dwelling: 20, shop: 60, offices: 40, parkingPlaces: 2, reductionPercent: 75 as number | undefined,
}

describe('1447-C-SD: cadres A1 to D3', () => {
  type Prop = { occupiedFrom: string; totalArea: number; professional?: number; dwelling?: number; shop?: number; offices?: number; occupation: C.Occupation; parkingPlaces?: number; reductionPercent?: number }
  const cases = (millesime: number, c: {
    homeArea?: number
    b1: { created: boolean; creationDate: string; employees: number; apprentices?: number; turnoverCents: number; bareRentalCents?: number }
    b2: { principal?: boolean; employees?: number; operatingWeeks?: number; seasonalWeeks?: number; hydraulicPercent?: number }
    properties: Prop[]
    exemption: C.ExonerationDuCadreD
  }) => {
    const r = Cfe1447c.casesDeLaDeclaration({
      ...y(millesime),
      inscriteAuRegistreDeLArtisanatIn: false,
      surfaceAuDomicileIn: c.homeArea === undefined ? absent : present(decimal(c.homeArea)),
      origineIn: C.OrigineDeLEtablissement.CreationDEtablissement(UNIT),
      cadreB1In: {
        entrepriseCreee: c.b1.created, dateDeCreation: date(c.b1.creationDate),
        salaries: decimal(c.b1.employees), apprentis: decimal(c.b1.apprentices ?? 0), handicapes: decimal(0), affectesALArtisanat: decimal(0),
        chiffreDAffaires: money(c.b1.turnoverCents), recettesDeLocationNue: money(c.b1.bareRentalCents ?? 0),
      },
      cadreB2In: {
        etablissementPrincipal: c.b2.principal ?? false, salaries: decimal(c.b2.employees ?? 0),
        dureeDExploitationEnSemaines: integer(c.b2.operatingWeeks ?? 0),
        dureeSaisonniereEnSemaines: c.b2.seasonalWeeks === undefined ? absent : present(integer(c.b2.seasonalWeeks)),
        entreeMicroEntrepreneur: absent, tempsPartiel: false, eolienne: false, dateDeRaccordement: absent,
        prorataHydraulique: c.b2.hydraulicPercent === undefined ? absent : present(decimal(c.b2.hydraulicPercent)),
      },
      biensIn: c.properties.map((p) => ({
        debutDOccupation: date(p.occupiedFrom), superficieTotale: decimal(p.totalArea),
        professionnel: decimal(p.professional ?? 0), industriel: decimal(0), commercial: decimal(0), habitation: decimal(p.dwelling ?? 0),
        magasin: decimal(p.shop ?? 0), entrepot: decimal(0), bureaux: decimal(p.offices ?? 0), autres: decimal(0),
        occupation: p.occupation, placesDeParking: integer(p.parkingPlaces ?? 0), surfacePrivativeScm: absent, meuble: absent,
        pourcentageDeReduction: p.reductionPercent === undefined ? absent : present(integer(p.reductionPercent)),
      })),
      exonerationIn: present(c.exemption),
    })
    return {
      b1EmployeesConsistent: r.b1SalariesCoherents, exemptFromMinimumContribution: r.exonereDeCotisationMinimum, bareRentalTaxable: r.locationNueSoumise,
      seasonal: r.activiteSaisonniere, hydraulicPercentValid: r.prorataHydrauliqueValide, b2Due: r.cadreB2Du,
      propertiesConsistent: r.biensCoherents, exemptionValid: r.exonerationValide,
    }
  }
  const cadres = {
    b1: { created: true, creationDate: '2026-03-01', employees: 3, apprentices: 1, turnoverCents: 30_000_000_50, bareRentalCents: 100_000 * E },
    b2: { principal: true, employees: 3, operatingWeeks: 40, seasonalWeeks: 20, hydraulicPercent: 12.34 },
    properties: [{ occupiedFrom: '2026-03-01', ...consistentProperty, occupation: C.Occupation.Locataire(UNIT) }],
    exemption: C.ExonerationDuCadreD.QuartierPrioritaire(decimal(50)),
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: consistent declaration, amounts above 2^31 cents`, () => {
      expect(cases(millesime, cadres)).toEqual({
        b1EmployeesConsistent: true, exemptFromMinimumContribution: false, bareRentalTaxable: true, seasonal: true,
        hydraulicPercentValid: true, b2Due: true, propertiesConsistent: true, exemptionValid: true,
      })
    })
    it(`millésime ${millesime}: inconsistent declaration`, () => {
      const r = cases(millesime, {
        homeArea: 15,
        b1: { created: false, creationDate: '2010-01-01', employees: 1, apprentices: 2, turnoverCents: 5_000 * E, bareRentalCents: 99_999 * E },
        b2: { seasonalWeeks: 42, hydraulicPercent: 100.01 },
        properties: [{ occupiedFrom: '2026-03-01', totalArea: 120, professional: 100, shop: 60, offices: 40, occupation: C.Occupation.Proprietaire(UNIT), reductionPercent: 30 }],
        exemption: C.ExonerationDuCadreD.QuartierPrioritaire(decimal(120)),
      })
      expect(r).toEqual({
        b1EmployeesConsistent: false, exemptFromMinimumContribution: true, bareRentalTaxable: false, seasonal: false,
        hydraulicPercentValid: false, b2Due: false, propertiesConsistent: false, exemptionValid: false,
      })
    })
  }
})

describe('1447-M-SD: motifs and cadres A1 to D3', () => {
  type Prop = { occupiedFrom: string; occupiedUntil?: string; totalArea: number; professional?: number; dwelling?: number; shop?: number; offices?: number; occupation: M.Occupation; parkingPlaces?: number; reductionPercent?: number; firstYear?: number }
  interface Cadres {
    reasons: M.MotifDuDepot[]
    homeArea?: number
    b1: { creationDate: string; employees: number; apprentices?: number; turnoverCents: number; bareRentalCents?: number }
    b2: { principal?: boolean; seasonalWeeks?: number; hydraulicPercent?: number }
    properties: Prop[]
    exemption: M.ExonerationDemandee
  }
  const cases = (millesime: number, c: Cadres) => {
    const r = Cfe1447m.casesDeLaDeclaration({
      ...y(millesime),
      motifsIn: c.reasons,
      inscriteAuRegistreDeLArtisanatIn: false,
      surfaceAuDomicileIn: c.homeArea === undefined ? absent : present(decimal(c.homeArea)),
      cadreB1In: {
        dateDeCreation: date(c.b1.creationDate),
        salaries: decimal(c.b1.employees), apprentis: decimal(c.b1.apprentices ?? 0), handicapes: decimal(0), affectesALArtisanat: decimal(0),
        chiffreDAffaires: money(c.b1.turnoverCents), recettesDeLocationNue: money(c.b1.bareRentalCents ?? 0),
      },
      cadreB2In: {
        etablissementPrincipal: c.b2.principal ?? false,
        dureeSaisonniereEnSemaines: c.b2.seasonalWeeks === undefined ? absent : present(integer(c.b2.seasonalWeeks)),
        tempsPartiel: false, eolienne: false, dateDeRaccordement: absent,
        prorataHydraulique: c.b2.hydraulicPercent === undefined ? absent : present(decimal(c.b2.hydraulicPercent)),
      },
      biensIn: c.properties.map((p) => ({
        debutDOccupation: date(p.occupiedFrom), finDOccupation: p.occupiedUntil === undefined ? absent : present(date(p.occupiedUntil)),
        superficieTotale: decimal(p.totalArea),
        professionnel: decimal(p.professional ?? 0), industriel: decimal(0), commercial: decimal(0), habitation: decimal(p.dwelling ?? 0),
        magasin: decimal(p.shop ?? 0), entrepot: decimal(0), bureaux: decimal(p.offices ?? 0), autres: decimal(0),
        occupation: p.occupation, placesDeParking: integer(p.parkingPlaces ?? 0), surfacePrivativeScm: absent, meuble: absent,
        pourcentageDeReduction: p.reductionPercent === undefined ? absent : present(integer(p.reductionPercent)),
        premiereAnnee: p.firstYear === undefined ? absent : present(integer(p.firstYear)),
      })),
      exonerationIn: present(c.exemption),
    })
    return {
      b1EmployeesConsistent: r.b1SalariesCoherents, exemptFromMinimumContribution: r.exonereDeCotisationMinimum, bareRentalTaxable: r.locationNueSoumise,
      bareRentalReasonInconsistent: r.motifDeLocationNueIncoherent, seasonal: r.activiteSaisonniere, hydraulicPercentValid: r.prorataHydrauliqueValide,
      cDue: r.cadreCDu, propertiesConsistent: r.biensCoherents, exemptionValid: r.exonerationValide,
    }
  }
  const X = M.ExonerationDuCadreD
  const cadres: Cadres = {
    reasons: [M.MotifDuDepot.FranchissementDuSeuilDeLocationNue(UNIT), M.MotifDuDepot.AugmentationDeLaSurface(UNIT)],
    b1: { creationDate: '2020-03-01', employees: 3, apprentices: 1, turnoverCents: 30_000_000_50, bareRentalCents: 100_000 * E },
    b2: { principal: true, seasonalWeeks: 20, hydraulicPercent: 12.34 },
    properties: [{ occupiedFrom: '2020-03-01', ...consistentProperty, occupation: M.Occupation.Locataire(UNIT), firstYear: 2024 }],
    exemption: { exoneration: X.CreationEtExtension(decimal(50)), cfe: true, cvae: false },
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: consistent declaration, amounts above 2^31 cents`, () => {
      expect(cases(millesime, cadres)).toEqual({
        b1EmployeesConsistent: true, exemptFromMinimumContribution: false, bareRentalTaxable: true, bareRentalReasonInconsistent: false,
        seasonal: true, hydraulicPercentValid: true, cDue: true, propertiesConsistent: true, exemptionValid: true,
      })
    })
    it(`millésime ${millesime}: inconsistent declaration`, () => {
      const r = cases(millesime, {
        reasons: [M.MotifDuDepot.FranchissementDuSeuilDeLocationNue(UNIT), M.MotifDuDepot.Cessation(date('2026-06-30'))], homeArea: 15,
        b1: { creationDate: '2010-01-01', employees: 1, apprentices: 2, turnoverCents: 5_000 * E, bareRentalCents: 99_999 * E },
        b2: { seasonalWeeks: 42, hydraulicPercent: 100.01 },
        properties: [{ occupiedFrom: '2020-03-01', totalArea: 120, professional: 100, shop: 60, offices: 40, occupation: M.Occupation.Proprietaire(UNIT), reductionPercent: 30 }],
        exemption: { exoneration: millesime === 2025 ? X.EntreprisesNouvelles44Sexies(UNIT) : X.EntreprisesNouvelles(UNIT), cfe: false, cvae: false },
      })
      expect(r).toEqual({
        b1EmployeesConsistent: false, exemptFromMinimumContribution: true, bareRentalTaxable: false, bareRentalReasonInconsistent: true,
        seasonal: false, hydraulicPercentValid: false, cDue: false, propertiesConsistent: false, exemptionValid: false,
      })
    })
  }
  it('a property given up keeps cadre C due with A2 ticked', () => {
    const r = cases(2026, { ...cadres, homeArea: 10, properties: [{ ...cadres.properties[0]!, occupiedUntil: '2026-01-31' }] })
    expect(r.cDue).toBe(true)
  })
  it('a 2025 exemption line is refused on 2026', () => {
    // The exemptions of both millésimes are one enumeration (Cfe1447m_declaration_types):
    // the 2026 cadre D does not print this one, so it is not a valid demand there.
    const r = cases(2026, { ...cadres, exemption: { exoneration: X.RevitalisationRurale(UNIT), cfe: true, cvae: false } })
    expect(r.exemptionValid).toBe(false)
  })
})

describe('1329-DEF and 1329-AC-SD: the boxes of each millésime, by letter', () => {
  type Box = { caseDuFormulaire: { tag: string }; ligne: Parameters<typeof optional>[0]; nature: { tag: string } }
  const layout = (cases: readonly Box[]) =>
    cases.map((c) => {
      const line = optional(c.ligne) as bigint | number | null
      return [c.caseDuFormulaire.tag, line === null ? null : String(line).padStart(2, '0'), c.nature.tag]
    })
  const def = (millesime: number) => layout(Cvae1329def.casesDeLaDeclaration(y(millesime)).cases as readonly Box[])
  const ac = (millesime: number) => layout(Cvae1329ac.casesDuReleve(y(millesime)).cases as readonly Box[])

  it('gives the boxes of the 1329-DEF in the order of the form, with their line', () => {
    expect(def(2025).map(([box]) => box)).toEqual(['Y', 'Z', 'A1', 'A2', 'A3', 'B', 'C', 'D0', 'D', 'E', 'F', 'G', 'H', 'I1', 'I2', 'I3', 'I4', 'J0', 'J1', 'J2', 'J3', 'J4', 'K0', 'K', 'L1', 'L2', 'L3', 'L4', 'M', 'N', 'O'])
    expect(def(2025)).toContainEqual(['B', '04', 'Taux'])
    expect(def(2025)).toContainEqual(['K0', null, 'CadreReserve'])
    expect(def(2025)).toContainEqual(['L1', '20', 'Montant'])
    expect(def(2024)).toContainEqual(['L1', '20', 'FraisDeGestion'])
    expect(def(2024)).toContainEqual(['Y', '27', 'Montant'])
  })

  it('gives the boxes of the 1329-AC-SD, line 12 being box J', () => {
    expect(ac(2025)).toContainEqual(['J', '12', 'Montant'])
    expect(ac(2025)).toContainEqual(['Z', '19', 'Montant'])
    expect(ac(2025)).toContainEqual(['AcompteDeJuin', null, 'CaseACocher'])
    expect(ac(2025)).toContainEqual(['O', '17', 'Montant'])
    expect(ac(2026)).toContainEqual(['O', '17', 'CadreReserve'])
    expect(ac(2026)).toHaveLength(24)
    expect(ac(2024)).toContainEqual(['O', '17', 'FraisDeGestion'])
    expect(ac(2024)).toHaveLength(24)
  })
})
