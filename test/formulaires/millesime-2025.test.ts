import { describe, expect, it } from 'vitest'
import * as Ca3A_2025 from '../../src/modules/Ca3_2025_cadre_a.js'
import * as Ca3B_2025 from '../../src/modules/Ca3_2025_cadre_b.js'
import * as Ca3B_2026 from '../../src/modules/Ca3_2026_cadre_b.js'
import * as A3310_2025 from '../../src/modules/A3310_2025_taxes.js'
import * as A3310_2026 from '../../src/modules/A3310_2026_taxes.js'
import * as Ca12I_2025 from '../../src/modules/Ca12_2025_cadre_i.js'
import * as Ca12I_2026 from '../../src/modules/Ca12_2026_cadre_i.js'
import * as Ca12II_2025 from '../../src/modules/Ca12_2025_cadre_ii.js'
import * as Ca12II_2026 from '../../src/modules/Ca12_2026_cadre_ii.js'
import * as Ca12III_2025 from '../../src/modules/Ca12_2025_cadre_iii.js'
import * as Ca12III_2026 from '../../src/modules/Ca12_2026_cadre_iii.js'
import * as Solde2572_2025 from '../../src/modules/Solde2572_2025_releve.js'
import * as Solde2572_2026 from '../../src/modules/Solde2572_2026_releve.js'
import * as Acompte2571_2025 from '../../src/modules/Acompte2571_2025_releve.js'
import * as Cvae1330_2025 from '../../src/modules/Cvae1330_2025_declaration.js'
import * as Cvae1330_2026 from '../../src/modules/Cvae1330_2026_declaration.js'
import * as Cvae1329def_2024 from '../../src/modules/Cvae1329def_2024_declaration.js'
import * as Cvae1329def_2025 from '../../src/modules/Cvae1329def_2025_declaration.js'
import * as Cfe1447c_2025 from '../../src/modules/Cfe1447c_2025_declaration.js'
import * as Cfe1447m_2025 from '../../src/modules/Cfe1447m_2025_declaration.js'
import * as Ts2502_2025 from '../../src/modules/Ts2502_2025_declaration.js'
import * as Ts2502_2026 from '../../src/modules/Ts2502_2026_declaration.js'
import * as A33_2025 from '../../src/modules/F2033_2025_2033_a.js'
import * as A33_2026 from '../../src/modules/F2033_2026_2033_a.js'
import * as E33_2025 from '../../src/modules/F2033_2025_2033_e.js'
import * as E33_2026 from '../../src/modules/F2033_2026_2033_e.js'
import * as T2050_2025 from '../../src/modules/F2050_2025_2050.js'
import * as T2051_2025 from '../../src/modules/F2050_2025_2051.js'
import * as T2051_2026 from '../../src/modules/F2050_2026_2051.js'
import * as T2052_2025 from '../../src/modules/F2050_2025_2052.js'
import * as T2052_2026 from '../../src/modules/F2050_2026_2052.js'
import * as T2053_2025 from '../../src/modules/F2050_2025_2053.js'
import * as T2053_2026 from '../../src/modules/F2050_2026_2053.js'
import * as T2056_2025 from '../../src/modules/F2050_2025_2056.js'
import * as T2056_2026 from '../../src/modules/F2050_2026_2056.js'
import * as E59_2025 from '../../src/modules/F2050_2025_2059_e.js'
import * as D2065_2025 from '../../src/modules/F2065_2025_2065.js'
import * as D2065_2026 from '../../src/modules/F2065_2026_2065.js'
import * as Bis2065_2025 from '../../src/modules/F2065_2025_2065_bis.js'
import { cents, decimal, decimalOf, integer, money } from '../../src/valeurs.js'

// The millésime before the one of the current year, for the returns of the
// previous year: each form answers for 2025 (1329-DEF: the CVAE of 2024) and
// for 2026, with the boxes and rates of its own form.

const TWO_POW_31 = 2 ** 31
const E = 100 // one euro in cents

/** Whole euros, as the forms take them. */
const e = (m: bigint) => cents(m) / 100
const ms = (cs: number[]) => cs.map((c) => money(c))
const zeros = (n: number) => ms(Array<number>(n).fill(0))
/** A list of `n` boxes, zero but at the positions given (the order of the form). */
const boxes = (n: number, at: Record<number, number>) => ms(Array.from({ length: n }, (_, i) => at[i] ?? 0))

describe('3310-CA3-SD 2025', () => {
  it('computes cadres A and B as the 2026 form, from its own sources', () => {
    const input = {
      tvaBruteIn: ms([3_000_000_050, 1_049]),
      tvaDeductibleIn: ms([100_050]),
      remboursementDemandeIn: money(0),
      finDAnneeIn: false,
      membreDUnGroupeIn: false,
      creditAcciseConstateIn: money(0),
      acciseDueIn: money(0),
      taxesAssimileesIn: money(2 * TWO_POW_31),
    }
    const r2025 = Ca3B_2025.decompteTva(input)
    const r2026 = Ca3B_2026.decompteTva(input)
    expect(Ca3B_2025.formulaire.url).toContain('3310-ca3-sd/2025/3310-ca3-sd_4931.pdf')
    expect(e(r2025.ligne16)).toBe(30_000_011)
    expect(r2025).toEqual(r2026)
    const a = Ca3A_2025.operationsRealisees({ operationsTaxeesIn: ms([2 * TWO_POW_31 + 50]), ligneB5In: money(0), operationsNonTaxeesIn: [], ligneF8In: money(0) })
    expect(a.operationsTaxeesArrondies.map(e)).toEqual([42_949_673])
  })
})

describe('3310-A-SD 2025', () => {
  it('prints the rate of line 51 (8 %) in 2025 only', () => {
    const bases = { baseLigne47In: money(3_000_000_050 * E), baseLigne90aAIn: money(0), baseLigne90aBIn: money(0), autresTaxesIn: [] }
    const r = A3310_2025.totalDeLAnnexe({ ...bases, baseLigne51In: money(3_000_000_050 * E) })
    expect(e(r.ligne51)).toBe(240_000_004)
    expect(e(r.ligne47)).toBe(30_000_001)
    // Lines 47 and 51 enter the total from their bases.
    expect(e(r.totalLignes47A133)).toBe(270_000_005)
    expect(A3310_2025.formulaire.url).toContain('3310-a-sd_4932.pdf')
    const r2026 = A3310_2026.totalDeLAnnexe(bases)
    expect(r2026).not.toHaveProperty('ligne51')
    expect(e(r2026.ligne47)).toBe(30_000_001)
    // The 2026 annex prints no rate for line 51: its module has no scope for that tax.
    expect(A3310_2026).not.toHaveProperty('taxeReductionsCapital')
    expect(A3310_2025).toHaveProperty('taxeReductionsCapital')
  })
})

describe('3517-S-SD 2025', () => {
  it('chains the cadres as the 2026 form', () => {
    const chain = (I: typeof Ca12I_2025 | typeof Ca12I_2026, II: typeof Ca12II_2025 | typeof Ca12II_2026, III: typeof Ca12III_2025 | typeof Ca12III_2026) => {
      const i = I.tvaBrute({ taxesLignes5aA13In: ms([2_000_040, 3_000_000_050]), remboursementsProvisionnelsIn: money(0), tvaAReverserIn: money(0), sommesAAjouterIn: money(0) })
      const ii = II.tvaDeductible({
        deductionsSurFacturesIn: money(1_000_000 * E), deductionsForfaitairesIn: money(0), tvaSurImmobilisationsIn: money(0),
        creditAnterieurIn: money(0), complementsDeDeductionsIn: money(0), sommesAImputerIn: money(0),
      })
      const iii = III.tvaNette({ ligne19In: i.ligne19, ligne26In: ii.ligne26, acomptesPayesIn: money(100_000 * E), acomptesRestantAPayerIn: money(0) })
      return { line16: e(i.ligne16), line28: e(iii.ligne28), line33: e(iii.ligne33) }
    }
    const r2025 = chain(Ca12I_2025, Ca12II_2025, Ca12III_2025)
    const r2026 = chain(Ca12I_2026, Ca12II_2026, Ca12III_2026)
    expect(Ca12I_2025.formulaire.url).toContain('3517-s-sd_4911.pdf')
    expect(r2025.line16).toBe(30_020_001)
    expect(r2025.line28).toBe(r2026.line28)
    expect(r2025.line33).toBe(r2026.line33)
  })
})

describe('2572-SD 2025', () => {
  it('has no cadre V (CES) or VI (CTM): the 2026 boxes are absent', () => {
    const common = {
      baseTauxNormalIn: money(40_000_000 * E), baseTauxReduitIn: money(0), impotPlusValuesIn: money(0), impotTauxParticulierIn: money(0),
      creancesNonReportablesIn: [], creancesReportablesIn: [], creancesRestituablesIn: [], versementsIsIn: money(2 * TWO_POW_31),
      baseContributionSocialeIn: money(9_237_000 * E), creditsEtrangersContributionSocialeIn: money(0), versementsContributionSocialeIn: money(0),
      recettesRevenusLocatifsIn: money(0), versementsRevenusLocatifsIn: money(0), excedentAImputerSurPremierAcompteIn: money(0), imputationSurEcheanceFutureIn: money(0),
    }
    const r2025 = Solde2572_2025.releveDeSolde(common)
    const r2026 = Solde2572_2026.releveDeSolde({
      ...common, assietteCesIn: money(0), tauxCesIn: decimal(0), creditsEtrangersCesIn: money(0), versementAnticipeCesIn: money(0),
      assietteCtmIn: money(0), versementAnticipeCtmIn: money(0),
    })
    expect(e(r2025.iA01)).toBe(10_000_000)
    expect(e(r2025.iiiA01)).toBe(304_821)
    expect(r2025.case01).toBe(r2026.case01)
    expect(r2025.case03).toBe(r2026.case03)
    expect(r2025).not.toHaveProperty('caseA0')
    expect(r2025).not.toHaveProperty('vA04')
    expect(e(r2026.caseA0)).toBe(0)
  })
})

describe('2571-SD 2025', () => {
  it('computes the instalment at the rates of its notice', () => {
    const r = Acompte2571_2025.releveDAcompte({
      beneficeTauxNormalIn: money(40_000_000_000 * E), beneficeTauxReduitIn: money(0), resultatBrevetsIn: money(0), regularisationPremierAcompteIn: money(0),
      imputationsIn: [], recettesRevenusLocatifsIn: money(3_000 * E), impotDeReferenceContributionSocialeIn: money(0), regularisationContributionSocialeIn: money(0),
      contributionExceptionnelleEstimeeIn: money(0), assietteTransportMaritimeIn: money(0), plusValueSiicIn: money(0),
    })
    expect(e(r.a01)).toBe(2_500_000_000)
    expect(e(r.b01)).toBe(75)
    // B01 as payable: none up to 100 euros.
    expect(e(r.b02)).toBe(0)
    expect(Acompte2571_2025.formulaire.url).toContain('2571-sd_5223.pdf')
  })
})

describe('1330-CVAE-SD 2025', () => {
  it('relieves the CVAE in full up to 500 000 euros in 2025 only', () => {
    const ref = (c: number) => Cvae1330_2025.chiffreDAffairesDeReference({ chiffreDAffairesIn: money(c), dureeEnMoisIn: integer(12) })
    const r = ref(500_000 * E)
    expect(e(r.caseA3)).toBe(500_000)
    expect(r.declarationObligatoire).toBe(true)
    expect(r.degrevementAutomatiqueTotal).toBe(true)
    expect(ref(500_001 * E).degrevementAutomatiqueTotal).toBe(false)
    const big = ref(7_630_000_000_60)
    expect(e(big.caseA3)).toBe(7_630_000_001)
    expect(big.degrevementAutomatiqueTotal).toBe(false)
    expect(Cvae1330_2026.chiffreDAffairesDeReference({ chiffreDAffairesIn: money(500_000 * E), dureeEnMoisIn: integer(12) })).not.toHaveProperty('degrevementAutomatiqueTotal')
  })
})

describe('1329-DEF 2024', () => {
  const args = (i: { turnoverCents: number; addedValueCents: number; cvaeInstalmentsCents?: number; additionalTaxInstalmentsCents?: number }) => ({
    chiffreDAffairesA1In: money(i.turnoverCents), periodeDifferenteDeDouzeMoisIn: false, chiffreDAffairesReelA2In: money(0),
    membreDUnGroupeIn: false, chiffreDAffairesGroupeA3In: money(0), valeurAjouteeIn: money(i.addedValueCents), caseD0In: false,
    exonerationsIn: money(0), reductionSupplementaireIn: money(0), acomptesCvaeIn: money(i.cvaeInstalmentsCents ?? 0),
    acomptesTaxeAdditionnelleIn: money(i.additionalTaxInstalmentsCents ?? 0), acompteContributionComplementaireIn: money(0), caseJ0In: false,
  })

  it('liquidates the CVAE of 2024: 0,28 %, additional tax 9,23 %, no complementary contribution', () => {
    const input = { turnoverCents: 20_000_000_000 * E, addedValueCents: 16_000_000_000 * E, cvaeInstalmentsCents: 30_000_000 * E, additionalTaxInstalmentsCents: 4_000_000 * E }
    const r2024 = Cvae1329def_2024.liquidation(args(input))
    expect(decimalOf(r2024.cadreB)).toBeCloseTo(0.28, 10)
    expect([r2024.cadreE, r2024.cadreI1, r2024.cadreJ1, r2024.cadreL1, r2024.cadreL4].map(e)).toEqual([44_800_000, 44_800_000, 4_135_040, 0, 0])
    expect(Cvae1329def_2024.formulaire.url).toContain('1329-def_5085.pdf')
    const r2025 = Cvae1329def_2025.liquidation(args(input))
    expect(decimalOf(r2025.cadreB)).toBeCloseTo(0.19, 10)
    expect([r2025.cadreE, r2025.cadreJ1].map(e)).toEqual([30_400_000, 4_207_360])
  })

  it('relieves 188 euros in 2024 (125 euros in 2025)', () => {
    // E = 251 euros: F = 63 euros, not due.
    const r = Cvae1329def_2024.liquidation(args({ turnoverCents: 1_500_000 * E, addedValueCents: 627_500 * E }))
    expect([r.cadreE, r.cadreF, r.cadreI1].map(e)).toEqual([251, 63, 0])
  })
})

describe('1447-C-SD and 1447-M-SD 2025', () => {
  it('apply the same thresholds as 2026', () => {
    for (const mod of [Cfe1447c_2025, Cfe1447m_2025]) {
      const r = mod.recettesDeReference({ recettesIn: money(30_000_000 * E), dureeEnMoisIn: integer(9) })
      expect(e(r.recettesAjusteesADouzeMois)).toBe(40_000_000)
      expect(r.exonereDeCotisationMinimum).toBe(false)
      expect(r.locationNueSoumise).toBe(true)
      expect(mod.activiteSaisonniere({ semainesDOuvertureIn: integer(12) }).saisonniere).toBe(true)
    }
    expect(Cfe1447c_2025.formulaire.url).toContain('1447-c-sd_5226.pdf')
    expect(Cfe1447m_2025.formulaire.url).toContain('1447-m-sd_5066.pdf')
  })
})

describe('2502-SD 2025', () => {
  it('allows 24 041 euros (24 256 euros in 2026)', () => {
    const args = (baseCents: number) => ({
      baseAIn: money(baseCents), baseA1In: money(0), baseA2In: money(0), baseBIn: money(0), baseCIn: money(0),
      pourcentageDImpositionIn: decimal(100), employeurArticle1679AIn: true, acomptesVersesIn: money(0),
      soldeDejaVerseIn: money(0), remboursementDejaDemandeIn: money(0),
    })
    const r2025 = Ts2502_2025.liquidation(args(570_730 * E))
    expect([r2025.ligneI, r2025.ligneL, r2025.ligneM].map(e)).toEqual([24_256, 24_041, 215])
    expect(r2025.periodiciteDeLAnneeSuivante.tag).toBe('Annuelle')
    const r2026 = Ts2502_2026.liquidation(args(570_730 * E))
    expect([r2026.ligneI, r2026.ligneL, r2026.ligneM].map(e)).toEqual([24_256, 24_256, 0])
    const big = Ts2502_2025.liquidation(args(570_000_000 * E))
    expect([big.ligneI, big.ligneL, big.ligneM].map(e)).toEqual([24_225_000, 24_041, 24_200_959])
    expect(big.periodiciteDeLAnneeSuivante.tag).toBe('Mensuelle')
  })
})

describe('liasse 2025', () => {
  it('2033-A and 2033-E: box 105 and 116 in 2025 only', () => {
    expect(A33_2025.formulaire.url).toContain('2033-sd_5015.pdf')
    // 2025: total 1 is 108, 118, 119, 105; total 2 is 115, 143, 113, 111, 116, 153.
    const r = E33_2025.valeurAjoutee({
      chiffreDAffairesIn: boxes(4, { 0: 150_000 * E, 3: 2_600 * E }), autresProduitsIn: boxes(6, { 4: 1_400_50 }), chargesIn: zeros(9), ligne117In: money(0),
    })
    expect([r.ligne106, r.ligne144].map(e)).toEqual([152_600, 1_401])
    expect(r.depot1330Cvae).toBe(true)
    // 2026: total 1 is 108, 118, 119; total 2 is 115, 143, 113, 111, 153.
    const r2026 = E33_2026.valeurAjoutee({ chiffreDAffairesIn: boxes(3, { 0: 150_000 * E }), autresProduitsIn: zeros(5), chargesIn: zeros(9), ligne117In: money(0) })
    expect(r2026.depot1330Cvae).toBe(false)
  })

  it('2050: AX and AY in 2025 only', () => {
    // 2025: gross AB, CX, AF, AH, AJ, AL, AN, AP, AR, AT, AV, AX, CS, ...; depreciation AC, ..., AW, AY, ...
    const r = T2050_2025.bilanActif({
      ligneAaIn: money(0),
      actifImmobiliseBrutIn: boxes(18, { 10: 25_000_000 * E, 11: 1_000_000_50 }),
      actifImmobiliseAmortissementsIn: boxes(18, { 11: 100 * E }),
      actifCirculantBrutIn: zeros(12), actifCirculantAmortissementsIn: zeros(12),
      ligneCwIn: money(0), ligneCmIn: money(0), ligneCnIn: money(0),
    })
    expect(e(r.ligneBj)).toBe(26_000_001)
    expect(e(r.ligneBk)).toBe(100)
  })

  it('2051: no D1 in 2025', () => {
    const passif = (mod: typeof T2051_2025 | typeof T2051_2026, debts: number, at: Record<number, number>, equity: Record<number, number>, netAssets: number) =>
      mod.bilanPassif({
        capitauxPropresIn: boxes(11, equity), autresFondsPropresIn: zeros(2), provisionsIn: zeros(2),
        dettesIn: boxes(debts, at), ligneEdIn: money(0), totalNetActifIn: money(netAssets),
      })
    // 2025: debts DS, DT, DU, DV, DW, ... (ten boxes, no D1).
    const r = passif(T2051_2025, 10, { 0: 100 * E }, { 0: 2 * TWO_POW_31 }, 2 * TWO_POW_31 + 100 * E)
    expect([r.ligneDl, r.ligneEc].map(e)).toEqual([42_949_673, 100])
    expect(r.equilibre).toBe(true)
    // 2026: debts DS, DT, DU, DV, D1, DW, ... (eleven boxes).
    expect(e(passif(T2051_2026, 11, { 4: 100 * E }, {}, 100 * E).ligneEc)).toBe(100)
    // The poste « RÉSULTAT DE L'EXERCICE » is box DI on 2051-SD and line 136 on 2033-A-SD, both millésimes.
    for (const [t2051, a33] of [[T2051_2025, A33_2025], [T2051_2026, A33_2026]] as const) {
      expect(t2051.resultatDeLExercice({}).case__1.tag).toBe('CaseDI')
      expect(a33.resultatDeLExercice({}).ligne.tag).toBe('Ligne136')
    }
  })

  it('2052: no F1, G1, G2, G3 in 2025', () => {
    const compte = (mod: typeof T2052_2025 | typeof T2052_2026, other: number, otherAt: Record<number, number>, charges: number, fin: number, finCharges: number) =>
      mod.compteDeResultat({
        ventesFranceIn: boxes(3, { 0: 30_000_000_050 }), ventesExportIn: zeros(3), autresProduitsDExploitationIn: boxes(other, otherAt),
        chargesDExploitationIn: zeros(charges), ligneGhIn: money(0), ligneGiIn: money(0), produitsFinanciersIn: zeros(fin), chargesFinancieresIn: zeros(finCharges),
      })
    // 2025: other income FM, FN, FO, FP, FQ (no F1); charges without G1; financial income without G2; financial charges without G3.
    const r = compte(T2052_2025, 5, { 0: 100 * E }, 13, 6, 4)
    expect(e(r.totauxDesVentes[0]!)).toBe(300_000_001)
    expect(e(r.ligneFr)).toBe(300_000_101)
    // 2026: other income FM, FN, FO, FP, F1, FQ.
    expect(e(compte(T2052_2026, 6, { 4: 100 * E }, 14, 7, 5).ligneFr)).toBe(300_000_101)
  })

  it('2053: HD and HH computed from their lines in 2025, given in 2026', () => {
    const zero = money(0)
    const r = T2053_2025.beneficeOuPerte({
      ligneFrIn: zero, ligneGhIn: zero, ligneGpIn: zero, ligneGfIn: zero, ligneGiIn: zero, ligneGuIn: zero,
      ligneHaIn: money(30_000_000_040), ligneHbIn: money(1_049), ligneHcIn: money(1_049), ligneHeIn: money(100 * E), ligneHfIn: zero, ligneHgIn: zero,
      ligneHjIn: zero, ligneHkIn: zero,
    })
    expect([r.ligneHd, r.ligneHh, r.ligneHi].map(e)).toEqual([300_000_020, 100, 299_999_920])
    const r2026 = T2053_2026.beneficeOuPerte({
      ligneFrIn: zero, ligneGhIn: zero, ligneGpIn: zero, ligneGfIn: zero, ligneGiIn: zero, ligneGuIn: zero,
      ligneHdIn: money(30_000_000_040), ligneHhIn: money(100 * E), ligneHjIn: zero, ligneHkIn: zero,
    })
    expect(e(r2026.ligneHi)).toBe(299_999_900)
    expect(r2026).not.toHaveProperty('ligneHd')
  })

  it('2056: the line 4J to 4M in 2025 only', () => {
    const provisions = (mod: typeof T2056_2025 | typeof T2056_2026, risks: number, opening: Record<number, number>, dotations: Record<number, number>) => {
      const zero = money(0)
      return mod.provisionsInscritesAuBilan({
        reglementeesDebutIn: zeros(6), reglementeesDotationsIn: zeros(6), reglementeesReprisesIn: zeros(6),
        ligneD3In: zero, ligneD4In: zero, ligneD5In: zero,
        risquesDebutIn: boxes(risks, opening), risquesDotationsIn: boxes(risks, dotations), risquesReprisesIn: zeros(risks),
        depreciationsDebutIn: zeros(8), depreciationsDotationsIn: zeros(8), depreciationsReprisesIn: zeros(8),
        ligneUeIn: zero, ligneUgIn: zero, ligneUjIn: zero, ligneUfIn: zero, ligneUhIn: zero, ligneUkIn: zero,
      })
    }
    // 2025: risk provisions 4A, 4E, 4J, 4N, ... (eleven lines); 4J opening, 4K dotations, 4M closing.
    const r = provisions(T2056_2025, 11, { 2: 2 * TWO_POW_31 }, { 2: 1_000 * E })
    expect(e(r.risques.fin[2]!)).toBe(42_950_673)
    expect(e(r.risques.totalFin)).toBe(42_950_673)
    // 2026: ten lines of risk provisions, no 4M.
    expect(provisions(T2056_2026, 10, {}, {}).risques.fin).toHaveLength(10)
  })

  it('2059-E: OT and OI in 2025 only', () => {
    // 2025: total 1 is OA, OK, OL, OT; total 2 is OH, OE, OF, OD, OI, XT.
    const r = E59_2025.valeurAjoutee({
      chiffreDAffairesIn: boxes(4, { 0: 30_000_000 * E, 3: 1_000_000_50 }), autresProduitsIn: boxes(6, { 4: 2_000 * E }), chargesIn: zeros(9), ligneSaIn: money(0),
    })
    expect([r.ligneOx, r.ligneOm].map(e)).toEqual([31_000_001, 2_000])
  })

  it('2065: no CES cadre in 2025; the annexe as in 2026', () => {
    expect(D2065_2025).not.toHaveProperty('contributionExceptionnelleGrandesEntreprises')
    expect(D2065_2026).toHaveProperty('contributionExceptionnelleGrandesEntreprises')
    const r = Bis2065_2025.repartitionDesDistributions({ distributionsIn: boxes(8, { 0: 2 * TWO_POW_31, 1: 50 }) })
    expect(e(r.totalAAH)).toBe(42_949_674)
    expect(Bis2065_2025.formulaire.url).toContain('2065-sd_4994.pdf')
  })
})
