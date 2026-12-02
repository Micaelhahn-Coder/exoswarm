const MAX_CLIENTS = 5;

function generateRoomCode() {
  return `COOP-${Math.floor(1000 + Math.random() * 9000)}`;
}

function packPlayers(players) {
  const out = {};
  for (const id in players) {
    const p = players[id];
    out[id] = {
      x: +p.x.toFixed(3),
      y: +p.y.toFixed(3),
      z: +p.z.toFixed(3),
      yaw: +p.yaw.toFixed(3),
      pitch: +p.pitch.toFixed(3),
      eye: +p.eye.toFixed(2),
      hp: p.hp,
      dead: p.dead,
      crouching: p.crouching,
      onGround: p.onGround,
      ammo: p.ammo,
      maxAmmo: p.maxAmmo,
      reloadTimer: +p.reloadTimer.toFixed(2),
      fireCooldown: +p.fireCooldown.toFixed(2),
      grenades: p.grenades,
      recoil: +p.recoil.toFixed(2),
      shake: +p.shake.toFixed(2),
      hurtTimer: +p.hurtTimer.toFixed(2),
    };
  }
  return out;
}

export class NetworkManager {
  constructor() {
    this.mode = 'solo';
    this.peer = null;
    this.peerId = 'local';
    this.roomCode = '';
    this.connections = new Map();
    this.hostConn = null;

    this.onPlayerJoin = () => {};
    this.onPlayerLeave = () => {};
    this.onClientInput = () => {};
    this.onSnapshot = () => {};
  }

  hostGame() {
    if (!window.Peer) return Promise.reject(new Error('PeerJS não carregado.'));
    const code = generateRoomCode();

    return new Promise((resolve, reject) => {
      const peer = new window.Peer(code);
      this.peer = peer;
      this.mode = 'host';
      this.roomCode = code;

      peer.on('open', (id) => {
        this.peerId = id;
        resolve({ peerId: id, roomCode: code });
      });

      peer.on('error', (err) => reject(err));

      peer.on('connection', (conn) => {
        if (this.connections.size >= MAX_CLIENTS) {
          conn.close();
          return;
        }

        const handleClose = () => {
          if (this.connections.delete(conn.peer)) {
            this.onPlayerLeave(conn.peer);
          }
        };

        conn.on('open', () => {
          this.connections.set(conn.peer, conn);
          this.onPlayerJoin(conn.peer);
        });

        conn.on('data', (msg) => {
          if (msg && msg.type === 'input') {
            this.onClientInput(conn.peer, msg.input);
          }
        });

        conn.on('close', handleClose);
        conn.on('error', handleClose);
      });
    });
  }

  joinGame(roomCode) {
    if (!window.Peer) return Promise.reject(new Error('PeerJS não carregado.'));
    const code = roomCode.trim().toUpperCase();
    if (!code) return Promise.reject(new Error('Digite um código de sala válido.'));

    return new Promise((resolve, reject) => {
      const peer = new window.Peer();
      this.peer = peer;
      this.mode = 'client';
      this.roomCode = code;

      peer.on('error', (err) => reject(err));

      peer.on('open', (id) => {
        this.peerId = id;
        const conn = peer.connect(code, { reliable: false });
        this.hostConn = conn;

        conn.on('open', () => resolve({ peerId: id, roomCode: code }));
        conn.on('error', (err) => reject(err));
        conn.on('data', (msg) => {
          if (msg && msg.type === 'snapshot') {
            this.onSnapshot(msg.data);
          }
        });
      });
    });
  }

  sendInput(input) {
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'input', input });
    }
  }

  broadcastSnapshot(state) {
    if (this.mode !== 'host' || this.connections.size === 0) return;
    const payload = {
      type: 'snapshot',
      data: { tick: state.tick, players: packPlayers(state.players) },
    };
    for (const conn of this.connections.values()) {
      if (conn.open) conn.send(payload);
    }
  }
}
