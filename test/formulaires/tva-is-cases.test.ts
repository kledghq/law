import { describe, expect, it } from 'vitest'
import * as A3310 from '../../src/modules/A3310_taxes.js'
import * as Acompte2571 from '../../src/modules/Acompte2571_releve.js'
import * as Avis3514 from '../../src/modules/Avis3514_2015_avis.js'
import * as Ca12_2025_IV from '../../src/modules/Ca12_2025_cadre_iv.js'
import * as Ca12_2026_III from '../../src/modules/Ca12_2026_cadre_iii.js'
import * as Ca12I from '../../src/modules/Ca12_cadre_i.js'
import { LigneDuCadreI } from '../../src/modules/Ca12_cadre_i_types.js'
import * as Ca12VI from '../../src/modules/Ca12_cadre_vi.js'
import * as Ca3A from '../../src/modules/Ca3_cadre_a.js'
import { LigneDuCadreA } from '../../src/modules/Ca3_cadre_a_types.js'
import * as Ca3B from '../../src/modules/Ca3_cadre_b.js'
import { LigneDuCadreB } from '../../src/modules/Ca3_cadre_b_types.js'
import * as Solde2572 from '../../src/modules/Solde2572_releve.js'
import * as Ts2502 from '../../src/modules/Ts2502_declaration.js'
import { absent, CatalaError, cents, decimal, int, integer, money, optional, present, UNIT } from '../../src/valeurs.js'

const E = 100
const m = (y: number) => ({ millesimeIn: integer(y) })
/** Whole euros, as the forms take them. */
const eur = (x: bigint) => cents(x) / 100
const optEur = (o: Parameters<typeof optional<bigint>>[0]) => {
  const v = optional(o)
  return v === null ? undefined : eur(v)
}

describe('2502-SD: lines 22, 22 bis and 23', () => {
  const lineQ = (y: number, instalmentsPaidCents: number) => Ts2502.liquidation({
    ...m(y), baseAIn: money(0), baseA1In: money(0), baseA2In: money(0), baseBIn: money(0), baseCIn: money(0),
    pourcentageDImpositionIn: decimal(100), employeurArticle1679AIn: false, acomptesVersesIn: money(instalmentsPaidCents),
    soldeDejaVerseIn: money(0), remboursementDejaDemandeIn: money(0),
  }).ligneQ
  const surplus = (y: number, q: bigint, s: { refund?: number; imputation?: number; carry?: number }) => {
    const e = Ts2502.excedentDeVersement({ ...m(y), ligneQIn: q, remboursementIn: money(s.refund ?? 0), imputationIn: money(s.imputation ?? 0), reportIn: money(s.carry ?? 0) })
    return { line22: eur(e.ligne22), line22bis: eur(e.ligne22Bis), line23: eur(e.ligne23), fullyAllocated: e.excedentReparti }
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: surplus refunded and carried forward`, () => {
      const q = lineQ(millesime, 1_000 * E)
      expect(eur(q)).toBe(1_000)
      expect(surplus(millesime, q, { refund: 600_40, carry: 400 * E })).toEqual({ line22: 600, line22bis: 0, line23: 400, fullyAllocated: true })
    })
    it(`millésime ${millesime}: refund and imputation together are refused, amounts above 2^31 cents`, () => {
      const q = lineQ(millesime, 30_000_001 * E)
      expect(eur(q)).toBe(30_000_001)
      expect(surplus(millesime, q, { refund: 15_000_000 * E, imputation: 15_000_001 * E })).toEqual({ line22: 15_000_000, line22bis: 15_000_001, line23: 0, fullyAllocated: false })
    })
  }
})

describe('2571-SD: boxes 01 to 36 of page 1', () => {
  const boxes = (y: number, i: {
    normal?: number; credits?: number[]; rental?: number; exceptional?: number; shipping?: number;
    estimatedIs?: number; isPaid?: number; estimatedSocial?: number
  }) => {
    const c = Acompte2571.casesDuReleve({
      ...m(y), beneficeTauxNormalIn: money(i.normal ?? 0), beneficeTauxReduitIn: money(0), resultatBrevetsIn: money(0),
      regularisationPremierAcompteIn: money(0), imputationsIn: (i.credits ?? []).map((x) => money(x)), recettesRevenusLocatifsIn: money(i.rental ?? 0),
      impotDeReferenceContributionSocialeIn: money(0), regularisationContributionSocialeIn: money(0),
      contributionExceptionnelleEstimeeIn: money(i.exceptional ?? 0), assietteTransportMaritimeIn: money(i.shipping ?? 0), plusValueSiicIn: money(0),
      impotSurLesSocietesEstimeIn: i.estimatedIs === undefined ? absent : present(money(i.estimatedIs)), acomptesDIsDejaVersesIn: money(i.isPaid ?? 0),
      contributionSocialeEstimeeIn: i.estimatedSocial === undefined ? absent : present(money(i.estimatedSocial)), acomptesDeContributionSocialeDejaVersesIn: money(0),
    })
    return {
      '01': eur(c.ligne01), '03': eur(c.ligne03), '04': c.case04, '07': eur(c.ligne07),
      '08': eur(c.ligne08), '09': c.case09, '35': eur(c.ligne35), '36': eur(c.ligne36),
    }
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: modulation ticked, amounts above 2^31 cents`, () => {
      expect(boxes(millesime, {
        normal: 400_000_000 * E, credits: [1_000_000 * E], rental: 10_000 * E, exceptional: 1_000_000 * E,
        estimatedIs: 100_000_000 * E, isPaid: 75_000_000 * E, estimatedSocial: 1_000 * E,
      })).toEqual({ '01': 1_000_000, '03': 24_000_000, '04': true, '07': 250, '08': 0, '09': false, '35': 980_000, '36': 0 })
    })
    it(`millésime ${millesime}: no estimate, boxes unticked`, () => {
      expect(boxes(millesime, { normal: 400_000_000 * E, shipping: 1_000_000 * E }))
        .toEqual({ '01': 0, '03': 25_000_000, '04': false, '07': 0, '08': 0, '09': false, '35': 0, '36': 117_600 })
    })
  }
})

describe('2572-SD: the lines beside the summary', () => {
  const zero = {
    baseTauxNormalIn: money(0), baseTauxReduitIn: money(0), impotPlusValuesIn: money(0), impotTauxParticulierIn: money(0),
    creancesNonReportablesIn: [], creancesReportablesIn: [], creancesRestituablesIn: [], versementsIsIn: money(0),
    baseContributionSocialeIn: money(0), creditsEtrangersContributionSocialeIn: money(0), versementsContributionSocialeIn: money(0),
    recettesRevenusLocatifsIn: money(0), versementsRevenusLocatifsIn: money(0), assietteCesIn: money(0), tauxCesIn: decimal(0),
    creditsEtrangersCesIn: money(0), versementAnticipeCesIn: money(0), assietteCtmIn: money(0), versementAnticipeCtmIn: money(0),
    excedentAImputerSurPremierAcompteIn: money(0), imputationSurEcheanceFutureIn: money(0), nouvelleCreanceReportableIn: money(0),
    nouvelleCreanceRestituableIn: money(0), montantExcluDesAcomptesIn: money(0), chiffreDAffairesCesIn: money(0), chiffreDAffairesCtmIn: money(0),
  }
  type In = Partial<Omit<Solde2572.LignesComplementairesIn, 'millesimeIn'>>
  const lines = (y: number, i: In) => {
    const l = Solde2572.lignesComplementaires({ ...zero, ...i, ...m(y) })
    return {
      lineIIB21Required: l.iiB21,
      newRefundableCreditNameRequired: optional(l.iiC23) ?? optional(l.typeDeCreanceRestituableAIndiquer),
      lineIID02: eur(l.iiD02), lineIIE01: eur(l.iiE01), line36: eur(l.ligne36), line19: eur(l.ligne19),
      lineIVA03: eur(l.ivA03), lineIVA04: eur(l.ivA04),
      lineVA01: optEur(l.vA01), lineA6: optEur(l.ligneA6), lineA7: optEur(l.ligneA7), lineVA07: optEur(l.vA07),
      lineVA08: optEur(l.vA08), lineVIA01: optEur(l.viA01), lineVIA05: optEur(l.viA05), lineVIA06: optEur(l.viA06),
    }
  }
  const input: In = {
    baseTauxNormalIn: money(400_000_000 * E), creancesReportablesIn: [money(1_000_000 * E)], nouvelleCreanceReportableIn: money(1_000_000 * E),
    versementsIsIn: money(120_000_000 * E), baseContributionSocialeIn: money(100_000_000 * E), creditsEtrangersContributionSocialeIn: money(10_000_40),
    recettesRevenusLocatifsIn: money(100_000 * E), versementsRevenusLocatifsIn: money(3_000 * E), montantExcluDesAcomptesIn: money(2_500_000_000_50),
  }
  const common = {
    lineIIB21Required: true, newRefundableCreditNameRequired: false, lineIID02: -21_000_000, lineIIE01: 2_500_000_001,
    line36: 3_300_000, line19: 10_000, lineIVA03: 3_000, lineIVA04: -500,
  }
  it('millésime 2025, amounts above 2^31 cents', () => {
    expect(lines(2025, input)).toMatchObject(common)
    expect(lines(2025, input).lineVA01).toBeUndefined()
  })
  it('millésime 2026 with cadres V and VI', () => {
    expect(lines(2026, {
      ...input, versementAnticipeCesIn: money(5_000_000 * E), assietteCtmIn: money(10_000_000 * E),
      chiffreDAffairesCesIn: money(3_000_000_000 * E), chiffreDAffairesCtmIn: money(1_500_000_000 * E),
    })).toEqual({
      ...common, lineVA01: 3_000_000_000, lineA6: 0, lineA7: 0, lineVA07: 5_000_000, lineVA08: -5_000_000,
      lineVIA01: 1_500_000_000, lineVIA05: 0, lineVIA06: 1_200_000,
    })
  })
  it('the 2025 form has no cadre V or VI', () => {
    expect(() => lines(2025, { assietteCesIn: money(1_000) })).toThrow(CatalaError)
    expect(() => lines(2025, { assietteCtmIn: money(1_000) })).toThrow(CatalaError)
    // A 2025 turnover of cadre V is refused.
    expect(() => lines(2025, { chiffreDAffairesCesIn: money(1) })).toThrow(CatalaError)
  })
  it('the new refundable credit asks for its name', () => {
    expect(lines(2026, { creancesRestituablesIn: [money(500 * E)], nouvelleCreanceRestituableIn: money(500 * E) }).newRefundableCreditNameRequired).toBe(true)
  })
})

describe('3514-SD 2015: line 04', () => {
  const suspension = (instalmentCents: number, estimatedYearVatCents: number, instalmentsPaidCents: number) => {
    const r = Avis3514.suspensionDeLAcompte({ tvaEstimeeDeLExerciceIn: money(estimatedYearVatCents), acomptesDejaVersesIn: money(instalmentsPaidCents), acompteMinoreIn: money(instalmentCents) })
    return { remainingVat: eur(r.acompteSuffisant), line04: r.ligne04 }
  }
  it('a reduced instalment that settles the estimated VAT ticks line 04, amounts above 2^31 cents', () => {
    expect(Avis3514.formulaire.millesime).toBe(2015)
    expect(suspension(20_000_000_40, 50_000_000 * E, 30_000_000 * E)).toEqual({ remainingVat: 20_000_000, line04: true })
  })
  it('an instalment short of the estimated VAT leaves line 04 blank', () => {
    expect(suspension(10_000 * E, 50_000 * E, 30_000 * E)).toEqual({ remainingVat: 20_000, line04: false })
  })
})

describe('3310-CA3-SD: boxes 0061 and 0710', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: F9 is 0061, 24 is 0710`, () => {
      expect(int(Ca3A.codeDeCase({ ...m(millesime), ligneIn: LigneDuCadreA.LigneF9(UNIT) }).code)).toBe(61)
      expect(int(Ca3B.codeDeCase({ ...m(millesime), ligneIn: LigneDuCadreB.Ligne24(UNIT) }).code)).toBe(710)
    })
  }
})

describe('3310-A-SD: boxes 9005, 9007 and 9006', () => {
  /** Rates of boxes 9007 and 9006 given in percent, as shares (10 gives 0,1). */
  const penalties = (y: number, sumCents: number, rate9007Percent = 0, rate9006Percent = 0) => {
    const r = A3310.penalitesDuCadreReserve({ ...m(y), sommeDueIn: money(sumCents), taux9007In: decimal(rate9007Percent / 100), taux9006In: decimal(rate9006Percent / 100) })
    return [eur(r.case9005), eur(r.case9007), eur(r.case9006)]
  }
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: 5 % and two rates, amounts above 2^31 cents`, () => {
      expect(penalties(millesime, 40_000_000_40, 10, 0.2)).toEqual([2_000_000, 4_000_000, 80_000])
    })
  }
  it('rates left blank give zero', () => {
    expect(penalties(2026, 1_000 * E)).toEqual([50, 0, 0])
  })
})

describe('3517-S-SD: boxes 0029, 0018, 4322, Z5 and 58', () => {
  for (const millesime of [2025, 2026]) {
    it(`millésime ${millesime}: codes of 4D (0029) and of the net result (8900, 0705, 0018, 0020)`, () => {
      expect(int(Ca12I.codeDeCase({ ...m(millesime), ligneIn: LigneDuCadreI.Ligne4D(UNIT) }).code)).toBe(29)
      // The codes of the net result lines: cadre III in 2026, the page of cadre IV in 2025 (its cadre III prints none).
      const net = millesime === 2025
        ? (['Ligne28', 'Ligne29', 'Ligne30', 'Ligne35'] as const).map((l) => int(Ca12_2025_IV.codeDuResultatNet({ ligneIn: Ca12_2025_IV.LigneDuResultatNet[l](UNIT) }).code))
        : (['Ligne28', 'Ligne29', 'Ligne30', 'Ligne35'] as const).map((l) => int(Ca12_2026_III.codeDeCase({ ligneIn: Ca12_2026_III.LigneDuCadreIII[l](UNIT) }).code))
      expect(net).toEqual([8900, 705, 18, 20])
    })
    it(`millésime ${millesime}: line 58, amounts above 2^31 cents`, () => {
      const line58 = (july: number | undefined, december: number | undefined, line30Cents: number) => {
        const r = Ca12VI.acomptesDeduits({
          ...m(millesime), anneeDeJuilletIn: july === undefined ? absent : present(integer(july)),
          anneeDeDecembreIn: december === undefined ? absent : present(integer(december)), ligne30In: money(line30Cents),
        })
        return { line58July: r.ligne58Juillet, line58December: r.ligne58Decembre, consistent: r.ligne58Coherente }
      }
      expect(line58(2025, 2025, 30_000_000_50)).toEqual({ line58July: true, line58December: true, consistent: true })
      expect(line58(undefined, undefined, 9_500 * E)).toEqual({ line58July: false, line58December: false, consistent: false })
      expect(line58(2025, undefined, 0).consistent).toBe(false)
    })
  }
})
