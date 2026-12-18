// Ember Sigils — drawing the duel: title, table, hands, played cards and end
// screens, all as DOM. Cards slide, lift on hover and snap into the played row;
// damage and healing float up from the duelist they hit.

import { SUITS } from './cards.js';

const $ = (id) => document.getElementById(id);

// One card element. `opts.played` renders the smaller table version; `opts.key`
// stamps the keyboard shortcut on the player's hand.
export function cardElement(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = `card suit-${card.suit}${opts.played ? ' played' : ''}`;
  el.dataset.cardId = String(card.id);
  el.innerHTML =
    `<span class="cost">${card.cost}</span>` +
    `<span class="suit-glyph" style="color:${suit.colour}">${suit.glyph}</span>` +
    `<span class="value" style="color:${suit.colour}">${card.value}</span>` +
    `<span class="card-name">${card.name}</span>` +
    `<span class="effect">${card.effect}</span>` +
    (opts.key ? `<span class="key-hint">[${opts.key}]</span>` : '');
  return el;
}

function cardBackElement() {
  const el = document.createElement('div');
  el.className = 'card-back';
  el.textContent = '\u2726';
  return el;
}

// Draw the whole table from state. Called after every action; cheap enough to
// rebuild the hands each time, which keeps the DOM honest about the state.
export function renderTable(state, ui) {
  const player = state.player;
  const foe = state.foe;

  $('foe-life').innerHTML = `<span class="heart">\u2764</span> ${foe.life} / 30`;
  $('player-life').innerHTML = `<span class="heart">\u2764</span> ${player.life} / 30`;
  $('foe-shield').textContent = `\u25A0 ${foe.shield}`;
  $('player-shield').textContent = `\u25A0 ${player.shield}`;
  $('foe-shield').classList.toggle('hidden', foe.shield <= 0);
  $('player-shield').classList.toggle('hidden', player.shield <= 0);
  $('foe-poison').textContent = `\u2620 ${foe.poison}`;
  $('player-poison').textContent = `\u2620 ${player.poison}`;
  $('foe-poison').classList.toggle('hidden', foe.poison <= 0);
  $('player-poison').classList.toggle('hidden', player.poison <= 0);

  // The Warden's hand stays face-down; only its size is honest.
  const foeHand = $('foe-hand');
  foeHand.innerHTML = '';
  foe.hand.forEach(() => foeHand.appendChild(cardBackElement()));
  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = `${foe.hand.length} card${foe.hand.length === 1 ? '' : 's'}`;
  foeHand.appendChild(count);

  // Cards played this turn, face-up in the middle of the table.
  const playedRow = $('played-row');
  playedRow.innerHTML = '';
  if (state.playedThisTurn.length === 0) {
    const label = document.createElement('span');
    label.className = 'slot-label';
    label.textContent = 'Your played cards appear here.';
    playedRow.appendChild(label);
  } else {
    for (const card of state.playedThisTurn) {
      playedRow.appendChild(cardElement(card, { played: true }));
    }
  }

  // The player's hand, clickable while it is their turn.
  const hand = $('player-hand');
  hand.innerHTML = '';
  player.hand.forEach((card, index) => {
    const el = cardElement(card, { key: index + 1 });
    const affordable = card.cost <= state.ember && state.phase === 'player';
    el.classList.toggle('unaffordable', !affordable);
    el.addEventListener('click', () => ui.onPlayCard(card.id));
    hand.appendChild(el);
  });

  renderEmber(state);
  renderLog(state);
  $('turn-label').textContent = `Turn ${state.turn}`;
  $('score-label').textContent = `Duels won ${ui.duelsWon} · lost ${ui.duelsLost}`;
  $('end-turn').disabled = state.phase !== 'player';
  $('turn-banner').textContent =
    state.phase === 'player'
      ? 'Your turn — play cards, then end your turn.'
      : state.phase === 'foe'
        ? 'The Warden is thinking…'
        : '';
}

function renderEmber(state) {
  const pips = $('ember-pips');
  let html = '';
  for (let i = 0; i < state.emberMax; i++) {
    html += i < state.ember
      ? '<span>\u25CF</span>'
      : '<span class="spent">\u25CB</span>';
  }
  pips.innerHTML = html;
  $('ember-count').textContent = `${state.ember} / ${state.emberMax} ember`;
}

function renderLog(state) {
  const log = $('log');
  log.innerHTML = '';
  for (const line of state.log) {
    const div = document.createElement('div');
    div.textContent = line;
    log.appendChild(div);
  }
}

// A floating number over a duelist's life box: red for damage, green for healing.
export function floatNumber(target, text, colour) {
  const box = target === 'player' ? $('player-life-box') : $('foe-life-box');
  const rect = box.getBoundingClientRect();
  const app = $('app').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = colour;
  el.style.left = `${rect.left - app.left + rect.width / 2 - 20}px`;
  el.style.top = `${rect.top - app.top}px`;
  $('app').appendChild(el);
  window.setTimeout(() => el.remove(), 1200);
}

export function showSurge(state) {
  const banner = $('surge-banner');
  const surged = state.playedThisTurn.length >= 2 &&
    state.playedThisTurn[state.playedThisTurn.length - 1].suit ===
      state.playedThisTurn[state.playedThisTurn.length - 2].suit;
  banner.textContent = surged ? 'Sigil Surge! Same suit twice — double effect!' : '';
}

export function showIntent(text) {
  $('intent-box').innerHTML = text ? `<b>Read the Warden:</b> ${text}` : '';
}

// Title and end screens: one overlay visible at a time.
export function showScreen(name) {
  $('title-screen').classList.toggle('hidden', name !== 'title');
  $('table').classList.toggle('hidden', name === 'title');
  $('win-screen').classList.toggle('hidden', name !== 'win');
  $('loss-screen').classList.toggle('hidden', name !== 'loss');
}

export function fillEndStats(state, won) {
  const s = state.stats;
  const el = won ? $('win-stats') : $('loss-stats');
  el.innerHTML =
    `Turns played: <b>${state.turn}</b><br>` +
    `Cards played: <b>${s.cardsPlayed}</b> · Sigil Surges: <b>${s.surges}</b> · Triads: <b>${s.triads}</b><br>` +
    `Damage dealt: <b>${s.damageDealt}</b> · Life mended: <b>${s.healed}</b>`;
}
