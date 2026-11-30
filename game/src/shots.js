// Staged screenshot poses (?shot=...). Each pose sets the live game
// state directly — real fighters, real HP / meter / timer values, real
// attack frames — and main.js then freezes the loop so the render is
// one deterministic moment of the game's own code.
import { MAX_METER } from './config.js';

function poseAttack(f, kind, frame) {
  const move = { jab: 'jab', heavy: 'heavy', kick: 'kick', special: 'special' }[kind];
  f.startAttack(move);
  // startAttack refuses while the fighter is mid-attack; poses run on a
  // fresh round, so this always lands. Pin the frame inside the active
  // window so the hitbox + range arc are drawn.
  if (f.attack) f.attack.frame = frame;
}

export function applyShot(game, shot) {
  const [a, b] = game.fighters;
  if (shot === 'fight') {
    // Mid-fight: P1 heavy punch landing, P2 blocking late, both hurt.
    a.x = 520; b.x = 660;
    a.hp = 78; b.hp = 64;
    a.meter = 52; b.meter = 41;
    game.timer = 41;
    poseAttack(a, 'heavy', 13);
    b.state = 'block';
    b.blocking = true;
  } else if (shot === 'moves') {
    // Both fighters showing their reach at once: P1 kick, P2 jab,
    // hitboxes + range arcs + range labels visible.
    a.x = 480; b.x = 700;
    a.hp = 100; b.hp = 100;
    a.meter = 88; b.meter = 76;
    game.timer = 55;
    poseAttack(a, 'kick', 10);
    poseAttack(b, 'jab', 7);
  } else if (shot === 'ko') {
    // Round over: P2 knocked out on the ground, K.O. banner, P1 wins.
    a.x = 560; b.x = 700;
    a.hp = 46; b.hp = 0;
    a.meter = 64; b.meter = 90;
    game.timer = 23;
    b.state = 'ko';
    b.stateFrame = 30;
    a.state = 'win';
    a.wins = 1;
    game.round = 1;
    game.roundWinner = a;
    game.phase = 'ko';
    game.phaseFrame = 40;
  } else if (shot === 'super') {
    // P1's special, meter full and spent mid-swing, P2 reeling.
    a.x = 500; b.x = 690;
    a.hp = 61; b.hp = 30;
    a.meter = MAX_METER;
    b.meter = 95;
    game.timer = 18;
    poseAttack(a, 'special', 16);
    b.state = 'hit';
    b.stateFrame = 4;
    b.flash = 6;
    game.sparks.push({ x: 640, y: 500, move: { key: 'special' }, life: 12 });
  }
}
