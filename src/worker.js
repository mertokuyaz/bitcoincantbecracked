/**
 * Runs searches off the main thread so the page stays responsive.
 * The main thread stops a search by terminating this worker.
 */
import { makeSearch, benchmark } from './search.js';

self.onmessage = ({ data }) => {
  if (data.cmd === 'bench') {
    self.postMessage({ type: 'bench', rate: benchmark(150) });
    return;
  }
  const t0 = performance.now();
  let last = 0;
  for (const ev of makeSearch(data)) {
    const elapsed = (performance.now() - t0) / 1000;
    if (ev.found !== undefined) {
      self.postMessage({ type: ev.found ? 'found' : 'notfound', k: ev.found ? ev.k.toString() : '', steps: ev.steps, elapsed });
      return;
    }
    if (performance.now() - last > 60) {
      last = performance.now();
      self.postMessage({ type: 'progress', steps: ev.steps, total: ev.total, phase: ev.phase, elapsed });
    }
  }
};
