# OpenFisca

Parameters of [openfisca-france](https://github.com/openfisca/openfisca-france)
(AGPL-3.0), commit f86d4d0a9f676409f0fd30b4f8a05e56a23e7333, as Catala modules: one module per folder,
one scope per parameter. Written by `python3 -I law-tools/sync/openfisca.py sync`
(except openfisca_comparaisons.catala_fr, written by hand): do not edit.

Values in force from 2002-03-31. These are OpenFisca's data, not the text of the
law, and only for comparison: an article in Catala is written from its official
text, and no article module and no API function may use them (law.py check
fails). `openfisca_comparaisons.catala_fr` checks articles against them.

| Module | OpenFisca folder | Parameters | Left out |
|---|---|---|---|
| [Openfisca_taxation_societes](openfisca_taxation_societes.catala_fr) | `taxation_societes` | 12 | 1 |
| [Openfisca_ps_autres_taxes_participations_assises_salaires](openfisca_ps_autres_taxes_participations_assises_salaires.catala_fr) | `prelevements_sociaux/autres_taxes_participations_assises_salaires` | 60 | 4 |
| [Openfisca_ps_contributions_assises_specifiquement_accessoires_salaire](openfisca_ps_contributions_assises_specifiquement_accessoires_salaire.catala_fr) | `prelevements_sociaux/contributions_assises_specifiquement_accessoires_salaire` | 17 | 0 |
| [Openfisca_ps_contributions_sociales](openfisca_ps_contributions_sociales.catala_fr) | `prelevements_sociaux/contributions_sociales` | 37 | 0 |
| [Openfisca_ps_cotisations_regime_assurance_chomage](openfisca_ps_cotisations_regime_assurance_chomage.catala_fr) | `prelevements_sociaux/cotisations_regime_assurance_chomage` | 3 | 2 |
| [Openfisca_ps_cotisations_secteur_public](openfisca_ps_cotisations_secteur_public.catala_fr) | `prelevements_sociaux/cotisations_secteur_public` | 32 | 6 |
| [Openfisca_ps_cotisations_securite_sociale_regime_general](openfisca_ps_cotisations_securite_sociale_regime_general.catala_fr) | `prelevements_sociaux/cotisations_securite_sociale_regime_general` | 74 | 24 |
| [Openfisca_ps_cotisations_taxes_independants_artisans_commercants](openfisca_ps_cotisations_taxes_independants_artisans_commercants.catala_fr) | `prelevements_sociaux/cotisations_taxes_independants_artisans_commercants` | 36 | 11 |
| [Openfisca_ps_professions_liberales](openfisca_ps_professions_liberales.catala_fr) | `prelevements_sociaux/professions_liberales` | 33 | 5 |
| [Openfisca_ps_pss](openfisca_ps_pss.catala_fr) | `prelevements_sociaux/pss` | 3 | 0 |
| [Openfisca_ps_reductions_cotisations_sociales](openfisca_ps_reductions_cotisations_sociales.catala_fr) | `prelevements_sociaux/reductions_cotisations_sociales` | 45 | 27 |
| [Openfisca_ps_regimes_complementaires_retraite_secteur_prive](openfisca_ps_regimes_complementaires_retraite_secteur_prive.catala_fr) | `prelevements_sociaux/regimes_complementaires_retraite_secteur_prive` | 47 | 0 |
