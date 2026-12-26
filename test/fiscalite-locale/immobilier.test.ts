import { describe, expect, it } from 'vitest'
import * as Cgi_1400 from '../../src/modules/Cgi_1400.js'
import * as Cgi_1406 from '../../src/modules/Cgi_1406.js'
import * as Cgi_1407 from '../../src/modules/Cgi_1407.js'
import * as Cgi_1415 from '../../src/modules/Cgi_1415.js'
import * as Cgi_1418 from '../../src/modules/Cgi_1418.js'
import * as Cgi_1729_c from '../../src/modules/Cgi_1729_c.js'
import * as Cgi_1730 from '../../src/modules/Cgi_1730.js'
import * as Cgi_1770_terdecies from '../../src/modules/Cgi_1770_terdecies.js'
import * as Cgi_231_ter from '../../src/modules/Cgi_231_ter.js'
import * as Cgi_232 from '../../src/modules/Cgi_232.js'
import * as Cgi_990_d from '../../src/modules/Cgi_990_d.js'
import * as Cgi_990_e from '../../src/modules/Cgi_990_e.js'
import * as Cgi_990_f from '../../src/modules/Cgi_990_f.js'
import * as Pcg_1214_44 from '../../src/modules/Pcg_1214_44.js'
import { UNIT, cents, date, decimal, decimalOf, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31

describe('taxes foncieres: who owes them (CGI art. 1400, 1415)', () => {
  const liability = (year: number, situation: Cgi_1400.Situation, heldFrom: string, heldUntil?: string) =>
    Cgi_1415.redevableDeLAnnee({
      dateAppreciationIn: date(`${year}-01-01`), debutDetentionIn: date(heldFrom), detentionTermineeIn: heldUntil !== undefined,
      finDetentionIn: date(heldUntil ?? heldFrom), situationIn: situation,
    })
  const owner = Cgi_1400.Situation.Proprietaire(UNIT)
  // The company is liable when it is taxed for the whole year (1415) and its right makes it the debtor (1400).
  const liable = (r: Cgi_1415.RedevableDeLAnnee) => r.imposePourLAnneeEntiere && r.redevable

  it('has no rule before the version of 1400 held (2017-03-02)', () => {
    expect(textInForce(Cgi_1400, '2017-01-01')).toBeNull()
  })
  it('charges the owner on 1 January for the whole year, on 63512 by 447 (PCG art. 1214-44)', () => {
    const d = date('2026-01-01')
    const f = Cgi_1415.faitsAuPremierJanvier({ dateAppreciationIn: d, debutDetentionIn: date('2020-05-01'), detentionTermineeIn: true, finDetentionIn: date('2026-03-01') })
    expect(isoDate(f.dateDesFaits)).toBe('2026-01-01')
    expect(f.detenuAuPremierJanvier).toBe(true)
    const r = liability(2026, owner, '2020-05-01', '2026-03-01')
    expect(liable(r)).toBe(true)
    expect(r.pourSaPart).toBe(false)
    expect(textInForce(Cgi_1400, '2026-01-01')?.version).toBe('Cgi1400_2017_03_02')
    expect(textInForce(Cgi_1400, '2026-01-01')?.text?.source).toBe('LEGIARTI000034110958')
    expect(textInForce(Cgi_1415, '2026-01-01')?.text?.source).toBe('LEGIARTI000051219169')
    const accounts = Pcg_1214_44.autresImpots({ impotIn: Pcg_1214_44.AutreImpot.TaxesFoncieres(UNIT) })
    expect(int(accounts.compteDeCharge)).toBe(63512)
    expect(int(accounts.compteCredite)).toBe(447)
  })
  it('is the buyer on 1 January, not a buyer of 2 January nor a seller of 1 January', () => {
    expect(liable(liability(2026, owner, '2026-01-01'))).toBe(true)
    expect(liable(liability(2026, owner, '2026-01-02'))).toBe(false)
    expect(liable(liability(2026, owner, '2020-01-01', '2026-01-01'))).toBe(false)
  })
  it('follows the right: usufruct, real-right leases, fiducie, copropriete', () => {
    const at = (s: Cgi_1400.Situation) => liability(2026, s, '2020-01-01')
    const S = Cgi_1400.Situation
    expect(liable(at(S.NuProprietaire(UNIT)))).toBe(false)
    expect(liable(at(S.Usufruitier(UNIT)))).toBe(true)
    expect(liable(at(S.ProprietaireBailleurDroitReel(UNIT)))).toBe(false)
    expect(liable(at(S.PreneurOuTitulaireDroitReel(UNIT)))).toBe(true)
    expect(liable(at(S.ConstituantFiducie(UNIT)))).toBe(false)
    expect(liable(at(S.Fiduciaire(UNIT)))).toBe(true)
    expect(liable(at(S.SocieteCopropriete(UNIT)))).toBe(false)
    const member = at(S.MembreSocieteCopropriete(UNIT))
    expect(liable(member)).toBe(true)
    expect(member.pourSaPart).toBe(true)
  })
})

describe('late payment of a tax assessed by roll (CGI art. 1730)', () => {
  const I = Cgi_1730.Impot
  const late = (impot: Cgi_1730.Impot, year: number, assessedOn: string, unpaidCents = 0, paidOn?: string, alreadySurcharged = false) =>
    Cgi_1730.majoration({
      dateAppreciationIn: date(assessedOn), impotIn: impot, anneeImpositionIn: integer(year), sommeImpayeeIn: money(unpaidCents),
      datePaiementIn: date(paidOn ?? assessedOn), dejaMajoree1729GIn: alreadySurcharged,
    })
  it('has no rule before 2019', () => {
    expect(textInForce(Cgi_1730, '2018-12-31')).toBeNull()
  })
  it('gives 15 October for a roll of 31 August, and 10 % after it', () => {
    const r = late(I.TaxesFoncieres(UNIT), 2026, '2026-08-31', 123_456, '2026-10-16')
    expect(r.concerne).toBe(true)
    expect(isoDate(r.dernierJourSansMajoration)).toBe('2026-10-15')
    expect(percentOf(r.taux)).toBe(10)
    expect(cents(r.majoration)).toBe(12_346)
    expect(textInForce(Cgi_1730, '2026-08-31')?.version).toBe('Cgi1730_2025_02_16')
    expect(cents(late(I.TaxesFoncieres(UNIT), 2026, '2026-08-31', 123_456, '2026-10-15').majoration)).toBe(0)
  })
  it('never surcharges before 15 September for a tax of the year of the roll', () => {
    expect(isoDate(late(I.TaxeHabitation(UNIT), 2026, '2026-06-30').dernierJourSansMajoration)).toBe('2026-09-14')
    expect(isoDate(late(I.TaxesFoncieres(UNIT), 2025, '2026-06-30').dernierJourSansMajoration)).toBe('2026-08-14')
  })
  it('switches version on 2023-01-01 and 2025-02-16', () => {
    expect(textInForce(Cgi_1730, '2022-12-31')?.version).toBe('Cgi1730_2019_01_01')
    expect(textInForce(Cgi_1730, '2023-01-01')?.version).toBe('Cgi1730_2023_01_01')
    expect(textInForce(Cgi_1730, '2025-02-16')?.version).toBe('Cgi1730_2025_02_16')
  })
  it('does not apply to other taxes nor to sums surcharged under 1729 G', () => {
    const other = late(I.AutreImpot(UNIT), 2026, '2026-08-31', 10_000, '2026-12-01')
    expect(other.concerne).toBe(false)
    expect(cents(other.majoration)).toBe(0)
    expect(cents(late(I.TaxesFoncieres(UNIT), 2026, '2026-08-31', 10_000, '2026-12-01', true).majoration)).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(late(I.ImpositionRecouvreeCommeLesPrecedentes(UNIT), 2026, '2026-08-31', 3_000_000_010, '2026-12-01').majoration)).toBe(300_000_001)
  })
})

describe('occupation of dwellings and its fine (CGI art. 1418, 1770 terdecies)', () => {
  // The declaration of a year is read on 30 June, its last day.
  const declaration = (year: number, owns: boolean, declaredBefore: boolean, changed: boolean, delegated = false) =>
    Cgi_1418.declaration({
      dateAppreciationIn: date(`${year}-06-30`), proprietaireDeLocauxDHabitationIn: owns, declarationAnterieureIn: declaredBefore,
      changementDepuisDerniereDeclarationIn: changed, miseAJourDelegueeIn: delegated,
    })
  const fine = (day: string, undeclared: number, inaccurate = 0, higher = false) =>
    Cgi_1770_terdecies.amende({ dateAppreciationIn: date(day), locauxNonDeclaresIn: integer(undeclared), locauxAvecOmissionIn: integer(inaccurate), autreSanctionPlusEleveeIn: higher })
  it('has no rule before 2023', () => {
    expect(textInForce(Cgi_1418, '2022-06-30')).toBeNull()
    expect(textInForce(Cgi_1770_terdecies, '2022-12-31')).toBeNull()
  })
  it('is due by 30 June unless nothing changed since the last declaration', () => {
    const first = declaration(2023, true, false, false)
    expect(first.declarationDue).toBe(true)
    expect(isoDate(first.dateLimite)).toBe('2023-06-30')
    expect(first.declarantGestionnaire).toBe(false)
    expect(cents(fine('2023-06-30', 1).amendeParLocal)).toBe(15_000)
    expect(textInForce(Cgi_1418, '2023-06-30')?.version).toBe('Cgi1418_2023_01_01')
    expect(declaration(2026, true, true, false).declarationDue).toBe(false)
    expect(declaration(2026, true, true, true).declarationDue).toBe(true)
    expect(declaration(2026, false, false, true).declarationDue).toBe(false)
  })
  it('lets the manager declare from 2026-02-21', () => {
    expect(declaration(2025, true, true, true, true).declarantGestionnaire).toBe(false)
    expect(textInForce(Cgi_1418, '2025-06-30')?.version).toBe('Cgi1418_2025_02_16')
    expect(declaration(2026, true, true, true, true).declarantGestionnaire).toBe(true)
    expect(textInForce(Cgi_1418, '2026-06-30')?.version).toBe('Cgi1418_2026_02_21')
    expect(textInForce(Cgi_1418, '2026-06-30')?.text?.source).toBe('LEGIARTI000053546060')
  })
  it('fines 150 euros per local, none when a higher sanction applies, above 2^31 cents', () => {
    expect(cents(fine('2025-02-15', 2, 1).amende)).toBe(45_000)
    expect(textInForce(Cgi_1770_terdecies, '2025-02-15')?.version).toBe('Cgi1770terdecies2023_01_01')
    expect(textInForce(Cgi_1770_terdecies, '2025-02-16')?.version).toBe('Cgi1770terdecies2025_02_16')
    expect(cents(fine('2026-07-01', 2, 0, true).amende)).toBe(0)
    const big = cents(fine('2026-07-01', 20_000_000).amende)
    expect(big).toBe(300_000_000_000)
    expect(big).toBeGreaterThan(TWO_POW_31)
  })
})

describe('new constructions and changes, and the fine (CGI art. 1406, 1729 C)', () => {
  const declaration = (completedOn: string, filedOn?: string) =>
    Cgi_1406.declaration({ dateAppreciationIn: date(completedOn), deposeeIn: filedOn !== undefined, dateDepotIn: date(filedOn ?? completedOn) })
  const fine = (day: string, notFiled: boolean, omissions = 0) =>
    Cgi_1729_c.amende({ dateAppreciationIn: date(day), defautDeProductionIn: notFiled, omissionsIn: integer(omissions) })
  it('has no rule before 2020', () => {
    expect(textInForce(Cgi_1406, '2019-12-31')).toBeNull()
    expect(textInForce(Cgi_1729_c, '2020-12-30')).toBeNull()
  })
  it('is due ninety days after completion', () => {
    const r = declaration('2026-03-15')
    expect(isoDate(r.dateLimite)).toBe('2026-06-13')
    expect(r.horsDelai).toBe(false)
    // The fine of a declaration not filed in time, on its last day.
    expect(cents(fine('2026-06-13', true).amende)).toBe(15_000)
    expect(textInForce(Cgi_1406, '2026-03-15')?.version).toBe('Cgi1406_2020_01_01')
    expect(declaration('2026-03-15', '2026-06-13').horsDelai).toBe(false)
  })
  it('limits the temporary exemption when filed late', () => {
    const r = declaration('2026-03-15', '2026-06-14')
    expect(r.horsDelai).toBe(true)
    expect(isoDate(r.exonerationACompterDu)).toBe('2028-01-01')
    // A first version without the 1729 C fine held (before 2020-12-31).
    expect(isoDate(declaration('2020-01-01').dateLimite)).toBe('2020-03-31')
    expect(textInForce(Cgi_1729_c, '2020-03-31')).toBeNull()
  })
  it('fines 150 euros, 15 euros per omission between 60 euros and 150 euros', () => {
    expect(cents(fine('2020-12-31', true).amende)).toBe(15_000)
    expect(cents(fine('2026-01-01', false, 1).amende)).toBe(6_000)
    expect(cents(fine('2026-01-01', false, 5).amende)).toBe(7_500)
    expect(cents(fine('2026-01-01', false, 200_000_000).amende)).toBe(15_000)
    expect(cents(fine('2026-01-01', false).amende)).toBe(0)
  })
})

describe('tax on offices in Ile-de-France (CGI art. 231 ter)', () => {
  const C = Cgi_231_ter.Categorie
  const D = Cgi_231_ter.Circonscription
  const tax = (year: number, categorie: Cgi_231_ter.Categorie, district: Cgi_231_ter.Circonscription, surface: number, dsuAndFsrif = false, reducedOfficeRate = false) =>
    Cgi_231_ter.taxe({
      dateAppreciationIn: date(`${year}-01-01`), categorieIn: categorie, circonscriptionIn: district, communeDsuEtFsrifIn: dsuAndFsrif,
      tarifReduitBureauxIn: reducedOfficeRate, superficieIn: decimal(surface), autreExonerationIn: false,
    })
  it('has no rule for 2024 (first version held from 2024-06-02)', () => {
    expect(textInForce(Cgi_231_ter, '2024-01-01')).toBeNull()
  })
  it('takes the tariffs the text sets for the year', () => {
    const r2025 = tax(2025, C.Bureaux(UNIT), D.Premiere(UNIT), 1000)
    expect(int(r2025.anneeDesTarifs)).toBe(2025)
    expect(r2025.tarifsFixes).toBe(true)
    expect(cents(r2025.tarif)).toBe(2577)
    expect(cents(r2025.montant)).toBe(2_577_000)
    expect(isoDate(r2025.dateLimiteDeclaration)).toBe('2025-02-28')
    expect(r2025.deductible).toBe(false)
    expect(textInForce(Cgi_231_ter, '2025-01-01')?.version).toBe('Cgi231ter2024_06_02')
    // The tariffs of 2025 are those of the version in force on 31 December 2025.
    expect(textInForce(Cgi_231_ter, '2025-12-31')?.text?.source).toBe('LEGIARTI000051764940')
    const r2026 = tax(2026, C.Bureaux(UNIT), D.Premiere(UNIT), 1000)
    expect(cents(r2026.tarif)).toBe(2611)
    expect(cents(r2026.montant)).toBe(2_611_000)
    expect(textInForce(Cgi_231_ter, '2026-01-01')?.version).toBe('Cgi231ter2026_01_01')
  })
  it('gives no amount for a year whose tariffs the text does not set yet', () => {
    const r = tax(2027, C.Bureaux(UNIT), D.Premiere(UNIT), 1000)
    expect(r.tarifsFixes).toBe(false)
    expect(int(r.anneeDesTarifs)).toBe(2026)
    expect(isoDate(r.dateLimiteDeclaration)).toBe('2027-02-28')
  })
  it('exempts under the surface thresholds', () => {
    const below = tax(2026, C.Bureaux(UNIT), D.Premiere(UNIT), 99.9)
    expect(below.exonere).toBe(true)
    expect(cents(below.montant)).toBe(0)
    expect(decimalOf(below.seuilSuperficie)).toBe(100)
    const at = tax(2026, C.Bureaux(UNIT), D.Premiere(UNIT), 100)
    expect(at.exonere).toBe(false)
    expect(cents(at.montant)).toBe(261_100)
    expect(tax(2026, C.LocauxCommerciaux(UNIT), D.Deuxieme(UNIT), 2499).exonere).toBe(true)
    expect(tax(2026, C.LocauxDeStockage(UNIT), D.Troisieme(UNIT), 4999).exonere).toBe(true)
    expect(tax(2026, C.SurfacesDeStationnement(UNIT), D.Quatrieme(UNIT), 499).exonere).toBe(true)
  })
  it('moves a third-district commune eligible to DSU-CS and FSRIF to the fourth, cuts 10 % in the second', () => {
    const third = tax(2026, C.LocauxCommerciaux(UNIT), D.Troisieme(UNIT), 3000, true)
    expect(third.circonscriptionTarifaire.tag).toBe('Quatrieme')
    expect(cents(third.tarif)).toBe(239)
    expect(cents(third.montant)).toBe(717_000)
    const second = tax(2026, C.Bureaux(UNIT), D.Deuxieme(UNIT), 1000, true)
    expect(second.circonscriptionTarifaire.tag).toBe('Deuxieme')
    expect(cents(second.tarif)).toBe(1980)
    expect(cents(tax(2026, C.Bureaux(UNIT), D.Deuxieme(UNIT), 1000, true, true).tarif)).toBe(985)
  })
  it('handles amounts above 2^31 cents', () => {
    const amount = cents(tax(2026, C.Bureaux(UNIT), D.Premiere(UNIT), 1_000_000).montant)
    expect(amount).toBe(2_611_000_000)
    expect(amount).toBeGreaterThan(TWO_POW_31)
  })
})

describe('tax on vacant dwellings (CGI art. 232)', () => {
  const base = { instituted: true, vacantSince: '2024-06-01', occupied: false, held: true, firstYear: true, rentalValueCents: 400_000, involuntary: false }
  const tax = (year: number, o: Partial<typeof base> = {}) => {
    const i = { ...base, ...o }
    return Cgi_232.taxe({
      dateAppreciationIn: date(`${year}-01-01`), communeOuLaTaxeEstInstitueeIn: i.instituted, debutVacanceIn: date(i.vacantSince),
      occupePlusDe90JoursConsecutifsIn: i.occupied, logementSocialIn: false, disposeDepuisLeDebutDeLaVacanceIn: i.held,
      vacanceInvolontaireIn: i.involuntary, premiereAnneeDImpositionIn: i.firstYear, valeurLocativeIn: money(i.rentalValueCents),
    })
  }
  it('has no rule before 2023 nor from 2027', () => {
    expect(textInForce(Cgi_232, '2022-01-01')).toBeNull()
    expect(textInForce(Cgi_232, '2027-01-01')).toBeNull()
  })
  it('taxes 17 % then 34 % of the rental value', () => {
    const first = tax(2026)
    expect(first.taxeDue).toBe(true)
    expect(percentOf(first.taux)).toBe(17)
    expect(cents(first.montant)).toBe(68_000)
    expect(textInForce(Cgi_232, '2026-01-01')?.version).toBe('Cgi232_2023_01_01')
    const later = tax(2026, { firstYear: false })
    expect(percentOf(later.taux)).toBe(34)
    expect(cents(later.montant)).toBe(136_000)
  })
  it('needs a vacancy of at least one year on 1 January', () => {
    expect(tax(2026, { vacantSince: '2025-01-01' }).taxeDue).toBe(true)
    expect(tax(2026, { vacantSince: '2025-01-02' }).taxeDue).toBe(false)
    expect(tax(2026, { occupied: true }).vacant).toBe(false)
    expect(tax(2026, { involuntary: true }).taxeDue).toBe(false)
    expect(tax(2026, { held: false }).taxeDue).toBe(false)
    expect(tax(2026, { instituted: false }).taxeDue).toBe(false)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cents(tax(2023, { vacantSince: '2020-01-01', firstYear: false, rentalValueCents: 10_000_000_000 }).montant)).toBe(3_400_000_000)
  })
})

describe('taxe d habitation on secondary residences (CGI art. 1407)', () => {
  const scope = (year: number, notMainResidence: boolean, o: { privateUse?: boolean; cfe?: boolean; professional?: boolean } = {}) =>
    Cgi_1407.assujettissement({
      dateAppreciationIn: date(`${year}-01-01`), meubleDHabitationNonPrincipaleIn: notMainResidence, meubleOccupeATitrePrivatifIn: o.privateUse ?? false,
      passibleCfeIn: o.cfe ?? false, usageExclusivementProfessionnelIn: o.professional ?? false, excluOuExonereIn: false,
    }).dansLeChamp
  it('has no rule before 2023', () => {
    expect(textInForce(Cgi_1407, '2022-01-01')).toBeNull()
  })
  it('taxes a furnished flat kept for the director', () => {
    expect(scope(2024, true)).toBe(true)
    expect(textInForce(Cgi_1407, '2024-01-01')?.version).toBe('Cgi1407_2023_01_01')
    expect(scope(2027, true)).toBe(true)
    expect(textInForce(Cgi_1407, '2027-01-01')?.version).toBe('Cgi1407_2026_02_21')
  })
  it('leaves out CFE premises until 2025, then only premises used exclusively for the business', () => {
    expect(scope(2025, true, { cfe: true })).toBe(false)
    expect(textInForce(Cgi_1407, '2025-01-01')?.version).toBe('Cgi1407_2025_01_01')
    expect(scope(2026, true, { cfe: true })).toBe(true)
    expect(textInForce(Cgi_1407, '2026-01-01')?.version).toBe('Cgi1407_2025_02_16')
    expect(scope(2026, true, { professional: true })).toBe(false)
    expect(scope(2024, false, { privateUse: true })).toBe(true)
    expect(scope(2026, false, { privateUse: true })).toBe(false)
  })
})

describe('3 % tax on real estate (CGI art. 990 D to 990 G)', () => {
  const sasu = {
    ownsFrenchRealEstate: true, marketValueCents: 90_000_000, frenchRealEstateAssetsCents: 90_000_000, frenchAssetsCents: 100_000_000,
    dealerStock: false, filesAnnualReturn: false, commitment: false, filesProrata: false, declaredShare: 0,
  }
  const tax = (year: number, o: Partial<typeof sasu> = {}) => {
    const i = { ...sasu, ...o }
    return Cgi_990_d.taxeDeTroisPourCent({
      dateAppreciationIn: date(`${year}-01-01`), valeurVenaleIn: money(i.marketValueCents), possedeAuPremierJanvierIn: i.ownsFrenchRealEstate,
      stockDeMarchandDeBiensIn: i.dealerStock, etatOuOrganisationInternationaleIn: false, actifsImmobiliersEnFranceIn: money(i.frenchRealEstateAssetsCents),
      actifsFrancaisIn: money(i.frenchAssetsCents), coteeIn: false, siegeQualifieIn: true, quotePartDesImmeublesIn: money(i.marketValueCents),
      valeurVenaleDesImmeublesIn: money(i.marketValueCents), retraiteOuInteretGeneralIn: false, placementImmobilierIn: false,
      declareChaqueAnneeIn: i.filesAnnualReturn, engagementPrisEtRespecteIn: i.commitment, declareAuProrataIn: i.filesProrata, partDesDroitsDeclaresIn: decimal(i.declaredShare),
    })
  }
  const M = Cgi_990_e.Motif
  it('has no rule before 2015 (990 F held from 2015-01-01)', () => {
    expect(textInForce(Cgi_990_f, '2014-01-01')).toBeNull()
  })
  it('taxes 3 % of the market value when no exemption applies, by 15 May', () => {
    const r = tax(2026)
    expect(r.motif.tag).toBe(M.AucuneExoneration(UNIT).tag)
    expect(r.redevable).toBe(true)
    expect(percentOf(r.taux)).toBe(3)
    expect(cents(r.montant)).toBe(2_700_000)
    expect(r.declarationDue).toBe(true)
    expect(isoDate(r.dateLimite)).toBe('2026-05-15')
    expect(r.deductible).toBe(false)
    expect(textInForce(Cgi_990_e, '2026-01-01')?.version).toBe('Cgi990e2014_01_04')
    expect(textInForce(Cgi_990_d, '2026-01-01')?.text?.source).toBe('LEGIARTI000018014411')
  })
  it('exempts a company whose own office is its only real estate', () => {
    const r = tax(2026, { frenchRealEstateAssetsCents: 0 })
    expect(r.motif.tag).toBe('ActifsImmobiliersMinoritaires')
    expect(r.exoneree).toBe(true)
    expect(r.redevable).toBe(false)
    expect(cents(r.montant)).toBe(0)
    expect(r.declarationDue).toBe(false)
  })
  it('exempts a share under 100 000 euros or under 5 %', () => {
    expect(tax(2026, { marketValueCents: 9_999_999, frenchRealEstateAssetsCents: 9_999_999, frenchAssetsCents: 9_999_999 }).motif.tag).toBe('QuotePartFaible')
  })
  it('exempts by the annual 2746, and requires that return from 2027', () => {
    const r2026 = tax(2026, { filesAnnualReturn: true })
    expect(r2026.motif.tag).toBe('DeclarationAnnuelle')
    expect(r2026.exoneree).toBe(true)
    expect(r2026.declarationDue).toBe(false)
    const r2027 = tax(2027, { filesAnnualReturn: true })
    expect(r2027.motif.tag).toBe('DeclarationAnnuelle')
    expect(r2027.exoneree).toBe(true)
    expect(r2027.declarationDue).toBe(true)
    expect(isoDate(r2027.dateLimite)).toBe('2027-05-15')
    expect(textInForce(Cgi_990_e, '2027-01-01')?.version).toBe('Cgi990e2026_06_27')
  })
  it('accepts the commitment until 2026 only', () => {
    expect(tax(2026, { commitment: true }).motif.tag).toBe('EngagementDeCommuniquer')
    expect(tax(2027, { commitment: true }).motif.tag).toBe('AucuneExoneration')
  })
  it('taxes the undeclared share under 3, e', () => {
    const r = tax(2026, { filesProrata: true, declaredShare: 0.75 })
    expect(r.motif.tag).toBe('DeclarationAuProrata')
    expect(r.exoneree).toBe(false)
    expect(decimalOf(r.partImposable)).toBe(0.25)
    expect(cents(r.montant)).toBe(675_000)
    expect(r.declarationDue).toBe(true)
  })
  it('does not tax a dealer stock nor a company with no French real estate', () => {
    const stock = tax(2026, { dealerStock: true })
    expect(cents(stock.montant)).toBe(0)
    expect(stock.declarationDue).toBe(false)
    const f = Cgi_990_f.declaration({ dateAppreciationIn: date('2026-01-01'), possedeAuPremierJanvierIn: true, stockDeMarchandDeBiensIn: true, exonereeIn: false, exonereeParDOuEIn: false })
    expect(f.imposable).toBe(false)
    const none = tax(2026, { ownsFrenchRealEstate: false })
    expect(none.redevable).toBe(false)
    expect(cents(none.montant)).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    const v = 123_456_789_010
    const amount = cents(tax(2026, { marketValueCents: v, frenchRealEstateAssetsCents: v, frenchAssetsCents: v }).montant)
    expect(amount).toBe(3_703_703_670)
    expect(amount).toBeGreaterThan(TWO_POW_31)
  })
})
