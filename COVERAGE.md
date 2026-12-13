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

**86 of 102 rule modules covered (84 %).** 22 constants named like legal values remain in modules that call `@kledg/law`.

| Status | Modules |
|---|---|
| Calls @kledg/law | 39 |
| Not suited | 9 |
| No rule | 38 |
| Local, parity-tested (should call @kledg/law) | 12 |
| Local | 4 |

## Local

- `lib/annexe/schemas.ts`
- `lib/corporate-tax/vehicle-register.service.ts`
- `lib/group/periods.ts`
- `lib/group/tax-integration.ts`: `GROUP_QUOTE_PART_BP`, `NON_PARENT_DEDUCTION_BP`, `INTEGRATION_MIN_BP`

## Local, parity-tested (should call @kledg/law)

- `lib/annexe/fixed-asset-report.ts`
- `lib/approval/stakes.ts`
- `lib/invoices/vat-citations.ts`
- `lib/liasse/answers.ts`: `RESERVE_RATES`
- `lib/liasse/cells.ts`
- `lib/payroll-tax/sources.ts`
- `lib/remuneration/income-tax.ts`
- `lib/remuneration/rules.ts`: `PASS_BY_YEAR`, `HOURLY_SMIC_ON_1_JANUARY`, `DEFAULT_ACCIDENT_RATE_BP`
- `lib/remuneration/schemas.ts`: `MAX_CENTS`
- `lib/remuneration/simulate.ts`: `MIN_STEP_CENTS`
- `lib/remuneration/social-contributions.ts`: `FORFAIT_SOCIAL_PREVOYANCE_BP`, `TRAINING_FROM_ELEVEN_BP`, `FNAL_FROM_FIFTY_BP`
- `lib/simple/categories.ts`: `ASSET_THRESHOLD_EXCL_TAX_CENTS`

## Calls @kledg/law

- `lib/annexe/build-annexe.ts`
- `lib/approval/documents/build.ts`
- `lib/approval/equity.ts`: `SA_MINIMUM_CAPITAL_CENTS`
- `lib/approval/pack.ts`
- `lib/approval/size.ts`: `FIRST_THRESHOLDS_DAY`
- `lib/approval/votes.ts`: `EXTRAORDINARY_QUORUM_PERCENT`
- `lib/banking/bank-vat.ts`
- `lib/companies/regime-turnover.ts`
- `lib/corporate-tax/acomptes.ts`: `SOCIAL_INSTALMENT_EXEMPTION_CENTS`
- `lib/corporate-tax/adjustments.ts`
- `lib/corporate-tax/compute.ts`
- `lib/corporate-tax/forms.ts`
- `lib/corporate-tax/non-professional-assets.ts`
- `lib/corporate-tax/partner-interest.ts`
- `lib/corporate-tax/rules.ts`: `TWELVE_MONTHS`, `RATE_PROBE_CENTS`
- `lib/corporate-tax/vehicle-depreciation.ts`
- `lib/deadlines/engine.ts`: `SIMPLIFIED_MONTHLY_VAT_CENTS`, `QUARTER_MONTHS`
- `lib/expense-reports/amounts.ts`
- `lib/expense-reports/vat-recovery.ts`: `SIMPLIFIED_RECEIPT_MAX_EXCL_TAX_CENTS`, `VAT_TOLERANCE_CENTS`
- `lib/fixed-assets/depreciation-plan.ts`: `DECLINING_FIRST_KNOWN_DAY`, `DECLINING_ALLOWED_FIRST_KNOWN_DAY`
- `lib/fixed-assets/disposal.ts`
- `lib/investment-grants/schedule.ts`
- `lib/invoices/posting-plan.ts`
- `lib/invoices/reverse-charge.ts`
- `lib/invoices/vat-rates.ts`: `VAT_RATES_HELD_FROM`, `BEFORE_2027_BP`, `CORSICA_PARTICULAR_BP`
- `lib/liasse/value-added.ts`: `VALUE_ADDED_TURNOVER_THRESHOLD_CENTS`
- `lib/local-taxes/cvae.ts`: `CVAE_INSTALMENT_DISPENSE_CENTS`
- `lib/payroll-tax/rules.ts`
- `lib/pcg/assets/depreciation.ts`
- `lib/provisions/rules.ts`
- `lib/reconciliation/validation.ts`
- `lib/reports/capital-composition/compute.ts`
- `lib/reports/third-parties/payment-terms.ts`: `MAX_TERMS_DAYS`, `SAMPLE_DAYS`
- `lib/rules-library/template.ts`
- `lib/vat-deduction/fixed-asset-regularisation.ts`
- `lib/vat-deduction/share.ts`
- `lib/vat-returns/compute.ts`: `JULY_ACOMPTE_PERCENT`, `DECEMBER_ACOMPTE_PERCENT`
- `lib/vat-returns/franchise.ts`
- `lib/year-end/foreign-currency.ts`: `CLOSING_RATE_PATTERN`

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

- `lib/accounting/fiscal-year-closure/close-fiscal-year.service.ts` (books the closing and opening entries; the result in euros is a display conversion)
- `lib/accounting/services/entry-lifecycle.service.ts` (entry workflow; cites the texts on records, computes no legal value)
- `lib/annexe/get-annexe.service.ts` (loads the annex; converts a rate for display)
- `lib/approval/schemas.ts`: `MAX_SHARE_CATEGORIES` (input schema; MAX_SHARE_CATEGORIES is a form limit, the legal quorums are votes.ts's (@kledg/law))
- `lib/budgets/report.ts` (budget variance, a management figure)
- `lib/cash-forecast/flows.ts`: `CADENCE_MONTHS` (cadence of recurring flows)
- `lib/corporate-tax/checks.ts` (messages on figures computed elsewhere, by @kledg/law)
- `lib/corporate-tax/deadline-links.ts`: `CORPORATE_TAX_DEADLINE_PATTERN` (links deadlines to the page; a pattern, no value)
- `lib/corporate-tax/load-corporate-tax.service.ts`: `MAX_SHAREHOLDERS` (loads the worksheet; MAX_SHAREHOLDERS is a query bound, the deadlines come from the calendar)
- `lib/corporate-tax/record-corporate-tax.service.ts` (stores the user's answers within input bounds)
- `lib/deadlines/load-deadlines.service.ts`: `WIDGET_HORIZON_DAYS` (loads the facts; the rules are in engine.ts)
- `lib/fixed-assets/create-fixed-asset.service.ts` (stores an asset; the rules are in plan-rules.ts and depreciation-plan.ts)
- `lib/fixed-assets/depreciation-entries.ts` (books the allowances depreciation-plan.ts computes)
- `lib/invoices/manage-invoices.service.ts` (invoice workflow; the rules are in vat-rates.ts, status.ts, reverse-charge.ts and vat-regime-on.ts)
- `lib/invoices/stripe-mapping.ts` (converts Stripe's tax percentages to basis points)
- `lib/invoices/write-off.ts` (the VAT taken back is lostReceivableVat (provisions/rules.ts, @kledg/law); the rest is the entry's arithmetic)
- `lib/liasse/get-liasse.service.ts` (loads the liasse; converts a share percentage)
- `lib/local-taxes/load-local-taxes.service.ts` (loads the page; the rules are in cfe.ts and cvae.ts)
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
- `lib/vat-deduction/prepare-fixed-asset-regularisation.service.ts` (drafts the entries fixed-asset-regularisation.ts computes)
- `lib/vat-returns/load-vat-return.service.ts`: `DEADLINE_HORIZON_DAYS` (loads the return; DEADLINE_HORIZON_DAYS is how far ahead the calendar is read)
- `lib/vat-returns/periods.ts` (months and quarters of the periods vatFilingAt (deadline engine) decides)
- `lib/vat-returns/record-vat-filing.service.ts` (records a filing; the rules are in compute.ts and checks.ts)
- `lib/year-end/set-closing-rate.service.ts`: `CLOSING_RATE_INVALID` (stores a closing rate; CLOSING_RATE_INVALID is an error message)
