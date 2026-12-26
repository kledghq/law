import { describe, expect, it } from 'vitest'
import * as Ca3_2025_cadre_a from '../../src/modules/Ca3_2025_cadre_a.js'
import * as Ca3_2025_cadre_b from '../../src/modules/Ca3_2025_cadre_b.js'
import * as Ca3_2026_cadre_a from '../../src/modules/Ca3_2026_cadre_a.js'
import * as Ca3_2026_cadre_b from '../../src/modules/Ca3_2026_cadre_b.js'
import * as Cgi_1788_a from '../../src/modules/Cgi_1788_a.js'
import * as Cgi_259_0 from '../../src/modules/Cgi_259_0.js'
import * as Cgi_286_quater from '../../src/modules/Cgi_286_quater.js'
import * as Cgi_289_b from '../../src/modules/Cgi_289_b.js'
import * as Cgi_289_d from '../../src/modules/Cgi_289_d.js'
import * as Cgi_298_sexdecies_f from '../../src/modules/Cgi_298_sexdecies_f.js'
import * as Cgian2_242_0_r from '../../src/modules/Cgian2_242_0_r.js'
import * as Cgian2_242_0_t from '../../src/modules/Cgian2_242_0_t.js'
import * as Cgian2_242_0_u from '../../src/modules/Cgian2_242_0_u.js'
import * as Cgian3_96_k from '../../src/modules/Cgian3_96_k.js'
import * as Cgian3_96_n from '../../src/modules/Cgian3_96_n.js'
import * as Cibs_l216_42 from '../../src/modules/Cibs_l216_42.js'
import * as Cibs_l216_43 from '../../src/modules/Cibs_l216_43.js'
import { cents, date, integer, isoDate, money, optional, textInForce } from '../../src/valeurs.js'

const eur = (n: number) => Math.round(n * 100)
const TWO_POW_31 = 2 ** 31

type Op = 'intraEuSupply' | 'callOffStock' | 'serviceTaxedAtCustomer' | 'other'
const O = Cgi_289_b.Operation
const OPERATIONS = { intraEuSupply: O.LivraisonIntracommunautaireExoneree, callOffStock: O.BiensSousContratDeDepot, serviceTaxedAtCustomer: O.PrestationTaxeeChezLePreneur, other: O.AutreOperation }

/** The état récapitulatif of CGI 289 B, and its deadline from ann. III 96 K (goods) or 96 N (services), counted from the month declared. */
function statement(day: string, op: Op, o: { identified?: boolean; f293B?: boolean; f293Bbis?: boolean; monthDay?: string; adjustment?: boolean } = {}) {
  const r = Cgi_289_b.etatRecapitulatif({
    dateAppreciationIn: date(day),
    operationIn: OPERATIONS[op](null),
    identifieIn: o.identified ?? true,
    franchise293BIn: o.f293B ?? false,
    franchise293BBisIn: o.f293Bbis ?? false,
    montantIn: (o.adjustment ? Cgi_289_b.Montant.Regularisation : Cgi_289_b.Montant.MontantDeLOperation)(null),
    dateDuMoisDeclareIn: date(o.monthDay ?? day),
  })
  let dueDate: string | null = null
  if (r.etatADeposer.tag === 'EtatDesLivraisonsDeBiens') {
    const k = Cgian3_96_k.delaiDeTransmission({ dateAppreciationIn: r.moisDeclare })
    if (k.applicable) dueDate = isoDate(k.dateLimite)
  } else if (r.etatADeposer.tag === 'EtatDesPrestationsDeServices') {
    const n = Cgian3_96_n.etatDesServices({ dateAppreciationIn: r.moisDeclare, identifieEnFranceIn: true, preneurRedevableDansUnAutreEtatIn: true, franchise293BIn: false })
    if (n.du) dueDate = isoDate(n.dateLimite)
  }
  const keep = optional(r.conservationJusquAu)
  return { etat: r.etatADeposer.tag, declaredMonth: isoDate(r.moisDeclare), dueDate, paperAllowed: r.papierAdmis, keepDocumentsUntil: keep === null ? null : isoDate(keep) }
}

describe('état récapitulatif (CGI art. 289 B, ann. III art. 96 K and 96 N)', () => {
  it('has no rule before 2022', () => {
    expect(textInForce(Cgi_289_b, '2021-12-31')).toBeNull()
  })
  it('puts an exempt intra-EU supply on the goods statement, due on the tenth working day of the next month', () => {
    expect(textInForce(Cgi_289_b, '2022-01-01')?.version).toBe('Cgi289b2022_01_01')
    expect(textInForce(Cgian3_96_k, '2022-01-01')?.text?.source).toBe('LEGIARTI000045131930')
    expect(statement('2022-01-01', 'intraEuSupply', { monthDay: '2022-01-15' })).toEqual({ etat: 'EtatDesLivraisonsDeBiens', declaredMonth: '2022-01-01', dueDate: '2022-02-11', keepDocumentsUntil: '2028-01-01', paperAllowed: false })
    // May 2024: 1, 8 and 9 are holidays, Sundays 5 and 12 do not count, Saturdays do.
    expect(statement('2024-04-30', 'callOffStock').dueDate).toBe('2024-05-15')
  })
  it('puts a service taxed at the customer on the services statement (DES)', () => {
    expect(statement('2026-03-31', 'serviceTaxedAtCustomer')).toMatchObject({ etat: 'EtatDesPrestationsDeServices', declaredMonth: '2026-03-01', dueDate: '2026-04-13', keepDocumentsUntil: null })
    expect(textInForce(Cgian3_96_n, '2026-03-01')?.text?.source).toBe('LEGIARTI000022497135')
  })
  it('declares an adjustment in the month it is notified', () => {
    expect(statement('2023-05-20', 'intraEuSupply', { adjustment: true, monthDay: '2023-09-12' }).declaredMonth).toBe('2023-09-01')
  })
  it('asks nothing of a company without a VAT number, or for another operation', () => {
    expect(statement('2025-03-03', 'serviceTaxedAtCustomer', { identified: false })).toMatchObject({ etat: 'AucunEtat', dueDate: null })
    expect(statement('2025-03-03', 'other').etat).toBe('AucunEtat')
  })
  it('allows paper for the franchise: goods in 2022, services from 2023, 293 B bis from 2025', () => {
    expect(statement('2022-12-31', 'intraEuSupply', { f293B: true }).paperAllowed).toBe(true)
    expect(statement('2022-12-31', 'serviceTaxedAtCustomer', { f293B: true }).paperAllowed).toBe(false)
    expect(statement('2023-01-01', 'intraEuSupply', { f293B: true }).paperAllowed).toBe(false)
    expect(statement('2023-01-01', 'serviceTaxedAtCustomer', { f293B: true }).paperAllowed).toBe(true)
    expect(statement('2024-12-31', 'serviceTaxedAtCustomer', { f293Bbis: true }).paperAllowed).toBe(false)
    expect(statement('2025-01-01', 'serviceTaxedAtCustomer', { f293Bbis: true }).paperAllowed).toBe(true)
  })
  it('stays in force after 2027 (ordonnance 2025-1247, art. 15)', () => {
    expect(textInForce(Cgi_289_b, '2027-01-01')?.version).toBe('Cgi289b2025_01_01')
    expect(statement('2027-01-01', 'serviceTaxedAtCustomer')).toMatchObject({ etat: 'EtatDesPrestationsDeServices', dueDate: '2027-02-11' })
  })
})

type Breach = 'statementLate' | 'registersNotKept' | 'statementErrors' | 'registerErrors' | 'informationBreach' | 'shortagesOrSurpluses' | 'undeclaredVat'
const M = Cgi_1788_a.Manquement
const BREACHES = {
  statementLate: M.EtatNonProduit,
  registersNotKept: M.RegistresNonTenus,
  statementErrors: M.OmissionDansLesEtats,
  registerErrors: M.OmissionDansLesRegistres,
  informationBreach: M.ManquementALInformation,
  shortagesOrSurpluses: M.ManquantsOuExcedents,
  undeclaredVat: M.TaxeNonMentionnee,
}
const fine = (day: string, breach: Breach, o: { notice?: boolean; count?: number; computed?: number; deductible?: number; selfSupply?: boolean; untaxed?: number; base?: number } = {}) => {
  const r = Cgi_1788_a.amende({
    dateAppreciationIn: date(day),
    manquementIn: BREACHES[breach](null),
    miseEnDemeureSansEffetIn: o.notice ?? false,
    nombreDeManquementsIn: integer(o.count ?? 0),
    taxeCalculeeIn: money(o.computed ?? 0),
    sommeDeductibleIn: money(o.deductible ?? 0),
    livraisonASoiMemeIn: o.selfSupply ?? false,
    coutsNonGrevesIn: money(o.untaxed ?? 0),
    baseDImpositionIn: money(o.base ?? 0),
  })
  return { provided: r.prevue, fineCents: cents(r.amende) }
}

describe('amende (CGI art. 1788 A)', () => {
  it('has no rule before 2022', () => {
    expect(textInForce(Cgi_1788_a, '2021-12-31')).toBeNull()
  })
  it('fines a late statement 750 €, 1 500 € after a formal notice, until 2030-06-30', () => {
    expect(fine('2022-01-01', 'statementLate').fineCents).toBe(eur(750))
    expect(fine('2027-01-01', 'statementLate', { notice: true }).fineCents).toBe(eur(1500))
    expect(textInForce(Cgi_1788_a, '2027-01-01')?.version).toBe('Cgi1788a2027_01_01')
    expect(fine('2030-07-01', 'statementLate')).toEqual({ provided: false, fineCents: 0 })
  })
  it('fines 15 € per error in the statements, 1 500 € at most', () => {
    expect(fine('2025-05-01', 'statementErrors', { count: 3 }).fineCents).toBe(eur(45))
    expect(fine('2025-05-01', 'statementErrors', { count: 101 }).fineCents).toBe(eur(1500))
    expect(fine('2024-01-01', 'registerErrors', { count: 200 }).fineCents).toBe(eur(3000))
  })
  it('adds the information breach from 2030-07-01', () => {
    expect(fine('2030-06-30', 'informationBreach', { count: 2 }).provided).toBe(false)
    expect(fine('2030-07-01', 'informationBreach', { count: 2 }).fineCents).toBe(eur(30))
  })
  it('fines 5 % of the undeclared deductible VAT, prorated for a self-supply, above 2^31 cents', () => {
    expect(fine('2026-12-31', 'undeclaredVat', { deductible: eur(2000) }).fineCents).toBe(eur(100))
    expect(fine('2027-01-01', 'undeclaredVat', { deductible: eur(2000), selfSupply: true, untaxed: eur(25000), base: eur(100000) }).fineCents).toBe(eur(25))
    expect(fine('2031-01-01', 'undeclaredVat', { deductible: 25 * TWO_POW_31 }).fineCents).toBe(5 * TWO_POW_31 / 4)
    expect(fine('2026-06-01', 'shortagesOrSurpluses', { computed: eur(1000) }).fineCents).toBe(eur(800))
  })
})

const P = Cgi_259_0.Preneur
const treatedAsTaxable = (day: string, preneur: Cgi_259_0.Preneur, identified = false) =>
  Cgi_259_0.preneurAssujetti({ dateAppreciationIn: date(day), preneurIn: preneur, identifieIn: identified }).considereCommeAssujetti

describe('preneur assujetti (CGI art. 259-0)', () => {
  it('treats a taxable person and an identified non-taxable legal person as taxable', () => {
    expect(treatedAsTaxable('2010-01-01', P.Assujetti(null))).toBe(true)
    expect(treatedAsTaxable('2026-12-31', P.PersonneMoraleNonAssujettie(null), true)).toBe(true)
    expect(treatedAsTaxable('2026-12-31', P.PersonneMoraleNonAssujettie(null))).toBe(false)
    expect(treatedAsTaxable('2026-12-31', P.Particulier(null), true)).toBe(false)
  })
  it('has no rule before 2010 nor from 2027, when the CIBS takes over', () => {
    expect(textInForce(Cgi_259_0, '2009-12-31')).toBeNull()
    expect(textInForce(Cgi_259_0, '2027-01-01')).toBeNull()
  })
})

const oss = (day: string, establishedInEu: boolean, customerNonTaxableInEu = true) => {
  const r = Cgi_298_sexdecies_f.regimeParticulier({ dateAppreciationIn: date(day), etabliDansLUnionIn: establishedInEu, destinataireNonAssujettiDansLUnionIn: customerNonTaxableInEu })
  const reg = Cgi_298_sexdecies_f.registre({ dateAppreciationIn: date(day) })
  return { eligible: r.peutSePrevaloir, periodStart: isoDate(r.debutPeriode), periodEnd: isoDate(r.finPeriode), returnEvenWithoutSupplies: r.declarationMemeSansOperation, registerKeptUntil: reg.prevu ? isoDate(reg.conservationJusquAu) : null }
}

describe('non-Union OSS (CGI art. 298 sexdecies F)', () => {
  it('has no rule before 2021-07-01', () => {
    expect(textInForce(Cgi_298_sexdecies_f, '2021-06-30')).toBeNull()
  })
  it('is open to a supplier not established in the EU, quarter by quarter', () => {
    expect(oss('2021-07-01', false)).toMatchObject({ eligible: true, periodStart: '2021-07-01', periodEnd: '2021-09-30', returnEvenWithoutSupplies: true })
    expect(oss('2025-11-30', true).eligible).toBe(false)
    expect(oss('2025-11-30', false, false).eligible).toBe(false)
  })
  it('keeps the register ten years until 2026, no register rule from 2027', () => {
    expect(oss('2026-12-31', false).registerKeptUntil).toBe('2036-12-31')
    expect(oss('2027-01-01', false)).toMatchObject({ eligible: true, registerKeptUntil: null })
  })
  it('lets a later return correct one within three years (5 bis)', () => {
    const fix = (day: string) => Cgi_298_sexdecies_f.modificationDeclaration({ dateAppreciationIn: date(day), dateLimiteInitialeIn: date('2024-01-31') })
    const r = fix('2027-01-31')
    expect(isoDate(r.dateLimiteModification)).toBe('2027-01-31')
    expect(r.dansLeDelai).toBe(true)
    expect(fix('2027-02-01').dansLeDelai).toBe(false)
  })
})

type Situation = 'sentForTemporaryUseOrWorks' | 'callOffStockSent' | 'callOffStockReceived' | 'processing' | 'worksOnGoodsReceived'
const S = Cgi_286_quater.Situation
const SITUATIONS = {
  sentForTemporaryUseOrWorks: S.BiensExpediesPourUtilisationTemporaireOuTravaux,
  callOffStockSent: S.StocksSousContratDeDepotTransferes,
  callOffStockReceived: S.StocksSousContratDeDepotRecus,
  processing: S.Faconnier,
  worksOnGoodsReceived: S.TravauxSurBiensRecusDUnAutreEtat,
}
const register286 = (day: string, s: Situation) => Cgi_286_quater.registre({ dateAppreciationIn: date(day), situationIn: SITUATIONS[s](null) }).du
const registerL21642 = (day: string, t: Cibs_l216_42.Transport) => Cibs_l216_42.registre({ dateAppreciationIn: date(day), transportIn: t }).du
const registerL21643 = (day: string, b: Cibs_l216_43.BiensRecus) => Cibs_l216_43.registre({ dateAppreciationIn: date(day), biensIn: b }).du

describe('registers of goods moved between member states (CGI art. 286 quater; CIBS L216-42 and L216-43)', () => {
  it('has no rule before 2020', () => {
    expect(textInForce(Cgi_286_quater, '2019-12-31')).toBeNull()
    expect(textInForce(Cibs_l216_42, '2019-12-31')).toBeNull()
    expect(textInForce(Cibs_l216_43, '2019-12-31')).toBeNull()
  })
  it('asks for the registers of 286 quater until 2026', () => {
    for (const s of Object.keys(SITUATIONS) as Situation[]) expect(register286('2026-12-31', s)).toBe(true)
  })
  it('moves goods sent to CIBS L216-42 from 2027, call-off stock until 2028-06-30', () => {
    expect(register286('2027-01-01', 'sentForTemporaryUseOrWorks')).toBe(false)
    expect(registerL21642('2027-01-01', Cibs_l216_42.Transport.PresenceTemporaire(null))).toBe(true)
    expect(register286('2028-06-30', 'callOffStockSent')).toBe(false)
    expect(registerL21642('2028-06-30', Cibs_l216_42.Transport.StocksSousContratDeDepot(null))).toBe(true)
    expect(registerL21642('2028-07-01', Cibs_l216_42.Transport.StocksSousContratDeDepot(null))).toBe(false)
    expect(register286('2028-07-01', 'callOffStockSent')).toBe(false)
  })
  it('keeps 286 quater, II after 2027 and adds CIBS L216-43; received call-off stock until 2027-06-30', () => {
    expect(register286('2027-01-01', 'processing')).toBe(true)
    expect(registerL21643('2027-01-01', Cibs_l216_43.BiensRecus.TravailAFacon(null))).toBe(true)
    const received = (day: string) => register286(day, 'callOffStockReceived') || registerL21643(day, Cibs_l216_43.BiensRecus.StocksSousContratDeDepot(null))
    expect(received('2027-06-30')).toBe(true)
    expect(received('2027-07-01')).toBe(false)
    expect(register286('2027-07-01', 'worksOnGoodsReceived') || registerL21643('2027-07-01', Cibs_l216_43.BiensRecus.PerfectionnementIntraEuropeen(null))).toBe(true)
  })
})

const refund = (day: string, periodStart: string, vat: number, o: { established?: boolean; invoiceBase?: number; fuel?: boolean } = {}) => {
  const d = date(day)
  const r = Cgian2_242_0_r.demande({ dateAppreciationIn: d, baseDImpositionIn: money(o.invoiceBase ?? 0), carburantIn: o.fuel ?? false })
  const u = Cgian2_242_0_u.montant({ dateAppreciationIn: d, taxeIn: money(vat) })
  return {
    canClaim: Cgi_289_d.demande({ dateAppreciationIn: d, etabliEnFranceIn: o.established ?? true }).peutDemander,
    lastDay: isoDate(r.dateLimite),
    periodAllowed: Cgian2_242_0_t.periode({ dateAppreciationIn: d, debutIn: date(periodStart) }).admise,
    minimumCents: cents(u.seuil),
    minimumReached: u.atteint,
    copyRequired: r.copieJointe,
  }
}

describe('refund of VAT paid in another member state (CGI art. 289 D; ann. II art. 242-0 R, T and U)', () => {
  it('has no rule before 2018-10-10', () => {
    expect(textInForce(Cgian2_242_0_r, '2018-10-09')).toBeNull()
  })
  it('gives 30 September of the next year, the period and the 400 € or 50 € minimum', () => {
    expect(refund('2025-12-31', '2025-01-01', eur(50))).toMatchObject({ canClaim: true, lastDay: '2026-09-30', periodAllowed: true, minimumCents: eur(50), minimumReached: true })
    expect(refund('2026-03-31', '2026-01-01', eur(399.99))).toMatchObject({ lastDay: '2027-09-30', periodAllowed: true, minimumCents: eur(400), minimumReached: false })
    expect(refund('2026-02-28', '2026-01-01', eur(1000)).periodAllowed).toBe(false)
    expect(refund('2026-12-31', '2026-12-01', eur(60)).periodAllowed).toBe(true)
  })
  it('asks for the copy of an invoice from 1 000 €, 250 € for fuel, above 2^31 cents', () => {
    expect(refund('2026-06-30', '2026-04-01', TWO_POW_31, { invoiceBase: eur(1000) })).toMatchObject({ copyRequired: true, minimumReached: true })
    expect(refund('2026-06-30', '2026-04-01', eur(500), { invoiceBase: eur(999.99) }).copyRequired).toBe(false)
    expect(refund('2026-06-30', '2026-04-01', eur(500), { invoiceBase: eur(250), fuel: true }).copyRequired).toBe(true)
  })
  it('stays in force after 2027 and refuses a company not established in France', () => {
    expect(refund('2027-03-31', '2027-01-01', eur(500)).canClaim).toBe(true)
    expect(refund('2027-03-31', '2027-01-01', eur(500), { established: false }).canClaim).toBe(false)
  })
})

describe('CA3 lines: intra-EU trade and reverse charge (notice of the CA3)', () => {
  const forms = { 2025: [Ca3_2025_cadre_a, Ca3_2025_cadre_b], 2026: [Ca3_2026_cadre_a, Ca3_2026_cadre_b] } as const
  it.each([2025, 2026] as const)('places each operation on its line (millésime %i)', (millesime) => {
    const [a, b] = forms[millesime]
    const Op = a.OperationParticuliere
    const line = (op: Ca3_2026_cadre_a.OperationParticuliere) => a.ligneDeLOperation({ operationIn: op }).ligne.tag
    expect(line(Op.AchatDePrestationsAUnNonEtabli(null))).toBe('LigneA3')
    expect(line(Op.AcquisitionIntracommunautaire(null))).toBe('LigneB2')
    expect(b.ligneDeLaTvaDesAcquisitionsIntracommunautaires({}).ligne.tag).toBe('Ligne17')
    expect(line(Op.AchatAUnNonEtabliArticle283_1(null))).toBe('LigneB4')
    expect(line(Op.PrestationAUnPreneurEtabliALEtranger(null))).toBe('LigneE2')
    expect(line(Op.VenteADistanceTaxableDansUnAutreEtat(null))).toBe('LigneE3')
    expect(line(Op.LivraisonIntracommunautaire(null))).toBe('LigneF2')
    expect(line(Op.Importation(null))).toBe('LigneA4')
    expect(b.ligneDeLaTvaDeductibleSurImportations({}).ligne.tag).toBe('Ligne24')
  })
})
