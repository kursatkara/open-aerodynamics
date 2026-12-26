#!/usr/bin/env python3
"""Writes notebooks/<section>.ipynb from the cells in tools/notebooks/<section>.py and runs it from top to bottom, so that a cell
that fails stops here.

    pip install nbformat nbclient ipykernel numpy scipy sympy matplotlib
    python3 tools/make-notebook.py [section ...]      without a name: all of them
"""
import importlib.metadata as im
import pathlib
import sys

import nbformat
from nbclient import NotebookClient

ROOT = pathlib.Path(__file__).resolve().parent.parent


def make(source):
    cells = []

    def md(text):
        cells.append(nbformat.v4.new_markdown_cell(text.strip("\n")))

    def code(text):
        cells.append(nbformat.v4.new_code_cell(text.strip("\n")))

    exec(compile(source.read_text(encoding="utf-8"), str(source), "exec"), {"md": md, "code": code, "ROOT": ROOT})
    nb = nbformat.v4.new_notebook(cells=cells, metadata={
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python"}, "colab": {"provenance": [], "toc_visible": True}})
    for i, c in enumerate(nb.cells):
        c["id"] = f"cell-{i:02d}"
        for p in ("numpy", "scipy", "sympy", "matplotlib", "torch"):
            if f"@{p}@" in c.source:
                c.source = c.source.replace(f"@{p}@", im.version(p).split("+")[0])
    NotebookClient(nb, timeout=300).execute()
    for c in nb.cells:                       # the times of this run would change the file each time
        c.metadata.pop("execution", None)
    out = ROOT / "notebooks" / (source.stem + ".ipynb")
    out.parent.mkdir(exist_ok=True)
    nbformat.write(nb, out)
    print("written and run:", out.relative_to(ROOT), len(nb.cells), "cells")


for source in sorted((ROOT / "tools" / "notebooks").glob("*.py")):
    if len(sys.argv) < 2 or source.stem in sys.argv[1:]:
        make(source)
