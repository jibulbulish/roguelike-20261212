// state.js — run state and the branching storm-road map.
// A run is one climb: 7 rows of rooms across 4 lanes, then the boss.
// Every lane path reaches the boss (edges are repaired after generation),
// and room types are dealt so each run mixes fights, elites, events,
// rest stops, a shop, treasure and a final rest before the Baron.

import { Rng } from './rng.js';
import { CARDS, STARTER_DECK, REWARD_POOL, RARITY_WEIGHT, RELICS, makeCard } from './data.js';

export const MAP_ROWS = 7; // rows 0..6, boss sits above row 6
export const MAP_COLS = 4;

let uidCounter = 1;
export function freshCard(id, up = false) {
  const c = makeCard(id, up);
  c.uid = uidCounter++;
  return c;
}

export function newRun(seed) {
  uidCounter = 1;
  const rng = new Rng(seed);
  const run = {
    seed: String(seed),
    rng,
    hp: 75,
    maxHp: 75,
    gold: 60,
    deck: STARTER_DECK.map((id) => freshCard(id)),
    relics: [],
    potions: ['tonic'],
    map: generateMap(rng),
    at: null, // current node id, null = at the road's start
    visited: [],
    floor: 0,
    kills: 0,
    battles: 0,
    startedAt: Date.now(),
    over: false,
    won: false,
    log: [],
  };
  return run;
}

function roomTypeFor(rng, row, col) {
  if (row === 0) return 'battle';
  if (row === MAP_ROWS - 1) return col % 2 === 0 ? 'rest' : 'battle';
  const roll = rng.weighted([
    ['battle', 46], ['event', 16], ['elite', row >= 3 ? 13 : 0],
    ['rest', 10], ['shop', 8], ['treasure', row >= 2 ? 7 : 0],
  ]);
  return roll;
}

export function generateMap(rng) {
  const nodes = [];
  const byId = {};
  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      // jitter inside the lane so the road looks hand-drawn, not gridded
      const node = {
        id: `r${row}c${col}`, row, col,
        type: roomTypeFor(rng, row, col),
        x: (col + 0.5) / MAP_COLS + rng.int(-30, 30) / 1000,
        y: row / (MAP_ROWS - 1),
        next: [],
      };
      nodes.push(node);
      byId[node.id] = node;
    }
  }
  // Guarantee the interesting rooms exist somewhere on the road.
  const ensure = (type, rows) => {
    if (nodes.some((n) => n.type === type)) return;
    const candidates = nodes.filter((n) => rows.includes(n.row));
    rng.pick(candidates).type = type;
  };
  ensure('shop', [2, 3, 4]);
  ensure('treasure', [3, 4, 5]);
  ensure('elite', [3, 4, 5]);
  ensure('event', [1, 2, 3, 4, 5]);
  ensure('rest', [2, 3, 4]);

  // Edges: each node links to 1-2 nodes in the next row within one lane.
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const here = nodes.filter((n) => n.row === row);
    const above = nodes.filter((n) => n.row === row + 1);
    for (const node of here) {
      const reachable = above.filter((n) => Math.abs(n.col - node.col) <= 1);
      const first = rng.pick(reachable);
      node.next.push(first.id);
      if (rng.chance(0.45)) {
        const second = rng.pick(reachable);
        if (second.id !== first.id) node.next.push(second.id);
      }
    }
    // Repair: every node above needs at least one incoming path, so no
    // room is stranded and every route can still reach the boss.
    for (const target of above) {
      if (!here.some((n) => n.next.includes(target.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next.push(target.id);
      }
    }
  }
  const boss = { id: 'boss', row: MAP_ROWS, col: 1.5, type: 'boss', x: 0.5, y: 1.14, next: [] };
  nodes.push(boss);
  byId.boss = boss;
  for (const node of nodes.filter((n) => n.row === MAP_ROWS - 1)) node.next.push('boss');
  return { nodes, byId };
}

export function reachableNodes(run) {
  if (!run.at) return run.map.nodes.filter((n) => n.row === 0);
  const here = run.map.byId[run.at];
  return here.next.map((id) => run.map.byId[id]);
}

export function moveTo(run, nodeId) {
  run.at = nodeId;
  run.visited.push(nodeId);
  run.floor = run.visited.length;
  return run.map.byId[nodeId];
}

// ---- rewards, relics, shop stock ----

export function rollCardReward(rng, count, forceRarity = null) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = forceRarity || rng.weighted(Object.entries(RARITY_WEIGHT));
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(rng.pick(pool));
  }
  return out;
}

export function unownedRelics(run) {
  return Object.keys(RELICS).filter((id) => !run.relics.includes(id));
}

export function gainRelic(run, id) {
  if (run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === 'thickCoat') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return true;
}

export function rollRelic(run) {
  const pool = unownedRelics(run);
  return pool.length ? run.rng.pick(pool) : null;
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function heal(run, n) {
  const before = run.hp;
  run.hp = Math.max(0, Math.min(run.maxHp, run.hp + n));
  return run.hp - before;
}

export function scoreRun(run) {
  const seconds = Math.max(1, Math.round((Date.now() - run.startedAt) / 1000));
  const score = run.floor * 120 + run.kills * 45 + run.gold + run.hp * 4
    + run.deck.length * 15 + run.relics.length * 90 + (run.won ? 1500 : 0);
  const rank = !run.won ? 'Soaked' : score >= 3400 ? 'S — Storm-Tea Legend'
    : score >= 2800 ? 'A — Master Brewer' : score >= 2200 ? 'B — Market Hero' : 'C — Damp but Victorious';
  return { score, rank, seconds };
}
