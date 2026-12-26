import { describe, expect, it } from 'vitest'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Pcg2019_932_1 from '../../src/modules/Pcg2019_932_1.js'
import { PCG_2019_ACCOUNT_LIST, PCG_ACCOUNT_LIST, PCG_OPTIONAL_ACCOUNTS } from '../../src/plan-comptable.js'
import { date, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const LABELS_2019 = new Map(PCG_2019_ACCOUNT_LIST.map((a) => [a.account, a.label]))

describe('minimal plan of accounts (PCG art. 1121-1, accounts in italics optional)', () => {
  it('splits the list into the minimal plan and the optional accounts, in the order of the text', () => {
    const p = Pcg_1121_1.planDeComptes(on('2026-01-01'))
    expect(p.planMinimal.length + p.comptesEnItaliques.length).toBe(PCG_ACCOUNT_LIST.length)
    expect(p.comptesEnItaliques.map(String)).toEqual(PCG_ACCOUNT_LIST.map(([n]) => n).filter((n) => PCG_OPTIONAL_ACCOUNTS.has(n)))
    expect(p.planMinimal.map(String)).toContain('512')
    expect(p.comptesEnItaliques.map(String)).toContain('102')
  })

  it('tells an optional account from one of the minimal plan', () => {
    const compte = (n: bigint) => Pcg_1121_1.compteDuPlan({ ...on('2025-01-01'), numeroIn: n })
    expect(compte(102n)).toMatchObject({ dansLaListe: true, facultatif: true, duPlanMinimal: false })
    expect(compte(1061n)).toMatchObject({ facultatif: false, duPlanMinimal: true })
    expect(compte(472n).facultatif).toBe(true)
    expect(compte(51201n)).toMatchObject({ dansLaListe: false, facultatif: false, duPlanMinimal: false })
  })

  it('has no rule before fiscal years opened in 2025', () => {
    expect(textInForce(Pcg_1121_1, '2024-12-31')).toBeNull()
    expect(textInForce(Pcg_1121_1, '2025-01-01')?.version).toBe('Consolidation2026')
  })
})

describe('list of accounts before 2025 (PCG art. 932-1, consolidation of 1 January 2019)', () => {
  const systeme = { abridged: Pcg2019_932_1.Systeme.Abrege(null), base: Pcg2019_932_1.Systeme.DeBase(null), developed: Pcg2019_932_1.Systeme.Developpe(null) }
  const list = (day: string, s: keyof typeof systeme) => Pcg2019_932_1.planDeComptes({ ...on(day), systemeIn: systeme[s] })
  const compte = (n: bigint, day: string) => Pcg2019_932_1.compteDuPlan({ ...on(day), numeroIn: n })

  it('gives the three systems', () => {
    const at = (s: keyof typeof systeme) => list('2024-01-01', s).comptesDuSysteme.map(String)
    expect(at('abridged')).toHaveLength(100)
    expect(at('base')).toHaveLength(461)
    expect(at('developed')).toHaveLength(990)
    expect(at('developed')).toEqual(PCG_2019_ACCOUNT_LIST.map((a) => a.account))
    expect(at('abridged')[0]).toBe('101')
    expect(LABELS_2019.get('101')).toBe('Capital')
  })

  it('inserts 4786, 4787 and 524 from 2021 (règlement ANC n° 2020-05, art. 6)', () => {
    expect(list('2020-12-31', 'developed').comptesDuSysteme).toHaveLength(987)
    expect(compte(524n, '2020-12-31').dansLeSystemeDeveloppe).toBe(false)
    expect(compte(524n, '2021-01-01')).toMatchObject({ dansLeSystemeDeBase: false, dansLeSystemeDeveloppe: true })
    expect(LABELS_2019.get('524')).toBe('Jetons empruntés')
    expect(textInForce(Pcg2019_932_1, '2021-01-01')?.version).toBe('Reglement2020_05')
  })

  it('tells the systems of an account', () => {
    expect(compte(101n, '2019-01-01')).toMatchObject({ dansLeSystemeAbrege: true, dansLeSystemeDeBase: true, dansLeSystemeDeveloppe: true })
    expect(compte(1062n, '2019-01-01')).toMatchObject({ dansLeSystemeAbrege: false, dansLeSystemeDeBase: true })
    expect(compte(6714n, '2024-12-31')).toMatchObject({ dansLeSystemeDeBase: false, dansLeSystemeDeveloppe: true })
    expect(LABELS_2019.get('6714')).toBe("Créances devenues irrécouvrables dans l'exercice")
  })

  it('applies from 2019 to 2024 only', () => {
    expect(compte(101n, '2018-12-31').applicable).toBe(false)
    expect(compte(101n, '2025-01-01').applicable).toBe(false)
    expect(list('2025-01-01', 'base').applicable).toBe(false)
    expect(textInForce(Pcg2019_932_1, '2018-12-31')).toBeNull()
    expect(textInForce(Pcg2019_932_1, '2025-01-01')).toBeNull()
  })
})
