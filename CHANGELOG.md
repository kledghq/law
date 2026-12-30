# Changelog

All notable changes to `@kledg/law` are listed here. The package follows
[semantic versioning](https://semver.org): a new rule or a new version of an
article is a minor release, a fix a patch; before 1.0.0 a breaking change of
the API is a minor release, said so below. Each release is published to npm
and as a GitHub release from its section of this file.

## Unreleased

## 0.74.0 - 2026-12-30

### Added
- `Decret_2008_1354_2`: art. 2 of décret n° 2008-1354, the figures of a company category computed on an annual basis. `donneesAnnuelles` (a fiscal year of any length brought to twelve months: `dureeEnMois`, `chiffreDAffairesAnnuel`, `totalDeBilan`) and `dernierExerciceCloture` (the last year closed on the day).
- `Decret_2008_1354_3.categorieDeLExercice`: the category of a company from the raw figures of one fiscal year (`exerciceIn` of `Decret_2008_1354_2.Exercice`, `effectifIn`): `dureeEnMois`, `chiffreDAffairesAnnuel`, `categorie`.
- `Travail_d3324_4.capitauxPropres`: the capitaux propres of the special participation reserve (C. trav. art. D3324-4), with the capital changes of the year weighted by days, the current accounts of partnerships and sole proprietors, and the deduction for capital invested abroad. `capitauxPropresRetenus` is the input of `Travail_l3324_1.reserveSpeciale`.

## 0.73.0 - 2026-12-30

### Added
- `Construction_et_de_l_habitation_l313_4.cotisation`: new output `taux`, the rate of the PEEC cotisation (2 %; 0 when no version is in force).
- `Travail_l6242_1.periodeDeVersement`: the activity period with which the contribution supplémentaire à l'apprentissage is paid (L6242-1, VIII): `applicable`, `numeroDuMois` (3, March) and `periodeDActivite` (1 March of the next year). No rule under the 2014 version or while the article was repealed (2019-08-23 to 2021-12-31).
- `Securite_sociale_l136_3.premierePeriodeAbattement`: the first period of the 26 % abatement of the assiette unique (loi n° 2023-1250 art. 18, VII): `applicable` (from 2023-12-28) and `premierJour` (2025-01-01). `AssietteContribution` reads it.
- `Cgi_1738.parametresTeleprocedure`: the figures of art. 1738 (`tauxMajoration`, `majorationMinimum`, `amendeParDocument`, `totalAmendesMinimum`, `totalAmendesMaximum`); `majorationTeleprocedure` reads them.
- `Cgi_1729_d.parametresAmende`: the figures of art. 1729 D (`amendeDefautDePresentation`, `tauxMajoration`, `amendeDefautDeTransmission`); `amende` reads them.

## 0.72.0 - 2026-12-30

### Added
- `Cvae1329ac_2024_releve`: the relevé d'acompte de CVAE 1329-AC-SD, millésime 2024 (cerfa 14044*15, notice 51533#14). The dispatch `Cvae1329ac_releve` covers 2024 to 2026; `cadreO` and `tauxContributionComplementaire` are absent in 2024 (box O is the frais de gestion).
- `Ts2502_2024_declaration`: the déclaration annuelle de taxe sur les salaires 2502-SD, millésime 2024 (cerfa 11824*24, notice 50937#23). The dispatch `Ts2502_declaration` covers 2024 to 2026.

## 0.71.0 - 2026-12-30

### Added
- The protocol on Ireland and Northern Ireland of the withdrawal agreement, under `eu/accord_de_retrait_du_royaume_uni/protocole_irlande_irlande_du_nord/` (19 articles, 7 annexes; art. 13 in its version of the Windsor Framework from 2023-03-25).
- `Accord_retrait_7.referenceAuxEtatsMembres`: art. 7, 1 of the agreement, the United Kingdom in the references to the member states of the law the agreement makes applicable.
- `Protocole_irlande_8.droitDeLaTvaApplicable` and the enum `Protocole_irlande_8.Objet` (`Marchandises`, `Services`): art. 8 of the protocol, the Union law on VAT for goods in Northern Ireland from 2021-01-01.
- `Protocole_irlande_13.referenceAuxEtatsMembres` (inputs `dateAppreciationIn`, `paysIn`, `objetIn`; output `inclus`): whether a reference to the member states includes a country, Northern Ireland included for goods from 2021-01-01, and the answer of `Accord_retrait_127` for any other country.

### Changed
- `Eu_pays_types.Pays` has a case `XI` (Northern Ireland, the VAT prefix). The scopes that took a country read it as a country they do not name, as before.

### Fixed
- Articles 1 to 19 of the withdrawal agreement no longer hold the article of the same number of the protocol as a second version.

## 0.70.0 - 2026-12-28

### Added
- EU texts in `eu/`, from the consolidated texts of the Publications Office: the Treaty on European Union, Implementing Regulation (EU) 282/2011, the Withdrawal Agreement and the EEA Agreement, beside the VAT directive. `eu/` now holds Catala like `codes/` and `accords/`.
- `Eu_pays_types.Pays`: the member states named in TUE art. 52 and the EFTA states of the EEA, by ISO 3166-1 alpha-2 code.
- `Tue_52.etatMembre`: whether a country is a member state of the Union on a date (28 states until 2020-01-31, 27 from 2020-02-01, through `Tue_50` and `Accord_retrait_185`). `Accord_retrait_127.referenceAuxEtatsMembres` keeps the United Kingdom in references to member states until 2020-12-31.
- `Eee_2.etatDeLAele` and `Cgi_182_b.etatDuSiege`: the EEA states outside the Union (Iceland, Liechtenstein, Norway) for CGI 182 B, I bis; whether a convention of administrative assistance exists stays an input.
- `Reglement_2011_282_61.modification`, with `Directive_2006_112_369_septies.periodeImposable` and `Directive_2006_112_369_octies.modificationUlterieure`: which OSS return and member state a correction of an earlier quarter goes to (by amending that return up to Q2 2021, in a later return from Q3 2021).
- `Cgi_199_quater_a.liberation`: the withholding of CGI 119 bis, 2 discharges a person domiciled outside France of income tax on the sums that bore it.

### Changed
- `Cgi_158.beneficiaireDeLAbattement`: a natural person domiciled outside France whose distributions bore the withholding of 119 bis, 2 is no longer eligible to the 40 % allowance (CGI 158, 3, 1° and 199 quater A). Breaking: the new input `revenusAyantSupporteLaRetenueIn` is required; new outputs `libereParLaRetenue` and `dansLeRevenuNetGlobal`.

## 0.69.0 - 2026-12-28

### Added
- `Ccom_annexe_v.piecesDuTransfertDuSiege`: the pieces of a request to register at the greffe of a new seat, annexe V of annexe 1-1 of the Code de commerce, from 2012-09-01.

### Changed
- `Ccom_a123_45.documentsDeLInscriptionModificative` takes `nouveauSiegeDansUnAutreGreffeIn` and `extraitTransmisEntreGreffesIn`; a seat moved to another greffe's area answers from annexe V with the new document case `PieceDuTransfertDansUnAutreGreffe`. Callers must pass both inputs.

## 0.68.0 - 2026-12-28

### Added
- `Ordonnance_2023_77_40.formeDuLivreIIDuJour`: the regime of a société d'exercice libéral on a day, art. 40 of the ordonnance n° 2023-77 from 2024-09-01 and loi n° 90-1258 art. 1 before; `Loi_90_1258_1` holds its versions from 2001-05-16.
- `Ordonnance_2023_1210_41.priseDEffetDeLAbrogation`: the deferred repeal of the ordonnance n° 2023-1210 art. 41; `Cibs_d454_9.declarationDesDepensesDeLAnnee` returns `maintenuParLOrdonnance2023_1210` (the 2024 expenses of the tax on printed advertising).
- `Ccom_a123_45.documentsDeLInscriptionModificative`, with `Ccom_annexe_iii.piecesDUnDirigeant` and `Ccom_annexe_iv.piecesDeLaDemande`: the documents of an inscription modificative for each change.

### Fixed
- The tools file each article of an annex of the Code de commerce under its own annex: annexes II to X of annexe 1-1 are no longer mixed with those of annexe 7-10.

## 0.67.0 - 2026-12-28

### Changed
- `Cgi_293_b` holds its versions from 2002-03-31, so `Ordonnance_2025_1247_49.franchise` answers from that day (ceilings of each period, the avocats, auteurs and artistes-interprètes, the activité occulte from 2003-12-31).
- `Cgi_287` holds its versions from 2002-03-31, so `declarationDue` answers from that day.
- `Cgi_293_d` holds its versions of 1999 and 2006.

## 0.66.0 - 2026-12-28

### Added
- `Cgi_220_z_quater.imputationDuCredit` with `Cgi_199_ter_u`: the overseas investment credit of art. 244 quater W is set off on the corporate tax of the year of the event of its IV, the excess refunded.
- `Cgi_220_g.imputationDuCredit`, which `Cgi_199_ter_e` now uses.
- `Loi_90_1258_1.formeDuLivreII`: the form of a société d'exercice libéral governed by book II of the Code de commerce, until its repeal on 2024-09-01.
- `Ordonnance_2025_1247_49.exonerationDuMotif` takes the motif `SoinsEnEtablissementDeSante`, with `Cgi_261.FraisDHospitalisation` (261, 4, 1° bis) and the new `Cibs_l213_96`.

### Changed
- `Ccom_l223_26`, `Ccom_l223_27`, `Ccom_l223_31`, `Ccom_l225_100` and `Ccom_l227_9` hold their versions back to 2000-09-21.
- `Cgian2_23` holds its 1979-07-01 to 2001-05-17 version.

## 0.65.0 - 2026-12-28

### Added
- `Ordonnance_2025_1247_49.exonerationDuMotif`: whether an operation is exempt from VAT for a ground (care, teaching, private lessons, exports, services linked to exports, intra-EU supplies), with the CGI until 2026-12-31 and the CIBS from 2027-01-01.
- `Cgi_261.SoinsAuxPersonnes` and `Cgi_261.ExonérationDeLEnseignement` (261, 4, 1° and 4°).
- `Cgi_262` (exports and services linked to them) and `Cgi_262_ter` (intra-EU supplies, versions from 2007).
- CIBS `L213-13`, `L213-14`, `L213-16`, `L213-87`, `L213-88`, `L213-89`, `L213-91`, `L213-98`, `L216-8` and `L233-20`.

## 0.64.0 - 2026-12-28

### Added
- `Ordonnance_2025_1247_49.franchise` answers from 2017-05-05: `Cgi_293_b` holds every version since then (ceilings, triennial updates, avocats, auteurs and artistes-interprètes, overseas). New inputs `chiffreAffairesPenultiemeAnneeIn`, `activiteOcculteIn`, `outreMerIn`; new results `franchiseOperationsMetiers`, `franchiseAutresOperations`, `effetAuPremierJourDuMois` (before 2025 the franchise ends on the first day of the month of the excess).
- `Cgi_287.declarationDue` holds the versions from 2011.
- `Cibs_l172_3.bornesDesAcomptes`, `Cibs_l454_34.faitGenerateur` and `Cibs_l454_29`.
- `Ordonnance_2025_1247_49.taxeDetentionALaCessation`, with `Cgi_266`, `Cibs_l213_59` and `Cibs_l213_60`: goods held at cessation, a deemed supply taxed on their purchase value.
- `Cgi_39.perteProbableCreance`: the probable loss on a doubtful receivable, excluding the VAT recoverable.
- Online filing and payment: `Cgi_89_a.transmissionInformatique`, `Cgi_1681_sexies.modeDePaiement`, `Cibs_d161_10.declarationElectronique`, `Cibs_d171_2.telereglement`, `Ordonnance_2025_1247_49.declarationTVAElectronique` and `telereglementTVA`.

## 0.63.0 - 2026-12-28

### Added
- `Cgi_199_ter_e.imputationDuCredit`: imputation of the family credit on the corporate tax (through art. 220 G), the excess refunded.
- `Cgi_4_a.assujettissement` and `Cgi_158.beneficiaireDeLAbattement`: who benefits from the 40 % allowance on distributed income.
- `Loi_2025_127_48.versementAnticipe` returns `tauxVersementAnticipe`, `seuilInsuffisanceProportion` and `seuilInsuffisanceMontant`.
- `Cgi_231_ter.redevable`: the debtor of the tax on offices and commercial premises in Île-de-France.
- `Loi_2026_534_36.conservation`: the transition of the retention periods of LPF L102 B.
- `Cibs_l421_164.elementsDeLEtat` and `Cibs_d421_49_1`: the content of the yearly statement of vehicle taxes.
- `Cgi_1467_a.periodeDeReference`: the reference period of the CFE base after a creation.
- `Cgi_1647_d.cotisationMinimumSansLocal`: a company without premises pays the minimum contribution alone, and where.
- `Ts2502_declaration.liquidationParSecteurs` (and in the 2025 and 2026 millésimes): the 2502 of an employer with several sectors.
- `Cgian4_4_j.releveDesFraisGeneraux` returns `mieuxRemunerees` and `classement`.

## 0.62.0 - 2026-12-28

### Added
- Loans: `Cgian4_23_l.dispense` (threshold of the declaration of loan contracts: 760 € until 2020-09-26, 5 000 € from 2020-09-27; dispenses by nature) and `Cgian3_49_b.declarationDuContrat` (who files the 2062 and when, the yearly cumul).
- `Cgi_111.avancesAuxAssocies`: sums put at the disposal of associés presumed distributed.
- `Cgi_287.modulationAcomptes`: the 10 % margin when a CA12 instalment is reduced.
- `Cgi_1498_bis.declarationDesLoyers` (DECLOYER).
- CIBS L211-72, L211-73, L211-74 and L232-11 (from 2027), and `Ordonnance_2025_1247_49.preneurConsidereCommeAssujetti`, the CGI 259-0 / CIBS dispatch of whether the customer is a taxable person.
- `Ccom_l441_16.amende`: the administrative fine for payment terms breaches, doubled on a repeat.
- `Ccom_l123_21.beneficesRealises` and `Ccom_r123_172.documentDesProcedures`.
- `Pcg_1121_1` and `Pcg2019_932_1`: `comptesDeRegularisation` and `regularisationDuCompte` (charges à payer and produits à recevoir accounts), and the roles `AutresFormesDeParticipation`, `DiversComptesDebiteurs`, `DiversPourboiresDonsCourants`, `RemunerationsDuPersonnel`.
- New results: `Cgi_1671_a.versement.seuilMensuel`, `Decret_2020_442_6.acompte.margeDeMinoration`, `Ccom_r223_26.registre.recepisseDuDepotPorte`.

### Changed
- `Cgi_293_e` holds the version in force from 1999-03-31; `Cgian2_143.regularisation` the millésimes 2018 to 2022; `Ccom_r221_3`, `Ccom_r223_26` and `Ccom_r225_106` the versions in force since 2019-01-01.
- The package is 23.3 MB unpacked instead of 63.4 MB (2.9 MB packed instead of 5.4 MB), with the same modules and exports. The build (`scripts/build.mjs`, `pnpm build`) leaves out the test scopes of the compiled modules and their `__tests` table, which no public module exported (the tests run them from the sources), writes each file name and law heading of the source positions once per module, and drops comments and indentation from the JavaScript; the `.d.ts` files keep their doc comments. Nothing reachable through `exports` changes.
- `exports` also gives `@kledg/law/package.json`.
- The reference site no longer uses TypeDoc, which needs a minimatch older than the 11.0.8 the security override requires: `scripts/docs.mjs` writes the API pages itself, how the package is laid out and the reference of `@kledg/law/valeurs` and `@kledg/law/plan-comptable` (every export with its signature, doc comment and an example); the module pages link their value types to it. The `typedoc` devDependency is gone.

## 0.61.0 - 2026-12-28

### Added
- `Ccom_a441_2` (C. com. A441-2, arrêté du 20 mars 2017, annexe 4-1): the delay bands of the model tables of payment delays (D441-6). `Tranches` lists the columns in table order (`colonnes`, each with `tranche`, `premier_jour`, `dernier_jour`); `TrancheDeRetard` gives the column of a delay in days (a negative delay fails its assertion). The bands are read from the model tables, which the Journal officiel publishes only as an image: the Catala file says so.

## 0.60.0 - 2026-12-28

### Added
- `Monetaire_et_financier_l313_2.TauxDeLIntérêtLégal` also gives `arrêté`, of the new enumeration `ArrêtéDuSemestre`: the arrêté whose rates it applied (`AucunArrêté` when none is held). In TypeScript the cases drop the underscore after `Arrete` and a trailing one (`Arrete2025_12_15_165408_1`).
- The boxes of the CVAE forms by millésime: `Cvae1329def_declaration.CasesDeLaDéclaration` (1329-DEF-SD 2024, 2025) and `Cvae1329ac_releve.CasesDuRelevé` (1329-AC-SD 2025, 2026), each box with its line and nature (amount, rate, checkbox, reserved frame, management fees). Types in `Cvae1329def_declaration_types` and `Cvae1329ac_releve_types`.

## 0.59.0 - 2026-12-28

### Added
- `Ca12_cadre_iii.CodeDeCase`, by millésime: the box codes of cadre III of the 3517-S-SD, now also for 2025 (`Ca12_2025_cadre_iii.CodeDeCase`). The line enum `LigneDuCadreIII` moves to the new module `Ca12_cadre_iii_types`; `Ca12_2026_cadre_iii` still exports it.
- `Ca12_cadre_iv.DéclarationDesTaxesSurLesVéhicules`: the return that carries the vehicle taxes (the 3517-S under the simplified regime, otherwise the annex 3310-A), from the notice 3517-S-NOT-SD. Enum `FormulaireDesTaxesSurLesVéhicules` in `Ca12_cadre_iv_types`.
- `Cvae1329def_declaration.Liquidation` also gives `taux_taxe_additionnelle` (CGI art. 1600, III) and `taux_contribution_complémentaire` (loi n° 2025-127, art. 62, V), the rates printed at J1 and L1.
- `F2033_2033_b.ClassementDesTravaux` (2025, 2026): the line of the 2033-B-SD of works sold (214 or 218, with the export box 215 or 217), notice 2033-NOT-SD.

## 0.58.0 - 2026-12-27

### Added

- A dispatch module of a form part now exports `formulaires`: the
  `formulaire` of each millésime it uses, keyed by millésime.
- Dispatch modules for the forms held in one millésime: `Rcm2777_declaration`,
  `Ifu2561_feuillet`, `Ras2494_declaration`, `Releve2067_releve`,
  `Remb2573_demande`, `Rad2039_declaration`, `Rci2069_credits`,
  `Rci2069_mecenat`, `Cir2069a_credits`, `Bpf_cadre_c` to `Bpf_cadre_g`,
  `Avis3514_avis` and `Demande3519_demande`, each with
  `MillesimesDisponibles`; their types moved to `_types` modules, which the
  millésime modules still export.
- Results held in one millésime, dispatched with an assertion on the
  millésimes that hold them and a `MillesimesDe<Scope>` scope: cadre F (CES),
  the maritime transport contribution and the SME reduced rate of the 2065-SD;
  `RevenuBrutSocial` and `CotisationsObligatoires` of the 2033-D-SD;
  `F2050_2052.classementDesTravaux`. `F2050_2053.beneficeOuPerte` takes the
  2026 lines as optional inputs and gives the 2025 totals as optional results.
- `Cgi_289_b.delaiDeDepot`: the deadline of the European statements (CGI
  ann. III art. 96 K and 96 N), from 2022.
- `DepotDeLAnnexe` of the 3310-A-SD (2025, 2026): whether the annex goes with
  the CA3 or is filed alone.
- `Calendrier` in `Cibs_l433_70` and `Cibs_l433_103`: the return and due date
  of the tax on waste, from 2026-03-01.
- `Ordonnance_2025_1247_49.registreDesBiensCirculant`: whether the register of
  goods movements is due, CGI 286 quater then CIBS L216-42 and L216-43.

## 0.57.0 - 2026-12-26

### Added

- Benefits in kind (arrêté du 25 février 2025): `Arrete_2025_02_25_254024_1.avantageNourritureDuMois`
  (the meals of a month, the employee's contribution deducted, the canteen
  rule of the administration's doctrine); a `mensuel` result (the twelfth of
  the yearly amount) on `AvantageVehicule` and `AvantageOutilsNtic`.
- `Cgi_299_quater.tgapALaDate`: the TGAP of a list of operations, with each
  line's amount, the total and the minimum. `Cibs_l433_56` and
  `Cibs_l433_85.taxeDesOperations`: the waste tax of a list of operations.
- 2065-bis cadre J: the long-term capital losses rounded to the euro.
- One-stop shop (OSS) payment deadline: `Ordonnance_2025_1247_49.paiementGuichetUnique`,
  CGI 298 sexdecies G until 2026-12-31, CIBS L217-3 (new) from 2027-01-01.
- `indexe` on `Cibs_l162_4`, `Cibs_l162_5` and `Cgi_302_septies_a.seuilsDuRegime`:
  whether the threshold is a revised value of A162-7.
- `Cgian4_39.lieuDuCodePostal` and `Cibs_a161_29.lieuDuCodePostal`: Paris
  and the inner ring from a postal code.
- `Cgi_260.optionLocationNue` and the case `LocationDeTerrainNonAmenage`
  of `Ordonnance_2025_1247_49.exoneration`.
- `moment` and `acompteExigible` on `Ordonnance_2025_1247_49.exigibiliteIntracommunautaire`
  (CGI 269, 2, d; CIBS L214-3).
- `Cibs_l223_42.traitementDeLaTaxeResiduelle`: what becomes of the residual
  tax of a capital good under L223-38 to L223-42.
- `Ccom_r123_221.numeroDeLEtablissement`: a SIRET is its SIREN followed by
  the establishment number.
- `Lpf_a47_a_1.dateAAAAMMJJ` and `valeurNumerique(...).montantAuCentime`
  (FEC dates and amounts).
- `@kledg/law/plan-comptable`: `PCG_CLASS_8_NAME` and `PCG_CLASS_8_ACCOUNTS`
  (PCG art. 1111-1, 1231-80, 1231-88, 1231-89).

### Changed

- New assertions, which throw a `CatalaError` on input the texts exclude:
  a filing day outside 15 to 24 (`Cibs_a161_28`), negative CO2 emissions or
  power (`Cibs_l421_120`, `L421_121`, `L421_122`, `L421_125`), a negative
  amount to round (`Cgi_1724`), a CES rate outside 0 to 41.2 % on the 2572
  of 2026, a postal code that is not five digits, negative meal counts or
  contributions, negative FEC number parts.
- `Cgi_1586_septies` rounds a negative value added by its absolute value
  (same result as before, now through `Cgi_1724`).

### Fixed

- Six test scopes of `Lpf_a47_a_1` sat outside a code block and never ran;
  they now run.

## 0.56.1 - 2026-12-26

### Fixed

- `Securite_sociale_l136_7.prelevementsSociauxALaSource`: a person who
  belongs to the social security scheme of another State (I ter) owes no
  CSG and no CRDS but still owes the prélèvement de solidarité, which CGI
  art. 235 ter, III collects "sans qu'il soit fait application du I ter":
  the module gave 0 € instead of 7.5 % of the gross amount.
- The publish workflow checked that the package loads through the removed
  API (`maxPaymentDueDate`), so 0.56.0 was tagged but not published; it
  now calls `Ccom_l441_10`. 0.56.1 is the first release without the API.

## 0.56.0 - 2026-12-26

### Removed

- Breaking (a minor release before 1.0.0): the hand-written API is gone,
  with its domain subpaths `@kledg/law/commun`, `/calendrier`, `/tva`,
  `/impot-societes`, `/impot-revenu`, `/paie`, `/societes`, `/comptabilite`,
  `/formulaires`, `/fiscalite-locale`, `/taxes` and `/controle-fiscal`, and
  its functions and types in `@kledg/law` (`corporateTax`,
  `franchiseEligibility`, `Dated`, `LawSource`...). Call the compiled
  modules instead: each is a namespace of `@kledg/law`
  (`import { Cgi_219 } from '@kledg/law'`) and its own subpath
  (`@kledg/law/Cgi_219`), with the conversions of `@kledg/law/valeurs`
  (`money`, `cents`, `date`, `percentOf`, `textInForce`...). The PCG list of
  accounts is at `@kledg/law/plan-comptable`. The tests now call the modules
  directly.

## 0.55.0 - 2026-12-26

### Added

- `@kledg/law/plan-comptable`: the PCG list of accounts as data
  (`PCG_CLASSES`, `PCG_ACCOUNT_LIST`, `PCG_OPTIONAL_ACCOUNTS`,
  `PCG_2019_ACCOUNT_LIST`), read from the text of articles 1121-1 and 932-1.

### Deprecated

- The same lists in `@kledg/law/comptabilite`, with the rest of the
  hand-written API: import them from `@kledg/law/plan-comptable`.

## 0.54.0 - 2026-12-26

### Added

- Registration duties: `Cgi_635.acteDeSociete` (formality and duty of a
  company act), `Cgi_719.droitsDeLaMutation` (business purchase, with the
  departmental and communal taxes), `Ordonnance_2025_1247_49.transmissionUniversalite`.
- Other taxes: C3S (`Securite_sociale_l137_35.c3SDeLAnnee`), printed
  advertising (`Cibs_l454_37`, `Cibs_d454_9`), TGAP by date (`Cgi_299`,
  `Cgi_299_quater`, `Cgi_299_septies`), waste taxes (`Cibs_l433_56`,
  `Cibs_l433_85`, `Cibs_l433_89`).
- Dividends: `Cgi_117_quater.prelevementDuPaiement`,
  `Securite_sociale_l136_7.prelevementsSociauxALaSource`,
  `Cgi_242_ter.declarationDeLAnnee`; non-residents:
  `Cgi_1671_a.retenueEtVersement`.
- VAT: payment with the return (`Ordonnance_2025_1247_49.paiementAuDepot`),
  cessation in `regularisationAutresBiens` (with `Cgi_257`), the internal
  reverse charge from 2027 (`Cibs_l215_6`, `L215_8`, `L215_10`, `L215_12`,
  `Cibs_l251_24`), the annual return due date for any closing
  (`Cgian2_242_septies_a`).
- The auditor of an SAS (`Ccom_l227_9_1.commissaireDUneSocieteParActions`),
  the CVAE settlement of a year (`Cgi_1586_septies.liquidationDeLAnnee`),
  the five-year rule on each headcount threshold (`regleDesCinqAns`),
  arrêté of 25 February 2025 art. 6 and 10.

### Changed

- `logicielDeCaisse` admits the publisher's attestation only until 2026:
  from 2027 CGI 1770 duodecies sanctions only the lack of the certificate
  of CIBS L216-40.

### Fixed

- `versions` of a module whose rules apply before LEGI dates its text
  takes the first later version (arrêté of 25 February 2025).

## 0.53.2 - 2026-12-26

### Fixed

- 0.53.1 was not published either: the new package check broke the CI
  script. Same content as 0.53.0.

## 0.53.1 - 2026-12-25

### Fixed

- 0.53.0 was not published: the package check refused a module of struct
  types only (`Cvae1330_declaration_types`), which has no value at run
  time. The check now accepts a module whose source exports only types.
  Same content as 0.53.0.

## 0.53.0 - 2026-12-25

### Added

- Shared types per form part (`<Prefix>_<part>_types`, re-exported by each
  millésime module), so 33 form parts now have a form-level module that
  chooses the millésime for every scope, enums and structs included
  (1330, 1447-C, 1447-M, 2033-A to E, 2050 to 2058-C, 2059-E, 2065,
  2065 bis, 2502, 2571, 2572, 3310-A, CA3 cadres A and B, CA12 cadres,
  DAS2).
- Union dispatch where millésimes differ in boxes (1329-AC, 1330, 2053
  renvois, 2065, 2572, 3310-A total): a box a millésime lacks is zero or
  absent as input, optional as output.

### Changed

- A 2025 1447-M exemption given to the 2026 form now gives
  `exemptionValid: false` instead of throwing.

## 0.52.0 - 2026-12-25

### Added

- Payroll compositions: the social security ceiling of the day
  (`Securite_sociale_d242_19.plafondDuJour`), the SMIC of the day
  (`Travail_l3242_1.salaireMinimumDuJour`), AGIRC-ARRCO contributions
  (`Agirc_arrco_circulaire_fiche_4.cotisations`), the split of the general
  reduction (`Securite_sociale_d241_7.reductionRepartie`), sick pay top-up
  (`Travail_d1226_5.maintienDeSalaire`), unemployment and AGS contributions
  (`Travail_l5422_9`, new `Travail_l3253_18`), the late payment surcharge
  (`Securite_sociale_r243_16.majorationDuJour`), payroll tax exemptions by
  nature (`Cgi_231.exonerationsParNature`), OETH (`Travail_d5212_20`), CSA
  (`Travail_l6242_1`), the training contribution by headcount
  (`Travail_l6331_3`).
- Self-employed contributions: the CSG base (`Securite_sociale_l136_3`), the
  dividend share, health, basic pension and invalidity contributions
  (`Securite_sociale_d621_2`, `D633_3`, `D632_2`).
- Collective agreement 1486: the grid of the category, the SMIC floor
  (`Travail_d3231_5`), the yearly floor, notice and dismissal indemnity.

## 0.51.0 - 2026-12-25

### Added

- `Ordonnance_2025_1247_49`: scopes that choose between the CGI and the CIBS
  by the date of the operation (VAT rates, place of supply, reverse charge,
  exemptions, chargeability, right to deduct, fuel deduction, franchise and
  its mention, bad debts, cash register software, distance sales), each
  giving the `code` it answers from. New CIBS modules `Cibs_l222_2`,
  `Cibs_l226_5`; `Cgi_302_septies_a.seuilsDuRegime`, `Cgian4_39.jourLimite`,
  `Cgian2_242_sexies.declarationAnnuelle`.
- Corporate tax, tax audit and company law compositions: `Cgi_212_bis`
  after 212, the partner interest rate from the published notices
  (`Cgi_39.tauxLimiteComptesAssocies`), `Lpf_l62`, `Lpf_l186.delaiDeReprise`,
  the right to error (CRPA L123-1), `Cibs_l180_1`, the legal interest rate
  (`Monetaire_et_financier_l313_2`), approval, filing, convening and equity
  publicity by legal form, SA rules reaching an SAS (`Ccom_l227_1`), company
  size (`Ccom_l123_16.tailleDeLEntreprise`), provisional documents and
  participations disclosure.
- Local taxes: vehicle tax exemptions by ground, `Cgi_1415`, `Cgi_990_d`,
  `Cgi_1635_0_quinquies.impositionDeLEntreprise`.
- Accounting: `Pcg_811_6` (which annex), `Pcg_213_3`, `Pcg_1221_67`,
  `Pcg_1131_4`, `Pcg_1131_2`.
- Forms: each part of a form exports `formulaire` (form, millésime, cerfa,
  PDF and notice links, files and pages). Form-level modules (for example
  `F2050_2059_b`) choose the millésime given as input. Box lists as scope
  outputs (`CasesDesRenvois`, `CasesDesTotaux`, `CasesDesComposants`,
  `CasesDesListes`) and the CA12 chain (`Ca12_*_cadre_vi.cadresDeLaDeclaration`).

### Fixed

- `versions` of a module names the version a case stands for when the rule
  applies before its text is in force (`Ccom_d123_200.versions.Ccom2024`).

## 0.50.0 - 2026-12-25

### Added

- Every compiled Catala module is exported, with the names the Catala gives
  it: from its subpath (`import { impotSurLesSocietes } from
  '@kledg/law/Cgi_219'`) or as a namespace of `@kledg/law` (`Cgi_219`).
  Its test scopes and source positions are left out. `scripts/modules.mjs`
  writes these files (`src/modules/`) after each build; a test checks they
  are up to date.
- Each module with a `Texte` enumeration exports `versions`: for each case,
  the text it stands for (LEGIARTI, JORFARTI or KALIARTI id, Légifrance
  link, first and last day), read from the `### Version` headers of its
  Catala file.
- `@kledg/law/valeurs`: the values of the rules and their conversions
  (`date`, `isoDate`, `money`, `cents`, `integer`, `int`, `decimal`,
  `percentOf`, `decimalOf`, `option`, `optional`, `present`, `absent`,
  `UNIT`, `CatalaError`), and `textInForce(module, day)`, the version a
  module applies on a day.

### Deprecated

- The hand-written API (`src/api`, the domain subpaths such as
  `@kledg/law/impot-societes`): it stays exported while Kledg moves to the
  modules, then goes in a later minor release.

### Changed

- The tools that read the official sources (download, `sync`, `check`,
  `implement`), the JO facsimiles and openfisca-france moved to
  [kledghq/law-tools](https://github.com/kledghq/law-tools); this
  repository holds the law and the package. `scripts/tools.sh` runs a tool
  on this checkout, and `scripts/links.mjs` writes `modules/` for the build.
  The headers of the generated files name the tools by their new path.
- The law watch is one workflow per source, `watch-<source>.yml`, sharing
  `_watch.yml`; `watch-legi.yml` replaces `law-watch.yml` (branch
  `watch/legi`, issue "Watch: LEGI").
- `pnpm reference` writes the reference site to `_site/` (was `docs/site/`),
  so `docs/` holds only documentation. `.gitattributes` marks the files
  written by a tool (the text of the law, `src/generated/`, `manifest.json`)
  as generated, so GitHub folds them in pull requests; `.editorconfig` sets
  the whitespace rules. `package.json` has `bugs` and `keywords`.

## 0.49.0 - 2026-12-24

### Added

- CSS art. R133-14: the rédactions of 2026-12-23 and 2027-07-01 (décret
  n° 2026-1214 du 21 décembre 2026). The DSN deadlines are the same;
  `dsnDeadline` and the event deadlines now cite these versions from those
  dates.

### Changed

- The law tree follows LEGI up to `LEGI_20261223-220122.tar.gz`.

### Fixed

- The DILA tree: the folder deletions of the daily archives
  (`liste_suppression_legi_dossier.dat`) now apply to the uncodified texts.
  A text moved from `TNC_non_vigueur` to `TNC_en_vigueur` when it comes into
  force (the décret n° 2026-1082, SMIC) no longer loses its articles in the
  law-watch run. A text with several version files takes the title of the
  last one on every system.
- law-watch pushes `law/watch` anew from main, so a change of the workflows
  on main no longer stops the push.

## 0.48.0 - 2026-12-23

### Added

- One subpath export per domain: `@kledg/law/tva`, `/impot-societes`,
  `/impot-revenu`, `/paie`, `/societes`, `/comptabilite`, `/formulaires`,
  `/fiscalite-locale`, `/taxes`, `/controle-fiscal`, `/calendrier` and
  `/commun` (the result shape and `CatalaError`). Every name is still
  exported from `@kledg/law`, unchanged.

### Changed

- The API (`src/api/`) and the tests (`test/`) are grouped by domain, and
  the documentation of the API no longer refers to a particular app.
- The scripts share a library (`scripts/lib/`), are linted with ruff and
  have unit tests; the macOS-only PDF extraction is in `scripts/macos/`.
- The README is a short introduction; the rest of the documentation is in
  `docs/`.

- The Kledg reports (inventory, support by profile, coverage, matrix, gaps)
  and their scripts moved to Kledg's own repository, in `compliance/`.
- The OpenFisca comparison modules moved from `openfisca/` to
  `test/openfisca/`: they are tests, not a source of the law.
- The form coverage report is `formulaires/COVERAGE.md`.
- The reference site builds from the tree of the law, without `modules/`.
- The CI runs on every pull request; the law watch and the publish workflow
  run only in kledghq/law, not in forks.

## 0.47.0 and earlier

Versions 0.1.0 (2026-12-12) to 0.47.0 (2026-12-21) were released without a
changelog: their changes are in the history between their tags, for example
`git log v0.46.1..v0.47.0`.
