# Coverage of Kledg's rules by @kledg/law

Written by `python3 -I scripts/kledg.py rules` from Kledg's `lib/` (tests left
out). A rule module is a file that holds a constant named like a legal value
(rate, threshold, ceiling, day count, scale) with a number in it, or that cites
a text and computes on amounts or dates. Its status: it imports `@kledg/law`;
a test compares it with `@kledg/law` (allowed for modules a client component
imports); it is set by hand in `kledg-rules.json` (not suited, no rule); or it
is local. A parity test counts only for a module that reaches the browser (a
"use client" file imports it, directly or not), where `@kledg/law` must not
go; elsewhere the module should call `@kledg/law` and counts as local. The goal
is no local module. A module that imports `@kledg/law` may still hold local
constants: they are listed under it, and counted below.

**63 of 100 rule modules covered (63 %).** 23 constants named like legal values remain in modules that call `@kledg/law`.

| Status | Modules |
|---|---|
| Calls @kledg/law | 12 |
| Parity-tested (reaches the browser) | 20 |
| Not suited | 8 |
| No rule | 23 |
| Local, parity-tested (server code: should call @kledg/law) | 17 |
| Local | 20 |

## Local

- `lib/banking/bank-vat.ts`: `MAX_BANK_VAT_RATE_PERCENT`
- `lib/corporate-tax/load-corporate-tax.service.ts`: `MAX_SHAREHOLDERS`, `CARRY_BACK_MAX_CENTS`
- `lib/corporate-tax/non-professional-assets.ts`: `NON_PROFESSIONAL_ASSETS_THRESHOLD_CENTS`
- `lib/deadlines/french-holidays.ts`
- `lib/expense-reports/amounts.ts`
- `lib/expense-reports/mileage-scale.ts`: `ELECTRIC_INCREASE_PERCENT`
- `lib/fixed-assets/depreciation-entries.ts`
- `lib/group/periods.ts`
- `lib/group/tax-integration.ts`: `GROUP_QUOTE_PART_BP`, `NON_PARENT_DEDUCTION_BP`, `INTEGRATION_MIN_BP`
- `lib/invoices/manage-invoices.service.ts`
- `lib/lettering/rules.ts`
- `lib/liasse/capital.ts`: `DECLARATION_THRESHOLD_HUNDREDTHS`
- `lib/reconciliation/prefill.ts`: `KNOWN_VAT_RATES`
- `lib/reconciliation/validation.ts`: `MAX_VAT_RATE_PERCENT`
- `lib/reports/capital-composition/compute.ts`: `DECLARATION_THRESHOLD`
- `lib/rules-library/catalog/services.ts`: `PRESS_RATE_BP`
- `lib/vat-deduction/coefficient.ts`
- `lib/vat-deduction/load-vat-deduction.service.ts`
- `lib/vat-deduction/share.ts`
- `lib/vat-returns/periods.ts`

## Local, parity-tested (server code: should call @kledg/law)

- `lib/annexe/fixed-asset-report.ts`
- `lib/approval/documents/build.ts`
- `lib/approval/pack.ts`
- `lib/approval/votes.ts`
- `lib/corporate-tax/acomptes.ts`: `A01_RATE_BP`, `A02_RATE_BP`, `SOCIAL_INSTALMENT_RATE_PER_100_000`, `SOCIAL_INSTALMENT_EXEMPTION_CENTS`, `RENTAL_CONTRIBUTION_RATE_BP`, `RENTAL_CONTRIBUTION_MIN_CENTS`, `NON_PROFIT_ACOMPTE_TURNOVER_CENTS`
- `lib/corporate-tax/checks.ts`
- `lib/corporate-tax/compute.ts`: `CARRY_BACK_MAX_CENTS`
- `lib/invoices/posting-plan.ts`
- `lib/invoices/vat-rates.ts`: `VAT_RATES_HELD_FROM`
- `lib/liasse/cells.ts`
- `lib/liasse/value-added.ts`: `VALUE_ADDED_TURNOVER_THRESHOLD_CENTS`
- `lib/payroll-tax/sources.ts`
- `lib/pcg/assets/depreciation.ts`
- `lib/remuneration/schemas.ts`: `MAX_CENTS`
- `lib/rules-library/template.ts`
- `lib/vat-returns/classify.ts`: `DECLARED_RATES_BP`
- `lib/vat-returns/franchise.ts`

## Calls @kledg/law

- `lib/annexe/build-annexe.ts`
- `lib/approval/equity.ts`: `SA_MINIMUM_CAPITAL_CENTS`
- `lib/companies/regime-turnover.ts`
- `lib/corporate-tax/adjustments.ts`
- `lib/deadlines/engine.ts`: `CFE_ACOMPTE_THRESHOLD_CENTS`, `SIMPLIFIED_MONTHLY_VAT_CENTS`, `QUARTER_MONTHS`
- `lib/deadlines/vat-filing-day.ts`: `IMPORT_VAT_FILING_DAY`
- `lib/local-taxes/cfe.ts`
- `lib/local-taxes/cvae.ts`: `CVAE_PAYMENT_THRESHOLD_CENTS`, `CVAE_DECLARATION_THRESHOLD_CENTS`, `CVAE_FRANCHISE_CENTS`, `CVAE_FRANCHISE_FIRST_YEAR`, `CVAE_INSTALMENT_DISPENSE_CENTS`
- `lib/payroll-tax/rules.ts`: `RATE_BASE`, `OVERSEAS_RATE`, `RATE_FIRST`, `RATE_SECOND`, `FRANCHISE_CENTS`, `DECOTE_LIMIT_CENTS`, `MONTHLY_ABOVE_CENTS`, `QUARTERLY_FROM_CENTS`, `FRANCHISE_TOTAL_CEILING_CENTS`, `FRANCHISE_SERVICES_CEILING_CENTS`
- `lib/vat-deduction/fixed-asset-regularisation.ts`
- `lib/vat-returns/compute.ts`: `ACOMPTE_THRESHOLD_EUROS`, `FORM_RATE_ORDER`
- `lib/year-end/foreign-currency.ts`: `CLOSING_RATE_PATTERN`

## Parity-tested (reaches the browser)

- `lib/accounting/result-allocation/compute.ts`
- `lib/annexe/schemas.ts`
- `lib/approval/schemas.ts`
- `lib/approval/size.ts`: `SIZE_THRESHOLDS_2024_FROM`
- `lib/corporate-tax/rules.ts`: `NORMAL_RATE_BP`, `REDUCED_RATE_BP`, `REDUCED_RATE_PROFIT_CEILING_CENTS`, `REDUCED_RATE_TURNOVER_CEILING_CENTS`, `SOCIAL_CONTRIBUTION_RATE_BP`, `SOCIAL_CONTRIBUTION_ALLOWANCE_CENTS`, `SOCIAL_CONTRIBUTION_TURNOVER_CENTS`, `DEFICIT_CAP_BASE_CENTS`, `DEFICIT_CAP_EXCESS_SHARE_BP`, `ACOMPTE_EXEMPTION_CENTS`, `LAST_ACOMPTE_TURNOVER_CENTS`, `LAST_ACOMPTE_HIGH_TURNOVER_CENTS` and 2 more
- `lib/expense-reports/vat-recovery.ts`: `SIMPLIFIED_RECEIPT_MAX_EXCL_TAX_CENTS`, `GIFT_MAX_INCL_TAX_CENTS`, `FUEL_RECOVERY_PERCENT`, `GAS_FUEL_RECOVERY_PERCENT`, `VAT_TOLERANCE_CENTS`
- `lib/fixed-assets/depreciation-plan.ts`
- `lib/fixed-assets/disposal.ts`: `PARTICIPATION_LONG_TERM_RATE_BP`, `PARTICIPATION_COST_SHARE_BP`
- `lib/investment-grants/schedule.ts`
- `lib/invoices/amounts.ts`: `FRENCH_VAT_RATES_BP`, `COMMON_VAT_RATES_BP`
- `lib/invoices/reverse-charge.ts`: `REVERSE_CHARGE_DEFAULT_RATE_BP`
- `lib/invoices/vat-citations.ts`
- `lib/provisions/rules.ts`
- `lib/remuneration/income-tax.ts`
- `lib/remuneration/rules.ts`: `PASS_BY_YEAR`, `HOURLY_SMIC_ON_1_JANUARY`, `DEFAULT_ACCIDENT_RATE_BP`
- `lib/remuneration/simulate.ts`: `MIN_STEP_CENTS`
- `lib/remuneration/social-contributions.ts`: `FORFAIT_SOCIAL_PREVOYANCE_BP`, `TRAINING_FROM_ELEVEN_BP`, `FNAL_FROM_FIFTY_BP`
- `lib/reports/third-parties/payment-terms.ts`: `MAX_PAYMENT_DAYS`, `MAX_END_OF_MONTH_DAYS`, `MAX_TERMS_DAYS`, `SAMPLE_DAYS`
- `lib/simple/categories.ts`: `ASSET_THRESHOLD_EXCL_TAX_CENTS`
- `lib/simple/posting.ts`: `SELF_ASSESSED_RATE_BP`

## Not suited

- `lib/accounting/fiscal-year-duration.ts`: `FISCAL_YEAR_MAX_MONTHS` (24 months is the registries' practice; no text held here sets it)
- `lib/companies/company-wizard.ts`: `FIRST_FISCAL_YEAR_MAX_MONTHS`, `MAX_SHAREHOLDERS` (same 24-month practice for the first fiscal year; shareholder count is a product limit)
- `lib/invoices/oss.ts`: `MAX_EU_VAT_RATE_BP` (highest standard rate of the member states (27 %); the other states' laws are not held here)
- `lib/management-fees/rules.ts`: `USUAL_MARKUP_RANGE_BP` (usual markup of 5 to 10 % is administrative practice on intra-group services, not a text)
- `lib/provisions/doubtful-receivables.service.ts`: `OVERDUE_THRESHOLDS` (30, 60 and 90 days are review buckets, not a legal rule)
- `lib/receipts/match-receipt.ts`: `MATCH_THRESHOLD`, `MERCHANT_ONLY_THRESHOLD` (receipt matching scores, a product heuristic)
- `lib/reports/financial-indicators/indicators.ts` (management ratios with no text)
- `lib/simple/asset-lifetimes.ts`: `USUAL_RATES` (usual useful lives are BOFiP (BOI-BIC-AMT-10-40-30), outside the texts held here)

## No rule

- `lib/accounting/services/entry-lifecycle.service.ts` (entry workflow; cites the texts on records, computes no legal value)
- `lib/annexe/get-annexe.service.ts` (loads the annex; converts a rate for display)
- `lib/budgets/report.ts` (budget variance, a management figure)
- `lib/cash-forecast/flows.ts`: `CADENCE_MONTHS` (cadence of recurring flows)
- `lib/corporate-tax/deadline-links.ts`: `CORPORATE_TAX_DEADLINE_PATTERN` (links deadlines to the page; a pattern, no value)
- `lib/deadlines/load-deadlines.service.ts`: `WIDGET_HORIZON_DAYS` (loads the facts; the rules are in engine.ts)
- `lib/fixed-assets/create-fixed-asset.service.ts` (stores an asset; the rules are in plan-rules.ts and depreciation-plan.ts)
- `lib/invoices/stripe-mapping.ts` (converts Stripe's tax percentages to basis points)
- `lib/liasse/get-liasse.service.ts` (loads the liasse; converts a share percentage)
- `lib/management-fees/compute.ts` (invoice line rounding of a contractual fee)
- `lib/mcp/corporate-tax-tools.ts` (tool output in euros)
- `lib/mcp/full-control/chart.ts` (upload size limit)
- `lib/mcp/full-control/invoices.ts` (upload size limit)
- `lib/mcp/full-control/year-end.ts` (tool descriptions and unit conversions)
- `lib/mcp/remuneration-tools.ts` (tool output in euros)
- `lib/mcp/views/builders.ts` (view formatting)
- `lib/payroll-tax/load-payroll-tax.service.ts` (converts a typed percentage)
- `lib/payroll-tax/schemas.ts` (input validation of typed percentages)
- `lib/remuneration/load-remuneration.service.ts`: `MAX_SHAREHOLDERS` (loads the simulator inputs)
- `lib/reports/get-monthly-pnl.service.ts`: `MAX_PNL_MONTHS`, `DEFAULT_PNL_MONTHS` (report window in months)
- `lib/rules-library/catalog/sources.ts` (labels and links of sources)
- `lib/utils/money.ts`: `MAX_CENTS` (generic money arithmetic)
- `lib/vat-returns/record-vat-filing.service.ts` (records a filing; the rules are in compute.ts and checks.ts)
