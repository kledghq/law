import { describe, expect, it } from 'vitest'
import * as A3310 from '../../src/modules/A3310_taxes.js'
import * as Acompte2571 from '../../src/modules/Acompte2571_releve.js'
import * as Avis3514 from '../../src/modules/Avis3514_2015_avis.js'
import * as Ca12IV from '../../src/modules/Ca12_cadre_iv.js'
import * as Ca12VI from '../../src/modules/Ca12_cadre_vi.js'
import * as Ca3A from '../../src/modules/Ca3_cadre_a.js'
import * as Cfe1447c from '../../src/modules/Cfe1447c_declaration.js'
import * as Cfe1447m from '../../src/modules/Cfe1447m_declaration.js'
import * as Cvae1329ac from '../../src/modules/Cvae1329ac_releve.js'
import * as Cvae1329def from '../../src/modules/Cvae1329def_declaration.js'
import * as Cvae1330 from '../../src/modules/Cvae1330_declaration.js'
import * as Demande3519 from '../../src/modules/Demande3519_2017_demande.js'
import * as Rad2039 from '../../src/modules/Rad2039_2027_declaration.js'
import * as Solde2572 from '../../src/modules/Solde2572_releve.js'
import * as Ts2502 from '../../src/modules/Ts2502_declaration.js'
import { CatalaError, cents, date, decimal, integer, money, optional, type Decimal } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const E = 100 // one euro in cents
const m = (y: number) => ({ millesimeIn: integer(y) })
/** Whole euros, as the forms take them. */
const eur = (x: bigint) => cents(x) / 100
/** A rate in percent held to the hundredth, as the CVAE forms print it (box B: 0,28). */
const hundredths = (d: Decimal) => Number((d.num * 100n) / d.den) / 100
const list = (cs: number[] = []) => cs.map((c) => money(c))

describe('cadre A of the CA3 and annex 3310-A', () => {
  it('hold the 2025 and 2026 forms only', () => {
    expect(Ca3A.millesimesDisponibles({}).millesimes).toEqual([2025n, 2026n])
    expect(A3310.millesimesDisponibles({}).millesimes).toEqual([2025n, 2026n])
    expect(() => Ca3A.operationsRealisees({ ...m(2024), operationsTaxeesIn: [], ligneB5In: money(0), operationsNonTaxeesIn: [], ligneF8In: money(0) })).toThrow(CatalaError)
    expect(() => A3310.taxesAssimilees({ ...m(2027), taxesIn: [] })).toThrow(CatalaError)
  })

  it('rounds each base of cadre A and flags a negative adjustment', () => {
    const cadreA = (i: { taxed?: number[]; b5?: number; untaxed?: number[]; f8?: number }) => {
      const r = Ca3A.operationsRealisees({ ...m(2026), operationsTaxeesIn: list(i.taxed), ligneB5In: money(i.b5 ?? 0), operationsNonTaxeesIn: list(i.untaxed), ligneF8In: money(i.f8 ?? 0) })
      return { taxed: r.operationsTaxeesArrondies.map(eur), lineB5: eur(r.ligneB5Arrondie), untaxed: r.operationsNonTaxeesArrondies.map(eur), lineF8: eur(r.ligneF8Arrondie), negativeAdjustment: r.regularisationNegative }
    }
    expect(cadreA({ taxed: [1_000_049, 250_050, 2 * TWO_POW_31 + 50], b5: 12_050, untaxed: [99_949] }))
      .toEqual({ taxed: [10_000, 2_501, 42_949_673], lineB5: 121, untaxed: [999], lineF8: 0, negativeAdjustment: false })
    expect(cadreA({ f8: -1_000 }).negativeAdjustment).toBe(true)
  })

  it('gives the 5 % fine on undeclared reverse-charged VAT (CGI art. 1788 A, 4)', () => {
    const fine = (undeclared: number, selfSupply = false, untaxedCosts = 0, base = 0) => cents(Ca3A.amendeTaxeAutoliquideeNonDeclaree({
      ...m(2026), droitsADeductionNonDeclaresIn: money(undeclared), livraisonASoiMemeIn: selfSupply, coutsNonGrevesIn: money(untaxedCosts), baseDImpositionIn: money(base),
    }).amende)
    expect(fine(40_000_000 * E)).toBe(2_000_000 * E)
    expect(fine(20_000 * E, true, 25_000 * E, 100_000 * E)).toBe(250 * E)
  })

  it('totals the annex and computes lines 47 and 90A', () => {
    const total = (i: { taxes?: number[]; base47?: number; base90aA?: number; base90aB?: number }) => {
      const r = A3310.totalDeLAnnexe({ ...m(2026), baseLigne47In: money(i.base47 ?? 0), baseLigne51In: money(0), baseLigne90aAIn: money(i.base90aA ?? 0), baseLigne90aBIn: money(i.base90aB ?? 0), autresTaxesIn: list(i.taxes) })
      return { totalLines47To133: eur(r.totalLignes47A133), line47: eur(r.ligne47), line90A: eur(r.ligne90a), line51: optional(r.ligne51) }
    }
    // The total holds lines 47 and 90A computed from their bases and the other lines of the annex.
    expect(total({ taxes: [12_050, 3_049, 25_000_000 * E], base47: 3_000_000_050 * E, base90aA: 100_000 * E, base90aB: 50_500 * E }))
      .toEqual({ totalLines47To133: 55_001_103, line47: 30_000_001, line90A: 951, line51: null })
    // Without a base, the total is that of the other lines.
    expect(total({ taxes: [12_050, 3_049, 25_000_000 * E] }).totalLines47To133).toBe(25_000_151)
  })

  it('gives the line and code of the tax on printed advertising on the 3310-A and the CA12', () => {
    const a = A3310.ligneDeTaxeSurLaPubliciteImprimee(m(2026))
    expect([a.ligne.tag, Number(a.code)]).toEqual(['Ligne47', 4213])
    const c = Ca12IV.ligneDeTaxeSurLaPubliciteImprimee(m(2025))
    expect([c.ligne.tag, Number(c.code)]).toEqual(['Ligne47', 4213])
    expect(Number(Ca12IV.ligneDeTaxeSurLaPubliciteImprimee(m(2026)).code)).toBe(4213)
    expect(() => Ca12IV.ligneDeTaxeSurLaPubliciteImprimee(m(2027))).toThrow(CatalaError)
  })
})

interface Ca12Input {
  millesime?: number
  taxDueCents?: number[]
  line11Cents?: number
  provisionalRefundsCents?: number
  vatToRepayCents?: number
  amountsToAddCents?: number
  invoiceDeductionsCents?: number
  flatDeductionsCents?: number
  fixedAssetsVatCents?: number
  instalmentsPaidCents?: number
  refundRequestedCents?: number
  transferDeathOrGroupEntry?: boolean
  creditOnNextInstalmentsCents?: number
  exciseCreditCents?: number
  exciseDueCents?: number
  assimilatedTaxesCents?: number
}

/** The CA12 / CA12E (3517-S-SD) chained cadre by cadre (CadresDeLaDeclaration), every line in whole euros. */
const ca12 = (i: Ca12Input) => {
  const d = Ca12VI.cadresDeLaDeclaration({
    ...m(i.millesime ?? 2026), taxesLignes5aA13In: list(i.taxDueCents), remboursementsProvisionnelsIn: money(i.provisionalRefundsCents ?? 0),
    tvaAReverserIn: money(i.vatToRepayCents ?? 0), sommesAAjouterIn: money(i.amountsToAddCents ?? 0), deductionsSurFacturesIn: money(i.invoiceDeductionsCents ?? 0),
    deductionsForfaitairesIn: money(i.flatDeductionsCents ?? 0), tvaSurImmobilisationsIn: money(i.fixedAssetsVatCents ?? 0), creditAnterieurIn: money(0),
    complementsDeDeductionsIn: money(0), sommesAImputerIn: money(0), acomptesPayesIn: money(i.instalmentsPaidCents ?? 0), acomptesRestantAPayerIn: money(0),
    remboursementDemandeIn: money(i.refundRequestedCents ?? 0), cessionDecesOuEntreeDansUnGroupeIn: i.transferDeathOrGroupEntry ?? false,
    ligne11In: money(i.line11Cents ?? 0), ligne12In: money(0), creditAImputerSurAcomptesIn: money(i.creditOnNextInstalmentsCents ?? 0),
    creditAcciseConstateIn: money(i.exciseCreditCents ?? 0), acciseDueIn: money(i.exciseDueCents ?? 0), taxesAssimileesIn: money(i.assimilatedTaxesCents ?? 0),
  })
  const { cadreI: c1, cadreIi: c2, cadreIii: c3, cadreVi: c6, cadreVii: c7 } = d
  return {
    line16: eur(c1.ligne16), line19: eur(c1.ligne19), line22: eur(c2.ligne22), line26: eur(c2.ligne26),
    line28: eur(c3.ligne28), line29: eur(c3.ligne29), line30: eur(c3.ligne30), line33: eur(c3.ligne33), line34: eur(c3.ligne34), line35: eur(c3.ligne35),
    line49: eur(c6.ligne49), line50: eur(c6.ligne50), line51: eur(c6.ligne51), line52: eur(c6.ligne52),
    lineX4: eur(c6.ligneX4), lineZ4: eur(c6.ligneZ4), lineX5: eur(c6.ligneX5), lineY5: eur(c6.ligneY5),
    line54: eur(c6.ligne54), line55: eur(c6.ligne55), lineZ5: eur(c6.ligneZ5), line56: eur(c6.ligne56), line57: eur(c6.ligne57),
    julyInstalment: eur(c6.acompteDeJuillet), decemberInstalment: eur(c6.acompteDeDecembre),
    boxA: eur(c7.caseA), boxB: eur(c7.caseB), boxC: eur(c7.caseC), boxD: eur(c7.caseD), boxE: eur(c7.caseE), nonRefundableCredit: eur(c7.creditNonRemboursable),
  }
}

describe('the CA12 (3517-S-SD), cadres I to VII', () => {
  it('chains the cadres of a return with tax to pay', () => {
    const r = ca12({
      taxDueCents: [2_000_040, 100_050, 3_000_000_050],
      line11Cents: 100_050,
      provisionalRefundsCents: 500 * E,
      vatToRepayCents: 9_950,
      amountsToAddCents: 49,
      invoiceDeductionsCents: 600_049,
      flatDeductionsCents: 1_050,
      fixedAssetsVatCents: 30_000,
      instalmentsPaidCents: 950_050,
      exciseCreditCents: 450 * E,
      exciseDueCents: 80 * E,
      assimilatedTaxesCents: 12_050,
    })
    expect(r).toMatchObject({ line16: 30_021_002, line19: 30_021_602, line22: 6_011, line26: 6_311, line28: 30_015_291, line29: 0, line30: 9_501, line33: 30_005_790, line34: 0 })
    expect(r).toMatchObject({ lineX4: 450, lineZ4: 80, lineX5: 450, lineY5: 0, line54: 30_005_340, line55: 121, lineZ5: 80, line56: 30_005_541 })
    // 30 021 002 - (1 001 + 0 + 6 011) = 30 013 990; 55 % and 40 %.
    expect(r).toMatchObject({ line57: 30_013_990, julyInstalment: 16_507_695, decemberInstalment: 12_005_596 })
  })

  it('splits a credit between refund, next instalments and carry-over', () => {
    const r = ca12({ taxDueCents: [4_000 * E], invoiceDeductionsCents: 6_000 * E, instalmentsPaidCents: 1_500 * E, refundRequestedCents: 2_000 * E, creditOnNextInstalmentsCents: 1_000 * E })
    expect(r).toMatchObject({ line29: 2_000, line34: 1_500, line35: 3_500, boxA: 2_000, boxB: 1_500, boxC: 3_500, boxD: 2_000, boxE: 1_500 })
    expect(r).toMatchObject({ line49: 3_500, line50: 2_000, line52: 1_000, line51: 500, line56: 0, line57: 0 })
  })

  it('refunds a credit under 150 euros only on a transfer, a death or an entry into a group', () => {
    const base = { taxDueCents: [1_000 * E], invoiceDeductionsCents: 1_149 * E, refundRequestedCents: 149 * E }
    expect(ca12(base)).toMatchObject({ line29: 149, boxA: 0, boxD: 0, nonRefundableCredit: 149, line50: 0, line51: 149 })
    expect(ca12({ ...base, transferDeathOrGroupEntry: true })).toMatchObject({ boxA: 149, boxD: 149, line50: 149, line51: 0 })
  })
})

describe('the 3514-SD and the 3519-SD', () => {
  it('holds the 2015 notice and the 2017 request', () => {
    expect(Avis3514.formulaire.millesime).toBe(2015)
    expect(Demande3519.formulaire.millesime).toBe(2017)
  })

  const avis = (i: { previous: number; instalment: number; credit?: number; collected?: number; deductible?: number; refund?: number }) => {
    const r = Avis3514.avisDAcompte({
      tvaDeLExercicePrecedentIn: money(i.previous), acompteAttenduOuModuleIn: money(i.instalment), creditADeduireIn: money(i.credit ?? 0),
      tvaCollecteeDuSemestreIn: money(i.collected ?? 0), tvaDeductibleDuSemestreIn: money(i.deductible ?? 0), remboursementDemandeIn: money(i.refund ?? 0),
    })
    return {
      exempt: r.dispenseDePaiement, line03: eur(r.ligne03), creditCarriedForward: eur(r.reliquatDeCredit), line07: eur(r.ligne07),
      refundAdmissible: r.remboursementRecevable, latePenalty: eur(Avis3514.majorationDeRetard({ acompteIn: r.ligne03 }).majoration),
    }
  }

  it('exempts under 1 000 euros and carries a credit above the instalment', () => {
    expect(avis({ previous: 999 * E, instalment: 549 * E })).toMatchObject({ exempt: true, line03: 0 })
    expect(avis({ previous: 1_000 * E, instalment: 550 * E, credit: 800 * E })).toMatchObject({ exempt: false, line03: 0, creditCarriedForward: 250 })
    expect(avis({ previous: 54_570_900 * E, instalment: 30_013_995 * E, credit: 1_399_540 })).toMatchObject({ line03: 30_000_000, latePenalty: 1_500_000 })
  })

  it('admits a refund on investments above 760 euros only', () => {
    const base = { previous: 20_000 * E, instalment: 11_000 * E, collected: 9_000 * E }
    expect(avis({ ...base, deductible: 10_500 * E, refund: 1_500 * E })).toMatchObject({ line07: 1_500, refundAdmissible: true, line03: 0 })
    expect(avis({ ...base, deductible: 9_760 * E, refund: 760 * E })).toMatchObject({ refundAdmissible: false, line03: 11_000 })
  })

  it('applies the thresholds of the 3519', () => {
    const { Depot } = Demande3519
    const q = (depot: Demande3519.Depot, refundCents: number, creditCents: number) => {
      const r = Demande3519.demandeDeRemboursement({ depotIn: depot, remboursementDemandeIn: money(refundCents), creditIn: money(creditCents) })
      return { boxR: eur(r.caseR), threshold: eur(r.seuil), admissible: r.recevable, notarisedMandateRequired: r.acteAuthentiqueExige }
    }
    expect(q(Depot.EnCoursDAnnee(null), 759 * E, 2_000 * E)).toMatchObject({ threshold: 760, admissible: false })
    expect(q(Depot.EnCoursDAnnee(null), 75_950, 2_000 * E)).toMatchObject({ boxR: 760, admissible: true, notarisedMandateRequired: false })
    expect(q(Depot.FinDAnnee(null), 150 * E, 150 * E)).toMatchObject({ threshold: 150, admissible: true })
    expect(q(Depot.RegimeSimplifie(null), 500 * E, 900 * E).admissible).toBe(false)
    expect(q(Depot.EnCoursDAnnee(null), 3_000 * E, 2_000 * E).admissible).toBe(false)
    expect(q(Depot.EnCoursDAnnee(null), 25_000_000 * E, 30_000_000 * E)).toMatchObject({ admissible: true, notarisedMandateRequired: true })
  })
})

describe('the 2572-SD and the 2571-SD', () => {
  type In2572 = Partial<Omit<Solde2572.ReleveDeSoldeIn, 'millesimeIn'>>
  const solde = (i: In2572, y = 2026) => {
    const r = Solde2572.releveDeSolde({
      baseTauxNormalIn: money(0), baseTauxReduitIn: money(0), impotPlusValuesIn: money(0), impotTauxParticulierIn: money(0),
      creancesNonReportablesIn: [], creancesReportablesIn: [], creancesRestituablesIn: [], versementsIsIn: money(0),
      baseContributionSocialeIn: money(0), creditsEtrangersContributionSocialeIn: money(0), versementsContributionSocialeIn: money(0),
      recettesRevenusLocatifsIn: money(0), versementsRevenusLocatifsIn: money(0), assietteCesIn: money(0), tauxCesIn: decimal(0),
      creditsEtrangersCesIn: money(0), versementAnticipeCesIn: money(0), assietteCtmIn: money(0), versementAnticipeCtmIn: money(0),
      excedentAImputerSurPremierAcompteIn: money(0), imputationSurEcheanceFutureIn: money(0), ...i, ...m(y),
    })
    const o = (x: Parameters<typeof optional<bigint>>[0]) => { const v = optional(x); return v === null ? undefined : eur(v) }
    return {
      lineIA01: eur(r.iA01), lineIA02: eur(r.iA02), lineIA05: eur(r.iA05), lineIIA06: eur(r.iiA06), lineIIB22: eur(r.iiB22), lineIIB23: eur(r.iiB23),
      lineIIC25: eur(r.iiC25), lineIIIA01: eur(r.iiiA01), lineIIIA03: eur(r.iiiA03), lineIVA02: eur(r.ivA02),
      lineVA04: o(r.vA04), lineVIA04: o(r.viA04), boxA0: o(r.caseA0), boxA2: o(r.caseA2),
      box01: eur(r.case01), box04: eur(r.case04), box05: eur(r.case05), box06: eur(r.case06), box08: eur(r.case08),
      box10: eur(r.case10), box11: eur(r.case11), box12: eur(r.case12), box13: eur(r.case13), box14: eur(r.case14),
    }
  }

  it('computes the balance of a small company', () => {
    expect(solde({ baseTauxNormalIn: money(15_750_040), baseTauxReduitIn: money(42_500 * E), creancesReportablesIn: [money(2_000 * E)], versementsIsIn: money(30_000 * E) }))
      .toMatchObject({ lineIA01: 39_375, lineIA02: 6_375, lineIA05: 45_750, lineIIB23: 43_750, lineIIC25: 43_750, box01: 13_750, box06: 0, box11: 13_750, box12: 0 })
    expect(Solde2572.millesimesDisponibles({}).millesimes).toEqual([2025n, 2026n])
  })

  it('sets credits off within the tax and turns instalments into a surplus', () => {
    const r = solde({
      baseTauxNormalIn: money(100_000 * E),
      creancesNonReportablesIn: [money(5_000 * E)],
      creancesReportablesIn: [money(15_000 * E), money(100_050)],
      creancesRestituablesIn: [money(9_000 * E)],
      versementsIsIn: money(12_000 * E),
      recettesRevenusLocatifsIn: money(40_000 * E),
      excedentAImputerSurPremierAcompteIn: money(4_000 * E),
      imputationSurEcheanceFutureIn: money(1_000 * E),
    })
    expect(r).toMatchObject({ lineIIA06: 20_000, lineIIB22: 16_001, lineIIB23: 3_999, lineIIC25: 0, box06: 12_000, lineIVA02: 1_000, box04: 1_000 })
    expect(r).toMatchObject({ box05: 1_000, box10: 12_000, box11: 0, box12: 11_000, box13: 4_000, box14: 6_000 })
  })

  it('computes the contributions of a large company, above 2^31 cents', () => {
    const r = solde({
      baseTauxNormalIn: money(400_000_000 * E),
      versementsIsIn: money(98_000_000 * E),
      baseContributionSocialeIn: money(99_237_000 * E),
      creditsEtrangersContributionSocialeIn: money(4_821 * E),
      versementsContributionSocialeIn: money(3_300_000 * E),
      assietteCesIn: money(100_000_000 * E),
      tauxCesIn: decimal(0.206), // 20,6 %
      versementAnticipeCesIn: money(20_188_000 * E),
      assietteCtmIn: money(10_000_000 * E),
      versementAnticipeCtmIn: money(1_176_000 * E),
    })
    expect(r).toMatchObject({ lineIA05: 100_000_000, box01: 2_000_000, lineIIIA01: 3_274_821, lineIIIA03: 3_270_000, box08: 30_000 })
    expect(r).toMatchObject({ lineVA04: 20_600_000, boxA0: 412_000, lineVIA04: 1_200_000, boxA2: 24_000, box05: 2_436_000, box10: 30_000, box11: 2_406_000 })
  })

  it('refuses a CES rate outside 0 to 41,2 %', () => {
    expect(() => solde({ assietteCesIn: money(100_000_000 * E), tauxCesIn: decimal(1.2) })).toThrow(CatalaError)
    expect(() => solde({ assietteCesIn: money(100_000_000 * E), tauxCesIn: decimal(-0.01) })).toThrow(CatalaError)
    expect(() => solde({ assietteCesIn: money(100_000_000 * E), tauxCesIn: decimal(0.412) })).not.toThrow()
  })

  type In2571 = Partial<Omit<Acompte2571.ReleveDAcompteIn, 'millesimeIn'>>
  const acompte = (i: In2571) => {
    const r = Acompte2571.releveDAcompte({
      beneficeTauxNormalIn: money(0), beneficeTauxReduitIn: money(0), resultatBrevetsIn: money(0), regularisationPremierAcompteIn: money(0),
      imputationsIn: [], recettesRevenusLocatifsIn: money(0), impotDeReferenceContributionSocialeIn: money(0), regularisationContributionSocialeIn: money(0),
      contributionExceptionnelleEstimeeIn: money(0), assietteTransportMaritimeIn: money(0), plusValueSiicIn: money(0), ...i, ...m(2026),
    })
    return {
      lineA01: eur(r.a01), lineA02: eur(r.a02), lineA03: eur(r.a03), lineA04: eur(r.a04), lineA06: eur(r.a06), lineA17: eur(r.a17), lineA18: eur(r.a18),
      lineB01: eur(r.b01), rentalContributionPayable: eur(r.b02), lineB03: eur(r.b03), lineB05: eur(r.b05), lineB08: eur(r.b08),
      lineB10: eur(r.b10), lineB11: eur(r.b11), lineC01: eur(r.c01), lineC03: eur(r.c03),
    }
  }

  it('computes an instalment line by line', () => {
    expect(acompte({ beneficeTauxNormalIn: money(157_506 * E), beneficeTauxReduitIn: money(42_500 * E), imputationsIn: [money(500 * E)], recettesRevenusLocatifsIn: money(4_000 * E) }))
      .toMatchObject({ lineA01: 9_844, lineA02: 1_594, lineA04: 11_438, lineA17: 500, lineA18: 10_938, lineB01: 100, rentalContributionPayable: 0, lineC03: 10_938 })
    const big = acompte({
      beneficeTauxNormalIn: money(400_000_000 * E), impotDeReferenceContributionSocialeIn: money(99_237_000 * E), regularisationContributionSocialeIn: money(100 * E),
      contributionExceptionnelleEstimeeIn: money(20_600_000 * E), assietteTransportMaritimeIn: money(10_000_000 * E),
    })
    expect(big).toMatchObject({ lineA01: 25_000_000, lineB03: 818_705, lineB05: 818_805, lineB08: 20_188_000, lineB10: 1_200_000, lineB11: 1_176_000, lineC01: 47_182_805 })
  })

  it('takes an overpaid first instalment off the second', () => {
    expect(acompte({
      beneficeTauxNormalIn: money(100_000 * E), resultatBrevetsIn: money(40_000 * E), regularisationPremierAcompteIn: money(-3_000 * E),
      imputationsIn: [money(4_000 * E), money(1_000 * E)], recettesRevenusLocatifsIn: money(4_040 * E), plusValueSiicIn: money(25_050),
    })).toMatchObject({ lineA03: 1_000, lineA06: 4_250, lineA18: 0, rentalContributionPayable: 101, lineC01: 101, lineC03: 352 })
  })
})

describe('the CVAE forms', () => {
  it('brings the reference turnover to a full year', () => {
    const ref = (turnover: number, months = 12) => {
      const r = Cvae1330.chiffreDAffairesDeReference({ ...m(2026), chiffreDAffairesIn: money(turnover), dureeEnMoisIn: integer(months) })
      return { boxA3: eur(r.caseA3), declarationRequired: r.declarationObligatoire }
    }
    expect(ref(15_250_040)).toEqual({ boxA3: 152_500, declarationRequired: false })
    expect(ref(114_376 * E, 9)).toEqual({ boxA3: 152_501, declarationRequired: true })
  })

  interface AcIn { y: number; turnover: number; actual?: number; group?: number; addedValue: number; exemptions?: number; increase?: number; exemptFromAdditionalTax?: boolean; september?: boolean }
  const ac = (i: AcIn) => {
    const r = Cvae1329ac.releveDAcompte({
      ...m(i.y), acompteDeSeptembreIn: i.september ?? false, chiffreDAffairesA1In: money(i.turnover), periodeDifferenteDeDouzeMoisIn: i.actual !== undefined,
      chiffreDAffairesReelA2In: money(i.actual ?? 0), membreDUnGroupeIn: i.group !== undefined, chiffreDAffairesGroupeA3In: money(i.group ?? 0),
      valeurAjouteeIn: money(i.addedValue), caseD0In: false, exonerationsIn: money(i.exemptions ?? 0), reductionSupplementaireIn: money(0),
      augmentationIn: money(i.increase ?? 0), diminutionIn: money(0), caseM0In: i.exemptFromAdditionalTax ?? false,
    })
    return {
      boxB: hundredths(r.cadreB), boxD: eur(r.cadreD), boxE: eur(r.cadreE), boxF: eur(r.cadreF), boxI: eur(r.cadreI), boxL: eur(r.cadreL),
      boxM: eur(r.cadreM), boxO: eur(optional(r.cadreO) ?? 0n), boxP: eur(r.cadreP), exempt: r.dispenseDePaiement, line19: eur(r.ligne19),
    }
  }

  it('computes the 2026 instalment', () => {
    expect(ac({ y: 2026, turnover: 20_000_000_000 * E, addedValue: 16_000_000_000 * E }))
      .toMatchObject({ boxB: 0.28, boxD: 17_000_000_000, boxE: 44_800_000, boxF: 22_400_000, boxM: 2_067_520, boxP: 24_467_520, exempt: false, line19: 24_467_520 })
    expect(ac({ y: 2026, turnover: 1_900_000 * E, addedValue: 1_700_000 * E }))
      .toMatchObject({ boxB: 0.05, boxE: 760, boxF: 286, boxM: 26, boxP: 312, exempt: true, line19: 0 })
    const group = ac({ y: 2026, turnover: 1_000_000 * E, actual: 750_000 * E, group: 8_000_000 * E, addedValue: 500_000 * E, exemptions: 31 * E, increase: 1_000 * E, exemptFromAdditionalTax: true })
    expect(group).toMatchObject({ boxB: 0.21, boxD: 600_000, boxE: 1_050, boxF: 431, boxI: 400, boxL: 1_400, boxM: 0, line19: 1_400 })
    expect(group.boxO).toBe(0)
    expect(() => ac({ y: 2023, turnover: 0, addedValue: 0 })).toThrow(CatalaError)
  })

  it('computes the 2024 instalment as the relevé of 2024 lays it out (rates, dégrèvement and taxe additionnelle of 2026)', () => {
    expect(ac({ y: 2024, turnover: 20_000_000_000 * E, addedValue: 16_000_000_000 * E }))
      .toMatchObject({ boxB: 0.28, boxD: 17_000_000_000, boxE: 44_800_000, boxF: 22_400_000, boxM: 2_067_520, boxO: 0, boxP: 24_467_520, exempt: false, line19: 24_467_520 })
    expect(ac({ y: 2024, turnover: 60_000_000 * E, addedValue: 10_000_000 * E, exemptions: 520 * E }))
      .toMatchObject({ boxE: 28_000, boxF: 14_000, boxI: 13_480, boxL: 13_480, boxM: 1_244, boxP: 14_724 })
    expect(ac({ y: 2024, turnover: 2_700_000 * E, addedValue: 1_717_000 * E })).toMatchObject({ boxF: 687, boxM: 63, boxP: 750, exempt: true, line19: 0 })
  })

  it('computes the 2025 instalments, with the complementary contribution in September', () => {
    const base = { y: 2025, turnover: 20_000_000_000 * E, addedValue: 16_000_000_000 * E }
    expect(ac({ ...base, september: true }))
      .toMatchObject({ boxB: 0.19, boxD: 17_000_000_000, boxE: 30_400_000, boxF: 15_200_000, boxL: 15_200_000, boxM: 2_103_680, boxO: 14_409_600, boxP: 31_713_280, line19: 31_713_280 })
    // June: no complementary contribution.
    expect(ac({ ...base, september: false })).toMatchObject({ boxO: 0, boxP: 17_303_680 })
    // 125 euros relief: F = (608 - 125) x 50 % = 241,50, rounded to 242; O = 229; P = 504 <= 750 euros, no payment.
    expect(ac({ y: 2025, september: true, turnover: 1_900_000 * E, addedValue: 1_700_000 * E }))
      .toMatchObject({ boxB: 0.04, boxE: 608, boxF: 242, boxM: 33, boxO: 229, boxP: 504, exempt: true, line19: 0 })
    // 750 euros dispense at the edge.
    const edge = { y: 2025, turnover: 5_000_000 * E, exemptFromAdditionalTax: true }
    expect(ac({ ...edge, addedValue: 1_500_000 * E })).toMatchObject({ boxP: 750, exempt: true, line19: 0 })
    expect(ac({ ...edge, addedValue: 1_502_000 * E })).toMatchObject({ boxP: 751, exempt: false, line19: 751 })
  })

  it('liquidates the 2025 CVAE', () => {
    const def = (i: { turnover: number; addedValue: number; cvae?: number; additional?: number; complementary?: number }, y = 2025) => {
      const r = Cvae1329def.liquidation({
        ...m(y), chiffreDAffairesA1In: money(i.turnover), periodeDifferenteDeDouzeMoisIn: false, chiffreDAffairesReelA2In: money(0), membreDUnGroupeIn: false,
        chiffreDAffairesGroupeA3In: money(0), valeurAjouteeIn: money(i.addedValue), caseD0In: false, exonerationsIn: money(0), reductionSupplementaireIn: money(0),
        acomptesCvaeIn: money(i.cvae ?? 0), acomptesTaxeAdditionnelleIn: money(i.additional ?? 0), acompteContributionComplementaireIn: money(i.complementary ?? 0), caseJ0In: false,
      })
      return {
        boxB: hundredths(r.cadreB), boxE: eur(r.cadreE), boxF: eur(r.cadreF), boxI1: eur(r.cadreI1), boxI3: eur(r.cadreI3), boxJ1: eur(r.cadreJ1), boxJ3: eur(r.cadreJ3),
        boxL1: eur(r.cadreL1), boxL4: eur(r.cadreL4), boxM: eur(r.cadreM), boxN: eur(r.cadreN), boxO: eur(r.cadreO), line27: eur(r.ligne27), line28: eur(r.ligne28),
      }
    }
    const big = def({ turnover: 20_000_000_000 * E, addedValue: 16_000_000_000 * E, cvae: 30_000_000 * E, additional: 4_000_000 * E, complementary: 15_000_000 * E })
    expect(big).toMatchObject({ boxB: 0.19, boxE: 30_400_000, boxI1: 30_400_000, boxI3: 400_000, boxJ1: 4_207_360, boxJ3: 207_360, boxL1: 14_409_600, boxL4: 590_400 })
    expect(big).toMatchObject({ boxM: 49_000_000, boxN: 607_360, boxO: 590_400, line27: 16_960, line28: 0 })
    // 63 euros is not due, 64 euros is.
    expect(def({ turnover: 1_500_000 * E, addedValue: 626_000 * E, cvae: 40 * E })).toMatchObject({ boxF: 63, boxI1: 0, line27: 0, line28: 40 })
    expect(def({ turnover: 1_500_000 * E, addedValue: 630_000 * E })).toMatchObject({ boxI1: 64, boxJ1: 9, boxL1: 30, line27: 103 })
    expect(() => def({ turnover: 0, addedValue: 0 }, 2026)).toThrow(CatalaError)
  })
})

describe('the 2039-SD (carry-back of a deficit, CGI art. 220 quinquies)', () => {
  interface Col { profit?: number; distributions?: number; investmentIncomeCredits?: number; otherCredits?: number; resCredit?: number }
  const f2039 = (i: { closingDate?: string; normal: Col; reduced?: Col; deficit: number; option?: number; optionExcluded?: boolean; resCreditYearN?: number }) => {
    const n = i.normal
    const red = i.reduced ?? {}
    const r = Rad2039.declaration({
      dateClotureIn: date(i.closingDate ?? '2026-12-31'),
      beneficeNormalIn: money(n.profit ?? 0), distributionsNormalIn: money(n.distributions ?? 0), creditsRevenusMobiliersNormalIn: money(n.investmentIncomeCredits ?? 0),
      autresCreditsNormalIn: money(n.otherCredits ?? 0), creditResNormalIn: money(n.resCredit ?? 0),
      beneficeReduitIn: money(red.profit ?? 0), distributionsReduitIn: money(red.distributions ?? 0), creditsRevenusMobiliersReduitIn: money(red.investmentIncomeCredits ?? 0),
      autresCreditsReduitIn: money(red.otherCredits ?? 0), creditResReduitIn: money(red.resCredit ?? 0),
      deficitIn: money(i.deficit), montantOptionIn: money(i.option ?? i.deficit), optionExclueIn: i.optionExcluded ?? false, creditResExerciceNIn: money(i.resCreditYearN ?? 0),
    })
    const col = (c: Rad2039.Colonne, l13: bigint, l14: bigint) => ({
      line6: eur(c.ligne6), line7: eur(c.ligne7), line9: eur(c.ligne9), line10: eur(c.ligne10), line11: eur(c.ligne11), line12: eur(c.ligne12), line13: eur(l13), line14: eur(l14),
    })
    return {
      normal: col(r.normal, r.ligne13Normal, r.ligne14Normal), reduced: col(r.reduit, r.ligne13Reduit, r.ligne14Reduit),
      line15: eur(r.ligne15), line17: eur(r.ligne17), line18: eur(r.ligne18), line19: eur(r.ligne19), line20: eur(r.ligne20),
    }
  }

  it('holds the 2027 millésime only', () => {
    expect(Rad2039.formulaire.millesime).toBe(2027)
    const r = f2039({ normal: { profit: 600_000 * E, distributions: 100_000 * E }, reduced: { profit: 42_500 * E }, deficit: 300_000 * E })
    expect(r.normal).toMatchObject({ line11: 100_000, line12: 500_000, line13: 300_000, line14: 75_000 })
    expect(r).toMatchObject({ line15: 300_000, line17: 300_000, line18: 0, line19: 75_000 })
  })

  it('sets the deficit against the 25 % profit first, then the 15 % profit', () => {
    const r = f2039({ normal: { profit: 900_000 * E }, reduced: { profit: 42_500 * E }, deficit: 2_500_000 * E })
    expect(r.normal).toMatchObject({ line13: 900_000, line14: 225_000 })
    expect(r.reduced).toMatchObject({ line12: 42_500, line13: 42_500, line14: 6_375 })
    expect(r).toMatchObject({ line15: 942_500, line18: 1_557_500, line19: 231_375 })
  })

  it('excludes the profit taxed with credits (lines 6 to 11)', () => {
    const r = f2039({
      normal: { profit: 400_000 * E, distributions: 100_000 * E, investmentIncomeCredits: 2_500 * E, otherCredits: 2_500 * E, resCredit: 1_000 * E },
      deficit: 500_000 * E,
      resCreditYearN: 4_000 * E,
    })
    expect(r.normal).toMatchObject({ line6: 20_000, line7: 15_000, line9: 4_000, line10: 2_850, line11: 117_850, line12: 282_150, line14: 70_538 })
    expect(r).toMatchObject({ line15: 282_150, line18: 217_850, line19: 70_538, line20: 4_000 })
  })

  it('caps at 1 000 000 euros, above 2^31 cents, and follows the option and its exclusion', () => {
    const big = { normal: { profit: 30_000_000 * E }, deficit: 50_000_000 * E }
    expect(50_000_000 * E).toBeGreaterThan(TWO_POW_31)
    expect(f2039(big)).toMatchObject({ line15: 1_000_000, line18: 49_000_000, line19: 250_000 })
    expect(f2039({ ...big, option: 400_000 * E })).toMatchObject({ line15: 400_000, line18: 49_600_000, line19: 100_000 })
    expect(f2039({ ...big, optionExcluded: true })).toMatchObject({ line15: 0, line18: 50_000_000, line19: 0 })
    // CGI art. 220 quinquies is held from 2013-06-07: a deficit closed before carries nothing back.
    expect(f2039({ ...big, closingDate: '2013-06-06' })).toMatchObject({ line15: 0, line19: 0 })
    expect(f2039({ ...big, closingDate: '2023-01-01' }).line15).toBe(1_000_000)
  })
})

describe('the 1447-C-SD and the 1447-M-SD', () => {
  it('applies the thresholds of both declarations', () => {
    for (const mod of [Cfe1447c, Cfe1447m]) {
      const cfe = (receiptsCents: number, months = 12, openWeeks?: number, omissions = 0) => {
        const r = mod.recettesDeReference({ ...m(2026), recettesIn: money(receiptsCents), dureeEnMoisIn: integer(months) })
        return {
          receiptsOverTwelveMonths: eur(r.recettesAjusteesADouzeMois), exemptFromMinimumContribution: r.exonereDeCotisationMinimum, bareRentalTaxable: r.locationNueSoumise,
          seasonal: openWeeks === undefined ? null : mod.activiteSaisonniere({ ...m(2026), semainesDOuvertureIn: integer(openWeeks) }).saisonniere,
          omissionsFine: eur(mod.amendeOmissions({ ...m(2026), omissionsOuInexactitudesIn: integer(omissions) }).amende),
        }
      }
      expect(cfe(500_040)).toEqual({ receiptsOverTwelveMonths: 5_000, exemptFromMinimumContribution: true, bareRentalTaxable: false, seasonal: null, omissionsFine: 0 })
      expect(cfe(2_501 * E, 6)).toMatchObject({ receiptsOverTwelveMonths: 5_002, exemptFromMinimumContribution: false })
      expect(cfe(45_000_000 * E, 18, 41, 1)).toMatchObject({ receiptsOverTwelveMonths: 30_000_000, bareRentalTaxable: true, seasonal: true, omissionsFine: 60 })
      expect(cfe(99_999 * E, 12, 42, 1_000)).toMatchObject({ bareRentalTaxable: false, seasonal: false, omissionsFine: 10_000 })
      expect(() => mod.recettesDeReference({ ...m(2024), recettesIn: money(0), dureeEnMoisIn: integer(12) })).toThrow(CatalaError)
    }
  })
})

describe('the 2502-SD (taxe sur les salaires)', () => {
  const ts = (i: Partial<Omit<Ts2502.LiquidationIn, 'millesimeIn'>>, y = 2026) => {
    const r = Ts2502.liquidation({
      baseAIn: money(0), baseA1In: money(0), baseA2In: money(0), baseBIn: money(0), baseCIn: money(0), pourcentageDImpositionIn: decimal(100),
      employeurArticle1679AIn: false, acomptesVersesIn: money(0), soldeDejaVerseIn: money(0), remboursementDejaDemandeIn: money(0), ...i, ...m(y),
    })
    const lines = Object.fromEntries((['A', 'A1', 'A2', 'B', 'C', 'D0', 'D1', 'D2', 'E', 'F', 'G', 'I', 'J', 'K', 'L', 'M', 'N', 'P', 'Q'] as const).map((k) => [`line${k}`, eur(r[`ligne${k}`])]))
    return { ...lines, nextYearPeriodicity: r.periodiciteDeLAnneeSuivante.tag }
  }

  it('liquidates the tax of a large employer', () => {
    const r = ts({ baseAIn: money(600_000_000 * E), baseA1In: money(100_000_000 * E), baseA2In: money(400_000_000 * E), baseBIn: money(15_000 * E), baseCIn: money(10_000 * E), pourcentageDImpositionIn: decimal(82), acomptesVersesIn: money(50_000_000 * E) })
    expect(r).toMatchObject({ lineA: 600_000_000, lineA1: 100_000_000, lineA2: 400_000_000, lineB: 15_000, lineC: 10_000 })
    expect(r).toMatchObject({ lineD0: 25_500_000, lineD1: 4_250_000, lineD2: 37_400_000, lineE: 443, lineF: 255, lineG: 67_150_698, lineI: 55_063_572, lineM: 55_063_572, lineP: 5_063_572, lineQ: 0, nextYearPeriodicity: 'Mensuelle' })
  })

  it('applies the franchise, the décote and the allowance', () => {
    expect(ts({ baseAIn: money(2_823_529), acomptesVersesIn: money(300 * E) })).toMatchObject({ lineA: 28_235, lineI: 1_200, lineJ: 1_200, lineM: 0, lineQ: 300, nextYearPeriodicity: 'Annuelle' })
    expect(ts({ baseAIn: money(40_000 * E) })).toMatchObject({ lineJ: 0, lineK: 255, lineM: 1_445 })
    expect(ts({ baseAIn: money(48_000 * E) })).toMatchObject({ lineI: 2_040, lineK: 0, lineM: 2_040 })
    expect(ts({ baseAIn: money(705_882 * E), employeurArticle1679AIn: true, acomptesVersesIn: money(4_000 * E), soldeDejaVerseIn: money(1_000 * E), remboursementDejaDemandeIn: money(200 * E) })).toMatchObject({
      lineI: 30_000,
      lineL: 24_256,
      lineM: 5_744,
      lineP: 944,
      nextYearPeriodicity: 'Trimestrielle',
    })
    expect(ts({ baseAIn: money(40_000 * E), employeurArticle1679AIn: true })).toMatchObject({ lineK: 255, lineL: 1_445, lineM: 0 })
    expect(() => ts({}, 2023)).toThrow(CatalaError)
  })

  it('takes the allowance of 2024 on the millésime 2024', () => {
    expect(ts({ baseAIn: money(705_882 * E), employeurArticle1679AIn: true, acomptesVersesIn: money(4_000 * E), soldeDejaVerseIn: money(1_000 * E), remboursementDejaDemandeIn: money(200 * E) }, 2024)).toMatchObject({
      lineI: 30_000, lineL: 23_616, lineM: 6_384, lineP: 1_584, nextYearPeriodicity: 'Trimestrielle',
    })
    // Notice 2024, example 3: 180 000 euros paid to one employee.
    expect(ts({ baseAIn: money(180_000 * E), baseA1In: money(8_951 * E), baseA2In: money(162_064 * E) }, 2024)).toMatchObject({ lineD0: 7_650, lineD1: 380, lineD2: 15_153, lineG: 23_183, lineI: 23_183 })
    expect(ts({ baseAIn: money(600_000_000 * E), baseA1In: money(100_000_000 * E), baseA2In: money(400_000_000 * E) }, 2024)).toMatchObject({ lineI: 67_150_000 })
  })
})

