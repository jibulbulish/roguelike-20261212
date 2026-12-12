// data.js — every card, weather spirit, relic, potion and roadside event
// in Kettle & Cinders. Pure data: combat.js interprets the effect lists,
// render.js paints them. All names, art glyphs and flavours are original.
//
// Card effect ops (fx): damage {n,hits}, damageAll {n}, block {n},
// draw {n}, energy {n}, heal {n}, vuln/weak/burn {n} on the target,
// vulnAll/weakAll/burnAll {n}, strength {n}, dexterity {n}, loseHp {n},
// gainGold {n}, power {id,n}. `target:true` cards ask for an enemy click;
// the rest resolve at once. `exhaust:true` cards leave the fight when played.

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power', status: 'Status' };

export const CARDS = {
  // ---- starter deck ----
  splash: { name: 'Scalding Splash', type: 'attack', cost: 1, rarity: 'starter', glyph: '💦', hue: '#e4572e', target: true,
    text: 'Deal 6 damage.', fx: [{ op: 'damage', n: 6 }],
    up: { text: 'Deal 9 damage.', fx: [{ op: 'damage', n: 9 }] } },
  lid: { name: 'Lid Guard', type: 'skill', cost: 1, rarity: 'starter', glyph: '🫖', hue: '#0e7c7b',
    text: 'Gain 5 Block.', fx: [{ op: 'block', n: 5 }],
    up: { text: 'Gain 8 Block.', fx: [{ op: 'block', n: 8 }] } },
  pepper: { name: 'Pepper Snap', type: 'attack', cost: 1, rarity: 'starter', glyph: '🌶️', hue: '#c9184a', target: true,
    text: 'Deal 4 damage. Apply 2 Vulnerable.', fx: [{ op: 'damage', n: 4 }, { op: 'vuln', n: 2 }],
    up: { text: 'Deal 6 damage. Apply 3 Vulnerable.', fx: [{ op: 'damage', n: 6 }, { op: 'vuln', n: 3 }] } },

  // ---- common rewards ----
  gust: { name: 'Market Gust', type: 'attack', cost: 1, rarity: 'common', glyph: '🌬️', hue: '#2a9d8f', target: true,
    text: 'Deal 5 damage. Draw 1 card.', fx: [{ op: 'damage', n: 5 }, { op: 'draw', n: 1 }],
    up: { text: 'Deal 8 damage. Draw 1 card.', fx: [{ op: 'damage', n: 8 }, { op: 'draw', n: 1 }] } },
  steam: { name: 'Steam Veil', type: 'skill', cost: 1, rarity: 'common', glyph: '♨️', hue: '#457b9d',
    text: 'Gain 7 Block. Apply 1 Weak to ALL enemies.', fx: [{ op: 'block', n: 7 }, { op: 'weakAll', n: 1 }],
    up: { text: 'Gain 10 Block. Apply 1 Weak to ALL enemies.', fx: [{ op: 'block', n: 10 }, { op: 'weakAll', n: 1 }] } },
  emberToss: { name: 'Ember Toss', type: 'attack', cost: 1, rarity: 'common', glyph: '🔥', hue: '#f4841a', target: true,
    text: 'Deal 3 damage. Apply 3 Burn.', fx: [{ op: 'damage', n: 3 }, { op: 'burn', n: 3 }],
    up: { text: 'Deal 5 damage. Apply 4 Burn.', fx: [{ op: 'damage', n: 5 }, { op: 'burn', n: 4 }] } },
  doublePour: { name: 'Double Pour', type: 'attack', cost: 1, rarity: 'common', glyph: '🍵', hue: '#e4572e', target: true,
    text: 'Deal 4 damage twice.', fx: [{ op: 'damage', n: 4, hits: 2 }],
    up: { text: 'Deal 5 damage twice.', fx: [{ op: 'damage', n: 5, hits: 2 }] } },
  honey: { name: 'Honeyed Words', type: 'skill', cost: 0, rarity: 'common', glyph: '🍯', hue: '#e9a13b', target: true,
    text: 'Apply 2 Weak. Draw 1 card.', fx: [{ op: 'weak', n: 2 }, { op: 'draw', n: 1 }],
    up: { text: 'Apply 3 Weak. Draw 1 card.', fx: [{ op: 'weak', n: 3 }, { op: 'draw', n: 1 }] } },
  apron: { name: 'Padded Apron', type: 'skill', cost: 2, rarity: 'common', glyph: '🧥', hue: '#0e7c7b',
    text: 'Gain 12 Block.', fx: [{ op: 'block', n: 12 }],
    up: { text: 'Gain 16 Block.', fx: [{ op: 'block', n: 16 }] } },
  quickSip: { name: 'Quick Sip', type: 'skill', cost: 0, rarity: 'common', glyph: '🥤', hue: '#2a9d8f', exhaust: true,
    text: 'Gain 1 Energy. Exhaust.', fx: [{ op: 'energy', n: 1 }],
    up: { text: 'Gain 1 Energy. Draw 1 card. Exhaust.', fx: [{ op: 'energy', n: 1 }, { op: 'draw', n: 1 }] } },
  cartRam: { name: 'Cart Ram', type: 'attack', cost: 2, rarity: 'common', glyph: '🛒', hue: '#9c6644', target: true,
    text: 'Deal 13 damage.', fx: [{ op: 'damage', n: 13 }],
    up: { text: 'Deal 17 damage.', fx: [{ op: 'damage', n: 17 }] } },
  rainDance: { name: 'Rain Dance', type: 'attack', cost: 1, rarity: 'common', glyph: '🌧️', hue: '#4361ee',
    text: 'Deal 5 damage to ALL enemies.', fx: [{ op: 'damageAll', n: 5 }],
    up: { text: 'Deal 8 damage to ALL enemies.', fx: [{ op: 'damageAll', n: 8 }] } },
  ginger: { name: 'Ginger Kick', type: 'skill', cost: 1, rarity: 'common', glyph: '🫚', hue: '#bc6c25',
    text: 'Gain 2 Strength this fight.', fx: [{ op: 'strength', n: 2 }],
    up: { text: 'Gain 3 Strength this fight.', fx: [{ op: 'strength', n: 3 }] } },
  mend: { name: 'Mend the Stall', type: 'skill', cost: 1, rarity: 'common', glyph: '🩹', hue: '#588157', exhaust: true,
    text: 'Heal 6 HP. Exhaust.', fx: [{ op: 'heal', n: 6 }],
    up: { text: 'Heal 10 HP. Exhaust.', fx: [{ op: 'heal', n: 10 }] } },
  kettleSong: { name: 'Kettle Song', type: 'skill', cost: 1, rarity: 'common', glyph: '🎶', hue: '#7b2cbf',
    text: 'Draw 2 cards.', fx: [{ op: 'draw', n: 2 }],
    up: { cost: 0, text: 'Draw 2 cards.', fx: [{ op: 'draw', n: 2 }] } },

  // ---- uncommon rewards ----
  boilOver: { name: 'Boil Over', type: 'attack', cost: 2, rarity: 'uncommon', glyph: '🌋', hue: '#d00000',
    text: 'Deal 9 damage to ALL. Apply 2 Burn to ALL.', fx: [{ op: 'damageAll', n: 9 }, { op: 'burnAll', n: 2 }],
    up: { text: 'Deal 12 damage to ALL. Apply 3 Burn to ALL.', fx: [{ op: 'damageAll', n: 12 }, { op: 'burnAll', n: 3 }] } },
  lightning: { name: 'Bottled Lightning', type: 'attack', cost: 2, rarity: 'uncommon', glyph: '⚡', hue: '#f2c14e', target: true,
    text: 'Deal 16 damage. Apply 2 Vulnerable.', fx: [{ op: 'damage', n: 16 }, { op: 'vuln', n: 2 }],
    up: { text: 'Deal 21 damage. Apply 2 Vulnerable.', fx: [{ op: 'damage', n: 21 }, { op: 'vuln', n: 2 }] } },
  tripleShot: { name: 'Triple Shot', type: 'attack', cost: 2, rarity: 'uncommon', glyph: '☕', hue: '#6f4e37', target: true,
    text: 'Deal 5 damage 3 times.', fx: [{ op: 'damage', n: 5, hits: 3 }],
    up: { text: 'Deal 6 damage 3 times.', fx: [{ op: 'damage', n: 6, hits: 3 }] } },
  ironApron: { name: 'Iron Apron', type: 'power', cost: 1, rarity: 'uncommon', glyph: '🛡️', hue: '#0e7c7b',
    text: 'Power: gain 4 Block at the start of each turn.', fx: [{ op: 'power', id: 'ironApron', n: 4 }],
    up: { text: 'Power: gain 6 Block at the start of each turn.', fx: [{ op: 'power', id: 'ironApron', n: 6 }] } },
  emberHeart: { name: 'Ember Heart', type: 'power', cost: 1, rarity: 'uncommon', glyph: '❤️‍🔥', hue: '#e4572e',
    text: 'Power: at turn start, apply 2 Burn to ALL enemies.', fx: [{ op: 'power', id: 'emberHeart', n: 2 }],
    up: { text: 'Power: at turn start, apply 3 Burn to ALL enemies.', fx: [{ op: 'power', id: 'emberHeart', n: 3 }] } },
  stormCharm: { name: 'Storm Charm', type: 'power', cost: 1, rarity: 'uncommon', glyph: '🌀', hue: '#4361ee',
    text: 'Power: your Attacks apply 1 Burn to their target.', fx: [{ op: 'power', id: 'stormCharm', n: 1 }],
    up: { cost: 0, text: 'Power: your Attacks apply 1 Burn to their target.', fx: [{ op: 'power', id: 'stormCharm', n: 1 }] } },
  secondSteep: { name: 'Second Steep', type: 'power', cost: 1, rarity: 'uncommon', glyph: '🍃', hue: '#588157',
    text: 'Power: heal 2 HP at the end of each turn.', fx: [{ op: 'power', id: 'secondSteep', n: 2 }],
    up: { text: 'Power: heal 3 HP at the end of each turn.', fx: [{ op: 'power', id: 'secondSteep', n: 3 }] } },
  nimble: { name: 'Nimble Footwork', type: 'skill', cost: 1, rarity: 'uncommon', glyph: '👣', hue: '#2a9d8f',
    text: 'Gain 2 Dexterity: your Block cards give more.', fx: [{ op: 'dexterity', n: 2 }],
    up: { text: 'Gain 3 Dexterity: your Block cards give more.', fx: [{ op: 'dexterity', n: 3 }] } },
  spiceBomb: { name: 'Spice Bomb', type: 'attack', cost: 1, rarity: 'uncommon', glyph: '💣', hue: '#c9184a', target: true, exhaust: true,
    text: 'Deal 10 damage. Apply 3 Vulnerable and 3 Weak. Exhaust.',
    fx: [{ op: 'damage', n: 10 }, { op: 'vuln', n: 3 }, { op: 'weak', n: 3 }],
    up: { text: 'Deal 14 damage. Apply 3 Vulnerable and 3 Weak. Exhaust.',
      fx: [{ op: 'damage', n: 14 }, { op: 'vuln', n: 3 }, { op: 'weak', n: 3 }] } },
  haggle: { name: 'Shameless Haggle', type: 'skill', cost: 1, rarity: 'uncommon', glyph: '🪙', hue: '#e9a13b', target: true,
    text: 'Deal 6 damage. Gain 12 gold.', fx: [{ op: 'damage', n: 6 }, { op: 'gainGold', n: 12 }],
    up: { text: 'Deal 9 damage. Gain 18 gold.', fx: [{ op: 'damage', n: 9 }, { op: 'gainGold', n: 18 }] } },
  bloodTea: { name: 'Bitter Brew', type: 'skill', cost: 0, rarity: 'uncommon', glyph: '🧪', hue: '#7b2cbf',
    text: 'Lose 3 HP. Gain 2 Energy. Draw 2 cards.', fx: [{ op: 'loseHp', n: 3 }, { op: 'energy', n: 2 }, { op: 'draw', n: 2 }],
    up: { text: 'Lose 3 HP. Gain 2 Energy. Draw 3 cards.', fx: [{ op: 'loseHp', n: 3 }, { op: 'energy', n: 2 }, { op: 'draw', n: 3 }] } },
  whirlwind: { name: 'Awning Whirlwind', type: 'attack', cost: 3, rarity: 'uncommon', glyph: '🌪️', hue: '#457b9d',
    text: 'Deal 14 damage to ALL enemies.', fx: [{ op: 'damageAll', n: 14 }],
    up: { text: 'Deal 18 damage to ALL enemies.', fx: [{ op: 'damageAll', n: 18 }] } },

  // ---- rare rewards ----
  grandKettle: { name: 'The Grand Kettle', type: 'attack', cost: 3, rarity: 'rare', glyph: '👑', hue: '#d00000', target: true,
    text: 'Deal 28 damage. Apply 4 Burn.', fx: [{ op: 'damage', n: 28 }, { op: 'burn', n: 4 }],
    up: { text: 'Deal 36 damage. Apply 5 Burn.', fx: [{ op: 'damage', n: 36 }, { op: 'burn', n: 5 }] } },
  endlessPot: { name: 'Endless Pot', type: 'power', cost: 3, rarity: 'rare', glyph: '♾️', hue: '#f2c14e',
    text: 'Power: gain 1 extra Energy every turn.', fx: [{ op: 'power', id: 'endlessPot', n: 1 }],
    up: { cost: 2, text: 'Power: gain 1 extra Energy every turn.', fx: [{ op: 'power', id: 'endlessPot', n: 1 }] } },
  pepperMill: { name: 'Pepper Mill', type: 'power', cost: 2, rarity: 'rare', glyph: '⚙️', hue: '#bc6c25',
    text: 'Power: gain 1 Strength at the start of each turn.', fx: [{ op: 'power', id: 'pepperMill', n: 1 }],
    up: { cost: 1, text: 'Power: gain 1 Strength at the start of each turn.', fx: [{ op: 'power', id: 'pepperMill', n: 1 }] } },
  feast: { name: 'Market Feast', type: 'skill', cost: 2, rarity: 'rare', glyph: '🍰', hue: '#e9a13b', exhaust: true,
    text: 'Heal 14 HP. Draw 2 cards. Exhaust.', fx: [{ op: 'heal', n: 14 }, { op: 'draw', n: 2 }],
    up: { text: 'Heal 20 HP. Draw 2 cards. Exhaust.', fx: [{ op: 'heal', n: 20 }, { op: 'draw', n: 2 }] } },
  meteor: { name: 'Comet Sugar', type: 'attack', cost: 2, rarity: 'rare', glyph: '☄️', hue: '#7b2cbf', target: true,
    text: 'Deal 11 damage twice. Draw 1 card.', fx: [{ op: 'damage', n: 11, hits: 2 }, { op: 'draw', n: 1 }],
    up: { text: 'Deal 14 damage twice. Draw 1 card.', fx: [{ op: 'damage', n: 14, hits: 2 }, { op: 'draw', n: 1 }] } },
  fortress: { name: 'Stall Fortress', type: 'skill', cost: 2, rarity: 'rare', glyph: '🏰', hue: '#0e7c7b',
    text: 'Gain 18 Block. Gain 1 Dexterity.', fx: [{ op: 'block', n: 18 }, { op: 'dexterity', n: 1 }],
    up: { text: 'Gain 24 Block. Gain 1 Dexterity.', fx: [{ op: 'block', n: 24 }, { op: 'dexterity', n: 1 }] } },

  // ---- status cards shuffled in by grumpy spirits ----
  soggy: { name: 'Soggy Leaf', type: 'status', cost: null, rarity: 'status', glyph: '🍂', hue: '#8a817c',
    text: 'Unplayable. Sits in your hand, dripping.', fx: [],
    up: { text: 'Unplayable. Sits in your hand, dripping.', fx: [] } },
};

export const STARTER_DECK = ['splash', 'splash', 'splash', 'splash', 'splash', 'lid', 'lid', 'lid', 'lid', 'pepper'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => ['common', 'uncommon', 'rare'].includes(CARDS[id].rarity));
export const RARITY_WEIGHT = { common: 62, uncommon: 30, rare: 8 };
export const SHOP_PRICE = { common: 45, uncommon: 75, rare: 140 };

export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return { ...base, id: inst.id, up: false };
  const up = base.up || {};
  return { ...base, ...up, id: inst.id, up: true, name: base.name + '+' };
}
export function makeCard(id, up = false) {
  return { id, up: !!up, uid: 0 };
}

// ---- weather spirits ----
// moves: {kind:'attack', n, hits} | {kind:'defend', n} | {kind:'buff', str}
// | {kind:'debuff', weak/frail/vuln} | {kind:'summon', id} | {kind:'soggy', n}
// | {kind:'heal', n}. pattern = weighted choice, no same move 3x in a row.
export const ENEMIES = {
  drizzle: { name: 'Drizzle Imp', hp: [24, 30], glyph: '🌦️', body: '#7fc8bc', belly: '#e8f6f3', mood: 'grumpy',
    moves: [{ kind: 'attack', n: 6, w: 3 }, { kind: 'attack', n: 4, hits: 2, w: 2 }, { kind: 'defend', n: 6, w: 1 }] },
  gustling: { name: 'Gustling', hp: [20, 26], glyph: '💨', body: '#a8dadc', belly: '#f1faee', mood: 'sly',
    moves: [{ kind: 'attack', n: 7, w: 3 }, { kind: 'debuff', weak: 1, w: 2 }, { kind: 'attack', n: 5, hits: 2, w: 1 }] },
  hail: { name: 'Hail Bully', hp: [34, 42], glyph: '🧊', body: '#90e0ef', belly: '#ffffff', mood: 'angry',
    moves: [{ kind: 'attack', n: 9, w: 3 }, { kind: 'defend', n: 10, w: 2 }, { kind: 'buff', str: 2, w: 1 }] },
  fog: { name: 'Fog Auntie', hp: [28, 36], glyph: '🌫️', body: '#cdb4db', belly: '#f8edeb', mood: 'sleepy',
    moves: [{ kind: 'debuff', frail: 2, w: 2 }, { kind: 'attack', n: 8, w: 3 }, { kind: 'soggy', n: 1, w: 1 }] },
  thunder: { name: 'Thunder Drummer', hp: [38, 46], glyph: '🥁', body: '#f2c14e', belly: '#fff3d6', mood: 'angry',
    moves: [{ kind: 'attack', n: 6, hits: 2, w: 3 }, { kind: 'buff', str: 2, w: 1 }, { kind: 'attack', n: 12, w: 2 }] },
  sleet: { name: 'Sleet Twins', hp: [22, 27], glyph: '❄️', body: '#bde0fe', belly: '#ffffff', mood: 'sly',
    moves: [{ kind: 'attack', n: 5, hits: 2, w: 3 }, { kind: 'defend', n: 7, w: 2 }] },
  monsoon: { name: 'Monsoon Herald', hp: [52, 62], glyph: '☔', body: '#4361ee', belly: '#dbe4ff', mood: 'angry', elite: true,
    moves: [{ kind: 'attack', n: 13, w: 3 }, { kind: 'summon', id: 'drizzle', w: 1 }, { kind: 'defend', n: 14, w: 2 }, { kind: 'buff', str: 2, w: 1 }] },
  cyclone: { name: 'Cyclone Dancer', hp: [58, 68], glyph: '🌀', body: '#2a9d8f', belly: '#e0f5f1', mood: 'sly', elite: true,
    moves: [{ kind: 'attack', n: 5, hits: 3, w: 3 }, { kind: 'debuff', weak: 2, w: 2 }, { kind: 'attack', n: 16, w: 2 }] },
  boss: { name: 'BARON VON DOWNPOUR', hp: [138, 138], glyph: '⛈️', body: '#5a189a', belly: '#e0aaff', mood: 'boss', boss: true,
    moves: [{ kind: 'attack', n: 13, w: 3 }, { kind: 'attack', n: 7, hits: 3, w: 2 }, { kind: 'soggy', n: 2, w: 1 },
      { kind: 'defend', n: 18, w: 2 }, { kind: 'buff', str: 2, w: 1 }, { kind: 'summon', id: 'gustling', w: 1 }] },
};

export const ENCOUNTERS = {
  early: [['drizzle'], ['gustling'], ['drizzle', 'gustling'], ['sleet', 'sleet'], ['fog']],
  mid: [['hail'], ['thunder'], ['fog', 'gustling'], ['hail', 'drizzle'], ['sleet', 'sleet', 'gustling'], ['thunder', 'drizzle']],
  late: [['thunder', 'hail'], ['fog', 'hail'], ['sleet', 'thunder', 'gustling'], ['hail', 'hail'], ['thunder', 'fog']],
  elite: [['monsoon'], ['cyclone']],
  boss: [['boss']],
};

export const RELICS = {
  copperKettle: { name: 'Copper Kettle', glyph: '🫖', text: 'Start each fight with 8 Block.' },
  luckySpoon: { name: 'Lucky Spoon', glyph: '🥄', text: 'Draw 1 extra card on turn 1 of each fight.' },
  emberCharm: { name: 'Ember Charm', glyph: '🧿', text: 'Enemies start each fight with 2 Burn.' },
  thickCoat: { name: 'Thick Coat', glyph: '🧥', text: '+12 Max HP. Heal 12 now.' },
  coinPurse: { name: 'Bottomless Purse', glyph: '👛', text: 'Gain 25% more gold from battles.' },
  sugarCubes: { name: 'Sugar Cubes', glyph: '🍬', text: 'Heal 4 HP after every battle.' },
  stormBoots: { name: 'Storm Boots', glyph: '🥾', text: 'Start each fight with 1 Strength.' },
  teaLeaves: { name: 'Golden Tea Leaves', glyph: '🌿', text: 'Card rewards offer 4 choices instead of 3.' },
};

export const POTIONS = {
  tonic: { name: 'Restorative Tonic', glyph: '🧴', text: 'Heal 16 HP.', price: 40 },
  fizz: { name: 'Fizz Pop', glyph: '🫧', text: 'Gain 2 Energy and draw 2 cards (combat).', price: 45 },
  pepperFlask: { name: 'Pepper Flask', glyph: '🌶️', text: 'Deal 12 damage to ALL enemies (combat).', price: 45 },
};

export const EVENTS = [
  { id: 'fountain', title: 'The Singing Fountain', glyph: '⛲',
    body: 'A fountain hums a market tune. Its water smells of mint and old coins. A sign reads: "Sip for luck. Toss a coin for more."',
    choices: [
      { label: 'Sip deeply — heal 14 HP', fx: { heal: 14 } },
      { label: 'Toss 30 gold — gain a random relic', fx: { gold: -30, relic: true }, needGold: 30 },
      { label: 'Fill your kettle — gain a Fizz Pop potion', fx: { potion: 'fizz' } },
    ] },
  { id: 'cat', title: 'The Toll Cat', glyph: '🐈',
    body: 'A very round cat sits on the only dry plank across a puddle the size of a pond. It accepts snacks, gold, or compliments. Compliments are free but risky.',
    choices: [
      { label: 'Pay the toll — lose 25 gold, gain a card', fx: { gold: -25, card: true }, needGold: 25 },
      { label: 'Compliment the cat — 50%: gain 60 gold, else lose 6 HP', fx: { gamble: true } },
      { label: 'Wade through — lose 8 HP, upgrade a random card', fx: { hp: -8, upgrade: true } },
    ] },
  { id: 'shrine', title: 'Shrine of the First Brew', glyph: '🕯️',
    body: 'Candles shaped like teapots flicker around a steaming cup that never empties. The steam curls into the shape of an arrow pointing at your deck.',
    choices: [
      { label: 'Offer a card — remove a random card, heal 10', fx: { remove: true, heal: 10 } },
      { label: 'Drink the steam — upgrade a random card', fx: { upgrade: true } },
      { label: 'Pray for strength — +6 Max HP', fx: { maxHp: 6 } },
    ] },
  { id: 'cart', title: 'Abandoned Spice Cart', glyph: '🛒',
    body: 'Someone left a spice cart in the rain. Jars of pepper, ginger and something that glows faintly are still dry under the awning.',
    choices: [
      { label: 'Take the spices — gain 2 random cards', fx: { card: true, card2: true } },
      { label: 'Take the till — gain 70 gold', fx: { gold: 70 } },
      { label: 'Taste the glowing jar — lose 5 HP, gain a relic', fx: { hp: -5, relic: true } },
    ] },
  { id: 'poet', title: 'The Umbrella Poet', glyph: '☂️',
    body: 'A poet under a huge umbrella offers to write your battle cry. "It rhymes," she promises. "Mostly."',
    choices: [
      { label: 'Buy the poem — 40 gold, gain a rare card', fx: { gold: -40, rareCard: true }, needGold: 40 },
      { label: 'Listen for free — heal 8 HP', fx: { heal: 8 } },
      { label: 'Challenge her to a rhyme duel — gain 45 gold, lose 4 HP', fx: { gold: 45, hp: -4 } },
    ] },
];

export const STATUS_INFO = {
  block: { glyph: '🛡️', label: 'Block', text: 'Absorbs damage. Fades at turn start.' },
  strength: { glyph: '💪', label: 'Strength', text: 'Attacks deal +N damage.' },
  dexterity: { glyph: '🪶', label: 'Dexterity', text: 'Block cards give +N Block.' },
  vulnerable: { glyph: '🎯', label: 'Vulnerable', text: 'Takes 50% more attack damage.' },
  weak: { glyph: '🥀', label: 'Weak', text: 'Deals 25% less attack damage.' },
  burn: { glyph: '🔥', label: 'Burn', text: 'Takes N damage at turn start, then Burn drops by 1.' },
  frail: { glyph: '🍃', label: 'Frail', text: 'Gains 25% less Block from cards.' },
};
