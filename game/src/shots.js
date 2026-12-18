// Ember Sigils — screenshot presets. `?shot=title|table|win|loss` opens the game
// straight into that state, using the same state builders and renderer as a real
// duel, so every screenshot is a real render of the game's own code.

import { presetTableState, presetEndState } from './state.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'title' || shot === 'table' || shot === 'win' || shot === 'loss') {
    return shot;
  }
  return null;
}

// Build the state a screenshot needs. `null` means "a real new duel".
export function stateForShot(shot) {
  if (shot === 'table') return presetTableState();
  if (shot === 'win') return presetEndState(true);
  if (shot === 'loss') return presetEndState(false);
  return null;
}
