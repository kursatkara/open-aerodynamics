#!/usr/bin/env node
/* Checks in Chromium that nothing a reader does is lost: two open tabs of one section, backups opened over newer work, damaged backups,
   the grading on the page, the PDF saved on a phone, and the PDFs of the first section of a first visit without a connection. */
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { OUT } = require('./build.js'), { serve, LETTERS } = require('./serve.js');
const bad = []; let done = 0; const ok = (c, t) => { done++; if (!c) bad.push(t); }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oa-')), SLUG = 'thin-airfoil-theory';
(async () => {
  const { url, close } = await serve(OUT), b = await chromium.launch(LETTERS), T = `${url}learn/${SLUG}.html`, ans = (p, n, i = 0) => p.locator(`#p${n}-${i}`), said = (p, n) => p.locator(`.prob[data-n="${n}"] .fb`).textContent();
  const ctx = (o = {}) => b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, ...o }), page = async c => { const p = await c.newPage(); p.on('pageerror', e => bad.push(e.message)); await p.goto(T); await p.evaluate(() => Reader.ready); return p; };
  const menu = async (p, name) => { await p.click('#bMore'); await p.locator('#pop button', { hasText: name }).click(); }, toast = p => p.locator('#toast').textContent();
  const save = async (p, name) => { const w = p.waitForEvent('download', { timeout: 60000 }); await menu(p, name); const f = path.join(dir, `${Math.random().toString(36).slice(2)}-${(await w).suggestedFilename()}`); await (await w).saveAs(f); return f; };
  const load = async (p, f) => { await p.setInputFiles('#file', f); await p.waitForTimeout(400); };
  const slide = (p, i, f) => p.evaluate(([i, f]) => { const F = Reader.figs.filter(F => F.draw)[i], q = F.el.querySelector('input'); q.value = f ? q.max : q.min; q.dispatchEvent(new Event('input')); return [F.key, q.value]; }, [i, f]), figure = (p, key) => p.evaluate(k => Reader.figs.find(F => F.key === k).el.querySelector('input').value, key);
  const stroke = (p, id) => p.evaluate(id => { const P = Ink.pages.get(id); Ink.change([[id, [...P.marks, { i: 'k' + id, t: 'pen', c: 'blue', w: 2, p: [[100, 100], [200, 120]] }]]]); }, id);

  const tabs = async () => {
    for (const turn of [0, 1]) {
      const c = await ctx(), l = [await page(c), await page(c)], [A, B] = turn ? l.reverse() : l; await ans(A, 1).fill('386.9'); const [ka, va] = await slide(A, 0, true); await A.waitForTimeout(500); await ans(B, 2).fill('5.5'); const [kb, vb] = await slide(B, 1, false); await B.waitForTimeout(500);
      ok(await ans(A, 2).inputValue() === '5.5' && await ans(B, 1).inputValue() === '386.9', 'an answer does not appear in the other tab');
      await ans(B, 1).fill(''); await B.waitForTimeout(500); ok(await ans(A, 1).inputValue() === '', 'an emptied answer stays in the other tab'); await ans(A, 1).fill('386.8'); await A.waitForTimeout(500);
      const ids = []; for (const [p, at] of [[A, 'n-idea'], [B, 'n-lift']]) { await p.evaluate(at => { Reader.go(at, true); }, at); await p.evaluate(at => Reader.addPage(), 0); const id = await p.evaluate(() => Reader.notes.filter(s => s.own).map(s => s.id)); ids.push(id.find(x => !ids.includes(x))); await stroke(p, ids[ids.length - 1]); await p.waitForTimeout(500); }
      await A.close(); await B.close(); const p = await page(c); ok(await ans(p, 1).inputValue() === '386.8' && await ans(p, 2).inputValue() === '5.5', 'two tabs: an answer is lost'); ok(await figure(p, ka) === va && await figure(p, kb) === vb, 'two tabs: a figure is lost');
      const kept = await p.evaluate(ids => ids.map(i => (Ink.pages.get(i) ? Ink.pages.get(i).marks.length : -1)), ids); ok(kept.join() === '1,1', `two tabs: added pages with marks: ${kept}`);
      await p.evaluate(id => Reader.dropPage(Reader.notes.find(s => s.id === id)), ids[0]); await p.waitForTimeout(500); const q = await page(c); ok(await q.evaluate(ids => ids.map(i => Ink.pages.has(i)).join(), ids) === 'false,true', 'a removed page comes back, or another one went with it'); await c.close();
    }
    // both change something while no write of the other has arrived, and close at once
    const c = await ctx(), A = await page(c), B = await page(c); for (const p of [A, B]) await p.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('closing'); }; }); await Promise.all([ans(A, 1).fill('1'), ans(B, 2).fill('2')]); await Promise.all([A.close({ runBeforeUnload: false }), B.close({ runBeforeUnload: false })]); await new Promise(f => setTimeout(f, 300)); const p = await page(c); ok(await ans(p, 1).inputValue() === '1' && await ans(p, 2).inputValue() === '2', 'two tabs closed at once lose an answer'); await c.close();
    // what an earlier version of the site has kept
    const d = await ctx(), o = await page(d); await o.evaluate(async s => { const r = indexedDB.open('open-aerodynamics', 1); const db = await new Promise(f => { r.onsuccess = () => f(r.result); }); const t = db.transaction('ink', 'readwrite'); t.objectStore('ink').put({ t: 5, figs: {}, answers: { 'p1-0': '386.9' } }, s + '/+values'); t.objectStore('ink').put([{ id: 'x-abcd1', after: 'n-idea' }], s + '/+pages'); t.objectStore('ink').put({ t: 5, marks: [{ i: 'q', t: 'pen', c: 'blue', w: 2, p: 'broken' }, { i: 'r', t: 'pen', c: 'blue', w: 2, p: [1, 2] }, { i: 's', t: 'pen', c: 'blue', w: 2, p: [[1, 2], [3, 4]] }] }, s + '/n-idea'); await new Promise(f => { t.oncomplete = f; }); }, SLUG);
    await o.close(); const q = await page(d); ok(await ans(q, 1).inputValue() === '386.9' && await q.evaluate(() => Ink.pages.has('x-abcd1') && Ink.pages.get('n-idea').marks.length === 1), 'work kept by an earlier version, or beside a damaged mark, is lost'); await d.close();
  };

  const backup = async () => {
    const c = await ctx(), p = await page(c); await menu(p, 'Back up my work'); ok(/nothing to back up/.test(await toast(p)), 'an empty backup');
    await ans(p, 1).fill('386.9'); await ans(p, 1, 1).fill('116.1'); const [k, v] = await slide(p, 0, true); const f = await save(p, 'Back up my work');      // no marks at all
    await ans(p, 1, 1).fill('-116.1'); await p.click('.prob[data-n="1"] .go'); ok(await said(p, 1) === 'Correct.', 'the right answer is refused'); await ans(p, 1, 1).fill('+116.1'); ok(await said(p, 1) === '', 'the judgment of an earlier answer stays'); await ans(p, 1, 1).fill('-116.1'); await p.click('.prob[data-n="1"] .go'); await slide(p, 0, false);
    for (let i = 0; i < 2; i++) { await load(p, f); ok(await p.locator('#dlgB li').count() === 2, 'the differences are not shown'); await p.click('#bMine'); ok(await ans(p, 1, 1).inputValue() === '-116.1' && await figure(p, k) !== v && await said(p, 1) === 'Correct.', 'opening a backup changes newer work'); }
    await load(p, f); await p.click('#bTheirs'); ok(await ans(p, 1, 1).inputValue() === '116.1' && await figure(p, k) === v && await said(p, 1) === '', 'the values of the backup are not taken, or an old judgment stays'); await p.waitForTimeout(500); await p.reload(); await p.evaluate(() => Reader.ready); ok(await ans(p, 1, 1).inputValue() === '116.1', 'the values of the backup are not kept');
    await ans(p, 1, 1).fill('-116.1'); await p.click('.prob[data-n="1"] .go'); await stroke(p, 'n-lift'); await p.evaluate(() => Reader.go('n-lift', true)); await p.evaluate(() => Reader.addPage()); const g = await save(p, 'Back up my work');
    const d = await ctx(), q = await page(d); await load(q, g); ok(await ans(q, 1).inputValue() === '386.9' && await ans(q, 1, 1).inputValue() === '-116.1' && await figure(q, k) === v && await q.evaluate(() => Ink.pages.get('n-lift').marks.length === 1 && Reader.notes.some(s => s.own) && Progress.of('thin-airfoil-theory').p.includes(1)), 'a backup in a new browser does not bring everything back'); ok(/1 mark, 1 page, 2 answers, 1 figure/.test(await toast(q)), `the message after a backup: ${await toast(q)}`);
    await load(q, g); ok(/Nothing was added/.test(await toast(q)) && await q.evaluate(() => Ink.pages.get('n-lift').marks.length === 1), 'a backup opened twice adds marks');
    const broken = path.join(dir, 'broken.json'), j = JSON.parse(fs.readFileSync(g)); for (const [n, w] of [['half', fs.readFileSync(g, 'utf8').slice(0, 200)], ['marks', JSON.stringify({ ...j, marks: { 'n-lift': [{ t: 'pen', p: [5] }, null, 3] }, pages: 7, values: { answers: { 'p1-0': 4 }, figs: { x: null } }, progress: 'x' })]]) { fs.writeFileSync(broken, w); await load(q, broken); ok(await ans(q, 1).inputValue() === '386.9', `a damaged backup (${n}) changes an answer`); ok(await q.locator('#toast').isVisible(), `a damaged backup (${n}) gives no message`); }
    await c.close(); await d.close();
  };

  const grade = async () => {
    const c = await ctx(), p = await page(c), go = async (a, s) => { await ans(p, 1).fill(a); await ans(p, 1, 1).fill(s); await p.click('.prob[data-n="1"] .go'); return said(p, 1); };
    for (const [a, s, want] of [['386.9', '-116.1', /^Correct/], ['386,9 N/m', '−1.161×10²', /^Correct/], ['386.9/-2', '-116.1', /^First answer: not yet\. Second answer: correct\. Try again/], ['386.9', '', /^First answer: correct\. Second answer: still empty\.$/], ['390', '-116.1', /^First answer: Close.*two digits|^First answer: correct/], ['400', '-120', /^First answer: Close, but rounded too far\. Give three digits\. Second answer: Close/], ['-116.1', '386.9', /^First answer: This is the value of another field\. Second/], ['386.9+3e5', '-116.1', /^First answer: I cannot read/], ['387 kN/m', '-116.1', /^First answer: Enter only the number, in N\/m/], ['22168', '-116.1', /^First answer: .*degrees/], ['386.9', '116.1', /^Second answer: .*sign/], ['0.3869', '-116.1', /1000/]]) { const t = await go(a, s); ok(want.test(t), `“${a}”, “${s}” gives “${t}”`); }
    await c.close();
  };

  const phone = async () => {
    const run = async o => { const c = await ctx(o), p = await page(c); await ans(p, 1).fill('386.9'); await ans(p, 1, 1).fill('-116.1'); await slide(p, 0, true); await p.waitForTimeout(400); const f = await save(p, 'Save notes as PDF'), g = await save(p, 'Save slides as PDF'); ok(await p.locator('iframe').count() === 0, 'the wide frame stays'); await c.close(); return [f, g]; };
    const [[a, s], [m, t]] = await Promise.all([run(), run({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })]), { execFileSync } = require('child_process'), words = f => { try { return execFileSync('pdftotext', ['-layout', f, '-']).toString(); } catch (e) { return null; } }, size = f => fs.statSync(f).size;
    const wa = words(a), wm = words(m); if (wa != null) ok(wa.includes('386.9') && wa === wm, 'the PDF saved on a phone has other words than the one of a computer'); ok(Math.abs(size(a) - size(m)) < 0.01 * size(a), `the PDF saved on a phone lacks a figure: ${size(m)} and ${size(a)} bytes`); ok(Math.abs(size(s) - size(t)) < 0.01 * size(s), 'the slides saved on a phone differ');
  };

  const first = async () => {              // a first visit that begins in a section, then no connection
    const c = await ctx({ serviceWorkers: 'allow' }), p = await page(c); await p.evaluate(() => navigator.serviceWorker.ready); const has = await p.waitForFunction(async s => { const l = await Promise.all(['notes', 'slides'].map(k => caches.match(`learn/${s}-${k}.pdf`, { ignoreSearch: true }).then(async r => r || caches.match(new URL(`${s}-${k}.pdf`, location.href).href, { ignoreSearch: true })))); return l.every(Boolean); }, SLUG, { timeout: 90000 }).then(() => true).catch(() => false); ok(has, 'the PDFs of the first section are not kept');
    const q = await c.newPage(); await q.goto(`${url}start/pressure-and-speed.html`); ok(await q.waitForFunction(() => caches.match('pressure-and-speed-notes.pdf', { ignoreSearch: true }).then(r => !!r), null, { timeout: 20000 }).then(() => true).catch(() => false), 'the PDF of a section "Start here" is not kept'); await q.close();
    await c.setOffline(true); await p.reload(); await p.evaluate(() => Reader.ready); ok(/\.pdf$/.test(await save(p, 'Save slides as PDF').catch(() => '')), 'no PDF without a connection'); await c.close();
  };
  await Promise.all([tabs, backup, grade, phone, first].map(f => f().catch(e => bad.push(`${f.name}: ${e.message.split('\n').slice(0, 3).join(' ')}`))));
  await b.close(); await close(); fs.rmSync(dir, { recursive: true }); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-keep: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });
