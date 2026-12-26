import { describe, expect, it } from 'vitest'
import * as Cgi_219 from '../../src/modules/Cgi_219.js'
import * as Cgian2_22 from '../../src/modules/Cgian2_22.js'
import * as Cgian3_369 from '../../src/modules/Cgian3_369.js'
import * as Securite_sociale_l136_1_2 from '../../src/modules/Securite_sociale_l136_1_2.js'
import { UNIT, cents, date, decimal, decimalOf, int, integer, isoDate, money, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('decliningDepreciationAllowed (CGI ann. II art. 22)', () => {
  const allowed = (normalDurationYears: number, usedWhenAcquired = false, listedCategory = true) => {
    const r = Cgian2_22.amortissementDegressifOuvert({ ...on('2026-12-12'), categorieEnumereeIn: listedCategory, bienUsageALAcquisitionIn: usedWhenAcquired, dureeNormaleIn: decimal(normalDurationYears) })
    return { allowed: r.ouvert, minimumDurationYears: decimalOf(r.dureeMinimale), excludedByDuration: r.excluDuree, excludedAsUsed: r.excluBienUsage }
  }
  it('opens the method from three years of normal use', () => {
    expect(allowed(3)).toEqual({ allowed: true, minimumDurationYears: 3, excludedByDuration: false, excludedAsUsed: false })
    expect(allowed(2.5)).toMatchObject({ allowed: false, excludedByDuration: true })
    expect(allowed(2)).toMatchObject({ allowed: false, excludedByDuration: true })
  })
  it('excludes an asset already used when acquired, and one outside the list', () => {
    expect(allowed(5, true)).toMatchObject({ allowed: false, excludedAsUsed: true, excludedByDuration: false })
    expect(allowed(5, false, false).allowed).toBe(false)
  })
  it('cites the version in force and has no rule before 18 July 1996', () => {
    expect(textInForce(Cgian2_22, '2026-12-12')?.text?.source).toBe('LEGIARTI000006293688')
    expect(textInForce(Cgian2_22, '1996-07-17')).toBeNull()
  })
})

describe('taxe sur les salaires (CGI ann. III art. 369)', () => {
  const frequencyOf = (previousYearTaxCents: number) => Cgian3_369.periodiciteVersements({ ...on('2026-12-12'), taxeAnneePrecedenteIn: money(previousYearTaxCents) })
  const frequency = (previousYearTaxCents: number) => frequencyOf(previousYearTaxCents).periodicite.tag
  it('sets the frequency from the tax of the year before', () => {
    expect(frequency(0)).toBe('Annuelle')
    expect(frequency(399_999)).toBe('Annuelle')
    expect(frequency(400_000)).toBe('Trimestrielle')
    expect(frequency(1_000_000)).toBe('Trimestrielle')
    expect(frequency(1_000_001)).toBe('Mensuelle')
    expect(frequency(2 ** 33)).toBe('Mensuelle')
    const r = frequencyOf(0)
    expect([cents(r.seuilTrimestriel), cents(r.seuilMensuel)]).toEqual([400_000, 1_000_000])
    expect(textInForce(Cgian3_369, '2026-12-12')?.version).toBe('Cgian3369_2013_01_01')
  })
  it('dates a payment on the 15th after the period', () => {
    const due = (periodEnd: string) => isoDate(Cgian3_369.dateLimiteVersement({ ...on(periodEnd), finPeriodeIn: date(periodEnd) }).dateLimite)
    expect(due('2026-01-31')).toBe('2026-02-15')
    expect(due('2024-02-29')).toBe('2024-03-15')
    expect(due('2026-03-31')).toBe('2026-04-15')
    expect(due('2026-12-31')).toBe('2027-01-15')
  })

  type Event = { kind: 'transfer_or_end' | 'death'; date: string }
  const eventOf = (e?: Event) => (e === undefined ? Cgian3_369.Evenement.Aucun(UNIT) : e.kind === 'death' ? Cgian3_369.Evenement.Deces(date(e.date)) : Cgian3_369.Evenement.CessionOuCessation(date(e.date)))
  const annual = (asOf: string, year: number, event?: Event) => ({ ...on(asOf), anneeTaxeIn: integer(year), evenementIn: eventOf(event) })
  it('dates the annual return on 15 January, sooner after an end of business or a death', () => {
    const due = (year: number, event?: Event) => isoDate(Cgian3_369.declarationAnnuelle(annual(`${year}-12-31`, year, event)).dateLimite)
    expect(due(2026)).toBe('2027-01-15')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-06-30' })).toBe('2026-08-29')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-11-16' })).toBe('2027-01-15')
    expect(due(2026, { kind: 'transfer_or_end', date: '2026-11-15' })).toBe('2027-01-14')
    expect(due(2026, { kind: 'death', date: '2026-03-10' })).toBe('2026-09-10')
    expect(due(2025, { kind: 'death', date: '2025-08-31' })).toBe('2026-01-15')
    expect(due(2024, { kind: 'death', date: '2024-02-29' })).toBe('2024-08-29')
    expect(due(2026, { kind: 'death', date: '2026-07-15' })).toBe('2027-01-15')
  })
  it('gives the delays of 369, 3 and 4 as values (15 January, 60 days, 6 months)', () => {
    const delays = (asOf: string) => {
      const p = Cgian3_369.parametresDeclarationAnnuelle(on(asOf))
      return { januaryDay: int(p.jourJanvier), daysAfterTransfer: int(p.joursCession), monthsAfterDeath: int(p.moisDeces) }
    }
    expect(delays('2026-12-13')).toEqual({ januaryDay: 15, daysAfterTransfer: 60, monthsAfterDeath: 6 })
    expect(delays('2013-01-01')).toEqual({ januaryDay: 15, daysAfterTransfer: 60, monthsAfterDeath: 6 })
    expect(textInForce(Cgian3_369, '2012-12-31')).toBeNull()
  })
  it('adds the 31 January the administration admits (BOI-TPS-TS-40, publication of 2020-06-24)', () => {
    const admitted = (asOf: string, year: number, event?: Event) => {
      const t = Cgian3_369.toleranceDeclarationAnnuelle(annual(asOf, year, event))
      return t.applicable ? isoDate(t.dateAdmise) : null
    }
    expect(isoDate(Cgian3_369.declarationAnnuelle(annual('2026-12-31', 2026)).dateLimite)).toBe('2027-01-15')
    expect(admitted('2026-12-31', 2026)).toBe('2027-01-31')
    expect(admitted('2026-12-31', 2026, { kind: 'transfer_or_end', date: '2026-12-01' })).toBe('2027-01-30')
    expect(admitted('2026-12-31', 2026, { kind: 'death', date: '2026-03-10' })).toBe('2026-09-10')
    expect(isoDate(Cgian3_369.declarationAnnuelle(annual('2020-06-23', 2019)).dateLimite)).toBe('2020-01-15')
    expect(admitted('2020-06-23', 2019)).toBeNull()
  })
  it('exempts from filing up to the franchise or the abattement', () => {
    const exempt = (annualTaxCents: number, abatementCents?: number) =>
      Cgian3_369.dispenseDepot({ ...on('2026-12-12'), taxeAnnuelleIn: money(annualTaxCents), franchiseIn: money(120_000), beneficieAbattementIn: abatementCents !== undefined, abattementIn: money(abatementCents ?? 0) }).dispense
    expect(exempt(120_000)).toBe(true)
    expect(exempt(120_001)).toBe(false)
    expect(exempt(2_425_600, 2_425_600)).toBe(true)
    expect(exempt(2_425_601, 2_425_600)).toBe(false)
    expect(exempt(2_425_600)).toBe(false)
  })
})

describe('csgMinimumWageFloor (CSS art. L136-1-2, II, 4°)', () => {
  const floor = (amountBeforeContributionCents: number, computedContributionCents: number, asOf = '2026-12-12') => {
    const r = Securite_sociale_l136_1_2.plancherSmic({ ...on(asOf), montantAvantContributionIn: money(amountBeforeContributionCents), contributionCalculeeIn: money(computedContributionCents), salaireMinimumIn: money(180_180) })
    return { dueCents: cents(r.contributionDue), netCents: cents(r.montantNet), maximumContributionCents: cents(r.contributionMaximale) }
  }
  it('leaves the contribution when the net stays above the SMIC', () => {
    expect(floor(250_000, 15_228)).toEqual({ dueCents: 15_228, netCents: 234_772, maximumContributionCents: 69_820 })
  })
  it('cuts the contribution to the part above the SMIC', () => {
    expect(floor(185_000, 11_269)).toMatchObject({ dueCents: 4_820, netCents: 180_180 })
    expect(floor(180_180, 10_975)).toMatchObject({ dueCents: 0, netCents: 180_180 })
    expect(floor(150_000, 9_137)).toMatchObject({ dueCents: 0, netCents: 150_000 })
  })
  it('handles amounts above 2^31 cents and cites the version', () => {
    expect(floor(2 ** 33, 2 ** 29).dueCents).toBe(2 ** 29)
    expect(textInForce(Securite_sociale_l136_1_2, '2026-12-12')?.text?.source).toBe('LEGIARTI000051289679')
    expect(textInForce(Securite_sociale_l136_1_2, '2019-01-01')).toMatchObject({ version: 'Securitesocialel13612_2018_09_01', text: { source: 'LEGIARTI000037065622' } })
    expect(textInForce(Securite_sociale_l136_1_2, '2023-06-30')?.version).toBe('Securitesocialel13612_2023_03_11')
  })
  it('has no rule before 1 September 2018', () => {
    expect(textInForce(Securite_sociale_l136_1_2, '2018-08-31')).toBeNull()
  })
})

describe('long-term capital gains (CGI art. 219, I, a to a sexies)', () => {
  const N = Cgi_219.NatureGain
  type Kind = keyof typeof N
  const rate = (kind: Kind, asOf = '2026-12-31') => {
    const r = Cgi_219.tauxPlusValueLongTerme({ ...on(asOf), natureIn: N[kind](UNIT) })
    return { longTermRegime: r.regimeLongTerme, rate: percentOf(r.taux), costShare: percentOf(r.tauxQuotePart) }
  }
  it('gives the rate of each kind of gain', () => {
    expect(rate('PartsDeCapitalRisque')).toEqual({ longTermRegime: true, rate: 15, costShare: 0 })
    expect(rate('FractionCapitalRisqueEligible')).toEqual({ longTermRegime: true, rate: 0, costShare: 0 })
    expect(rate('ResultatNetArticle238')).toMatchObject({ longTermRegime: true, rate: 10 })
    expect(rate('TitresPreponderanceImmobiliereCotes')).toMatchObject({ longTermRegime: true, rate: 19 })
    expect(rate('TitresAutorisationAudiovisuelle')).toMatchObject({ longTermRegime: true, rate: 25 })
    expect(rate('TitresDeParticipation')).toEqual({ longTermRegime: true, rate: 0, costShare: 12 })
  })
  it('puts the other gains outside the regime, at the normal rate', () => {
    for (const kind of ['TitresPrixDeRevientEleve', 'TitresPreponderanceImmobiliereNonCotes', 'TitresEtatNonCooperatif', 'AutreElementActif'] as const) {
      expect(rate(kind)).toEqual({ longTermRegime: false, rate: 25, costShare: 0 })
    }
  })
  it('cites the version of the closing day', () => {
    expect(textInForce(Cgi_219, '2026-02-20')).toMatchObject({ version: 'Cgi219_2023', text: { source: 'LEGIARTI000046868562' } })
    expect(textInForce(Cgi_219, '2026-02-21')).toMatchObject({ version: 'Cgi219_2026', text: { source: 'LEGIARTI000053542939' } })
    expect(textInForce(Cgi_219, '2022-12-31')).toBeNull()
  })

  /** grossGainsCents defaults to the net gain when positive. */
  const tax = (kind: Kind, netGainCents: number, grossGainsCents?: number) => {
    const r = Cgi_219.impositionPlusValueLongTerme({ ...on('2026-12-31'), natureIn: N[kind](UNIT), montantNetIn: money(netGainCents), plusValuesBrutesIn: money(grossGainsCents ?? Math.max(netGainCents, 0)) })
    return { longTermRegime: r.regimeLongTerme, rate: percentOf(r.taux), separateTaxCents: cents(r.impotSepare), costShareCents: cents(r.quotePartFraisEtCharges), normalRateBaseCents: cents(r.montantAuTauxNormal) }
  }
  it('taxes the net gain apart', () => {
    expect(tax('PartsDeCapitalRisque', 1_000_000)).toMatchObject({ separateTaxCents: 150_000, costShareCents: 0, normalRateBaseCents: 0 })
    expect(tax('ResultatNetArticle238', 12_345_678)).toMatchObject({ separateTaxCents: 1_234_568, rate: 10 })
    expect(tax('TitresPreponderanceImmobiliereCotes', 3_000_000_000)).toMatchObject({ separateTaxCents: 570_000_000 })
    expect(tax('PartsDeCapitalRisque', -1_000_000)).toMatchObject({ separateTaxCents: 0, normalRateBaseCents: 0 })
  })
  it('adds 12 % of the gross gains on titres de participation to the ordinary result', () => {
    expect(tax('TitresDeParticipation', 10_000_000)).toMatchObject({ separateTaxCents: 0, costShareCents: 1_200_000, normalRateBaseCents: 1_200_000 })
    expect(tax('TitresDeParticipation', -2_000_000, 10_000_000)).toMatchObject({ separateTaxCents: 0, costShareCents: 1_200_000 })
    expect(tax('TitresDeParticipation', -2_000_000)).toMatchObject({ costShareCents: 0 })
    expect(tax('TitresDeParticipation', 4_000_000_000, 5_000_000_000)).toMatchObject({ costShareCents: 600_000_000 })
  })
  it('leaves a gain outside the regime in the ordinary result', () => {
    expect(tax('AutreElementActif', 800_000)).toMatchObject({ longTermRegime: false, separateTaxCents: 0, normalRateBaseCents: 800_000, rate: 25 })
    expect(tax('AutreElementActif', -800_000).normalRateBaseCents).toBe(-800_000)
  })
})
