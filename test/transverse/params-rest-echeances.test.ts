import { describe, expect, it } from 'vitest'
import * as Ccom_l223_26 from '../../src/modules/Ccom_l223_26.js'
import * as Ccom_l223_27 from '../../src/modules/Ccom_l223_27.js'
import * as Ccom_l223_31 from '../../src/modules/Ccom_l223_31.js'
import * as Ccom_l223_42 from '../../src/modules/Ccom_l223_42.js'
import * as Ccom_l225_100 from '../../src/modules/Ccom_l225_100.js'
import * as Ccom_l225_248 from '../../src/modules/Ccom_l225_248.js'
import * as Ccom_l227_1 from '../../src/modules/Ccom_l227_1.js'
import * as Ccom_l227_9 from '../../src/modules/Ccom_l227_9.js'
import * as Ccom_l232_21 from '../../src/modules/Ccom_l232_21.js'
import * as Ccom_l232_22 from '../../src/modules/Ccom_l232_22.js'
import * as Ccom_l232_23 from '../../src/modules/Ccom_l232_23.js'
import * as Ccom_r123_221 from '../../src/modules/Ccom_r123_221.js'
import * as Cgi_1731_b from '../../src/modules/Cgi_1731_b.js'
import * as Cgi_1736 from '../../src/modules/Cgi_1736.js'
import * as Cgi_1738 from '../../src/modules/Cgi_1738.js'
import * as Cgi_223 from '../../src/modules/Cgi_223.js'
import * as Cgian3_369 from '../../src/modules/Cgian3_369.js'
import * as Decret_78_704_40 from '../../src/modules/Decret_78_704_40.js'
import * as Procedure_civile_641 from '../../src/modules/Procedure_civile_641.js'
import { cents, date, int, integer, isoDate, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })

describe('accounts approval (C. com. L223-26, L223-27, L223-31, L225-100)', () => {
  it('has the associés of a SARL approve in assembly within six months', () => {
    const r = Ccom_l223_26.regimeApprobation(on('2025-12-31'))
    expect(r).toMatchObject({ applicable: true, enAssemblee: true, etablisParLesGerants: true })
    expect(int(r.delaiMois)).toBe(6)
    expect(textInForce(Ccom_l223_26, '2025-12-31')?.version).toBe('Ccoml22326_2025_01_01')
    // L223-27: a written consultation for the approval when the statuts say so, from its wording of 14 September 2024.
    const written = (day: string) => Ccom_l223_27.consultationEcrite({ ...on(day), statutsLeStipulentIn: true, approbationDesComptesIn: true }).permise
    expect(written('2025-12-31')).toBe(true)
    expect(written('2023-12-31')).toBe(false)
    // Every wording of L223-27 since 21 September 2000: none before.
    expect(written('2013-12-31')).toBe(false)
    expect(textInForce(Ccom_l223_27, '2000-09-20')).toBeNull()
  })
  it('has the associé unique of an EURL approve without delegation, in a register', () => {
    const r = Ccom_l223_31.regimeApprobation(on('2025-12-31'))
    expect(r).toMatchObject({ applicable: true, etablisParLeGerant: true, delegationInterdite: true, registreDesDecisions: true })
    expect(int(r.delaiMois)).toBe(6)
  })
  it('has the ordinary general meeting of a SA approve the accounts the board presents', () => {
    const r = Ccom_l225_100.regimeApprobation(on('2025-12-31'))
    expect(r).toMatchObject({ applicable: true, assembleeGeneraleOrdinaire: true, presentesParLeConseil: true })
    expect(int(r.delaiMois)).toBe(6)
    expect(textInForce(Ccom_l225_100, '2000-09-20')).toBeNull()
  })
})

describe('accounts approval (C. com. L227-9)', () => {
  it('has the associé unique of a SASU approve within six months, without delegation, in a register', () => {
    const r = Ccom_l227_9.regimeApprobation({ ...on('2025-12-31'), associeUniqueIn: true })
    expect(r.organe.tag).toBe('AssocieUnique')
    expect(r).toMatchObject({ formesStatutaires: false, arretesParLePresident: true, delegationInterdite: true, registreDesDecisions: true })
    expect(int(Ccom_l227_9.parametresApprobation(on('2025-12-31')).delaiAssocieUniqueMois)).toBe(6)
    expect(textInForce(Ccom_l227_9, '2025-12-31')?.version).toBe('Ccoml2279_2025_10_01')
  })
  it('leaves the forms of a SAS with several associés to the statuts', () => {
    const r = Ccom_l227_9.regimeApprobation({ ...on('2009-01-01'), associeUniqueIn: false })
    expect(r.organe.tag).toBe('CollectiviteDesAssocies')
    expect(r).toMatchObject({ formesStatutaires: true, registreDesDecisions: false })
    expect(textInForce(Ccom_l227_9, '2009-01-01')?.version).toBe('Ccoml2279_2009_01_01')
  })
  it('has no rule before 21 September 2000', () => {
    expect(textInForce(Ccom_l227_9, '2008-12-31')?.version).toBe('Ccoml2279_2001_05_16')
    expect(textInForce(Ccom_l227_9, '2000-09-20')).toBeNull()
  })
})

describe('corporate tax return due date (CGI art. 223, 1)', () => {
  it('gives three months and, from 2009, the second working day after 1 May', () => {
    const p = (day: string) => Cgi_223.parametresDelai(on(day))
    expect(int(p('2026-12-31').delaiMois)).toBe(3)
    expect(p('2026-12-31').regleDu1erMai).toBe(true)
    expect(int(p('2026-12-31').rangJourOuvre)).toBe(2)
    expect(p('2009-01-01').regleDu1erMai).toBe(true)
    expect(int(p('2009-01-01').rangJourOuvre)).toBe(2)
    expect(int(p('2008-12-31').delaiMois)).toBe(3)
    expect(p('2008-12-31').regleDu1erMai).toBe(false)
  })
  it('has no rule before 30 December 1983', () => {
    expect(textInForce(Cgi_223, '1983-12-29')).toBeNull()
  })
})

describe('accounts filing (C. com. L232-21 to L232-23)', () => {
  it('gives one month, two online, for each form', () => {
    for (const M of [Ccom_l232_21, Ccom_l232_22, Ccom_l232_23]) {
      const p = M.parametresDepot(on('2026-06-30'))
      expect([int(p.delaiMois), int(p.delaiElectroniqueMois)]).toEqual([1, 2])
    }
    expect(textInForce(Ccom_l232_23, '2012-03-24')?.version).toBe('Ccoml23223_2012_03_24')
  })
  it('has no rule before 24 March 2012', () => {
    expect(textInForce(Ccom_l232_22, '2012-03-23')).toBeNull()
  })
})

describe('equity below half the capital (C. com. L223-42, L225-248)', () => {
  const figures = (p: Ccom_l223_42.ParametresCapitauxPropres | Ccom_l225_248.ParametresCapitauxPropres) => ({
    decisionMonths: int(p.delaiDecisionMois),
    restoreByExercice: int(p.exercicesRegularisation),
    reduceByExercice: int(p.exercicesReduction),
    totalAssetsSharePercent: percentOf(p.partTotalBilan),
  })
  it('gives four months, two exercices and, from 2023, 1 % of the balance sheet total', () => {
    const expected = { decisionMonths: 4, restoreByExercice: 2, totalAssetsSharePercent: 1, reduceByExercice: 2 }
    expect(figures(Ccom_l223_42.parametresCapitauxPropres(on('2026-06-30')))).toEqual(expected)
    expect(figures(Ccom_l225_248.parametresCapitauxPropres(on('2026-06-30')))).toEqual(expected)
    // A SAS follows L225-248 (L227-1).
    expect(Ccom_l227_1.regleDesSocietesAnonymes({ ...on('2026-06-30'), dispositionIn: Ccom_l227_1.RegleSocieteAnonyme.ArticleL225_248(null) }).applicable).toBe(true)
  })
  it('has no capital reduction before 11 March 2023', () => {
    expect(textInForce(Ccom_l225_248, '2023-03-10')?.version).toBe('Ccoml225248_2000_09_21')
    expect(int(Ccom_l225_248.parametresCapitauxPropres(on('2023-03-10')).delaiDecisionMois)).toBe(4)
    expect(textInForce(Ccom_l223_42, '2023-03-11')?.version).toBe('Ccoml22342_2023_03_11')
  })
})

describe('DAS2 fines (CGI art. 1736 and 1738)', () => {
  it('gives 50 % of the sums not declared and 15 € per beneficiary on paper', () => {
    expect(percentOf(Cgi_1736.parametresAmende(on('2026-05-05')).taux)).toBe(50)
    expect(cents(Cgi_1738.parametresDeclarationDeTiers(on('2026-05-05')).amendeParBeneficiaire)).toBe(1500)
  })
  it('has no rule before their first wordings held', () => {
    expect(textInForce(Cgi_1736, '2018-12-31')).toBeNull()
    expect(textInForce(Cgi_1738, '2018-08-11')).toBeNull()
  })
})

describe('CFE payment deadlines (CGI art. 1731 B)', () => {
  const roll = (day: string, current: boolean) => Cgi_1731_b.role({ ...on(day), impotDeLAnneeEnCoursIn: current })
  it('gives 15 December for a roll put into collection on 31 October', () => {
    const r = roll('2026-10-31', true)
    expect(r.applicable).toBe(true)
    expect(isoDate(r.dernierJourSansMajoration)).toBe('2026-12-15')
  })
  it('never applies the surcharge before 15 September for the tax of the year', () => {
    expect(isoDate(roll('2026-06-01', true).dernierJourSansMajoration)).toBe('2026-09-14')
    expect(isoDate(roll('2026-06-01', false).dernierJourSansMajoration)).toBe('2026-07-16')
  })
  it('gives the 15th of the next month for an instalment', () => {
    const r = Cgi_1731_b.acompte(on('2026-05-31'))
    expect(r.applicable).toBe(true)
    expect(isoDate(r.dernierJourSansMajoration)).toBe('2026-06-15')
  })
  it('has no rule before 2011', () => {
    expect(roll('2010-12-31', true).applicable).toBe(false)
  })
})

describe('payroll tax annual return (CGI ann. III art. 369, 3 and 4)', () => {
  it('gives 15 January, sixty days and six months from 2013', () => {
    const r = Cgian3_369.parametresDeclarationAnnuelle(on('2013-01-01'))
    expect([int(r.jourJanvier), int(r.joursCession), int(r.moisDeces)]).toEqual([15, 60, 6])
    expect(textInForce(Cgian3_369, '2012-12-31')).toBeNull()
  })
})

describe('call of the associés of a société civile (décret 78-704, art. 40)', () => {
  it('calls the associés of a SCI by registered letter fifteen days before, with the agenda', () => {
    const r = Decret_78_704_40.convocation(on('2026-06-30'))
    expect(r).toMatchObject({ applicable: true, lettreRecommandee: true, ordreDuJour: true, documentsAuSiege: true })
    expect(int(r.delaiJours)).toBe(15)
    expect(Decret_78_704_40.convocation(on('1978-07-06')).applicable).toBe(false)
  })
})

describe('SIREN and SIRET digits (C. com. R123-221)', () => {
  const lengths = (day: string) => {
    const p = Ccom_r123_221.parametresNumero(on(day))
    const siren = int(p.chiffresSiren)
    return { siren, siretMin: siren + int(p.chiffresComplementMinimum), siretMax: siren + int(p.chiffresComplementMaximum) }
  }
  it('gives 9 and 14 digits from 2023, 11 to 14 before', () => {
    expect(lengths('2023-01-01')).toEqual({ siren: 9, siretMin: 14, siretMax: 14 })
    expect(lengths('2022-12-31')).toMatchObject({ siretMin: 11, siretMax: 14 })
    expect(textInForce(Ccom_r123_221, '2007-03-26')).toBeNull()
  })
})

describe('expiry of a delay (Code de procédure civile, art. 641)', () => {
  const expiry = (from: string, years: number, months: number, days: number) => {
    const r = Procedure_civile_641.expirationDuDelai({ ...on(from), nombreAnneesIn: integer(years), nombreMoisIn: integer(months), nombreJoursIn: integer(days) })
    return r.applicable ? isoDate(r.dateExpiration) : null
  }
  it('counts months to the same day, else the last day of the month, then days', () => {
    expect(expiry('2026-01-31', 0, 1, 0)).toBe('2026-02-28')
    expect(expiry('2026-06-30', 0, 6, 0)).toBe('2026-12-30')
    expect(expiry('2026-03-01', 0, 0, 15)).toBe('2026-03-16')
    expect(expiry('2024-02-29', 1, 0, 0)).toBe('2025-02-28')
    expect(expiry('1975-12-31', 0, 1, 0)).toBeNull()
  })
})
