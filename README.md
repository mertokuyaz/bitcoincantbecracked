# Bitcoin Can't Be Cracked

**See, live in your browser, why a Bitcoin address is easy to derive from a private key and impossible to reverse.**

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Languages: English, Türkçe](https://img.shields.io/badge/UI-English%20%7C%20T%C3%BCrk%C3%A7e-orange)

![Screenshot of Bitcoin Can't Be Cracked](docs/screenshot.png)

Bitcoin Can't Be Cracked (`bitcoincantbecracked`) is an interactive page that turns a random private key into a public key, a HASH160 and three kinds of Bitcoin address, timing every step. Then it hides a small key, hands you only its public key, and lets you watch two real attacks try to find it again. You can see how fast the attack cost grows: 16 bits falls in milliseconds, 32 bits in minutes, and 256 bits would take longer than the universe has existed.

The cryptography is written from scratch: about 550 lines of readable JavaScript for secp256k1, SHA-256, RIPEMD-160, Base58Check, bech32/bech32m and Taproot. Nothing is imported, nothing is sent over the network, and every primitive is tested against official test vectors.

## Why I built this

Every so often a headline claims that Bitcoin is about to be "cracked", by a supercomputer, by AI or by a quantum computer, and some people sell their bitcoin out of fear. I built this project to **show** that this fear is misplaced. I don't want you to take my word for it: the page runs the numbers and the attacks in your own browser.

A Bitcoin private key cannot be recovered from its public key or address by any computer that exists today. The fastest supercomputer can't do it, and neither can any quantum computer built so far. Even an imaginary machine doing 10¹⁸ attack steps per second, far beyond any real supercomputer because each step takes many operations, would need about 10¹³ years. That is roughly a thousand times the age of the universe.

This is not a promise that Bitcoin is safe forever, and it is not financial advice. It is a clear look at where the math stands right now, so that people can decide based on evidence instead of headlines.

## What about quantum computers?

This is the one serious long-term question, so here it is without spin:

- **In theory, yes.** Shor's algorithm, run on a large, error-corrected quantum computer, could solve the elliptic curve discrete logarithm problem that protects Bitcoin keys. Hashes such as SHA-256 are far less affected.
- **In practice, not today.** A 2026 analysis puts the requirement at roughly 1,200–2,330 logical qubits, or 0.5–320 million physical qubits. The best machines of 2026 have about 1,000–1,200 physical qubits and at most around a hundred logical ones, and the error-corrected hardware stack needed for the attack does not exist yet ([Quantum Horizon, arXiv 2606.14484](https://arxiv.org/abs/2606.14484)).
- **The estimates are falling, and that is worth watching.** Google Quantum AI estimated in March 2026 that fewer than 500,000 physical qubits could be enough ([The Block](https://www.theblock.co/post/395814/google-quantum-computing-earlier)), and some newer papers assume even smaller, more optimistic hardware.
- **Bitcoin can upgrade.** Post-quantum signature schemes exist, and the Bitcoin community is working on moving to them before such machines arrive.
- **Not every address is equally exposed.** Legacy and SegWit addresses only reveal a hash of the public key until coins are spent from them, which adds a layer a quantum attacker would also have to get past.

The honest summary: Bitcoin cannot be cracked today, and the real quantum risk is a known engineering problem with years of lead time, not a reason to panic.

## What's on the page

| Section | What it shows |
|---|---|
| **The one-way street** | A fresh private key → compressed public key → HASH160 → Taproot (`bc1p…`), SegWit (`bc1q…`) and legacy (`1…`) addresses, on mainnet or testnet, with the time each step takes. |
| **Try to go back** | A secret key of 16 to 40 bits is hidden behind its public key. Run **brute force** (≈ 2ⁿ steps) or **baby-step giant-step** (≈ 2·2ⁿᐟ² steps) and watch the steps, the speed and the result in real time. |
| **Every extra bit doubles the work** | A log-scale chart of how long a full search takes, at your device's measured speed or at 10¹⁸ steps per second, next to a minute, a day, a human lifetime and the age of the universe. |
| **This page checks itself** | On every load the page runs six published test vectors (FIPS 180-4, RIPEMD-160, BIP173, BIP86) and shows the result. |

## The idea in one picture

```mermaid
flowchart LR
    d["Private key d<br/>random 256-bit number"] -->|"d × G<br/>about 1 ms"| Q["Public key Q<br/>a point on the curve"]
    Q -->|"SHA-256, then RIPEMD-160"| H["HASH160<br/>20 bytes"]
    H -->|"Base58Check"| A1["1… legacy (P2PKH)"]
    H -->|"bech32"| A2["bc1q… SegWit (P2WPKH)"]
    Q -->|"BIP341 tweak, bech32m"| A3["bc1p… Taproot (P2TR)"]
    Q -. "discrete logarithm: about 2¹²⁸ steps" .-> d
```

Bitcoin keys live on **secp256k1**, the curve y² = x³ + 7 over the integers modulo the prime p = 2²⁵⁶ − 2³² − 977. A public key is the point Q = d·G, where G is a fixed generator point and d is the private key. Computing d·G takes about 256 doublings and additions. Going the other way, finding d from Q, is the **elliptic curve discrete logarithm problem**, and no method is known that does much better than about √n steps. For secp256k1, √n ≈ 2¹²⁸, which is why a 256-bit key is said to give 128-bit security.

## How far apart the two directions are

Measured in headless Chromium on an ordinary cloud machine. Your numbers will differ, but not by enough to matter.

| Task | Steps | Time |
|---|---|---|
| Private key → public key | ~384 curve operations | ~1 ms |
| Public key → address | 2 hashes | ~0.1 ms |
| Recover a 32-bit key by brute force | ~2.1 × 10⁹ on average | ~30 min |
| Recover the same key with baby-step giant-step | ~1.1 × 10⁵ | under 1 s |
| Recover a real 256-bit key (Pollard's rho) | ~2¹²⁸ ≈ 3.4 × 10³⁸ | ~10²⁵ years at this speed; ~10¹³ years at 10¹⁸ steps/s |

The age of the universe is about 1.4 × 10¹⁰ years.

## Quick start

There is no build step and nothing to install. Because the page uses ES modules, open it through a local web server rather than as a `file://` URL:

```bash
git clone https://github.com/YOUR-USERNAME/bitcoincantbecracked.git
cd bitcoincantbecracked
npm start                  # serves on http://localhost:8000 (via npx serve)
# or, with no Node.js at all:
python3 -m http.server 8000
```

## Tests

```bash
npm test
```

38 tests run on Node's built-in test runner (Node.js 20 or newer). CI runs them on Node 20, 22 and 24.

| Area | Checked against |
|---|---|
| SHA-256 | FIPS 180-4 vectors, including one million "a"s; `node:crypto` for every input length from 0 to 300 bytes |
| RIPEMD-160 | All nine vectors from the original RIPEMD-160 paper; `node:crypto` where available |
| secp256k1 | 12 key pairs generated by OpenSSL (`test/fixtures`); algebraic properties such as n·G = ∞ and (a + b)·G = a·G + b·G |
| Addresses | BIP173 (bech32), BIP350 (bech32m) and BIP86 (Taproot) vectors; known mainnet and testnet values for private key 1; a full BIP86 chain from `xprv` to `bc1p…` |
| Attacks | Brute force and baby-step giant-step edge cases: d = 1, d a multiple of the table size, d = 2ⁿ − 1 |
| Translations | Both languages define the same keys and placeholders; every key used by the page exists |

## Project layout

```
index.html            Page markup
css/style.css         Styles, with light and dark themes
src/secp256k1.js      Field and curve arithmetic: Jacobian coordinates, batch inversion, scalar multiplication, lift_x
src/hash.js           SHA-256, RIPEMD-160, HASH160, BIP340 tagged hashes
src/encode.js         Hex, Base58Check, bech32 and bech32m
src/bitcoin.js        WIF, P2PKH, P2WPKH, P2TR (BIP86), mainnet and testnet
src/search.js         Brute force and baby-step giant-step, written as generators
src/worker.js         Runs searches in a Web Worker so the page stays responsive
src/i18n.js           Every user-facing string, in English and Turkish
src/app.js            Page controller
test/                 node:test suites and OpenSSL reference keys
.github/workflows/    CI and GitHub Pages deployment
```

A few implementation notes worth reading in the source:

- **Jacobian coordinates** avoid a modular inversion on every point addition.
- **Montgomery batch inversion** converts a thousand points back to affine form with a single inversion, which makes baby-step giant-step practical in a browser.
- **Searches are generators** that yield progress events, so the same code drives the Web Worker, a main-thread fallback and the tests.

## Languages

The page opens in **English**. Use the switch in the top-right corner for **Türkçe**. The choice is remembered, and `#tr` at the end of the URL opens the Turkish version directly.

To add a language, copy the `en` block in [`src/i18n.js`](src/i18n.js), translate the values and add a button to the language switch in `index.html`. `test/i18n.test.js` will report any missing key or placeholder.

## Publish it on GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs the tests and, if they pass, deploys the site to `https://YOUR-USERNAME.github.io/bitcoincantbecracked/`.

## Security

**This is teaching code. Do not use it to protect real money.**

- The arithmetic is not constant-time and has no protection against side-channel attacks.
- It has not been independently audited.
- Never send funds to an address generated on this page.

For real wallets, use an audited library such as [libsecp256k1](https://github.com/bitcoin-core/secp256k1) or [@noble/secp256k1](https://github.com/paulmillr/noble-secp256k1).

## Roadmap

Ideas that would fit the project well. Contributions are welcome.

- [ ] **Signatures:** sign and verify with ECDSA (RFC 6979 deterministic nonces) and Schnorr (BIP340), to show why a public key is useful at all.
- [ ] **Nonce reuse:** recover a private key from two signatures that share a nonce, the mistake behind the 2010 PlayStation 3 key leak.
- [ ] **Pollard's rho / kangaroo:** a live demo of the attack that matches baby-step giant-step's speed with almost no memory.
- [ ] **BIP39 and BIP32:** from a 12-word seed phrase to a master key to derived addresses.
- [ ] **A toy curve:** the same equation over a small prime, plotted on a grid, so you can watch multiples of G jump around.
- [ ] **Faster arithmetic:** 32-bit limbs or WebAssembly, benchmarked against native BigInt.

## Contributing

1. Fork the repository and create a branch.
2. Keep the project dependency-free and the code readable; clarity matters more than speed here.
3. Add a test for any new primitive, ideally against an official test vector.
4. Put any new user-facing text in `src/i18n.js`, in both languages.
5. Run `npm test` and open a pull request.

## References

- [SEC 2: Recommended Elliptic Curve Domain Parameters](https://www.secg.org/sec2-v2.pdf), which defines secp256k1
- [BIP173](https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki) (bech32), [BIP350](https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki) (bech32m)
- [BIP340](https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki) (Schnorr signatures), [BIP341](https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki) (Taproot), [BIP86](https://github.com/bitcoin/bips/blob/master/bip-0086.mediawiki) (key derivation for Taproot outputs)
- [The RIPEMD-160 page](https://homes.esat.kuleuven.be/~bosselae/ripemd160.html) by its authors
- Daniel Shanks, *Class number, a theory of factorization, and genera* (1971), where baby-step giant-step first appeared

## License

[MIT](LICENSE)
