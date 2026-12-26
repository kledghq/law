import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as T2050_25 from '../../src/modules/F2050_2025_2050.js'
import * as T2051_25 from '../../src/modules/F2050_2025_2051.js'
import * as T2052_25 from '../../src/modules/F2050_2025_2052.js'
import * as T2053_25 from '../../src/modules/F2050_2025_2053.js'
import * as T2050 from '../../src/modules/F2050_2026_2050.js'
import * as T2051 from '../../src/modules/F2050_2026_2051.js'
import * as T2052 from '../../src/modules/F2050_2026_2052.js'
import * as T2053 from '../../src/modules/F2050_2026_2053.js'

type Table = '2050' | '2051' | '2052' | '2053'
const MODULES = {
  2025: { '2050': T2050_25, '2051': T2051_25, '2052': T2052_25, '2053': T2053_25 },
  2026: { '2050': T2050, '2051': T2051, '2052': T2052, '2053': T2053 },
} as const

/** The lines printed on the form, as formulaires/ holds them, without the asterisks and with one space between words. */
function printed(table: Table, millesime: number): string {
  const text = readFileSync(new URL(`../../formulaires/dgfip/2050_liasse/${millesime}/article_${table}.catala_fr`, import.meta.url), 'utf8')
  const form = text.slice(text.indexOf('### Formulaire'), text.indexOf('### Notice'))
  return form.replace(/\*/g, ' ').replace(/[{}]/g, ' ').replace(/\s+/g, ' ')
}

/**
 * The label printed on the line of a box (2050-LIASSE, cerfa n° 15949*07 and 15949*08): a line that continues a heading
 * printed with it starts with the heading (FD: « Production vendue – Biens »).
 */
const LABELS: [Table, 2025 | 2026, string, string][] = [
  ['2052', 2026, 'FL', "Chiffres d'affaires nets"],
  ['2052', 2026, 'FD', 'Production vendue – Biens'],
  ['2052', 2026, 'GA', 'Sur immobilisations – dotations aux amortissements'],
  ['2052', 2026, 'FZ', 'Cotisations sociales'],
  ['2052', 2025, 'FZ', 'Charges sociales'],
  ['2052', 2025, 'GB', 'Sur immobilisations – dotations aux provisions'],
  ['2051', 2026, 'DC', 'Écarts de réévaluation'],
  ['2051', 2026, 'EK', "dont écart d'équivalence"],
  ['2051', 2026, 'DI', "RÉSULTAT DE L'EXERCICE (bénéfice ou perte)"],
  ['2050', 2026, 'AA', 'Capital souscrit non appelé'],
  ['2050', 2026, 'AB', "Frais d'établissement"],
  ['2050', 2026, 'AC', "Frais d'établissement"],
  ['2053', 2026, 'HN', '5 – BÉNÉFICE OU PERTE (Total des produits – Total des charges)'],
]

describe('the labels of the boxes of the 2050-SD to 2053-SD', () => {
  it.each(LABELS)('%s %i: %s is « %s », as the form prints it', (table, millesime, box, label) => {
    const boxes = MODULES[millesime][table].casesDuTableau({}).cases.map((c) => c.caseDuTableau.tag.replace(/^Case/, ''))
    expect(boxes).toContain(box)
    const form = printed(table, millesime)
    // The heading and the line are printed apart; the label of HN carries its own dashes.
    const parts = box === 'HN' ? [label] : label.split(' – ')
    for (const part of parts) expect(form.includes(part), `${table} ${millesime} ${box}: ${part}`).toBe(true)
  })
})
