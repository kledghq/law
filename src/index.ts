/**
 * Law as code: rules written in Catala next to the text of the law
 * (codes/, laid out like the codes; one module per article) and compiled
 * to TypeScript (src/generated) by the
 * TypeScript backend of the Catala fork, https://github.com/kledghq/catala
 * (branch typescript-backend). Regenerate with scripts/generate.sh; never
 * edit generated/ by hand (the manifest test fails). The whole
 * workflow: README.md.
 *
 * This file is the typed API Kledg uses: amounts in cents as plain numbers
 * (Kledg's convention), dates as calendar days (yyyy-mm-dd). Every rule is
 * dated: `asOf` picks the version of the law in force, as the Catala rule
 * decides it (its TexteApplicable scope), and the result names that version.
 * Before the first version Kledg holds, the result is `{ applicable: false }`:
 * no guess.
 *
 * - franchiseEligibility: franchise en base de TVA (CGI 293 B from
 *   2025-03-01, CIBS L233-3, L233-9, L233-10 from 2027-01-01);
 * - ca3Periodicity: monthly or quarterly CA3 (CGI 287 in its 2025-2026 and
 *   2027 versions);
 * - corporateTax: IS at the rates of CGI art. 219, I (versions of 2023 and
 *   2026);
 * - deficitCarryForward: deficits carried forward (CGI art. 209, I, versions
 *   of 2021 and 2024);
 * - socialContribution: contribution sociale of 3,3 % on the IS (CGI art.
 *   235 ter ZC);
 * - carryBack, carryBackClaimUse, carryBackClaimRefund: carry-back of a
 *   deficit, use of the claim against the IS and its refund (CGI art. 220
 *   quinquies, versions from 2013-06-07);
 * - groupDividendDeduction: dividends within a tax group (CGI art. 223 B,
 *   versions from 2014);
 * - socialContributionAdvancePayment: versements anticipés of the
 *   contribution sociale and their dispense (CGI ann. III art. 366 L);
 * - taxBaseRounding: tax bases rounded to the euro (CGI art. 1649 undecies);
 * - corporateTaxInstalment, lastInstalmentMinimum, instalmentExemption:
 *   acomptes of the IS (CGI art. 1668, ann. III art. 359);
 * - corporateTaxReturnDue: due date of the IS return (CGI art. 223, 1);
 * - deductionCoefficient, deductibleVat: VAT deduction coefficient (CGI ann.
 *   II art. 205 and 206);
 * - fuelVatDeduction: VAT deductible on fuel (CGI art. 298, 4; CIBS L221-38);
 * - proratedFranchiseCeiling: franchise ceilings of the first year (CGI art.
 *   293 D, III; CIBS L233-13);
 * - vatRates: the general VAT rates on a day, mainland, Corsica or overseas;
 * - vatFilingDay: the day (15 to 24) the CA3 is due, by place, legal form and SIREN;
 * - socialSecurityCeiling: plafond de la sécurité sociale (PASS), yearly,
 *   monthly, daily and hourly, from the yearly arrêtés since 2014;
 * - minimumWage: the SMIC by date, hourly and monthly, from the décrets and
 *   arrêtés of revaluation since 2014;
 * - headcountThresholds, employerThresholds: the headcount thresholds of the
 *   employer's contributions (11, 50, 250) and whether an employer reaches
 *   them (CSS L130-1);
 * - publicHolidays: public holidays of a year (C. trav. L3133-1);
 * - maxPaymentDueDate, paymentTerm: latest due date of the general rule
 *   and default term of 30 days of Code de commerce art. L441-10, I
 *   (versions of 2019 and 2027);
 * - companySize: micro, small, medium or large company (Code de commerce
 *   L123-16, L123-16-1, D123-200 in its 2014, 2019, 2020 and 2024
 *   versions);
 * - annexRequirements: the annex the annual accounts carry (PCG art. 811-7
 *   to 811-9);
 * - depreciationPeriod, depreciableAmount, depreciationMethod: PCG art.
 *   214-3, 214-4 and 214-13;
 * - residualTaxOnExit, changeOfUseResidualTax, changeOfUseYearDeduction:
 *   residual VAT of an investment good on a reallocation or a change of use
 *   (CIBS art. L223-27 to L223-42, from 2027-01-01);
 * - ca3Totals: cadre B of the VAT return 3310-CA3-SD (form and notice of
 *   the 2026 millésime, formulaires/).
 * - entryIsBalanced, entryCanChange, recordingChronology, inventoryDeadline,
 *   fiscalYearLength, openingMatchesClosing and the other bookkeeping
 *   checks (tenue-comptable.ts): Code de commerce L123-12, L123-19,
 *   L123-20, R123-173 to R123-179, PCG art. 112-2, 1031-1, 1031-3, 1131-1,
 *   1211-12;
 * - fecFieldSpec, fecHeaderErrors, fecLineErrors, fecEntryOrder,
 *   fecFileName: the fichier des écritures comptables (LPF art. A47 A-1);
 * - dividendWithholding, interestWithholding, withholdingExemptionDeadline,
 *   investmentIncomeSocialLevies, nonResidentWithholdingRate, form2777Lines,
 *   form2777DueDate, ifuObligation, ifuBoxes, generalExpensesStatement
 *   (revenus-capitaux.ts): dividends and interest paid to natural persons,
 *   CGI 117 quater, 125 A, 187, 242 ter, 242 quater, 1671 C, 1678 quater,
 *   CSS L136-7, CGI ann. III 49 D and 49 I, every box of the forms 2777-SD
 *   and 2561; the 2067 statement, CGI ann. IV 4 J.
 * - changeFilingDeadline, changeNoticeContents, seatTransferByPresident,
 *   seatTransferRegistration, cashSharesPayUp, cashIncreaseAllowed,
 *   capitalReductionOpposition, businessPapersMentions,
 *   websitePublisherNotice (societes-formalites.ts): C. com. R123-66,
 *   R123-105, R123-72, R210-9, L227-1 with L225-3, L225-36, L225-131,
 *   L225-144, L225-205, R225-152, R123-237, R123-238; LCEN art. 1-1;
 * - shareRegister, sasRegulatedAgreements, sasDecisionRegisterForm,
 *   beneficialOwnerThreshold, beneficialOwnerFallback,
 *   beneficialOwnerUpdateDeadline, beneficialOwnerDeclarationContents
 *   (registres.ts): CMF L211-3, R561-1, R561-55, R561-56; C. com. R228-8,
 *   L227-10, R227-1-1;
 * - eInvoicingCategory, eInvoicingReferenceFiscalYear, eInvoicingCalendar,
 *   reformMentions, eReportingTransactionData, eReportingSchedule,
 *   eReportingPaymentData, eReportingDueDates, eInvoiceFormats,
 *   eInvoiceOperationCategory, eInvoiceStatuses, eInvoiceData
 *   (facturation-electronique.ts): décret n° 2008-1354 art. 3, loi
 *   n° 2022-1157 art. 26, décret n° 2022-1299 art. 3, CGI ann. II 242
 *   nonies A, M, O and P, CGI ann. IV 41 septies C, D, G, M and P;
 * - communicationRefusalFine, fecAtAuditStart, auditCopiesDeadline,
 *   remoteAuditDeadlines, fecFine, computerisedAccountsAudit,
 *   invoiceStorageIntegrity, invoiceStoragePlace, undisclosedBeneficiaryFine,
 *   excessDistributionBeneficiaries, electronicFilingRequired,
 *   electronicPaymentRequired, vehicleStatementRequired, lateDocumentFine,
 *   vatExistenceDeadline, isForbiddenDirectorLoan, interimDividendAllowed,
 *   dividendAllowed, smeSubscriptionStatement, bankAccountRequired
 *   (controle-fiscal.ts): CGI 54 bis, 117, 286, 1649 quater
 *   B quater, 1681 septies, 1695 quater, 1729 B, 1729 D, 1734, 1759; LPF L13,
 *   L47 A, L47 AA, L102 B bis, L102 C; C. com. L225-43, L227-12, L232-12; CGI ann. III 46 AI bis; C. com. L123-24;
 * - lateInterest, lateFilingSurcharge, inaccuracySurcharge,
 *   latePaymentSurcharge, officialAssessment, reassessmentLimit,
 *   penaltyRemission, claimDeadline, rightToError, directorTaxLiability,
 *   taxFraudOffence, socialLateSurcharge, socialSurchargeRemission,
 *   dsnLatePenalty (retards.ts): CGI 1727, 1728, 1729, 1731, 1731 B, 1741; LPF L62,
 *   L66, L67, L68, L169, L174, L176, L180, L186, L247, L251, L267, R*196-1,
 *   R*196-2; CRPA L123-1; CSS R243-12, R243-16, R243-18, R243-20;
 * - auditorRequired, provisionalDocuments, provisionalDocumentCommunication
 *   (societes-commissaire.ts): C. com. L227-9-1, R227-1, D227-1, D221-5,
 *   L823-2-2, D823-1, D823-1-1, L821-43, D821-171, D821-172, L823-3, L821-44,
 *   L823-3-2, L821-46; L232-2, R232-2, R232-3, R232-6, R232-7;
 * - participationsDisclosure (societes-comptes.ts): C. com. L233-6, L233-13,
 *   L233-15;
 * - feesReturnAmounts (ir-regimes.ts): CGI 240, 1 and 1 bis;
 * - das2Columns, das2AmountToDeclare, das2BeneficiaryListed
 *   (formulaires-das2.ts): form DAS2-T-SD 2025 and 2026 and its remarks;
 *   apprenticeshipTax gives the rates of C. trav. L6241-2 (paie-autres.ts).
 * - nonResidentFeeWithholding, nonResidentArtistWithholding,
 *   nonResidentWithholdingPayment, nonResidentDividendWithholding,
 *   nonResidentSalaryWithholding, nonResidentMinimumTax,
 *   nonResidentEquityWithholding, equityGainStatement, form2494,
 *   form2494LineOf (retenues-non-residents.ts): withholdings on payments to
 *   non-residents, CGI 182 B, 182 A bis, 182 A, 182 A ter, 197 A, 1671 A,
 *   119 bis (2) with 187; statements of equity gains, CGI ann. III 38
 *   septdecies, 41 V bis; the return n° 2494-SD, millésime 2026.
 * - vatRegularisationNonFixedAssets (tva-regularisations.ts): VAT to pay
 *   back or to deduct on goods other than fixed assets and on services, CGI
 *   ann. II 207, IV, 2 and VI until 2026, CIBS L221-17, L224-8 and L211-45
 *   from 2027; ca12ImportLine (formulaires-tva-is.ts): imports go on the
 *   CA3, not the CA12 (notice of the 3517-S-SD).
 * - transferPricingReturn, transferPricingDocumentation,
 *   transferPricingDocumentationFine, controlledForeignCompany,
 *   overseasInvestmentDeclaration (is-complements.ts): CGI 223 quinquies B,
 *   LPF L13 AA, L13 AB, CGI 1735 ter, 209 B, ann. II 102 Z, 242 sexies.
 * - shareTransferDuty, corporateActRegistration, businessPurchaseDuty,
 *   registrationDutyPayer, vatCessation, vatBusinessTransfer
 *   (enregistrement.ts): registration duties, CGI 635, 638, 638 A, 639,
 *   674, 675, 719, 722 bis, 726, 810, 811, 812, 814 C, 816, 1584, 1595,
 *   1595 bis, 1705, 1712; VAT on a sale or cessation, CGI 286, 287, 4,
 *   257 bis, CIBS L211-107 and L211-108.
 * - terminationContribution, equityGrantContribution, equityGainContribution,
 *   healthCoverPortability, healthCoverWaiver, healthCoverDispense,
 *   transportPassRefund, transportRefundSchedule, sickPayEntitlement,
 *   sickPay, disabledEmploymentObligation, disabledEmploymentContribution,
 *   participationRequired, participationReserve, valueSharingRequired,
 *   constructionEffort, constructionEffortContribution, foreignWorkerTax,
 *   foreignWorkerTaxFiling, riskExposure, paidLeaveFundMembership,
 *   apprenticeContractFilingDeadline (paie-obligations.ts): CSS L137-12,
 *   L137-13, L137-14, L911-8, R242-1-6, D911-2; C. trav. R3261-1, R3261-4,
 *   R3261-9, L1226-1, D1226-1 to D1226-5, L5212-1, L5212-2, D5212-2,
 *   D5212-3, D5212-20 to D5212-24, L3322-2, L3324-1, D4163-2, D3141-12,
 *   D6224-1; loi n° 2023-1107 art. 5; CCH L313-1, L313-4, L313-5; CESEDA
 *   L436-10, D436-1, D436-2.
 * - yearlyObligationThreshold, disabledEmploymentDeclarationPeriod,
 *   riskExposureDeclaration (paie-obligations.ts): C. trav. L5212-1,
 *   L3322-2, L6242-1, D5212-8, R4163-8; CCH L313-1.
 * - severanceIncomeTaxExemption, employerHealthTaxableShare
 *   (paie-imposable.ts): CGI 80 duodecies, 83, 1° quater; severanceCsgBase
 *   (paie-cotisations.ts): CSS L136-1-1, III, 5°; dsnContributionCodes
 *   (paie-dsn.ts): codes of the cahier technique of the DSN, not a law text.
 * - familyTaxCredit (is-complements.ts): CGI 244 quater F;
 *   nonProfessionalAssetsTaxFiling (is-resultat.ts): CGI 235 ter C, V and
 *   VII, 1668; form2069ALines (formulaires-is-annexes.ts): form 2069-A-SD
 *   2026.
 * - ifer (ifer.ts): IFER of wind, thermal, photovoltaic and hydraulic
 *   plants, transformers and radio stations (CGI 1519 D to 1519 H, 1635-0
 *   quinquies), declared by the second working day after 1 May.
 * - tgapLiability, tgap, tgapCalendar, wasteTax, tgapOperationComponents,
 *   tgapInstalment, wasteTaxCalendar (tgap.ts): TGAP (C. douanes 266 sexies,
 *   266 nonies, 266 undecies until March 2026; CGI 299, 299 quater, 299
 *   septies; the 2026 rates of the arrêté du 13 décembre 2022, art. 10-13,
 *   10-14, 10-16; décret n° 2020-442, art. 5 to 7) and the taxes on waste
 *   (CIBS L433-45, L433-57, L433-58, L433-70, L433-74, L433-86, L433-88,
 *   L433-90, L433-103).
 * - cashRegisterSoftware, cashRegisterSoftwareFine,
 *   CASH_REGISTER_ATTESTATION_MODEL (logiciels-de-caisse.ts): CGI 286, I,
 *   3° bis and II, 2; CIBS L216-40; CGI 1770 duodecies; BOI-LETTRE-000242.
 * - cvaeSettlement (impots-locaux.ts): the CVAE settlement of any year from
 *   2018, rounded as the 1329-DEF; cvaeSecondInstalmentAdjustment
 *   (impots-locaux.ts): CGI 1679 septies, the second instalment adjusted;
 *   cvae1329DefBoxes, cvae1329AcBoxes (formulaires-tva-is.ts);
 *   trainingReportFrameE, trainingReportFrameF, trainingReportFrameG
 *   (formulaires.ts): BPF cadres E to G.
 * - salaryPaymentMethod, salaryCashLimit, salaryCashAdvances,
 *   monthlySalaryPayment, paidLeaveMaintainedPay,
 *   conventionalTerminationMinimum, unfitnessReferenceSalary,
 *   unfitnessDismissalIndemnities (paie-travail.ts): C. trav. L3241-1,
 *   L3242-1, L3141-24, L1237-13, L1226-14, L1226-16, R1234-2; décret n°
 *   85-1073 du 7 octobre 1985, art. 1 and 2.
 * - payrollTaxExemption, payrollTaxReleve, payrollTaxRegularisation,
 *   payrollTaxSectorBase, yearHeadcount (paie-autres.ts): CGI 231 bis D, I,
 *   L, N, P, Q, R, S, U, V; CGI ann. II 142, 143; BOI-TPS-TS-20-30, § 190
 *   and § 200 (doctrine); CSS L130-1, I. mobilityPaymentMaxRate
 *   (paie-cotisations.ts): CGCT L2333-67 (local rates are deliberations,
 *   not held).
 * - collectiveAgreements, agreementMinimumWage, agreementNoticePeriod,
 *   agreementDismissalIndemnity, agreementWorkingTimePayFloor
 *   (conventions-collectives.ts): IDCC 1486 (Syntec: salary grids, CCN arts.
 *   15, 18, 19 of 1987 and 4.2, 4.5 of 2021, accord du 22 juin 1999 arts. 3
 *   and 4.4), IDCC 1979 (HCR grids), IDCC 2216 (commerce à prédominance
 *   alimentaire grids), from KALI.
 */

export { CatalaError } from '@kledg/catala-runtime'
export * from './api/common.js'
export * from './api/tva.js'
export * from './api/impot-societes.js'
export * from './api/commerce.js'
export * from './api/comptabilite.js'
export * from './api/formulaires.js'
export * from './api/calendrier.js'
export * from './api/securite-sociale.js'
export * from './api/tva-regimes.js'
export * from './api/tva-exigibilite.js'
export * from './api/tva-echeances.js'
export * from './api/tva-redevable.js'
export * from './api/tva-intracommunautaire.js'
export * from './api/paie-dirigeants.js'
export * from './api/tva-regularisations.js'
export * from './api/tva-biens-investissement.js'
export * from './api/societes-decisions.js'
export * from './api/paie-autres.js'
export * from './api/paie-travail.js'
export * from './api/conventions-collectives.js'
export * from './api/societes-comptes.js'
export * from './api/societes-commissaire.js'
export * from './api/paie-reductions.js'
export * from './api/paie-cotisations.js'
export * from './api/paie-avantages.js'
export * from './api/paie-dsn.js'
export * from './api/paie-obligations.js'
export * from './api/paie-imposable.js'
export * from './api/impots-locaux.js'
export * from './api/ifer.js'
export * from './api/tgap.js'
export * from './api/logiciels-de-caisse.js'
export * from './api/taxes-diverses.js'
export * from './api/is-resultat.js'
export * from './api/is-complements.js'
export * from './api/ir-regimes.js'
export * from './api/formulaires-liasse.js'
export * from './api/formulaires-tva-is.js'
export * from './api/formulaires-is-annexes.js'
export * from './api/formulaires-das2.js'
export * from './api/pcg.js'
export * from './api/pcg-comptes.js'
export * from './api/pcg-plan-de-comptes.js'
export * from './api/pcg-etats.js'
export * from './api/derniers.js'
export * from './api/controle-fiscal.js'
export * from './api/tenue-comptable.js'
export * from './api/fec.js'
export * from './api/salaire-minimum.js'
export * from './api/seuils-effectif.js'
export * from './api/revenus-capitaux.js'
export * from './api/societes-formalites.js'
export * from './api/registres.js'
export * from './api/facturation-electronique.js'
export * from './api/travail-vigilance.js'
export * from './api/taux-interet.js'
export * from './api/retenues-non-residents.js'
export * from './api/immobilier.js'
export * from './api/enregistrement.js'
export * from './api/retards.js'
