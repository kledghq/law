import { describe, expect, it } from 'vitest'
import * as Pcg_1031_4 from '../../src/modules/Pcg_1031_4.js'
import * as Pcg_1111_1 from '../../src/modules/Pcg_1111_1.js'
import * as Pcg_1131_2 from '../../src/modules/Pcg_1131_2.js'
import * as Pcg_1131_3 from '../../src/modules/Pcg_1131_3.js'
import * as Pcg_1131_4 from '../../src/modules/Pcg_1131_4.js'
import * as Pcg_212_6 from '../../src/modules/Pcg_212_6.js'
import * as Pcg_213_1 from '../../src/modules/Pcg_213_1.js'
import * as Pcg_213_8 from '../../src/modules/Pcg_213_8.js'
import * as Pcg_214_10 from '../../src/modules/Pcg_214_10.js'
import * as Pcg_214_14 from '../../src/modules/Pcg_214_14.js'
import * as Pcg_214_15 from '../../src/modules/Pcg_214_15.js'
import * as Pcg_214_17 from '../../src/modules/Pcg_214_17.js'
import * as Pcg_214_19 from '../../src/modules/Pcg_214_19.js'
import * as Pcg_214_6 from '../../src/modules/Pcg_214_6.js'
import * as Pcg_312_1 from '../../src/modules/Pcg_312_1.js'
import * as Pcg_322_1 from '../../src/modules/Pcg_322_1.js'
import * as Pcg_322_2 from '../../src/modules/Pcg_322_2.js'
import * as Pcg_420_5 from '../../src/modules/Pcg_420_5.js'
import * as Pcg_420_7 from '../../src/modules/Pcg_420_7.js'
import * as Pcg_811_5 from '../../src/modules/Pcg_811_5.js'
import * as Pcg_821_1 from '../../src/modules/Pcg_821_1.js'
import * as Pcg_832_15 from '../../src/modules/Pcg_832_15.js'
import * as Pcg_832_9 from '../../src/modules/Pcg_832_9.js'
import * as Pcg_834_2 from '../../src/modules/Pcg_834_2.js'
import { absent, cents, date, decimal, integer, isoDate, money, optional, present } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const eur = (n: number) => Math.round(n * 100)

describe('entry valuation (PCG art. 213-1)', () => {
  const entry = (mode: Pcg_213_1.ModeEntree, constantlyRenewed = false) => Pcg_213_1.valeurEntree({ modeIn: mode, constammentRenouveleeIn: constantlyRenewed })
  const M = Pcg_213_1.ModeEntree

  it('gives the basis by the way the asset entered', () => {
    expect(entry(M.AcquisTitreOnereux(null)).base.tag).toBe('CoutAcquisition')
    expect(entry(M.ProduitParLEntite(null)).base.tag).toBe('CoutProduction')
    expect(entry(M.AcquisTitreGratuit(null)).base.tag).toBe('ValeurVenale')
    expect(entry(M.AcquisParVoieDEchange(null)).base.tag).toBe('ValeurVenale')
  })

  it('does not apply to assets constantly renewed', () => {
    expect(entry(M.AcquisTitreOnereux(null)).applicable).toBe(true)
    expect(entry(M.AcquisTitreOnereux(null), true).applicable).toBe(false)
  })
})

describe('acquisition cost (PCG art. 213-8)', () => {
  const cost = (input: {
    price: number
    taxes?: number
    discounts?: number
    direct?: number
    training?: number
    trainingCapitalised?: boolean
    fees?: number
    feesCapitalised?: boolean
    dismantling?: number
    borrowing?: number
  }) => {
    const r = Pcg_213_8.coutAcquisition({
      prixAchatIn: money(input.price),
      droitsEtTaxesNonRecuperablesIn: money(input.taxes ?? 0),
      remisesRabaisEscomptesIn: money(input.discounts ?? 0),
      coutsDirectementAttribuablesIn: money(input.direct ?? 0),
      fraisDeFormationIn: money(input.training ?? 0),
      formationRattacheeIn: input.trainingCapitalised ?? false,
      fraisDAcquisitionIn: money(input.fees ?? 0),
      // The reference method: acquisition fees attached to the cost.
      fraisDAcquisitionRattachesIn: input.feesCapitalised ?? true,
      coutsDeDemantelementIn: money(input.dismantling ?? 0),
      coutsDEmpruntRattachesIn: money(input.borrowing ?? 0),
    })
    return { costCents: cents(r.cout), expensedCents: cents(r.charges) }
  }

  it('adds the elements of the cost, fees attached by default', () => {
    const r = cost({ price: eur(100_000), taxes: eur(2_000), discounts: eur(5_000), direct: eur(3_000), training: eur(1_000), fees: eur(8_000), dismantling: eur(4_000), borrowing: eur(500) })
    // Training is expensed unless the option is taken; acquisition fees follow the reference method
    expect(r).toEqual({ costCents: eur(112_500), expensedCents: eur(1_000) })
  })

  it('takes each option separately', () => {
    const base = { price: eur(10_000), training: eur(300), fees: eur(700) }
    expect(cost({ ...base, trainingCapitalised: true, feesCapitalised: false })).toEqual({ costCents: eur(10_300), expensedCents: eur(700) })
    expect(cost({ ...base, trainingCapitalised: false, feesCapitalised: false })).toEqual({ costCents: eur(10_000), expensedCents: eur(1_000) })
    expect(cost({ ...base, trainingCapitalised: true, feesCapitalised: true })).toEqual({ costCents: eur(11_000), expensedCents: 0 })
  })

  it('handles amounts above 2^31 cents', () => {
    expect(cost({ price: TWO_POW_31 + 1, fees: TWO_POW_31 }).costCents).toBe(2 * TWO_POW_31 + 1)
  })
})

describe('net book value, current value (PCG art. 214-6)', () => {
  const nbv = (gross: number, depreciation: number, impairment = 0) =>
    cents(Pcg_214_6.valeurNetteComptable({ valeurBruteIn: money(gross), amortissementsCumulesIn: money(depreciation), depreciationsIn: money(impairment) }).valeurNette)
  const current = (market: number, inUse: number) => cents(Pcg_214_6.valeurActuelle({ valeurVenaleIn: money(market), valeurDUsageIn: money(inUse) }).valeurActuelle)

  it('subtracts depreciation and impairments from the gross value', () => {
    expect(nbv(eur(30_000), eur(6_000), eur(1_000))).toBe(eur(23_000))
    expect(nbv(3 * TWO_POW_31, TWO_POW_31)).toBe(2 * TWO_POW_31)
  })

  it('takes the higher of the market value and the value in use', () => {
    expect(current(eur(8_000), eur(9_500))).toBe(eur(9_500))
    expect(current(eur(9_500.01), eur(9_500))).toBe(eur(9_500.01))
    expect(current(eur(9_500), eur(9_500))).toBe(eur(9_500))
  })
})

describe('impairment test (PCG art. 214-15)', () => {
  const test = (indication: boolean, goodwillUnlimited = false, determinable = true) =>
    Pcg_214_15.obligationDeTest({ indiceDePerteDeValeurIn: indication, fondsCommercialDureeNonLimiteeIn: goodwillUnlimited, valeurActuelleIsoleeDeterminableIn: determinable })

  it('is due on an indication of loss, and every year for goodwill with an unlimited life', () => {
    expect(test(false).testRequis).toBe(false)
    expect(test(true).testRequis).toBe(true)
    expect(test(true).niveau.tag).toBe('Actif')
    expect(test(false, true).testRequis).toBe(true)
  })

  it('tests the group of assets when the asset alone cannot be valued', () => {
    expect(test(true, false, false).niveau.tag).toBe('GroupeDActifs')
  })
})

describe('impairment of an asset (PCG art. 214-17)', () => {
  const impair = (nbvBefore: number, current: number, depreciable: boolean) => {
    const r = Pcg_214_17.depreciation({ valeurNetteAvantDepreciationIn: money(nbvBefore), valeurActuelleIn: money(current), amortissableIn: depreciable })
    return { impairmentCents: cents(r.depreciation), netBookValueCents: cents(r.valeurNette), depreciableBaseRevised: r.baseAmortissableModifiee }
  }

  it('brings the net book value down to the current value', () => {
    expect(impair(eur(60_000), eur(45_000), true)).toEqual({ impairmentCents: eur(15_000), netBookValueCents: eur(45_000), depreciableBaseRevised: true })
  })

  it('books nothing when the current value is not below the net book value', () => {
    expect(impair(eur(60_000), eur(60_000), true)).toMatchObject({ impairmentCents: 0, depreciableBaseRevised: false })
    expect(impair(eur(60_000), eur(59_999.99), false)).toMatchObject({ impairmentCents: 1, depreciableBaseRevised: false })
  })

  it('handles amounts above 2^31 cents', () => {
    expect(impair(3 * TWO_POW_31, TWO_POW_31, true).impairmentCents).toBe(2 * TWO_POW_31)
  })
})

describe('impairment movement (PCG art. 214-19)', () => {
  const move = (booked: number, required: number, goodwill: boolean) => {
    const r = Pcg_214_19.mouvementDeDepreciation({ depreciationComptabiliseeIn: money(booked), depreciationNecessaireIn: money(required), fondsCommercialIn: goodwill })
    return { chargeCents: cents(r.dotation), reversalCents: cents(r.reprise), reversalRefused: r.repriseRefusee }
  }

  it('charges or reverses the difference', () => {
    expect(move(eur(15_000), eur(4_000), false)).toEqual({ chargeCents: 0, reversalCents: eur(11_000), reversalRefused: false })
    expect(move(eur(4_000), eur(15_000), false)).toMatchObject({ chargeCents: eur(11_000), reversalCents: 0 })
    expect(move(eur(4_000), eur(4_000), false)).toEqual({ chargeCents: 0, reversalCents: 0, reversalRefused: false })
  })

  it('never reverses an impairment of goodwill, but still charges it', () => {
    expect(move(eur(15_000), 0, true)).toEqual({ chargeCents: 0, reversalCents: 0, reversalRefused: true })
    expect(move(0, 2 * TWO_POW_31, true)).toMatchObject({ chargeCents: 2 * TWO_POW_31, reversalRefused: false })
  })
})

describe('major maintenance component (PCG art. 214-10)', () => {
  it('is a component when no provision was booked, and then rules the provision out', () => {
    const c = (programme: boolean, provision: boolean, conditions = true) =>
      Pcg_214_10.composantGrosEntretien({ programmePluriannuelIn: programme, provisionConstateeIn: provision, conditionsDeComptabilisationIn: conditions })
    expect(c(true, false)).toMatchObject({ composantDistinct: true, provisionExclue: true })
    expect(c(true, true)).toMatchObject({ composantDistinct: false, provisionExclue: false })
    expect(c(false, false).composantDistinct).toBe(false)
    expect(c(true, false, false).composantDistinct).toBe(false)
  })
})

describe('revision of the depreciation plan (PCG art. 214-14)', () => {
  const revise = (input: { changeOfUse: boolean; impairmentMoved: boolean; gross: number; residual?: number; depreciation: number; impairment?: number }) => {
    const r = Pcg_214_14.revisionPlan({
      modificationSignificativeIn: input.changeOfUse,
      depreciationDoteeOuRepriseIn: input.impairmentMoved,
      valeurBruteIn: money(input.gross),
      valeurResiduelleIn: money(input.residual ?? 0),
      amortissementsCumulesIn: money(input.depreciation),
      depreciationsIn: money(input.impairment ?? 0),
    })
    return { revised: r.planRevise, remainingDepreciableCents: cents(r.baseRestantAAmortir) }
  }

  it('revises the plan on a change of use or an impairment, for the future only', () => {
    expect(revise({ changeOfUse: false, impairmentMoved: true, gross: eur(100_000), depreciation: eur(40_000), impairment: eur(15_000) })).toEqual({ revised: true, remainingDepreciableCents: eur(45_000) })
    expect(revise({ changeOfUse: true, impairmentMoved: false, gross: eur(50_000), residual: eur(5_000), depreciation: eur(20_000) })).toEqual({ revised: true, remainingDepreciableCents: eur(25_000) })
  })

  it('leaves nothing to depreciate below zero', () => {
    expect(revise({ changeOfUse: false, impairmentMoved: false, gross: eur(1_000), depreciation: eur(1_000), impairment: eur(200) })).toEqual({ revised: false, remainingDepreciableCents: 0 })
  })
})

describe('transfer of an investment grant to the result (PCG art. 312-1)', () => {
  const byAsset = (amount: number, base: number, depreciation: number) => {
    const r = Pcg_312_1.repriseDeSubvention({
      montantIn: money(amount),
      immobilisationAmortissableIn: true,
      baseAmortissableIn: money(base),
      amortissementsCumulesIn: money(depreciation),
      dureeDInalienabiliteIn: absent,
      exercicesEcoulesIn: 0n,
    })
    return { method: r.modalite.tag, cumulativeCents: cents(r.repriseCumulee) }
  }
  const byYears = (amount: number, inalienabilityYears: number | null, yearsElapsed: number) => {
    const r = Pcg_312_1.repriseDeSubvention({
      montantIn: money(amount),
      immobilisationAmortissableIn: false,
      baseAmortissableIn: 0n,
      amortissementsCumulesIn: 0n,
      dureeDInalienabiliteIn: inalienabilityYears === null ? absent : present(integer(inalienabilityYears)),
      exercicesEcoulesIn: integer(yearsElapsed),
    })
    return { method: r.modalite.tag, cumulativeCents: cents(r.repriseCumulee) }
  }

  it('follows the depreciation of the financed asset', () => {
    expect(byAsset(eur(10_000), eur(40_000), eur(12_000))).toEqual({ method: 'RythmeDeLAmortissement', cumulativeCents: eur(3_000) })
    expect(byAsset(eur(10_000), eur(40_000), 0).cumulativeCents).toBe(0)
    expect(byAsset(eur(10_000), eur(40_000), eur(40_000)).cumulativeCents).toBe(eur(10_000))
    expect(byAsset(eur(10_000), eur(40_000), eur(41_000)).cumulativeCents).toBe(eur(10_000))
  })

  it('rounds to the nearest cent, half up', () => {
    expect(byAsset(eur(1_000), eur(3_000), eur(2_000)).cumulativeCents).toBe(66_667)
    expect(byAsset(1, 2, 1).cumulativeCents).toBe(1)
  })

  it('spreads over the years of inalienability, or by tenths without a clause', () => {
    expect(byYears(eur(20_000), 8, 3)).toEqual({ method: 'DureeDInalienabilite', cumulativeCents: eur(7_500) })
    expect(byYears(eur(20_000), null, 1)).toEqual({ method: 'ParDixiemes', cumulativeCents: eur(2_000) })
    expect(byYears(eur(20_000), null, 10).cumulativeCents).toBe(eur(20_000))
    expect(byYears(eur(20_000), null, 11).cumulativeCents).toBe(eur(20_000))
    expect(byYears(eur(20_000), null, 0).cumulativeCents).toBe(0)
  })

  it('handles amounts above 2^31 cents', () => {
    expect(byAsset(4 * TWO_POW_31, 8 * TWO_POW_31, 2 * TWO_POW_31).cumulativeCents).toBe(TWO_POW_31)
    expect(byYears(10 * TWO_POW_31, null, 3).cumulativeCents).toBe(3 * TWO_POW_31)
  })
})

describe('recognition of a liability (PCG art. 322-1, 322-2)', () => {
  const recognised = (flags: { obligation?: boolean; outflow?: boolean; consideration?: boolean; notMeasurable?: boolean; pension?: boolean } = {}) =>
    Pcg_322_1.comptabilisationDuPassif({
      obligationEnversUnTiersIn: flags.obligation ?? true,
      sortieDeRessourcesProbableOuCertaineIn: flags.outflow ?? true,
      contrepartieEquivalenteAttendueIn: flags.consideration ?? false,
      montantNonEvaluableIn: flags.notMeasurable ?? false,
      retraiteNonProvisionneeIn: flags.pension ?? false,
    }).passifComptabilise

  it('needs an obligation, a probable outflow and no equivalent consideration', () => {
    expect(recognised()).toBe(true)
    expect(recognised({ obligation: false })).toBe(false)
    expect(recognised({ outflow: false })).toBe(false)
    expect(recognised({ consideration: true })).toBe(false)
  })

  it('reserves the cases of art. 322-4 and 322-13', () => {
    expect(recognised({ notMeasurable: true })).toBe(false)
    expect(recognised({ pension: true })).toBe(false)
  })

  it('requires the obligation to exist on the closing day', () => {
    const at = (obligationDate: string) =>
      Pcg_322_2.passifDeCloture({ dateDeClotureIn: date('2025-12-31'), naissanceDeLObligationIn: date(obligationDate), sortieDeRessourcesProbableOuCertaineIn: true, contrepartieEquivalenteAttendueIn: false })
    expect(at('2025-12-31')).toMatchObject({ obligationExistanteALaCloture: true, passifComptabilise: true })
    expect(at('2026-01-01')).toMatchObject({ obligationExistanteALaCloture: false, passifComptabilise: false })
  })
})

describe('receivables and debts in foreign currency at the closing (PCG art. 420-5)', () => {
  const closing = (kind: 'receivable' | 'debt', foreignAmount: string, closingRate: string, booked: number) => {
    const r = Pcg_420_5.conversionDeCloture({
      natureIn: kind === 'receivable' ? Pcg_420_5.Nature.Creance(null) : Pcg_420_5.Nature.Dette(null),
      montantEnMonnaieEtrangereIn: decimal(foreignAmount),
      coursDeClotureIn: decimal(closingRate),
      montantComptabiliseIn: money(booked),
    })
    return { convertedCents: cents(r.montantConverti), difference: r.sens.tag, assetDifferenceCents: cents(r.ecartActif), liabilityDifferenceCents: cents(r.ecartPassif), provisionCents: cents(r.provisionPourRisques) }
  }

  it('books an unrealised loss on the asset side, with a provision', () => {
    expect(closing('receivable', '1000', '0.90', eur(950))).toEqual({ convertedCents: eur(900), difference: 'PerteLatente', assetDifferenceCents: eur(50), liabilityDifferenceCents: 0, provisionCents: eur(50) })
    expect(closing('debt', '1000', '0.98', eur(950))).toMatchObject({ difference: 'PerteLatente', assetDifferenceCents: eur(30), provisionCents: eur(30) })
  })

  it('books an unrealised gain on the liability side, without a provision', () => {
    expect(closing('receivable', '1000', '0.98', eur(950))).toMatchObject({ difference: 'GainLatent', assetDifferenceCents: 0, liabilityDifferenceCents: eur(30), provisionCents: 0 })
    expect(closing('debt', '1000', '0.90', eur(950))).toMatchObject({ difference: 'GainLatent', liabilityDifferenceCents: eur(50) })
  })

  it('rounds the converted amount to the nearest cent', () => {
    // 123.45 x 0.8765 = 108.203925
    expect(closing('receivable', '123.45', '0.8765', 10_820)).toMatchObject({ convertedCents: 10_820, difference: 'AucunEcart' })
    // 0.5 cent rounds up
    expect(closing('receivable', '1', '0.005', 0).convertedCents).toBe(1)
  })

  it('handles amounts above 2^31 cents', () => {
    expect(closing('debt', '40000000', '0.925', eur(36_000_000))).toMatchObject({ convertedCents: eur(37_000_000), assetDifferenceCents: eur(1_000_000) })
  })
})

describe('cash in foreign currency at the closing (PCG art. 420-7)', () => {
  const cash = (foreignAmount: string, spotRate: string, booked: number, hedged = false) => {
    const r = Pcg_420_7.liquiditesEnDevises({ montantEnDevisesIn: decimal(foreignAmount), coursAuComptantIn: decimal(spotRate), montantComptabiliseIn: money(booked), couvertureIn: hedged })
    return { convertedCents: cents(r.montantConverti), exchangeGainCents: cents(r.gainDeChange), exchangeLossCents: cents(r.perteDeChange), inResult: r.enResultat }
  }

  it('takes the difference to the result', () => {
    expect(cash('10000', '0.95', eur(9_200))).toEqual({ convertedCents: eur(9_500), exchangeGainCents: eur(300), exchangeLossCents: 0, inResult: true })
    expect(cash('50000000', '0.90', eur(46_000_000))).toMatchObject({ exchangeGainCents: 0, exchangeLossCents: eur(1_000_000) })
  })

  it('leaves a hedged position out', () => {
    expect(cash('10000', '0.95', eur(9_200), true)).toMatchObject({ exchangeGainCents: 0, exchangeLossCents: 0, inResult: false })
  })
})

describe('presentation of the accounts (PCG art. 811-5)', () => {
  it('opens the abridged system to micro and small companies, the simplified income statement to medium ones', () => {
    // Micro and small companies are the small companies of the article.
    const p = (petite: boolean, moyenne: boolean) => Pcg_811_5.presentationDesComptes({ petiteEntrepriseIn: petite, moyenneEntrepriseIn: moyenne })
    expect(p(true, false)).toMatchObject({ systemeAbregeAdmis: true, compteDeResultatSimplifieAdmis: false, systemeDeBaseAdmis: true })
    expect(p(false, true)).toMatchObject({ systemeAbregeAdmis: false, compteDeResultatSimplifieAdmis: true })
    expect(p(false, false)).toMatchObject({ systemeAbregeAdmis: false, compteDeResultatSimplifieAdmis: false, systemeDeBaseAdmis: true })
  })
})

describe('totals of the balance sheet (PCG art. 821-1)', () => {
  const totals = (h: Partial<Record<keyof Pcg_821_1.TotauxDuBilanIn, number>>) => {
    const z = (k: keyof Pcg_821_1.TotauxDuBilanIn) => money(h[k] ?? 0)
    const r = Pcg_821_1.totauxDuBilan({
      capitalSouscritNonAppeleIn: z('capitalSouscritNonAppeleIn'),
      fraisDEtablissementIn: z('fraisDEtablissementIn'),
      actifImmobiliseIn: z('actifImmobiliseIn'),
      actifCirculantIn: z('actifCirculantIn'),
      fraisDEmissionDesEmpruntsIn: z('fraisDEmissionDesEmpruntsIn'),
      primesDeRemboursementDesEmpruntsIn: z('primesDeRemboursementDesEmpruntsIn'),
      differencesDeConversionActifIn: z('differencesDeConversionActifIn'),
      capitauxPropresIn: z('capitauxPropresIn'),
      autresFondsPropresIn: z('autresFondsPropresIn'),
      provisionsIn: z('provisionsIn'),
      dettesIn: z('dettesIn'),
      differencesDeConversionPassifIn: z('differencesDeConversionPassifIn'),
    })
    return { totalAssetsCents: cents(r.totalGeneralDeLActif), totalLiabilitiesCents: cents(r.totalGeneralDuPassif), balanced: r.bilanEquilibre }
  }

  it('adds the seven headings of the assets and the five of the liabilities', () => {
    expect(
      totals({
        capitalSouscritNonAppeleIn: 1,
        fraisDEtablissementIn: 2,
        actifImmobiliseIn: 4,
        actifCirculantIn: 8,
        fraisDEmissionDesEmpruntsIn: 16,
        primesDeRemboursementDesEmpruntsIn: 32,
        differencesDeConversionActifIn: 64,
        capitauxPropresIn: 100,
        autresFondsPropresIn: 20,
        provisionsIn: 3,
        dettesIn: 3,
        differencesDeConversionPassifIn: 1,
      }),
    ).toEqual({ totalAssetsCents: 127, totalLiabilitiesCents: 127, balanced: true })
  })

  it('sees a difference of one cent, negative equity and amounts above 2^31 cents', () => {
    expect(totals({ actifImmobiliseIn: eur(15_000), capitauxPropresIn: eur(-2_000), dettesIn: eur(16_999.99) })).toEqual({ totalAssetsCents: eur(15_000), totalLiabilitiesCents: eur(14_999.99), balanced: false })
    expect(totals({ actifImmobiliseIn: 2 * TWO_POW_31, actifCirculantIn: TWO_POW_31, capitauxPropresIn: 3 * TWO_POW_31 })).toMatchObject({ totalAssetsCents: 3 * TWO_POW_31, balanced: true })
  })
})

describe('maturity of receivables and debts (PCG art. 832-9, 832-15)', () => {
  const receivable = (closing: string, due: string, gross: number) => {
    const r = Pcg_832_9.echeanceDeCreance({ dateDeClotureIn: date(closing), dateDEcheanceIn: date(due), montantBrutIn: money(gross) })
    return { withinOneYearCents: cents(r.aUnAnAuPlus), overOneYearCents: cents(r.aPlusDUnAn) }
  }
  const debt = (closing: string, due: string, gross: number) => {
    const r = Pcg_832_15.echeanceDeDette({ dateDeClotureIn: date(closing), dateDEcheanceIn: date(due), montantBrutIn: money(gross) })
    return { withinOneYearCents: cents(r.aUnAnAuPlus), oneToFiveYearsCents: cents(r.aPlusDUnAnEtCinqAnsAuPlus), overFiveYearsCents: cents(r.aPlusDeCinqAns) }
  }

  it('counts the anniversary of the closing within one year', () => {
    expect(receivable('2025-12-31', '2026-12-31', 1200)).toEqual({ withinOneYearCents: 1200, overOneYearCents: 0 })
    expect(receivable('2025-12-31', '2027-01-01', 1200)).toEqual({ withinOneYearCents: 0, overOneYearCents: 1200 })
    expect(receivable('2025-08-31', '2026-08-31', 1200).withinOneYearCents).toBe(1200)
    expect(receivable('2025-08-31', '2026-09-01', 1200).overOneYearCents).toBe(1200)
  })

  it('takes 28 February as the anniversary of a closing on 29 February', () => {
    expect(receivable('2024-02-29', '2025-02-28', 500).withinOneYearCents).toBe(500)
    expect(receivable('2024-02-29', '2025-03-01', 500).overOneYearCents).toBe(500)
    expect(debt('2024-02-29', '2029-02-28', 700).oneToFiveYearsCents).toBe(700)
    expect(debt('2024-02-29', '2029-03-01', 700).overFiveYearsCents).toBe(700)
    // A closing on 28 February of the year before a leap year: 29 February is past the anniversary
    expect(receivable('2023-02-28', '2024-02-29', 500).overOneYearCents).toBe(500)
  })

  it('splits debts at one year and at five years', () => {
    const at = (due: string) => debt('2025-12-31', due, 2 * TWO_POW_31)
    expect(at('2025-06-30')).toEqual({ withinOneYearCents: 2 * TWO_POW_31, oneToFiveYearsCents: 0, overFiveYearsCents: 0 })
    expect(at('2026-12-31')).toEqual({ withinOneYearCents: 2 * TWO_POW_31, oneToFiveYearsCents: 0, overFiveYearsCents: 0 })
    expect(at('2027-01-01')).toEqual({ withinOneYearCents: 0, oneToFiveYearsCents: 2 * TWO_POW_31, overFiveYearsCents: 0 })
    expect(at('2030-12-31')).toEqual({ withinOneYearCents: 0, oneToFiveYearsCents: 2 * TWO_POW_31, overFiveYearsCents: 0 })
    expect(at('2031-01-01')).toEqual({ withinOneYearCents: 0, oneToFiveYearsCents: 0, overFiveYearsCents: 2 * TWO_POW_31 })
  })
})

describe('related-party transactions (PCG art. 834-2)', () => {
  const related = (sa: boolean, small: boolean, simplified: boolean, significant = true, normal = false) =>
    Pcg_834_2.transactionsPartiesLiees({ societeAnonymeIn: sa, petiteEntrepriseIn: small, regimeSimplifieIn: simplified, transactionSignificativeIn: significant, conditionsNormalesDeMarcheIn: normal })

  it('applies to sociétés anonymes that are small or under the simplified regime', () => {
    expect(related(true, true, false)).toEqual({ applicable: true, transactionAMentionner: true })
    expect(related(true, false, true)).toEqual({ applicable: true, transactionAMentionner: true })
    expect(related(true, false, false)).toEqual({ applicable: false, transactionAMentionner: false })
    expect(related(false, true, true)).toEqual({ applicable: false, transactionAMentionner: false })
  })

  it('lists only significant transactions outside normal market conditions', () => {
    expect(related(true, true, false, false, false).transactionAMentionner).toBe(false)
    expect(related(true, true, false, true, true).transactionAMentionner).toBe(false)
  })
})

describe('closing of a period, recording date (PCG art. 1031-4)', () => {
  const deadline = (nextPeriodEnd: string, closedOn: string) => {
    const r = Pcg_1031_4.delaiDeCloture({ finDeLaPeriodeSuivanteIn: date(nextPeriodEnd), dateDeClotureEffectiveIn: date(closedOn) })
    return { lastDay: isoDate(r.dernierJourPourCloturer), inTime: r.dansLeDelai }
  }
  const recording = (operationDate: string, firstOpenDay: string) => {
    const r = Pcg_1031_4.dateDEnregistrement({ dateDeLOperationIn: date(operationDate), premierJourNonClotureIn: date(firstOpenDay) })
    return { recordedOn: isoDate(r.dateDEnregistrement), occurrenceDateRequired: r.mentionDeLaDateDeSurvenance }
  }

  it('closes a period before the next one expires', () => {
    // January 2024 is closed on 29 February 2024 at the latest
    expect(deadline('2024-02-29', '2024-02-29')).toEqual({ lastDay: '2024-02-29', inTime: true })
    expect(deadline('2024-02-29', '2024-03-01').inTime).toBe(false)
    expect(deadline('2025-09-30', '2025-09-01').inTime).toBe(true)
  })

  it('records an operation of a closed period on the first open day', () => {
    expect(recording('2025-08-31', '2025-09-01')).toEqual({ recordedOn: '2025-09-01', occurrenceDateRequired: true })
    expect(recording('2025-09-01', '2025-09-01')).toEqual({ recordedOn: '2025-09-01', occurrenceDateRequired: false })
    expect(recording('2025-10-15', '2025-09-01')).toEqual({ recordedOn: '2025-10-15', occurrenceDateRequired: false })
  })
})

describe('account numbers (PCG art. 1111-1, 1131-2 to 1131-4)', () => {
  const classe = (n: number) => {
    const r = Pcg_1111_1.classeDeCompte({ classeIn: BigInt(n) })
    return { inFramework: r.dansLeCadreComptable, kind: optional(r.comptes)?.tag ?? null }
  }
  /**
   * What the last digit of an account number says, by each article: a final
   * 0 (art. 1131-2), a final 1 to 8 (art. 1131-3), a final 9 (art. 1131-4).
   */
  const ending = (code: string, siblingsExist = false) => {
    const nombreDeChiffresIn = BigInt(code.length)
    const terminaisonIn = BigInt(code[code.length - 1])
    const classeIn = BigInt(code[0])
    return [
      Pcg_1131_2.zeroTerminal({ nombreDeChiffresIn, terminaisonIn, comptesDeMemeNiveauIn: siblingsExist }).signification.tag,
      Pcg_1131_3.terminaisonUnAHuit({ classeIn, deuxiemeChiffreIn: BigInt(code[1] ?? 0), nombreDeChiffresIn, terminaisonIn }).signification.tag,
      Pcg_1131_4.terminaisonNeuf({ classeIn, nombreDeChiffresIn, terminaisonIn }).signification.tag,
    ]
  }
  const none = ['SansObjet', 'SansObjet', 'SansObjet']

  it('reads the class', () => {
    expect(classe(1)).toEqual({ inFramework: true, kind: 'Bilan' })
    expect(classe(5)).toEqual({ inFramework: true, kind: 'Bilan' })
    expect(classe(6)).toEqual({ inFramework: true, kind: 'Gestion' })
    expect(classe(7)).toEqual({ inFramework: true, kind: 'Gestion' })
    expect(classe(8)).toEqual({ inFramework: true, kind: 'Speciaux' })
  })

  it('has no class 9 and no class 0', () => {
    expect(classe(9)).toEqual({ inFramework: false, kind: null })
    expect(classe(0)).toEqual({ inFramework: false, kind: null })
  })

  it('reads two-digit accounts', () => {
    expect(ending('41')).toEqual(['SansObjet', 'Regroupement', 'SansObjet'])
    expect(ending('28')).toEqual(['SansObjet', 'SensContraire', 'SansObjet'])
    for (const n of ['29', '39', '49', '59']) expect(ending(n), n).toEqual(['SansObjet', 'SansObjet', 'Depreciations'])
    expect(ending('69')).toEqual(none)
    expect(ending('10')).toEqual(none)
    expect(ending('48')).toEqual(['SansObjet', 'Regroupement', 'SansObjet'])
    // A class alone.
    expect(ending('4')).toEqual(none)
  })

  it('reads the last digit of longer accounts', () => {
    const detail = ['SansObjet', 'Detail', 'SansObjet']
    const accruals = ['SansObjet', 'ChargesAPayerEtProduitsARecevoir', 'SansObjet']
    const contra = ['SansObjet', 'SansObjet', 'SensContraire']
    expect(ending('4111')).toEqual(detail)
    expect(ending('408')).toEqual(accruals)
    expect(ending('4181')).toEqual(detail)
    expect(ending('4688')).toEqual(accruals)
    expect(ending('218')).toEqual(detail)
    expect(ending('409')).toEqual(contra)
    expect(ending('7097')).toEqual(detail)
    expect(ending('709')).toEqual(contra)
    expect(ending('1209')).toEqual(contra)
    expect(ending('401000')[0]).toBe('Global')
    expect(ending('410', true)[0]).toBe('Regroupement')
  })
})

describe('low-value assets (PCG art. 212-6, BOI-BIC-CHG-20-30-10)', () => {
  const at = (input: { asOf?: string; kind?: 'tools' | 'office' | 'software'; unit: number; coreActivity?: boolean; initial?: boolean; whole?: number }) => {
    const N = Pcg_212_6.NatureDuBien
    const nature = { tools: N.MaterielEtOutillage, office: N.MaterielEtMobilierDeBureau, software: N.Logiciel }[input.kind ?? 'tools']
    return Pcg_212_6.bienDeFaibleValeur({
      dateAppreciationIn: date(input.asOf ?? '2026-12-13'),
      natureIn: nature(null),
      valeurUnitaireHorsTaxesIn: money(input.unit),
      objetMemeDeLActiviteIn: input.coreActivity ?? false,
      equipementInitialOuRenouvellementCompletIn: input.initial ?? false,
      valeurDeLEnsembleHorsTaxesIn: money(input.whole ?? 0),
    })
  }

  it('expenses an asset of 500 € excluding tax at most', () => {
    const r = at({ unit: 50_000 })
    expect(cents(r.plafond)).toBe(50_000)
    expect(r.enCharges).toBe(true)
    expect(at({ unit: 50_001 }).enCharges).toBe(false)
    expect(at({ kind: 'software', unit: 49_999 }).enCharges).toBe(true)
    expect(at({ unit: 2_147_483_649 }).enCharges).toBe(false)
  })

  it('not when using the asset is the very object of the business', () => {
    expect(at({ unit: 8_000, coreActivity: true }).enCharges).toBe(false)
  })

  it('office furniture: a current renewal, or an initial equipment of 500 € at most', () => {
    expect(at({ kind: 'office', unit: 45_000 }).enCharges).toBe(true)
    expect(at({ kind: 'office', unit: 45_000, initial: true, whole: 2_147_483_649 }).enCharges).toBe(false)
    expect(at({ kind: 'office', unit: 20_000, initial: true, whole: 50_000 }).enCharges).toBe(true)
    // The initial equipment question is about furniture only
    expect(at({ kind: 'tools', unit: 20_000, initial: true, whole: 900_000 }).enCharges).toBe(true)
  })

  it('reads the publication of 1 March 2017, no rule before', () => {
    expect(at({ asOf: '2017-02-28', unit: 100 }).applicable).toBe(false)
    expect(at({ asOf: '2017-03-01', unit: 100 }).applicable).toBe(true)
  })
})
