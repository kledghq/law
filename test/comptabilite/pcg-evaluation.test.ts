import { describe, expect, it } from 'vitest'
import * as Pcg_122_1 from '../../src/modules/Pcg_122_1.js'
import * as Pcg_122_2 from '../../src/modules/Pcg_122_2.js'
import * as Pcg_122_3 from '../../src/modules/Pcg_122_3.js'
import * as Pcg_122_5 from '../../src/modules/Pcg_122_5.js'
import * as Pcg_122_6 from '../../src/modules/Pcg_122_6.js'
import * as Pcg_213_1 from '../../src/modules/Pcg_213_1.js'
import * as Pcg_213_2 from '../../src/modules/Pcg_213_2.js'
import * as Pcg_213_3 from '../../src/modules/Pcg_213_3.js'
import * as Pcg_214_1 from '../../src/modules/Pcg_214_1.js'
import * as Pcg_214_12 from '../../src/modules/Pcg_214_12.js'
import * as Pcg_420_6 from '../../src/modules/Pcg_420_6.js'
import * as Pcg_821_2 from '../../src/modules/Pcg_821_2.js'
import { absent, cents, date, int, integer, isoDate, money, optional, present } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

describe('entry value of an asset (PCG art. 213-1, 213-2, 213-3)', () => {
  const entry = (mode: Pcg_213_1.ModeEntree) => Pcg_213_1.valeurEntree({ modeIn: mode, constammentRenouveleeIn: false })
  const exchange = (substance: boolean, reliable: boolean) =>
    Pcg_213_3.actifEchange({ substanceCommercialeIn: substance, valeurVenaleFiableIn: reliable, valeurVenaleIn: money(3 * TWO_POW_31), valeurComptableDeLActifCedeIn: money(TWO_POW_31) })

  it('keeps the bases of art. 213-1', () => {
    const purchase = entry(Pcg_213_1.ModeEntree.AcquisTitreOnereux(null))
    expect(purchase.applicable).toBe(true)
    expect(purchase.base.tag).toBe('CoutAcquisition')
    expect(entry(Pcg_213_1.ModeEntree.ProduitParLEntite(null)).base.tag).toBe('CoutProduction')
    expect(entry(Pcg_213_1.ModeEntree.AcquisTitreGratuit(null)).base.tag).toBe('ValeurVenale')
  })

  it('values an exchange at the market value received, or the carrying amount given', () => {
    expect(entry(Pcg_213_1.ModeEntree.AcquisParVoieDEchange(null)).applicable).toBe(true)
    const market = exchange(true, true)
    expect(market.base.tag).toBe('ValeurVenale')
    expect(cents(market.cout)).toBe(3 * TWO_POW_31)
    const noSubstance = exchange(false, true)
    expect(noSubstance.base.tag).toBe('ValeurComptableDeLActifCede')
    expect(cents(noSubstance.cout)).toBe(TWO_POW_31)
    expect(exchange(true, false).base.tag).toBe('ValeurComptableDeLActifCede')
  })

  it('values a contribution at the treaty values, isolated assets as an exchange', () => {
    expect(Pcg_213_2.apportEnNature({ actifsIsolesIn: false }).evaluation.tag).toBe('ValeursDuTraiteDApport')
    // Isolated assets: valued as an exchange (art. 213-3).
    expect(Pcg_213_2.apportEnNature({ actifsIsolesIn: true }).evaluation.tag).toBe('CommeUnEchange')
    const isolated = exchange(true, true)
    expect(isolated.base.tag).toBe('ValeurVenale')
    expect(cents(isolated.cout)).toBe(3 * TWO_POW_31)
  })
})

describe('useful life and depreciation start (PCG art. 214-1, 214-12)', () => {
  it('retains the shortest life of the relevant criteria', () => {
    const life = (months: number[]) => Pcg_214_1.dureeDUtilisation({ dureesSelonLesCriteresIn: months.map((m) => integer(m)) })
    const r = life([120, 60, 84])
    expect(r.amorti).toBe(true)
    expect(optional(r.dureeRetenue)).toBe(60n)
    const none = life([])
    expect(none.amorti).toBe(false)
    expect(optional(none.dureeRetenue)).toBeNull()
  })

  it('starts at the in-service date unless consumption starts another day', () => {
    expect(isoDate(Pcg_214_12.debutDeLAmortissement({ miseEnServiceIn: date('2026-03-15'), debutDeConsommationIn: absent }).debut)).toBe('2026-03-15')
    expect(isoDate(Pcg_214_12.debutDeLAmortissement({ miseEnServiceIn: date('2026-03-15'), debutDeConsommationIn: present(date('2026-04-01')) }).debut)).toBe('2026-04-01')
  })

  it('prorates the annual allowance by days', () => {
    const year = (start: string, open: string, close: string, annual: number) => {
      const r = Pcg_214_12.dotationDeLExercice({ debutDeLAmortissementIn: date(start), ouvertureDeLExerciceIn: date(open), clotureDeLExerciceIn: date(close), annuiteIn: money(annual) })
      return { days: int(r.joursDAmortissement), yearDays: int(r.joursDeLAnnee), allowanceCents: cents(r.dotation) }
    }
    expect(year('2026-07-01', '2026-01-01', '2026-12-31', 3_650_000_000)).toEqual({ days: 184, yearDays: 365, allowanceCents: 1_840_000_000 })
    expect(year('2020-01-01', '2026-01-01', '2026-12-31', 3 * TWO_POW_31).allowanceCents).toBe(3 * TWO_POW_31)
    expect(year('2028-02-01', '2027-03-01', '2028-02-29', 36_600)).toEqual({ days: 29, yearDays: 366, allowanceCents: 2_900 })
    expect(year('2027-01-01', '2026-01-01', '2026-12-31', 100_000).allowanceCents).toBe(0)
  })
})

describe('provision for exchange losses (PCG art. 420-6)', () => {
  const el = (loss: number, gain: number, flags: { hedged?: number; hedgingInstrument?: boolean; inPosition?: boolean } = {}): Pcg_420_6.Element => ({
    perteLatente: money(loss),
    gainLatent: money(gain),
    risqueCouvert: money(flags.hedged ?? 0),
    instrumentDeCouverture: flags.hedgingInstrument ?? false,
    dansLaPosition: flags.inPosition ?? false,
  })
  // The elements of each currency: USD, then GBP.
  const devises: Pcg_420_6.Devise[] = [
    { elements: [el(3 * TWO_POW_31, 0, { inPosition: true }), el(0, TWO_POW_31, { inPosition: true }), el(50_000, 0, { hedged: 20_000, inPosition: true })] },
    { elements: [el(0, 90_000, { inPosition: true }), el(40_000, 0, { hedgingInstrument: true })] },
  ]
  const provision = (d: Pcg_420_6.Devise[], overall: boolean) => cents(Pcg_420_6.provisionPourPerteDeChange({ devisesIn: d, positionGlobaleRetenueIn: overall }).provision)

  it('provides the uncovered risk, nothing for a hedging instrument', () => {
    expect(provision(devises, false)).toBe(3 * TWO_POW_31 + 30_000)
  })

  it('limits the allowance to the excess of losses over gains, currency by currency', () => {
    expect(provision(devises, true)).toBe(2 * TWO_POW_31 + 30_000)
    expect(provision([{ elements: [el(100, 0, { inPosition: true })] }, { elements: [el(0, 500, { inPosition: true })] }], true)).toBe(100)
  })
})

describe('income statement totals (PCG art. 821-2)', () => {
  const m = money
  const input: Pcg_821_2.CompteDeResultatIn = {
    produitsDExploitationIn: {
      ventesDeMarchandises: m(2 * TWO_POW_31),
      productionVendue: m(1_500_000_000),
      productionStockee: m(-50_000),
      productionImmobilisee: m(0),
      subventions: m(100_000),
      reprises: m(200_000),
      produitsDesCessions: m(300_000),
      autresProduits: m(50_000),
    },
    chargesDExploitationIn: {
      achatsDeMarchandises: m(1_200_000_000),
      variationDeStocksDeMarchandises: m(-100_000),
      achatsDeMatieres: m(0),
      variationDeStocksDeMatieres: m(0),
      autresAchatsEtChargesExternes: m(400_000_000),
      impotsEtTaxes: m(10_000_000),
      salaires: m(900_000_000),
      cotisationsSociales: m(350_000_000),
      dotationsAuxAmortissements: m(40_000_000),
      dotationsAuxDepreciationsDesImmobilisations: m(0),
      dotationsAuxDepreciationsDeLActifCirculant: m(1_000_000),
      dotationsAuxProvisions: m(0),
      valeursComptablesDesCessions: m(250_000),
      autresCharges: m(150_000),
    },
    beneficeAttribueOuPerteTransfereeIn: m(0),
    perteSupporteeOuBeneficeTransfereIn: m(0),
    produitsFinanciersIn: {
      deParticipation: m(0),
      autresValeursMobilieresEtCreances: m(0),
      autresInterets: m(800_000),
      reprises: m(0),
      differencesPositivesDeChange: m(100_000),
      produitsDesCessions: m(0),
      produitsNetsSurCessionsDeVmp: m(0),
    },
    chargesFinancieresIn: { dotations: m(0), interets: m(6_000_000), differencesNegativesDeChange: m(200_000), valeursComptablesDesCessions: m(0), chargesNettesSurCessionsDeVmp: m(0) },
    produitsExceptionnelsIn: m(500_000),
    chargesExceptionnellesIn: m(300_000),
    participationDesSalariesIn: m(0),
    impotsSurLesBeneficesIn: m(150_000_000),
  }

  it('gives the results of the model and a profit equal to their sum', () => {
    const r = Pcg_821_2.compteDeResultat(input)
    expect(cents(r.montantNetDuChiffreDAffaires)).toBe(2 * TWO_POW_31 + 1_500_000_000)
    expect(cents(r.resultatDExploitation)).toBe(cents(r.totalProduitsDExploitation) - cents(r.totalChargesDExploitation))
    expect(cents(r.resultatFinancier)).toBe(-5_300_000)
    expect(cents(r.resultatCourantAvantImpots)).toBe(cents(r.resultatDExploitation) + cents(r.resultatFinancier))
    expect(cents(r.resultatExceptionnel)).toBe(200_000)
    expect(cents(r.beneficeOuPerte)).toBe(cents(r.resultatCourantAvantImpots) + cents(r.resultatExceptionnel) - 150_000_000)
    expect(cents(r.beneficeOuPerte)).toBe(cents(r.totalDesProduits) - cents(r.totalDesCharges))
  })
})

describe('changes of method, of estimate and error corrections (PCG art. 122-1 to 122-6)', () => {
  const treatment = (computable: boolean, taxRules = false, effect = 0, tax = 0) =>
    Pcg_122_3.traitementDuChangementDeMethode({ effetALOuvertureCalculableIn: computable, reglesFiscalesImposentLeResultatIn: taxRules, effetAvantImpotIn: money(effect), impotIn: money(tax) })
  const initiative = (flags: { better?: boolean; reverts?: boolean; newOps?: boolean } = {}) =>
    Pcg_122_2.changementALInitiative({
      choixEntreMethodesConformesIn: true,
      meilleureInformationFinanciereIn: flags.better ?? true,
      remetEnCauseUneMeilleureMethodeIn: flags.reverts ?? false,
      operationsNouvellesOuNonSignificativesIn: flags.newOps ?? false,
    }).qualification.tag
  const correction = (equity: boolean, significant: boolean) => {
    const r = Pcg_122_6.correctionDErreur({ ecritureImputeeSurLesCapitauxPropresIn: equity, significativeIn: significant })
    return { booking: r.comptabilisation.tag, presentation: r.presentation.tag }
  }

  it('applies a change of regulation retrospectively, without justification, into retained earnings', () => {
    expect(Pcg_122_1.origineDuChangement({ origineIn: Pcg_122_1.Origine.ChangementDeReglementation(null) }).aJustifier).toBe(false)
    const r = treatment(true, false, 4 * TWO_POW_31, TWO_POW_31)
    expect(r.application.tag).toBe('Retrospective')
    expect(r.imputation.tag).toBe('ReportANouveau')
    expect(cents(r.impactApresImpot)).toBe(3 * TWO_POW_31)
  })

  it('books the impact outside the current result when tax rules require the result', () => {
    const r = treatment(true, true, 100, 25)
    expect(r.imputation.tag).toBe('ResultatHorsResultatCourant')
    expect(cents(r.impactApresImpot)).toBe(75)
  })

  it('applies prospectively when the opening effect cannot be computed', () => {
    const r = treatment(false)
    expect(r.application.tag).toBe('Prospective')
    expect(r.imputation.tag).toBe('AucuneALOuverture')
  })

  it('admits a change at the entity initiative only under the two conditions', () => {
    expect(Pcg_122_1.origineDuChangement({ origineIn: Pcg_122_1.Origine.InitiativeDeLEntite(null) }).aJustifier).toBe(true)
    expect(initiative()).toBe('ChangementDeMethodeAdmis')
    expect(treatment(true).application.tag).toBe('Retrospective')
    expect(initiative({ better: false })).toBe('ChangementDeMethodeRefuse')
    expect(initiative({ reverts: true })).toBe('ChangementDeMethodeRefuse')
    expect(initiative({ newOps: true })).toBe('ChangementDEstimation')
    expect(Pcg_122_5.changementDEstimation({ donneesAnterieuresManifestementErroneesIn: false }).prospectif).toBe(true)
  })

  it('treats a change of estimate prospectively, unless the data were manifestly wrong', () => {
    const estimate = Pcg_122_5.changementDEstimation({ donneesAnterieuresManifestementErroneesIn: false })
    expect(estimate.qualification.tag).toBe('ChangementDEstimation')
    expect(estimate.prospectif).toBe(true)
    expect(Pcg_122_5.changementDEstimation({ donneesAnterieuresManifestementErroneesIn: true }).qualification.tag).toBe('CorrectionDErreur')
    // Then an error correction (art. 122-6), significant, not on equity.
    expect(correction(false, true)).toEqual({ booking: 'ResultatDeLExercice', presentation: 'LigneSepareeHorsResultatCourant' })
  })

  it('books an error correction in the result, or in equity when it corrects an equity entry', () => {
    expect(correction(false, false)).toEqual({ booking: 'ResultatDeLExercice', presentation: 'SansLigneSeparee' })
    expect(correction(true, true)).toEqual({ booking: 'CapitauxPropres', presentation: 'LigneSepareeDuReportANouveau' })
  })
})
