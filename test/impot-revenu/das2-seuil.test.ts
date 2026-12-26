import { describe, expect, it } from 'vitest'
import * as Cgi_240 from '../../src/modules/Cgi_240.js'
import { cents, integer, money } from '../../src/valeurs.js'

const threshold = (paymentYear: number, paid: number) => Cgi_240.seuilDoctrinal({ anneeDeVersementIn: integer(paymentYear), sommesVerseesIn: money(paid) })

describe('Cgi_240.seuilDoctrinal (BOI-BIC-DECLA-30-70-20, § 140)', () => {
  it('declares sums above 2 400 € from the 2024 income', () => {
    const r = threshold(2026, 240_000)
    expect(cents(r.seuil)).toBe(240_000)
    expect(r.aDeclarer).toBe(false)
    expect(threshold(2026, 240_001).aDeclarer).toBe(true)
  })
  it('used 1 200 € before', () => {
    const r = threshold(2023, 200_000)
    expect(cents(r.seuil)).toBe(120_000)
    expect(r.aDeclarer).toBe(true)
  })
})
