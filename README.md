# Open Aerodynamics

**Interactive lessons from fundamentals to research.** Read. Write. Experiment. Practice.

Kursat Kara, Oklahoma State University · https://kursatkara.github.io/open-aerodynamics/

Every section has notes and slides that can be written on with a Pencil and saved as a PDF, figures that respond to their values, a
playground, practice problems with hints and worked solutions, and a Python notebook. After the first visit the site also works
without a connection. What a reader writes stays on their own device.

A good place to start: [Thin Airfoil Theory](https://kursatkara.github.io/open-aerodynamics/learn/thin-airfoil-theory.html).

## Build

```
npm install          # once
npm run build        # pages and PDFs into docs/ (needs Playwright with Chromium for the PDFs)
npm run check        # numbers, pages, pen and PDFs
node tools/serve.js  # look at the site on this computer
```

GitHub Pages serves `docs/` on the `master` branch. How the parts fit together and how to add a section: [AGENTS.md](AGENTS.md).

## License

Text and figures: [CC BY 4.0](LICENSE-CONTENT.md). Code: [MIT](LICENSE). Parts by others: [THIRD-PARTY.md](THIRD-PARTY.md).
Questions and corrections are welcome as [issues](https://github.com/kursatkara/open-aerodynamics/issues).
