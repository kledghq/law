import { describe, expect, it } from 'vitest'
import * as C33_25 from '../../src/modules/F2033_2025_2033_c.js'
import * as C33 from '../../src/modules/F2033_2026_2033_c.js'
import * as T2054_25 from '../../src/modules/F2050_2025_2054.js'
import * as T2055_25 from '../../src/modules/F2050_2025_2055.js'
import * as T2054 from '../../src/modules/F2050_2026_2054.js'
import * as T2055 from '../../src/modules/F2050_2026_2055.js'
import { UNIT } from '../../src/valeurs.js'

const MODULES = { 2025: { T2054: T2054_25, T2055: T2055_25, C33: C33_25 }, 2026: { T2054, T2055, C33 } } as const

/** The boxes of each line of a table, by column, from the scope that gives the box of a poste and a column. */
function tableLines<P, C>(postes: Record<string, (v: typeof UNIT) => P>, colonnes: Record<string, (v: typeof UNIT) => C>, boxOf: (p: P, c: C) => string) {
  return Object.entries(postes).map(([line, p]) => ({ line, boxes: Object.fromEntries(Object.entries(colonnes).map(([column, c]) => [column, boxOf(p(UNIT), c(UNIT))])) }))
}
const caseOf = (c: { tag: string }) => c.tag.replace(/^Case/, '')
const pad = (n: bigint) => String(n).padStart(3, '0')

describe('the boxes of each line of the 2054-SD, the 2055-SD and the 2033-C-SD', () => {
  it.each([2025, 2026] as const)('gives the boxes of each line, millésime %i', (millesime) => {
    const { T2054: t54, T2055: t55, C33: c33 } = MODULES[millesime]
    const l2054 = tableLines(t54.PosteDuTableau, t54.ColonneDuTableau, (p, c) => caseOf(t54.caseDuPoste({ posteIn: p, colonneIn: c }).case__1))
    expect(l2054).toHaveLength(20)
    expect(l2054[0]).toEqual({ line: 'FraisDEtablissement', boxes: { Debut: 'CZ', Reevaluations: 'D8', Augmentations: 'D9', Virements: 'IN', Cessions: 'C0', Fin: 'D0', ValeurDOrigine: 'D7' } })
    expect(l2054.find((l) => l.line === 'TotalGeneral')?.boxes.ValeurDOrigine).toBe('0M')
    const l2055 = tableLines(t55.PosteDuCadreA, t55.ColonneDuCadreA, (p, c) => caseOf(t55.caseDuPoste({ posteIn: p, colonneIn: c }).case__1))
    expect(l2055.find((l) => l.line === 'FondsCommercial')?.boxes).toEqual({ Debut: 'RE', Dotations: 'RF', Diminutions: 'RI', Fin: 'RJ' })
    const assets = tableLines(c33.PosteDesImmobilisations, c33.ColonneDuCadre, (p, c) => pad(c33.caseDesImmobilisations({ posteIn: p, colonneIn: c }).code))
    expect(assets.find((l) => l.line === 'Financieres')?.boxes).toEqual({ Debut: '480', Augmentations: '482', Diminutions: '484', Fin: '486' })
    const depreciation = tableLines(c33.PosteDesAmortissements, c33.ColonneDuCadre, (p, c) => pad(c33.caseDesAmortissements({ posteIn: p, colonneIn: c }).code))
    expect(depreciation.find((l) => l.line === 'FondsCommercial')?.boxes).toEqual({ Debut: '495', Augmentations: '497', Diminutions: '498', Fin: '499' })
  })
})
