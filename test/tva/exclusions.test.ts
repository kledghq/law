import { describe, expect, it } from 'vitest'
import * as Cgi_260 from '../../src/modules/Cgi_260.js'
import * as Cgi_260_b from '../../src/modules/Cgi_260_b.js'
import * as Cgi_261 from '../../src/modules/Cgi_261.js'
import * as Cgi_261_c from '../../src/modules/Cgi_261_c.js'
import * as Cgi_261_d from '../../src/modules/Cgi_261_d.js'
import * as Cgi_294 from '../../src/modules/Cgi_294.js'
import * as Cgian2_206 from '../../src/modules/Cgian2_206.js'
import * as Cibs_l211_7 from '../../src/modules/Cibs_l211_7.js'
import * as Cibs_l213_121 from '../../src/modules/Cibs_l213_121.js'
import * as Cibs_l213_123 from '../../src/modules/Cibs_l213_123.js'
import * as Cibs_l213_129 from '../../src/modules/Cibs_l213_129.js'
import * as Cibs_l213_134 from '../../src/modules/Cibs_l213_134.js'
import * as Cibs_l213_137 from '../../src/modules/Cibs_l213_137.js'
import * as Cibs_l213_140 from '../../src/modules/Cibs_l213_140.js'
import * as Cibs_l213_93 from '../../src/modules/Cibs_l213_93.js'
import * as Cibs_l231_27 from '../../src/modules/Cibs_l231_27.js'
import * as Cibs_l231_28 from '../../src/modules/Cibs_l231_28.js'
import { date, decimal, int, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('exclusions from the right of deduction (CGI ann. II art. 206, IV, 2)', () => {
  const asOf = '2026-06-30'
  const D = Cgian2_206.Depense
  const X = Cgian2_206.ExceptionVehicule
  const exclusion = (depenseIn: Cgian2_206.Depense, serviceAfferentIn = false) => {
    const r = Cgian2_206.admissionNulle({ ...on(asOf), depenseIn, serviceAfferentIn })
    return { exclusionCase: int(r.cas), admissionPercent: percentOf(r.coefficientAdmission) }
  }
  it('excludes passenger transport and the lodging of directors (5° and 2°)', () => {
    expect(exclusion(D.TransportDePersonnes(false))).toEqual({ exclusionCase: 5, admissionPercent: 0 })
    expect(exclusion(D.TransportDePersonnes(true)).exclusionCase).toBe(0)
    expect(exclusion(D.LogementGratuitDirigeantsOuPersonnel(false)).exclusionCase).toBe(2)
    expect(exclusion(D.LogementGratuitDirigeantsOuPersonnel(true)).exclusionCase).toBe(0)
  })

  it('excludes passenger cars, their rental and upkeep (6° and 10°), not rented-out cars', () => {
    expect(exclusion(D.VehiculeTransportDePersonnes(X.AucuneException(null))).exclusionCase).toBe(6)
    expect(exclusion(D.VehiculeTransportDePersonnes(X.AucuneException(null)), true).exclusionCase).toBe(10)
    expect(exclusion(D.VehiculeTransportDePersonnes(X.DonneEnLocation(null)))).toEqual({ exclusionCase: 0, admissionPercent: 100 })
    expect(exclusion(D.ElementDeVehicule(X.AucuneException(null))).exclusionCase).toBe(7)
    expect(exclusion(D.AutreDepense(null), true).exclusionCase).toBe(0)
  })

  it('excludes a private use above 90 % only (1°)', () => {
    expect(exclusion(D.UsageEtrangerALEntreprise(decimal(0.9))).exclusionCase).toBe(0)
    expect(exclusion(D.UsageEtrangerALEntreprise(decimal(0.91))).exclusionCase).toBe(1)
  })

  it('has no rule before 2023', () => {
    expect(textInForce(Cgian2_206, '2022-12-31')).toBeNull()
  })
})

describe('exempt operations (CGI art. 261, 261 C, 261 D until 2026; CIBS from 2027) and the options to tax them', () => {
  const C = Cgi_261_c.OperationExonerable
  const cgi261c = (day: string, operationIn: Cgi_261_c.OperationExonerable) => Cgi_261_c.exoneration({ ...on(day), operationIn }).exoneree
  /** The option of CGI art. 260 B for a bank or financial operation. */
  const option260b = (day: string, exonereeIn: boolean, operationBancaireOuFinanciereIn = true) => Cgi_260_b.option({ ...on(day), operationBancaireOuFinanciereIn, exonereeIn }).optionPossible
  const optionL213134 = (day: string, exempt: boolean) => Cibs_l213_134.option({ ...on(day), exonereeParLeParagrapheIn: exempt })
  const moneyTransfer2027 = (day: string, recouvrementDeCreancesIn = false) => Cibs_l213_140.exoneration({ ...on(day), transfertDArgentIn: true, recouvrementDeCreancesIn }).exoneree

  it('exempts bank fees, not debt collection, under the CGI (261 C, 1°, c) then the CIBS (L213-140)', () => {
    expect(cgi261c('2026-06-30', C.DepotsEtPaiements(false))).toBe(true)
    expect(cgi261c('2026-06-30', C.DepotsEtPaiements(true))).toBe(false)
    expect(textInForce(Cibs_l213_140, '2026-12-31')).toBeNull()
    expect(moneyTransfer2027('2027-01-01')).toBe(true)
  })

  it('exempts insurance (261 C, 2°; L213-129, 2°) and credit (L213-137)', () => {
    expect(cgi261c('2026-12-31', C.Assurance(null))).toBe(true)
    expect(Cibs_l213_129.exoneration({ ...on('2027-06-30'), assuranceOuReassuranceIn: false, intermediationEnAssuranceIn: true, serviceAfferentDeLIntermediaireIn: false, releveDeLArticleL213_25In: false }).exoneree).toBe(true)
    expect(Cibs_l213_137.exoneration({ ...on('2027-06-30'), octroiDUnCreditIn: false, gestionDUnCreditIn: true, parLePreteurIn: false }).exoneree).toBe(false)
  })

  it('exempts training by a certified body (261, 4, 4° a; L213-93) and the universal postal service (261, 4, 11°; L213-121)', () => {
    const quatre = (training: boolean, certified: boolean, provider: boolean) =>
      Cgi_261.exonerationsDuQuatre({ ...on('2026-06-30'), formationProfessionnelleContinueIn: training, personneMoraleDeDroitPublicIn: false, titulaireDeLAttestationIn: training && certified, serviceUniverselPostalIn: !training, prestataireDuServiceUniverselIn: !training && provider })
    expect(quatre(true, true, false).formationExoneree).toBe(true)
    expect(quatre(true, false, false).formationExoneree).toBe(false)
    expect(Cibs_l213_93.exoneration({ ...on('2027-01-01'), formationProfessionnelleContinueIn: true, organismePublicIn: false, organismePriveReconnuIn: true }).exoneree).toBe(true)
    expect(quatre(false, false, true).servicePostalExonere).toBe(true)
    expect(Cibs_l213_121.exoneration({ ...on('2027-06-30'), serviceUniverselPostalIn: true, fourniParLePrestataireIn: false }).exoneree).toBe(false)
  })

  it('exempts bare rentals, parking excepted (261 D, 2°; L231-28), with the option for premises', () => {
    const nue = (day: string, stationnementIn = false) => Cgi_261_d.locationNue({ ...on(day), stationnementIn, poursuiteDExploitationIn: false, bailleurParticipeAuxResultatsIn: false }).exoneree
    expect(nue('2026-06-30')).toBe(true)
    expect(nue('2026-06-30', true)).toBe(false)
    const land = Cibs_l231_28.exoneration({ ...on('2027-06-30'), terrainNonAmenageIn: true, activiteEtroitementAssocieeIn: false, usageAgricoleIn: false })
    expect(land).toMatchObject({ exoneree: true, optionPossible: false })
  })

  it('has no rule before the texts held', () => {
    expect(textInForce(Cgi_261_c, '2019-12-31')).toBeNull()
    expect(textInForce(Cibs_l213_129, '2019-12-31')).toBeNull()
  })

  it('lets an exempt bank operation be taxed on option: CGI 260 B until 2026, CIBS L213-134 from 2027', () => {
    for (const day of ['2022-01-01', '2026-12-13', '2026-12-31']) {
      expect(cgi261c(day, C.DepotsEtPaiements(false))).toBe(true)
      expect(optionL213134(day, true).applicable).toBe(false)
      expect(option260b(day, true)).toBe(true)
      expect(textInForce(Cgi_260_b, day)).not.toBeNull()
    }
    // Credit: 261 C, 1°, a, and the same option.
    expect(cgi261c('2026-12-13', C.Credit(null))).toBe(true)
    expect(option260b('2026-12-13', true)).toBe(true)
    expect(moneyTransfer2027('2027-01-01')).toBe(true)
    expect(optionL213134('2027-01-01', true)).toEqual({ applicable: true, optionPossible: true })
    expect(Cibs_l213_137.exoneration({ ...on('2027-01-01'), octroiDUnCreditIn: true, gestionDUnCreditIn: false, parLePreteurIn: false }).exoneree).toBe(true)
    // Not exempt: no option to tax it.
    expect(option260b('2026-12-13', cgi261c('2026-12-13', C.DepotsEtPaiements(true)))).toBe(false)
    // Insurance is not a bank or financial operation.
    expect(cgi261c('2026-12-13', C.Assurance(null))).toBe(true)
    expect(option260b('2026-12-13', true, false)).toBe(false)
  })

  it("names the lessor's option: CGI 260, 2° until 2026, CIBS L231-27 from 2027", () => {
    const option = (day: string, o: { tenantLiable?: boolean; leaseFrom1991?: boolean; leaseMentionsOption?: boolean; housing?: boolean } = {}) =>
      Cgi_260.locationDeLocauxNus({ ...on(day), preneurAssujettiIn: o.tenantLiable ?? true, bailConcluDepuis1991In: o.leaseFrom1991 ?? true, bailMentionneLOptionIn: o.leaseMentionsOption ?? false, habitationOuUsageAgricoleIn: o.housing ?? false }).optionPossible
    expect(option('2026-12-13')).toBe(true)
    expect(option('2026-12-31', { tenantLiable: false })).toBe(false)
    expect(option('2026-12-31', { tenantLiable: false, leaseMentionsOption: true })).toBe(true)
    expect(option('2026-12-31', { tenantLiable: false, leaseMentionsOption: true, leaseFrom1991: false })).toBe(false)
    expect(option('2026-12-31', { housing: true })).toBe(false)
    const premises = Cibs_l231_28.exoneration({ ...on('2027-01-01'), terrainNonAmenageIn: false, activiteEtroitementAssocieeIn: false, usageAgricoleIn: false })
    expect(premises).toMatchObject({ exoneree: true, optionPossible: true })
    expect(Cibs_l231_27.option({ ...on('2027-01-01'), exonereeParLeParagrapheIn: premises.exoneree }).optionPossible).toBe(true)
  })

  it('exempts stamps sold at their official value: CGI 261 C, 3° until 2026, CIBS L213-123 from 2027', () => {
    const stamps = (day: string, official: boolean) => Cibs_l213_123.exoneration({ ...on(day), timbreIn: true, aSaValeurOfficielleIn: official })
    expect(stamps('2026-12-13', true).applicable).toBe(false)
    expect(cgi261c('2026-12-13', C.Timbres(null))).toBe(true)
    // Not at the official value: another operation for 261 C.
    expect(cgi261c('2026-12-31', C.AutreOperation(null))).toBe(false)
    expect(stamps('2027-01-01', true)).toMatchObject({ applicable: true, exoneree: true })
    expect(textInForce(Cibs_l213_123, '2027-01-01')?.version).toBe('Cibsl213123_2027_01_01')
    expect(stamps('2019-12-31', true).applicable).toBe(false)
    expect(textInForce(Cgi_261_c, '2019-12-31')).toBeNull()
  })
})

describe('where French VAT applies (CGI art. 294, 1 until 2026; CIBS art. L211-7 from 2027)', () => {
  type Place = keyof typeof Cgi_294.Collectivite
  const cgi = (day: string, place: Place) => Cgi_294.applicabilite({ ...on(day), collectiviteIn: Cgi_294.Collectivite[place](null) })
  const cibs = (day: string, place: Place) => {
    const r = Cibs_l211_7.territoireDeTaxation({ ...on(day), collectiviteIn: Cibs_l211_7.Collectivite[place](null) })
    return { applicable: r.applicable, vatApplies: r.taxeApplicable, territory: r.territoire.tag }
  }
  it('leaves Guyane, Mayotte and Saint-Barthélemy outside, under the CGI then the CIBS', () => {
    expect(cibs('2026-06-30', 'Guyane').applicable).toBe(false)
    expect(cgi('2026-06-30', 'Guyane')).toEqual({ applicable: true, taxeApplicable: false })
    expect(cgi('2026-06-30', 'SaintBarthelemy').taxeApplicable).toBe(false)
    expect(cgi('2026-06-30', 'Corse').taxeApplicable).toBe(true)
    expect(cibs('2027-01-01', 'Mayotte')).toMatchObject({ applicable: true, vatApplies: false })
    expect(cibs('2027-01-01', 'Monaco')).toEqual({ applicable: true, vatApplies: true, territory: 'TerritoireMetropolitain' })
    expect(cibs('2027-01-01', 'Martinique').territory).toBe('GuadeloupeEtMartinique')
  })
  it('has no rule before 2014', () => {
    expect(cgi('2013-12-31', 'Metropole').applicable).toBe(false)
    expect(cibs('2013-12-31', 'Metropole').applicable).toBe(false)
  })
})
