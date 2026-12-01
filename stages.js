/* The five stages: background, destructible structures (some drop a weapon bonus)
   and foreground details. Logical screen 320x180; structures stand on the horizon (y 108).
   r(color, x, y, w, h) draws a rectangle. */
(function (root) {
const W = 320, HZ = 108;
const font = () => root.PixelFont || (typeof require != 'undefined' ? require('./pixel-font.js') : null);

/* ---------- shared scenery ---------- */
function stars(r, t, n) {
  for (let i = 0; i < n; i++) {
    const x = (i * 73 + 11) % W, y = (i * 37 + 5) % 72;
    if ((i + (t >> 4)) % 7) r(i % 5 ? '#8890b0' : '#fff', x, y, 1, 1);
  }
}
function umbrellaPine(r, x, y) {
  r('#4a3020', x - 1, y - 16, 3, 16);
  r('#2e5a2a', x - 11, y - 22, 22, 5); r('#3a6a30', x - 8, y - 25, 16, 3); r('#24481f', x - 10, y - 18, 20, 2);
}
function conifer(r, x, y, h, c) {
  for (let i = 0; i < h; i += 2) { const w = 1 + Math.round(i * 0.35); r(c, x - w, y - h + i, w * 2, 2); }
  r('#2a1a10', x - 1, y, 2, 3);
}
function treeLine(r, y, c, c2, seed) {
  for (let x = 0; x < W; x += 6) { const h = 8 + ((x * 7 + seed) % 11); r(c, x, y - h, 7, h + 6); r(c2, x + 1, y - h, 4, 2); }
}
function reeds(r, x, y, c) { for (let i = 0; i < 5; i++) r(c, x + i * 2, y - 4 - (i % 3) * 2, 1, 4 + (i % 3) * 2); }
function glow(r, x, y, rad) {
  for (let i = 3; i > 0; i--) r('rgba(255,140,40,0.05)', x - rad * i / 3, y - rad * i / 3 * 0.6, rad * i / 1.5, rad * i / 3 * 1.2);
}
function flame(r, x, y, t) {
  const f = (t >> 2) % 3;
  r('#e04010', x - 4, y - 7 - f, 8, 7 + f); r('#ff8020', x - 3, y - 6 - f, 6, 6 + f);
  r('#ffd040', x - 2, y - 4 - (f & 1), 4, 4); r('#fff0b0', x - 1, y - 2, 2, 2);
}
function barrel(r, x, y, t) {
  glow(r, x, y - 14, 16);
  r('#3a2e28', x - 5, y - 12, 10, 12); r('#5a4436', x - 4, y - 12, 2, 12);
  r('#1e1814', x - 5, y - 9, 10, 1); r('#1e1814', x - 5, y - 4, 10, 1);
  flame(r, x, y - 12, t);
}
function bricks(r, x, y, w, h, c, line) {
  r(c, x, y, w, h);
  for (let j = 0; j < h; j += 4) { r(line, x, y + j, w, 1); for (let i = (j / 4 % 2) * 4; i < w; i += 8) r(line, x + i, y + j, 1, 4); }
}

/* ---------- structures: each kind draws itself between top and the horizon ---------- */
const KINDS = {
  casone(r, b, top) { /* Venetian lagoon hut with a reed roof */
    const wallTop = top + Math.round(b.h * 0.45);
    r('#7a5a3a', b.x + 4, wallTop, b.w - 8, HZ - wallTop);
    for (let i = b.x + 7; i < b.x + b.w - 6; i += 5) r('#664a30', i, wallTop, 1, HZ - wallTop);
    r('#2a1e14', b.x + b.w / 2 - 4, HZ - 14, 8, 14);
    const rows = wallTop - top + 3;
    for (let j = 0; j < rows; j++) {
      const inset = Math.round((rows - j) * (b.w / 2 - 4) / rows);
      r(j % 3 ? '#c8a858' : '#a88838', b.x + inset - 2, top + j, b.w - inset * 2 + 4, 1);
    }
  },
  tower(r, b, top) { /* wooden watch tower */
    r('#5a4028', b.x + 3, top + 16, 3, HZ - top - 16); r('#5a4028', b.x + b.w - 6, top + 16, 3, HZ - top - 16);
    for (let y = top + 22; y < HZ - 4; y += 10) r('#6a4a30', b.x + 4, y, b.w - 8, 2);
    r('#8a6a44', b.x, top + 6, b.w, 11); r('#2a1e14', b.x + 4, top + 8, b.w - 8, 5);
    r('#6a4a30', b.x - 2, top, b.w + 4, 6); r('#8a6a44', b.x - 2, top + 15, b.w + 4, 2);
  },
  excavator(r, b, top) {
    r('#2a2a2a', b.x, HZ - 8, b.w * 0.7, 8); r('#4a4a4a', b.x + 2, HZ - 6, b.w * 0.7 - 4, 2);
    r('#e8b020', b.x + 2, HZ - 22, b.w * 0.6, 14); r('#c08a10', b.x + 2, HZ - 10, b.w * 0.6, 2);
    r('#e8b020', b.x + 4, HZ - 34, 14, 12); r('#9ad0e0', b.x + 6, HZ - 32, 9, 7);
    const ax = b.x + b.w * 0.6;
    r('#e8b020', ax, top + 6, 5, HZ - 22 - top - 6); r('#e8b020', ax, top + 4, b.w * 0.35, 5);
    r('#6a6a6a', b.x + b.w - 10, top + 9, 10, 10); r('#4a4a4a', b.x + b.w - 10, top + 17, 10, 2);
  },
  sieve(r, b, top) { /* sand sieve tower with a conveyor belt */
    r('#7a7a80', b.x + 4, top + 14, 3, HZ - top - 14); r('#7a7a80', b.x + 22, top + 14, 3, HZ - top - 14);
    for (let y = top + 20; y < HZ; y += 9) r('#6a6a70', b.x + 4, y, 21, 1);
    r('#a0a0a8', b.x, top, 30, 14); r('#5a5a60', b.x + 3, top + 3, 24, 2);
    for (let i = 0; i < b.w - 26; i += 2) r('#4a4a50', b.x + 26 + i, top + 10 + i * 0.9, 3, 2);
    r('#d8b878', b.x + 8, HZ - 10, 14, 10); r('#c8a868', b.x + 11, HZ - 13, 8, 3);
  },
  container(r, b, top) {
    r('#b8502a', b.x, top, b.w, b.h); r('#963c1c', b.x, top, b.w, 2);
    for (let i = b.x + 3; i < b.x + b.w; i += 4) r('#a4441f', i, top + 3, 1, b.h - 4);
    r('#9ad0e0', b.x + 8, top + 8, 12, 7); r('#3a2a20', b.x + b.w - 16, top + 8, 9, b.h - 8);
  },
  tent(r, b, top) { /* tournament tent */
    for (let j = 0; j < b.h; j++) {
      const w = Math.round(b.w * (j + 1) / b.h);
      r(j % 4 ? '#5a6a4a' : '#4a5a3a', b.x + (b.w - w) / 2, top + j, w, 1);
    }
    r('#1a1e18', b.x + b.w / 2 - 4, HZ - 12, 8, 12);
    r('#888', b.x + b.w / 2, top - 8, 1, 8); r('#c03030', b.x + b.w / 2 + 1, top - 8, 6, 3);
  },
  cabin(r, b, top) { /* mountain hut, moonlit */
    const wallTop = top + 16;
    r('#4a3420', b.x + 2, wallTop, b.w - 4, HZ - wallTop);
    for (let y = wallTop + 3; y < HZ; y += 4) r('#3a2818', b.x + 2, y, b.w - 4, 1);
    r('#f0c060', b.x + 8, wallTop + 6, 8, 7); r('#1e140c', b.x + b.w - 16, HZ - 14, 8, 14);
    for (let j = 0; j < 17; j++) { const inset = Math.round((17 - j) * b.w / 2 / 17); r('#2a1c12', b.x + inset - 3, top + j, b.w - inset * 2 + 6, 1); }
  },
  casemate(r, b, top) { /* brick casemate under the fort's earth rampart */
    r('#4a6a32', b.x - 4, top, b.w + 8, 6); r('#5a7a3a', b.x - 2, top - 2, b.w + 4, 3);
    bricks(r, b.x, top + 6, b.w, b.h - 6, '#a05838', '#884628');
    const n = Math.max(2, Math.floor(b.w / 22));
    for (let i = 0; i < n; i++) {
      const ax = b.x + 6 + i * (b.w - 12) / n, aw = (b.w - 12) / n - 6;
      r('#c8b898', ax - 1, HZ - 25, aw + 2, 25); r('#24160e', ax + 1, HZ - 22, aw - 2, 22); r('#24160e', ax + 3, HZ - 24, aw - 6, 2);
    }
  },
  gate(r, b, top) { /* main gate of the fort with its name plate */
    bricks(r, b.x, top + 10, b.w, b.h - 10, '#a05838', '#884628');
    r('#c8b898', b.x - 2, top + 6, b.w + 4, 5); r('#4a6a32', b.x - 4, top, b.w + 8, 6);
    r('#c8b898', b.x + b.w / 2 - 13, HZ - 30, 26, 30); r('#1c120a', b.x + b.w / 2 - 10, HZ - 26, 20, 26);
    r('#1c120a', b.x + b.w / 2 - 7, HZ - 28, 14, 2);
    r('#e8e0c8', b.x + 3, top + 13, b.w - 6, 8);
    const f = font(); if (f) f.text({ rect: r }, 'GAZZERA', b.x + (b.w - f.width('GAZZERA')) / 2, top + 15, '#3a2a1a');
  },
  baroski(r, b, top, t) { /* small symmetric two-storey building, two doors, IL BAROSKI sign over the entrance */
    const cx = b.x + b.w / 2, floor = top + Math.round(b.h / 2);
    r('#5e524c', b.x, top, b.w, b.h); r('#4a403c', b.x - 3, top - 3, b.w + 6, 4);
    r('#4a403c', b.x, floor - 1, b.w, 2);
    for (let j = top + 6; j < HZ; j += 5) r('#564a44', b.x, j, b.w, 1);
    /* windows: mirrored left and right, some lit by the fires */
    const win = (x, y, lit) => { r('#2a2220', x - 1, y - 1, 10, 11); r(lit ? '#e08a30' : '#141016', x, y, 8, 9); r('#2a2220', x + 3, y, 2, 9); };
    for (const dx of [12, 30]) {
      win(b.x + dx, top + 7, dx == 30 && (t >> 4) % 7 != 0);
      win(b.x + b.w - dx - 8, top + 7, dx == 12);
      win(b.x + dx, floor + 6, false);
      win(b.x + b.w - dx - 8, floor + 6, dx == 30 && (t >> 4) % 5 != 0);
    }
    r('#2a2220', cx - 5, top + 7, 10, 11); r('#141016', cx - 4, top + 8, 8, 9);
    /* entrance with two doors */
    r('#3a302c', cx - 16, HZ - 22, 32, 22); r('#4a403c', cx - 18, HZ - 24, 36, 3);
    r('#24180f', cx - 13, HZ - 19, 12, 19); r('#24180f', cx + 1, HZ - 19, 12, 19);
    r('#3a2a1a', cx - 12, HZ - 18, 10, 1); r('#3a2a1a', cx + 2, HZ - 18, 10, 1);
    r('#c8a040', cx - 3, HZ - 10, 1, 2); r('#c8a040', cx + 2, HZ - 10, 1, 2);
    /* sign over the entrance */
    const f = font(), s = 'IL BAROSKI', sw = f ? f.width(s) : 40, on = (t >> 5) % 7 != 0;
    r('#1a1010', cx - sw / 2 - 4, HZ - 34, sw + 8, 9);
    if (on) r('rgba(255,90,48,0.15)', cx - sw / 2 - 8, HZ - 37, sw + 16, 15);
    if (f) f.text({ rect: r }, s, cx - sw / 2, HZ - 32, on ? '#ff5a30' : '#6a2a20');
    /* lamp over the sign */
    r('#888', cx - 1, HZ - 38, 2, 3); r(on ? '#fff0b0' : '#6a6050', cx - 2, HZ - 36, 4, 1);
  },
  crates(r, b, top) {
    const box = (x, y, s) => { r('#8a6a3a', x, y, s, s); r('#6a4a24', x, y, s, 1); r('#6a4a24', x, y, 1, s); r('#6a4a24', x + s - 1, y, 1, s); r('#6a4a24', x, y + s / 2, s, 1); };
    box(b.x, HZ - 14, 14); box(b.x + 15, HZ - 14, 14); box(b.x + 7, HZ - 28, 14);
  },
  car(r, b, top) { /* burnt-out car */
    r('#5a3a2e', b.x, HZ - 12, b.w, 8); r('#4a2e24', b.x + 8, HZ - 19, b.w - 18, 7);
    r('#141016', b.x + 10, HZ - 17, 9, 5); r('#141016', b.x + 21, HZ - 17, 9, 5);
    r('#141414', b.x + 5, HZ - 5, 8, 5); r('#141414', b.x + b.w - 13, HZ - 5, 8, 5);
  }
};

/* ---------- the five stages ---------- */
const STAGES = [
  {
    id: 'colmata', name: 'CASSE DI COLMATA', night: false,
    ground: ['#a8a068', '#8a7a50'], rubble: '#7a6a48',
    builds: [
      { kind: 'casone', x: 22, w: 56, h: 38, hp: 45 },
      { kind: 'tower', x: 146, w: 26, h: 62, hp: 35, bonus: 'MG' },
      { kind: 'casone', x: 228, w: 64, h: 42, hp: 50, bonus: 'GR' }
    ],
    bg(r, t) {
      r('#86c4e8', 0, 0, W, 50); r('#a8d8f0', 0, 50, W, 30);
      r('#4a90b8', 0, 78, W, 8); for (let x = (t >> 3) % 12; x < W; x += 12) r('#d8f0ff', x, 80 + (x % 3), 4, 1);
      r('#e8d8a0', 0, 86, W, 4);
      for (const x of [8, 34, 60, 196, 262, 290, 312]) umbrellaPine(r, x, 92);
      r('#9aa860', 0, 90, W, HZ - 90);
      r('#5a98b0', 40, 96, 90, 2); r('#5a98b0', 120, 100, 120, 2); r('#5a98b0', 230, 95, 70, 2);
      for (let x = 4; x < W; x += 23) reeds(r, x, 104 - (x % 7), '#c8b860');
    },
    fg(r, t) { for (let x = 0; x < W; x += 17) reeds(r, x, 180 - (x % 5), '#b0a050'); }
  },
  {
    id: 'cave', name: 'LE CAVE', night: false,
    ground: ['#d8b878', '#b89858'], rubble: '#a08860',
    builds: [
      { kind: 'excavator', x: 18, w: 56, h: 44, hp: 50, bonus: 'SG' },
      { kind: 'sieve', x: 130, w: 52, h: 64, hp: 45 },
      { kind: 'container', x: 236, w: 62, h: 28, hp: 35, bonus: 'GR' }
    ],
    bg(r) {
      r('#9ccbe8', 0, 0, W, 60);
      treeLine(r, 66, '#2e5a28', '#3e7030', 3);
      r('#e4cc94', 0, 70, W, 10); r('#d4b478', 0, 80, W, 10); r('#c49c60', 0, 90, W, 10); r('#d8b878', 0, 100, W, 8);
      r('#b88a50', 0, 79, W, 1); r('#a87c44', 0, 89, W, 1); r('#9c7038', 0, 99, W, 1);
      r('#5a9ab0', 186, 101, 40, 5); r('#7ab4c8', 190, 102, 12, 1);
      for (const x of [6, 300]) conifer(r, x, 78, 26, '#2a5024');
    },
    fg(r) { for (let x = 6; x < W; x += 41) { r('#c8a868', x, 172, 9, 8); r('#b89858', x + 2, 170, 5, 2); } }
  },
  {
    id: 'noas', name: 'LA LUNA DI NOAS', night: true,
    ground: ['#2c3644', '#1e2630'], rubble: '#3a3a44',
    builds: [
      { kind: 'tent', x: 20, w: 50, h: 30, hp: 25, bonus: 'GR' },
      { kind: 'cabin', x: 126, w: 54, h: 44, hp: 50, bonus: 'MG' },
      { kind: 'tower', x: 214, w: 26, h: 66, hp: 35 }
    ],
    bg(r, t) {
      r('#0a1028', 0, 0, W, 40); r('#121a3a', 0, 40, W, 40); r('#18224a', 0, 80, W, 30);
      stars(r, t, 46);
      /* the full moon is always in the sky */
      const mx = 266;
      r('rgba(240,236,200,0.06)', mx - 4, 14, 52, 44); r('rgba(240,236,200,0.08)', mx + 2, 18, 40, 36);
      r('#f4f0d4', mx + 12, 22, 20, 28); r('#f4f0d4', mx + 8, 26, 28, 20); r('#f4f0d4', mx + 10, 24, 24, 24);
      r('#dcd6b4', mx + 16, 28, 5, 4); r('#dcd6b4', mx + 26, 36, 4, 5); r('#dcd6b4', mx + 14, 40, 3, 3);
      for (let x = 0; x < W; x += 4) { const h = 26 + Math.round(Math.sin(x / 37) * 12 + Math.sin(x / 13) * 4); r('#1c2440', x, 92 - h, 4, h + 16); }
      for (let x = 0; x < W; x += 4) { const h = 10 + Math.round(Math.sin(x / 23 + 2) * 6); r('#232c44', x, HZ - h, 4, h); }
      for (const x of [94, 104, 206, 300, 312]) conifer(r, x, HZ - 2, 22, '#141c2c');
    },
    fg(r) { for (const x of [10, 296]) conifer(r, x, 180, 30, '#0e1420'); }
  },
  {
    id: 'gazzera', name: 'FORTE GAZZERA', night: false,
    ground: ['#a8987a', '#7a6c52'], rubble: '#884628',
    builds: [
      { kind: 'casemate', x: 16, w: 74, h: 46, hp: 60 },
      { kind: 'gate', x: 130, w: 60, h: 56, hp: 60 },
      { kind: 'casemate', x: 230, w: 74, h: 46, hp: 60 }
    ],
    solid: true, /* the fort stays standing: here you shoot the street lamps instead */
    lamps: [{ x: 8 }, { x: 54, bonus: 'MG' }, { x: 110 }, { x: 210 }, { x: 266, bonus: 'RL' }, { x: 312 }],
    allLampsBonus: 1000,
    bg(r) {
      r('#c4d8ea', 0, 0, W, 40); r('#e6dcc4', 0, 40, W, 30);
      treeLine(r, 62, '#3a5a2a', '#4e7036', 7);
      r('#5a7a3a', 0, 66, W, 24); r('#4e6e32', 0, 74, W, 2);
      for (let x = 0; x < W; x += 9) r('#6a8a44', x, 68 + (x % 4), 4, 1);
      r('#466e6e', 0, 90, W, 10); for (let x = 6; x < W; x += 16) r('#6a9a98', x, 93 + (x % 4), 6, 1);
      r('#6a7a4a', 0, 100, W, HZ - 100);
      /* lower brick corridors joining the three buildings */
      for (const [x, w] of [[88, 44], [188, 44]]) {
        r('#4a6a32', x - 2, HZ - 26, w + 4, 4);
        bricks(r, x, HZ - 22, w, 22, '#985434', '#7e4224');
        r('#c8b898', x, HZ - 22, w, 2);
        for (let i = x + 8; i < x + w - 6; i += 14) { r('#24160e', i, HZ - 15, 5, 8); r('#24160e', i + 1, HZ - 16, 3, 1); }
      }
    },
    fg(r) { for (let x = 0; x < W; x += 13) r('#5a6a3a', x, 176 - (x % 3), 2, 4); }
  },
  {
    id: 'baroski', name: 'IL BAROSKI', night: true,
    ground: ['#2a2426', '#1c181a'], rubble: '#3a3438',
    builds: [
      { kind: 'crates', x: 18, w: 29, h: 28, hp: 20, bonus: 'GR' },
      { kind: 'baroski', x: 100, w: 120, h: 56, hp: 90, bonus: 'RL' },
      { kind: 'car', x: 262, w: 44, h: 19, hp: 25, bonus: 'MG' }
    ],
    bg(r, t) {
      r('#0c0a14', 0, 0, W, 50); r('#16101c', 0, 50, W, 30); r('#24161e', 0, 80, W, HZ - 80);
      stars(r, t, 20);
      for (let x = 0; x < W; x += 18) { const h = 10 + (x * 7) % 16; r('#1a141c', x, 92 - h, 16, h + 16); }
    },
    after(r, t) { barrel(r, 72, HZ + 6, t); barrel(r, 252, HZ + 10, t); },
    fg(r, t) { barrel(r, 22, 180, t); barrel(r, 300, 180, t + 9); }
  }
];

/* draws a structure: intact with damage marks, or as rubble once destroyed */
function drawBuild(r, stage, b, t) {
  const top = HZ - b.h;
  if (b.hp <= 0) {
    r(stage.rubble, b.x, HZ - 9, b.w, 9); r(stage.rubble, b.x + 6, HZ - 14, b.w - 16, 5);
    r('rgba(0,0,0,0.25)', b.x + 3, HZ - 9, b.w - 6, 2);
    return;
  }
  KINDS[b.kind](r, b, top, t);
  const dmg = 1 - b.hp / b.max;
  for (let i = 0; i < dmg * 16; i++) {
    const s = (i * 7919 + b.x * 31) % 997;
    r('rgba(20,12,8,0.75)', b.x + s % Math.max(1, b.w - 6), top + (s * 13) % Math.max(1, b.h - 6), 5, 4);
  }
}

/* street lamp standing on the ground just in front of the structures; the light is shootable */
const LAMP = { base: HZ + 6, height: 34, points: 300 };
function lampHead(x) { return { x: x - 4, y: LAMP.base - LAMP.height - 1, w: 9, h: 6 }; }
function drawLamp(r, x, broken, t) {
  const top = LAMP.base - LAMP.height;
  r('#2a2a2e', x - 2, LAMP.base - 3, 5, 3);
  r('#3a3a40', x, top + 4, 2, LAMP.height - 4); r('#55555c', x, top + 4, 1, LAMP.height - 4);
  r('#3a3a40', x - 4, top, 10, 2); r('#3a3a40', x - 3, top + 2, 8, 2);
  if (broken) { r('#2a2a2e', x - 3, top + 4, 8, 2); r('#9aa0a8', x - 2, top + 4, 1, 1); r('#9aa0a8', x + 3, top + 5, 1, 1); }
  else { r('rgba(255,230,140,0.18)', x - 6, top + 3, 14, 7); r('#fff0b0', x - 3, top + 4, 8, 3); r('#ffd860', x - 2, top + 6, 6, 1); }
}

function drawGround(r, stage) {
  r(stage.ground[0], 0, HZ, W, 42);
  r('rgba(0,0,0,0.08)', 0, HZ + 20, W, 2);
  r(stage.ground[1], 0, 150, W, 30); r('rgba(255,255,255,0.08)', 0, 150, W, 2);
}

const api = { STAGES, KINDS, drawBuild, drawGround, drawLamp, lampHead, LAMP, barrel, HZ };
if (typeof module != 'undefined') module.exports = api; else root.Stages = api;
})(this);
