import { describe, expect, it } from 'vitest'
import * as F2067 from '../../src/modules/Releve2067_2026_releve.js'
import * as F2573 from '../../src/modules/Remb2573_2026_demande.js'
import * as F2069 from '../../src/modules/Rci2069_2026_credits.js'
import * as F2069Annexe from '../../src/modules/Rci2069_2026_mecenat.js'
import { cents, date, decimal, int, integer, isoDate, money, UNIT, type Money } from '../../src/valeurs.js'

const euros = (m: Money) => cents(m) / 100

interface Person { payCents?: number; benefitsInKindCents?: number; travelCents?: number }

/** Relevé de frais généraux 2067-SD (millésime 2026), with the inputs the test leaves out at zero and 12-month exercices. */
const releve2067 = (i: {
  closingDate: string; employees: number; persons: Person[]; giftsCents?: number; receptionCents?: number
  taxableResultCents: number; disposalGainsCents?: number; priorDeficitsSetOffCents?: number
}) => F2067.releveDeFraisGeneraux({
  dateClotureIn: date(i.closingDate),
  entrepriseConcerneeIn: true,
  effectifIn: integer(i.employees),
  personnesIn: i.persons.map((p, k) => ({
    ordre: integer(k),
    remunerations: money(p.payCents ?? 0),
    indemnites: money(0),
    avantagesEnNature: money(p.benefitsInKindCents ?? 0),
    remboursements: money(0),
    fraisDeVoyage: money(p.travelCents ?? 0),
    vehicules: money(0),
    immeubles: money(0),
  })),
  cadeauxIn: money(i.giftsCents ?? 0),
  fraisDeReceptionIn: money(i.receptionCents ?? 0),
  resultatFiscalIn: money(i.taxableResultCents),
  plusValuesDeCessionIn: money(i.disposalGainsCents ?? 0),
  moinsValuesDeCessionIn: money(0),
  deficitsAnterieursImputesIn: money(i.priorDeficitsSetOffCents ?? 0),
  depensesExercicePrecedentIn: money(0),
  beneficeExercicePrecedentIn: money(0),
  dureeExerciceIn: integer(12),
  dureeExercicePrecedentIn: integer(12),
})

describe('form 2067-SD (relevé de frais généraux, CGI ann. IV art. 4 J)', () => {
  it('ranks persons by column 5, totals the columns and fills cadre C', () => {
    const r = releve2067({
      closingDate: '2026-12-31',
      employees: 3,
      persons: [
        { payCents: 6_000_000, benefitsInKindCents: 120_050, travelCents: 300_000 },
        { payCents: 3_000_000 },
      ],
      giftsCents: 50_000,
      receptionCents: 25_000,
      taxableResultCents: 10_000_000,
      disposalGainsCents: 1_000_000,
      priorDeficitsSetOffCents: 500_000,
    })
    expect(r.releveRequis).toBe(true)
    expect(int(r.nombreDePersonnes)).toBe(5)
    expect(r.lignes.map((l) => int(l.ordre))).toEqual([0, 1])
    const l0 = r.lignes[0]!
    expect([l0.colonne1, l0.colonne3, l0.colonne5, l0.colonne6, l0.colonne9].map(euros)).toEqual([60_000, 1_201, 61_201, 3_000, 64_201])
    expect(euros(r.totalColonne5)).toBe(91_201)
    expect(euros(r.colonne10)).toBe(750)
    expect(euros(r.totalDesDepensesDeLExercice)).toBe(94_951)
    expect(euros(r.beneficesImposablesDeLExercice)).toBe(95_000)
  })

  it('handles amounts above 2^31 cents; only the 2026 form is held', () => {
    const r = releve2067({ closingDate: '2026-12-31', employees: 1, persons: [{ payCents: 3_000_000_000 }], taxableResultCents: 0 })
    expect(euros(r.totalColonne1)).toBe(30_000_000)
    expect(F2067.formulaire.millesime).toBe(2026)
  })
})

describe('form 2573-SD (demande de remboursement de créances)', () => {
  const claim = (c: {
    nature: F2573.NatureDeLaCreance; originYear: number; reason?: F2573.Motif; procedure?: F2573.Procedure; procedureDate?: string
    amountCents: number; requestDate: string; optionClosingDate?: string; legalInterestRate?: number
  }): F2573.Creance => ({
    nature: c.nature,
    anneeDOrigine: integer(c.originYear),
    periodeDImputationEchue: false,
    motif: c.reason ?? F2573.Motif.AucunMotif(UNIT),
    procedure: c.procedure ?? F2573.Procedure.AucuneProcedure(UNIT),
    dateDOuvertureDeLaProcedure: date(c.procedureDate ?? c.requestDate),
    montant: money(c.amountCents),
    dateDeLaDemande: date(c.requestDate),
    clotureDeLExerciceDeLOption: date(c.optionClosingDate ?? `${c.originYear}-12-31`),
    tauxDeLInteretLegal: decimal(c.legalInterestRate ?? 0),
  })

  it('refunds a carry-back in receivership with legal interest', () => {
    const d = F2573.demande({
      creancesIn: [claim({
        nature: F2573.NatureDeLaCreance.ReportEnArriereDesDeficits(UNIT), originYear: 2023, procedure: F2573.Procedure.RedressementJudiciaire(UNIT),
        procedureDate: '2026-02-01', amountCents: 10_000_000, requestDate: '2026-03-15', optionClosingDate: '2023-12-31', legalInterestRate: 0.03,
      })],
      imputationsIn: [],
    })
    const l = d.lignes[0]!
    expect(l.cas.tag).toBe('RestitutionImmediateEntrepriseEnDifficulte')
    expect(isoDate(l.debutDesInterets)).toBe('2026-04-01')
    expect(isoDate(l.finDesInterets)).toBe('2028-12-31')
    expect(int(l.joursDInterets)).toBe(1006)
    expect(euros(l.interetLegal)).toBe(8_268)
    expect(euros(l.remboursementDemande)).toBe(91_732)
    expect(l.procedureAServir).toBe(true)
    expect(euros(d.totalDesRemboursementsDemandes)).toBe(91_732)
  })

  it('refunds an SME research credit, not a carry-back still running, and totals cadres II to IV', () => {
    const sme = F2573.Motif.PetiteOuMoyenneEntreprise(UNIT)
    const d = F2573.demande({
      creancesIn: [
        claim({ nature: F2573.NatureDeLaCreance.CreditDImpotRecherche(UNIT), originYear: 2025, reason: sme, amountCents: 4_200_050, requestDate: '2026-05-15' }),
        claim({ nature: F2573.NatureDeLaCreance.ReportEnArriereDesDeficits(UNIT), originYear: 2024, reason: sme, amountCents: 1_000_000, requestDate: '2026-05-15' }),
      ],
      imputationsIn: [{ montantAUtiliser: money(150_000), dateDeLEcheance: date('2026-06-15') }],
    })
    const sales = F2573.cession({
      lignesIn: [{ nature: F2573.NatureDeLaCreance.ReportEnArriereDesDeficits(UNIT), dateDeCloture: date('2025-12-31'), dateDeCession: date('2026-01-01'), montant: money(2_500_000_000) }],
    })
    const repayments = F2573.reversements({
      lignesIn: [{ nature: F2573.NatureDeLaCreance.Famille(UNIT), dateDeCloture: date('2025-12-31'), dateDuTransfert: date('2026-06-30'), montant: money(80_000), interetDeRetard: money(1_200) }],
    })
    expect(d.lignes.map((l) => l.cas.tag)).toEqual(['RestitutionImmediateEntreprise', 'NonRemboursable'])
    expect(euros(d.totalDesRemboursementsDemandes)).toBe(42_001)
    expect(euros(d.totalAUtiliser)).toBe(1_500)
    expect(int(d.creancesNonRemboursables)).toBe(1)
    expect(sales.cessionPossible).toBe(true)
    expect(euros(sales.totalDesCessions)).toBe(25_000_000)
    expect(euros(repayments.totalDesReversements)).toBe(800)
    expect(euros(repayments.totalDesInteretsDeRetard)).toBe(12)
  })
})

describe('form 2069-RCI-SD and its annexe III (CGI art. 238 bis, CICE)', () => {
  it('computes patronage and CICE, classes the lines and totals them', () => {
    const L = F2069.LigneDuFormulaire
    const r = F2069.recapitulatif({
      dateClotureIn: date('2026-12-31'),
      montantsIn: [{ ligne: L.Recherche(UNIT), montant: money(2_500_060) }, { ligne: L.Famille(UNIT), montant: money(100_000) }],
      donsEtVersementsIn: money(1_200_000),
      versementsAideAuxPersonnesIn: money(0),
      chiffreDAffairesIn: money(80_000_000),
      dontUnionEuropeenneIn: money(0),
      dontFederationsIn: money(0),
      ciceLigne1In: money(100_000_000),
      ciceLigne2In: money(9_000_000),
      ciceLigne3In: money(50_000),
      dontPrefinanceIn: money(0),
      dontDomIn: money(0),
    })
    const annex = F2069Annexe.listeDesBeneficiaires({
      donsEtVersementsIn: money(1_200_000),
      donsIn: [{ montant: money(1_200_000), dateDeVersement: date('2026-03-01'), contrepartie: money(0) }],
    })
    expect(euros(r.mecenat)).toBe(7_200)
    expect(euros(r.competitiviteEtEmploi)).toBe(91_400)
    const line = (l: F2069.LigneDuFormulaire) => {
      const c = F2069.classeDeLaLigne({ ligneIn: l })
      return [euros(r.montantDe(l)), int(c.cadre), c.categorie.tag]
    }
    expect(line(L.Mecenat(UNIT))).toEqual([7_200, 1, 'Reportable'])
    expect(line(L.CompetitiviteEtEmploi(UNIT))).toEqual([91_400, 1, 'Reportable'])
    expect(line(L.Recherche(UNIT))).toEqual([25_001, 2, 'Reportable'])
    expect(line(L.Famille(UNIT))).toEqual([1_000, 2, 'NonReportableRestituable'])
    expect(euros(r.totalDe(F2069.Categorie.Reportable(UNIT)))).toBe(123_601)
    expect(euros(r.total)).toBe(124_601)
    expect(annex.tableauRequis).toBe(true)
    expect(euros(annex.totalDesDons)).toBe(12_000)
  })
})
