# Cookbook

Recipes that call the package as an app does, each a complete module you can
paste and run. Every value after `// =>` is what the code returns: the
recipes are tests ([Examples are tests](development.md#examples-are-tests)).
Read [Getting started](getting-started.md) first for the values (cents,
`CDate`, `Decimal`, options, enumerations).

Each recipe names the module and the article it reads. To find a module for
another rule, search the [reference site](https://law.kledg.com) by article
number, or the module list: `@kledg/law/<Module>` is
`src/modules/<Module>.ts` in this repository.

- [Corporate tax of an exercice (CGI 219)](#corporate-tax-of-an-exercice-cgi-219)
- [IS instalment, form 2571](#is-instalment-form-2571)
- [VAT franchise across 2026 and 2027](#vat-franchise-across-2026-and-2027)
- [VAT rates of a day](#vat-rates-of-a-day)
- [SMIC of a day](#smic-of-a-day)
- [Social security ceiling of a day](#social-security-ceiling-of-a-day)
- [A payslip contribution: assurance vieillesse](#a-payslip-contribution-assurance-vieillesse)
- [Legal interest rate of a day, and the arrêté applied](#legal-interest-rate-of-a-day-and-the-arrêté-applied)
- [Late payment penalties (C. com. L441-10)](#late-payment-penalties-c-com-l441-10)
- [Payment delay bands of the management report (C. com. A441-2)](#payment-delay-bands-of-the-management-report-c-com-a441-2)
- [A box code of the CA12, by millésime](#a-box-code-of-the-ca12-by-millésime)
- [The 2033-B line of works](#the-2033-b-line-of-works)
- [CVAE rates on the 1329-DEF](#cvae-rates-on-the-1329-def)
- [The millésimes of a form, and its PDF](#the-millésimes-of-a-form-and-its-pdf)
- [PCG accounts](#pcg-accounts)

## Corporate tax of an exercice (CGI 219)

The date of appreciation is the closing day of the exercice. A PME (turnover
under 10 M€, capital fully paid up, 75 % held by natural persons) pays 15 %
up to 42 500 € of profit and 25 % above.

```ts
import { DureeExercice, impotSurLesSocietes } from '@kledg/law/Cgi_219'
import { cents, date, integer, money, percentOf } from '@kledg/law/valeurs'

const is = impotSurLesSocietes({
  dateAppreciationIn: date('2026-12-31'),
  beneficeImposableIn: money(10_000_000), // 100 000 €
  chiffreAffairesIn: money(200_000_000), // 2 M€
  dureeExerciceIn: DureeExercice.MoisEntiers(integer(12)),
  capitalEntierementLibereIn: true,
  detentionPersonnesPhysiquesIn: true,
})
is.tauxReduitApplicable // => true
percentOf(is.tauxReduit) // => 15
cents(is.plafondTauxReduit) // => 4_250_000
cents(is.impotTauxReduit) // => 637_500
cents(is.impotTauxNormal) // => 1_437_500
cents(is.impot) // => 2_075_000
```

An exercice of 18 months is `DureeExercice.MoisEntiers(integer(18))`; one
that does not run from the first day of a month to the last is
`DureeExercice.Jours(integer(days))`. The ceilings are then brought to the
length of the exercice.

## IS instalment, form 2571

The relevé d'acompte computes each line of the instalment from the profit
of the reference exercice: A01 on the profit at the normal rate, A02 on the
profit at the reduced rate, then the imputations (A17) and the amount to pay.

```ts
import { releveDAcompte } from '@kledg/law/Acompte2571_releve'
import { cents, integer, money } from '@kledg/law/valeurs'

const zero = money(0)
const r = releveDAcompte({
  millesimeIn: integer(2026),
  beneficeTauxNormalIn: money(15_750_600), // 157 506 €
  beneficeTauxReduitIn: money(4_250_000), // 42 500 €
  resultatBrevetsIn: zero,
  regularisationPremierAcompteIn: zero,
  imputationsIn: [money(50_000)],
  recettesRevenusLocatifsIn: zero,
  impotDeReferenceContributionSocialeIn: zero,
  regularisationContributionSocialeIn: zero,
  contributionExceptionnelleEstimeeIn: zero,
  assietteTransportMaritimeIn: zero,
  plusValueSiicIn: zero,
})
cents(r.a01) // => 984_400 // a quarter of 25 % of 157 506 €, rounded to the euro
cents(r.a02) // => 159_400
cents(r.a04) // => 1_143_800
cents(r.a18) // => 1_093_800
cents(r.c03) // => 1_093_800 // total to pay
```

## VAT franchise across 2026 and 2027

The franchise en base is CGI 293 B until 31 December 2026, then CIBS L233-3
and following from 1 January 2027 (ordonnance n° 2025-1247). The module of
its article 49 asks each code on the day and answers with the one that
applies, in `code`. The activity and the turnover take the types of the
CIBS module.

```ts
import { franchise } from '@kledg/law/Ordonnance_2025_1247_49'
import { Activite, type ChiffreAffaires } from '@kledg/law/Cibs_l233_3'
import { UNIT, absent, cents, date, money } from '@kledg/law/valeurs'

const services = (c: number): ChiffreAffaires => ({
  toutesOperations: money(c),
  prestationsDeServices: money(c),
  operationsMetiers: money(0),
  autresOperations: money(0),
})
const onDay = (day: string) =>
  franchise({
    dateAppreciationIn: date(day),
    activiteIn: Activite.Generale(UNIT),
    territoireIn: true,
    renonciationIn: false,
    chiffreAffairesAnneePrecedenteIn: services(3_000_000), // 30 000 €
    chiffreAffairesAnneeEnCoursIn: services(3_000_000),
    // Read by the versions of CGI 293 B until 2024 only.
    chiffreAffairesPenultiemeAnneeIn: services(3_000_000),
    activiteOcculteIn: false,
    outreMerIn: false,
    debutActiviteIn: absent,
  })

const y2026 = onDay('2026-06-30')
y2026.code.tag // => 'CodeGeneralDesImpots'
y2026.franchisee // => true
cents(y2026.plafondPrincipal.anneeCivilePrecedente) // => 8_500_000
cents(y2026.plafondSecondaire.anneeCivilePrecedente) // => 3_750_000

const y2027 = onDay('2027-06-30')
y2027.code.tag // => 'CodeDesImpositionsSurLesBiensEtServices'
y2027.franchisee // => true
y2027.dispenseDuPaiement // => true

// 2024: CGI 293 B as it stood, the higher ceiling of the previous year
// (the year before last stayed under 91 900 €); VAT due from the first
// day of the month the current-year ceiling is passed.
const y2024 = onDay('2024-06-30')
cents(y2024.plafondPrincipal.anneeCivilePrecedente) // => 10_100_000
y2024.effetAuPremierJourDuMois // => true

// 2005: CGI 293 B as worded from 2002, no year before last: 76 300 €,
// 27 000 € for services, which the 30 000 € of services pass.
const y2005 = onDay('2005-06-30')
cents(y2005.plafondPrincipal.anneeCivilePrecedente) // => 7_630_000
cents(y2005.plafondSecondaire.anneeCivilePrecedente) // => 2_700_000
y2005.franchisee // => false

// Before 31 March 2002 (the wordings in francs) no text is held: no code,
// no ceiling.
onDay('2002-03-30').code.tag // => 'AucunCode'
cents(onDay('2002-03-30').plafondPrincipal.anneeCivilePrecedente) // => 0
```

## VAT rates of a day

```ts
import { TerritoireDesTaux, niveauxDeTaux } from '@kledg/law/Ordonnance_2025_1247_49'
import { UNIT, date, optional, percentOf } from '@kledg/law/valeurs'

const rates = niveauxDeTaux({ dateAppreciationIn: date('2026-12-27'), territoireIn: TerritoireDesTaux.Metropole(UNIT) })
rates.code.tag // => 'CodeGeneralDesImpots'
percentOf(rates.normal) // => 20
const intermediate = optional(rates.intermediaire)
intermediate === null ? null : percentOf(intermediate) // => 10
percentOf(rates.reduit) // => 5.5

const corse = niveauxDeTaux({ dateAppreciationIn: date('2027-01-01'), territoireIn: TerritoireDesTaux.Corse(UNIT) })
corse.code.tag // => 'CodeDesImpositionsSurLesBiensEtServices'
percentOf(corse.normal) // => 20
```

## SMIC of a day

C. trav. L3242-1 `salaireMinimumDuJour` picks the décret or arrêté of the
SMIC in effect on the day (from its date of effect, not its publication) and
gives the monthly amount for 35 hours a week.

```ts
import { salaireMinimumDuJour } from '@kledg/law/Travail_l3242_1'
import { cents, date, isoDate } from '@kledg/law/valeurs'

const smic = salaireMinimumDuJour({ dateAppreciationIn: date('2026-12-27'), mayotteIn: false })
smic.applicable // => true
smic.texteDuSmic.tag // => 'Decret2026_1082'
isoDate(smic.dateEffet) // => '2026-12-01'
cents(smic.montantHoraire) // => 1_251
cents(smic.montantMensuel) // => 189_735
```

## Social security ceiling of a day

CSS D242-19 `plafondDuJour` picks the décret or arrêté that sets the plafond
of the year, and completes it (daily and hourly values).

```ts
import { plafondDuJour } from '@kledg/law/Securite_sociale_d242_19'
import { cents, date, int } from '@kledg/law/valeurs'

const pass = plafondDuJour({ dateAppreciationIn: date('2026-06-30') })
pass.applicable // => true
pass.texteDuPlafond.tag // => 'Plafond2026'
int(pass.anneeDuTexte) // => 2026
cents(pass.valeurAnnuelle) // => 4_806_000
cents(pass.valeurMensuelle) // => 400_500
cents(pass.valeurJournaliere) // => 22_000
cents(pass.valeurHoraire) // => 3_000
```

## A payslip contribution: assurance vieillesse

CSS D242-4 gives the four old-age contributions: on the pay up to the
ceiling, and on the whole pay, employer and employee shares.

```ts
import { cotisationsVieillesse } from '@kledg/law/Securite_sociale_d242_4'
import { cents, date, money, percentOf, textInForce } from '@kledg/law/valeurs'
import * as Css_d242_4 from '@kledg/law/Securite_sociale_d242_4'

const r = cotisationsVieillesse({
  dateAppreciationIn: date('2026-06-30'),
  assiettePlafonneeIn: money(400_500), // pay up to the monthly ceiling
  assietteTotaleIn: money(500_000), // 5 000 € gross
})
percentOf(r.tauxPlafonneEmployeur) // => 8.55
percentOf(r.tauxPlafonneSalarie) // => 6.9
cents(r.cotisationPlafonneeEmployeur) // => 34_243
cents(r.cotisationPlafonneeSalarie) // => 27_635
cents(r.cotisationDeplafonneeEmployeur) // => 10_550
cents(r.cotisationDeplafonneeSalarie) // => 2_000
textInForce(Css_d242_4, '2026-06-30')?.text?.source // => 'LEGIARTI000053302465'
```

## Legal interest rate of a day, and the arrêté applied

CMF L313-2 sets two rates each semester, by arrêté: one for natural persons
not acting for their business, one for the other cases. The scope names the
arrêté applied; the arrêté is a module of its own, with its text.

```ts
import { tauxDeLInteretLegal } from '@kledg/law/Monetaire_et_financier_l313_2'
import { date, isoDate, percentOf } from '@kledg/law/valeurs'

const legal = tauxDeLInteretLegal({ dateAppreciationIn: date('2026-12-27') })
legal.enVigueur // => true
legal.arrete.tag // => 'Arrete2026_06_26_341315_1'
isoDate(legal.debutSemestre) // => '2026-07-01'
percentOf(legal.tauxParticuliers) // => 6.84
percentOf(legal.tauxAutresCas) // => 2.75

// After the last arrêté held: no rate, never a guess.
tauxDeLInteretLegal({ dateAppreciationIn: date('2027-01-01') }).enVigueur // => false
```

The tag `Arrete2026_06_26_341315_1` is the module `Arrete_2026_06_26_341315_1`:

```ts
import { versions } from '@kledg/law/Arrete_2026_06_26_341315_1'

Object.values(versions)[0]?.source // => 'LEGIARTI000054352292'
```

## Late payment penalties (C. com. L441-10)

Without an agreed rate, the penalty rate is the ECB rate of its most recent
refinancing operation plus 10 points; an agreed rate may not be under three
times the legal interest rate. The caller gives the ECB rate, which is not in
French law.

```ts
import { tauxPenalitesRetard } from '@kledg/law/Ccom_l441_10'
import { tauxDeLInteretLegal } from '@kledg/law/Monetaire_et_financier_l313_2'
import { absent, date, decimal, isoDate, percentOf, present } from '@kledg/law/valeurs'

const day = date('2026-12-27')
const legal = tauxDeLInteretLegal({ dateAppreciationIn: day })
const penalty = (agreed: number | null) =>
  tauxPenalitesRetard({
    dateAppreciationIn: day,
    tauxConvenuIn: agreed === null ? absent : present(decimal(agreed)),
    tauxInteretLegalIn: legal.tauxAutresCas,
    tauxBceIn: decimal('0.0215'),
  })

const none = penalty(null)
isoDate(none.dateReferenceBce) // => '2026-07-01'
percentOf(none.tauxSuppletif) // => 12.15
percentOf(none.plancher) // => 8.25
percentOf(none.taux) // => 12.15
none.tauxEstConvenu // => false

penalty(0.05).tauxConvenuValable // => false // under three times the legal rate
percentOf(penalty(0.1).taux) // => 10
```

## Payment delay bands of the management report (C. com. A441-2)

The tables of the management report sort invoices by days late.

```ts
import { trancheDeRetard } from '@kledg/law/Ccom_a441_2'
import { date, integer, optional } from '@kledg/law/valeurs'

const band = (days: number) =>
  optional(trancheDeRetard({ dateAppreciationIn: date('2026-12-31'), retardIn: integer(days) }).colonne)?.tranche.tag ?? null

band(0) // => 'ZeroJour'
band(45) // => 'De31A60Jours'
band(120) // => 'De91JoursEtPlus'
```

## A box code of the CA12, by millésime

The module without the year (`Ca12_cadre_iii`) takes the millésime and
answers with the form of that year; the lines are an enumeration of the
types module (`Ca12_cadre_iii_types`).

```ts
import { codeDeCase, millesimesDisponibles } from '@kledg/law/Ca12_cadre_iii'
import { LigneDuCadreIII } from '@kledg/law/Ca12_cadre_iii_types'
import { UNIT, int, integer } from '@kledg/law/valeurs'

millesimesDisponibles({}).millesimes.map(int) // => [2025, 2026]
int(codeDeCase({ millesimeIn: integer(2026), ligneIn: LigneDuCadreIII.Ligne28(UNIT) }).code) // => 8900
int(codeDeCase({ millesimeIn: integer(2026), ligneIn: LigneDuCadreIII.Ligne30(UNIT) }).code) // => 18 // box 0018
```

## The 2033-B line of works

Works are sold production of goods when the company supplies both the labour
and the materials, of services otherwise (notice of the 2033-SD).

```ts
import { classementDesTravaux } from '@kledg/law/F2033_2033_b'
import { integer } from '@kledg/law/valeurs'

const works = (supplies: boolean) => classementDesTravaux({ millesimeIn: integer(2026), fournitMainDOeuvreEtMateriauxIn: supplies })
works(true).rubrique.tag // => 'ProductionVendueDeBiens'
works(true).ligne.tag // => 'Case214'
works(false).rubrique.tag // => 'ProductionVendueDeServices'
works(false).ligne.tag // => 'Case218'
```

## CVAE rates on the 1329-DEF

The liquidation of the CVAE: the rate of box B (in percent, as the form
prints it), the rates of the additional tax and of the complementary
contribution.

```ts
import { liquidation } from '@kledg/law/Cvae1329def_declaration'
import { cents, decimalOf, integer, money, optional, percentOf } from '@kledg/law/valeurs'

const zero = money(0)
const r = liquidation({
  millesimeIn: integer(2025),
  chiffreDAffairesA1In: money(2_000_000_000_000), // 20 G€
  periodeDifferenteDeDouzeMoisIn: false,
  chiffreDAffairesReelA2In: zero,
  membreDUnGroupeIn: false,
  chiffreDAffairesGroupeA3In: zero,
  valeurAjouteeIn: money(1_600_000_000_000),
  caseD0In: false,
  exonerationsIn: zero,
  reductionSupplementaireIn: zero,
  acomptesCvaeIn: zero,
  acomptesTaxeAdditionnelleIn: zero,
  acompteContributionComplementaireIn: zero,
  caseJ0In: false,
})
decimalOf(r.cadreB) // => 0.19
cents(r.cadreE) // => 3_040_000_000
percentOf(r.tauxTaxeAdditionnelle) // => 13.84
const complementary = optional(r.tauxContributionComplementaire)
complementary === null ? null : percentOf(complementary) // => 47.4
```

## The millésimes of a form, and its PDF

Every part of a form names its form, millésime, cerfa and notice, and the
pages of the PDF it quotes.

```ts
import { formulaires, millesimesDisponibles } from '@kledg/law/Acompte2571_releve'
import { formulaire } from '@kledg/law/Acompte2571_2026_releve'
import { int } from '@kledg/law/valeurs'

millesimesDisponibles({}).millesimes.map(int) // => [2025, 2026]
formulaire.form // => '2571-SD'
formulaire.millesime // => 2026
formulaires['2026'].cerfa === formulaire.cerfa // => true
formulaire.url.startsWith('https://www.impots.gouv.fr/') // => true
```

## PCG accounts

`@kledg/law/plan-comptable` holds the list of accounts of the plan comptable
général as data.

```ts
import { PCG_ACCOUNT_LIST, PCG_CLASSES, PCG_OPTIONAL_ACCOUNTS } from '@kledg/law/plan-comptable'

PCG_CLASSES.get(6) // => 'COMPTES DE CHARGES'
const label = new Map(PCG_ACCOUNT_LIST)
label.get('512') // => 'Banques'
label.get('44566') // => 'TVA sur autres biens et services'
PCG_OPTIONAL_ACCOUNTS.has('4096') // => false
```
