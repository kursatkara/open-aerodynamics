/* One work per bullet in the flat reference lists in section sources. */
function validReference(html) {
  // Keep italics for book titles and venues. Ignore attributes, including URLs.
  const text = html.replace(/<(?!\/?i\b)[^>]*>/gi, '').replace(/<i\b[^>]*>/gi, '<i>')
    .replace(/&(?:nbsp|#160|#xA0);/gi, ' ').replace(/&amp;/g, '&')
    .replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ').trim();

  // Ignore punctuation and identifiers inside titles. A trailing note may
  // quote a page name (… on the page “…”.) without citing a second paper.
  let titles = 0;
  const rest = text.replace(/“([^“”]*)”|"([^"]*)"/g, (match, curly, straight, pos) => {
    const title = curly ?? straight;
    if (!/[\p{L}\p{N}]/u.test(title.replace(/<[^>]*>/g, ''))) return match;
    if (!/[,?!]$/.test(title) && !/(?:^|[,;:]) *$/.test(text.slice(0, pos))) return '';
    titles++;
    return '<title>';
  });
  if (titles > 1 || /[“”"]/.test(rest)) return false;

  const journals = (rest.match(/<i>[^<]+<\/i> *\d+(?:\(\d+\))? *,/gi) || []).length;
  // Fold only explicit alternate versions into a single journal article.
  // Keep every other identifier, including any after a publication note.
  let metadata = rest;
  if (journals === 1) {
    metadata = metadata.replace(/\barXiv: *\d{4}\.\d{4,5}(?:v\d+)?, *\d{4}; *published in (?=<i>)/i, '')
      .replace(/\b\d{4}\. arXiv: *\d{4}\.\d{4,5}(?:v\d+)?\.?$/i, '')
      .replace(/\. Conference version: AIAA Paper (?:\d{2}|\d{4})[-–]\d+\.?$/i, '');
  }
  const papers = /\b(?:AIAA +Papers?\b|AIAA[ -]+(?=\d{2,4}[-–]\d)|arXiv *:|SAE Technical Paper\b|CAA Paper\b|AGARD (?:CP|Report)\b)/gi;
  const reports = /\b(?:(?:NASA|NACA)[ /-]+(?:Report|Memo|TM|TN|TR|TP|CR)|ARC R&M)\b/gi;
  const works = journals + (metadata.match(papers) || []).length + (metadata.match(reports) || []).length;
  if (works > 1) return false;
  // One label may introduce two AIAA numbers. A new author after a
  // semicolon may also start a citation with no recognized identifier.
  if (/\bAIAA Papers? (?:\d{2}|\d{4})[-–]\d+ *(?:[,;]|and|&) *(?:\d{2}|\d{4})[-–]\d+/i.test(metadata)) return false;
  if (titles === 1) return !/; *(?:[A-Z]\. |[^;]*?, <title>)/.test(metadata);

  // A venue is not a book title. This includes chapters introduced by "in"
  // and conferences without volume numbers.
  if (works || /, in .*?<i>|<i>[^<]*\b(?:conference|forum|symposium|congress)\b[^<]*<\/i>/i.test(rest)) return false;
  // Books, standards and guides have an italic title. The lists also contain
  // links to playgrounds, notebooks, data and other lessons.
  return /^(?:.*?, )?<i>[^<]+<\/i> *(?:,|\.|$)/i.test(rest) ||
    /^\s*(?:<b>[^<]*<\/b>\s*)?<a\b/i.test(html);
}

module.exports = function onePaper(S, src) {
  for (const [, attrs, list] of src.matchAll(/<ul\b([^>]*)>([\s\S]*?)<\/ul>/gi)) {
    const cls = /(?:^|\s)class\s*=\s*(["'])(.*?)\1/i.exec(attrs);
    if (!cls || !cls[2].split(/\s+/).includes('refs')) continue;
    for (const [, item] of list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
      if (!validReference(item)) throw new Error(`${S.slug}: a reference needs a bullet of its own and a title: ${item.trim().slice(0, 120)}`);
    }
  }
};
