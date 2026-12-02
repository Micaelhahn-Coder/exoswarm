const GRENADE_POOL_SIZE = 12;
const ENEMY_POOL_SIZE = 24;
const ACID_POOL_SIZE = 20;

const NEST_COORDS = [
  { id: 0, x: 10, y: 0, z: 10 },
  { id: 1, x: 38, y: 0, z: 10 },
];

function createGrenadePool() {
  return Array.from({ length: GRENADE_POOL_SIZE }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    prevX: 0, prevY: 0, prevZ: 0,
    vx: 0, vy: 0, vz: 0,
    fuse: 0,
  }));
}

function createEnemyPool() {
  return Array.from({ length: ENEMY_POOL_SIZE }, () => ({
    active: false,
    type: 'drone',
    x: 0, y: 0, z: 0,
    prevX: 0, prevY: 0, prevZ: 0,
    hp: 0, maxHp: 0,
    cooldown: 0, hitFlash: 0,
  }));
}

function createAcidPool() {
  return Array.from({ length: ACID_POOL_SIZE }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    prevX: 0, prevY: 0, prevZ: 0,
    vx: 0, vy: 0, vz: 0,
    life: 0,
  }));
}

function initPlayerFields(p, id, spawnIndex = 0) {
  const sx = 20 + (spawnIndex % 6) * 1.5;
  p.id = id;
  p.x = sx; p.y = 0; p.z = 40;
  p.prevX = sx; p.prevY = 0; p.prevZ = 40;
  p.vy = 0;
  p.yaw = 0; p.pitch = 0;
  p.eye = 1.65; p.prevEye = 1.65;
  p.onGround = true;
  p.crouching = false;
  p.hp = 100;
  p.dead = false;
  p.hurtTimer = 0;
  p.ammo = 30;
  p.maxAmmo = 30;
  p.reloadTimer = 0;
  p.fireCooldown = 0;
  p.grenades = 3;
  p.recoil = 0;
  p.shake = 0;
  return p;
}

export function createPlayer(id, spawnIndex = 0) {
  return initPlayerFields({}, id, spawnIndex);
}

export function addPlayer(state, id) {
  if (state.players[id]) return state.players[id];
  const idx = Object.keys(state.players).length;
  state.players[id] = createPlayer(id, idx);
  return state.players[id];
}

export function removePlayer(state, id) {
  delete state.players[id];
}

function resetMission(m) {
  m.phase = 'nests';
  m.alertLevel = 1;
  m.extractProgress = 0;
  m.extractDuration = 15;
  m.extractX = 24;
  m.extractZ = 24;
  m.extractRadius = 3.5;
  m.inZone = false;
  m.won = false;
}

function resetNests(nests) {
  for (let i = 0; i < NEST_COORDS.length; i++) {
    const cfg = NEST_COORDS[i];
    const n = nests[i];
    n.id = cfg.id;
    n.active = true;
    n.x = cfg.x; n.y = cfg.y; n.z = cfg.z;
    n.hp = 120; n.maxHp = 120;
    n.hitFlash = 0;
  }
}

export function createInitialState() {
  const mission = {};
  const nests = NEST_COORDS.map(() => ({}));
  resetMission(mission);
  resetNests(nests);

  return {
    tick: 0,
    kills: 0,
    spawnTimer: 1.5,
    localId: 'local',
    players: { local: createPlayer('local', 0) },
    mission,
    nests,
    grenades: createGrenadePool(),
    enemies: createEnemyPool(),
    acid: createAcidPool(),
    events: [],
  };
}

export function resetState(state) {
  state.tick = 0;
  state.kills = 0;
  state.spawnTimer = 1.5;
  state.events.length = 0;

  let idx = 0;
  for (const id in state.players) {
    initPlayerFields(state.players[id], id, idx++);
  }

  resetMission(state.mission);
  resetNests(state.nests);
  for (const g of state.grenades) g.active = false;
  for (const e of state.enemies) e.active = false;
  for (const a of state.acid) a.active = false;
}
