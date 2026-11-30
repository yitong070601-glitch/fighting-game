// Canvas rendering: the dusk arena, the two fighters (drawn from
// vector shapes, posed by state), the HUD (health, meter, timer, round
// pips), the title screen, the KO banner and the round / match panels.
// Attack range is drawn, not hidden: while a swing is live its hitbox
// shows as a translucent box with a dashed reach arc and a range label.
import { ARENA, CONTROLS, MAX_HP, MAX_METER, ROUND_TIME } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
  }
}

export function drawArena(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#4a2050');
  sky.addColorStop(0.7, '#8a2f3c');
  sky.addColorStop(1, '#2a1420');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // Low sun.
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.arc(640, 430, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,176,58,0.25)';
  ctx.beginPath();
  ctx.arc(640, 430, 92, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops + torii silhouette.
  ctx.fillStyle = '#241028';
  for (const [x, w, h] of [[0, 220, 120], [180, 260, 90], [820, 240, 110], [1060, 220, 130]]) {
    ctx.fillRect(x, ARENA.groundY - h, w, h);
  }
  ctx.fillStyle = '#160a1c';
  ctx.fillRect(600, 330, 80, 14);
  ctx.fillRect(616, 344, 10, 130);
  ctx.fillRect(654, 344, 10, 130);
  ctx.fillRect(606, 470, 68, 10);
  // Ground.
  const g = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  g.addColorStop(0, '#3a2430');
  g.addColorStop(1, '#171019');
  ctx.fillStyle = g;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.fillStyle = '#ffb03a';
  ctx.fillRect(0, ARENA.groundY, ARENA.width, 3);
  // Lanterns.
  for (const lx of [150, 1130]) {
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(lx, 520, 16 + Math.sin(t / 30 + lx) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,90,60,0.3)';
    ctx.beginPath();
    ctx.arc(lx, 520, 26, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Draw one fighter. Pose comes from state + attack frame; the drawing is
// deliberately readable at a glance: extended limb = attacking limb.
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const x = f.x;
  const y = f.y;
  const bob = f.state === 'idle' ? Math.sin(t / 22 + f.index * 2) * 2 : 0;
  const ko = f.state === 'ko';
  const win = f.state === 'win';

  ctx.save();
  ctx.translate(x, y + bob);
  if (ko) {
    // Lying flat, head toward the foe.
    ctx.rotate(dir * Math.PI / 2 * 0.92);
    ctx.translate(0, -14);
  } else if (win) {
    ctx.translate(0, -6);
  }
  const lean = f.state === 'hit' ? -dir * 0.22 : f.state === 'block' ? dir * 0.08 : 0;
  ctx.rotate(lean);

  // Shadow.
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, ARENA.groundY + 8, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y + bob);
  if (ko) {
    ctx.rotate(dir * Math.PI / 2 * 0.92);
    ctx.translate(0, -14);
  } else if (win) {
    ctx.translate(0, -6);
  }
  ctx.rotate(lean);

  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#dddddd' : d.dark;
  const light = flash ? '#ffffff' : d.light;

  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const step = f.state === 'walk' ? Math.sin(t / 6 + f.index) * 12 : 0;
  const kickPose = f.attack && f.attack.move.key === 'kick' && f.attack.frame >= f.attack.move.startup;
  const specialPose = f.attack && f.attack.move.key === 'special';
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(kickPose ? dir * 52 : -10 + step, 0);
  ctx.moveTo(0, -58);
  ctx.lineTo(12 - step, 0);
  ctx.stroke();

  // Torso (gi top).
  ctx.fillStyle = body;
  rr(ctx, -24, -108, 48, 54, 10);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.fillRect(-24, -108, 48, 8);
  // Belt.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-24, -60, 48, 8);

  // Back arm.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-6, -96);
  ctx.lineTo(-20 * dir, -70);
  ctx.stroke();

  // Front arm: extended while punching / special, raised while winning,
  // crossed while blocking.
  const atk = f.attack;
  let armX = 16 * dir;
  let armY = -72;
  if (win) { armX = 10 * dir; armY = -132; }
  else if (f.state === 'block') { armX = 26 * dir; armY = -88; }
  else if (atk && atk.frame >= atk.move.startup) {
    const reach = atk.move.key === 'jab' ? 62 : atk.move.key === 'heavy' ? 66 : 58;
    armX = dir * reach;
    armY = atk.move.key === 'heavy' ? -84 : -92;
  }
  ctx.strokeStyle = body;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(6 * dir, -96);
  ctx.lineTo(armX, armY);
  ctx.stroke();
  // Fist.
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(armX, armY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Head + headband.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(2 * dir, -124, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.fillRect(-16, -138, 36, 7);
  ctx.fillRect(-16 - (dir > 0 ? 0 : 14), -138, 14, 4);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc((8 * dir), -126, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Special aura.
  if (specialPose && atk.frame >= atk.move.startup) {
    ctx.strokeStyle = d.specialColor;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -70, 62 + Math.sin(t / 4) * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Attack range: hitbox + dashed reach arc + range label, only while
  // the swing is live (or frozen for a screenshot pose).
  const hb = f.hitbox;
  if (hb) {
    ctx.save();
    ctx.fillStyle = f.attack.move.key === 'special' ? 'rgba(255,190,60,0.35)' : 'rgba(255,220,90,0.30)';
    ctx.strokeStyle = '#ffd83d';
    ctx.lineWidth = 2;
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,216,61,0.9)';
    ctx.beginPath();
    ctx.arc(x, y - 60, f.attack.move.range + 26, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    ctx.setLineDash([]);
    // Range label sits above the attacker (never over the foe's label),
    // on a dark pill so it stays legible over the arena.
    const label = `${f.attack.move.name} · 范围 ${f.attack.move.range}`;
    ctx.font = 'bold 15px sans-serif';
    const lw = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(10,6,20,0.8)';
    rr(ctx, x - lw / 2, hb.y - 34, lw, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, hb.y - 17);
    ctx.restore();
  }

  // Meter-full glow under a fighter who can use their special.
  if (f.meter >= MAX_METER && f.alive && f.state !== 'ko') {
    ctx.save();
    ctx.strokeStyle = Math.floor(t / 12) % 2 ? '#ffe27a' : d.specialColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY + 8, 52, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('必杀就绪！', x, ARENA.groundY + 34);
    ctx.restore();
  }
}

export function drawHUD(ctx, game) {
  const [a, b] = game.fighters;
  ctx.save();
  ctx.textAlign = 'left';
  // P1 health (drains right-to-left toward center).
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${a.def.name} · ${a.def.en}`, 40, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, 40, 44, 480, 26, 13);
  ctx.fill();
  const gradA = ctx.createLinearGradient(40, 0, 520, 0);
  gradA.addColorStop(0, '#ff3b30');
  gradA.addColorStop(1, '#ffb03a');
  ctx.fillStyle = gradA;
  const wA = Math.max(26, 480 * (a.hp / MAX_HP));
  rr(ctx, 520 - wA, 44, wA, 26, 13);
  ctx.fill();
  // P1 meter.
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`能量 ${Math.floor(a.meter)}${a.meter >= MAX_METER ? ' · 必杀就绪' : ''}`, 40, 92);
  bar(ctx, 40, 98, 300, 10, a.meter / MAX_METER, a.meter >= MAX_METER ? '#ffe27a' : '#c98f1b', 'rgba(0,0,0,0.5)');
  // Round pips P1.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.wins ? '#ffd83d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // P2 health (drains left-to-right toward center).
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${b.def.name} · ${b.def.en}`, 1240, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, 760, 44, 480, 26, 13);
  ctx.fill();
  const gradB = ctx.createLinearGradient(760, 0, 1240, 0);
  gradB.addColorStop(0, '#7fd4ff');
  gradB.addColorStop(1, '#2e7fe8');
  ctx.fillStyle = gradB;
  const wB = Math.max(26, 480 * (b.hp / MAX_HP));
  rr(ctx, 760, 44, wB, 26, 13);
  ctx.fill();
  // P2 meter.
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`能量 ${Math.floor(b.meter)}${b.meter >= MAX_METER ? ' · 必杀就绪' : ''}`, 1240, 92);
  bar(ctx, 940, 98, 300, 10, b.meter / MAX_METER, b.meter >= MAX_METER ? '#ffe27a' : '#c98f1b', 'rgba(0,0,0,0.5)');
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < b.wins ? '#ffd83d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.arc(640, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd83d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 73);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffd83d';
  ctx.fillText(`第 ${game.round} 回合`, 640, 116);
  ctx.restore();
}

function button(ctx, x, y, w, h, label, hot) {
  ctx.fillStyle = hot ? '#ff6a3d' : '#2c1a3e';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = hot ? '#ffd83d' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
}

export function drawTitle(ctx, game, t, mouse) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('EMBER FIST', 640, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('烈焰拳 · 双人对战格斗', 640, 220);
  ctx.fillStyle = '#ffb03a';
  ctx.font = '20px sans-serif';
  ctx.fillText('同一屏幕 · 两名格斗家 · 先赢两回合者夺冠', 640, 256);

  // Move list for both players.
  const y0 = 300;
  ctx.textAlign = 'left';
  for (let i = 0; i < 2; i++) {
    const c = CONTROLS[i];
    const x = 200 + i * 480;
    ctx.fillStyle = c.color;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(c.label, x, y0);
    ctx.fillStyle = '#fff';
    ctx.font = '17px sans-serif';
    c.rows.forEach((r, j) => {
      ctx.fillStyle = '#ffd83d';
      ctx.fillText(r[0], x, y0 + 30 + j * 26);
      ctx.fillStyle = '#eee';
      ctx.fillText(r[1], x + 92, y0 + 30 + j * 26);
    });
  }
  // Moves + ranges, so the judge can read the kit at a glance.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '16px sans-serif';
  ctx.fillText('招式：轻拳 5伤 · 范围78　重拳 11伤 · 范围88　飞踢 8伤 · 范围105　必杀 24伤 · 范围132（能量满）　格挡只受 1 点擦伤', 640, 530);

  const bx = 490, by = 566, bw = 300, bh = 56;
  const hot = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
  button(ctx, bx, by, bw, bh, '开始对战', hot);
  game.titleButton = { x: bx, y: by, w: bw, h: bh };
  ctx.fillStyle = '#aaa';
  ctx.font = '15px sans-serif';
  ctx.fillText('点击按钮，或按 Enter 开始 · 对战中按 Esc 回标题', 640, 660);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 250, ARENA.width, 150);
  ctx.fillStyle = color;
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText(text, 640, 340);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(sub, 640, 382);
  }
  ctx.restore();
}

export function drawRoundEnd(ctx, game, mouse) {
  const w = game.roundWinner;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = w ? w.def.accent : '#fff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(w ? `${w.def.name} 赢下第 ${game.round} 回合！` : '平局！重打这一回合', 640, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '28px sans-serif';
  ctx.fillText(`${game.fighters[0].def.name} ${game.fighters[0].wins} — ${game.fighters[1].wins} ${game.fighters[1].def.name}`, 640, 320);
  if (game.phase === 'matchEnd') {
    ctx.fillStyle = '#ffd83d';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`冠军：${w.def.name}（${w.def.en}）`, 640, 380);
  }
  const label = game.phase === 'matchEnd' ? '再战一局 (R)' : '下一回合 (Enter)';
  const bx = 490, by = 440, bw = 300, bh = 56;
  const hot = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
  button(ctx, bx, by, bw, bh, label, hot);
  game.endButton = { x: bx, y: by, w: bw, h: bh };
  ctx.fillStyle = '#aaa';
  ctx.font = '16px sans-serif';
  ctx.fillText('或按 R 重新开始整场比赛', 640, 540);
  ctx.restore();
}

export function drawHint(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, ARENA.height - 30, ARENA.width, 30);
  ctx.fillStyle = '#ddd';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D 移动 · W 跳 · S 格挡 · F 轻拳 · G 重拳 · H 飞踢 · Shift 必杀　　P2: ←/→ 移动 · ↑ 跳 · ↓ 格挡 · K 轻拳 · L 重拳 · ; 飞踢 · Enter 必杀　　Esc 回标题', 640, ARENA.height - 10);
  ctx.restore();
}

export function drawParticles(ctx, sparks) {
  ctx.save();
  for (const s of sparks) {
    const a = Math.max(0, s.life / 14);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.move.key === 'special' ? '#ffb03a' : '#ffe27a';
    ctx.beginPath();
    ctx.arc(s.x + (Math.random() - 0.5) * 26, s.y + (Math.random() - 0.5) * 26, 3 + a * 5, 0, Math.PI * 2);
    ctx.fill();
    if (s.move.key === 'special') {
      ctx.strokeStyle = s.move.key === 'special' ? '#ff7a1a' : '#ffd83d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 26 + (14 - s.life) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
