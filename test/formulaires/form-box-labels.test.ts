import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { formBoxes, formBoxLabels, type LabelledTable } from '../../src/index.js'
import { FORM_BOX_LABEL_PARTS } from '../../src/api/formulaires/liasse-libelles.js'

const TABLES: LabelledTable[] = ['2050', '2051', '2052', '2053']

/** The lines printed on the form, as formulaires/ holds them, without the asterisks and with one space between words. */
function printed(table: LabelledTable, millesime: number): string {
  const text = readFileSync(new URL(`../../formulaires/dgfip/2050_liasse/${millesime}/article_${table}.catala_fr`, import.meta.url), 'utf8')
  const form = text.slice(text.indexOf('### Formulaire'), text.indexOf('### Notice'))
  return form.replace(/\*/g, ' ').replace(/[{}]/g, ' ').replace(/\s+/g, ' ')
}

describe('formBoxLabels', () => {
  it('labels every box formBoxes lists, in its order', () => {
    for (const millesime of [2025, 2026]) {
      for (const table of TABLES) {
        const b = formBoxes({ millesime, table })
        const l = formBoxLabels({ millesime, table })
        if (!b.available || !l.available) throw new Error('not available')
        expect(Object.keys(l.labels)).toEqual(b.boxes.map((x) => x.box))
      }
    }
  })

  it('takes each label from the lines of the form', () => {
    for (const millesime of [2025, 2026]) {
      for (const table of TABLES) {
        const form = printed(table, millesime)
        for (const [box, parts] of Object.entries(FORM_BOX_LABEL_PARTS[table][millesime])) {
          for (const part of parts) expect(form.includes(part), `${table} ${millesime} ${box}: ${part}`).toBe(true)
        }
      }
    }
  })

  it('gives the label printed on the line', () => {
    const r = formBoxLabels({ millesime: 2026, table: '2052' })
    if (!r.available) throw new Error('not available')
    expect(r.labels.FL).toBe("Chiffres d'affaires nets")
    expect(r.labels.FD).toBe('Production vendue – Biens')
    expect(r.labels.GA).toBe('Sur immobilisations – dotations aux amortissements')
    expect(r.labels.FZ).toBe('Cotisations sociales')
    expect(r.sources[0].url).toContain('2050-liasse_5320.pdf')
    const o = formBoxLabels({ millesime: 2025, table: '2052' })
    if (!o.available) throw new Error('not available')
    expect(o.labels.FZ).toBe('Charges sociales')
    expect(o.labels.GB).toBe('Sur immobilisations – dotations aux provisions')
    const p = formBoxLabels({ millesime: 2026, table: '2051' })
    if (!p.available) throw new Error('not available')
    expect(p.labels.DC).toBe('Écarts de réévaluation')
    expect(p.labels.EK).toBe("dont écart d'équivalence")
    expect(p.labels.DI).toBe("RÉSULTAT DE L'EXERCICE (bénéfice ou perte)")
    const a = formBoxLabels({ millesime: 2026, table: '2050' })
    if (!a.available) throw new Error('not available')
    expect(a.labels.AA).toBe('Capital souscrit non appelé')
    expect([a.labels.AB, a.labels.AC]).toEqual(["Frais d'établissement", "Frais d'établissement"])
    const e = formBoxLabels({ millesime: 2026, table: '2053' })
    if (!e.available) throw new Error('not available')
    expect(e.labels.HN).toBe('5 – BÉNÉFICE OU PERTE (Total des produits – Total des charges)')
  })

  it('has no labels for a millésime not held, and refuses another table', () => {
    expect(formBoxLabels({ millesime: 2024, table: '2052' })).toEqual({ available: false, millesime: 2024 })
    expect(() => formBoxLabels({ millesime: 2026, table: '2033-B' as LabelledTable })).toThrow(RangeError)
  })
})
