import { describe, expect, it } from 'vitest'
import * as Travail_d8222_5 from '../../src/modules/Travail_d8222_5.js'
import * as Travail_l8222_1 from '../../src/modules/Travail_l8222_1.js'
import * as Travail_r8222_1 from '../../src/modules/Travail_r8222_1.js'
import { cents, date, int, isoDate, money, textInForce } from '../../src/valeurs.js'

const on = (day: string) => ({ dateAppreciationIn: date(day) })
const verifications = (day: string, amountCents: number, privateIndividual = false) =>
  Travail_l8222_1.verifications({ ...on(day), montantContratIn: money(amountCents), particulierUsagePersonnelIn: privateIndividual })
const threshold = (day: string, amountCents: number) => Travail_r8222_1.seuilVerifications({ ...on(day), montantOperationIn: money(amountCents) })
const documents = (day: string, registrationRequired: boolean, privateIndividual = false) =>
  Travail_d8222_5.documentsARemettre({ ...on(day), particulierD8222_4In: privateIndividual, immatriculationObligatoireOuProfessionReglementeeIn: registrationRequired })
const months = (d: { years: number; months: number }) => d.years * 12 + d.months

describe('vigilance threshold (C. trav. L8222-1, R8222-1)', () => {
  it('is due from 5 000 € HT for one contract since 2015-05-01', () => {
    expect(textInForce(Travail_r8222_1, '2026-12-14')?.text?.source).toBe('LEGIARTI000030422273')
    const r = threshold('2026-12-14', 500_000)
    expect(cents(r.seuil)).toBe(500_000)
    expect(r.horsTaxes).toBe(true)
    const l = verifications('2026-12-14', 500_000)
    expect(l.verificationsDues).toBe(true)
    expect(int(l.nombreFormalites)).toBe(2)
    expect(verifications('2026-12-14', 499_999).verificationsDues).toBe(false)
  })

  it('takes 3 000 € before 2015-05-01, and nothing before L8222-1 of 2011', () => {
    const r = threshold('2015-04-30', 300_000)
    expect(cents(r.seuil)).toBe(300_000)
    expect(r.horsTaxes).toBe(false)
    expect(verifications('2015-04-30', 300_000).verificationsDues).toBe(true)
    expect(textInForce(Travail_l8222_1, '2011-06-17')).toBeNull()
  })

  it('asks one formality of a private individual, and handles amounts above 2^31 cents', () => {
    expect(int(verifications('2026-12-14', 1_200_000, true).nombreFormalites)).toBe(1)
    expect(verifications('2026-12-14', 3_000_000_000).verificationsDues).toBe(true)
  })
})

describe('vigilance documents (C. trav. D8222-5)', () => {
  it('lists the attestation and the registration proofs of the 2023 version', () => {
    expect(textInForce(Travail_d8222_5, '2023-01-01')?.version).toBe('Travaild82225_2023_01_01')
    const r = documents('2023-01-01', true)
    expect(r.attestationSecuriteSociale).toBe(true)
    expect(r.justificatifImmatriculation).toBe(true)
    expect({
      rcsExtract: r.extraitRcsAdmis,
      tradesRegisterExtract: r.extraitMetiersAdmis,
      quoteOrLetter: r.devisOuCorrespondanceAdmis,
      cfeReceipt: r.recepisseCfeAdmis,
      registryAcknowledgement: r.accuseReceptionR123_6Admis,
    }).toEqual({ rcsExtract: true, tradesRegisterExtract: true, quoteOrLetter: true, cfeReceipt: false, registryAcknowledgement: true })
    expect(months(r.periodicite)).toBe(6)
    expect(months(r.ancienneteMaximaleAttestation)).toBe(6)
  })

  it('accepts the CFE receipt in 2022, asks no proof without compulsory registration, none before 2012', () => {
    expect(documents('2022-12-31', true).recepisseCfeAdmis).toBe(true)
    const r = documents('2026-12-14', false)
    expect(r.justificatifImmatriculation).toBe(false)
    expect(r.attestationSecuriteSociale).toBe(true)
    expect(textInForce(Travail_d8222_5, '2011-12-31')).toBeNull()
    expect(documents('2026-12-14', true, true).applicable).toBe(false)
  })
})

describe('next handover and current attestation (C. trav. D8222-5)', () => {
  it('gives the next handover six months later, end of February from 31 August', () => {
    const next = (day: string) => isoDate(Travail_d8222_5.prochaineRemise({ dateDerniereRemiseIn: date(day) }).dateProchaineRemise)
    expect(next('2026-01-15')).toBe('2026-07-15')
    expect(next('2026-08-31')).toBe('2027-02-28')
  })

  it('holds an attestation current while it is less than six months old', () => {
    const current = (day: string, certificate: string) => Travail_d8222_5.attestationAJour({ dateRemiseIn: date(day), dateAttestationIn: date(certificate) })
    expect(current('2026-07-14', '2026-01-15').aJour).toBe(true)
    const r = current('2026-07-15', '2026-01-15')
    expect(r.aJour).toBe(false)
    expect(isoDate(r.finDeValidite)).toBe('2026-07-15')
  })
})
