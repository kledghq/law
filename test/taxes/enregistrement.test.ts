import { describe, expect, it } from 'vitest'
import * as Cgi_1705 from '../../src/modules/Cgi_1705.js'
import * as Cgi_1712 from '../../src/modules/Cgi_1712.js'
import * as Cgi_257_bis from '../../src/modules/Cgi_257_bis.js'
import * as Cgi_286 from '../../src/modules/Cgi_286.js'
import * as Cgi_287 from '../../src/modules/Cgi_287.js'
import * as Cgi_635 from '../../src/modules/Cgi_635.js'
import * as Cgi_638 from '../../src/modules/Cgi_638.js'
import * as Cgi_639 from '../../src/modules/Cgi_639.js'
import * as Cgi_719 from '../../src/modules/Cgi_719.js'
import * as Cgi_722_bis from '../../src/modules/Cgi_722_bis.js'
import * as Cgi_726 from '../../src/modules/Cgi_726.js'
import * as Cgi_810 from '../../src/modules/Cgi_810.js'
import * as Cibs_l211_108 from '../../src/modules/Cibs_l211_108.js'
import { UNIT, cents, date, int, integer, isoDate, money, optional, percentOf, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

describe('transfer of shares (CGI art. 726, 635, 639, 674, 675, 1712)', () => {
  const D = Cgi_726.Droits
  const duty = (day: string, droits: Cgi_726.Droits, priceCents: number, o: { cas?: Cgi_726.Cas; estimateCents?: number } = {}) =>
    Cgi_726.droitDeCession({ dateAppreciationIn: date(day), droitsIn: droits, casIn: o.cas ?? Cgi_726.Cas.CessionTaxable(UNIT), prixIn: money(priceCents), chargesIn: money(0), estimationIn: money(o.estimateCents ?? 0) })
  const byAct = (day: string) => Cgi_635.enregistrement({ dateAppreciationIn: date(day), acteIn: Cgi_635.Acte.CessionDeDroitsSociaux(UNIT) })
  const withoutAct = (day: string, listed = false) => Cgi_639.declarationDeCession({ dateAppreciationIn: date(day), droitsIn: Cgi_639.DroitsCedes.Actions(listed) })
  it('has no rule before 2024', () => {
    expect(textInForce(Cgi_726, '2023-12-31')).toBeNull()
  })
  it('taxes SAS shares at 0,1 %, a declaration 2759 within the month without act, borne by the buyer', () => {
    const r = duty('2024-01-01', D.Actions(UNIT), 240_000_00)
    expect(textInForce(Cgi_726, '2024-01-01')?.version).toBe('Cgi726_2024_01_01')
    expect(textInForce(Cgi_726, '2024-01-01')?.text?.source).toBe('LEGIARTI000048845731')
    expect(percentOf(r.taux)).toBe(0.1)
    expect(cents(r.droit)).toBe(240_00)
    expect(cents(r.montantPercu)).toBe(240_00)
    expect(r.droitPercu).toBe(true)
    expect(Cgi_1712.chargeDesDroits({ dateAppreciationIn: date('2024-01-01'), translationIn: true, stipulationContraireIn: false }).debiteur.tag).toBe('NouveauxPossesseurs')
    const d = withoutAct('2024-01-01')
    expect(d.declarationDue).toBe(true)
    expect(isoDate(d.dateLimite)).toBe('2024-02-01')
  })
  it('registers an act within one month, last day to last day', () => {
    const a = byAct('2026-06-30')
    expect(a.obligatoire).toBe(true)
    expect(isoDate(a.dateLimite)).toBe('2026-07-31')
    const r = duty('2026-06-30', D.Actions(UNIT), 10_000_00)
    expect(cents(r.droit)).toBe(10_00)
    // The minimum of perception (CGI art. 674).
    expect(cents(r.montantPercu)).toBe(25_00)
  })
  it('applies 3 % and the prorated 23 000 euros allowance to parts sociales (BOI-ENR-DMTOM-40-10-20)', () => {
    const r = duty('2026-12-15', D.Parts({ partsCedees: integer(600), partsTotales: integer(1000) }), 240_000_00)
    expect(percentOf(r.taux)).toBe(3)
    expect(cents(r.abattement)).toBe(13_800_00)
    expect(cents(r.assietteTaxable)).toBe(226_200_00)
    expect(cents(r.droit)).toBe(6_786_00)
  })
  it('levies 5 % on a real-estate company even within a group, nothing on shares within a group', () => {
    const group = Cgi_726.Cas.MemeGroupe(UNIT)
    expect(cents(duty('2026-12-15', D.PreponderanceImmobiliere(UNIT), 240_000_00, { cas: group }).droit)).toBe(12_000_00)
    const g = duty('2026-12-15', D.Actions(UNIT), 240_000_00, { cas: group })
    expect(g.droitPercu).toBe(false)
    expect(cents(g.droit)).toBe(0)
    expect(cents(g.montantPercu)).toBe(0)
  })
  it('takes the higher estimate and handles amounts above 2^31 cents', () => {
    const r = duty('2026-12-15', D.Actions(UNIT), TWO_POW_31 * 10, { estimateCents: TWO_POW_31 * 20 })
    expect(cents(r.assiette)).toBe(TWO_POW_31 * 20)
    expect(cents(r.droit)).toBe(Math.round(TWO_POW_31 * 20 * 0.001 / 100) * 100)
  })
  it('does not ask a declaration for listed shares without act', () => {
    expect(withoutAct('2026-12-15', true).declarationDue).toBe(false)
  })
})

describe('corporate acts (CGI art. 635, 638 A, 810 to 816)', () => {
  const A = Cgi_635.ActeDUneSociete
  const act = (day: string, acte: Cgi_635.ActeDUneSociete, parActe: boolean, o: { objet?: Cgi_810.ObjetDeLApport; article809?: boolean; threeYears?: boolean; allIs?: boolean } = {}) =>
    Cgi_635.acteDeSociete({
      dateAppreciationIn: date(day), acteIn: acte, parActeIn: parActe, apportArticle809In: o.article809 ?? false, objetDeLApportIn: o.objet ?? Cgi_810.ObjetDeLApport.AutreBien(UNIT),
      engagementConservationTroisAnsIn: o.threeYears ?? false, immeubleSoumisTvaIn: false, attributionAUnAutreAssocieIn: false, participantsTousPassiblesIsIn: o.allIs ?? false,
    })
  it('has no rule before 2021', () => {
    expect(textInForce(Cgi_635, '2020-12-31')).toBeNull()
  })
  it('registers a transformation within one month, free of duty', () => {
    const r = act('2026-03-10', A.TransformationDeLaSociete(UNIT), true)
    expect(r.formaliteDue).toBe(true)
    expect(r.parDeclaration).toBe(false)
    const due = optional(r.dateLimite)
    expect(due && isoDate(due)).toBe('2026-04-10')
    expect(r.droit.tag).toBe('NonEcrit')
  })
  it('requires no registration of a cash increase, free registration of an increase by reserves', () => {
    expect(act('2026-03-10', A.AugmentationEnNumeraire(UNIT), true).formaliteDue).toBe(false)
    const r = act('2026-03-10', A.AugmentationParIncorporation(UNIT), true)
    expect(r.formaliteDue).toBe(false)
    expect(r.droit.tag).toBe('EnregistrementGratuit')
  })
  it('asks a declaration for a formation without act, and taxes a contribution of CGI 809', () => {
    const r = act('2026-05-31', A.Formation(UNIT), false)
    expect(r.formaliteDue).toBe(true)
    expect(r.parDeclaration).toBe(true)
    const due = optional(r.dateLimite)
    expect(due && isoDate(due)).toBe('2026-06-30')
    expect(r.droit.tag).toBe('EnregistrementGratuit')
    const b = act('2026-05-31', A.AugmentationEnNature(UNIT), true, { objet: Cgi_810.ObjetDeLApport.FondsDeCommerce(UNIT), article809: true })
    expect(b.formaliteDue).toBe(true)
    expect(b.droit.tag).toBe('TarifDeLArticle719')
    const building = act('2026-05-31', A.Formation(UNIT), true, { objet: Cgi_810.ObjetDeLApport.ImmeubleIsole(UNIT), article809: true, threeYears: true }).droit
    expect(building.tag).toBe('TauxProportionnel')
    if (building.tag === 'TauxProportionnel') expect(percentOf(building.value)).toBe(2.2)
  })
  it('registers free a dissolution without transfer and a merger between IS companies', () => {
    expect(act('2026-12-15', A.Dissolution(UNIT), true).droit.tag).toBe('EnregistrementGratuit')
    expect(act('2026-12-15', A.DissolutionAvecTransmission(UNIT), true).droit.tag).toBe('NonEcrit')
    expect(act('2026-12-15', A.Fusion(UNIT), true, { allIs: true }).droit.tag).toBe('EnregistrementGratuit')
    expect(act('2026-12-15', A.ReductionDeCapital(UNIT), true).droit.tag).toBe('EnregistrementGratuit')
  })
})

describe('purchase of a fonds de commerce (CGI art. 719, 722 bis, 1595, 1584, 1595 bis, 638)', () => {
  const Z = Cgi_722_bis.Zone
  const purchase = (day: string, valueCents: number, over5000: boolean, o: { zone?: Cgi_722_bis.Zone; undertaking?: boolean } = {}) =>
    Cgi_719.droitsDeLaMutation({
      dateAppreciationIn: date(day), valeurTaxableIn: money(valueCents), communeDePlusDe5000HabitantsIn: over5000, zoneIn: o.zone ?? Z.AutreZone(UNIT),
      engagementCinqAnsIn: o.undertaking ?? false, deMinimisRespecteIn: o.undertaking ?? false,
    })
  it('has no rule before 2022 (CGI 1584)', () => {
    expect(purchase('2021-12-31', 250_000_00, true).applicable).toBe(false)
  })
  it('gives 7 810 euros on 250 000 euros (BOI-ENR-DMTOM-10-20-20), a 2672 without act', () => {
    const r = purchase('2026-11-30', 250_000_00, true)
    expect(cents(r.droitDeLEtat)).toBe(3_538_00)
    expect(cents(r.taxeDepartementale)).toBe(2_506_00)
    expect(cents(r.taxeCommunale)).toBe(1_766_00)
    expect(cents(r.total)).toBe(7_810_00)
    expect(cents(r.montantPercu)).toBe(7_810_00)
    expect(Cgi_1712.chargeDesDroits({ dateAppreciationIn: date('2026-11-30'), translationIn: true, stipulationContraireIn: false }).debiteur.tag).toBe('NouveauxPossesseurs')
    const d = Cgi_638.declarationDeMutation({ dateAppreciationIn: date('2026-11-30'), mutationIn: Cgi_638.Mutation.FondsDeCommerce(UNIT) })
    expect(d.declarationDue).toBe(true)
    expect(isoDate(d.dateLimite)).toBe('2026-12-31')
  })
  it('applies 1595 bis in a small commune, the 722 bis zone and the 25 euros minimum', () => {
    expect(cents(purchase('2026-12-15', 250_000_00, false).taxeCommunale)).toBe(1_766_00)
    const z = purchase('2026-12-15', 250_000_00, true, { zone: Z.ZoneFranceRuralitesRevitalisation(UNIT), undertaking: true })
    expect(z.tauxReduit).toBe(true)
    expect(cents(z.droitDeLEtat)).toBe(1_858_00)
    expect(purchase('2026-12-15', 250_000_00, true, { zone: Z.ZoneFrancheUrbaine(UNIT), undertaking: true }).tauxReduit).toBe(false)
    expect(cents(purchase('2026-12-15', 20_000_00, true).montantPercu)).toBe(25_00)
  })
  it('handles amounts above 2^31 cents', () => {
    const r = purchase('2026-12-15', 30_000_000_00, true)
    expect(30_000_000_00).toBeGreaterThan(TWO_POW_31)
    expect(cents(r.droitDeLEtat)).toBe(777_038_00)
    expect(cents(r.taxeDepartementale)).toBe(419_006_00)
    expect(cents(r.taxeCommunale)).toBe(299_266_00)
    expect(cents(r.total)).toBe(1_495_310_00)
    expect(cents(r.montantPercu)).toBe(1_495_310_00)
  })
})

describe('payer of the registration duties (CGI art. 1705)', () => {
  const payer = (day: string, forme: Cgi_1705.FormeDeLActe) => Cgi_1705.paiement({ dateAppreciationIn: date(day), formeIn: forme }).payeur.tag
  it('makes the parties pay for a private act, the notary for a notarial one', () => {
    expect(payer('2026-12-15', Cgi_1705.FormeDeLActe.SousSignaturePrivee(UNIT))).toBe('Parties')
    expect(payer('2026-12-15', Cgi_1705.FormeDeLActe.ActeNotarie(UNIT))).toBe('Notaire')
    expect(textInForce(Cgi_1705, '2003-12-30')).toBeNull()
  })
})

describe('VAT on a cessation (CGI art. 286, 287, 4)', () => {
  const cessation = (day: string, simplified: boolean) => Cgi_287.declarationDeCessation({ dateAppreciationIn: date(day), regimeSimplifieIn: simplified })
  const declarationRequired = (day: string) => Cgi_286.declarationDExistence({ dateAppreciationIn: date(day), commencementDesOperationsIn: date(day) }).declarationDeCessation
  it('has no rule before 31 March 2002', () => {
    expect(textInForce(Cgi_287, '2002-03-30')).toBeNull()
    expect(isoDate(cessation('2002-03-31', true).dateLimite)).toBe('2002-05-30')
  })
  it('gives thirty days, sixty at the simplified regime, and the declaration of cessation', () => {
    const n = cessation('2026-12-15', false)
    expect(textInForce(Cgi_287, '2026-12-15')?.version).toBe('Cgi287_2026')
    expect(textInForce(Cgi_287, '2026-12-15')?.text?.source).toBe('LEGIARTI000048826856')
    expect(int(n.delaiJours)).toBe(30)
    expect(isoDate(n.dateLimite)).toBe('2027-01-14')
    expect(declarationRequired('2026-12-15')).toBe(true)
    expect(isoDate(cessation('2026-12-15', true).dateLimite)).toBe('2027-02-13')
    expect(textInForce(Cgi_287, '2027-01-01')?.version).toBe('Cgi287_2027')
    // CGI art. 286 has no version before 2022: no declaration of cessation required in 2021.
    expect(textInForce(Cgi_286, '2021-12-31')).toBeNull()
  })
})

describe('transfer of a business and VAT (CGI art. 257 bis, CIBS L211-107 and L211-108)', () => {
  it('has no rule before 2023', () => {
    expect(textInForce(Cgi_257_bis, '2022-12-31')).toBeNull()
    expect(textInForce(Cibs_l211_108, '2022-12-31')).toBeNull()
  })
  it('needs persons liable to VAT until 2026, not from 2027', () => {
    expect(textInForce(Cibs_l211_108, '2026-12-31')).toBeNull()
    expect(textInForce(Cgi_257_bis, '2026-12-31')?.version).toBe('Cgi257bis2023_01_01')
    expect(Cgi_257_bis.transmissionUniversalite({ dateAppreciationIn: date('2026-12-31'), universaliteIn: true, entreRedevablesIn: false }).aucuneLivraison).toBe(false)
    expect(textInForce(Cibs_l211_108, '2027-01-01')?.version).toBe('Cibsl211108_2027_01_01')
    const b = Cibs_l211_108.transmissionActivite({ dateAppreciationIn: date('2027-01-01'), poursuiteActiviteIn: true, ensembleSuffisantIn: true })
    expect(b.operationsReputeesNonIntervenues).toBe(true)
    expect(b.beneficiaireContinueLAuteur).toBe(true)
    // Not sufficient for an autonomous activity: no universality.
    expect(Cgi_257_bis.transmissionUniversalite({ dateAppreciationIn: date('2026-06-30'), universaliteIn: false, entreRedevablesIn: true }).aucuneLivraison).toBe(false)
  })
})
