import { describe, expect, it } from 'vitest'
import * as Ccom_l123_21 from '../../src/modules/Ccom_l123_21.js'
import * as Ccom_r123_172 from '../../src/modules/Ccom_r123_172.js'
import * as Pcg_1121_1 from '../../src/modules/Pcg_1121_1.js'
import * as Pcg2019_932_1 from '../../src/modules/Pcg2019_932_1.js'
import { date, isoDate, optional, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
/** The number and its leading digits, longest first (428600 → 428600, 42860, 4286, 428, 42, 4). */
const starts = (code: string) => Array.from({ length: code.length }, (_, i) => BigInt(code.slice(0, code.length - i)))
const kind = (asOf: string, code: string) => {
  const args = { ...on(asOf), debutsDuNumeroIn: starts(code) }
  const r = asOf >= '2025-01-01' ? Pcg_1121_1.regularisationDuCompte(args) : Pcg2019_932_1.regularisationDuCompte(args)
  return r.applicable ? r.regularisation.tag : null
}

describe('charges à payer and produits à recevoir (PCG art. 1121-1, 932-1, 832-19)', () => {
  it('reads the accrual accounts of the list of 2025 by their label', () => {
    const r = Pcg_1121_1.comptesDeRegularisation(on('2026-01-01'))
    expect(r.applicable).toBe(true)
    // The roots the annexe sums today, and the accrued interest on debts and receivables.
    for (const c of ['1688', '408', '4198', '428', '438', '4481', '468', '5181']) expect(r.chargesAPayer.map(String)).toContain(c)
    for (const c of ['2768', '418', '4098', '4482', '467', '5188']) expect(r.produitsARecevoir.map(String)).toContain(c)
    expect(r.chargesAPayer.map(String)).toEqual(expect.arrayContaining(['1618', '1648', '4558', '5198']))
    expect(r.produitsARecevoir.map(String)).toEqual(expect.arrayContaining(['2678', '2688', '439', '5088']))
  })

  it('puts a sub-account with its account, and changes 4482 with the list', () => {
    expect(kind('2026-01-01', '428200')).toBe('ChargeAPayer')
    expect(kind('2026-01-01', '4181')).toBe('ProduitARecevoir')
    expect(kind('2026-01-01', '512100')).toBe('AucuneRegularisation')
    // 4482: « Charges fiscales sur congés à payer » until 2024, « État - Produits à recevoir » from 2025.
    expect(kind('2024-01-01', '4482')).toBe('ChargeAPayer')
    expect(kind('2025-01-01', '4482')).toBe('ProduitARecevoir')
    expect(kind('2019-01-01', '4287')).toBe('ProduitARecevoir')
    expect(kind('2018-12-31', '408')).toBeNull()
  })
})

describe('profits realised at the closing (C. com. L123-21)', () => {
  const realised = (closing: string, done: string) =>
    Ccom_l123_21.beneficesRealises({
      ...on(closing),
      realisationIn: date(done),
      partiellementExecuteeIn: false,
      accepteeParLeCocontractantIn: false,
      realisationCertaineIn: false,
      beneficeGlobalEvaluableIn: false,
    })
  it('takes into the year a sale delivered on or before the closing, invoiced later', () => {
    expect(realised('2026-12-31', '2026-12-20').peutEtreInscrit).toBe(true)
    expect(realised('2026-12-31', '2026-12-31').peutEtreInscrit).toBe(true)
    expect(realised('2026-12-31', '2027-01-01').peutEtreInscrit).toBe(false)
    expect(textInForce(Ccom_l123_21, '2000-09-20')).toBeNull()
  })
})

describe('description of the accounting procedures (C. com. R123-172)', () => {
  it('is drawn up when needed to understand and audit the system, and kept with the books', () => {
    const r = Ccom_r123_172.documentDesProcedures({ ...on('2026-12-27'), necessaireIn: true, finPresentationDesDocumentsIn: date('2036-12-31') })
    expect(r.documentEtabli).toBe(true)
    const kept = optional(r.conserveJusquAu)
    expect(kept === null ? null : isoDate(kept)).toBe('2036-12-31')
    expect(Ccom_r123_172.documentDesProcedures({ ...on('2026-12-27'), necessaireIn: false, finPresentationDesDocumentsIn: date('2036-12-31') }).documentEtabli).toBe(false)
  })
})
