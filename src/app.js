/**
 * Page controller: wires the derivation line, the search demo, the time
 * ladder and the self-check to the DOM. All visible text comes from i18n.js.
 */
import { N, mul } from './secp256k1.js';
import { sha256, ripemd160 } from './hash.js';
import { bytesToHex, bigToBytes, base58checkDecode, bytesToBig } from './encode.js';
import { NETWORKS, derive, compressPoint, p2trFromInternalKey } from './bitcoin.js';
import { makeSearch, benchmark } from './search.js';
import { t, setLang, getLang, applyStatic, LANGS, DEFAULT_LANG } from './i18n.js';

const $ = (id) => document.getElementById(id);
const now = () => performance.now();

/* ---------- number and time formatting ---------- */
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n) => String(n).replace(/-/g, '⁻').replace(/\d/g, (c) => SUPERSCRIPT[c]);
const fmt = (x, digits = 1) => x.toLocaleString(t('locale'), { maximumFractionDigits: digits });
/** Plain number below a million, scientific notation above it. */
function sci(x) {
  if (x < 1e6) return fmt(x, x < 10 ? 1 : 0);
  const e = Math.floor(Math.log10(x));
  return `${fmt(x / 10 ** e, 1)} × 10${sup(e)}`;
}
const YEAR = 31557600; // Julian year in seconds
/** Human-readable duration from seconds. */
function duration(s) {
  const unit = (key, n, text) => `${text} ${t(key, { n })}`;
  if (s < 1) return `${fmt(s * 1000, s < 0.01 ? 2 : 0)} ${t('unit.ms')}`;
  if (s < 60) return `${fmt(s, 1)} ${t('unit.s')}`;
  if (s < 3600) return `${fmt(s / 60, 0)} ${t('unit.min')}`;
  if (s < 86400) { const n = Math.round(s / 3600); return unit('unit.hour', n, fmt(n, 0)); }
  if (s < YEAR) { const n = Math.round(s / 86400); return unit('unit.day', n, fmt(n, 0)); }
  const y = s / YEAR;
  return unit('unit.year', y < 1.5 ? 1 : 2, sci(y));
}

function randomScalar() {
  for (;;) {
    const b = new Uint8Array(32);
    crypto.getRandomValues(b);
    const d = BigInt('0x' + bytesToHex(b));
    if (d > 0n && d < N) return d;
  }
}
function pressOnly(group, btn) {
  for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
}

const state = {
  d: null,
  net: NETWORKS.mainnet,
  rate: 0,          // measured brute-force steps per second
  method: 'brute',
  bits: 16,
  speed: 'me',
  stop: null,       // stops the running search, if any
  result: null,     // last search outcome, kept so it can be re-rendered in another language
};

/* ---------- 1. the derivation line ---------- */
function show(d, animate = true) {
  state.d = d;
  let start = now();
  const pub = mul(d);
  const mulMs = now() - start;
  start = now();
  ripemd160(sha256(compressPoint(pub)));
  const hashMs = now() - start;

  const r = derive(d, state.net);
  $('vd').textContent = bytesToHex(bigToBytes(d));
  $('vwif').textContent = r.wif;
  $('vpub').textContent = bytesToHex(r.pubBytes);
  $('vh').textContent = bytesToHex(r.hash160);
  $('vtr').textContent = r.p2tr;
  $('vbech').textContent = r.p2wpkh;
  $('vleg').textContent = r.p2pkh;
  $('tmul').textContent = duration(mulMs / 1000);
  $('thash').textContent = duration(hashMs / 1000);
  if (!animate) return;
  ['s1', 's2', 's3', 's4'].forEach((id, i) => {
    const el = $(id);
    el.classList.remove('lit');
    setTimeout(() => el.classList.add('lit'), 60 + i * 140);
    setTimeout(() => el.classList.remove('lit'), 700 + i * 140);
  });
}
$('gen').addEventListener('click', () => show(randomScalar()));
$('one').addEventListener('click', () => show(1n));
$('net').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.net = NETWORKS[b.dataset.n];
  pressOnly($('net'), b);
  show(state.d);
});
$('cpy').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText($('vbech').textContent); btn.textContent = t('copy.done'); }
  catch { btn.textContent = t('copy.fail'); }
  setTimeout(() => { btn.textContent = t('copy.idle'); }, 1600);
});
function renderWayBack() {
  $('backt').textContent = state.rate
    ? t('back.title', { time: duration(2 ** 128 / state.rate) })
    : t('back.measuring');
}

/* ---------- 2. search: a Web Worker, with a main-thread fallback ---------- */
function runInline(msg, onEvent) {
  if (msg.cmd === 'bench') {
    const id = setTimeout(() => onEvent({ type: 'bench', rate: benchmark(80) }), 0);
    return () => clearTimeout(id);
  }
  const gen = makeSearch(msg);
  const t0 = now();
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    const end = now() + 30;
    let ev;
    while (now() < end) {
      ev = gen.next().value;
      if (!ev) return;
      if (ev.found !== undefined) {
        onEvent({ type: ev.found ? 'found' : 'notfound', k: ev.found ? ev.k.toString() : '', steps: ev.steps, elapsed: (now() - t0) / 1000 });
        return;
      }
    }
    onEvent({ type: 'progress', ...ev, elapsed: (now() - t0) / 1000 });
    setTimeout(tick, 0);
  };
  setTimeout(tick, 0);
  return () => { stopped = true; };
}
function runSearch(msg, onEvent) {
  let worker;
  try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); }
  catch { return runInline(msg, onEvent); }
  let heard = false;
  let stopInline = null;
  worker.onmessage = ({ data }) => {
    heard = true;
    onEvent(data);
    if (data.type !== 'progress') worker.terminate();
  };
  worker.onerror = (err) => {
    err.preventDefault?.();
    worker.terminate();
    if (!heard) stopInline = runInline(msg, onEvent); // e.g. module workers unsupported
  };
  worker.postMessage(msg);
  return () => { worker.terminate(); stopInline?.(); };
}

const worstSteps = () => (state.method === 'bsgs' ? 2 * 2 ** Math.ceil(state.bits / 2) : 2 ** state.bits);

function renderEstimate() {
  const rate = state.rate || 3e5;
  const worst = worstSteps();
  const avg = state.method === 'bsgs' ? worst * 0.75 : worst / 2;
  $('est').textContent = t('attack.estimate', { worst: sci(worst), time: duration(worst / rate), avg: duration(avg / rate) });
  $('axmax').textContent = t('attack.axis', { worst: sci(worst) });
  $('cntl').textContent = t(state.method === 'bsgs' ? 'attack.steps' : 'attack.tried');
  $('go').textContent = t(state.stop ? 'attack.stop' : 'attack.start');
  for (const b of $('seg').querySelectorAll('button')) b.textContent = t('attack.bits', { n: b.dataset.b });
}
function renderResult() {
  const r = state.result;
  $('res').className = r?.kind === 'found' ? 'ok' : '';
  if (!r) { $('res').textContent = ''; return; }
  if (r.kind === 'stopped') { $('res').textContent = t('attack.stopped'); return; }
  if (r.kind === 'notfound') { $('res').textContent = t('attack.notFound'); return; }
  const check = t(r.correct ? 'attack.correct' : 'attack.wrong');
  const rate = state.rate || r.stepRate;
  $('res').textContent = r.method === 'bsgs'
    ? t('attack.foundBsgs', { k: fmt(Number(r.k), 0), check, steps: fmt(r.steps, 0), bruteSteps: sci(2 ** (r.bits - 1)), time: duration(2 ** (r.bits - 1) / rate) })
    : t('attack.foundBrute', { k: fmt(Number(r.k), 0), check, time: duration(2 ** 255 / rate) });
}
function resetPanel() {
  $('cnt').textContent = '0';
  $('fill').style.width = '0';
  $('fill').className = 'fill';
  $('tgt').style.display = 'none';
  $('el').textContent = `0 ${t('unit.s')}`;
  $('rate').textContent = '–';
  $('pub').textContent = '–';
  state.result = null;
  renderResult();
  renderEstimate();
}
function lockControls(on) {
  for (const b of document.querySelectorAll('#seg button, #meth button')) b.disabled = on;
  $('go').textContent = t(on ? 'attack.stop' : 'attack.start');
}
$('meth').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || state.stop) return;
  state.method = b.dataset.m;
  pressOnly($('meth'), b);
  resetPanel();
});
$('seg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || state.stop) return;
  state.bits = Number(b.dataset.b);
  pressOnly($('seg'), b);
  resetPanel();
});
$('go').addEventListener('click', () => {
  if (state.stop) {
    state.stop();
    state.stop = null;
    lockControls(false);
    state.result = { kind: 'stopped' };
    renderResult();
    return;
  }
  resetPanel();
  const { bits, method } = state;
  // A secret in [2^(bits-1), 2^bits), so it is exactly `bits` long.
  const words = new Uint32Array(2);
  crypto.getRandomValues(words);
  const random64 = (BigInt(words[0]) << 32n) | BigInt(words[1]);
  const secret = (random64 % 2n ** BigInt(bits - 1)) + 2n ** BigInt(bits - 1);
  const [tx, ty] = mul(secret);
  $('pub').textContent = tx.toString(16).padStart(64, '0').slice(0, 10) + '…';
  const total = worstSteps();
  lockControls(true);
  state.stop = runSearch({ method, bits, tx: tx.toString(16), ty: ty.toString(16) }, (ev) => {
    if (ev.type === 'progress' || ev.type === 'found') {
      $('cnt').textContent = fmt(ev.steps, 0);
      $('fill').style.width = Math.min(100, (ev.steps / total) * 100) + '%';
      if (ev.phase === 'giant') $('fill').className = 'fill giant';
      $('el').textContent = duration(ev.elapsed);
      if (ev.elapsed > 0.05 || ev.type === 'found') $('rate').textContent = fmt(ev.steps / Math.max(ev.elapsed, 0.001), 0);
    }
    if (ev.type === 'progress') return;
    state.stop = null;
    lockControls(false);
    if (ev.type !== 'found') { state.result = { kind: 'notfound' }; renderResult(); return; }
    const k = BigInt(ev.k);
    const stepRate = ev.steps / Math.max(ev.elapsed, 0.001);
    if (method === 'brute') {
      state.rate = Math.max(state.rate, stepRate);
      renderWayBack();
      renderLadder();
      renderEstimate();
      $('tgt').style.left = `calc(${(Number(k) / total) * 100}% - 1px)`;
      $('tgt').style.display = 'block';
    }
    state.result = { kind: 'found', method, bits, k, steps: ev.steps, stepRate, correct: k === secret };
    renderResult();
  });
});

/* ---------- 3. the time ladder ---------- */
$('spd').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.speed = b.dataset.s;
  pressOnly($('spd'), b);
  renderLadder();
});
// [key size in bits, steps an attacker needs]; 256 bits uses Pollard's rho (~2^128)
const ROWS = [[16, 2 ** 16], [32, 2 ** 32], [48, 2 ** 48], [64, 2 ** 64], [96, 2 ** 96], [256, 2 ** 128]];
const REFS = [[60, 'ref.minute'], [86400, 'ref.day'], [80 * YEAR, 'ref.life'], [13.8e9 * YEAR, 'ref.universe']];
function renderLadder() {
  const rate = state.speed === 'me' ? (state.rate || 3e5) : 1e18;
  const secs = ROWS.map(([, steps]) => steps / rate);
  const lo = -3;
  const hi = Math.ceil(Math.log10(Math.max(...secs, REFS[3][0]))) + 1;
  const pct = (s) => Math.max(0, Math.min(100, ((Math.log10(s) - lo) / (hi - lo)) * 100));
  const lines = () => REFS.map(([s]) => `<span class="vl" style="left:${pct(s)}%"></span>`).join('');
  const refs = REFS.map(([s, key], i) => `<span class="ref${i % 2 ? '' : ' hi'}${pct(s) > 70 ? ' end' : ''}" style="left:${pct(s)}%">${t(key)}</span>`).join('');
  const label = (bits) => (bits === 256
    ? `${t('ladder.real')}<small>${t('ladder.rho')}</small>`
    : `${t('attack.bits', { n: bits })}<small>${t('ladder.tryAll')}</small>`);
  $('lad').innerHTML = `<div class="row refrow"><div></div><div class="trk refs">${lines()}${refs}</div><div></div></div>`
    + ROWS.map(([bits], i) => `<div class="row${bits === 256 ? ' real' : ''}"><div class="n">${label(bits)}</div><div class="trk">${lines()}<div class="bar" style="width:${pct(secs[i])}%"></div></div><div class="d">${duration(secs[i])}</div></div>`).join('');
}

/* ---------- 4. self-check against published test vectors ---------- */
const BIP86_ADDRESS = 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr';
const BIP86_XPRV = 'xprvA449goEeU9okwCzzZaxiy475EQGQzBkc65su82nXEvcwzfSskb2hAt2WymrjyRL6kpbVTGL3cKtp9herYXSjjQ1j4stsXXiRF7kXkCacK3T';
function runChecks() {
  const enc = (s) => new TextEncoder().encode(s);
  const key1 = derive(1n);
  const xprv = base58checkDecode(BIP86_XPRV);
  return [
    ['check.sha', {}, bytesToHex(sha256(enc('abc'))) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['check.ripemd', {}, bytesToHex(ripemd160(enc('abc'))) === '8eb208f7e05d987a9b044a8e98c6b087f15a0bfc'],
    ['check.key1', { addr: '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH' }, key1.p2pkh === '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH'],
    ['check.key1bip173', { addr: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4' }, key1.p2wpkh === 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'],
    ['check.bip86', {}, p2trFromInternalKey(0xcc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115n) === BIP86_ADDRESS],
    ['check.bip86xprv', {}, derive(bytesToBig(xprv.slice(46))).p2tr === BIP86_ADDRESS],
  ];
}
let checks = [];
function renderChecks() {
  $('chk').replaceChildren(...checks.map(([key, vars, ok]) => {
    const li = document.createElement('li');
    const mark = document.createElement('span');
    mark.className = ok ? 'y' : 'n';
    mark.textContent = ok ? '✓' : '✗';
    const text = document.createElement('span');
    text.textContent = t(key, vars) + (ok ? '' : t('check.failed'));
    li.append(mark, text);
    return li;
  }));
}

/* ---------- language ---------- */
function initialLang() {
  const fromHash = location.hash.slice(1);
  if (LANGS.includes(fromHash)) return fromHash;
  try { return localStorage.getItem('lang') || DEFAULT_LANG; } catch { return DEFAULT_LANG; }
}
function applyLanguage(lang) {
  setLang(lang);
  for (const b of $('lang').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.l === getLang()));
  applyStatic();
  renderEstimate();
  renderResult();
  renderWayBack();
  renderLadder();
  renderChecks();
  if (state.d !== null) show(state.d, false); // re-render units in the new language
}
$('lang').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  applyLanguage(b.dataset.l);
  try { localStorage.setItem('lang', getLang()); } catch { /* storage unavailable: fine */ }
  try {
    const url = getLang() === DEFAULT_LANG ? location.pathname + location.search : `#${getLang()}`;
    history.replaceState(null, '', url);
  } catch { /* some embedded viewers forbid history changes */ }
});

/* ---------- boot ---------- */
checks = runChecks();
state.d = randomScalar();
applyLanguage(initialLang());
setTimeout(() => {
  const done = (rate) => { state.rate = rate; renderWayBack(); renderLadder(); renderEstimate(); renderResult(); };
  let answered = false;
  const stop = runSearch({ cmd: 'bench' }, (ev) => { if (ev.type === 'bench') { answered = true; stop(); done(ev.rate); } });
  setTimeout(() => { if (!answered) { stop(); done(benchmark(80)); } }, 1500);
}, 200);
