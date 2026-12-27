#!/usr/bin/env node
/* Checks in Chromium what helps a reader to find, to continue and to trust: the search with everyday words, the page about the site,
   links to what a section builds on, progress that survives a reload, and every playground at the width of a phone. */
const { chromium } = require('playwright'), { OUT, site, sections } = require('./build.js'), { serve } = require('./serve.js');
const bad = []; let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); };
const ASK = [['Angle of attack', 'learn/airfoil-shapes-and-forces.html#n-idea'], ['Cd', 'learn/airfoil-shapes-and-forces.html#n-coefficients'], ['glide ratio', 'learn/lifting-line-theory.html#n-level'],
  ['why does a wing lift', 'start/why-a-wing-lifts.html'], ['XFOIL', 'learn/viscous-inviscid-coupling.html'], ['stall', 'learn/real-airfoils.html#n-stall'], ['thin airfoil', 'learn/thin-airfoil-theory.html'],
  ['how to calculate induced drag', 'learn/downwash-and-trailing-vortices.html#n-downwash'], ['Reynolds number', 'learn/similarity-and-atmosphere.html#n-numbers']];
(async () => {
  const { url, close } = await serve(OUT), b = await chromium.launch(), open = async o => { const c = await b.newContext({ serviceWorkers: 'block', ...o }), p = await c.newPage(); p.on('pageerror', e => bad.push(e.message)); return p; };
  const search = async () => {
    const p = await open({ viewport: { width: 1280, height: 900 } }); await p.goto(url); await p.keyboard.press('/'); await p.waitForFunction(() => window.OATEXT);
    for (const [q, to] of ASK) { await p.fill('#find input', q); const first = await p.$eval('#hits a', a => a.getAttribute('href')).catch(() => 'nothing'); ok(first.endsWith(to), `the search for “${q}” leads to ${first}`); }
    await p.fill('#find input', 'zzzz'); ok(await p.locator('#hits a').count() === 0 && /Nothing/.test(await p.textContent('#found')), 'the search finds a word that is not there');
    await p.keyboard.press('Escape'); await p.goto(url + 'about.html'); ok(await p.locator('main h2').count() === 4 && (await p.textContent('#cite pre')).includes(site.version[0]) && await p.locator('#errors a').count() > 0, 'the page about the site is not complete');
    const P = site.paths[0], S = sections.find(s => s.slug === P.steps[0].sections[0]), here = `${url}learn/${S.slug}.html`;
    await p.goto(here); await p.evaluate(() => Reader.ready); ok(await p.locator('.state a').count() === 1, 'a section does not show its status');
    const n = await p.evaluate(() => { const x = document.querySelector('.prob'); x.querySelectorAll('input').forEach(i => { i.value = i.dataset.a; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); x.querySelector('.go').click(); return x.querySelectorAll('input').length; });
    await p.click('#bDone'); await p.waitForTimeout(900); await p.reload(); await p.evaluate(() => Reader.ready); await p.waitForTimeout(300);
    ok(await p.locator('#bDone[aria-pressed=true]').count() === 1, 'a finished section is forgotten'); ok(await p.locator('.prob').first().locator('input.ok').count() === n, 'a solved problem is forgotten');
    await p.goto(`${url}paths/${P.slug}.html`); ok(/finished/i.test(await p.locator('[data-total]').textContent()) && await p.locator('[data-total]').isVisible() && await p.locator('.tally:visible').count() > 0, 'the path does not show the progress');
  };
  const before = async () => { const p = await open({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }); let l = 0; for (const S of sections) { await p.goto(`${url}learn/${S.slug}.html`, { waitUntil: 'domcontentloaded' }); l += await p.locator('#n-idea a.need').count(); } ok(l > 84, `only ${l} links to what a section builds on`); };
  const all = site.playgrounds.map(P => P.slug), phone = async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    while (all.length) { const s = all.shift(); await p.goto(`${url}playgrounds/${s}.html`); await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(async () => { const f = document.getElementById('pg_fig'), c = document.querySelector('.playctl'); const page = document.documentElement.scrollWidth - innerWidth, fig = f.scrollWidth - f.clientWidth;
        scrollBy(0, c.getBoundingClientRect().top - f.getBoundingClientRect().height - 80); await new Promise(requestAnimationFrame); const a = f.getBoundingClientRect(), k = c.querySelector('input,select').getBoundingClientRect(), over = Math.round(k.bottom - a.top), seen = a.top >= 0 && k.top >= a.bottom - 1 && k.bottom <= innerHeight;
        document.getElementById('pg_large').click(); const large = f.scrollWidth > f.clientWidth + 100; document.getElementById('pg_large').click(); return { page, fig, seen, over, large }; });
      ok(r.page <= 0 && r.fig <= 1, `${s}: wider than a phone`); ok(r.seen, `${s}: figure and first control are not in view together on a phone (${r.over})`); ok(r.large, `${s}: the figure cannot be made larger`); }
  };
  // the pages "Start here" and the questions: every choice has a reply, exactly one is right, and the pages fit a phone
  const questions = async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), l = site.start.map(P => `start/${P.slug}`).concat(sections.filter(S => require('fs').existsSync(require('path').join(__dirname, '../src/sections', S.slug, 'concepts.json'))).map(S => `learn/${S.slug}`));
    for (const u of l) { await p.goto(`${url}${u}.html`); const r = await p.evaluate(() => { const out = []; for (const q of document.querySelectorAll('.quiz')) { const b = [...q.querySelectorAll('button')], said = b.map(x => { x.click(); return q.querySelector('.rep').textContent; }); if (said.filter(t => /^Right\. /.test(t)).length !== 1 || said.some(t => t.length < 25 || /\{\{|\\\(|undefined/.test(t)) || new Set(said).size !== b.length) out.push(q.textContent.slice(0, 60)); } return { n: document.querySelectorAll('.quiz').length, out, wide: document.documentElement.scrollWidth - innerWidth }; });
      ok(r.n >= 2 && !r.out.length, `${u}: a question without good replies: ${r.out}`); ok(r.wide <= 0, `${u}: wider than a phone`);
      if (/^learn/.test(u)) { const asked = await p.evaluate(() => [...document.querySelectorAll('.page h3')].filter(h => /^Try this/.test(h.textContent)).map(h => { const l = h.nextElementSibling; return /^[OU]L$/.test(l.tagName) ? l.children.length : 1; })), btn = p.locator('[id^=bTry]'); ok(await btn.count() === asked.length, `${u}: "Try this" without a button for the answers`);
        for (let i = 0; i < asked.length; i++) { await btn.nth(i).click(); const n = await p.locator('#dlgB li').count(); ok(n >= asked[i], `${u}: ${n} answers for ${asked[i]} prompts of "Try this"`); await p.click('#dlgX'); }
        await p.locator('.prob .sol').first().click(); ok(await p.locator('#bAnyway').count() === 1, `${u}: the solution opens before an attempt`); await p.click('#bAnyway'); ok(/solution/.test(await p.textContent('#dlgT')), `${u}: the solution does not open`); await p.click('#dlgX'); } }
  };
  await Promise.all([questions(), search(), before(), phone(), phone()]);
  await b.close(); await close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-finding: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });
