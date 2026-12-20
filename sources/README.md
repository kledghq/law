# Sources

Where the law in this repository comes from, and how it is kept current.

- `dila/`: the LEGI and JORF databases of the DILA, from its open data
  (https://echanges.dila.gouv.fr/OPENDATA, Licence Ouverte). `fetch.sh`
  downloads the latest full archive and every daily one since, and builds
  the SQLite database the scripts read (`LEGI_DB`). `tracked.tsv` lists the
  texts outside the codes that the tree holds. The weekly workflow
  `.github/workflows/law-watch.yml` runs it, rewrites the articles with
  `scripts/law.py sync`, checks the articles in Catala with `law.py check`,
  and opens a pull request with what changed.
- `jo/`: PDFs of the Journal officiel for the article versions that are only
  an image in the open data (see its README).
