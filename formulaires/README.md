# Formulaires

Tax forms of the DGFiP, one folder per form and millésime, one file per
part (cadre). Written by `python3 -I law-tools/sync/formulaires.py sync`: do not edit.

## Coverage

[COVERAGE.md](COVERAGE.md) lists, for every form, millésime and part, the boxes
printed on the form and whether the Catala of the part computes or describes them
(`formulaires.py coverage` writes it, `formulaires.py check` fails when it is stale).

- **A box** is a code or a number printed in the rows of the form (the section
  "Formulaire" of the part) that names a place to fill: a whole cell (`FA`, `210`,
  `I-A01`, `0207`, two codes in one cell as `2TS AZ`), or the number that starts a
  line (`08 Taux normal 20 %`, `A1 Ventes`). Not boxes: years, amounts, two capitals
  that are a French word or an acronym (`DE`, `IS`, `PV`...), Roman numerals of the
  totals (`(II)`, `VI`), the box of another form printed beside (2561: `2TS`, of the
  2042). In a row that holds a line code, the 4-digit code of the same line (CA3:
  `08 ... | 0207`) or its 2-digit case (2572: `I-A05 ... | 15`) is not counted
  again. Some forms have their own rule (`BOXES` in `law-tools/sync/formulaires.py`): 2039
  numbers its lines 1 to 20 at the end of the row, the BPF letters and numbers its
  lines, 2059-A has lines 13 to 20 under a grid without codes. Forms that print
  no codes (2067, 2573, 2069-RCI) list their boxes by their printed label: the
  columns of 2067 (`colonne 1` to `colonne 10`) and its cadre C, the columns of each
  cadre of 2573 (`I – montant du remboursement demandé`), the lines of 2069-RCI
  (`flotte de vélos`, `crédit d'impôt recherche`). Other forms whose fields carry
  no code (2065, 2059-B to D, 3519) have no box in this count.
- **In Catala** when the code of the part (its `catala` and `catala-metadata`
  blocks, before `### Tests`) names the box: as an identifier (`ligne_fa`,
  `case_08`, `i_a01`, `base_ab`, a constructor `Ligne316`), or in a comment (`#
  Cases FS, FT et FU.`, `# « Total ... | 232 »`), a range `lignes 08 à 5B` naming
  every box between. A box named by its label is covered when a comment holds the
  label, whatever the case (the longest labels first, so that `I – nature de la
  créance` does not count inside a longer label). A box a comment names as an input
  the declarant gives counts: the part then says what goes in it.

## Forms

- [Formulaire n° 3310-CA3-SD, millésime 2026](dgfip/3310_ca3_sd/2026/README.md)
- [Formulaire n° 2065-SD, millésime 2026](dgfip/2065_sd/2026/README.md)
- [Formulaire n° 2033-SD, millésime 2026](dgfip/2033_sd/2026/README.md)
- [Formulaire n° 2050-LIASSE, millésime 2026](dgfip/2050_liasse/2026/README.md)
- [Formulaire n° 3310-A-SD, millésime 2026](dgfip/3310_a_sd/2026/README.md)
- [Formulaire n° 3517-S-SD, millésime 2026](dgfip/3517_s_sd/2026/README.md)
- [Formulaire n° 3514-SD, millésime 2015](dgfip/3514_sd/2015/README.md)
- [Formulaire n° 3519-SD, millésime 2017](dgfip/3519_sd/2017/README.md)
- [Formulaire n° 2777-SD, millésime 2026](dgfip/2777_sd/2026/README.md)
- [Formulaire n° 2561, millésime 2026](dgfip/2561/2026/README.md)
- [Formulaire n° 2494-SD, millésime 2026](dgfip/2494_sd/2026/README.md)
- [Formulaire n° 2572-SD, millésime 2026](dgfip/2572_sd/2026/README.md)
- [Formulaire n° 10443 (BPF), millésime 2026](dgefp/10443/2026/README.md)
- [Formulaire n° 2571-SD, millésime 2026](dgfip/2571_sd/2026/README.md)
- [Formulaire n° 1330-CVAE-SD, millésime 2026](dgfip/1330_cvae_sd/2026/README.md)
- [Formulaire n° 1329-AC-SD, millésime 2026](dgfip/1329_ac_sd/2026/README.md)
- [Formulaire n° 1329-AC-SD, millésime 2025](dgfip/1329_ac_sd/2025/README.md)
- [Formulaire n° 2039-SD, millésime 2027](dgfip/2039_sd/2027/README.md)
- [Formulaire n° 1329-DEF, millésime 2025](dgfip/1329_def/2025/README.md)
- [Formulaire n° 1447-C-SD, millésime 2026](dgfip/1447_c_sd/2026/README.md)
- [Formulaire n° 1447-M-SD, millésime 2026](dgfip/1447_m_sd/2026/README.md)
- [Formulaire n° 2502-SD, millésime 2026](dgfip/2502_sd/2026/README.md)
- [Formulaire n° DAS2-T-SD, millésime 2026](dgfip/das2_t_sd/2026/README.md)
- [Formulaire n° 2067-SD, millésime 2026](dgfip/2067_sd/2026/README.md)
- [Formulaire n° 2573-SD, millésime 2026](dgfip/2573_sd/2026/README.md)
- [Formulaire n° 2069-RCI-SD, millésime 2026](dgfip/2069_rci_sd/2026/README.md)
- [Formulaire n° 2069-A-SD, millésime 2026](dgfip/2069_a_sd/2026/README.md)
- [Formulaire n° 3310-CA3-SD, millésime 2025](dgfip/3310_ca3_sd/2025/README.md)
- [Formulaire n° 3310-A-SD, millésime 2025](dgfip/3310_a_sd/2025/README.md)
- [Formulaire n° 3517-S-SD, millésime 2025](dgfip/3517_s_sd/2025/README.md)
- [Formulaire n° 2065-SD, millésime 2025](dgfip/2065_sd/2025/README.md)
- [Formulaire n° 2571-SD, millésime 2025](dgfip/2571_sd/2025/README.md)
- [Formulaire n° 2572-SD, millésime 2025](dgfip/2572_sd/2025/README.md)
- [Formulaire n° 2050-LIASSE, millésime 2025](dgfip/2050_liasse/2025/README.md)
- [Formulaire n° 2033-SD, millésime 2025](dgfip/2033_sd/2025/README.md)
- [Formulaire n° 1447-C-SD, millésime 2025](dgfip/1447_c_sd/2025/README.md)
- [Formulaire n° 1447-M-SD, millésime 2025](dgfip/1447_m_sd/2025/README.md)
- [Formulaire n° 1330-CVAE-SD, millésime 2025](dgfip/1330_cvae_sd/2025/README.md)
- [Formulaire n° 2502-SD, millésime 2025](dgfip/2502_sd/2025/README.md)
- [Formulaire n° DAS2-T-SD, millésime 2025](dgfip/das2_t_sd/2025/README.md)
- [Formulaire n° 1329-DEF, millésime 2024](dgfip/1329_def/2024/README.md)
- [Formulaire n° 1329-AC-SD, millésime 2024](dgfip/1329_ac_sd/2024/README.md)
- [Formulaire n° 2502-SD, millésime 2024](dgfip/2502_sd/2024/README.md)
