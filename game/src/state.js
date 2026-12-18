// Ember Sigils — the duel's state: life, shield, poison, ember, hands and turns.
// One function per rule so the table, the AI and the screenshot presets all read
// the same game. No DOM here; render.js draws whatever this module returns.

import { buildDeck, shuffle, seededRandom } from './cards.js';

export const MAX_LIFE = 30;
export const MAX_HAND = 7;
export const MAX_EMBER = 10;
export const START_HAND = 4;

// A fresh duel. `rand` defaults to Math.random; pass a seeded one for fixed setups.
export function newDuel(rand = Math.random) {
  const state = {
    rand,
    turn: 1,
    phase: 'title', // title | player | foe | won | lost
    player: freshDuelist('You', buildDeck(), rand),
    foe: freshDuelist('The Warden', buildDeck(), rand),
    ember: 1,
    emberMax: 1,
    playedThisTurn: [], // cards the player laid down this turn, for combos
    suitsThisTurn: new Set(),
    surgeArmed: false, // true while the last played card can double the next same-suit card
    log: [],
    stats: { cardsPlayed: 0, surges: 0, triads: 0, damageDealt: 0, healed: 0 },
    winner: null,
  };
  drawCards(state.player, START_HAND);
  drawCards(state.foe, START_HAND);
  return state;
}

function freshDuelist(name, deck, rand) {
  return {
    name,
    life: MAX_LIFE,
    shield: 0,
    poison: 0,
    deck: shuffle(deck, rand),
    hand: [],
    discard: [],
  };
}

export function drawCards(duelist, count) {
  for (let i = 0; i < count; i++) {
    if (duelist.hand.length >= MAX_HAND) return;
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) return;
      duelist.deck = shuffle(duelist.discard, Math.random);
      duelist.discard = [];
    }
    duelist.hand.push(duelist.deck.pop());
  }
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 6) state.log.length = 6;
}

// Damage first eats shield, then life. Returns the life actually lost.
export function dealDamage(target, amount) {
  let remaining = amount;
  if (target.shield > 0) {
    const blocked = Math.min(target.shield, remaining);
    target.shield -= blocked;
    remaining -= blocked;
  }
  const lost = Math.min(target.life, remaining);
  target.life -= lost;
  return { blocked: amount - remaining, lost };
}

// One card's effect, before any combo doubling. `amount` may already be doubled.
export function applyCardEffect(state, actor, target, card, amount) {
  const foeOf = actor === state.player ? state.foe : state.player;
  if (card.suit === 'flame') {
    const r = dealDamage(target, amount);
    state.stats.damageDealt += r.lost;
    addLog(state, `${actor.name} burns ${target.name} for ${amount} (${r.blocked} blocked).`);
    return { kind: 'damage', amount: r.lost, blocked: r.blocked };
  }
  if (card.suit === 'tide') {
    const healed = Math.min(MAX_LIFE - actor.life, amount);
    actor.life += healed;
    state.stats.healed += healed;
    addLog(state, `${actor.name} mends ${healed} life.`);
    return { kind: 'heal', amount: healed };
  }
  if (card.suit === 'thorn') {
    const r = dealDamage(target, amount);
    target.poison += amount;
    state.stats.damageDealt += r.lost;
    addLog(state, `${actor.name} stings ${target.name} for ${amount} and poisons ${amount}.`);
    return { kind: 'damage', amount: r.lost, blocked: r.blocked, poison: amount };
  }
  // stone
  actor.shield += amount;
  addLog(state, `${actor.name} raises ${amount} shield.`);
  return { kind: 'shield', amount };
}

// The Sigil Surge: a second card of the same suit in one turn hits twice as hard.
// The Triad: three different suits in one turn refunds 1 ember at once.
export function comboMultiplier(state, card) {
  const sameSuitPlayed = state.playedThisTurn.some((c) => c.suit === card.suit);
  return sameSuitPlayed ? 2 : 1;
}

export function checkTriad(state) {
  if (state.suitsThisTurn.size === 3 && !state.triadsDoneThisTurn) {
    state.triadsDoneThisTurn = true;
    state.stats.triads += 1;
    state.ember = Math.min(state.emberMax, state.ember + 1);
    addLog(state, 'Triad! Three suits in one turn — +1 ember.');
    return true;
  }
  return false;
}

// Play a card from a duelist's hand. Returns the result or null when illegal.
export function playCard(state, actor, cardId) {
  const handIndex = actor.hand.findIndex((c) => c.id === cardId);
  if (handIndex < 0) return null;
  const card = actor.hand[handIndex];
  if (actor === state.player && card.cost > state.ember) return null;
  if (actor === state.foe && card.cost > state.foeEmber) return null;

  const multiplier = actor === state.player ? comboMultiplier(state, card) : 1;
  const amount = card.value * multiplier;
  const target = actor === state.player ? state.foe : state.player;

  actor.hand.splice(handIndex, 1);
  actor.discard.push(card);
  if (actor === state.player) {
    state.ember -= card.cost;
    state.playedThisTurn.push(card);
    state.suitsThisTurn.add(card.suit);
    state.stats.cardsPlayed += 1;
    if (multiplier === 2) {
      state.stats.surges += 1;
      addLog(state, `Sigil Surge! ${card.name} strikes double.`);
    }
    checkTriad(state);
  } else {
    state.foeEmber -= card.cost;
  }

  const result = applyCardEffect(state, actor, target, card, amount);
  result.card = card;
  result.multiplier = multiplier;
  checkEnd(state);
  return result;
}

// Start the player's turn: fresh ember, a draw, poison ticks, combos reset.
export function startPlayerTurn(state) {
  state.phase = 'player';
  state.turn += 0; // turn counter rises on the foe's pass, not here
  state.emberMax = Math.min(MAX_EMBER, state.emberMax + 1);
  state.ember = state.emberMax;
  state.playedThisTurn = [];
  state.suitsThisTurn = new Set();
  state.triadsDoneThisTurn = false;
  tickPoison(state, state.player);
  drawCards(state.player, 2);
  addLog(state, `Turn ${state.turn} — your move. ${state.emberMax} ember.`);
  checkEnd(state);
}

// Poison bites at the start of its owner's turn, then fades by one.
export function tickPoison(state, duelist) {
  if (duelist.poison > 0) {
    const bite = Math.min(duelist.poison, duelist.life);
    duelist.life -= bite;
    addLog(state, `Poison bites ${duelist.name} for ${bite}.`);
    duelist.poison = Math.max(0, duelist.poison - 1);
  }
}

// Hand the turn to the Warden; the AI acts, then the turn counter rises.
export function startFoeTurn(state) {
  state.phase = 'foe';
  state.foeEmberMax = Math.min(MAX_EMBER, (state.foeEmberMax ?? 1) + 1);
  state.foeEmber = state.foeEmberMax;
  tickPoison(state, state.foe);
  drawCards(state.foe, 2);
  addLog(state, `The Warden gathers ${state.foeEmberMax} ember.`);
  checkEnd(state);
}

export function endFoeTurn(state) {
  state.turn += 1;
  startPlayerTurn(state);
}

export function checkEnd(state) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (state.foe.life <= 0) {
    state.phase = 'won';
    state.winner = 'player';
    addLog(state, 'The Warden falls. Victory is yours!');
  } else if (state.player.life <= 0) {
    state.phase = 'lost';
    state.winner = 'foe';
    addLog(state, 'Your sigils fade. The Warden prevails.');
  }
}

// A fixed mid-game setup for screenshots: same cards, same life, every run.
export function presetTableState() {
  const state = newDuel(seededRandom(7));
  state.phase = 'player';
  state.turn = 5;
  state.emberMax = 6;
  state.ember = 3; // Burn 1 (1) + Guard 4 (2) already spent this turn
  state.player.life = 24;
  state.player.shield = 3;
  state.foe.life = 18;
  state.foe.poison = 2;
  state.foeEmberMax = 5;
  state.foeEmber = 5;
  // Lay two cards on the table as if just played, and take them out of the hand.
  const flame = state.player.hand.find((c) => c.suit === 'flame') ?? state.player.hand[0];
  const stone = state.player.hand.find((c) => c.suit === 'stone') ?? state.player.hand[1];
  state.playedThisTurn = [flame, stone].filter(Boolean);
  for (const card of state.playedThisTurn) {
    const i = state.player.hand.indexOf(card);
    if (i >= 0) state.player.hand.splice(i, 1);
    state.player.discard.push(card);
  }
  // A fuller hand reads better on the table: draw three more.
  drawCards(state.player, 3);
  state.log = [
    'You guard with 3 shield.',
    'The Warden burns you for 4 (3 blocked).',
    'You burn the Warden for 1.',
    'Turn 5 — your move. 6 ember.',
  ];
  return state;
}

export function presetEndState(won) {
  const state = newDuel(seededRandom(11));
  state.phase = won ? 'won' : 'lost';
  state.winner = won ? 'player' : 'foe';
  state.turn = 8;
  state.stats = { cardsPlayed: 19, surges: 4, triads: 2, damageDealt: 34, healed: 9 };
  if (won) {
    state.foe.life = 0;
    state.player.life = 12;
    state.player.shield = 2;
  } else {
    state.player.life = 0;
    state.foe.life = 9;
  }
  return state;
}
