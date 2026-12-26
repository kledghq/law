import { describe, expect, it } from 'vitest'
import * as Ordonnance_2025_1247_49 from '../../src/modules/Ordonnance_2025_1247_49.js'
import { date, isoDate, textInForce } from '../../src/valeurs.js'

const entree = (day: string) => {
  const r = Ordonnance_2025_1247_49.entreeEnVigueur({ dateAppreciationIn: date(day) })
  return { entryIntoForce: isoDate(r.dateDEntreeEnVigueur), inForce: r.enVigueur }
}

describe('entry into force of the CIBS for VAT (ordonnance n° 2025-1247, art. 49)', () => {
  it('gives 1 September 2026 in the original wording', () => {
    expect(textInForce(Ordonnance_2025_1247_49, '2025-12-21')?.version).toBe('Ordonnance2025124749_2025_12_21')
    expect(entree('2025-12-21')).toEqual({ entryIntoForce: '2026-09-01', inForce: false })
    expect(entree('2026-07-28').entryIntoForce).toBe('2026-09-01')
  })
  it('gives 1 January 2027 from the wording of 29 July 2026', () => {
    expect(entree('2026-07-29')).toEqual({ entryIntoForce: '2027-01-01', inForce: false })
    expect(entree('2026-12-31').inForce).toBe(false)
    expect(entree('2027-01-01').inForce).toBe(true)
    expect(textInForce(Ordonnance_2025_1247_49, '2027-01-01')?.text?.source).toBe('LEGIARTI000054587047')
  })
  it('has no rule before the ordonnance', () => {
    expect(textInForce(Ordonnance_2025_1247_49, '2025-12-20')).toBeNull()
  })
})
