/* A seal for the tables that tools/make-*.js write into src/shared: the last line holds a hash of all lines above it, so that a cell changed by hand is found by
   tools/check-numbers.js. The scripts call write(file, text). To change a table, change the solver or the script and run the script again. */
const fs = require('fs'), hash = t => require('crypto').createHash('sha256').update(t).digest('hex').slice(0, 16), END = /\/\/ sealed ([0-9a-f]+)\n$/;
const bare = t => t.replace(END, '');
module.exports = { bare, write: (file, text) => { const t = bare(text); fs.writeFileSync(file, `${t}// sealed ${hash(t)}\n`); }, whole: file => { const t = fs.readFileSync(file, 'utf8'), m = END.exec(t); return !!m && m[1] === hash(bare(t)); } };
