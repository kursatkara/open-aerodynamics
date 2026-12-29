#!/usr/bin/env python3
"""Writes notebooks/<section>.ipynb from the cells in tools/notebooks/<section>.py and runs it from top to bottom, so that a cell
that fails stops here.

    pip install nbformat nbclient ipykernel numpy scipy sympy matplotlib torch h5py
    python3 tools/make-notebook.py [section ...]      without a name: all of them
    python3 tools/make-notebook.py credit             writes only the last cell of all of them anew, after a change of the version

tools/notebooks/answers/<name>.py solves the exercises after the last cell. The numbers in its dictionary V go into the text at @@name@@.
"""
import importlib.metadata as im
import json
import pathlib
import sys
import tempfile

import nbformat
from nbclient import NotebookClient

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / "src" / "site.json").read_text(encoding="utf-8"))


def credit(slug):
    """The last cell of every notebook: how to cite it, and the licenses."""
    title = next((s["title"] for p in SITE["parts"] for s in p.get("sections", []) if s["slug"] == slug), None)
    page = f"{SITE['base']}learn/{slug}.html"
    if title is None:                        # a notebook that belongs to no section: its heading, and its place in the repository
        title = next(l[2:] for l in (ROOT / "tools" / "notebooks" / (slug + ".py")).read_text(encoding="utf-8").splitlines() if l.startswith("# "))
        page = f"{SITE['repo']}/blob/{SITE['branch']}/notebooks/{slug}.ipynb"
    number, day = SITE["version"][:2]
    return f"""---

**To cite:** Kara, Kursat. “{title},” Python notebook. In *{SITE["name"]}*, version {number}, {day[:4]}. {page}

**License:** text and figures [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), code [MIT]({SITE["repo"]}/blob/{SITE["branch"]}/LICENSE), unless a credit says otherwise. You may share and adapt them if you give credit, link to the license and say what you changed."""


def make(source):
    cells = []

    def md(text):
        cells.append(nbformat.v4.new_markdown_cell(text.strip("\n")))

    def code(text):
        cells.append(nbformat.v4.new_code_cell(text.strip("\n")))

    exec(compile(source.read_text(encoding="utf-8"), str(source), "exec"), {"md": md, "code": code, "ROOT": ROOT})
    md(credit(source.stem))
    nb = nbformat.v4.new_notebook(cells=cells, metadata={
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python"}, "colab": {"provenance": [], "toc_visible": True}})
    for i, c in enumerate(nb.cells):
        c["id"] = f"cell-{i:02d}"
        for p in ("numpy", "scipy", "sympy", "matplotlib", "torch", "h5py"):
            if f"@{p}@" in c.source:
                c.source = c.source.replace(f"@{p}@", im.version(p).split("+")[0])
    # tools/notebooks/answers/<name>.py solves the exercises in the same kernel; its dictionary V holds the numbers for @@name@@ in the text
    solve = source.parent / "answers" / source.name
    if solve.exists():
        nb.cells.append(nbformat.v4.new_code_cell(solve.read_text(encoding="utf-8") + "\nimport json as json_\nprint('\\n@V' + json_.dumps(V))"))
    with tempfile.TemporaryDirectory() as place:      # what a notebook saves does not land in the repository
        for name in ("notebooks", "src"):
            (pathlib.Path(place) / name).symlink_to(ROOT / name)
        NotebookClient(nb, timeout=300, resources={"metadata": {"path": place}}).execute()
    if solve.exists():
        said = "".join(o.get("text", "") for o in nb.cells.pop().outputs)
        numbers = json.loads(said.rsplit("@V", 1)[1])
        used = set()
        for c in nb.cells:
            for k, x in numbers.items():
                if f"@@{k}@@" in c.source:
                    used.add(k)
                    c.source = c.source.replace(f"@@{k}@@", str(x))
            if "@@" in c.source:
                raise SystemExit(f"{source.stem}: a number is missing in: " + c.source[c.source.index("@@"):][:40])
        if set(numbers) - used:
            raise SystemExit(f"{source.stem}: not used: {set(numbers) - used}")
    for c in nb.cells:                       # the times of this run would change the file each time
        c.metadata.pop("execution", None)
    out = ROOT / "notebooks" / (source.stem + ".ipynb")
    out.parent.mkdir(exist_ok=True)
    nbformat.write(nb, out)
    print("written and run:", out.relative_to(ROOT), len(nb.cells), "cells")


def recredit(slug):
    """Only the last cell; nothing is run, so the results in the notebook stay as they are."""
    out = ROOT / "notebooks" / (slug + ".ipynb")
    nb = nbformat.read(out, as_version=4)
    if "**To cite:**" not in nb.cells[-1].source:
        raise SystemExit(f"{out.name}: the last cell is not the credit")
    nb.cells[-1].source = credit(slug)
    nbformat.write(nb, out)


for source in sorted((ROOT / "tools" / "notebooks").glob("*.py")):
    if sys.argv[1:] == ["credit"]:
        recredit(source.stem)
    elif len(sys.argv) < 2 or source.stem in sys.argv[1:]:
        make(source)
