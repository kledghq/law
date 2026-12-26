import { describe, expect, it } from 'vitest'
import * as Cgi_1668_d from '../../src/modules/Cgi_1668_d.js'
import * as Cgi_1763 from '../../src/modules/Cgi_1763.js'
import * as Cgi_199_ter_b from '../../src/modules/Cgi_199_ter_b.js'
import * as Cgi_201 from '../../src/modules/Cgi_201.js'
import * as Cgi_221 from '../../src/modules/Cgi_221.js'
import * as Cgi_244_quater_b from '../../src/modules/Cgi_244_quater_b.js'
import * as Cgi_54_septies from '../../src/modules/Cgi_54_septies.js'
import * as Loi_2025_127_48 from '../../src/modules/Loi_2025_127_48.js'
import { UNIT, cents, date, decimal, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => n * 100
const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('exceptionalContribution (loi n° 2025-127, art. 48)', () => {
  const base = { earlierClosings: 0, turnoverCents: eur(1_045_000_000), previousTurnoverCents: eur(1_020_000_000), taxCents: eur(5_250_000), previousTaxCents: eur(5_000_000) }
  const contribution = (asOf: string, i: typeof base) => {
    const r = Loi_2025_127_48.contributionExceptionnelle({
      ...on(asOf),
      exercicesClosAuparavantIn: integer(i.earlierClosings),
      chiffreAffairesIn: money(i.turnoverCents),
      chiffreAffairesPrecedentIn: money(i.previousTurnoverCents),
      impotIn: money(i.taxCents),
      impotPrecedentIn: money(i.previousTaxCents),
    })
    return { applicable: r.applicable, concerned: r.exerciceConcerne, secondExercice: r.secondExercice, liable: r.redevable, ratePercent: percentOf(r.taux), baseCents: cents(r.assiette), contributionCents: cents(r.contribution) }
  }

  it('has no rule before 16 February 2025', () => {
    expect(textInForce(Loi_2025_127_48, '2025-02-15')).toBeNull()
    expect(contribution('2025-02-16', base)).toMatchObject({ applicable: true, concerned: false })
  })

  it('follows the example of BOI-IS-AUT-60 (smoothed rate 9,27 %)', () => {
    expect(contribution('2025-12-31', base)).toMatchObject({ concerned: true, liable: true, ratePercent: 9.27, baseCents: eur(5_125_000), contributionCents: eur(475_088) })
    expect(textInForce(Loi_2025_127_48, '2025-12-31')).toMatchObject({ version: 'Loi202512748_2025_02_16', text: { source: 'LEGIARTI000051173173' } })
  })

  it('concerns only exercices closed from 31 December 2025', () => {
    expect(contribution('2025-12-30', base)).toMatchObject({ concerned: false, contributionCents: 0 })
  })

  it('reaches the second exercice from the version of 21 February 2026', () => {
    const second = { ...base, earlierClosings: 1, turnoverCents: eur(2_000_000_000), previousTurnoverCents: eur(2_000_000_000) }
    expect(contribution('2026-02-20', second).concerned).toBe(false)
    expect(contribution('2026-02-21', second)).toMatchObject({ concerned: true, secondExercice: true, ratePercent: 20.6 })
    expect(textInForce(Loi_2025_127_48, '2026-02-21')?.version).toBe('Loi202512748_2026_02_21')
    expect(contribution('2026-12-31', { ...second, turnoverCents: eur(1_550_000_000), previousTurnoverCents: eur(1_930_000_000), previousTaxCents: eur(9_000_000) })).toMatchObject({ ratePercent: 10.3, baseCents: eur(7_125_000), contributionCents: eur(733_875) })
    expect(contribution('2026-12-31', { ...second, turnoverCents: eur(1_499_999_999) }).liable).toBe(false)
    expect(contribution('2027-12-31', { ...second, earlierClosings: 2 }).concerned).toBe(false)
  })

  it('applies 41,2 % above 3 Md€ and smooths between 3 and 3,1 Md€, above 2^31 cents', () => {
    const big = { earlierClosings: 0, taxCents: eur(400_000_000), previousTaxCents: eur(300_000_000) }
    expect(contribution('2025-12-31', { ...big, turnoverCents: eur(3_050_000_000), previousTurnoverCents: eur(2_000_000_000) })).toMatchObject({ ratePercent: 30.9, contributionCents: eur(108_150_000) })
    expect(contribution('2025-12-31', { ...big, turnoverCents: eur(900_000_000), previousTurnoverCents: eur(3_100_000_000) }).ratePercent).toBe(41.2)
  })

  it('is not due below 1 Md€ on both exercices', () => {
    expect(contribution('2025-12-31', { ...base, turnoverCents: eur(999_999_999), previousTurnoverCents: eur(800_000_000) })).toMatchObject({ liable: false, contributionCents: 0 })
  })
})

describe('exceptionalContributionPayment (loi n° 2025-127, art. 48, VIII)', () => {
  const payment = (asOf: string, estimatedCents: number, dueCents: number, paidCents: number, fromForecastAccounts = false) => {
    const r = Loi_2025_127_48.versementAnticipe({ ...on(asOf), contributionEstimeeIn: money(estimatedCents), contributionDueIn: money(dueCents), versementPayeIn: money(paidCents), estimationParComptePrevisionnelIn: fromForecastAccounts })
    return {
      advancePaymentCents: cents(r.versementAnticipe),
      balanceDue: isoDate(r.dateLimiteSolde),
      balanceCents: cents(r.solde),
      refundCents: cents(r.excedentRestitue),
      refundBy: isoDate(r.dateLimiteRestitution),
      shortfallCents: cents(r.insuffisance),
      lateInterestAndSurcharge: r.interetEtMajoration,
    }
  }
  it('refunds the excess within thirty days of the balance day', () => {
    expect(payment('2026-12-31', eur(10_000_000), eur(9_000_000), eur(9_800_000))).toMatchObject({ advancePaymentCents: eur(9_800_000), balanceDue: '2027-05-15', balanceCents: 0, refundCents: eur(800_000), refundBy: '2027-06-14' })
  })
  it('charges interest and surcharge on a shortfall above 20 % and 1,2 M€, unless from forecast accounts', () => {
    expect(payment('2025-12-31', eur(2_000_000), eur(10_000_000), eur(1_960_000))).toMatchObject({ balanceCents: eur(8_040_000), shortfallCents: eur(7_840_000), lateInterestAndSurcharge: true })
    expect(payment('2025-12-31', eur(2_000_000), eur(10_000_000), eur(1_960_000), true).lateInterestAndSurcharge).toBe(false)
    expect(payment('2026-06-30', eur(3_900_000), eur(5_000_000), eur(3_822_000))).toMatchObject({ shortfallCents: eur(1_078_000), lateInterestAndSurcharge: false })
  })
})

describe('socialContributionBalance (CGI art. 1668 D, I)', () => {
  const balance = (asOf: string, contributionCents: number, instalmentsPaidCents: number) => {
    const r = Cgi_1668_d.soldeDeLaContribution({ ...on(asOf), contributionIn: money(contributionCents), versementsAnticipesPayesIn: money(instalmentsPaidCents) })
    return { dueDate: isoDate(r.dateLimite), balanceCents: cents(r.solde), excessCents: cents(r.excedent) }
  }
  it('has no rule before 1 May 2010', () => {
    expect(textInForce(Cgi_1668_d, '2010-04-30')).toBeNull()
    expect(balance('2010-05-01', eur(100), 0).balanceCents).toBe(eur(100))
  })
  it('is paid with the IS balance', () => {
    expect(balance('2026-12-31', eur(30_000), eur(22_000))).toEqual({ dueDate: '2027-05-15', balanceCents: eur(8_000), excessCents: 0 })
    expect(balance('2026-06-30', eur(20_000), eur(22_000))).toEqual({ dueDate: '2026-10-15', balanceCents: 0, excessCents: eur(2_000) })
    expect(balance('2026-12-31', 2 ** 33, 2 ** 32).balanceCents).toBe(2 ** 32)
  })
})

describe('researchTaxCredit (CGI art. 244 quater B)', () => {
  type Size = 'small' | 'other'
  const credit = (asOf: string, i: { size: Size; depreciationCents?: number; staffCents?: number; innovationCents?: number }) =>
    Cgi_244_quater_b.creditImpotRecherche({
      ...on(asOf),
      tailleIn: (i.size === 'small' ? Cgi_244_quater_b.TailleEntreprise.PetiteEntreprise : Cgi_244_quater_b.TailleEntreprise.AutreEntreprise)(UNIT),
      amortissementsIn: money(i.depreciationCents ?? 0),
      depensesDePersonnelIn: money(i.staffCents ?? 0),
      depensesJeunesDocteursIn: money(0),
      remunerationsInventeursIn: money(0),
      operationsConfieesNonLieesIn: money(0),
      operationsConfieesLieesIn: money(0),
      fraisDeBrevetsIn: money(0),
      veilleTechnologiqueIn: money(0),
      salairesNormalisationIn: money(0),
      joursNormalisationIn: integer(0),
      depensesCollectionsIn: money(0),
      depensesInnovationIn: money(i.innovationCents ?? 0),
      subventionsRechercheIn: money(0),
      subventionsInnovationIn: money(0),
      subventionsRembourseesIn: money(0),
      honorairesProportionnelsIn: money(0),
      honorairesAutresIn: money(0),
      rechercheOutreMerIn: money(0),
      innovationOutreMerIn: money(0),
      innovationCorseIn: money(0),
    })
  const sme = { size: 'small' as const, depreciationCents: eur(100_000), staffCents: eur(400_000), innovationCents: eur(200_000) }

  it('has no rule before 1 January 2023', () => {
    expect(textInForce(Cgi_244_quater_b, '2022-12-31')).toBeNull()
  })

  it('answers each version at its first day', () => {
    expect(textInForce(Cgi_244_quater_b, '2023-01-01')?.version).toBe('Cgi244quaterb2023_01_01')
    expect(textInForce(Cgi_244_quater_b, '2025-02-15')?.version).toBe('Cgi244quaterb2023_01_01')
    expect(textInForce(Cgi_244_quater_b, '2025-02-16')?.version).toBe('Cgi244quaterb2025_02_16')
    expect(textInForce(Cgi_244_quater_b, '2025-12-31')?.version).toBe('Cgi244quaterb2025_02_16')
    expect(textInForce(Cgi_244_quater_b, '2026-01-01')?.version).toBe('Cgi244quaterb2026_01_01')
  })

  it('computes the research and innovation credits of an SME', () => {
    const r2024 = credit('2024-12-31', sme)
    expect([cents(r2024.depensesDeFonctionnement), cents(r2024.creditRecherche), cents(r2024.creditInnovation)]).toEqual([eur(247_000), eur(224_100), eur(60_000)])
    const r2026 = credit('2026-12-31', sme)
    expect(cents(r2026.depensesDeFonctionnement)).toBe(eur(75_000 + 160_000))
    expect(cents(r2026.creditInnovation)).toBe(eur(40_000))
    expect(cents(r2026.credit)).toBe(cents(r2026.creditRecherche) + cents(r2026.creditInnovation))
  })

  it('gives no innovation credit to a large company and handles amounts above 2^31 cents', () => {
    const big = credit('2026-12-31', { size: 'other', staffCents: eur(150_000_000), innovationCents: eur(200_000) })
    expect(cents(big.creditInnovation)).toBe(0)
    expect(cents(big.creditRecherche)).toBeGreaterThan(2 ** 31)
    expect(big.etatDetaille).toBe(true)
  })
})

describe('research credit claim (CGI art. 199 ter B)', () => {
  it('has no rule before 1 January 2019', () => {
    expect(textInForce(Cgi_199_ter_b, '2018-12-31')).toBeNull()
  })
  it('sets the credit off against the tax, the excess becoming a claim', () => {
    const imputation = (asOf: string, creditCents: number, taxDueCents: number) => {
      const r = Cgi_199_ter_b.imputationDuCredit({ ...on(asOf), creditIn: money(creditCents), impotDuIn: money(taxDueCents) })
      return { imputedCents: cents(r.creditImpute), taxLeftCents: cents(r.impotRestant), claimCents: cents(r.creance) }
    }
    expect(imputation('2019-01-01', eur(50_000), eur(20_000))).toEqual({ imputedCents: eur(20_000), taxLeftCents: 0, claimCents: eur(30_000) })
    expect(imputation('2026-12-31', 2 ** 32, 2 ** 33).taxLeftCents).toBe(2 ** 32)
  })
  it('uses the claim over the three following years', () => {
    const at = (exerciceClosing: string) => {
      const r = Cgi_199_ter_b.utilisationDeLaCreance({ ...on('2024-12-31'), creanceDisponibleIn: money(eur(30_000)), dateClotureExerciceIn: date(exerciceClosing), impotDuIn: money(eur(10_000)) })
      return { lastClosing: isoDate(r.derniereCloture), usable: r.utilisable, usedCents: cents(r.creanceUtilisee), remainingCents: cents(r.creanceRestante) }
    }
    expect(at('2027-12-31')).toEqual({ lastClosing: '2027-12-31', usable: true, usedCents: eur(10_000), remainingCents: eur(20_000) })
    expect(at('2028-01-01')).toMatchObject({ usable: false, usedCents: 0 })
  })
  it('refunds after the term, or at once for an SME', () => {
    const M = Cgi_199_ter_b.MotifDeRemboursementImmediat
    const at = (requestOn: string, sme = false) => {
      const r = Cgi_199_ter_b.remboursementDeLaCreance({ ...on('2024-12-31'), creanceNonUtiliseeIn: money(eur(20_000)), dateDemandeIn: date(requestOn), motifIn: (sme ? M.PetiteOuMoyenneEntreprise : M.AucunMotif)(UNIT) })
      return { term: isoDate(r.dateTerme), refundableAtTerm: r.remboursableAuTerme, refundableNow: r.remboursableImmediatement, refundableCents: cents(r.montantRemboursable) }
    }
    expect(at('2027-12-31')).toMatchObject({ term: '2027-12-31', refundableAtTerm: false, refundableCents: 0 })
    expect(at('2028-01-01')).toMatchObject({ refundableAtTerm: true, refundableCents: eur(20_000) })
    expect(at('2025-05-15', true)).toMatchObject({ refundableNow: true, refundableCents: eur(20_000) })
  })
})

describe('cessationDeadlines (CGI art. 201)', () => {
  const deadlines = (day: string, event: Cgi_201.Evenement) => Cgi_201.delaisDeCessation({ ...on(day), evenementIn: event })
  it('has no rule before 24 May 2019', () => {
    expect(textInForce(Cgi_201, '2019-05-23')).toBeNull()
  })
  it('gives 45 days for the notice and 60 for the return', () => {
    const r = deadlines('2019-05-24', Cgi_201.Evenement.CessationDEntreprise(date('2019-05-24')))
    expect(r.applicable).toBe(true)
    expect([isoDate(r.pointDeDepart), isoDate(r.dateLimiteAvis), isoDate(r.dateLimiteDeclaration)]).toEqual(['2019-05-24', '2019-07-08', '2019-07-23'])
    expect(isoDate(deadlines('2026-01-31', Cgi_201.Evenement.DecesDeLExploitant(date('2026-01-31'))).dateLimiteAyantsDroit)).toBe('2026-07-31')
  })
})

describe('cessationTaxation (CGI art. 221)', () => {
  it('has no rule before 1 January 2020', () => {
    expect(textInForce(Cgi_221, '2019-12-31')).toBeNull()
  })
  const taxation = (asOf: string, event: Cgi_221.Evenement, gainsTaxCents = 0, payByFifths = false) =>
    Cgi_221.impositionImmediate({ ...on(asOf), evenementIn: event, impotSurLesPlusValuesIn: money(gainsTaxCents), paiementFractionneIn: payByFifths })
  it('taxes a dissolution as a cessation, return within 60 days', () => {
    const r = taxation('2020-01-01', Cgi_221.Evenement.Dissolution(UNIT))
    expect([r.cessation, isoDate(r.dateLimiteDeclaration)]).toEqual([true, '2020-03-01'])
    expect(textInForce(Cgi_221, '2020-01-01')?.version).toBe('Cgi221_2020_01_01')
    expect(textInForce(Cgi_221, '2025-06-19')?.version).toBe('Cgi221_2025_06_19')
  })
  it('lets a transfer within the EU pay by fifths', () => {
    const r = taxation('2026-03-10', Cgi_221.Evenement.TransfertDansLUnion(UNIT), 2 ** 33 + 3, true)
    expect([r.paiementDansLesDeuxMois, isoDate(r.dateLimitePaiement), int(r.nombreDeFractions)]).toEqual([true, '2026-05-10', 4])
    expect(cents(r.premierPaiement) + 3 * cents(r.fractionAnnuelle) + cents(r.derniereFraction)).toBe(2 ** 33 + 3)
  })
  it('measures a change of real activity (art. 221, 5, b)', () => {
    const before = { turnoverCents: eur(1_000_000), headcount: 10, grossFixedAssetsCents: eur(500_000) }
    const change = (afterTurnoverCents: number) =>
      Cgi_221.changementDActiviteReelle({
        ...on('2026-12-31'),
        operationIn: Cgi_221.Operation.AdjonctionDActivite(UNIT),
        chiffreAffairesAvantIn: money(before.turnoverCents),
        effectifAvantIn: decimal(before.headcount),
        actifImmobiliseBrutAvantIn: money(before.grossFixedAssetsCents),
        chiffreAffairesApresIn: money(afterTurnoverCents),
        effectifApresIn: decimal(before.headcount),
        actifImmobiliseBrutApresIn: money(before.grossFixedAssetsCents),
      })
    const r = change(eur(1_600_000))
    expect([r.critereChiffreAffaires, r.changement]).toEqual([true, true])
    expect(change(eur(1_500_000)).changement).toBe(false)
  })
})

describe('deferredGainsStatements (CGI art. 54 septies) and missingStatementFine (CGI art. 1763)', () => {
  it('has no rule before 1 January 2022', () => {
    expect(textInForce(Cgi_54_septies, '2021-12-31')).toBeNull()
    expect(textInForce(Cgi_1763, '2021-12-31')).toBeNull()
  })
  it('asks for the statement and the register', () => {
    const register = (asOf: string, lastAssetLeftOn?: string) =>
      Cgi_54_septies.registre({
        ...on(asOf),
        plusValuesReporteesIn: true,
        biensIn: lastAssetLeftOn ? Cgi_54_septies.BiensPortesAuRegistre.DernierBienSorti(date(lastAssetLeftOn)) : Cgi_54_septies.BiensPortesAuRegistre.BiensALActif(UNIT),
      })
    expect(Cgi_54_septies.etatDeSuivi({ ...on('2022-01-01'), placeeSousUnRegimeDuIIn: true }).etatAJoindre).toBe(true)
    const g = register('2022-01-01')
    expect([g.registreATenir, g.finDeConservationConnue]).toEqual([true, false])
    const left = register('2026-12-31', '2026-03-01')
    expect(left.finDeConservationConnue).toBe(true)
    expect(isoDate(left.finDeConservation)).toBe('2029-12-31')
  })

  const D = Cgi_1763.Document
  const fine = (asOf: string, document: Cgi_1763.Document, omittedCents: number, o: { reallyDeductible?: boolean; firstOffence?: boolean; repairedOn?: string } = {}) => {
    const r = Cgi_1763.amendeDocument({
      ...on(asOf),
      documentIn: document,
      sommesOmisesIn: money(omittedCents),
      sommesReellementDeductiblesIn: o.reallyDeductible ?? false,
      premiereInfractionIn: o.firstOffence ?? false,
      reparationIn: o.repairedOn ? Cgi_1763.Reparation.RepareeLe(date(o.repairedOn)) : Cgi_1763.Reparation.NonReparee(UNIT),
    })
    return { covered: r.documentVise, ratePercent: percentOf(r.taux), repairedInTime: r.repareeATemps, fineCents: cents(r.amende) }
  }
  it('fines 5 % of the sums omitted', () => {
    expect(fine('2026-05-20', D.EtatDeSuivi(UNIT), eur(100_000))).toMatchObject({ covered: true, ratePercent: 5, fineCents: eur(5_000) })
    expect(fine('2026-05-20', D.TableauDesProvisions(UNIT), eur(100_000), { reallyDeductible: true }).ratePercent).toBe(1)
    expect(fine('2026-05-20', D.Registre54Septies(UNIT), eur(100_000), { firstOffence: true, repairedOn: '2027-12-31' })).toMatchObject({ repairedInTime: true, fineCents: 0 })
    expect(fine('2026-05-20', D.Registre54Septies(UNIT), 2 ** 40).fineCents).toBe(Math.round(2 ** 40 / 20))
  })
  it('covers the documents of k and l only from 21 February 2026', () => {
    expect(fine('2026-02-20', D.Etats210EBis(UNIT), eur(1_000)).covered).toBe(false)
    expect(fine('2026-02-21', D.Etats210EBis(UNIT), eur(1_000)).covered).toBe(true)
  })
})
