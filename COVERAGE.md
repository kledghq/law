# Coverage of Kledg's rules by @kledg/law

Written by `python3 -I scripts/kledg.py rules` from Kledg's `lib/` (tests left
out). A rule module is a file that holds a constant named like a legal value
(rate, threshold, ceiling, day count, scale) with a number in it, or that cites
a text and computes on amounts or dates. Its status: it imports `@kledg/law`;
a test compares it with `@kledg/law` (allowed for modules a client component
imports); it is set by hand in `kledg-rules.json` (not suited, no rule); or it
is local. A parity test checks a local copy and does not count: client code
calls `@kledg/law` too, with named imports (one rule adds about 15 KB gzipped).
The goal is no local module. A module that imports `@kledg/law` may still hold local
constants: they are listed under it, and counted below.

**36 of 85 rule modules covered (42 %).** 0 constants named like legal values remain in modules that call `@kledg/law`.

| Status | Modules |
|---|---|
| Not suited | 9 |
| No rule | 27 |
| Local | 49 |

## Local

- `lib/accounting/result-allocation/compute.ts`
- `lib/annexe/build-annexe.ts`
- `lib/annexe/fixed-asset-report.ts`
- `lib/annexe/schemas.ts`
- `lib/approval/documents/build.ts`
- `lib/approval/equity.ts`
- `lib/approval/pack.ts`
- `lib/banking/bank-vat.ts`: `MAX_BANK_VAT_RATE_PERCENT`
- `lib/corporate-tax/acomptes.ts`
- `lib/corporate-tax/adjustments.ts`
- `lib/corporate-tax/compute.ts`
- `lib/corporate-tax/non-professional-assets.ts`: `NON_PROFESSIONAL_ASSETS_THRESHOLD_CENTS`
- `lib/corporate-tax/rules.ts`: `NORMAL_RATE_BP`, `REDUCED_RATE_BP`, `REDUCED_RATE_PROFIT_CEILING_CENTS`, `REDUCED_RATE_TURNOVER_CEILING_CENTS`, `SOCIAL_CONTRIBUTION_RATE_BP`, `SOCIAL_CONTRIBUTION_ALLOWANCE_CENTS`, `SOCIAL_CONTRIBUTION_TURNOVER_CENTS`, `DEFICIT_CAP_BASE_CENTS`, `DEFICIT_CAP_EXCESS_SHARE_BP`, `ACOMPTE_EXEMPTION_CENTS`, `PARENT_SUBSIDIARY_MIN_STAKE_BP`, `PARENT_QUOTE_PART_BP`
- `lib/deadlines/engine.ts`: `QUARTERLY_CA3_PREVIOUS_YEAR_CENTS`, `QUARTERLY_CA3_CURRENT_YEAR_CENTS`, `CFE_ACOMPTE_THRESHOLD_CENTS`, `SIMPLIFIED_MONTHLY_VAT_CENTS`, `QUARTER_MONTHS`
- `lib/deadlines/french-holidays.ts`
- `lib/expense-reports/amounts.ts`
- `lib/expense-reports/exploitant-meals.ts`
- `lib/expense-reports/vat-recovery.ts`: `SIMPLIFIED_RECEIPT_MAX_EXCL_TAX_CENTS`, `GIFT_MAX_INCL_TAX_CENTS`, `FUEL_RECOVERY_PERCENT`, `VAT_TOLERANCE_CENTS`
- `lib/fixed-assets/depreciation-plan.ts`
- `lib/fixed-assets/disposal.ts`
- `lib/fixed-assets/manage-depreciation-records.service.ts`
- `lib/group/periods.ts`
- `lib/group/tax-integration.ts`: `GROUP_QUOTE_PART_BP`, `NON_PARENT_DEDUCTION_BP`, `INTEGRATION_MIN_BP`
- `lib/investment-grants/schedule.ts`
- `lib/invoices/amounts.ts`: `FRENCH_VAT_RATES_BP`, `COMMON_VAT_RATES_BP`
- `lib/invoices/posting-plan.ts`
- `lib/liasse/capital.ts`: `DECLARATION_THRESHOLD_HUNDREDTHS`
- `lib/liasse/value-added.ts`: `VALUE_ADDED_TURNOVER_THRESHOLD_CENTS`
- `lib/local-taxes/cfe.ts`: `CFE_MINIMUM_EXEMPT_TURNOVER_CENTS`
- `lib/local-taxes/cvae.ts`: `CVAE_DECLARATION_THRESHOLD_CENTS`, `CVAE_PAYMENT_THRESHOLD_CENTS`, `CVAE_ACOMPTE_THRESHOLD_CENTS`, `CVAE_FRANCHISE_CENTS`, `DEGREVEMENT_TURNOVER_CENTS`, `VA_CAP_TURNOVER_CENTS`
- `lib/payroll-tax/rules.ts`: `RATE_BASE`, `RATE_FIRST`, `RATE_SECOND`, `FRANCHISE_CENTS`, `DECOTE_LIMIT_CENTS`, `MONTHLY_ABOVE_CENTS`, `QUARTERLY_FROM_CENTS`, `FRANCHISE_TOTAL_CEILING_CENTS`, `FRANCHISE_SERVICES_CEILING_CENTS`
- `lib/provisions/rules.ts`
- `lib/reconciliation/bank-line-match.ts`
- `lib/reconciliation/prefill.ts`: `KNOWN_VAT_RATES`
- `lib/reconciliation/validation.ts`: `MAX_VAT_RATE_PERCENT`
- `lib/remuneration/income-tax.ts`
- `lib/remuneration/rules.ts`: `PASS_CENTS`
- `lib/remuneration/schemas.ts`: `MAX_CENTS`
- `lib/remuneration/simulate.ts`: `MIN_STEP_CENTS`
- `lib/remuneration/social-contributions.ts`
- `lib/reports/capital-composition/compute.ts`: `DECLARATION_THRESHOLD`
- `lib/reports/third-parties/payment-terms.ts`: `MAX_PAYMENT_DAYS`, `MAX_END_OF_MONTH_DAYS`, `MAX_TERMS_DAYS`
- `lib/rules-library/manage-rule-templates.service.ts`: `SUGGESTION_TRANSACTION_CAP`, `SUGGESTION_DAYS`
- `lib/simple/categories.ts`: `ASSET_THRESHOLD_EXCL_TAX_CENTS`
- `lib/simple/posting.ts`: `SELF_ASSESSED_RATE_BP`
- `lib/vat-deduction/share.ts`
- `lib/vat-returns/classify.ts`: `DECLARED_RATES_BP`
- `lib/vat-returns/compute.ts`: `ACOMPTE_THRESHOLD_EUROS`, `FORM_RATE_ORDER`
- `lib/vat-returns/franchise.ts`

## Not suited

- `lib/accounting/fiscal-year-duration.ts`: `FISCAL_YEAR_MAX_MONTHS` (24 months is the registries' practice; no text held here sets it)
- `lib/companies/company-wizard.ts`: `FIRST_FISCAL_YEAR_MAX_MONTHS`, `MAX_SHAREHOLDERS` (same 24-month practice for the first fiscal year; shareholder count is a product limit)
- `lib/invoices/oss.ts`: `MAX_EU_VAT_RATE_BP` (highest standard rate of the member states (27 %); the other states' laws are not held here)
- `lib/lettering/rules.ts` (which accounts are lettered is bookkeeping practice: PCG 1214-40 and 1214-46 describe the accounts, not lettering)
- `lib/management-fees/rules.ts`: `USUAL_MARKUP_RANGE_BP` (usual markup of 5 to 10 % is administrative practice on intra-group services, not a text)
- `lib/provisions/doubtful-receivables.service.ts`: `OVERDUE_THRESHOLDS` (30, 60 and 90 days are review buckets, not a legal rule)
- `lib/receipts/match-receipt.ts`: `MATCH_THRESHOLD`, `MERCHANT_ONLY_THRESHOLD` (receipt matching scores, a product heuristic)
- `lib/reports/financial-indicators/indicators.ts` (management ratios with no text)
- `lib/simple/asset-lifetimes.ts`: `USUAL_RATES` (usual useful lives are BOFiP (BOI-BIC-AMT-10-40-30), outside the texts held here)

## No rule

- `lib/accounting/services/entry-lifecycle.service.ts` (entry workflow; cites the texts on records, computes no legal value)
- `lib/annexe/get-annexe.service.ts` (loads the annex; converts a rate for display)
- `lib/approval/schemas.ts` (input schema; MAX_SHARE_CATEGORIES is a form limit, the legal quorums are votes.ts's (@kledg/law))
- `lib/budgets/report.ts` (budget variance, a management figure)
- `lib/cash-forecast/flows.ts`: `CADENCE_MONTHS` (cadence of recurring flows)
- `lib/corporate-tax/deadline-links.ts`: `CORPORATE_TAX_DEADLINE_PATTERN` (links deadlines to the page; a pattern, no value)
- `lib/corporate-tax/load-corporate-tax.service.ts`: `MAX_SHAREHOLDERS` (loads the worksheet; MAX_SHAREHOLDERS is a query bound, the deadlines come from the calendar)
- `lib/deadlines/load-deadlines.service.ts`: `WIDGET_HORIZON_DAYS` (loads the facts; the rules are in engine.ts)
- `lib/fixed-assets/create-fixed-asset.service.ts` (stores an asset; the rules are in plan-rules.ts and depreciation-plan.ts)
- `lib/fixed-assets/depreciation-entries.ts` (books the allowances depreciation-plan.ts computes)
- `lib/invoices/stripe-mapping.ts` (converts Stripe's tax percentages to basis points)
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
- `lib/vat-deduction/coefficient.ts` (loads the coefficients; the rules are in rules.ts)
- `lib/vat-deduction/load-vat-deduction.service.ts` (loads the coefficients; the rules are in rules.ts and fixed-asset-regularisation.ts)
- `lib/vat-returns/periods.ts` (months and quarters of the periods vatFilingAt (deadline engine) decides)
