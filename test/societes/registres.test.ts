import { describe, expect, it } from 'vitest'
import * as Ccom_l227_10 from '../../src/modules/Ccom_l227_10.js'
import * as Ccom_r227_1_1 from '../../src/modules/Ccom_r227_1_1.js'
import * as Ccom_r228_8 from '../../src/modules/Ccom_r228_8.js'
import * as Monetaire_et_financier_l211_3 from '../../src/modules/Monetaire_et_financier_l211_3.js'
import * as Monetaire_et_financier_r561_1 from '../../src/modules/Monetaire_et_financier_r561_1.js'
import * as Monetaire_et_financier_r561_55 from '../../src/modules/Monetaire_et_financier_r561_55.js'
import * as Monetaire_et_financier_r561_56 from '../../src/modules/Monetaire_et_financier_r561_56.js'
import { UNIT, date, decimal, int, isoDate, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('shareRegister (CMF L211-3, C. com. R228-8)', () => {
  // A SASU issues actions (titres financiers) in France under French law; a SARL issues parts sociales, none.
  const account = (day: string, shares: boolean) => Monetaire_et_financier_l211_3.inscriptionEnCompte({ ...on(day), emisEnFranceSousLaLoiFrancaiseIn: shares })
  it('a SASU keeps its shares in account; a chronological register is allowed, not required', () => {
    const a = account('2026-12-14', true)
    const r = Ccom_r228_8.registres(on('2026-12-14'))
    expect(a.applicable && r.applicable).toBe(true)
    expect(a.inscriptionEnCompte).toBe(true)
    expect(a.compteTenuParLEmetteurPermis && r.etablisParLaSocieteOuUnePersonneHabilitee).toBe(true)
    expect(r.tenueChronologiquePermise).toBe(true)
    expect(r.supportPapierOuDurablePermis).toBe(true)
    expect(account('2026-12-14', false).inscriptionEnCompte).toBe(false)
  })
  it('has no rule before the version of L211-3 held', () => {
    expect(account('2024-12-29', true).applicable).toBe(false)
    expect(textInForce(Monetaire_et_financier_l211_3, '2024-12-29')).toBeNull()
  })
})

describe('sasRegulatedAgreements (C. com. L227-10)', () => {
  const agreements = (day: string, associates: number) => Ccom_l227_10.conventions({ ...on(day), nombreDAssociesIn: BigInt(associates) })
  it('a mention in the register with one associé, a report with several', () => {
    expect(agreements('2026-12-14', 1)).toMatchObject({ mentionAuRegistreDesDecisions: true, rapportAuxAssocies: false })
    expect(agreements('2026-12-14', 2)).toMatchObject({ mentionAuRegistreDesDecisions: false, rapportAuxAssocies: true })
    expect(agreements('2017-05-05', 1).applicable).toBe(false)
  })
})

describe('sasDecisionRegisterForm (C. com. R227-1-1)', () => {
  const minutes = (electronicPerStatutes: boolean, statutesSetTerms = false) =>
    Ccom_r227_1_1.procesVerbauxElectroniques({ ...on('2026-12-14'), formeElectroniquePrevueParLesStatutsIn: electronicPerStatutes, modalitesPreciseesParLesStatutsIn: statutesSetTerms })
  it('an advanced signature and a time-stamp when the statuts set no terms', () => {
    expect(minutes(true)).toMatchObject({ signatureElectroniqueAvanceeExigee: true, horodatageExige: true })
    expect(minutes(true, true).signatureElectroniqueAvanceeExigee).toBe(false)
    expect(minutes(false).horodatageExige).toBe(false)
  })
})

describe('beneficial owners (CMF R561-1, R561-55, R561-56)', () => {
  const holding = (day: string, o: { capitalShare?: number; votingShare?: number } = {}) =>
    Monetaire_et_financier_r561_1.parDetention({
      ...on(day),
      partDuCapitalIn: decimal(o.capitalShare ?? 0),
      partDesDroitsDeVoteIn: decimal(o.votingShare ?? 0),
      controleParToutAutreMoyenIn: false,
    })
  const representatives = (forme: Monetaire_et_financier_r561_1.FormeDeSociete) =>
    Monetaire_et_financier_r561_1.representantsLegaux({ ...on('2026-12-14'), formeIn: forme })
  const F = Monetaire_et_financier_r561_1.FormeDeSociete

  it('more than 25 %, strictly', () => {
    const r = holding('2026-12-14', { capitalShare: 0.25 })
    expect(percentOf(r.seuil)).toBe(25)
    expect(r.beneficiaireEffectif).toBe(false)
    expect(holding('2026-12-14', { capitalShare: 1 }).beneficiaireEffectif).toBe(true)
    expect(holding('2026-12-14', { votingShare: 0.3 }).beneficiaireEffectif).toBe(true)
    expect(holding('2018-04-20').applicable).toBe(false)
  })
  it('falls back on the président and the directeur général of an SAS', () => {
    const sas = representatives(F.SocieteParActionsSimplifiee(UNIT))
    expect(sas.qualites.map((q) => q.tag)).toEqual(['President', 'DirecteurGeneral'])
    expect(sas.personneMoraleRemplaceeParSesRepresentants).toBe(true)
    const sa = representatives(F.SocieteAnonymeAConseilDAdministration(UNIT))
    expect(sa.qualites.map((q) => q.tag)).toEqual(['DirecteurGeneral'])
    expect(sa.personneMoraleRemplaceeParSesRepresentants).toBe(false)
    // An EURL is a SARL with one associé.
    expect(representatives(F.SocieteAResponsabiliteLimitee(UNIT)).qualites.map((q) => q.tag)).toEqual(['Gerant'])
  })
  it('updates within thirty days', () => {
    const update = (day: string) => Monetaire_et_financier_r561_55.inscriptionModificative(on(day))
    expect(isoDate(update('2026-12-14').dateLimite)).toBe('2027-01-13')
    expect(int(update('2026-12-14').jours)).toBe(30)
    expect(isoDate(update('2023-01-01').dateLimite)).toBe('2023-01-31')
    expect(update('2022-12-31').applicable).toBe(false)
  })
  it('declares the pseudonym from 2026-04-26', () => {
    const r = Monetaire_et_financier_r561_56.declaration(on('2026-12-14'))
    expect(r.societe.map((x) => x.tag)).toEqual(['DenominationOuRaisonSociale', 'FormeJuridique', 'AdresseDuSiegeSocial', 'NumeroUniqueDIdentificationRcsEtVilleDuGreffe'])
    expect(r.beneficiaire.map((x) => x.tag)).toEqual([
      'Nom', 'NomDUsage', 'Pseudonyme', 'Prenoms', 'DateEtLieuDeNaissance', 'Nationalite', 'AdressePersonnelle',
      'NatureModalitesEtEtendueDuControle', 'DateALaquelleLaPersonneEstDevenueBeneficiaireEffectif',
    ])
    expect(Monetaire_et_financier_r561_56.declaration(on('2026-04-25')).applicable).toBe(false)
  })
})
