# Password Generator

Make strong random passwords or easy-to-remember passphrases, and check how strong a password is. Everything happens in your browser with the Web Crypto random generator; nothing is stored or sent.

**Live demo:** https://itsmefaijas.github.io/password-generator/

## Features

- Passwords 6–64 characters from lowercase, uppercase, digits and symbols, with every chosen type guaranteed (uniformly, by rejection sampling)
- Option to avoid look-alike characters (O/0, l/1, |)
- Passphrases of 3–10 words from an original list of 1326 common English words, with separator, capitals and an optional digit
- Entropy in bits and a plain estimate of cracking time
- Strength checker for your own password: catches common passwords, leetspeak, repeats, keyboard runs and years
- Optional breach check with Have I Been Pwned's free k-anonymity range API: only the first 5 characters of the SHA-1 hash are sent
- Site rules: choose which symbols are allowed, characters to never use, and "must start with a letter"
- PIN generator that skips common PINs (repeats, runs, years, dates)
- Make up to 500 at once, copy them all or download a .txt
- Optional clipboard clearing 30 seconds after copying

## Use it in code

```js
const PW = require('./pw.js');
PW.password({ length: 16, lower: true, upper: true, digits: true, symbols: true });
PW.passphrase({ words: 5, separator: '-', capitalize: true });
PW.estimate('Passw0rd!');   // { label: 'Very weak', … }
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe (code and word list)
