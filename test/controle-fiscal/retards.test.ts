import { describe, expect, it } from 'vitest'
import * as Arrete_2025_12_22_143451_1 from '../../src/modules/Arrete_2025_12_22_143451_1.js'
import * as Ccom_l225_100 from '../../src/modules/Ccom_l225_100.js'
import * as Ccom_l227_9 from '../../src/modules/Ccom_l227_9.js'
import * as Ccom_l232_10 from '../../src/modules/Ccom_l232_10.js'
import * as Cgi_1727 from '../../src/modules/Cgi_1727.js'
import * as Cgi_1728 from '../../src/modules/Cgi_1728.js'
import * as Cgi_1729 from '../../src/modules/Cgi_1729.js'
import * as Cgi_1731 from '../../src/modules/Cgi_1731.js'
import * as Cgi_1731_b from '../../src/modules/Cgi_1731_b.js'
import * as Cgi_1741 from '../../src/modules/Cgi_1741.js'
import * as Lpf_l62 from '../../src/modules/Lpf_l62.js'
import * as Lpf_l66 from '../../src/modules/Lpf_l66.js'
import * as Lpf_l68 from '../../src/modules/Lpf_l68.js'
import * as Lpf_l169 from '../../src/modules/Lpf_l169.js'
import * as Lpf_l174 from '../../src/modules/Lpf_l174.js'
import * as Lpf_l176 from '../../src/modules/Lpf_l176.js'
import * as Lpf_l180 from '../../src/modules/Lpf_l180.js'
import * as Lpf_l186 from '../../src/modules/Lpf_l186.js'
import * as Lpf_l247 from '../../src/modules/Lpf_l247.js'
import * as Lpf_l251 from '../../src/modules/Lpf_l251.js'
import * as Lpf_l267 from '../../src/modules/Lpf_l267.js'
import * as Lpf_r_196_1 from '../../src/modules/Lpf_r_196_1.js'
import * as Lpf_r_196_2 from '../../src/modules/Lpf_r_196_2.js'
import * as Crpa_l123_1 from '../../src/modules/Relations_entre_le_public_et_l_administration_l123_1.js'
import * as Css_r243_12 from '../../src/modules/Securite_sociale_r243_12.js'
import * as Css_r243_16 from '../../src/modules/Securite_sociale_r243_16.js'
import * as Css_r243_18 from '../../src/modules/Securite_sociale_r243_18.js'
import * as Css_r243_20 from '../../src/modules/Securite_sociale_r243_20.js'
import { cents, date, decimal, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

// CGI 1727: the intérêt de retard, counted up to `stop` (the payment, or the day of the count).
function interest(asOf: string, dueDate: string, base: number, o: { stop?: string; spontaneousReturn?: boolean; deliberate?: boolean; shortfall?: number; taxBase?: number } = {}) {
  return Cgi_1727.interetDeRetard({
    dateAppreciationIn: date(asOf),
    dateExigibiliteIn: date(dueDate),
    dateArretIn: date(o.stop ?? asOf),
    montantIn: money(base),
    indicationExpresseIn: false,
    impotSurLeRevenuOuLesSocietesIn: true,
    manquementDelibereIn: o.deliberate ?? false,
    insuffisanceIn: money(o.shortfall ?? 0),
    baseImpositionIn: money(o.taxBase ?? 0),
    declarationRectificativeSpontaneeIn: o.spontaneousReturn ?? false,
    avantExpirationDuDroitDeRepriseIn: true,
    droitsPayesOuPlanAccepteIn: true,
  })
}

describe('intérêt de retard (CGI 1727, LPF L62)', () => {
  it('counts months from the month after the due date to the month of payment', () => {
    // IS balance due 15 May 2025, paid 3 September 2025: June to September, 4 months.
    const r = interest('2025-09-03', '2025-05-15', 1_000_000)
    expect(r.horsVersions).toBe(false)
    expect(percentOf(r.tauxMensuel)).toBe(0.2)
    expect(int(r.nombreDeMois)).toBe(4)
    expect(isoDate(r.debutDuDecompte)).toBe('2025-06-01')
    expect(cents(r.interet)).toBe(8_000)
    expect(percentOf(r.reduction)).toBe(0)
    expect(textInForce(Cgi_1727, '2025-09-03')?.text?.source).toBe('LEGIARTI000051213330')
  })

  it('counts nothing when paid within the due month', () => {
    expect(cents(interest('2025-05-31', '2025-05-15', 1_000_000).interet)).toBe(0)
  })

  it('halves it for a spontaneous corrective return from 12 August 2018 only', () => {
    const after = interest('2018-08-12', '2018-05-03', 1_000_000, { spontaneousReturn: true })
    expect(percentOf(after.reduction)).toBe(50)
    expect(cents(after.interet)).toBe(3_000)
    const before = interest('2018-08-11', '2018-05-03', 1_000_000, { spontaneousReturn: true })
    expect(percentOf(before.reduction)).toBe(0)
    expect(cents(before.interet)).toBe(6_000)
  })

  it('gives no reduction for a deliberate failure', () => {
    expect(percentOf(interest('2026-03-01', '2025-05-15', 1_000_000, { spontaneousReturn: true, deliberate: true }).reduction)).toBe(0)
  })

  it('takes 30 % off in an audit regularisation (LPF L62)', () => {
    const r = interest('2026-10-01', '2025-05-15', 1_000_000)
    expect(int(r.nombreDeMois)).toBe(17)
    expect(cents(r.interetAvantReduction)).toBe(34_000)
    expect(textInForce(Lpf_l62, '2026-10-01')).not.toBeNull()
    const g = Lpf_l62.regularisation({
      dateAppreciationIn: date('2026-10-01'),
      cadreIn: Lpf_l62.Cadre.PropositionDeRectification(null),
      dateReceptionIn: date('2026-09-15'),
      avantToutePropositionIn: false,
      declarationsSouscritesDansLesDelaisIn: true,
      manquementDelibereIn: false,
      dateDeclarationComplementaireIn: date('2026-10-01'),
      paiementIntegralIn: true,
      planDeReglementAccepteIn: false,
      interetDeRetardIn: r.interetAvantReduction,
    })
    expect(g.applicable).toBe(true)
    // The 30 % reduction: 70 % of the interest remains due.
    expect(cents(g.interetDu)).toBe(23_800)
  })

  it('is exempt when the IS shortfall is a twentieth of the base or less', () => {
    const r = interest('2026-03-01', '2025-05-15', 50_000, { shortfall: 50_000, taxBase: 1_000_000 })
    expect(r.exonere).toBe(true)
    expect(cents(r.interet)).toBe(0)
  })

  it('holds no rule when the count starts before 2018', () => {
    expect(interest('2018-06-01', '2017-11-15', 100).horsVersions).toBe(true)
    expect(textInForce(Cgi_1727, '2017-12-31')).toBeNull()
  })

  it('computes above 2^31 cents', () => {
    expect(cents(interest('2026-12-19', '2025-12-15', 3_000_000_000).interet)).toBe(72_000_000)
  })
})

// CGI 1728: `filedOn` null when the return is still not filed on asOf.
function lateFiling(asOf: string, dueDate: string, duties: number, o: { filedOn?: string; notice?: string; hidden?: boolean } = {}) {
  return Cgi_1728.majoration({
    dateAppreciationIn: date(asOf),
    dateLimiteIn: date(dueDate),
    deposeeIn: o.filedOn !== undefined,
    dateDepotIn: date(o.filedOn ?? asOf),
    miseEnDemeureRecueIn: o.notice !== undefined,
    dateReceptionMiseEnDemeureIn: date(o.notice ?? dueDate),
    activiteOcculteIn: o.hidden ?? false,
    droitsIn: money(duties),
  })
}

describe('late filing (CGI 1728)', () => {
  it('is 10 % when late, 40 % after 30 days of a mise en demeure', () => {
    const late = lateFiling('2026-06-10', '2026-05-19', 100_000, { filedOn: '2026-06-10' })
    expect(late.stade.tag).toBe('DepotTardif')
    expect(cents(late.majoration)).toBe(10_000)
    const within = lateFiling('2026-08-31', '2026-05-19', 100_000, { filedOn: '2026-08-31', notice: '2026-08-01' })
    expect(isoDate(within.dateLimiteMiseEnDemeure)).toBe('2026-08-31')
    expect(within.stade.tag).toBe('DepotTardif')
    const after = lateFiling('2026-09-01', '2026-05-19', 100_000, { notice: '2026-08-01' })
    expect(after.stade.tag).toBe('ApresMiseEnDemeure')
    expect(percentOf(after.taux)).toBe(40)
  })

  it('is 80 % for a hidden activity and nothing on time', () => {
    expect(cents(lateFiling('2026-12-19', '2026-05-19', 100_000, { hidden: true }).majoration)).toBe(80_000)
    expect(lateFiling('2026-05-19', '2026-05-19', 100_000, { filedOn: '2026-05-19' }).stade.tag).toBe('DansLeDelai')
  })

  it('holds no rule before 2018', () => {
    expect(textInForce(Cgi_1728, '2017-12-31')).toBeNull()
  })
})

describe('inaccuracy and late payment (CGI 1729, 1731)', () => {
  const inaccuracy = (conduct: keyof typeof Cgi_1729.Comportement, duties: number, instigator = true) =>
    Cgi_1729.majoration({ dateAppreciationIn: date('2026-12-19'), comportementIn: Cgi_1729.Comportement[conduct](null), initiativeOuPrincipalBeneficiaireIn: instigator, droitsIn: money(duties) })

  it('sets 0, 40 and 80 %', () => {
    expect(cents(inaccuracy('BonneFoi', 100_000).majoration)).toBe(0)
    expect(percentOf(inaccuracy('ManquementDelibere', 100_000).taux)).toBe(40)
    expect(cents(inaccuracy('ManoeuvresFrauduleuses', 3_000_000_000).majoration)).toBe(2_400_000_000)
    expect(percentOf(inaccuracy('AbusDeDroit', 100_000, false).taux)).toBe(40)
  })

  it('adds 5 % to a late VAT payment, not to a late return paid in full', () => {
    const late = (dueDate: string, paidOn: string, unpaid: number, lateReturnWithFullPayment = false) =>
      Cgi_1731.majoration({
        dateAppreciationIn: date('2026-12-19'),
        versementIn: Cgi_1731.Versement.ImpositionAutreQueLArticle1730(null),
        dateLimiteIn: date(dueDate),
        datePaiementIn: date(paidOn),
        montantIn: money(unpaid),
        depotTardifAvecPaiementIntegralIn: lateReturnWithFullPayment,
        inexactsDePlusDuDixiemeIn: false,
      })
    expect(cents(late('2026-11-24', '2026-11-30', 200_000).majoration)).toBe(10_000)
    expect(cents(late('2026-11-24', '2026-11-30', 200_000, true).majoration)).toBe(0)
    // IS paid on its due day.
    expect(percentOf(late('2026-12-15', '2026-12-15', 200_000).taux)).toBe(0)
  })
})

describe('taxation d\'office (LPF L66 to L68)', () => {
  const office = (asOf: string, nature: keyof typeof Lpf_l66.Declaration, inTime: boolean) =>
    Lpf_l66.taxationDOffice({ dateAppreciationIn: date(asOf), natureIn: Lpf_l66.Declaration[nature](null), deposeeDansLeDelaiLegalIn: inTime })
  const notice = (asOf: string, dueDate: string, receivedOn?: string) =>
    Lpf_l68.miseEnDemeure({
      dateAppreciationIn: date(asOf),
      dispenseIn: false,
      miseEnDemeureNotifieeIn: receivedOn !== undefined,
      dateNotificationIn: date(receivedOn ?? dueDate),
      regulariseeIn: false,
      dateRegularisationIn: date(asOf),
    })

  it('needs a mise en demeure for IS and opens after 30 days', () => {
    const t = office('2026-08-01', 'ImpotSurLesSocietes', false)
    expect(t.taxeDOffice).toBe(true)
    expect(t.sousReserveDe.tag).toBe('ArticleL68')
    const before = notice('2026-08-01', '2026-05-19')
    expect(before.miseEnDemeureRequise).toBe(true)
    expect(before.taxationDOfficeOuverte).toBe(false)
    const after = notice('2026-09-01', '2026-05-19', '2026-08-01')
    expect(isoDate(after.dateLimite)).toBe('2026-08-31')
    expect(after.taxationDOfficeOuverte).toBe(true)
  })

  it('needs no notice for VAT', () => {
    const r = office('2026-12-19', 'TaxesSurLeChiffreDAffaires', false)
    expect(r.taxeDOffice).toBe(true)
    expect(r.sousReserveDe.tag).toBe('AucuneRegularisation')
  })

  it('is closed for a return filed in time', () => {
    expect(office('2026-12-19', 'ImpotSurLesSocietes', true).taxeDOffice).toBe(false)
  })
})

describe('reassessment limits (LPF L169 to L186)', () => {
  const l169 = (asOf: string, year: number, hidden = false) => isoDate(Lpf_l169.droitDeReprise({ dateAppreciationIn: date(asOf), anneeImpositionIn: integer(year), activiteOcculteIn: hidden }).dernierJour)
  const l174 = (asOf: string, tax: keyof typeof Lpf_l174.Imposition, year: number, hidden = false) =>
    Lpf_l174.droitDeReprise({ dateAppreciationIn: date(asOf), impositionIn: Lpf_l174.Imposition[tax](null), anneeImpositionIn: integer(year), activiteOcculteOuFlagranceIn: hidden })
  const l176 = (asOf: string, exigible: string, fiscalYearEnd?: string) =>
    isoDate(Lpf_l176.droitDeReprise({
      dateAppreciationIn: date(asOf),
      dateExigibiliteIn: date(exigible),
      exerciceNonCivilIn: fiscalYearEnd !== undefined && !fiscalYearEnd.endsWith('-12-31'),
      clotureDeLExerciceIn: date(fiscalYearEnd ?? exigible),
      activiteOcculteOuFlagranceIn: false,
    }).dernierJour)

  it('gives three years for IS and VAT, ten for a hidden activity', () => {
    expect(l169('2026-12-19', 2025)).toBe('2028-12-31')
    expect(l169('2026-12-19', 2025, true)).toBe('2035-12-31')
    expect(l176('2026-12-19', '2025-03-31')).toBe('2028-12-31')
    expect(l176('2026-12-19', '2025-11-30', '2026-06-30')).toBe('2029-12-31')
    const cfe = l174('2026-12-19', 'CotisationFonciereDesEntreprises', 2025)
    expect(cfe.concerne).toBe(true)
    expect(isoDate(cfe.dernierJour)).toBe('2028-12-31')
  })

  it('follows the versions of L174 of 2027 and 2030: CVAE until 2029, ten years with a hidden activity in each', () => {
    expect(textInForce(Lpf_l174, '2027-01-01')?.version).toBe('Lpfl174_2027_01_01')
    expect(textInForce(Lpf_l174, '2027-01-01')?.text?.source).toBe('LEGIARTI000055235113')
    expect(isoDate(l174('2027-01-01', 'CotisationSurLaValeurAjouteeDesEntreprises', 2026, true).dernierJour)).toBe('2036-12-31')
    expect(l174('2030-01-01', 'CotisationSurLaValeurAjouteeDesEntreprises', 2029).concerne).toBe(false)
    expect(isoDate(l174('2030-01-01', 'CotisationFonciereDesEntreprises', 2029, true).dernierJour)).toBe('2039-12-31')
  })

  it('falls back on L186 for registration duties the deed hid', () => {
    const l180 = Lpf_l180.droitDeReprise({ dateAppreciationIn: date('2026-12-19'), dateEnregistrementIn: date('2024-02-10'), exigibiliteSuffisammentReveleeIn: false })
    expect(l180.delaiOpposable).toBe(false)
    const l186 = Lpf_l186.droitDeReprise({ dateAppreciationIn: date('2026-12-19'), dateFaitGenerateurIn: date('2024-02-10') })
    expect(isoDate(l186.dernierJour)).toBe('2030-12-31')
  })
})

describe('remission, claim, droit à l\'erreur, director, fraud', () => {
  const remission = (element: keyof typeof Lpf_l247.Element, o: { final?: boolean; hardship?: boolean } = {}) =>
    Lpf_l247.remise({
      dateAppreciationIn: date('2026-12-19'),
      elementIn: Lpf_l247.Element[element](null),
      definitivesIn: o.final ?? true,
      geneOuIndigenceIn: o.hardship ?? false,
      manoeuvresDilatoiresIn: false,
      actionPubliqueEnvisageeIn: false,
    })

  it('allows a transaction on surcharges not final, a remission once final', () => {
    const open = remission('AmendeOuMajoration', { final: false })
    expect(open.transactionPossible).toBe(true)
    expect(open.remiseGracieusePossible).toBe(false)
    // LPF L251: a transaction once final closes the litigation.
    expect(Lpf_l251.transaction({ dateAppreciationIn: date('2026-12-19'), definitiveIn: true, refuseeEtPorteeAuTribunalIn: false }).contentieuxFerme).toBe(true)
    expect(remission('InteretDeRetard').remiseGracieusePossible).toBe(true)
    // An indirect tax (VAT, registration duties) is never remitted, hardship or not.
    expect(remission('ImpotSansRemise', { hardship: true }).remiseGracieusePossible).toBe(false)
  })

  it('gives the réclamation deadline', () => {
    const claim = (point: keyof typeof Lpf_r_196_1.Point, eventDate: string) =>
      Lpf_r_196_1.delai({ dateAppreciationIn: date('2026-12-19'), pointDeDepartIn: Lpf_r_196_1.Point[point](null), datePointDeDepartIn: date(eventDate), impotDirectLocalIn: false })
    const payment = claim('Versement', '2025-05-15')
    expect(payment.concerne).toBe(true)
    expect(isoDate(payment.dernierJour)).toBe('2027-12-31')
    expect(claim('RetenueALaSource', '2025-05-15').concerne).toBe(false)
  })

  it('waives the sanction of a first good-faith error regularised', () => {
    const r = Crpa_l123_1.sanction({ dateAppreciationIn: date('2026-12-19'), premiereFoisOuErreurMaterielleIn: true, regulariseeIn: true, mauvaiseFoiOuFraudeIn: false, sanctionExclueDuDroitALErreurIn: false })
    expect(r.sanctionEcartee).toBe(true)
    // CGI 1727 V: a spontaneous corrective return paid with the duties halves the interest.
    expect(percentOf(interest('2026-12-19', '2026-12-19', 0, { spontaneousReturn: true }).reduction)).toBe(50)
    expect(textInForce(Crpa_l123_1, '2018-08-11')).toBeNull()
  })

  it('names the court for a director held liable', () => {
    const liability = (asOf: string, fraud: boolean, impossible: boolean) =>
      Lpf_l267.responsabilite({ dateAppreciationIn: date(asOf), manoeuvresOuInobservationGraveEtRepeteeIn: fraud, recouvrementRenduImpossibleIn: impossible, dejaTenuParUneAutreDispositionIn: false })
    const r = liability('2026-12-19', true, true)
    expect(r.responsabiliteSolidairePossible).toBe(true)
    expect(r.juridiction.tag).toBe('TribunalJudiciaire')
    expect(liability('2019-12-31', false, false).juridiction.tag).toBe('TribunalDeGrandeInstance')
  })

  it('reads the 1741 thresholds', () => {
    const fraud = (duties: number, share: number) =>
      Cgi_1741.peines({ dateAppreciationIn: date('2026-12-19'), dissimulationIn: money(duties), partDeLaSommeImposableIn: decimal(share), circonstanceAggravanteIn: false })
    const r = fraud(15_301, 0.01)
    expect(r.seuilDeDissimulationDepasse).toBe(true)
    expect(cents(r.amendeMaximale)).toBe(50_000_000)
    expect(fraud(15_300, 0.1).seuilDeDissimulationDepasse).toBe(false)
  })
})

describe('social contributions (CSS R243-12, R243-16, R243-18, R243-20)', () => {
  const lateArgs = (asOf: string, dueDate: string, paidOn: string, contributions: number) => ({
    dateAppreciationIn: date(asOf), dateExigibiliteIn: date(dueDate), datePaiementIn: date(paidOn), cotisationsIn: money(contributions),
  })

  it('adds 5 % and 0.2 % a month or fraction', () => {
    expect(textInForce(Css_r243_16, '2026-03-16')?.version).toBe('Securitesocialer24316_2020_01_01')
    const r = Css_r243_16.majorationDeRetard(lateArgs('2026-03-16', '2026-02-15', '2026-03-16', 1_000_000))
    expect(percentOf(r.tauxInitial)).toBe(5)
    expect(percentOf(r.tauxMensuel)).toBe(0.2)
    expect(int(r.nombreDeMois)).toBe(2)
    expect(cents(r.majoration)).toBe(54_000)
  })

  it('reads R243-18 before 2020, with 0.4 % until 11 March 2018', () => {
    expect(textInForce(Css_r243_16, '2018-03-11')?.version).not.toBe('Securitesocialer24316_2020_01_01')
    const r = Css_r243_18.majorationDeRetard(lateArgs('2018-03-11', '2018-01-15', '2018-03-11', 1_000_000))
    expect(percentOf(r.tauxMensuel)).toBe(0.4)
    expect(cents(r.majoration)).toBe(58_000)
  })

  it('remits the complementary surcharge only when paid within 30 days', () => {
    const remission = (asOf: string, item: keyof typeof Css_r243_20.Majoration, paidOn: string) =>
      Css_r243_20.remise({
        dateAppreciationIn: date(asOf),
        majorationIn: Css_r243_20.Majoration[item](null),
        cotisationsRegleesIn: true,
        planDApurementIn: false,
        dateLimiteExigibiliteIn: date(asOf),
        datePaiementIn: date(paidOn),
        forceMajeureIn: false,
      })
    // Due on 2026-12-19: paid 30 days after, then 31 days after.
    expect(remission('2026-12-19', 'MajorationComplementaire', '2027-01-18').remisePossible).toBe(true)
    expect(remission('2026-12-19', 'MajorationComplementaire', '2027-01-19').remisePossible).toBe(false)
    expect(remission('2026-12-19', 'MajorationInitiale', '2026-12-19').remiseTotalePossible).toBe(true)
    expect(remission('2019-12-31', 'MajorationInitiale', '2019-12-31').remiseTotalePossible).toBe(false)
  })

  const dsn = (asOf: string, employees: number, dueDate: string, filedOn: string, ceiling: number) =>
    Css_r243_12.penalite({
      dateAppreciationIn: date(asOf),
      dateEcheanceIn: date(dueDate),
      dateProductionIn: date(filedOn),
      salariesIn: integer(employees),
      plafondMensuelIn: money(ceiling),
      plafonnementDejaUtiliseIn: false,
    })

  it('computes the DSN penalty with the five-day cap', () => {
    const r = dsn('2026-03-07', 120, '2026-03-05', '2026-03-07', 400_500)
    expect(r.plafonnee).toBe(true)
    expect(cents(r.penalite)).toBe(600_750)
    const small = dsn('2026-04-06', 1, '2026-03-05', '2026-04-06', 400_500)
    expect(int(small.nombreDeMois)).toBe(2)
    expect(cents(small.penalite)).toBe(12_015)
    // Before 2020 the penalty was CSS R133-14, III, not R243-12.
    expect(textInForce(Css_r243_12, '2019-12-31')?.version).not.toBe('Securitesocialer24312_2020_01_01')
  })

  it('takes the ceiling of the due date', () => {
    const ceiling = cents(Arrete_2025_12_22_143451_1.plafondSecuriteSociale({ dateAppreciationIn: date('2026-03-05') }).valeurMensuelle)
    expect(ceiling).toBeGreaterThan(0)
    expect(cents(dsn('2026-03-07', 3, '2026-03-05', '2026-03-07', ceiling).penalite)).toBe(Math.round(ceiling * 0.045))
  })
})

describe('approval of the accounts (C. com. L227-9, L225-100)', () => {
  it('gives six months for a SASU, without court extension', () => {
    const r = Ccom_l227_9.approbationSelonLaForme({ dateAppreciationIn: date('2025-12-31'), formeIn: Ccom_l232_10.FormeSociale.SocieteParActionsSimplifieeUnipersonnelle(null), associeUniqueIn: true })
    expect(r.delaiLegal).toBe(true)
    expect(isoDate(r.dateLimite)).toBe('2026-06-30')
    expect(r.prolongeableParJustice).toBe(false)
  })

  it('gives six months for an SA, extendable by the court', () => {
    expect(isoDate(Ccom_l225_100.delaiApprobation({ dateAppreciationIn: date('2025-12-31') }).dateLimite)).toBe('2026-06-30')
    const r = Ccom_l227_9.approbationSelonLaForme({ dateAppreciationIn: date('2025-12-31'), formeIn: Ccom_l232_10.FormeSociale.SocieteAnonyme(null), associeUniqueIn: false })
    expect(r.prolongeableParJustice).toBe(true)
  })
})

describe('CFE late payment (CGI 1731 B) and local réclamation deadline (LPF R*196-2)', () => {
  const cfe = (on: string, cas: keyof typeof Cgi_1731_b.CasCfe, start: string, unpaid: number, o: { alreadySurcharged?: boolean; short?: boolean; laterLaw?: boolean } = {}) =>
    Cgi_1731_b.majorationCfe({
      dateAppreciationIn: date(on),
      casIn: Cgi_1731_b.CasCfe[cas](null),
      dateDeDepartIn: date(start),
      impotDeLAnneeEnCoursIn: true,
      montantIn: money(unpaid),
      dejaMajoreesAu2In: o.alreadySurcharged ?? false,
      inexactsDePlusDuDixiemeIn: o.short ?? false,
      differenceDueAUneLoiPosterieureIn: o.laterLaw ?? false,
    })

  it('surcharges the roll sums unpaid after 45 days', () => {
    const late = cfe('2026-12-16', 'SommesDuRole', '2026-10-31', 2_500_000_000)
    expect(isoDate(late.dernierJourSansMajoration)).toBe('2026-12-15')
    expect(percentOf(late.taux)).toBe(5)
    expect(cents(late.majoration)).toBe(125_000_000)
    expect(textInForce(Cgi_1731_b, '2026-12-16')?.text?.source).toBe('LEGIARTI000023376534')
    expect(cents(cfe('2026-12-15', 'SommesDuRole', '2026-10-31', 2_500_000_000).majoration)).toBe(0)
    expect(cents(cfe('2026-12-16', 'SommesDuRole', '2026-10-31', 2_500_000_000, { alreadySurcharged: true }).majoration)).toBe(0)
  })

  it('surcharges an instalment unpaid on the 15th of the next month and a waived one short by a tenth', () => {
    const inst = cfe('2026-06-16', 'AcompteNonVerse', '2026-05-31', 100_000)
    expect(isoDate(inst.dernierJourSansMajoration)).toBe('2026-06-15')
    expect(cents(inst.majoration)).toBe(5_000)
    expect(cents(cfe('2026-12-16', 'AcompteDispense', '2026-12-16', 200_000, { short: true }).majoration)).toBe(10_000)
    expect(cents(cfe('2026-12-16', 'AcompteDispense', '2026-12-16', 200_000, { short: true, laterLaw: true }).majoration)).toBe(0)
  })

  it('holds no CFE rule before 2011', () => {
    expect(textInForce(Cgi_1731_b, '2010-12-16')).toBeNull()
  })

  it('gives 31 December of the year after for a local direct tax', () => {
    const local = (asOf: string, point: keyof typeof Lpf_r_196_2.Point, eventDate: string) =>
      Lpf_r_196_2.delai({ dateAppreciationIn: date(asOf), pointDeDepartIn: Lpf_r_196_2.Point[point](null), datePointDeDepartIn: date(eventDate) })
    const r = local('2026-12-19', 'MiseEnRecouvrement', '2025-10-31')
    expect(r.concerne).toBe(true)
    expect(isoDate(r.dernierJour)).toBe('2026-12-31')
    expect(textInForce(Lpf_r_196_2, '2026-12-19')?.version).toBe('Lpfr1962_2026_07_30')
    const notice = local('2026-07-29', 'NouvelAvis', '2026-01-15')
    expect(notice.concerne).toBe(true)
    expect(isoDate(notice.dernierJour)).toBe('2027-12-31')
    expect(local('2026-07-30', 'NouvelAvis', '2026-01-15').concerne).toBe(false)
    expect(textInForce(Lpf_r_196_2, '2013-07-20')).toBeNull()
  })
})
