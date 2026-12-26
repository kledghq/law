import { describe, expect, it } from 'vitest'
import * as Cgi_223_a from '../../src/modules/Cgi_223_a.js'
import * as Cgian3_46_quater_0_zf from '../../src/modules/Cgian3_46_quater_0_zf.js'
import { date, decimal, decimalOf, textInForce } from '../../src/valeurs.js'

function indirect(asOf: string, chains: number[][], directShare = 0, parentCapital = false) {
  const r = Cgian3_46_quater_0_zf.detentionIndirecte({
    dateAppreciationIn: date(asOf),
    detentionDirecteIn: decimal(directShare),
    chainesIn: chains.map((c) => ({ taux: c.map((t) => decimal(t)) })),
    capitalDeLaSocieteMereIn: parentCapital,
  })
  return { holdingRate: decimalOf(r.tauxDeDetention), thresholdMet: r.seuilAtteint }
}

describe('indirect holding of a tax group (CGI ann. III art. 46 quater-0 ZF)', () => {
  it('counts an intermediate company held at 95 % as held in full', () => {
    expect(indirect('2026-12-31', [[0.96, 0.96]])).toEqual({ holdingRate: 0.96, thresholdMet: true })
    expect(indirect('2026-12-31', [[0.94, 0.99]])).toEqual({ holdingRate: 0.9306, thresholdMet: false })
  })

  it('adds the direct share and the chains', () => {
    expect(indirect('2026-12-31', [[0.95, 0.5]], 0.5).holdingRate).toBe(1)
    expect(textInForce(Cgian3_46_quater_0_zf, '2026-12-31')?.text?.source).toBe('LEGIARTI000031391602')
  })

  it('multiplies the rates for the capital of the parent since 2015-10-29', () => {
    expect(indirect('2026-12-31', [[0.96, 0.99]], 0, true).holdingRate).toBeCloseTo(0.9504, 10)
    expect(indirect('2015-10-28', [[0.96, 0.99]], 0, true).holdingRate).toBe(0.99)
  })

  it('has no rule before 2012-11-16', () => {
    expect(textInForce(Cgian3_46_quater_0_zf, '2012-11-15')).toBeNull()
  })
})

describe('exercice of a member of the group (CGI art. 223 A, I and III)', () => {
  const same = { asOf: '2026-12-31', subjectToCorporateTax: true, opening: '2026-01-01', closing: '2026-12-31', parentOpening: '2026-01-01', parentClosing: '2026-12-31', exceptionAlreadyUsed: false }
  const member = (i: typeof same) =>
    Cgi_223_a.exercicesDuGroupe({
      dateAppreciationIn: date(i.asOf),
      soumiseALImpotSurLesSocietesIn: i.subjectToCorporateTax,
      ouvertureIn: date(i.opening),
      clotureIn: date(i.closing),
      ouvertureSocieteMereIn: date(i.parentOpening),
      clotureSocieteMereIn: date(i.parentClosing),
      exceptionDejaUtiliseeIn: i.exceptionAlreadyUsed,
    })

  it('needs the same twelve-month exercice as the parent', () => {
    expect(member(same).exerciceConforme).toBe(true)
    expect(member({ ...same, parentOpening: '2025-07-01', parentClosing: '2026-06-30' }).exerciceConforme).toBe(false)
    expect(member({ ...same, subjectToCorporateTax: false }).exerciceConforme).toBe(false)
  })

  it('admits another length once per option', () => {
    const short = { ...same, asOf: '2026-09-30', closing: '2026-09-30', parentClosing: '2026-09-30' }
    expect(member(short).douzeMois).toBe(false)
    expect(member(short).exerciceConforme).toBe(true)
    expect(member({ ...short, exceptionAlreadyUsed: true }).exerciceConforme).toBe(false)
  })
})
