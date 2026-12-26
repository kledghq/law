import { describe, expect, it } from 'vitest'
import * as Cgi_117_quater from '../../src/modules/Cgi_117_quater.js'
import * as Cgi_125_a from '../../src/modules/Cgi_125_a.js'
import * as Cgi_1671_c from '../../src/modules/Cgi_1671_c.js'
import * as Cgi_1678_quater from '../../src/modules/Cgi_1678_quater.js'
import * as Cgi_187 from '../../src/modules/Cgi_187.js'
import * as Cgi_235_ter from '../../src/modules/Cgi_235_ter.js'
import * as Cgi_242_quater from '../../src/modules/Cgi_242_quater.js'
import * as Cgi_242_ter from '../../src/modules/Cgi_242_ter.js'
import * as Cgian3_49_d from '../../src/modules/Cgian3_49_d.js'
import * as Cgian3_49_i from '../../src/modules/Cgian3_49_i.js'
import * as Cgian4_4_j from '../../src/modules/Cgian4_4_j.js'
import * as Ifu2561 from '../../src/modules/Ifu2561_2026_feuillet.js'
import * as Rcm2777 from '../../src/modules/Rcm2777_2026_declaration.js'
import * as L136_7 from '../../src/modules/Securite_sociale_l136_7.js'
import { absent, cents, date, decimal, int, integer, isoDate, money, optional, percentOf, present, textInForce, type Money } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const president = { residentInFrance: true, referenceIncome: 8_000_000, jointTaxation: false }

// CGI 242 quater: the exemption request made on `requestedOn` for a payment on `paidOn`.
const request = (paidOn: string, requestedOn: string) => Cgi_242_quater.demandeDeDispense({ ...on(paidOn), dateDemandeIn: date(requestedOn) })

interface Beneficiary {
  residentInFrance: boolean
  referenceIncome: number
  jointTaxation: boolean
  requestedOn?: string
}

// CGI 117 quater, with the exemption in time as CGI 242 quater says.
const dividend = (paidOn: string, b: Beneficiary, gross: number, more: { inPea?: boolean } = {}) =>
  Cgi_117_quater.prelevementRevenusDistribues({
    ...on(paidOn),
    domicilieEnFranceIn: b.residentInFrance,
    payeurEtabliEnFranceIn: true,
    comprisDansUnBeneficeProfessionnelIn: false,
    titresDUnPeaIn: more.inPea ?? false,
    exonere163QuinquiesIn: false,
    revenuFiscalDeReferenceIn: money(b.referenceIncome),
    impositionCommuneIn: b.jointTaxation,
    dispenseDemandeeIn: b.requestedOn !== undefined && request(paidOn, b.requestedOn).dansLeDelai,
    montantBrutIn: money(gross),
  })

// CGI 125 A, with the exemption in time as CGI 242 quater says.
const interest = (paidOn: string, b: Beneficiary, gross: number) =>
  Cgi_125_a.prelevementInterets({
    ...on(paidOn),
    domicilieEnFranceIn: b.residentInFrance,
    payeurEtabliEnFranceIn: true,
    exonereArticle157In: false,
    revenuFiscalDeReferenceIn: money(b.referenceIncome),
    impositionCommuneIn: b.jointTaxation,
    dispenseDemandeeIn: b.requestedOn !== undefined && request(paidOn, b.requestedOn).dansLeDelai,
    montantBrutIn: money(gross),
  })

describe('Cgi_242_quater.demandeDeDispense (CGI 242 quater)', () => {
  it('is 30 November of the year before the payment', () => {
    const r = request('2026-06-15', '2025-11-30')
    expect(r.applicable).toBe(true)
    expect(isoDate(r.dateLimite)).toBe('2025-11-30')
    expect(int(r.anneeRevenuFiscalDeReference)).toBe(2024)
    expect(r.dansLeDelai).toBe(true)
    expect(request('2026-06-15', '2025-12-01').dansLeDelai).toBe(false)
  })
  it('has no exemption without a request (CGI 117 quater, payment as a whole)', () => {
    const r = Cgi_117_quater.prelevementDuPaiement({
      ...on('2026-06-15'),
      domicilieEnFranceIn: true,
      payeurEtabliEnFranceIn: true,
      comprisDansUnBeneficeProfessionnelIn: false,
      titresDUnPeaIn: false,
      exonere163QuinquiesIn: false,
      revenuFiscalDeReferenceIn: money(1_000_000),
      impositionCommuneIn: false,
      dateDemandeDispenseIn: absent,
      montantBrutIn: money(100_000),
    })
    expect(r.demandeDansLeDelai).toBe(false)
    expect(r.dispense).toBe(false)
  })
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_242_quater, '2017-12-31')).toBeNull()
    expect(request('2017-12-31', '2017-12-31').applicable).toBe(false)
  })
})

describe('Cgi_117_quater and Cgi_1671_c (CGI 117 quater, 1671 C)', () => {
  it('withholds 12,8 % of a SASU dividend, due on the 15th of the next month', () => {
    expect(textInForce(Cgi_117_quater, '2026-06-15')?.version).toBe('Cgi117quater2018_01_01')
    const r = dividend('2026-06-15', president, 1_000_000)
    expect(r.applicable).toBe(true)
    expect(r.assujetti).toBe(true)
    expect(r.opereParLePayeur).toBe(true)
    expect(percentOf(r.taux)).toBe(12.8)
    expect(cents(r.prelevement)).toBe(128_000)
    expect(cents(r.seuilDispense)).toBe(5_000_000)
    expect(r.dispensePossible).toBe(false)
    expect(isoDate(request('2026-06-15', '2026-06-15').dateLimite)).toBe('2025-11-30')
    expect(isoDate(Cgi_1671_c.versement(on('2026-06-15')).dateLimite)).toBe('2026-07-15')
  })
  it('exempts below 50 000 € (75 000 € jointly) when asked in time', () => {
    const base = { residentInFrance: true, jointTaxation: false }
    const exempted = dividend('2026-03-10', { ...base, referenceIncome: 4_999_999, requestedOn: '2025-11-15' }, 1_000_000)
    expect(exempted.dispense).toBe(true)
    expect(exempted.assujetti).toBe(false)
    expect(cents(exempted.prelevement)).toBe(0)
    const late = dividend('2026-03-10', { ...base, referenceIncome: 4_999_999, requestedOn: '2025-12-01' }, 1_000_000)
    expect(late.dispense).toBe(false)
    expect(cents(late.prelevement)).toBe(128_000)
    const atThreshold = dividend('2026-03-10', { ...base, referenceIncome: 5_000_000, requestedOn: '2025-11-15' }, 1_000_000)
    expect(atThreshold.dispensePossible).toBe(false)
    expect(cents(atThreshold.prelevement)).toBe(128_000)
    const joint = dividend('2026-03-10', { ...base, jointTaxation: true, referenceIncome: 7_499_999, requestedOn: '2025-11-15' }, 1_000_000)
    expect(cents(joint.seuilDispense)).toBe(7_500_000)
    expect(joint.dispense).toBe(true)
  })
  it('does not apply to non-residents, PEA shares, or before 2018', () => {
    const nonResident = dividend('2026-03-10', { ...president, residentInFrance: false }, 100_000)
    expect(nonResident.assujetti).toBe(false)
    expect(cents(nonResident.prelevement)).toBe(0)
    expect(dividend('2026-03-10', president, 100_000, { inPea: true }).assujetti).toBe(false)
    expect(textInForce(Cgi_117_quater, '2017-12-31')).toBeNull()
    expect(dividend('2017-12-31', president, 100_000).applicable).toBe(false)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(dividend('2026-12-31', president, 3_000_000_000).prelevement)).toBe(384_000_000)
    expect(isoDate(Cgi_1671_c.versement(on('2026-12-31')).dateLimite)).toBe('2027-01-15')
  })
})

describe('Cgi_125_a and Cgi_1678_quater (CGI 125 A, 1678 quater)', () => {
  it('withholds 12,8 % on current-account interest, out of the October instalment', () => {
    expect(textInForce(Cgi_125_a, '2026-12-31')?.version).toBe('Cgi125a2018_12_01')
    const r = interest('2026-12-31', president, 123_456)
    expect(r.assujetti).toBe(true)
    expect(cents(r.prelevement)).toBe(15_802)
    expect(cents(r.seuilDispense)).toBe(2_500_000)
    const due = Cgi_1678_quater.versement({ ...on('2026-12-31'), compteCourantDAssocieIn: true })
    expect(isoDate(due.dateLimite)).toBe('2027-01-15')
    expect(due.dansLAcompteDOctobre).toBe(false)
  })
  it('exempts below 25 000 € when asked in time', () => {
    const r = interest('2026-05-01', { residentInFrance: true, referenceIncome: 2_499_999, jointTaxation: false, requestedOn: '2025-11-30' }, 100_000)
    expect(r.dispense).toBe(true)
    expect(cents(r.prelevement)).toBe(0)
  })
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_125_a, '2017-12-31')).toBeNull()
    expect(interest('2017-12-31', president, 100).applicable).toBe(false)
  })
})

describe('Securite_sociale_l136_7 (CSS L136-7)', () => {
  const input = (day: string, nature: 'RevenusDistribues' | 'ProduitsDePlacementARevenuFixe', gross: number, more: { foreignSocialSecurity?: boolean; justifiedToPayer?: boolean } = {}) => ({
    ...on(day),
    natureIn: L136_7.NatureDuRevenu[nature](null),
    domicilieEnFranceIn: true,
    payeurEtabliEnFranceIn: true,
    planDEpargneEnActionsIn: false,
    dejaSoumisCommeRevenusDActiviteIn: false,
    regimeDeSecuriteSocialeEtrangerIn: more.foreignSocialSecurity ?? false,
    justifieAupresDuPayeurIn: more.justifiedToPayer ?? false,
    montantBrutIn: money(gross),
  })
  const levies = (...a: Parameters<typeof input>) => L136_7.prelevementsSociauxALaSource(input(...a))
  const field = (...a: Parameters<typeof input>) => {
    const { montantBrutIn: _, ...rest } = input(...a)
    return L136_7.contributionALaSource(rest)
  }
  const totalRate = (r: ReturnType<typeof levies>) => percentOf(r.tauxCsg) + percentOf(r.tauxCrds) + percentOf(r.tauxSolidarite)

  it('withholds 17,2 % on a 2025 dividend', () => {
    const c = field('2025-06-15', 'RevenusDistribues', 1_000_000)
    expect(c.applicable).toBe(true)
    expect(c.assujetti).toBe(true)
    expect(c.preleveeParLePayeur).toBe(true)
    expect(c.recouvreeComme117Quater).toBe(true)
    expect(c.dansLAcompteDOctobre).toBe(false)
    const r = levies('2025-06-15', 'RevenusDistribues', 1_000_000)
    expect(percentOf(r.tauxCsg)).toBe(9.2)
    expect(cents(r.csg)).toBe(92_000)
    expect(cents(r.crds)).toBe(5_000)
    expect(cents(r.solidarite)).toBe(75_000)
    expect(totalRate(r)).toBeCloseTo(17.2, 9)
    expect(cents(r.total)).toBe(172_000)
    expect(isoDate(Cgi_1671_c.versement(on('2025-06-15')).dateLimite)).toBe('2025-07-15')
  })
  it('withholds 18,6 % from 2026', () => {
    const r = levies('2026-06-15', 'RevenusDistribues', 1_000_000)
    expect(percentOf(r.tauxCsg)).toBe(10.6)
    expect(cents(r.csg)).toBe(106_000)
    expect(totalRate(r)).toBeCloseTo(18.6, 9)
    expect(cents(r.total)).toBe(186_000)
  })
  it('keeps only the prélèvement de solidarité for a justified "de Ruyter" beneficiary', () => {
    const more = { foreignSocialSecurity: true, justifiedToPayer: true }
    const c = field('2026-06-15', 'ProduitsDePlacementARevenuFixe', 1_000_000, more)
    expect(c.assujetti).toBe(true)
    expect(c.preleveeParLePayeur).toBe(false)
    expect(c.recouvreeComme117Quater).toBe(false)
    expect(c.dansLAcompteDOctobre).toBe(true)
    const r = levies('2026-06-15', 'ProduitsDePlacementARevenuFixe', 1_000_000, more)
    expect(cents(r.csg)).toBe(0)
    expect(cents(r.crds)).toBe(0)
    // PrelevementsSociauxALaSource takes the levy of CGI 235 ter on the base of the CSG (nil here), so the
    // prélèvement de solidarité the beneficiary still bears is computed by CGI 235 ter on the gross amount.
    const solidarity = Cgi_235_ter.prelevementDeSolidarite({ ...on('2026-06-15'), revenusIn: Cgi_235_ter.Revenus.ProduitsDePlacement(null), assietteIn: money(1_000_000) })
    expect(cents(solidarity.prelevement)).toBe(75_000)
  })
  it('handles amounts above 2^31 cents, and has no rule before 2019', () => {
    expect(cents(levies('2026-06-15', 'RevenusDistribues', 3_000_000_000).total)).toBe(558_000_000)
    expect(levies('2018-12-31', 'RevenusDistribues', 100).applicable).toBe(false)
  })
})

// The lines « base × taux » of the 2777-SD 2026.
const RATE_LINES = [
  'AB', 'CO', 'DC', 'DE', 'DF', 'DK', 'DG', 'DH', 'DI', 'DL', 'DP', 'DQ', 'DD', 'DO', 'EA', 'CL', 'GH', 'GI',
  'HA', 'HF', 'HK', 'HD', 'HE', 'PP', 'PW', 'PN', 'QE', 'QG', 'QI', 'PY', 'QA', 'QB', 'QC', 'QD', 'PR', 'PF',
  'QF', 'QH', 'AAA', 'AAB', 'AAC', 'AAD', 'AAE', 'AAF', 'AAG', 'AAH', 'AAI',
] as const
type RateLine = (typeof RATE_LINES)[number]

const zero = money(0)
const f2777 = (input: Partial<Rcm2777.DeclarationIn> & { moisDeclareIn: Rcm2777.DeclarationIn['moisDeclareIn'] }) =>
  Rcm2777.declaration({
    ligneServieIn: Rcm2777.Declaration2777.Mensuelle(null),
    paiementsIn: [],
    basesIn: [],
    cadre5In: [],
    retenuesConventionnellesIn: [],
    montantHlIn: zero,
    montantHjIn: zero,
    montantJkIn: zero,
    regularisations5000In: [],
    montantMmIn: zero,
    montantNpIn: zero,
    montantNqIn: zero,
    baseRyIn: zero,
    baseAbaIn: zero,
    baseAbbIn: zero,
    baseAbcIn: zero,
    baseAbdIn: zero,
    verseRyIn: zero,
    verseAbaIn: zero,
    verseAbbIn: zero,
    verseAbcIn: zero,
    verseAbdIn: zero,
    creditTcIn: zero,
    demandeIn: Rcm2777.DemandeSurCredit.AucuneDemande(null),
    ...input,
  })
const payment = (income: 'RevenusDistribues' | 'Interets', paidOn: string, withholdingBase: number, socialLeviesBase: number) => ({
  nature: Rcm2777.NatureDuPaiement[income](null),
  datePaiement: date(paidOn),
  basePrelevement: money(withholdingBase),
  baseContributions: money(socialLeviesBase),
})
const lower = (code: string) => code.charAt(0) + code.slice(1).toLowerCase()
// A box of the return: `ligneXx` (amount) or `baseXx`, in cents.
const box = (r: Rcm2777.Declaration, code: string, kind: 'ligne' | 'base' = 'ligne') => cents((r as unknown as Record<string, Money>)[`${kind}${lower(code)}`])
const boxes = (r: Rcm2777.Declaration, codes: string[]) => Object.fromEntries(codes.map((c) => [c, box(r, c)]))

describe('Rcm2777_2026_declaration and the due date (2777-SD 2026)', () => {
  it('lays out a SASU dividend', () => {
    const r = f2777({ moisDeclareIn: date('2026-06-15'), paiementsIn: [payment('RevenusDistribues', '2026-06-15', 1_000_000, 1_000_000)] })
    expect(boxes(r, ['EA', 'IL', 'OP', 'QI', 'QG', 'QH', 'AAC', 'QR'])).toEqual({ EA: 128_000, IL: 128_000, OP: 128_000, QI: 106_000, QG: 0, QH: 75_000, AAC: 5_000, QR: 314_000 })
  })
  it('rounds each base and line to the euro', () => {
    const r = f2777({
      moisDeclareIn: date('2025-12-31'),
      paiementsIn: [payment('RevenusDistribues', '2025-12-31', 0, 123_449), payment('Interets', '2025-12-31', 10_050, 10_050)],
    })
    expect(box(r, 'AB', 'base')).toBe(10_100)
    expect(boxes(r, ['AB', 'QG', 'QH', 'AAC', 'AAI', 'QR'])).toEqual({ AB: 1_300, QG: 12_300, QH: 10_000, AAC: 600, AAI: 100, QR: 24_300 })
  })
  it('is due on the 15th of the next month', () => {
    expect(isoDate(Cgi_1671_c.versement(on('2026-01-31')).dateLimite)).toBe('2026-02-15')
    expect(isoDate(Cgi_1678_quater.versement({ ...on('2026-12-01'), compteCourantDAssocieIn: true }).dateLimite)).toBe('2027-01-15')
    expect(Cgi_1671_c.versement(on('2012-12-31')).applicable).toBe(false)
  })
})

describe('Cgi_187.tauxDeLaRetenue (CGI 119 bis, 187)', () => {
  type Product = keyof typeof Cgi_187.Produit
  const rate = (day: string, beneficiary: 'PersonneMorale' | 'PersonnePhysique', more: { income?: Product; nonCooperativeState?: boolean; payerProof?: boolean } = {}) =>
    Cgi_187.tauxDeLaRetenue({
      ...on(day),
      beneficiaireIn: Cgi_187.Beneficiaire[beneficiary](null),
      produitIn: Cgi_187.Produit[more.income ?? 'AutresRevenus'](null),
      payeDansUnEtatNonCooperatifIn: more.nonCooperativeState ?? false,
      preuveDuDebiteurIn: more.payerProof ?? false,
    })
  const percent = (...a: Parameters<typeof rate>) => {
    const r = rate(...a)
    expect(r.applicable).toBe(true)
    return percentOf(r.taux)
  }
  it('takes the normal rate of 219 for a legal person, 12,8 % for a natural person, 75 % in a non-cooperative State', () => {
    expect(percent('2026-06-15', 'PersonneMorale')).toBe(25)
    expect(textInForce(Cgi_187, '2026-06-15')?.version).toBe('Cgi187_2025_02_16')
    expect(percent('2018-06-15', 'PersonnePhysique')).toBe(12.8)
    expect(textInForce(Cgi_187, '2018-06-15')?.version).toBe('Cgi187_2018_01_01')
    expect(percent('2026-06-15', 'PersonneMorale', { nonCooperativeState: true })).toBe(75)
    expect(percent('2026-06-15', 'PersonneMorale', { nonCooperativeState: true, payerProof: true })).toBe(25)
    expect(percent('2026-06-15', 'PersonneMorale', { income: 'InteretsDesObligationsNegociables' })).toBe(17)
    expect(percent('2026-06-15', 'PersonneMorale', { income: 'RevenusDesValeursEmisesDepuis1965' })).toBe(15)
    expect(percent('2026-06-15', 'PersonnePhysique', { income: 'InteretsDesObligationsNegociables' })).toBe(12.8)
  })
  it('has no rule before 2018, for a legal person before 219 is written (2023), nor for 219 bis', () => {
    expect(rate('2017-12-31', 'PersonnePhysique').applicable).toBe(false)
    expect(rate('2022-12-31', 'PersonneMorale').applicable).toBe(false)
    expect(percent('2019-06-15', 'PersonneMorale')).toBe(30)
    expect(rate('2026-06-15', 'PersonneMorale', { income: 'DividendesDOrganismesNonLucratifs' }).applicable).toBe(false)
  })
})

describe('Rcm2777_2026_declaration: every box of the 2777-SD 2026', () => {
  const lines = (r: Rcm2777.Declaration) => Object.fromEntries(RATE_LINES.map((l) => [l, { baseCents: box(r, l, 'base'), amountCents: box(r, l) }]))
  const base = (line: RateLine, b: number) => ({ ligne: Rcm2777.LigneATaux[line](null), base: money(b) })

  it('applies the rate of each line to a base of 1 000 €', () => {
    const r = f2777({ moisDeclareIn: date('2026-06-15'), basesIn: RATE_LINES.map((l) => base(l, 100_000)) })
    const rates: Record<string, number> = { AB: 128, CO: 750, DC: 50, DE: 350, DF: 150, DK: 75, DG: 450, DH: 250, DI: 150, DL: 75, DP: 75, DQ: 128, DD: 75, DO: 750, EA: 128, CL: 400, GH: 150, GI: 128, HA: 750, HF: 750, HK: 250, HD: 150, HE: 128, PP: 34, PW: 75, PN: 82, QE: 99, QG: 92, QI: 106, PY: 20, QA: 22, QB: 34, QC: 54, QD: 45, PR: 3, PF: 11, QF: 20, QH: 75 }
    const all = lines(r)
    for (const line of RATE_LINES) expect(all[line], line).toEqual({ baseCents: 100_000, amountCents: (rates[line] ?? 5) * 100 })
    expect(boxes(r, ['HG', 'HH', 'HI', 'IL', 'OP', 'PQ', 'PS', 'PG', 'PU', 'QR'])).toEqual({ HG: 87_800, HH: 115_000, HI: 202_800, IL: 629_000, OP: 629_000, PQ: 48_800, PS: 17_500, PG: 10_600, PU: 4_500, QR: 710_700 })
    expect(r.acompteAu15Octobre).toBe(false)
  })
  it('fills cadres 5, 7 and 9', () => {
    const cadre5 = (line: 'CQ' | 'CZ', a: number, b: number, c: number, d: number, rate = 0) => ({ ligne: Rcm2777.LigneDuCadre5[line](null), a: money(a), b: money(b), c: money(c), d: money(d), tauxConventionnel: decimal(rate) })
    const r = f2777({
      moisDeclareIn: date('2026-06-15'),
      cadre5In: [cadre5('CQ', 10_000_000, 0, 2_500_000, 0), cadre5('CZ', 1_000_000, 200_000, 100_000, 100_000, 0.05)],
      retenuesConventionnellesIn: [
        { personnePhysique: true, taux: decimal(0.15), base: money(100_000) },
        { personnePhysique: false, taux: decimal(0.05), base: money(200_000) },
      ],
      basesIn: [base('HE', 100_000)],
      montantHlIn: money(4_950),
      montantJkIn: money(1_000),
      regularisations5000In: [{ moisDeVersement: date('2026-03-01'), horsPfu: money(10_040), pfu: money(5_000) }],
      montantMmIn: money(500),
    })
    expect({ CQ: [box(r, 'CQ', 'base'), box(r, 'CQ')], CZ: [box(r, 'CZ', 'base'), box(r, 'CZ')], CY: [box(r, 'CY', 'base'), box(r, 'CY')] }).toEqual({ CQ: [7_500_000, 1_875_000], CZ: [1_000_000, 50_000], CY: [0, 0] })
    expect(r.retenuesConventionnellesCalculees.map(cents)).toEqual([15_000, 10_000])
    expect(boxes(r, ['HG', 'HH', 'HI', 'HL', 'JK', 'KY', 'KX', 'LM', 'MM', 'IL', 'OP'])).toEqual({ HG: 27_800, HH: 10_000, HI: 37_800, HL: 5_000, JK: 1_000, KY: 10_000, KX: 5_000, LM: 15_000, MM: 500, IL: 1_962_800, OP: 1_946_300 })
    expect(r.regularisations5000C.map(cents)).toEqual([15_000])
  })
  it('lays out the advance return of September and the regularisations of January and February', () => {
    const advance = f2777({
      moisDeclareIn: date('2026-09-15'),
      ligneServieIn: Rcm2777.Declaration2777.DeclarationDAcompte(null),
      paiementsIn: [payment('RevenusDistribues', '2026-09-15', 100_000, 100_000)],
      baseRyIn: money(1_000_000),
      baseAbaIn: money(1_000_000),
      baseAbbIn: money(1_000_000),
      baseAbcIn: money(1_000_000),
    })
    expect(advance.acompteAu15Octobre).toBe(true)
    expect(boxes(advance, ['RY', 'ABA', 'ABB', 'ABC', 'ABD', 'QR'])).toEqual({ RY: 900_000, ABA: 154_800, ABB: 154_800, ABC: 167_400, ABD: 0, QR: 31_400 + 900_000 + 154_800 + 154_800 + 167_400 })
    const january = f2777({
      moisDeclareIn: date('2026-12-15'),
      ligneServieIn: Rcm2777.Declaration2777.RegularisationDeJanvier(null),
      paiementsIn: [payment('RevenusDistribues', '2026-12-15', 1_000_000, 1_000_000)],
      verseRyIn: money(90_000),
      verseAbaIn: money(154_800),
      verseAbcIn: money(167_400),
      demandeIn: Rcm2777.DemandeSurCredit.Report(null),
    })
    expect(boxes(january, ['SE', 'SI', 'SF', 'QR', 'QT', 'QS'])).toEqual({ SE: 203_000 - 90_000 - 135_000, SI: 111_000 - 187_200, SF: -98_200, QR: -98_200, QT: 98_200, QS: 0 })
    expect(cents(january.credit)).toBe(98_200)
    expect(january.reportPossible).toBe(true)
    const february = f2777({
      moisDeclareIn: date('2027-01-15'),
      ligneServieIn: Rcm2777.Declaration2777.RegularisationDeFevrier(null),
      verseAbbIn: money(154_800),
      verseAbdIn: money(167_400),
      creditTcIn: money(98_200),
      demandeIn: Rcm2777.DemandeSurCredit.Report(null),
    })
    expect(boxes(february, ['TJ', 'TC', 'TG', 'QT'])).toEqual({ TJ: -187_200, TC: 98_200, TG: -187_200 - 98_200 - 135_000, QT: 0 })
    expect(february.reportPossible).toBe(false)
  })
  it('keeps the monthly lines of a dividend unchanged, and handles amounts above 2^31 cents', () => {
    const r = f2777({ moisDeclareIn: date('2026-06-15'), paiementsIn: [payment('RevenusDistribues', '2026-06-15', 3_000_000_000, 3_000_000_000)] })
    expect(box(r, 'EA')).toBe(384_000_000)
    expect(box(r, 'QI')).toBe(318_000_000)
  })
  it('takes no rate from an article before it is written', () => {
    const r = f2777({ moisDeclareIn: date('2017-12-31'), basesIn: [base('EA', 100_000), base('HK', 100_000), base('AAA', 100_000)] })
    expect(boxes(r, ['EA', 'HK', 'AAA'])).toEqual({ EA: 0, HK: 0, AAA: 500 })
  })
})

const feuillet = (input: Partial<Ifu2561.FeuilletIn>) =>
  Ifu2561.feuillet({
    paiementsIn: [],
    paiementsNonResidentsIn: [],
    montantsIn: [],
    pourCompteDeTiersIn: false,
    beneficiaireIn: Ifu2561.Beneficiaire.PersonnePhysiqueHomme(null),
    neALEtrangerIn: false,
    natureDuCompteIn: Ifu2561.NatureDuCompte.NonIndiquee(null),
    typeDeCompteIn: Ifu2561.TypeDeCompte.NonIndique(null),
    periodeDeReferenceIn: absent,
    dateDeNaissanceIn: absent,
    dateDOuvertureDuPlanIn: absent,
    dateDuPremierRetraitIn: absent,
    dateDOuvertureDuPepIn: absent,
    exerciceDecaleIn: false,
    ...input,
  })
const ifuPayment = (nature: keyof typeof Ifu2561.NatureDuRevenu, gross: number, withholding: number, levies: keyof typeof Ifu2561.PrelevementsSociaux) => ({
  nature: Ifu2561.NatureDuRevenu[nature](null),
  montantBrut: money(gross),
  prelevement: money(withholding),
  prelevementsSociaux: Ifu2561.PrelevementsSociaux[levies](null),
})
const zone = (z: string, c: number) => ({ zone: (Ifu2561.ZoneDeMontant as Record<string, (v: null) => Ifu2561.ZoneDeMontant>)[`Zone${z}`](null), montant: money(c) })
const zonesOf = (r: Ifu2561.Feuillet, codes: string[]) => Object.fromEntries(codes.map((c) => [c, cents((r as unknown as Record<string, Money>)[`zone${lower(c)}`])]))

describe('Cgi_242_ter, Cgian3_49_d, Cgian3_49_i and Ifu2561_2026_feuillet (CGI 242 ter; ann. III 49 D; 2561)', () => {
  const ifu = (day: string, paid: boolean, intraGroup = false) =>
    Cgi_242_ter.declarationIFU({ ...on(day), revenusDeCapitauxMobiliersPayesIn: paid, uniquementProduitsExoneres157In: false, uniquementDistributionsIntraGroupeIn: intraGroup })
  it('files by 15 February with a copy to the beneficiary', () => {
    const r = ifu('2026-06-15', true)
    expect(r.applicable).toBe(true)
    expect(r.declarationRequise).toBe(true)
    expect(r.procedeInformatiqueObligatoire).toBe(true)
    expect(r.copieAuBeneficiaire).toBe(true)
    expect(r.individualiserAbattement40).toBe(true)
    // Ann. III 49 D and 49 I as in force at the filing, in the next year.
    expect(Cgian3_49_i.remiseAuClient(on('2027-01-01')).etatRemisAuClient).toBe(true)
    expect(isoDate(Cgian3_49_d.depot({ ...on('2027-01-01'), anneeDesPaiementsIn: integer(2026) }).dateLimite)).toBe('2027-02-15')
    expect(ifu('2026-06-15', false).declarationRequise).toBe(false)
    expect(ifu('2026-06-15', true, true).declarationRequise).toBe(false)
    expect(ifu('2017-06-15', true).applicable).toBe(false)
  })
  it('fills AY (2DC), AD (2CK) and DQ (2BH)', () => {
    const r = feuillet({ paiementsIn: [ifuPayment('RevenusDistribuesEligibles', 1_000_000, 128_000, 'Appliques'), ifuPayment('ProduitsDePlacementARevenuFixe', 100_049, 12_806, 'Appliques')] })
    expect(zonesOf(r, ['AY', 'AZ', 'AR', 'AD', 'DQ', 'BX'])).toEqual({ AY: 1_000_000, AZ: 0, AR: 100_000, AD: 140_800, DQ: 1_100_000, BX: 0 })
  })
  it('puts "de Ruyter" income in BX, not DQ, and handles large amounts', () => {
    const r = feuillet({ paiementsIn: [ifuPayment('RevenusDistribuesEligibles', 3_000_000_000, 384_000_000, 'SeulPrelevementDeSolidarite')] })
    expect(zonesOf(r, ['AY', 'AD', 'DQ', 'BX'])).toEqual({ AY: 3_000_000_000, AD: 384_000_000, DQ: 0, BX: 3_000_000_000 })
  })
})

describe('Cgian4_4_j.releveDesFraisGeneraux (CGI ann. IV 4 J)', () => {
  const statement = (day: string, employees: number, pay: number[], gifts = 0) =>
    Cgian4_4_j.releveDesFraisGeneraux({
      ...on(day),
      entrepriseConcerneeIn: true,
      effectifIn: integer(employees),
      remunerationsIn: pay.map((c, i) => ({ rang: integer(i), montant: money(c) })),
      fraisDeVoyageIn: zero,
      vehiculesEtImmeublesIn: zero,
      cadeauxIn: money(gifts),
      fraisDeReceptionIn: zero,
    })
  it('is required when the president of a SASU earns more than 50 000 €', () => {
    const at = statement('2026-12-31', 0, [5_000_000])
    expect(at.applicable).toBe(true)
    expect(at.releveRequis).toBe(false)
    expect(int(at.nombreDePersonnes)).toBe(5)
    const above = statement('2026-12-31', 0, [5_000_001])
    expect(above.releveRequis).toBe(true)
    expect(above.depassementIndividuel).toBe(true)
    expect(above.depassementEnsemble).toBe(false)
  })
  it('raised the total of the 5 best-paid from 150 000 € to 270 000 € on 2025-02-02', () => {
    const six = [4_500_000, 4_500_000, 4_500_000, 4_500_000, 4_500_000, 4_500_000]
    const before = statement('2025-02-01', 6, six)
    expect(cents(before.totalMieuxRemunerees)).toBe(22_500_000)
    expect(cents(before.seuilEnsemble)).toBe(15_000_000)
    expect(before.releveRequis).toBe(true)
    const after = statement('2025-02-02', 6, six)
    expect(cents(after.seuilEnsemble)).toBe(27_000_000)
    expect(after.releveRequis).toBe(false)
    const large = statement('2026-12-31', 201, [])
    expect(int(large.nombreDePersonnes)).toBe(10)
    expect(cents(large.seuilEnsemble)).toBe(54_000_000)
  })
  it('counts the other categories and has no rule before 2016-06-13', () => {
    const gifts = statement('2021-06-11', 1, [], 300_001)
    expect(gifts.releveRequis).toBe(true)
    expect(cents(gifts.valeurUnitaireObjetsPublicitaires)).toBe(6_900)
    const big = statement('2026-12-31', 1, [3_000_000_000])
    expect(cents(big.totalMieuxRemunerees)).toBe(3_000_000_000)
    expect(big.releveRequis).toBe(true)
    expect(textInForce(Cgian4_4_j, '2016-06-12')).toBeNull()
    expect(statement('2016-06-12', 1, []).applicable).toBe(false)
  })
})

describe('Ifu2561_2026_feuillet: every zone of the 2561 2026', () => {
  it('adds the amounts given zone by zone and fills the coded zones', () => {
    const r = feuillet({
      paiementsIn: [ifuPayment('RevenusDistribuesEligibles', 100_040, 12_805, 'Appliques')],
      montantsIn: [zone('BW', 9_950), zone('KF', 1_049), zone('AY', 10_000), zone('AN', 3_000_000_000)],
      beneficiaireIn: Ifu2561.Beneficiaire.PersonnePhysiqueFemme(null),
      neALEtrangerIn: true,
      natureDuCompteIn: Ifu2561.NatureDuCompte.CompteBancaire(null),
      typeDeCompteIn: Ifu2561.TypeDeCompte.CompteSimple(null),
      dateDeNaissanceIn: present(date('1980-02-29')),
    })
    expect(zonesOf(r, ['AY', 'AD', 'DQ', 'BW', 'KF', 'AN', 'AW'])).toEqual({ AY: 110_000, AD: 12_800, DQ: 100_000, BW: 10_000, KF: 1_000, AN: 3_000_000_000, AW: 0 })
    expect([r.zoneAb.tag, r.zoneAo.tag, r.zoneAf.tag, r.zoneAh.tag, r.zoneBr.tag]).toEqual(['B', 'Case2', 'Code99', 'CompteBancaire', 'CompteSimple'])
    const day = optional(r.zoneAc)
    expect(day && isoDate(day)).toBe('1980-02-29')
    expect(optional(r.zoneAq)).toBeNull()
    expect(r.zoneCy).toBe(false)
  })
  it('ticks box 1 for a joint account, nothing for a legal person', () => {
    const joint = feuillet({ beneficiaireIn: Ifu2561.Beneficiaire.PersonnePhysiqueFemme(null), typeDeCompteIn: Ifu2561.TypeDeCompte.CompteJointEntreEpouxOuPartenairesDePacs(null), pourCompteDeTiersIn: true })
    expect([joint.zoneAo.tag, joint.zoneBr.tag, joint.zoneAb.tag, joint.zoneAf.tag]).toEqual(['Case1', 'CompteJointEntreEpouxOuPartenairesDePacs', 'T', 'CodeDuDepartement'])
    const company = feuillet({
      beneficiaireIn: Ifu2561.Beneficiaire.PersonneMorale(null),
      montantsIn: [zone('BN', 10_000), zone('BP', 1_280)],
      periodeDeReferenceIn: present(date('2026-06-30')),
      exerciceDecaleIn: true,
    })
    expect([company.zoneAo.tag, company.zoneAf.tag, company.zoneAh.tag]).toEqual(['AucunCode', 'SansObjet', 'NonIndiquee'])
    const period = optional(company.zoneAq)
    expect(period && isoDate(period)).toBe('2026-06-30')
    expect(company.zoneCy).toBe(true)
    expect(zonesOf(company, ['BN', 'BP'])).toEqual({ BN: 10_000, BP: 1_300 })
  })
})
