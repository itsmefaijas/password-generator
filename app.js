(function () {
  'use strict';
  var P = window.PW, $ = function (id) { return document.getElementById(id); }, mode = 'pw';
  function meter(bar, bits) { var pct = Math.min(100, bits / 100 * 100); bar.style.width = pct + '%'; bar.style.background = bits < 40 ? '#c0392b' : bits < 60 ? '#e67e22' : bits < 80 ? '#27ae60' : '#1E9FE6'; }
  function gen() {
    var r;
    try {
      r = mode === 'pw' ? P.password({ length: +$('len').value, lower: $('lower').checked, upper: $('upper').checked, digits: $('digits').checked, symbols: $('symbols').checked, noAmbiguous: $('noAmb').checked })
        : P.passphrase({ words: +$('words').value, separator: $('sep').value, capitalize: $('cap').checked, addNumber: $('num').checked });
    } catch (e) { $('out').textContent = e.message; $('strength').textContent = ''; return; }
    $('out').textContent = r.value; meter($('bar'), r.bits);
    $('strength').textContent = r.bits + ' bits of randomness · about ' + P.crackTime(r.bits) + ' to crack at 10 billion guesses a second';
  }
  function setMode(m) { mode = m; $('pwOpts').hidden = m !== 'pw'; $('ppOpts').hidden = m === 'pw'; $('tabPw').setAttribute('aria-pressed', String(m === 'pw')); $('tabPp').setAttribute('aria-pressed', String(m !== 'pw')); gen(); }
  $('tabPw').onclick = function () { setMode('pw'); }; $('tabPp').onclick = function () { setMode('pp'); };
  $('gen').onclick = gen;
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($('out').textContent); $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy'; }, 1200); };
  ['len', 'lower', 'upper', 'digits', 'symbols', 'noAmb', 'words', 'sep', 'cap', 'num'].forEach(function (k) { $(k).addEventListener('input', gen); $(k).addEventListener('change', gen); });
  $('len').addEventListener('input', function () { $('lenOut').textContent = $('len').value; });
  $('words').addEventListener('input', function () { $('wOut').textContent = $('words').value; });
  $('check').addEventListener('input', function () {
    var r = P.estimate($('check').value); meter($('bar2'), r.bits);
    $('checkRes').textContent = $('check').value ? r.label + ' · about ' + r.bits + ' bits · ' + P.crackTime(r.bits) + ' to crack offline' : '';
    var ul = $('checkNotes'); ul.textContent = ''; r.notes.forEach(function (n) { var li = document.createElement('li'); li.textContent = n; ul.appendChild(li); });
  });
  $('show').addEventListener('change', function () { $('check').type = $('show').checked ? 'text' : 'password'; });
  setMode('pw');
})();
