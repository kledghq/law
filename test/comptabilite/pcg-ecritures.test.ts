import { describe, expect, it } from 'vitest'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Pcg_1211_13 from '../../src/modules/Pcg_1211_13.js'
import * as Pcg_1221_65 from '../../src/modules/Pcg_1221_65.js'
import * as Pcg_1221_67 from '../../src/modules/Pcg_1221_67.js'
import * as Pcg_1221_68 from '../../src/modules/Pcg_1221_68.js'
import { PCG_ACCOUNT_LIST } from '../../src/plan-comptable.js'
import { cents, date, int, money, optional } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const LABELS = new Map(PCG_ACCOUNT_LIST)

describe('credited account of an impairment or provision (PCG art. 1221-68)', () => {
  it('follows the item', () => {
    const credited = (objet: Pcg_1221_68.ObjetDeLaDotation) => int(Pcg_1221_68.compteCredite({ objetIn: objet }).compte)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.ProvisionPourRisques(null))).toBe(151)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.ProvisionPourCharges(null))).toBe(152)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.DepreciationDesImmobilisations(null))).toBe(29)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.DepreciationDesStocks(null))).toBe(39)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.DepreciationDesComptesDeTiers(null))).toBe(49)
    expect(credited(Pcg_1221_68.ObjetDeLaDotation.DepreciationDesComptesFinanciers(null))).toBe(59)
  })
})

describe('exceptional charges (PCG art. 1221-67) and bad debts not habitual (art. 1221-65)', () => {
  const charge = (exceptional: boolean, distinguishedWhenBooked: boolean) => Pcg_1221_67.chargeExceptionnelle({ exceptionnelleIn: exceptional, distingueeALEcritureIn: distinguishedWhenBooked })

  it('debits 678, reclassified at year end when not told at booking', () => {
    const r = charge(true, true)
    expect(optional(r.compte)).toBe(678n)
    expect(r.reclassementEnFinDExercice).toBe(false)
    expect(int(Pcg_1221_67.chargeSurExerciceAnterieur({}).compteEnCoursDePeriode)).toBe(672)
    expect(charge(true, false).reclassementEnFinDExercice).toBe(true)
    expect(optional(charge(false, false).compte)).toBeNull()
  })

  it('sends a bad debt that is not habitual to 678 only when exceptional', () => {
    // Not habitual: no subdivision of 654 (art. 1221-65); an exceptional charge goes to 678 (art. 1221-67).
    const notHabitual = Pcg_1221_65.perteSurCreance({ caractereHabituelIn: false, creanceDeLExerciceIn: true })
    expect(notHabitual.auCompte654).toBe(false)
    expect(optional(notHabitual.subdivision)).toBeNull()
    expect(optional(charge(true, true).compte)).toBe(678n)
    expect(optional(charge(false, true).compte)).toBeNull()
    const habitual = Pcg_1221_65.perteSurCreance({ caractereHabituelIn: true, creanceDeLExerciceIn: true })
    expect(habitual.auCompte654).toBe(true)
    expect(optional(habitual.subdivision)).toBe(6541n)
  })

  it('gives the same accounts in one scope (art. 1221-65 and 1221-67)', () => {
    const loss = (caractereHabituelIn: boolean, exceptionnelleIn: boolean) => optional(Pcg_1221_67.compteDeLaPerte({ caractereHabituelIn, exceptionnelleIn, creanceDeLExerciceIn: true }).compte)
    expect(loss(false, true)).toBe(678n)
    expect(loss(false, false)).toBeNull()
    expect(loss(true, true)).toBe(6541n)
  })
})

describe('investment grants (PCG art. 1211-13)', () => {
  it('credits 131, then debits 139 and credits 747 for each share', () => {
    expect(int(Pcg_1211_13.octroi({}).compteCredite)).toBe(131)
    const r = Pcg_1211_13.reprise({ quotePartIn: money(200_000) })
    expect(int(r.compteDebite)).toBe(139)
    expect(int(r.compteCredite)).toBe(747)
    expect(cents(r.montant)).toBe(200_000)
  })

  it('names the heading 13, whose accounts in the list are 131 and 139 (no 138 since fiscal years opened in 2025)', () => {
    const heading = Pcg_1211_13.octroi({}).rubrique
    expect(int(heading)).toBe(13)
    expect(LABELS.get(String(heading))).toBe("Subventions d'investissement")
    expect(cents(Pcg_1211_13.reprise({ quotePartIn: money(TWO_POW_31 + 1) }).montant)).toBe(TWO_POW_31 + 1)
    for (const day of ['2025-01-01', '2026-12-13']) {
      const r = Pcg_1121_1.compteDuPlan({ dateAppreciationIn: date(day), numeroIn: 138n })
      expect(r.applicable).toBe(true)
      expect(r.dansLaListe).toBe(false)
    }
  })

  it('closes 131 against 139 when they are equal, amounts above 2^31 cents', () => {
    const big = TWO_POW_31 * 3
    const closed = Pcg_1211_13.solde({ credit131In: money(big), debit139In: money(big) })
    expect(closed.soldes).toBe(true)
    expect(cents(closed.montant)).toBe(big)
    const open = Pcg_1211_13.solde({ credit131In: money(1_000_000), debit139In: money(800_000) })
    expect(open.soldes).toBe(false)
    expect(cents(open.montant)).toBe(0)
  })
})
