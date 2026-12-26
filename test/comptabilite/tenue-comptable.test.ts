import { describe, expect, it } from 'vitest'
import * as Ccom_l123_12 from '../../src/modules/Ccom_l123_12.js'
import * as Ccom_l123_19 from '../../src/modules/Ccom_l123_19.js'
import * as Ccom_l123_20 from '../../src/modules/Ccom_l123_20.js'
import * as Ccom_r123_173 from '../../src/modules/Ccom_r123_173.js'
import * as Ccom_r123_174 from '../../src/modules/Ccom_r123_174.js'
import * as Ccom_r123_175 from '../../src/modules/Ccom_r123_175.js'
import * as Ccom_r123_176 from '../../src/modules/Ccom_r123_176.js'
import * as Ccom_r123_177 from '../../src/modules/Ccom_r123_177.js'
import * as Ccom_r123_178 from '../../src/modules/Ccom_r123_178.js'
import * as Ccom_r123_179 from '../../src/modules/Ccom_r123_179.js'
import * as Pcg_1031_1 from '../../src/modules/Pcg_1031_1.js'
import * as Pcg_1031_3 from '../../src/modules/Pcg_1031_3.js'
import * as Pcg_112_2 from '../../src/modules/Pcg_112_2.js'
import * as Pcg_1131_1 from '../../src/modules/Pcg_1131_1.js'
import * as Pcg_1211_12 from '../../src/modules/Pcg_1211_12.js'
import { cents, date, int, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const TWO_POW_31 = 2 ** 31
const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('double entry (PCG art. 1031-1)', () => {
  const ecriture = (lines: [number, number][]) => {
    const r = Pcg_1031_1.ecriture({ lignesIn: lines.map(([d, c]) => ({ debit: money(d), credit: money(c) })) })
    return { totalDebitCents: cents(r.totalDebit), totalCreditCents: cents(r.totalCredit), atLeastTwoLines: r.auMoinsDeuxLignes, noAmount: r.sansMontant, balanced: r.equilibree }
  }

  it('balances to the cent', () => {
    expect(
      ecriture([
        [120_000, 0],
        [0, 100_000],
        [0, 20_000],
      ]),
    ).toMatchObject({ balanced: true, totalDebitCents: 120_000, totalCreditCents: 120_000 })
    expect(
      ecriture([
        [10_000, 0],
        [0, 9_999],
      ]).balanced,
    ).toBe(false)
  })

  it('wants two lines and some amount', () => {
    expect(ecriture([[5_000, 5_000]])).toMatchObject({ balanced: false, atLeastTwoLines: false })
    expect(
      ecriture([
        [0, 0],
        [0, 0],
      ]),
    ).toMatchObject({ balanced: false, noAmount: true })
  })

  it('sums beyond 2^31 cents', () => {
    const r = ecriture([
      [TWO_POW_31 + 1, 0],
      [0, TWO_POW_31 + 1],
    ])
    expect(r.balanced).toBe(true)
    expect(r.totalDebitCents).toBe(TWO_POW_31 + 1)
  })
})

describe('final character of entries (PCG art. 1031-3)', () => {
  const finality = (validated: boolean, computerised = true) => {
    const r = Pcg_1031_3.caractereDefinitif({ comptabiliteInformatiseeIn: computerised, valideIn: validated })
    return { final: r.definitif, canModify: r.modificationPermise, canDelete: r.suppressionPermise }
  }

  it('lets a draft change, never a validated entry', () => {
    expect(finality(false)).toEqual({ final: false, canModify: true, canDelete: true })
    expect(finality(true)).toEqual({ final: true, canModify: false, canDelete: false })
  })

  it('makes a paper entry final at once', () => {
    expect(finality(false, false).final).toBe(true)
  })
})

describe('chronological recording (Code de commerce art. L123-12, al. 1)', () => {
  const chronologie = (dates: string[]) => Ccom_l123_12.chronologie({ ...on('2025-12-31'), datesIn: dates.map(date) })

  it('finds entries dated before the previous one', () => {
    const r = chronologie(['2025-01-02', '2025-01-10', '2025-01-05', '2025-02-01'])
    expect(r.chronologique).toBe(false)
    // The third entry (rank 3, 1-based).
    expect(r.ruptures.map(int)).toEqual([3])
    expect(textInForce(Ccom_l123_12, '2025-12-31')?.version).toBe('Ccoml12312_2000_09_21')
    expect(chronologie(['2025-01-02', '2025-01-02']).chronologique).toBe(true)
  })

  it('has no rule before 21 September 2000', () => {
    expect(textInForce(Ccom_l123_12, '2000-09-20')).toBeNull()
  })
})

describe('inventory every twelve months and length of the fiscal year (Code de commerce art. L123-12, al. 2)', () => {
  const inventaire = (previous: string, inventory: string) => {
    const r = Ccom_l123_12.inventaire({ ...on(inventory), inventairePrecedentIn: date(previous), dateDInventaireIn: date(inventory) })
    return { lastDay: isoDate(r.dernierJour), inTime: r.dansLeDelai }
  }
  const length = (start: string, end: string) => {
    const r = Ccom_l123_12.dureeDeLExercice({ ...on(start), premierJourIn: date(start), dernierJourIn: date(end) })
    return { withinTwelveMonths: r.auPlusDouzeMois, interimInventoryRequired: r.inventaireIntermediaireRequis, inventoryDueBy: isoDate(r.dernierJourDInventaire) }
  }

  it('brings the inventory back within twelve months', () => {
    expect(inventaire('2024-12-31', '2025-12-31')).toEqual({ lastDay: '2025-12-31', inTime: true })
    expect(inventaire('2024-12-31', '2026-01-01').inTime).toBe(false)
    expect(inventaire('2024-02-29', '2025-02-28').lastDay).toBe('2025-02-28')
  })

  it('asks a long fiscal year for an interim inventory, without capping it', () => {
    expect(length('2025-01-01', '2025-12-31')).toMatchObject({ withinTwelveMonths: true, interimInventoryRequired: false })
    expect(length('2024-03-01', '2025-12-31')).toEqual({ withinTwelveMonths: false, interimInventoryRequired: true, inventoryDueBy: '2025-02-28' })
    expect(length('2025-01-01', '2026-01-01').interimInventoryRequired).toBe(true)
  })
})

describe('opening balance sheet (Code de commerce art. L123-19; PCG art. 112-2)', () => {
  // Accounts in order; the result accounts (12) are flagged for PCG art. 112-2.
  const accounts = ['101000', '110000', '120000', '512000']
  const closing: Record<string, number> = { '101000': -1_000_000, '120000': -TWO_POW_31, '512000': TWO_POW_31 + 1_000_000 }
  const check = (opening: Record<string, number>, day = '2026-01-01') => {
    const pairs = accounts.map((a) => ({ soldeDeCloture: money(closing[a] ?? 0), soldeDOuverture: money(opening[a] ?? 0) }))
    const code = Ccom_l123_19.bilanDOuverture({ ...on(day), comptesIn: pairs })
    const pcg = Pcg_112_2.bilanDOuverture({ comptesIn: pairs.map((p, i) => ({ ...p, compteDeResultat: accounts[i].startsWith('12') })) })
    return { code, pcg }
  }

  it('matches account by account, before allocation', () => {
    const { code, pcg } = check({ ...closing })
    expect(code.correspond).toBe(true)
    expect(code.ecarts).toEqual([])
    expect(pcg.correspond).toBe(true)
    expect(pcg.avantRepartition).toBe(true)
  })

  it('reports a result moved to 110 in the opening entry', () => {
    const { code, pcg } = check({ '101000': -1_000_000, '110000': -TWO_POW_31, '512000': TWO_POW_31 + 1_000_000 })
    expect(code.correspond).toBe(false)
    expect(pcg.avantRepartition).toBe(false)
    // Ranks 2 (110000: closing 0, opening -2^31) and 3 (120000: closing -2^31, opening 0).
    expect(code.ecarts.map(int)).toEqual([2, 3])
  })

  it('has no rule before 2016', () => {
    expect(textInForce(Ccom_l123_19, '2015-12-31')).toBeNull()
  })
})

describe('L123-20: provisions without profit, liabilities known after the closing', () => {
  it('books every necessary provision', () => {
    const r = Ccom_l123_20.dotations({ ...on('2025-12-31'), dotationsNecessairesIn: money(3_000_000_000), resultatAvantDotationsIn: money(1_000_000_000) })
    expect(cents(r.dotationsAComptabiliser)).toBe(3_000_000_000)
    expect(cents(r.resultatApresDotations)).toBe(-2_000_000_000)
  })

  it('takes a liability born before the closing and known before the accounts', () => {
    const retain = (closingDate: string, arisenOn: string, knownOn: string, drawnUpOn: string) =>
      Ccom_l123_20.passifARetenir({ ...on(closingDate), naissanceDuPassifIn: date(arisenOn), connaissanceDuPassifIn: date(knownOn), etablissementDesComptesIn: date(drawnUpOn) }).aRetenir
    expect(retain('2025-12-31', '2025-12-15', '2026-03-31', '2026-03-31')).toBe(true)
    expect(retain('2025-12-31', '2026-01-01', '2026-01-02', '2026-03-31')).toBe(false)
    expect(textInForce(Ccom_l123_20, '2015-12-31')).toBeNull()
  })
})

describe('books (Code de commerce art. R123-173 to R123-177)', () => {
  it('lists what the books lack', () => {
    const livres = (day: string, journal: boolean, ledger: boolean, electronic: boolean, identified: boolean) =>
      Ccom_r123_173.livres({ ...on(day), livreJournalIn: journal, grandLivreIn: ledger, sousFormeElectroniqueIn: electronic, identifiesEtDatesIn: identified })
    expect(livres('2026-01-01', true, false, true, false).manquements.map((m) => m.tag)).toEqual(['PasDeGrandLivre', 'NonIdentifiesNiDates'])
    expect(livres('2026-01-01', true, true, false, false).conforme).toBe(true)
    expect(textInForce(Ccom_r123_173, '2015-12-31')).toBeNull()
  })

  it('lists the mentions an entry lacks', () => {
    const r = Ccom_r123_174.mentions({ ...on('2026-01-01'), origineIn: true, libelleIn: false, imputationIn: true, referenceDeLaPieceIn: false })
    expect(r.manquantes.map((m) => m.tag)).toEqual(['Contenu', 'ReferenceDeLaPiece'])
  })

  it('summarises operations of one day only', () => {
    const op = (day: string) => ({ dateDeLOperation: date(day), memeNature: true, memeLieu: true })
    expect(Ccom_r123_174.pieceRecapitulative({ ...on('2026-03-02'), operationsIn: [op('2026-03-02'), op('2026-03-02')] }).permise).toBe(true)
    expect(Ccom_r123_174.pieceRecapitulative({ ...on('2026-03-03'), operationsIn: [op('2026-03-02'), op('2026-03-03')] }).permise).toBe(false)
  })

  it('compares the ledger with the journal', () => {
    const report = (jd: number, jc: number, ld: number, lc: number) =>
      Ccom_r123_175.report({ ...on('2025-12-31'), debitsDuLivreJournalIn: money(jd), creditsDuLivreJournalIn: money(jc), debitsDuGrandLivreIn: money(ld), creditsDuGrandLivreIn: money(lc) }).concordant
    const big = TWO_POW_31 + 1
    expect(report(big, big, big, big)).toBe(true)
    expect(report(100, 100, 90, 90)).toBe(false)
  })

  it('centralises at least once a month', () => {
    const r = Ccom_r123_176.centralisation({
      ...on('2026-06-30'),
      periodesIn: [
        { premierJour: date('2026-01-01'), dernierJour: date('2026-03-31') },
        { premierJour: date('2026-05-01'), dernierJour: date('2026-05-31') },
      ],
    })
    expect(r.conforme).toBe(false)
    // Ranks, 1-based: the first period is longer than a month, a gap before the second.
    expect(r.plusDUnMois.map(int)).toEqual([1])
    expect(r.discontinuites.map(int)).toEqual([2])
  })

  it('takes the inventory at the closing and keeps it ten years', () => {
    const r = Ccom_r123_177.inventaire({ ...on('2025-12-31'), dateDInventaireIn: date('2025-12-31') })
    expect(r.aLaDateDeCloture).toBe(true)
    expect(isoDate(r.finDeConservation)).toBe('2035-12-31')
  })
})

describe('valuation (Code de commerce art. R123-178, R123-179)', () => {
  it('computes costs beyond 2^31 cents', () => {
    expect(cents(Ccom_r123_178.coutDAcquisition({ ...on('2026-01-01'), prixDAchatIn: money(TWO_POW_31), fraisAccessoiresIn: money(12_516_352) }).cout)).toBe(2_160_000_000)
    const p = Ccom_r123_178.coutDeProduction({
      ...on('2026-06-30'),
      elementIn: Ccom_r123_178.Element.ActifCirculant(null),
      matieresConsommeesIn: money(100_000),
      chargesDirectesIn: money(50_000),
      fractionDesChargesIndirectesIn: money(10_000),
      interetsDeLaPeriodeDeFabricationIn: money(5_000),
      inclusionDesInteretsChoisieIn: true,
      cycleSuperieurALExerciceIn: false,
    })
    expect(cents(p.cout)).toBe(160_000)
    expect(cents(p.interetsInclus)).toBe(0)
    expect(p.inclusionOuverte).toBe(false)
  })

  it('keeps the net book value unless the current value is notably lower', () => {
    const value = (notablyLower: boolean) =>
      cents(
        Ccom_r123_178.valeurDInventaire({ ...on('2025-12-31'), valeurActuelleIn: money(9_500_000), valeurComptableNetteIn: money(10_000_000), immobilisationNonFinanciereIn: true, notablementInferieureIn: notablyLower })
          .valeur,
      )
    expect(value(false)).toBe(10_000_000)
    expect(value(true)).toBe(9_500_000)
  })

  it('impairs a lasting loss, never reverses goodwill', () => {
    const impair = (book: number, inventory: number, lasting: boolean) =>
      cents(Ccom_r123_179.depreciation({ ...on('2025-12-31'), valeurComptableIn: money(book), valeurDInventaireIn: money(inventory), perteDurableIn: lasting }).depreciation)
    expect(impair(5_000_000_000, 5_000_000_000 - TWO_POW_31, true)).toBe(TWO_POW_31)
    expect(impair(100_000, 60_000, false)).toBe(0)
    expect(Ccom_r123_179.provision({ ...on('2025-12-31'), objetNettementPreciseIn: true, probableIn: true }).aConstituer).toBe(true)
    expect(Ccom_r123_179.reprise({ ...on('2025-12-31'), raisonsCesseIn: true, depreciationDuFondsCommercialIn: true }).aRapporter).toBe(false)
  })
})

describe('accounts (PCG art. 1131-1, 1211-12)', () => {
  // Each character of the number: digits 0 to 9, letters A to Z from 10, others above 100.
  const characters = (code: string) =>
    [...code].map((c) => {
      if (c >= '0' && c <= '9') return BigInt(c.charCodeAt(0) - 48)
      if (c >= 'A' && c <= 'Z') return BigInt(c.charCodeAt(0) - 55)
      return BigInt(100 + (c.codePointAt(0) ?? 0))
    })
  const sub = (account: string, parent: string) => Pcg_1131_1.subdivision({ compteIn: characters(account), compteSubdiviseIn: characters(parent) })

  it('checks a subdivision starts with its parent', () => {
    expect(sub('2053', '205').subdivision).toBe(true)
    expect(sub('2153', '205').subdivision).toBe(false)
    expect(sub('411', '411').subdivision).toBe(false)
    expect(sub('41', '4')).toMatchObject({ subdivision: false, subdivisable: false })
    expect(sub('401AMAZON', '401').subdivision).toBe(true)
    expect(sub('401A', '401B').subdivision).toBe(false)
  })

  it('carries the result to 120 or 129', () => {
    const result = (income: number, expenses: number) => {
      const r = Pcg_1211_12.resultat({ totalDesProduitsIn: money(income), totalDesChargesIn: money(expenses) })
      const account = optional(r.compteSubdivise)
      return { resultCents: cents(r.solde), nature: r.nature.tag, account: account === null ? null : String(account) }
    }
    expect(result(5_200_000_000, 5_200_000_000 - TWO_POW_31)).toEqual({ resultCents: TWO_POW_31, nature: 'Benefice', account: '120' })
    expect(result(100_000, 100_001)).toEqual({ resultCents: -1, nature: 'Perte', account: '129' })
    expect(result(1, 1)).toMatchObject({ nature: 'Nul', account: null })
  })

  it('sends the remainder to 110, 119, 11 or 101', () => {
    const account = (entite: Pcg_1211_12.FormeDeLEntite, remainder: number, open = true) =>
      int(Pcg_1211_12.affectation({ entiteIn: entite, reliquatIn: money(remainder), comptes110Et119OuvertsIn: open }).compte)
    const company = Pcg_1211_12.FormeDeLEntite.Societe(null)
    expect(account(company, 500)).toBe(110)
    expect(account(company, -500)).toBe(119)
    expect(account(company, -500, false)).toBe(11)
    expect(account(Pcg_1211_12.FormeDeLEntite.EntrepriseIndividuelle(null), -500)).toBe(101)
  })
})
