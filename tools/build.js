#!/usr/bin/env node
/* Builds the pages of the site from src/ into docs/, which GitHub Pages serves.
     npm install        once: MathJax and the two font packages
     npm run pages      this script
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
const FOOT = `<footer class="site"><span>${site.name}. ${site.author}, ${site.affiliation}.</span><span>${LICENSE} <a href="${site.repo}">Source</a> · <a href="${ask('Question')}">Ask or comment</a> · <a href="${site.repo}/blob/${site.branch}/THIRD-PARTY.md">Third-party parts</a></span></footer>`;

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

/* ---------- a page around its content ---------- */
function shell(o) {
  const root = '../'.repeat(o.out.split('/').length - 1);
  return fill(rd('src/templates/page.html'), { ...site, root, title: esc(o.title), description: esc(o.description), url: site.base + (o.out === 'index.html' ? '' : o.out), image: o.image, bodyclass: o.body ? ` class="${o.body}"` : '',
    styles: o.styles.map(s => `<link rel="stylesheet" href="${root}${s}">`).join('\n'), menu: site.menu.map(([t, u]) => `<a href="${root}${u}">${t}</a>`).join(''), controls: o.controls || '', main: o.main, scripts: o.scripts.map(s => `<script src="${root}${s}"></script>`).join('\n') });
}

/* ---------- a section ---------- */
// its shared scripts, its own list of figures and its numbers. S.scripts names shared scripts beyond airfoil.js and fig.js
<<<<<<< HEAD
const LIBS = { 'airfoil.js': 'AF', 'boundary.js': 'BL', 'stability.js': 'TS', 'potential.js': 'PF', 'viscous.js': 'VI', 'polars.js': 'POLARS', 'gas.js': 'GAS', 'wing.js': 'WG', 'atmosphere.js': 'ATM', 'numerics.js': 'NU', 'wake.js': 'WAKE', 'ladson.js': 'LADSON', 'pressures.js': 'PRES', 'entry.js': 'ENTRY', 'sensors.js': 'SENS', 'gauss.js': 'GP', 'glide.js': 'GLIDE', 'unsteady.js': 'UN', 'sound.js': 'SN', 'control.js': 'CT', 'bayes.js': 'BAYES', 'sindy.js': 'SINDY', 'onset.js': 'ONSET', 'net.js': 'NET', 'code.js': 'CODE', 'hyper.js': 'HYP', 'mack.js': 'MACK', 'growth.js': 'GROWTH', 'waves.js': 'WAVES', 'rotor.js': 'ROTOR', 'turb.js': 'TURB', 'hit.js': 'HIT', 'channel.js': 'CHAN', 'drone.js': 'DRONE' }, loaded = {};
=======
const LIBS = { 'airfoil.js': 'AF', 'boundary.js': 'BL', 'stability.js': 'TS', 'potential.js': 'PF', 'viscous.js': 'VI', 'polars.js': 'POLARS', 'gas.js': 'GAS', 'wing.js': 'WG', 'atmosphere.js': 'ATM', 'numerics.js': 'NU', 'wake.js': 'WAKE', 'ladson.js': 'LADSON', 'pressures.js': 'PRES', 'entry.js': 'ENTRY', 'sensors.js': 'SENS', 'gauss.js': 'GP', 'glide.js': 'GLIDE', 'unsteady.js': 'UN', 'sound.js': 'SN', 'control.js': 'CT', 'bayes.js': 'BAYES', 'sindy.js': 'SINDY', 'onset.js': 'ONSET', 'net.js': 'NET', 'code.js': 'CODE', 'hyper.js': 'HYP', 'mack.js': 'MACK', 'rotor.js': 'ROTOR', 'turb.js': 'TURB', 'hit.js': 'HIT', 'channel.js': 'CHAN', 'drone.js': 'DRONE', 'mlp.js': 'MLP', 'surrogates.js': 'SURR', 'pinn.js': 'PINN', 'walls.js': 'WALLS', 'schemes.js': 'SCHEMES', 'trust.js': 'TRUST' }, loaded = {};
>>>>>>> origin/master
function load(S) {
  if (loaded[S.slug]) return loaded[S.slug]; const dir = `src/sections/${S.slug}/`, box = { module: {}, Math }; vm.runInNewContext(rd('src/shared/fig.js'), box);
  const L = { FIG: box.module.exports }; for (const f of ['airfoil.js', ...(S.scripts || [])]) L[LIBS[f]] = require('../src/shared/' + f);
  vm.runInNewContext(rd(dir + 'figures.js'), { ...L, Math, console, isFinite, Object, Array, Number, Float64Array, Map }); return (loaded[S.slug] = { ...L, v: require('../' + dir + 'numbers.js')(L) });
}
function section(S, set) {
  const dir = `src/sections/${S.slug}/`, { FIG, v } = load(S), eqs = JSON.parse(rd(dir + 'equations.json')), probs = JSON.parse(rd(dir + 'practice.json')), out = `learn/${S.slug}.html`, live = site.base + out;
  const pick = (o, k, what) => { if (!(k in o)) throw new Error(`${S.slug}: unknown ${what} "${k}"`); return o[k]; }, val = t => t.replace(/\{\{v:([^}]+)\}\}/g, (m, k) => pick(v, k, 'number'));
  let src = rd(dir + 'section.html').replace(/<!--[\s\S]*?-->/g, '');
  // every block gets a name made from its source text, to which the marks on it are tied; the same text twice on a page gets a, b, ...
  const seen = {}, named = (page, text) => { const h = hash(text.replace(/\s+/g, ' ').trim(), 7), k = page + h, n = (seen[k] = (seen[k] || 0) + 1); return n > 1 ? h + '-' + n : h; };
  const number = {}; let count = 0; for (const [, k] of src.matchAll(/\{\{eq:([\w-]+)\}\}/g)) if (!number[k]) { pick(eqs, k, 'equation'); number[k] = ++count; }
  const eq = (k, no, b) => `<div class="eq" data-b="${b}">\\[ ${pick(eqs, k, 'equation')} \\]${no ? `<span class="no">(${number[k]})</span>` : ''}</div>`;
  function figure(k, b) {
    const d = pick(FIG.list, k, 'figure'), s = FIG.initial(k), url = d.specs && `<p class="online">Change the values at <a href="${live}">${live.replace('https://', '')}</a></p>`;
    return `<figure data-fig="${k}" data-b="${b}"><svg viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${esc(d.label)}">${FIG.svg(k, s)}</svg>${d.specs ? `<div class="rail">${url}</div>` : ''}</figure>`;
  }
  const dialogs = [];
  function problem(n, name) {
    const p = pick(probs, n - 1, 'problem');
    dialogs.push(`<template id="hints${n}">${p.hints.map(h => `<p>${h}</p>`).join('')}</template><template id="sol${n}">${p.solution}</template>`);
    return `<article class="prob" data-n="${n}" data-b="${name('prob' + p.title)}"><h3><span>${n}</span> ${p.title}${p.graduate ? ' <small class="note">graduate</small>' : ''}</h3>${p.text}<div class="ans" data-b="${name('ans' + p.title)}">${p.parts.map((q, i) => `<label for="p${n}-${i}">${q.label} = <input id="p${n}-${i}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-a="${q.ans}" data-tol="${q.tol}"> ${q.unit}</label>`).join('')}<button type="button" class="btn go">Check</button><button type="button" class="btn hint">Hint</button><button type="button" class="btn sol">Solution</button></div><p class="fb" role="status"></p><div class="lines" data-b="${name('lines' + p.title)}">${RULES}</div></article>`;
  }
  const pages = [];
  for (const [, cls, id, title, inner] of src.matchAll(/<section class="((?:page|slide)[^"]*)" id="([\w-]+)" data-title="([^"]*)">([\s\S]*?)<\/section>/g)) {
    const name = t => named(id, t);
    let h = inner.replace(/<(p|h[1-3]|li|table|dl)\b([^>]*)>/g, (m, tag, rest, i) => `<${tag}${rest} data-b="${name(tag + inner.slice(i, inner.indexOf(`</${tag}>`, i)))}">`)
      .replace(/<div class="(eq|key|lines|space[^"]*)">/g, (m, c, i, all) => `<div class="${c}" data-b="${name(c + all.slice(i, all.indexOf('</div>', i)).replace(/ data-b="[^"]*"/g, ''))}">`);
    h = h.replace(/\{\{(eq|tex|fig|prob):([\w-]+)\}\}/g, (m, t, k) => (t === 'fig' ? figure(k, name('fig' + k)) : t === 'prob' ? problem(+k, name) : eq(k, t === 'eq', name('eq' + k)))).replace(/\{\{ref:([\w-]+)\}\}/g, (m, k) => `(${pick(number, k, 'equation number')})`).replace(/\{\{notebook\}\}/g, colab(S.notebook));
    h = h.replace(/(<div class="lines"[^>]*>(?:<span>[^<]*<\/span>)?)(?=<\/div>)/g, '$1' + RULES);
    pages.push({ cls, id, title, slide: cls.startsWith('slide'), html: val(h) });
  }
  const notes = pages.filter(p => !p.slide), slides = pages.filter(p => p.slide), ids = new Set(pages.map(p => p.id)); if (ids.size !== pages.length) throw new Error(S.slug + ': two pages have the same id');
  const wrap = l => l.map((p, i) => `<div class="sheet"><section class="${p.cls}" id="${p.id}" aria-label="${esc(p.title)}">${p.html}${p.slide ? `<span class="sno">${i + 1}</span>` : `<p class="pfoot"><span>${S.title} · ${site.name}</span><span>${i + 1}</span></p>`}</section></div>`).join('\n');
  const toc = l => l.map(p => `<li><a href="#${p.id}">${p.title}</a></li>`).join('');
  // from a page to the slide on the same subject, and back
  const near = {}; pages.forEach((p, i) => { const other = q => q.slide !== p.slide; near[p.id] = ((p.slide ? pages.slice(0, i).reverse().find(other) : pages.slice(i, pages.length).slice(1, 2).find(other) || pages.slice(0, i).reverse().find(other)) || pages.find(other)).id; });
  const js = script(`${S.slug}.js`, ['src/shared/airfoil.js', ...(S.scripts || []).map(f => 'src/shared/' + f), 'src/shared/fig.js', dir + 'figures.js', 'src/shared/ink-shapes.js', 'src/shared/ink.js', 'src/shared/export.js', 'src/shared/reader.js', 'src/shared/theme.js']);
  const stamp = f => (has('docs/' + f) ? '?v=' + hash(fs.readFileSync(path.join(OUT, f))) : ''), pdf = k => `${S.slug}-${k}.pdf`, map = `assets/${S.slug}.map.json`;
  const data = { slug: S.slug, title: S.title, near, pdf: { notes: pdf('notes') + stamp('learn/' + pdf('notes')), slides: pdf('slides') + stamp('learn/' + pdf('slides')) }, map: '../' + map + stamp(map), lib: '../' + assets['pdf-lib.min.js'] };
  const controls = `<button type="button" class="btn" id="bContents" aria-expanded="false" aria-controls="drawer">Contents</button><div class="seg" role="group" aria-label="View"><button type="button" class="btn" id="vNotes" aria-pressed="true">Notes</button><button type="button" class="btn" id="vSlides" aria-pressed="false">Slides</button></div><div class="seg" id="zoomer" role="group" aria-label="Size"><button type="button" class="btn" id="zOut" aria-label="Smaller">−</button><button type="button" class="btn" id="zIn" aria-label="Larger">+</button></div><button type="button" class="btn" id="bLook" aria-expanded="false" aria-controls="look">Design</button>`;
  // the sections before and after it in the same part
  const l = S.part.sections, i = l.findIndex(q => q.slug === S.slug), beside = [[l[i - 1], 'Before'], [l[i + 1], 'Next']].filter(([q]) => q).map(([q, t]) => `<li><a href="${q.slug}.html">${t}: ${q.title}</a></li>`).join('');
  const main = fill(rd('src/templates/section.html'), { ...S, beside, looks: Object.entries(JSON.parse(rd('src/looks.json'))).map(([k, v]) => `<button type="button" data-look="${k}" data-lines="${v.lines}" aria-pressed="false"><i style="background:${v.l.paper};--b:${v.l.bar};--a:${v.l.accent}"></i>${v.name}</button>`).join(''), notebook: colab(S.notebook), ask: esc(ask(S.title)), license: LICENSE, notes: wrap(notes), slides: wrap(slides), notes_toc: toc(notes), slides_toc: toc(slides), dialogs: val(dialogs.join('\n')), data: JSON.stringify(data).replace(/</g, '\\u003c') });
  let html = shell({ out, title: `${S.title} · ${site.name}`, description: S.description, image: S.slug + '-preview.png', body: 'reader', styles: [assets.style, set.css], controls, main, scripts: [js] });
  write(out, set(html, S.slug)); return { out, notes: notes.length, slides: slides.length };
}

/* ---------- playgrounds and the home page ---------- */
function playground(P) {
  const S = sections.find(s => s.slug === P.section), dir = `src/playgrounds/${P.slug}/`, out = `playgrounds/${P.slug}.html`;
  const js = script(`play-${P.slug}.js`, ['src/shared/figures.js', 'src/shared/airfoil.js', ...(P.scripts || []).map(f => 'src/shared/' + f), dir + 'figure.js', 'src/shared/texmath.js', 'src/shared/theme.js', 'src/shared/playground.js']);
  const related = `<li><a href="../learn/${S.slug}.html">${S.title}</a><span>The section with the derivation, examples and practice problems.</span></li><li><a href="../learn/${S.slug}.html#n-reference">Key equations</a><span>The relations used here, on one page.</span></li>`;
  write(out, shell({ out, title: `${P.title} Playground · ${site.name}`, description: P.description, image: S.slug + '-preview.png', styles: [assets.style, asset('playground.css', rd('src/shared/playground.css'))], main: fill(rd('src/templates/playground.html'), { title: P.title, image_alt: esc(P.image_alt), related, footer: FOOT }), scripts: [js] }));
}
// a path: sections of several parts in the order of a course
function coursePath(P) {
  const S = k => { const s = sections.find(q => q.slug === k); if (!s) throw new Error(`path ${P.slug}: no section ${k}`); return s; }, out = `paths/${P.slug}.html`, item = k => `<li><a href="../learn/${k}.html">${S(k).title}</a><span>${S(k).summary}</span></li>`;
  const steps = P.steps.map((q, i) => `<section aria-labelledby="step-${i + 1}"><h2 id="step-${i + 1}">${i + 1}. ${q.title}</h2><p>${q.about}</p>${q.course.length ? `<p class="note">On the course site: ${q.course.map(([t, u]) => `<a class="inl" href="${u}">${t}</a>`).join(', ')}.</p>` : ''}<ol class="plain">${q.sections.map(item).join('')}</ol></section>`).join('\n');
  write(out, shell({ out, title: `${P.short} path · ${site.name}`, description: P.description, image: site.cover + '-preview.png', styles: [assets.style], main: fill(rd('src/templates/path.html'), { ...P, steps, further: P.further.map(item).join(''), footer: FOOT }), scripts: [assets['theme.js']] }));
}
function home(set) {
  const first = sections.find(s => s.slug === site.cover), { FIG } = load(first), thumb = k => `<svg viewBox="0 0 ${FIG.list[k].w} ${FIG.list[k].h}" aria-hidden="true">${FIG.svg(k, {})}</svg>`;
  // the picture of a section: one of its own figures (S.figure), or the picture of its playground
  const pic = S => { if (!S.figure) return rd(`src/playgrounds/${S.playground}/thumb.svg`); const { FIG } = load(S), d = FIG.list[S.figure]; return `<svg viewBox="0 0 ${d.w} ${d.h}" aria-hidden="true">${FIG.svg(S.figure, {})}</svg>`; };
  const cards = sections.map(S => `<article class="card"${S.part.sections[0].slug === S.slug ? ` id="part-${S.part.n}"` : ''}><a class="thumb" href="learn/${S.slug}.html" tabindex="-1" aria-hidden="true">${pic(S)}</a><div class="txt"><p class="eyebrow">${S.part.title}</p><h3><a href="learn/${S.slug}.html">${S.title}</a></h3><p>${S.summary}</p><p class="note">${S.level}</p><p class="acts"><a class="btn" href="learn/${S.slug}.html">Notes</a><a class="btn" href="learn/${S.slug}.html#slides">Slides</a><a class="btn" href="playgrounds/${S.playground}.html">Playground</a><a class="btn" href="learn/${S.slug}.html#n-practice1">Practice</a><a class="btn" href="${colab(S.notebook)}">Notebook</a></p></div></article>`).join('\n');
  const groups = [...new Set(site.parts.map(p => p.group))], topics = groups.map(g => `<div><h4>${g}</h4><ul>${site.parts.filter(p => p.group === g).map(p => `<li>${p.sections ? `<a href="#part-${p.n}">${p.title}</a>, ${p.sections.length} section${p.sections.length > 1 ? 's' : ''}` : p.title}</li>`).join('')}</ul></div>`).join('');
  const item = ([t, u, d]) => `<li><a href="${esc(u)}">${t}</a><span>${d}</span></li>`;
  const plays = `<ul class="plain">${site.playgrounds.map(P => item([P.title, `playgrounds/${P.slug}.html`, P.summary])).join('')}</ul>`;
  const reference = sections.map(S => item([S.title, `learn/${S.slug}.html#n-reference`, `Key equations, symbols and further reading. As PDF: <a class="inl" href="learn/${S.slug}-notes.pdf">notes</a> and <a class="inl" href="learn/${S.slug}-slides.pdf">slides</a>.`])).join('');
  write('index.html', shell({ out: 'index.html', title: `${site.name}: ${site.tagline.toLowerCase()}`, description: `${site.tagline}. Notes and slides to write on, live figures, playgrounds, practice problems and notebooks in aerodynamics, by ${site.author}, ${site.affiliation}.`, image: first.slug + '-preview.png', styles: [assets.style], main: fill(rd('src/templates/home.html'), { ...site, hero: thumb('model'), cards, topics, plays, tools: site.tools.map(item).join(''), paths: site.paths.map(P => item([P.title, `paths/${P.slug}.html`, P.summary])).join(''), reference, footer: FOOT }), scripts: [assets['theme.js']] }));
}

/* ---------- what the offline copy holds ---------- */
function offline() {
  const list = d => fs.readdirSync(path.join(OUT, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)])).filter(f => !/^\.nojekyll$|^sw\.js$|preview\.png$/.test(f)).sort(), all = list('.');
  const text = all.filter(f => /\.(html|css)$/.test(f)).map(f => fs.readFileSync(path.join(OUT, f), 'utf8')).join('\n'), version = hash(all.map(f => f + hash(fs.readFileSync(path.join(OUT, f)), 16)).join(), 10);
  // the address as the pages write it, with ?v= where there is one
  const files = all.map(f => { const m = new RegExp(path.basename(f).replace(/[.\\]/g, '\\$&') + '\\?v=[0-9a-f]+').exec(text); return f + (m ? m[0].slice(path.basename(f).length) : ''); }); write('sw.js', fill(rd('src/offline/sw.js'), { version, files: JSON.stringify(files.filter(f => !/\.pdf/.test(f))), pdfs: JSON.stringify(files.filter(f => /\.pdf/.test(f))) }));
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

async function main() {
  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true }); write('.nojekyll', ''); asset('icon.svg', rd('src/shared/icon.svg'));
  assets.style = asset('style.css', fonts() + '\n' + rd('src/shared/style.css').replace('/*{{looks}}*/', looks())); asset('theme.js', rd('src/shared/theme.js')); asset('pdf-lib.min.js', rd('src/vendor/pdf-lib.min.js'));
  write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: site.name, description: site.tagline, start_url: './index.html', scope: './', display: 'standalone', background_color: '#fcfcfb', theme_color: '#fcfcfb', icons: [{ src: 'assets/icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
  const MJ = await require('mathjax').init({ loader: { load: ['input/tex', 'output/svg', '[tex]/boldsymbol'] }, tex: { packages: { '[+]': ['ams', 'boldsymbol'] } }, svg: { fontCache: 'local' } }), A = MJ.startup.adaptor;
  const set = (html, where) => {
    const bad = [], one = (tex, display) => { const src = tex.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/−/g, '-').trim(), s = A.outerHTML(MJ.tex2svg(src, { display })); if (/data-mjx-error|merror/.test(s)) bad.push(src); return s.replace('<svg ', `<svg aria-label="${esc(src.replace(/\s+/g, ' ')).replace(/>/g, '&gt;')}" `); };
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
    const ids = new Map(); return html.replace(/MJX-(\d+)-/g, (m, n) => { if (!ids.has(n)) ids.set(n, ids.size + 1); return `MJX-${ids.get(n)}-`; });      // numbered by page, so that one page does not change with another
  };
  MJ.tex2svg('x'); set.css = asset('math.css', A.textContent(MJ.svgStylesheet()));
  for (const S of sections) { const r = section(S, set); console.log(r.out, r.notes, 'pages,', r.slides, 'slides'); } site.playgrounds.forEach(playground); site.paths.forEach(coursePath); home(); offline(); console.log('docs/ written');
}
module.exports = { site, sections, OUT, ROOT, load, build: main };
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1); });
