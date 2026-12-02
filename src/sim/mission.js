export function damageNest(state, nest, amount) {
  if (!nest.active) return;
  nest.hp -= amount;
  nest.hitFlash = 0.15;
  state.events.push({ type: 'enemyHit', x: nest.x, y: nest.y + 1.0, z: nest.z });

  if (nest.hp <= 0) {
    nest.active = false;
    state.events.push({
      type: 'explosion',
      x: nest.x,
      y: nest.y + 1.0,
      z: nest.z,
      radius: 5.0,
    });
  }
}

export function updateMission(state, dt) {
  const m = state.mission;
  let activeNests = 0;

  for (const n of state.nests) {
    n.hitFlash = Math.max(0, n.hitFlash - dt);
    if (n.active) activeNests++;
  }

  if (activeNests >= 2) {
    m.alertLevel = 1;
    m.phase = 'nests';
    m.inZone = false;
  } else if (activeNests === 1) {
    m.alertLevel = 2;
    m.phase = 'nests';
    m.inZone = false;
  } else {
    m.alertLevel = 3;
    m.phase = 'extract';

    let anyInZone = false;
    for (const id in state.players) {
      const p = state.players[id];
      if (!p.dead && Math.hypot(p.x - m.extractX, p.z - m.extractZ) <= m.extractRadius) {
        anyInZone = true;
        break;
      }
    }

    m.inZone = anyInZone;
    if (m.inZone) {
      m.extractProgress = Math.min(m.extractDuration, m.extractProgress + dt);
      if (m.extractProgress >= m.extractDuration) {
        m.won = true;
      }
    }
  }
}
