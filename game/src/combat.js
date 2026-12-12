// combat.js — the turn-based brewing battle engine.
// Pure rules, no DOM: render.js draws the state, main.js feeds clicks in,
// and the headless soak test drives these same functions with a greedy bot.
// Every resolution appends to combat.events so the UI can float damage
// numbers, shake sprites and play sounds for exactly what happened.

import { ENEMIES, ENCOUNTERS, POTIONS, cardDef } from './data.js';
import { freshCard, hasRelic, heal } from './state.js';

function blankStatus() {
  return { strength: 0, dexterity: 0, vulnerable: 0, weak: 0, burn: 0, frail: 0 };
}

export function makeEnemy(run, id, scale = 1) {
  const def = ENEMIES[id];
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * scale);
  const enemy = {
    id, name: def.name, glyph: def.glyph, hp, maxHp: hp, block: 0,
    status: blankStatus(), intent: null, history: [], phase: 1, dead: false,
    elite: !!def.elite, boss: !!def.boss,
  };
  enemy.intent = rollIntent(run, enemy);
  return enemy;
}

export function rollIntent(run, enemy) {
  const def = ENEMIES[enemy.id];
  let moves = def.moves;
  // No summoning into a full sky, no third identical move in a row.
  moves = moves.filter((m) => m.kind !== 'summon' || enemy.skyFull !== true);
  const lastTwo = enemy.history.slice(-2);
  if (lastTwo.length === 2 && lastTwo[0] === lastTwo[1]) {
    const filtered = moves.filter((m) => moveKey(m) !== lastTwo[0]);
    if (filtered.length) moves = filtered;
  }
  const move = run.rng.weighted(moves.map((m) => [m, m.w || 1]));
  return { ...move };
}

function moveKey(m) {
  return `${m.kind}:${m.n || ''}:${m.hits || ''}`;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  const str = enemy.status.strength;
  switch (m.kind) {
    case 'attack': {
      const each = Math.max(0, m.n + str);
      return m.hits > 1 ? `⚔️ ${each}×${m.hits}` : `⚔️ ${each}`;
    }
    case 'defend': return `🛡️ ${m.n}`;
    case 'buff': return `💪 +${m.str} STR`;
    case 'debuff': return m.weak ? `🥀 Weak ${m.weak}` : `🍃 Frail ${m.frail}`;
    case 'summon': return '☁️ Summon';
    case 'soggy': return `🍂 Soggy ×${m.n}`;
    case 'heal': return `💚 Heal ${m.n}`;
    default: return m.kind;
  }
}

export function startCombat(run, kind) {
  const pool = ENCOUNTERS[kind] || ENCOUNTERS.early;
  const ids = run.rng.pick(pool);
  return startCombatWith(run, ids, kind);
}

export function startCombatWith(run, ids, kind = 'battle') {
  const scale = kind === 'elite' ? 1 : 1;
  const combat = {
    run, kind,
    enemies: ids.map((id) => makeEnemy(run, id, scale)),
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, turn: 1,
    playerBlock: 0, playerStatus: blankStatus(),
    powers: {}, over: false, won: false, events: [],
    cardsPlayed: 0,
  };
  if (hasRelic(run, 'copperKettle')) combat.playerBlock += 8;
  if (hasRelic(run, 'stormBoots')) combat.playerStatus.strength += 1;
  if (hasRelic(run, 'emberCharm')) for (const e of combat.enemies) e.status.burn += 2;
  drawCards(combat, hasRelic(run, 'luckySpoon') ? 6 : 5);
  combat.events.push({ kind: 'banner', text: kind === 'boss' ? 'BARON VON DOWNPOUR!' : kind === 'elite' ? 'Elite spirit!' : 'Battle!' });
  return combat;
}

export function drawCards(combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return; // empty everywhere: no softlock, just no draw
      combat.drawPile = combat.run.rng.shuffle(combat.discard);
      combat.discard = [];
      combat.events.push({ kind: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function attackDamage(base, attackerStatus, defenderStatus) {
  let dmg = base + (attackerStatus ? attackerStatus.strength : 0);
  if (attackerStatus && attackerStatus.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderStatus && defenderStatus.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function damageEnemy(combat, enemy, raw, source = 'attack') {
  if (enemy.dead) return 0;
  let dmg = source === 'attack'
    ? attackDamage(raw, combat.playerStatus, enemy.status)
    : raw;
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  combat.events.push({ kind: 'hitEnemy', enemy, dmg, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    combat.run.kills++;
    combat.events.push({ kind: 'enemyDown', enemy });
  } else if (enemy.boss && enemy.phase === 1 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    enemy.status.strength += 2;
    enemy.block += 15;
    combat.events.push({ kind: 'banner', text: 'The Baron boils over! +2 Strength' });
    combat.events.push({ kind: 'bossPhase', enemy });
  }
  checkEnd(combat);
  return dmg;
}

export function damagePlayer(combat, raw, fromEnemy = null) {
  let dmg = fromEnemy
    ? attackDamage(raw, fromEnemy.status, combat.playerStatus)
    : raw;
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  dmg -= blocked;
  combat.run.hp -= dmg;
  combat.events.push({ kind: 'hitPlayer', dmg, blocked });
  if (combat.run.hp <= 0) {
    combat.run.hp = 0;
    combat.over = true;
    combat.won = false;
    combat.events.push({ kind: 'playerDown' });
  }
  return dmg;
}

function gainBlock(combat, n) {
  let amount = n + combat.playerStatus.dexterity;
  if (combat.playerStatus.frail > 0) amount = Math.floor(amount * 0.75);
  amount = Math.max(0, amount);
  combat.playerBlock += amount;
  combat.events.push({ kind: 'block', n: amount });
  return amount;
}

function checkEnd(combat) {
  if (!combat.over && combat.enemies.every((e) => e.dead)) {
    combat.over = true;
    combat.won = true;
    combat.events.push({ kind: 'victory' });
  }
}

export function canPlay(combat, inst) {
  const def = cardDef(inst);
  return !combat.over && def.cost !== null && def.cost <= combat.energy;
}

// Play hand[handIndex]; targetIndex picks the enemy for targeted cards.
// Returns true when the card resolved.
export function playCard(combat, handIndex, targetIndex = null) {
  const inst = combat.hand[handIndex];
  if (!inst || combat.over) return false;
  const def = cardDef(inst);
  if (def.cost === null || def.cost > combat.energy) return false;
  const alive = combat.enemies.filter((e) => !e.dead);
  let target = null;
  if (def.target) {
    target = combat.enemies[targetIndex] && !combat.enemies[targetIndex].dead
      ? combat.enemies[targetIndex] : alive[0];
    if (!target) return false;
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayed++;
  combat.events.push({ kind: 'playCard', card: inst, def });

  for (const fx of def.fx) applyFx(combat, fx, target, def);

  if (def.type === 'attack' && combat.powers.stormCharm && target && !target.dead) {
    target.status.burn += combat.powers.stormCharm;
    combat.events.push({ kind: 'status', enemy: target, status: 'burn', n: combat.powers.stormCharm });
  }
  if (def.type === 'power' || def.exhaust) combat.exhausted.push(inst);
  else combat.discard.push(inst);
  checkEnd(combat);
  return true;
}

function applyFx(combat, fx, target, def) {
  const run = combat.run;
  switch (fx.op) {
    case 'damage':
      for (let h = 0; h < (fx.hits || 1); h++) if (target && !target.dead) damageEnemy(combat, target, fx.n);
      break;
    case 'damageAll':
      for (const e of combat.enemies.filter((x) => !x.dead)) damageEnemy(combat, e, fx.n);
      break;
    case 'block': gainBlock(combat, fx.n); break;
    case 'draw': drawCards(combat, fx.n); combat.events.push({ kind: 'draw', n: fx.n }); break;
    case 'energy': combat.energy += fx.n; combat.events.push({ kind: 'energy', n: fx.n }); break;
    case 'heal': {
      const healed = heal(run, fx.n);
      combat.events.push({ kind: 'heal', n: healed });
      break;
    }
    case 'loseHp':
      run.hp = Math.max(1, run.hp - fx.n); // bitter, never fatal by itself
      combat.events.push({ kind: 'hitPlayer', dmg: fx.n, blocked: 0, self: true });
      break;
    case 'gainGold': run.gold += fx.n; combat.events.push({ kind: 'gold', n: fx.n }); break;
    case 'strength': combat.playerStatus.strength += fx.n; combat.events.push({ kind: 'status', player: true, status: 'strength', n: fx.n }); break;
    case 'dexterity': combat.playerStatus.dexterity += fx.n; combat.events.push({ kind: 'status', player: true, status: 'dexterity', n: fx.n }); break;
    case 'vuln': if (target) { target.status.vulnerable += fx.n; combat.events.push({ kind: 'status', enemy: target, status: 'vulnerable', n: fx.n }); } break;
    case 'weak': if (target) { target.status.weak += fx.n; combat.events.push({ kind: 'status', enemy: target, status: 'weak', n: fx.n }); } break;
    case 'burn': if (target) { target.status.burn += fx.n; combat.events.push({ kind: 'status', enemy: target, status: 'burn', n: fx.n }); } break;
    case 'vulnAll': for (const e of combat.enemies) if (!e.dead) e.status.vulnerable += fx.n; break;
    case 'weakAll': for (const e of combat.enemies) if (!e.dead) { e.status.weak += fx.n; combat.events.push({ kind: 'status', enemy: e, status: 'weak', n: fx.n }); } break;
    case 'burnAll': for (const e of combat.enemies) if (!e.dead) { e.status.burn += fx.n; combat.events.push({ kind: 'status', enemy: e, status: 'burn', n: fx.n }); } break;
    case 'power':
      combat.powers[fx.id] = (combat.powers[fx.id] || 0) + fx.n;
      combat.events.push({ kind: 'power', id: fx.id, n: fx.n });
      break;
    default: break;
  }
  void def;
}

export function usePotion(combat, potionId) {
  const run = combat.run;
  const at = run.potions.indexOf(potionId);
  if (at === -1 || !POTIONS[potionId]) return false;
  if (potionId === 'tonic') {
    const healed = heal(run, 16);
    combat.events.push({ kind: 'heal', n: healed });
  } else if (!combat || combat.over) {
    return false;
  } else if (potionId === 'fizz') {
    combat.energy += 2;
    drawCards(combat, 2);
    combat.events.push({ kind: 'energy', n: 2 });
  } else if (potionId === 'pepperFlask') {
    for (const e of combat.enemies.filter((x) => !x.dead)) damageEnemy(combat, e, 12, 'potion');
  }
  run.potions.splice(at, 1);
  combat.events.push({ kind: 'potion', id: potionId });
  checkEnd(combat);
  return true;
}

function tickStatuses(status) {
  for (const key of ['vulnerable', 'weak', 'frail']) {
    if (status[key] > 0) status[key]--;
  }
}

// End the player's turn: discard hand, spirits act on their intents,
// burn ticks, then a fresh turn begins. Synchronous; UI animates events.
export function endPlayerTurn(combat) {
  if (combat.over) return;
  const run = combat.run;
  if (combat.powers.secondSteep) {
    const healed = heal(run, combat.powers.secondSteep);
    if (healed) combat.events.push({ kind: 'heal', n: healed });
  }
  combat.discard.push(...combat.hand);
  combat.hand = [];
  combat.events.push({ kind: 'banner', text: 'Spirits act…' });

  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    // Burn bites before the spirit moves.
    if (enemy.status.burn > 0) {
      const burnDmg = enemy.status.burn;
      enemy.status.burn = Math.max(0, enemy.status.burn - 1);
      damageEnemy(combat, enemy, burnDmg, 'burn');
      if (enemy.dead || combat.over) continue;
    }
    enemy.block = 0; // yesterday's umbrella folds
    const move = enemy.intent;
    enemy.history.push(moveKey(move));
    combat.events.push({ kind: 'enemyAct', enemy, move });
    switch (move.kind) {
      case 'attack':
        for (let h = 0; h < (move.hits || 1); h++) {
          if (combat.over) break;
          damagePlayer(combat, move.n, enemy);
        }
        break;
      case 'defend': enemy.block += move.n; combat.events.push({ kind: 'enemyBlock', enemy, n: move.n }); break;
      case 'buff': enemy.status.strength += move.str; combat.events.push({ kind: 'status', enemy, status: 'strength', n: move.str }); break;
      case 'debuff':
        if (move.weak) combat.playerStatus.weak += move.weak;
        if (move.frail) combat.playerStatus.frail += move.frail;
        combat.events.push({ kind: 'status', player: true, status: move.weak ? 'weak' : 'frail', n: move.weak || move.frail });
        break;
      case 'soggy':
        for (let i = 0; i < move.n; i++) combat.discard.push(freshCard('soggy'));
        combat.events.push({ kind: 'soggy', n: move.n });
        break;
      case 'summon': {
        const alive = combat.enemies.filter((e) => !e.dead).length;
        if (alive < 3) {
          const baby = makeEnemy(run, move.id, 0.8);
          combat.enemies.push(baby);
          combat.events.push({ kind: 'summon', enemy: baby });
        }
        break;
      }
      case 'heal':
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.n);
        combat.events.push({ kind: 'enemyHeal', enemy, n: move.n });
        break;
      default: break;
    }
    tickStatuses(enemy.status);
  }
  checkEnd(combat);
  if (combat.over) return;

  // Fresh player turn.
  combat.turn++;
  combat.playerBlock = 0;
  tickStatuses(combat.playerStatus);
  combat.maxEnergy = 3 + (combat.powers.endlessPot || 0);
  combat.energy = combat.maxEnergy;
  if (combat.powers.ironApron) {
    combat.playerBlock += combat.powers.ironApron;
    combat.events.push({ kind: 'block', n: combat.powers.ironApron });
  }
  if (combat.powers.pepperMill) combat.playerStatus.strength += combat.powers.pepperMill;
  if (combat.powers.emberHeart) {
    for (const e of combat.enemies) if (!e.dead) e.status.burn += combat.powers.emberHeart;
  }
  const skyFull = combat.enemies.filter((e) => !e.dead).length >= 3;
  for (const enemy of combat.enemies) {
    if (!enemy.dead) {
      enemy.skyFull = skyFull;
      enemy.intent = rollIntent(run, enemy);
    }
  }
  drawCards(combat, 5);
  combat.events.push({ kind: 'banner', text: `Turn ${combat.turn}` });
}

export function battleGold(run, kind) {
  const base = kind === 'boss' ? 120 : kind === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 34);
  return hasRelic(run, 'coinPurse') ? Math.round(base * 1.25) : base;
}
