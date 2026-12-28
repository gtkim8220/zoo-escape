// node build.js [이름...] → public/ani/이름.bin
const path = require('path'), { build } = require('./core');
const S = Object.assign({}, require('./land'), require('./sea'), require('./small'), require('./more'), require('./bird'), require('./human'), require('./real'), require('./frog'), require('./myth'));
const a = process.argv.slice(2), N = a.length ? a : Object.keys(S);
if (a[0] === '-l') console.log(Object.keys(S).join(' ')); else for (const n of N) { try { build(S[n](), process.env.OUT || path.join(__dirname, '../../public/ani')); } catch (e) { console.error(n, e.stack.split('\n').slice(0, 4).join('\n')); process.exitCode = 1; } }
