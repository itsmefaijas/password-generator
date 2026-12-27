const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../pw.js');

test('password rules', () => {
  for (let i = 0; i < 200; i++) {
    const r = P.password({ length: 12, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: true });
    assert.equal(r.value.length, 12);
    assert.match(r.value, /[a-z]/); assert.match(r.value, /[A-Z]/); assert.match(r.value, /\d/); assert.match(r.value, /[^a-zA-Z\d]/);
    assert.doesNotMatch(r.value, /[O0oIl1|]/);
  }
  assert.equal(P.password({ length: 20, digits: true }).bits, 66);
  assert.throws(() => P.password({ length: 10 }), /at least one/);
});

test('uniform-ish randomness', () => {
  const c = Array(6).fill(0); for (let i = 0; i < 60000; i++) c[P.randInt(6)]++;
  for (const x of c) assert.ok(x > 9400 && x < 10600, String(c));
});

test('passphrase', () => {
  assert.ok(P.WORDS.length >= 1000 && new Set(P.WORDS).size === P.WORDS.length);
  const r = P.passphrase({ words: 5, separator: ' ', capitalize: true });
  assert.equal(r.value.split(' ').length, 5); assert.match(r.value, /^[A-Z]/);
  assert.equal(r.bits, Math.round(5 * Math.log2(P.WORDS.length)));
  assert.match(P.passphrase({ words: 4, addNumber: true }).value, /\d/);
});

test('estimate and crack time', () => {
  assert.equal(P.estimate('Passw0rd!').label, 'Very weak');
  assert.equal(P.estimate('aaaa1234').label, 'Very weak');
  assert.ok(['Strong', 'Very strong'].includes(P.estimate('tiger-maple-quartz-lantern').label));
  assert.equal(P.crackTime(10), 'instantly');
  assert.equal(P.crackTime(64), '29 years');
  assert.equal(P.crackTime(200), 'longer than the age of the universe');
});

test('site rules', () => {
  for (let i = 0; i < 200; i++) {
    const r = P.passwordRules({ length: 10, lower: true, upper: true, digits: true, symbols: true, symbolSet: '!#', exclude: 'aeiouAEIOU', startLetter: true });
    assert.equal(r.value.length, 10); assert.match(r.value, /^[a-zA-Z]/); assert.doesNotMatch(r.value, /[aeiouAEIOU$%^&*@]/); assert.match(r.value, /[!#]/);
  }
  assert.throws(() => P.passwordRules({ length: 8, digits: true, exclude: '0123456789' }), /at least one/);
  assert.throws(() => P.passwordRules({ length: 8, digits: true, startLetter: true }), /letters/);
  assert.equal(P.passwordRules({ length: 20, digits: true }).bits, 66);
});

test('PINs', () => {
  for (const [p, why] of [['1111', /same/], ['3456', /run/], ['9876', /run/], ['1987', /year/], ['2512', /date/], ['1225', /date/], ['4545', /repeats/], ['2580', /common/]]) assert.match(P.weakPin(p), why, p);
  assert.equal(P.weakPin('7392'), '');
  for (let i = 0; i < 300; i++) { const p = P.pin(4).value; assert.match(p, /^\d{4}$/); assert.equal(P.weakPin(p), ''); }
  assert.equal(P.pin(6).bits, 20);
});

test('bulk and breach check helpers', async () => {
  const list = P.bulk(25, () => P.password({ length: 12, lower: true, digits: true }));
  assert.equal(list.length, 25); assert.equal(new Set(list).size, 25);
  assert.equal(await P.sha1Hex('password'), '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
  assert.equal(P.pwnedCount('1E4C9B93F3F0682250B6CF8331B7EE68FD8', '003D68EB55068C33ACE09247EE4C639306B:3\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9659365\r\n'), 9659365);
  assert.equal(P.pwnedCount('ABC', 'DEF:2'), 0);
});
