import { describe, expect, it } from 'vitest'
import * as Cgi_269 from '../../src/modules/Cgi_269.js'
import * as Cgi_271 from '../../src/modules/Cgi_271.js'
import * as Cgi_272 from '../../src/modules/Cgi_272.js'
import * as Cgian2_242_nonies_a from '../../src/modules/Cgian2_242_nonies_a.js'
import * as Cibs_l214_12 from '../../src/modules/Cibs_l214_12.js'
import * as Cibs_l214_14 from '../../src/modules/Cibs_l214_14.js'
import * as Cibs_l214_2 from '../../src/modules/Cibs_l214_2.js'
import * as Cibs_l214_3 from '../../src/modules/Cibs_l214_3.js'
import * as Cibs_l214_6 from '../../src/modules/Cibs_l214_6.js'
import * as Cibs_l214_7 from '../../src/modules/Cibs_l214_7.js'
import * as Cibs_l216_7 from '../../src/modules/Cibs_l216_7.js'
import * as Cibs_l224_2 from '../../src/modules/Cibs_l224_2.js'
import { cents, date, isoDate, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const O = Cgi_269.Operation
type Operation = keyof typeof O

/** CGI 269, 2: the moment the VAT is due and whether an advance payment makes it due. */
const exigibilite = (day: string, operation: Operation, optionDebitsIn = false) => {
  const r = Cgi_269.exigibilite({ ...on(day), operationIn: O[operation](null), optionDebitsIn })
  return { moment: r.moment.tag, acompteExigible: r.acompteExigible }
}

describe('when VAT is due (CGI 269, 2; CIBS L214-2 to L214-7 from 2027)', () => {
  it('makes the VAT of goods due on delivery, and on advance payments from 2023 (269, 2, a)', () => {
    expect(textInForce(Cgi_269, '2022-12-31')?.version).toBe('Cgi269_2022_01_01')
    expect(exigibilite('2022-12-31', 'LivraisonDeBiens')).toEqual({ moment: 'FaitGenerateur', acompteExigible: false })
    expect(textInForce(Cgi_269, '2023-01-01')).toEqual({ version: 'Cgi269_2023_01_01', text: expect.objectContaining({ source: 'LEGIARTI000044983827' }) })
    expect(exigibilite('2023-01-01', 'LivraisonDeBiens')).toEqual({ moment: 'FaitGenerateur', acompteExigible: true })
  })
  it('makes the VAT of services due on payment, or on the invoice with the option for debits (269, 2, c)', () => {
    expect(exigibilite('2026-12-12', 'PrestationDeServices')).toEqual({ moment: 'Encaissement', acompteExigible: true })
    expect(textInForce(Cgi_269, '2014-06-30')?.version).toBe('Cgi269_2013_01_01')
    expect(exigibilite('2014-06-30', 'PrestationDeServices', true)).toEqual({ moment: 'Debit', acompteExigible: true })
  })
  it('covers reverse-charged services and intra-Community acquisitions (269, 2, b bis and d)', () => {
    expect(textInForce(Cgi_269, '2021-07-01')?.version).toBe('Cgi269_2021_07_01')
    expect(exigibilite('2021-07-01', 'PrestationDueParLePreneur')).toEqual({ moment: 'FaitGenerateur', acompteExigible: true })
    expect(textInForce(Cgi_269, '2014-12-22')?.version).toBe('Cgi269_2014_12_22')
    expect(exigibilite('2014-12-22', 'AcquisitionIntracommunautaire')).toEqual({ moment: 'QuinzeDuMoisSuivant', acompteExigible: false })
  })
  it('reads the CIBS from 1 January 2027', () => {
    expect(textInForce(Cgi_269, '2026-12-31')?.version).toBe('Cgi269_2023_01_01')
    expect(textInForce(Cibs_l214_2, '2026-12-31')).toBeNull()
    expect(textInForce(Cibs_l214_2, '2027-01-01')).toEqual({ version: 'Cibsl2142_2027_01_01', text: expect.objectContaining({ source: 'LEGIARTI000054525657' }) })
    expect(Cibs_l214_2.exigibiliteLivraison(on('2027-01-01'))).toEqual({ exigibleAuFaitGenerateur: true, exigibleALaPerceptionAnticipee: true })
    expect(textInForce(Cibs_l214_6, '2027-01-01')?.version).toBe('Cibsl2146_2027_01_01')
    expect(Cibs_l214_6.exigibilitePrestation({ ...on('2027-01-01'), optionDebitsIn: false })).toEqual({ exigibleALEmissionDeLaFacture: false, exigibleALaPerception: true })
    // With the option for debits (L214-9): on the issue of the invoice.
    expect(Cibs_l214_6.exigibilitePrestation({ ...on('2027-01-01'), optionDebitsIn: true })).toEqual({ exigibleALEmissionDeLaFacture: true, exigibleALaPerception: true })
    expect(textInForce(Cibs_l214_7, '2027-01-01')?.version).toBe('Cibsl2147_2027_01_01')
    expect(Cibs_l214_7.exigibiliteServiceEtranger(on('2027-01-01'))).toEqual({ exigibleAuFaitGenerateur: true, exigibleALaPerceptionAnticipee: true })
    expect(textInForce(Cibs_l214_3, '2027-01-01')?.version).toBe('Cibsl2143_2027_01_01')
  })
  it('has no rule before 2013 and refuses bad dates', () => {
    expect(textInForce(Cgi_269, '2012-12-31')).toBeNull()
    expect(() => date('2026-02-30')).toThrow()
  })
})

describe('when VAT becomes deductible (CGI 271, I, 2; CIBS L222-2 and L224-2 from 2027)', () => {
  const naissance = (day: string, operation: Operation, optionDebitsRedevableIn = false) => {
    const r = Cgi_271.naissanceDroitDeduction({ ...on(day), operationIn: O[operation](null), optionDebitsRedevableIn })
    return { moment: r.moment.tag, acompteOuvreDroit: r.acompteOuvreDroit }
  }
  it('follows the VAT due at the supplier', () => {
    expect(textInForce(Cgi_271, '2026-12-12')).toEqual({ version: 'Cgi271_2026_02_21', text: expect.objectContaining({ source: 'LEGIARTI000053545646' }) })
    expect(naissance('2026-12-12', 'PrestationDeServices')).toEqual({ moment: 'Encaissement', acompteOuvreDroit: true })
    expect(naissance('2026-12-12', 'PrestationDeServices', true).moment).toBe('Debit')
    expect(textInForce(Cgi_271, '2022-12-31')?.version).toBe('Cgi271_2022_01_01')
    expect(naissance('2022-12-31', 'LivraisonDeBiens')).toEqual({ moment: 'FaitGenerateur', acompteOuvreDroit: false })
    expect(textInForce(Cgi_271, '2023-12-31')?.version).toBe('Cgi271_2023_12_31')
    expect(naissance('2023-12-31', 'LivraisonDeBiens')).toEqual({ moment: 'FaitGenerateur', acompteOuvreDroit: true })
  })
  it('reads the CIBS from 2027 (the VAT due at the supplier, L214-6) and has no rule before 2013', () => {
    expect(Cibs_l214_6.exigibilitePrestation({ ...on('2027-01-01'), optionDebitsIn: false })).toEqual({ exigibleALEmissionDeLaFacture: false, exigibleALaPerception: true })
    expect(textInForce(Cgi_271, '2012-12-31')).toBeNull()
  })
  it('needs the VAT due and the invoice, from 2027 (L224-2)', () => {
    const due = (day: string, faitGenerateurIntervenuIn: boolean, documentDetenuIn: boolean, preuvesAccepteesIn = false) => Cibs_l224_2.exigibiliteDroitDeduction({ ...on(day), faitGenerateurIntervenuIn, documentDetenuIn, preuvesAccepteesIn }).exigible
    expect(due('2027-01-01', true, true)).toBe(true)
    expect(due('2027-01-01', true, false)).toBe(false)
    expect(due('2027-01-01', true, false, true)).toBe(true)
    expect(due('2027-01-01', false, true)).toBe(false)
    expect(textInForce(Cibs_l224_2, '2026-12-31')).toBeNull()
  })
})

describe('VAT due on a part payment (CGI 269, 2; CIBS L216-7)', () => {
  const cgi = (day: string, vat: number, total: number, paid: number) => cents(Cgi_269.taxeExigibleEncaissement({ ...on(day), taxeIn: money(vat), prixIn: money(total), encaissementIn: money(paid) }).taxeExigible)
  const cibs = (day: string, vat: number, total: number, paid: number) => cents(Cibs_l216_7.taxeGrevantContrepartie({ ...on(day), taxeIn: money(vat), prixIn: money(total), perceptionIn: money(paid) }).taxeConstatee)
  it('takes the share of the payment in the price, rounded to the cent', () => {
    expect(cgi('2024-05-02', 20_000, 120_000, 40_000)).toBe(6_667)
    expect(cgi('2024-05-02', 1_960, 11_960, 11_960)).toBe(1_960)
    expect(cgi('2024-05-02', 0, 0, 0)).toBe(0)
  })
  it('handles amounts above 2^31 cents', () => {
    expect(cgi('2026-12-12', 3_000_000_000, 18_000_000_000, 9_000_000_000)).toBe(1_500_000_000)
    expect(textInForce(Cibs_l216_7, '2027-01-01')?.version).toBe('Cibsl2167_2027_01_01')
    expect(cibs('2027-01-01', 3_000_000_000, 18_000_000_000, 9_000_000_000)).toBe(1_500_000_000)
  })
  it('has no rule before 2013', () => {
    expect(textInForce(Cgi_269, '2012-12-31')).toBeNull()
    expect(textInForce(Cibs_l216_7, '2012-12-31')).toBeNull()
  })
})

describe('due date of the VAT of an intra-Community acquisition (CGI 269, 2, d; CIBS L214-3)', () => {
  const cgi = (supply: string, invoice?: string, deposit = false) => {
    const r = Cgi_269.exigibiliteIntracommunautaire({ ...on(supply), dateFaitGenerateurIn: date(supply), factureDelivreeIn: invoice !== undefined, dateFactureIn: date(invoice ?? supply), factureAcompteIn: deposit })
    return { dueDate: isoDate(r.dateExigibilite), fifteenthOfNextMonth: isoDate(r.quinzeDuMoisSuivant) }
  }
  const cibs = (supply: string, invoice?: string, transfer = false) =>
    isoDate(Cibs_l214_3.exigibiliteIntraEuropeenne({ ...on(supply), dateFaitGenerateurIn: date(supply), toutFactureIn: invoice !== undefined, dateFactureIn: date(invoice ?? supply), transfertIn: transfer }).dateExigibilite)
  it('is the 15th of the next month, or an earlier invoice that is not a deposit invoice', () => {
    expect(cgi('2024-01-31')).toEqual({ dueDate: '2024-02-15', fifteenthOfNextMonth: '2024-02-15' })
    expect(cgi('2025-12-20', '2026-01-14').dueDate).toBe('2026-01-14')
    expect(cgi('2025-12-20', '2026-01-15').dueDate).toBe('2026-01-15')
    expect(cgi('2025-12-20', '2026-02-03').dueDate).toBe('2026-01-15')
    expect(cgi('2016-03-10', '2016-03-01', true).dueDate).toBe('2016-04-15')
  })
  it('reads the CIBS for supplies from 2027, where a transfer is due on the 15th', () => {
    expect(textInForce(Cibs_l214_3, '2027-01-20')?.version).toBe('Cibsl2143_2027_01_01')
    expect(cibs('2027-01-20', '2027-02-14')).toBe('2027-02-14')
    expect(cibs('2027-03-10', '2027-03-10', true)).toBe('2027-04-15')
    expect(cibs('2027-12-31')).toBe('2028-01-15')
    expect(textInForce(Cibs_l214_3, '2026-12-31')).toBeNull()
    expect(textInForce(Cgi_269, '2026-12-31')?.version).toBe('Cgi269_2023_01_01')
    expect(textInForce(Cgi_269, '2012-12-31')).toBeNull()
  })
})

describe('VAT of a cancelled or unpaid sale (CGI 272, 1; CIBS L214-12 and L214-14)', () => {
  const E = Cgi_272.Evenement
  const cgi = (day: string, event: keyof typeof E, corrected: boolean, vat: number) => {
    const r = Cgi_272.recuperationTaxe({ ...on(day), evenementIn: E[event](null), factureRectifieeIn: corrected, taxeIn: money(vat) })
    return { recoverable: r.recuperable, recoverableCents: cents(r.taxeRecuperable) }
  }
  it('needs an event and the corrected invoice', () => {
    expect(cgi('2026-12-12', 'SimpleImpaye', true, 20_000)).toEqual({ recoverable: false, recoverableCents: 0 })
    expect(textInForce(Cgi_272, '2015-12-31')?.version).toBe('Cgi272_2007_01_01')
    expect(cgi('2015-12-31', 'VenteResilieeOuAnnulee', true, 20_000)).toEqual({ recoverable: true, recoverableCents: 20_000 })
    expect(textInForce(Cgi_272, '2016-01-01')?.version).toBe('Cgi272_2016_01_01')
    expect(cgi('2016-01-01', 'CreanceDefinitivementIrrecouvrable', false, 20_000).recoverable).toBe(false)
    expect(cgi('2026-12-12', 'LiquidationJudiciairePrononcee', true, 3_000_000_000)).toEqual({ recoverable: true, recoverableCents: 3_000_000_000 })
    expect(textInForce(Cgi_272, '2026-12-12')?.text?.source).toBe('LEGIARTI000031817248')
  })
  it('reads the CIBS from 2027, the liquidation judiciaire staying under CGI 272', () => {
    expect(textInForce(Cibs_l214_12, '2027-01-01')?.version).toBe('Cibsl21412_2027_01_01')
    const cancelled = Cibs_l214_12.minorationAbsenceRealisation({ ...on('2027-01-01'), accordDesPartiesIn: true, constatDuJugeIn: false, taxeIn: money(20_000) })
    expect({ exigible: cancelled.exigible, minoration: cents(cancelled.minoration) }).toEqual({ exigible: true, minoration: 20_000 })
    const irrecoverable = (constatee: boolean) => Cibs_l214_14.minorationIrrecouvrabilite({ ...on('2027-01-01'), irrecouvrabiliteConstateeIn: constatee, taxeIn: money(20_000) })
    expect(textInForce(Cibs_l214_14, '2027-01-01')?.version).toBe('Cibsl21414_2027_01_01')
    expect(irrecoverable(true).exigible).toBe(true)
    const unpaid = irrecoverable(false)
    expect({ exigible: unpaid.exigible, minoration: cents(unpaid.minoration) }).toEqual({ exigible: false, minoration: 0 })
    expect(textInForce(Cgi_272, '2027-01-01')?.version).toBe('Cgi272_2016_01_01')
    expect(cgi('2027-01-01', 'LiquidationJudiciairePrononcee', true, 20_000).recoverable).toBe(true)
  })
  it('has no rule before 2007', () => {
    expect(textInForce(Cgi_272, '2006-12-31')).toBeNull()
  })
})

describe('invoices of 150 € HT at most (CGI ann. II 242 nonies A, II; BOI-TVA-DECLA-30-20-20-20)', () => {
  it('lets an invoice of 150 € HT at most leave out the 2° and 12° mentions', () => {
    const m = (day: string, amountExclVatCents: number, more: { excluded?: boolean; franchise?: boolean; art289I5?: boolean } = {}) => {
      const r = Cgian2_242_nonies_a.mentionsAllegees({
        ...on(day),
        montantHorsTaxeIn: money(amountExclVatCents),
        facture289I5In: more.art289I5 ?? false,
        emetteurEnFranchiseIn: more.franchise ?? false,
        livraison258A258BIn: more.excluded ?? false,
        livraisonExoneree262Ter298SexiesIn: false,
        operation289_0Ii1In: false,
      })
      return { ceilingCents: cents(r.seuil), optional: r.mentions2Et12Facultatives }
    }
    expect(textInForce(Cgian2_242_nonies_a, '2014-01-01')?.version).toBe('Cgian2242noniesa2013_04_26')
    expect(m('2014-01-01', 15_000)).toEqual({ ceilingCents: 15_000, optional: true })
    expect(m('2014-01-01', 15_001).optional).toBe(false)
    expect(m('2023-06-01', 10_000, { excluded: true }).optional).toBe(false)
    expect(m('2024-12-31', 3_000_000_000, { franchise: true }).optional).toBe(false)
    expect(m('2025-01-01', 3_000_000_000, { franchise: true }).optional).toBe(true)
    expect(m('2025-01-01', 3_000_000_000, { art289I5: true }).optional).toBe(true)
    expect(textInForce(Cgian2_242_nonies_a, '2013-04-25')).toBeNull()
  })
  it('admits the customer identifying himself on a restaurant bill of 150 € HT at most, from 2022-01-19', () => {
    const t = (day: string, amountExclVatCents: number, identified = true) => {
      const r = Cgian2_242_nonies_a.toleranceRestauration({ ...on(day), montantHorsTaxeIn: money(amountExclVatCents), identificationInscriteParLeClientIn: identified })
      return { applicable: r.applicable, ceilingCents: cents(r.seuil), toleranceApplies: r.toleranceAdmise, identificationSufficientToDeduct: r.identificationSuffisantePourDeduire }
    }
    expect(t('2026-03-02', 15_000)).toEqual({ applicable: true, ceilingCents: 15_000, toleranceApplies: true, identificationSufficientToDeduct: true })
    expect(t('2026-03-02', 3_000_000_000)).toMatchObject({ toleranceApplies: false, identificationSufficientToDeduct: false })
    expect(t('2026-03-02', 4_000, false)).toMatchObject({ toleranceApplies: true, identificationSufficientToDeduct: false })
    expect(t('2022-01-18', 4_000).applicable).toBe(false)
  })
})
