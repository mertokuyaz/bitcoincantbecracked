import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, LANGS, DEFAULT_LANG, t, setLang } from '../src/i18n.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const placeholders = (value) => {
  const text = typeof value === 'function' ? value({ n: 2 }) : value;
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
};

test('English is the default language', () => {
  assert.equal(DEFAULT_LANG, 'en');
  assert.deepEqual(LANGS, ['en', 'tr']);
});

test('every language defines exactly the same keys', () => {
  const en = Object.keys(STRINGS.en).sort();
  for (const lang of LANGS) assert.deepEqual(Object.keys(STRINGS[lang]).sort(), en, `keys of "${lang}"`);
});

test('every language uses the same {placeholders} for a key', () => {
  for (const key of Object.keys(STRINGS.en)) {
    for (const lang of LANGS) {
      assert.deepEqual(placeholders(STRINGS[lang][key]), placeholders(STRINGS.en[key]), `"${key}" in "${lang}"`);
    }
  }
});

test('every key referenced in index.html exists', () => {
  const html = read('../index.html');
  const keys = [...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 40);
  for (const key of keys) assert.ok(key in STRINGS.en, `missing key "${key}"`);
});

test('every key-like string in app.js exists', () => {
  const src = read('../src/app.js');
  const keys = [...src.matchAll(/'([a-z0-9]+\.[a-zA-Z0-9]+)'/g)].map((m) => m[1]);
  assert.ok(keys.length > 20);
  for (const key of keys) assert.ok(key in STRINGS.en, `missing key "${key}"`);
});

test('t() fills placeholders, handles plurals and falls back to English', () => {
  setLang('en');
  assert.equal(t('attack.bits', { n: 32 }), '32 bits');
  assert.equal(t('unit.year', { n: 1 }), 'year');
  assert.equal(t('unit.year', { n: 2 }), 'years');
  setLang('tr');
  assert.equal(t('attack.bits', { n: 32 }), '32 bit');
  assert.equal(t('unit.year', { n: 2 }), 'yıl');
  setLang('xx');
  assert.equal(t('hero.new'), STRINGS.en['hero.new'], 'unknown language falls back to English');
  setLang('en');
});

test('no Turkish characters in the source code outside the Turkish dictionary', () => {
  const turkish = /[çğıöşüÇĞİÖŞÜ]/;
  for (const file of ['../src/app.js', '../src/bitcoin.js', '../src/encode.js', '../src/hash.js', '../src/search.js', '../src/secp256k1.js', '../src/worker.js', '../css/style.css']) {
    assert.ok(!turkish.test(read(file)), `${file} contains Turkish text`);
  }
  const i18n = read('../src/i18n.js');
  const beforeTr = i18n.slice(0, i18n.indexOf('  tr: {'));
  assert.ok(!turkish.test(beforeTr), 'English part of i18n.js contains Turkish text');
});
