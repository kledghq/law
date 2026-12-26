import { describe, expect, it } from 'vitest'
import * as Ccom_l123_16 from '../../src/modules/Ccom_l123_16.js'
import * as Ccom_l123_22 from '../../src/modules/Ccom_l123_22.js'
import * as Ccom_l123_25 from '../../src/modules/Ccom_l123_25.js'
import * as Ccom_l223_42 from '../../src/modules/Ccom_l223_42.js'
import * as Ccom_l224_2 from '../../src/modules/Ccom_l224_2.js'
import * as Ccom_l225_248 from '../../src/modules/Ccom_l225_248.js'
import * as Ccom_l227_1 from '../../src/modules/Ccom_l227_1.js'
import * as Ccom_l232_1 from '../../src/modules/Ccom_l232_1.js'
import * as Ccom_l232_6_3 from '../../src/modules/Ccom_l232_6_3.js'
import * as Ccom_l232_10 from '../../src/modules/Ccom_l232_10.js'
import * as Ccom_l232_11 from '../../src/modules/Ccom_l232_11.js'
import * as Ccom_l232_13 from '../../src/modules/Ccom_l232_13.js'
import * as Ccom_l232_21 from '../../src/modules/Ccom_l232_21.js'
import * as Ccom_l232_22 from '../../src/modules/Ccom_l232_22.js'
import * as Ccom_l232_23 from '../../src/modules/Ccom_l232_23.js'
import * as Ccom_l232_25 from '../../src/modules/Ccom_l232_25.js'
import * as Ccom_l233_1 from '../../src/modules/Ccom_l233_1.js'
import * as Ccom_l233_2 from '../../src/modules/Ccom_l233_2.js'
import * as Ccom_l233_6 from '../../src/modules/Ccom_l233_6.js'
import * as Ccom_l233_16 from '../../src/modules/Ccom_l233_16.js'
import * as Ccom_l441_11 from '../../src/modules/Ccom_l441_11.js'
import * as Lpf_l102_b from '../../src/modules/Lpf_l102_b.js'
import { UNIT, cents, date, decimal, int, isoDate, money, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const eur = (n: number) => Math.round(n * 100)
const on = (day: string) => ({ dateAppreciationIn: date(day) })
const source = (m: Parameters<typeof textInForce>[0], day: string) => textInForce(m, day)?.text?.source
// A share of the capital or of the votes given in basis points.
const share = (bp: number) => decimal(`${bp}/10000`)

const CATEGORY = {
  micro: Ccom_l123_16.Categorie.Micro(UNIT),
  small: Ccom_l123_16.Categorie.Petite(UNIT),
  medium: Ccom_l123_16.Categorie.Moyenne(UNIT),
  large: Ccom_l123_16.Categorie.Grande(UNIT),
}

describe('accountingRecordsRetention (C. com. L123-22)', () => {
  it('keeps ten years from the day given', () => {
    const r = Ccom_l123_22.conservation(on('2025-12-31'))
    expect(int(r.dureeAnnees)).toBe(10)
    expect(isoDate(r.finDeConservation)).toBe('2035-12-31')
    expect(textInForce(Ccom_l123_22, '2025-12-31')?.version).toBe('Ccoml12322_2003_01_04')
    expect(source(Ccom_l123_22, '2025-12-31')).toBe('LEGIARTI000006219327')
  })

  it('brings 29 February to 28 February ten years later', () => {
    expect(isoDate(Ccom_l123_22.conservation(on('2024-02-29')).finDeConservation)).toBe('2034-02-28')
  })

  it('has no rule before 2003-01-04', () => {
    expect(textInForce(Ccom_l123_22, '2003-01-03')).toBeNull()
  })
})

describe('simplifiedAccounting (C. com. L123-25)', () => {
  const simplified = (naturalPerson: boolean, simplifiedTaxRegime: boolean, controlledByConsolidatingCompany = false) =>
    Ccom_l123_25.comptabiliteSimplifiee({ ...on('2025-12-31'), personnePhysiqueIn: naturalPerson, commercantIn: true, regimeSimplifieImpositionIn: simplifiedTaxRegime, controleeParSocieteConsolidanteIn: controlledByConsolidatingCompany })

  it('lets a sole trader under the simplified regime draw up no annex', () => {
    expect(simplified(true, true)).toMatchObject({ dispenseAnnexe: true, annexeAbregee: false, creancesDettesALaCloture: true })
  })

  it('gives a company the abridged annex, and closing-only receivables unless a consolidating company controls it', () => {
    expect(simplified(false, true)).toMatchObject({ dispenseAnnexe: false, annexeAbregee: true, creancesDettesALaCloture: true })
    expect(simplified(false, true, true)).toMatchObject({ annexeAbregee: true, creancesDettesALaCloture: false })
  })

  it('gives nothing under the normal regime', () => {
    expect(simplified(false, false)).toMatchObject({ dispenseAnnexe: false, annexeAbregee: false, creancesDettesALaCloture: false })
  })
})

describe('equityBelowHalfCapital (C. com. L223-42, L225-248)', () => {
  const base = { equityCents: eur(4_000), shareCapitalCents: eur(10_000), lossesNotedYearEnd: '2026-12-31' }
  interface Equity { day: string; equityCents: number; shareCapitalCents: number; lossesNotedYearEnd: string; inSafeguardOrReceivership?: boolean }
  const common = (o: Equity) => ({
    ...on(o.day),
    capitauxPropresIn: money(o.equityCents),
    capitalSocialIn: money(o.shareCapitalCents),
    clotureExerciceConstatationIn: date(o.lossesNotedYearEnd),
    enSauvegardeOuRedressementIn: o.inSafeguardOrReceivership ?? false,
  })
  const sarl = (o: Equity) => Ccom_l223_42.capitauxPropres(common(o))
  const sa = (o: Equity) => Ccom_l225_248.capitauxPropres(common(o))
  const sarlReduction = (o: Equity, totalAssetsCents: number) =>
    Ccom_l223_42.reductionDuCapital({ ...on(o.day), capitalSocialIn: money(o.shareCapitalCents), totalBilanIn: money(totalAssetsCents), echeanceRegularisationIn: sarl(o).dateLimiteRegularisation })
  const saReduction = (o: Equity, totalAssetsCents: number, minimumCapitalCents: number) =>
    Ccom_l225_248.reductionDuCapital({ ...on(o.day), capitalSocialIn: money(o.shareCapitalCents), totalBilanIn: money(totalAssetsCents), capitalMinimalIn: money(minimumCapitalCents), echeanceRegularisationIn: sa(o).dateLimiteRegularisation })
  const reduction = (c: Ccom_l223_42.ReductionDuCapital | Ccom_l225_248.ReductionDuCapital) => ({ thresholdCents: cents(c.seuilDeCapital), capitalAboveThreshold: c.capitalSuperieurAuSeuil, reduceBy: isoDate(c.dateLimiteReduction) })
  // The minimum capital of an SA (L224-2), the floor of the threshold of L225-248.
  const saMinimum = (day: string) => cents(Ccom_l224_2.capitalMinimal({ ...on(day), societeDeRedacteursDePresseIn: false, capitalSocialIn: money(0) }).capitalMinimal)

  it('compares twice the equity with the capital', () => {
    expect(sarl({ day: '2026-06-30', ...base, equityCents: eur(5_000) }).inferieursALaMoitie).toBe(false)
    // Odd capital in cents: half of 10 000,01 € is 5 000,005 €, above 5 000,00 €.
    expect(sarl({ day: '2026-06-30', ...base, equityCents: eur(5_000), shareCapitalCents: 1_000_001 }).inferieursALaMoitie).toBe(true)
  })

  it('gives the four months and the two fiscal years as values', () => {
    for (const p of [Ccom_l223_42.parametresCapitauxPropres(on('2026-12-13')), Ccom_l225_248.parametresCapitauxPropres(on('2026-12-13'))]) {
      expect(int(p.delaiDecisionMois)).toBe(4)
      expect(int(p.exercicesRegularisation)).toBe(2)
    }
    const y2003 = Ccom_l223_42.parametresCapitauxPropres(on('2003-08-05'))
    expect(int(y2003.delaiDecisionMois)).toBe(4)
    expect(int(y2003.exercicesRegularisation)).toBe(2)
    expect(textInForce(Ccom_l223_42, '2003-08-04')).toBeNull()
  })

  it('gives four months after the approval, day to day, and the close of the second following year', () => {
    const r = sarl({ day: '2026-06-30', ...base })
    expect(r.articleApplicable).toBe(true)
    // Day to day, not month end to month end: 2026-10-30, not 2026-10-31 (30 June is a month end).
    expect(isoDate(r.dateLimiteDecision)).toBe('2026-10-30')
    expect(isoDate(r.dateLimiteRegularisation)).toBe('2028-12-31')
    expect(textInForce(Ccom_l223_42, '2026-06-30')?.version).toBe('Ccoml22342_2023_03_11')
  })

  it('keeps month ends for the closing days', () => {
    const r = sa({ day: '2025-10-31', ...base, lossesNotedYearEnd: '2026-02-28' })
    expect(isoDate(r.dateLimiteDecision)).toBe('2026-02-28')
    expect(isoDate(r.dateLimiteRegularisation)).toBe('2028-02-29')
  })

  it('does not apply in sauvegarde or redressement', () => {
    const r = sa({ day: '2026-06-30', ...base, inSafeguardOrReceivership: true })
    expect(r.inferieursALaMoitie).toBe(true)
    expect(r.articleApplicable).toBe(false)
  })

  it('gives the capital threshold of 2023: 1 % of the balance sheet total, or the minimum capital of an SA', () => {
    const big = { day: '2026-06-30', equityCents: -3_000_000_000, shareCapitalCents: 5_000_000_000, lossesNotedYearEnd: '2026-12-31' }
    expect(5_000_000_000).toBeGreaterThan(TWO_POW_31)
    expect(reduction(sarlReduction(big, 6_000_000_000))).toEqual({ thresholdCents: 60_000_000, capitalAboveThreshold: true, reduceBy: '2030-12-31' })
    expect(textInForce(Ccom_l223_42, '2026-06-30')?.text?.source).toBe('LEGIARTI000047292166')
    const small = { day: '2026-06-30', equityCents: 0, shareCapitalCents: eur(37_000), lossesNotedYearEnd: '2026-12-31' }
    expect(reduction(saReduction(small, eur(1_000_000), eur(37_000)))).toEqual({ thresholdCents: eur(37_000), capitalAboveThreshold: false, reduceBy: '2030-12-31' })
  })

  it('has no capital threshold under the version before 2023-03-11', () => {
    expect(textInForce(Ccom_l223_42, '2023-03-10')?.version).toBe('Ccoml22342_2003_08_05')
    expect(textInForce(Ccom_l225_248, '2023-03-11')?.version).toBe('Ccoml225248_2023_03_11')
    const y2023 = { day: '2023-03-11', ...base, lossesNotedYearEnd: '2023-12-31' }
    // No minimum capital given: 37 000 € for an SA (L224-2), above 1 % of the balance sheet total.
    expect(saMinimum('2023-03-11')).toBe(eur(37_000))
    expect(cents(saReduction(y2023, eur(100_000), saMinimum('2023-03-11')).seuilDeCapital)).toBe(eur(37_000))
    expect(cents(saReduction(y2023, eur(100_000), 0).seuilDeCapital)).toBe(eur(1_000))
  })
})

describe('managementReport (C. com. L232-1)', () => {
  const report = (day: string, category: keyof typeof CATEGORY, o: { excludedEntity?: boolean; holdsSecurities?: boolean } = {}) =>
    Ccom_l232_1.rapportDeGestion({ ...on(day), categorieIn: CATEGORY[category], societeL123_16_2In: o.excludedEntity ?? false, gestionDeTitresIn: o.holdsSecurities ?? false })
  const items = (r: Ccom_l232_1.RapportDeGestion) => ({
    situationAndOutlook: r.situationEtEvolution, postClosingEvents: r.evenementsPosterieurs, researchAndDevelopment: r.rechercheEtDeveloppement,
    branches: r.succursales, debtAnalysis: r.analyseEndettement, keyIndicators: r.indicateursClefs, risks: r.risquesEtIncertitudes,
    patronage: r.mecenat, financialInstruments: r.instrumentsFinanciers, intangibleResources: r.ressourcesIncorporelles,
  })

  it('exempts micro and small companies, not holdings nor the entities of L123-16-2', () => {
    expect(report('2026-03-31', 'micro').dispensee).toBe(true)
    expect(report('2026-03-31', 'small').dispensee).toBe(true)
    expect(report('2026-03-31', 'medium').dispensee).toBe(false)
    expect(report('2026-03-31', 'small', { holdsSecurities: true }).dispensee).toBe(false)
    expect(report('2026-03-31', 'micro', { excludedEntity: true }).dispensee).toBe(false)
  })

  it('follows the letter of the version of 1 January 2025, which names small companies only', () => {
    expect(textInForce(Ccom_l232_1, '2025-05-02')?.version).toBe('Ccoml2321_2025_01_01')
    expect(report('2025-05-02', 'micro').dispensee).toBe(false)
    expect(report('2025-05-02', 'small').dispensee).toBe(true)
    expect(report('2025-05-03', 'micro').dispensee).toBe(true)
    expect(report('2024-12-31', 'micro').dispensee).toBe(true)
  })

  it('asks every version for post-closing events, R&D and branches', () => {
    for (const day of ['2018-08-12', '2026-12-13', '2027-01-01']) {
      expect(items(report(day, 'medium'))).toMatchObject({ postClosingEvents: true, researchAndDevelopment: true, branches: true })
    }
  })

  it('adds the items of 2025, then mécénat from 2027-01-01', () => {
    expect(items(report('2024-12-31', 'large'))).toEqual({ situationAndOutlook: true, postClosingEvents: true, researchAndDevelopment: true, branches: true, debtAnalysis: false, keyIndicators: false, risks: false, patronage: false, financialInstruments: false, intangibleResources: false })
    expect(items(report('2026-12-31', 'large'))).toEqual({ situationAndOutlook: true, postClosingEvents: true, researchAndDevelopment: true, branches: true, debtAnalysis: true, keyIndicators: true, risks: true, patronage: false, financialInstruments: true, intangibleResources: true })
    const y2027 = items(report('2027-01-01', 'medium'))
    expect(textInForce(Ccom_l232_1, '2027-01-01')?.version).toBe('Ccoml2321_2027_01_01')
    expect(y2027.patronage).toBe(true)
    expect(y2027.intangibleResources).toBe(false)
    expect(source(Ccom_l232_1, '2027-01-01')).toBe('LEGIARTI000054140365')
  })

  it('has no rule before 2018-08-12', () => {
    expect(textInForce(Ccom_l232_1, '2018-08-11')).toBeNull()
  })
})

describe('sustainabilityInformation (C. com. L232-6-3)', () => {
  const sustainability = (category: keyof typeof CATEGORY, o: { includedInParentReporting?: boolean; subjectToConsolidatedReporting?: boolean } = {}) =>
    Ccom_l232_6_3.informationsDurabilite({ ...on('2026-03-31'), categorieIn: CATEGORY[category], soumiseL233_28_4In: o.subjectToConsolidatedReporting ?? false, incluseDansInformationsConsolidanteIn: o.includedInParentReporting ?? false }).informationsRequises

  it('asks large companies only, unless covered by a consolidated report', () => {
    expect(sustainability('large')).toBe(true)
    expect(sustainability('medium')).toBe(false)
    expect(sustainability('large', { includedInParentReporting: true })).toBe(false)
    expect(sustainability('large', { subjectToConsolidatedReporting: true })).toBe(false)
  })

  it('starts on 2025-01-01', () => {
    expect(textInForce(Ccom_l232_6_3, '2024-12-31')).toBeNull()
    expect(textInForce(Ccom_l232_6_3, '2025-01-01')?.version).toBe('Ccoml23263_2025_01_01')
  })
})

describe('legalReserve (C. com. L232-10)', () => {
  const input = { day: '2026-06-30', subject: true, profitCents: eur(40_000), priorLossesCents: eur(10_000), legalReserveCents: eur(2_000), shareCapitalCents: eur(100_000) }
  const reserve = (o: typeof input) => {
    const r = Ccom_l232_10.reserveLegale({
      ...on(o.day),
      societeSoumiseIn: o.subject,
      beneficeIn: money(o.profitCents),
      pertesAnterieuresIn: money(o.priorLossesCents),
      reserveLegaleIn: money(o.legalReserveCents),
      capitalSocialIn: money(o.shareCapitalCents),
    })
    return { baseCents: cents(r.base), twentiethCents: cents(r.vingtieme), missingToTenthCents: cents(r.complementAuDixieme), mandatory: r.prelevementObligatoire, minimumAllocationCents: cents(r.dotationMinimale) }
  }

  it('takes one twentieth of the profit less prior losses', () => {
    expect(reserve(input)).toEqual({ baseCents: eur(30_000), twentiethCents: eur(1_500), missingToTenthCents: eur(8_000), mandatory: true, minimumAllocationCents: eur(1_500) })
    expect(textInForce(Ccom_l232_10, '2026-06-30')?.version).toBe('Ccoml23210_2025_10_01')
  })

  it('stops at one tenth of the capital', () => {
    expect(reserve({ ...input, legalReserveCents: eur(9_800) }).minimumAllocationCents).toBe(eur(200))
    const full = reserve({ ...input, legalReserveCents: eur(10_000) })
    expect(full.mandatory).toBe(false)
    expect(full.minimumAllocationCents).toBe(0)
  })

  it('rounds the twentieth and the tenth up to the cent', () => {
    const r = reserve({ ...input, profitCents: 10_001, priorLossesCents: 0, legalReserveCents: 10_000, shareCapitalCents: 100_001 })
    expect(r.twentiethCents).toBe(501)
    // The tenth is rounded up: 10 001 cents, not 10 000 (a rounding to the nearest cent would find it reached).
    expect(r.missingToTenthCents).toBe(1)
    expect(r.minimumAllocationCents).toBe(1)
  })

  it('asks nothing of a loss, of a profit absorbed by prior losses, or of a company outside the rule', () => {
    expect(reserve({ ...input, profitCents: eur(-5_000) }).minimumAllocationCents).toBe(0)
    expect(reserve({ ...input, profitCents: eur(5_000), priorLossesCents: eur(8_000) }).mandatory).toBe(false)
    expect(reserve({ ...input, subject: false }).minimumAllocationCents).toBe(0)
  })

  it('computes above 2^31 cents', () => {
    const r = reserve({ ...input, profitCents: eur(600_000_000), priorLossesCents: 0, legalReserveCents: eur(150_000_000), shareCapitalCents: eur(2_000_000_000) })
    expect(r.twentiethCents).toBe(eur(30_000_000))
    expect(r.twentiethCents).toBeGreaterThan(TWO_POW_31)
    expect(r.missingToTenthCents).toBe(eur(50_000_000))
    expect(r.minimumAllocationCents).toBe(eur(30_000_000))
  })

  it('reads the version before 2025-10-01 the same way', () => {
    expect(textInForce(Ccom_l232_10, '2025-09-30')?.version).toBe('Ccoml23210_2000_09_21')
    expect(reserve({ ...input, day: '2025-09-30' }).minimumAllocationCents).toBe(eur(1_500))
  })
})

describe('distributableProfit and distributionLimit (C. com. L232-11)', () => {
  const distributable = (profitCents: number, priorLossesCents: number, reserveAllocationsCents: number, retainedEarningsCents: number) =>
    cents(Ccom_l232_11.beneficeDistribuable({ ...on('2026-06-30'), beneficeIn: money(profitCents), pertesAnterieuresIn: money(priorLossesCents), dotationsAuxReservesIn: money(reserveAllocationsCents), reportBeneficiaireIn: money(retainedEarningsCents) }).beneficeDistribuable)
  const limit = (equityCents: number, distributionCents: number) => {
    const r = Ccom_l232_11.limiteDeDistribution({ ...on('2026-06-30'), capitauxPropresIn: money(equityCents), capitalSocialIn: money(eur(100_000)), reservesNonDistribuablesIn: money(eur(10_000)), distributionIn: money(distributionCents) })
    return { equityFloorCents: cents(r.plancherCapitauxPropres), maxDistributionCents: cents(r.distributionMaximale), allowed: r.distributionPermise }
  }

  it('is the profit less prior losses and reserve allocations, plus retained earnings', () => {
    expect(distributable(eur(40_000), eur(10_000), eur(1_500), eur(3_000))).toBe(eur(31_500))
  })

  it('is never negative, and a loss can be covered by retained earnings', () => {
    expect(distributable(eur(5_000), eur(20_000), 0, 0)).toBe(0)
    expect(distributable(eur(-5_000), 0, 0, eur(8_000))).toBe(eur(3_000))
  })

  it('computes above 2^31 cents', () => {
    const r = distributable(eur(600_000_000), 0, eur(30_000_000), 4_500_000_055)
    expect(r).toBe(61_500_000_055)
    expect(r).toBeGreaterThan(TWO_POW_31)
  })

  it('forbids a distribution that brings the equity below the capital plus non-distributable reserves', () => {
    expect(limit(eur(150_000), eur(40_000))).toEqual({ equityFloorCents: eur(110_000), maxDistributionCents: eur(40_000), allowed: true })
    expect(limit(eur(150_000), eur(40_000) + 1).allowed).toBe(false)
    expect(limit(eur(80_000), eur(1_000))).toMatchObject({ maxDistributionCents: 0, allowed: false })
  })
})

describe('dividendPaymentDeadline (C. com. L232-13)', () => {
  it('is nine months after the closing, a month end staying a month end', () => {
    const deadline = (day: string) => isoDate(Ccom_l232_13.miseEnPaiementDividendes(on(day)).dateLimite)
    expect(deadline('2025-12-31')).toBe('2026-09-30')
    expect(deadline('2026-06-30')).toBe('2027-03-31')
    expect(deadline('2027-05-31')).toBe('2028-02-29')
    expect(deadline('2024-02-29')).toBe('2024-11-30')
    expect(deadline('2026-08-31')).toBe('2027-05-31')
    expect(deadline('2026-03-15')).toBe('2026-12-15')
  })
})

describe('accountsFiling (C. com. L232-21, L232-22, L232-23)', () => {
  const snc = (day: string, online: boolean, partnersAllLimitedCompanies = false) => Ccom_l232_21.depotDesComptes({ ...on(day), associesTousAResponsabiliteLimiteeIn: partnersAllLimitedCompanies, depotElectroniqueIn: online })
  const sarl = (day: string, online: boolean) => Ccom_l232_22.depotDesComptes({ ...on(day), depotElectroniqueIn: online })
  const sa = (day: string, online: boolean, o: { listed?: boolean; sustainability?: boolean } = {}) =>
    Ccom_l232_23.depotDesComptes({ ...on(day), depotElectroniqueIn: online, titresAdmisAuxNegociationsIn: o.listed ?? false, soumiseAuxInformationsDeDurabiliteIn: o.sustainability ?? false })

  it('gives one month after the approval, two months online', () => {
    expect(isoDate(sarl('2026-06-15', false).dateLimite)).toBe('2026-07-15')
    expect(isoDate(sarl('2026-06-15', true).dateLimite)).toBe('2026-08-15')
    expect(isoDate(sa('2026-06-15', true).dateLimite)).toBe('2026-08-15')
  })

  it('gives the delay in months as a value: 1, or 2 online', () => {
    for (const m of [Ccom_l232_21, Ccom_l232_22, Ccom_l232_23]) {
      for (const day of ['2026-12-13', '2012-03-24']) {
        const p = m.parametresDepot(on(day))
        if (day === '2026-12-13') expect(int(p.delaiMois)).toBe(1)
        expect(int(p.delaiElectroniqueMois)).toBe(2)
      }
      expect(textInForce(m, '2012-03-23')).toBeNull()
    }
  })

  it('counts day to day at month ends', () => {
    // Day to day, not month end to month end: 2026-07-30 and 2026-08-30 for an approval on 30 June.
    expect(isoDate(sarl('2026-06-30', false).dateLimite)).toBe('2026-07-30')
    expect(isoDate(sa('2026-06-30', true).dateLimite)).toBe('2026-08-30')
    expect(isoDate(sarl('2025-01-31', false).dateLimite)).toBe('2025-02-28')
    expect(isoDate(sarl('2027-12-31', true).dateLimite)).toBe('2028-02-29')
  })

  it('asks an SNC to file only when its partners are limited companies', () => {
    expect(snc('2026-06-15', true).depotObligatoire).toBe(false)
    const limited = snc('2026-06-15', true, true)
    expect(limited.depotObligatoire).toBe(true)
    expect(isoDate(limited.dateLimite)).toBe('2026-08-15')
    expect(source(Ccom_l232_21, '2026-06-15')).toBe('LEGIARTI000048535225')
  })

  it('files the management report of a listed company, and since 2025 of one subject to sustainability reporting', () => {
    expect(sa('2026-06-15', true).rapportDeGestionDepose).toBe(false)
    expect(textInForce(Ccom_l232_23, '2026-06-15')?.version).toBe('Ccoml23223_2025_05_03')
    expect(source(Ccom_l232_23, '2026-06-15')).toBe('LEGIARTI000051559583')
    expect(sa('2026-06-15', true, { listed: true }).rapportDeGestionDepose).toBe(true)
    expect(sa('2026-06-15', true, { sustainability: true }).rapportDeGestionDepose).toBe(true)
    expect(textInForce(Ccom_l232_23, '2024-12-31')?.version).toBe('Ccoml23223_2019_10_23')
    expect(sa('2024-12-31', true, { sustainability: true }).rapportDeGestionDepose).toBe(false)
  })

  it('names each version of L232-23', () => {
    expect(textInForce(Ccom_l232_23, '2019-08-31')?.version).toBe('Ccoml23223_2017_07_09')
    expect(textInForce(Ccom_l232_23, '2019-09-01')?.version).toBe('Ccoml23223_2019_09_01')
    expect(textInForce(Ccom_l232_23, '2019-10-23')?.version).toBe('Ccoml23223_2019_10_23')
    expect(textInForce(Ccom_l232_23, '2025-01-01')?.version).toBe('Ccoml23223_2025_01_01')
    expect(textInForce(Ccom_l232_22, '2024-12-31')?.version).toBe('Ccoml23222_2012_03_24')
    expect(textInForce(Ccom_l232_22, '2025-01-01')?.version).toBe('Ccoml23222_2025_01_01')
  })
})

describe('accountsConfidentiality (C. com. L232-25)', () => {
  const confidentiality = (category: keyof typeof CATEGORY, o: { day?: string; excludedEntity?: boolean; holdsSecurities?: boolean; groupMember?: boolean } = {}) => {
    const r = Ccom_l232_25.confidentialite({ ...on(o.day ?? '2026-07-15'), categorieIn: CATEGORY[category], societeL123_16_2In: o.excludedEntity ?? false, gestionDeTitresIn: o.holdsSecurities ?? false, appartientAUnGroupeIn: o.groupMember ?? false })
    return { annualAccounts: r.comptesAnnuelsNonPublics, incomeStatement: r.compteDeResultatNonPublic, simplifiedPresentation: r.presentationSimplifiee }
  }

  it('opens each option to its category and the smaller ones', () => {
    expect(confidentiality('micro')).toEqual({ annualAccounts: true, incomeStatement: true, simplifiedPresentation: true })
    expect(confidentiality('small')).toEqual({ annualAccounts: false, incomeStatement: true, simplifiedPresentation: true })
    expect(confidentiality('medium')).toEqual({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: true })
    expect(confidentiality('large')).toEqual({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: false })
  })

  it('excludes holdings from the micro option and group members from the two others', () => {
    // The income statement option is open to a micro holding too, not only to the category "small".
    expect(confidentiality('micro', { holdsSecurities: true })).toMatchObject({ annualAccounts: false, incomeStatement: true })
    expect(confidentiality('small', { groupMember: true })).toMatchObject({ incomeStatement: false, simplifiedPresentation: false })
    expect(confidentiality('micro', { groupMember: true }).annualAccounts).toBe(true)
    expect(confidentiality('micro', { excludedEntity: true })).toEqual({ annualAccounts: false, incomeStatement: false, simplifiedPresentation: false })
  })

  it('has the medium option from 2019-05-24 only', () => {
    expect(textInForce(Ccom_l232_25, '2019-05-23')?.version).toBe('Ccoml23225_2015_08_08')
    expect(confidentiality('medium', { day: '2019-05-23' }).simplifiedPresentation).toBe(false)
    expect(confidentiality('medium', { day: '2019-05-24' }).simplifiedPresentation).toBe(true)
  })
})

describe('isSubsidiary (C. com. L233-1)', () => {
  it('needs more than half of the capital', () => {
    const subsidiary = (bp: number) => Ccom_l233_1.filiale({ ...on('2026-12-31'), fractionDuCapitalIn: share(bp) }).filiale
    expect(subsidiary(5000)).toBe(false)
    expect(subsidiary(5001)).toBe(true)
    expect(subsidiary(1000)).toBe(false)
  })
})

describe('stakeTaken (C. com. L233-6)', () => {
  const stake = (opening: number, closing: number, o: { seatInFrance?: boolean; controlTaken?: boolean } = {}) =>
    Ccom_l233_6.priseDeParticipation({ ...on('2026-12-31'), fractionALOuvertureIn: share(opening), fractionALaClotureIn: share(closing), siegeEnFranceIn: o.seatInFrance ?? true, controlePrisIn: o.controlTaken ?? false })
  const shape = (r: Ccom_l233_6.PriseDeParticipation) => ({ threshold: r.seuilDepasse.tag, crossed: r.seuilFranchi, mention: r.mentionRequise })

  it('mentions a stake that crosses one of the five thresholds', () => {
    expect(shape(stake(0, 500))).toMatchObject({ threshold: 'AucunSeuil', mention: false })
    expect(shape(stake(0, 501))).toMatchObject({ threshold: 'Vingtieme', mention: true })
    expect(shape(stake(600, 1001))).toMatchObject({ threshold: 'Dixieme', crossed: true })
    expect(shape(stake(2500, 3333))).toMatchObject({ threshold: 'Cinquieme', crossed: false, mention: false })
    expect(shape(stake(2500, 3334))).toMatchObject({ threshold: 'Tiers', mention: true })
    expect(shape(stake(3400, 5001))).toMatchObject({ threshold: 'Moitie', mention: true })
  })

  it('mentions a control taken, and nothing for a company seated abroad', () => {
    expect(stake(4000, 4000, { controlTaken: true }).mentionRequise).toBe(true)
    expect(stake(0, 6000, { seatInFrance: false, controlTaken: true }).mentionRequise).toBe(false)
  })
})

describe('control (C. com. L233-16)', () => {
  const control = (votingRights: number, largestOther: number, o: { twoYears?: boolean; appointedMajorityOfBoard?: boolean; dominantInfluence?: boolean; jointControl?: boolean } = {}) =>
    Ccom_l233_16.controle({
      ...on('2026-12-31'),
      fractionDesDroitsDeVoteIn: share(votingRights),
      fractionDuPremierAutreAssocieIn: share(largestOther),
      detenueDeuxExercicesSuccessifsIn: o.twoYears ?? false,
      majoriteDesOrganesDesigneeIn: o.appointedMajorityOfBoard ?? false,
      influenceDominanteIn: o.dominantInfluence ?? false,
      controleConjointIn: o.jointControl ?? false,
    })

  it('is exclusive with the majority of the voting rights', () => {
    expect(control(5001, 4999)).toMatchObject({ majoriteDesDroitsDeVote: true, controleExclusif: true, comptesConsolidesEnPrincipe: true })
    expect(control(5000, 5000).controleExclusif).toBe(false)
  })

  it('presumes the appointment above 40 % for two years with no larger holder', () => {
    expect(control(4500, 3000, { twoYears: true })).toMatchObject({ designationPresumee: true, controleExclusif: true })
    expect(control(4000, 1000, { twoYears: true }).designationPresumee).toBe(false)
    expect(control(4500, 4600, { twoYears: true }).designationPresumee).toBe(false)
    expect(control(4500, 3000).designationPresumee).toBe(false)
  })

  it('takes the judgment calls as inputs', () => {
    expect(control(2000, 3000, { dominantInfluence: true }).controleExclusif).toBe(true)
    expect(control(2000, 3000, { appointedMajorityOfBoard: true }).controleExclusif).toBe(true)
    expect(control(5000, 5000, { jointControl: true })).toMatchObject({ controleExclusif: false, comptesConsolidesEnPrincipe: true })
  })
})

describe('sectorPaymentDueDate (C. com. L441-11)', () => {
  const S = Ccom_l441_11.Secteur
  const sector = (day: string, secteur: Ccom_l441_11.Secteur, o: { deliveryDate?: string; periodic?: boolean; expresslyAgreed?: boolean } = {}) =>
    Ccom_l441_11.delaiSectoriel({
      ...on(day),
      secteurIn: secteur,
      dateLivraisonIn: date(o.deliveryDate ?? day),
      facturePeriodiqueIn: o.periodic ?? false,
      factureEtablieParLAcheteurIn: false,
      stipulationExpresseIn: o.expresslyAgreed ?? false,
    })
  const due = (...a: Parameters<typeof sector>) => isoDate(sector(...a).echeanceMaximale)

  it('has no rule before 2019-04-26', () => {
    expect(textInForce(Ccom_l441_11, '2019-04-25')).toBeNull()
  })

  it('counts thirty days for transport and perishable food, twenty for livestock', () => {
    expect(due('2026-01-15', S.TransportEtActivitesLiees(UNIT))).toBe('2026-02-14')
    expect(due('2026-03-26', S.DenreesPerissables(UNIT), { deliveryDate: '2026-03-25' })).toBe('2026-04-24')
    expect(due('2026-01-20', S.BetailEtViandesFraiches(UNIT))).toBe('2026-02-09')
    expect(due('2026-01-12', S.Alcools(UNIT), { deliveryDate: '2026-01-10' })).toBe('2026-03-02')
  })

  it('counts from the end of the ten-day period of the delivery for a periodic food invoice', () => {
    expect(due('2024-02-29', S.DenreesPerissables(UNIT), { deliveryDate: '2024-02-25', periodic: true })).toBe('2024-03-30')
    expect(due('2026-05-10', S.DenreesPerissables(UNIT), { deliveryDate: '2026-05-05', periodic: true })).toBe('2026-06-09')
    // Version of 2019: always from the end of the ten-day period.
    expect(textInForce(Ccom_l441_11, '2019-05-16')?.version).toBe('Ccoml44111_2019_04_26')
    expect(due('2019-05-16', S.DenreesPerissables(UNIT), { deliveryDate: '2019-05-15' })).toBe('2019-06-19')
  })

  it('needs an express agreement for the long sector terms, 60 days otherwise', () => {
    const agreed = sector('2026-01-10', S.AgroequipementMaterielsAgricoles(UNIT), { expresslyAgreed: true })
    expect(agreed).toMatchObject({ secteurPrevu: true, stipulationRequise: true })
    expect(isoDate(agreed.echeanceMaximale)).toBe('2026-05-21')
    expect(due('2026-01-10', S.AgroequipementMaterielsAgricoles(UNIT))).toBe('2026-03-11')
    expect(due('2026-01-31', S.HorlogerieBijouterie(UNIT), { expresslyAgreed: true })).toBe('2026-04-15')
    expect(due('2026-09-30', S.Jouet(UNIT), { expresslyAgreed: true })).toBe('2027-01-03')
    expect(due('2026-10-01', S.Jouet(UNIT), { expresslyAgreed: true })).toBe('2026-12-15')
  })

  it('falls back to the general rule for a sector the version does not name', () => {
    const wine = sector('2026-01-10', S.RaisinsMoutsEtVins(UNIT))
    expect(wine.secteurPrevu).toBe(false)
    expect(isoDate(wine.echeanceMaximale)).toBe('2026-03-17')
    expect(sector('2019-05-10', S.RaisinsMoutsEtVins(UNIT)).secteurPrevu).toBe(true)
    expect(sector('2019-05-10', S.ProduitsAgricolesNonPerissables(UNIT)).secteurPrevu).toBe(false)
  })

  it('answers for every sector under the version of 2027', () => {
    expect(textInForce(Ccom_l441_11, '2027-01-15')?.version).toBe('Ccoml44111_2027_01_01')
    expect(source(Ccom_l441_11, '2027-01-15')).toBe('LEGIARTI000053151438')
    const sectors = Object.values(S)
    expect(sectors).toHaveLength(13)
    for (const s of sectors) expect(due('2027-01-15', s(UNIT), { expresslyAgreed: true }) >= '2027-02-04').toBe(true)
  })
})

describe('taxRecordsRetention (LPF L102 B)', () => {
  const retention = (day: string) => {
    const r = Lpf_l102_b.conservation(on(day))
    return { years: int(r.dureeAnnees), keepUntil: isoDate(r.finDeConservation), electronicFormUntil: isoDate(r.finDeFormeInformatique), registersKeepUntil: isoDate(r.finDeConservationDesRegistres) }
  }

  it('keeps six years until 2026, ten years from 2027', () => {
    expect(retention('2026-12-31')).toEqual({ years: 6, keepUntil: '2032-12-31', electronicFormUntil: '2032-12-31', registersKeepUntil: '2036-12-31' })
    expect(textInForce(Lpf_l102_b, '2026-12-31')?.version).toBe('Lpfl102b2023_01_01')
    expect(retention('2027-01-01')).toEqual({ years: 10, keepUntil: '2037-01-01', electronicFormUntil: '2037-01-01', registersKeepUntil: '2037-12-31' })
    expect(source(Lpf_l102_b, '2027-01-01')).toBe('LEGIARTI000054566874')
  })

  it('kept the electronic form three years only before 2023', () => {
    expect(retention('2019-05-15')).toMatchObject({ years: 6, keepUntil: '2025-05-15', electronicFormUntil: '2022-12-31' })
    expect(retention('2022-12-31').electronicFormUntil).toBe('2025-12-31')
    expect(retention('2023-01-01').electronicFormUntil).toBe('2029-01-01')
  })

  it('has no rule before 2017-03-31', () => {
    expect(textInForce(Lpf_l102_b, '2017-03-30')).toBeNull()
  })
})

describe('legalReserveRequired (C. com. L232-10)', () => {
  const F = Ccom_l232_10.FormeSociale
  const subject = (day: string, forme: Ccom_l232_10.FormeSociale) => Ccom_l232_10.societeSoumise({ ...on(day), formeIn: forme }).soumise

  it('names the SARL and the sociétés par actions, with their one-person and liberal forms', () => {
    const required = Object.entries(F).filter(([, make]) => subject('2026-06-30', make(UNIT))).map(([tag]) => tag)
    expect(required).toEqual([
      'SocieteAResponsabiliteLimitee', 'EntrepriseUnipersonnelleAResponsabiliteLimitee', 'SocieteDExerciceLiberalAResponsabiliteLimitee',
      'SocieteAnonyme', 'SocieteParActionsSimplifiee', 'SocieteParActionsSimplifieeUnipersonnelle', 'SocieteDExerciceLiberalParActionsSimplifiee',
      'SocieteEnCommanditeParActions',
    ])
  })

  it('cites the version of the day and has no rule before 2000-09-21', () => {
    expect(source(Ccom_l232_10, '2014-01-01')).toBe('LEGIARTI000006229005')
    expect(source(Ccom_l232_10, '2025-10-01')).toBe('LEGIARTI000051322888')
    expect(textInForce(Ccom_l232_10, '2000-09-20')).toBeNull()
  })

  it('lets the legal form decide whether the reserve is due', () => {
    const reserve = (forme: Ccom_l232_10.FormeSociale) =>
      Ccom_l232_10.reserveLegale({ ...on('2026-06-30'), societeSoumiseIn: subject('2026-06-30', forme), beneficeIn: money(4_000_000_000), pertesAnterieuresIn: money(0), reserveLegaleIn: money(0), capitalSocialIn: money(10_000_000_000) })
    expect(cents(reserve(F.SocieteParActionsSimplifieeUnipersonnelle(UNIT)).dotationMinimale)).toBe(200_000_000)
    expect(cents(reserve(F.SocieteCivile(UNIT)).dotationMinimale)).toBe(0)
    expect(reserve(F.SocieteEnNomCollectif(UNIT)).prelevementObligatoire).toBe(false)
  })
})

describe('minimumShareCapital (C. com. L224-2, L227-1)', () => {
  const minimum = (day: string, capital: number, pressEditorsCompany = false) => {
    const r = Ccom_l224_2.capitalMinimal({ ...on(day), societeDeRedacteursDePresseIn: pressEditorsCompany, capitalSocialIn: money(capital) })
    return { minimumCents: cents(r.capitalMinimal), sufficient: r.capitalSuffisant }
  }

  it('is 37 000 € for an SA or an SCA, 300 € for a société de rédacteurs de presse', () => {
    expect(minimum('2026-06-30', 3_700_000)).toEqual({ minimumCents: 3_700_000, sufficient: true })
    expect(minimum('2014-01-01', 3_699_999)).toEqual({ minimumCents: 3_700_000, sufficient: false })
    expect(minimum('2026-06-30', 30_000, true)).toEqual({ minimumCents: 30_000, sufficient: true })
    expect(textInForce(Ccom_l224_2, '2009-03-31')).toBeNull()
  })

  it('is none for an SAS, which L227-1 exempts from L224-2', () => {
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on('2026-06-30'), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL224_2(UNIT) }).applicable).toBe(false)
    expect(textInForce(Ccom_l227_1, '2026-06-30')?.version).toBe('Ccoml2271_2025_01_01')
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on('2014-06-30'), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL224_2(UNIT) }).applicable).toBe(false)
    expect(source(Ccom_l227_1, '2014-06-30')).toBe('LEGIARTI000019291777')
  })

  it('checks capitals above 2^31 cents', () => {
    expect(minimum('2026-06-30', 5_000_000_000).sufficient).toBe(true)
  })
})

describe('equityBelowHalfCapital for an SAS (C. com. L225-248 by L227-1)', () => {
  it('applies L225-248 with no minimum capital, citing L227-1', () => {
    const day = '2026-06-30'
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on(day), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL225_248(UNIT) }).applicable).toBe(true)
    expect(source(Ccom_l227_1, day)).toBe('LEGIARTI000048535177')
    const r = Ccom_l225_248.capitauxPropres({ ...on(day), capitauxPropresIn: money(0), capitalSocialIn: money(100_000), clotureExerciceConstatationIn: date('2026-12-31'), enSauvegardeOuRedressementIn: false })
    expect(r.inferieursALaMoitie).toBe(true)
    const reduction = (totalAssetsCents: number, minimumCapitalCents: number) =>
      cents(Ccom_l225_248.reductionDuCapital({ ...on(day), capitalSocialIn: money(100_000), totalBilanIn: money(totalAssetsCents), capitalMinimalIn: money(minimumCapitalCents), echeanceRegularisationIn: r.dateLimiteRegularisation }).seuilDeCapital)
    expect(reduction(1_000_000_000, 0)).toBe(10_000_000)
    // An SA: the threshold cannot fall below 37 000 € (L224-2), read without the caller giving it.
    const saMinimum = cents(Ccom_l224_2.capitalMinimal({ ...on(day), societeDeRedacteursDePresseIn: false, capitalSocialIn: money(100_000) }).capitalMinimal)
    expect(reduction(100_000_000, saMinimum)).toBe(3_700_000)
    expect(source(Ccom_l224_2, day)).toBe('LEGIARTI000020148425')
  })
})

describe('accountsFiling before 2017 (C. com. L232-23)', () => {
  it('holds the versions of 2012 and 2016', () => {
    const sa = (day: string, online: boolean, listed: boolean) =>
      Ccom_l232_23.depotDesComptes({ ...on(day), depotElectroniqueIn: online, titresAdmisAuxNegociationsIn: listed, soumiseAuxInformationsDeDurabiliteIn: false })
    const y2014 = sa('2014-06-30', true, false)
    expect(isoDate(y2014.dateLimite)).toBe('2014-08-30')
    expect(y2014.rapportDeGestionDepose).toBe(false)
    expect(textInForce(Ccom_l232_23, '2014-06-30')?.version).toBe('Ccoml23223_2012_03_24')
    const y2016 = sa('2016-12-11', false, true)
    expect(isoDate(y2016.dateLimite)).toBe('2017-01-11')
    expect(y2016.rapportDeGestionDepose).toBe(true)
    expect(textInForce(Ccom_l232_23, '2016-12-11')?.version).toBe('Ccoml23223_2016_12_11')
    expect(textInForce(Ccom_l232_23, '2012-03-23')).toBeNull()
  })
})

describe('participationKind (C. com. L233-1 and L233-2)', () => {
  // A subsidiary (L233-1) is not counted as a participation (L233-2) too.
  const kind = (bp: number, day = '2026-12-31') => {
    if (Ccom_l233_1.filiale({ ...on(day), fractionDuCapitalIn: share(bp) }).filiale) return 'subsidiary'
    return Ccom_l233_2.participation({ ...on(day), fractionDuCapitalIn: share(bp) }).participation ? 'participation' : 'none'
  }

  it('a subsidiary above half, a participation from 10 % to 50 %, both included', () => {
    expect(kind(999)).toBe('none')
    expect(kind(1000)).toBe('participation')
    expect(kind(5000)).toBe('participation')
    expect(kind(5001)).toBe('subsidiary')
    expect(kind(10_000)).toBe('subsidiary')
    expect(kind(0)).toBe('none')
  })

  it('cites both articles, and holds no rule before 2016', () => {
    expect(textInForce(Ccom_l233_1, '2015-12-31')).toBeNull()
    expect(textInForce(Ccom_l233_2, '2015-12-31')).toBeNull()
    expect(kind(2000, '2016-01-01')).toBe('participation')
    expect(source(Ccom_l233_1, '2016-01-01')).toBe('LEGIARTI000030927196')
    expect(source(Ccom_l233_2, '2016-01-01')).toBe('LEGIARTI000030927192')
  })
})
