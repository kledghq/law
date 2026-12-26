import { describe, expect, it } from 'vitest'
import * as A33_25 from '../../src/modules/F2033_2025_2033_a.js'
import * as B33_25 from '../../src/modules/F2033_2025_2033_b.js'
import * as C33_25 from '../../src/modules/F2033_2025_2033_c.js'
import * as D33_25 from '../../src/modules/F2033_2025_2033_d.js'
import * as E33_25 from '../../src/modules/F2033_2025_2033_e.js'
import * as A33 from '../../src/modules/F2033_2026_2033_a.js'
import * as B33 from '../../src/modules/F2033_2026_2033_b.js'
import * as C33 from '../../src/modules/F2033_2026_2033_c.js'
import * as D33 from '../../src/modules/F2033_2026_2033_d.js'
import * as E33 from '../../src/modules/F2033_2026_2033_e.js'
import * as T2050_25 from '../../src/modules/F2050_2025_2050.js'
import * as T2051_25 from '../../src/modules/F2050_2025_2051.js'
import * as T2053_25 from '../../src/modules/F2050_2025_2053.js'
import * as T2054_25 from '../../src/modules/F2050_2025_2054.js'
import * as T2056_25 from '../../src/modules/F2050_2025_2056.js'
import * as A58_25 from '../../src/modules/F2050_2025_2058_a.js'
import * as B58_25 from '../../src/modules/F2050_2025_2058_b.js'
import * as C58_25 from '../../src/modules/F2050_2025_2058_c.js'
import * as E59_25 from '../../src/modules/F2050_2025_2059_e.js'
import * as T2050 from '../../src/modules/F2050_2026_2050.js'
import * as T2051 from '../../src/modules/F2050_2026_2051.js'
import * as T2053 from '../../src/modules/F2050_2026_2053.js'
import * as T2054 from '../../src/modules/F2050_2026_2054.js'
import * as T2056 from '../../src/modules/F2050_2026_2056.js'
import * as A58 from '../../src/modules/F2050_2026_2058_a.js'
import * as B58 from '../../src/modules/F2050_2026_2058_b.js'
import * as C58 from '../../src/modules/F2050_2026_2058_c.js'
import * as E59 from '../../src/modules/F2050_2026_2059_e.js'
import { cents, date, decimal, decimalOf, integer, isoDate, money, type Money } from '../../src/valeurs.js'

const EUR = 100
/** 30 000 000,50 €, in cents: above 2^31 cents, rounds up to 30 000 001 €. */
const BIG = 3_000_000_050

// Plumbing of the test: boxes in cents by the code printed on the form, read into the inputs of the scopes, and the
// outputs read back in whole euros under the same codes.
type Boxes = Readonly<Record<string, number | undefined>>
const eur = (x: Money) => cents(x) / 100
const one = (b: Boxes | undefined, c: string) => money(b?.[c] ?? 0)
const list = (b: Boxes | undefined, codes: string) => codes.split(' ').map((c) => one(b, c))
const code = (c: { tag: string }) => c.tag.replace(/^(Ligne|Case)/, '')
const listOf = (b: Boxes | undefined, cases: readonly { tag: string }[]) => cases.map((c) => one(b, code(c)))
/** The field a scope gives a box: 'HO' is ligneHo, '1G' ligne1g, 'A10' ligneA10, '044' ligne044. */
const key = (c: string) => `ligne${c.charAt(0).toUpperCase()}${c.slice(1).toLowerCase()}`
const lines = (r: object, codes: string) => Object.fromEntries(codes.split(' ').map((c) => [c, eur((r as Record<string, Money>)[key(c)])]))
/** The inputs `ligneXxIn` of a scope, from the boxes (every code given, 0 when the boxes do not have it). */
const fields = (codes: string, b: Boxes): Record<string, Money> => Object.fromEntries(codes.split(' ').map((c) => [`${key(c)}In`, one(b, c)]))
const inputs = (codes: string, b: Boxes) => fields(codes, b) as never

interface CatalaParts {
  renvois: readonly { caseDuRenvoi: { tag: string }; montant: Money; montantDeLaCase: Money; comprise: boolean }[]
  renvoisCompris: boolean
}
/** The "dont" boxes of a Renvois, DontComposants or CasesDont scope: each rounded, and whether it fits in its box. */
function partsOf(r: CatalaParts) {
  const parts = r.renvois.map((p) => ({ box: code(p.caseDuRenvoi), amount: eur(p.montant), partOfAmount: eur(p.montantDeLaCase), within: p.comprise }))
  return { lines: Object.fromEntries(parts.map((p) => [p.box, p.amount])), parts, allWithin: r.renvoisCompris }
}
const find = (r: ReturnType<typeof partsOf>, box: string) => r.parts.find((p) => p.box === box)

const MODULES = {
  2025: { A33: A33_25, B33: B33_25, C33: C33_25, D33: D33_25, E33: E33_25, T2050: T2050_25, T2051: T2051_25, T2053: T2053_25, T2054: T2054_25, T2056: T2056_25, A58: A58_25, B58: B58_25, C58: C58_25, E59: E59_25 },
  2026: { A33, B33, C33, D33, E33, T2050, T2051, T2053, T2054, T2056, A58, B58, C58, E59 },
} as const

const WAIVER = {
  unSeulEtablissementAuSensDeLaCfeIn: true,
  salariesPlusDeTroisMoisHorsDeLEntrepriseIn: false,
  societeCivileDeMoyensIn: false,
  plusieursActivitesDeNaturesDifferentesIn: false,
  plusieursExercicesClosDansLaPeriodeIn: false,
  fusionDansLaPeriodeIn: false,
  immeublesSansSalarieNiEtablissementEnFranceIn: false,
  exerciceDePlusDe12MoisHorsCreationIn: false,
  regimeDesMicroEntreprisesIn: false,
}
const headcounts = (ns: number[]) => ns.map((n) => integer(n))

describe.each([2025, 2026] as const)('liasse 2050, « dont » boxes, millésime %i', (m) => {
  const t = MODULES[m]

  it('2050-SD renvois CP and CR, checked against the net of their lines', () => {
    const renvois = (b: Boxes) => partsOf(t.T2050.renvois(inputs('CP CR CS CT CU CV BB BC BD BE BF BG BH BI BX BY BZ CA CH CI', b)))
    const r = renvois({ CS: 1_000 * EUR, CT: 200 * EUR, BX: 500 * EUR, BY: 99 * EUR, CP: 800 * EUR, CR: 40_050 })
    expect(r.lines).toEqual({ CP: 800, CR: 401 })
    expect(find(r, 'CP')).toMatchObject({ partOfAmount: 800, within: true })
    expect(r.allWithin).toBe(true)
    expect(renvois({ CS: 1_000 * EUR, CT: 200 * EUR, CP: 801 * EUR }).allWithin).toBe(false)
  })

  it('2051-SD renvois 1B to EH; EG within the total EC computed', () => {
    const b = { DA: 100 * EUR, DC: 50 * EUR, DD: 10 * EUR, DF: 5 * EUR, DS: 300 * EUR, DU: 200 * EUR }
    const debts = m === 2025 ? 'DS DT DU DV DW DX DY DZ EA EB' : 'DS DT DU DV D1 DW DX DY DZ EA EB'
    const passif = t.T2051.bilanPassif({
      capitauxPropresIn: list(b, 'DA DB DC DD DE DF DG DH DI DJ DK'),
      autresFondsPropresIn: list(b, 'DM DN'),
      provisionsIn: list(b, 'DP DQ'),
      dettesIn: list(b, debts),
      ligneEdIn: money(0),
      totalNetActifIn: money(0),
    })
    const renvois = { '1B': 100 * EUR, '1C': 20 * EUR, '1D': 20 * EUR, '1E': 10 * EUR, EF: 15 * EUR, EG: 500 * EUR, EH: BIG }
    const r = partsOf(t.T2051.renvois({ ...fields('1B 1C 1D 1E EF EG EH DA DC DD DF DU', { ...b, ...renvois }), ligneEcIn: passif.ligneEc } as never))
    expect(r.lines).toMatchObject({ '1B': 100, EG: 500, EH: 30_000_001 })
    expect(r.parts.filter((p) => !p.within).map((p) => p.box)).toEqual(['EH'])
    expect(r.allWithin).toBe(false)
  })

  // The renvois of the millésime and the boxes they are part of (2052-SD boxes, HH or HG of the 2053-SD, or another renvoi).
  const renvois2053 = (b: Boxes) =>
    partsOf(
      m === 2025
        ? T2053_25.renvois(inputs('HO HY 1G HP HQ 1H 1J 1K HX RC RD A1 A2 A5 A3 A4 A6 A9 HS A7 A8 FQ FR FW GF GJ GK GL GR HG FP FZ GE GA', b))
        : T2053.renvois(inputs('HO HY 1G HP HQ 1H 1J 1K HX RC RD A2 A5 A3 A4 A8 A10 A11 HS FQ FR FW GF GJ GK GL GR HH FZ GE GA', b)),
    )

  it('2053-SD renvois, the boxes of the 2052-SD given with them', () => {
    const hh = m === 2025 ? 'HG' : 'HH'
    const r = renvois2053({ FR: 1_000 * EUR, [hh]: 300 * EUR, HY: 600 * EUR, '1G': 400 * EUR, FZ: 1_000 * EUR, A2: 700 * EUR, A5: 300 * EUR, RC: 300 * EUR, FW: 50 * EUR, HX: 350 * EUR })
    expect(find(r, 'HY')).toMatchObject({ amount: 600, partOfAmount: 1_000, within: true })
    expect(find(r, 'RC')).toMatchObject({ partOfAmount: 300, within: true })
    expect(find(r, 'HX')).toMatchObject({ partOfAmount: 350, within: true })
    expect(find(r, 'A5')).toMatchObject({ partOfAmount: 700, within: true })
    expect(r.allWithin).toBe(true)
    expect(renvois2053({ HO: 1, FQ: 0 }).allWithin).toBe(true)
    expect(renvois2053({ HO: 60, FQ: 0 }).allWithin).toBe(false)
  })

  it('2053-SD renvois of the millésime: A1, A6, A7, A9 on 2025; A10, A11 on 2026', () => {
    const boxes = renvois2053({}).parts.map((p) => p.box)
    expect(boxes.includes('A1')).toBe(m === 2025)
    expect(boxes.includes('A10')).toBe(m === 2026)
    expect(boxes).toHaveLength(m === 2025 ? 21 : 19)
  })

  it('2054-SD « dont composants » L9 to M3, part of the gross value at the opening', () => {
    const r = partsOf(t.T2054.dontComposants(inputs('L9 M1 M2 M3 KJ KM KP KS', { KJ: 1_000 * EUR, KM: 500 * EUR, L9: 400 * EUR, M1: 600 * EUR })))
    expect(r.lines).toEqual({ L9: 400, M1: 600, M2: 0, M3: 0 })
    expect(r.parts.map((p) => p.within)).toEqual([true, false, true, true])
  })

  it('2056-SD box 10, titres mis en équivalence, rounded', () => {
    expect(eur(t.T2056.titresMisEnEquivalence({ montantDeLaDepreciationIn: money(BIG) }).ligne10)).toBe(30_000_001)
  })

  it('2058-A-SD « dont » boxes: RB in RA, SW and SU in WQ, X9 to YL in XG', () => {
    const r = partsOf(t.A58.casesDont(inputs('RB SW SU X9 YH YA YC YB YD YI YL RA WQ XG', { RA: 100 * EUR, WQ: 100 * EUR, XG: 50 * EUR, RB: 100 * EUR, SW: 60 * EUR, SU: 40 * EUR, X9: 30 * EUR, YL: 51 * EUR })))
    expect(r.parts.filter((p) => !p.within).map((p) => p.box)).toEqual(['YL'])
    expect(r.lines).toMatchObject({ RB: 100, SW: 60, SU: 40, X9: 30, YL: 51, YH: 0 })
  })

  it('2058-B-SD ZT, L1 and the net amount of the méthode par composants', () => {
    const r = t.B58.cadreIIEtComposants({ dotationsCongesPayesIn: money(BIG), montantAuDebutIn: money(-1_000 * EUR), imputationsIn: money(-250 * EUR) })
    expect([lines(r, 'ZT L1'), eur(r.montantNetALaFin)]).toEqual([{ ZT: 30_000_001, L1: -1_000 }, -750])
  })

  it('2058-C-SD renseignements divers: ZK, ZR, RG, RH, group boxes, JH', () => {
    const Q = t.C58.QualiteDansLeGroupe
    const divers = (zk: number, subsidiaries: boolean, role: keyof typeof Q, b: Boxes = {}) =>
      t.C58.renseignementsDivers({
        ligneZkIn: decimal(zk),
        filialesEtParticipationsIn: subsidiaries,
        aidesPercuesIn: one(b, 'RG'),
        investissementRecuIn: one(b, 'RH'),
        societeJaIn: one(b, 'JA'), societeJkIn: one(b, 'JK'), societeJlIn: one(b, 'JL'), societeJmIn: one(b, 'JM'), societeJcIn: one(b, 'JC'),
        groupeJdIn: one(b, 'JD'), groupeJnIn: one(b, 'JN'), groupeJoIn: one(b, 'JO'), groupeJpIn: one(b, 'JP'), groupeJfIn: one(b, 'JF'),
        qualiteDansLeGroupeIn: Q[role](null),
      })
    const r = divers(3.5, true, 'SocieteFiliale', { RG: BIG, JA: 1_000 * EUR, JF: 2_000 * EUR })
    expect([Number(r.ligneZr), Number(r.ligneJh), lines(r, 'RG RH JA JF')]).toEqual([1, 2, { RG: 30_000_001, RH: 0, JA: 1_000, JF: 2_000 }])
    const none = divers(0, false, 'HorsDuRegimeDeGroupe')
    expect([Number(none.ligneZr), Number(none.ligneJh)]).toEqual([0, 0])
    expect(Number(divers(0, false, 'SocieteMere').ligneJh)).toBe(1)
  })

  it('2059-E-SD workforce YP, EV and the waiver of the 1330-CVAE-SD, GX brought to twelve months, EY, HX', () => {
    const va = t.E59.valeurAjoutee({ chiffreDAffairesIn: [money(36_000_000 * EUR)], autresProduitsIn: [], chargesIn: [], ligneSaIn: money(0) })
    expect(eur(va.ligneOx)).toBe(36_000_000)
    const workforce = (quarterEnd: number[], disabled: number, waiver: typeof WAIVER, months: number, ox: Money, ey = 0, groupTurnoverCents = 0) =>
      t.E59.effectifsEtMonoEtablissement({
        effectifsALaFinDesTrimestresIn: headcounts(quarterEnd),
        ligneYfIn: decimal(1),
        ligneYgIn: decimal(disabled),
        ligneRlIn: decimal(0),
        ligneEvIn: true,
        ...waiver,
        ligneOxIn: ox,
        dureeMoisIn: integer(months),
        dateAppreciationIn: date(`${m}-01-01`),
        ligneEyIn: integer(ey),
        chiffreAffairesDuGroupeIn: money(groupTurnoverCents),
      })
    const r = workforce([10, 11, 12, 13], 0.5, WAIVER, 18, va.ligneOx, 12, BIG)
    expect([decimalOf(r.ligneYp), r.effectifsCompris, r.dispenseDu1330Cvae, eur(r.ligneGx), eur(r.ligneHx)]).toEqual([11.5, true, true, 24_000_000, 30_000_001])
    const noWaiver = workforce([], 0, { ...WAIVER, fusionDansLaPeriodeIn: true }, 12, money(0))
    expect([decimalOf(noWaiver.ligneYp), noWaiver.effectifsCompris, noWaiver.dispenseDu1330Cvae]).toEqual([0, false, false])
  })
})

describe('2058-C-SD revenu brut social (millésime 2026)', () => {
  const rbs = (b: Boxes, companyManagerOrPartner: boolean) =>
    C58.revenuBrutSocial({
      ...fields('WR XH RD A2 SW ZY XD XF JQ JR WB WD SU', b),
      deductionsExceptionnellesIn: list(b, 'X9 YH YA YB YC YD YI YL'),
      gerantOuAssocieDeSocieteIn: companyManagerOrPartner,
    } as never)

  it('sole trader: WR − XH + add-backs + exceptional deductions + JQ − JR, positive in JT', () => {
    const r = rbs({ WR: BIG, XH: 1_000 * EUR, RD: 1_000 * EUR, X9: 2_500 * EUR }, false)
    expect(lines(r, 'JS JT')).toEqual({ JS: 0, JT: 30_002_501 })
    // Each box rounded to the euro first: WR is 30 000 001 €.
    expect(cents(r.montant)).toBe((30_000_001 + 2_500) * EUR)
  })

  it('manager or partner: WB, WD and SU deducted; negative in JS', () => {
    expect(lines(rbs({ WR: 1_000 * EUR, WB: 5_000 * EUR, WD: 2_000 * EUR, SU: 300 * EUR }, true), 'JS JT')).toEqual({ JS: 6_300, JT: 0 })
  })

  it('not on the millésime 2025', () => {
    expect('revenuBrutSocial' in C58_25).toBe(false)
  })
})

describe.each([2025, 2026] as const)('liasse 2033, boxes of the renvois, cadres and « dont », millésime %i', (m) => {
  const t = MODULES[m]

  it('2033-A renvois 193, 197, 199, 195 and the renvoi (5), 182 and 184', () => {
    const b = { '040': 1_000 * EUR, '042': 100 * EUR, '068': 500 * EUR, '072': 300 * EUR, '074': 50 * EUR, '156': 2_000 * EUR, '174': 9_000 * EUR }
    const r = partsOf(t.A33.renvois(inputs('193 197 199 195 040 042 068 070 072 074 156 164 166 172 173 175', { ...b, '193': 900 * EUR, '197': 750 * EUR, '199': 251 * EUR, '195': BIG })))
    expect(r.parts.map((p) => [p.box, p.amount, p.partOfAmount, p.within])).toEqual([
      ['193', 900, 900, true],
      ['197', 750, 750, true],
      ['199', 251, 250, false],
      ['195', 30_000_001, 2_000, false],
    ])
    expect(lines(t.A33.immobilisationsAcquisesEtCedees({ coutDeRevientDesAcquisitionsIn: money(BIG), ligne584In: money(12_345_49) }), '182 184')).toEqual({ '182': 30_000_001, '184': 12_345 })
  })

  it('2033-B 018, 342 from its detail and taken among the deductions, the « dont » boxes', () => {
    expect(t.B33.formulaireDeposeAuTitreDeLIR({ impotSurLeRevenuIn: true }).ligne018).toBe(true)
    const exemptions = (b: Boxes) => t.B33.exonerationsEtAbattements(inputs('987 986 989 127 138 991 181 345 344 992 993', b)).ligne342
    const fiscal = (accountingResultCents: number, b: Boxes) => {
      const l = t.B33.casesDesListes({})
      return t.B33.resultatFiscal({
        ligne310In: money(accountingResultCents),
        reintegrationsIn: listOf(b, l.reintegrations),
        deductionsIn: listOf(b, l.deductions),
        reportEnArriereDemandeIn: money(0),
        beneficeExercicePrecedentIn: money(0),
        deficitsAnterieursIn: money(0),
      })
    }
    const e342 = exemptions({ '987': 30_000_50, '993': 10_000 * EUR })
    expect(eur(e342)).toBe(40_001)
    // 100 000 + 1 000 − 500 − 40 001
    expect(eur(fiscal(100_000 * EUR, { '330': 1_000 * EUR, '350': 500 * EUR, '342': cents(e342) }).ligne352)).toBe(60_499)
    const parts = partsOf(t.B33.casesDont(inputs('248 655 643 645 647 648 641 990 649 330 350', { '330': 1_000 * EUR, '350': 500 * EUR, '248': -200 * EUR, '655': 300 * EUR, '649': 201 * EUR })))
    expect(parts.lines).toMatchObject({ '248': -200, '655': 300, '649': 201 })
    expect(parts.allWithin).toBe(true)
    expect(eur(exemptions({ '987': 100 * EUR }))).toBe(100)
    expect(eur(fiscal(0, { '342': 5 * EUR }).ligne354)).toBe(5)
  })

  it('2033-C box 579, plus-values taxables à 19 %', () => {
    expect(eur(t.C33.plusValuesTaxablesA19PourCent({ plusValuesIn: money(BIG) }).ligne579)).toBe(30_000_001)
  })

  it('2033-D 380 and 326 on the millésime 2025 only', () => {
    if (m === 2025) {
      const r = D33_25.cotisationsObligatoires({ cotisationsObligatoiresIn: money(1_000 * EUR), dontDeductiblesIn: money(1_001 * EUR) })
      expect([lines(r, '380 326'), r.dontCompris]).toEqual([{ '380': 1_000, '326': 1_001 }, false])
    } else expect('cotisationsObligatoires' in D33).toBe(false)
  })

  it('2033-E workforce 376, the cadre of the mono-établissement 020, 022, 023, 026 and the period 024 to 016', () => {
    const va = t.E33.valeurAjoutee({ chiffreDAffairesIn: [money(900_000 * EUR)], autresProduitsIn: [], chargesIn: [], ligne117In: money(0) })
    const r = t.E33.effectifsEtMonoEtablissement({
      effectifsALaFinDesTrimestresIn: headcounts([2, 3, 3, 4]),
      ligne657In: decimal(1),
      ligne651In: decimal(0),
      ligne861In: decimal(4),
      ligne020In: true,
      ...WAIVER,
      ligne106In: va.ligne106,
      dureeMoisIn: integer(6),
      dateAppreciationIn: date(`${m}-01-01`),
      ligne023In: integer(3),
      chiffreAffairesDuGroupeIn: money(BIG),
      debutDeLaPeriodeDeReferenceIn: date(`${m - 1}-07-01`),
      finDeLaPeriodeDeReferenceIn: date(`${m - 1}-12-31`),
    })
    expect([decimalOf(r.ligne376), r.effectifsCompris, r.dispenseDu1330Cvae]).toEqual([3, false, true])
    expect(lines(r, '022 026')).toEqual({ '022': 1_800_000, '026': 30_000_001 })
    expect([isoDate(r.ligne016), r.periodeOrdonnee]).toEqual([`${m - 1}-12-31`, true])
  })
})
