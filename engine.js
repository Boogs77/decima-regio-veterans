/* Game rules without any drawing or page code, so they can be tested headless.
   A run is one stage being played; step() advances it by one frame (60 per second).
   Sounds and other effects for the page are pushed to run.events. */
(function (root) {
'use strict';
const Stages = root.Stages || require('./stages.js');
const Characters = root.Characters || require('./characters.js');
const W = 320, H = 180, HZ = Stages.HZ, PY = 156;
/* enemies walk only on the ground in front of the structures: the farthest row stands at the
   base of the buildings (the horizon), the nearest one just behind the player's foreground */
const BAND = [HZ + 3, 142];

/* difficulty, growing stage after stage (n = 0..4) */
const TUNE = {
  goal: n => 25 + n * 5,                 // enemies to beat: 25, 30, 35, 40, 45
  maxAlive: () => 6,                     // enemies on screen at once
  maxShots: () => 99,                    // enemy shots in the air at once (no limit)
  spawn: n => [30 - n * 6, 80 - n * 6],  // frames between two enemies
  fire: n => [60 - n * 8, 130 - n * 8],  // frames between two shots of one enemy
  shotTime: n => 75 - n * 4,             // frames an enemy shot takes to reach the player
  hitWidth: 8,                           // how close (pixels) a shot must land to hit the player
  lives: 3, extraLife: 15000, startMags: 5
};

/* each character starts with a different weapon; bonuses have limited ammo */
const WEAPONS = {
  AR: { name: { it: "FUCILE D'ASSALTO", en: 'ASSAULT RIFLE' }, cool: 4 },
  SH: { name: { it: 'SHURIKEN', en: 'SHURIKEN' }, cool: 5, pad: 3, sound: 'throw' },
  DB: { name: { it: 'DOPPIETTA', en: 'DOUBLE BARREL' }, cool: 10, pellets: 2, spread: 5, sound: 'shotgun' },
  DP: { name: { it: 'DUE PISTOLE', en: 'TWIN PISTOLS' }, cool: 3 },
  MG: { name: { it: 'MITRA', en: 'MACHINE GUN' }, cool: 2, ammo: 160, sound: 'mg' },
  SG: { name: { it: 'FUCILE A POMPA', en: 'SHOTGUN' }, cool: 12, ammo: 30, pellets: 5, spread: 9, sound: 'shotgun' },
  RL: { name: { it: 'LANCIARAZZI', en: 'ROCKET LAUNCHER' }, cool: 20, ammo: 12, blast: 18, sound: 'rocket' }
};
const POINTS = { enemy: 100, building: 500, item: 200, shot: 50, clear: 1000 };

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* carry = what the player brings from the previous stage: score, lives, magazines */
function create(stage, charId, carry = {}) {
  const st = Stages.STAGES[stage], ch = Characters.CHARS.find(c => c.id === charId) || Characters.CHARS[0];
  return {
    stage, st, ch, t: 0, state: 'play', events: [],
    score: carry.score || 0, lives: carry.lives || TUNE.lives, mags: carry.mags != null ? carry.mags : TUNE.startMags,
    nextLife: carry.nextLife || TUNE.extraLife,
    px: W / 2, cx: W / 2, cy: 70, face: 1, roll: 0, rollDir: 1, inv: 90, callout: 0,
    weapon: ch.start, ammo: 0, cool: 0, shake: 0,
    enemies: [], eb: [], fx: [], mag: [], items: [],
    goal: TUNE.goal(stage), killed: 0, spawn: 40,
    build: st.builds.map(b => ({ ...b, max: b.hp })),
    lamps: (st.lamps || []).map(l => ({ ...l, broken: false }))
  };
}

const ev = (run, name) => run.events.push(name);
function addScore(run, n) {
  run.score += n;
  while (run.score >= run.nextLife) { run.lives++; run.nextLife += TUNE.extraLife; ev(run, 'life'); }
}
function buildAt(run, x, y) { return run.build.find(b => b.hp > 0 && x >= b.x && x < b.x + b.w && y >= HZ - b.h && y < HZ); }
function enemyAt(run, x, y, pad = 0) {
  return run.enemies.find(e => !e.dead && x >= e.x - 4 - pad && x < e.x + 4 + pad && y >= e.y - 14 - pad && y < e.y + pad);
}
function damageBuild(run, b, n) {
  if (run.st.solid) return;
  b.hp -= n;
  if (b.hp > 0) return;
  b.hp = 0; addScore(run, POINTS.building); run.shake = 14; ev(run, 'crumble');
  for (let i = 0; i < 24; i++) run.fx.push({ k: 'debris', x: rnd(b.x, b.x + b.w), y: rnd(HZ - b.h, HZ), vx: rnd(-1, 1), vy: rnd(-2.5, 0), t: 50 });
  for (const e of run.enemies) if (!e.dead && e.x > b.x && e.x < b.x + b.w && e.y < HZ + 12) kill(run, e);
  if (b.bonus) run.items.push({ kind: b.bonus, x: b.x + b.w / 2, y: HZ - b.h / 2, vy: -1.5, t: 600 });
}
function kill(run, e) {
  if (e.dead) return;
  e.dead = true; run.killed++; addScore(run, POINTS.enemy); ev(run, 'down');
  run.fx.push({ k: 'body', x: e.x, y: e.y, t: 30, dir: e.x < run.cx ? -1 : 1 });
}
function stopShot(run, b) {
  b.gone = true; addScore(run, POINTS.shot); ev(run, 'block');
  run.fx.push({ k: 'block', x: b.x, y: b.y, t: 12 });
}
function explode(run, x, y, rad, dmg) {
  run.shake = 8; run.fx.push({ k: 'boom', x, y, t: 20, rad }); ev(run, 'boom');
  for (const e of run.enemies) if (Math.hypot(e.x - x, e.y - 6 - y) < rad) kill(run, e);
  for (const b of run.eb) if (!b.gone && Math.hypot(b.x - x, b.y - y) < rad + 6) stopShot(run, b);
  for (const b of run.build) if (b.hp > 0 && x > b.x - rad / 2 && x < b.x + b.w + rad / 2 && y > HZ - b.h - rad / 2 && y < HZ + rad / 2) damageBuild(run, b, dmg);
}
function breakLamp(run, lamp) {
  const h = Stages.lampHead(lamp.x);
  lamp.broken = true; addScore(run, Stages.LAMP.points); ev(run, 'glass');
  for (let i = 0; i < 8; i++) run.fx.push({ k: 'glass', x: h.x + 4, y: h.y + 3, vx: rnd(-1.2, 1.2), vy: rnd(-1.5, .5), t: 26 });
  run.fx.push({ k: 'text', s: '+' + Stages.LAMP.points, x: h.x + 4, y: h.y - 6, t: 50 });
  if (lamp.bonus) run.items.push({ kind: lamp.bonus, x: lamp.x, y: h.y + 6, vy: -1, t: 600 });
  if (run.st.allLampsBonus && run.lamps.every(l => l.broken)) {
    addScore(run, run.st.allLampsBonus); ev(run, 'clear');
    run.fx.push({ k: 'text', s: 'allLamps', x: W / 2, y: 60, t: 90 });
  }
}
function collect(run, it) {
  it.gone = true; addScore(run, POINTS.item); ev(run, 'item');
  if (it.kind === 'GR') { run.mags += 3; run.fx.push({ k: 'text', s: 'mags', x: it.x, y: it.y, t: 60 }); }
  else { run.weapon = it.kind; run.ammo = WEAPONS[it.kind].ammo; run.fx.push({ k: 'text', s: 'weapon:' + it.kind, x: it.x, y: it.y, t: 60 }); }
}
/* one bullet lands on (x,y): bonus items, street lamps, enemy shots, enemies, structures */
function shotAt(run, x, y, pad = 0) {
  const it = run.items.find(o => !o.gone && Math.abs(o.x - x) < 7 && Math.abs(o.y - y) < 7);
  if (it) return collect(run, it);
  const lamp = run.lamps.find(l => { const h = Stages.lampHead(l.x); return !l.broken && x >= h.x - 1 && x < h.x + h.w + 1 && y >= h.y - 1 && y < h.y + h.h + 1; });
  if (lamp) return breakLamp(run, lamp);
  /* enemy shots can be shot down: generous radius, growing as the shot gets closer */
  const b = run.eb.find(o => !o.gone && Math.hypot(o.x - x, o.y - y) < o.r + 6 + pad);
  if (b) return stopShot(run, b);
  const e = enemyAt(run, x, y, pad);
  if (e) return kill(run, e);
  const bd = buildAt(run, x, y);
  if (bd) damageBuild(run, bd, 1);
  run.fx.push({ k: bd ? 'chip' : 'spark', x, y, t: 8 });
}
function fire(run) {
  const w = WEAPONS[run.weapon];
  run.cool = w.cool;
  if (w.blast) { run.fx.push({ k: 'rocket', x0: run.px, y0: PY - 14, x1: run.cx, y1: run.cy, t: 10 }); ev(run, w.sound); explode(run, run.cx, run.cy, w.blast, 12); }
  else {
    if (w.pellets) for (let i = 0; i < w.pellets; i++) shotAt(run, run.cx + rnd(-w.spread, w.spread), run.cy + rnd(-w.spread * .7, w.spread * .7));
    else shotAt(run, run.cx + rnd(-2, 2), run.cy + rnd(-2, 2), w.pad || 0);
    ev(run, w.sound || 'shot');
  }
  if (w.ammo && --run.ammo <= 0) run.weapon = run.ch.start;
}
function hitPlayer(run) {
  run.lives--; run.inv = 100; run.shake = 10; run.eb = []; run.weapon = run.ch.start; ev(run, 'hit');
  if (run.lives <= 0) { run.state = 'over'; ev(run, 'over'); }
}

/* inp: { dx, dy (-1..1, keyboard), ax, ay (crosshair shift in pixels, touch), follow (an aiming finger is down),
   fire, mag, roll, rollDir } */
function step(run, inp) {
  run.t++;
  if (run.shake > 0) run.shake--;
  updateFx(run);
  if (run.state !== 'play') return;
  const n = run.stage;

  /* player and crosshair: walking moves both, firing locks the player */
  if (run.roll > 0) { run.roll--; run.px += run.rollDir * 2.4; }
  else {
    if (inp.follow || inp.ax || inp.ay) {
      /* touch: the crosshair follows the finger like a touchpad; while the finger is down the player walks under it */
      run.cx += inp.ax; run.cy += inp.ay;
      const d = clamp(run.cx, 10, W - 10) - run.px;
      if (!inp.fire && Math.abs(d) > 3) { run.px += Math.sign(d) * Math.min(1.4, Math.abs(d)); run.face = Math.sign(d); }
    } else {
      if (!inp.fire) { run.px += inp.dx * 1.4; if (inp.dx) run.face = Math.sign(inp.dx); }
      run.cx += inp.dx * 2.4; run.cy += inp.dy * 2.4;
    }
    if (inp.roll) { run.roll = 18; run.rollDir = inp.rollDir || (inp.dx ? Math.sign(inp.dx) : run.face); ev(run, 'roll'); }
  }
  run.px = clamp(run.px, 10, W - 10);
  run.cx = clamp(run.cx, 4, W - 4); run.cy = clamp(run.cy, 18, 146);
  if (run.inv > 0) run.inv--;
  if (run.callout > 0) run.callout--;

  if (run.cool > 0) run.cool--;
  if (inp.fire && run.cool === 0 && run.roll === 0) fire(run);
  if (inp.mag && run.mags > 0 && run.roll === 0) {
    run.mags--; run.mag.push({ x0: run.px, y0: PY - 12, x1: run.cx, y1: run.cy, t: 0 });
    run.callout = 70; ev(run, 'throw'); ev(run, 'say:magazine');
  }
  for (const m of run.mag) if (++m.t >= 32) { m.gone = true; explode(run, m.x1, m.y1, 26, 25); }
  run.mag = run.mag.filter(o => !o.gone);

  /* bonus items fall to the ground and wait to be shot */
  for (const it of run.items) {
    if (it.y < HZ + 8) { it.y += it.vy; it.vy += 0.12; } else it.y = HZ + 8;
    if (--it.t <= 0) it.gone = true;
  }
  run.items = run.items.filter(o => !o.gone);

  /* enemies: walk to a spot, stop, fire at the player, move on */
  const alive = run.enemies.length;
  if (--run.spawn <= 0 && alive < TUNE.maxAlive(n) && run.killed + alive < run.goal) {
    run.spawn = rnd(...TUNE.spawn(n));
    const left = Math.random() < .5;
    run.enemies.push({ x: left ? -6 : W + 6, y: rnd(BAND[0], BAND[1]), tx: rnd(20, W - 20), t: 0, fireT: rnd(40, 100), run: Math.random() < .25 });
  }
  for (const e of run.enemies) {
    e.t++;
    const d = e.tx - e.x;
    if (Math.abs(d) > 1) e.x += Math.sign(d) * (e.run ? 1.1 : .5);
    else if (--e.fireT <= 0) {
      e.fireT = rnd(...TUNE.fire(n)); e.tx = rnd(20, W - 20);
      if (run.eb.length < TUNE.maxShots(n)) {
        ev(run, 'enemy');
        run.eb.push({ x0: e.x, y0: e.y - 10, tx: run.px + rnd(-14, 14), t: 0, dur: TUNE.shotTime(n), x: e.x, y: e.y - 10, r: 1 });
      }
    }
  }
  run.enemies = run.enemies.filter(e => !e.dead);

  /* enemy shots fly towards the camera: they grow until they reach the foreground */
  for (const b of run.eb) {
    const k = ++b.t / b.dur;
    b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (PY - 8 - b.y0) * k; b.r = 1 + k * 3;
    if (b.t >= b.dur) {
      b.gone = true;
      if (Math.abs(b.tx - run.px) < TUNE.hitWidth && run.roll === 0 && run.inv === 0) hitPlayer(run);
      else run.fx.push({ k: 'spark', x: b.x, y: b.y, t: 6 });
    }
  }
  run.eb = run.eb.filter(o => !o.gone);
  if (run.state === 'play' && run.killed >= run.goal) { run.state = 'clear'; addScore(run, POINTS.clear); ev(run, 'clear'); }
}
function updateFx(run) {
  for (const f of run.fx) {
    f.t--;
    if (f.k === 'debris' || f.k === 'glass') { f.x += f.vx; f.y += f.vy; f.vy += .12; }
    if (f.k === 'text') f.y -= .3;
  }
  run.fx = run.fx.filter(f => f.t > 0);
}

const api = { W, H, HZ, PY, BAND, TUNE, WEAPONS, POINTS, create, step, shotAt, explode, kill };
if (typeof module != 'undefined') module.exports = api; else root.Engine = api;
})(typeof window != 'undefined' ? window : globalThis);
