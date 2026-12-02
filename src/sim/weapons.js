import { getTileHeight } from './map.js';
import { damageEnemy } from './enemies.js';
import { damageNest } from './mission.js';

const FIRE_COOLDOWN = 0.1;
const RELOAD_TIME = 1.4;
const RAY_STEP = 0.35;
const RAY_MAX_DIST = 40;
const RIFLE_DAMAGE = 18;
const GRENADE_SPEED = 13;
const GRENADE_UP_BOOST = 3.2;
const GRENADE_GRAVITY = 20;
const GRENADE_FUSE = 2.0;
const GRENADE_BOUNCE = 0.55;
const GRENADE_RADIUS = 0.16;
const EXPLOSION_RADIUS = 4.5;
const SHAKE_MAX_DIST = 14;

function getAimDir(yaw, pitch) {
  const cosP = Math.cos(pitch);
  return { x: -Math.sin(yaw) * cosP, y: Math.sin(pitch), z: -Math.cos(yaw) * cosP };
}

function findRayTarget(state, x, y, z) {
  for (const e of state.enemies) {
    if (e.active && y >= e.y && y <= e.y + 1.6 && Math.hypot(x - e.x, z - e.z) <= 0.65) {
      return { kind: 'enemy', target: e };
    }
  }
  for (const n of state.nests) {
    if (n.active && y >= n.y && y <= n.y + 2.0 && Math.hypot(x - n.x, z - n.z) <= 1.0) {
      return { kind: 'nest', target: n };
    }
  }
  return null;
}

function fireRifle(state, p) {
  p.ammo--;
  p.fireCooldown = FIRE_COOLDOWN;
  p.recoil = Math.min(1, p.recoil + 0.6);

  const dir = getAimDir(p.yaw, p.pitch);
  const fromX = p.x;
  const fromY = p.y + p.eye;
  const fromZ = p.z;
  let hitX = fromX + dir.x * RAY_MAX_DIST;
  let hitY = fromY + dir.y * RAY_MAX_DIST;
  let hitZ = fromZ + dir.z * RAY_MAX_DIST;
  let hit = false;

  for (let d = RAY_STEP; d <= RAY_MAX_DIST; d += RAY_STEP) {
    const x = fromX + dir.x * d;
    const y = fromY + dir.y * d;
    const z = fromZ + dir.z * d;

    const hitTarget = findRayTarget(state, x, y, z);
    if (hitTarget) {
      hitX = x; hitY = y; hitZ = z;
      if (hitTarget.kind === 'enemy') damageEnemy(state, hitTarget.target, RIFLE_DAMAGE);
      else damageNest(state, hitTarget.target, RIFLE_DAMAGE);
      break;
    }

    if (y <= 0 || y <= getTileHeight(x, z)) {
      hitX = x; hitY = Math.max(0, y); hitZ = z; hit = true;
      break;
    }
  }

  state.events.push({ type: 'shoot', fromX, fromY, fromZ, hitX, hitY, hitZ, hit });
}

function throwGrenade(state, p) {
  const g = state.grenades.find((item) => !item.active);
  if (!g) return;

  p.grenades--;
  const dir = getAimDir(p.yaw, p.pitch);
  g.active = true;
  g.x = g.prevX = p.x + dir.x * 0.55;
  g.y = g.prevY = p.y + p.eye - 0.1;
  g.z = g.prevZ = p.z + dir.z * 0.55;
  g.vx = dir.x * GRENADE_SPEED;
  g.vy = dir.y * GRENADE_SPEED + GRENADE_UP_BOOST;
  g.vz = dir.z * GRENADE_SPEED;
  g.fuse = GRENADE_FUSE;
}

function detonateGrenade(state, g) {
  g.active = false;
  state.events.push({ type: 'explosion', x: g.x, y: g.y, z: g.z, radius: EXPLOSION_RADIUS });

  for (const e of state.enemies) {
    if (!e.active) continue;
    const dist = Math.hypot(e.x - g.x, (e.y + 0.8) - g.y, e.z - g.z);
    if (dist < EXPLOSION_RADIUS) {
      const dmg = Math.round(80 * (1 - dist / EXPLOSION_RADIUS));
      if (dmg > 0) damageEnemy(state, e, dmg);
    }
  }

  for (const n of state.nests) {
    if (!n.active) continue;
    const dist = Math.hypot(n.x - g.x, (n.y + 1.0) - g.y, n.z - g.z);
    if (dist < EXPLOSION_RADIUS) {
      const dmg = Math.round(90 * (1 - dist / EXPLOSION_RADIUS));
      if (dmg > 0) damageNest(state, n, dmg);
    }
  }

  for (const id in state.players) {
    const p = state.players[id];
    const dist = Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z);
    if (dist < SHAKE_MAX_DIST) {
      p.shake = Math.min(1, p.shake + (1 - dist / SHAKE_MAX_DIST) * 0.9);
    }
  }
}

function updateGrenades(state, dt) {
  for (const g of state.grenades) {
    if (!g.active) continue;
    g.prevX = g.x; g.prevY = g.y; g.prevZ = g.z;
    g.vy -= GRENADE_GRAVITY * dt;

    const nextX = g.x + g.vx * dt;
    if (getTileHeight(nextX + Math.sign(g.vx) * GRENADE_RADIUS, g.z) > g.y) g.vx = -g.vx * GRENADE_BOUNCE;
    else g.x = nextX;

    const nextZ = g.z + g.vz * dt;
    if (getTileHeight(g.x, nextZ + Math.sign(g.vz) * GRENADE_RADIUS) > g.y) g.vz = -g.vz * GRENADE_BOUNCE;
    else g.z = nextZ;

    g.y += g.vy * dt;
    const floorY = getTileHeight(g.x, g.z) + GRENADE_RADIUS;
    if (g.y <= floorY) {
      g.y = floorY;
      g.vy = Math.abs(g.vy) > 1.2 ? -g.vy * GRENADE_BOUNCE : 0;
      g.vx *= 0.78;
      g.vz *= 0.78;
    }

    g.fuse -= dt;
    if (g.fuse <= 0) detonateGrenade(state, g);
  }
}

export function updateWeapons(state, inputsByPlayer, dt) {
  for (const id in state.players) {
    const p = state.players[id];
    const input = inputsByPlayer[id];
    if (!input || p.dead) continue;

    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.recoil = Math.max(0, p.recoil - dt * 6);
    p.shake = Math.max(0, p.shake - dt * 2.5);

    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        p.ammo = p.maxAmmo;
      }
    } else if ((input.reload && p.ammo < p.maxAmmo) || (input.fire && p.ammo === 0)) {
      p.reloadTimer = RELOAD_TIME;
    }

    if (input.fire && p.reloadTimer === 0 && p.fireCooldown === 0 && p.ammo > 0) fireRifle(state, p);
    if (input.throwGrenade && p.grenades > 0) throwGrenade(state, p);
  }

  updateGrenades(state, dt);
}
