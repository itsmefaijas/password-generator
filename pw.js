/* Password + passphrase generation and strength. Browser: window.PW. Node: require('./pw.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./words.js'));
  else root.PW = factory(root.WORDS);
})(typeof self !== 'undefined' ? self : this, function (WORDS) {
  'use strict';
  var SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?/~' };
  var AMBIGUOUS = /[O0oIl1|`'"]/g;
  function rng() { return typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : require('crypto').webcrypto; }
  function randInt(n) { var lim = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do { rng().getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
  /** o: {length, lower, upper, digits, symbols, noAmbiguous} */
  function password(o) {
    var pools = ['lower', 'upper', 'digits', 'symbols'].filter(function (k) { return o[k]; }).map(function (k) { var s = SETS[k]; return o.noAmbiguous ? s.replace(AMBIGUOUS, '') : s; });
    if (!pools.length) throw new Error('Pick at least one character type');
    var len = Math.max(pools.length, Math.min(128, o.length | 0)), all = pools.join(''), pw;
    // rejection: regenerate until every chosen type is present (keeps the distribution uniform over valid passwords)
    do { pw = ''; for (var i = 0; i < len; i++) pw += all[randInt(all.length)]; }
    while (!pools.every(function (p) { for (var j = 0; j < pw.length; j++) if (p.indexOf(pw[j]) >= 0) return true; return false; }));
    return { value: pw, bits: Math.round(len * Math.log2(all.length)) };
  }
  /** o: {words, separator, capitalize, addNumber} */
  function passphrase(o) {
    var n = Math.max(3, Math.min(12, o.words | 0)), list = [];
    for (var i = 0; i < n; i++) { var w = WORDS[randInt(WORDS.length)]; list.push(o.capitalize ? w[0].toUpperCase() + w.slice(1) : w); }
    var bits = n * Math.log2(WORDS.length);
    if (o.addNumber) { var pos = randInt(n); list[pos] += String(randInt(10)); bits += Math.log2(10 * n); }
    return { value: list.join(o.separator == null ? '-' : o.separator), bits: Math.round(bits) };
  }
  var COMMON = ['123456', 'password', '12345678', 'qwerty', '123456789', '12345', '111111', '1234567', 'iloveyou', 'admin', 'welcome', 'abc123', 'password1', 'qwerty123', '000000', 'letmein', 'monkey', 'dragon', 'football', 'sunshine', 'princess', 'master', 'shadow', 'baseball', 'superman', 'trustno1', '1q2w3e4r', 'zaq12wsx', 'pakistan', 'india123', 'dubai', 'oman123'];
  /** rough estimate for a typed password: pool × length with penalties */
  function estimate(pw) {
    var s = String(pw || ''); if (!s) return { bits: 0, label: 'Empty', notes: [] };
    var notes = [], pool = 0;
    if (/[a-z]/.test(s)) pool += 26; if (/[A-Z]/.test(s)) pool += 26; if (/\d/.test(s)) pool += 10; if (/[^a-zA-Z\d]/.test(s)) pool += 33;
    var len = Array.from(s).length, bits = len * Math.log2(Math.max(pool, 2));
    var lower = s.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!]/g, 'i').replace(/0/g, 'o').replace(/\$/g, 's');
    if (COMMON.some(function (c) { return lower.indexOf(c) >= 0; })) { bits = Math.min(bits, 10); notes.push('Contains a very common password.'); }
    if (/(.)\1{2,}/.test(s)) { bits -= 10; notes.push('Has repeated characters.'); }
    if (/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv)/i.test(s)) { bits -= 12; notes.push('Has a keyboard or number run.'); }
    if (/(19|20)\d{2}/.test(s)) { bits -= 6; notes.push('Looks like it contains a year.'); }
    if (len < 12) notes.push('Use at least 12 characters (16+ is better).');
    bits = Math.max(0, Math.round(bits));
    var label = bits < 28 ? 'Very weak' : bits < 40 ? 'Weak' : bits < 60 ? 'Fair' : bits < 80 ? 'Strong' : 'Very strong';
    return { bits: bits, label: label, notes: notes };
  }
  /** time to try half the space at `rate` guesses per second */
  function crackTime(bits, rate) {
    rate = rate || 1e10; var sec = Math.pow(2, bits - 1) / rate;
    var u = [['seconds', 60], ['minutes', 60], ['hours', 24], ['days', 365], ['years', 1e3], ['thousand years', 1e3], ['million years', 1e3], ['billion years', Infinity]], i = 0, v = sec;
    if (v < 1) return 'instantly';
    while (i < u.length - 1 && v >= u[i][1]) { v /= u[i][1]; i++; }
    return v >= 1000 && i === u.length - 1 ? 'longer than the age of the universe' : Math.round(v) + ' ' + u[i][0];
  }
  return { password: password, passphrase: passphrase, estimate: estimate, crackTime: crackTime, SETS: SETS, WORDS: WORDS, randInt: randInt };
});
