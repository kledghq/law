"""Where things are: the root of the repository and the source databases."""

import os

# scripts/lib/paths.py -> the repository.
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# The LEGI database of the DILA (~/legal-data/legi/bin builds it), or LEGI_DB.
DEFAULT_LEGI = os.path.expanduser("~/legal-data/legi/legi.sqlite")
LEGI_DB = os.environ.get("LEGI_DB", DEFAULT_LEGI)


def rel(p):
    """A path as the messages give it: from the root of the repository."""
    return os.path.relpath(p, ROOT)
