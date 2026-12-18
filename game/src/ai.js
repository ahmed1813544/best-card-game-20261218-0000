// Ember Sigils — the Warden's brain. It reads the table and picks cards the way a
// player would, and it telegraphs its favour: the suit it leans on this turn is shown
// on the table before it acts, so the player can answer it (shield against Flame,
// heal against Thorn) instead of guessing.

import { SUITS } from './cards.js';

// Score one card in the current position. Higher is better for the Warden.
export function scoreCard(state, card) {
  const foe = state.foe;
  const player = state.player;
  const lethal = card.suit === 'flame' && card.value >= player.life - player.shield;
  if (lethal) return 100 + card.value;

  if (card.suit === 'flame') {
    // Damage is worth more the closer the player is to falling.
    return 20 + card.value * 2 + (player.life <= 10 ? 8 : 0);
  }
  if (card.suit === 'thorn') {
    // Poison shines when the player has little shield and the game will last.
    return 16 + card.value * 2 + (player.shield === 0 ? 5 : 0);
  }
  if (card.suit === 'stone') {
    // Shield matters most when the Warden is hurt or the player is loaded.
    const hurt = foe.life <= 12 ? 10 : 0;
    const threatened = player.hand.some((c) => c.suit === 'flame' && c.value >= 4) ? 6 : 0;
    return 10 + card.value + hurt + threatened;
  }
  // tide: heal only when hurt; a full-life Warden would rather hit.
  if (foe.life >= 26) return 2;
  return 12 + card.value * 2 + (foe.life <= 10 ? 10 : 0);
}

// The suit the Warden leans on this turn, from its best affordable card.
// Shown on the table as its intent before it plays anything.
export function readIntent(state) {
  const affordable = state.foe.hand.filter((c) => c.cost <= state.foeEmber);
  if (affordable.length === 0) return null;
  let best = affordable[0];
  for (const card of affordable) {
    if (scoreCard(state, card) > scoreCard(state, best)) best = card;
  }
  return best.suit;
}

export function intentLine(state) {
  const suitKey = readIntent(state);
  if (!suitKey) return 'The Warden holds its cards close — nothing it can afford.';
  const suit = SUITS[suitKey];
  const hint =
    suitKey === 'flame'
      ? 'Brace for damage — raise Stone or end it fast.'
      : suitKey === 'thorn'
        ? 'Poison is coming — Tide can mend what it leaves.'
        : suitKey === 'stone'
          ? 'It is walling up — save your big Flame for later.'
          : 'It means to mend — press the attack while it heals.';
  return `Warden's focus: ${suit.name} ${suit.glyph} — ${hint}`;
}

// One AI step: play its single best affordable card, or null when it passes.
export function foePlayOne(state) {
  const affordable = state.foe.hand.filter((c) => c.cost <= state.foeEmber);
  if (affordable.length === 0) return null;
  let best = affordable[0];
  for (const card of affordable) {
    if (scoreCard(state, card) > scoreCard(state, best)) best = card;
  }
  return best;
}
