import { resetState } from './state.js';
import { updatePlayer } from './player.js';
import { updateWeapons } from './weapons.js';
import { updateEnemies } from './enemies.js';
import { updateMission } from './mission.js';

export function stepSimulation(state, inputsByPlayer, dt) {
  state.events.length = 0;

  const players = Object.values(state.players);
  const allDead = players.length > 0 && players.every((p) => p.dead);

  if (allDead || state.mission.won) {
    for (const id in inputsByPlayer) {
      if (inputsByPlayer[id]?.reload) {
        resetState(state);
        break;
      }
    }
    return;
  }

  state.tick++;

  for (const id in state.players) {
    const p = state.players[id];
    const input = inputsByPlayer[id];
    if (input && !p.dead) updatePlayer(p, input, dt);
  }

  updateWeapons(state, inputsByPlayer, dt);
  updateEnemies(state, dt);
  updateMission(state, dt);
}
