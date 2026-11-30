// Ember Fist — tuning constants, the move table and the two fighters.
// All numbers are my own: four moves per fighter, each with a real reach
// (range in pixels), damage, startup / active / recovery frames, knockback
// and hitstun. A blocked hit chips 1 HP and causes no hitstun.
export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 600,
  left: 70,
  right: 1210,
};

export const ROUND_TIME = 60; // seconds per round
export const ROUNDS_TO_WIN = 2; // first to 2 round wins takes the match
export const MAX_HP = 100;
export const MAX_METER = 100;

// frame = 1/60 s. startup: frames before the hitbox turns on;
// active: frames the hitbox stays on; recover: frames before the
// fighter can act again. meter: energy gained when the move lands.
export const MOVES = {
  jab: {
    key: 'jab', name: '轻拳', en: 'Jab',
    damage: 5, range: 78, startup: 6, active: 4, recover: 9,
    knockback: 5, hitstun: 12, meter: 8,
  },
  heavy: {
    key: 'heavy', name: '重拳', en: 'Heavy',
    damage: 11, range: 88, startup: 12, active: 5, recover: 17,
    knockback: 10, hitstun: 20, meter: 13,
  },
  kick: {
    key: 'kick', name: '飞踢', en: 'Kick',
    damage: 8, range: 105, startup: 9, active: 5, recover: 15,
    knockback: 14, hitstun: 16, meter: 11,
  },
  special: {
    key: 'special', name: '必杀', en: 'Special',
    damage: 24, range: 132, startup: 14, active: 8, recover: 26,
    knockback: 24, hitstun: 30, meter: 0,
  },
};

export const FIGHTERS = [
  {
    name: '烈焰凯', en: 'KAI', title: '烈焰之拳',
    body: '#e8442e', dark: '#8f1d12', light: '#ffb03a', accent: '#ff6a00',
    specialName: '烈焰升龙', specialColor: '#ff7a1a',
  },
  {
    name: '寒霜雪', en: 'YUKI', title: '寒霜之刃',
    body: '#2e7fe8', dark: '#123a7d', light: '#7fd4ff', accent: '#00c2ff',
    specialName: '寒霜旋风', specialColor: '#4fd8ff',
  },
];

// P1: WASD move / jump / block, F jab, G heavy, H kick, Shift special.
// P2: arrows move / jump / block, K jab, L heavy, ; kick, Enter special.
export const CONTROLS = [
  {
    label: '玩家 1 · 烈焰凯',
    color: '#ff6a3d',
    rows: [
      ['A / D', '移动'], ['W', '跳跃'], ['S', '格挡'],
      ['F', '轻拳'], ['G', '重拳'], ['H', '飞踢'], ['Shift', '必杀（能量满）'],
    ],
  },
  {
    label: '玩家 2 · 寒霜雪',
    color: '#4fa8ff',
    rows: [
      ['← / →', '移动'], ['↑', '跳跃'], ['↓', '格挡'],
      ['K', '轻拳'], ['L', '重拳'], [';', '飞踢'], ['Enter', '必杀（能量满）'],
    ],
  },
];
