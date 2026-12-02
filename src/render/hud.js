export class HudRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = 640;
    this.canvas.height = 360;
    this.bobTime = 0;
  }

  drawWeapon(player, dt) {
    const { ctx } = this;
    const speed = Math.hypot(player.x - player.prevX, player.z - player.prevZ);
    if (player.onGround && speed > 0.01) this.bobTime += dt * (player.crouching ? 6 : 10);

    const bobX = Math.cos(this.bobTime) * (speed > 0.01 ? 6 : 1);
    const bobY = Math.abs(Math.sin(this.bobTime)) * (speed > 0.01 ? 5 : 0.5);
    const x = 445 + bobX + player.recoil * 10;
    const y = 248 + bobY - player.recoil * 14 + (player.reloadTimer > 0 ? 34 : 0);

    if (player.fireCooldown > 0.05) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 6);
      ctx.lineTo(x - 42, y - 22);
      ctx.lineTo(x - 24, y - 2);
      ctx.lineTo(x - 48, y + 6);
      ctx.lineTo(x - 20, y + 10);
      ctx.lineTo(x - 32, y + 24);
      ctx.lineTo(x - 10, y + 8);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x - 18, y + 2, 48, 12);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(x + 12, y - 4, 82, 26);
    ctx.fillStyle = '#374151';
    ctx.fillRect(x + 28, y + 12, 125, 42);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + 56, y + 48, 30, 56);
    ctx.fillRect(x + 108, y + 40, 48, 72);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x + 48, y - 10, 34, 10);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(x + 34, y + 20, 44, 4);
    ctx.fillRect(x + 54, y - 7, 22, 3);
  }

  drawMissionHud(state, player, netInfo) {
    const { ctx } = this;
    const m = state.mission;
    const total = state.nests.length;
    const destroyed = state.nests.filter((n) => !n.active).length;

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(10, 10, 275, 42);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = m.phase === 'extract' ? '#22d3ee' : '#f8fafc';
    const objText = m.phase === 'extract'
      ? 'OBJETIVO: VÁ PARA A EXTRAÇÃO'
      : `OBJETIVO: DESTRUA OS NINHOS (${destroyed}/${total})`;
    ctx.fillText(objText, 18, 26);

    const alertColors = { 1: '#facc15', 2: '#f97316', 3: '#ef4444' };
    ctx.fillStyle = alertColors[m.alertLevel] || '#facc15';
    ctx.fillText(`ALERTA: NÍVEL ${m.alertLevel}`, 18, 44);

    if (netInfo && netInfo.mode !== 'solo') {
      const count = Object.keys(state.players).length;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(390, 38, 240, 22);
      ctx.fillStyle = '#22d3ee';
      ctx.textAlign = 'right';
      ctx.fillText(`SALA: ${netInfo.roomCode} | ESQUADRÃO: ${count}/6`, 622, 53);
      ctx.textAlign = 'left';
    }

    if (m.phase === 'extract' && !m.won && !player.dead) {
      const pct = Math.min(100, Math.floor((m.extractProgress / m.extractDuration) * 100));
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(210, 64, 220, 30);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(218, 80, 204, 8);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(218, 80, Math.round(204 * (pct / 100)), 8);

      ctx.textAlign = 'center';
      ctx.fillStyle = m.inZone ? '#22d3ee' : '#f59e0b';
      ctx.fillText(m.inZone ? `EXTRAINDO: ${pct}%` : 'ENTRE NA ZONA CIANO', 320, 76);
      ctx.textAlign = 'left';
    }
  }

  render(state, locked, dt = 1 / 60, netInfo = null) {
    const { ctx, canvas } = this;
    const player = state.players[state.localId] || Object.values(state.players)[0];
    if (!player) return;

    const m = state.mission;
    const allDead = Object.values(state.players).every((p) => p.dead);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!player.dead && !m.won) this.drawWeapon(player, dt);

    if (player.hurtTimer > 0) {
      const alpha = Math.min(0.45, (player.hurtTimer / 0.25) * 0.45);
      ctx.fillStyle = `rgba(220, 38, 38, ${alpha.toFixed(2)})`;
      ctx.fillRect(0, 0, 640, 360);
    }

    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(318, 179, 4, 2);
    ctx.fillRect(319, 178, 2, 4);

    this.drawMissionHud(state, player, netInfo);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(512, 10, 118, 24);
    ctx.fillStyle = '#a3e635';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`ABATES: ${state.kills}`, 620, 26);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(10, 324, 420, 26);
    ctx.fillStyle = '#e5e7eb';
    const postura = player.crouching ? 'AGACHADO' : 'EM PÉ';
    const ammoText = player.reloadTimer > 0 ? 'RECARREGANDO...' : `MUNIÇÃO: ${player.ammo}/${player.maxAmmo}`;
    ctx.fillText(`HP: ${player.hp} | ${postura} | ${ammoText} | GRANADAS: ${player.grenades}`, 18, 341);

    if (m.won) {
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`EXTRAÇÃO CONCLUÍDA! — ABATES: ${state.kills} — APERTE R PARA JOGAR NOVAMENTE`, 320, 180);
      ctx.textAlign = 'left';
    } else if (allDead) {
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ESQUADRÃO ABATIDO — APERTE R PARA REINICIAR', 320, 172);
      ctx.fillStyle = '#d1d5db';
      ctx.font = '13px monospace';
      ctx.fillText(`TOTAL DE ABATES: ${state.kills}`, 320, 200);
      ctx.textAlign = 'left';
    } else if (!locked) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CLIQUE NA TELA PARA JOGAR', 320, 165);
      ctx.fillStyle = '#d1d5db';
      ctx.font = '12px monospace';
      ctx.fillText('WASD: Mover | Espaço: Pular | C/Ctrl: Agachar | ESC: Soltar Mouse', 320, 192);
      ctx.fillText('Clique Esq: Atirar | Clique Dir / G: Granada | R: Recarregar', 320, 212);
      ctx.textAlign = 'left';
    }
  }
}
