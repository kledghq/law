import { describe, expect, it } from 'vitest'
import * as Arrete_2025_12_15_165408_1 from '../../src/modules/Arrete_2025_12_15_165408_1.js'
import * as Arrete_2026_06_26_341315_1 from '../../src/modules/Arrete_2026_06_26_341315_1.js'
import * as Ca12_2025_cadre_vi from '../../src/modules/Ca12_2025_cadre_vi.js'
import * as Ca12_2026_cadre_iii from '../../src/modules/Ca12_2026_cadre_iii.js'
import * as Ca12_2026_cadre_vi from '../../src/modules/Ca12_2026_cadre_vi.js'
import * as Ca3_2025_cadre_b from '../../src/modules/Ca3_2025_cadre_b.js'
import * as Ca3_2026_cadre_b from '../../src/modules/Ca3_2026_cadre_b.js'
import * as Ccom_l441_10 from '../../src/modules/Ccom_l441_10.js'
import * as Cgian2_242_0_c from '../../src/modules/Cgian2_242_0_c.js'
import * as Demande3519_2017_demande from '../../src/modules/Demande3519_2017_demande.js'
import { absent, cents, date, decimal, decimalOf, int, isoDate, money, optional, percentOf, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const margin = (day: string) => Ccom_l441_10.majorationDuTauxSuppletif(on(day))

describe('default margin of the late payment rate (C. com. L441-10, II)', () => {
  it('is 10 points from the first day of L441-10, in both versions', () => {
    for (const day of ['2019-04-26', '2026-12-31', '2027-01-01']) {
      const r = margin(day)
      expect(r.applicable).toBe(true)
      expect(percentOf(r.majoration)).toBe(10)
      expect(decimalOf(r.majoration)).toBeCloseTo(0.1, 12)
    }
    expect(textInForce(Ccom_l441_10, '2026-12-31')?.version).toBe('Ccom2019')
    expect(textInForce(Ccom_l441_10, '2027-01-01')?.version).toBe('Ccom2027')
  })

  it('cites L441-10, II', () => {
    expect(textInForce(Ccom_l441_10, '2027-01-01')?.text?.source).toBe('LEGIARTI000054567689')
  })

  it('is not applicable before L441-10', () => {
    expect(textInForce(Ccom_l441_10, '2019-04-25')).toBeNull()
  })

  it('does not need the legal interest rate of the semester', () => {
    // No arrêté of the legal interest rate is held this far ahead (the last held is that of 2026-H2): the margin is known.
    expect(Arrete_2026_06_26_341315_1.tauxInteretLegal(on('2030-03-15')).enVigueur).toBe(false)
    expect(percentOf(margin('2030-03-15').majoration)).toBe(10)
  })

  it('is the margin the default penalty rate adds to the ECB rate', () => {
    const legal = Arrete_2025_12_15_165408_1.tauxInteretLegal(on('2026-03-15'))
    expect(legal.enVigueur).toBe(true)
    const r = Ccom_l441_10.tauxPenalitesRetard({ ...on('2026-03-15'), tauxConvenuIn: absent, tauxInteretLegalIn: legal.tauxAutresCas, tauxBceIn: decimal('0.0215') })
    expect(decimalOf(r.taux) - 0.0215).toBeCloseTo(decimalOf(margin('2026-03-15').majoration), 12)
  })
})

describe('3519-SD: the notarised mandate threshold', () => {
  const D = Demande3519_2017_demande.Depot
  const request = (depot: Demande3519_2017_demande.Depot, refundCents: number, creditCents: number) => Demande3519_2017_demande.demandeDeRemboursement({ depotIn: depot, remboursementDemandeIn: money(refundCents), creditIn: money(creditCents) })
  it('prints 5 300 €: a mandate for more is an acte authentique', () => {
    const at = request(D.EnCoursDAnnee(null), 530_000, 1_000_000)
    expect(cents(at.seuilDeLActeAuthentique)).toBe(530_000)
    expect(at.acteAuthentiqueExige).toBe(false)
    expect(request(D.EnCoursDAnnee(null), 530_100, 1_000_000).acteAuthentiqueExige).toBe(true)
  })

  it('handles amounts above 2^31 cents', () => {
    const r = request(D.FinDAnnee(null), 3_000_000_000, 3_000_000_000)
    expect(cents(r.caseR)).toBe(3_000_000_000)
    expect(r.acteAuthentiqueExige).toBe(true)
  })
})

describe('filing of a VAT refund request (CGI ann. II art. 242-0 C)', () => {
  const Dm = Cgian2_242_0_c.Demande
  const filing = (day: string, demande: Cgian2_242_0_c.Demande, periodEnd: string) => {
    const r = Cgian2_242_0_c.depotDeLaDemande({ ...on(day), demandeIn: demande, finDePeriodeIn: date(periodEnd) })
    const first = optional(r.premierJour)
    const last = optional(r.dernierJour)
    return { when: r.moment.tag, window: first && last ? { from: isoDate(first), to: isoDate(last) } : null }
  }
  it('files the annual request in the January after the credit of 31 December', () => {
    expect(filing('2026-12-31', Dm.Annuelle(null), '2026-12-31')).toEqual({ when: 'AuCoursDuMoisDeJanvier', window: { from: '2027-01-01', to: '2027-01-31' } })
    expect(textInForce(Cgian2_242_0_c, '2026-12-31')?.version).toBe('Cgian22420c2015_01_01')
  })

  it('files the simplified and periodic requests with the return, without a window', () => {
    expect(filing('2026-12-31', Dm.RegimeSimplifie(null), '2026-12-31')).toEqual({ when: 'AvecLaDeclarationAnnuelle', window: null })
    expect(filing('2026-06-30', Dm.RegimeNormal(null), '2026-06-30')).toEqual({ when: 'AvecLaDeclarationFaisantApparaitreLeCredit', window: null })
  })

  it('reads III per version: quarterly in 2013-2014, with the instalment statement from 2015', () => {
    expect(filing('2014-12-31', Dm.AcomptesImmobilisations(null), '2014-12-31').when).toBe('ChaqueTrimestre')
    expect(filing('2015-01-01', Dm.AcomptesImmobilisations(null), '2015-01-01').when).toBe('AvecLeReleveDAcompte')
  })

  it('is not applicable before the first version held', () => {
    expect(textInForce(Cgian2_242_0_c, '2013-06-06')).toBeNull()
    expect(textInForce(Cgian2_242_0_c, '2013-06-07')?.version).toBe('Cgian22420c2013_06_07')
  })
})

describe('the CA12 cadre VII minimum (CGI ann. II art. 242-0 C, I, 2 and 1)', () => {
  it('is 150 € for the request of the simplified regime', () => {
    const m = Cgian2_242_0_c.montantMinimal({ ...on('2026-12-31'), demandeIn: Cgian2_242_0_c.Demande.RegimeSimplifie(null), membreDeGroupeIn: false, creditIn: money(14_999) })
    expect(cents(m.montantMinimal)).toBe(15_000)
    expect(m.recevable).toBe(false)
  })
})

describe('payment lines of the VAT returns (OùSeDéclarent)', () => {
  it('CA3: TD, 28, 32, AA and AB, with their box codes', () => {
    for (const B of [Ca3_2025_cadre_b, Ca3_2026_cadre_b]) {
      const w = B.ouSeDeclarent({})
      const lines = [w.ligneDeLaTvaDue, w.ligneDeLaTvaNetteDue, w.ligneDuTotalAPayer, w.ligneDuCreditTransfereAuGroupe, w.ligneAcquitteeParLaTeteDeGroupe]
      expect(lines.map((l) => l.tag.replace(/^Ligne/, ''))).toEqual(['TD', '28', '32', 'AA', 'AB'])
      expect(lines.map((l) => int(B.codeDeCase({ ligneIn: l }).code))).toEqual([8900, 8901, 9992, 8005, 9991])
    }
  })

  it('CA12: 33, 54 and 56, no group lines', () => {
    for (const VI of [Ca12_2025_cadre_vi, Ca12_2026_cadre_vi]) {
      const w = VI.ouSeDeclarent({})
      expect([w.ligneDeLaTvaDue, w.ligneDeLaTvaNetteDue, w.ligneDuTotalAPayer].map((l) => l.tag.replace(/^L/, ''))).toEqual(['33', '54', '56'])
      expect(w).not.toHaveProperty('ligneDuCreditTransfereAuGroupe')
      expect(int(VI.codeDeCase({ ligneIn: VI.LigneDuCadreVI.Ligne54(null) }).code)).toBe(8901)
      expect(int(VI.codeDeCase({ ligneIn: VI.LigneDuCadreVI.Ligne56(null) }).code)).toBe(9992)
    }
  })

  it('names lines that the cadres III and VI compute', () => {
    const w = Ca12_2026_cadre_vi.ouSeDeclarent({})
    const zero = money(0)
    const iii = Ca12_2026_cadre_iii.tvaNette({ ligne19In: money(10_000), ligne26In: zero, acomptesPayesIn: zero, acomptesRestantAPayerIn: zero })
    expect(iii).toHaveProperty(`ligne${w.ligneDeLaTvaDue.tag.replace(/^L/, '')}`)
    const vi = Ca12_2026_cadre_vi.recapitulation({ ligne11In: zero, ligne12In: zero, ligne16In: zero, ligne22In: zero, ligne33In: iii.ligne33, ligne35In: iii.ligne35, remboursementDemandeIn: zero, creditAImputerSurAcomptesIn: zero, creditAcciseConstateIn: zero, acciseDueIn: zero, taxesAssimileesIn: zero })
    for (const line of [w.ligneDeLaTvaNetteDue, w.ligneDuTotalAPayer]) expect(vi).toHaveProperty(`ligne${line.tag.replace(/^L/, '')}`)
  })
})
