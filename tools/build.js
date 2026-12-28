#!/usr/bin/env node
/* Builds the pages of the site from src/ into docs/, which GitHub Pages serves.
     npm install        once: MathJax and the two font packages
     npm run pages      this script; with slugs (node tools/build.js thin-airfoil-theory) only the pages of these sections, for a quick look
     npm run build      this script, then tools/print.js, which makes the PDFs
   A section has one source, src/sections/<slug>/section.html, for its notes and its slides. Equations are set here, by MathJax, as
   SVG, and every figure is drawn once here, so a page can be read before its script runs. A TeX error or an unknown name stops the build. */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs'), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), has = p => fs.existsSync(path.join(ROOT, p));
const hash = (s, n = 8) => crypto.createHash('sha256').update(s).digest('hex').slice(0, n), esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const site = JSON.parse(rd('src/site.json')), sections = site.parts.flatMap(p => (p.sections || []).map(s => ({ ...s, part: p })));
const fill = (t, o) => t.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in o)) throw new Error('template key not set: ' + k); return o[k]; });
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const LICENSE = 'Text and figures: <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Code: <a href="' + site.repo + '/blob/' + site.branch + '/LICENSE">MIT</a>.';
const ask = title => `${site.repo}/issues/new?title=${encodeURIComponent(title + ': ')}`, colab = nb => `https://colab.research.google.com/github/${site.repo.split('github.com/')[1]}/blob/${site.branch}/${nb}`;
const RULES = '<i></i>'.repeat(30);      // lines to write on, cut off where the space ends
// Questions and errors: the panel of ask.js with the discussions on GitHub. While `categoryId` in site.json is empty the panel is off, and the link leads to a new issue
const TALK = site.comments.categoryId ? { ...site.comments, repo: site.repo.split('github.com/')[1], base: site.base } : null, report = title => (TALK ? `<a data-ask href="${site.repo}/discussions">Ask or report an error</a>` : `<a href="${esc(ask(title))}">Ask or report an error</a>`);
// the box behind the logo in the bar
const WHO = `<p class="note">Created and taught by</p><p><b><a href="${site.who.links[0][1]}">${site.who.name}</a></b><br>${site.who.title}<br>${site.who.lab}<br>${site.who.unit}<br>${site.who.college} · ${site.affiliation}</p><p class="note">${esc(site.who.courses)}</p><ul>${site.who.links.map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul>`;
const FOOT = root => `<footer class="site"><span>${site.name}. ${site.author}, ${site.affiliation}.</span><span>${LICENSE} <a href="${root}about.html">About, status and citing</a> · <a href="${site.repo}">Source</a> · ${report('Question')} · <a href="${site.repo}/blob/${site.branch}/THIRD-PARTY.md">Third-party parts</a></span></footer>`;

/* ---------- assets: named with a hash in the address, so that a new version is never mixed with an old one ---------- */
const assets = {};
function asset(name, data) { write('assets/' + name, data); return (assets[name] = `assets/${name}?v=${hash(data)}`); }
const node = js => js.split('\n').filter(l => !/module\.exports/.test(l)).join('\n');
function script(name, files) { const js = files.map(f => node(rd(f))).join('\n'); new vm.Script(js, { filename: name }); return asset(name, js); }
function fonts() {
  const dir = path.join(ROOT, 'node_modules/@fontsource-variable'), out = [];
  for (const [fam, slug, sets] of [['Source Serif 4', 'source-serif-4', { normal: ['latin', 'latin-ext', 'greek'], italic: ['latin', 'greek'] }], ['Source Sans 3', 'source-sans-3', { normal: ['latin', 'latin-ext', 'greek'], italic: ['latin'] }]])
    for (const style in sets) { const css = fs.readFileSync(path.join(dir, slug, style === 'italic' ? 'wght-italic.css' : 'wght.css'), 'utf8');
      for (const set of sets[style]) { const file = `${slug}-${set}-wght-${style}.woff2`, i = css.indexOf(file), r = /unicode-range:\s*([^;]+);/.exec(css.slice(i))[1], a = asset(file, fs.readFileSync(path.join(dir, slug, 'files', file))); out.push(`@font-face{font-family:"${fam}";font-style:${style};font-display:swap;font-weight:200 900;src:url(${a.replace('assets/', '')}) format("woff2");unicode-range:${r}}`); } }
  return out.join('\n');
}

/* ---------- finding the way: themes, the menu, the line that says where a page is, and the words for the search ---------- */
// a part belongs to a theme (its group), and a theme has the color --t1 ... --t4 (class t1 ... t4)
// the page with the key equations of a section; its id is not the same in every section
const keysOf = S => { const m = /<section class="page[^"]*" id="([\w-]+)" data-title="Key equations/.exec(rd(`src/sections/${S.slug}/section.html`)); if (!m) throw new Error(S.slug + ': no page with the key equations'); return m[1]; };
const themes = site.themes.map((g, i) => ({ ...g, cls: 't' + (i + 1), parts: site.parts.filter(p => p.group === g.name) })), themeOf = p => themes.find(g => g.name === p.group), partOf = P => (P.part ? site.parts.find(p => p.n === P.part) : sections.find(s => s.slug === P.section).part);
if (themes.reduce((n, g) => n + g.parts.length, 0) !== site.parts.length) throw new Error('a part has a group that is not in themes');
const plays = site.playgrounds.map(P => ({ ...P, of: partOf(P) })).sort((a, b) => a.of.n - b.of.n);
const PROGRESS = 'src/shared/progress.js', NAV = ['src/shared/find.js', 'src/shared/nav.js', 'src/shared/theme.js'], words = [];
// what a reader may expect of a section. "checked" is the rule; site.json names the others
const STATUS = { reviewed: ['Reviewed', `Read in full by ${site.author}.`], checked: ['Checked by calculation', `Results in its text were calculated a second time with separate code.`], preview: ['Research preview', `Its numbers were checked by calculation. It describes recent research, in part from abstracts, or uses small simulations made for this site.`] };
const PARTLY = /only the abstract|automatic summar|read only as/i;
const statusOf = S => { const k = S.status || 'checked'; if (!STATUS[k]) throw new Error(`${S.slug}: unknown status ${k}`);
  // a section that rests on papers which were read only in part is a preview, until Kursat Kara has reviewed it
  if (!S.begin && k === 'checked' && PARTLY.test(rd(`src/sections/${S.slug}/section.html`))) throw new Error(`${S.slug}: says that a paper was read only as an abstract or a summary, so its status in site.json has to be "preview"`); return k; };
// The time that a section takes, without the pages for graduate students if the section is for undergraduates: 130 words a minute, 8 seconds
// for an expression in the text, 90 for one on its own line, and 10 minutes for a problem. Rounded to half hours.
const hours = S => { if (S.hours) return S.hours; const src = rd(`src/sections/${S.slug}/section.html`).replace(/<!--[\s\S]*?-->/g, ''), grad = /^Graduate/.test(S.level), probs = JSON.parse(rd(`src/sections/${S.slug}/practice.json`)); let s = 600 * probs.length;
  for (const [, id, h] of src.matchAll(/<section class="page[^"]*" id="([\w-]+)"[^>]*>([\s\S]*?)<\/section>/g)) { if (/Key equations/.test(h) || (!grad && /eyebrow">Graduate/.test(h))) continue; s += h.replace(/\\\(.*?\\\)|\\\[[\s\S]*?\\\]|<[^>]+>|\{\{[^}]*\}\}/g, ' ').split(/\s+/).filter(Boolean).length / 130 * 60 + 8 * (h.match(/\\\(/g) || []).length + 90 * (h.match(/\\\[|\{\{eq:/g) || []).length; }
  S.problems = probs.length; return (S.hours = Math.max(1, Math.round(s / 1800) / 2)); };
const span = h => `${Math.floor(h)}${h % 1 ? '½' : ''} hour${h > 1 ? 's' : ''}`, tally = S => `<span class="tally" data-progress="${S.slug}" data-of="${(hours(S), S.problems)}" hidden></span>`;
// the ideas in "Before you start" that have a section of their own: src/prerequisites.json. The links are left out of the PDFs
// or, with an address start/<slug>, a page of "Start here" or a bridge. pageOf("slug#page") = [address of the page, title of its section], and it stops the build when there is none
const pageOf = (u, who) => { const [k, h] = u.split('#'), st = k.startsWith('start/'), s = k.replace('start/', ''), S = (st ? [...site.start, ...site.bridges] : sections).find(q => q.slug === s); if (!S || (h && !rd(st ? `src/start/${s}.html` : `src/sections/${s}/section.html`).includes(`id="${h}"`))) throw new Error(`${who}: no ${u}`); return [`${st ? 'start' : 'learn'}/${s}.html${h ? '#' + h : ''}`, S.title]; };
const BEFORE = JSON.parse(rd('src/prerequisites.json'));
for (const [k, l] of Object.entries(BEFORE)) for (const u of [k, ...Object.values(l)]) pageOf(u, 'prerequisites.json');
const MODELS = JSON.parse(rd('src/models/rows.json'));      // the page "Which model may I use?"
const trail = (l, side) => `<nav class="crumb" aria-label="You are here"><ol>${l.map(([t, u, c]) => `<li${c ? ` class="${c}"` : ''}>${u ? `<a href="${u}">${t}</a>` : `<span aria-current="page">${t}</span>`}</li>`).join('')}</ol>${side || ''}</nav>`;
const step = (q, what, cls) => (q ? `<a class="${cls}" href="${q.url}"><small>${what}</small>${q.title}</a>` : '<span></span>');
// how to cite one section, and the same facts for search engines
const citation = (S, out) => { const u = site.base + out, year = site.version[1].slice(0, 4), [first, ...rest] = site.author.split(' ').reverse(), key = S.slug.replace(/-/g, ''), ld = { '@context': 'https://schema.org', '@type': 'LearningResource', name: S.title, description: S.summary, url: u, inLanguage: 'en', learningResourceType: 'lesson', educationalLevel: S.level || 'Introductory', version: site.version[0], author: { '@type': 'Person', name: site.author, affiliation: { '@type': 'Organization', name: site.affiliation } }, isPartOf: { '@type': 'WebSite', name: site.name, url: site.base }, license: 'https://creativecommons.org/licenses/by/4.0/', isAccessibleForFree: true };
  return `<details class="cite"><summary>Cite this section</summary><p>${first}, ${rest.reverse().join(' ')}. “${S.title}.” In <i>${site.name}</i>, version ${site.version[0]}, ${year}. ${u}</p><p>Add the day on which you read it: the site changes between versions.</p><pre tabindex="0" aria-label="BibTeX entry">@misc{oa-${key},\n  author = {${first}, ${rest.join(' ')}},\n  title  = {${S.title}},\n  note   = {In: ${site.name}, version ${site.version[0]}},\n  year   = {${year}},\n  url    = {${u}}\n}</pre></details><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`; };
const beside = (a, b, label) => `<nav class="beside" aria-label="${label}">${step(a, 'Previous', 'was')}${step(b, 'Next', 'next')}</nav>`;
const sitemap = root => themes.map(g => `<div class="${g.cls}"><p><a href="${root}index.html#theme-${g.cls}">${g.name}</a></p><ul>${g.parts.map(p => `<li><a href="${root}index.html#part-${p.n}" data-part="${p.n}">${p.title}</a></li>`).join('')}</ul></div>`).join('');
// [title, address, kind, where, theme, more words]
function searchIndex() {
  const plain = t => String(t).replace(/<[^>]+>/g, '').replace(/\\[()]/g, '').replace(/&amp;/g, '&'), l = site.parts.map(p => [p.title, `index.html#part-${p.n}`, 'Topic', p.group, themeOf(p).cls, p.summary]);
  for (const S of sections) l.push([S.title, `learn/${S.slug}.html`, 'Section', S.part.title, themeOf(S.part).cls, S.summary]);
  for (const P of plays) l.push([P.title, `playgrounds/${P.slug}.html`, 'Playground', P.of.title, themeOf(P.of).cls, P.summary]);
  for (const P of site.paths) l.push([P.title, `paths/${P.slug}.html`, 'Path', '', '', P.summary]); for (const R of reviews) l.push([R.title, `paths/${R.slug}.html`, 'Review', R.path.short, '', R.summary]); for (const [t, u, d] of site.tools) l.push([t, u, /^Colab/.test(t) ? 'Notebook' : 'Tool', '', '', d]);
  const named = new Set(site.tools.map(t => t[1])); for (const S of sections) if (!named.has(colab(S.notebook))) l.push([`Colab notebook: ${S.title}`, colab(S.notebook), 'Notebook', '', '', S.summary]);
  begins.forEach(P => l.push([P.title, `start/${P.slug}.html`, 'Start here', '', '', P.summary]));
  // the words of the pages, loaded after the titles; and what readers call things, with the page that explains them
  const text = {}, words_of = h => h.replace(/\\\[[\s\S]*?\\\]|\\\(.*?\\\)|\{\{[^}]*\}\}/g, ' … ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/(\s*…)+/g, ' …').replace(/\s+/g, ' ').trim(); for (const P of begins) text[`start/${P.slug}.html`] = words_of(rd(`src/start/${P.slug}.html`)); text['models.html'] = words_of(MODELS.rows.map(r => ['ask', 'model', 'needs', 'range', 'not', 'error', 'next'].map(k => r[k]).join(' ')).join(' ')); for (const S of sections) for (const [, id, h] of rd(`src/sections/${S.slug}/section.html`).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<section class="page[^"]*" id="([\w-]+)"[^>]*>([\s\S]*?)<\/section>/g)) if (!/^n-(practice|questions|judge)/.test(id) && !/Key equations/.test(h)) text[`learn/${S.slug}.html#${id}`] = words_of(h);
  for (const S of sections) words.push([S.title, `learn/${S.slug}.html#n-idea`, 'Page', S.part.title, themeOf(S.part).cls, '']);
  assets.words = asset('search-text.js', 'window.OATEXT=' + JSON.stringify(text).replace(/</g, '\\u003c') + ';\n');
  const terms = JSON.parse(rd('src/terms.json')).map(t => { if (/^start\//.test(t.at)) return [t.term, pageOf(t.at, 'terms.json')[0], 'Definition', 'Start here', '', t.says, t.also]; if (/^models(#units)?$/.test(t.at)) return [t.term, t.at.replace('models', 'models.html'), 'Definition', 'Reference', '', t.says, t.also]; const [slug, h] = t.at.split('#'), S = sections.find(q => q.slug === slug); if (!S) throw new Error('terms.json: no section ' + slug); return [t.term, `learn/${slug}.html${h ? '#' + h : ''}`, 'Definition', S.title, themeOf(S.part).cls, t.says, t.also]; });
  return asset('search.js', 'window.OASEARCH=' + JSON.stringify([...terms, ...[...l, ...words].map(r => r.map(plain))]).replace(/</g, '\\u003c') + ';\n');
}

/* ---------- a page around its content ---------- */
function shell(o) {
  const root = o.root || '../'.repeat(o.out.split('/').length - 1);
  return fill(rd('src/templates/page.html'), { ...site, root, title: esc(o.title), description: esc(o.description), url: site.base + (o.out === 'index.html' ? '' : o.out), image: o.image, bodyclass: o.body ? ` class="${o.body}"` : '',
    styles: o.styles.map(s => `<link rel="stylesheet" href="${root}${s}">`).join('\n'), part: o.part ? ` data-part="${o.part}"` : '', here: o.here || '', ask: TALK ? ` data-panel="${root}${assets['ask.js']}"` : '', search: assets['search.js'], words: assets.words, sitemap: sitemap(root), menu: site.menu.map(([t, u]) => `<a href="${root}${u}"${t === o.here ? ' aria-current="true"' : ''}>${t}</a>`).join(''), controls: o.controls || '', logo: assets['osu-logo.png'], who_box: WHO, looks: Object.entries(JSON.parse(rd('src/looks.json'))).map(([k, v]) => `<button type="button" data-look="${k}" data-lines="${v.lines}" aria-pressed="false"><i style="background:${v.l.paper};--b:${v.l.bar};--a:${v.l.accent}"></i>${v.name}</button>`).join(''), look_notes: o.notes ? rd('src/templates/look-notes.html') : '', main: o.main, scripts: [assets['look.js'], ...o.scripts].map(s => `<script src="${root}${s}"></script>`).join('\n') });
}

// questions with a reply to every choice, for quiz.js: [{ ask, choices: [{ text, reply, right }] }]
const quiz = (l, mark = () => '') => l.map((q, i) => { if (q.choices.filter(c => c.right).length !== 1) throw new Error(`"${q.ask}" needs one right choice`); return `<div class="quiz"${mark(q.ask)}><p><b>${i + 1}</b> ${q.ask}</p><div class="picks" role="group" aria-label="Choices for question ${i + 1}">${q.choices.map(c => `<button type="button" aria-pressed="false"${c.right ? ' data-right' : ''}>${c.text}</button><template>${c.reply}</template>`).join('')}</div><p class="rep" role="status"></p></div>`; }).join('\n');

/* ---------- a section ---------- */
// the sections "Start here" and the bridges, which are made in the same way, their folder on the site, and the name under which marks and progress are kept
const begins = [...site.start.map(P => ({ ...P, begin: true })), ...site.bridges.map(P => ({ ...P, begin: true, bridge: true }))], folder = S => (S.review ? 'paths' : S.begin ? 'start' : 'learn'), keyOf = S => (S.begin && !S.review ? 'start-' : '') + S.slug;
// the review of a path: mixed problems and an equation sheet, made like the sections "Start here" from src/reviews/<slug>/, with problems
const dirOf = S => (S.review ? `src/reviews/${S.slug}/` : S.begin ? 'src/start/' : `src/sections/${S.slug}/`);
const reviews = site.paths.filter(P => P.review).map(P => { const S = { ...P.review, path: P, review: true, begin: true }; S.problems = JSON.parse(rd(dirOf(S) + 'practice.json')).length; S.hours = Math.round(S.problems / 3) / 2; return S; });
// its shared scripts, its own list of figures and its numbers. S.scripts names shared scripts beyond airfoil.js and fig.js
const LIBS = { 'airfoil.js': 'AF', 'boundary.js': 'BL', 'stability.js': 'TS', 'potential.js': 'PF', 'viscous.js': 'VI', 'polars.js': 'POLARS', 'gas.js': 'GAS', 'wing.js': 'WG', 'atmosphere.js': 'ATM', 'numerics.js': 'NU', 'wake.js': 'WAKE', 'ladson.js': 'LADSON', 'pressures.js': 'PRES', 'entry.js': 'ENTRY', 'sensors.js': 'SENS', 'gauss.js': 'GP', 'glide.js': 'GLIDE', 'unsteady.js': 'UN', 'sound.js': 'SN', 'control.js': 'CT', 'bayes.js': 'BAYES', 'sindy.js': 'SINDY', 'onset.js': 'ONSET', 'net.js': 'NET', 'code.js': 'CODE', 'hyper.js': 'HYP', 'mack.js': 'MACK', 'growth.js': 'GROWTH', 'waves.js': 'WAVES', 'rotor.js': 'ROTOR', 'turb.js': 'TURB', 'hit.js': 'HIT', 'channel.js': 'CHAN', 'drone.js': 'DRONE', 'mlp.js': 'MLP', 'surrogates.js': 'SURR', 'pinn.js': 'PINN', 'walls.js': 'WALLS', 'schemes.js': 'SCHEMES', 'trust.js': 'TRUST', 'ship.js': 'SHIP', 'wind.js': 'WIND', 'windles.js': 'WLES', 'modes.js': 'MODES', 'nose.js': 'NOSE', 'operator-data.js': 'OPDATA', 'operator.js': 'OPER', 'closure.js': 'CLO', 'adjoint.js': 'ADJ', 'assim.js': 'DA', 'agent.js': 'AG', 'porous.js': 'POROUS', 'quiet.js': 'QUIET', 'bluff.js': 'BLUFF', 'blockles.js': 'BLES', 'inles.js': 'INLES', 'streets.js': 'STREETS', 'urban.js': 'URBAN', 'town.js': 'TOWN', 'qubits.js': 'QC' }, loaded = {};
function load(S) {
  if (loaded[S.slug]) return loaded[S.slug]; const dir = dirOf(S), box = { module: {}, Math }; vm.runInNewContext(rd('src/shared/fig.js'), box);
  const L = { FIG: box.module.exports }; for (const f of ['airfoil.js', ...(S.scripts || [])]) L[LIBS[f]] = require('../src/shared/' + f);
  if (!S.review) vm.runInNewContext(rd(dir + 'figures.js'), { ...L, Math, console, isFinite, Object, Array, Number, Float64Array, Map }); return (loaded[S.slug] = { ...L, v: require('../' + dir + 'numbers.js')(L) });
}
// A section "Start here" (S.begin) is made in the same way from src/start/, without slides, problems, a notebook and a playground.
function section(S, set) {
  const B = S.begin, R = S.review, dir = dirOf(S), { FIG, v } = B ? { FIG: null, v: B.v } : load(S), eqs = R ? {} : JSON.parse(rd(dir + 'equations.json')), probs = B && !R ? [] : JSON.parse(rd(dir + 'practice.json')), out = `${folder(S)}/${S.slug}.html`, live = site.base + out;
  const pick = (o, k, what) => { if (!(k in o)) throw new Error(`${S.slug}: unknown ${what} "${k}"`); return o[k]; }, val = t => t.replace(/\{\{v:([^}]+)\}\}/g, (m, k) => pick(v, k, 'number'));
  let src = rd(dir + (B && !R ? S.slug + '.html' : 'section.html')).replace(/<!--[\s\S]*?-->/g, '');
  // every block gets a name made from its source text, to which the marks on it are tied; the same text twice on a page gets a, b, ...
  const seen = {}, named = (page, text) => { const h = hash(text.replace(/\s+/g, ' ').trim(), 7), k = page + h, n = (seen[k] = (seen[k] || 0) + 1); return n > 1 ? h + '-' + n : h; };
  const number = {}; let count = 0; for (const [, k] of src.matchAll(/\{\{eq:([\w-]+)\}\}/g)) if (!number[k]) { pick(eqs, k, 'equation'); number[k] = ++count; }
  const eq = (k, no, b) => `<div class="eq" data-b="${b}">\\[ ${pick(eqs, k, 'equation')} \\]${no ? `<span class="no">(${number[k]})</span>` : ''}</div>`;
  function figure(k, b) {
    if (B) return pick(B.fig, k, 'figure').replace('<figure>', `<figure data-b="${b}">`);
    const d = pick(FIG.list, k, 'figure'), s = FIG.initial(k), url = d.specs && `<p class="online">Change the values at <a href="${live}">${live.replace('https://', '')}</a></p>`;
    return `<figure data-fig="${k}" data-b="${b}"><svg viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${esc(d.label)}">${FIG.svg(k, s)}</svg>${d.specs ? `<div class="rail">${url}</div>` : ''}</figure>`;
  }
  const dialogs = [], more = R ? null : B ? { questions: B.questions[S.slug] } : has(dir + 'concepts.json') ? JSON.parse(rd(dir + 'concepts.json')) : null; // answers to "Try this": a list, or a list of lists when the section has several such pages, in their order
  const tries = !more || !more.try ? [] : Array.isArray(more.try[0]) ? more.try : [more.try]; let tried = 0; tries.forEach((l, i) => dialogs.push(`<template id="try${i || ''}"><ol>${l.map(t => `<li>${t}</li>`).join('')}</ol></template>`));
  function problem(n, name) {
    const p = pick(probs, n - 1, 'problem');
    dialogs.push(`<template id="hints${n}">${p.hints.map(h => `<p>${h}</p>`).join('')}</template><template id="sol${n}">${p.solution}${p.uses ? usesOf(p) : ''}</template>`);
    return `<article class="prob" id="p${n}" data-n="${n}" data-b="${name('prob' + p.title)}"><h3><a href="#p${n}" title="The address of this problem"><span>${n}</span></a> ${p.title}${(p.level && p.level !== 'design') || p.graduate ? ` <small class="note">${[p.level, p.graduate && 'graduate'].filter(Boolean).join(', ')}</small>` : ''}</h3>${p.text}<div class="ans" data-b="${name('ans' + p.title)}">${p.parts.map((q, i) => `<label for="p${n}-${i}">${q.label} = <input id="p${n}-${i}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-a="${q.ans}" data-tol="${q.tol}" data-unit="${esc((q.unit || '').replace(/\\[()]/g, '').replace(/\\cdot/g, '·').replace(/[{}]/g, ''))}"> ${q.unit}</label>`).join('')}<button type="button" class="btn go">Check</button><button type="button" class="btn hint">Hint</button><button type="button" class="btn sol">Solution</button></div><p class="fb" role="status"></p><div class="lines" data-b="${name('lines' + p.title)}">${RULES}</div></article>`;
  }
  // in a review the sections are named only in the solution, because the choice of the method is part of the problem
  const usesOf = p => `<p class="note"><b>Sections used:</b> ${p.uses.map(k => { const [s, h] = k.split('#'), q = sections.find(q => q.slug === s); if (!q || !S.path.steps.some(t => t.sections.includes(s)) || !rd(`src/sections/${s}/section.html`).includes(`id="${h}"`)) throw new Error(`${S.slug}: no ${k}`); return `<a class="inl" href="../learn/${s}.html#${h}">${q.title}</a>`; }).join(', ')}.</p>`;
  // a page of the equation sheet, from sheet.json: groups of [section:equation, the condition under which it holds]. The TeX is that of the section
  const sheet = (n, name) => JSON.parse(rd(dir + 'sheet.json'))[n - 1].map(c => `<div>${c.map(g => `<h3>${g.title}</h3>${g.rows.map(([k, when]) => { const [s, e] = k.split(':'), q = sections.find(q => q.slug === s); if (!q) throw new Error(`${S.slug}: no section ${s}`); const tex = pick(JSON.parse(rd(dirOf(q) + 'equations.json')), e, `equation of ${s}`); return `<div class="row"><div class="eq" data-b="${name('sheet' + k)}">\\[ ${tex} \\]</div><p class="when" data-b="${name('when' + k)}">${when} <a href="../learn/${s}.html#${keysOf(q)}" aria-label="Symbols and more: ${q.title}">Symbols</a></p></div>`; }).join('')}`).join('')}</div>`).join('');
  // the numbers of equations, also in the hints and solutions
  const refs = t => t.replace(/\{\{ref:([\w-]+)\}\}/g, (m, k) => `(${pick(number, k, 'equation number')})`);
  const pages = [];
  for (const [, cls, id, title, inner] of src.matchAll(/<section class="((?:page|slide)[^"]*)" id="([\w-]+)" data-title="([^"]*)">([\s\S]*?)<\/section>/g)) {
    const name = t => named(id, t);
    let h = inner.replace(/<(p|h[1-3]|li|table|dl)\b([^>]*)>/g, (m, tag, rest, i) => `<${tag}${rest} data-b="${name(tag + inner.slice(i, inner.indexOf(`</${tag}>`, i)))}">`)
      .replace(/<div class="(eq|key|lines|space[^"]*)">/g, (m, c, i, all) => `<div class="${c}" data-b="${name(c + all.slice(i, all.indexOf('</div>', i)).replace(/ data-b="[^"]*"/g, ''))}">`);
    h = refs(h.replace(/\{\{(eq|tex|fig|prob):([\w-]+)\}\}/g, (m, t, k) => (t === 'fig' ? figure(k, name('fig' + k)) : t === 'prob' ? problem(+k, name) : eq(k, t === 'eq', name('eq' + k))))).replace(/\{\{sheet:(\d)\}\}/g, (m, k) => sheet(+k, name)).replace(/\{\{notebook\}\}/g, () => colab(S.notebook)).replace('{{more}}', () => B.more(S)).replace('{{questions}}', () => quiz(more.questions, t => ` data-b="${name('ask' + t)}"`)).replace('{{judge}}', () => quiz(more.judge, t => ` data-b="${name('judge' + t)}"`));
    if (more && more.photo) h = h.replace('{{photo}}', () => { const q = more.photo, src = asset(`photo-${S.slug}.jpg`, fs.readFileSync(path.join(ROOT, `src/photos/${S.slug}.jpg`))); return `<figure class="photo" data-b="${name('photo')}"><img src="../${src}" alt="${esc(q.alt)}"><figcaption class="note">${q.credit}</figcaption></figure>${q.text}<p class="problem">${q.ask}</p>`; });
    if (tried < tries.length && />Try this<\/h3>/.test(h)) { const list = /^\s*<[ou]l[^>]*>([\s\S]*?)<\/[ou]l>/.exec(h.split('>Try this</h3>')[1]), asks = list && list[1].split('<li').length - 1; if (list && asks !== tries[tried].length) throw new Error(`${S.slug}: ${asks} prompts and ${tries[tried].length} answers on ${id}`); h = h.replace('>Try this</h3>', `>Try this <button type="button" class="btn" id="bTry${tried || ''}">Answers</button></h3>`); tried++; }
    h = h.replace(/(<div class="lines"[^>]*>(?:<span>[^<]*<\/span>)?)(?=<\/div>)/g, '$1' + RULES);
    const need = BEFORE[S.slug]; if (id === 'n-idea' && need) h = h.replace(/(<dt>Before you start<\/dt><dd>)([\s\S]*?)(<\/dd>)/, (m, a, t, b) => { for (const k in need) { if (t.split(k).length !== 2) throw new Error(`${S.slug}: "${k}" is not once in what comes before`); t = t.replace(k, `<a class="need" href="${need[k].replace(/^(start\/)?([\w-]+)/, (m, a, s) => (a ? '../start/' : '') + s + '.html')}">${k}</a>`); } return a + t + b; });
    pages.push({ cls, id, title, slide: cls.startsWith('slide'), html: val(h) });
  }
  if (tried !== tries.length) throw new Error(`${S.slug}: more lists of answers than pages with "Try this"`);
  const notes = pages.filter(p => !p.slide), slides = pages.filter(p => p.slide), ids = new Set(pages.map(p => p.id)); if (ids.size !== pages.length) throw new Error(S.slug + ': two pages have the same id');
  const wrap = l => l.map((p, i) => `<div class="sheet"><section class="${p.cls}" id="${p.id}" aria-label="${esc(p.title)}">${p.html}${p.slide ? `<span class="sno">${i + 1}</span>` : `<p class="pfoot"><span>${S.title} · ${site.name}</span><span>${i + 1}</span></p>`}</section></div>`).join('\n');
  const toc = l => l.map(p => `<li><a href="#${p.id}">${p.title}</a></li>`).join('');
  // from a page to the slide on the same subject, and back
  const near = {}; if (slides.length) pages.forEach((p, i) => { const other = q => q.slide !== p.slide; near[p.id] = ((p.slide ? pages.slice(0, i).reverse().find(other) : pages.slice(i, pages.length).slice(1, 2).find(other) || pages.slice(0, i).reverse().find(other)) || pages.find(other)).id; });
  const js = script(B && !R ? 'start.js' : `${S.slug}.js`, [...(B ? [] : ['src/shared/airfoil.js', ...(S.scripts || []).map(f => 'src/shared/' + f), 'src/shared/fig.js', dir + 'figures.js']), 'src/shared/ink-shapes.js', 'src/shared/ink.js', 'src/shared/export.js', 'src/shared/insert.js', PROGRESS, 'src/shared/answer.js', 'src/shared/reader.js', ...(more ? ['src/shared/quiz.js'] : []), ...NAV]);
  const stamp = f => (has('docs/' + f) ? '?v=' + hash(fs.readFileSync(path.join(OUT, f))) : ''), pdf = k => `${S.slug}-${k}.pdf`, map = `assets/${keyOf(S)}.map.json`;
  const data = { slug: keyOf(S), title: S.title, near, pdf: Object.fromEntries((B ? ['notes'] : ['notes', 'slides']).map(k => [k, pdf(k) + stamp(`${folder(S)}/${pdf(k)}`)])), map: '../' + map + stamp(map), lib: '../' + assets['pdf-lib.min.js'], tools: { aero: '../' + assets['aero.js'], eq: '../' + assets['eq.js'], mathjax: '../' + assets['mathjax.js'] } };
  const controls = `<button type="button" class="btn" id="bContents" aria-expanded="false" aria-controls="drawer">Contents</button>${slides.length ? '<div class="seg" role="group" aria-label="View"><button type="button" class="btn" id="vNotes" aria-pressed="true">Notes</button><button type="button" class="btn" id="vSlides" aria-pressed="false">Slides</button></div>' : ''}<div class="seg" id="zoomer" role="group" aria-label="Size"><button type="button" class="btn" id="zOut" aria-label="Smaller">−</button><button type="button" class="btn" id="zIn" aria-label="Larger">+</button></div>`;
  // the sections before and after it in the same part, or in "Start here"
  const row = begins.filter(q => !q.bridge === !S.bridge), l = R ? [S] : B ? row : S.part.sections, i = l.findIndex(q => q.slug === S.slug), inPart = [[l[i - 1], 'Before'], [l[i + 1], 'Next']].filter(([q]) => q).map(([q, t]) => `<li><a href="${q.slug}.html">${t} in this topic: ${q.title}</a></li>`).join('');
  const last = R && sections.find(q => q.slug === S.path.steps.flatMap(t => t.sections).pop()), g = B ? null : themeOf(S.part), all = R ? [{ title: last.title, url: `../learn/${last.slug}.html` }, S, { title: S.path.title, url: S.path.slug + '.html' }] : (B ? row : sections).map(q => ({ title: q.title, url: q.slug + '.html' })), k = R ? 1 : (B ? row : sections).indexOf(S), crumb = R ? trail([['Home', '../index.html'], ['Paths', '../index.html#paths'], [S.path.short, S.path.slug + '.html'], ['Review']]) : trail([['Home', '../index.html'], ...(S.bridge ? [['Bridges', '../index.html#bridges']] : B ? [['Start here', begins[0].slug + '.html']] : [[g.name, `../index.html#theme-${g.cls}`, g.cls], [S.part.title, `../index.html#part-${S.part.n}`]]), [S.title]], `<span class="count">${S.bridge ? 'Bridge' : 'Section'} ${i + 1} of ${l.length}</span>`);
  // its place in the courses: said on the page itself, because the section before and after in a course is often in another part
  const inPath = B ? [] : site.paths.flatMap(P => { const l = P.steps.flatMap(q => q.sections), k = l.indexOf(S.slug); if (k < 0) return []; const to = (s, t) => (s ? `${t}: <a class="inl" href="${s}.html">${sections.find(q => q.slug === s).title}</a>` : ''), next = l[k + 1] ? to(l[k + 1], 'Next') : `This is the last step. ${P.review ? `After it: <a class="inl" href="../paths/${P.review.slug}.html">${P.review.title}</a>` : `<a class="inl" href="../paths/${P.slug}.html">Back to the path</a>`}`; return [{ line: `<p class="inpath" data-path="${P.slug}"><b>In the <a class="inl" href="../paths/${P.slug}.html">${P.short} path</a></b>, step ${k + 1} of ${l.length}. ${[to(l[k - 1], 'Before'), next].filter(Boolean).join(' · ')}</p>`, item: l[k + 1] ? `<li><a href="${l[k + 1]}.html">Next in the ${P.short} path: ${sections.find(q => q.slug === l[k + 1]).title}</a></li>` : P.review ? `<li><a href="../paths/${P.review.slug}.html">${P.review.title}</a></li>` : '' }]; });
  const goOn = `${B ? '' : `<li><a href="#n-practice1">Practice problems</a></li><li><a href="../playgrounds/${S.playground}.html">Playground</a></li><li><a href="${colab(S.notebook)}">Colab notebook</a></li>`}<li><a href="${pdf('notes')}">Notes as a PDF, without marks</a></li>${B ? '' : `<li><a href="${pdf('slides')}">Slides as a PDF, without marks</a></li>`}`;
  const main = fill(rd('src/templates/section.html'), { ...S, crumb, steps: beside(all[k - 1], all[k + 1] || (B && !S.bridge && { title: site.paths[0].title, url: `../paths/${site.paths[0].slug}.html` }), 'Sections before and after'), go_on: goOn + inPath.map(q => q.item).join('') + inPart, cite: citation(S, out), in_path: S.bridge ? `<p class="inpath"><b>Used by</b> ${users(S, '../')}.</p>` : B && !R ? `<p class="inpath"><b>Bridges</b>, for later: ${site.bridges.map(q => `<a class="inl" href="${q.slug}.html">${q.title}</a>`).join(' · ')}. Each of them prepares some sections, which link to it.</p>` : inPath.map(q => q.line).join('\n'), ask: report(S.title), state: `<p class="state"><span>${R ? `${S.problems} problems, about ${span(S.hours)}` : S.bridge ? 'A bridge: basics that some sections need' : B ? 'For readers new to aerodynamics' : `About ${span(hours(S))} with practice`}</span><span>By ${site.author}, ${site.affiliation}</span><a href="../about.html#status" title="${esc(STATUS[statusOf(S)][1])}">${STATUS[statusOf(S)][0]}</a>${report(S.title)}${B && !R ? '' : tally(S)}</p>`, license: LICENSE, notes: wrap(notes), slides: wrap(slides), notes_toc: toc(notes), slides_toc: toc(slides), dialogs: val(refs(dialogs.join('\n'))), data: JSON.stringify(data).replace(/</g, '\\u003c') });
  let html = shell({ out, notes: true, title: `${S.title} · ${site.name}`, description: B ? S.summary : `${S.summary} ${S.level}. Notes, slides, problems with solutions, a playground and a notebook.`, image: R ? site.cover + '-preview.png' : B ? 'home-preview.png' : S.slug + '-preview.png', body: B ? 'reader begin' : 'reader', here: R ? 'Paths' : B ? 'Start here' : 'Topics', part: B ? 0 : S.part.n, styles: [assets.style, set.css], controls, main, scripts: [js] });
  const left = /\{\{[^}]*\}\}/.exec(html); if (left) throw new Error(`${S.slug}: ${left[0]} was not filled in`);
  write(out, set(html, S.slug)); return { out, notes: notes.length, slides: slides.length };
}

/* ---------- the sections "Start here" ---------- */
// the sections whose line "Before you start" leads to this bridge
const users = (P, root = '') => sections.filter(S => Object.values(BEFORE[S.slug] || {}).some(u => u.split('#')[0] === 'start/' + P.slug)).map(S => `<a class="inl" href="${root}learn/${S.slug}.html">${S.title}</a>`).join(', ');
function start(set) {
  const { FIG, AF } = load(sections.find(S => S.slug === 'airfoil-shapes-and-forces')), { v, fig } = require('../src/start/start.js')({ AF, FIG, FORCE: FIG.forces.FORCE }), bridges = require('../src/start/bridges.js')({ FIG }), questions = JSON.parse(rd('src/start/questions.json'));
  const more = P => `The full treatment: ${P.more.map(k => { const [u, t] = pageOf(k, 'start'); return `<a class="inl" href="../${u}">${t}</a>`; }).join(', ')}.`;
  for (const S of begins) { S.begin = S.bridge ? { ...bridges, questions, more } : { v, fig, questions, more }; const r = section(S, set); console.log(r.out, r.notes, 'pages'); }
}

/* ---------- playgrounds and the home page ---------- */
// What stands under the figure as text comes from the figure itself, made here once with its first values. src/playgrounds/text.json adds, for every
// playground, what its model line leaves out (missing) and what its results were compared with on this site (compared).
const TEXT = JSON.parse(rd('src/playgrounds/text.json')), minus = x => String(x).replace('-', '−');
const loadPlay = P => { const box = { console, Math, performance, atob, btoa }; box.window = box; vm.createContext(box); return vm.runInContext(['src/shared/figures.js', 'src/shared/airfoil.js', ...(P.scripts || []).map(f => 'src/shared/' + f), `src/playgrounds/${P.slug}/figure.js`].map(f => node(rd(f))).join('\n') + '\n;Play;', box); };
function firstCase(P) {
  const Play = loadPlay(P), g = Play.list[0], b = Play.build(g.id, {}, null, []), w = Play.words, t = TEXT[P.slug]; if (!t || !t.missing || !t.compared) throw new Error(`playgrounds/text.json: nothing on ${P.slug}`); if (!b.model || !b.facts.length || b.warn.some(q => /NaN|undefined/.test(q))) throw new Error(`${P.slug}: no model line or no results`);
  const written = x => (typeof x === 'boolean' ? (x ? 'yes' : 'no') : typeof x === 'number' ? minus(+x.toFixed(3)) : w(x)), span = p => (p.lo != null ? `${minus(p.lo)} to ${minus(p.hi)}` : p.of ? p.of.map(w).join(', ') : p.text ? '4 or 5 digits' : 'yes, no'), refs = s => w(s).replace(/\[\[([^|\]]+)\|([\w-]+)(#[\w-]+)?\]\]/g, (m, a, k, h) => { if (!sections.some(q => q.slug === k) || (h && !rd(`src/sections/${k}/section.html`).includes(`id="${h.slice(1)}"`))) throw new Error(`playgrounds/text.json: no ${k}${h || ''}`); return `<a class="inl" href="../learn/${k}.html${h || ''}">${a}</a>`; });
  return { note: w(b.note), model: w(b.model), missing: refs(t.missing), compared: refs(t.compared), values: g.params.filter(p => !p.hidden).map(p => `<tr><th scope="row">${w(p.label)}</th><td>${written(p.v)}</td><td class="now" data-is="${p.name}" hidden></td><td>${span(p)}</td></tr>`).join(''), results: b.facts.map(([k, x]) => `<tr data-name="${esc(k.trim())}"><th scope="row">${w(k.trim())}</th><td>${w(x)}</td><td class="now" hidden></td></tr>`).join('') };
}
function playground(P) {
  const S = sections.find(s => s.slug === P.section), dir = `src/playgrounds/${P.slug}/`, out = `playgrounds/${P.slug}.html`;
  const js = script(`play-${P.slug}.js`, ['src/shared/figures.js', 'src/shared/airfoil.js', ...(P.scripts || []).map(f => 'src/shared/' + f), dir + 'figure.js', 'src/shared/texmath.js', PROGRESS, ...NAV, 'src/shared/playground.js']);
  const related = `<li><a href="../learn/${S.slug}.html">${S.title}</a><span>The section with the derivation, examples and practice problems.</span></li><li><a href="../learn/${S.slug}.html#${keysOf(S)}">Key equations</a><span>The relations used here, on one page.</span></li>`;
  const p = partOf(P), g = themeOf(p), i = plays.findIndex(q => q.slug === P.slug), to = q => q && { title: q.title, url: q.slug + '.html' }, crumb = trail([['Home', '../index.html'], ['Playgrounds', '../index.html#playgrounds'], [g.name, `../index.html#play-${g.cls}`, g.cls], [P.title]]);
  write(out, shell({ out, here: 'Playgrounds', part: p.n, title: `${P.title} Playground · ${site.name}`, description: P.description, image: S.slug + '-preview.png', styles: [assets.style, asset('playground.css', rd('src/shared/playground.css'))], main: fill(rd('src/templates/playground.html'), { ...firstCase(P), state: `Status of the section <a href="../learn/${S.slug}.html">${S.title}</a>: <a href="../about.html#status">${STATUS[statusOf(S)][0]}</a>. ${STATUS[statusOf(S)][1]}`, title: P.title, crumb, steps: beside(to(plays[i - 1]), to(plays[i + 1]), 'Playgrounds before and after'), image_alt: esc(P.image_alt), related, footer: FOOT('../') }), scripts: [js] }));
}
// a path: sections of several parts in the order of a course
function coursePath(P) {
  const S = k => { const s = sections.find(q => q.slug === k); if (!s) throw new Error(`path ${P.slug}: no section ${k}`); return s; }, out = `paths/${P.slug}.html`, item = k => `<li><a href="../learn/${k}.html">${S(k).title}</a><span>${S(k).summary}</span><span class="note">About ${span(hours(S(k)))} · ${STATUS[statusOf(S(k))][0]} ${tally(S(k))}</span></li>`, all = P.steps.flatMap(q => q.sections);
  // no section may come before one that it needs
  all.forEach((k, i) => Object.values(BEFORE[k] || {}).concat([...rd(`src/sections/${k}/section.html`).matchAll(/<dt>Before you start<\/dt><dd>([\s\S]*?)<\/dd>/g)].flatMap(m => [...m[1].matchAll(/href="([\w-]+)\.html/g)].map(q => q[1]))).forEach(u => { const j = all.indexOf(u.split('#')[0]); if (j > i) throw new Error(`path ${P.slug}: ${k} needs ${all[j]}, which comes later`); }));
  const steps = P.steps.map((q, i) => `<section aria-labelledby="step-${i + 1}"><h2 id="step-${i + 1}">${i + 1}. ${q.title}</h2><p>${q.about}</p>${q.course.length ? `<p class="note">On the course site: ${q.course.map(([t, u]) => `<a class="inl" href="${u}">${t}</a>`).join(', ')}.</p>` : ''}<ol class="plain">${q.sections.map(item).join('')}</ol></section>`).join('\n');
  write(out, shell({ out, here: 'Paths', title: `${P.short} path · ${site.name}`, description: P.description, image: site.cover + '-preview.png', styles: [assets.style], main: fill(rd('src/templates/path.html'), { ...P, crumb: trail([['Home', '../index.html'], ['Paths', '../index.html#paths'], [P.short]]), steps, time: `${all.length} sections, about ${Math.round(all.reduce((n, k) => n + hours(S(k)), 0))} hours with practice.`, all: all.join(' '), review: P.review ? (R => `<section aria-labelledby="h-review"><h2 id="h-review">Review</h2><ul class="plain"><li><a href="${R.slug}.html">${R.title}</a><span>${R.summary}</span><span class="note">${R.problems} problems, about ${span(R.hours)} ${tally(R)}</span></li></ul></section>`)(reviews.find(q => q.slug === P.review.slug)) : '', further: P.further.map(item).join(''), footer: FOOT('../') }), scripts: [assets['theme.js']] }));
}
function home() {
  const FLOWMAP = require('../src/shared/flowmap.js'), item = ([t, u, d]) => `<li><a href="${esc(u)}">${t}</a><span>${d}</span></li>`, chip = (u, t, of) => `<a href="${u}" aria-label="${t}: ${of}">${t}</a>`;
  // the picture of a playground; the names in it get a prefix, because it can be on the page twice
  const picture = (slug, id) => { const pre = (id || 'pt-' + slug) + '-'; return rd(`src/playgrounds/${slug}/thumb.svg`).trim().replace(/\n/g, '').replace(/\bid="/g, 'id="' + pre).replace(/url\((["']?)#/g, (m, q) => `url(${q}#${pre}`).replace(/xlink:href="#|href="#/g, m => m + pre).replace(/^<svg/, `<svg${id ? ` id="${id}"` : ''}`).replace(/ xmlns="[^"]*"| focusable="false"/g, ''); };
  const row = S => { const u = `learn/${S.slug}`, c = (h, t) => chip(h, t, S.title); return `<li><p>${S.title}<small>${S.level}</small></p><p>${S.summary}</p><p class="chips">${c(u + '.html', 'Notes')}${c(u + '.html#slides', 'Slides')}${c(`playgrounds/${S.playground}.html`, 'Playground')}${c(u + '.html#n-practice1', 'Practice')}${c(colab(S.notebook), 'Notebook')}${c(u + '-notes.pdf', 'Notes as PDF')}${c(u + '-slides.pdf', 'Slides as PDF')}</p></li>`; };
  const part = p => `<article class="part" id="part-${p.n}" data-pic="${p.picture}"><div class="pic" aria-hidden="true">${picture(p.picture)}</div><div class="txt"><h4><span>${p.n}</span> ${p.title}</h4><p class="about">${p.summary}</p><ol class="secs">${p.sections.map(S => `<li><a href="learn/${S.slug}.html">${S.title}</a>${tally(S)}</li>`).join('')}</ol></div><details><summary>Slides, practice, notebooks and PDFs</summary><ul class="rows">${sections.filter(S => S.part.n === p.n).map(row).join('')}</ul></details></article>`;
  const jump = pre => themes.map(g => `<a class="${g.cls}" href="#${pre}-${g.cls}">${g.name}</a>`).join('');
  const topics = themes.map(g => `<section class="theme ${g.cls}" id="theme-${g.cls}" aria-labelledby="h-${g.cls}"><header><h3 id="h-${g.cls}">${g.name}</h3><p>${g.about}</p></header><div class="parts">${g.parts.map(part).join('')}</div></section>`).join('\n');
  const tile = P => `<li><a class="tile" href="playgrounds/${P.slug}.html">${picture(P.slug, 'th-' + P.slug)}<span><b>${P.title}</b><small>${P.of.title}</small></span></a></li>`;
  const playgrounds = themes.map(g => { const l = plays.filter(P => themeOf(P.of) === g); return `<section class="theme ${g.cls}" id="play-${g.cls}" aria-labelledby="p-${g.cls}"><header><h3 id="p-${g.cls}">${g.name}</h3><p>${l.length} playgrounds</p></header><ul class="tiles">${l.map(tile).join('')}</ul></section>`; }).join('\n');
  const keys = themes.map(g => `<div class="${g.cls}"><h3>${g.name}</h3>${g.parts.map(p => `<p><b>${p.title}</b> ${p.sections.map(S => `<a href="learn/${S.slug}.html#${keysOf(S)}">${S.title}</a>`).join(', ')}</p>`).join('')}</div>`).join('');
  const list = themes.map(g => ({ name: g.map, parts: g.parts.map(p => ({ n: p.n, title: p.title, short: p.short, count: p.sections.length })) })), first = site.parts[0], nb = sections.filter(S => S.notebook).length;
  write('index.html', shell({ out: 'index.html', title: `${site.name}: ${site.tagline.toLowerCase()}`, description: `${site.tagline}. Notes and slides to write on, live figures, playgrounds, practice problems and notebooks in aerodynamics, by ${site.author}, ${site.affiliation}.`, image: 'home-preview.png', styles: [assets.style, asset('home.css', rd('src/shared/home.css'))], main: fill(rd('src/templates/home.html'), { ...site, count: `${site.parts.length} topics, ${sections.length} sections with notes, slides and practice, ${plays.length} playgrounds`, map: FLOWMAP.svg(list, 5 * Math.PI / 180), box: `0 0 ${FLOWMAP.W} ${FLOWMAP.H}`, themes: JSON.stringify(list), first: `${first.n} · ${first.group}`, first_title: first.title, first_text: first.summary, first_pic: picture(first.picture, 'show-' + first.picture), first_url: `playgrounds/${first.picture}.html`, first_go: `See its ${first.sections.length} sections`, topics, jump_topics: jump('theme'), jump_plays: jump('play'), playgrounds, notebooks: nb, tools: site.tools.filter(([t]) => !/^Colab/.test(t)).map(item).join(''), bridges: site.bridges.map(P => item([P.title, `start/${P.slug}.html`, `${P.summary}</span><span class="note">Used by ${users(P)}.`])).join(''), paths: site.paths.map(P => item([P.title, `paths/${P.slug}.html`, P.summary])).join(''), keys, footer: FOOT('') }), scripts: [script('home.js', ['src/shared/flowmap.js', 'src/shared/thumbs.js', 'src/shared/home.js', PROGRESS, ...NAV])] }));
}

/* ---------- the page "Which model may I use?" ---------- */
// The rows are in src/models/rows.json. {{v:slug/name}} is a number of that section. Every other number of a row has to stand in one of the sentences that
// the row quotes under "from", and every quoted sentence has to stand on its page. So a section that changes stops the build until the table is changed too.
function models(set) {
  const plain = h => h.replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, ' | ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), page = {}, digit = s => s.replace(/\{\{v:[^}]+\}\}|<[^>]+>/g, ' ').match(/\d+(?:\.\d+)?/g) || [], KEYS = ['model', 'needs', 'range', 'not', 'error', 'next'], ids = new Set(MODELS.rows.map(r => r.id));
  const val = (r, t) => t.replace(/\{\{v:([\w-]+)\/([^}]+)\}\}/g, (m, s, k) => { const S = sections.find(q => q.slug === s), x = S && load(S).v[k]; if (x == null) throw new Error(`models: ${r.id}: no number ${s}/${k}`); if (!Object.keys(r.from).some(u => u.startsWith(s + '#'))) throw new Error(`models: ${r.id}: a number of ${s}, which is not named as a source`); return x; }).replace(/−−/g, '−');
  for (const r of MODELS.rows) { const said = [];
    for (const [u, l] of Object.entries(r.from)) { pageOf(u, 'models'); const [s, h] = u.split('#'), src = (page[u] = page[u] || plain(new RegExp(`<section class="page[^"]*" id="${h}"[^>]*>([\\s\\S]*?)</section>`).exec(rd(`src/sections/${s}/section.html`).replace(/<!--[\s\S]*?-->/g, ''))[1])); for (const q of l) { if (!src.includes(q)) throw new Error(`models: ${r.id}: “${q}” is not on ${u}`); said.push(q); } }
    const known = new Set(digit(said.join(' '))), free = KEYS.flatMap(k => digit(r[k])).filter(n => !known.has(n)); if (free.length) throw new Error(`models: ${r.id}: no source for ${free.join(', ')}`);
    for (const [, k] of KEYS.map(k => r[k]).join(' ').matchAll(/href="#([\w-]+)"/g)) if (!ids.has(k)) throw new Error(`models: ${r.id}: no row ${k}`); r.play.forEach(k => { if (!plays.some(P => P.slug === k)) throw new Error(`models: no playground ${k}`); }); }
  const HEAD = ['Question and model', 'What it needs', 'Where it holds', 'What it cannot say', 'Typical error', 'Next better model'], cell = (r, k, i) => `<td role="cell" data-of="${HEAD[i]}">${val(r, r[k])}</td>`, groups = [...new Set(MODELS.rows.map(r => r.group))], id = g => 'g-' + g.toLowerCase().replace(/[^a-z]+/g, '-');
  const links = r => [...new Set(Object.keys(r.from).map(u => u.split('#')[0]))].map(s => `<a class="inl" href="learn/${Object.keys(r.from).find(u => u.startsWith(s + '#')).replace('#', '.html#')}">${sections.find(q => q.slug === s).title}</a>`).join(', ') + (r.play.length ? '. Playground: ' : '') + r.play.map(k => `<a class="inl" href="playgrounds/${k}.html">${plays.find(P => P.slug === k).title}</a>`).join(', ');
  const table = g => `<section id="${id(g)}" aria-labelledby="h-${id(g)}"><h2 id="h-${id(g)}">${g}</h2><table class="models" role="table" aria-labelledby="h-${id(g)}"><thead role="rowgroup"><tr role="row">${HEAD.map(h => `<th role="columnheader" scope="col">${h}</th>`).join('')}</tr></thead><tbody role="rowgroup">${MODELS.rows.filter(r => r.group === g).map(r => `<tr role="row" id="${r.id}"><th role="rowheader" scope="row"><b>${r.ask}</b><span>${val(r, r.model)}</span><small>Section: ${links(r)}</small></th>${KEYS.slice(1).map((k, i) => cell(r, k, i + 1)).join('')}</tr>`).join('')}</tbody></table></section>`;
  const { UNITS, digits } = require('../src/models/units.js'), units = UNITS.map(([q, si, us, x, e, what, at]) => `<tr><th scope="row">${q}</th><td>${si}</td><td>${us}</td><td>${digits(x, 5)}</td><td>${String(e).replace(/\B(?=(\d{3})+$)/g, e >= 1e4 ? ',' : '')} ${si} = ${digits(e / x, 4)} ${us.replace(' (psi)', '')}${what ? `, ${at ? `<a class="inl" href="${pageOf(at, 'units')[0]}">${what}</a>` : what}` : ''}</td></tr>`).join('');
  write('models.html', set(shell({ out: 'models.html', here: 'Reference', title: `Which Model May I Use? · ${site.name}`, description: 'For common questions in aerodynamics: a model, what it needs, where it holds, what it cannot say, its typical error and the next better one. With a table of SI and US units.', image: 'home-preview.png', styles: [assets.style, set.css], main: fill(rd('src/templates/models.html'), { crumb: trail([['Home', 'index.html'], ['Reference', 'index.html#reference'], ['Which Model May I Use?']]), jump: [...groups.map(g => [id(g), g]), ['units', 'SI and US units']].map(([u, t]) => `<a href="#${u}">${t}</a>`).join(''), groups: groups.map(table).join('\n'), units, footer: FOOT('') }), scripts: [assets['theme.js']] }), 'models'));
  console.log('models.html', MODELS.rows.length, 'rows');
}

// what the status of a section means, how to cite the site and how to report an error
function about() {
  const cff = rd('CITATION.cff'); if (!cff.includes(`version: ${site.version[0]}\n`) || !cff.includes(`"${site.version[1]}"`)) throw new Error('CITATION.cff and site.json name different versions');
  const n = k => sections.filter(S => statusOf(S) === k).length, year = site.version[1].slice(0, 4), cite = `${site.author.replace(/^(\S+) (.+)$/, '$2, $1')}. <i>${site.name}</i>, version ${site.version[0]}, ${year}. <a href="${site.base}">${site.base}</a>`;
  write('about.html', shell({ out: 'about.html', title: `About · ${site.name}`, description: `How the sections of ${site.name} are checked, how to cite the site and how to report an error.`, image: 'home-preview.png', styles: [assets.style], main: fill(rd('src/templates/about.html'), { ...site, crumb: trail([['Home', 'index.html'], ['About']]), status: `In ${n('checked')} sections the results in the text were calculated a second time with separate code. ${n('reviewed') ? 'Another' : 'The other'} ${n('preview')} are research previews: their numbers were checked too, but they describe recent research, in part from abstracts, or use small simulations made for this site. ${n('reviewed') ? `${site.author} has read ${n('reviewed')} sections in full.` : `${site.author} has not yet read the sections in full.`}`, cite, bib: `@misc{openaerodynamics,\n  author  = {${site.author.split(' ').reverse().join(', ')}},\n  title   = {${site.name}},\n  year    = {${year}},\n  version = {${site.version[0]}},\n  url     = {${site.base}}\n}`, talk: TALK ? ' When you open the comments of a page, and only then, the panel is loaded from giscus.app and the comments from GitHub. What you write there is public.' : '', how: `${TALK ? 'in the comments of each page, which are kept in the <a data-ask href="' + site.repo + '/discussions">discussions on GitHub</a>. Everyone can read them. To write, you need' : `as a <a href="${esc(ask('Error'))}">comment on GitHub</a>, which needs`} a free account`, footer: FOOT('') }), scripts: [assets['theme.js']] }));
}

/* ---------- what the offline copy holds ---------- */
// the page for an address that does not exist. GitHub shows it at any depth, so its links hold the whole address
function lost() {
  write('404.html', shell({ out: '404.html', root: site.base, title: `Page not found · ${site.name}`, description: `This address does not exist on ${site.name}.`, image: 'home-preview.png', styles: [assets.style], main: fill(rd('src/templates/404.html'), { ...site, footer: FOOT(site.base) }), scripts: [assets['theme.js']] }).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));
}
// the addresses of all pages, for search engines
function sitemapXml() {
  const l = ['', 'about.html', 'models.html', ...begins.map(P => `start/${P.slug}.html`), ...site.paths.map(P => `paths/${P.slug}.html`), ...reviews.map(R => `paths/${R.slug}.html`), ...sections.map(S => `learn/${S.slug}.html`), ...site.playgrounds.map(P => `playgrounds/${P.slug}.html`)];
  for (const u of l) if (!has('docs/' + (u || 'index.html'))) throw new Error('sitemap: no ' + u);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.map(u => `  <url><loc>${site.base}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
}
function offline() {
  const list = d => fs.readdirSync(path.join(OUT, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)])).filter(f => !/^\.nojekyll$|^sw\.js$|^pages\.json$|preview\.png$/.test(f)).sort(), all = list('.');
  // every page holds a hash of itself, and pages.json has them all: this is how an open page finds out that there is a newer one (theme.js).
  // The words of the search change with every page, so their address does not count
  const pages = {}, BUILD = /(<meta name="build" content=")[0-9a-f]*(">)/;
  for (const f of all.filter(f => /\.html$/.test(f) && f !== '404.html')) { const t = fs.readFileSync(path.join(OUT, f), 'utf8').replace(BUILD, '$1$2'); pages[f] = hash(t.replace(/ data-(search|words)="[^"]*"/g, ''), 10); write(f, t.replace(BUILD, `$1${pages[f]}$2`)); }
  write('pages.json', JSON.stringify(pages));
  const text = all.filter(f => /\.(html|css)$/.test(f)).map(f => fs.readFileSync(path.join(OUT, f), 'utf8')).join('\n'), version = hash(all.map(f => f + hash(fs.readFileSync(path.join(OUT, f)), 16)).join(), 10);
  // the address as the pages write it, with ?v= where there is one
  const files = all.map(f => { const m = new RegExp(path.basename(f).replace(/[.\\]/g, '\\$&') + '\\?v=[0-9a-f]+').exec(text); return f + (m ? m[0].slice(path.basename(f).length) : ''); }); const core = f => !/\.html$/.test(f) ? !/^assets\/(?!style|home\.|look\.|theme|math\.|search|icon)/.test(f) : /^(index|about)\.html$/.test(f), size = l => Math.round(l.reduce((n, f) => n + fs.statSync(path.join(OUT, f.split('?')[0])).size, 0) / 1e6);
  write('sw.js', fill(rd('src/offline/sw.js'), { version, core: JSON.stringify(files.filter(f => !/\.pdf/.test(f) && core(f.split('?')[0]))), size: size(files.filter(f => !/\.pdf/.test(f))),  files: JSON.stringify(files.filter(f => !/\.pdf/.test(f))), pdfs: JSON.stringify(files.filter(f => /\.pdf/.test(f))) }));
}

// "a=b=c" -> "a=b={}", "c", and "a=b" -> "a={}", "b": cut after a relation sign, only outside of brackets
function relations(tex) {
  const out = ['']; let depth = 0;
  for (const [t] of tex.matchAll(/\\[a-zA-Z]+ ?|\\.|[\s\S]/g)) {
    out[out.length - 1] += t; if ('([{'.includes(t)) depth++; else if (')]}'.includes(t)) depth--;
    if (!depth && /^(=|\\approx ?|\\to ?)$/.test(t)) out.push('');
  }
  if (out.length > 2) out.splice(0, 2, out[0] + out[1]);
  return out.map((t, i) => (i < out.length - 1 ? t + '{}' : t));
}

// the designs a reader can choose, from src/looks.json: the light colors, then the dark ones for both ways of asking for them
function looks() {
  const NAME = { bar: 'bar-bg', barink: 'bar-ink' }, set = o => Object.entries(o).map(([k, v]) => `--${NAME[k] || k}:${v}`).join(';') + `;--bg:${o.paper};--panel:${o.paper}`;
  return Object.entries(JSON.parse(rd('src/looks.json'))).filter(([k]) => k !== 'white').map(([k, { l, d }]) => { const q = `[data-look="${k}"]`; return `:root${q},:root${q} .lightscope{${set(l)}}\n@media (prefers-color-scheme:dark){:root:not([data-theme="light"])${q}{${set(d)}}}\n:root[data-theme="dark"]${q}{${set(d)}}`; }).join('\n');
}

async function main(only = []) {      // only = slugs of the sections whose pages are made; without any, all of them
  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true }); write('.nojekyll', ''); asset('icon.svg', rd('src/shared/icon.svg')); asset('osu-logo.png', fs.readFileSync(path.join(ROOT, 'src/shared/osu-logo.png')));
  assets.style = asset('style.css', fonts() + '\n' + rd('src/shared/style.css').replace('/*{{looks}}*/', looks())); asset('look.js', rd('src/shared/look.js')); asset('theme.js', [PROGRESS, ...NAV].map(rd).join('\n')); for (const n of [32, 48]) if (!has(`docs/assets/icon-${n}.png`)) console.warn('run npm run icons: no icon of ' + n + ' px'); asset('pdf-lib.min.js', rd('src/vendor/pdf-lib.min.js'));
  for (const f of ['aero.js', 'eq.js']) asset(f, rd('src/shared/' + f)); if (TALK) asset('ask.js', rd('src/shared/ask.js').replace('/*{{settings}}*/{}', () => JSON.stringify(TALK))); asset('mathjax.js', fs.readFileSync(require.resolve('mathjax/es5/tex-svg-full.js')));      // for the toolbox, loaded when they are needed
  write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: site.name, description: site.tagline, start_url: './index.html', scope: './', display: 'standalone', background_color: '#fcfcfb', theme_color: '#fcfcfb', icons: [{ src: 'assets/icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'assets/icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
  const MJ = await require('mathjax').init({ loader: { load: ['input/tex', 'output/svg', '[tex]/boldsymbol'] }, tex: { packages: { '[+]': ['ams', 'boldsymbol'] } }, svg: { fontCache: 'local' } }), A = MJ.startup.adaptor;
  /* the same expression as MathML, for screen readers and for programs that read the page, with its TeX beside it. The drawing is hidden from them. It stands
     before the drawing: behind it, Chromium breaks some lines at another word */
  const mathml = (src, display) => MJ.tex2mml(src, { display }).replace(/\n\s*/g, '').replace(/ data-[\w-]+="[^"]*"/g, '').replace(/^<math([^>]*)>([\s\S]*)<\/math>$/, (m, a, b) => `<math${a}><semantics><mrow>${b}</mrow><annotation encoding="application/x-tex">${esc(src.replace(/\s+/g, ' ')).replace(/>/g, '&gt;')}</annotation></semantics></math>`);
  const set = (html, where) => {
    const bad = [], one = (tex, display) => { const src = tex.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/−/g, '-').trim(), s = A.outerHTML(MJ.tex2svg(src, { display })); if (/data-mjx-error|merror/.test(s)) bad.push(src); return s.replace('<svg ', () => `<mjx-assistive-mml display="${display ? 'block' : 'inline'}">${mathml(src, display)}</mjx-assistive-mml><svg aria-hidden="true" `).replace(' role="img"', '').replace(' focusable="false"', '').replace(/ xmlns(:xlink)?="[^"]*"/g, '').replace(/ xlink:href=/g, ' href=').replace(/ data-(c|latex|mml-node(?!="mtable"))="[^"]*"/g, ''); };
    // an expression in a line of text: one longer than 30 ex may break after a relation sign, and punctuation stays with it
    const inline = (before, tex, after) => {
      let parts = [one(tex, false)];
      if (parseFloat(/width="([\d.]+)ex"/.exec(parts[0])[1]) > 30) parts = relations(tex).map(t => one(t, false));
      if (before) parts[0] = `<span class="m">${before}${parts[0]}</span>`;
      if (after) parts.push(`<span class="m">${parts.pop()}${after}</span>`);
      return parts.join('<wbr>');
    };
    html = html.replace(/([(“]*)\\\(([\s\S]*?)\\\)([.,;:!?)”’%]*)/g, (m, before, tex, after) => inline(before, tex, after));
    html = html.replace(/\\\[([\s\S]*?)\\\]/g, (m, t) => one(t, true)); if (bad.length) throw new Error(`${where}: TeX errors in\n${bad.join('\n')}`);
    // every letter is drawn once on a page: its outline is taken out of the expressions and kept at the start of the page
    const glyphs = new Map(); html = html.replace(/<path id="MJX-\d+-(TEX-[\w-]+)" d="([^"]*)"><\/path>/g, (m, k, d) => { if (glyphs.has(k) && glyphs.get(k) !== d) throw new Error(`${where}: two outlines of ${k}`); glyphs.set(k, d); return ''; }).replace(/<defs><\/defs>/g, '').replace(/"#MJX-\d+-TEX-/g, '"#TEX-');
    if (!glyphs.size) return html; if (!/<body[^>]*>/.test(html)) throw new Error(`${where}: no place for the letters`);
    return html.replace(/<body[^>]*>/, m => `${m}\n<svg class="glyphs" aria-hidden="true" width="0" height="0"><defs>${[...glyphs].map(([k, d]) => `<path id="${k}" d="${d}"/>`).join('')}</defs></svg>`);
  };
  MJ.tex2svg('x'); set.css = asset('math.css', A.textContent(MJ.svgStylesheet()));
  for (const S of sections) for (const [, id, t] of rd(`src/sections/${S.slug}/section.html`).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<section class="page[^"]*" id="([\w-]+)" data-title="([^"]*)"/g)) if (t !== S.title && !/^n-(practice|questions|judge)/.test(id) && !/^Key equations/.test(t)) words.push([t, `learn/${S.slug}.html#${id}`, 'Page', S.title, themeOf(S.part).cls, '']);
  searchIndex(); for (const S of sections.filter(S => !only.length || only.includes(S.slug))) { const r = section(S, set); console.log(r.out, r.notes, 'pages,', r.slides, 'slides'); } site.playgrounds.forEach(playground); site.paths.forEach(coursePath); for (const R of reviews.filter(R => !only.length || only.includes(R.slug) || only.includes(R.path.slug))) { R.begin = { v: load(R).v }; const r = section(R, set); console.log(r.out, r.notes, 'pages'); } start(set); home(); if (!only.length || only.includes('models')) models(set); about(); lost(); sitemapXml(); offline(); console.log('docs/ written');
}
module.exports = { site, sections, begins, reviews, dirOf, folder, keyOf, OUT, ROOT, load, loadPlay, build: main };
if (require.main === module) main(process.argv.slice(2)).catch(e => { console.error(e.message || e); process.exit(1); });
