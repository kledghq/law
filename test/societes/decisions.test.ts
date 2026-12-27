import { describe, expect, it } from 'vitest'
import * as Ccom_l221_7 from '../../src/modules/Ccom_l221_7.js'
import * as Ccom_l223_26 from '../../src/modules/Ccom_l223_26.js'
import * as Ccom_l223_27 from '../../src/modules/Ccom_l223_27.js'
import * as Ccom_l223_29 from '../../src/modules/Ccom_l223_29.js'
import * as Ccom_l223_30 from '../../src/modules/Ccom_l223_30.js'
import * as Ccom_l223_31 from '../../src/modules/Ccom_l223_31.js'
import * as Ccom_l225_96 from '../../src/modules/Ccom_l225_96.js'
import * as Ccom_l225_98 from '../../src/modules/Ccom_l225_98.js'
import * as Ccom_l225_100 from '../../src/modules/Ccom_l225_100.js'
import * as Ccom_l227_9 from '../../src/modules/Ccom_l227_9.js'
import * as Ccom_l232_10 from '../../src/modules/Ccom_l232_10.js'
import * as Ccom_r221_3 from '../../src/modules/Ccom_r221_3.js'
import * as Ccom_r223_22 from '../../src/modules/Ccom_r223_22.js'
import * as Ccom_r223_24 from '../../src/modules/Ccom_r223_24.js'
import * as Ccom_r223_26 from '../../src/modules/Ccom_r223_26.js'
import * as Ccom_r225_95 from '../../src/modules/Ccom_r225_95.js'
import * as Ccom_r225_106 from '../../src/modules/Ccom_r225_106.js'
import * as Civil_1852 from '../../src/modules/Civil_1852.js'
import * as Civil_1853 from '../../src/modules/Civil_1853.js'
import { UNIT, date, decimal, int, isoDate, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const source = (m: Parameters<typeof textInForce>[0], day: string) => textInForce(m, day)?.text?.source

describe('accountsApprovalDeadline', () => {
  const FORMS = {
    SNC: [Ccom_l232_10.FormeSociale.SocieteEnNomCollectif(UNIT), false],
    SARL: [Ccom_l232_10.FormeSociale.SocieteAResponsabiliteLimitee(UNIT), false],
    EURL: [Ccom_l232_10.FormeSociale.EntrepriseUnipersonnelleAResponsabiliteLimitee(UNIT), true],
    SA: [Ccom_l232_10.FormeSociale.SocieteAnonyme(UNIT), false],
    SAS: [Ccom_l232_10.FormeSociale.SocieteParActionsSimplifiee(UNIT), false],
    SASU: [Ccom_l232_10.FormeSociale.SocieteParActionsSimplifieeUnipersonnelle(UNIT), true],
  } as const
  type Form = keyof typeof FORMS
  const forms = ['SNC', 'SARL', 'EURL', 'SA', 'SASU'] as const
  // The approval of the accounts read on the closing day (C. com. L221-7, L223-26, L223-31, L225-100, L227-9).
  const approval = (form: Form, closing: string) =>
    Ccom_l227_9.approbationSelonLaForme({ ...on(closing), formeIn: FORMS[form][0], associeUniqueIn: FORMS[form][1] })
  const deadline = (form: Form, closing: string) => {
    const r = approval(form, closing)
    return r.delaiLegal ? isoDate(r.dateLimite) : null
  }

  it('gives six months after the closing, month end to month end', () => {
    for (const form of forms) {
      expect(deadline(form, '2025-12-31')).toBe('2026-06-30')
      expect(deadline(form, '2025-06-30')).toBe('2025-12-31')
      expect(deadline(form, '2025-08-31')).toBe('2026-02-28')
      expect(deadline(form, '2023-08-31')).toBe('2024-02-29')
      expect(deadline(form, '2024-02-29')).toBe('2024-08-31')
      expect(deadline(form, '2025-03-15')).toBe('2025-09-15')
      expect(deadline(form, '2025-08-30')).toBe('2026-02-28')
    }
  })

  it('gives the six months as a value, none for an SAS with several associés', () => {
    for (const form of forms) expect(int(approval(form, '2026-12-13').moisApresLaCloture)).toBe(6)
    expect(int(approval('SARL', '2012-03-24').moisApresLaCloture)).toBe(6)
    expect(int(approval('SARL', '2012-03-23').moisApresLaCloture)).toBe(6)
    expect(approval('SARL', '2000-09-20').applicable).toBe(false)
    expect(approval('SAS', '2026-12-13').delaiLegal).toBe(false)
  })

  it('sets no legal deadline for an SAS with several associés', () => {
    expect(deadline('SAS', '2025-12-31')).toBeNull()
    expect(source(Ccom_l227_9, '2025-12-31')).toBe('LEGIARTI000051322706')
  })

  it('cites the version in force on the closing day', () => {
    expect(source(Ccom_l221_7, '2020-12-31')).toBe('LEGIARTI000035255464')
    expect(source(Ccom_l221_7, '2021-01-01')).toBe('LEGIARTI000042339445')
    expect(source(Ccom_l221_7, '2025-01-01')).toBe('LEGIARTI000048535087')
    expect(source(Ccom_l223_26, '2024-12-31')).toBe('LEGIARTI000035181800')
    expect(source(Ccom_l223_26, '2025-12-31')).toBe('LEGIARTI000048535091')
    expect(source(Ccom_l223_31, '2025-12-31')).toBe('LEGIARTI000019291719')
    expect(source(Ccom_l225_100, '2019-08-31')).toBe('LEGIARTI000035181737')
    expect(source(Ccom_l225_100, '2019-09-30')).toBe('LEGIARTI000038610470')
    expect(source(Ccom_l225_100, '2019-12-31')).toBe('LEGIARTI000039427445')
    expect(source(Ccom_l225_100, '2021-12-31')).toBe('LEGIARTI000042339790')
    expect(source(Ccom_l225_100, '2025-12-31')).toBe('LEGIARTI000048535138')
    expect(source(Ccom_l227_9, '2025-09-30')).toBe('LEGIARTI000019291762')
    expect(source(Ccom_l227_9, '2025-10-01')).toBe('LEGIARTI000051322706')
    expect(source(Ccom_l221_7, '2014-12-31')).toBe('LEGIARTI000006222502')
    expect(source(Ccom_l221_7, '2017-07-14')).toBe('LEGIARTI000035181810')
    expect(source(Ccom_l223_26, '2014-08-02')).toBe('LEGIARTI000025576512')
    expect(source(Ccom_l223_26, '2014-08-03')).toBe('LEGIARTI000029329309')
    expect(source(Ccom_l225_100, '2014-12-31')).toBe('LEGIARTI000025576520')
    expect(source(Ccom_l225_100, '2016-12-31')).toBe('LEGIARTI000033614139')
  })

  it('holds every version since 2014 and the court extension of the SARL from 2014-08-03', () => {
    for (const form of forms) expect(deadline(form, '2014-01-01')).toBe('2014-07-01')
    expect(approval('SARL', '2013-12-31').prolongeableParJustice).toBe(false)
    expect(approval('SARL', '2014-12-31').prolongeableParJustice).toBe(true)
    expect(approval('SA', '2014-12-31').prolongeableParJustice).toBe(true)
  })

  it('says which deadlines a court may extend', () => {
    expect(approval('SARL', '2025-12-31').prolongeableParJustice).toBe(true)
    expect(approval('SA', '2025-12-31').prolongeableParJustice).toBe(true)
    expect(approval('SNC', '2025-12-31').prolongeableParJustice).toBe(false)
  })

  it('has no rule before the first version held', () => {
    expect(approval('SNC', '2004-12-21').applicable).toBe(false)
    expect(textInForce(Ccom_l221_7, '2004-12-21')).toBeNull()
    expect(approval('SARL', '2000-09-20').applicable).toBe(false)
    expect(textInForce(Ccom_l223_26, '2000-09-20')).toBeNull()
    expect(approval('SA', '2000-09-20').applicable).toBe(false)
    expect(textInForce(Ccom_l225_100, '2000-09-20')).toBeNull()
    expect(source(Ccom_l223_26, '2012-03-23')).toBe('LEGIARTI000006223154')
    expect(source(Ccom_l225_100, '2012-03-23')).toBe('LEGIARTI000006224729')
    expect(source(Ccom_l223_31, '2008-08-05')).toBe('LEGIARTI000006223243')
  })
})

describe('filingWorthApproval', () => {
  it('EURL: the associé unique is the only gérant and files within six months', () => {
    const eurl = (filedOn: string, soleAssociateIsOnlyManager = true) =>
      Ccom_l223_31.depotVautApprobation({ ...on('2025-12-31'), associeUniqueSeulGerantIn: soleAssociateIsOnlyManager, dateDepotIn: date(filedOn) })
    const r = eurl('2026-06-30')
    expect(r.vautApprobation).toBe(true)
    expect(isoDate(r.dateLimite)).toBe('2026-06-30')
    expect(eurl('2026-07-01').vautApprobation).toBe(false)
    expect(eurl('2026-03-01', false).vautApprobation).toBe(false)
  })

  it('SASU: the associé unique is a natural person and the président', () => {
    const sasu = (naturalPerson: boolean, president: boolean, filedOn = '2026-05-15') =>
      Ccom_l227_9.depotVautApprobation({ ...on('2025-12-31'), associeUniqueIn: true, associePersonnePhysiqueIn: naturalPerson, associePresidentIn: president, dateDepotIn: date(filedOn) }).vautApprobation
    expect(sasu(true, true)).toBe(true)
    expect(sasu(false, true)).toBe(false)
    expect(sasu(true, false)).toBe(false)
    expect(sasu(true, true, '2026-07-01')).toBe(false)
  })
})

describe('SARL meetings (L223-27)', () => {
  it('allows a written consultation on the accounts only from 14 September 2024', () => {
    const allowed = (day: string, accountsApproval = true, statutesAllowIt = true) =>
      Ccom_l223_27.consultationEcrite({ ...on(day), statutsLeStipulentIn: statutesAllowIt, approbationDesComptesIn: accountsApproval }).permise
    expect(allowed('2024-09-13')).toBe(false)
    expect(allowed('2024-09-14')).toBe(true)
    expect(allowed('2024-09-13', false)).toBe(true)
    expect(allowed('2026-06-30', true, false)).toBe(false)
    expect(source(Ccom_l223_27, '2026-06-30')).toBe('LEGIARTI000049720548')
  })

  it('does not count remote participants when the assembly decides on the accounts', () => {
    const counted = (statutesProvideIt: boolean, decidesOnAccounts: boolean) =>
      Ccom_l223_27.participationADistance({ ...on('2026-06-30'), statutsLePrevoientIn: statutesProvideIt, deliberationSurLesComptesIn: decidesOnAccounts }).comptee
    expect(counted(true, true)).toBe(false)
    expect(counted(true, false)).toBe(true)
    expect(counted(false, false)).toBe(false)
  })

  it('lets half of the parts, or a tenth held by a tenth of the associés, ask for an assembly', () => {
    const ask = (requestingParts: number, requestingAssociates: number, totalAssociates: number) =>
      Ccom_l223_27.demandeAssocies({ ...on('2026-06-30'), partsDesDemandeursIn: BigInt(requestingParts), partsTotalesIn: 1000n, demandeursIn: BigInt(requestingAssociates), associesIn: BigInt(totalAssociates) })
    expect(ask(500, 1, 20)).toMatchObject({ peutDemanderAssemblee: true, peutInscrireDesPoints: true })
    expect(ask(499, 1, 20)).toMatchObject({ peutDemanderAssemblee: false, peutInscrireDesPoints: true })
    expect(ask(100, 2, 20).peutDemanderAssemblee).toBe(true)
    expect(ask(99, 2, 20).peutDemanderAssemblee).toBe(false)
    expect(ask(50, 1, 20).peutInscrireDesPoints).toBe(true)
    expect(ask(49, 1, 20).peutInscrireDesPoints).toBe(false)
  })
})

describe('sarlOrdinaryVote (C. com. L223-29)', () => {
  const vote = (o: { day?: string; totalParts: number; votesFor: number; votesAgainst: number; secondConsultation?: boolean; statutesExcludeSecondConsultation?: boolean }) =>
    Ccom_l223_29.majoriteOrdinaire({
      ...on(o.day ?? '2026-06-30'),
      partsTotalesIn: BigInt(o.totalParts),
      voixPourIn: BigInt(o.votesFor),
      voixContreIn: BigInt(o.votesAgainst),
      secondeConsultationIn: o.secondConsultation ?? false,
      statutsEcartentLaSecondeConsultationIn: o.statutesExcludeSecondConsultation ?? false,
    }).adoptee

  it('needs more than half of the parts', () => {
    expect(vote({ totalParts: 1000, votesFor: 500, votesAgainst: 0 })).toBe(false)
    expect(vote({ totalParts: 1000, votesFor: 501, votesAgainst: 499 })).toBe(true)
  })

  it('takes the majority of the votes cast on a second consultation, unless the statuts say otherwise', () => {
    const second = { totalParts: 1000, votesFor: 300, votesAgainst: 200, secondConsultation: true }
    expect(vote(second)).toBe(true)
    expect(vote({ ...second, votesAgainst: 300 })).toBe(false)
    expect(vote({ ...second, statutesExcludeSecondConsultation: true })).toBe(false)
  })

  it('cites the version of the day and handles counts above 2^31', () => {
    expect(source(Ccom_l223_29, '2019-07-20')).toBe('LEGIARTI000006223239')
    expect(vote({ day: '2019-07-20', totalParts: 10, votesFor: 6, votesAgainst: 4 })).toBe(true)
    expect(vote({ totalParts: 5_000_000_000, votesFor: 2_500_000_001, votesAgainst: 2_499_999_999 })).toBe(true)
    expect(source(Ccom_l223_29, '2026-06-30')).toBe('LEGIARTI000038799356')
  })
})

describe('sarlStatutesAmendment (C. com. L223-30)', () => {
  const amend = (o: { day?: string; decision?: Ccom_l223_30.Decision; formedOn: string; optedFor2005Rule?: boolean; presentParts: number; votesFor: number; secondCall?: boolean }) =>
    Ccom_l223_30.modificationStatuts({
      ...on(o.day ?? '2026-06-30'),
      decisionIn: o.decision ?? Ccom_l223_30.Decision.AutreModification(UNIT),
      dateConstitutionIn: date(o.formedOn),
      optionPourLeRegimeDe2005In: o.optedFor2005Rule ?? false,
      partsTotalesIn: 1000n,
      partsPresentesIn: BigInt(o.presentParts),
      voixPourIn: BigInt(o.votesFor),
      deuxiemeConvocationIn: o.secondCall ?? false,
    })

  it('2005 rule: quorum of a quarter then a fifth, two thirds of the parts present', () => {
    const recent = { formedOn: '2010-01-01' }
    expect(amend({ ...recent, presentParts: 300, votesFor: 200 })).toMatchObject({ regimeDe2005: true, quorumAtteint: true, adoptee: true })
    expect(amend({ ...recent, presentParts: 300, votesFor: 199 }).adoptee).toBe(false)
    expect(amend({ ...recent, presentParts: 249, votesFor: 249 })).toMatchObject({ quorumAtteint: false, adoptee: false })
    expect(amend({ ...recent, presentParts: 200, votesFor: 134, secondCall: true })).toMatchObject({ quorumAtteint: true, adoptee: true })
    expect(amend({ ...recent, presentParts: 199, votesFor: 199, secondCall: true }).quorumAtteint).toBe(false)
  })

  it('a SARL formed on or before 3 August 2005 needs three quarters of all the parts, unless it opted', () => {
    const old = { formedOn: '2005-08-03', presentParts: 800 }
    expect(amend({ ...old, votesFor: 750 })).toMatchObject({ regimeDe2005: false, quorumAtteint: true, adoptee: true })
    expect(amend({ ...old, votesFor: 749 }).adoptee).toBe(false)
    expect(amend({ ...old, votesFor: 749, optedFor2005Rule: true })).toMatchObject({ regimeDe2005: true, adoptee: true })
    expect(amend({ ...old, formedOn: '2005-08-04', votesFor: 749 }).regimeDe2005).toBe(true)
  })

  it('has its own majorities for the nationality, the registered office and the incorporation of reserves', () => {
    const one = { formedOn: '2010-01-01', presentParts: 1000 }
    const { ChangementDeNationalite, DeplacementDuSiege, IncorporationDeReserves } = Ccom_l223_30.Decision
    expect(amend({ ...one, decision: ChangementDeNationalite(UNIT), votesFor: 999 }).adoptee).toBe(false)
    expect(amend({ ...one, decision: ChangementDeNationalite(UNIT), votesFor: 1000 }).adoptee).toBe(true)
    expect(amend({ ...one, decision: DeplacementDuSiege(UNIT), votesFor: 500 }).adoptee).toBe(false)
    expect(amend({ ...one, decision: DeplacementDuSiege(UNIT), votesFor: 501 }).adoptee).toBe(true)
    expect(amend({ ...one, decision: IncorporationDeReserves(UNIT), votesFor: 500 }).adoptee).toBe(true)
    expect(amend({ ...one, decision: IncorporationDeReserves(UNIT), votesFor: 499 }).adoptee).toBe(false)
  })

  it('cites the version of the day', () => {
    expect(source(Ccom_l223_30, '2019-07-20')).toBe('LEGIARTI000029946665')
    expect(source(Ccom_l223_30, '2026-06-30')).toBe('LEGIARTI000038799345')
  })
})

// Quorum and majority of the SA meetings: `statutoryQuorum` is the quorum of the statuts as a fraction of the voting shares.
interface SaVote { day: string; votingShares: number; presentShares: number; votesFor: number; votesAgainst: number; secondCall?: boolean; statutoryQuorum?: string; listed?: boolean }
const saInput = (o: SaVote) => ({
  ...on(o.day),
  actionsAvecDroitDeVoteIn: BigInt(o.votingShares),
  actionsPresentesIn: BigInt(o.presentShares),
  voixPresentesIn: BigInt(o.presentShares),
  voixPourIn: BigInt(o.votesFor),
  voixContreIn: BigInt(o.votesAgainst),
  deuxiemeConvocationIn: o.secondCall ?? false,
  quorumStatutaireIn: decimal(o.statutoryQuorum ?? '0'),
  actionsAdmisesSurUnMarcheReglementeIn: o.listed ?? false,
})
const ordinary = (o: SaVote) => Ccom_l225_98.assembleeOrdinaire(saInput(o))
const extraordinary = (o: SaVote) => Ccom_l225_96.assembleeExtraordinaire(saInput(o))

describe('saOrdinaryMeetingVote (C. com. L225-98)', () => {
  const base = { votingShares: 10_000, presentShares: 2_000, votesFor: 900, votesAgainst: 800 }

  it('needs a fifth of the voting shares on first call, nothing on second call', () => {
    expect(ordinary({ ...base, day: '2026-06-30' })).toMatchObject({ quorumAtteint: true, adoptee: true })
    expect(ordinary({ ...base, day: '2026-06-30', presentShares: 1_999 })).toMatchObject({ quorumAtteint: false, adoptee: false })
    expect(ordinary({ ...base, day: '2026-06-30', presentShares: 10, votesFor: 6, votesAgainst: 4, secondCall: true })).toMatchObject({ quorumAtteint: true, adoptee: true })
  })

  it('counts abstentions against until 20 July 2019, not after', () => {
    expect(ordinary({ ...base, day: '2019-07-20' }).adoptee).toBe(false)
    expect(source(Ccom_l225_98, '2019-07-20')).toBe('LEGIARTI000020148456')
    expect(ordinary({ ...base, day: '2019-07-21' }).adoptee).toBe(true)
    expect(source(Ccom_l225_98, '2019-07-21')).toBe('LEGIARTI000038799445')
    expect(source(Ccom_l225_98, '2021-01-01')).toBe('LEGIARTI000042339455')
  })

  it('rejects a tie and handles counts above 2^31', () => {
    expect(ordinary({ day: '2026-06-30', votingShares: 10_000, presentShares: 5_000, votesFor: 2_500, votesAgainst: 2_500 }).adoptee).toBe(false)
    expect(ordinary({ day: '2026-06-30', votingShares: 10_000_000_000, presentShares: 1_999_999_999, votesFor: 1_999_999_999, votesAgainst: 0 }).quorumAtteint).toBe(false)
    expect(ordinary({ day: '2026-06-30', votingShares: 10_000_000_000, presentShares: 2_000_000_000, votesFor: 1_999_999_999, votesAgainst: 1 }).adoptee).toBe(true)
  })
})

describe('written consultation of a SARL (R223-22)', () => {
  it('gives fifteen days from the receipt of the draft resolutions', () => {
    expect(isoDate(Ccom_r223_22.delaiDeVote(on('2026-06-01')).dateLimiteAuPlusTot)).toBe('2026-06-16')
    expect(source(Ccom_r223_22, '2026-06-01')).toBe('LEGIARTI000006260426')
    expect(isoDate(Ccom_r223_22.delaiDeVote(on('2024-02-20')).dateLimiteAuPlusTot)).toBe('2024-03-06')
  })

  it('gives the last day of receipt from the answer deadline', () => {
    expect(isoDate(Ccom_r223_22.receptionAuPlusTard(on('2026-06-30')).receptionAuPlusTard)).toBe('2026-06-15')
    expect(isoDate(Ccom_r223_22.receptionAuPlusTard(on('2026-01-10')).receptionAuPlusTard)).toBe('2025-12-26')
  })
})

describe('sociétés civiles', () => {
  const decide = (statutesSetRule: boolean, totalAssociates: number, associatesFor: number) =>
    Civil_1852.decisionCollective({ ...on('2026-06-30'), statutsFixentUneRegleIn: statutesSetRule, associesIn: BigInt(totalAssociates), associesPourIn: BigInt(associatesFor) })
  const written = (day: string, statutesProvideIt: boolean) => Civil_1853.consultationEcrite({ ...on(day), statutsLaPrevoientIn: statutesProvideIt })

  it('needs the unanimity of the associés when the statuts are silent (C. civ. 1852)', () => {
    expect(decide(false, 3, 3)).toMatchObject({ unanimiteRequise: true, unanimiteAtteinte: true })
    expect(source(Civil_1852, '2026-06-30')).toBe('LEGIARTI000006444292')
    expect(decide(false, 3, 2).unanimiteAtteinte).toBe(false)
  })

  it('leaves the outcome to the statuts when they set a rule', () => {
    expect(decide(true, 3, 2).unanimiteRequise).toBe(false)
  })

  it('allows a written consultation only when the statuts provide it (C. civ. 1853)', () => {
    expect(written('2026-06-30', false)).toMatchObject({ permise: false, voieElectroniquePrevueParLeTexte: false })
    expect(written('2024-09-13', true)).toMatchObject({ permise: true, voieElectroniquePrevueParLeTexte: false })
    expect(source(Civil_1853, '2024-09-13')).toBe('LEGIARTI000006444293')
    expect(written('2024-09-14', true)).toMatchObject({ permise: true, voieElectroniquePrevueParLeTexte: true })
    expect(source(Civil_1853, '2024-09-14')).toBe('LEGIARTI000049720558')
  })
})

describe('saOrdinaryMeetingVote with a quorum of the statuts (C. com. L225-98)', () => {
  const base = { votingShares: 10_000, presentShares: 2_500, votesFor: 2_500, votesAgainst: 0 }

  it('gives the legal quorum, a fifth, or none on second call', () => {
    const r = ordinary({ ...base, day: '2026-06-30' })
    expect(percentOf(r.quorumLegal)).toBe(20)
    expect(percentOf(r.quorumRequis)).toBe(20)
    expect(r.quorumStatutairePermis).toBe(true)
    expect(r.quorumAtteint).toBe(true)
    expect(percentOf(ordinary({ ...base, day: '2026-06-30', secondCall: true, statutoryQuorum: '0.3' }).quorumRequis)).toBe(0)
  })

  it('lets the statuts of a listed company raise it from 2021 only', () => {
    const before = ordinary({ ...base, day: '2020-12-31', statutoryQuorum: '0.3', listed: true })
    expect(before).toMatchObject({ quorumStatutairePermis: false, quorumAtteint: true })
    expect(percentOf(before.quorumRequis)).toBe(20)
    const after = ordinary({ ...base, day: '2021-01-01', statutoryQuorum: '0.3', listed: true })
    expect(after).toMatchObject({ quorumStatutairePermis: true, quorumAtteint: false })
    expect(percentOf(after.quorumRequis)).toBe(30)
    const unlisted = ordinary({ ...base, day: '2014-06-30', statutoryQuorum: '0.3333' })
    expect(percentOf(unlisted.quorumRequis)).toBe(33.33)
    expect(unlisted.quorumAtteint).toBe(false)
  })
})

describe('saExtraordinaryMeetingVote (C. com. L225-96)', () => {
  it('has no rule before 2009-04-01', () => {
    expect(textInForce(Ccom_l225_96, '2009-03-31')).toBeNull()
  })

  it('asks a quarter on first call, a fifth on second call', () => {
    const vote = (presentShares: number, secondCall: boolean) =>
      extraordinary({ day: '2026-06-30', votingShares: 10_000, presentShares, votesFor: presentShares, votesAgainst: 0, secondCall })
    expect(percentOf(vote(2_500, false).quorumLegal)).toBe(25)
    expect(vote(2_500, false)).toMatchObject({ quorumAtteint: true, adoptee: true })
    expect(vote(2_499, false)).toMatchObject({ quorumAtteint: false, adoptee: false })
    expect(percentOf(vote(2_000, true).quorumLegal)).toBe(20)
    expect(vote(2_000, true).quorumAtteint).toBe(true)
    expect(vote(1_999, true).quorumAtteint).toBe(false)
  })

  it('counts two thirds of the votes present before 2019-07-21, of the votes cast from then', () => {
    const vote = (day: string) => extraordinary({ day, votingShares: 300, presentShares: 300, votesFor: 199, votesAgainst: 50 }).adoptee
    expect(vote('2019-07-20')).toBe(false)
    expect(textInForce(Ccom_l225_96, '2019-07-20')?.version).toBe('Ccoml22596_2009_04_01')
    expect(vote('2019-07-21')).toBe(true)
    expect(textInForce(Ccom_l225_96, '2019-07-21')?.version).toBe('Ccoml22596_2019_07_21')
    expect(extraordinary({ day: '2026-06-30', votingShares: 300, presentShares: 300, votesFor: 200, votesAgainst: 100 }).adoptee).toBe(true)
    expect(extraordinary({ day: '2026-06-30', votingShares: 300, presentShares: 300, votesFor: 199, votesAgainst: 101 }).adoptee).toBe(false)
  })

  it('applies a higher quorum of the statuts, in listed companies from 2021', () => {
    const vote = (day: string, listed: boolean) =>
      extraordinary({ day, votingShares: 10_000, presentShares: 3_000, votesFor: 3_000, votesAgainst: 0, statutoryQuorum: '0.4', listed })
    expect(percentOf(vote('2020-12-31', true).quorumRequis)).toBe(25)
    expect(vote('2020-12-31', true).quorumAtteint).toBe(true)
    expect(percentOf(vote('2021-01-01', true).quorumRequis)).toBe(40)
    expect(vote('2021-01-01', true).quorumAtteint).toBe(false)
    expect(percentOf(vote('2014-06-30', false).quorumRequis)).toBe(40)
    expect(vote('2014-06-30', false).quorumAtteint).toBe(false)
    expect(source(Ccom_l225_96, '2021-01-01')).toBe('LEGIARTI000042339458')
  })

  it('counts above 2^31 shares', () => {
    const r = extraordinary({ day: '2026-06-30', votingShares: 10_000_000_000, presentShares: 2_500_000_000, votesFor: 1_666_666_667, votesAgainst: 833_333_333 })
    expect(r).toMatchObject({ quorumAtteint: true, adoptee: true })
  })
})

describe('sasDecisionFormAllowed (C. com. L227-9, al. 1 and 3)', () => {
  const form = (day: string, soleAssociate: boolean, statutesProvideForm: boolean) =>
    Ccom_l227_9.formeDeDecision({ ...on(day), associeUniqueIn: soleAssociate, formePrevueParLesStatutsIn: statutesProvideForm })
  it('allows a form of decision only when the statuts provide it', () => {
    expect(form('2009-01-01', false, true).formePermise).toBe(true)
    expect(form('2026-12-13', false, false)).toMatchObject({ formePermise: false, registreDeLAssocieUnique: false })
    expect(textInForce(Ccom_l227_9, '2026-12-13')?.version).toBe('Ccoml2279_2025_10_01')
  })
  it('lets the associé unique decide alone, recorded in a register', () => {
    expect(form('2026-12-13', true, false)).toMatchObject({ formePermise: true, registreDeLAssocieUnique: true })
  })
  it('has no rule before the recodification of 21 September 2000', () => {
    expect(textInForce(Ccom_l227_9, '2008-12-31')?.version).toBe('Ccoml2279_2001_05_16')
    expect(textInForce(Ccom_l227_9, '2000-09-20')).toBeNull()
  })
})

describe('approvalRecords (C. com. R221-3, R223-24, R223-26, R225-95, R225-106)', () => {
  it('records a SARL decision in the special register, answers annexed after a written consultation', () => {
    const pv = Ccom_r223_24.procesVerbal({ ...on('2020-01-01'), consultationEcriteIn: false })
    const register = Ccom_r221_3.registre(on('2020-01-01'))
    expect(pv.registreDeLArticleR221_3 && register.registreSpecialCoteEtParaphe).toBe(true)
    expect(register).toMatchObject({ feuillesMobilesPermises: true, formeElectroniquePermise: true })
    expect(pv).toMatchObject({ signeParLesGerants: true, reponsesAnnexees: false })
    expect(Ccom_r223_24.procesVerbal({ ...on('2026-12-13'), consultationEcriteIn: true }).reponsesAnnexees).toBe(true)
    expect(Ccom_r221_3.registre(on('2019-01-01'))).toMatchObject({ registreSpecialCoteEtParaphe: true, formeElectroniquePermise: false })
    expect(Ccom_r221_3.registre(on('2019-11-04')).formeElectroniquePermise).toBe(true)
    expect(textInForce(Ccom_r221_3, '2007-03-26')).toBeNull()
  })
  it('records an EURL decision in the register of the associé unique', () => {
    expect(Ccom_r223_26.registre(on('2026-12-13'))).toMatchObject({ coteEtParaphe: true, conventionsPortees: true })
    expect(Ccom_r223_26.registre(on('2019-01-01'))).toMatchObject({ coteEtParaphe: true, formeElectroniquePermise: false, recepisseDuDepotPorte: true })
    expect(textInForce(Ccom_r223_26, '2007-03-26')).toBeNull()
  })
  it('asks an SA for an attendance sheet, signed unless the assembly is held only remotely', () => {
    expect(Ccom_r225_106.procesVerbal(on('2019-11-04')).signeParLeBureau).toBe(true)
    expect(Ccom_r225_95.feuilleDePresence({ ...on('2019-11-04'), exclusivementADistanceIn: false })).toMatchObject({ feuilleRequise: true, emargementRequis: true })
    expect(Ccom_r225_95.feuilleDePresence({ ...on('2026-12-13'), exclusivementADistanceIn: true })).toMatchObject({ feuilleRequise: true, emargementRequis: false })
    expect(Ccom_r225_106.procesVerbal(on('2019-01-01')).registreSpecial).toBe(true)
    expect(textInForce(Ccom_r225_106, '2018-03-02')).toBeNull()
  })
})
