#!/usr/bin/env node
/* Opens every page in Chromium, on a wide light screen and on a phone in dark, from a local server, and fails on: a script error, a
   request to another site, a broken link or id, an unlabeled control, a value that is not a number in a figure, a skipped heading,
   text that leaves its page or slide, or a page that scrolls sideways. Also loads the site a second time without a connection. */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { OUT, site, reviews } = require('./build.js'), { serve, LETTERS } = require('./serve.js');
(async () => {
  const { url, close } = await serve(OUT), browser = await chromium.launch(LETTERS), bad = [], list = d => fs.readdirSync(path.join(OUT, d)).filter(f => f.endsWith('.html')).map(f => path.posix.join(d, f)), files = ['.', 'start', 'learn', 'paths', 'playgrounds'].flatMap(list), ids = {};
  await Promise.all([['wide', { viewport: { width: 1366, height: 1024 }, colorScheme: 'light' }], ['phone', { viewport: { width: 390, height: 800 }, colorScheme: 'dark', hasTouch: true }]].map(async ([name, opt]) => {
    const ctx = await browser.newContext({ ...opt, serviceWorkers: 'block' });
    const queue = [...files]; await Promise.all([1, 2].map(async () => { while (queue.length) { const f = queue.shift();
      const page = await ctx.newPage(), say = t => bad.push(`${f} (${name}): ${t}`); page.on('pageerror', e => say('script error: ' + e.message)); page.on('console', m => { if (m.type() === 'error') say('console: ' + m.text()); }); // 404.html can be served at any depth, so its addresses are complete: they are answered from docs/ here
      if (f === '404.html') await page.route(site.base + '**', r => { const g = path.join(OUT, decodeURIComponent(new URL(r.request().url()).pathname.slice(new URL(site.base).pathname.length)) || 'index.html'); return fs.existsSync(g) ? r.fulfill({ path: g, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 404 }); });
      page.on('request', r => { if (!r.url().startsWith(url) && !(f === '404.html' && r.url().startsWith(site.base)) && !/^(data|blob):/.test(r.url())) say('request to ' + r.url()); });
      await page.goto(url + f); await page.evaluate(() => window.Reader && window.Reader.ready); await page.waitForTimeout(300);
      const r = await page.evaluate(narrow => {
        const out = [], all = s => [...document.querySelectorAll(s)], seen = {}; all('[id]').forEach(e => { if (seen[e.id]) out.push('id twice: ' + e.id); seen[e.id] = 1; });
        all('input:not([type=hidden]),select').forEach(e => { if (!e.labels.length && !e.getAttribute('aria-label')) out.push('no label: ' + e.outerHTML.slice(0, 80)); }); all('button').forEach(e => { if (!(e.textContent.trim() || e.getAttribute('aria-label'))) out.push('button without a name: ' + e.id); });
        all('svg').forEach(e => { if (/NaN|undefined|Infinity/.test(e.outerHTML)) out.push('not a number in a figure: ' + (e.getAttribute('aria-label') || '').slice(0, 60)); if (e.getAttribute('role') === 'img' && !e.getAttribute('aria-label')) out.push('figure without a description'); });
        if (all('h1').length !== 1) out.push('h1: ' + all('h1').length); let was = 0; all('#notes h1,#notes h2,#notes h3,.wrap h1,.wrap h2,.wrap h3,.wrap h4').forEach(h => { const l = +h.tagName[1]; if (l > was + 1) out.push('heading level skipped at ' + h.textContent.slice(0, 40)); was = l; });
        if (document.documentElement.scrollWidth > innerWidth) out.push(`scrolls sideways: ${document.documentElement.scrollWidth} px`);
        return { out, ids: Object.keys(seen), links: all('a[href]').map(a => (typeof a.href === 'string' ? a.href : new URL(a.href.baseVal, location).href)) };
      }, name === 'phone'); r.out.forEach(say); ids[f] = r.ids; for (const l of r.links.map(l => (l.startsWith(site.base) ? url + l.slice(site.base.length) : l))) if (l.startsWith(url)) { const [p, h] = l.slice(url.length).split('#'), g = (p || 'index.html').split('?')[0]; if (!fs.existsSync(path.join(OUT, g))) say('no such file: ' + l); else if (h && g.endsWith('.html')) (ids.todo = ids.todo || []).push([f, g, h]); }
      // room at the bottom of each page: Safari may break a line elsewhere, so a line has to be left over
      if ((/^(learn|start)\/(?!what-now)/.test(f) || reviews.some(R => f === `paths/${R.slug}.html`)) && name === 'wide') for (const view of f.startsWith('learn/') ? ['notes', 'slides'] : ['notes']) {
        const tight = await page.evaluate(view => { const b = document.getElementById('v' + view[0].toUpperCase() + view.slice(1)); if (b) b.click(); Reader.setLook({ layout: 'pages' }); Reader.layout(); const out = []; for (const s of Reader[view]) { if (view === 'slides') Reader.go(s.id, true); const r = s.p.getBoundingClientRect(), z = r.width / s.w, foot = s.slide ? s.h - 30 : s.h - 40; let low = 0, right = 0; const set = [...s.p.querySelectorAll('p:not(.pfoot),li,.eq,mjx-container,svg:not(.marks),td,.rail,.space,.key,.ans,h1,h2,h3')]; set.forEach(e => { if (e.closest('.lines') || !e.getClientRects().length) return; const q = e.getBoundingClientRect(); low = Math.max(low, (q.bottom - r.top) / z); right = Math.max(right, (q.right - r.left) / z); });
            const lines = [...s.p.querySelectorAll('.lines')].map(e => e.getBoundingClientRect().height / z), room = foot - low, need = s.slide ? 0 : 22; if (room < need && !lines.length) out.push(`${s.id}: ${Math.round(room)} units left at the bottom`); if (lines.some(h => h < 78)) out.push(`${s.id}: only ${Math.round(Math.min(...lines))} units to write on`); if (right > s.w - (s.slide ? 60 : 44)) out.push(`${s.id}: text reaches x = ${Math.round(right)}`);
            s.p.querySelectorAll('.eq').forEach(e => { const m = e.querySelector('mjx-container svg'), n = e.querySelector('.no'), b = e.getBoundingClientRect(), q = m.getBoundingClientRect(); if (q.right > (n ? n.getBoundingClientRect().left - 2 : b.right + 2) || q.left < b.left - 2) out.push(`${s.id}: equation too wide: ${e.querySelector('annotation').textContent.slice(0, 50)}`); }); } return out; }, view); tight.forEach(say);
        // every label of a figure shows, on the screen and in print
        for (const media of ['screen', 'print']) { await page.emulateMedia({ media }); (await page.evaluate(view => [...document.querySelectorAll(`#${view} svg text`)].filter(t => getComputedStyle(t).display === 'none').map(t => t.textContent.slice(0, 40)), view)).forEach(t => say(`${view}, ${media}: a label is hidden: ${t}`)); } await page.emulateMedia({ media: null });
      }
      await page.close();
    } }));
    await ctx.close();
  }));
  (ids.todo || []).forEach(([f, g, h]) => { if (!ids[g].includes(h) && !['slides', 'notes'].includes(h)) bad.push(`${f}: no #${h} in ${g}`); });
  const ctx = await browser.newContext(), p = await ctx.newPage(); await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => caches.keys().then(k => k.some(n => n.startsWith('open-aerodynamics-')))); await p.waitForFunction(() => navigator.serviceWorker.controller);
  // the PDFs of a section are kept when it is opened
  const pdf = `learn/${site.cover}-notes.pdf`, has = () => p.evaluate(f => caches.match(f, { ignoreSearch: true }).then(r => !!r), pdf); if (await has()) bad.push('offline: a PDF was kept before its section was opened'); await p.goto(url + `learn/${site.cover}.html`); await p.waitForFunction(f => caches.match(f, { ignoreSearch: true }).then(r => !!r), '../' + pdf, { timeout: 10000 }).catch(() => bad.push('offline: the PDF of an opened section is not kept')); await close();
  // only what was opened is kept; the whole site when the reader asks for it
  if (await p.evaluate(f => caches.match(f, { ignoreSearch: true }).then(r => !!r), '../playgrounds/' + site.playgrounds[0].slug + '.html')) bad.push('offline: a page was kept before it was opened');
  const again = await serve(OUT, +new URL(url).port); await p.goto(url + 'about.html'); await p.click('#bWhole'); await p.waitForFunction(() => /Keep only/.test(document.getElementById('bWhole').textContent) && !document.getElementById('bWhole').disabled, null, { timeout: 180000 }).catch(() => bad.push('offline: the whole site cannot be kept')); await again.close();
  for (const f of ['', ...files.filter(f => f !== '404.html')]) { try { await p.goto(url + f); if (!(await p.title()).includes(site.name)) bad.push(`offline: ${f} is empty`); } catch (e) { bad.push(`offline: ${f}: ${e.message.split('\n')[0]}`); } }
  await browser.close(); if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); } console.log(`check-pages: ${files.length} pages passed, wide and phone, and without a connection`);
})().catch(e => { console.error(e); process.exit(1); });
