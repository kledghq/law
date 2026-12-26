import { describe, expect, it } from 'vitest'
import * as Pcg_1111_1 from '../../src/modules/Pcg_1111_1.js'
import * as Pcg_1231_80 from '../../src/modules/Pcg_1231_80.js'
import * as Pcg_1231_88 from '../../src/modules/Pcg_1231_88.js'
import * as Pcg_1231_89 from '../../src/modules/Pcg_1231_89.js'
import { PCG_ACCOUNT_LIST, PCG_CLASS_8_ACCOUNTS, PCG_CLASS_8_NAME, PCG_CLASSES } from '../../src/plan-comptable.js'
import { date, int, optional, textInForce, type Option } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const num = (o: Option<bigint>) => {
  const v = optional(o)
  return v === null ? null : String(v)
}

describe('class 8 accounts (PCG art. 1231-80, 1231-88, 1231-89)', () => {
  it('lists the commitments accounts, 88, 890 and 891', () => {
    const c = Pcg_1231_80.comptesDEngagements(on('2025-01-01'))
    expect(c.applicable).toBe(true)
    expect(c.comptes.map(String)).toEqual(['80', '801', '8011', '8014', '8016', '80161', '80165', '8018', '802', '8021', '8024', '8026', '80261', '80265', '8028', '809', '8091', '8092'])
    expect(num(Pcg_1231_88.compte(on('2025-01-01')).compte)).toBe('88')
    const b = Pcg_1231_89.comptes(on('2025-01-01'))
    expect(num(b.bilanDOuverture)).toBe('890')
    expect(num(b.bilanDeCloture)).toBe('891')
  })

  it('names class 8 and account 89 (art. 1111-1, 1231-89) on the first day, and today', () => {
    // Class 8: « COMPTES SPECIAUX » (art. 1111-1).
    expect(optional(Pcg_1111_1.classeDeCompte({ classeIn: 8n }).comptes)?.tag).toBe('Speciaux')
    for (const day of ['2025-01-01', '2026-12-13']) expect(num(Pcg_1231_89.comptes(on(day)).compteBilan)).toBe('89')
  })

  it('gives the counterpart of a commitment and the accounts of a discounted bill', () => {
    const given = Pcg_1231_80.contrepartie({ ...on('2026-01-01'), engagementIn: Pcg_1231_80.Engagement.Donne(null) })
    expect(int(given.compteDeLEngagement)).toBe(801)
    expect(int(given.compteDeContrepartie)).toBe(8091)
    expect(int(Pcg_1231_80.contrepartie({ ...on('2026-01-01'), engagementIn: Pcg_1231_80.Engagement.Recu(null) }).compteDeContrepartie)).toBe(8092)
    const e = Pcg_1231_80.escompteDEffets(on('2026-01-01'))
    expect(int(e.compteDebite)).toBe(8024)
    expect(int(e.compteCredite)).toBe(8014)
  })

  it('has no rule before fiscal years opened in 2025', () => {
    expect(textInForce(Pcg_1231_80, '2024-12-31')).toBeNull()
    expect(textInForce(Pcg_1231_80, '2025-01-01')?.version).toBe('Consolidation2026')
    expect(Pcg_1231_80.comptesDEngagements(on('2024-12-31')).applicable).toBe(false)
    expect(Pcg_1231_80.escompteDEffets(on('2024-12-31')).applicable).toBe(false)
  })

  it('labels each class 8 account the modules name, as the articles do (plan-comptable)', () => {
    const day = on('2026-01-01')
    const labels = new Map(PCG_CLASS_8_ACCOUNTS)
    const numbers = [
      ...Pcg_1231_80.comptesDEngagements(day).comptes.map(String),
      num(Pcg_1231_88.compte(day).compte),
      num(Pcg_1231_89.comptes(day).compteBilan),
      num(Pcg_1231_89.comptes(day).bilanDOuverture),
      num(Pcg_1231_89.comptes(day).bilanDeCloture),
    ]
    expect(PCG_CLASS_8_ACCOUNTS.map(([n]) => n)).toEqual(numbers)
    expect(PCG_CLASS_8_NAME).toBe('COMPTES SPECIAUX')
    expect(labels.get('80')).toBe('Engagements')
    expect(labels.get('801')).toBe("Engagements donnés par l'entité")
    expect(labels.get('8018')).toBe('Autres engagements donnés')
    expect(labels.get('8024')).toBe('Créances escomptées non échues')
    expect(labels.get('8091')).toBe('Contrepartie 801')
    expect(labels.get('88')).toBe("Résultat en instance d'affectation")
    expect(labels.get('89')).toBe('Bilan')
    expect(labels.get('890')).toBe("Bilan d'ouverture")
    expect(labels.get('891')).toBe('Bilan de clôture')
    // The list of art. 1121-1 holds no class 8.
    expect(PCG_CLASSES.has(8)).toBe(false)
    expect(PCG_ACCOUNT_LIST.some(([n]) => n.startsWith('8'))).toBe(false)
  })
})
