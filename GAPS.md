# Gaps found in Kledg

Differences between Kledg's code and the texts, found while writing the rules
in Catala here (and comparing them with Kledg's code), or by
`scripts/kledg.py` ([MATRIX.md](MATRIX.md)). Each entry: what, where in
Kledg, the source, and how much it matters.

Severity: **high**, a wrong amount or date in a return; **medium**, a wrong
result in a case Kledg's users can meet; **low**, a rare case or a citation.

| # | Gap | Where in Kledg | Source | Severity | Status |
|---|---|---|---|---|---|
| 1 | A micro company whose activity is managing participations and securities is exempted from the annex: L123-16-1 excludes it. | `lib/annexe/build-annexe.ts` (`annexeListOf`) | C. com. L123-16-1; PCG 811-7 (`annexRequirements`) | medium | open |
| 2 | The abridged annex of the régime réel simplifié is offered to small companies only; L123-25 opens it as an option to any trading legal person under that regime. | `lib/annexe/build-annexe.ts` (`annexeListOf`) | C. com. L123-25, al. 2; PCG 811-8 | low | open |
| 3 | Size categories use the 2024 thresholds for every fiscal year; fiscal years opened before 1 January 2024 take the 2020 thresholds. | `lib/approval/size.ts` (`SIZE_THRESHOLDS`) | C. com. D123-200, versions 2020 and 2024 (`companySize`) | low | open |
| 4 | Revenue of a fiscal year that does not last twelve months is not brought to twelve months for the size thresholds ("sur une base annuelle"). | `lib/approval/size.ts` (`within`) | C. com. L123-16, L123-16-1 (`companySize`) | medium | open |
| 5 | CA3: the energy excise credit (X5) is not imputed, line 28 is always TD; line 32 leaves out lines 29 and Z5 and the group case (AA, AB). | `lib/vat-returns/compute.ts` (`computeCA3`) | Form 3310-CA3-SD 2026 and notice (`ca3Totals`) | medium | open |
| 6 | CA3 line 26: no check of the refund thresholds (760 €, 150 € for December or the fourth quarter). | `lib/vat-returns/compute.ts` | Notice 3310-NOT-CA3-SD, line 26 (`ca3Totals`) | low | open |
| 7 | Deficits: the 1 000 000 € limit is not raised by debt waivers granted in a conciliation agreement or an insolvency procedure (nor, for fiscal years closed in 2021 to 2023, by those of art. 39, 1, 9°). | `lib/corporate-tax/rules.ts` (`deficitCap`) | CGI 209, I, al. 4 (`deficitCarryForward`) | low | open |
| 8 | Depreciation: no cap on development costs (5 years) or goodwill (10 years), no residual value. | `lib/fixed-assets/depreciation-plan.ts` | PCG 214-3, 214-4 (`depreciationPeriod`, `depreciableAmount`) | low | open |
| 9 | 12 citations use the PCG numbering before 2025 (931-1 to 947-xx). | see [MATRIX.md](MATRIX.md), "PCG articles cited with their number before 2025" | PCG, ANC consolidation of 1 January 2026 | low | open |
| 10 | 19 Légifrance links point to a version no longer in force (CGI 209, 219, 231, 1478...). | see [MATRIX.md](MATRIX.md), "Links to a version no longer in force" | LEGI | low | open |
| 11 | Citations without a full article number: "CGI ann. II art. 242", "CGI art. 235", "CGI art. 42"; "PCG art. 821-3" does not exist. | see [MATRIX.md](MATRIX.md), "Citations not found here" | LEGI, PCG | low | open |
| 12 | The carry-back of a deficit is not offered: a company with a loss cannot choose to deduct it from the previous year's profit (up to 1 M€) for the créance, and form 2039-SD is not prepared. Kledg lists it as out of scope. | `lib/corporate-tax/forms.ts` | CGI 220 quinquies (`carryBack`) | medium | open |
| 13 | IS acomptes of an exercice not lasting twelve months: Kledg taxes the profit brought to twelve months without rounding it to the euro; the Catala rule rounds it as art. 219, I does for any taxable profit, so the acompte can differ by 1 € (about 2 % of such cases). The BOI is silent; to confirm. | `lib/corporate-tax/acomptes.ts` (`referenceTax`) | CGI ann. III 359, 1; CGI 219, I (`corporateTaxInstalment`) | low | open |
| 14 | IS acomptes: no dispensation for non-profit organisms of art. 206, 1 bis with a turnover under 84 000 € or for bodies taxed at the rate of art. 219 bis; no option to stop paying once the acomptes reach the IS (4 bis). | `lib/corporate-tax/acomptes.ts` (`acomptesNotDue`) | CGI 1668, 1 and 4 bis (`instalmentExemption`) | low | open |
| 15 | Last acompte of companies with a turnover of 250 M€ or more (95 % / 98 % of the estimated IS) not computed; listed as out of scope. | `lib/corporate-tax/acomptes.ts` | CGI 1668, 1, a and b (`lastInstalmentMinimum`) | low | open |
| 16 | VAT deduction coefficients: the deadline to set them for good is always 24 April of the next year; a company that became liable to VAT during the year has until 31 December of the next year. | `lib/vat-deduction/rules.ts` (`regularisationDeadline`) | CGI ann. II 206, V, 2 (`deductionCoefficient`) | low | open |
| 17 | Fuel VAT: every fuel of a passenger car gets 80 % deductible; LPG and natural gas are 50 %, jet fuel 0 %, and lubricants 0 % until 2026 (no longer named in CIBS L221-38 from 2027). | `lib/expense-reports/vat-recovery.ts` (`FUEL_RECOVERY_PERCENT`, case `fuel`) | CGI 298, 4, 1°, a, c, d, e; CIBS L221-38 (`fuelVatDeduction`) | medium | open |
| 18 | Simplified VAT regime (réel simplifié): no check of the turnover ceilings (CIBS L162-4/L162-5, indexed every three years) nor of the 15 000 € VAT ceiling of L162-7; the ceilings are partly set by decree and indexation, not by an article value, so not written in Catala yet. | `lib/vat-returns/periods.ts` | CGI 302 septies A; CIBS L162-1 to L162-9 | low | not suited yet: indexed values come from BOFiP, outside the codes |
| 19 | Franchise ceilings of the first year: Kledg rounds the prorated ceiling down to the cent, the Catala rule to the nearest cent (the text does not say); 1 cent apart in 5 422 of 10 960 cases compared, never more. | `lib/vat-returns/franchise.ts` (`proratedCeiling`) | CGI 293 D, III; CIBS L233-13 (`proratedFranchiseCeiling`) | low | reading to settle |
| 20 | Social security ceiling (PASS) hard-coded for 2026 (`PASS_CENTS`, `RULES_YEAR = 2026`): a scenario for 2025 or 2027 gets the 2026 ceiling. The value is right for 2026 (12 × 4 005 € monthly, arrêté du 22 décembre 2025). | `lib/remuneration/rules.ts` | CSS D242-17; arrêtés of 9 Dec 2022, 19 Dec 2023, 19 Dec 2024, 22 Dec 2025 (`socialSecurityCeiling`) | medium | open |
| 21 | Mileage scale cited as the arrêté du 27 mars 2023, which only amends CGI ann. IV art. 6 B; the scale itself is art. 6 B. | `lib/expense-reports/` (mileage source) | CGI ann. IV 6 B | low | open |
| 22 | Arrêté du 20 décembre 2002 cited, but it is abrogated (ABROGE in LEGI). | `lib/` (source cited) | LEGI JORFTEXT000000782916 | low | open |
