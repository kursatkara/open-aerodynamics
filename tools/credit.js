/* The credit in the PDFs: who made the pages, where they are from and under which license. tools/print.js puts it on the pages just before
   it prints them. The website does not show it, because every section has "Cite this section" and the license at its end.
   Every page and slide has one line at the bottom, because single pages are handed in, copied and shown. The notes also have the full
   reference and the license once, above that line on the last page. If this page is full, a short form replaces that line.
   The gas tables have the line at the top.
   `credit` runs in the browser. It returns whether the full form is there, and the pages where a line does not fit. */
const CC = 'https://creativecommons.org/licenses/by/4.0/';
const facts = (site, S, url) => ({ title: S.title, name: site.name, author: site.author, from: site.affiliation, last: site.author.replace(/^(\S+) (.+)$/, '$2, $1'), version: site.version[0], year: site.version[1].slice(0, 4), base: site.base, url, cc: CC });
function credit({ kind, f }) {
  const bare = u => u.replace(/^https:\/\//, '').replace(/\/$/, ''), a = (u, t) => `<a href="${u}">${t}</a>`, css = document.createElement('style'), out = { full: false, low: [], long: [] };
  css.textContent = `.pfoot a,.sfoot a,.credit a,.again a{color:inherit;text-decoration:none}.sfoot{position:absolute;left:80px;bottom:18px;margin:0;font-size:18px;line-height:1.4;color:var(--muted);white-space:nowrap}.pfoot span{white-space:nowrap}
.credit{position:absolute;left:56px;right:56px;bottom:46px;margin:0;padding-top:8px;border-top:1px solid var(--line);font-size:12.5px;line-height:1.42;color:var(--muted)}.credit p{margin:0;font-size:inherit;line-height:inherit}.credit p+p{margin-top:3px}.credit b{color:var(--ink)}.credit a{white-space:nowrap}`; document.head.append(css);
  if (kind === 'tables') { document.querySelectorAll('.tsheet .again > span').forEach(e => { e.innerHTML = `${f.author} · ${f.name} · ${a(f.cc, 'CC BY 4.0')} · ${a(f.url, bare(f.base))}`; const b = e.previousElementSibling; b.style.whiteSpace = e.style.whiteSpace = 'nowrap'; e.style.fontSize = '11.5px'; if (e.getBoundingClientRect().left < b.getBoundingClientRect().right + 12 || e.getBoundingClientRect().right > e.parentNode.getBoundingClientRect().right + 1) out.long.push('sheet'); }); return out; }      // at the top of every sheet
  if (kind === 'slides') {
    document.querySelectorAll('#slides .slide').forEach((s, i) => {
      const p = document.createElement('p'); p.className = 'sfoot';
      p.innerHTML = i ? `${f.author} · ${a(f.url, f.name)} · ${a(f.cc, 'CC BY 4.0')}` : `${f.author}, ${f.from} · ${f.name} · ${a(f.url, bare(f.url))} · ${a(f.cc, 'CC BY 4.0')}`;
      s.append(p); const low = Math.max(...[...s.querySelectorAll('*')].filter(e => e !== p && !e.closest('.sno,.sfoot,.marks,.pad') && e.getClientRects().length).map(e => e.getBoundingClientRect().bottom)), hits = () => p.getBoundingClientRect().top < low + 2;
      if (hits()) { p.style.bottom = '6px'; p.style.lineHeight = '1.2'; out.low.push(s.id); }      // a box to write in that reaches far down
      if (hits() || p.offsetLeft + p.offsetWidth > 1600 - 90) out.long.push(s.id);
    }); return out;
  }
  const pages = [...document.querySelectorAll('#notes .page')], box = document.createElement('div'); box.className = 'credit';
  pages.forEach(p => { const l = p.querySelector('.pfoot').children; l[0].innerHTML = `${l[0].textContent} · ${f.author} · ${a(f.cc, 'CC BY 4.0')} · ${a(f.url, bare(f.base))}`; if (l[0].getBoundingClientRect().right > l[1].getBoundingClientRect().left - 12) out.long.push(p.id); });
  const ref = `${f.last}. “${f.title}.” In <i>${f.name}</i>, version ${f.version}, ${f.year}.`, link = a(f.url, bare(f.url));
  box.innerHTML = `<p><b>To cite:</b> ${ref} ${link}</p>
<p><b>License:</b> text and figures ${a(f.cc, 'CC BY 4.0')} (${bare(f.cc)}), unless a credit says otherwise. You may share and adapt them if you give credit, link to the license and say what you changed.</p>`;
  const p = pages.pop(), foot = p.querySelector('.pfoot'), low = Math.max(...[...p.children].filter(e => e !== foot && getComputedStyle(e).position !== 'absolute').map(e => e.getBoundingClientRect().bottom)), room = e => e.getBoundingClientRect().top - low;
  p.append(box); if (room(box) >= 10) { out.full = true; return out; } box.remove();
  foot.style.cssText = 'bottom:14px;font-size:11px;line-height:1.3;align-items:flex-end';
  foot.children[0].innerHTML = `${ref}<br>${link} · Text and figures: ${a(f.cc, 'CC BY 4.0')}`; if (room(foot) < 0 || foot.children[0].getBoundingClientRect().right > foot.children[1].getBoundingClientRect().left - 12) out.long.push(p.id);
  return out;
}
module.exports = { credit, facts };
