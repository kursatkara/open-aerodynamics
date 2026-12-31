# Open Aerodynamics: how the site is made

For people and AI agents who edit this repository.

## Layout
- `src/` is the source, `docs/` is built. Never edit `docs/` by hand. Commit both together. GitHub Pages serves `docs/` on `master`.
- `src/site.json`: name, menu, the 17 parts of the topic map with their sections, playgrounds, tools. A part without sections appears
  only as a planned topic.
- `paths` in `site.json`: courses as an order of sections (`docs/paths/<slug>.html`, from `src/templates/path.html`). Published sections that a
  path does not name are not added to it by themselves.
- `src/sections/<slug>/`: `section.html` (notes and slides in one file), `equations.json`, `figures.js`, `numbers.js`, `practice.json`.
- `src/playgrounds/<slug>/figure.js`: the format is explained at the top of `src/shared/figures.js`.
  A field of colors needs a key (`colorKey`), a set of arrows a key arrow (`arrowKey`), and a curve that leaves its axes is cut with a mark
  (`within`), never drawn flat along the limit. `fig.js` has the same for sections. `check-playgrounds.js` tests this.
  A parameter that counts something (points, modes, blades) is written `whole(num(...))`, so that a typed fraction is rounded.
- `src/looks.json`: the designs a reader can choose, each with light and dark colors. `build.js` turns them into CSS. `look.js` is the panel "Appearance" in the top bar of every page
  (`Look.now` is the choice); `src/templates/look-notes.html` is the part of it that only the sections have.
- `src/shared/`: `ink.js` (pen, other tools and storage), `insert.js` (dialogs for figures, equations and pictures), `aero.js` (the computed aerodynamics figures of the toolbox), `eq.js` (its list of equations, and LaTeX to outlines), `export.js` (PDFs with marks), `answer.js` (reads a typed answer), `draw.js` (axes in which a reader draws a guess), `reader.js` (the page around them), `fig.js` (figures),
  `style.css`, `nav.js` (list of topics, search, on every page), the home page (`home.js`, `home.css`, `flowmap.js`, `thumbs.js`), and the flow models: `entry.js` (entry paths, Newtonian forces and pitching motion of capsules), `capwake.js` (late moments, pushes and averages for a swinging capsule), `airfoil.js` (thin airfoil theory, panel method, Joukowski airfoil), `potential.js` (cylinder, vortices),
  `unsteady.js` (oscillating airfoils, gusts, a vortex method in time, dynamic stall), `sound.js` (point sources, rotating forces),
  `control.js` (boundary layer with suction, jet flap, wake oscillator),
  `boundary.js` (boundary layers), `plate.js` (laminar flat plates with constant density and at high speed, a marching solver for grid studies) and `plates.js` (parts of their two playgrounds), `stability.js` (waves in laminar layers), `viscous.js` (panel method coupled with integral boundary layers), `polars.js` (its results, written by
  `tools/make-polars.js` in about three minutes), `layers.js` (parts of two playgrounds),
  `ladson.js` (the wind-tunnel test of the NACA 0012, the only copy: `LADSON.all` has the 18 points of NASA’s file, `LADSON` one for each angle, for the data-driven sections),
  `atmosphere.js` (the standard atmosphere of 1976 up to 84.852 km, also for warmer and colder days, `ATM.day`),
  `flight.js` (drag of an airplane from its parts, glide, climb, ceiling, range, an airliner in cruise),
  `rotor.js` (momentum theory, blade elements and vortex ring wakes of rotors), `drone.js` (gusts, hover, routes, Weibull statistics),
  `ship.js` (flow over a step and over a ship deck, written by the codes in `tools/ship/`, see the README there),
  `turb.js` (model spectrum, records, spectra from data), `hit.js` and `channel.js` (results of our simulations of turbulence, written by the
  codes in `tools/les/`, see the README there),
  `hyper.js` (atmosphere to 84 km, equilibrium air, heating of plates, cones and noses), `mack.js` (laminar layers at high Mach number and
  their stability), `growth.js` (table of its growth rates, written by `tools/make-growth.js` in about three minutes), `waves.js` (N factors from
  this table), `modes.js` (modes S and F along a plate, written by `tools/make-modes.js`), `nose.js` (blunt cone: shock, entropy layer, edge, N factors), `porous.js` (growth over porous walls, written by
  `tools/make-porous.js`), `quiet.js` (cooled and porous strips),
  `walls.js` (wall models, a pipe on a square grid), `schemes.js` (difference schemes for waves, cost of a run), `trust.js` (error bars of a
  record, grid studies with noise).
- Flow models of the part on wind, also in `src/shared/`: `wind.js` (wind profiles, gusts, statistics), `windles.js` (results of our LES of the
  open wind),
  `bluff.js` (loads, sway and comfort at buildings), `urban.js` (streets, building density, heat, nesting), `inles.js`, `streets.js`, `blockles.js` and
  `town.js` (results of our LES of turbulent inflow, street canyons, a cube, a tower and a small town, see `tools/les/README.md`),
  `simerr.js` (standard errors of these results from repeated runs, and points of a published direct simulation, written by `tools/les/errors.py`). The pages show the first runs.
- `scripts` in an entry of `site.json` names the models that a section or playground needs beyond `airfoil.js` (and `core.js`). A new model
  also needs its global name in `LIBS` in `build.js`. `cover` is the section whose picture stands for a path in link previews.
- Models of parts 16 and 17: `mlp.js` (small neural networks), `pinn.js` (networks trained on an equation), `surrogates.js` (runs of the viscous
  solver and networks trained on them, written by `tools/make-surrogates.js` in about five minutes), `operator.js` (Burgers’ equation and a neural operator;
  `operator-data.js` holds its weights, written by `tools/make-operator.py`), `closure.js` (channel flow with learned eddy viscosities), `adjoint.js` (derivatives of the panel method and of a marching solver),
  `assim.js` (Kalman filters, a drone wing with ice), `agent.js` (setups of a plate with typical mistakes, and the checks that find them),
  `qubits.js` (small quantum computers, linearized flow equations, a lattice Boltzmann method as a circuit).
- `tools/`: `build.js`, `print.js` (PDFs), `icons.js` (icons and link previews), `make-notebook.py`, `serve.js` and the checks.
  `tools/numbers/<slug>.js` holds the independent calculations of a section, `tools/notebooks/<slug>.py` the cells of its notebook.

## Home page and finding the way
- `themes` in `site.json`: the four themes of the topic map, in order. A part belongs to the theme that its `group` names. The colors are
  `--t1` to `--t4` in `style.css` (light and dark), used through the classes `t1` to `t4`; `check-tools.js` tests their contrast.
- The figure at the top is a table of contents: each theme a streamline, each part a stop. `flowmap.js` computes the flow (ideal flow around a
  Joukowski airfoil). A part needs `short` (its name there; `|` breaks the line) and `picture` (a playground whose picture stands for it).
- Every playground needs `src/playgrounds/<slug>/thumb.svg` (400 x 210) and a line in `PLAN` of `thumbs.js` that says how it moves. It is
  listed under the part of its `section`, or under `part` if it has that. All movement stops with one button and with reduced motion.
- `src/shared/osu-logo.png` is the official logo of Oklahoma State University, at the right end of the bar. It is not covered by the licenses of the site
  (`THIRD-PARTY.md`). Never redraw, recolor or distort it, and leave the space around it free. It stands on white (`.univ`), so that it is the same in every design. On phones the
  sections "Start here" have no room for it. It opens the box on who made the site (`who` in `site.json`, `WHO` in `build.js`, `#who`). The page about the site shows the same (`#author`).
- Every page has the bar, the line that says where it is (`trail` in `build.js`) and links to the pages before and after. They are outside
  the pages of the notes, so marks and PDFs do not depend on them. The words of the search are collected in `build.js`.
- `courses` in `site.json`: the note on the courses, at the bottom of the home page and on the About page. Its wording is Kursat Kara’s.
- `check-home.js` tests all of this. `node tools/icons.js site` makes only the icons and the link preview of the home page.

## Finding, continuing, trusting
- `src/terms.json`: everyday words and abbreviations for the search, each with one sentence and the page that explains it. The page is `<slug>#<page>`, `start/<slug>#<page>` or `models`. A new section adds its terms.
  `docs/assets/search-text.js` holds the text of all pages and is loaded after the titles.
- `find.js` ranks the pages for a question. When no page has all the words, the pages with the rarest of them come next, and the reader is told so; an unknown
  word is replaced by the nearest known one. "A plane" is read as "an airplane", "plane flow" is not. `tools/check-search.js` tests it with the questions in `tools/search-questions.json`: add a question there when a
  reader does not find something. Symbols (γ, ρ) are names in `terms.json`; other spellings are in `ALSO` in `find.js`.
- The line "In the … path" on a section (`inPath` in `build.js`) comes from `paths`. Single letters that act on a page have to respect `keys` in `oa-look`, the
  switch in Appearance.
- A page is kept on the device when it is opened, the whole site only on request (`about.html#offline`, `src/offline/sw.js`). `CORE` in `sw.js` is what every
  device gets at the first visit: keep it small. `check-pages.js` tests both.
- `#p3` is the address of problem 3 of a section. "Cite this section" and the data for search engines are written by `citation` in `build.js`, the
  list of addresses by `sitemapXml`.
- Every wrong choice of a question in a playground has its own reply (`wrong` in `steps`), one or two short sentences: the case in which it would be right, or the idea that leads to it.
  The explanation of the right answer (`then`) follows, so the reply does not give the result again. `check-playgrounds.js` looks for one at each wrong choice, and calculates the numbers that stand in some of them.
- The choices of a question in a playground are shown in the order of `Play.order`, so that the right one is not mostly the second. In `concepts.json` the
  order is as written: mix it there.
- `src/prerequisites.json`: for each section, phrases of its line "Before you start" and the pages they lead to. An address `start/<slug>` is a section "Start here" or a bridge. The build puts the links in after
  the blocks have their names, so marks stay where they are, and `print.js` leaves them out of the PDFs. The build stops when a phrase is missing.
- The order of a path: a section may not come before one that it builds on (the build tests the sections of the path against the links above).
- `status` of a section in `site.json`: nothing (checked by calculation), `preview` (research preview) or `reviewed`. Only Kursat Kara decides that a section is reviewed. The build stops when a section
  says that a paper was read only as an abstract or an automatic summary and is not a preview.
- Questions and errors: `ask.js` is the panel behind every link `a[data-ask]`, with the GitHub Discussions of the repository shown by giscus (`comments` in `site.json` holds
  the ids; an empty `categoryId` turns the panel off). A thread is found by the address of its page, so a renamed page loses its thread. Nothing is loaded from
  giscus.app before a reader opens the panel. `talk` in `check-finding.js` tests it with a stand-in.
- Every page holds a hash of itself (`<meta name="build">`), and `docs/pages.json` has them all. A page that stays open compares the two (`theme.js`: after 4 s, every 15 minutes, and when the
  reader comes back to it) and offers to reload. It never reloads by itself. `fresh` in `check-finding.js` tests it.
- `version` in `site.json` and `CITATION.cff` name the same release. Change both. Then run `python3 tools/make-notebook.py credit`, which writes the version into the notebooks, and `npm run build`.
- `progress.js` keeps solved problems and finished sections under `oa-progress`, the page read last under `oa-last` (the line “Continue” on the home page) and the path opened last under `oa-path`.
  The links before and after a section follow that path (`ways` in `build.js`, `data-ways` on the page). Without it they follow the first path that has the section, or else the topic. The study time is an estimate (`hours` in `build.js`).
- On a phone the figure of a playground fits the screen, and `enlarge` in `playground.js` draws its labels larger where there is room.
- On a phone a figure in the notes fits the screen as well. `Phone` in `reader.js` draws its labels up to 12 px high where there is room, one size along an axis and in a table, and adds the button "Larger figure".
- `Phone.wide` does it for equations and tables: the number of a long equation goes below it, its letters get smaller (down to 0.7), and what is still too wide
  fades at the end and says that it moves sideways. `check-pages.js` tests that nothing is cut off without this sign.
- `src/templates/what-now.html` is the page after "Start here". The results of its experiments stand behind "Check my guess". `{{f:playground|name=value|result}}` is a result that `build.js` computes with the playground: never type one.
- `review` of a path in `site.json`: a page after its last section, `docs/paths/<slug>.html`, from `src/reviews/<slug>/`. `build.js` makes it like a section
  "Start here" (`S.review`), so pen, progress, backup and PDF work, and what readers do is kept under its slug. `practice.json` is that of a section, with
  `uses` in each problem: the pages it needs, which the build names only in the solution. The problems stand in no order of topics, and no title or text may
  name the section; the first hint is about the choice of the method, the second about the equations. A new problem goes to the end, on a new page.
  `sheet.json` is the equation sheet, three pages of two columns: `["section:equation", "condition"]`. The TeX comes from `equations.json` of the section and is
  never typed again. `tools/numbers/<slug>.js` checks the numbers as in a section, `review` in `check-finding.js` the rules above.
- `src/start/`: the five sections "Start here" (`start` in `site.json`), for readers without any aerodynamics. They are built like the other sections
  (`S.begin` in `build.js`) on the same paper, with pen, side notes and a PDF, but have no slides, problems, notebook or playground. Their pages have ids that
  must stay, and marks are kept under `start-<slug>`. `equations.json` holds their numbered equations. `start.js` draws their figures and computes their
  numbers, `tools/numbers/start.js` checks them, `questions.json` holds the questions of the last page.
- `bridges` in `site.json`: three sections on thermodynamics, statistics and linear algebra. They are made like "Start here" (`begins` in `build.js`
  holds both, `S.bridge` tells them apart) and live in `src/start/` too, but `bridges.js` and `tools/numbers/bridges.js` hold their figures and numbers. They are listed on the
  home page under Paths and on the pages "Start here", and are not counted among the five. "Used by" is made from `prerequisites.json`.
- `src/shared/tables.js` computes the page "Gas Tables" (`docs/tables.html`, `gasTables` in `build.js`); `node tools/print.js tables` makes `docs/gas-tables.pdf`, one page for each sheet.
  `tools/numbers/gas-tables.js` calculates every cell again and tests the sentence on interpolation (`node tools/check-numbers.js models`).
- "Save practice pages to hand in" (`handIn` in `reader.js`, `some` in `export.js`) saves the pages with problems alone, with a name and the day. The name is never stored. `handIn` in `check-keep.js` tests it.
- The PDFs are not tagged for screen readers. The web page is the accessible version, and the page "For Instructors" says so.
- `src/teach.json` and `src/templates/teach.html`: the page "For Instructors" (`docs/teach.html`). The weeks of a plan are the sections of a path in its order, and the problems are sorted by their level. The build stops when
  a section is missing, or when a section that the page names for leaving out is needed by another one. After a change to a path, change the weeks too.
- `src/models/`: the page "Which Model May I Use?" (`docs/models.html`). In `rows.json` a number is `{{v:slug/name}}` from `numbers.js` of that section, or it stands in a sentence
  that the row quotes under `from`. The build stops when a quoted sentence is no longer on its page, or when a number has no source: then change the row as well.
  `units.js` holds the table of units, `tools/numbers/models.js` tests it. `node tools/build.js models` makes only this page and the pages without a section.
- `concepts.json` in a section (all sections of the MAE 3293 and the data-driven path; the data-driven ones have only `questions`): `questions` for the page `n-questions`, asked before the explanation, with a reply to every
  choice and one that is right, `photo` (a picture of a real flow for the page `n-photo`; the file is `src/photos/<slug>.jpg`, the credit names the
  source, and `THIRD-PARTY.md` lists it), and `try`, one answer to each prompt of "Try this" (a list of lists when a section has two such pages; the build compares the numbers). `{{questions}}` puts them on the page.
  `judge` holds two or three questions of judgment for the page `n-judge` ("Judge the result", before the practice problems, `{{judge}}`): a result, a plot
  or a claim, and the reader decides whether to trust it, which model to use or what to check next. They are not a second set of definitions or sums.
- `after` of a problem in `practice.json`: one question, with a reply to every choice, that is offered when the answer is right: may the result be trusted? (problem 6 of the review).
  A tolerance has to accept the usual rounding, so in a design problem it often accepts a value on the wrong side of the limit. Such a problem asks here for the decision,
  with sizes on both sides of the limit and the result of each as `{{v:name}}`. `check-answers.js` lists these problems and values that a problem must reject.
- `graduate: true` of a problem: a path counts it apart from the core problems (`count` in `progress.js`).
- `level` of a problem in `practice.json`: `warm-up`, `standard`, `challenge` or `design`. A problem keeps its number after it is published, because the
  readers' answers are stored under it. Add new problems at the end. Every problem has a level. A solution opens after one attempt, or with "Show the solution anyway".
- `answer.js` accepts a whole number in the usual ways of writing (1.2e-3, 1.2 × 10⁻³, 3/4, decimal comma) with the unit of its field or none, and
  names a wrong sign, power of ten or angle unit. `usual` in it is the first step of reading and of printing an answer (`print`, for the PDF), so that both see the same signs. A sign that the PDF cannot show is said before it is saved. `check-answers.js` tests it with every answer of the site.
  In a PDF an answer stays in its box (`make` in `export.js`): without the unit that the page prints beside it (`bare`), in smaller letters if needed, and in full below the box if it is still too long. No digit is left out. `long` in `check-keep.js` tests it.
- `slips` of an answer in `practice.json`: `[[value, "words"]]`, the values that a typical wrong method gives, with the reply. `check-answers.js` calculates each of them again. The reply names every
  field in words ("First answer: correct."). A value that is close is told to be rounded too far (`close` in `answer.js`).
- `tools/speak.js` turns the TeX of a label into words for screen readers. The build stops at a command that it does not know: add it there.
- `check-playgrounds.js` holds the tests for what a playground or a drawing says at a limit (nozzle regimes, level flight, short records, the ground,
  drawings in proportion). Values at a limit are computed, never typed as a rounded number. A largest value in one record is not a safety limit: say so.
- Under every playground stands its text: the model line of `terms()`, what it leaves out and what it was compared with (`src/playgrounds/text.json`,
  both needed, `[[words|section#page]]` makes a link), and the results with the first values, which `build.js` computes with `figure.js` itself. Never type a
  result there. Only say "compared with a measurement" where the playground (`measured`) or a section of the site shows the comparison.
- `limits: [{ when(v, f), say }]` in `Play.add` warns when the present values pass a limit of the theory. A fixed sentence in the result is not a warning.
  The warnings also go into the first lines of every saved CSV file.
- `challenge` in `play` (format at the top of `figures.js`) is a task with goals. Ten playgrounds have one; the button "Challenge" appears by itself. The goals are
  read from the numbers of the model in `f.out`. A good one needs an idea and not only a slider at its end, has more than one way to it, and its explanation says why it works. Its solution
  also gets a case in `tools/numbers/playgrounds.js`. The page `<slug>.html#challenge` opens with it.
- `src/cases.json`: the links in the margin of the notes to a playground with the values of the text beside it, or to a challenge. `page` is the page, `after` a phrase of the source that stands in
  exactly one block with a margin (`<div class="r">`), `to` the address (`slug#name=value&name=value` as written, or `slug#challenge`), `say` the words of the link, `same` the results that the page
  and the playground share, `{ "name of the result": "number as it stands on the page" }`, or `["number", tolerance]` when 3% is not enough. The build puts them in after the blocks have their names, so marks stay where they are, and
  `style.css` leaves them out in print, so the PDFs do not change. It stops at a phrase or a value that is not there. `check-playgrounds.js` computes every case and compares the numbers. Link a case only where it shows the example
  or the sentence beside it, at most about two on a page. A new challenge needs a link.
- What a drag gives may depend only on where the point ends. An axis or a duct that is drawn with one length for every value multiplies the value with each move: give the value a
  scale of its own (Fanno flow) or an axis from `f.reach`. `check-playgrounds.js` drags every point in one move and in eight, and looks at the figure at six widths of the page.
- Every playground saves its settings and results as a CSV file by itself (`results` in `figures.js`), in plain letters. `f.save(name, label, cols, rows, about)` in `figure.js` adds a curve or a table
  (format at the top of `figures.js`); a new playground that plots a curve saves it. The first lines, with `#`, name the playground, the settings, the model and the address, and every column has its unit in its name.
  **Do not rename a file or a column after it is published**: readers’ scripts use the names. Never save what a playground asks the reader to guess. `check-playgrounds.js` reads all files; its list `FILES` calculates results of
  the page again from the saved numbers (an integral, a conservation law, a sum). A new table gets a line there where such a relation exists.
- `draw` in `play` (format at the top of `figures.js`) is a curve that the reader draws before the computed one is shown. The button "Draw a guess" appears by itself, `<slug>.html#draw` opens the task, and
  `draw.js` makes the axes and takes the drawing (mouse, finger, pen, arrow keys). The curve comes from the functions of the playground, so it is the one of the figure. `look` names two or three features that the
  computed curve has; `ok` tests the drawing for them, generously: a feature is a peak at about the right place, not a value. Choose a curve with a surprise in it, such as a jump or a peak that most do not expect, and say in `then`
  why it is there. `sketch` in `check-playgrounds.js` tests that each feature is true for the computed curve and that a level line has at most one, and draws with the mouse, the keys and a finger.
- `measured` in `play` (format at the top of `figures.js`) lays published measurements over the computed curves. The button "Measured points" appears by itself, and `<slug>.html#measured` (`#measured-2` for the second
  test) opens it. The numbers stand in `src/shared/measured.js` with report, link, conditions and how they were read: a table, a graph digitized by others, or a graph that we read. Copy numbers only from a source that was opened,
  and never round or shift them. The points are shown only with the values of the test (`like`); leave out of `like` what the reader should vary, such as transition or the number of panels. `then` says where the model fails and why,
  with computed numbers. A result that others calculated from a flight or a test is not called a measurement without saying so (Fire II). `src/playgrounds/text.json` names the comparison with `[[words|#measured]]`; the build
  asks for it. In `check-playgrounds.js`, `ROWS` replaces the measured values by those of the saved curve and tests that every point then lies on the curve, `SAYS` calculates numbers of the explanations again: a new test needs a line in `ROWS`.
- `parts` in `play` (format at the top of `figures.js`) lets readers add, move, change and delete parts in the figure itself: buttons above it, a bar beside the chosen part, a list among the controls.
  The Potential Flow Builder has it. The parameters behind it stay in the address. `path(v, set)` in `play` says how a tutorial step gets from one state to the next.
- During a tutorial step or a run no value may jump back and forth between frames, or the figure flickers, and the figure may not move on the page from step to step (`room` in
  `playground.js` keeps space for the longest text). `calm` in `check-playgrounds.js` tests both with a clock of its own.
- What can be dragged also needs a control or a number field (`f.fields`). The address of a playground holds the values that differ from the first ones
  (`#AR=12&taper=0.1`), under the names of the parameters. **Do not rename a parameter or a choice after it is published**, or links to cases lose it.
- A typed number is used on Enter or when the field is left, and a message says when it was out of range.
- `tools/numbers/questions.js` calculates the numbers typed in the questions before reading. A question asks for a trend that can be guessed before reading, not for a sum, and does not repeat one of `judge`.
- `tools/numbers/playgrounds.js` calculates results of playgrounds with formulas of their own a second time, without the code of the site, and compares them with the
  table that the reader sees. A new playground with its own formulas gets two or three cases there.
- Tables written by `tools/make-*.js` (`polars.js`, `growth.js`, `modes.js`, `porous.js`, `surrogates.js`) end with a seal (`tools/seal.js`), so a cell changed by hand is
  found. `node tools/check-numbers.js tables [seed]` tests the seals and calculates some points again (about 10 s). After a change to a solver, run the script again.
- `tools/check-notebooks.js` reads the results in the published notebooks: no error, no warning, no nan or inf (say in words why there is no value). A solver in a notebook reports whether
  it converged, and a result that did not is never plotted or used.
- `tools/check-finding.js` tests all of this.

## Workflow
1. Edit `src/`, then `npm run build` and `npm run check`. While you work, `node tools/build.js <slug>` writes the page of one section in seconds. Both must pass. `npm run icons` after a change to the icon or to the first slide.
   `node tools/check-use.js [slug ...]`, the last part of the check, uses the pages as a reader does: it answers all problems, moves all
   controls to their ends and runs all tutorials (about six minutes for the whole site).
2. For a notebook, edit `tools/notebooks/<slug>.py` and run `python3 tools/make-notebook.py <slug>`. It executes every cell and stops at an error.
   `tools/notebooks/answers/<slug>.py` solves the exercises of a notebook. It runs after the last cell in the same kernel, and its dictionary `V` holds the numbers that stand
   in the text as `@@name@@`, under "Expected numbers". Never type such a number. After a change look whether the sentences around them are still true.
   `your-own-snapshots.py` belongs to no section: it is linked with `{{notebook:your-own-snapshots}}`, and its default data are `notebooks/data/ship-wake.npz` (`tools/ship/cut.py`).
3. `.github/workflows/check.yml` runs the build and every check on each pull request, in parts at the same time (`node tools/check-part.js <part>`). The part
   "built" fails when `docs/` does not belong to `src/`. The version of Playwright is fixed in `package.json`.
4. Work on a branch and open a pull request. Merging to `master` publishes.

## Pages and marks: what must stay as it is
- A page of the notes is 816 x 1056 units, a slide 1600 x 900. They are scaled, never reflowed (on phones the notes reflow, and the pen
  is off).
- On the screen the notes are one continuous page: `reader.js` leaves out the page edges and the empty space below each page. Readers can
  change to separate pages under Appearance. The width is the same, so lines and marks are too, and the PDF always has the pages. For space to
  write use `.lines` or `.space`, not the empty bottom of a page.
- Readers' marks are kept in their browser under `<section slug>/<page id>`, in the units of the page. **Never change the `id` of a page or
  the slug of a section after it is published**, or what readers wrote on it disappears. New pages get new ids.
- Each mark is tied to the block (`data-b`) nearest to its middle, and moves with it. The name of a block is a hash of its source text, so
  a mark on a paragraph that was rewritten stays at its old height. Avoid moving content between published pages.
- Pages and slides that a reader adds have ids that begin with `x-`. They are kept in `+pages`, and go into the PDF as well.
- A new type of mark or a new field of a mark has to be added to `clean()` in `ink.js`, which drops what it does not know.
- A pencil line (`pc`) is painted in coats (`COATS` in `ink.js`), and the paper grain is taken out of each. It is drawn in three places that have to look alike: the line being drawn (`pencil`, a pattern
  on the canvas), the page (`graphite`, three layers `.marks.pc`, each with one mask for all its lines) and the PDF (`grains` in `export.js`, a soft mask). Do not give each line a mask or a pattern of its own: Safari is slow with them.
  A point of a pencil has the tilt as its fourth number. `graphite` in `check-toolbox.js` tests all this.
- An equation, a picture and a figure (`eq`, `im`, `fig`) are marks with one point, a size, a scale and an angle. The outlines are in the mark, so
  an old mark looks the same after `aero.js`, `eq.js` or MathJax changes. The `id` and the names of the values of a figure in `aero.js` must stay, or its
  sliders no longer open. Drawing one on the page is in `ink.js`, in the PDF in `export.js`: change both.
- `aero.js`, `eq.js` and `mathjax.js` are files of their own in `docs/assets/`, loaded when a reader opens a dialog, not with the page.
  `aero.js` and the list in `eq.js` come from Slide Writer (kursatkara/slide-writer); a fix may be needed in both.
- The toolbox stands at one of the four edges of the window (`body[data-dock]`, kept as `oa-dock`). A new button must fit at 740 px of height on the left and
  on the right too. `check-toolbox.js` tests this, and all of what the toolbox puts on a page.
- What a tool writes with (color, thickness, line) opens beside the tool as soon as it is taken up (`choose`, `lookPop` and `place` in `reader.js`) and closes when
  the writing begins. There is no separate button for it: a new setting of a tool goes into this strip. No button may come or go with a tool, or the slide moves.
- "All slides" (`overview` in `reader.js`) shows the slides themselves, drawn small in a grid, not copies: ids stay unique and the marks are on them. A button lies over each one.
- The ends and the middle of a line or an arrow are found again from its points (`shapeOf` in `ink.js`), so nothing more is stored and old marks can be reshaped too.
  This holds as long as `InkShapes.path` gives the same number of points for them.
- Two windows can write on the same page. `ink.js` keeps the marks that it last had in common with the database (`P.seen`) and writes only what changed since (`patch`, `apply`), so that a stroke of the other window stays and one
  that it erased stays erased, also with undo. `shared` in `check-keep.js` tests it.
- What is kept beside marks (`+values`, `+pages`) comes together entry by entry with what another tab or a backup holds: the later change of each
  answer, figure or page counts (`Ink.merges` in `reader.js`). A new thing to keep needs its time in `at`. `check-keep.js` tests this.
- Names in storage begin with `oa-` or `open-aerodynamics`: other sites share the address github.io.
- `tools/credit.js` puts the credit on the PDFs when they are printed: one line on every page and slide, and the reference with the license on the last page of the notes. The website
  itself does not change. `credit` in `make-notebook.py` writes the same as the last cell of every notebook. The wording is the same in both: change both.
- The PDFs are made at build time. `docs/assets/<slug>.map.json` says where each block is in them, and `export.js` lays marks over them.
- Leave at least 22 units free at the bottom of a page, because Safari breaks some lines elsewhere (`check-pages.js` tests this).

## Adding a section
1. Add it to its part in `src/site.json` and create the five files after the pattern of `thin-airfoil-theory`. Comments at the top of
   `section.html` and `fig.js` list what can be used. Then add its notebook and playground.
2. Every number in the text comes from `numbers.js` as `{{v:name}}`. Add an independent calculation to `tools/numbers/<slug>.js`;
   `node tools/check-numbers.js <slug>` also lists the numbers that have none.
3. Every symbol and expression in the text is TeX: `\( ... \)` in a line, `\[ ... \]` on its own. This holds for boxes, asides, tables,
   headings, slides, problems, hints and answer labels too (bold ones with `\boldsymbol`). `{{v:name}}` works inside. A long expression
   may break after a relation sign. Plain numbers with units stay text. In `practice.json` every backslash is doubled.
   A label of a slider has to end before the next one: keep it short. `show: v => text` in its entry sets how the value is written.
   `go: { label, title, to(S) }` of a figure adds a button that sets values which a slider cannot reach, such as an exact zero.
4. Slides hold less text than the notes and leave room to write. Pages for graduate students have the eyebrow "Graduate".

## Content
- Our own structure, numbering, examples and problems. Textbooks are cited as references, never copied.
- A reference is one bullet for one paper, short and with its title: `F. Gaitan, “Finding flows of a Navier–Stokes fluid through quantum computing,” <i>npj Quantum Information</i> 6, 61, 2020.`
  Up to three authors are named, a longer list is the first author and "et al.". Titles of papers and reports in quotation marks and sentence case, journals and books in italics, journal names in full,
  no "pp." and no issue number. A preprint keeps the year that the text cites: `arXiv:2512.03758, 2025; published in <i>PRX Quantum</i> 7, 033060, 2026`. Compare every title, volume, page and year
  with the record of the publisher (Crossref, arXiv, NTRS) before it goes in. The build stops at a bullet with two papers or without a title.
- Research pages draw only on published results.
- A section that shows a simulation of our own has one box or aside “How this was computed”: that it is no measurement, grid, domain, start, average,
  standard error, second grid, comparison with a measurement, code. What was not done or not recorded is said so. Other pages link to it.
  `tools/numbers/trusting-a-simulation.js` compares these boxes with the commands in `tools/les` and `tools/ship`.
- Capitals: titles of sections and playgrounds in Title Case, also where another page links to them by name; headings of pages, labels and table
  headers begin with a capital and go on in lowercase; "Example 2" for a numbered example. Names of persons keep their capital (Pitot, Mach, Kelvin’s theorem).
  A temperature is "in K", not "in kelvin". Only descriptions for screen readers spell units out.
- Simple, exact words: name the flow, the method and the quantity. State the assumptions and where a theory fails. No advertising.
- Text size and font are the same for every reader, because marks have to stay on their words. A design changes colors and paper only.
  Inside a figure `--accent` is always the orange of the main result. In the White design the orange of links on the screen is a little darker than that of the figures; the PDFs keep the latter. `check-tools.js` tests the contrast of every design.
- Red is higher pressure, blue is lower pressure or a clockwise vortex, orange is the main result. Colors are tokens in `style.css`,
  repeated in both dark blocks.
- Accessibility: every figure has a description, every input a label, headings go down one level at a time.
