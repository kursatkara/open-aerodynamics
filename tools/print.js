#!/usr/bin/env node
/* Makes the PDFs of the notes and the slides from the built pages, with the Chromium of Playwright, and writes where every block of
   a page is in the PDF (docs/assets/<slug>.map.json). export.js uses that to lay the marks over the PDF. Then builds the pages once
   more, so that they name the new files. With slugs as arguments only these sections are printed. */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright'), { LETTERS } = require('./serve.js'), { PDFDocument } = require('../src/vendor/pdf-lib.min.js');
const { site, sections, begins, reviews, folder, keyOf, OUT, build } = require('./build.js'), { credit, facts } = require('./credit.js');
(async () => {
  const browser = await chromium.launch(LETTERS);
  const queue = [...sections, ...begins, ...reviews].filter(S => process.argv.length < 3 || process.argv.includes(S.slug)); const one = async S => {
    const map = {};
    for (const [kind, w, h, opt] of [['notes', 816, 1056, { width: '816px', height: '1056px' }], ['slides', 1600, 900, { width: '1280px', height: '720px', scale: 0.8 }]].slice(0, S.begin ? 1 : 2)) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: 'light' }); await page.emulateMedia({ media: 'print', colorScheme: 'light' });
      await page.goto(pathToFileURL(path.join(OUT, folder(S), S.slug + '.html')) + '#' + kind); await page.evaluate(() => window.Reader.ready);
      const r = await page.evaluate(({ kind, base }) => {
        document.getElementById('notes').hidden = kind !== 'notes'; document.getElementById('slides').hidden = kind !== 'slides'; document.querySelectorAll('.sheet,#roll,#notes,.lines').forEach(s => s.removeAttribute('style'));
        document.querySelectorAll('main a.need').forEach(a => { const p = a.parentNode; a.replaceWith(...a.childNodes); p.normalize(); });      // the links to earlier sections are for the website only
        document.querySelectorAll('main a[href]').forEach(a => { a.href = new URL(a.getAttribute('href'), base).href; });
        const l = [...document.querySelectorAll('#' + kind + ' .sheet > *')]; return { n: l.length, map: Object.fromEntries(l.map(p => { const t = p.getBoundingClientRect().top; return [p.id, Object.fromEntries([...p.querySelectorAll('[data-b]')].map(b => [b.dataset.b, +(b.getBoundingClientRect().top - t).toFixed(1)]))]; })) };
      }, { kind, base: site.base + folder(S) + '/' + S.slug + '.html' }); Object.assign(map, r.map);
      const c = await page.evaluate(credit, { kind, f: facts(site, S, `${site.base}${folder(S)}/${S.slug}.html`) }); if (c.long.length) throw new Error(`${S.slug} ${kind}: no room for the credit ${c.long}`);
      const doc = await PDFDocument.load(await page.pdf({ ...opt, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } }), { updateMetadata: false }), day = new Date(site.version[1] + 'T00:00:00Z');
      if (doc.getPageCount() !== r.n) throw new Error(`${S.slug} ${kind}: ${doc.getPageCount()} pages in the PDF, ${r.n} on the site`);
      doc.setTitle(`${S.title}: ${kind}`); doc.setAuthor(site.author); doc.setSubject(`${site.name}. Text and figures: CC BY 4.0`); doc.setCreator(site.base); doc.setCreationDate(day); doc.setModificationDate(day);      // the day of the release: the same pages give the same file
      const bytes = await doc.save(); fs.writeFileSync(path.join(OUT, folder(S), `${S.slug}-${kind}.pdf`), bytes); console.log(`${folder(S)}/${S.slug}-${kind}.pdf`, r.n, 'pages', Math.round(bytes.length / 1024), 'KB'); await page.close();
    }
    fs.writeFileSync(path.join(OUT, 'assets', keyOf(S) + '.map.json'), JSON.stringify(map));
  };
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) await one(queue.shift()); }));
  if (process.argv.length < 3 || process.argv.includes('tables')) {      // the gas tables on Letter paper
    const page = await browser.newPage({ viewport: { width: 816, height: 1056 }, colorScheme: 'light' }), day = new Date(site.version[1] + 'T00:00:00Z'); await page.emulateMedia({ media: 'print', colorScheme: 'light' }); await page.goto(pathToFileURL(path.join(OUT, 'tables.html')).href); await page.evaluate(() => document.fonts.ready); if ((await page.evaluate(credit, { kind: 'tables', f: facts(site, { title: 'Gas Tables' }, site.base + 'tables.html') })).long.length) throw new Error('tables: no room for the credit');
    const doc = await PDFDocument.load(await page.pdf({ format: 'Letter', printBackground: true, margin: { top: '0.5in', right: '0.6in', bottom: '0.45in', left: '0.6in' } }), { updateMetadata: false }), n = await page.locator('.tsheet').count(); if (doc.getPageCount() !== n) throw new Error(`tables: ${doc.getPageCount()} pages in the PDF, ${n} sheets on the page`);
    doc.setTitle('Gas Tables'); doc.setAuthor(site.author); doc.setSubject(`${site.name}. Text and figures: CC BY 4.0`); doc.setCreator(site.base); doc.setCreationDate(day); doc.setModificationDate(day); fs.writeFileSync(path.join(OUT, 'gas-tables.pdf'), await doc.save()); console.log('gas-tables.pdf', n, 'pages'); await page.close();
  }
  await browser.close(); await build();
})().catch(e => { console.error(e); process.exit(1); });
