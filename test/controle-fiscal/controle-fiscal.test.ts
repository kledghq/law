import { describe, expect, it } from 'vitest'
import * as Ccom_l123_24 from '../../src/modules/Ccom_l123_24.js'
import * as Ccom_l225_43 from '../../src/modules/Ccom_l225_43.js'
import * as Ccom_l227_12 from '../../src/modules/Ccom_l227_12.js'
import * as Ccom_l232_12 from '../../src/modules/Ccom_l232_12.js'
import * as Cgi_117 from '../../src/modules/Cgi_117.js'
import * as Cgi_1649_quater_b_quater from '../../src/modules/Cgi_1649_quater_b_quater.js'
import * as Cgi_1681_septies from '../../src/modules/Cgi_1681_septies.js'
import * as Cgi_1695_quater from '../../src/modules/Cgi_1695_quater.js'
import * as Cgi_1729_b from '../../src/modules/Cgi_1729_b.js'
import * as Cgi_1729_d from '../../src/modules/Cgi_1729_d.js'
import * as Cgi_1734 from '../../src/modules/Cgi_1734.js'
import * as Cgi_1759 from '../../src/modules/Cgi_1759.js'
import * as Cgi_286 from '../../src/modules/Cgi_286.js'
import * as Cgi_54_bis from '../../src/modules/Cgi_54_bis.js'
import * as Cgian3_46_ai_bis from '../../src/modules/Cgian3_46_ai_bis.js'
import * as Lpf_l102_b_bis from '../../src/modules/Lpf_l102_b_bis.js'
import * as Lpf_l102_c from '../../src/modules/Lpf_l102_c.js'
import * as Lpf_l13 from '../../src/modules/Lpf_l13.js'
import * as Lpf_l47_a from '../../src/modules/Lpf_l47_a.js'
import * as Lpf_l47_aa from '../../src/modules/Lpf_l47_aa.js'
import { cents, date, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('droit de communication (CGI 1734)', () => {
  it('fines 10 000 € per request left unanswered', () => {
    const r = Cgi_1734.amendeRefusDeCommunication({ ...on('2026-12-14'), demandesNonSatisfaitesIn: integer(2), documentsNonTenusOuDetruitsIn: false })
    expect(cents(r.amendeParDemande)).toBe(1_000_000)
    expect(cents(r.amende)).toBe(2_000_000)
    expect(textInForce(Cgi_1734, '2026-12-14')?.text?.source).toBe('LEGIARTI000048651374')
  })
  it('fines documents not kept', () => {
    expect(cents(Cgi_1734.amendeRefusDeCommunication({ ...on('2026-12-14'), demandesNonSatisfaitesIn: integer(0), documentsNonTenusOuDetruitsIn: true }).amende)).toBe(1_000_000)
  })
  it('has no rule before 2024', () => {
    expect(textInForce(Cgi_1734, '2023-12-31')).toBeNull()
  })
})

describe('FEC at an audit (LPF L47 A, L47 AA, L13; CGI 1729 D)', () => {
  it('hands the FEC over at the start of the audit', () => {
    expect(Lpf_l47_a.remiseDesFichiers({ ...on('2026-12-14'), comptabiliteInformatiseeIn: true }).fichierDesEcrituresAuDebutDuControle).toBe(true)
    expect(textInForce(Lpf_l47_a, '2018-10-24')).toBeNull()
  })
  it('gives fifteen days for the copies under options b and c', () => {
    const b = Lpf_l47_a.delaiDesCopies({ ...on('2026-12-14'), modaliteIn: Lpf_l47_a.Modalite.ParLeContribuable(null), dateDepartIn: date('2026-12-20') })
    expect(isoDate(b.dateLimite)).toBe('2027-01-04')
    expect(int(b.delaiJours)).toBe(15)
    const a = Lpf_l47_a.delaiDesCopies({ ...on('2026-12-14'), modaliteIn: Lpf_l47_a.Modalite.SurLeMateriel(null), dateDepartIn: date('2026-12-20') })
    expect(a.copiesARemettre).toBe(false)
    expect(textInForce(Lpf_l47_a, '2027-01-01')?.version).toBe('Lpfl47a2027_01_01')
  })
  it('gives fifteen days to send the FEC and six months to answer in a remote audit', () => {
    const r = Lpf_l47_aa.delaiExamen({ ...on('2026-12-14'), receptionDeLAvisIn: date('2026-12-20'), receptionDeLaCopieIn: date('2026-08-31') })
    expect(isoDate(r.envoiDuFichierAuPlusTard)).toBe('2027-01-04')
    expect(isoDate(r.reponseDeLAdministrationAuPlusTard)).toBe('2027-02-28')
  })
  it('fines 5 000 € or 10 % of the reassessed duties', () => {
    const fine = (failure: 'DefautDePresentation' | 'DefautDeTransmission', reassessment: boolean, duties: number, day = '2026-12-14') =>
      cents(Cgi_1729_d.amende({ ...on(day), manquementIn: Cgi_1729_d.Manquement[failure](null), rectificationIn: reassessment, droitsIn: money(duties) }).amende)
    expect(fine('DefautDePresentation', true, 3_000_000)).toBe(500_000)
    expect(fine('DefautDePresentation', true, 8_000_000)).toBe(800_000)
    expect(fine('DefautDeTransmission', true, 8_000_000)).toBe(500_000)
    // Above 2^31 cents.
    expect(fine('DefautDePresentation', true, 30_000_000_000)).toBe(3_000_000_000)
    expect(textInForce(Cgi_1729_d, '2016-12-31')).toBeNull()
  })
  it('audits computerised processing and its documentation', () => {
    expect(Lpf_l13.comptabiliteInformatisee({ ...on('2027-01-01'), comptabiliteInformatiseeIn: true }).documentationDesTraitements).toBe(true)
    expect(textInForce(Lpf_l13, '2027-01-01')?.version).toBe('Lpfl13_2027_01_01')
  })
})

describe('invoice storage (LPF L102 B bis, L102 C)', () => {
  it('requires integrity from 2027 only', () => {
    expect(textInForce(Lpf_l102_b_bis, '2026-12-31')).toBeNull()
    expect(Lpf_l102_b_bis.conservationDesFactures({ ...on('2027-01-01'), authenticiteDeLOrigineIn: true, integriteDuContenuIn: false, lisibiliteIn: true }).conforme).toBe(false)
  })
  it('allows storage abroad online only, and asks to declare the place', () => {
    const place = (lieu: 'France' | 'UnionEuropeenne' | 'AutrePays', online: boolean) =>
      Lpf_l102_c.lieuDeStockage({ ...on('2026-12-14'), lieuIn: Lpf_l102_c.Lieu[lieu](null), electroniqueAvecAccesEnLigneIn: online })
    const fr = place('France', false)
    expect([fr.stockagePermis, fr.declarationDuLieuRequise]).toEqual([true, false])
    const eu = place('UnionEuropeenne', true)
    expect([eu.stockagePermis, eu.declarationDuLieuRequise]).toEqual([true, true])
    expect(place('AutrePays', true).stockagePermis).toBe(false)
  })
})

describe('beneficiaries of an excess distribution (CGI 117, 1759)', () => {
  it('gives thirty days, then fines 100 %', () => {
    const answer = (answeredOn: string) =>
      Cgi_117.excedentDeDistribution({
        ...on('2026-03-02'),
        receptionDeLInvitationIn: date('2026-03-02'),
        dateDeReponseIn: date(answeredOn),
        refusIn: false,
        sommesNonDesigneesIn: money(2_000_000),
        declareesSpontanementIn: false,
      })
    const late = answer('2026-04-02')
    expect(isoDate(late.dateLimite)).toBe('2026-04-01')
    expect(cents(late.amende)).toBe(2_000_000)
    expect(answer('2026-04-01').penaliteApplicable).toBe(false)
  })
  it('lowers the fine to 75 % when declared, above 2^31 cents', () => {
    const r = Cgi_1759.amende({ ...on('2026-12-14'), sommesIn: money(4_000_000_000), declareesSpontanementIn: true })
    expect(percentOf(r.taux)).toBe(75)
    expect(cents(r.amende)).toBe(3_000_000_000)
  })
})

describe('electronic filing and payment (CGI 1649 quater B quater, 1681 septies, 1695 quater)', () => {
  it('files IS and VAT electronically, VAT until 2026', () => {
    const D = Cgi_1649_quater_b_quater.Declaration
    const filing = (day: string, declaration: Cgi_1649_quater_b_quater.Declaration, franchise = false) =>
      Cgi_1649_quater_b_quater.declarationElectronique({ ...on(day), typeDeDeclarationIn: declaration, franchiseIn: franchise }).obligatoire
    expect(filing('2026-12-14', D.ImpotSurLesSocietes(null))).toBe(true)
    expect(filing('2026-12-31', D.TaxeSurLaValeurAjoutee(null))).toBe(true)
    expect(filing('2027-01-01', D.TaxeSurLaValeurAjoutee(null))).toBe(false)
    expect(filing('2026-12-14', D.EtatRecapitulatif289B(null), true)).toBe(false)
    expect(textInForce(Cgi_1649_quater_b_quater, '2021-12-31')).toBeNull()
  })
  it('pays IS, VAT and CFE as the texts say', () => {
    const I = Cgi_1681_septies.Imposition
    const payment = (day: string, imposition: Cgi_1681_septies.Imposition, largeCompany = false) =>
      Cgi_1681_septies.telereglement({ ...on(day), impositionIn: imposition, contribuable1649QuaterBQuaterIn: largeCompany }).obligatoire
    expect(payment('2026-12-14', I.ImpotSurLesSocietes(null))).toBe(true)
    expect(Cgi_1695_quater.telereglement({ ...on('2026-12-14'), taxeSurLeChiffreDAffairesIn: true }).obligatoire).toBe(true)
    expect(textInForce(Cgi_1695_quater, '2027-01-01')).toBeNull()
    expect(payment('2026-12-14', I.CotisationFonciereDesEntreprises(null))).toBe(false)
    expect(payment('2026-12-14', I.CotisationFonciereDesEntreprises(null), true)).toBe(true)
    expect(payment('2030-01-01', I.CotisationSurLaValeurAjoutee(null))).toBe(false)
  })
})

describe('company cars statement (CGI 54 bis, 1729 B)', () => {
  it('requires the statement when there are passenger cars', () => {
    const statement = (passengerCars: boolean) =>
      Cgi_54_bis.obligationsDeclaratives({ ...on('2026-12-31'), contribuable53AIn: true, vehiculesDeTourismeIn: passengerCars, avantagesEnNatureIn: false }).etatDesVehicules
    expect(statement(true)).toBe(true)
    expect(statement(false)).toBe(false)
    expect(textInForce(Cgi_54_bis, '2021-12-31')).toBeNull()
  })
  it('fines 150 € and 15 € per omission between 60 € and 10 000 €', () => {
    const fine = (day: string, document: 'DocumentOrdinaire' | 'Declaration238Bis', notFiled: boolean, omissions: number, repaired: boolean) =>
      cents(Cgi_1729_b.amende({ ...on(day), documentIn: Cgi_1729_b.Document[document](null), defautDeProductionIn: notFiled, omissionsIn: integer(omissions), premiereInfractionRepareeIn: repaired }).amende)
    expect(fine('2026-12-14', 'DocumentOrdinaire', true, 0, false)).toBe(15_000)
    expect(fine('2026-12-14', 'DocumentOrdinaire', false, 1, false)).toBe(6_000)
    expect(fine('2026-12-14', 'DocumentOrdinaire', false, 700, false)).toBe(1_000_000)
    expect(fine('2026-12-14', 'DocumentOrdinaire', true, 3, true)).toBe(0)
    expect(fine('2026-12-31', 'Declaration238Bis', true, 0, false)).toBe(150_000)
    expect(fine('2027-01-01', 'Declaration238Bis', true, 0, false)).toBe(15_000)
  })
})

describe('VAT existence declaration (CGI 286, I, 1°)', () => {
  it('gives fifteen days from the start of operations', () => {
    const r = Cgi_286.declarationDExistence({ ...on('2026-12-20'), commencementDesOperationsIn: date('2026-12-20') })
    expect(isoDate(r.dateLimite)).toBe('2027-01-04')
    expect(r.declarationDeCessation).toBe(true)
    expect(textInForce(Cgi_286, '2021-12-31')).toBeNull()
  })
})

describe('associé current account and distributions (C. com. L227-12, L225-43, L232-12)', () => {
  it('forbids a debit current account of the natural-person président', () => {
    const loan = (legalPerson: boolean, operation: Ccom_l225_43.Operation) =>
      Ccom_l227_12.operationInterdite({ ...on('2026-12-14'), personneMoraleIn: legalPerson, lienIn: Ccom_l225_43.Lien.LuiMeme(null), operationIn: operation, operationCouranteBancaireIn: false })
    const r = loan(false, Ccom_l225_43.Operation.Decouvert(null))
    expect(r.interdite).toBe(true)
    expect(r.nulliteDuContrat).toBe(true)
    expect(loan(true, Ccom_l225_43.Operation.Decouvert(null)).interdite).toBe(false)
    expect(loan(false, Ccom_l225_43.Operation.AutreOperation(null)).interdite).toBe(false)
  })
  it('keeps an interim dividend within the certified profit', () => {
    const interim = (certified: boolean, alreadyPaid: number, amount: number) =>
      Ccom_l232_12.acompteSurDividendes({ ...on('2026-12-14'), bilanCertifieIn: certified, beneficeIn: money(5_000_000), acomptesDejaDistribuesIn: money(alreadyPaid), acompteIn: money(amount) })
    const ok = interim(true, 1_000_000, 4_000_000)
    expect([cents(ok.plafond), ok.permis, ok.dividendeFictif]).toEqual([4_000_000, true, false])
    expect(interim(true, 1_000_000, 4_000_001).dividendeFictif).toBe(true)
    expect(interim(false, 0, 1).permis).toBe(false)
  })
  it('keeps a dividend within the distributable sums, above 2^31 cents', () => {
    const dividend = (amount: number) => Ccom_l232_12.dividende({ ...on('2026-12-14'), comptesApprouvesIn: true, sommesDistribuablesIn: money(5_000_000_000), dividendeIn: money(amount) })
    expect(dividend(5_000_000_000).permis).toBe(true)
    expect(dividend(5_000_000_001).dividendeFictif).toBe(true)
  })
})

describe('IR-PME statement (CGI ann. III 46 AI bis)', () => {
  const statement = (listing: 'AucuneAdmission' | 'SystemeMultilateralDeNegociation' | 'AutreMarche', prospectus = false) =>
    Cgian3_46_ai_bis.etatIndividuel({
      ...on('2026-12-14'),
      admissionIn: Cgian3_46_ai_bis.Admission[listing](null),
      souscriptionEligibleIn: true,
      societeDuDIn: false,
      prospectusAvecEngagementIn: prospectus,
      souscripteurAInformeIn: false,
    })
  it('is due by an unlisted company for an eligible subscription, with no deadline in the text', () => {
    const r = statement('AucuneAdmission')
    expect(r.etatRequis).toBe(true)
    expect(r.mentionsDeLaSouscription).toBe(true)
    expect(r.conditionsPrecisees).toBe(true)
    expect(r.souscriptionsDeLaSocieteDuD).toBe(false)
    expect(r.delaiFixeParLeTexte).toBe(false)
    expect(textInForce(Cgian3_46_ai_bis, '2026-12-14')?.text?.source).toBe('LEGIARTI000051762587')
  })
  it('is not due on a multilateral facility with a prospectus, nor on a regulated market', () => {
    expect(statement('SystemeMultilateralDeNegociation', true).etatRequis).toBe(false)
    expect(statement('AutreMarche').etatRequis).toBe(false)
    expect(textInForce(Cgian3_46_ai_bis, '2016-07-22')).toBeNull()
  })
})

describe('bank account (C. com. L123-24)', () => {
  it('requires a bank account of a commerçant', () => {
    expect(Ccom_l123_24.compteBancaire({ ...on('2026-12-14'), commercantIn: true }).compteObligatoire).toBe(true)
  })
})
