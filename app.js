(function () {
  'use strict';
  var P = window.PW, $ = function (id) { return document.getElementById(id); }, mode = 'pw';
  function meter(bar, bits) { var pct = Math.min(100, bits / 100 * 100); bar.style.width = pct + '%'; bar.style.background = bits < 40 ? '#c0392b' : bits < 60 ? '#e67e22' : bits < 80 ? '#27ae60' : '#1E9FE6'; }
  function make() {
    if (mode === 'pin') return P.pin(+$('pinLen').value);
    if (mode === 'pp') return P.passphrase({ words: +$('words').value, separator: $('sep').value, capitalize: $('cap').checked, addNumber: $('num').checked });
    return P.passwordRules({ length: +$('len').value, lower: $('lower').checked, upper: $('upper').checked, digits: $('digits').checked, symbols: $('symbols').checked, noAmbiguous: $('noAmb').checked, symbolSet: $('symSet').value.replace(/\s/g, ''), exclude: $('exclude').value, startLetter: $('startLetter').checked });
  }
  function gen() {
    var r;
    try {
      r = make();
    } catch (e) { $('out').textContent = e.message; $('strength').textContent = ''; return; }
    $('out').textContent = r.value; meter($('bar'), r.bits);
    $('strength').textContent = r.bits + ' bits of randomness · about ' + P.crackTime(r.bits) + ' to crack at 10 billion guesses a second';
  }
  function setMode(m) { mode = m; $('pwOpts').hidden = m !== 'pw'; $('ppOpts').hidden = m !== 'pp'; $('pinOpts').hidden = m !== 'pin'; $('tabPw').setAttribute('aria-pressed', String(m === 'pw')); $('tabPp').setAttribute('aria-pressed', String(m === 'pp')); $('tabPin').setAttribute('aria-pressed', String(m === 'pin')); gen(); }
  $('tabPw').onclick = function () { setMode('pw'); }; $('tabPp').onclick = function () { setMode('pp'); }; $('tabPin').onclick = function () { setMode('pin'); };
  $('gen').onclick = gen;
  var clearT;
  function copyText(t, b, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(t); b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1200);
    clearTimeout(clearT); if ($('autoClear').checked && navigator.clipboard) clearT = setTimeout(function () { navigator.clipboard.writeText('').catch(function () {}); }, 30000);
  }
  $('copy').onclick = function () { copyText($('out').textContent, $('copy'), 'Copy'); };
  try { $('autoClear').checked = localStorage.getItem('pw-autoclear') === '1'; } catch (e) {}
  $('autoClear').addEventListener('change', function () { try { localStorage.setItem('pw-autoclear', $('autoClear').checked ? '1' : '0'); } catch (e) {} });
  var list = [];
  $('bulkGen').onclick = function () {
    var ol = $('bulkOut'); ol.textContent = '';
    try { list = P.bulk(+$('bulkN').value, make); } catch (e) { ol.appendChild(document.createElement('li')).textContent = e.message; list = []; return; }
    list.forEach(function (v) { var li = document.createElement('li'); li.appendChild(document.createElement('code')).textContent = v; ol.appendChild(li); });
  };
  $('bulkCopy').onclick = function () { if (list.length) copyText(list.join('\n'), $('bulkCopy'), 'Copy all'); };
  $('bulkDl').onclick = function () { if (!list.length) return; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([list.join('\n') + '\n'], { type: 'text/plain' })); a.download = 'passwords.txt'; a.click(); };
  $('pwned').onclick = function () {
    var v = $('check').value, out = $('pwnedOut'); if (!v) { out.textContent = 'Type a password above first.'; return; }
    out.textContent = 'Checking…';
    P.sha1Hex(v).then(function (h) {
      return fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true' } }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (body) {
        var n = P.pwnedCount(h.slice(5), body);
        out.textContent = n ? 'Seen ' + n.toLocaleString('en-US') + ' times in data breaches. Do not use this password anywhere.' : 'Not found in known breaches. That is good, but still use a unique password for each site.';
        out.className = n ? 'error' : 'ok';
      });
    }).catch(function () { out.textContent = 'Could not reach the breach service. Check your connection and try again.'; out.className = 'note'; });
  };
  $('pinLen').addEventListener('input', function () { $('pinOut').textContent = $('pinLen').value; });
  ['len', 'lower', 'upper', 'digits', 'symbols', 'noAmb', 'symSet', 'exclude', 'startLetter', 'pinLen', 'words', 'sep', 'cap', 'num'].forEach(function (k) { $(k).addEventListener('input', gen); $(k).addEventListener('change', gen); });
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
