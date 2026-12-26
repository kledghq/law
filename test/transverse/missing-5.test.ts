import { describe, expect, it } from 'vitest'
import * as Cfe1447c_2025_declaration from '../../src/modules/Cfe1447c_2025_declaration.js'
import * as Cfe1447c_2026_declaration from '../../src/modules/Cfe1447c_2026_declaration.js'
import * as Cgi_1736 from '../../src/modules/Cgi_1736.js'
import * as Cgian2_242_nonies_a from '../../src/modules/Cgian2_242_nonies_a.js'
import * as Cibs_l180_1 from '../../src/modules/Cibs_l180_1.js'
import * as F2033_2025_2033_b from '../../src/modules/F2033_2025_2033_b.js'
import * as F2033_2026_2033_b from '../../src/modules/F2033_2026_2033_b.js'
import * as F2050_2025_2058_a from '../../src/modules/F2050_2025_2058_a.js'
import * as F2050_2026_2058_a from '../../src/modules/F2050_2026_2058_a.js'
import * as Ifu2561_2026_feuillet from '../../src/modules/Ifu2561_2026_feuillet.js'
import * as Lpf_l169 from '../../src/modules/Lpf_l169.js'
import * as Lpf_l169_a from '../../src/modules/Lpf_l169_a.js'
import * as Lpf_l176 from '../../src/modules/Lpf_l176.js'
import * as Lpf_l66 from '../../src/modules/Lpf_l66.js'
import { absent, cents, date, decimal, decimalOf, integer, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('reassessment limits of the taxe sur les salaires, the withholdings and the vehicle taxes', () => {
  const I = Lpf_l169_a.Imposition
  const l169a = (asOf: string, imposition: Lpf_l169_a.Imposition, year: number, hidden = false) => {
    const r = Lpf_l169_a.droitDeReprise({ ...on(asOf), impositionIn: imposition, anneeImpositionIn: integer(year), activiteOcculteIn: hidden })
    return { concerned: r.concerne, lastDay: isoDate(r.dernierJour) }
  }
  // The vehicle taxes take the limit of VAT (CIBS L180-1, LPF L176).
  const l176 = (asOf: string, exigible: string) =>
    isoDate(Lpf_l176.droitDeReprise({ ...on(asOf), dateExigibiliteIn: date(exigible), exerciceNonCivilIn: false, clotureDeLExerciceIn: date(exigible), activiteOcculteOuFlagranceIn: false }).dernierJour)

  it('taxe sur les salaires: L169 A, third year, a hidden activity does not extend it', () => {
    expect(textInForce(Lpf_l169_a, '2026-12-19')?.version).toBe('Lpfl169a2025_02_16')
    expect(l169a('2026-12-19', I.TaxeSurLesSalaires(null), 2025)).toEqual({ concerned: true, lastDay: '2028-12-31' })
    expect(l169a('2026-12-19', I.TaxeSurLesSalaires(null), 2025, true).lastDay).toBe('2028-12-31')
  })
  it('version edge of L169 A on 2025-02-16', () => {
    expect(textInForce(Lpf_l169_a, '2025-02-15')?.version).toBe('Lpfl169a2018_01_01')
    expect(textInForce(Lpf_l169_a, '2025-02-16')?.version).toBe('Lpfl169a2025_02_16')
    expect(textInForce(Lpf_l169_a, '2017-12-31')).toBeNull()
  })
  it('withholdings: 117 quater by default, 119 bis ten years when hidden, 182 B by the doctrine (BOI-CF-PGR-10-20, § 290: L169)', () => {
    expect(l169a('2026-12-19', I.Prelevements117QuaterEt125A(null), 2025)).toEqual({ concerned: true, lastDay: '2028-12-31' })
    expect(l169a('2026-12-19', I.RetenueALaSource119Bis(null), 2024, true).lastDay).toBe('2034-12-31')
    expect(isoDate(Lpf_l169.droitDeReprise({ ...on('2026-12-19'), anneeImpositionIn: integer(2025), activiteOcculteIn: false }).dernierJour)).toBe('2028-12-31')
  })
  it('vehicle taxes: CIBS L180-1 then L176, from 2022', () => {
    expect(textInForce(Cibs_l180_1, '2026-12-19')).not.toBeNull()
    expect(l176('2026-12-19', '2026-01-31')).toBe('2029-12-31')
    expect(textInForce(Cibs_l180_1, '2021-12-31')).toBeNull()
    expect(textInForce(Cibs_l180_1, '2027-01-01')).not.toBeNull()
  })
})

describe('taxation d\'office of the vehicle taxes (LPF L66, 3 by CIBS L180-1)', () => {
  it('opens without notice from 2022, not before', () => {
    // CIBS L180-1 treats the vehicle taxes as taxes sur le chiffre d'affaires for the procedure.
    const office = (asOf: string) => Lpf_l66.taxationDOffice({ ...on(asOf), natureIn: Lpf_l66.Declaration.TaxesSurLeChiffreDAffaires(null), deposeeDansLeDelaiLegalIn: false })
    const r = office('2026-12-19')
    expect(r.taxeDOffice).toBe(true)
    expect(r.sousReserveDe.tag).toBe('AucuneRegularisation')
    expect(textInForce(Cibs_l180_1, '2021-12-31')).toBeNull()
    expect(office('2027-01-01').sousReserveDe.tag).toBe('AucuneRegularisation')
  })
})

describe('CGI 1736, I, 2 to 4', () => {
  it('caps the 50 % fine at 750 € for income wrongly declared not eligible', () => {
    const fine = (undeclared: number) => Cgi_1736.amendeSommesNonDeclarees({ ...on('2026-12-19'), sommesNonDeclareesIn: money(undeclared), premiereInfractionIn: false, omissionRepareeDansLAnneeIn: false, regularisationAdmiseIn: false })
    const capped = (undeclared: number) => Cgi_1736.plafondAbattement({ ...on('2026-12-19'), amendeDu1In: fine(undeclared).amende, declaresATortNonEligiblesIn: true })
    expect(cents(fine(5_000_000_000).amende)).toBe(2_500_000_000)
    expect([cents(capped(5_000_000_000).amende), cents(capped(5_000_000_000).plafond)]).toEqual([75_000, 75_000])
    expect(cents(capped(100_000).amende)).toBe(50_000)
    expect(textInForce(Cgi_1736, '2018-12-31')).toBeNull()
  })
  it('25 000 € for the qualification of interest', () => {
    expect(cents(Cgi_1736.amendeQualificationDesInterets({ ...on('2026-07-01'), informationsErroneesIn: true }).amende)).toBe(2_500_000)
    expect(cents(Cgi_1736.amendeQualificationDesInterets({ ...on('2030-01-01'), informationsErroneesIn: false }).amende)).toBe(0)
  })
  it('150 € per item, 500 € per return, none on the information supplied', () => {
    const fine = (asOf: string, items: number, supplied = false) => Cgi_1736.amendeIndividualisation({ ...on(asOf), informationsOmisesOuErroneesIn: integer(items), surLaBaseDesInformationsFourniesIn: supplied })
    const r = fine('2026-06-27', 3)
    expect([r.amende, r.montantParInformation, r.plafond].map(cents)).toEqual([45_000, 15_000, 50_000])
    expect(cents(fine('2026-06-26', 4).amende)).toBe(50_000)
    expect(cents(fine('2026-06-27', 4, true).amende)).toBe(0)
  })
})

describe('1447-C-SD: employees of the year', () => {
  it('full-time all year plus the others pro rata of the average duration', () => {
    for (const form of [Cfe1447c_2025_declaration, Cfe1447c_2026_declaration]) {
      const employees = (full: number, other: number, average: number) =>
        decimalOf(form.salariesDeLAnnee({ salariesATempsPleinTouteLAnneeIn: integer(full), travailDesAutresSalariesIn: decimal(other), dureeMoyenneAnnuelleDeTravailIn: decimal(average) }).salaries)
      expect(employees(2, 1205.25, 1607)).toBe(2.75)
      expect(employees(1, 6, 0)).toBe(1)
    }
  })
})

describe('2561: payments to a non-resident in BN and BP', () => {
  const F = Ifu2561_2026_feuillet
  const feuillet = (nonResident: [number, number][], beneficiary = F.Beneficiaire.PersonnePhysiqueHomme(null)) =>
    F.feuillet({
      paiementsIn: [],
      paiementsNonResidentsIn: nonResident.map(([gross, withheld]) => ({ montantBrut: money(gross), retenue: money(withheld) })),
      montantsIn: [],
      pourCompteDeTiersIn: false,
      beneficiaireIn: beneficiary,
      neALEtrangerIn: false,
      natureDuCompteIn: F.NatureDuCompte.NonIndiquee(null),
      typeDeCompteIn: F.TypeDeCompte.NonIndique(null),
      periodeDeReferenceIn: absent,
      dateDeNaissanceIn: absent,
      dateDOuvertureDuPlanIn: absent,
      dateDuPremierRetraitIn: absent,
      dateDOuvertureDuPepIn: absent,
      exerciceDecaleIn: false,
    })
  it('the example of the notice, and amounts above 2^31 cents', () => {
    const r = feuillet([[10_000, 1_280]], F.Beneficiaire.PersonneMorale(null))
    expect([cents(r.zoneBn), cents(r.zoneBp)]).toEqual([10_000, 1_300])
    const big = feuillet([[3_000_000_040, 0], [20, 0]])
    expect([cents(big.zoneBn), cents(big.zoneBp)]).toEqual([3_000_000_100, 0])
    expect(cents(feuillet([]).zoneBn)).toBe(0)
  })
})

describe('242 nonies A, I, 12: exemption reference', () => {
  it('CGI until 2026, CIBS from 2027, the directive article; none for a service outside France', () => {
    const O = Cgian2_242_nonies_a.OperationAZero
    const reference = (issued: string, op: Cgian2_242_nonies_a.OperationAZero) => {
      const r = Cgian2_242_nonies_a.referenceDeLExoneration({ ...on(issued), operationIn: op })
      return { required: r.referenceDue, provision: r.disposition.tag, directive: r.articleDeLaDirective.tag }
    }
    // CGI art. 262 ter, I and Directive 2006/112/CE, art. 138.
    expect(reference('2026-12-31', O.LivraisonIntracommunautaireExoneree(null))).toEqual({ required: true, provision: 'Cgi262TerI', directive: 'Article138' })
    // CIBS, art. L. 213-12, 1.
    expect(reference('2027-01-01', O.LivraisonIntracommunautaireExoneree(null)).provision).toBe('CibsL213_12_1')
    // CGI art. 262, I and Directive 2006/112/CE, art. 146.
    expect(reference('2026-12-31', O.ExportationExoneree(null))).toMatchObject({ provision: 'Cgi262I', directive: 'Article146' })
    // CIBS, art. L. 213-12, 2.
    expect(reference('2027-01-01', O.ExportationExoneree(null)).provision).toBe('CibsL213_12_2')
    expect(reference('2026-06-01', O.PrestationSitueeHorsDeFrance(null))).toEqual({ required: false, provision: 'AucuneDisposition', directive: 'AucunArticle' })
    expect(textInForce(Cgian2_242_nonies_a, '2013-04-25')).toBeNull()
  })
})

describe('sumptuary expenses (CGI 39-4) in the tax result table', () => {
  it('WF on the 2058-A, 330 on the 2033-B', () => {
    for (const [s, n] of [[F2033_2025_2033_b, F2050_2025_2058_a], [F2033_2026_2033_b, F2050_2026_2058_a]] as const) {
      const normal = n.ligneDuRetraitement({ retraitementIn: n.Retraitement.DepensesSomptuaires(null) })
      expect([normal.ligne.tag, normal.dontZi || normal.case2a || normal.dontM8, normal.reintegration]).toEqual(['LigneWF', false, true])
      const simplified = s.ligneDuRetraitement({ retraitementIn: s.Retraitement.DepensesSomptuaires(null) })
      expect([simplified.ligne.tag, optional(simplified.dont), simplified.reintegration]).toEqual(['Ligne330', null, true])
    }
  })
})
