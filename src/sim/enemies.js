import { getMaxFloorInRadius, getTileHeight } from './map.js';

const ALERT_CONFIG = {
  1: { interval: 3.5, maxAlive: 8 },
  2: { interval: 2.4, maxAlive: 12 },
  3: { interval: 1.6, maxAlive: 16 },
};
const ENEMY_RADIUS = 0.45;
const STEP_HEIGHT = 0.8;

const SPAWN_POINTS = [
  [5, 3], [24, 3], [43, 3],
  [5, 19], [43, 19],
  [5, 29], [43, 29],
  [5, 45], [43, 45],
];

export function damageEnemy(state, enemy, amount) {
  if (!enemy.active) return;
  enemy.hp -= amount;
  enemy.hitFlash = 0.15;
  state.events.push({ type: 'enemyHit', x: enemy.x, y: enemy.y + 0.9, z: enemy.z });

  if (enemy.hp <= 0) {
    enemy.active = false;
    state.kills++;
    state.events.push({ type: 'enemyDeath', x: enemy.x, y: enemy.y + 0.9, z: enemy.z });
  }
}

function damagePlayer(p, amount) {
  if (p.dead) return;
  p.hp = Math.max(0, p.hp - amount);
  p.hurtTimer = 0.25;
  p.shake = Math.min(1, p.shake + 0.55);
  if (p.hp <= 0) p.dead = true;
}

function getNearestPlayer(players, x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function pickSpawnPoint(players) {
  const far = SPAWN_POINTS.filter(([x, z]) =>
    players.every((p) => Math.hypot(x - p.x, z - p.z) > 12)
  );
  const list = far.length > 0 ? far : SPAWN_POINTS;
  return list[Math.floor(Math.random() * list.length)];
}

function trySpawnEnemy(state, living, maxAlive) {
  let alive = 0;
  let slot = null;
  for (const e of state.enemies) {
    if (e.active) alive++;
    else if (!slot) slot = e;
  }
  if (alive >= maxAlive || !slot) return;

  const [sx, sz] = pickSpawnPoint(living);
  const type = Math.random() < 0.7 ? 'drone' : 'spitter';
  const maxHp = type === 'drone' ? 45 : 35;

  slot.active = true;
  slot.type = type;
  slot.x = slot.prevX = sx;
  slot.y = slot.prevY = getTileHeight(sx, sz);
  slot.z = slot.prevZ = sz;
  slot.hp = maxHp;
  slot.maxHp = maxHp;
  slot.cooldown = 0.8;
  slot.hitFlash = 0;
}

function moveEnemyToward(e, dx, dz, dist, speed, dt) {
  if (dist <= 0.001) return;
  const mx = (dx / dist) * speed * dt;
  const mz = (dz / dist) * speed * dt;

  if (getMaxFloorInRadius(e.x + mx, e.z, ENEMY_RADIUS) <= e.y + STEP_HEIGHT) e.x += mx;
  if (getMaxFloorInRadius(e.x, e.z + mz, ENEMY_RADIUS) <= e.y + STEP_HEIGHT) e.z += mz;
  e.y = getMaxFloorInRadius(e.x, e.z, ENEMY_RADIUS);
}

function shootAcid(state, e, p) {
  const proj = state.acid.find((a) => !a.active);
  if (!proj) return;

  const sx = e.x;
  const sy = e.y + 1.05;
  const sz = e.z;
  const tx = p.x - sx;
  const ty = (p.y + p.eye * 0.7) - sy;
  const tz = p.z - sz;
  const len = Math.hypot(tx, ty, tz) || 1;

  proj.active = true;
  proj.x = proj.prevX = sx;
  proj.y = proj.prevY = sy;
  proj.z = proj.prevZ = sz;
  proj.vx = (tx / len) * 11;
  proj.vy = (ty / len) * 11;
  proj.vz = (tz / len) * 11;
  proj.life = 3.2;
}

function updateAcid(state, living, dt) {
  for (const a of state.acid) {
    if (!a.active) continue;
    a.prevX = a.x; a.prevY = a.y; a.prevZ = a.z;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.z += a.vz * dt;
    a.life -= dt;

    if (a.life <= 0 || a.y <= 0 || a.y <= getTileHeight(a.x, a.z)) {
      a.active = false;
      continue;
    }

    for (const p of living) {
      const py = p.y + p.eye * 0.6;
      if (Math.hypot(a.x - p.x, a.y - py, a.z - p.z) < 0.7) {
        a.active = false;
        damagePlayer(p, 15);
        break;
      }
    }
  }
}

export function updateEnemies(state, dt) {
  const living = [];
  for (const id in state.players) {
    const p = state.players[id];
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (!p.dead) living.push(p);
  }
  if (living.length === 0) return;

  const cfg = ALERT_CONFIG[state.mission.alertLevel] || ALERT_CONFIG[1];
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    state.spawnTimer = cfg.interval;
    trySpawnEnemy(state, living, cfg.maxAlive);
  }

  for (const e of state.enemies) {
    if (!e.active) continue;
    e.prevX = e.x; e.prevY = e.y; e.prevZ = e.z;
    e.cooldown = Math.max(0, e.cooldown - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);

    const target = getNearestPlayer(living, e.x, e.z);
    if (!target) continue;

    const dx = target.x - e.x;
    const dz = target.z - e.z;
    const dist = Math.hypot(dx, dz);

    if (e.type === 'drone') {
      if (dist > 1.0) moveEnemyToward(e, dx, dz, dist, 4.2, dt);
      if (dist < 1.3 && Math.abs(target.y - e.y) < 1.6 && e.cooldown <= 0) {
        damagePlayer(target, 12);
        e.cooldown = 1.0;
      }
    } else {
      if (dist > 12) moveEnemyToward(e, dx, dz, dist, 2.6, dt);
      if (dist <= 16 && e.cooldown <= 0) {
        shootAcid(state, e, target);
        e.cooldown = 2.4;
      }
    }
  }

  updateAcid(state, living, dt);
}
