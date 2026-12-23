import { describe, expect, it } from 'vitest'
import { fecCharacterSet, fecPairedFields } from '../../src/index.js'

describe('FEC character sets (LPF art. A47 A-1, XII 1°)', () => {
  it('allows ASCII, ISO 8859-15 and UTF-8, not EBCDIC', () => {
    for (const cs of ['ascii', 'iso8859-15', 'utf8'] as const) expect(fecCharacterSet({ asOf: '2026-05-01', characterSet: cs })).toMatchObject({ applicable: true, allowed: true })
    expect(fecCharacterSet({ asOf: '2026-05-01', characterSet: 'ebcdic' })).toMatchObject({ allowed: false })
    expect(fecCharacterSet({ asOf: '2026-05-01', characterSet: 'other' })).toMatchObject({ allowed: false })
  })

  it('has no rule before the first version held', () => {
    expect(fecCharacterSet({ asOf: '2013-08-01', characterSet: 'utf8' })).toEqual({ applicable: false, asOf: '2013-08-01' })
    expect(fecCharacterSet({ asOf: '2013-08-02', characterSet: 'utf8' }).applicable).toBe(true)
  })
})

describe('FEC paired fields (VII 1°)', () => {
  it('reports a field filled without its pair', () => {
    expect(fecPairedFields({ asOf: '2026-05-01', fields: { compAuxNum: true, compAuxLib: true, ecritureLet: true, dateLet: true } })).toMatchObject({ conforming: true, unpaired: [] })
    expect(fecPairedFields({ asOf: '2026-05-01', fields: { ecritureLet: true, idevise: true } })).toMatchObject({ conforming: false, unpaired: ['EcritureLet', 'Idevise'] })
    expect(fecPairedFields({ asOf: '2013-08-01', fields: {} }).applicable).toBe(false)
  })
})
