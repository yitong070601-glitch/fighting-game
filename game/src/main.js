// Ember Fist — game loop and match flow.
// States: title → intro banner → fight → ko banner → roundEnd →
// (next round | matchEnd). A round ends by KO or by the 60 s timer
// (higher HP wins; equal HP is a draw and the round is replayed).
// First to 2 round wins takes the match. Enter starts, R restarts,
// Esc returns to the title. Mouse: click the title / end buttons.
import { ARENA, FIGHTERS, MAX_METER, ROUNDS_TO_WIN, ROUND_TIME } from './config.js';
import { Fighter, resolveHits } from './fighters.js';
import { consumeClicks, consumePresses, installInput, installMouse, isDown, readPlayerInput } from './input.js';
import { drawArena, drawBanner, drawFighter, drawHUD, drawHint, drawParticles, drawRoundEnd, drawTitle } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const game = {
  phase: 'title', // title | intro | fight | ko | roundEnd | matchEnd
  fighters: [new Fighter(0, FIGHTERS[0], 420), new Fighter(1, FIGHTERS[1], 860)],
  round: 1,
  timer: ROUND_TIME,
  phaseFrame: 0,
  roundWinner: null,
  sparks: [],
  mouse: { x: -1, y: -1 },
  frozen: false, // screenshot poses: render a fixed moment, never advance
  titleButton: null,
  endButton: null,
};

game.fighters[0]._foe = game.fighters[1];
game.fighters[1]._foe = game.fighters[0];

// Tiny WebAudio blips, created only after a user gesture. Any failure
// is swallowed: the game never depends on sound.
let audio = null;
function beep(freq, dur) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    o.type = 'square';
    g.gain.setValueAtTime(0.05, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + dur);
  } catch (_) { /* no sound, no problem */ }
}

function startMatch() {
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.round = 1;
  startRound();
}

function startRound() {
  game.fighters[0].reset(420);
  game.fighters[1].reset(860);
  game.timer = ROUND_TIME;
  game.roundWinner = null;
  game.sparks = [];
  game.phase = 'intro';
  game.phaseFrame = 0;
}

function endRound(winner) {
  game.roundWinner = winner;
  if (winner) winner.wins += 1;
  game.phase = 'ko';
  game.phaseFrame = 0;
  if (winner) { winner.state = 'win'; winner.stateFrame = 0; }
  beep(90, 0.4);
}

function updateFight(presses) {
  const [a, b] = game.fighters;
  const dt = 1 / 60;
  game.timer -= dt;
  const ia = readPlayerInput(0);
  const ib = readPlayerInput(1);
  // Attack edges from this frame's key presses (see fighters.js).
  const ea = {
    jab: presses.includes('KeyF'),
    heavy: presses.includes('KeyG'),
    kick: presses.includes('KeyH'),
    special: presses.includes('ShiftLeft') || presses.includes('ShiftRight') || presses.includes('KeyV'),
  };
  const eb = {
    jab: presses.includes('KeyK'),
    heavy: presses.includes('KeyL'),
    kick: presses.includes('Semicolon'),
    special: presses.includes('Enter') || presses.includes('Slash'),
  };
  a.update(ia, b, ea);
  b.update(ib, a, eb);
  const landed = resolveHits(a, b, game.sparks);
  for (const h of landed) {
    beep(h.move.key === 'special' ? 70 : 180, 0.12);
    if (h.dealt >= 11) game.sparks.push({ x: h.x, y: h.y, move: h.move, life: 14 });
  }
  for (const s of game.sparks) s.life -= 1;
  game.sparks = game.sparks.filter((s) => s.life > 0);

  if (!a.alive || !b.alive) {
    endRound(a.alive ? a : b.alive ? b : null);
    return;
  }
  if (game.timer <= 0) {
    game.timer = 0;
    if (a.hp === b.hp) endRound(null);
    else endRound(a.hp > b.hp ? a : b);
  }
}

function update() {
  const presses = consumePresses();
  const clicks = consumeClicks();
  game.phaseFrame += 1;

  if (presses.includes('Escape')) {
    game.phase = 'title';
    game.phaseFrame = 0;
    return;
  }

  // R restarts the whole match from any phase of a match.
  if (presses.includes('KeyR') && game.phase !== 'title') {
    startMatch();
    return;
  }

  if (game.phase === 'title') {
    const clicked = clicks.some((c) => game.titleButton
      && c.x >= game.titleButton.x && c.x <= game.titleButton.x + game.titleButton.w
      && c.y >= game.titleButton.y && c.y <= game.titleButton.y + game.titleButton.h);
    if (clicked || presses.includes('Enter')) startMatch();
    return;
  }

  if (game.phase === 'intro') {
    if (game.phaseFrame > 60) { game.phase = 'fight'; game.phaseFrame = 0; }
    return;
  }

  if (game.phase === 'fight') {
    updateFight(presses);
    return;
  }

  if (game.phase === 'ko') {
    if (game.phaseFrame > 90) {
      game.phase = game.roundWinner && game.roundWinner.wins >= ROUNDS_TO_WIN ? 'matchEnd' : 'roundEnd';
      game.phaseFrame = 0;
    }
    return;
  }

  if (game.phase === 'roundEnd' || game.phase === 'matchEnd') {
    const clicked = clicks.some((c) => game.endButton
      && c.x >= game.endButton.x && c.x <= game.endButton.x + game.endButton.w
      && c.y >= game.endButton.y && c.y <= game.endButton.y + game.endButton.h);
    if (presses.includes('KeyR') || clicked) { startMatch(); return; }
    if (game.phase === 'roundEnd' && presses.includes('Enter')) {
      game.round += 1;
      startRound();
    }
  }
}

let t = 0;
function render() {
  t += 1;
  ctx.clearRect(0, 0, ARENA.width, ARENA.height);
  drawArena(ctx, t);
  const [a, b] = game.fighters;
  if (game.phase !== 'title') {
    drawFighter(ctx, a, t);
    drawFighter(ctx, b, t);
    drawParticles(ctx, game.sparks);
    drawHUD(ctx, game);
    drawHint(ctx);
  }
  if (game.phase === 'title') drawTitle(ctx, game, t, game.mouse);
  if (game.phase === 'intro') drawBanner(ctx, `第 ${game.round} 回合`, 'ROUND ' + game.round, '#ffd83d');
  if (game.phase === 'ko') {
    drawBanner(ctx, 'K.O.!', game.roundWinner ? `${game.roundWinner.def.name} 获胜` : '平局', '#ff3b30');
  }
  if (game.phase === 'roundEnd' || game.phase === 'matchEnd') drawRoundEnd(ctx, game, game.mouse);
}

function frame() {
  if (!game.frozen) update();
  render();
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  game.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
  game.mouse.y = ((e.clientY - r.top) / r.height) * 720;
});
installInput(canvas);
installMouse(canvas);

// Test / screenshot hook: read-only state for automation, plus the
// staged screenshot poses (?shot=fight|moves|ko|super&seed=1).
window.__fight = {
  state() {
    const [a, b] = game.fighters;
    return {
      phase: game.phase,
      round: game.round,
      timer: Math.ceil(game.timer),
      p1: { hp: a.hp, meter: Math.floor(a.meter), wins: a.wins, state: a.state, x: Math.round(a.x) },
      p2: { hp: b.hp, meter: Math.floor(b.meter), wins: b.wins, state: b.state, x: Math.round(b.x) },
      winner: game.roundWinner ? game.roundWinner.index : null,
    };
  },
  start: () => startMatch(),
};

// A ?shot= pose freezes the game on one staged moment so the
// screenshots are real renders of the game's own code, deterministic.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  startMatch();
  game.phase = 'fight';
  game.phaseFrame = 0;
  applyShot(game, shot);
  game.frozen = true;
}

document.title = 'Ember Fist · 烈焰拳 — 双人对战格斗';
requestAnimationFrame(frame);
