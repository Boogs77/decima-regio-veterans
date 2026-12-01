/* Headless checks: node tools/test.js
   1. sprites, stages and texts are well formed;
   2. every stage can be cleared by a simple bot, and random play always keeps a sane state;
   3. the rules: enemy shots can be shot down, the fort cannot be destroyed, lamps give points and bonuses. */
'use strict';
const assert = require('assert');
global.PixelFont = require('../pixel-font.js');
const { CHARS } = require('../characters.js');
const Stages = require('../stages.js');
const E = require('../engine.js');

// 1. data
assert.strictEqual(CHARS.length, 4, 'four characters');
for (const c of CHARS) for (const v of ['front', 'back']) {
  assert.strictEqual(c[v].length, 32, c.id + ' ' + v + ' rows');
  c[v].forEach((r, i) => assert.strictEqual(r.length, 16, c.id + ' ' + v + ' row ' + i));
  for (const ch of c[v].join('')) assert(ch === '.' || c.pal[ch], c.id + ' ' + v + ': no colour for ' + ch);
  assert(E.WEAPONS[c.start], c.id + ': unknown starting weapon');
}
assert.strictEqual(Stages.STAGES.length, 5, 'five stages');
for (const st of Stages.STAGES) {
  assert(st.name && st.name === st.name.toUpperCase(), st.id + ': name');
  for (const ch of st.name) assert(ch === ' ' || PixelFont.GLYPHS[ch], st.id + ': the font has no ' + ch);
  const bs = st.builds.slice().sort((a, b) => a.x - b.x);
  bs.forEach((b, i) => {
    assert(Stages.KINDS[b.kind], st.id + ': unknown structure ' + b.kind);
    assert(b.x >= 0 && b.x + b.w <= E.W && b.h < E.HZ - 16, st.id + ': ' + b.kind + ' off screen or under the HUD');
    if (i) assert(bs[i - 1].x + bs[i - 1].w <= b.x, st.id + ': structures overlap');
    if (b.bonus) assert(['MG', 'SG', 'RL', 'GR'].includes(b.bonus), st.id + ': bonus ' + b.bonus);
  });
}
assert(Stages.STAGES.find(s => s.id === 'gazzera').solid, 'Forte Gazzera stays standing');
assert.strictEqual(Stages.STAGES[4].name, 'IL BAROSKI');

// 2. a bot clears every stage: it aims at the nearest enemy shot or enemy and fires
const inputFor = run => {
  const target = run.eb[0] || run.enemies.filter(e => e.x > 0 && e.x < E.W)[0];
  if (!target) return { dx: 0, dy: 0, fire: false };
  const ty = target.r ? target.y : target.y - 8, dx = Math.sign(target.x - run.cx), dy = Math.sign(ty - run.cy);
  return { dx, dy, fire: Math.abs(target.x - run.cx) < 3 && Math.abs(ty - run.cy) < 3 };
};
for (let n = 0; n < 5; n++) {
  const run = E.create(n, 'pro', { lives: 99 });
  for (let f = 0; f < 60 * 60 * 6 && run.state === 'play'; f++) E.step(run, inputFor(run));
  assert.strictEqual(run.state, 'clear', 'stage ' + (n + 1) + ' cannot be cleared');
  assert(run.score > 0);
}
// random play never breaks the state
for (const c of CHARS) for (let n = 0; n < 5; n++) {
  const run = E.create(n, c.id);
  for (let f = 0; f < 3000; f++) {
    E.step(run, { dx: Math.random() * 2 - 1, dy: Math.random() * 2 - 1, fire: Math.random() < .6, mag: Math.random() < .01, roll: Math.random() < .01 });
    assert(run.px >= 10 && run.px <= E.W - 10 && run.cx >= 4 && run.cx <= E.W - 4, 'player or crosshair off screen');
    assert(Number.isFinite(run.score) && run.lives >= 0 && run.mags >= 0, 'bad counters');
    for (const e of run.enemies) assert(e.y >= E.BAND[0] && e.y <= E.BAND[1], 'enemy off the ground');
    if (run.state !== 'play') break;
  }
}

// 3. rules
let run = E.create(0, 'pro');
run.eb.push({ x0: 100, y0: 100, tx: 100, t: 10, dur: 75, x: 100, y: 110, r: 2 });
E.shotAt(run, 105, 112);
assert(run.eb[0].gone, 'an enemy shot under the crosshair is shot down');
run = E.create(3, 'pro');
const fort = run.build[0], hp = fort.hp;
E.explode(run, fort.x + 10, E.HZ - 10, 26, 25); E.shotAt(run, fort.x + 10, E.HZ - 10);
assert.strictEqual(fort.hp, hp, 'the fort takes no damage');
const score0 = run.score, lamp = run.lamps.find(l => l.bonus), head = Stages.lampHead(lamp.x);
E.shotAt(run, head.x + 4, head.y + 3);
assert(lamp.broken && run.score - score0 === Stages.LAMP.points && run.items.length === 1, 'a lamp gives points and its bonus');
for (const l of run.lamps) { const h = Stages.lampHead(l.x); if (!l.broken) E.shotAt(run, h.x + 4, h.y + 3); }
assert(run.lamps.every(l => l.broken), 'all lamps can be shot');
run = E.create(0, 'ninja'); run.events = [];
E.step(run, { dx: 0, dy: 0, mag: true });
assert(run.events.includes('say:magazine') && run.mags === E.TUNE.startMags - 1, 'throwing a magazine calls it out');
console.log('test ok');
