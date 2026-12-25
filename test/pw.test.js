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
