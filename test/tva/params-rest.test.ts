import { describe, expect, it } from 'vitest'
import * as Cgi_287 from '../../src/modules/Cgi_287.js'
import * as Cgi_293_b from '../../src/modules/Cgi_293_b.js'
import * as Cgi_293_d from '../../src/modules/Cgi_293_d.js'
import * as Cgi_293_e from '../../src/modules/Cgi_293_e.js'
import * as Cgian2_242_nonies_a from '../../src/modules/Cgian2_242_nonies_a.js'
import { cents, date, money, optional, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

describe('dispense of payment (CGI art. 293 B, I)', () => {
  it('dispenses a company under the franchise from 1 March 2025 to 31 December 2026', () => {
    expect(textInForce(Cgi_293_b, '2025-03-01')?.version).toBe('Cgi293B')
    expect(Cgi_293_b.dispensePaiement({ ...on('2025-03-01'), franchiseIn: true }).dispenseDuPaiement).toBe(true)
    expect(Cgi_293_b.dispensePaiement({ ...on('2026-12-31'), franchiseIn: false }).dispenseDuPaiement).toBe(false)
    expect(textInForce(Cgi_293_b, '2026-12-31')?.text?.source).toBe('LEGIARTI000052488142')
  })
  it('dispenses under the earlier versions from 31 March 2002, and has no rule before nor from 2027', () => {
    expect(textInForce(Cgi_293_b, '2025-02-28')?.version).toBe('Cgi293b2025_01_01')
    expect(Cgi_293_b.dispensePaiement({ ...on('2019-01-01'), franchiseIn: true }).dispenseDuPaiement).toBe(true)
    expect(Cgi_293_b.dispensePaiement({ ...on('2002-03-31'), franchiseIn: true }).dispenseDuPaiement).toBe(true)
    expect(textInForce(Cgi_293_b, '2002-03-30')).toBeNull()
    expect(textInForce(Cgi_293_b, '2027-01-01')).toBeNull()
  })
})

const consequences = (day: string, base: Cgi_293_e.BaseDeLaFranchise) => Cgi_293_e.consequencesFranchise({ ...on(day), baseIn: base })

describe('consequences of the franchise (CGI art. 293 E)', () => {
  it('bars deduction and VAT on invoices, and gives the mention of art. 293 B', () => {
    const r = consequences('2026-06-30', Cgi_293_e.BaseDeLaFranchise.Article293B(null))
    expect(r).toMatchObject({ deductionInterdite: true, taxeSurFactureInterdite: true, referenceArticle284DirectiveAdmise: true })
    // « TVA non applicable, article 293 B du CGI »
    expect(r.mention.tag).toBe('TvaNonApplicableArticle293B')
    // « TVA non applicable, article 293 B bis du CGI »
    expect(consequences('2025-01-01', Cgi_293_e.BaseDeLaFranchise.Article293BBis(null)).mention.tag).toBe('TvaNonApplicableArticle293BBis')
  })
  it('bars only deduction for the franchise of another member state', () => {
    const r = consequences('2026-06-30', Cgi_293_e.BaseDeLaFranchise.AutreEtatMembre(null))
    expect(r).toMatchObject({ deductionInterdite: true, taxeSurFactureInterdite: false })
    expect(r.mention.tag).toBe('AucuneMention')
  })
  it('holds the version of 31 March 1999, then that of 2025, and no rule before', () => {
    expect(textInForce(Cgi_293_e, '1999-03-30')).toBeNull()
    expect(textInForce(Cgi_293_e, '2024-12-31')?.version).toBe('Cgi293e1999_03_31')
    expect(textInForce(Cgi_293_e, '2025-01-01')?.version).toBe('Cgi293e2025_01_01')
  })
})

const operations = (o: Partial<Record<keyof Cgi_293_d.Operations, number>>): Cgi_293_d.Operations => ({
  taxables: money(o.taxables ?? 0),
  exonereesAvecDeduction: money(o.exonereesAvecDeduction ?? 0),
  exonerees262_263: money(o.exonerees262_263 ?? 0),
  exonerees262Ter: money(o.exonerees262Ter ?? 0),
  immobilieresFinancieres: money(o.immobilieresFinancieres ?? 0),
  cessionsBiensInvestissement: money(o.cessionsBiensInvestissement ?? 0),
})

describe('turnover compared with the franchise ceilings (CGI art. 293 D, I and II)', () => {
  it('adds the five categories without the disposals of capital goods', () => {
    expect(textInForce(Cgi_293_d, '2026-12-31')?.version).toBe('Cgi293d2025_03_01')
    const r = Cgi_293_d.chiffreAffairesDeReference({
      ...on('2026-12-31'),
      operationsIn: operations({ taxables: eur(60_000), exonereesAvecDeduction: eur(5_000), exonerees262_263: eur(3_000), exonerees262Ter: eur(2_000), immobilieresFinancieres: eur(1_000), cessionsBiensInvestissement: eur(4_000) }),
      chiffreAffairesAutresEtatsMembresIn: money(eur(7_000)),
    })
    expect(cents(r.chiffreAffairesFrance)).toBe(eur(67_000))
    expect(cents(r.chiffreAffairesUnion)).toBe(eur(74_000))
  })
  it('holds the wording of 1 January 2025 and amounts above 2^31 cents', () => {
    expect(textInForce(Cgi_293_d, '2025-01-01')?.version).toBe('Cgi293d2025_01_01')
    const r = Cgi_293_d.chiffreAffairesDeReference({ ...on('2025-01-01'), operationsIn: operations({ taxables: TWO_POW_31 }), chiffreAffairesAutresEtatsMembresIn: money(TWO_POW_31) })
    expect(cents(r.chiffreAffairesFrance)).toBe(TWO_POW_31)
    expect(cents(r.chiffreAffairesUnion)).toBe(2 * TWO_POW_31)
  })
  it('has no rule under the 2008 wording nor from 2027', () => {
    expect(textInForce(Cgi_293_d, '2024-12-31')?.version).toBe('Cgi293d2008_08_06')
    expect(textInForce(Cgi_293_d, '2027-01-01')).toBeNull()
  })
})

describe('mention "Autoliquidation" (CGI ann. II art. 242 nonies A, I, 13°)', () => {
  it('is due when the customer is liable', () => {
    expect(Cgian2_242_nonies_a.mentionAutoliquidation({ ...on('2026-03-02'), acquereurRedevableIn: true }).mentionAutoliquidation).toBe(true)
    expect(Cgian2_242_nonies_a.mentionAutoliquidation({ ...on('2013-04-26'), acquereurRedevableIn: false }).mentionAutoliquidation).toBe(false)
  })
  it('has no rule before 26 April 2013', () => {
    expect(textInForce(Cgian2_242_nonies_a, '2013-04-25')).toBeNull()
    expect(textInForce(Cgian2_242_nonies_a, '2013-04-26')?.version).toBe('Cgian2242noniesa2013_04_26')
  })
})

describe('option for monthly returns (CGI art. 287, 3 bis)', () => {
  it('lasts four quarters at least from 2027, no such option before', () => {
    expect(optional(Cgi_287.optionMensuelle(on('2027-01-01')).dureeMinimaleTrimestres)).toBe(4n)
    expect(optional(Cgi_287.optionMensuelle(on('2026-12-31')).dureeMinimaleTrimestres)).toBeNull()
  })
})
