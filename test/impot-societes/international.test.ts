import { describe, expect, it } from 'vitest'
import * as Cgi_1735_ter from '../../src/modules/Cgi_1735_ter.js'
import * as Cgi_209_b from '../../src/modules/Cgi_209_b.js'
import * as Cgi_223_quinquies_b from '../../src/modules/Cgi_223_quinquies_b.js'
import * as Cgi_242_sexies from '../../src/modules/Cgi_242_sexies.js'
import * as Cgian2_102_z from '../../src/modules/Cgian2_102_z.js'
import * as Lpf_l13_aa from '../../src/modules/Lpf_l13_aa.js'
import * as Lpf_l13_ab from '../../src/modules/Lpf_l13_ab.js'
import { UNIT, cents, date, decimal, isoDate, money, textInForce } from '../../src/valeurs.js'

interface Facts {
  turnoverCents: number
  grossAssetsCents: number
  holdsLargeEntity?: boolean
  heldByLargeEntity?: boolean
  taxGroupMember?: boolean
  groupHasLargeEntity?: boolean
}
const small = { turnoverCents: 100_000_000, grossAssetsCents: 0 }
const facts = (f: Facts) => ({
  chiffreAffairesHtIn: money(f.turnoverCents),
  actifBrutIn: money(f.grossAssetsCents),
  detientUneEntiteViseeIn: f.holdsLargeEntity ?? false,
  detenueParUneEntiteViseeIn: f.heldByLargeEntity ?? false,
  membreDUnGroupeFiscalIn: f.taxGroupMember ?? false,
  groupeAvecUneEntiteViseeIn: f.groupHasLargeEntity ?? false,
})

/** The 2257-SD return (CGI art. 223 quinquies B), `asOf` the closing day. */
function tpReturn(asOf: string, f: Facts) {
  const r = Cgi_223_quinquies_b.declaration({ dateAppreciationIn: date(asOf), ...facts(f) })
  return { due: r.declarationDue, sizeTest: r.conditionDeTaille, dueDate: isoDate(r.dateLimite), filedByParent: r.souscriteParLaSocieteMere, transactionThresholdCents: cents(r.seuilDesOperations) }
}

describe('transferPricingReturn (CGI art. 223 quinquies B)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_223_quinquies_b, '2017-12-31')).toBeNull()
  })
  it('is due from 50 M€, six months after the result return', () => {
    expect(textInForce(Cgi_223_quinquies_b, '2024-12-31')?.text?.source).toBe('LEGIARTI000033613616')
    expect(tpReturn('2024-12-31', { turnoverCents: 5_000_000_000, grossAssetsCents: 0 })).toEqual({ due: true, sizeTest: true, dueDate: '2025-11-05', filedByParent: false, transactionThresholdCents: 10_000_000 })
    expect(tpReturn('2024-12-31', { turnoverCents: 4_999_999_999, grossAssetsCents: 4_999_999_999 }).due).toBe(false)
    expect(tpReturn('2025-06-30', { turnoverCents: 8_000_000_000, grossAssetsCents: 0 }).dueDate).toBe('2026-03-30')
  })
  it('reaches subsidiaries and tax groups of a large entity', () => {
    expect(tpReturn('2024-12-31', { ...small, heldByLargeEntity: true })).toMatchObject({ due: true, sizeTest: false })
    expect(tpReturn('2024-12-31', { ...small, taxGroupMember: true, groupHasLargeEntity: true })).toMatchObject({ due: true, filedByParent: true })
    expect(tpReturn('2024-12-31', { ...small, taxGroupMember: true }).due).toBe(false)
  })
})

/** The documentation of LPF L13 AA, then the extra file of L13 AB. `asOf` the first day of the exercice. */
function tpDoc(asOf: string, f: Facts & { foreignRelatedTransactions: boolean; nonCooperativeStateTransactions?: boolean; formalNoticeOn?: string }) {
  const d = date(asOf)
  const r = Lpf_l13_aa.documentation({ dateAppreciationIn: d, ...facts(f), transactionsAvecDesEntreprisesAssocieesIn: f.foreignRelatedTransactions, dateMiseEnDemeureIn: date(f.formalNoticeOn ?? asOf) })
  const c = Lpf_l13_ab.documentationComplementaire({ dateAppreciationIn: d, documentationL13AaDueIn: r.documentationDue, transactionsAvecUnEtatNonCooperatifIn: f.nonCooperativeStateTransactions ?? false })
  return { due: r.documentationDue, thresholdCents: cents(r.seuil), nonCooperativeStateFileDue: c.documentationComplementaireDue, formalNoticeDeadline: isoDate(r.dateLimiteMiseEnDemeure) }
}

describe('transferPricingDocumentation (LPF L13 AA, L13 AB)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Lpf_l13_aa, '2017-12-31')).toBeNull()
  })
  it('is due from 400 M€, 150 M€ for exercices opened from 2024', () => {
    expect(tpDoc('2023-12-31', { turnoverCents: 20_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: true })).toMatchObject({ due: false, thresholdCents: 40_000_000_000 })
    const r = tpDoc('2024-01-01', { turnoverCents: 15_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: true, formalNoticeOn: '2026-03-01' })
    expect(r).toEqual({ due: true, thresholdCents: 15_000_000_000, nonCooperativeStateFileDue: false, formalNoticeDeadline: '2026-03-31' })
    expect(textInForce(Lpf_l13_aa, '2024-01-01')?.version).toBe('Lpfl13aa2024_01_01')
    expect(tpDoc('2024-01-01', { turnoverCents: 50_000_000_000, grossAssetsCents: 0, foreignRelatedTransactions: false }).due).toBe(false)
  })
  it('adds the L13 AB file for a non-cooperative State', () => {
    expect(tpDoc('2025-01-01', { ...small, heldByLargeEntity: true, foreignRelatedTransactions: true, nonCooperativeStateTransactions: true })).toMatchObject({ due: true, nonCooperativeStateFileDue: true })
    expect(textInForce(Lpf_l13_ab, '2025-01-01')).not.toBeNull()
    expect(tpDoc('2025-01-01', { ...small, foreignRelatedTransactions: true, nonCooperativeStateTransactions: true }).nonCooperativeStateFileDue).toBe(false)
  })
})

function tpFine(asOf: string, transactionsCents: number, reassessmentsCents = 0) {
  const r = Cgi_1735_ter.amende({ dateAppreciationIn: date(asOf), transactionsConcerneesIn: money(transactionsCents), rectificationsIn: money(reassessmentsCents) })
  return { minimumCents: cents(r.amendeMinimale), maximumCents: cents(r.amendeMaximale) }
}

describe('transferPricingDocumentationFine (CGI art. 1735 ter)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_1735_ter, '2017-12-31')).toBeNull()
  })
  it('goes up to 0.5 % of the transactions or 5 % of the reassessments, at least 10 000 € then 50 000 €', () => {
    expect(tpFine('2018-01-01', 100_000_000)).toEqual({ minimumCents: 1_000_000, maximumCents: 1_000_000 })
    expect(tpFine('2023-12-30', 400_000_000).maximumCents).toBe(2_000_000)
    expect(tpFine('2023-12-31', 400_000_000)).toEqual({ minimumCents: 5_000_000, maximumCents: 5_000_000 })
    expect(tpFine('2026-06-30', 400_000_000, 200_000_000).maximumCents).toBe(10_000_000)
    expect(tpFine('2026-06-30', 300_000_000_000, 10_000_000_000).maximumCents).toBe(1_500_000_000)
  })
})

interface Cfc {
  form: 'branch' | 'entity'
  holdingPercent?: number
  heldByLinkedFrenchCompanies?: boolean
  notTaxed?: boolean
  localTaxCents: number
  frenchTaxCents: number
  inEu?: boolean
  artificial?: boolean
  effectiveActivity?: boolean
  profitCents: number
  thirdStateWithholdingsCents?: number
}

/** CGI art. 209 B, with the statement of CGI ann. II art. 102 Z. */
function cfc(asOf: string, i: Cfc) {
  const d = date(asOf)
  const share = decimal((i.holdingPercent ?? 0) / 100)
  const r = Cgi_209_b.beneficesEtrangers({
    dateAppreciationIn: d,
    formeIn: (i.form === 'branch' ? Cgi_209_b.Forme.EntrepriseExploitee : Cgi_209_b.Forme.EntiteJuridique)(UNIT),
    tauxDeDetentionIn: share,
    detenueParDesEntreprisesFrancaisesLieesIn: i.heldByLinkedFrenchCompanies ?? false,
    proportionDetenueIn: share,
    nonImposableIn: i.notTaxed ?? false,
    impotLocalIn: money(i.localTaxCents),
    impotEnFranceIn: money(i.frenchTaxCents),
    etablieDansLUnionEuropeenneIn: i.inEu ?? false,
    montageArtificielIn: i.artificial ?? false,
    preuveObjetPrincipalIn: false,
    activiteIndustrielleOuCommercialeEffectiveIn: i.effectiveActivity ?? false,
    beneficeIn: money(i.profitCents),
    impotLocalComparableIn: true,
    retenuesDeSourceTierceIn: money(i.thirdStateWithholdingsCents ?? 0),
  })
  const inI = r.controle && r.regimePrivilegie
  const safeHarbour = !inI ? null : r.excluParLeIi ? 'eu' : r.excluParLeIii ? 'purpose' : null
  const s = Cgian2_102_z.declarationJointe({ dateAppreciationIn: d, releveDuIIn: r.imposable, estimeReleverDuIiOuDuIiiIn: safeHarbour !== null })
  return {
    controlled: r.controle,
    privilegedRegime: r.regimePrivilegie,
    safeHarbour,
    taxable: r.imposable,
    taxableIncomeCents: cents(r.revenuImposable),
    deemedReceivedOn: isoDate(r.dateAcquisition),
    localTaxCreditCents: cents(r.impotLocalImputable),
    withholdingCreditCents: cents(r.retenuesImputables),
    statement: s.declarationComplete ? 'full' : s.declarationReduite ? 'reduced' : null,
  }
}

describe('controlledForeignCompany (CGI art. 209 B, ann. II art. 102 Z)', () => {
  const entity = { form: 'entity' as const, holdingPercent: 60, localTaxCents: 10_000_000, frenchTaxCents: 25_000_000, profitCents: 100_000_000, thirdStateWithholdingsCents: 1_000_000 }
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_209_b, '2017-12-31')).toBeNull()
  })
  it('taxes the share held of a controlled entity under a privileged regime', () => {
    expect(cfc('2026-12-31', entity)).toEqual({ controlled: true, privilegedRegime: true, safeHarbour: null, taxable: true, taxableIncomeCents: 60_000_000, deemedReceivedOn: '2027-01-01', localTaxCreditCents: 6_000_000, withholdingCreditCents: 600_000, statement: 'full' })
    expect(textInForce(Cgian2_102_z, '2026-12-31')).not.toBeNull()
  })
  it('needs more than 50 % (5 % with French linked holders) and a privileged regime', () => {
    expect(cfc('2026-12-31', { ...entity, holdingPercent: 50 }).taxable).toBe(false)
    expect(cfc('2026-12-31', { ...entity, holdingPercent: 6, heldByLinkedFrenchCompanies: true }).taxableIncomeCents).toBe(6_000_000)
    expect(cfc('2026-12-31', { ...entity, localTaxCents: 15_000_100 }).privilegedRegime).toBe(false)
    expect(cfc('2026-12-31', { ...entity, localTaxCents: 15_000_000 }).privilegedRegime).toBe(true)
    expect(cfc('2019-12-31', { ...entity, localTaxCents: 12_500_000 }).privilegedRegime).toBe(false)
  })
  it('is set aside in the EU without artificial arrangement or for an effective activity, with the reduced statement', () => {
    expect(cfc('2026-12-31', { ...entity, inEu: true })).toMatchObject({ safeHarbour: 'eu', taxable: false, statement: 'reduced' })
    expect(cfc('2026-12-31', { ...entity, inEu: true, artificial: true }).taxable).toBe(true)
    expect(cfc('2026-12-31', { ...entity, effectiveActivity: true })).toMatchObject({ safeHarbour: 'purpose', taxable: false })
  })
  it('does not tax a loss; handles a branch and amounts above 2^31 cents', () => {
    expect(cfc('2026-12-31', { ...entity, profitCents: -50_000_000 })).toMatchObject({ taxable: true, taxableIncomeCents: 0, localTaxCreditCents: 0 })
    expect(cfc('2026-12-31', { ...entity, form: 'branch', holdingPercent: undefined }).taxableIncomeCents).toBe(100_000_000)
    expect(cfc('2026-12-31', { ...entity, holdingPercent: 75, notTaxed: true, localTaxCents: 0, profitCents: 3_000_000_000 }).taxableIncomeCents).toBe(2_250_000_000)
  })
})

type Scheme = '217 undecies' | '217 duodecies' | '244 quater W' | '244 quater Y' | 'other'
const schemes = {
  '217 undecies': Cgi_242_sexies.Regime.Article217Undecies,
  '217 duodecies': Cgi_242_sexies.Regime.Article217Duodecies,
  '244 quater W': Cgi_242_sexies.Regime.Article244QuaterW,
  '244 quater Y': Cgi_242_sexies.Regime.Article244QuaterY,
  other: Cgi_242_sexies.Regime.AutreRegime,
}
function overseas(asOf: string, scheme: Scheme, leased = false) {
  const r = Cgi_242_sexies.declaration({ dateAppreciationIn: date(asOf), regimeIn: schemes[scheme](UNIT), donneEnLocationIn: leased })
  return { due: r.declarationDue, lesseeIdentity: r.identiteDuLocataire, dueDate: isoDate(r.dateLimite) }
}

describe('overseasInvestmentDeclaration (CGI art. 242 sexies)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_242_sexies, '2017-12-31')).toBeNull()
  })
  it('is due with the result return for the schemes of each version', () => {
    expect(overseas('2018-01-01', '244 quater W', true)).toEqual({ due: true, lesseeIdentity: true, dueDate: '2018-04-01' })
    expect(overseas('2018-12-30', '217 duodecies').due).toBe(false)
    expect(overseas('2018-12-31', '217 duodecies')).toMatchObject({ due: true, dueDate: '2019-05-03' })
    expect(overseas('2021-12-31', '244 quater Y').due).toBe(false)
    expect(overseas('2022-01-01', '244 quater Y').due).toBe(true)
    expect(overseas('2026-06-30', '217 undecies').dueDate).toBe('2026-09-30')
    expect(overseas('2026-12-31', 'other').due).toBe(false)
  })
})
