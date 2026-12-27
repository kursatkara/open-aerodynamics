/* A small server for docs/, under /open-aerodynamics/ as on GitHub Pages. node tools/serve.js shows the site on this computer. */
const http = require('http'), fs = require('fs'), path = require('path'), BASE = '/open-aerodynamics/';
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.woff2': 'font/woff2' };
function serve(dir, port = 0) {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith(BASE)) { r.writeHead(404).end(); return; } p = path.join(dir, p.slice(BASE.length)); if (p !== dir && !p.startsWith(dir + path.sep)) { r.writeHead(404).end(); return; } if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  return new Promise(ok => s.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}${BASE}`, close: () => new Promise(done => { s.closeAllConnections(); s.close(done); }) })));
}
// how Chromium starts for the PDFs and the checks: without hinting, letters are as wide as on a Mac or an iPad. With it the text is up to 1% wider
// on some computers, for example those of GitHub, and lines break elsewhere
const LETTERS = { args: ['--font-render-hinting=none'] };
module.exports = { serve, LETTERS }; if (require.main === module) serve(path.join(__dirname, '../docs'), +process.argv[2] || 8000).then(x => console.log(x.url));
