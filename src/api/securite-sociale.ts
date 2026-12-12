/** Social security parameters: plafond de la sécurité sociale (PASS). */

import * as R from '@kledg/catala-runtime'
import { cents, day, type Dated, type LawSource } from './common.js'
import * as Pss from '../generated/Openfisca_ps_pss.js'

/** Arrêtés setting the PASS of a year (CSS art. L241-3 and D242-17), from 2024. */
const PASS_ORDERS: Record<string, LawSource> = {
  '2024': { label: 'Arrêté du 19 décembre 2023 portant fixation du plafond de la sécurité sociale pour 2024', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000048708693' },
  '2025': { label: 'Arrêté du 19 décembre 2024 portant fixation du plafond de la sécurité sociale pour 2025', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000050854392' },
  '2026': { label: 'Arrêté du 22 décembre 2025 portant fixation du plafond de la sécurité sociale pour 2026', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053143451' },
}

const noValue = (e: unknown) => e instanceof R.CatalaError && e.kind === 'NoValue'

/** Plafond de la sécurité sociale in force on `asOf`: yearly, monthly and hourly, in cents (OpenFisca parameters, checked against the arrêtés). */
export function socialSecurityCeiling(input: { asOf: string }): Dated<{ yearlyCents: number; monthlyCents: number; hourlyCents: number }> {
  const asOf = day(input.asOf)
  try {
    const yearly = Pss.plafondSecuriteSocialeAnnuel({ dateAppreciationIn: asOf }).valeur
    const monthly = Pss.plafondSecuriteSocialeMensuel({ dateAppreciationIn: asOf }).valeur
    const hourly = Pss.plafondSecuriteSocialeHoraire({ dateAppreciationIn: asOf }).valeur
    const year = input.asOf.slice(0, 4)
    const sources: LawSource[] = [{ label: 'OpenFisca, prelevements_sociaux.pss', url: 'https://legislation.fr.openfisca.org/prelevements_sociaux.pss.plafond_securite_sociale_annuel' }]
    if (PASS_ORDERS[year]) sources.unshift(PASS_ORDERS[year])
    return { applicable: true, asOf: input.asOf, version: `PASS ${year}`, sources, yearlyCents: cents(yearly), monthlyCents: cents(monthly), hourlyCents: cents(hourly) }
  } catch (e) {
    if (noValue(e)) return { applicable: false, asOf: input.asOf }
    throw e
  }
}
