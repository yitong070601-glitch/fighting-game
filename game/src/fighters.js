// Fighter state and combat. A fighter is a body on the ground line with
// velocity, HP, meter and a state machine: idle / walk / jump / attack /
// block / hit / ko / win. Attacks are data from the move table: the
// hitbox only exists during the active frames, and it only lands once
// per swing (attack.hasHit). Blocking faces the foe, chips 1 HP and
// causes no hitstun; a clean hit deals full damage, knockback and
// hitstun, and builds meter for both fighters.
import { ARENA, MAX_HP, MAX_METER, MOVES } from './config.js';

const GRAVITY = 0.75;
const JUMP_VY = -15;
const WALK_SPEED = 4.4;
const BODY_HALF = 26; // half-width of the body box
const BODY_HEIGHT = 118;

export class Fighter {
  constructor(index, def, x) {
    this.index = index;
    this.def = def;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = index === 0 ? 1 : -1;
    this.hp = MAX_HP;
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null; // { move, frame, hasHit }
    this.blocking = false;
    this.onGround = true;
    this.flash = 0; // white hit flash, frames left
  }

  get alive() {
    return this.hp > 0;
  }

  get bodyBox() {
    return {
      x: this.x - BODY_HALF, y: this.y - BODY_HEIGHT,
      w: BODY_HALF * 2, h: BODY_HEIGHT,
    };
  }

  // The active hitbox of the current swing, or null outside active frames.
  get hitbox() {
    if (!this.attack) return null;
    const m = this.attack.move;
    const f = this.attack.frame;
    if (f < m.startup || f >= m.startup + m.active) return null;
    const reach = m.range;
    const x0 = this.facing === 1 ? this.x + BODY_HALF : this.x - BODY_HALF - reach;
    return { x: x0, y: this.y - BODY_HEIGHT + 6, w: reach, h: 74 };
  }

  startAttack(kind) {
    const move = MOVES[kind];
    if (kind === 'special' && this.meter < MAX_METER) return false;
    if (this.state === 'attack' || this.state === 'hit' || this.state === 'ko') return false;
    if (kind === 'special') this.meter = 0;
    this.attack = { move, frame: 0, hasHit: false };
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  takeHit(move, fromX) {
    if (!this.alive) return 0;
    const blocked = this.blocking && this.state !== 'hit' && this.state !== 'attack'
      && Math.sign(fromX - this.x) === this.facing;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1);
      this.meter = Math.min(MAX_METER, this.meter + 2);
      this.vx = (this.x < fromX ? -1 : 1) * 3;
      this.flash = 4;
      return 1;
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.meter = Math.min(MAX_METER, this.meter + move.damage * 0.8);
    this.vx = (this.x < fromX ? -1 : 1) * move.knockback * 0.55;
    this.flash = 6;
    this.attack = null;
    this.hitstunFrames = move.hitstun;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vy = -7;
      this.onGround = false;
    } else {
      this.state = 'hit';
      this.stateFrame = 0;
    }
    return move.damage;
  }

  update(input, foe, edges = {}) {
    this.stateFrame += 1;
    if (this.flash > 0) this.flash -= 1;
    // Face the foe while standing.
    if (this.state !== 'ko') this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'ko') {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= ARENA.groundY) { this.y = ARENA.groundY; this.vy = 0; this.onGround = true; }
      this.x += this.vx;
      this.vx *= 0.9;
      this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
      return;
    }

    if (this.state === 'hit') {
      if (this.stateFrame >= (this.hitstunFrames || 14)) { this.state = 'idle'; this.stateFrame = 0; }
      this.applyPhysics();
      return;
    }

    if (this.state === 'attack') {
      this.attack.frame += 1;
      const total = this.attack.move.startup + this.attack.move.active + this.attack.move.recover;
      if (this.attack.frame >= total) {
        this.attack = null;
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }

    // Free state: walk / jump / block / start a move.
    this.blocking = !!input.block && this.onGround;
    if (this.blocking) {
      this.vx = 0;
      this.state = 'block';
    } else if (input.jump && this.onGround) {
      this.vy = JUMP_VY;
      this.onGround = false;
      this.state = 'jump';
    } else if (!this.onGround) {
      this.state = 'jump';
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * WALK_SPEED;
      this.state = 'walk';
    } else {
      this.vx = 0;
      this.state = 'idle';
    }

    if (this.onGround && !this.blocking) {
      // Attacks fire on the key press edge, not the held state: a quick
      // tap between two frames must still throw the punch.
      if (edges.jab) this.startAttack('jab');
      else if (edges.heavy) this.startAttack('heavy');
      else if (edges.kick) this.startAttack('kick');
      else if (edges.special) this.startAttack('special');
    }
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
    } else {
      this.onGround = false;
    }
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
    // Bodies cannot pass through each other: push apart.
    if (this._foe) {
      const gap = BODY_HALF * 2 + 4;
      const d = this._foe.x - this.x;
      if (Math.abs(d) < gap) {
        const push = (gap - Math.abs(d)) / 2;
        const s = d >= 0 ? 1 : -1;
        this.x -= s * push;
        this._foe.x += s * push;
      }
    }
  }

  reset(x) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.blocking = false;
    this.onGround = true;
    this.flash = 0;
  }
}

// Resolve one frame of combat: each active hitbox is tested once against
// the foe's body box. Returns a list of landed hits for sparks / sound.
export function resolveHits(a, b, sparks) {
  const landed = [];
  for (const [att, foe] of [[a, b], [b, a]]) {
    const hb = att.hitbox;
    if (!hb || att.attack.hasHit || !foe.alive) continue;
    const bb = foe.bodyBox;
    const overlap = hb.x < bb.x + bb.w && hb.x + hb.w > bb.x
      && hb.y < bb.y + bb.h && hb.y + hb.h > bb.y;
    if (!overlap) continue;
    att.attack.hasHit = true;
    const dealt = foe.takeHit(att.attack.move, att.x);
    att.meter = Math.min(MAX_METER, att.meter + att.attack.move.meter);
    const hx = att.facing === 1 ? hb.x + hb.w : hb.x;
    landed.push({ attacker: att, foe, move: att.attack.move, dealt, x: hx, y: hb.y + 30 });
    if (sparks) sparks.push({ x: hx, y: hb.y + 30, move: att.attack.move, life: 14 });
  }
  return landed;
}
