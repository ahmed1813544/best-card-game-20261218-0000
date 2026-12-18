// Ember Sigils — the cards: four suits, each with its own colour, shape and job.
// A card's power is its value; its ember cost is roughly half its value, rounded up,
// so big cards are strong but slow and small cards are cheap combo fuel.

export const SUITS = {
  flame: {
    key: 'flame',
    name: 'Flame',
    glyph: '\u25B2',
    colour: '#e23b2e',
    verb: 'Burn',
    effectText: (v) => `Deal ${v} damage to the Warden.`,
    flavour: 'A spark that bites.',
  },
  tide: {
    key: 'tide',
    name: 'Tide',
    glyph: '\u25CF',
    colour: '#2b7de9',
    verb: 'Mend',
    effectText: (v) => `Restore ${v} of your life.`,
    flavour: 'Cool water, steady hands.',
  },
  thorn: {
    key: 'thorn',
    name: 'Thorn',
    glyph: '\u25C6',
    colour: '#2fae4e',
    verb: 'Sting',
    effectText: (v) => `${v} damage now, ${v} again next turn.`,
    flavour: 'It keeps working after it lands.',
  },
  stone: {
    key: 'stone',
    name: 'Stone',
    glyph: '\u25A0',
    colour: '#d98e1f',
    verb: 'Guard',
    effectText: (v) => `Gain ${v} shield. Blocks damage.`,
    flavour: 'Stand behind something solid.',
  },
};

export const SUIT_KEYS = Object.keys(SUITS);

// Cost table by value: cheap cards fuel combos, big cards end arguments.
export function costForValue(value) {
  if (value <= 2) return 1;
  if (value <= 4) return 2;
  return 3;
}

let nextCardId = 1;

// Build one card object. `id` is unique so the UI can track a card across turns.
export function makeCard(suitKey, value) {
  const suit = SUITS[suitKey];
  return {
    id: nextCardId++,
    suit: suitKey,
    value,
    cost: costForValue(value),
    name: `${suit.verb} ${value}`,
    effect: suit.effectText(value),
    flavour: suit.flavour,
  };
}

// A 24-card deck: six cards of each suit, values 1..6.
export function buildDeck() {
  const deck = [];
  for (const suitKey of SUIT_KEYS) {
    for (let value = 1; value <= 6; value++) {
      deck.push(makeCard(suitKey, value));
    }
  }
  return deck;
}

// Fisher-Yates shuffle driven by a supplied random function, so screenshot
// presets can use a fixed seed and real games can use Math.random.
export function shuffle(deck, rand) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Small seeded generator (mulberry32) for deterministic screenshot setups.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
