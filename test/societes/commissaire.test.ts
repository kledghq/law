import { describe, expect, it } from 'vitest'
import * as Ccom_l227_9_1 from '../../src/modules/Ccom_l227_9_1.js'
import * as Ccom_l233_6 from '../../src/modules/Ccom_l233_6.js'
import * as Ccom_l233_13 from '../../src/modules/Ccom_l233_13.js'
import * as Ccom_l233_15 from '../../src/modules/Ccom_l233_15.js'
import * as Ccom_r232_6 from '../../src/modules/Ccom_r232_6.js'
import * as Ccom_r232_7 from '../../src/modules/Ccom_r232_7.js'
import { cents, date, decimal, decimalOf, int, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const M = 100_000_000 // one million euros, in cents
const on = (day: string) => ({ dateAppreciationIn: date(day) })

interface Figures { balanceSheetTotalCents: number; turnoverCents: number; averageHeadcount: number }
const chiffres = (f: Figures) => ({ totalBilan: money(f.balanceSheetTotalCents), chiffreAffaires: money(f.turnoverCents), salaries: decimal(f.averageHeadcount) })
const ZERO = { balanceSheetTotalCents: 0, turnoverCents: 0, averageHeadcount: 0 }

describe('statutory auditor of a SAS (C. com. L227-9-1)', () => {
  // The exercice closed on `closing`, opened the day after the same day a year before.
  const auditor = (closing: string, own: Figures, o: { previous?: Figures; group?: Figures; controlledByGroupHead?: boolean; associatesRequest?: boolean } = {}) => {
    const c = date(closing)
    const opening = new Date(Date.UTC(c.year - 1, c.month - 1, c.day + 1)).toISOString().slice(0, 10)
    const r = Ccom_l227_9_1.commissaireDUneSocieteParActions({
      ...on(closing),
      ouvertureDeLExerciceIn: date(opening),
      chiffresIn: chiffres(own),
      exercicePrecedentConnuIn: o.previous !== undefined,
      exercicePrecedentIn: chiffres(o.previous ?? ZERO),
      controleDesSocietesIn: o.group !== undefined,
      ensembleIn: chiffres(o.group ?? ZERO),
      comptesConsolidesOuEntiteDInteretPublicIn: false,
      controleeParUneEntiteAyantUnCommissaireIn: false,
      controleeIn: o.controlledByGroupHead !== undefined,
      controleeParUneTeteDeGroupeTenueIn: o.controlledByGroupHead ?? false,
      demandeDuTiersDuCapitalIn: o.associatesRequest ?? false,
    })
    const grounds = [
      r.obligationParLesSeuils && 'thresholds', r.obligationParLeControle && 'control', r.teteDeGroupe && 'group-head',
      r.societeControlee && 'controlled-company', r.obligationParLaDemande && 'associates-request',
    ].filter(Boolean)
    const thresholds = { balanceSheetTotalCents: cents(r.seuils.totalBilan), turnoverCents: cents(r.seuils.chiffreAffaires), averageHeadcount: decimalOf(r.seuils.salaries) }
    return { ...r, grounds, thresholds }
  }

  it('requires one above two of the 2024 thresholds, with amounts above 2^31 cents', () => {
    const r = auditor('2026-12-31', { balanceSheetTotalCents: 6 * M, turnoverCents: 25 * M, averageHeadcount: 30 })
    expect(r.thresholds).toEqual({ balanceSheetTotalCents: 5 * M, turnoverCents: 10 * M, averageHeadcount: 50 })
    expect(r.designationObligatoire).toBe(true)
    expect(r.grounds).toEqual(['thresholds'])
    expect(int(r.dureeDuMandat)).toBe(6)
    expect(r.mandatDeTroisExercicesPossible).toBe(false)
    expect(r.nominationEnJusticePossible).toBe(false)
  })

  it('does not count a figure equal to the threshold', () => {
    const r = auditor('2026-12-31', { balanceSheetTotalCents: 5 * M, turnoverCents: 10 * M, averageHeadcount: 60 })
    expect(r.seuilsDepasses).toBe(false)
    expect(r.designationObligatoire).toBe(false)
    expect(r.nominationVolontairePossible).toBe(true)
    expect(r.nominationEnJusticePossible).toBe(true)
    expect(r.mandatDeTroisExercicesPossible).toBe(true)
  })

  it('keeps the Pacte thresholds for an exercice opened in 2023', () => {
    const r = auditor('2023-12-31', { balanceSheetTotalCents: 4.5 * M, turnoverCents: 9 * M, averageHeadcount: 10 })
    expect(r.thresholds.turnoverCents).toBe(8 * M)
    expect(r.designationObligatoire).toBe(true)
    expect(auditor('2024-12-31', { balanceSheetTotalCents: 4.5 * M, turnoverCents: 9 * M, averageHeadcount: 10 }).designationObligatoire).toBe(false)
  })

  it('applies R227-1 and the control rule to exercices closed until 27 May 2019', () => {
    const own = { balanceSheetTotalCents: 1.5 * M, turnoverCents: 3 * M, averageHeadcount: 5 }
    const r = auditor('2019-05-27', own)
    expect(r.thresholds).toEqual({ balanceSheetTotalCents: 1 * M, turnoverCents: 2 * M, averageHeadcount: 20 })
    expect(r.designationObligatoire).toBe(true)
    const pacte = auditor('2019-05-28', own)
    expect(pacte.thresholds.balanceSheetTotalCents).toBe(4 * M)
    expect(pacte.designationObligatoire).toBe(false)
    expect(auditor('2018-12-31', ZERO, { controlledByGroupHead: false }).grounds).toEqual(['control'])
  })

  it('requires the head of a small group and the controlled company above its thresholds', () => {
    const head = auditor('2026-12-31', { balanceSheetTotalCents: 1 * M, turnoverCents: 1 * M, averageHeadcount: 2 }, { group: { balanceSheetTotalCents: 6 * M, turnoverCents: 12 * M, averageHeadcount: 60 } })
    expect(head.grounds).toEqual(['group-head'])
    expect(head.mandatDeTroisExercicesPossible).toBe(true)
    expect(auditor('2026-12-31', { balanceSheetTotalCents: 3 * M, turnoverCents: 6 * M, averageHeadcount: 10 }, { controlledByGroupHead: true }).grounds).toEqual(['controlled-company'])
    expect(auditor('2026-12-31', { balanceSheetTotalCents: 2 * M, turnoverCents: 4 * M, averageHeadcount: 10 }, { controlledByGroupHead: true }).designationObligatoire).toBe(false)
  })

  it('gives a three-exercice mandate on the request of a third of the capital since 21 July 2019', () => {
    const r = auditor('2026-12-31', ZERO, { associatesRequest: true })
    expect(r.grounds).toEqual(['associates-request'])
    expect(r.mandatDeTroisExercices).toBe(true)
    expect(optional(r.finALExpirationDuMandat)).toBeNull()
    expect(auditor('2019-07-20', ZERO, { associatesRequest: true }).designationObligatoire).toBe(false)
  })

  it('ends the obligation when two exercices stay below the thresholds', () => {
    const small = { balanceSheetTotalCents: 1 * M, turnoverCents: 2 * M, averageHeadcount: 5 }
    expect(optional(auditor('2026-12-31', small, { previous: small }).finALExpirationDuMandat)).toBe(true)
    const big = { balanceSheetTotalCents: 6 * M, turnoverCents: 12 * M, averageHeadcount: 5 }
    expect(optional(auditor('2026-12-31', small, { previous: big }).finALExpirationDuMandat)).toBe(false)
  })

  it('holds no rule before 2009', () => {
    expect(auditor('2008-12-31', ZERO).applicable).toBe(false)
    expect(textInForce(Ccom_l227_9_1, '2008-12-31')).toBeNull()
  })
})

describe('documents de gestion prévisionnelle (C. com. L232-2, R232-2 to R232-7)', () => {
  const provisional = (closing: string, employees: number, turnoverCents: number, o: { previous?: { employees: number; turnoverCents: number }; previouslySubject?: boolean } = {}) =>
    Ccom_r232_7.documentsDeGestionPrevisionnelle({
      ...on(closing),
      clotureDeLExerciceSuivantIn: date(`${Number(closing.slice(0, 4)) + 1}${closing.slice(4)}`),
      dernierExerciceIn: { salaries: decimal(employees), chiffreAffaires: money(turnoverCents) },
      exercicePrecedentIn: { salaries: decimal(o.previous?.employees ?? 0), chiffreAffaires: money(o.previous?.turnoverCents ?? 0) },
      dejaAssujettieIn: o.previouslySubject ?? false,
    })

  it('lists the documents and their last days for a company of 300 employees', () => {
    const r = provisional('2025-12-31', 300, 25 * M)
    expect(r.critereRempli).toBe(true)
    expect(r.assujettie).toBe(true)
    expect(Object.fromEntries(r.documents.map((d) => [d.document.tag, isoDate(d.etabliAuPlusTard)]))).toEqual({
      PlanDeFinancementPrevisionnel: '2026-04-30',
      CompteDeResultatPrevisionnel: '2026-04-30',
      SituationDuPremierSemestre: '2026-10-31',
      RevisionDuCompteDeResultatPrevisionnel: '2026-10-31',
      SituationDuSecondSemestre: '2027-04-30',
      TableauDeFinancement: '2027-04-30',
    })
    const plan = r.documents.find((d) => d.document.tag === 'PlanDeFinancementPrevisionnel')
    expect(plan && isoDate(plan.communiqueAuPlusTard)).toBe('2026-05-08')
  })

  it('counts 18 M€ of turnover and keeps a subject company until two exercices are below', () => {
    expect(provisional('2025-12-31', 10, 18 * M).assujettie).toBe(true)
    expect(provisional('2025-12-31', 299, 18 * M - 1).assujettie).toBe(false)
    const stays = provisional('2025-12-31', 10, 1 * M, { previouslySubject: true, previous: { employees: 320, turnoverCents: 0 } })
    expect(stays.assujettie).toBe(true)
    expect(stays.critereRempli).toBe(false)
  })

  it('gives eight days to send a document', () => {
    expect(isoDate(Ccom_r232_6.communication(on('2026-04-30')).dernierJour)).toBe('2026-05-08')
  })
})

describe('participations in the report and the annex (C. com. L233-6, L233-13, L233-15)', () => {
  // A share of the capital or of the votes given in basis points.
  const share = (bp: number) => decimal(`${bp}/10000`)
  const stake = (opening: number, closing: number, controlTaken = false) =>
    Ccom_l233_6.priseDeParticipation({ ...on('2026-12-31'), fractionALOuvertureIn: share(opening), fractionALaClotureIn: share(closing), siegeEnFranceIn: true, controlePrisIn: controlTaken })
  const holder = (opening: number, closing: number) =>
    Ccom_l233_13.detenteur({ ...on('2026-12-31'), fractionALOuvertureIn: share(opening), fractionALaClotureIn: share(closing), societeControleeIn: false })
  const table = (day: string, closings: number[]) => Ccom_l233_15.tableau({ ...on(day), fractionsDetenuesIn: closings.map(share) })

  it('mentions stakes, the annex table and the holders', () => {
    const filiale = stake(0, 6000, true)
    expect(filiale.mentionRequise).toBe(true)
    expect(filiale.seuilDepasse.tag).toBe('Moitie')
    expect(stake(100, 300).mentionRequise).toBe(false)
    expect(table('2026-12-31', [6000, 300]).tableauRequis).toBe(true)
    const sole = holder(10_000, 10_000)
    expect(sole.identiteMentionnee || sole.modification || sole.partDeLaSocieteControleeMentionnee).toBe(true)
    expect(sole).toMatchObject({ modification: false, partDeLaSocieteControleeMentionnee: false })
    expect(sole.seuilDepasse.tag).toBe('DixNeufVingtiemes')
    const minority = holder(0, 400)
    expect(minority.identiteMentionnee || minority.modification || minority.partDeLaSocieteControleeMentionnee).toBe(false)
  })

  it('needs no table below a tenth and holds no table rule before 2016', () => {
    expect(table('2026-12-31', [900]).tableauRequis).toBe(false)
    expect(textInForce(Ccom_l233_15, '2015-12-31')).toBeNull()
  })
})
