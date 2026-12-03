/**
 * User-interface strings. English is the default; Turkish is an option.
 *
 * - Static text in index.html carries a data-i18n="key" attribute and is
 *   filled from these dictionaries (the English text in the HTML is only a
 *   fallback for the first paint).
 * - Dynamic text is built with t(key, vars). "{name}" placeholders are
 *   replaced by vars.name; a value can also be a function of vars, which is
 *   how English plurals are handled.
 *
 * To add a language: copy the `en` block, translate every value and add the
 * code to LANGS. test/i18n.test.js checks that no key is missing.
 */

const plural = (one, many) => ({ n }) => (n === 1 ? one : many);

export const STRINGS = {
  en: {
    'meta.title': 'Bitcoin Can’t Be Cracked',
    'locale': 'en-US',

    'hero.title': 'Private key to address: a one-way street',
    'hero.lede': 'Bitcoin uses the secp256k1 curve. Every value below is computed live in your browser. Going forward takes milliseconds; there is no known way back.',
    'hero.new': 'New key',
    'hero.one': 'Test: key = 1',
    'net.mainnet': 'Mainnet',
    'net.testnet': 'Testnet',

    'st1.title': 'Private key',
    'st1.sub': 'A random 256-bit number, d',
    'st1.wif': 'WIF format (what wallets show)',
    'st2.title': 'Public key',
    'st2.sub': 'A point on the curve, Q = d × G',
    'st2.prefix': 'Prefix 02/03 says whether Y is even or odd, then comes X',
    'arrow.hash': 'SHA-256, RIPEMD-160',
    'st3.title': 'HASH160',
    'st3.sub': 'A 160-bit fingerprint of the public key',
    'st3.taproot': 'Taproot skips this step: its address carries a tweaked public key instead.',
    'arrow.encode': 'Base58Check / bech32(m)',
    'arrow.instant': 'instant',
    'st4.title': 'Address',
    'st4.sub': 'The part you share with everyone',
    'st4.taproot': 'Taproot (bc1p…)',
    'st4.segwit': 'SegWit (bc1q…)',
    'st4.legacy': 'Legacy (1…)',
    'copy.idle': 'Copy SegWit address',
    'copy.done': 'Copied',
    'copy.fail': 'Copy failed, select the text instead',

    'back.measuring': 'The way back: measuring…',
    'back.title': 'The way back: about {time} at this device’s speed',
    'back.note': 'The best known attack for recovering a private key from a public key or address, Pollard’s rho, needs roughly 2¹²⁸ steps.',
    'hero.note': 'Keys are generated in your browser with crypto.getRandomValues and never leave it. This page is for learning: do not send money to these addresses.',

    'attack.title': 'Try to go back',
    'attack.lede': 'A secret d is picked and the search is only given its public key, d × G. Brute force walks through every point: d = 1, 2, 3… Baby-step giant-step builds a lookup table first and cuts the work down to about the square root.',
    'attack.method': 'Method',
    'attack.brute': 'Brute force',
    'attack.bsgs': 'Baby-step giant-step',
    'attack.size': 'Key size',
    'attack.bits': '{n} bits',
    'attack.estimate': 'Worst case: {worst} steps, about {time} on this device. Average: {avg}.',
    'attack.start': 'Start search',
    'attack.stop': 'Stop',
    'attack.tried': 'points tried',
    'attack.steps': 'steps taken',
    'attack.axis': 'worst case: {worst} steps',
    'attack.rate': 'steps / second',
    'attack.elapsed': 'elapsed',
    'attack.target': 'target public key (start of X)',
    'attack.correct': '(correct)',
    'attack.wrong': '(WRONG)',
    'attack.foundBrute': 'Found it: d = {k} {check}. The same method would need about {time} on average for a 256-bit key.',
    'attack.foundBsgs': 'Found it: d = {k} {check} in just {steps} steps. Brute force would need about {bruteSteps} steps on average, roughly {time}.',
    'attack.stopped': 'Stopped.',
    'attack.notFound': 'Key not found.',

    'ladder.title': 'Every extra bit doubles the work',
    'ladder.lede': 'Time to try every possibility, on a log scale. The dashed lines are there for perspective: a minute, a day, a human lifetime, the age of the universe.',
    'ladder.mine': 'This device’s speed',
    'ladder.huge': '10¹⁸ steps per second',
    'ladder.tryAll': 'try every key',
    'ladder.real': '256 bits, a real key',
    'ladder.rho': 'Pollard’s rho, ~2¹²⁸ steps',
    'ref.minute': '1 minute',
    'ref.day': '1 day',
    'ref.life': 'human lifetime',
    'ref.universe': 'age of the universe',
    'ladder.why': 'Why 2¹²⁸ and not 2²⁵⁶? Generic attacks such as baby-step giant-step and Pollard’s rho finish in about √n steps. For secp256k1, √n ≈ 2¹²⁸, so a 256-bit key gives 128-bit security. Run the 32-bit search above to see the gap for yourself.',

    'fact1.title': 'The curve: secp256k1',
    'fact1.p1': 'The equation is y² = x³ + 7, taken modulo a large prime p. Computing d × G is easy; getting d back from Q, the elliptic curve discrete logarithm problem, is hard.',
    'fact1.p2': 'Since the 2021 Taproot upgrade, Bitcoin also uses Schnorr signatures on the same curve (BIP340, BIP341).',
    'fact2.title': 'Two locks, not one',
    'fact2.p1': 'Legacy and SegWit addresses don’t reveal the public key, only its HASH160. The key shows up on-chain the first time coins are spent from that address. Taproot addresses, by contrast, contain the public key directly.',
    'fact2.p2': 'To crack a hashed address, an attacker has to get past the hash and then the curve. Neither has a known shortcut.',
    'fact3.title': 'Where the real risk is',
    'fact3.p1': 'People, not math: weak randomness, “brain wallets” derived from a phrase, seed words that get lost or shared.',
    'fact3.p2': 'In the long run, a large enough quantum computer could solve this problem with Shor’s algorithm. No such machine exists today.',

    'check.title': 'This page checks itself',
    'check.running': 'Running test vectors…',
    'check.sha': 'SHA-256("abc"), FIPS 180-4',
    'check.ripemd': 'RIPEMD-160("abc"), official test vector',
    'check.key1': 'Private key 1 → {addr}',
    'check.key1bip173': 'Private key 1 → {addr} (BIP173)',
    'check.bip86': 'BIP86 internal key → bc1p5cyxnuxm…kedrcr',
    'check.bip86xprv': 'BIP86 xprv → private key → the same Taproot address',
    'check.failed': ': FAILED',

    'footer.text': 'MIT-licensed, dependency-free open source. Built on:',

    'aria.lang': 'Language',
    'aria.net': 'Network',
    'aria.method': 'Method',
    'aria.size': 'Key size',
    'aria.speed': 'Speed',

    'unit.ms': 'ms',
    'unit.s': 's',
    'unit.min': 'min',
    'unit.hour': plural('hour', 'hours'),
    'unit.day': plural('day', 'days'),
    'unit.year': plural('year', 'years'),
  },

  tr: {
    'meta.title': 'Bitcoin Can’t Be Cracked',
    'locale': 'tr-TR',

    'hero.title': 'Özel anahtardan adrese tek yön',
    'hero.lede': 'Bitcoin, secp256k1 eğrisini kullanır. Aşağıdaki her değer şu an tarayıcında hesaplanıyor: ileri gitmek milisaniyeler sürüyor, geri dönmenin bilinen bir yolu yok.',
    'hero.new': 'Yeni anahtar üret',
    'hero.one': 'Test: anahtar = 1',
    'net.mainnet': 'Ana ağ',
    'net.testnet': 'Testnet',

    'st1.title': 'Özel anahtar',
    'st1.sub': '256 bitlik rastgele sayı, d',
    'st1.wif': 'WIF biçimi (cüzdanların gösterdiği)',
    'st2.title': 'Açık anahtar',
    'st2.sub': 'Eğri üzerinde bir nokta, Q = d × G',
    'st2.prefix': 'Önek 02/03, Y’nin çift mi tek mi olduğunu söyler; ardından X gelir',
    'arrow.hash': 'SHA-256, RIPEMD-160',
    'st3.title': 'HASH160',
    'st3.sub': 'Açık anahtarın 160 bitlik özeti',
    'st3.taproot': 'Taproot bu adımı atlar: adreste açık anahtarın ayarlanmış (tweak) hâli durur.',
    'arrow.encode': 'Base58Check / bech32(m)',
    'arrow.instant': 'anında',
    'st4.title': 'Adres',
    'st4.sub': 'Herkesle paylaşılan kısım',
    'st4.taproot': 'Taproot (bc1p…)',
    'st4.segwit': 'SegWit (bc1q…)',
    'st4.legacy': 'Eski tip (1…)',
    'copy.idle': 'SegWit adresini kopyala',
    'copy.done': 'Kopyalandı',
    'copy.fail': 'Kopyalanamadı, metni seç',

    'back.measuring': 'Geri dönüş: ölçülüyor…',
    'back.title': 'Geri dönüş: bu cihazın hızında yaklaşık {time}',
    'back.note': 'Açık anahtardan ya da adresten özel anahtarı bulmak için bilinen en iyi saldırı (Pollard rho) yaklaşık 2¹²⁸ adım ister.',
    'hero.note': 'Anahtarlar tarayıcında, crypto.getRandomValues ile üretilir ve hiçbir yere gönderilmez. Bu sayfa eğitim amaçlıdır: buradaki adreslere para gönderme.',

    'attack.title': 'Geri dönmeyi deneyelim',
    'attack.lede': 'Gizli bir d seçiliyor, aramaya sadece açık anahtar (d × G) veriliyor. Kaba kuvvet d = 1, 2, 3… diye her noktayı dener. Bebek adım / dev adım ise önce bir tablo kurar ve işi karekökü kadar adıma indirir.',
    'attack.method': 'Yöntem',
    'attack.brute': 'Kaba kuvvet',
    'attack.bsgs': 'Bebek adım / dev adım',
    'attack.size': 'Anahtar uzunluğu',
    'attack.bits': '{n} bit',
    'attack.estimate': 'En kötü durumda {worst} adım, bu cihazda yaklaşık {time}. Ortalama: {avg}.',
    'attack.start': 'Aramayı başlat',
    'attack.stop': 'Durdur',
    'attack.tried': 'denenen nokta',
    'attack.steps': 'atılan adım',
    'attack.axis': 'en kötü: {worst} adım',
    'attack.rate': 'adım / saniye',
    'attack.elapsed': 'geçen süre',
    'attack.target': 'hedef açık anahtar (X’in başı)',
    'attack.correct': '(doğru)',
    'attack.wrong': '(HATALI)',
    'attack.foundBrute': 'Bulundu: d = {k} {check}. Aynı yöntemle 256 bitlik bir anahtar ortalama {time} sürerdi.',
    'attack.foundBsgs': 'Bulundu: d = {k} {check}, sadece {steps} adımda. Kaba kuvvet ortalama {bruteSteps} adım, yani yaklaşık {time} sürerdi.',
    'attack.stopped': 'Durduruldu.',
    'attack.notFound': 'Anahtar bulunamadı.',

    'ladder.title': 'Her bit işi iki katına çıkarır',
    'ladder.lede': 'Tüm olasılıkları taramanın süresi, logaritmik ölçekte. Kesikli çizgiler zamanı ölçeklemek için: bir dakika, bir gün, bir insan ömrü, evrenin yaşı.',
    'ladder.mine': 'Bu cihazın hızı',
    'ladder.huge': 'Saniyede 10¹⁸ adım',
    'ladder.tryAll': 'tüm anahtarları dene',
    'ladder.real': '256 bit, gerçek anahtar',
    'ladder.rho': 'Pollard rho, ~2¹²⁸ adım',
    'ref.minute': '1 dakika',
    'ref.day': '1 gün',
    'ref.life': 'insan ömrü',
    'ref.universe': 'evrenin yaşı',
    'ladder.why': 'Neden 2²⁵⁶ değil de 2¹²⁸? Bebek adım / dev adım ve Pollard rho gibi genel saldırılar yaklaşık √n adımda sonuca ulaşır. secp256k1 için √n ≈ 2¹²⁸, yani 256 bitlik bir anahtar 128 bitlik güvenlik sağlar. Yukarıdaki 32 bitlik denemede bu farkı kendin görebilirsin.',

    'fact1.title': 'Eğri: secp256k1',
    'fact1.p1': 'Denklem y² = x³ + 7, büyük bir asal p modunda. d × G kolay, Q’dan d’yi çıkarmak (eliptik eğri ayrık logaritma problemi) zor.',
    'fact1.p2': '2021’deki Taproot güncellemesinden beri aynı eğri üzerinde Schnorr imzaları da kullanılıyor (BIP340, BIP341).',
    'fact2.title': 'İki kat kilit',
    'fact2.p1': 'Eski ve SegWit adreslerde ağda görünen şey açık anahtar değil, onun HASH160 özeti. Açık anahtar ancak o adresten ilk harcamada ortaya çıkar. Taproot adreslerinde ise açık anahtar doğrudan görünür.',
    'fact2.p2': 'Hash’li adreslerde saldırganın önce hash’i, sonra eğriyi aşması gerekir. İkisinin de bilinen kısa yolu yok.',
    'fact3.title': 'Gerçek riskler',
    'fact3.p1': 'Matematik değil, insanlar: zayıf rastgelelik, bir cümleden üretilen “beyin cüzdanları”, kaybolan ya da paylaşılan seed kelimeleri.',
    'fact3.p2': 'Uzun vadede yeterince büyük bir kuantum bilgisayar Shor algoritmasıyla bu problemi çözebilir. Bugün böyle bir makine yok.',

    'check.title': 'Bu sayfa kendini doğruluyor',
    'check.running': 'Test vektörleri çalışıyor…',
    'check.sha': 'SHA-256("abc"), FIPS 180-4',
    'check.ripemd': 'RIPEMD-160("abc"), resmi test değeri',
    'check.key1': 'Özel anahtar 1 → {addr}',
    'check.key1bip173': 'Özel anahtar 1 → {addr} (BIP173)',
    'check.bip86': 'BIP86 iç anahtarı → bc1p5cyxnuxm…kedrcr',
    'check.bip86xprv': 'BIP86 xprv → özel anahtar → aynı Taproot adresi',
    'check.failed': ': BAŞARISIZ',

    'footer.text': 'MIT lisanslı, bağımlılıksız açık kaynak. Dayandığı standartlar:',

    'aria.lang': 'Dil',
    'aria.net': 'Ağ',
    'aria.method': 'Yöntem',
    'aria.size': 'Anahtar uzunluğu',
    'aria.speed': 'Hız',

    'unit.ms': 'ms',
    'unit.s': 'sn',
    'unit.min': 'dk',
    'unit.hour': 'saat',
    'unit.day': 'gün',
    'unit.year': 'yıl',
  },
};

export const LANGS = Object.keys(STRINGS);
export const DEFAULT_LANG = 'en';

let current = DEFAULT_LANG;

export const getLang = () => current;

export function setLang(lang) {
  current = LANGS.includes(lang) ? lang : DEFAULT_LANG;
  return current;
}

/** Look up a string for the current language, filling {placeholders}. */
export function t(key, vars = {}) {
  const value = STRINGS[current][key] ?? STRINGS[DEFAULT_LANG][key];
  if (value === undefined) return key;
  const text = typeof value === 'function' ? value(vars) : value;
  return text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

/** Fill every element that has a data-i18n attribute. */
export function applyStatic(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  document.documentElement.lang = current;
  document.title = t('meta.title');
}
