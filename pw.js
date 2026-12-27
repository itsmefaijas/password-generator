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

  /** Password with site rules: o.exclude (characters to leave out), o.symbolSet (custom symbols), o.startLetter. */
  function passwordRules(o) {
    var ex = String(o.exclude || ''), clean = function (s) { return s.split('').filter(function (c) { return ex.indexOf(c) < 0 && !(o.noAmbiguous && /[O0oIl1|`'"]/.test(c)); }).join(''); };
    var sets = { lower: SETS.lower, upper: SETS.upper, digits: SETS.digits, symbols: o.symbolSet != null && o.symbolSet !== '' ? o.symbolSet : SETS.symbols };
    var pools = ['lower', 'upper', 'digits', 'symbols'].filter(function (k) { return o[k]; }).map(function (k) { return clean(sets[k]); }).filter(function (p) { return p.length; });
    if (!pools.length) throw new Error('Pick at least one character type');
    var letters = clean(SETS.lower + SETS.upper).split('').filter(function (c) { return pools.join('').indexOf(c) >= 0; }).join('');
    if (o.startLetter && !letters) throw new Error('Choose letters to start with a letter');
    var len = Math.max(pools.length, Math.min(128, o.length | 0)), all = pools.join(''), pw, guard = 0;
    do {
      pw = o.startLetter ? letters[randInt(letters.length)] : '';
      while (pw.length < len) pw += all[randInt(all.length)];
      if (++guard > 10000) throw new Error('These rules are too tight. Allow more characters.');
    } while (!pools.every(function (p) { for (var j = 0; j < pw.length; j++) if (p.indexOf(pw[j]) >= 0) return true; return false; }));
    var bits = (o.startLetter ? Math.log2(letters.length) + (len - 1) * Math.log2(all.length) : len * Math.log2(all.length));
    return { value: pw, bits: Math.round(bits) };
  }
  /** Numbers people often pick for a PIN. */
  function weakPin(p) {
    var s = String(p);
    if (/^(\d)\1+$/.test(s)) return 'same digit repeated';
    var up = true, down = true; for (var i = 1; i < s.length; i++) { if (+s[i] !== (+s[i - 1] + 1) % 10) up = false; if (+s[i] !== (+s[i - 1] + 9) % 10) down = false; }
    if (up || down) return 'a run of digits';
    if (s.length === 4 && /^(19|20)\d\d$/.test(s)) return 'looks like a year';
    if (s.length === 4 && /^(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])$/.test(s)) return 'looks like a date (DDMM)';
    if (s.length === 4 && /^(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(s)) return 'looks like a date (MMDD)';
    if (s.length >= 4 && s.length % 2 === 0 && s.slice(0, s.length / 2) === s.slice(s.length / 2)) return 'repeats a pattern';
    if (['1004', '2580', '0852', '1212', '6969', '4321', '1010', '2000', '5683', '7777'].indexOf(s) >= 0) return 'a very common PIN';
    return '';
  }
  function pin(len) {
    var n = Math.max(4, Math.min(12, len | 0)), p;
    do { p = ''; for (var i = 0; i < n; i++) p += randInt(10); } while (weakPin(p));
    return { value: p, bits: Math.round(n * Math.log2(10)) };
  }
  function bulk(count, make) { var out = [], n = Math.max(1, Math.min(500, count | 0)); for (var i = 0; i < n; i++) out.push(make().value); return out; }
  /** SHA-1 of text as upper-case hex (used only for the k-anonymity breach check). */
  function sha1Hex(text) {
    return rng().subtle.digest('SHA-1', new TextEncoder().encode(String(text))).then(function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').toUpperCase();
    });
  }
  /** Count for a hash suffix in a Pwned Passwords range reply ("SUFFIX:COUNT" lines). */
  function pwnedCount(suffix, body) {
    var want = String(suffix).toUpperCase(), lines = String(body || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) { var p = lines[i].trim().split(':'); if (p[0].toUpperCase() === want) return Number(p[1]) || 0; }
    return 0;
  }

  return { passwordRules: passwordRules, weakPin: weakPin, pin: pin, bulk: bulk, sha1Hex: sha1Hex, pwnedCount: pwnedCount, password: password, passphrase: passphrase, estimate: estimate, crackTime: crackTime, SETS: SETS, WORDS: WORDS, randInt: randInt };
});
