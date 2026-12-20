# Sources

Where the law in this repository comes from, and how it is kept current.

- `dila/`: the LEGI and JORF databases of the DILA, from its open data
  (https://echanges.dila.gouv.fr/OPENDATA, Licence Ouverte). `fetch.sh`
  builds the SQLite database the scripts read (`LEGI_DB`) from the latest
  full archive and every daily one since, then keeps it current with the
  daily archives not applied yet. `tracked.tsv` lists the texts outside the
  codes that the tree holds. The workflow
  `.github/workflows/law-watch.yml` runs it, rewrites the articles with
  `scripts/law.py sync`, checks the articles in Catala with `law.py check`,
  and opens a pull request with what changed, every Monday and Thursday.
- `jo/`: PDFs of the Journal officiel for the article versions that are only
  an image in the open data (see its README).
