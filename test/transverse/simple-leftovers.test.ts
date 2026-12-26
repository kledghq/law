import { describe, expect, it } from 'vitest'
import * as Cgi_199_terdecies_0_a from '../../src/modules/Cgi_199_terdecies_0_a.js'
import * as Cgi_212_bis from '../../src/modules/Cgi_212_bis.js'
import * as Cgian3_46_ai_bis from '../../src/modules/Cgian3_46_ai_bis.js'
import * as F2050_2025_2053 from '../../src/modules/F2050_2025_2053.js'
import * as F2050_2025_2058_c from '../../src/modules/F2050_2025_2058_c.js'
import * as F2050_2026_2053 from '../../src/modules/F2050_2026_2053.js'
import * as F2050_2026_2058_c from '../../src/modules/F2050_2026_2058_c.js'
import * as Lpf_l102_b_bis from '../../src/modules/Lpf_l102_b_bis.js'
import { Decimal, cents, date, decimal, integer, isoDate, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** The starts of an account number, as the rules read it: 6122 is [6, 61, 612, 6122]. */
const starts = (account: string) => Array.from({ length: account.length }, (_, k) => integer(Number(account.slice(0, k + 1))))

describe('IR-PME conditions (CGI 199 terdecies-0 A, I, A and C)', () => {
  it('lists A1a to C10 with the ceiling of C, 10° and no delivery day in the texts', () => {
    const r = Cgi_199_terdecies_0_a.conditionsCertifiees(on('2026-12-15'))
    expect(r.applicable).toBe(true)
    expect(r.conditions.map((c) => c.tag)).toEqual(['A1a', 'A1b', 'A1c', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10'])
    expect(cents(r.plafondDesVersements)).toBe(1_650_000_000)
    // CGI ann. III art. 46 AI bis sets no day for the état individuel.
    const etat = Cgian3_46_ai_bis.etatIndividuel({ ...on('2026-12-15'), admissionIn: Cgian3_46_ai_bis.Admission.AucuneAdmission(null), souscriptionEligibleIn: true, societeDuDIn: false, prospectusAvecEngagementIn: false, souscripteurAInformeIn: false })
    expect(etat.delaiFixeParLeTexte).toBe(false)
    expect(textInForce(Cgi_199_terdecies_0_a, '2026-12-15')?.text?.source).toBe('LEGIARTI000053543691')
  })
  it('has 15 M€ the day before 2026-02-21 and no rule before 2024', () => {
    expect(cents(Cgi_199_terdecies_0_a.conditionsCertifiees(on('2026-02-20')).plafondDesVersements)).toBe(1_500_000_000)
    expect(cents(Cgi_199_terdecies_0_a.conditionsCertifiees(on('2026-02-21')).plafondDesVersements)).toBe(1_650_000_000)
    expect(textInForce(Cgi_199_terdecies_0_a, '2023-12-31')).toBeNull()
  })

  const base: Cgi_199_terdecies_0_a.ConditionsDeLaSouscriptionIn = {
    ...on('2026-03-01'),
    souscriptionIn: Cgi_199_terdecies_0_a.Souscription.CapitalInitial(null),
    souscripteurDejaAssocieIn: false,
    premierInvestissementAvecReductionIn: false,
    suiviPrevuAuPlanDEntrepriseIn: false,
    societeNonDevenueLieeIn: false,
    petiteOuMoyenneEntrepriseIn: true,
    pasEnDifficulteIn: true,
    activiteEligibleIn: true,
    aucunMarcheIn: true,
    marcheDepuisMoinsDeDixOuSeptAnsIn: false,
    investissementInitialSuperieurALaMoitieDuChiffreDAffairesIn: false,
    actifsNonPreponderantsIn: true,
    siegeDansLUnionOuLEeeIn: true,
    titresNonAdmisIn: true,
    impotSurLesBeneficesDeDroitCommunIn: true,
    salariesALaClotureIn: integer(2),
    inscriteALaChambreDesMetiersIn: false,
    versementsEtAidesRecusIn: money(10_000_000),
  }
  const eligibility = (changes: Partial<Cgi_199_terdecies_0_a.ConditionsDeLaSouscriptionIn> = {}) => Cgi_199_terdecies_0_a.conditionsDeLaSouscription({ ...base, ...changes })
  const met = (r: Cgi_199_terdecies_0_a.ConditionsDeLaSouscription, id: string) => r.conditions.find((c) => c.conditionDuTexte.tag === id)?.remplie
  const increase = Cgi_199_terdecies_0_a.Souscription.AugmentationDeCapital(null)

  it('opens the reduction for the initial capital when every C is met', () => {
    const r = eligibility()
    expect(r.reductionOuverte).toBe(true)
    expect(met(r, 'A1a')).toBe(true)
    expect(met(r, 'A1b')).toBe(false)
  })
  it('refuses an associé subscribing an increase outside a follow-on investment, and a single employee', () => {
    expect(eligibility({ souscriptionIn: increase, souscripteurDejaAssocieIn: true }).conditionsDuA).toBe(false)
    const followOn = { premierInvestissementAvecReductionIn: true, suiviPrevuAuPlanDEntrepriseIn: true, societeNonDevenueLieeIn: true }
    expect(eligibility({ souscriptionIn: increase, souscripteurDejaAssocieIn: true, ...followOn }).reductionOuverte).toBe(true)
    expect(eligibility({ salariesALaClotureIn: integer(1) }).conditionsDuC).toBe(false)
    expect(eligibility({ salariesALaClotureIn: integer(1), inscriteALaChambreDesMetiersIn: true }).conditionsDuC).toBe(true)
  })
  it('compares payments above 2^31 cents with the ceiling', () => {
    expect(met(eligibility({ versementsEtAidesRecusIn: money(3_000_000_000) }), 'C10')).toBe(false)
    expect(eligibility({ versementsEtAidesRecusIn: money(1_650_000_000) }).conditionsDuC).toBe(true)
    expect(eligibility(on('2023-12-31')).applicable).toBe(false)
  })
})

describe('LPF L102 B bis first day', () => {
  it('is 2027-01-01, the first day the integrity of stored invoices is required', () => {
    const first = Lpf_l102_b_bis.premierJour({}).premierJour
    expect(isoDate(first)).toBe('2027-01-01')
    expect(textInForce(Lpf_l102_b_bis, first)?.text?.source).toBe('LEGIARTI000054566884')
    const keep = (day: string) => Lpf_l102_b_bis.conservationDesFactures({ ...on(day), authenticiteDeLOrigineIn: true, integriteDuContenuIn: true, lisibiliteIn: true })
    expect(keep('2026-12-31').applicable).toBe(false)
    expect(keep(isoDate(first)).applicable).toBe(true)
  })
})

describe('tax EBITDA and financial charge accounts (CGI 212 bis)', () => {
  const zero = money(0)
  it('adds net financial charges, net depreciation and provisions, less reduced-rate gains', () => {
    const r = Cgi_212_bis.resultatCorrige({
      ...on('2025-12-31'),
      chargesFinancieresIn: money(15_000_000),
      produitsFinanciersIn: money(3_000_000),
      resultatFiscalIn: money(20_000_000),
      amortissementsDeduitsIn: money(8_000_000),
      reprisesDAmortissementsIn: money(500_000),
      provisionsDeduitesIn: money(1_000_000),
      reprisesDeProvisionsIn: money(400_000),
      plusValuesTauxParticuliersIn: money(2_000_000),
    })
    expect(cents(r.chargesFinancieresNettes)).toBe(12_000_000)
    expect(cents(r.resultatCorrige)).toBe(38_100_000)
  })
  it('handles amounts above 2^31 cents and no rule before 2019', () => {
    const r = Cgi_212_bis.resultatCorrige({
      ...on('2026-12-31'),
      chargesFinancieresIn: money(100_000_000),
      produitsFinanciersIn: money(300_000_000),
      resultatFiscalIn: money(4_000_000_000),
      amortissementsDeduitsIn: money(2_500_000_000),
      reprisesDAmortissementsIn: zero,
      provisionsDeduitesIn: zero,
      reprisesDeProvisionsIn: zero,
      plusValuesTauxParticuliersIn: money(-200_000_000),
    })
    expect(cents(r.chargesFinancieresNettes)).toBe(0)
    expect(cents(r.resultatCorrige)).toBe(6_700_000_000)
    expect(textInForce(Cgi_212_bis, '2018-12-31')).toBeNull()
  })
  it('gives 661 but 6612 as charges and the interest income accounts', () => {
    const plain = (c: Cgi_212_bis.CompteFinancier) => ({ side: c.sens.tag, accounts: c.comptes.map(String), excluded: c.sauf.map(String), conditional: c.sousCondition })
    const all = Cgi_212_bis.comptesFinanciers(on('2026-12-31')).comptes.map(plain)
    expect(all).toContainEqual({ side: 'ChargeFinanciere', accounts: ['661'], excluded: ['6612'], conditional: false })
    expect(all).toContainEqual({ side: 'ProduitFinancier', accounts: ['7617', '7626', '7627', '763'], excluded: [], conditional: false })
    const of = (account: string) => Cgi_212_bis.comptesFinanciersDuCompte({ ...on('2026-12-31'), debutsDuNumeroIn: starts(account) }).comptes
    expect(of('6615')).toHaveLength(1)
    expect(of('6612')).toHaveLength(0)
    expect(of('7611')).toHaveLength(0)
    expect(of('764')[0]!.sousCondition).toBe(true)
  })
})

describe('2053-SD renvois and their accounts', () => {
  const plain = (r: { caseDuRenvoi: { tag: string }; comptes: readonly bigint[]; sousCondition: boolean }) => ({ box: r.caseDuRenvoi.tag.replace(/^Ligne/, ''), accounts: r.comptes.map(String), conditional: r.sousCondition })
  it('gives HP 6122, HQ 6125, A2 646 and no account for HO, 1J, 1K', () => {
    const r = F2050_2026_2053.comptesDesRenvois({}).renvois.map(plain)
    expect(r).toHaveLength(19)
    expect(r.find((x) => x.box === 'HP')).toEqual({ box: 'HP', accounts: ['6122'], conditional: false })
    expect(r.find((x) => x.box === 'HQ')?.accounts).toEqual(['6125'])
    expect(r.find((x) => x.box === 'A2')).toEqual({ box: 'A2', accounts: ['646'], conditional: false })
    expect(r.find((x) => x.box === '1J')?.accounts).toEqual([])
    expect(r.find((x) => x.box === 'HO')?.accounts).toEqual([])
  })
  it('has A1 and A6 to A9 in 2025, and the renvois of an account', () => {
    const r = F2050_2025_2053.comptesDesRenvois({}).renvois.map(plain)
    expect(r.map((x) => x.box)).toContain('A1')
    expect(r.find((x) => x.box === 'A9')?.conditional).toBe(true)
    const of = (account: string) => F2050_2026_2053.renvoisDuCompte({ debutsDuNumeroIn: starts(account) }).renvois.map((x) => plain(x).box)
    expect(of('61221')).toEqual(['HP'])
    expect(of('646')).toEqual(['A2', 'A5', 'A8', 'A10', 'A11'])
  })
})

describe('2058-C-SD ZK from the sums of the associés', () => {
  it('is the highest remuneration plus indexation rate, 0 with none', () => {
    const percent = (d: Decimal) => Number(d.num) / Number(d.den)
    const zk = F2050_2026_2058_c.tauxServiAuxAssocies({ sommesIn: [{ tauxDeRemuneration: decimal('3.5'), tauxDIndexation: decimal('0.75') }, { tauxDeRemuneration: decimal(4), tauxDIndexation: decimal(0) }] }).ligneZk
    expect(percent(zk)).toBe(4.25)
    expect(percent(F2050_2025_2058_c.tauxServiAuxAssocies({ sommesIn: [] }).ligneZk)).toBe(0)
  })
})
