// main.js — Kettle & Cinders app flow and input.
// Owns the screen state machine (title -> map -> room -> reward -> map …
// -> boss -> win/death), mouse + keyboard input, floating damage numbers,
// banners and sounds for combat events, and the deterministic ?shot=
// scenes used for screenshots. Rules live in combat.js/state.js/data.js.

import { CARDS, EVENTS, POTIONS, RELICS, SHOP_PRICE, cardDef } from './data.js';
import {
  newRun, moveTo, reachableNodes, rollCardReward, rollRelic, gainRelic,
  hasRelic, heal, scoreRun, freshCard,
} from './state.js';
import { startCombat, startCombatWith, playCard, endPlayerTurn, usePotion, battleGold, drawCards } from './combat.js';
import {
  topBarHtml, titleHtml, mapHtml, combatHtml, rewardHtml, eventHtml,
  restHtml, treasureHtml, shopHtml, deckOverlayHtml, pauseHtml, endHtml,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const app = {
  screen: 'title',
  seed: params.get('seed') || String(Math.floor(Math.random() * 90000) + 10000),
  run: null, combat: null, selected: null,
  reward: null, event: null, shop: null,
  overlay: null, overlayData: null,
  muted: false, shakeIdx: -1, shakePlayer: false, banner: null, toast: null,
  roomKind: null, busy: false,
};

const root = document.getElementById('app');

function render() {
  let body = '';
  if (app.screen === 'title') body = titleHtml(app);
  else if (app.screen === 'map') body = mapHtml(app);
  else if (app.screen === 'combat') body = combatHtml(app);
  else if (app.screen === 'reward') body = rewardHtml(app);
  else if (app.screen === 'event') body = eventHtml(app);
  else if (app.screen === 'rest') body = restHtml(app);
  else if (app.screen === 'treasure') body = treasureHtml(app);
  else if (app.screen === 'shop') body = shopHtml(app);
  else if (app.screen === 'win') body = endHtml(app, true, scoreRun(app.run));
  else if (app.screen === 'death') body = endHtml(app, false, scoreRun(app.run));

  let overlay = '';
  if (app.overlay === 'deck') overlay = deckOverlayHtml(app);
  else if (app.overlay === 'pause') overlay = pauseHtml(app);

  root.innerHTML = `${app.screen === 'title' ? '' : topBarHtml(app)}
    <div id="screen">${body}
      ${app.banner ? `<div id="turnBanner">${app.banner}</div>` : ''}
      ${app.toast ? `<div id="toast">${app.toast}</div>` : ''}
      ${overlay}
    </div>`;
}

let toastTimer = null;
function toast(text) {
  app.toast = text;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { app.toast = null; render(); }, 2400);
}

let bannerTimer = null;
function showBanner(text) {
  app.banner = text;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { app.banner = null; render(); }, 1500);
}

// Turn combat events into floating numbers, shakes and sounds.
function drainEvents() {
  const combat = app.combat;
  if (!combat) return;
  const events = combat.events.splice(0);
  render();
  const screen = document.getElementById('screen');
  const floatAt = (el, text, color) => {
    if (!el || !screen) return;
    const r = el.getBoundingClientRect();
    const s = screen.getBoundingClientRect();
    const div = document.createElement('div');
    div.className = 'floatNum';
    div.textContent = text;
    div.style.color = color;
    div.style.left = `${r.left - s.left + r.width / 2 + (Math.random() * 36 - 18)}px`;
    div.style.top = `${r.top - s.top + 26}px`;
    screen.appendChild(div);
    setTimeout(() => div.remove(), 1100);
  };
  let shakeIdx = -1;
  let shakePlayer = false;
  for (const ev of events) {
    if (ev.kind === 'banner') showBanner(ev.text);
    else if (ev.kind === 'hitEnemy') {
      const i = combat.enemies.indexOf(ev.enemy);
      shakeIdx = i;
      floatAt(document.getElementById(`enemy-${i}`), ev.dmg > 0 ? `-${ev.dmg}` : '🛡️', ev.dmg >= 14 ? '#d00000' : '#e4572e');
      if (ev.dmg >= 14) sfx.bigHit(); else if (ev.dmg > 0) sfx.hit(); else sfx.block();
    } else if (ev.kind === 'hitPlayer') {
      shakePlayer = true;
      floatAt(document.getElementById('playerSide'), ev.dmg > 0 ? `-${ev.dmg}` : '🛡️', '#d00000');
      if (ev.dmg > 0) sfx.hurt(); else sfx.block();
    } else if (ev.kind === 'block') { floatAt(document.getElementById('playerSide'), `🛡️+${ev.n}`, '#1971c2'); sfx.block(); }
    else if (ev.kind === 'heal') { floatAt(document.getElementById('playerSide'), `💚+${ev.n}`, '#2e9e4f'); sfx.heal(); }
    else if (ev.kind === 'gold') { floatAt(document.getElementById('playerSide'), `🪙+${ev.n}`, '#b8860b'); sfx.coin(); }
    else if (ev.kind === 'playCard') sfx.play();
    else if (ev.kind === 'draw') sfx.draw();
    else if (ev.kind === 'power') sfx.power();
    else if (ev.kind === 'enemyDown') floatAt(document.getElementById(`enemy-${combat.enemies.indexOf(ev.enemy)}`), '💨 POOF!', '#0e7c7b');
    else if (ev.kind === 'soggy') toast(`🍂 ${ev.n} Soggy Leaf shuffled into your discard!`);
    else if (ev.kind === 'victory') sfx.win();
    else if (ev.kind === 'playerDown') sfx.lose();
  }
  if (shakeIdx >= 0 || shakePlayer) {
    app.shakeIdx = shakeIdx;
    app.shakePlayer = shakePlayer;
    render();
    setTimeout(() => { app.shakeIdx = -1; app.shakePlayer = false; }, 420);
  }
  if (app.banner) render();
}

function startRun(seed) {
  app.run = newRun(seed);
  app.combat = null;
  app.selected = null;
  app.screen = 'map';
  app.overlay = null;
  sfx.whistle();
  render();
}

function enterRoom(node) {
  const run = app.run;
  moveTo(run, node.id);
  app.roomKind = node.type;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const kind = node.type === 'battle'
      ? (node.row <= 1 ? 'early' : node.row <= 4 ? 'mid' : 'late')
      : node.type;
    app.combat = startCombat(run, kind);
    app.combat.kind = node.type;
    run.battles++;
    app.screen = 'combat';
    app.selected = null;
    drainEvents();
  } else if (node.type === 'event') {
    app.event = run.rng.pick(EVENTS);
    app.screen = 'event';
    render();
  } else if (node.type === 'rest') {
    app.screen = 'rest';
    render();
  } else if (node.type === 'treasure') {
    app.reward = { gold: run.rng.int(40, 70), relic: rollRelic(run), cards: [] };
    app.screen = 'treasure';
    render();
  } else if (node.type === 'shop') {
    app.shop = makeShopStock(run);
    app.screen = 'shop';
    render();
  }
}

function makeShopStock(run) {
  const stock = rollCardReward(run.rng, 3).map((id) => ({
    kind: 'card', id, price: SHOP_PRICE[CARDS[id].rarity] + run.rng.int(-8, 12), sold: false,
  }));
  const relic = rollRelic(run);
  if (relic) stock.push({ kind: 'relic', id: relic, price: 150, sold: false });
  const potionId = run.rng.pick(Object.keys(POTIONS));
  stock.push({ kind: 'potion', id: potionId, price: POTIONS[potionId].price, sold: false });
  stock.push({ kind: 'heal', glyph: '🍲', name: 'Hot Soup', text: 'Heal 22 HP right now.', price: 55, sold: false });
  stock.push({ kind: 'remove', glyph: '✂️', name: 'Card Removal', text: 'Madame Puddle eats one card from your deck. Forever.', price: 75, sold: false });
  return stock;
}

function afterCombat() {
  const run = app.run;
  const kind = app.roomKind;
  if (!app.combat.won) {
    run.over = true;
    app.screen = 'death';
    render();
    return;
  }
  if (kind === 'boss') {
    run.won = true;
    run.over = true;
    run.gold += battleGold(run, 'boss');
    app.screen = 'win';
    sfx.win();
    render();
    return;
  }
  const gold = battleGold(run, kind);
  run.gold += gold;
  if (hasRelic(run, 'sugarCubes')) heal(run, 4);
  const relic = kind === 'elite' ? rollRelic(run) : null;
  if (relic) gainRelic(run, relic);
  const potion = run.rng.chance(0.3) && run.potions.length < 3
    ? run.rng.pick(Object.keys(POTIONS)) : null;
  if (potion) run.potions.push(potion);
  const choices = hasRelic(run, 'teaLeaves') ? 4 : 3;
  app.reward = { gold, relic, potion, cards: rollCardReward(run.rng, choices) };
  app.screen = 'reward';
  app.combat = null;
  sfx.coin();
  render();
}

function checkCombatEnd() {
  if (app.combat && app.combat.over && !app.busy) {
    app.busy = true;
    setTimeout(() => { app.busy = false; afterCombat(); }, 1150);
  }
}

function tryPlayCard(handIndex, targetIndex = null) {
  const combat = app.combat;
  if (!combat || combat.over || app.busy) return;
  const inst = combat.hand[handIndex];
  if (!inst) return;
  const def = cardDef(inst);
  if (def.cost === null) { toast('🍂 Soggy Leaf is unplayable!'); sfx.error(); return; }
  if (def.cost > combat.energy) { toast(`⚡ Need ${def.cost} energy — you have ${combat.energy}!`); sfx.error(); return; }
  if (def.target && targetIndex === null) {
    const alive = combat.enemies.filter((e) => !e.dead);
    if (alive.length > 1) {
      app.selected = app.selected === handIndex ? null : handIndex;
      sfx.click();
      render();
      return;
    }
    targetIndex = combat.enemies.indexOf(alive[0]);
  }
  app.selected = null;
  if (playCard(combat, handIndex, targetIndex)) {
    drainEvents();
    checkCombatEnd();
  }
}

function applyEventFx(fx) {
  const run = app.run;
  const notes = [];
  if (fx.gold) { run.gold = Math.max(0, run.gold + fx.gold); notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold}🪙`); }
  if (fx.heal) notes.push(`healed ${heal(run, fx.heal)} HP`);
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; notes.push(`+${fx.maxHp} Max HP`); }
  if (fx.relic) {
    const relic = rollRelic(run);
    if (relic && gainRelic(run, relic)) notes.push(`${RELICS[relic].glyph} ${RELICS[relic].name}`);
    else { run.gold += 50; notes.push('+50🪙 (no relics left)'); }
  }
  if (fx.potion && run.potions.length < 3) { run.potions.push(fx.potion); notes.push(POTIONS[fx.potion].name); }
  if (fx.card) { const [id] = rollCardReward(run.rng, 1); run.deck.push(freshCard(id)); notes.push(`card: ${CARDS[id].name}`); }
  if (fx.card2) { const [id] = rollCardReward(run.rng, 1); run.deck.push(freshCard(id)); notes.push(`card: ${CARDS[id].name}`); }
  if (fx.rareCard) { const [id] = rollCardReward(run.rng, 1, 'rare'); run.deck.push(freshCard(id)); notes.push(`rare card: ${CARDS[id].name}`); }
  if (fx.upgrade) {
    const pool = run.deck.filter((c) => !c.up && CARDS[c.id].rarity !== 'status');
    if (pool.length) { const c = run.rng.pick(pool); c.up = true; notes.push(`upgraded ${CARDS[c.id].name}+`); }
  }
  if (fx.remove && run.deck.length > 5) {
    const at = run.rng.int(0, run.deck.length - 1);
    notes.push(`removed ${CARDS[run.deck[at].id].name}`);
    run.deck.splice(at, 1);
  }
  if (fx.gamble) {
    if (run.rng.chance(0.5)) { run.gold += 60; notes.push('the cat purrs: +60🪙'); }
    else { run.hp = Math.max(1, run.hp - 6); notes.push('the cat swats you: −6 HP'); }
  }
  return notes.join(' · ');
}

function backToMap() {
  app.screen = 'map';
  app.selected = null;
  app.overlay = null;
  render();
}

const actions = {
  start() {
    const input = document.getElementById('seedInput');
    startRun(input && input.value.trim() ? input.value.trim() : app.seed);
  },
  restart() {
    app.seed = String(Math.floor(Math.random() * 90000) + 10000);
    app.run = null;
    app.combat = null;
    app.overlay = null;
    app.screen = 'title';
    render();
  },
  room(el) {
    const node = app.run.map.byId[el.dataset.id];
    if (node && reachableNodes(app.run).includes(node)) { sfx.click(); enterRoom(node); }
  },
  card(el) { tryPlayCard(Number(el.dataset.i)); },
  enemy(el) {
    if (app.selected !== null) tryPlayCard(app.selected, Number(el.dataset.i));
  },
  endTurn() {
    if (!app.combat || app.combat.over || app.busy) return;
    app.selected = null;
    endPlayerTurn(app.combat);
    drainEvents();
    checkCombatEnd();
  },
  potion(el) {
    const id = app.run.potions[Number(el.dataset.i)];
    if (!id) return;
    if (id !== 'tonic' && app.screen !== 'combat') { toast('🧪 That potion only works in combat!'); return; }
    const holder = app.combat || { run: app.run, events: [], over: false, enemies: [] };
    if (usePotion(holder, id)) {
      toast(`${POTIONS[id].glyph} ${POTIONS[id].name} used!`);
      if (app.combat) { drainEvents(); checkCombatEnd(); } else render();
    }
  },
  rewardCard(el) {
    const id = app.reward.cards[Number(el.dataset.i)];
    app.run.deck.push(freshCard(id));
    toast(`🂠 ${CARDS[id].name} added to your deck!`);
    backToMap();
  },
  skipReward() { backToMap(); },
  eventChoice(el) {
    const choice = app.event.choices[Number(el.dataset.i)];
    const notes = applyEventFx(choice.fx);
    toast(notes || 'You move on.');
    sfx.coin();
    backToMap();
  },
  restHeal() {
    const healed = heal(app.run, Math.round(app.run.maxHp * 0.3));
    toast(`😴 Rested. Healed ${healed} HP.`);
    sfx.heal();
    backToMap();
  },
  restUpgrade() {
    app.overlay = 'deck';
    app.overlayData = { title: '✨ Choose a card to upgrade', cards: app.run.deck, pickAction: 'upgradePick' };
    render();
  },
  upgradePick(el) {
    const inst = app.run.deck[Number(el.dataset.i)];
    if (!inst || inst.up) { toast('That card is already upgraded!'); return; }
    inst.up = true;
    toast(`✨ ${CARDS[inst.id].name}+ — recipe perfected!`);
    sfx.power();
    backToMap();
  },
  treasureTake() {
    app.run.gold += app.reward.gold;
    if (app.reward.relic) gainRelic(app.run, app.reward.relic);
    sfx.coin();
    backToMap();
  },
  buy(el) {
    const item = app.shop[Number(el.dataset.i)];
    const run = app.run;
    if (!item || item.sold) return;
    if (run.gold < item.price) { toast(`🪙 Need ${item.price} gold — you have ${run.gold}!`); sfx.error(); return; }
    if (item.kind === 'remove') {
      app.overlay = 'deck';
      app.overlayData = { title: '✂️ Choose a card to remove forever', cards: run.deck, pickAction: 'removePick' };
      app.pendingRemove = item;
      render();
      return;
    }
    run.gold -= item.price;
    item.sold = true;
    if (item.kind === 'card') { run.deck.push(freshCard(item.id)); toast(`🂠 Bought ${CARDS[item.id].name}!`); }
    if (item.kind === 'relic') { gainRelic(run, item.id); toast(`${RELICS[item.id].glyph} ${RELICS[item.id].name} is yours!`); }
    if (item.kind === 'potion') {
      if (run.potions.length >= 3) { run.gold += item.price; item.sold = false; toast('🧪 Potion belt full (3)!'); return; }
      run.potions.push(item.id);
      toast(`${POTIONS[item.id].glyph} ${POTIONS[item.id].name} bought!`);
    }
    if (item.kind === 'heal') { const h = heal(run, 22); toast(`🍲 Hot soup! Healed ${h} HP.`); sfx.heal(); }
    sfx.coin();
    render();
  },
  removePick(el) {
    const run = app.run;
    const inst = run.deck[Number(el.dataset.i)];
    if (!inst || !app.pendingRemove) return;
    run.gold -= app.pendingRemove.price;
    app.pendingRemove.sold = true;
    app.pendingRemove = null;
    run.deck.splice(run.deck.indexOf(inst), 1);
    app.overlay = null;
    toast(`✂️ ${CARDS[inst.id].name} removed from your deck.`);
    sfx.coin();
    render();
  },
  leaveShop() { backToMap(); },
  deck() {
    app.overlay = 'deck';
    app.overlayData = { title: '🂠 Your deck', cards: app.run.deck, pickAction: null };
    render();
  },
  pile(el) {
    if (!app.combat) return;
    const which = el.dataset.which;
    app.overlay = 'deck';
    app.overlayData = {
      title: which === 'draw' ? '🂠 Draw pile (shuffled order hidden)' : '🍂 Discard pile',
      cards: which === 'draw' ? app.combat.drawPile : app.combat.discard,
      pickAction: null,
    };
    render();
  },
  pause() { app.overlay = 'pause'; render(); },
  mute() {
    app.muted = setMuted(!isMuted());
    render();
  },
  closeOverlay() { app.overlay = null; app.pendingRemove = null; render(); },
};

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el, event);
});

document.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') { actions.mute(); return; }
  if (key === 'Escape') {
    if (app.overlay) actions.closeOverlay();
    else if (app.selected !== null) { app.selected = null; render(); }
    else if (app.screen !== 'title') actions.pause();
    return;
  }
  if (app.screen === 'title' && (key === 'Enter' || key === ' ')) { event.preventDefault(); actions.start(); return; }
  if (app.screen !== 'combat' || app.overlay) return;
  if (key === ' ' || key === 'e' || key === 'E') { event.preventDefault(); actions.endTurn(); }
  else if (/^[1-9]$/.test(key)) tryPlayCard(Number(key) - 1);
});

// ---- deterministic screenshot scenes (?shot=cover|map|reward|boss) ----
// Each builds a real run through the real rules, then stages a readable
// moment: mid-combat with intents, the branching map, a reward choice,
// the boss fight. Same seed -> same render, every time.
function stageRun(seed, rooms) {
  app.run = newRun(seed);
  const run = app.run;
  // Walk the road so the mini-map shows real progress.
  for (let i = 0; i < rooms; i++) {
    const options = reachableNodes(run);
    const next = options[Math.min(1, options.length - 1)];
    moveTo(run, next.id);
  }
  run.deck.push(
    freshCard('boilOver'), freshCard('steam', true), freshCard('emberToss'),
    freshCard('gust'), freshCard('ironApron'), freshCard('lightning'),
    freshCard('kettleSong'), freshCard('doublePour'),
  );
  gainRelic(run, 'copperKettle');
  gainRelic(run, 'emberCharm');
  run.potions = ['tonic', 'fizz', 'pepperFlask'];
  run.gold = 187;
  return run;
}

function stageCombat(seed, enemyIds, handIds, tweak) {
  const run = stageRun(seed, 3);
  run.hp = 54;
  app.combat = startCombatWith(run, enemyIds, 'battle');
  app.roomKind = 'battle';
  const combat = app.combat;
  // Deal the showcase hand from real card instances, rest stays in piles.
  combat.hand = handIds.map((id) => freshCard(id, id === 'steam'));
  combat.discard = [freshCard('splash'), freshCard('lid'), freshCard('pepper')];
  combat.drawPile = run.deck.slice(0, 9).map((c) => ({ ...c }));
  combat.turn = 3;
  if (tweak) tweak(run, combat);
  app.screen = 'combat';
  app.selected = null;
  combat.events.length = 0;
  render();
}

const SHOTS = {
  cover(seed) {
    stageCombat(seed, ['thunder', 'drizzle'],
      ['boilOver', 'steam', 'emberToss', 'lightning', 'kettleSong'],
      (run, combat) => {
        combat.playerBlock = 9;
        combat.energy = 3;
        combat.enemies[0].hp = 31;
        combat.enemies[0].status.burn = 3;
        combat.enemies[0].status.vulnerable = 2;
        combat.enemies[0].intent = { kind: 'attack', n: 6, hits: 2 };
        combat.enemies[1].hp = 18;
        combat.enemies[1].block = 6;
        combat.enemies[1].status.weak = 1;
        combat.enemies[1].intent = { kind: 'attack', n: 7 };
      });
  },
  map(seed) {
    stageRun(seed, 3);
    app.run.hp = 54;
    app.screen = 'map';
    render();
  },
  reward(seed) {
    const run = stageRun(seed, 4);
    run.hp = 47;
    app.reward = {
      gold: 68, relic: 'luckySpoon', potion: 'fizz',
      cards: ['grandKettle', 'emberHeart', 'rainDance'],
    };
    gainRelic(run, 'luckySpoon');
    app.screen = 'reward';
    render();
  },
  boss(seed) {
    const run = stageRun(seed, 7);
    run.hp = 41;
    run.deck.push(freshCard('grandKettle'), freshCard('endlessPot'), freshCard('fortress', true));
    gainRelic(run, 'sugarCubes');
    app.combat = startCombatWith(run, ['boss', 'gustling'], 'boss');
    app.roomKind = 'boss';
    const combat = app.combat;
    combat.hand = ['grandKettle', 'fortress', 'soggy', 'doublePour', 'bloodTea']
      .map((id) => freshCard(id, id === 'fortress'));
    combat.discard = [freshCard('splash'), freshCard('soggy'), freshCard('lid'), freshCard('gust')];
    combat.drawPile = run.deck.slice(0, 11).map((c) => ({ ...c }));
    combat.turn = 6;
    combat.energy = 3;
    combat.maxEnergy = 4;
    combat.playerBlock = 14;
    combat.playerStatus.strength = 2;
    combat.powers = { ironApron: 4, emberHeart: 2 };
    const boss = combat.enemies[0];
    boss.hp = 68;
    boss.phase = 2;
    boss.status.strength = 4;
    boss.status.burn = 4;
    boss.intent = { kind: 'attack', n: 7, hits: 3 };
    combat.enemies[1].hp = 15;
    combat.enemies[1].intent = { kind: 'debuff', weak: 1 };
    app.screen = 'combat';
    combat.events.length = 0;
    render();
  },
};

const shot = params.get('shot');
if (shot && SHOTS[shot]) SHOTS[shot](app.seed);
else render();

// Debug / play-test handle: lets headless tests drive the real game.
window.__game = {
  app, actions, startRun, enterRoom, tryPlayCard,
  state: () => ({
    screen: app.screen,
    hp: app.run ? app.run.hp : null,
    gold: app.run ? app.run.gold : null,
    deck: app.run ? app.run.deck.length : 0,
    floor: app.run ? app.run.floor : 0,
    combat: app.combat ? {
      energy: app.combat.energy, turn: app.combat.turn,
      hand: app.combat.hand.map((c) => c.id),
      draw: app.combat.drawPile.length, discard: app.combat.discard.length,
      enemies: app.combat.enemies.map((e) => ({ id: e.id, hp: e.hp, intent: e.intent })),
      over: app.combat.over, won: app.combat.won,
    } : null,
  }),
};
