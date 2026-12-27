# Glossary

The French legal terms and the Catala keywords you meet in the modules and
their names, with an English gloss. Catala code and its comments are in
French, like the law; the TypeScript names drop the accents
(`date_appréciation` is `dateAppreciationIn`).

## Law and sources

| Term | Gloss |
| --- | --- |
| **abrogé** | repealed: the article no longer applies; its module answers `AucunTexte` from that day |
| **alinéa** | paragraph of an article |
| **annexe (CGI annexe II, III, IV)** | the regulatory annexes of the code général des impôts (décrets and arrêtés codified with it); modules `Cgian2_...` to `Cgian4_...` |
| **arrêté** | ministerial order: sets many rates and amounts (legal interest rate, plafond de la sécurité sociale) |
| **article** | the unit of a code; one Catala module each |
| **avis** | notice published in the Journal officiel (the average lending rates that cap deductible interest, CGI 39) |
| **BOFiP** | Bulletin officiel des finances publiques: the tax administration's doctrine; in `bofip/`, text only, never a source of the rules |
| **CGI** | code général des impôts, the general tax code |
| **CIBS** | code des impositions sur les biens et services: where VAT moves on 1 January 2027 |
| **code** | a consolidated body of law (code de commerce, code du travail, code de la sécurité sociale...) |
| **convention collective, IDCC** | collective agreement of a sector, and its number; modules `Idcc<n>_...` |
| **décret** | decree of the government |
| **DILA** | Direction de l'information légale et administrative: publishes Légifrance and the LEGI, JORF and KALI databases |
| **en vigueur** | in force |
| **JORF, JO** | Journal officiel de la République française, where texts are published; `JORFARTI...` identifies an article published there |
| **KALI** | the DILA database of collective agreements; `KALIARTI...` identifies an article there |
| **LEGI** | the DILA database of consolidated codes and texts, the source of `codes/` |
| **LEGIARTI** | the identifier of one version of an article in LEGI (`LEGIARTI000053542939`); its page is `https://www.legifrance.gouv.fr/codes/article_lc/<id>` |
| **Légifrance** | the official site of French law |
| **loi** | act of Parliament |
| **LPF** | livre des procédures fiscales, the tax procedure code |
| **ordonnance** | government ordinance with the force of law (ordonnance n° 2025-1247 recodifies VAT in the CIBS) |
| **partie législative, réglementaire** | the parts of a code: articles L (laws), R and D (decrees), A (arrêtés); the letter stays in the module name (`Ccom_l441_10`, `Ccom_a441_2`) |
| **règlement ANC** | regulation of the Autorité des normes comptables, the accounting standard setter; in `normes/` |
| **rédaction, version** | wording: one version of an article, from one date to another |
| **texte non codifié** | a text outside the codes (décret, arrêté, loi); in `codes/textes_non_codifies/` |

## Tax and accounting

| Term | Gloss |
| --- | --- |
| **acompte** | instalment (of corporate tax: form 2571; of VAT under the régime simplifié) |
| **assiette** | tax or contribution base |
| **bénéfice imposable** | taxable profit |
| **cerfa** | the official number of a government form (`11417*27`); a new edition gets a new number |
| **chiffre d'affaires** | turnover |
| **CA3, CA12** | the VAT returns: monthly or quarterly (3310-CA3-SD), annual under the régime simplifié (3517-S-SD) |
| **case** | box of a form, with its code (`0018`) |
| **cadre** | a section of a form |
| **CVAE** | cotisation sur la valeur ajoutée des entreprises, a local tax on value added (forms 1329-AC, 1329-DEF, 1330-CVAE) |
| **CFE** | cotisation foncière des entreprises, a local business property tax (forms 1447-C, 1447-M) |
| **déclaration** | return, filing |
| **exercice** | financial year of a company; its closing day is the date of appreciation of most corporate tax rules |
| **exigibilité** | the moment VAT becomes due |
| **franchise en base** | the VAT exemption of small businesses below a turnover ceiling (CGI 293 B, then CIBS L233-3) |
| **IS** | impôt sur les sociétés, corporate tax |
| **liasse fiscale** | the set of tax schedules filed with the accounts: 2050 to 2059 (régime réel normal) or 2033 (régime simplifié) |
| **millésime** | the year edition of a tax form; each millésime is a module of its own (`Ca12_2026_cadre_iii`) |
| **notice** | the official instructions of a form, with its own number (`51306#18`); its text is quoted next to the form's lines |
| **PCG** | plan comptable général, the French chart of accounts (règlement ANC n° 2014-03) |
| **plafond** | ceiling |
| **PASS, PMSS** | plafond annuel (mensuel) de la sécurité sociale, the social security ceiling |
| **régime réel normal** | the standard tax regime |
| **régime simplifié (RSI)** | the simplified regime of small and medium businesses: one annual VAT return (CA12) with instalments, the 2033 schedules |
| **relevé d'acompte** | instalment slip |
| **SMIC** | salaire minimum interprofessionnel de croissance, the minimum wage |
| **taux** | rate (`taux normal`, standard; `taux réduit`, reduced; `taux intermédiaire`) |
| **TVA** | taxe sur la valeur ajoutée, VAT |

## The rules in this repository

| Term | Gloss |
| --- | --- |
| **AucunTexte** | the case of `Texte` before the first version held, or after a repeal: no rule that day |
| **date d'appréciation** (`date_appréciation`, `dateAppreciationIn`) | the day the law is read on: it picks the version of the text |
| **Texte** | the enumeration of the versions of an article, one case per version |
| **texte applicable** (`TexteApplicable`) | the scope that picks the version in force on the date of appreciation; `textInForce` calls it |
| **version** (`### Version du ... au ... \| LEGIARTI...`) | a section of a Catala file: the text of one version and its code |
| **MillésimesDisponibles** | the scope listing the millésimes a form part holds |

## Catala

| Keyword | Gloss | In TypeScript |
| --- | --- | --- |
| **champ d'application** | scope: one computation, with inputs and results | a function |
| **entrée** | input of a scope | a field `...In` of the input |
| **résultat** | result of a scope | a field of the result |
| **interne** | internal variable of a scope | not exported |
| **définition ... égal à** | defines a variable | |
| **sous condition ... conséquence** | a definition that applies under a condition | |
| **étiquette, exception** | label a definition, and make another one take precedence over it: how a version overrides the previous one | |
| **assertion** | a condition the inputs must meet | `CatalaError` of kind `AssertionFailed` |
| **impossible** | a case that cannot arise | `CatalaError` of kind `Impossible` |
| **énumération** | enumeration (a sum type); its cases are introduced by `--` | `{ tag, value }` |
| **structure** | record | an interface |
| **contenu** | the data of an enumeration case, or the type of a field | `value` |
| **argent** | money, in cents | `Money` (bigint) |
| **décimal** | exact decimal (a fraction) | `Decimal` |
| **entier** | integer | `Integer` (bigint) |
| **booléen** | boolean | `boolean` |
| **date, durée** | date, duration | `CDate`, `Duration` |
| **optionnel de** | optional value: `Présent contenu x` or `Absent` | `Option<T>` |
| **liste de** | list | `readonly T[]` |
| **selon ... sous forme** | pattern match on an enumeration | `switch (x.tag)` |
| **résultat de S avec { ... }** | calls the scope S | calling the function |
| **> Module** | the module a file declares | the subpath `@kledg/law/<Module>` |
| **> Usage de** | uses another module | an import |
| **#[test]** | a test scope, run by the interpreter and compiled into assertions | not exported |
| **catala-metadata** | the fence of declarations (types and scopes), as opposed to `catala` for definitions | |
