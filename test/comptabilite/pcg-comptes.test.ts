import { describe, expect, it } from 'vitest'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Pcg_1131_1 from '../../src/modules/Pcg_1131_1.js'
import * as Pcg_1211_10 from '../../src/modules/Pcg_1211_10.js'
import * as Pcg_1211_12 from '../../src/modules/Pcg_1211_12.js'
import * as Pcg_1212_28 from '../../src/modules/Pcg_1212_28.js'
import * as Pcg_1214_40 from '../../src/modules/Pcg_1214_40.js'
import * as Pcg_1214_41 from '../../src/modules/Pcg_1214_41.js'
import * as Pcg_1214_44 from '../../src/modules/Pcg_1214_44.js'
import * as Pcg_1214_45 from '../../src/modules/Pcg_1214_45.js'
import * as Pcg_1214_46 from '../../src/modules/Pcg_1214_46.js'
import * as Pcg_1215_51 from '../../src/modules/Pcg_1215_51.js'
import * as Pcg_1221_65 from '../../src/modules/Pcg_1221_65.js'
import * as Pcg_1221_68 from '../../src/modules/Pcg_1221_68.js'
import * as Pcg_1222_75 from '../../src/modules/Pcg_1222_75.js'
import * as Pcg_1222_78 from '../../src/modules/Pcg_1222_78.js'
import * as Pcg_420_8 from '../../src/modules/Pcg_420_8.js'
import * as Pcg2019_932_1 from '../../src/modules/Pcg2019_932_1.js'
import * as Pcg2019_944_40 from '../../src/modules/Pcg2019_944_40.js'
import * as Pcg2019_944_41 from '../../src/modules/Pcg2019_944_41.js'
import { PCG_ACCOUNT_LIST, PCG_CLASSES } from '../../src/plan-comptable.js'
import { cents, date, int, money, optional, textInForce, type Option } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const LABELS = new Map(PCG_ACCOUNT_LIST)
const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** An optional account number as a string, or null. */
const opt = (o: Option<bigint>) => {
  const v = optional(o)
  return v === null ? null : String(v)
}
/** An optional side (Debit, Credit) as its tag, or null. */
const side = (o: Option<{ tag: string }>) => optional(o)?.tag ?? null

/**
 * An account number under art. 1131-1: in the list, the account it
 * subdivides (the longest of its leading digits in the list), and whether
 * the entity may open it. The number and its leading digits are the input.
 */
function compte(number: string, day = '2026-01-01') {
  const digits = /^\d*/.exec(number)?.[0] ?? ''
  const numeric = /^[1-9]\d*$/.test(number)
  const starts: bigint[] = []
  for (let k = numeric ? digits.length - 1 : digits.length; k >= 2; k--) if (digits[0] !== '0') starts.push(BigInt(digits.slice(0, k)))
  const r = Pcg_1131_1.compteDivisionnaire({ ...on(day), numeroIn: numeric ? BigInt(number) : -1n, debutsDuNumeroIn: starts })
  return { applicable: r.applicable, inList: r.dansLaListe, parent: opt(r.compteSubdivise), subdivisionAllowed: r.subdivisionAdmise }
}

describe('list of accounts (PCG art. 1121-1)', () => {
  it('holds the same numbers in Catala and in the labels, in the order of the text', () => {
    expect(Pcg_1121_1.planDeComptes(on('2026-01-01')).comptes.map(String)).toEqual(PCG_ACCOUNT_LIST.map(([n]) => n))
    expect(PCG_ACCOUNT_LIST).toHaveLength(831)
    expect([...PCG_CLASSES.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('applies from fiscal years opened on 1 January 2025 (règlement ANC 2022-06, art. 27)', () => {
    expect(Pcg_1121_1.planDeComptes(on('2024-12-31')).comptes).toEqual([])
    expect(compte('512', '2024-12-31').applicable).toBe(false)
    expect(compte('512', '2025-01-01').applicable).toBe(true)
    expect(textInForce(Pcg_1121_1, '2025-01-01')?.version).toBe('Consolidation2026')
  })

  it('gives the label, class and parent of an account of the list', () => {
    expect(compte('44566')).toEqual({ applicable: true, inList: true, parent: '4456', subdivisionAllowed: false })
    expect(LABELS.get('44566')).toBe('TVA sur autres biens et services')
    expect(LABELS.get('4456')).toBe("Taxes sur le chiffre d'affaires déductibles")
    expect(PCG_CLASSES.get(4)).toBe('COMPTES DE TIERS')
  })

  it('reads labels split by the page layout and ranges of the text', () => {
    expect(LABELS.get('512')).toBe('Banques')
    expect(LABELS.get('781')).toBe("Reprises sur amortissements, dépréciations et provisions (à inscrire dans les produits d'exploitation)")
    expect(LABELS.get('472')).toBe("Comptes d'attente")
    expect(LABELS.get('6037')).toBe('Variation des stocks de marchandises')
  })

  it('tells a subdivision the entity may open from a number outside the list (art. 1131-1)', () => {
    expect(compte('44588')).toMatchObject({ inList: false, parent: '4458', subdivisionAllowed: true })
    expect(compte('44574')).toMatchObject({ inList: false, parent: '4457', subdivisionAllowed: true })
    expect(compte('512001')).toMatchObject({ parent: '512', subdivisionAllowed: true })
    expect(compte('401ACME')).toMatchObject({ inList: false, parent: '401', subdivisionAllowed: true })
    expect(compte('9999')).toMatchObject({ inList: false, parent: null, subdivisionAllowed: false })
    expect(PCG_CLASSES.get(9)).toBeUndefined()
    expect(compte('10')).toMatchObject({ inList: true, parent: null })
    expect(compte('88').inList).toBe(false)
    expect(PCG_CLASSES.get(8)).toBeUndefined()
  })

  it('knows the accounts an accounting app commonly posts to', () => {
    for (const n of ['401', '404', '411', '4191', '4091', '238', '4452', '44551', '44562', '44566', '44567', '44571', '44583', '44581', '462', '657', '757', '6671', '7671', '6811', '658', '758', '1061', '1063', '1068', '110', '119', '120', '129', '1209', '457']) {
      expect(compte(n).inList, n).toBe(true)
    }
    for (const n of ['44574', '44588', '44579', '44526']) expect(compte(n).inList, n).toBe(false)
  })
})

describe('nature of the sales: goods or services by the labels of 70 (PCG art. 1121-1, 932-1)', () => {
  // The root (three digits) and the subdivision (four digits, 0 when none) of the number.
  const nature = (racine: bigint, subdivision = 0n, day = '2026-12-13') => {
    const r = Pcg_1121_1.natureDesVentes({ ...on(day), racineIn: racine, subdivisionIn: subdivision })
    return [r.nature.tag, r.rabaisRemisesRistournes]
  }

  it('reads goods in 701 to 703 and 707, services in 704 to 706, 708 by operation, 709 by its subdivision', () => {
    expect(nature(701n)).toEqual(['VenteDeBiens', false])
    expect(nature(707n, 7071n)).toEqual(['VenteDeBiens', false])
    expect(nature(704n)).toEqual(['PrestationDeServices', false])
    expect(nature(705n)).toEqual(['PrestationDeServices', false])
    // 706100
    expect(nature(706n, 7061n)).toEqual(['PrestationDeServices', false])
    expect(nature(708n, 7083n)).toEqual(['SelonLOperation', false])
    // 70 alone, the heading, is read as 700.
    expect(nature(700n)).toEqual(['SelonLOperation', false])
    expect(nature(709n, 7097n)).toEqual(['VenteDeBiens', true])
    expect(nature(709n, 7096n)).toEqual(['PrestationDeServices', true])
    expect(nature(709n, 7098n)).toEqual(['SelonLOperation', true])
    expect(nature(512n)).toEqual(['HorsDuCompte70', false])
    expect(nature(606n, 6061n)).toEqual(['HorsDuCompte70', false])
  })

  it('reads the list of art. 932-1 for fiscal years opened from 2019 to 2024, nothing before', () => {
    const r = Pcg_1121_1.natureDesVentes({ ...on('2025-01-01'), racineIn: 706n, subdivisionIn: 0n })
    expect(r.applicable).toBe(true)
    expect(r.nature.tag).toBe('PrestationDeServices')
    expect(Pcg_1121_1.natureDesVentes({ ...on('2024-12-31'), racineIn: 706n, subdivisionIn: 0n }).applicable).toBe(false)
    const before = (racine: bigint, subdivision: bigint, day: string) => Pcg2019_932_1.natureDesVentes({ ...on(day), racineIn: racine, subdivisionIn: subdivision })
    expect(before(707n, 0n, '2024-12-31')).toMatchObject({ applicable: true, nature: { tag: 'VenteDeBiens' }, rabaisRemisesRistournes: false })
    expect(before(709n, 7092n, '2019-01-01')).toMatchObject({ applicable: true, nature: { tag: 'VenteDeBiens' }, rabaisRemisesRistournes: true })
    expect(before(706n, 0n, '2018-12-31').applicable).toBe(false)
  })
})

describe('VAT accounts (PCG art. 1214-44)', () => {
  const vat = (taxe: Pcg_1214_44.Taxe) => {
    const r = Pcg_1214_44.compteDeTaxe({ taxeIn: taxe })
    return { account: String(r.compte), side: r.sens.tag, subdivision: opt(r.subdivision), subdivisionFromList: r.subdivisionDeLaListe, subAccountToOpen: r.sousCompteAOuvrir }
  }
  const T = Pcg_1214_44.Taxe

  it('gives 44563, VAT transferred by other entities, under 4456 on the debit side (list of art. 1121-1)', () => {
    expect(vat(T.TransfereeParDAutresEntites(null))).toEqual({ account: '4456', side: 'Debit', subdivision: '44563', subdivisionFromList: true, subAccountToOpen: false })
    expect(LABELS.get('44563')).toBe("TVA transférée par d'autres entités")
  })

  it('gives the account, side and subdivision of each kind', () => {
    expect(vat(T.Collectee(null))).toMatchObject({ account: '4457', side: 'Credit', subdivision: '44571', subdivisionFromList: true })
    expect(vat(T.DeductibleSurImmobilisations(null))).toMatchObject({ account: '4456', side: 'Debit', subdivision: '44562', subdivisionFromList: false })
    expect(vat(T.DeductibleSurAutresBiensEtServices(null)).subdivision).toBe('44566')
    expect(vat(T.DueIntracommunautaire(null))).toMatchObject({ account: '4452', side: 'Credit', subdivision: null })
    expect(vat(T.ADecaisser(null))).toMatchObject({ account: '4455', subdivision: '44551' })
    expect(vat(T.CreditAReporter(null)).subdivision).toBe('44567')
  })

  it('puts self-assessed VAT in sub-accounts of 4457 and 4456, not 4452', () => {
    expect(vat(T.AutoliquideeAPayer(null))).toMatchObject({ account: '4457', side: 'Credit', subAccountToOpen: true })
    expect(vat(T.AutoliquideeARecuperer(null))).toMatchObject({ account: '4456', side: 'Debit', subAccountToOpen: true })
  })

  it('has no account of the list for VAT on receipts: 4458, a subdivision to open', () => {
    expect(vat(T.ARegulariserOuEnAttente(null))).toMatchObject({ account: '4458', side: 'NonPrecise', subdivision: null })
    expect(LABELS.get('4458')).toBe("Taxes sur le chiffre d'affaires à régulariser ou en attente")
  })

  it('names an account of the list for every kind', () => {
    for (const k of Object.keys(T) as (keyof typeof T)[]) {
      const r = Pcg_1214_44.compteDeTaxe({ taxeIn: T[k](null) })
      expect(LABELS.has(String(r.compte)), k).toBe(true)
      const sub = opt(r.subdivision)
      if (sub !== null) expect(LABELS.has(sub), k).toBe(true)
    }
  })

  it('settles the period: debit 4457, credit 4456, credit 4455', () => {
    const r = Pcg_1214_44.liquidation({})
    expect([r.compteDebite, r.compteCredite, r.compteDeLaTaxeAVerser].map(int)).toEqual([4457, 4456, 4455])
  })
})

describe('purchase and sales invoices (PCG art. 1214-40, 1214-41)', () => {
  const N = Pcg_1214_40.NatureDeLAchat
  const purchase = (nature: Pcg_1214_40.NatureDeLAchat) => Pcg_1214_40.factureDAchat({ natureIn: nature })

  it('uses 401 for goods and services, 404 for fixed assets', () => {
    const g = purchase(N.BiensOuServices(null))
    expect(int(g.compteFournisseur)).toBe(401)
    expect(g.contrepartieHorsTaxes.tag).toBe('ComptesDeLaClasse6')
    expect(int(g.compteDesTaxesRecuperables)).toBe(4456)
    expect(opt(g.compteDesAvancesEnFinDExercice)).toBeNull()
    const t = purchase(N.ImmobilisationCorporelle(null))
    expect(int(t.compteFournisseur)).toBe(404)
    expect(t.contrepartieHorsTaxes.tag).toBe('ComptesDImmobilisations')
    expect(int(t.compteDesAvancesVersees)).toBe(4091)
    expect(opt(t.compteDesAvancesEnFinDExercice)).toBe('238')
    expect(opt(purchase(N.ImmobilisationIncorporelle(null)).compteDesAvancesEnFinDExercice)).toBe('237')
  })

  it('debits 411 and credits 70 and 4457 on a sale', () => {
    const r = Pcg_1214_41.factureDeVente({})
    expect([r.compteClient, r.compteDesVentes, r.compteDesTaxesCollectees, r.compteDesAvancesRecues, r.compteDesProduitsNonFactures].map(int)).toEqual([411, 70, 4457, 4191, 418])
  })

  it('gives the sides of an invoice and, where the text says them, of a credit note', () => {
    const purchaseSides = (nature: Pcg_1214_40.NatureDeLAchat, avoir: boolean) => {
      const r = Pcg_1214_40.sensDesLignes({ natureIn: nature, avoirIn: avoir })
      return { supplier: side(r.sensDuCompteFournisseur), counterpart: side(r.sensDeLaContrepartie), recoverableTaxes: side(r.sensDesTaxesRecuperables) }
    }
    const invoice = { supplier: 'Credit', counterpart: 'Debit', recoverableTaxes: 'Debit' }
    expect(purchaseSides(N.BiensOuServices(null), false)).toEqual(invoice)
    expect(purchaseSides(N.BiensOuServices(null), true)).toEqual({ supplier: 'Debit', counterpart: 'Credit', recoverableTaxes: null })
    expect(purchaseSides(N.ImmobilisationCorporelle(null), false)).toEqual(invoice)
    expect(purchaseSides(N.ImmobilisationCorporelle(null), true)).toEqual({ supplier: null, counterpart: null, recoverableTaxes: null })
    const salesSides = (avoir: boolean) => {
      const r = Pcg_1214_41.sensDesLignes({ avoirIn: avoir })
      return { customer: r.sensDuCompteClient.tag, sales: r.sensDesVentes.tag, collectedTaxes: side(r.sensDesTaxesCollectees) }
    }
    expect(salesSides(false)).toEqual({ customer: 'Debit', sales: 'Credit', collectedTaxes: 'Credit' })
    expect(salesSides(true)).toEqual({ customer: 'Credit', sales: 'Debit', collectedTaxes: null })
    // Fiscal years opened from 2019 to 2024 (art. 944-40, 944-41 of the 2019 consolidation).
    const p2019 = (day: string, nature: Pcg2019_944_40.NatureDeLAchat, avoir: boolean) =>
      Pcg2019_944_40.sensDesEcritures({ ...on(day), natureIn: nature, pieceIn: avoir ? Pcg2019_944_40.Piece.Avoir(null) : Pcg2019_944_40.Piece.Facture(null) })
    const tangible2024 = p2019('2024-12-31', Pcg2019_944_40.NatureDeLAchat.ImmobilisationCorporelle(null), true)
    expect([side(tangible2024.sensDuCompteFournisseur), side(tangible2024.sensDeLaContrepartie), side(tangible2024.sensDesTaxesRecuperables)]).toEqual([null, null, null])
    const s2024 = Pcg2019_944_41.sensDesEcritures({ ...on('2024-12-31'), pieceIn: Pcg2019_944_41.Piece.Avoir(null) })
    expect(side(s2024.sensDesTaxesCollectees)).toBeNull()
  })

  it('reads art. 944-40 and 944-41 for fiscal years opened from 2019 to 2024, nothing before', () => {
    expect(textInForce(Pcg2019_944_40, '2025-01-01')).toBeNull()
    expect(textInForce(Pcg_1121_1, '2025-01-01')?.version).toBe('Consolidation2026')
    expect(textInForce(Pcg2019_944_40, '2024-12-31')?.version).toBe('Consolidation2019')
    const goods = (avoir: boolean) =>
      Pcg2019_944_40.sensDesEcritures({ ...on('2024-12-31'), natureIn: Pcg2019_944_40.NatureDeLAchat.BiensOuServices(null), pieceIn: avoir ? Pcg2019_944_40.Piece.Avoir(null) : Pcg2019_944_40.Piece.Facture(null) })
    expect(side(goods(false).sensDuCompteFournisseur)).toBe('Credit')
    expect(side(goods(true).sensDuCompteFournisseur)).toBe('Debit')
    expect(textInForce(Pcg2019_944_41, '2019-01-01')?.version).toBe('Consolidation2019')
    const s2019 = Pcg2019_944_41.sensDesEcritures({ ...on('2019-01-01'), pieceIn: Pcg2019_944_41.Piece.Avoir(null) })
    expect([s2019.sensDuCompteClient.tag, s2019.sensDesVentes.tag]).toEqual(['Credit', 'Debit'])
    expect(textInForce(Pcg2019_944_40, '2018-12-31')).toBeNull()
    expect(textInForce(Pcg2019_944_41, '2018-12-31')).toBeNull()
    expect(textInForce(Pcg_1121_1, '2018-12-31')).toBeNull()
  })
})

describe('disposal (PCG art. 1214-46, 1221-65, 1222-75)', () => {
  const A = Pcg_1214_46.ActifCede
  const cession = (actif: Pcg_1214_46.ActifCede, profit = false) => {
    const r = Pcg_1214_46.cession({ actifIn: actif, profitIn: profit })
    return { receivable: String(r.compteDeCreance), price: String(r.compteDuPrix), exit: String(r.compteDeLaSortie), asset: opt(r.compteDActif), depreciationDeducted: r.amortissementsDeduits, net: r.resultatNet }
  }

  it('books an intangible or tangible asset through 462, 757 and 657', () => {
    expect(cession(A.ImmobilisationIncorporelleOuCorporelle(null))).toEqual({ receivable: '462', price: '757', exit: '657', asset: null, depreciationDeducted: true, net: false })
    expect(cession(A.ImmobilisationFinanciere(null))).toMatchObject({ price: '7671', exit: '6671', depreciationDeducted: false })
  })

  it('books portfolio and marketable securities net, by gain or loss', () => {
    expect(cession(A.TitresDeLActiviteDePortefeuille(null), true)).toMatchObject({ price: '7672', exit: '7672', asset: '273', net: true })
    expect(cession(A.ValeursMobilieresDePlacement(null), false)).toMatchObject({ receivable: '465', price: '6673', asset: '50' })
  })

  it('debits 657 with the gross value less depreciation, above 2^31 cents', () => {
    const r = Pcg_1221_65.valeurComptableCedee({ valeurBruteIn: money(3 * TWO_POW_31), amortissementsIn: money(TWO_POW_31) })
    expect(int(r.compte)).toBe(657)
    expect(cents(r.montant)).toBe(2 * TWO_POW_31)
    expect(cents(r.compteDActifCrediteDe)).toBe(3 * TWO_POW_31)
  })

  it('puts an insurance indemnity for total destruction or theft in 757', () => {
    const P = Pcg_1222_75.Produit
    expect(int(Pcg_1222_75.produitDeGestion({ produitIn: P.IndemniteDestructionTotaleOuVol(null) }).compte)).toBe(757)
    expect(int(Pcg_1222_75.produitDeGestion({ produitIn: P.IndemniteDAssuranceDeSinistre(null) }).compte)).toBe(7587)
    expect(opt(Pcg_1222_75.produitDeGestion({ produitIn: P.PrixDeCessionDImmobilisation(null) }).contrepartie)).toBe('462')
  })

  it('books habitual bad debts in 6541 or 6544', () => {
    const loss = (habitual: boolean, currentYear: boolean) => opt(Pcg_1221_65.perteSurCreance({ caractereHabituelIn: habitual, creanceDeLExerciceIn: currentYear }).subdivision)
    expect(loss(true, true)).toBe('6541')
    expect(loss(true, false)).toBe('6544')
    expect(loss(false, true)).toBeNull()
  })
})

describe('depreciation allowances and reversals (PCG art. 1212-28, 1221-68, 1222-78)', () => {
  const E = Pcg_1221_68.Element
  const R = Pcg_1212_28.Rubrique
  const dotation = (element: Pcg_1221_68.Element, rubrique: Pcg_1212_28.Rubrique) => {
    const r = Pcg_1221_68.dotation({ elementIn: element, rubriqueIn: rubrique })
    return { debit: String(r.compteDebite), debitSubdivision: opt(r.subdivisionDebitee), credit: opt(r.compteCredite) }
  }
  const reprise = (element: Pcg_1221_68.Element, rubrique: Pcg_1212_28.Rubrique) => {
    const r = Pcg_1222_78.reprise({ elementIn: element, rubriqueIn: rubrique })
    return { credit: String(r.compteCredite), creditSubdivision: opt(r.subdivisionCreditee), debit: opt(r.compteDebite) }
  }

  it('debits 6811 and credits 28 for operating depreciation', () => {
    expect(dotation(E.Amortissement(null), R.Exploitation(null))).toEqual({ debit: '681', debitSubdivision: '6811', credit: '28' })
    expect(dotation(E.Amortissement(null), R.Exceptionnelle(null))).toMatchObject({ debit: '687', debitSubdivision: '6871' })
  })

  it('books derogatory depreciation through 6872 and 145, reversed by 7872', () => {
    expect(dotation(E.AmortissementDerogatoire(null), R.Exceptionnelle(null))).toEqual({ debit: '6872', debitSubdivision: '68725', credit: '145' })
    expect(reprise(E.AmortissementDerogatoire(null), R.Exceptionnelle(null))).toEqual({ credit: '7872', creditSubdivision: '78725', debit: '145' })
  })

  it('leaves the credited account of an impairment to the item', () => {
    expect(dotation(E.Depreciation(null), R.Financiere(null))).toMatchObject({ debit: '686', credit: null })
    expect(reprise(E.Provision(null), R.Exploitation(null))).toMatchObject({ credit: '781', debit: null })
  })
})

describe('bank balances (PCG art. 1215-51)', () => {
  it('does not offset debit and credit balances', () => {
    const r = Pcg_1215_51.soldesBancaires({ soldesIn: [3 * TWO_POW_31, -150_000, 0, 25_000].map((c) => money(c)) })
    expect(int(r.compte)).toBe(512)
    expect(cents(r.soldesDebiteurs)).toBe(3 * TWO_POW_31 + 25_000)
    expect(cents(r.soldesCrediteurs)).toBe(150_000)
  })
})

describe('allocation of the result (PCG art. 1211-10 to 1211-12, 1214-45)', () => {
  const F = Pcg_1211_12.FormeDeLEntite
  const solde = (forme: Pcg_1211_12.FormeDeLEntite, benefice: boolean, comptes120Et129 = true, comptes110Et119 = true) =>
    Pcg_1211_12.soldeDuResultat({ formeIn: forme, beneficeIn: benefice, comptes120Et129In: comptes120Et129, comptes110Et119In: comptes110Et119 })
  const dividends = (origine: Pcg_1214_45.Origine, interdite = false) => Pcg_1214_45.dividendesAPayer({ origineIn: origine, distributionInterditeIn: interdite })
  const reserve = (nature: Pcg_1211_10.NatureDeReserve) => int(Pcg_1211_10.reserve({ reserveIn: nature }).subdivision)

  it('gives the accounts of a company allocating a profit', () => {
    const r = solde(F.Societe(null), true)
    expect(int(r.compteDuResultat)).toBe(120)
    expect(int(r.compteDuSoldeNonAffecte)).toBe(110)
    expect(reserve(Pcg_1211_10.NatureDeReserve.ReserveLegale(null))).toBe(1061)
    expect(reserve(Pcg_1211_10.NatureDeReserve.ReservesStatutairesOuContractuelles(null))).toBe(1063)
    expect(reserve(Pcg_1211_10.NatureDeReserve.AutresReserves(null))).toBe(1068)
    expect(int(dividends(Pcg_1214_45.Origine.ResultatDeLExercice(null)).compteCredite)).toBe(457)
    expect(int(dividends(Pcg_1214_45.Origine.ReportANouveau(null)).compteDebite)).toBe(11)
    expect(int(dividends(Pcg_1214_45.Origine.Reserves(null)).compteDebite)).toBe(106)
    expect(int(r.compteDesAcomptesSurDividendes)).toBe(1209)
    expect(int(r.compteDuResultatEnInstance)).toBe(88)
  })

  it('sends a loss to 119, or to 11 when not subdivided, and a sole proprietor to 101', () => {
    expect(int(solde(F.Societe(null), false).compteDuSoldeNonAffecte)).toBe(119)
    const notSplit = solde(F.Societe(null), false, false, false)
    expect([int(notSplit.compteDuResultat), int(notSplit.compteDuSoldeNonAffecte)]).toEqual([12, 11])
    expect(int(solde(F.EntrepriseIndividuelle(null), true).compteDuSoldeNonAffecte)).toBe(101)
  })

  it('refuses dividends from reserves whose distribution is forbidden', () => {
    expect(dividends(Pcg_1214_45.Origine.Reserves(null), true).admis).toBe(false)
    const r = dividends(Pcg_1214_45.Origine.Reserves(null))
    expect(r.admis).toBe(true)
    expect([int(r.compteCredite), int(r.compteDebite)]).toEqual([457, 106])
  })
})

describe('conversion differences (PCG art. 420-8)', () => {
  it('puts unrealised losses in 476 and gains in 477, never cash', () => {
    const ecart = (element: Pcg_420_8.ElementEnDevises, augmentation: boolean) => {
      const r = Pcg_420_8.ecartDeConversion({ elementIn: element, augmentationIn: augmentation })
      return { conversionDifference: r.ecartDeConversion, account: opt(r.compte), subdivision: opt(r.subdivision) }
    }
    expect(ecart(Pcg_420_8.ElementEnDevises.Creance(null), false)).toMatchObject({ account: '476', subdivision: '4761' })
    expect(ecart(Pcg_420_8.ElementEnDevises.Dette(null), false)).toMatchObject({ account: '477', subdivision: '4772' })
    expect(ecart(Pcg_420_8.ElementEnDevises.Liquidites(null), true)).toMatchObject({ conversionDifference: false, account: null })
  })
})
