// render.js — paints every screen of Kettle & Cinders as HTML strings.
// main.js owns the app state and clicks (data-action attributes); this file
// only turns state into pixels: top bar, mini-map strip, title, the big
// branching road map, combat with huge cards / energy orb / intent badges,
// rewards, events, rest, shop, deck viewer, pause, win and death.

import { CARDS, ENEMIES, RELICS, POTIONS, STATUS_INFO, cardDef } from './data.js';
import { intentText } from './combat.js';
import { reachableNodes } from './state.js';
import { enemyArt, playerArt, kettleMark } from './art.js';

export const ROOM_ICON = {
  battle: ['⚔️', 'Battle'], elite: ['👹', 'ELITE'], event: ['❓', 'Event'],
  rest: ['🔥', 'Rest'], shop: ['🛒', 'Shop'], treasure: ['🎁', 'Treasure'], boss: ['⛈️', 'BOSS'],
};
const RARITY_GEM = { starter: '', common: '⚪', uncommon: '🔷', rare: '🌟', status: '' };
const TYPE_COLOR = { attack: '#e4572e', skill: '#0e7c7b', power: '#7b2cbf', status: '#8a817c' };

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function cardHtml(inst, opts = {}) {
  const def = cardDef(inst);
  const classes = ['card', def.type, opts.big ? 'big' : '', opts.choice ? 'choiceCard' : '',
    opts.playable ? 'playable' : '', opts.unplayable ? 'unplayable' : '',
    opts.selected ? 'selected' : '', opts.soldOut ? 'soldOut' : ''].join(' ');
  const tilt = opts.tilt ? ` style="transform: rotate(${opts.tilt}deg) translateY(${Math.abs(opts.tilt) * 2.2}px)"` : '';
  const cost = def.cost === null ? '✕' : def.cost;
  return `<div class="${classes}" ${opts.action ? `data-action="${opts.action}"` : ''} ${opts.data || ''}${tilt} title="${esc(def.name)} — ${esc(def.text)}">
    <div class="costOrb">${cost}</div>
    ${opts.key ? `<div class="keyHint">${opts.key}</div>` : ''}
    <div class="cardName">${esc(def.name)}</div>
    <div class="cardArt" style="background: linear-gradient(160deg, ${def.hue}55, ${def.hue}cc)">${def.glyph}</div>
    <div class="cardType" style="background:${TYPE_COLOR[def.type]}">${def.type}${def.exhaust ? ' · exhaust' : ''}</div>
    <div class="cardText">${esc(def.text)}</div>
    <div class="rarityGem">${RARITY_GEM[def.rarity] || ''}</div>
    ${opts.price !== undefined ? `<div class="priceTag">🪙 ${opts.price}</div>` : ''}
  </div>`;
}

function statusChips(status, block) {
  const chips = [];
  if (block > 0) chips.push(`<span class="statusChip blockChip" title="${STATUS_INFO.block.text}">🛡️ ${block}</span>`);
  const order = ['strength', 'dexterity', 'burn', 'vulnerable', 'weak', 'frail'];
  for (const key of order) {
    const n = status[key];
    if (!n) continue;
    const info = STATUS_INFO[key];
    const cls = ['burn', 'vulnerable', 'weak', 'frail'].includes(key) ? 'bad' : 'good';
    chips.push(`<span class="statusChip ${cls}" title="${info.label}: ${info.text}">${info.glyph} ${n}</span>`);
  }
  return `<div class="statusRow">${chips.join('')}</div>`;
}

export function topBarHtml(app) {
  const run = app.run;
  if (!run) return '';
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<div class="relicIcon" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</div>`).join('');
  const potions = run.potions.map((id, i) =>
    `<button class="potionBtn" data-action="potion" data-i="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].glyph}</button>`).join('');
  return `<div id="topbar">
    <div class="brand">${kettleMark(40)} Kettle &amp; Cinders</div>
    <span class="pill hp">❤️ ${run.hp}/${run.maxHp}<span class="hpbar"><div style="width:${hpPct}%"></div></span></span>
    <span class="pill gold">🪙 ${run.gold}</span>
    <span class="pill floor">🗺️ Room ${Math.max(1, run.floor)}/8</span>
    <div id="relicTray">${relics}</div>
    <div id="potionTray">${potions}</div>
    <div class="spacer"></div>
    <button class="iconBtn" data-action="deck">🂠 Deck ${run.deck.length}</button>
    <button class="iconBtn" data-action="mute" title="Mute (M)">${app.muted ? '🔇' : '🔊'}</button>
    <button class="iconBtn" data-action="pause" title="Pause (Esc)">⏸️</button>
  </div>${miniMapHtml(app)}`;
}

// The road ahead as a strip: visited rooms, where you stand, the Baron last.
export function miniMapHtml(app) {
  const run = app.run;
  if (!run) return '';
  // Show the best-known route: visited nodes, then one node per row ahead
  // (the reachable choice closest to your lane), ending at the boss.
  const strip = [];
  const visited = run.visited.map((id) => run.map.byId[id]);
  strip.push(...visited);
  let fromRow = visited.length ? visited[visited.length - 1].row : -1;
  let lane = visited.length ? visited[visited.length - 1].col : 1.5;
  for (let row = fromRow + 1; row < 7; row++) {
    const rowNodes = run.map.nodes.filter((n) => n.row === row);
    const best = rowNodes.slice().sort((a, b) => Math.abs(a.col - lane) - Math.abs(b.col - lane))[0];
    strip.push(best);
    lane = best.col;
  }
  strip.push(run.map.byId.boss);
  const parts = ['<span class="mmLabel">🗺️ THE STORM ROAD →</span>'];
  strip.forEach((node, i) => {
    if (i > 0) parts.push('<div class="mmLink"></div>');
    const [icon, label] = ROOM_ICON[node.type];
    const cls = node.id === run.at ? 'here' : run.visited.includes(node.id) ? 'done' : '';
    parts.push(`<div class="mmNode ${cls} ${node.type === 'boss' ? 'bossNode' : ''}" title="${label}">${icon}</div>`);
  });
  return `<div id="minimap">${parts.join('')}</div>`;
}

export function titleHtml(app) {
  return `<div class="centerCol titleWrap">
    <div style="display:flex;align-items:center;gap:18px">${kettleMark(92)}
      <div style="text-align:left"><div class="gameTitle">Kettle &amp; Cinders</div>
      <div class="gameSub">☔ A storm-tea deckbuilder on the floating market road ⛈️</div></div>
    </div>
    <p style="font-size:21px;font-weight:800;max-width:820px">You are <b>Wren</b>, travelling storm-tea apothecary. Grumpy weather spirits
    have flooded the market road — brew battle-teas, build your deck room by room, and face
    <b>Baron von Downpour</b> at the end of the road.</p>
    <div class="howto">
      <div class="howCard"><b>🂠 Play cards</b>Click a card, then click a spirit. Keys <span class="kbd">1</span>–<span class="kbd">7</span> select, <span class="kbd">Space</span> ends turn.</div>
      <div class="howCard"><b>⚡ Energy</b>You get <b>3 energy</b> each turn. Cards cost 0–3. Unspent energy is lost.</div>
      <div class="howCard"><b>⚔️ Read intents</b>The badge over each spirit shows exactly what it will do next. Block big hits!</div>
      <div class="howCard"><b>🗺️ Choose your road</b>Branching rooms: battles, elites, events, rest, shop, treasure — then the BOSS.</div>
    </div>
    <button class="bigBtn" data-action="start">▶ Start Run</button>
    <div class="seedLine">Seed <input id="seedInput" value="${esc(app.seed)}" maxlength="24"> · same seed, same road · <span class="kbd">M</span> mute · <span class="kbd">Esc</span> pause</div>
  </div>`;
}

export function mapHtml(app) {
  const run = app.run;
  const open = new Set(reachableNodes(run).map((n) => n.id));
  const pos = (n) => ({ x: n.x * 100, y: 97 - (n.y / 1.14) * 88 });
  let paths = '';
  for (const node of run.map.nodes) {
    for (const nextId of node.next) {
      const a = pos(node);
      const b = pos(run.map.byId[nextId]);
      const travelled = run.visited.includes(node.id) && run.visited.includes(nextId);
      paths += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${travelled ? '#2e9e4f' : '#0e7c7b'}"
        stroke-width="${travelled ? 7 : 4}" stroke-dasharray="${travelled ? '' : '10 8'}" opacity="0.75" stroke-linecap="round"/>`;
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const p = pos(node);
    const [icon, label] = ROOM_ICON[node.type];
    const cls = ['mapNode', node.type === 'boss' ? 'bossNode' : '',
      node.id === run.at ? 'here' : run.visited.includes(node.id) ? 'done' : '',
      open.has(node.id) && app.screen === 'map' ? 'open' : ''].join(' ');
    return `<div class="${cls}" style="left:${p.x}%;top:${p.y}%" ${open.has(node.id) ? `data-action="room" data-id="${node.id}"` : ''}
      title="${label}">${icon}<small>${label}</small></div>`;
  }).join('');
  const legend = Object.values(ROOM_ICON).map(([icon, label]) => `<span>${icon} ${label}</span>`).join('');
  return `<div class="mapTitle"><h2>🗺️ The Storm Road</h2>
    <p>${run.at ? 'Choose your next room — the glowing ones are reachable.' : 'Pick a starting room at the bottom. Every road ends at the Baron.'}</p></div>
    <div id="mapBoard"><svg class="paths">${paths}</svg>${nodes}</div>
    <div class="mapLegend">${legend}</div>`;
}

export function combatHtml(app) {
  const { run, combat } = app;
  const selected = app.selected !== null ? combat.hand[app.selected] : null;
  const selectedDef = selected ? cardDef(selected) : null;
  const enemies = combat.enemies.map((enemy, i) => {
    const def = ENEMIES[enemy.id];
    const intent = enemy.intent;
    const badgeCls = !intent ? '' : intent.kind === 'attack' ? '' : intent.kind === 'buff' ? 'buff' : 'calm';
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    const size = enemy.boss ? 232 : enemy.elite ? 200 : 178;
    return `<div class="fighter enemy ${enemy.dead ? 'dead' : ''} ${selectedDef && selectedDef.target && !enemy.dead ? 'targetable' : ''}"
        data-action="enemy" data-i="${i}" id="enemy-${i}">
      ${enemy.dead ? '' : `<div class="intentBadge ${badgeCls}" title="Next move">${intentText(enemy)}</div>`}
      <div class="sprite ${app.shakeIdx === i ? 'shake flashRed' : ''}">${enemyArt(enemy.id, size)}</div>
      <div class="fighterName">${def.glyph} ${esc(enemy.name)}${enemy.boss && enemy.phase === 2 ? ' 🔥' : ''}</div>
      <div class="fighterHp"><div class="bar"><div class="fill" style="width:${hpPct}%"></div>
        <div class="hpText">❤️ ${enemy.hp}/${enemy.maxHp}</div></div></div>
      ${statusChips(enemy.status, enemy.block)}
    </div>`;
  }).join('');

  const mid = (combat.hand.length - 1) / 2;
  const hand = combat.hand.map((inst, i) => {
    const def = cardDef(inst);
    const playable = def.cost !== null && def.cost <= combat.energy && !combat.over;
    return cardHtml(inst, {
      playable, unplayable: !playable, selected: app.selected === i,
      tilt: Math.round((i - mid) * 3.2), key: i + 1 <= 9 ? i + 1 : '',
      action: 'card', data: `data-i="${i}"`,
    });
  }).join('');

  const POWER_NAMES = {
    ironApron: '🛡️ Iron Apron', emberHeart: '❤️‍🔥 Ember Heart', stormCharm: '🌀 Storm Charm',
    secondSteep: '🍃 Second Steep', endlessPot: '♾️ Endless Pot', pepperMill: '⚙️ Pepper Mill',
  };
  const powers = Object.entries(combat.powers).map(([id, n]) =>
    `<span class="statusChip good" title="Active power">✨ ${POWER_NAMES[id] || id}${n > 1 ? ' ×' + n : ''}</span>`).join('');
  const hint = combat.over ? ''
    : selectedDef ? `🎯 ${esc(selectedDef.name)}: click a spirit to unleash it! (Esc to cancel)`
    : `Turn ${combat.turn} — click a card to play it. Watch the intent badges!`;

  return `<div id="battlefield">
      <div class="fighter" id="playerSide">
        <div class="sprite ${app.shakePlayer ? 'shake flashRed' : ''}">${playerArt(214)}</div>
        <div class="fighterName">🫖 Wren, storm-tea apothecary</div>
        <div class="fighterHp"><div class="bar"><div class="fill playerFill" style="width:${Math.max(0, Math.round(run.hp / run.maxHp * 100))}%"></div>
          <div class="hpText">❤️ ${run.hp}/${run.maxHp}</div></div></div>
        ${statusChips(combat.playerStatus, combat.playerBlock)}
        ${powers ? `<div class="statusRow">${powers}</div>` : ''}
      </div>
      <div id="enemySide">${enemies}</div>
    </div>
    <div id="hintLine">${hint}</div>
    <div id="handBar">
      <div class="pile draw" data-action="pile" data-which="draw" title="Cards left to draw — click to peek">
        <div class="pileCard">🂠</div><span class="pileCount">${combat.drawPile.length}</span>
        <div class="pileLabel">DRAW PILE</div></div>
      <div id="energyOrb" title="Energy: spend it on cards, refills each turn">
        <div class="eNum">${combat.energy}/${combat.maxEnergy}</div><div class="eLabel">⚡ ENERGY</div></div>
      <div id="hand">${hand || '<div style="font-size:22px;font-weight:900;color:#546e7a">No cards in hand — end the turn!</div>'}</div>
      <div class="pile discard" data-action="pile" data-which="discard" title="Discard pile — click to peek">
        <div class="pileCard">🍂</div><span class="pileCount">${combat.discard.length}</span>
        <div class="pileLabel">DISCARD${combat.exhausted.length ? ` · 💨 ${combat.exhausted.length}` : ''}</div></div>
      <button id="endTurnBtn" data-action="endTurn" ${combat.over ? 'disabled' : ''}>END<br>TURN<small>Space / E</small></button>
    </div>`;
}

export function rewardHtml(app) {
  const r = app.reward;
  const cards = r.cards.map((id, i) =>
    cardHtml({ id, up: false }, { big: true, choice: true, action: 'rewardCard', data: `data-i="${i}"` })).join('');
  return `<div class="centerCol">
    <div class="screenTitle">🏆 Victory! The road dries a little.</div>
    <div class="lootLine">🪙 +${r.gold} gold${r.relic ? ` &nbsp;·&nbsp; ${RELICS[r.relic].glyph} Relic: ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}` : ''}${r.potion ? ` &nbsp;·&nbsp; ${POTIONS[r.potion].glyph} ${esc(POTIONS[r.potion].name)}` : ''}</div>
    <div class="screenSub">Choose 1 card to add to your deck (${app.run.deck.length} cards), or skip to keep it lean:</div>
    <div class="choiceRow">${cards}</div>
    <button class="ghostBtn" data-action="skipReward">Skip card → back to the road</button>
  </div>`;
}

export function eventHtml(app) {
  const ev = app.event;
  const choices = ev.choices.map((c, i) => {
    const disabled = c.needGold && app.run.gold < c.needGold;
    return `<button class="choiceBtn" data-action="eventChoice" data-i="${i}" ${disabled ? 'disabled' : ''}>${esc(c.label)}${disabled ? ` (need ${c.needGold}🪙)` : ''}</button>`;
  }).join('');
  return `<div class="centerCol">
    <div class="eventGlyph">${ev.glyph}</div>
    <div class="screenTitle">${esc(ev.title)}</div>
    <p class="eventBody">${esc(ev.body)}</p>
    <div class="choiceBtns">${choices}</div>
  </div>`;
}

export function restHtml(app) {
  const healAmt = Math.round(app.run.maxHp * 0.3);
  return `<div class="centerCol">
    <div class="eventGlyph">🔥</div>
    <div class="screenTitle">A Dry Awning &amp; a Warm Kettle</div>
    <p class="eventBody">Rain hisses on the canvas. You can rest properly, or spend the quiet
    sharpening a recipe until it sings. (HP ${app.run.hp}/${app.run.maxHp})</p>
    <div class="choiceBtns">
      <button class="choiceBtn" data-action="restHeal">😴 Rest — heal ${healAmt} HP</button>
      <button class="choiceBtn" data-action="restUpgrade">✨ Upgrade a card — pick from your deck</button>
    </div>
  </div>`;
}

export function treasureHtml(app) {
  const r = app.reward;
  return `<div class="centerCol">
    <div class="eventGlyph">🎁</div>
    <div class="screenTitle">A Waterproof Strongbox!</div>
    <p class="eventBody">Inside, wrapped in oilcloth: ${r.relic ? `${RELICS[r.relic].glyph} <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}` : 'a tidy pile of coins'} and 🪙 ${r.gold} gold.</p>
    <button class="bigBtn teal" data-action="treasureTake">Take it all →</button>
  </div>`;
}

export function shopHtml(app) {
  const run = app.run;
  const items = app.shop.map((item, i) => {
    if (item.sold) return `<div class="shopItem"><div class="shopBox soldOut" style="opacity:.45"><div class="glyph">✔️</div><div class="boxName">Sold</div></div></div>`;
    if (item.kind === 'card') {
      return `<div class="shopItem">${cardHtml({ id: item.id, up: false },
        { big: true, choice: run.gold >= item.price, soldOut: run.gold < item.price, price: item.price, action: 'buy', data: `data-i="${i}"` })}</div>`;
    }
    const def = item.kind === 'relic' ? RELICS[item.id] : item.kind === 'potion' ? POTIONS[item.id] : item;
    return `<div class="shopItem"><div class="shopBox" data-action="buy" data-i="${i}" style="${run.gold < item.price ? 'opacity:.5' : ''}">
      <div class="glyph">${def.glyph}</div><div class="boxName">${esc(def.name)}</div>
      <div class="boxText">${esc(def.text)}</div><div class="priceTag">🪙 ${item.price}</div></div></div>`;
  }).join('');
  return `<div style="overflow-y:auto;flex:1">
    <div class="screenTitle" style="padding-top:14px">🛒 Madame Puddle's Stall</div>
    <div class="screenSub">"Everything's dry, darling. Prices are not." — You have 🪙 ${run.gold}</div>
    <div class="shopGrid">${items}</div>
    <div style="text-align:center;padding-bottom:22px"><button class="bigBtn teal" data-action="leaveShop">Leave shop →</button></div>
  </div>`;
}

export function deckOverlayHtml(app) {
  const { title, cards, pickAction } = app.overlayData;
  const sorted = cards.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  const grid = sorted.map((inst) => {
    const idx = cards.indexOf(inst);
    return cardHtml(inst, {
      choice: !!pickAction,
      action: pickAction || '', data: pickAction ? `data-i="${idx}"` : '',
    });
  }).join('');
  return `<div class="overlay"><div class="panel">
    <h2>${esc(title)} (${cards.length})</h2>
    <div class="deckGrid">${grid || '<p style="font-size:20px;font-weight:800">Empty.</p>'}</div>
    <div style="text-align:center"><button class="ghostBtn" data-action="closeOverlay">Close (Esc)</button></div>
  </div></div>`;
}

export function pauseHtml(app) {
  return `<div class="overlay"><div class="panel" style="text-align:center">
    <h2>⏸️ Paused — kettle's on</h2>
    <p style="font-size:20px;font-weight:750;line-height:1.6;margin:12px 0">
      Click a card, then a spirit. <span class="kbd">1</span>–<span class="kbd">9</span> select a card,
      <span class="kbd">Space</span>/<span class="kbd">E</span> end turn, <span class="kbd">M</span> mute, <span class="kbd">Esc</span> cancel / pause.<br>
      Intent badges show each spirit's next move. Block fades at turn start; Burn ticks down each turn.
      Vulnerable = +50% damage taken. Weak = −25% damage dealt. Frail = −25% Block gained.</p>
    <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">
      <button class="bigBtn teal" data-action="closeOverlay">▶ Resume</button>
      <button class="ghostBtn" data-action="restart">↻ Abandon run &amp; restart</button>
    </div></div></div>`;
}

export function endHtml(app, won, score) {
  const run = app.run;
  const mins = Math.floor(score.seconds / 60);
  const secs = String(score.seconds % 60).padStart(2, '0');
  const deckList = run.deck.map((c) => cardDef(c).name).join(' · ');
  return `<div class="centerCol">
    <div style="font-size:88px">${won ? '🌤️' : '🌧️'}</div>
    <div class="${won ? 'winTitle' : 'deathTitle'}">${won ? 'THE SUN COMES OUT!' : 'SOAKED THROUGH…'}</div>
    <p class="eventBody">${won
      ? 'Baron von Downpour deflates into a harmless drizzle. The market road steams in the sunshine, and every stall keeper wants your tea.'
      : 'The spirits tip your cart into a puddle. But the kettle survives — it always does. Brew again.'}</p>
    <div class="panel scoreTable">
      ⭐ Score <b>${score.score}</b> &nbsp;·&nbsp; Rank <b>${esc(score.rank)}</b><br>
      🗺️ Rooms ${run.floor}/8 &nbsp;·&nbsp; ⚔️ Spirits brewed ${run.kills} &nbsp;·&nbsp; 🪙 ${run.gold} gold
      &nbsp;·&nbsp; ❤️ ${run.hp}/${run.maxHp} &nbsp;·&nbsp; ⏱️ ${mins}:${secs} &nbsp;·&nbsp; 🌱 Seed ${esc(run.seed)}<br>
      <span style="font-size:17px;color:#546e7a">Deck (${run.deck.length}): ${esc(deckList)}</span>
    </div>
    <button class="bigBtn" data-action="restart">↻ Brew a New Run</button>
  </div>`;
}
