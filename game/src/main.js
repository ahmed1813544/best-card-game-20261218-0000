// Ember Sigils — boot and input. Wires the buttons and keys to the state machine,
// runs the Warden's turn one card at a time so the player can watch it think,
// and flips the title / table / win / loss screens as the duel moves.

import { newDuel, playCard, startPlayerTurn, startFoeTurn, endFoeTurn, checkEnd } from './state.js';
import { foePlayOne, intentLine } from './ai.js';
import { renderTable, showSurge, showIntent, showScreen, fillEndStats, floatNumber } from './render.js';
import { shotFromUrl, stateForShot } from './shots.js';

const ui = {
  duelsWon: 0,
  duelsLost: 0,
  state: null,
  foeTimer: null,
  onPlayCard: (cardId) => playPlayerCard(cardId),
};

function currentState() {
  return ui.state;
}

// ---- player actions ----

function playPlayerCard(cardId) {
  const state = currentState();
  if (!state || state.phase !== 'player') return;
  const result = playCard(state, state.player, cardId);
  if (!result) return;
  afterAction(state, result, 'foe');
  renderTable(state, ui);
  showSurge(state);
  showIntent(intentLine(state));
  if (state.phase === 'won') return endDuel(state, true);
  if (state.phase === 'lost') return endDuel(state, false);
}

function endPlayerTurn() {
  const state = currentState();
  if (!state || state.phase !== 'player') return;
  startFoeTurn(state);
  renderTable(state, ui);
  showIntent(intentLine(state));
  runFoeTurn(state);
}

// The Warden plays one card every 900 ms, then passes. The pauses are the
// "thinking" the player reads: each card lands visibly, with its log line.
function runFoeTurn(state) {
  ui.foeTimer = window.setInterval(() => {
    if (!ui.state || ui.state !== state || state.phase !== 'foe') {
      window.clearInterval(ui.foeTimer);
      return;
    }
    const card = foePlayOne(state);
    if (!card) {
      window.clearInterval(ui.foeTimer);
      endFoeTurn(state);
      renderTable(state, ui);
      showIntent(intentLine(state));
      return;
    }
    const result = playCard(state, state.foe, card.id);
    if (result) afterAction(state, result, 'player');
    renderTable(state, ui);
    if (state.phase === 'won') {
      window.clearInterval(ui.foeTimer);
      endDuel(state, true);
    } else if (state.phase === 'lost') {
      window.clearInterval(ui.foeTimer);
      endDuel(state, false);
    }
  }, 900);
}

// Floating numbers and the surge banner after any card resolves.
function afterAction(state, result, target) {
  if (result.kind === 'damage' && result.amount > 0) {
    floatNumber(target, `-${result.amount}`, '#ff8a80');
  } else if (result.kind === 'heal' && result.amount > 0) {
    floatNumber(target, `+${result.amount}`, '#a5d6a7');
  }
}

function endDuel(state, won) {
  if (won) ui.duelsWon += 1;
  else ui.duelsLost += 1;
  fillEndStats(state, won);
  showScreen(won ? 'win' : 'loss');
  renderTable(state, ui);
}

// ---- starting and restarting ----

function startDuel() {
  const state = newDuel();
  ui.state = state;
  startPlayerTurn(state);
  showScreen('table');
  renderTable(state, ui);
  showIntent(intentLine(state));
}

function backToTitle() {
  ui.state = null;
  showScreen('title');
}

// ---- boot ----

function boot() {
  document.getElementById('start-button').addEventListener('click', startDuel);
  document.getElementById('end-turn').addEventListener('click', endPlayerTurn);
  document.getElementById('rematch-win').addEventListener('click', startDuel);
  document.getElementById('rematch-loss').addEventListener('click', startDuel);
  document.getElementById('title-win').addEventListener('click', backToTitle);
  document.getElementById('title-loss').addEventListener('click', backToTitle);

  // Keyboard: 1-7 play a card from the hand, Space ends the turn.
  document.addEventListener('keydown', (event) => {
    const state = currentState();
    if (!state) return;
    if (event.key >= '1' && event.key <= '7') {
      const card = state.player.hand[Number(event.key) - 1];
      if (card) playPlayerCard(card.id);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      endPlayerTurn();
    }
  });

  // Screenshot presets: open straight into a fixed state.
  const shot = shotFromUrl();
  if (shot === 'title') {
    showScreen('title');
    return;
  }
  if (shot === 'table' || shot === 'win' || shot === 'loss') {
    const state = stateForShot(shot);
    ui.state = state;
    if (shot === 'win') ui.duelsWon = 1;
    if (shot === 'loss') ui.duelsLost = 1;
    if (shot === 'table') {
      showScreen('table');
      renderTable(state, ui);
      showIntent(intentLine(state));
      showSurge(state);
    } else {
      fillEndStats(state, shot === 'win');
      showScreen(shot);
      renderTable(state, ui);
    }
    return;
  }

  showScreen('title');
}

boot();
