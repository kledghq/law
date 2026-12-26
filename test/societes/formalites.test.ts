import { describe, expect, it } from 'vitest'
import * as Ccom_l225_3 from '../../src/modules/Ccom_l225_3.js'
import * as Ccom_l225_131 from '../../src/modules/Ccom_l225_131.js'
import * as Ccom_l227_1 from '../../src/modules/Ccom_l227_1.js'
import * as Ccom_r123_66 from '../../src/modules/Ccom_r123_66.js'
import * as Ccom_r123_72 from '../../src/modules/Ccom_r123_72.js'
import * as Ccom_r123_105 from '../../src/modules/Ccom_r123_105.js'
import * as Ccom_r123_237 from '../../src/modules/Ccom_r123_237.js'
import * as Ccom_r123_238 from '../../src/modules/Ccom_r123_238.js'
import * as Ccom_r210_9 from '../../src/modules/Ccom_r210_9.js'
import * as Ccom_r225_152 from '../../src/modules/Ccom_r225_152.js'
import { UNIT, cents, date, int, isoDate, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('changeFilingDeadline (C. com. R123-66, R123-105)', () => {
  const filing = (day: string, amendsStatutes = true) => Ccom_r123_105.depotDesActesModificatifs({ ...on(day), modifieLesStatutsIn: amendsStatutes })
  it('is one month after the decision, day for day, the month end when the day is missing', () => {
    expect(isoDate(Ccom_r123_66.inscriptionModificative(on('2026-03-31')).dateLimite)).toBe('2026-04-30')
    const r = filing('2026-03-31')
    expect(isoDate(r.dateLimite)).toBe('2026-04-30')
    expect(r.apresPublicationDeLAvis).toBe(true)
    expect(r.statutsMisAJourJoints).toBe(true)
    expect(isoDate(Ccom_r123_66.inscriptionModificative(on('2024-01-31')).dateLimite)).toBe('2024-02-29')
    expect(isoDate(filing('2024-01-31', false).dateLimite)).toBe('2024-02-29')
    expect(filing('2024-01-31', false).statutsMisAJourJoints).toBe(false)
  })
  it('names both articles', () => {
    expect(textInForce(Ccom_r123_66, '2026-12-14')?.text?.source).toBe('LEGIARTI000043292382')
    expect(textInForce(Ccom_r123_105, '2026-12-14')?.text?.source).toBe('LEGIARTI000026251163')
  })
  it('has no rule before 2023 (R123-66)', () => {
    expect(Ccom_r123_66.inscriptionModificative(on('2022-12-31')).applicable).toBe(false)
  })
})

describe('changeNoticeContents (C. com. R210-9, R210-3)', () => {
  const notice = (o: { lapsedMention?: boolean; notarialDeed?: boolean } = {}) =>
    Ccom_r210_9.avisDeModification({ ...on('2026-12-14'), mentionCaduqueIn: o.lapsedMention ?? true, acteNotarieIn: o.notarialDeed ?? false })
  it('lists 1° to 6°, signed by the legal representatives, in the department of the seat', () => {
    const r = notice()
    expect(r).toMatchObject({ applicable: true, publicationExigee: true, publieDansLeDepartementDuSiege: true })
    expect(r.signataire.tag).toBe('RepresentantsLegaux')
    expect(r.indications.map((i) => i.tag)).toEqual(['Denomination', 'Forme', 'MontantDuCapital', 'AdresseDuSiege', 'ImmatriculationEtNumeroUnique', 'Modifications'])
  })
  it('is signed by the notary of a notarial deed, and not due without a lapsed mention', () => {
    expect(notice({ notarialDeed: true }).signataire.tag).toBe('Notaire')
    const r = notice({ lapsedMention: false })
    expect(r.publicationExigee).toBe(false)
    expect(r.indications).toEqual([])
  })
})

describe('seat transfer (C. com. L225-36 by L227-1, R123-72)', () => {
  it('L225-36 does not reach an SAS', () => {
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on('2026-12-14'), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL225_36(UNIT) }).applicable).toBe(false)
    expect(textInForce(Ccom_l227_1, '2008-12-31')).toBeNull()
  })
  it('asks a new registration within a month in the area of another greffe', () => {
    const transfer = (day: string, alreadyRegisteredThere: boolean) => Ccom_r123_72.transfertDansUnAutreRessort({ ...on(day), dejaImmatriculeeDansLeRessortIn: alreadyRegisteredThere })
    const r = transfer('2026-01-31', false)
    expect(r).toMatchObject({ nouvelleImmatriculation: true, transformationDeLImmatriculation: false })
    expect(isoDate(r.dateLimite)).toBe('2026-02-28')
    const there = transfer('2026-01-15', true)
    expect(there).toMatchObject({ nouvelleImmatriculation: false, transformationDeLImmatriculation: true })
    expect(isoDate(there.dateLimite)).toBe('2026-02-15')
  })
  it('is an inscription modificative within the same greffe', () => {
    expect(isoDate(Ccom_r123_66.inscriptionModificative(on('2026-06-10')).dateLimite)).toBe('2026-07-10')
  })
})

describe('cashSharesPayUp (C. com. L225-3, L225-144, L227-1)', () => {
  it('half at the incorporation, the rest within five years of the registration (SASU through L227-1)', () => {
    const r = Ccom_l227_1.liberationALaConstitution({ ...on('2026-03-02'), dateDImmatriculationIn: date('2026-03-16'), valeurNominaleSouscriteIn: money(100_001) })
    expect(r.atteinte).toBe(true)
    expect(cents(r.liberation.liberationMinimale)).toBe(50_001)
    expect(isoDate(r.liberation.dateLimiteDuSurplus)).toBe('2031-03-16')
  })
  it('a quarter and the whole premium at an increase, above 2^31 cents', () => {
    const r = Ccom_l227_1.liberationALAugmentation({ ...on('2026-12-14'), dateAugmentationDefinitiveIn: date('2028-02-29'), valeurNominaleSouscriteIn: money(2_147_483_651), primeDEmissionIn: money(3_000_000_000) })
    expect(r.liberation.primeIntegralementLiberee).toBe(true)
    expect(cents(r.liberation.liberationMinimale)).toBe(3_536_870_913)
    expect(isoDate(r.liberation.dateLimiteDuSurplus)).toBe('2033-02-28')
  })
  it('L227-1 brings L225-3 to an SAS; an SA applies it directly', () => {
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on('2026-01-05'), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL225_3(UNIT) }).applicable).toBe(true)
    const sa = Ccom_l225_3.liberationALaConstitution({ ...on('2026-01-05'), dateDImmatriculationIn: date('2026-01-20'), valeurNominaleSouscriteIn: money(100_000) })
    expect(sa.applicable).toBe(true)
    expect(cents(sa.liberationMinimale)).toBe(50_000)
  })
  it('has no rule for an SAS before 2009 (L227-1)', () => {
    expect(textInForce(Ccom_l227_1, '2008-12-31')).toBeNull()
    expect(Ccom_l227_1.liberationALaConstitution({ ...on('2008-12-31'), dateDImmatriculationIn: date('2009-01-10'), valeurNominaleSouscriteIn: money(100_000) }).atteinte).toBe(false)
  })
})

describe('cashIncreaseAllowed (C. com. L225-131)', () => {
  const allowed = (day: string, unpaid: number) => Ccom_l227_1.emissionEnNumeraire({ ...on(day), capitalNonLibereIn: money(unpaid) })
  it('only once the capital is fully paid up', () => {
    expect(allowed('2026-12-14', 0)).toMatchObject({ atteinte: true })
    expect(allowed('2026-12-14', 0).emission.emissionPermise).toBe(true)
    expect(allowed('2026-12-14', 1).emission.emissionPermise).toBe(false)
    expect(allowed('2026-12-14', 2_147_483_648).emission.emissionPermise).toBe(false)
  })
  it('has no rule before the version held (2019-10-23)', () => {
    expect(Ccom_l225_131.emissionEnNumeraire({ ...on('2019-10-22'), capitalNonLibereIn: money(0) }).applicable).toBe(false)
  })
})

describe('capitalReductionOpposition (C. com. L225-205, R225-152)', () => {
  const opposition = (losses: boolean) => Ccom_l227_1.oppositionALaReduction({ ...on('2026-12-14'), motiveeParDesPertesIn: losses })
  it('20 days after the filing, the operations from the next day', () => {
    const r = opposition(false)
    expect(r.atteinte).toBe(true)
    expect(r.opposition.oppositionOuverte).toBe(true)
    expect(int(Ccom_r225_152.delaiDOpposition(on('2026-12-14')).jours)).toBe(20)
    expect(isoDate(r.opposition.dernierJourDOpposition)).toBe('2027-01-03')
    expect(isoDate(r.opposition.operationsPossiblesACompterDu)).toBe('2027-01-04')
  })
  it('no opposition for a reduction motivated by losses', () => {
    const r = opposition(true)
    expect(r.opposition.oppositionOuverte).toBe(false)
    expect(isoDate(r.opposition.operationsPossiblesACompterDu)).toBe('2026-12-14')
  })
})

describe('businessPapersMentions (C. com. R123-237, R123-238)', () => {
  const papers = (day: string, inLiquidation = false) =>
    Ccom_r123_237.mentions({
      ...on(day),
      enLiquidationIn: inLiquidation,
      societeCommercialeSiegeALEtrangerIn: false,
      locataireGerantOuGerantMandataireIn: false,
      contratDAppuiIn: false,
      patrimoineAffecteIn: false,
      entrepreneurIndividuelIn: false,
    })
  const form = (day: string, f: Ccom_r123_238.FormeDeSociete, capital = 0) => Ccom_r123_238.mentionDeLaForme({ ...on(day), formeIn: f, capitalSocialIn: money(capital) })
  const F = Ccom_r123_238.FormeDeSociete

  it('gives the mentions of a SASU, its capital rounded down to the euro', () => {
    const m = papers('2026-12-14')
    expect(m.documents.map((x) => x.tag)).toEqual(['NumeroUniqueDIdentification', 'RcsEtVilleDuGreffe', 'LieuDuSiegeSocial'])
    expect(m.siteInternet.map((x) => x.tag)).toEqual(['RcsEtVilleDuGreffe', 'NumeroUniqueDIdentification', 'LieuDuSiegeSocial'])
    const f = form('2026-12-14', F.SocieteParActionsSimplifiee(UNIT), 100_099)
    expect(f).toMatchObject({ formeIndiquee: true, capitalEnonce: true, arrondiALEuroInferieurPermis: true })
    expect(cents(f.capitalArrondi)).toBe(100_000)
  })
  it('keeps the cents of a SARL and adds the liquidation', () => {
    expect(papers('2026-12-14', true).documents.map((x) => x.tag)).toEqual(['NumeroUniqueDIdentification', 'RcsEtVilleDuGreffe', 'LieuDuSiegeSocial', 'EnLiquidation'])
    const f = form('2026-12-14', F.SocieteAResponsabiliteLimitee(UNIT), 100_099)
    expect(f.arrondiALEuroInferieurPermis).toBe(false)
    expect(cents(f.capitalArrondi)).toBe(100_099)
  })
  it('has no form for a société civile and no rule before 2022-05-15', () => {
    expect(form('2026-12-14', F.AutreForme(UNIT))).toMatchObject({ formeIndiquee: false, capitalEnonce: false })
    expect(papers('2022-05-14').applicable).toBe(false)
  })
  it('rounds a capital above 2^31 cents', () => {
    expect(cents(form('2026-12-14', F.SocieteAnonyme(UNIT), 2_147_483_698).capitalArrondi)).toBe(2_147_483_600)
  })
})
