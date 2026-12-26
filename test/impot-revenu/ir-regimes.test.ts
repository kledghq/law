import { describe, expect, it } from 'vitest'
import * as Cgi_50_0 from '../../src/modules/Cgi_50_0.js'
import * as Cgi_62 from '../../src/modules/Cgi_62.js'
import * as Cgi_151_septies from '../../src/modules/Cgi_151_septies.js'
import * as Cgi_154_bis from '../../src/modules/Cgi_154_bis.js'
import * as Cgi_154_quinquies from '../../src/modules/Cgi_154_quinquies.js'
import * as Cgi_223_sexies from '../../src/modules/Cgi_223_sexies.js'
import * as Cgi_224 from '../../src/modules/Cgi_224.js'
import * as Cgi_240 from '../../src/modules/Cgi_240.js'
import * as Cgi_243_bis from '../../src/modules/Cgi_243_bis.js'
import * as Cgi_302_septies_a_bis from '../../src/modules/Cgi_302_septies_a_bis.js'
import * as Cgi_1692 from '../../src/modules/Cgi_1692.js'
import * as Cgi_1736 from '../../src/modules/Cgi_1736.js'
import * as Cgi_1738 from '../../src/modules/Cgi_1738.js'
import * as Cgian4_6_b from '../../src/modules/Cgian4_6_b.js'
import * as Cibs_l171_2 from '../../src/modules/Cibs_l171_2.js'
import { cents, date, decimal, decimalOf, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const m = (n: number) => money(eur(n))
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const source = (module: Parameters<typeof textInForce>[0], day: string) => textInForce(module, day)?.text?.source

/** Turnover of CGI art. 50-0, 1, in euros: 1° sales, 1° bis tourist lettings, 2° other. */
const turnover = (sales: number, other: number, lettings = 0) => ({ ventes: m(sales), meublesDeTourisme: m(lettings), autres: m(other) })
const none = turnover(0, 0)

describe('Cgi_50_0.plafondsMicro (CGI art. 50-0, 1)', () => {
  it('has no rule before 2018', () => {
    expect(textInForce(Cgi_50_0, '2017-12-31')).toBeNull()
  })

  it('gives the ceilings of each triennial period at 31 December', () => {
    const pairs = [
      ['2019-12-31', 170_000, 70_000, 'LEGIARTI000036426875'],
      ['2020-12-31', 176_200, 72_600, 'LEGIARTI000042159220'],
      ['2022-12-31', 176_200, 72_600, 'LEGIARTI000044978433'],
      ['2023-12-31', 188_700, 77_700, 'LEGIARTI000048844097'],
      ['2025-12-31', 188_700, 77_700, 'LEGIARTI000051219252'],
      ['2026-12-31', 203_100, 83_600, 'LEGIARTI000054373853'],
    ] as const
    for (const [day, sales, other, id] of pairs) {
      const r = Cgi_50_0.plafondsMicro(on(day))
      expect(cents(r.plafondVentes)).toBe(eur(sales))
      expect(cents(r.plafondAutres)).toBe(eur(other))
      expect(percentOf(r.tauxAbattementVentes)).toBe(71)
      expect(percentOf(r.tauxAbattementAutres)).toBe(50)
      expect(cents(r.abattementMinimal)).toBe(eur(305))
      expect(source(Cgi_50_0, day)).toBe(id)
    }
  })

  it('has the 15 000 € ceiling of tourist lettings from 2023-12-31 only', () => {
    expect(Cgi_50_0.plafondsMicro(on('2023-12-30')).categorieMeublesDeTourisme).toBe(false)
    const r = Cgi_50_0.plafondsMicro(on('2023-12-31'))
    expect(r.categorieMeublesDeTourisme).toBe(true)
    expect(cents(r.plafondMeublesDeTourisme)).toBe(eur(15_000))
    expect(percentOf(r.tauxAbattementMeublesDeTourisme)).toBe(30)
  })

  it('carries the new ceilings from the day of the codification decree', () => {
    expect(cents(Cgi_50_0.plafondsMicro(on('2026-06-30')).plafondVentes)).toBe(eur(188_700))
    expect(cents(Cgi_50_0.plafondsMicro(on('2026-07-01')).plafondVentes)).toBe(eur(203_100))
  })
})

describe('Cgi_50_0.regimeMicro (CGI art. 50-0, 1)', () => {
  const regime = (day: string, anneePrecedenteIn: ReturnType<typeof turnover>, penultiemeAnneeIn: ReturnType<typeof turnover>) => Cgi_50_0.regimeMicro({ ...on(day), anneePrecedenteIn, penultiemeAnneeIn })

  it('applies at the ceiling and not one cent above two years running', () => {
    const r = regime('2026-12-31', turnover(0, 83_600), turnover(0, 90_000))
    expect(r.limitesRespecteesAnneePrecedente).toBe(true)
    expect(r.limitesRespecteesPenultiemeAnnee).toBe(false)
    expect(r.regimeApplicable).toBe(true)
    const above = { ventes: 0n, meublesDeTourisme: 0n, autres: money(eur(83_600) + 1) }
    expect(regime('2026-12-31', above, above).regimeApplicable).toBe(false)
  })

  it('keeps the regime when only the previous year is above', () => {
    expect(regime('2025-12-31', turnover(200_000, 0), turnover(150_000, 0)).regimeApplicable).toBe(true)
  })

  it('checks the whole turnover and the services of a mixed business', () => {
    const yearBefore = turnover(500_000, 0)
    expect(regime('2025-12-31', turnover(120_000, 60_000), yearBefore).regimeApplicable).toBe(true)
    expect(regime('2025-12-31', turnover(20_000, 80_000), yearBefore).regimeApplicable).toBe(false)
    expect(regime('2025-12-31', turnover(150_000, 60_000), yearBefore).regimeApplicable).toBe(false)
  })

  it('counts tourist lettings in the 2° before the 1° bis existed', () => {
    const lettings = turnover(0, 0, 20_000)
    expect(regime('2022-12-31', lettings, lettings).regimeApplicable).toBe(true)
    expect(regime('2025-12-31', lettings, lettings).regimeApplicable).toBe(false)
  })

  it('handles amounts above 2^31 cents', () => {
    const big = { ventes: money(2 ** 33), meublesDeTourisme: 0n, autres: 0n }
    expect(regime('2026-12-31', big, none).regimeApplicable).toBe(true)
    expect(regime('2026-12-31', big, big).regimeApplicable).toBe(false)
  })
})

describe('Cgi_50_0.beneficeMicro (CGI art. 50-0, 1)', () => {
  const profit = (day: string, chiffreAffairesIn: ReturnType<typeof turnover>) => Cgi_50_0.beneficeMicro({ ...on(day), chiffreAffairesIn })

  it('deducts 71 % and 50 %', () => {
    const r = profit('2025-12-31', turnover(100_000, 40_000))
    expect(cents(r.abattementVentes)).toBe(eur(71_000))
    expect(cents(r.abattementAutres)).toBe(eur(20_000))
    expect(cents(r.resultatImposable)).toBe(eur(49_000))
  })

  it('applies the 305 € minimum, capped at the turnover', () => {
    const r = profit('2025-12-31', turnover(0, 400))
    expect(cents(r.abattementAutres)).toBe(eur(305))
    expect(cents(r.resultatImposable)).toBe(eur(95))
    expect(cents(profit('2025-12-31', turnover(200, 0)).resultatImposable)).toBe(0)
  })

  it('deducts 30 % on tourist lettings of the 1° bis, 50 % before it existed', () => {
    const t = turnover(0, 0, 10_000)
    expect(cents(profit('2025-12-31', t).resultatImposable)).toBe(eur(7_000))
    expect(cents(profit('2022-12-31', t).resultatImposable)).toBe(eur(5_000))
  })
})

describe('Cgi_50_0.exclusionMicro (CGI art. 50-0, 2, c and d)', () => {
  const excluded = (societeDePersonnesIn: boolean, sarlAssocieUniqueDirigeantIn: boolean, passibleImpotSurLesSocietesIn: boolean) =>
    Cgi_50_0.exclusionMicro({ ...on('2026-12-31'), societeDePersonnesIn, sarlAssocieUniqueDirigeantIn, passibleImpotSurLesSocietesIn }).exclue
  it('excludes partnerships and companies under IS, not the EURL run by its owner', () => {
    expect(excluded(false, false, false)).toBe(false)
    expect(excluded(true, false, false)).toBe(true)
    expect(excluded(true, true, false)).toBe(false)
    expect(excluded(true, true, true)).toBe(true)
  })
})

describe('Cgi_62.remunerationArticle62 (CGI art. 62)', () => {
  type Kind = 'GerantMajoritaireSarl' | 'GerantCommanditeParActions' | 'AssocieSocieteDePersonnes' | 'AutreBeneficiaire'
  const pay = (kind: Kind, opts: { sarlTaxedAsPartnership?: boolean; partnershipUnderCorporateTax?: boolean; deductible?: boolean } = {}) =>
    Cgi_62.remunerationArticle62({
      ...on('2026-12-31'),
      beneficiaireIn: Cgi_62.Beneficiaire[kind](null),
      sarlAuRegimeDesSocietesDePersonnesIn: opts.sarlTaxedAsPartnership ?? false,
      societeDePersonnesALImpotSurLesSocietesIn: opts.partnershipUnderCorporateTax ?? false,
      admiseEnDeductionIn: opts.deductible ?? true,
      remunerationIn: m(60_000),
      cotisationsDeductiblesIn: m(18_500.5),
    })

  it('taxes the pay of a majority gérant of SARL as a salary, after contributions', () => {
    const r = pay('GerantMajoritaireSarl')
    expect(r.releveDeLArticle).toBe(true)
    expect(cents(r.montantAvantReglesDesSalaires)).toBe(eur(41_499.5))
    expect(source(Cgi_62, '2026-12-31')).toBe('LEGIARTI000019288260')
  })

  it('leaves out the SARL taxed as a partnership, the président of SAS and non-deductible pay', () => {
    expect(pay('GerantMajoritaireSarl', { sarlTaxedAsPartnership: true }).releveDeLArticle).toBe(false)
    expect(pay('AutreBeneficiaire').releveDeLArticle).toBe(false)
    expect(pay('GerantCommanditeParActions', { deductible: false }).releveDeLArticle).toBe(false)
  })

  it('covers the partner of a partnership only under IS', () => {
    expect(pay('AssocieSocieteDePersonnes').releveDeLArticle).toBe(false)
    expect(pay('AssocieSocieteDePersonnes', { partnershipUnderCorporateTax: true }).releveDeLArticle).toBe(true)
  })
})

describe('Cgi_151_septies.exonerationPlusValue (CGI art. 151 septies, II)', () => {
  type Activity = 'VenteOuLogement' | 'AutreActivite' | 'Agricole' | 'AgricoleTransmiseAJeuneAgriculteur'
  const gain = (o: { day?: string; activity?: Activity; receipts: number; netGainCents?: number; heldFiveYears?: boolean; expropriation?: boolean }) =>
    Cgi_151_septies.exonerationPlusValue({
      ...on(o.day ?? '2026-06-30'),
      activiteIn: Cgi_151_septies.Activite[o.activity ?? 'AutreActivite'](null),
      recettesAnnuellesIn: m(o.receipts),
      plusValueNetteIn: money(o.netGainCents ?? eur(10_000)),
      activiteExerceeCinqAnsIn: o.heldFiveYears ?? true,
      expropriationOuIndemniteDAssuranceIn: o.expropriation ?? false,
    })

  it('exempts in full up to 90 000 €, in part up to 126 000 €', () => {
    const full = gain({ receipts: 90_000 })
    expect(decimalOf(full.tauxExoneration)).toBe(1)
    expect(cents(full.montantExonere)).toBe(eur(10_000))
    expect(cents(full.montantImposable)).toBe(0)
    const half = gain({ receipts: 108_000 })
    expect(decimalOf(half.tauxExoneration)).toBe(0.5)
    expect(cents(half.montantExonere)).toBe(eur(5_000))
    expect(cents(half.montantImposable)).toBe(eur(5_000))
    const nil = gain({ receipts: 126_000 })
    expect(decimalOf(nil.tauxExoneration)).toBe(0)
    expect(cents(nil.montantExonere)).toBe(0)
  })

  it('requires five years of activity, except after an expropriation', () => {
    expect(cents(gain({ receipts: 50_000, heldFiveYears: false }).montantExonere)).toBe(0)
    expect(cents(gain({ receipts: 50_000, heldFiveYears: false, expropriation: true }).montantExonere)).toBe(eur(10_000))
  })

  it('gives farming its own thresholds from 2023-12-31 and the young-farmer ones from 2025-02-16', () => {
    const before = gain({ day: '2023-12-30', activity: 'Agricole', receipts: 300_000 })
    expect(cents(before.seuilExonerationTotale)).toBe(eur(250_000))
    expect(decimalOf(before.tauxExoneration)).toBe(0.5)
    expect(source(Cgi_151_septies, '2023-12-30')).toBe('LEGIARTI000036591469')
    const after = gain({ day: '2023-12-31', activity: 'Agricole', receipts: 300_000 })
    expect(cents(after.seuilExonerationTotale)).toBe(eur(350_000))
    expect(decimalOf(after.tauxExoneration)).toBe(1)
    expect(decimalOf(gain({ day: '2025-02-15', activity: 'AgricoleTransmiseAJeuneAgriculteur', receipts: 450_000 }).tauxExoneration)).toBe(0)
    const young = gain({ day: '2025-02-16', activity: 'AgricoleTransmiseAJeuneAgriculteur', receipts: 450_000 })
    expect(decimalOf(young.tauxExoneration)).toBe(1)
    expect(cents(young.seuilExonerationNulle)).toBe(eur(550_000))
  })

  it('handles a gain above 2^31 cents and a loss', () => {
    const big = gain({ activity: 'VenteOuLogement', receipts: 275_000, netGainCents: eur(40_000_000) })
    expect(decimalOf(big.tauxExoneration)).toBe(0.75)
    expect(cents(big.montantExonere)).toBe(eur(30_000_000))
    expect(cents(big.montantImposable)).toBe(eur(10_000_000))
    const loss = gain({ receipts: 50_000, netGainCents: -eur(5_000) })
    expect(cents(loss.montantExonere)).toBe(0)
    expect(cents(loss.montantImposable)).toBe(-eur(5_000))
  })
})

describe('Cgi_154_bis.plafondsCotisations (CGI art. 154 bis, II)', () => {
  const pass = eur(48_060)
  const caps = (day: string, profitCents: number, ceilingCents = pass, exemptCents = 0) => {
    const r = Cgi_154_bis.plafondsCotisations({ ...on(day), beneficeImposableIn: money(profitCents), plafondSecuriteSocialeIn: money(ceilingCents), versementsEntrepriseExoneresIn: money(exemptCents) })
    return { retirement: cents(r.plafondRetraite), provident: cents(r.plafondPrevoyance), jobLoss: cents(r.plafondPerteDEmploi) }
  }

  it('computes the three caps', () => {
    expect(caps('2026-12-31', eur(100_000))).toEqual({ retirement: eur(17_791), provident: eur(7_114.2), jobLoss: eur(1_875) })
    expect(source(Cgi_154_bis, '2026-12-31')).toBe('LEGIARTI000047288764')
  })

  it('falls back on the shares of the ceiling for a small profit or a loss', () => {
    expect(caps('2026-12-31', eur(20_000))).toEqual({ retirement: eur(4_806), provident: eur(4_114.2), jobLoss: eur(1_201.5) })
    expect(caps('2019-01-01', -eur(15_000), eur(40_524))).toEqual({ retirement: eur(4_052.4), provident: eur(2_836.68), jobLoss: eur(1_013.1) })
  })

  it('caps a profit above 2^31 cents at eight ceilings', () => {
    expect(caps('2026-12-31', 2 ** 33)).toEqual({ retirement: eur(88_911), provident: eur(11_534.4), jobLoss: eur(7_209) })
  })

  it('reduces the retirement cap by the exempt company payments', () => {
    expect(caps('2026-12-31', eur(100_000), pass, eur(7_791)).retirement).toBe(eur(10_000))
    expect(caps('2026-12-31', eur(100_000), pass, eur(20_000)).retirement).toBe(0)
  })

  it('has no rule before 2018-12-31', () => {
    expect(textInForce(Cgi_154_bis, '2018-12-30')).toBeNull()
  })
})

describe('Cgi_154_quinquies.csgDeductibleParRevenu (CGI art. 154 quinquies)', () => {
  type Income = 'Activite' | 'PatrimoineAuBareme' | 'RemplacementAuTauxDe3_8' | 'RemplacementAuTauxDe6_2' | 'RemplacementAuTauxDe6_6' | 'RemplacementAuTauxDe8_3'
  const csg = (day: string, income: Income, baseCents: number) => Cgi_154_quinquies.csgDeductibleParRevenu({ ...on(day), revenuIn: Cgi_154_quinquies.RevenuSoumisACsg[income](null), assietteIn: money(baseCents) })

  it('deducts 6,8 points on dividends taxed on the scale (II) and on activity income', () => {
    const r = csg('2026-12-31', 'PatrimoineAuBareme', eur(10_000))
    expect(percentOf(r.pointsDeductibles)).toBe(6.8)
    expect(cents(r.montantDeductible)).toBe(eur(680))
    expect(textInForce(Cgi_154_quinquies, '2026-12-31')).toMatchObject({ version: 'Cgi154quinquies2026_06_27', text: { source: 'LEGIARTI000054336634' } })
    expect(cents(csg('2026-06-26', 'Activite', 2 ** 33).montantDeductible)).toBe(584_115_552)
  })

  it('deducts 3,8, 4,2 and 5,9 points on replacement income', () => {
    expect(cents(csg('2025-12-31', 'RemplacementAuTauxDe3_8', eur(12_345.67)).montantDeductible)).toBe(eur(469.14))
    expect(percentOf(csg('2025-12-31', 'RemplacementAuTauxDe6_2', eur(10_000)).pointsDeductibles)).toBe(3.8)
    expect(percentOf(csg('2025-12-31', 'RemplacementAuTauxDe6_6', eur(10_000)).pointsDeductibles)).toBe(4.2)
    expect(percentOf(csg('2019-01-01', 'RemplacementAuTauxDe8_3', eur(10_000)).pointsDeductibles)).toBe(5.9)
  })
})

describe('Cgi_223_sexies.contributionHautsRevenus (CGI art. 223 sexies)', () => {
  const cehr = (o: { day?: string; income: number; joint?: boolean; previous?: number; before?: number; liable?: boolean; previousCents?: number }) =>
    Cgi_223_sexies.contributionHautsRevenus({
      ...on(o.day ?? '2026-12-31'),
      revenuFiscalDeReferenceIn: m(o.income),
      impositionCommuneIn: o.joint ?? false,
      revenuAnneePrecedenteIn: o.previousCents !== undefined ? money(o.previousCents) : m(o.previous ?? 0),
      revenuPenultiemeAnneeIn: m(o.before ?? 0),
      passibleDeuxAnneesPrecedentesIn: o.liable ?? false,
    })

  it('applies 3 % then 4 %, with doubled thresholds for joint taxation', () => {
    expect(cents(cehr({ income: 250_000 }).contribution)).toBe(0)
    expect(cents(cehr({ income: 400_000 }).contribution)).toBe(eur(4_500))
    expect(cents(cehr({ income: 600_000 }).contribution)).toBe(eur(11_500))
    expect(cents(cehr({ income: 600_000, joint: true }).contribution)).toBe(eur(3_000))
    expect(cents(cehr({ day: '2019-01-01', income: 30_000_000, joint: true }).contribution)).toBe(eur(1_175_000))
  })

  it('smooths an exceptional income', () => {
    const base = { income: 700_000, previous: 250_000, before: 150_000, liable: true }
    const r = cehr(base)
    expect(r.lissageApplicable).toBe(true)
    expect(cents(r.contributionSansLissage)).toBe(eur(15_500))
    expect(cents(r.contribution)).toBe(eur(12_000))
    const above = cehr({ ...base, previousCents: eur(250_000) + 1 })
    expect(above.lissageApplicable).toBe(false)
    expect(cents(above.contribution)).toBe(eur(15_500))
    expect(cehr({ ...base, liable: false }).lissageApplicable).toBe(false)
    const low = cehr({ ...base, income: 299_999 })
    expect(low.lissageApplicable).toBe(false)
    expect(cents(low.contribution)).toBe(eur(1_499.97))
  })
})

describe('Cgi_240.declarationHonoraires (CGI art. 240, 1)', () => {
  it('is due on 31 January of the next year, or with the results return', () => {
    const r = Cgi_240.declarationHonoraires({ ...on('2026-12-31'), millesimeIn: integer(2026), dateLimiteDeclarationDeResultatsIn: date('2027-05-04') })
    expect(isoDate(r.dateLimiteDeDroitCommun)).toBe('2027-01-31')
    expect(isoDate(r.dateLimiteParDerogation)).toBe('2027-05-04')
    expect(source(Cgi_240, '2026-12-31')).toBe('LEGIARTI000030751913')
  })

  it('has no rule before 2016-02-01', () => {
    expect(textInForce(Cgi_240, '2016-01-31')).toBeNull()
  })
})

describe('Cgi_1736.amendeSommesNonDeclarees (CGI art. 1736, I, 1)', () => {
  const fine = (o: { day?: string; undeclaredCents?: number; firstBreach?: boolean; madeGood?: boolean; regularisation?: boolean } = {}) =>
    Cgi_1736.amendeSommesNonDeclarees({
      ...on(o.day ?? '2026-12-31'),
      sommesNonDeclareesIn: money(o.undeclaredCents ?? eur(12_345.67)),
      premiereInfractionIn: o.firstBreach ?? true,
      omissionRepareeDansLAnneeIn: o.madeGood ?? false,
      regularisationAdmiseIn: o.regularisation ?? false,
    })

  it('is 50 % of the undeclared sums', () => {
    const r = fine()
    expect(percentOf(r.taux)).toBe(50)
    expect(r.amendeEcartee).toBe(false)
    expect(cents(r.amende)).toBe(eur(6_172.84))
    expect(source(Cgi_1736, '2026-12-31')).toBe('LEGIARTI000054373979')
  })

  it('is waived for a first breach made good within the year, or a regularisation', () => {
    const r = fine({ madeGood: true })
    expect(r.amendeEcartee).toBe(true)
    expect(cents(r.amende)).toBe(0)
    expect(fine({ firstBreach: false, madeGood: true }).amendeEcartee).toBe(false)
    expect(cents(fine({ firstBreach: false, regularisation: true }).amende)).toBe(0)
  })

  it('names each version and handles sums above 2^31 cents', () => {
    expect(source(Cgi_1736, '2019-01-01')).toBe('LEGIARTI000037526138')
    expect(source(Cgi_1736, '2026-06-30')).toBe('LEGIARTI000054335329')
    expect(cents(fine({ day: '2030-01-01', undeclaredCents: 2 ** 33 }).amende)).toBe(2 ** 32)
    expect(source(Cgi_1736, '2030-01-01')).toBe('LEGIARTI000047006062')
    expect(textInForce(Cgi_1736, '2018-12-31')).toBeNull()
  })
})

describe('Cgi_1738: paper filing of the DAS2 (2) and electronic filing (1)', () => {
  const paper = (beneficiaries: number) => Cgi_1738.amendeDeclarationDeTiers({ ...on('2026-12-31'), beneficiairesIn: integer(beneficiaries) })
  const surcharge = (duties: number, documents: number) => cents(Cgi_1738.majorationTeleprocedure({ ...on('2026-12-31'), droitsIn: m(duties), documentsIn: integer(documents) }).montant)

  it('fines 15 € per beneficiary', () => {
    const r = paper(7)
    expect(cents(r.amendeParBeneficiaire)).toBe(eur(15))
    expect(cents(r.amende)).toBe(eur(105))
    expect(cents(paper(0).amende)).toBe(0)
  })

  it('charges 0,2 % of the duties, 60 € at least', () => {
    expect(surcharge(10_000, 1)).toBe(eur(60))
    expect(surcharge(30_000_000, 1)).toBe(eur(60_000))
  })

  it('charges 15 € per document without duties, between 60 € and 150 €', () => {
    expect(surcharge(0, 1)).toBe(eur(60))
    expect(surcharge(0, 6)).toBe(eur(90))
    expect(surcharge(0, 12)).toBe(eur(150))
  })
})

describe('Cgi_243_bis.rappelDividendes (CGI art. 243 bis)', () => {
  it('recalls three exercices and splits the dividends', () => {
    const r = Cgi_243_bis.rappelDividendes({ ...on('2026-06-30'), dividendesDistribuesIn: m(40_000_000), revenusEligiblesIn: m(10_000_000.5) })
    expect(int(r.exercicesARappeler)).toBe(3)
    expect(percentOf(r.tauxAbattement)).toBe(40)
    expect(cents(r.revenusNonEligibles)).toBe(eur(29_999_999.5))
  })
})

describe('Cgi_302_septies_a_bis: ceilings, régime simplifié and balance sheet waiver', () => {
  it('sets the ceilings in the article from 2027 only (III)', () => {
    expect(Cgi_302_septies_a_bis.seuilsRegimeSimplifie(on('2026-12-31')).seuilsFixesParLArticle).toBe(false)
    const r = Cgi_302_septies_a_bis.seuilsRegimeSimplifie(on('2027-01-01'))
    expect(r.seuilsFixesParLArticle).toBe(true)
    expect(cents(r.seuilVentes)).toBe(eur(840_000))
    expect(cents(r.seuilAutres)).toBe(eur(254_000))
    expect(source(Cgi_302_septies_a_bis, '2027-01-01')).toBe('LEGIARTI000051221167')
  })

  it('keeps the regime the first year after the ceiling is passed (III, b and IV)', () => {
    const regime = (previousCents: number, beforeCents: number, activityChanged = false) =>
      Cgi_302_septies_a_bis.regimeSimplifie({ ...on('2026-12-31'), seuilIn: m(840_000), chiffreAffairesAnneePrecedenteIn: money(previousCents), chiffreAffairesPenultiemeAnneeIn: money(beforeCents), changementDActiviteIn: activityChanged })
    const within = regime(eur(840_000), eur(900_000))
    expect(within.seuilRespecte).toBe(true)
    expect(within.regimeOuvert).toBe(true)
    const kept = regime(eur(840_000) + 1, eur(800_000))
    expect(kept.seuilRespecte).toBe(false)
    expect(kept.maintienApresDepassement).toBe(true)
    expect(kept.regimeOuvert).toBe(true)
    expect(regime(eur(840_000) + 1, eur(800_000), true).regimeOuvert).toBe(false)
    expect(regime(2 ** 33, 2 ** 33).regimeOuvert).toBe(false)
  })

  it('waives the balance sheet of small sole traders, by triennial threshold (VI)', () => {
    const waiver = (day: string, previous: number, o: { other?: boolean; soleTrader?: boolean; previousCents?: number } = {}) => {
      const r = Cgi_302_septies_a_bis.dispenseDeBilan({
        ...on(day),
        activiteIn: Cgi_302_septies_a_bis.Activite[o.other ? 'AutreActivite' : 'VenteOuLogement'](null),
        exploitantALImpotSurLeRevenuIn: o.soleTrader ?? true,
        chiffreAffairesAnneePrecedenteIn: o.previousCents !== undefined ? money(o.previousCents) : m(previous),
      })
      return { threshold: cents(r.seuil), waived: r.dispense }
    }
    expect(waiver('2019-12-31', 158_000)).toEqual({ threshold: eur(158_000), waived: true })
    expect(waiver('2022-12-31', 0, { previousCents: eur(164_000) + 1 })).toEqual({ threshold: eur(164_000), waived: false })
    expect(waiver('2025-12-31', 61_000, { other: true })).toEqual({ threshold: eur(61_000), waived: true })
    expect(waiver('2027-12-31', 189_000)).toEqual({ threshold: eur(189_000), waived: true })
    expect(waiver('2026-12-31', 0, { soleTrader: false }).waived).toBe(false)
  })
})

describe('VAT paid with the return (CGI art. 1692; CIBS art. L171-2 from 2027)', () => {
  it('is the filing day, under the CGI until 2026 and the CIBS from 2027', () => {
    const cgi = Cgi_1692.paiementDesTaxes({ ...on('2026-12-31'), dateDepotDeclarationIn: date('2026-12-24') })
    expect(cgi.paiementAuDepot).toBe(true)
    expect(isoDate(cgi.datePaiement)).toBe('2026-12-24')
    expect(textInForce(Cgi_1692, '2026-12-31')).toMatchObject({ version: 'Cgi1692_2010_03_11', text: { source: 'LEGIARTI000021957554' } })
    expect(textInForce(Cibs_l171_2, '2026-12-31')).toBeNull()
    const cibs = Cibs_l171_2.paiementDesImpositions({ ...on('2027-01-01'), dateDepotDeclarationIn: date('2027-01-19'), declarationEnDouaneIn: false })
    expect(cibs.paiementAuDepot).toBe(true)
    expect(isoDate(cibs.datePaiement)).toBe('2027-01-19')
    expect(textInForce(Cibs_l171_2, '2027-01-01')).toMatchObject({ version: 'Cibsl1712_2027_01_01', text: { source: 'LEGIARTI000053150402' } })
  })

  it('leaves a customs declaration to the customs rules from 2027', () => {
    expect(Cibs_l171_2.paiementDesImpositions({ ...on('2027-02-24'), dateDepotDeclarationIn: date('2027-02-24'), declarationEnDouaneIn: true }).paiementAuDepot).toBe(false)
  })

  it('has no rule before 2010-03-11', () => {
    expect(textInForce(Cgi_1692, '2010-03-10')).toBeNull()
  })
})

describe('Cgi_224.contributionDifferentielle (CGI art. 224)', () => {
  // BOI-IR-CDHR-10, § 380: married couple, one dependant, CDHR 31 074 €
  const example = { incomeYear: 2026, reference: 800_000, excluded: 60_000, joint: true, dependants: 1, incomeTax: 98_621, addedBack: 1_980, takenOff: 6_000 }
  // The text of the income of a year is the one in force on 31 December of that year.
  const cdhr = (o: typeof example) =>
    Cgi_224.contributionDifferentielle({
      ...on(`${o.incomeYear}-12-31`),
      revenuFiscalDeReferenceIn: m(o.reference),
      elementsExclusIn: m(o.excluded),
      impositionCommuneIn: o.joint,
      personnesAChargeIn: integer(o.dependants),
      impotSurLeRevenuIn: m(o.incomeTax),
      avantagesReintegresIn: m(o.addedBack),
      impositionsRetrancheesIn: m(o.takenOff),
      prelevementsLiberatoiresIn: 0n,
    })

  it('gives the example of the BOFiP', () => {
    const r = cdhr(example)
    expect(cents(r.revenuDeReference)).toBe(eur(740_000))
    expect(r.passible).toBe(true)
    expect(cents(r.montantVingtPourCent)).toBe(eur(148_000))
    expect(cents(r.decote)).toBe(0)
    expect(cents(r.contributionHautsRevenusRetenue)).toBe(eur(8_325))
    expect(cents(r.impotRetenu)).toBe(eur(94_601))
    expect(cents(r.impositionsMajorees)).toBe(eur(116_926))
    expect(cents(r.contribution)).toBe(eur(31_074))
    expect(source(Cgi_224, '2026-12-31')).toBe('LEGIARTI000053561826')
  })

  it('does not take the excluded share off the art. 223 sexies contribution for the income of 2025', () => {
    const r = cdhr({ ...example, incomeYear: 2025 })
    expect(cents(r.contributionHautsRevenusRetenue)).toBe(eur(9_000))
    expect(cents(r.contribution)).toBe(eur(30_399))
    expect(source(Cgi_224, '2025-12-31')).toBe('LEGIARTI000051200465')
  })

  it('applies the threshold and the décote, and has no rule before the income of 2025', () => {
    const single = { ...example, joint: false, dependants: 0, excluded: 0, incomeTax: 0, addedBack: 0, takenOff: 0 }
    const below = cdhr({ ...single, reference: 250_000 })
    expect(below.passible).toBe(false)
    expect(cents(below.contribution)).toBe(0)
    const decote = cdhr({ ...single, reference: 300_000 })
    expect(cents(decote.decote)).toBe(eur(18_750))
    expect(cents(decote.contribution)).toBe(eur(39_750))
    expect(textInForce(Cgi_224, '2024-12-31')).toBeNull()
  })
})

describe('Cgian4_6_b.fraisKilometriques (CGI ann. IV art. 6 B)', () => {
  type Vehicle = 'Automobile' | 'Motocyclette' | 'Cyclomoteur'
  // The scale of the income of a year is the one in force on 31 December of the next year.
  const mileage = (year: number, vehicle: Vehicle, fiscalPower: number, distanceKm: number, electric = false) =>
    Cgian4_6_b.fraisKilometriques({ ...on(`${year + 1}-12-31`), categorieIn: Cgian4_6_b.Categorie[vehicle](null), puissanceIn: integer(fiscalPower), distanceIn: decimal(distanceKm), electriqueIn: electric })

  it('applies the scale of 27 March 2023 from the trips of 2022 to 2026', () => {
    for (const year of [2022, 2023, 2024, 2025, 2026]) expect(cents(mileage(year, 'Automobile', 5, 4_000).montant)).toBe(eur(2_544))
    const r = mileage(2026, 'Automobile', 5, 5_001)
    expect(int(r.tranche)).toBe(2)
    expect(percentOf(r.ligne.second)).toBe(35.7)
    expect(cents(r.ligne.fixe)).toBe(eur(1_395))
    expect(cents(r.montant)).toBe(eur(3_180.36))
    expect(cents(mileage(2026, 'Motocyclette', 4, 4_000).montant)).toBe(eur(1_486))
    expect(cents(mileage(2026, 'Cyclomoteur', 0, 2_500).montant)).toBe(eur(787.5))
  })

  it('adds 20 % for an electric vehicle from the income of 2020', () => {
    const r = mileage(2026, 'Automobile', 3, 10_000, true)
    expect(cents(r.montantBareme)).toBe(eur(4_225))
    expect(cents(r.majoration)).toBe(eur(845))
    expect(cents(r.montant)).toBe(eur(5_070))
    expect(cents(mileage(2020, 'Automobile', 4, 3_000, true).majoration)).toBe(eur(313.8))
    expect(cents(mileage(2019, 'Automobile', 4, 3_000, true).majoration)).toBe(0)
  })

  it('takes the scale of each year, and has none before the income of 2012', () => {
    expect(cents(mileage(2021, 'Automobile', 4, 10_000).montant)).toBe(eur(4_492))
    expect(cents(mileage(2018, 'Cyclomoteur', 0, 2_500).montant)).toBe(eur(569.5))
    expect(source(Cgian4_6_b, '2013-12-31')).toBe('LEGIARTI000027287493')
    expect(textInForce(Cgian4_6_b, '2012-12-31')).toBeNull()
  })
})

