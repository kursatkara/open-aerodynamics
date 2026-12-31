# Parts by others

## Pen: ml-to-genai by Sabit Ekin

`src/shared/ink-shapes.js` is taken unchanged from [ml-to-genai](https://github.com/sabit-ekin/ml-to-genai) (`js/ink-shapes.js`).
In `src/shared/ink.js`, the outline of a stroke (`ribbon`, `samples`) and the rules that tell the Pencil, a finger and the palm apart
follow `js/ink.js` of the same project, and so do the two taps for the eraser and the pencil (its coats, the paper grain, shading with a flat pencil). The idea of notes and slides that can both be written on comes from there too,
and so does the toolbox that is dragged to an edge of the window (`src/shared/reader.js`). The panel for questions and errors (`src/shared/ask.js`)
follows its `js/feedback.js`: the place of a reader, the selected text, the way back after signing in, and the theme.

MIT License. Copyright (c) Sabit Ekin

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the "Software"),
to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.

## Libraries and fonts

- [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (`src/vendor/pdf-lib.min.js`), MIT License: see `src/vendor/pdf-lib-LICENSE.txt`.
- [MathJax](https://www.mathjax.org) 3.2.2 sets the equations when the site is built, Apache License 2.0. Its glyph outlines are in the pages.
  The file `docs/assets/mathjax.js` is its unchanged `tex-svg-full.js`, loaded when a reader opens the list of equations.
- [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [Source Sans 3](https://github.com/adobe-fonts/source-sans) by Adobe
  (`docs/assets/*.woff2`), SIL Open Font License 1.1.

## Comments

[giscus](https://github.com/giscus/giscus) (MIT License) shows the GitHub Discussions of this repository. It is not part of the site: its script is loaded from
giscus.app when a reader opens the panel for questions and errors, and not before.

## Data

NACA 0012 measurements: C. L. Ladson, NASA TM 4074 (1988), and N. Gregory and C. L. O'Reilly, ARC R&M 3726 (1970), from the data
files of NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html).

## Logo of Oklahoma State University
`src/shared/osu-logo.png`, in the top bar of every page, is a registered mark of Oklahoma State University. It is the official file (`osu-primary-logo.png`), made
smaller and without its empty margin, and is used with permission. Neither the MIT License nor the CC BY 4.0 license of the site covers it: a copy or a changed version of this site has to leave it out,
unless the university permits its use. Rules: [brand.okstate.edu](https://brand.okstate.edu/branding-guidelines/logos-and-marks/logo-usage-specifications).

## Photos
The files in `src/photos/` are from the NASA Image and Video Library (images.nasa.gov). NASA material is generally not protected by copyright in the
United States. It is used here with credit, and its use does not mean that NASA endorses this site. The CC BY 4.0 license of the site does not cover it.

- `conservation-laws.jpg`: STS100-710-182, cropped.
- `airfoil-shapes-and-forces.jpg`: GRC-2015-C-03761.
- `lifting-line-theory.jpg`: EC01-0328-3, NASA/Carla Thomas, cropped.
- `airplane-performance.jpg`: EC87-0029-02.
