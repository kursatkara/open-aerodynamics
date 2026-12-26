#!/usr/bin/env node
/* The Home Screen icons, from src/shared/icon.svg, and the pictures for link previews. Run after a change to either: npm run icons */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright'), { sections, OUT, ROOT } = require('./build.js');
(async () => {
  const b = await chromium.launch(), svg = fs.readFileSync(path.join(ROOT, 'src/shared/icon.svg')).toString('base64');
  for (const n of [180, 512]) { const p = await b.newPage({ viewport: { width: n, height: n } }); await p.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${svg}" width="${n}" height="${n}" style="display:block">`); await p.screenshot({ path: path.join(OUT, 'assets', `icon-${n}.png`) }); await p.close(); }
  for (const S of sections) { const p = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' }); await p.goto(pathToFileURL(path.join(OUT, 'learn', S.slug + '.html')) + '#slides'); await p.evaluate(() => window.Reader.ready); await p.addStyleTag({ content: '.bar,.tools{display:none!important}#slides{height:100vh!important}.sno{display:none}body.reader{background:var(--paper)}' }); await p.evaluate(() => dispatchEvent(new Event('resize'))); await p.screenshot({ path: path.join(OUT, 'assets', S.slug + '-preview.png') }); await p.close(); }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
