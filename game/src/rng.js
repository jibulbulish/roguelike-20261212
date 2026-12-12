// rng.js — deterministic seeded randomness for Kettle & Cinders.
// One mulberry32 stream per run drives the map, shuffles, enemy intents,
// rewards and events, so a seed always replays the same run and the
// screenshot scenes (?shot=…&seed=N) are reproducible renders.

export function hashSeed(text) {
  // FNV-1a over the seed text -> uint32. Accepts numbers too.
  const s = String(text ?? 'kettle');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seed) {
    this.state = hashSeed(seed) || 0x9e3779b9;
    this.seedLabel = String(seed ?? 'kettle');
  }
  next() {
    // mulberry32: small, fast, good enough for shuffling a tea deck.
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min, max) {
    // inclusive on both ends
    return min + Math.floor(this.next() * (max - min + 1));
  }
  chance(p) {
    return this.next() < p;
  }
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  weighted(pairs) {
    // pairs: [[value, weight], ...]
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) {
      roll -= w;
      if (roll <= 0) return value;
    }
    return pairs[pairs.length - 1][0];
  }
  sample(list, n) {
    return this.shuffle(list).slice(0, n);
  }
}
