import { InputManager } from './input/input.js';
import { createInitialState, createPlayer, addPlayer, removePlayer } from './sim/state.js';
import { stepSimulation } from './sim/sim.js';
import { NetworkManager } from './net/net.js';
import { createEngine } from './render/engine.js';
import { buildWorldMeshes } from './render/world.js';
import { PlayersRenderer } from './render/players.js';
import { EnemiesRenderer } from './render/enemies.js';
import { EffectsRenderer } from './render/effects.js';
import { MissionRenderer } from './render/mission.js';
import { HudRenderer } from './render/hud.js';

const TICK_DT = 1 / 20;
const canvas3d = document.getElementById('game-3d');
const state = createInitialState();
const input = new InputManager(canvas3d);
const net = new NetworkManager();
const engine = createEngine(canvas3d);
const playersRenderer = new PlayersRenderer(engine.scene, 6);
const enemiesRenderer = new EnemiesRenderer(engine.scene, state.enemies.length, state.acid.length);
const effects = new EffectsRenderer(engine.scene, state.grenades.length);
const missionRenderer = new MissionRenderer(engine.scene, state);
const hud = new HudRenderer(document.getElementById('game-2d'));

buildWorldMeshes(engine.scene);

let gameStarted = false;
let clientSnapAge = 0;
const remoteInputs = new Map();

function setLocalPeerId(newId) {
  const current = state.players[state.localId];
  delete state.players[state.localId];
  current.id = newId;
  state.localId = newId;
  state.players[newId] = current;
}

function applyPlayerSnapshot(data) {
  state.tick = data.tick;
  clientSnapAge = 0;

  for (const id in state.players) {
    if (!data.players[id]) delete state.players[id];
  }

  for (const id in data.players) {
    const incoming = data.players[id];
    let p = state.players[id];
    if (!p) {
      p = createPlayer(id, 0);
      Object.assign(p, incoming);
      p.prevX = p.x; p.prevY = p.y; p.prevZ = p.z; p.prevEye = p.eye;
      state.players[id] = p;
    } else {
      p.prevX = p.x; p.prevY = p.y; p.prevZ = p.z; p.prevEye = p.eye;
      Object.assign(p, incoming);
    }
  }
}

net.onPlayerJoin = (peerId) => addPlayer(state, peerId);
net.onPlayerLeave = (peerId) => {
  removePlayer(state, peerId);
  remoteInputs.delete(peerId);
};
net.onClientInput = (peerId, snap) => remoteInputs.set(peerId, snap);
net.onSnapshot = (data) => applyPlayerSnapshot(data);

// Lobby UI
const lobbyEl = document.getElementById('lobby-ui');
const statusEl = document.getElementById('lobby-status');
const roomBanner = document.getElementById('room-banner');
const roomCodeLabel = document.getElementById('room-code-label');
const roomInput = document.getElementById('room-input');

document.getElementById('btn-solo').addEventListener('click', () => {
  lobbyEl.style.display = 'none';
  gameStarted = true;
});

document.getElementById('btn-host').addEventListener('click', async () => {
  statusEl.textContent = 'Criando sala WebRTC...';
  try {
    const { peerId, roomCode } = await net.hostGame();
    setLocalPeerId(peerId);
    roomCodeLabel.textContent = `SALA: ${roomCode}`;
    roomBanner.style.display = 'flex';
    lobbyEl.style.display = 'none';
    gameStarted = true;
  } catch (err) {
    statusEl.textContent = `Erro ao criar sala: ${err.message || err}`;
  }
});

document.getElementById('btn-join').addEventListener('click', async () => {
  statusEl.textContent = 'Conectando ao Host...';
  try {
    const { peerId } = await net.joinGame(roomInput.value);
    setLocalPeerId(peerId);
    lobbyEl.style.display = 'none';
    gameStarted = true;
  } catch (err) {
    statusEl.textContent = `Erro ao entrar: ${err.message || err}`;
  }
});

document.getElementById('btn-copy').addEventListener('click', () => {
  navigator.clipboard?.writeText(net.roomCode);
  document.getElementById('btn-copy').textContent = 'COPIADO!';
  setTimeout(() => { document.getElementById('btn-copy').textContent = 'COPIAR'; }, 1200);
});

let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  const frameDt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;

  if (gameStarted) {
    accumulator += frameDt;
    clientSnapAge += frameDt;

    while (accumulator >= TICK_DT) {
      if (net.mode === 'client') {
        net.sendInput(input.getSnapshot());
      } else {
        const inputsByPlayer = { [state.localId]: input.getSnapshot() };
        for (const [id, snap] of remoteInputs) {
          inputsByPlayer[id] = snap;
        }
        stepSimulation(state, inputsByPlayer, TICK_DT);
        effects.processEvents(state.events);
        for (const snap of remoteInputs.values()) snap.throwGrenade = false;
        if (net.mode === 'host') net.broadcastSnapshot(state);
      }
      accumulator -= TICK_DT;
    }

    if (net.mode === 'host') {
      roomBanner.style.display = input.locked ? 'none' : 'flex';
    }
  }

  const alpha = net.mode === 'client' ? Math.min(1, clientSnapAge / TICK_DT) : accumulator / TICK_DT;
  const p = state.players[state.localId];
  if (p) {
    const shakeAmt = p.shake * 0.14;
    engine.camera.position.set(
      p.prevX + (p.x - p.prevX) * alpha + (Math.random() - 0.5) * shakeAmt,
      (p.prevY + (p.y - p.prevY) * alpha) + (p.prevEye + (p.eye - p.prevEye) * alpha) + (Math.random() - 0.5) * shakeAmt,
      p.prevZ + (p.z - p.prevZ) * alpha + (Math.random() - 0.5) * shakeAmt
    );
    engine.camera.rotation.y = input.yaw;
    engine.camera.rotation.x = Math.max(-1.48, Math.min(1.48, input.pitch + p.recoil * 0.05));
  }

  playersRenderer.update(state, alpha);
  enemiesRenderer.update(state, alpha);
  effects.update(state, alpha, frameDt);
  missionRenderer.update(state, frameDt);
  engine.renderer.render(engine.scene, engine.camera);

  if (gameStarted) {
    hud.render(state, input.locked, frameDt, { mode: net.mode, roomCode: net.roomCode });
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
