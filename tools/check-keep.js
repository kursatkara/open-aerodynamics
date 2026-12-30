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

  // two windows write on the same page: every stroke stays, an erased one stays erased, and undo touches only what was done in its own window
  const shared = async () => {
    const add = (p, i) => p.evaluate(i => { const P = Ink.pages.get('n-lift'); Ink.change([['n-lift', [...P.marks, { i, t: 'pen', c: 'blue', w: 2, p: [[100, 100], [200, 120]] }]]]); }, i), rub = (p, i) => p.evaluate(i => { const P = Ink.pages.get('n-lift'); Ink.change([['n-lift', P.marks.filter(m => m.i !== i)]]); }, i), has = p => p.evaluate(() => Ink.pages.get('n-lift').marks.map(m => m.i).sort().join());
    await Promise.all([0, 150, 310].map(async gap => {
      const c = await ctx(), A = await page(c), B = await page(c), both = async (want, t) => { await A.waitForTimeout(1300); const l = [await has(A), await has(B)]; ok(l.every(x => x === want), `one page in two windows, ${gap} ms apart, ${t}: ${l.join(' and ')}, not ${want}`); };
      await add(A, 'a'); await A.waitForTimeout(gap); await add(B, 'b'); await both('a,b', 'two strokes'); await Promise.all([rub(B, 'a'), add(A, 'c')]); await both('b,c', 'one erased'); await A.evaluate(() => Ink.undo()); await both('b', 'undo');
      await add(A, 'd'); await add(B, 'e'); await Promise.all([A.close(), B.close()]); const p = await page(c); ok(await has(p) === 'b,d,e', `one page in two windows that close: ${await has(p)}`); await c.close();
    }));
    const c = await ctx(), A = await page(c), B = await page(c); await add(A, 'z'); await A.waitForTimeout(1000); for (const p of [A, B]) await p.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('closing'); }; }); await add(A, 'a'); await rub(B, 'z'); await add(B, 'b'); await Promise.all([A.close({ runBeforeUnload: false }), B.close({ runBeforeUnload: false })]); await new Promise(f => setTimeout(f, 300));
    for (const t of ['first', 'second']) { const p = await page(c); ok(await has(p) === 'a,b', `one page in two windows that close before a write, ${t} time: ${await has(p)}`); await p.waitForTimeout(600); ok(await p.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith('oa-pending'))), 'what closed windows left is not taken up'); await p.close(); } await c.close();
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
    // the message names everything that came back, and what could not be used
    const e = await ctx(), r = await page(e), put = async o => { fs.writeFileSync(broken, JSON.stringify({ app: 'open-aerodynamics', version: 1, section: SLUG, marks: {}, pages: [], values: { t: 1, figs: {}, answers: {}, at: {} }, ...o })); await load(r, broken); return toast(r); };
    const s1 = await put({ progress: { p: [1, 2], done: true } }); ok(/2 solved problems, the section marked as read/.test(s1) && !/Left out/.test(s1), `solved problems from a backup: ${s1}`); ok(/^Nothing was added/.test(await put({ progress: { p: [1, 2], done: true } })), 'solved problems are added twice');
    const s2 = await put({ marks: { 'n-lift': [{ i: 'k', t: 'pen', c: 'blue', w: 2, p: [[1, 1], [5, 5]] }, { i: 'x', t: 'other' }], 'n-none': [{}] }, values: { t: 1, figs: { none: {} }, answers: { 'p1-0': '5', 'p99-0': '7' }, at: {} } }); ok(/1 mark, 1 answer\./.test(s2) && /Left out.*2 marks, 1 answer, 1 figure\./.test(s2), `what a backup leaves out: ${s2}`); await e.close();
    await c.close(); await d.close();
  };

  // the signs of the answers in the PDF are those that were graded, and a sign that it cannot show is said before
  const signs = async () => {
    const c = await ctx(), p = await page(c), f = await p.evaluate(() => Reader.notes.length && [...document.querySelectorAll('.prob input')].slice(0, 3).map(i => i.id)); for (const [i, x] of ['3.869⋅10²', '—116.1', '4.5漢'].entries()) await p.fill('#' + f[i], x);
    await menu(p, 'Save notes as PDF'); ok(/漢/.test(await p.locator('#dlgB').innerText()), 'a sign that the PDF cannot show is not said'); const w = p.waitForEvent('download', { timeout: 60000 }); await p.locator('#dlgB button', { hasText: 'Save as it is' }).click(); const a = path.join(dir, 'signs.pdf'); await (await w).saveAs(a);
    let t = null; try { t = require('child_process').execFileSync('pdftotext', ['-layout', a, '-']).toString(); } catch (e) { /* not installed */ } if (t != null) ok(/3\.869·10\^2/.test(t) && /-116\.1/.test(t) && /4\.5\?/.test(t), 'the PDF shows other signs than those typed'); await c.close();
  };

  // a long answer stays off the unit beside its box: all digits are in the PDF, in the box or below it, and no two words lie on each other
  const long = async () => {
    const c = await ctx(), p = await page(c), l = ['386.9 N/m', '-116.06654775681085', '4.895134', '0.26318945069571', '-1.161×10²'], f = await p.evaluate(() => [...document.querySelectorAll('.prob input')].map(i => i.id)); for (const [i, x] of l.entries()) await p.fill('#' + f[i], x);
    const read = (a, first, n) => { let t; try { t = require('child_process').execFileSync('pdftotext', ['-bbox', '-f', String(first), '-l', String(first + n), a, '-']).toString(); } catch (e) { return; } const at = path.basename(a);
      t.split('<page').slice(1).forEach(s => { const w = [...s.matchAll(/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</g)].map(m => [...m.slice(1, 5).map(Number), m[5]]); w.forEach((a, i) => w.slice(i + 1).forEach(b => { const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if ([a, b].some(q => /^-?\d+\.\d{4,}$|^386\.9$|^see$|^below$|10\^2$/.test(q[4]))) ok(x < 1 || y < 4, `${at}: “${a[4]}” lies on “${b[4]}”`); })); });
      const all = t.replace(/<[^>]*>/g, ' '); ok(l.slice(1, 4).every(x => all.includes(x)) && /386\.9/.test(all) && /-1\.161×10\^2/.test(all) && /see\s+below/.test(all), `${at}: an answer is not there in full`); };
    const n = await p.evaluate(() => Reader.notes.findIndex(s => s.p.querySelector('.prob')) + 1), a = await save(p, 'Save notes as PDF'); read(a, n, 2);
    await p.click('#bMore'); await p.click('#pop >> text=Save practice pages to hand in'); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('.handin [type=submit]')]), h = path.join(dir, 'hand-long.pdf'); await d.saveAs(h); read(h, 1, 2); await c.close();
  };

  const grade = async () => {
    const c = await ctx(), p = await page(c), go = async (a, s) => { await ans(p, 1).fill(a); await ans(p, 1, 1).fill(s); await p.click('.prob[data-n="1"] .go'); return said(p, 1); };
    for (const [a, s, want] of [['386.9', '-116.1', /^Correct/], ['386,9 N/m', '−1.161×10²', /^Correct/], ['386.9/-2', '-116.1', /^First answer: not yet\. Second answer: correct\. (Try again|A hint)/], ['386.9', '', /^First answer: correct\. Second answer: still empty\.$/], ['390', '-116.1', /^Correct/], ['400', '-120', /^First answer: Close, but rounded too far\. Give three digits\. Second answer: Close/], ['-116.1', '386.9', /^First answer: This is the value of another field\. Second/], ['386.9+3e5', '-116.1', /^First answer: I cannot read/], ['387 kN/m', '-116.1', /^First answer: Enter only the number, in N\/m/], ['22168', '-116.1', /^First answer: .*degrees/], ['386.9', '116.1', /^First answer: correct\. Second answer: .*sign/], ['0.3869', '-116.1', /1000/]]) { const t = await go(a, s); ok(want.test(t), `“${a}”, “${s}” gives “${t}”`); }
    await c.close();
  };

  const phone = async () => {
    const run = async o => { const c = await ctx(o), p = await page(c); await ans(p, 1).fill('386.9'); await ans(p, 1, 1).fill('-116.1'); await slide(p, 0, true); await p.waitForTimeout(400); const f = await save(p, 'Save notes as PDF'), g = await save(p, 'Save slides as PDF'); ok(await p.locator('iframe').count() === 0, 'the wide frame stays'); await c.close(); return [f, g]; };
    const [[a, s], [m, t]] = await Promise.all([run(), run({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })]), { execFileSync } = require('child_process'), words = f => { try { return execFileSync('pdftotext', ['-layout', f, '-']).toString(); } catch (e) { return null; } }, size = f => fs.statSync(f).size;
    const wa = words(a), wm = words(m); if (wa != null) ok(wa.includes('386.9') && wa === wm, 'the PDF saved on a phone has other words than the one of a computer'); ok(Math.abs(size(a) - size(m)) < 0.01 * size(a), `the PDF saved on a phone lacks a figure: ${size(m)} and ${size(a)} bytes`); ok(Math.abs(size(s) - size(t)) < 0.01 * size(s), 'the slides saved on a phone differ');
  };

  // the practice pages alone, with a name on them: chosen pages and the reader's own page after one, on a computer and on a phone
  const handIn = async () => {
    const run = async o => { const c = await ctx(o), p = await page(c); await ans(p, 1).fill('386.9'); if (!o) { await p.evaluate(() => { Reader.go('n-practice1', true); return Reader.addPage(); }); await p.waitForTimeout(100); }
      await p.click('#bMore'); await p.click('#pop >> text=Save practice pages to hand in'); await p.fill('.handin input[type=text]', 'Ayşe Yıldız'); const boxes = p.locator('.handin input[type=checkbox]'), n = await boxes.count(); for (let i = 0; i < n; i++) await boxes.nth(i).uncheck(); ok(await p.locator('.handin [type=submit]').isDisabled(), 'practice pages: a PDF without a page'); await boxes.nth(0).check(); await boxes.nth(n - 1).check();
      const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('.handin [type=submit]')]), f = path.join(dir, `hand-${o ? 'phone' : 'desk'}.pdf`); await d.saveAs(f); ok(/-practice\.pdf$/.test(d.suggestedFilename()), 'the name of the practice pages'); ok(await p.evaluate(() => !JSON.stringify({ ...localStorage }).includes('Ayşe')), 'the name is stored'); await c.close();
      const { PDFDocument } = require('../src/vendor/pdf-lib.min.js'), doc = await PDFDocument.load(fs.readFileSync(f)); let w = null; try { w = require('child_process').execFileSync('pdftotext', ['-layout', f, '-']).toString(); } catch (e) { /* not installed */ } return { n: doc.getPageCount(), w, size: fs.statSync(f).size }; };
    const [a, m] = await Promise.all([run(), run({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })]); ok(a.n === 3 && m.n === 2, `practice pages: ${a.n} and ${m.n} pages in the PDF`); ok(m.size < 0.6 * fs.statSync(path.join(OUT, `learn/${SLUG}-notes.pdf`)).size, 'the practice pages hold the whole notes'); if (a.w != null) ok([a, m].every(q => q.w.includes('386.9') && !/Key equations/.test(q.w)), 'the words of the practice pages');
  };

  const first = async () => {              // a first visit that begins in a section, then no connection
    const c = await ctx({ serviceWorkers: 'allow' }), p = await page(c); await p.evaluate(() => navigator.serviceWorker.ready); const has = await p.waitForFunction(async s => { const l = await Promise.all(['notes', 'slides'].map(k => caches.match(`learn/${s}-${k}.pdf`, { ignoreSearch: true }).then(async r => r || caches.match(new URL(`${s}-${k}.pdf`, location.href).href, { ignoreSearch: true })))); return l.every(Boolean); }, SLUG, { timeout: 90000 }).then(() => true).catch(() => false); ok(has, 'the PDFs of the first section are not kept');
    const q = await c.newPage(); await q.goto(`${url}start/pressure-and-speed.html`); ok(await q.waitForFunction(() => caches.match('pressure-and-speed-notes.pdf', { ignoreSearch: true }).then(r => !!r), null, { timeout: 20000 }).then(() => true).catch(() => false), 'the PDF of a section "Start here" is not kept'); await q.close();
    await c.setOffline(true); await p.reload(); await p.evaluate(() => Reader.ready); ok(/\.pdf$/.test(await save(p, 'Save slides as PDF').catch(() => '')), 'no PDF without a connection'); await c.close();
  };
  await Promise.all([tabs, shared, signs, long, backup, grade, phone, handIn, first].map(f => f().catch(e => bad.push(`${f.name}: ${e.message.split('\n').slice(0, 3).join(' ')}`))));
  await b.close(); await close(); fs.rmSync(dir, { recursive: true }); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`check-keep: ${done} checks passed`);
})().catch(e => { console.error(bad.join('\n')); console.error(e); process.exit(1); });
