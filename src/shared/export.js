/* Saves the notes or the slides as a PDF. The clean PDF was made when the site was built (tools/print.js); here the marks are laid
   over its pages, as vectors. A figure whose values were changed is drawn anew, as a picture, over the one on the page, and typed
   answers are written into their boxes. map = where each block of a page is in the PDF, in the units of the page. */
const Export = (() => {
  let PDFLib = null; const light = {};
  const load = async src => { try { PDFLib = PDFLib || await import(new URL(src, location.href).href); } catch (e) { throw new Error('A part of the site could not be loaded. Check the connection and try again.'); } };
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('The PDF of this section could not be loaded. Check the connection and try again.'); return r; };
  // the colors for paper, whatever the theme on the screen
  function paper(n) { if (!light[n]) { const e = document.createElement('i'); e.className = 'lightscope'; document.body.append(e); light[n] = getComputedStyle(e).getPropertyValue(n).trim(); e.remove(); } return light[n]; }
  const rgb = h => PDFLib.rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

  /* draws an SVG figure on a canvas: line, polyline, polygon, path, circle, rect and text, as fig.js makes them */
  function picture(svg, k) {
    const box = document.createElement('div'); box.className = 'lightscope'; box.style.cssText = 'position:absolute;left:0;top:0;width:704px;opacity:0;pointer-events:none;z-index:-1'; const fig = document.createElement('figure'), q = svg.cloneNode(true); fig.append(q); box.append(fig); document.body.append(box);
    const V = svg.viewBox.baseVal, cv = document.createElement('canvas'); cv.width = Math.round(V.width * k); cv.height = Math.round(V.height * k); const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#fff'; c.fillRect(0, 0, V.width, V.height);
    q.querySelectorAll('line,polyline,polygon,path,circle,rect,text').forEach(e => {
      const s = getComputedStyle(e), a = n => parseFloat(e.getAttribute(n) || 0), fill = s.fill !== 'none' && s.fill, stroke = s.stroke !== 'none' && s.stroke; c.save(); c.lineWidth = parseFloat(s.strokeWidth) || 1; c.lineJoin = s.strokeLinejoin; c.lineCap = s.strokeLinecap; c.setLineDash((e.getAttribute('stroke-dasharray') || '').split(/[ ,]+/).filter(Boolean).map(Number)); if (fill) c.fillStyle = fill; if (stroke) c.strokeStyle = stroke;
      if (e.tagName === 'text') {
        const m = e.transform.baseVal.consolidate(); if (m) c.transform(m.matrix.a, m.matrix.b, m.matrix.c, m.matrix.d, m.matrix.e, m.matrix.f); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; c.textAlign = { middle: 'center', end: 'right' }[s.textAnchor] || 'left';
        if (stroke) c.strokeText(e.textContent, a('x'), a('y')); c.fillText(e.textContent, a('x'), a('y'));
      } else {
        const p = new Path2D(e.tagName === 'path' ? e.getAttribute('d') : undefined);
        if (e.tagName === 'line') { p.moveTo(a('x1'), a('y1')); p.lineTo(a('x2'), a('y2')); } else if (e.points) { [...e.points].forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y))); if (e.tagName === 'polygon') p.closePath(); } else if (e.tagName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 2 * Math.PI); else if (e.tagName === 'rect') p.rect(a('x'), a('y'), a('width'), a('height'));
        if (fill) c.fill(p); if (stroke) c.stroke(p);
      }
      c.restore();
    });
    box.remove(); return new Promise(ok => cv.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
  }

  // the words of a figure, as one picture of its size
  function wordsOf(m, k) {
    const cv = document.createElement('canvas'), pad = 12; cv.width = Math.ceil((m.e[0] + 2 * pad) * k); cv.height = Math.ceil((m.e[1] + 2 * pad) * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(pad, pad);
    Ink.inFigure(m).forEach(q => { if (q.q == null) return; c.font = `${q.s}px ${Ink.css('--f-body')}`; c.fillStyle = paper(Ink.ink(q.c)); c.fillText(q.q, q.x, q.y); }); return new Promise(ok => cv.toBlob(async b => ok({ bytes: new Uint8Array(await b.arrayBuffer()), pad, w: cv.width / k, h: cv.height / k }), 'image/png'));
  }
  // a text as a picture, so that every letter and symbol the reader can type is in the PDF
  function letters(m) {
    const t = Ink.words(m), k = 5, cv = document.createElement('canvas'), w = t.w + 4; cv.width = Math.ceil(w * k); cv.height = Math.ceil(t.h * k); const c = cv.getContext('2d'); c.scale(k, k); c.font = `${m.w}px ${Ink.css('--f-body')}`; c.fillStyle = paper(Ink.token(m)); t.l.forEach((x, i) => c.fillText(x, 0, t.base + i * t.h / t.l.length));
    return new Promise(ok => cv.toBlob(async b => ok({ bytes: new Uint8Array(await b.arrayBuffer()), w: cv.width / k, h: cv.height / k }), 'image/png'));
  }
  // the color and the lines of the design, laid over the page like a tint: what is dark stays dark
  function paperOn(page, lines, unit, BlendMode, LineCapStyle) {
    const { width, height } = page.getSize(), s = width / unit, blendMode = BlendMode.Multiply, c = paper('--paper'), rule = rgb(paper('--rule')), slide = unit > 1000; if (c !== '#ffffff') page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(c), blendMode });
    const put = (step, o, cross) => { for (let y = step; y < height / s; y += step) page.drawLine({ start: { x: 0, y: height - y * s }, end: { x: width, y: height - y * s }, color: rule, blendMode, thickness: s, opacity: 0.26, ...o }); if (cross) for (let x = step; x < unit; x += step) page.drawLine({ start: { x: x * s, y: 0 }, end: { x: x * s, y: height }, color: rule, blendMode, thickness: s, opacity: 0.26, ...o }); };
    if (lines === 'ruled') put(slide ? 40 : 32); else if (lines === 'grid') put(slide ? 40 : 24, {}, true); else if (lines === 'eng') { put(16, { opacity: 0.2 }, true); put(80, { opacity: 0.2 }, true); } else if (lines === 'dots') { const g = slide ? 40 : 22; put(g, { dashArray: [0.01, g * s], lineCap: LineCapStyle.Round, thickness: 2.4 * s, opacity: 0.6 }); }
  }

  // some pages of the PDF as a file of its own; the name is a picture, so that every letter is possible
  async function some(doc, pages, { only, name, day }, unit, title) {
    await doc.flush(); const out = await PDFLib.PDFDocument.create(), keep = pages.map((p, i) => (only.includes(p.key) ? i : -1)).filter(i => i >= 0), l = await out.copyPages(doc, keep), cv = document.createElement('canvas'), k = 4, w = unit - 112; cv.width = w * k; cv.height = 20 * k; const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = paper('--ink');
    const put = (text, px, x) => { c.font = `${px}px ${Ink.css('--f-body')}`; c.textAlign = x ? 'right' : 'left'; c.fillText(text, x, 15, w - 170); }; put(name ? `Name: ${name}` : 'Name:', 15, 0); put(day, 13, w);
    const top = await out.embedPng(await new Promise(ok => cv.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'))); l.forEach(p => { out.addPage(p); const { width, height } = p.getSize(), s = width / unit; p.drawImage(top, { x: 56 * s, y: height - 40 * s, width: w * s, height: 20 * s }); }); out.setTitle(title.replace(/notes$/, 'practice')); return out;
  }

  /* The grain of the pencil in the PDF: a soft mask over the page, made of gray tiles, so that the lines stay outlines and the file small. A tile holds one
     more row and column of its pattern on each side, which lie under its neighbors, or some readers show a seam between two of them. */
  function grains(doc) {
    const { context } = doc, tiles = [], made = {};
    const tile = g => { if (tiles[g]) return tiles[g]; const { n, a } = Ink.grain(g), N = n + 2, b = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = a[(y + n - 1) % n * n + (x + n - 1) % n]; return (tiles[g] = context.register(context.flateStream(b, { Type: 'XObject', Subtype: 'Image', Width: N, Height: N, ColorSpace: 'DeviceGray', BitsPerComponent: 8, Interpolate: true }))); };
    return (g, w, h, z) => {           // z = the size of a tile on this page
      const k = [g, w, h, z].join(); if (made[k]) return made[k]; const { n } = Ink.grain(g), e = z / n, q = v => v.toFixed(3), l = []; for (let y = 0; y < h; y += z) for (let x = 0; x < w; x += z) l.push(`q ${q(z + 2 * e)} 0 0 ${q(z + 2 * e)} ${q(x - e)} ${q(h - y - z - e)} cm /T Do Q`);
      const form = context.register(context.flateStream(l.join('\n'), { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, w, h], Group: { Type: 'Group', S: 'Transparency', CS: 'DeviceGray' }, Resources: { XObject: { T: tile(g) } } }));
      return (made[k] = context.register(context.obj({ Type: 'ExtGState', SMask: { Type: 'Mask', S: 'Luminosity', G: form } })));
    };
  }

  /* pages = [{ key, own (an added empty page), marks, guests: [{ from, part, m }] (marks of a neighbor that reach into this page), figs: [{ svg, b, dy, x, w, h }], fields: [{ text, b, dy, x, size }] }] in the order of the PDF;
     dy = how far below the top of its block b. part = { only: [keys], name, day } gives these pages alone, with the name and the day at the top */
  async function make({ pdf, map, pages, unit, lib: src, title, design, part }) {
    const [bytes, tops] = await Promise.all([get(pdf).then(r => r.arrayBuffer()), get(map).then(r => r.json()), load(src)]);
    const { PDFDocument, BlendMode, LineCapStyle, StandardFonts, pushGraphicsState, popGraphicsState, setLineJoin, LineJoinStyle, radians, setGraphicsState } = PDFLib, doc = await PDFDocument.load(bytes, { updateMetadata: false }), num = pages.some(p => p.fields.length) && await doc.embedFont(StandardFonts.TimesRoman);
    if (doc.getPageCount() !== pages.filter(p => !p.own).length) throw new Error('The PDF belongs to another version of this section. Reload the page and try again.'); doc.setTitle(title);
    const grain = grains(doc), { width: W0, height: H0 } = doc.getPage(0).getSize(); pages.forEach((p, i) => { if (p.own) doc.insertPage(i, [W0, H0]); }); const sheets = doc.getPages(), high = H0 / W0 * unit;      // the reader's own pages
    for (let i = 0; i < pages.length; i++) {
      const { key, marks, figs, fields, guests } = pages[i], page = sheets[i], { width, height } = page.getSize(), s = width / unit, top = tops[key] || {};
      if (design != null) paperOn(page, design, unit, BlendMode, LineCapStyle);
      for (const f of figs) { const im = await doc.embedPng(await picture(f.svg, 4)), y = top[f.b]; page.drawImage(im, { x: f.x * s, y: height - (y + f.dy + f.h) * s, width: f.w * s, height: f.h * s }); }
      /* An answer stays in its box: the letters get smaller, down to 11 of 16 units. What is still too long stands below the answers in full, with a word in the box that says so. */
      const under = {}, wide = (t, z) => num.widthOfTextAtSize(t, z), ink = rgb(paper('--pen-blue')), put = (t, x, y, z) => page.drawText(t, { x: x * s, y: height - y * s, size: z * s, font: num, color: ink });
      for (const f of fields) {
        const y = top[f.b] + f.dy, z = Math.min(f.size, f.size * f.room / wide(f.text, f.size)); if (z >= 11) { put(f.text, f.x, y + z * 0.33, z); continue; }
        put('see below', f.x, y + 4, 12); const l = ['']; for (const c of `${f.name}: ${f.text}`) { if (wide(l[l.length - 1] + c, 13) > f.below.w) l.push(''); l[l.length - 1] += c; }
        const n = under[f.b] || 0; l.forEach((t, k) => put(t, f.below.x, top[f.b] + f.below.dy + 14 + 15 * (n + k), 13)); under[f.b] = n + l.length;
      }
      page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round));
      // A mark that reaches into the next page of the continuous notes is on that page too, if much of it is there or its own page of the PDF has no room for it.
      const here = guests.filter(g => { const at = tops[g.from] || {}, own = pages.find(p => p.key === g.from).marks.find(m => m.i === g.m.i), b = Ink.boxOf(own), dy = own.b && at[own.b] != null ? at[own.b] - own.y : 0; return g.part > 0.3 || b[3] + dy > high || b[1] + dy < 0; }).map(g => g.m), all = [...marks, ...here];
      const layer = m => (m.t === 'im' ? 0 : m.t === 'hl' ? 1 : m.t === 'pc' ? 2 : 3), down = m => (m.b && top[m.b] != null ? top[m.b] - m.y : 0);
      const lines = all.filter(m => m.t === 'pc').flatMap(m => Ink.coats(m, down(m)).map(o => [o, rgb(paper(Ink.token(m)))])), graphite = () => [0, 1, 2].forEach(g => {
        const l = lines.filter(q => q[0].g === g); if (!l.length) return; page.pushOperators(pushGraphicsState(), setGraphicsState(page.node.newExtGState('Grain', grain(g, width, height, Ink.TILE * (unit > 1000 ? 1.75 : 1) * s))));
        for (const [o, c] of l) page.drawSvgPath(o.d, { x: 0, y: height, scale: s, ...(o.w ? { borderColor: c, borderWidth: o.w, borderLineCap: LineCapStyle.Round, borderOpacity: o.at, ...(o.dash ? { borderDashArray: o.dash } : {}) } : { color: c, opacity: o.at }) }); page.pushOperators(popGraphicsState());
      });
      for (const k of [0, 1, 2, 3]) { if (k === 2) graphite(); else for (const m of all.filter(m => layer(m) === k)) {
        if (Ink.BOXED[m.t]) {          // drawn in units of its own, then moved, scaled and turned
          const q = { ...m, p: [[m.p[0][0], m.p[0][1] + down(m)]] }, k = m.k || 1, rotate = radians(-(m.a || 0)), at = (x, y) => { const v = Ink.outOf(q, x, y); return { x: v[0] * s, y: height - v[1] * s }; };
          const put = async (b, x, y, w, h) => { const im = await (b[0] === 0xff ? doc.embedJpg(b) : doc.embedPng(b)); page.drawImage(im, { ...at(x, y + h), width: w * s, height: h * s, rotate }); }, path = (d, o) => page.drawSvgPath(d, { ...at(0, 0), scale: s * k, rotate, ...o }), line = (c, w, dash) => ({ borderColor: c, borderWidth: w, borderLineCap: LineCapStyle.Round, ...(dash ? { borderDashArray: dash } : {}) });
          if (m.t === 'tx') { const { bytes: b, w, h } = await letters(m); await put(b, 0, 0, w, h); } else if (m.t === 'im') await put(Uint8Array.from(atob(m.x.slice(m.x.indexOf(',') + 1)), c => c.charCodeAt(0)), 0, 0, m.e[0] * k, m.e[1] * k);
          else if (m.t === 'eq') m.m.forEach(p => { const c = rgb(p.c || paper(Ink.token(m))); path(p.d, p.w ? line(c, p.w) : { color: c }); });
          else { Ink.inFigure(m).forEach(p => { if (p.q != null) return; const c = rgb(paper(Ink.ink(p.c))); if (p.tint) path(p.d, { color: c, opacity: Ink.TINT }); path(p.d, line(c, p.w, p.dash)); }); const l = await wordsOf(m, Math.min(6, 5 * k)); await put(l.bytes, -l.pad * k, -l.pad * k, l.w * k, l.h * k); }
          continue;
        }
        const o = Ink.outline(m, down(m)), c = rgb(paper(Ink.token(m))); if (o.tint) page.drawSvgPath(o.d, { x: 0, y: height, scale: s, color: c, opacity: Ink.TINT });
        page.drawSvgPath(o.d, { x: 0, y: height, scale: s, ...(o.fill ? { color: c } : { borderColor: c, borderWidth: o.w, borderLineCap: LineCapStyle.Round, ...(o.dash ? { borderDashArray: o.dash } : {}) }), ...(m.t === 'hl' ? { blendMode: BlendMode.Multiply } : {}) });
      } }
      page.pushOperators(popGraphicsState());
    }
    return new Blob([await (part ? await some(doc, pages, part, unit, title) : doc).save()], { type: 'application/pdf' });
  }

  // On an iPad or iPhone the share sheet saves to Files, AirDrop or a notes app; elsewhere it is a normal download.
  const IOS = /iP(ad|hone|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // true = done; false = Safari wants a new tap before it opens the share sheet, because making the file took too long
  async function deliver(blob, name) {
    const D = Export.hook; if (D) return D(blob, name); const files = [new File([blob], name, { type: blob.type })];
    if (IOS && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  }
  return { make, deliver, picture };
})();
