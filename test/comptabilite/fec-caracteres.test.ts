import { describe, expect, it } from 'vitest'
import * as Fec from '../../src/modules/Lpf_a47_a_1.js'
import { date, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('FEC character sets (LPF art. A47 A-1, XII 1°)', () => {
  it('allows ASCII, ISO 8859-15 and UTF-8, not EBCDIC', () => {
    for (const jeu of [Fec.JeuDeCaracteres.Ascii(null), Fec.JeuDeCaracteres.Iso8859_15(null), Fec.JeuDeCaracteres.Utf8(null)]) {
      expect(Fec.codageDesCaracteres({ ...on('2026-05-01'), jeuIn: jeu }).admis).toBe(true)
    }
    expect(Fec.codageDesCaracteres({ ...on('2026-05-01'), jeuIn: Fec.JeuDeCaracteres.Ebcdic(null) }).admis).toBe(false)
    expect(Fec.codageDesCaracteres({ ...on('2026-05-01'), jeuIn: Fec.JeuDeCaracteres.AutreJeu(null) }).admis).toBe(false)
  })

  it('has no rule before the first version held', () => {
    expect(textInForce(Fec, '2013-08-01')).toBeNull()
    expect(textInForce(Fec, '2013-08-02')?.version).toBe('Lpfa47a1_2013_08_02')
  })
})

describe('FEC paired fields (VII 1°)', () => {
  const none = { compAuxNum: false, compAuxLib: false, ecritureLet: false, dateLet: false, montantdevise: false, idevise: false }

  it('reports a field filled without its pair', () => {
    const ok = Fec.zonesLiees({ ...on('2026-05-01'), zonesIn: { ...none, compAuxNum: true, compAuxLib: true, ecritureLet: true, dateLet: true } })
    expect(ok.conforme).toBe(true)
    expect(ok.zonesSeules).toEqual([])
    const bad = Fec.zonesLiees({ ...on('2026-05-01'), zonesIn: { ...none, ecritureLet: true, idevise: true } })
    expect(bad.conforme).toBe(false)
    expect(bad.zonesSeules.map((c) => c.tag)).toEqual(['EcritureLet', 'Idevise'])
  })
})
