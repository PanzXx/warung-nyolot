// Memuat berkas hitungan game di Node, urutannya sama dengan index.html. Dipakai tools/uji.js dan tools/panggang.js.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (...F) => { const c = vm.createContext({ console, Math, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, performance, TextDecoder }); for (const f of F) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8').replace(/^const (\w+) = \(\(\) =>/m, 'var $1 = (() =>'), c, { filename: f + '.js' }); return c; };
