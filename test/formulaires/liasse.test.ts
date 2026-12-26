import { describe, expect, it } from 'vitest'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as A33_25 from '../../src/modules/F2033_2025_2033_a.js'
import * as B33_25 from '../../src/modules/F2033_2025_2033_b.js'
import * as A33 from '../../src/modules/F2033_2026_2033_a.js'
import * as B33 from '../../src/modules/F2033_2026_2033_b.js'
import * as C33 from '../../src/modules/F2033_2026_2033_c.js'
import * as D33 from '../../src/modules/F2033_2026_2033_d.js'
import * as E33 from '../../src/modules/F2033_2026_2033_e.js'
import * as F33 from '../../src/modules/F2033_2026_2033_f.js'
import * as G33 from '../../src/modules/F2033_2026_2033_g.js'
import * as T2050_25 from '../../src/modules/F2050_2025_2050.js'
import * as T2051_25 from '../../src/modules/F2050_2025_2051.js'
import * as T2052_25 from '../../src/modules/F2050_2025_2052.js'
import * as T2053_25 from '../../src/modules/F2050_2025_2053.js'
import * as T2050 from '../../src/modules/F2050_2026_2050.js'
import * as T2051 from '../../src/modules/F2050_2026_2051.js'
import * as T2052 from '../../src/modules/F2050_2026_2052.js'
import * as T2053 from '../../src/modules/F2050_2026_2053.js'
import * as T2054 from '../../src/modules/F2050_2026_2054.js'
import * as Bis2054 from '../../src/modules/F2050_2026_2054_bis.js'
import * as T2055 from '../../src/modules/F2050_2026_2055.js'
import * as T2056 from '../../src/modules/F2050_2026_2056.js'
import * as T2057 from '../../src/modules/F2050_2026_2057.js'
import * as A58 from '../../src/modules/F2050_2026_2058_a.js'
import * as B58 from '../../src/modules/F2050_2026_2058_b.js'
import * as C58 from '../../src/modules/F2050_2026_2058_c.js'
import * as A59 from '../../src/modules/F2050_2026_2059_a.js'
import * as B59 from '../../src/modules/F2050_2026_2059_b.js'
import * as C59 from '../../src/modules/F2050_2026_2059_c.js'
import * as D59 from '../../src/modules/F2050_2026_2059_d.js'
import * as E59 from '../../src/modules/F2050_2026_2059_e.js'
import * as F59 from '../../src/modules/F2050_2026_2059_f.js'
import * as G59 from '../../src/modules/F2050_2026_2059_g.js'
import * as D2065_25 from '../../src/modules/F2065_2025_2065.js'
import * as Bis2065_25 from '../../src/modules/F2065_2025_2065_bis.js'
import * as D2065 from '../../src/modules/F2065_2026_2065.js'
import * as Bis2065 from '../../src/modules/F2065_2026_2065_bis.js'
import { absent, cents, date, decimal, int, integer, isoDate, money, optional, percentOf, present, type Money } from '../../src/valeurs.js'

const m = 2026
const EUR = 100
const MD = 1_000_000_000 * EUR
/** Millions of euros, in cents. */
const M = 1_000_000 * EUR
/** 2^31 cents: 21 474 836,48 €. */
const TWO_POW_31 = 2 ** 31

// Plumbing of the test: boxes in cents by the code printed on the form, read into the inputs of the scopes, and the
// outputs read back in whole euros under the same codes.
type Boxes = Readonly<Record<string, number | undefined>>
const eur = (x: Money) => cents(x) / 100
const one = (b: Boxes | undefined, c: string) => money(b?.[c] ?? 0)
/** The amounts of the boxes, in the order of the codes (space-separated). */
const list = (b: Boxes | undefined, codes: string) => codes.split(' ').map((c) => one(b, c))
const amounts = (xs: readonly (number | undefined)[] = []) => xs.map((x) => money(x ?? 0))
const code = (c: { tag: string }) => c.tag.replace(/^(Ligne|Case)/, '')
/** The amounts of the boxes, in the order of a list of boxes the module gives. */
const listOf = (b: Boxes | undefined, cases: readonly { tag: string }[]) => cases.map((c) => one(b, code(c)))
/** The field a scope gives a box: 'HO' is ligneHo, '1G' ligne1g, '044' ligne044. */
const key = (c: string) => `ligne${c.charAt(0).toUpperCase()}${c.slice(1).toLowerCase()}`
/** The outputs `ligneXx` of a scope, in whole euros, by code. */
const lines = (r: object, codes: string) => Object.fromEntries(codes.split(' ').map((c) => [c, eur((r as Record<string, Money>)[key(c)])]))
/** The values of a list output, in whole euros, under the codes of the column. */
const keyed = (codes: string, values: readonly Money[]) => Object.fromEntries(codes.split(' ').map((c, i) => [c, eur(values[i])]))
/** The inputs `ligneXxIn` of a scope, from the boxes. */
const inputs = (codes: string, b: Boxes) => Object.fromEntries(codes.split(' ').map((c) => [`${key(c)}In`, one(b, c)]))
/** A holding in hundredths of a percent (10 % = 1000). */
const holding = (h: number) => decimal(h / 10_000)

// ---------------------------------------------------------------- the scopes, with the boxes in the order of the form

const bilan2033A = (mod: typeof A33 | typeof A33_25, b: Boxes) =>
  mod.bilanSimplifie({
    actifImmobiliseBrutIn: list(b, '010 014 028 040'),
    actifImmobiliseAmortissementsIn: list(b, '012 016 030 042'),
    actifCirculantBrutIn: list(b, '050 060 064 068 072 080 084 092'),
    actifCirculantAmortissementsIn: list(b, '052 062 066 070 074 082 086 094'),
    capitauxPropresIn: list(b, '120 124 126 130 132 134 136 137 140'),
    ligne154In: one(b, '154'),
    dettesIn: list(b, '156 164 166 172 173 175 174'),
  })

const comptable2033B = (b: Boxes) => {
  const l = B33.casesDesListes({})
  return B33.resultatComptable({ produitsDExploitationIn: listOf(b, l.produitsDExploitation), chargesDExploitationIn: listOf(b, l.chargesDExploitation), ...inputs('280 290 294 300 306', b) } as never)
}

interface TaxResultInput {
  accountingResultCents: number
  boxes?: Boxes
  carryBackRequestedCents?: number
  previousYearProfitCents?: number
  earlierDeficitsCents?: number
}
const carryAndDeficits = (i: TaxResultInput) => ({
  reportEnArriereDemandeIn: money(i.carryBackRequestedCents ?? 0),
  beneficeExercicePrecedentIn: money(i.previousYearProfitCents ?? 0),
  deficitsAnterieursIn: money(i.earlierDeficitsCents ?? 0),
})
const fiscal2033B = (i: TaxResultInput) => {
  const l = B33.casesDesListes({})
  return B33.resultatFiscal({ ligne310In: money(i.accountingResultCents), reintegrationsIn: listOf(i.boxes, l.reintegrations), deductionsIn: listOf(i.boxes, l.deductions), ...carryAndDeficits(i) })
}
const fiscal2058A = (i: TaxResultInput) => {
  const l = A58.casesDesListes({})
  return A58.resultatFiscal({
    resultatComptableIn: money(i.accountingResultCents),
    ligneWbIn: one(i.boxes, 'WB'),
    chargesNonAdmisesIn: listOf(i.boxes, l.chargesNonAdmises),
    provisionsAmendesChargesFinancieresIn: listOf(i.boxes, l.provisionsAmendesChargesFinancieres),
    quotesPartsIn: listOf(i.boxes, l.quotesParts),
    autresReintegrationsIn: listOf(i.boxes, l.autresReintegrations),
    abattementsEtExonerationsIn: listOf(i.boxes, l.abattementsEtExonerations),
    autresDeductionsIn: listOf(i.boxes, l.autresDeductions),
    ...carryAndDeficits(i),
  })
}
const B33_LINES = '312 314 352 354 356 360 370 372'
const A58_LINES = 'WA XE XW K7 WR WS XF XH XI XJ ZL XL XN XO'

const movements = (opening: number[], increases: number[], decreases: number[]) => ({ debutIn: amounts(opening), augmentationsIn: amounts(increases), diminutionsIn: amounts(decreases) })
const totals = (r: { totalDebut: Money; totalAugmentations: Money; totalDiminutions: Money; totalFin: Money }, codes: string) => {
  const [a, b, c, d] = codes.split(' ')
  return { [a]: eur(r.totalDebut), [b]: eur(r.totalAugmentations), [c]: eur(r.totalDiminutions), [d]: eur(r.totalFin) }
}

const valeurAjoutee2033E = (b: Boxes) =>
  E33.valeurAjoutee({ chiffreDAffairesIn: list(b, '108 118 119'), autresProduitsIn: list(b, '115 143 113 111 153'), chargesIn: list(b, '121 145 125 310 133 148 128 135 150'), ligne117In: one(b, '117') })
const valeurAjoutee2059E = (b: Boxes) =>
  E59.valeurAjoutee({ chiffreDAffairesIn: list(b, 'OA OK OL'), autresProduitsIn: list(b, 'OH OE OF OD XT'), chargesIn: list(b, 'ON OQ OR OS OZ OW OU O9 OY'), ligneSaIn: one(b, 'SA') })

const T2050_GROSS = 'AB CX AF AH AJ AL AN AP AR AT AV CS CU BB BD BF BH'
const T2050_DEPRECIATION = 'AC CQ AG AI AK AM AO AQ AS AU AW CT CV BC BE BG BI'
const bilan2050 = (b: Boxes) =>
  T2050.bilanActif({
    ligneAaIn: one(b, 'AA'),
    actifImmobiliseBrutIn: list(b, T2050_GROSS),
    actifImmobiliseAmortissementsIn: list(b, T2050_DEPRECIATION),
    actifCirculantBrutIn: list(b, 'BL BN BP BR BT BV BX BZ CB CD CF CH'),
    actifCirculantAmortissementsIn: list(b, 'BM BO BQ BS BU BW BY CA CC CE CG CI'),
    ...inputs('CW CM CN', b),
  } as never)
const bilan2051 = (b: Boxes, netAssetsCents: number) =>
  T2051.bilanPassif({
    capitauxPropresIn: list(b, 'DA DB DC DD DE DF DG DH DI DJ DK'),
    autresFondsPropresIn: list(b, 'DM DN'),
    provisionsIn: list(b, 'DP DQ'),
    dettesIn: list(b, 'DS DT DU DV D1 DW DX DY DZ EA EB'),
    ligneEdIn: one(b, 'ED'),
    totalNetActifIn: money(netAssetsCents),
  })
const compte2052 = (b: Boxes) => {
  const l = T2052.casesDesListes({})
  return T2052.compteDeResultat({
    ventesFranceIn: listOf(b, l.ventesFrance),
    ventesExportIn: listOf(b, l.ventesExport),
    autresProduitsDExploitationIn: listOf(b, l.autresProduitsDExploitation),
    chargesDExploitationIn: listOf(b, l.chargesDExploitation),
    ligneGhIn: one(b, 'GH'),
    ligneGiIn: one(b, 'GI'),
    produitsFinanciersIn: listOf(b, l.produitsFinanciers),
    chargesFinancieresIn: listOf(b, l.chargesFinancieres),
  })
}
const resultat2053 = (b: Boxes) => T2053.beneficeOuPerte(inputs('FR GH GP GF GI GU HD HH HJ HK', b) as never)

/** A table of the 2050 liasse, 2033-A or 2033-B: its boxes in the order of the form, its result formulas and the box of the result of the year. */
const table = (r: {
  cases: readonly { caseDuTableau: { tag: string }; colonne: { tag: string }; role: { tag: string } }[]
  formules: readonly { caseDuTableau: { tag: string }; termes: readonly { caseDuTableau: { tag: string }; retranche: boolean }[] }[]
}) => ({
  boxes: r.cases.map((c) => code(c.caseDuTableau)),
  /** Without the "dont" boxes, which enter no total. */
  body: r.cases.filter((c) => c.role.tag !== 'Dont').map((c) => code(c.caseDuTableau)),
  column: (column: string) => r.cases.filter((c) => c.colonne.tag === column).map((c) => code(c.caseDuTableau)),
  formula: (box: string) => {
    const f = r.formules.find((x) => code(x.caseDuTableau) === box)
    if (!f) throw new Error(`no formula for ${box}`)
    return { box, plus: f.termes.filter((t) => !t.retranche).map((t) => code(t.caseDuTableau)), minus: f.termes.filter((t) => t.retranche).map((t) => code(t.caseDuTableau)) }
  },
})

// 2054-SD: lines in the order of the form (total I and II; terrains to avances et acomptes; the four financial lines).
const T2054_COLUMNS = {
  Debut: ['CZ KD', 'KG KJ KM KP KS KV KY LB LE LH LK', '8G 8U 1P 1T'],
  Reevaluations: ['D8 KE', 'KH KK KN KQ KT KW KZ LC LF LI LL', '8M 8V 1R 1U'],
  Acquisitions: ['D9 KF', 'KI KL KO KR KU KX LA LD LG LJ LM', '8T 8W 1S 1V'],
  Virements: ['IN IO', 'IP IQ IR IS IT IU IV IW IX MY NC', 'IZ I0 I1 I2'],
  Cessions: ['C0 LV', 'LX MA MD MG MJ MM MP MS MV MZ ND', '0U 0X 2B 2E'],
  Origine: ['D7 1X', 'LZ MC MF MI ML MO MR MU MX NB NF', '0W 0Z 2D 2G'],
} as const
const T2054_CLOSING = ['D0 LW', 'LY MB ME MH MK MN MQ MT MW NA NE', 'M7 0Y 2C 2F'] as const
const immobilisations2054 = (b: Boxes) => {
  const input: Record<string, Money[]> = {}
  for (const [column, groups] of Object.entries(T2054_COLUMNS)) {
    ;(['incorporelles', 'corporelles', 'financieres'] as const).forEach((g, i) => (input[`${g}${column}In`] = list(b, groups[i])))
  }
  const r = T2054.immobilisations(input as never)
  const [t3, t4] = [r.corporelles, r.financieres]
  return {
    lines: {
      ...keyed(T2054_CLOSING[0], r.incorporelles.fin),
      ...keyed(T2054_CLOSING[1], t3.fin),
      ...keyed(T2054_CLOSING[2], t4.fin),
      LN: eur(t3.totalDebut), LO: eur(t3.totalReevaluations), LP: eur(t3.totalAcquisitions), IY: eur(t3.totalVirements), NG: eur(t3.totalCessions), NH: eur(t3.totalFin), NI: eur(t3.totalOrigine),
      LQ: eur(t4.totalDebut), LR: eur(t4.totalReevaluations), LS: eur(t4.totalAcquisitions), I3: eur(t4.totalVirements), NJ: eur(t4.totalCessions), NK: eur(t4.totalFin), '2H': eur(t4.totalOrigine),
      ...lines(r, '0G 0H 0J I4 0K 0L 0M'),
    } as Record<string, number>,
    negativeValue: r.valeurNegative,
  }
}

const amortissements2055 = (b: Boxes) => {
  const r = T2055.amortissementsTechniques({
    incorporellesDebutIn: list(b, 'CY RE PE'),
    incorporellesDotationsIn: list(b, 'EL RF PF'),
    incorporellesDiminutionsIn: list(b, 'EM RI PG'),
    corporellesDebutIn: list(b, 'PI PM PR PV PZ QD QH QL QP'),
    corporellesDotationsIn: list(b, 'PJ PN PS PW QA QE QI QM QR'),
    corporellesDiminutionsIn: list(b, 'PK PO PT PX QB QF QJ QN QS'),
  })
  const [t1, t2] = [r.incorporelles, r.corporelles]
  return {
    lines: {
      ...keyed('EN RJ PH', t1.fin),
      ...keyed('PL PQ PU PY QC QG QK QO QT', t2.fin),
      RK: eur(t1.totalDebut), RM: eur(t1.totalDotations), RN: eur(t1.totalDiminutions), RO: eur(t1.totalFin),
      QU: eur(t2.totalDebut), QV: eur(t2.totalDotations), QW: eur(t2.totalDiminutions), QX: eur(t2.totalFin),
      ...lines(r, '0N 0P 0Q 0R'),
    },
    negativeAmount: r.montantNegatif,
  }
}

// 2055-SD cadre B, by column (dotations 1 to 3, reprises 4 to 6, net movement), lines in the order of the form.
const T2055B_INTANGIBLE = ['M9 N1 N2 N3 N4 N5 N6', 'RP RQ RR RS RT RU RV', 'N7 N8 P6 P7 P8 P9 Q1']
const T2055B_TANGIBLE = ['Q2 Q3 Q4 Q5 Q6 Q7 Q8', 'Q9 R1 R2 R3 R4 R5 R6', 'R7 R8 R9 S1 S2 S3 S4', 'S5 S6 S7 S8 S9 T1 T2', 'T3 T4 T5 T6 T7 T8 T9', 'U1 U2 U3 U4 U5 U6 U7', 'U8 U9 V1 V2 V3 V4 V5', 'V6 V7 V8 V9 W1 W2 W3', 'W4 W5 W6 W7 W8 W9 X1']
/** The boxes of column `k` (0 to 6) of a group of lines. */
const columnOf = (group: string[], k: number) => group.map((line) => line.split(' ')[k]).join(' ')
const derogatoires2055 = (b: Boxes, provisions2056?: { TM: number; TN: number }) => {
  const [i, t] = [T2055B_INTANGIBLE, T2055B_TANGIBLE]
  const r = T2055.amortissementsDerogatoires({
    incorporellesDotationsDureeIn: list(b, columnOf(i, 0)),
    incorporellesDotationsDegressifIn: list(b, columnOf(i, 1)),
    incorporellesDotationsExceptionnelIn: list(b, columnOf(i, 2)),
    incorporellesReprisesDureeIn: list(b, columnOf(i, 3)),
    incorporellesReprisesDegressifIn: list(b, columnOf(i, 4)),
    incorporellesReprisesExceptionnelIn: list(b, columnOf(i, 5)),
    corporellesDotationsDureeIn: list(b, columnOf(t, 0)),
    corporellesDotationsDegressifIn: list(b, columnOf(t, 1)),
    corporellesDotationsExceptionnelIn: list(b, columnOf(t, 2)),
    corporellesReprisesDureeIn: list(b, columnOf(t, 3)),
    corporellesReprisesDegressifIn: list(b, columnOf(t, 4)),
    corporellesReprisesExceptionnelIn: list(b, columnOf(t, 5)),
    ligneNlIn: one(b, 'NL'),
    ligneNmIn: one(b, 'NM'),
    ligneTmIn: money(provisions2056?.TM ?? 0),
    ligneTnIn: money(provisions2056?.TN ?? 0),
  })
  const [t1, t2] = [r.incorporelles, r.corporelles]
  return {
    lines: {
      ...keyed(columnOf(i, 6), t1.mouvementsNets),
      ...keyed(columnOf(t, 6), t2.mouvementsNets),
      RW: eur(t1.totalDotationsDuree), RX: eur(t1.totalDotationsDegressif), RY: eur(t1.totalDotationsExceptionnel),
      RZ: eur(t1.totalReprisesDuree), SB: eur(t1.totalReprisesDegressif), SC: eur(t1.totalReprisesExceptionnel), SD: eur(t1.totalMouvementNet),
      X2: eur(t2.totalDotationsDuree), X3: eur(t2.totalDotationsDegressif), X4: eur(t2.totalDotationsExceptionnel),
      X5: eur(t2.totalReprisesDuree), X6: eur(t2.totalReprisesDegressif), X7: eur(t2.totalReprisesExceptionnel), X8: eur(t2.totalMouvementNet),
      ...lines(r, 'NO NP NQ NR NS NT NU NV NW NY NZ'),
    },
    matches2056: r.concordeAvecLe2056,
  }
}

const T2056_GROUPS = {
  reglementees: ['3T 3U 3V 3X IJ 3Y', 'TA TD TG TM IK TP', 'TB TE TH TN IL TQ', 'TC TF TI TO IM TR'],
  risques: ['4A 4E 4N 4T 4X 5B 5F EO 5R 5V', '4B 4F 4P 4U 4Y 5C 5H EP 5S 5W', '4C 4G 4R 4V 4Z 5D 5J EQ 5T 5X', '4D 4H 4S 4W 5A 5E 5K ER 5U 5Y'],
  depreciations: ['6A 6E 02 9U 06 6N 6T 6X', '6B 6F 03 9V 07 6P 6U 6Y', '6C 6G 04 9W 08 6R 6V 6Z', '6D 6H 05 9X 09 6S 6W 7A'],
} as const
const provisions2056 = (b: Boxes) => {
  const g = T2056_GROUPS
  const r = T2056.provisionsInscritesAuBilan({
    reglementeesDebutIn: list(b, g.reglementees[0]),
    reglementeesDotationsIn: list(b, g.reglementees[1]),
    reglementeesReprisesIn: list(b, g.reglementees[2]),
    risquesDebutIn: list(b, g.risques[0]),
    risquesDotationsIn: list(b, g.risques[1]),
    risquesReprisesIn: list(b, g.risques[2]),
    depreciationsDebutIn: list(b, g.depreciations[0]),
    depreciationsDotationsIn: list(b, g.depreciations[1]),
    depreciationsReprisesIn: list(b, g.depreciations[2]),
    ...inputs('D3 D4 D5 UE UG UJ UF UH UK', b),
  } as never)
  const [t1, t2, t3] = [r.reglementees, r.risques, r.depreciations]
  return {
    lines: {
      ...keyed(g.reglementees[3], t1.fin),
      ...keyed(g.risques[3], t2.fin),
      ...keyed(g.depreciations[3], t3.fin),
      D6: eur(r.ligneD6),
      '3Z': eur(t1.totalDebut), TS: eur(t1.totalDotations), TT: eur(t1.totalReprises), TU: eur(t1.totalFin),
      '5Z': eur(t2.totalDebut), TV: eur(t2.totalDotations), TW: eur(t2.totalReprises), TX: eur(t2.totalFin),
      '7B': eur(t3.totalDebut), TY: eur(t3.totalDotations), TZ: eur(t3.totalReprises), UA: eur(t3.totalFin),
      ...lines(r, '7C UB UC UD'),
    },
    dotationsSplit: r.dotationsVentilees,
    reprisesSplit: r.reprisesVentilees,
    negativeAmount: r.montantNegatif,
  }
}

const T2057_RECEIVABLES = 'UL UP UT VA UX Z1 UY UZ VM VB VN VP VC VR VS'
const T2057_DEBTS = '7Y 7Z VG VH 8A 8B 8C 8D 8E VW VX VQ 8J VI 8K Z2 8L'

const capital = (r: { aLister: readonly boolean[] }, holders: bigint, shares: bigint) => ({ totalHolders: int(holders), totalShares: int(shares), listed: [...r.aLister] })

describe('millésimes and sources', () => {
  it('gives the form and the notice each table is read from', () => {
    expect(B33.formulaire.url).toBe('https://www.impots.gouv.fr/sites/default/files/formulaires/2033-sd/2026/2033-sd_5394.pdf')
    expect(B33.formulaire.noticeUrl).toBe('https://www.impots.gouv.fr/sites/default/files/formulaires/2033-sd/2026/2033-sd_5395.pdf')
    expect(A58.formulaire.noticeUrl).toContain('2032-not-sd_5323.pdf')
    expect(Bis2065.formulaire.url).toContain('2065-sd_5381.pdf')
    expect(D2065_25.formulaire.url).toContain('2065-sd_4994.pdf')
  })
})

describe('2033-A-SD and 2033-B-SD', () => {
  it('totals the simplified balance sheet and says whether it balances', () => {
    const r = bilan2033A(A33, { '028': 5_000_040, '030': 2_000_060, '068': 2_100_000, '070': 100_000, '084': 1_000_000, '120': 1_000_000, '126': 100_000, '132': 400_000, '136': 1_499_900, '154': 200_000, '156': 2_000_000, '166': 500_000, '172': 300_000 })
    expect(lines(r, '044 048 096 098 110 112 142 176 180')).toEqual({ '044': 50_000, '048': 20_001, '096': 31_000, '098': 1_000, '110': 81_000, '112': 21_001, '142': 29_999, '176': 28_000, '180': 59_999 })
    expect([eur(r.netTotalI), eur(r.netTotalIi), eur(r.netTotalGeneral), r.equilibre]).toEqual([29_999, 30_000, 59_999, true])
    const big = bilan2033A(A33, { '010': TWO_POW_31 + 50, '120': TWO_POW_31 })
    expect(big.equilibre).toBe(false)
    expect(eur(big.ligne110)).toBe(21_474_837)
  })

  it('rounds each line of the income statement before the totals', () => {
    const r = comptable2033B({ '210': 10_000_040, '218': 5_000_050, '234': 6_000_000, '242': 2_000_049, '244': 100_000, '250': 3_000_000, '252': 1_200_000, '254': 500_000, '280': 10_000, '294': 60_000, '306': 300_000 })
    expect(lines(r, '232 264 270 310')).toEqual({ '232': 150_001, '264': 128_000, '270': 22_001, '310': 18_501 })
  })

  it('goes from the accounting result to the tax result and imputes earlier deficits', () => {
    const r = fiscal2033B({ accountingResultCents: 1_850_100, boxes: { '324': 300_000, '330': 50_000, '350': 100_000 }, earlierDeficitsCents: 500_000 })
    expect(lines(r, B33_LINES)).toEqual({ '312': 18_501, '314': 0, '352': 21_001, '354': 0, '356': 0, '360': 5_000, '370': 16_001, '372': 0 })
  })

  it('caps the imputation at 1 000 000 € plus half of the profit above', () => {
    const r = fiscal2033B({ accountingResultCents: 31_000_000 * EUR, earlierDeficitsCents: 40_000_000 * EUR })
    expect(cents(r.plafondImputation)).toBe(16_000_000 * EUR)
    expect(lines(r, B33_LINES)).toMatchObject({ '352': 31_000_000, '360': 16_000_000, '370': 15_000_000 })
    expect(eur(fiscal2033B({ accountingResultCents: 1_000_000 * EUR, earlierDeficitsCents: 2_000_000 * EUR }).ligne370)).toBe(0)
    // 1 000 001 €: ceiling of 1 000 000,50 €, rounded like every amount of the table.
    const edge = fiscal2033B({ accountingResultCents: 1_000_001 * EUR, earlierDeficitsCents: 2_000_000 * EUR })
    expect(cents(edge.plafondImputation)).toBe(100_000_050)
    expect(lines(edge, B33_LINES)).toMatchObject({ '360': 1_000_001, '370': 0 })
  })

  it('caps the carry-back at the deficit, the previous profit and 1 000 000 €', () => {
    const r = fiscal2033B({ accountingResultCents: -50_000 * EUR, carryBackRequestedCents: 80_000 * EUR, previousYearProfitCents: 30_000 * EUR, earlierDeficitsCents: 10_000 * EUR })
    expect(lines(r, B33_LINES)).toMatchObject({ '314': 50_000, '354': 50_000, '356': 30_000, '360': 0, '370': 0, '372': 20_000 })
    expect(eur(r.plafondReportEnArriere)).toBe(30_000)
    const big = fiscal2033B({ accountingResultCents: -3_000_000 * EUR, carryBackRequestedCents: 3_000_000 * EUR, previousYearProfitCents: 5_000_000 * EUR })
    expect(lines(big, B33_LINES)).toMatchObject({ '356': 1_000_000, '372': 2_000_000 })
    expect(eur(fiscal2033B({ accountingResultCents: -50_000 * EUR, carryBackRequestedCents: 20_000 * EUR, previousYearProfitCents: 30_000 * EUR }).ligne356)).toBe(20_000)
  })
})

describe('2033-C-SD to 2033-G-SD', () => {
  it('totals the fixed assets, the depreciation and the provisions', () => {
    expect(totals(C33.immobilisations(movements([0, 500_000, 4_000_050, 150_000], [0, 0, 30_000_000 * EUR, 0], [0, 0, 1_200_050, 0])), '490 492 494 496')).toEqual({ '490': 46_501, '492': 30_000_000, '494': 12_001, '496': 30_034_500 })
    expect(totals(C33.amortissements(movements([100_000, 800_000], [100_000, 400_000], [0, 600_000])), '570 572 574 576')).toEqual({ '570': 9_000, '572': 5_000, '574': 6_000, '576': 8_000 })
    expect(totals(D33.provisions(movements([500_000, 200_040], [100_000, 50_050], [500_000, 0])), '680 682 684 686')).toEqual({ '680': 7_000, '682': 1_501, '684': 5_000, '686': 3_501 })
    expect(lines(D33.amortissementsDerogatoires({ dotationsIn: amounts([120_000, 30_000]), reprisesIn: amounts([40_000]) }), '770 775')).toEqual({ '770': 1_500, '775': 400 })
    expect(eur(D33.provisionsNonDeductibles({ dotationsIn: amounts([100_050, 22_000_000 * EUR]) }).ligne780)).toBe(22_001_001)
  })

  it('computes the residual value and the totals of the gains and losses', () => {
    type Disposal = { assetValueCents: number; depreciationCents: number; salePriceCents: number; shortTermCents?: number; longTerm19Cents?: number; longTerm15Cents?: number; longTerm0Cents?: number }
    const gains = (disposals: Disposal[], b: Boxes = {}) =>
      C33.plusValues({
        valeursDActifIn: amounts(disposals.map((d) => d.assetValueCents)),
        amortissementsIn: amounts(disposals.map((d) => d.depreciationCents)),
        prixDeCessionIn: amounts(disposals.map((d) => d.salePriceCents)),
        courtTermeIn: amounts(disposals.map((d) => d.shortTermCents)),
        longTerme19In: amounts(disposals.map((d) => d.longTerm19Cents)),
        longTerme15In: amounts(disposals.map((d) => d.longTerm15Cents)),
        longTerme0In: amounts(disposals.map((d) => d.longTerm0Cents)),
        ...inputs('590 594 595', b),
      } as never)
    const r = gains(
      [
        { assetValueCents: 1_200_000, depreciationCents: 600_000, salePriceCents: 750_000, shortTermCents: 150_000 },
        { assetValueCents: 1_000_000, depreciationCents: 0, salePriceCents: 900_000, longTerm0Cents: -100_000 },
      ],
      { '590': 20_000 },
    )
    expect(lines(r, '578 580 582 584 586 581 587 589 596 597 599')).toEqual({ '578': 22_000, '580': 6_000, '582': 16_000, '584': 16_500, '586': 1_500, '581': 0, '587': 0, '589': -1_000, '596': 1_700, '597': 0, '599': -1_000 })
    expect([eur(r.plusOuMoinsValue), r.ventilationComplete]).toEqual([500, true])
    expect(gains([{ assetValueCents: 100_000, depreciationCents: 0, salePriceCents: 150_000 }]).ventilationComplete).toBe(false)
  })

  it('follows the deficits carried forward', () => {
    const deficits = (b: Boxes) => D33.deficitsReportables({ ligne982In: one(b, '982'), ligne982BisIn: one(b, '982 bis'), ligne983In: one(b, '983'), ligne860In: one(b, '860') })
    const r = deficits({ '982': 40_000_000 * EUR, '983': 16_000_000 * EUR })
    expect(lines(r, '984 870')).toEqual({ '984': 24_000_000, '870': 24_000_000 })
    expect(r.imputationExcessive).toBe(false)
    expect(lines(deficits({ '982': 1_000_000, '982 bis': 250_000, '860': 2_000_000 }), '984 870')).toEqual({ '984': 12_500, '870': 32_500 })
    expect(deficits({ '982': 100_000, '983': 150_000 }).imputationExcessive).toBe(true)
  })

  it('computes the value added and the 152 500 € threshold', () => {
    const r = valeurAjoutee2033E({ '108': 15_000_050, '113': 200_000, '121': 6_000_000, '125': 2_000_049, '310': 600_000, '117': 6_600_100 })
    expect(lines(r, '106 144 152 137')).toEqual({ '106': 150_001, '144': 2_000, '152': 86_000, '137': 66_001 })
    expect([eur(r.reportCadreC), r.depot1330Cvae]).toEqual([66_001, false])
    expect(valeurAjoutee2033E({ '108': 152_500 * EUR }).depot1330Cvae).toBe(false)
    expect(valeurAjoutee2033E({ '108': 152_501 * EUR }).depot1330Cvae).toBe(true)
    const loss = valeurAjoutee2033E({ '108': 25_000_000 * EUR, '121': 30_000_000 * EUR, '117': -5_000_000 * EUR })
    expect([eur(loss.ligne137), eur(loss.reportCadreC)]).toEqual([-5_000_000, 0])
  })

  it('totals the capital and lists the holdings of 10 % at least', () => {
    const f = (legalHolders: number, legalShares: number, naturalHolders: number, naturalShares: number, holdings: number[] = []) => {
      const r = F33.compositionDuCapital({ ligne901In: integer(legalHolders), ligne902In: integer(legalShares), ligne903In: integer(naturalHolders), ligne904In: integer(naturalShares), detentionsIn: holdings.map(holding) })
      return capital(r, r.ligne905, r.ligne906)
    }
    expect(f(1, 600, 2, 400, [6_000, 3_001, 999])).toEqual({ totalHolders: 3, totalShares: 1_000, listed: [true, true, false] })
    expect(f(0, 0, 1, 3_000_000_000).totalShares).toBe(3_000_000_000)
    const g = G33.filialesEtParticipations({ detentionsIn: [10_000, 1_000, 999].map(holding) })
    expect([[...g.aDeclarer], int(g.ligne905)]).toEqual([[true, true, false], 2])
  })
})

describe('2050-SD to 2053-SD', () => {
  it('totals the balance sheet', () => {
    const assets = bilan2050({ AP: 3_000_000_040, AQ: 500_000_060, BX: 2_100_000, BY: 100_000, CW: 50_000 })
    expect(lines(assets, 'BJ BK CJ CK CO 1A')).toEqual({ BJ: 30_000_000, BK: 5_000_001, CJ: 21_000, CK: 1_000, CO: 30_021_500, '1A': 5_001_001 })
    expect(eur(assets.netTotalGeneral)).toBe(25_020_499)
    const liabilities = bilan2051({ DA: 20_000_000 * EUR, DD: 2_000_000 * EUR, DI: 1_020_499 * EUR, DP: 100_000 * EUR, DU: 1_500_000 * EUR, DX: 300_000 * EUR, DY: 100_000 * EUR }, cents(assets.netTotalGeneral))
    expect(lines(liabilities, 'DL DO DR EC EE')).toEqual({ DL: 23_020_499, DO: 0, DR: 100_000, EC: 1_900_000, EE: 25_020_499 })
    expect(liabilities.equilibre).toBe(true)
    expect(bilan2051({ DA: 100_000 }, 100_100).equilibre).toBe(false)
  })

  it('totals the income statement', () => {
    const r = compte2052({ FA: 2_500_000_040, FB: 100_000_050, FG: 50_000_000, FO: 1_000_000, F1: 750_000, FS: 1_500_000_000, FW: 200_000_000, FX: 10_000_000, FY: 300_000_000, FZ: 120_000_000, GA: 40_000_000, G1: 600_000, GL: 100_000, GR: 6_000_000 })
    const [FC, FF, FI] = r.totauxDesVentes.map(eur)
    expect({ FC, FF, FI, ...lines(r, 'FJ FK FL FR GF GG GP GU GV GW') }).toEqual({ FC: 26_000_001, FF: 0, FI: 500_000, FJ: 25_500_000, FK: 1_000_001, FL: 26_500_001, FR: 26_517_501, GF: 21_706_000, GG: 4_811_501, GP: 1_000, GU: 60_000, GV: -59_000, GW: 4_752_501 })
    const end = resultat2053({ FR: 26_517_501 * EUR, GP: 1_000 * EUR, GF: 21_706_000 * EUR, GU: 60_000 * EUR, HD: 2_000 * EUR, HH: 12_000 * EUR, HK: 1_180_000 * EUR })
    expect(lines(end, 'HI HL HM HN')).toEqual({ HI: -10_000, HL: 26_520_501, HM: 22_958_000, HN: 3_562_501 })
    expect(eur(resultat2053({ FR: 100_000 * EUR, GF: 140_000 * EUR, GU: 50_050 }).ligneHn)).toBe(-40_501)
  })
})

describe('result boxes and box lists of 2050-SD to 2053-SD, 2033-A-SD and 2033-B-SD', () => {
  const modules = {
    2025: { T2050: T2050_25, T2051: T2051_25, T2052: T2052_25, T2053: T2053_25, A33: A33_25, B33: B33_25 },
    2026: { T2050, T2051, T2052, T2053, A33, B33 },
  } as const
  it.each([2025, 2026] as const)('names the box of each result (%i)', (y) => {
    const t = modules[y]
    expect(code(t.T2051.resultatDeLExercice({}).case__1)).toBe('DI')
    expect(code(t.A33.resultatDeLExercice({}).ligne)).toBe('136')
    const t52 = table(t.T2052.casesDuTableau({}))
    expect(t52.formula('GG')).toEqual({ box: 'GG', plus: ['FR'], minus: ['GF'] })
    expect(t52.formula('GV')).toEqual({ box: 'GV', plus: ['GP'], minus: ['GU'] })
    expect(t52.formula('GW').box).toBe('GW')
    // 2053-SD: « 4 – RÉSULTAT EXCEPTIONNEL (VII – VIII) | HI », the totals HL and HM, « 5 – BÉNÉFICE OU PERTE | HN ».
    const c53 = t.T2053.casesDuTableau({})
    const roles = Object.fromEntries(c53.cases.map((c) => [code(c.caseDuTableau), c.role.tag]))
    expect([roles.HI, roles.HL, roles.HM, roles.HN]).toEqual(['Resultat', 'Total', 'Total', 'ResultatDeLExercice'])
    expect(table(c53).formula('HI')).toEqual({ box: 'HI', plus: ['HD'], minus: ['HH'] })
    expect(table(c53).formula('HN')).toEqual({ box: 'HN', plus: ['HL'], minus: ['HM'] })
    const t33 = table(t.B33.casesDuTableau({}))
    expect(t33.formula('270')).toEqual({ box: '270', plus: ['232'], minus: ['264'] })
    expect(t33.formula('310').box).toBe('310')
  })

  it('lists the boxes of each millésime', () => {
    const b50 = (y: 2025 | 2026) => table(modules[y].T2050.casesDuTableau({}))
    expect(b50(2025).column('Brut')).toContain('AX')
    expect(b50(2026).boxes).not.toContain('AX')
    expect(b50(2026).column('Brut')).toHaveLength(36)
    expect(b50(2026).column('AmortissementsEtDepreciations')).toHaveLength(32)
    const b51 = (y: 2025 | 2026) => table(modules[y].T2051.casesDuTableau({})).boxes
    expect(b51(2026)).toContain('D1')
    expect(b51(2025)).not.toContain('D1')
    expect(table(T2051.casesDuTableau({})).body).toHaveLength(32)
    const b52 = (y: 2025 | 2026) => table(modules[y].T2052.casesDuTableau({})).boxes
    expect(b52(2026)).toEqual(expect.arrayContaining(['F1', 'G1', 'G2', 'G3', 'GG', 'GV', 'GW']))
    expect(b52(2025)).not.toContain('F1')
    expect(table(T2053_25.casesDuTableau({})).boxes).toContain('HA')
    expect(table(T2053.casesDuTableau({})).boxes).toEqual(['HD', 'HH', 'HI', 'HJ', 'HK', 'HL', 'HM', 'HN'])
    expect(table(A33.casesDuTableau({})).body).toHaveLength(50)
    expect(table(B33.casesDuTableau({})).body).toHaveLength(27)
  })
})

describe('2058-A-SD, 2058-B-SD and 2058-C-SD', () => {
  it('computes the sub-totals, the totals and the tax result', () => {
    const r = fiscal2058A({ accountingResultCents: 1_850_040, boxes: { WE: 120_000, WJ: 50_050, I7: 300_000, XG: 100_000 }, earlierDeficitsCents: 500_000 })
    expect(lines(r, A58_LINES)).toEqual({ WA: 18_500, XE: 1_200, XW: 501, K7: 0, WR: 23_201, WS: 0, XF: 0, XH: 1_000, XI: 22_201, XJ: 0, ZL: 0, XL: 5_000, XN: 17_201, XO: 0 })
  })

  it('adds WD, WE, WF, WG and RA into XE, WI, WJ, XX and XZ into XW, WL and L7 into K7', () => {
    const r = fiscal2058A({ accountingResultCents: 0, boxes: { WD: 100, WE: 200, WF: 300, WG: 400, RA: 500, WI: 1_000, WJ: 2_000, XX: 3_000, XZ: 4_000, WL: 10_000, L7: 20_000, WB: 100_000 } })
    expect(lines(r, A58_LINES)).toMatchObject({ XE: 15, XW: 100, K7: 300, WR: 1_415, XI: 1_415 })
  })

  it('adds the exemption boxes into XF and the deductions into total II', () => {
    const r = fiscal2058A({ accountingResultCents: -40_000 * EUR, boxes: { L2: 10_000 * EUR, '0V': 500 * EUR, XA: 1_000 * EUR }, carryBackRequestedCents: 80_000 * EUR, previousYearProfitCents: 30_000 * EUR })
    expect(lines(r, A58_LINES)).toMatchObject({ WS: 40_000, XF: 10_500, XH: 51_500, XJ: 51_500, ZL: 30_000, XL: 0, XN: 0, XO: 21_500 })
  })

  it('caps the imputation and the carry-back, above 2^31 cents too', () => {
    const r = fiscal2058A({ accountingResultCents: 31_000_000 * EUR, earlierDeficitsCents: 40_000_000 * EUR })
    expect(cents(r.plafondImputation)).toBe(16_000_000 * EUR)
    expect(lines(r, A58_LINES)).toMatchObject({ XI: 31_000_000, XL: 16_000_000, XN: 15_000_000 })
    expect(lines(fiscal2058A({ accountingResultCents: 1_000_001 * EUR, earlierDeficitsCents: 2_000_000 * EUR }), A58_LINES)).toMatchObject({ XL: 1_000_001, XN: 0 })
    expect(lines(fiscal2058A({ accountingResultCents: -3_000_000 * EUR, carryBackRequestedCents: 3_000_000 * EUR, previousYearProfitCents: 5_000_000 * EUR }), A58_LINES)).toMatchObject({ ZL: 1_000_000, XO: 2_000_000 })
  })

  it('gives the same result as the 2033-B-SD on the same figures', () => {
    const normal = fiscal2058A({ accountingResultCents: 123_456_789, boxes: { I7: 4_000_050, WJ: 12_345, XG: 99_999 }, earlierDeficitsCents: 50_000_000 })
    const simplified = fiscal2033B({ accountingResultCents: 123_456_789, boxes: { '324': 4_000_050, '330': 12_345, '350': 99_999 }, earlierDeficitsCents: 50_000_000 })
    expect([normal.ligneXi, normal.ligneXl, normal.ligneXn]).toEqual([simplified.ligne352, simplified.ligne360, simplified.ligne370])
  })

  it('follows the deficits and totals the non-deductible provisions', () => {
    const deficits = (b: Boxes) => B58.suiviDesDeficits({ ligneK4In: one(b, 'K4'), ligneK4BisIn: one(b, 'K4 bis'), ligneXbIn: one(b, 'XB'), ligneXlIn: one(b, 'XL'), ligneXoIn: one(b, 'XO') })
    const r = deficits({ K4: 40_000_000 * EUR, XL: 16_000_000 * EUR })
    expect(lines(r, 'K5 K6 YJ YK')).toEqual({ K5: 16_000_000, K6: 24_000_000, YJ: 0, YK: 24_000_000 })
    expect(r.imputationExcessive).toBe(false)
    expect(lines(deficits({ K4: 1_000_000, 'K4 bis': 250_000, XB: 50_000, XO: 2_000_050 }), 'K5 K6 YJ YK')).toEqual({ K5: 500, K6: 12_000, YJ: 20_001, YK: 32_001 })
    expect(deficits({ K4: 100_000, XL: 150_000 }).imputationExcessive).toBe(true)
    const p = { '8X': 100_050, '9K': 22_000_000 * EUR, '8Y': 40_000 }
    const n = B58.provisionsNonDeductibles({ dotationsIn: list(p, 'ZV 8X 8Z 9B 9D 9F 9H 9K 9M 9P 9S'), reprisesIn: list(p, 'ZW 8Y 9A 9C 9E 9G 9J 9L 9N 9R 9T') })
    expect(lines(n, 'YN YO')).toEqual({ YN: 22_001_001, YO: 400 })
  })

  it('compares the origins and the allocations of the result', () => {
    const allocation = (b: Boxes) => C58.affectationDuResultat({ originesIn: list(b, '0C 0D 0E'), affectationsIn: list(b, 'ZB ZD ZE ZF ZG') })
    const r = allocation({ '0C': 2_000 * EUR, '0D': 30_000_000 * EUR, ZB: 1_500_000 * EUR, ZE: 20_000_000 * EUR, ZG: 8_502_000 * EUR })
    expect([lines(r, '0F ZH'), r.totauxEgaux]).toEqual([{ '0F': 30_002_000, ZH: 30_002_000 }, true])
    const off = allocation({ '0D': -500_000 })
    expect([lines(off, '0F ZH'), off.totauxEgaux]).toEqual([{ '0F': -5_000, ZH: 0 }, false])
    const d = { YT: 100_000, XQ: 1_200_050, SS: 300_000, ST: 800_049, YW: 70_000, '9Z': 130_000 }
    expect(lines(C58.detailDesPostes({ autresAchatsEtChargesExternesIn: list(d, 'YT XQ YU SS YV ST'), impotsEtTaxesIn: list(d, 'YW 9Z') }), 'ZJ YX')).toEqual({ ZJ: 24_001, YX: 2_000 })
  })
})

describe('2054-SD to 2057-SD', () => {
  it('closes each line of the fixed assets and totals the seven columns', () => {
    const r = immobilisations2054({
      KD: 5_000_000, KF: 1_000_000, LV: 500_000,
      KS: 8_000_000, KU: 3_500_000, MJ: 1_000_000, LH: 1_500_000, LJ: 2_000_000, MY: 1_500_000,
      '8U': 3 * MD, '0X': 500 * M, '1T': 120_050, '1V': 30_000,
    })
    expect(Object.keys(r.lines)).toHaveLength(38)
    expect(r.lines).toMatchObject({ D0: 0, LW: 55_000, MK: 105_000, NA: 20_000, '0Y': 2_500_000_000, '2F': 1_501 })
    expect(r.lines).toMatchObject({ LN: 95_000, LO: 0, LP: 55_000, IY: 15_000, NG: 10_000, NH: 125_000, NI: 0 })
    expect(r.lines).toMatchObject({ LQ: 3_000_001_201, LS: 300, I3: 0, NJ: 500_000_000, NK: 2_500_001_501 })
    expect(r.lines).toMatchObject({ '0G': 3_000_146_201, '0H': 0, '0J': 65_300, I4: 15_000, '0K': 500_015_000, '0L': 2_500_181_501, '0M': 0 })
    expect(r.lines['0L']).toBe(r.lines['0G'] + r.lines['0H'] + r.lines['0J'] - r.lines.I4 - r.lines['0K'])
    expect(r.negativeValue).toBe(false)
    const out = immobilisations2054({ KY: 100_000, MP: 150_000, MR: 100_000 })
    expect(out.lines).toMatchObject({ MQ: -500, NH: -500, NI: 1_000, '0M': 1_000 })
    expect(out.negativeValue).toBe(true)
  })

  it('follows the revaluation gaps and the special provision of the 2054 bis', () => {
    type Row = { grossIncreaseCents: number; depreciationIncreaseCents?: number; extraDepreciationCents?: number; residualFractionCents?: number; previousCumulativeCents?: number }
    const rows: Row[] = [
      { grossIncreaseCents: 40 * M, depreciationIncreaseCents: 10 * M, extraDepreciationCents: M, previousCumulativeCents: 12 * M },
      { grossIncreaseCents: 10_000_050, depreciationIncreaseCents: 4_000_000, extraDepreciationCents: 500_000, residualFractionCents: 1_500_100, previousCumulativeCents: 4_000_000 },
      { grossIncreaseCents: 100_000, previousCumulativeCents: 120_000 },
    ]
    const r = Bis2054.ecartsDeReevaluation({
      augmentationsDuBrutIn: amounts(rows.map((x) => x.grossIncreaseCents)),
      augmentationsDesAmortissementsIn: amounts(rows.map((x) => x.depreciationIncreaseCents)),
      supplementsDAmortissementIn: amounts(rows.map((x) => x.extraDepreciationCents)),
      fractionsResiduellesIn: amounts(rows.map((x) => x.residualFractionCents)),
      cumulsPrecedentsIn: amounts(rows.map((x) => x.previousCumulativeCents)),
    })
    expect(r.ecarts.map((gap, i) => ({ gap: eur(gap), cumulative: eur(r.cumulsFin[i]), specialProvision: eur(r.provisionsSpeciales[i]) }))).toEqual([
      { gap: 30_000_000, cumulative: 13_000_000, specialProvision: 17_000_000 },
      { gap: 60_001, cumulative: 60_001, specialProvision: 0 },
      { gap: 1_000, cumulative: 1_200, specialProvision: -200 },
    ])
    expect([r.totalColonne1, r.totalColonne2, r.totalColonne3, r.totalColonne4, r.totalColonne5, r.totalColonne6].map(eur)).toEqual([40_101_001, 10_040_000, 1_005_000, 15_001, 13_061_201, 16_999_800])
    expect(r.provisionNegative).toBe(true)
    const imputed = (ligne1: number, col3: number, col4: number, deficit: number, provision: number) =>
      lines(Bis2054.deficitsImputesSurLaProvisionSpeciale({ ligne1In: money(ligne1), totalColonne3In: money(col3), totalColonne4In: money(col4), deficitImputeIn: money(deficit), provisionALImputationIn: money(provision) }), '2 3')
    expect(imputed(3_400_000 * EUR, 1_005_000 * EUR, 15_001 * EUR, 6 * M, 30 * M)).toEqual({ '2': 204_000, '3': 3_196_000 })
    expect(imputed(0, 100_000, 0, 0, 0)).toEqual({ '2': 0, '3': 0 })
  })

  it('closes the depreciation of cadre A of the 2055', () => {
    const r = amortissements2055({ RE: 1_000_000, RF: 200_000, PE: 3_000_050, PF: 1_000_000, PG: 500_000, PM: 25 * M, PN: 1_250_000 * EUR, QH: 4_000_000, QI: 800_049, QJ: 4_800_000 })
    expect(Object.keys(r.lines)).toHaveLength(24)
    expect(r.lines).toMatchObject({ EN: 0, RJ: 12_000, PH: 35_001, RK: 40_001, RM: 12_000, RN: 5_000, RO: 47_001 })
    expect(r.lines).toMatchObject({ PQ: 26_250_000, QK: 0, QU: 25_040_000, QV: 1_258_000, QW: 48_000, QX: 26_250_000 })
    expect(r.lines).toMatchObject({ '0N': 25_080_001, '0P': 1_270_000, '0Q': 53_000, '0R': 26_297_001 })
    expect(r.negativeAmount).toBe(false)
    expect(amortissements2055({ QD: 100_000, QF: 130_000 })).toMatchObject({ lines: { QG: -300, '0R': -300 }, negativeAmount: true })
  })

  it('nets the derogatory depreciation of cadre B and compares it with the 2056', () => {
    const boxes = { P9: 1_200_050, Q9: 500_000, T4: 30 * M, T7: 4 * M, NL: 2_000_000 }
    const r = derogatoires2055(boxes, { TM: 30_025_000 * EUR, TN: 4_012_001 * EUR })
    expect(Object.keys(r.lines)).toHaveLength(37)
    expect(r.lines).toMatchObject({ Q1: -12_001, SC: 12_001, SD: -12_001, R6: 5_000, T9: 26_000_000, X2: 5_000, X3: 30_000_000, X6: 4_000_000, X8: 26_005_000 })
    expect(r.lines).toMatchObject({ NO: 20_000, NP: 25_000, NQ: 30_000_000, NR: 0, NS: 0, NT: 4_000_000, NU: 12_001, NV: 26_012_999, NW: 30_025_000, NY: 4_012_001, NZ: 26_012_999 })
    expect(r.matches2056).toBe(true)
    expect(derogatoires2055(boxes, { TM: 30 * M, TN: 0 }).matches2056).toBe(false)
    expect(derogatoires2055({ NM: 300_000 }).lines).toMatchObject({ NO: -3_000, NS: 3_000, NV: -3_000, NY: 3_000, NZ: -3_000 })
  })

  it('names the columns of cadre B and the boxes of the acquisition costs (NL allowance, NM reversal)', () => {
    const columns = [1, 2, 3, 4, 5, 6].map((column) => {
      const c = T2055.colonnesDuCadreB({ colonneIn: integer(column) })
      return [column, c.mouvement.tag, c.origine.tag]
    })
    expect(columns).toEqual([
      [1, 'Dotation', 'DifferentielDeDureeEtAutres'],
      [2, 'Dotation', 'ModeDegressif'],
      [3, 'Dotation', 'AmortissementFiscalExceptionnel'],
      [4, 'Reprise', 'DifferentielDeDureeEtAutres'],
      [5, 'Reprise', 'ModeDegressif'],
      [6, 'Reprise', 'AmortissementFiscalExceptionnel'],
    ])
    const f = T2055.colonnesDuCadreB({ colonneIn: integer(1) })
    expect([code(f.caseDeLaDotationDesFrais), code(f.caseDeLaRepriseDesFrais), code(f.caseDuMouvementNetDesFrais), int(f.colonneDeLaDotationDesFrais), int(f.colonneDeLaRepriseDesFrais)]).toEqual(['NL', 'NM', 'NO', 1, 4])
  })

  it('closes the charges spread over several years', () => {
    const r = T2055.chargesReparties({ fraisDEmissionDebutIn: money(0), fraisDEmissionAugmentationsIn: money(50 * M), ligneZ9In: money(5 * M), primesDebutIn: money(900_050), primesAugmentationsIn: money(0), ligneSpIn: money(300_000) })
    expect(lines(r, 'Z8 SR')).toEqual({ Z8: 45_000_000, SR: 6_001 })
  })

  it('closes and totals the provisions, and checks the split of dotations and reprises', () => {
    const r = provisions2056({
      '3X': 26 * M, TM: 3 * M, TN: M, D3: 300_000, D4: 60_000, D5: 10_000,
      '4A': 5_000_000, '4B': 1_000_050, '4C': 5_000_000, '5W': 400_000,
      '6T': 800_000, '6U': 250_000, '6V': 100_000,
      UE: 1_650_100, UJ: 3 * M, UF: 5_100_000, UK: M,
    })
    expect(Object.keys(r.lines)).toHaveLength(41)
    expect(r.lines).toMatchObject({ TO: 28_000_000, D6: 3_500, '4D': 10_001, '5Y': 4_000, '6W': 9_500, '05': 0 })
    expect(r.lines).toMatchObject({ '3Z': 26_000_000, TS: 3_000_000, TT: 1_000_000, TU: 28_000_000, '5Z': 50_000, TV: 14_001, TW: 50_000, TX: 14_001, '7B': 8_000, TY: 2_500, TZ: 1_000, UA: 9_500 })
    expect(r.lines).toMatchObject({ '7C': 26_058_000, UB: 3_016_501, UC: 1_051_000, UD: 28_023_501 })
    expect(r).toMatchObject({ dotationsSplit: true, reprisesSplit: true, negativeAmount: false })
    const off = provisions2056({ '4A': 100_000, '4C': 120_000, UF: 100_000 })
    expect(off).toMatchObject({ lines: { '4D': -200, TX: -200, UC: 1_200 }, dotationsSplit: true, reprisesSplit: false, negativeAmount: true })
  })

  it('splits the receivables and the debts by maturity', () => {
    const receivables = (gross: Boxes, withinOneYear: Boxes = {}) => {
      const r = T2057.etatDesCreances({ brutIn: list(gross, T2057_RECEIVABLES), aUnAnAuPlusIn: list(withinOneYear, T2057_RECEIVABLES) })
      const overOneYear = keyed(T2057_RECEIVABLES, r.aPlusDUnAn)
      return { lines: { ...lines(r, 'VT VU VV'), UN: overOneYear.UL, US: overOneYear.UP, UW: overOneYear.UT }, overOneYear, excessMaturity: r.echeanceExcessive }
    }
    const a = receivables({ UP: 30 * M, UX: 12_000_050, VB: 800_000, VS: 150_000 }, { UP: 2 * M, UX: 12_000_050, VB: 800_000, VS: 100_000 })
    expect(a.lines).toEqual({ VT: 30_129_501, VU: 2_129_001, VV: 28_000_500, UN: 0, US: 28_000_000, UW: 0 })
    expect(Object.keys(a.overOneYear)).toHaveLength(15)
    expect(a.overOneYear).toMatchObject({ UP: 28_000_000, UX: 0, VS: 500 })
    expect(a.excessMaturity).toBe(false)
    expect(receivables({ VA: 100_000 }, { VA: 120_000 })).toMatchObject({ overOneYear: { VA: -200 }, excessMaturity: true })
    // Nothing said of the maturities: everything is at more than one year.
    expect(receivables({ Z1: 100_000 }).lines).toMatchObject({ VT: 1_000, VU: 0, VV: 1_000 })

    const debts = (gross: Boxes, withinOneYear: Boxes, oneToFiveYears: Boxes) => {
      const r = T2057.etatDesDettes({ brutIn: list(gross, T2057_DEBTS), aUnAnAuPlusIn: list(withinOneYear, T2057_DEBTS), aPlusDUnAnEtCinqAnsAuPlusIn: list(oneToFiveYears, T2057_DEBTS) })
      return { lines: lines(r, 'VY VZ'), overFiveYears: keyed(T2057_DEBTS, r.aPlusDeCinqAns), oneToFiveYearsTotal: eur(r.totalAPlusDUnAnEtCinqAnsAuPlus), overFiveYearsTotal: eur(r.totalAPlusDeCinqAns), excessMaturity: r.echeanceExcessive }
    }
    const b = debts({ VH: 50 * M, '8B': 9_000_049, VW: 1_200_000 }, { VH: 5 * M, '8B': 9_000_049, VW: 1_200_000 }, { VH: 20 * M })
    expect(b.lines).toEqual({ VY: 50_102_000, VZ: 5_102_000 })
    expect(Object.keys(b.overFiveYears)).toHaveLength(17)
    expect(b).toMatchObject({ overFiveYears: { VH: 25_000_000, '8B': 0 }, oneToFiveYearsTotal: 20_000_000, overFiveYearsTotal: 25_000_000, excessMaturity: false })
    expect(debts({ '8A': 1_000_000 }, { '8A': 600_000 }, { '8A': 500_000 })).toMatchObject({ overFiveYears: { '8A': -1_000 }, excessMaturity: true })
  })
})

describe('2059-A-SD to 2059-D-SD', () => {
  type Qualification = { shortTermCents?: number; longTerm19Cents?: number; longTerm15Cents?: number; longTerm0Cents?: number; taxableAt19Cents?: number }
  type Disposal = Qualification & { originalValueCents: number; revaluedNetValueCents?: number; taxFreeDepreciationCents?: number; otherDepreciationCents?: number; salePriceCents: number }
  const gains = (disposals: Disposal[], otherItems: Qualification[] = []) => {
    const col = (f: (d: Disposal) => number | undefined) => amounts(disposals.map(f))
    const other = (f: (d: Qualification) => number | undefined) => amounts(otherItems.map(f))
    const r = A59.plusEtMoinsValues({
      valeursDOrigineIn: col((d) => d.originalValueCents),
      valeursNettesReevalueesIn: col((d) => d.revaluedNetValueCents),
      amortissementsEnFranchiseIn: col((d) => d.taxFreeDepreciationCents),
      autresAmortissementsIn: col((d) => d.otherDepreciationCents),
      prixDeVenteIn: col((d) => d.salePriceCents),
      courtTermeIn: col((d) => d.shortTermCents),
      longTerme19In: col((d) => d.longTerm19Cents),
      longTerme15In: col((d) => d.longTerm15Cents),
      longTerme0In: col((d) => d.longTerm0Cents),
      taxablesA19In: col((d) => d.taxableAt19Cents),
      autresCourtTermeIn: other((d) => d.shortTermCents),
      autresLongTerme19In: other((d) => d.longTerm19Cents),
      autresLongTerme15In: other((d) => d.longTerm15Cents),
      autresLongTerme0In: other((d) => d.longTerm0Cents),
      autresTaxablesA19In: other((d) => d.taxableAt19Cents),
    })
    return {
      disposals: r.valeursResiduelles.map((v, i) => ({ residualValue: eur(v), gainOrLoss: eur(r.plusOuMoinsValues[i]) })),
      fullyQualified: r.qualificationComplete,
      netShortTerm: eur(r.cadreA),
      netLongTerm: { total: eur(r.cadreB), at19: eur(r.cadreB19), at15: eur(r.cadreB15), at0: eur(r.cadreB0) },
      otherTaxableAt19: eur(r.cadreC),
    }
  }

  it('computes the residual values, the gains and the three cadres of the 2059-A', () => {
    const r = gains(
      [
        { originalValueCents: 5_000_000, taxFreeDepreciationCents: 3_000_050, salePriceCents: 1_200_000, shortTermCents: -799_900 },
        { originalValueCents: 35 * M, salePriceCents: 60 * M, longTerm0Cents: 25 * M },
        { originalValueCents: 40_000_000, revaluedNetValueCents: 65_000_000, taxFreeDepreciationCents: 15_000_000, otherDepreciationCents: 2_000_000, salePriceCents: 70_000_000, shortTermCents: 17_000_000, longTerm15Cents: 5_000_000 },
      ],
      [{}, {}, { shortTermCents: 120_000 }, {}, {}, { longTerm15Cents: -1_000_000 }, {}],
    )
    expect(r.disposals).toEqual([
      { residualValue: 19_999, gainOrLoss: -7_999 },
      { residualValue: 35_000_000, gainOrLoss: 25_000_000 },
      { residualValue: 480_000, gainOrLoss: 220_000 },
    ])
    expect(r).toMatchObject({ fullyQualified: true, netShortTerm: 163_201, netLongTerm: { total: 25_040_000, at19: 0, at15: 40_000, at0: 25_000_000 }, otherTaxableAt19: 0 })
    const partial = gains([{ originalValueCents: 1_000_000, taxFreeDepreciationCents: 400_000, salePriceCents: 1_000_000, shortTermCents: 300_000 }], [{ taxableAt19Cents: 900_000 * EUR }])
    expect(partial).toMatchObject({ disposals: [{ residualValue: 6_000, gainOrLoss: 4_000 }], fullyQualified: false, netShortTerm: 3_000, otherTaxableAt19: 900_000 })
    expect(gains([])).toMatchObject({ disposals: [], fullyQualified: true, netShortTerm: 0 })
  })

  it('follows the gains left to reintegrate of the 2059-B', () => {
    const deferred = (rows: { netGainCents: number; previouslyReintegratedCents?: number; reintegratedThisYearCents?: number }[]) =>
      B59.suiviDesPlusValues({
        montantsNetsIn: amounts(rows.map((x) => x.netGainCents)),
        anterieurementReintegresIn: amounts(rows.map((x) => x.previouslyReintegratedCents)),
        rapportesAuResultatIn: amounts(rows.map((x) => x.reintegratedThisYearCents)),
      })
    const r = deferred([
      { netGainCents: 900_050, previouslyReintegratedCents: 300_000, reintegratedThisYearCents: 300_000 },
      { netGainCents: 30 * M, previouslyReintegratedCents: 6 * M, reintegratedThisYearCents: 3 * M },
    ])
    expect(r.restantAReintegrer.map(eur)).toEqual([3_001, 21_000_000])
    expect([r.totalMontantsNets, r.totalAnterieurementReintegres, r.totalRapportesAuResultat, r.totalRestantAReintegrer].map(eur)).toEqual([30_009_001, 6_003_000, 3_003_000, 21_003_001])
    expect(r.reintegrationExcessive).toBe(false)
    const over = deferred([{ netGainCents: 900_000, previouslyReintegratedCents: 600_000, reintegratedThisYearCents: 400_000 }])
    expect([over.restantAReintegrer.map(eur), over.reintegrationExcessive]).toEqual([[-1_000], true])
    expect(eur(deferred([]).totalRestantAReintegrer)).toBe(0)
  })

  it('carries the long-term losses of the 2059-C forward', () => {
    const ir = C59.moinsValuesImpotSurLeRevenu({ plusValueDeLExerciceIn: money(500_000), moinsValuesIn: amounts([0, 800_050, 200_000]), imputationsIn: amounts([0, 300_000, 200_000]) })
    expect(ir.soldes.map(eur)).toEqual([0, 5_001, 0])
    expect([ir.totalMoinsValues, ir.totalImputations, ir.totalSoldes].map(eur)).toEqual([10_001, 5_000, 5_001])
    expect([ir.imputationExcessive, ir.imputationsDansLaLimite]).toEqual([false, true])
    type Row = { lossesCents?: number; lossesImputableOnResultCents?: number; imputedOnGainsCents?: number; imputedOnResultCents?: number }
    const is = (yearGainCents: number, rows: Row[]) =>
      C59.moinsValuesImpotSurLesSocietes({
        plusValueDeLExerciceIn: money(yearGainCents),
        moinsValuesIn: amounts(rows.map((x) => x.lossesCents)),
        moinsValuesImputablesSurLeResultatIn: amounts(rows.map((x) => x.lossesImputableOnResultCents)),
        imputationsSurLesPlusValuesIn: amounts(rows.map((x) => x.imputedOnGainsCents)),
        imputationsSurLeResultatIn: amounts(rows.map((x) => x.imputedOnResultCents)),
      })
    const r = is(10 * M, [{}, {}, {}, { lossesCents: 40 * M, imputedOnGainsCents: 10 * M }, {}, { lossesImputableOnResultCents: 600_000 * EUR, imputedOnResultCents: 10_000_050 }])
    expect(r.soldes.map(eur)).toEqual([0, 0, 0, 30_000_000, 0, 499_999])
    expect([r.totalMoinsValues, r.totalMoinsValuesImputablesSurLeResultat, r.totalImputationsSurLesPlusValues, r.totalImputationsSurLeResultat, r.totalSoldes].map(eur)).toEqual([40_000_000, 600_000, 10_000_000, 100_001, 30_499_999])
    expect([r.imputationExcessive, r.imputationsDansLaLimite]).toEqual([false, true])
    const over = is(250_000, [{ lossesCents: 200_000, imputedOnGainsCents: 300_000 }])
    expect([over.soldes.map(eur), over.imputationExcessive, over.imputationsDansLaLimite]).toEqual([[-1_000], true, false])
  })

  it('closes the special reserves of the 2059-D', () => {
    // Sub-accounts in the order of the form: taxed at 10, 15, 18, 19 and 25 %.
    const accounts: Record<string, { previousClosingCents?: number; absorbedCents?: number; withdrawnWithTaxCents?: number; withdrawnWithoutTaxCents?: number }> = {
      '15': { previousClosingCents: 100_000_050, withdrawnWithTaxCents: 20_000_000 },
      '19': { previousClosingCents: 250 * M, absorbedCents: 30 * M, withdrawnWithTaxCents: 50 * M, withdrawnWithoutTaxCents: 10 * M },
      '25': { previousClosingCents: 100_000, withdrawnWithTaxCents: 150_000 },
    }
    const rates = ['10', '15', '18', '19', '25']
    const line = (f: (a: (typeof accounts)[string]) => number | undefined) => amounts(rates.map((rate) => f(accounts[rate] ?? {})))
    const r = D59.reserveSpecialeDesPlusValues({
      ligne1In: line((a) => a.previousClosingCents),
      ligne2In: line((a) => a.absorbedCents),
      ligne4In: line((a) => a.withdrawnWithTaxCents),
      ligne5In: line((a) => a.withdrawnWithoutTaxCents),
    })
    expect(Object.fromEntries(rates.map((rate, i) => [rate, { line3: eur(r.ligne3[i]), line6: eur(r.ligne6[i]), line7: eur(r.ligne7[i]) }]))).toEqual({
      '10': { line3: 0, line6: 0, line7: 0 },
      '15': { line3: 1_000_001, line6: 200_000, line7: 800_001 },
      '18': { line3: 0, line6: 0, line7: 0 },
      '19': { line3: 280_000_000, line6: 60_000_000, line7: 220_000_000 },
      '25': { line3: 1_000, line6: 1_500, line7: -500 },
    })
    expect(r.prelevementExcessif).toBe(true)
    const fluctuation = (opening: number, absorbed: number, withTax: number, withoutTax: number) =>
      D59.reserveSpecialeFluctuationDesCours({ ouvertureIn: money(opening), societesAbsorbeesIn: money(absorbed), prelevesAvecComplementIn: money(withTax), prelevesSansComplementIn: money(withoutTax) })
    const f = fluctuation(40 * M, 2 * M, 500_000_049, M)
    expect([eur(f.cloture), f.prelevementExcessif]).toEqual([36_000_000, false])
    const g = fluctuation(100_000, 0, 60_000, 50_000)
    expect([eur(g.cloture), g.prelevementExcessif]).toEqual([-100, true])
  })
})

describe('2059-E-SD to 2059-G-SD', () => {
  it('computes the value added with the codes of the normal regime', () => {
    const r = valeurAjoutee2059E({ OA: 15_000_050, OF: 200_000, ON: 6_000_000, OR: 2_000_049, OS: 600_000, O9: 0, SA: 6_600_100 })
    expect(lines(r, 'OX OM OJ OG')).toEqual({ OX: 150_001, OM: 2_000, OJ: 86_000, OG: 66_001 })
    expect(valeurAjoutee2059E({ OA: 152_501 * EUR }).depot1330Cvae).toBe(true)
  })

  it('totals the capital and counts the subsidiaries', () => {
    const f = F59.compositionDuCapital({ ligneP1In: integer(1), ligneP3In: integer(600), ligneP2In: integer(2), ligneP4In: integer(400), detentionsIn: [holding(1_000)] })
    expect(capital(f, f.ligneP5, f.ligneP6)).toEqual({ totalHolders: 3, totalShares: 1_000, listed: [true] })
    const g = G59.filialesEtParticipations({ detentionsIn: [999, 5_100].map(holding) })
    expect([[...g.aDeclarer], int(g.ligneP5)]).toEqual([[false, true], 1])
  })
})

describe('2065-SD and 2065 bis-SD', () => {
  const ces = (turnoverCents: number, previousTurnoverCents: number, tax = 200_000_000 * EUR, previousTax = tax) => {
    const r = D2065.contributionExceptionnelleGrandesEntreprises({ chiffreDAffairesExerciceIn: money(turnoverCents), chiffreDAffairesExercicePrecedentIn: money(previousTurnoverCents), impotExerciceIn: money(tax), impotExercicePrecedentIn: money(previousTax) })
    return { liable: r.redevable, ratePercent: percentOf(r.taux), base: eur(r.base), contribution: eur(r.contribution) }
  }

  it('sets the rate of the exceptional contribution by the higher turnover', () => {
    expect(ces(MD, 900 * M)).toMatchObject({ liable: false, ratePercent: 0, contribution: 0 })
    expect(ces(990 * M, 1_050 * M)).toMatchObject({ liable: true, ratePercent: 10.3, base: 200_000_000, contribution: 20_600_000 })
    expect(ces(1_100 * M, 0).ratePercent).toBe(20.6)
    expect(ces(2_999 * M, 0).ratePercent).toBe(20.6)
    expect(ces(3 * MD, 0).ratePercent).toBe(20.6)
    expect(ces(3_050 * M, 3 * MD)).toMatchObject({ ratePercent: 30.9, contribution: 61_800_000 })
    expect(ces(3_100 * M, 0)).toMatchObject({ ratePercent: 41.2, contribution: 82_400_000 })
    expect(ces(5 * MD, 0).ratePercent).toBe(41.2)
  })

  it('takes the average tax of the two years as the base', () => {
    expect(ces(1_100 * M, 0, 100_000_001 * EUR, 0)).toMatchObject({ base: 50_000_001, contribution: 10_300_000 })
  })

  it('computes the contribution of the shipping companies from 1 Md€', () => {
    const ctm = (turnoverCents: number) => {
      const r = D2065.contributionTransportMaritime({ chiffreDAffairesIn: money(turnoverCents), resultatExploitationExerciceIn: money(300_000_000 * EUR), resultatExploitationExercicePrecedentIn: money(100_000_000 * EUR) })
      return { liable: r.redevable, ratePercent: percentOf(r.taux), base: eur(r.base), contribution: eur(r.contribution) }
    }
    expect(ctm(MD)).toMatchObject({ liable: true, ratePercent: 12, base: 200_000_000, contribution: 24_000_000 })
    expect(ctm(MD - 1)).toMatchObject({ liable: false, contribution: 0 })
  })

  it('totals the distributions and follows the long-term losses', () => {
    expect(eur(Bis2065.repartitionDesDistributions({ distributionsIn: list({ a: 25_000_000 * EUR, e: 120_050 }, 'a b c d e f g h') }).totalAAH)).toBe(25_001_201)
    const losses = (opening: number, imputed: number, realised: number) => Bis2065.moinsValuesALongTerme({ aLOuvertureIn: money(opening), imputeeIn: money(imputed), realiseeIn: money(realised) })
    const r = losses(1_000_000, 400_000, 150_000)
    expect([eur(r.restantAReporter), r.imputationExcessive]).toEqual([7_500, false])
    expect(losses(100_000, 150_000, 0).imputationExcessive).toBe(true)
    // Cadre J: each line rounded to the nearest euro, 0,50 euro counted as 1, above 2^31 cents.
    const big = losses(3_000_000_050, 400_049, 150_051)
    expect([big.caseALOuverture, big.caseImputee, big.caseRealisee, big.restantAReporter].map(eur)).toEqual([30_000_001, 4_000, 1_501, 29_997_502])
  })
})

describe('2065-SD and 2065 bis-SD: every box', () => {
  // A SASU, 12-month exercice, simplified regime, tax result 80 000,40 €, turnover 500 000 €.
  type Input = {
    millesime: 2025 | 2026
    openedOn?: string
    closedOn?: string
    months?: number
    regime?: 'simplified' | 'normal'
    taxResultCents?: number
    turnoverCents?: number
    longTermGains15Cents?: number
    reliefs?: [keyof typeof D2065.Dispositif, number][]
    rentalReceiptsCents?: number
    joinedGroupOn?: string
    ces?: { previousTurnoverCents: number; corporateTaxCents: number; previousCorporateTaxCents: number }
    computerisedAccounting?: boolean
    ecfDate?: string
    visa?: keyof typeof D2065_25.Visa
  }
  const declaration = (i: Input) => {
    const common = {
      exerciceOuvertLeIn: date(i.openedOn ?? `${i.millesime}-01-01`),
      exerciceClosLeIn: date(i.closedOn ?? `${i.millesime}-12-31`),
      dureeExerciceIn: Cgi_219.DureeExercice.MoisEntiers(integer(i.months ?? 12)),
      regimeIn: i.regime === 'normal' ? D2065.RegimeDImposition.RegimeReelNormal(null) : D2065.RegimeDImposition.RegimeSimplifieDImposition(null),
      resultatDEnsembleDuGroupeIn: false,
      pmeInnovanteIn: false,
      taxationAuTonnageIn: false,
      dateDEntreeDansLeGroupeIn: i.joinedGroupOn ? present(date(i.joinedGroupOn)) : absent,
      changementDActiviteIn: false,
      resultatFiscalIn: money(i.taxResultCents ?? 8_000_040),
      chiffreDAffairesIn: money(i.turnoverCents ?? 50_000_000),
      capitalEntierementLibereIn: true,
      detentionPersonnesPhysiquesIn: true,
      resultatNetDesBrevetsIn: money(0),
      pvLongTerme15In: money(i.longTermGains15Cents ?? 0),
      pvLongTerme19In: money(0),
      pvExonerees238QuindeciesIn: money(0),
      autresPv19In: money(0),
      pvLongTerme0In: money(0),
      abattementsIn: (i.reliefs ?? []).map(([d, v]) => ({ dispositif: D2065.Dispositif[d](null), montant: money(v) })),
      option244QuaterWIn: false,
      imputationRevenusMobiliersIn: money(0),
      imputationCreditDImpotConventionnelIn: money(0),
      recettesNettesLocativesIn: money(i.rentalReceiptsCents ?? 0),
      comptabiliteInformatiseeIn: i.computerisedAccounting ?? true,
    }
    if (i.millesime === 2025) return { r: D2065_25.declaration({ ...common, visaIn: D2065_25.Visa[i.visa ?? 'AucunVisa'](null) } as never), r26: null }
    const r26 = D2065.declaration({
      ...common,
      cesChiffreDAffairesExercicePrecedentIn: money(i.ces?.previousTurnoverCents ?? 0),
      cesImpotExerciceIn: money(i.ces?.corporateTaxCents ?? 0),
      cesImpotExercicePrecedentIn: money(i.ces?.previousCorporateTaxCents ?? 0),
      ctmResultatExploitationExerciceIn: money(0),
      ctmResultatExploitationExercicePrecedentIn: money(0),
      dateDeLExamenDeConformiteIn: i.ecfDate ? present(date(i.ecfDate)) : absent,
    })
    return { r: r26, r26 }
  }

  it('splits the profit between 15 % and the normal rate by CGI 219', () => {
    const { r, r26 } = declaration({ millesime: 2026, longTermGains15Cents: 123_450, reliefs: [['EntrepriseNouvelle', 100_000], ['BeneficeOuDeficitExonere', -30_000]], rentalReceiptsCents: 1_000_000, joinedGroupOn: '2025-01-01' })
    expect([eur(r.beneficeImposableA15), eur(r.beneficeImposableAuTauxNormal), eur(r.deficit), eur(r.casePvLongTerme15), eur(r.totalAbattementsEtExonerations)]).toEqual([42_500, 37_500, 0, 1_235, 700])
    expect([eur(r.recettesNettesSoumisesALaContribution), eur(r.contributionSurLesRevenusLocatifs)]).toEqual([10_000, 250])
    expect([r.caseRegimeSimplifie, r.caseRegimeReelNormal, r.caseComptabiliteInformatiseeOui, r.caseComptabiliteInformatiseeNon]).toEqual([true, false, true, false])
    expect(isoDate(optional(r.caseDateDEntreeDansLeGroupe)!)).toBe('2025-01-01')
    expect([eur(r.entrepriseNouvelle44Sexies), eur(r.beneficeOuDeficitExonere), eur(r.societeInvestissementImmobilierCotee)]).toEqual([1_000, -300, 0])
    expect([eur(r26!.cesBase), percentOf(r26!.cesTaux), eur(r26!.cesContribution)]).toEqual([0, 0, 0])
  })

  it('prorates the ceiling of the 15 % rate to a six-month exercice, and takes all at the normal rate above 10 M€', () => {
    const half = declaration({ millesime: 2026, months: 6, openedOn: '2026-07-01' }).r
    expect([eur(half.beneficeImposableA15), eur(half.beneficeImposableAuTauxNormal)]).toEqual([21_250, 58_750])
    const { r, r26 } = declaration({ millesime: 2026, taxResultCents: 3_000_000_000, turnoverCents: 120_000_000_000, regime: 'normal', ces: { previousTurnoverCents: 100_000_000_000, corporateTaxCents: 750_000_000, previousCorporateTaxCents: 650_000_000 } })
    expect([eur(r.beneficeImposableA15), eur(r.beneficeImposableAuTauxNormal), r.caseRegimeReelNormal]).toEqual([0, 30_000_000, true])
    expect([eur(r26!.cesBase), eur(r26!.cesChiffreDAffaires), percentOf(r26!.cesTaux), eur(r26!.cesContribution)]).toEqual([7_000_000, 1_200_000_000, 20.6, 1_442_000])
    expect([percentOf(r26!.ctmTaux), eur(r26!.ctmContribution)]).toEqual([12, 0])
  })

  it('reports a loss, and all at the normal rate before CGI 219 is written (2023)', () => {
    const loss = declaration({ millesime: 2026, taxResultCents: -1_234_560 }).r
    expect([eur(loss.deficit), eur(loss.beneficeImposableA15), eur(loss.beneficeImposableAuTauxNormal)]).toEqual([12_346, 0, 0])
    const old = declaration({ millesime: 2026, openedOn: '2022-01-01', closedOn: '2022-12-31', taxResultCents: 1_000_000 }).r
    expect([eur(old.beneficeImposableA15), eur(old.beneficeImposableAuTauxNormal)]).toEqual([0, 10_000])
  })

  it('has the OGA box in 2025 and no CES or CTM', () => {
    const r = declaration({ millesime: 2025, visa: 'OgaOmga', computerisedAccounting: false }).r as ReturnType<typeof D2065_25.declaration>
    expect([eur(r.beneficeImposableA15), r.caseOgaOmga, r.caseViseurConventionne, r.caseComptabiliteInformatiseeNon]).toEqual([42_500, true, false, true])
    expect('cesContribution' in r).toBe(false)
    expect(isoDate(optional(declaration({ millesime: 2026, ecfDate: '2027-03-01' }).r26!.caseDateDeLExamenDeConformite)!)).toBe('2027-03-01')
  })

  it('fills every box of the annexe', () => {
    for (const mod of [Bis2065_25, Bis2065]) {
      const losses = (opening: number, imputed: number, realised: number) => ({ aLOuverture: money(opening), imputee: money(imputed), realisee: money(realised) })
      const r = mod.annexe({
        ligneAIn: money(2_500_000_000), ligneBIn: money(0), ligneCIn: money(0), ligneDIn: money(100_049), ligneEIn: money(0),
        ligneFIn: money(0), ligneGIn: money(0), ligneHIn: money(0), ligneIIn: money(2_500_000_000), ligneJIn: money(0),
        remunerationsIn: [{
          nombreDeParts: integer(100), annee: integer(2025), traitements: money(4_000_050), fraisDeRepresentationIndemnites: money(0),
          fraisDeRepresentationRemboursements: money(12_020), fraisProfessionnelsIndemnites: money(0), fraisProfessionnelsRemboursements: money(0),
        }],
        salairesIn: money(1_200_060),
        retrocessionsIn: money(0),
        moinsValues0In: losses(0, 0, 0),
        moinsValues15In: losses(1_000_000, 400_000, 150_000),
        moinsValues19In: losses(0, 0, 0),
        donsIn: money(50_050),
        nombreDeRecusIn: integer(3),
      })
      expect([r.caseA, r.caseD, r.caseI, r.caseJ, r.totalAAH].map(eur)).toEqual([25_000_000, 1_000, 25_000_000, 0, 25_001_000])
      expect(r.lignesH.map((x) => [int(x.nombreDeParts), int(x.annee), ...[x.traitements, x.fraisDeRepresentationIndemnites, x.fraisDeRepresentationRemboursements, x.fraisProfessionnelsIndemnites, x.fraisProfessionnelsRemboursements].map(eur)])).toEqual([[100, 2025, 40_001, 0, 120, 0, 0]])
      expect([eur(r.caseSalairesA), eur(r.caseRetrocessionsB), eur(r.caseDons), int(r.caseNombreDeRecus)]).toEqual([12_001, 0, 501, 3])
      expect([eur(r.mvlt15.restantAReporter), r.mvlt15.imputationExcessive, eur(r.mvlt0.restantAReporter)]).toEqual([7_500, false, 0])
      expect([r.mvlt15.caseALOuverture, r.mvlt15.caseImputee, r.mvlt15.caseRealisee].map(eur)).toEqual([10_000, 4_000, 1_500])
    }
  })
})

