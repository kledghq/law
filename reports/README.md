# Reports

What Kledg covers of the law in this repository. Three files are edited by
hand, the others are written by the scripts and must not be edited.

| File | Kind | Written by |
|---|---|---|
| [SUPPORT.md](SUPPORT.md), `support.json` | support by company profile and domain | `python3 -I scripts/support.py build`, from `inventory.json` and `../support/` |
| [INVENTORY.md](INVENTORY.md) | every rule Kledg applies, and whether it calls `@kledg/law` | `python3 -I scripts/kledg.py inventory`, from `inventory.json` |
| `inventory.json` | the inventory itself | by hand |
| [COVERAGE.md](COVERAGE.md) | every rule module of Kledg's `lib/` and its status | `python3 -I scripts/kledg.py rules`, from a checkout of Kledg and `kledg-rules.json` |
| `kledg-rules.json` | statuses set by hand (not suited, no rule) | by hand |
| [MATRIX.md](MATRIX.md) | every article Kledg's code cites | `python3 -I scripts/kledg.py matrix`, from a checkout of Kledg and `kledg-matrix.json` |
| `kledg-matrix.json` | status of each article | by hand |
| [FORMULAIRES.md](FORMULAIRES.md) | boxes of each tax form held in Catala | `python3 -I scripts/formulaires.py coverage` |
| [GAPS.md](GAPS.md) | differences found between Kledg's code and the texts | by hand |

The scripts that read Kledg take its checkout from `KLEDG_REPO` (default:
`../kledg` next to this repository).
