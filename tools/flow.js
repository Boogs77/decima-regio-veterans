/* Runs the whole game with a fake page: menu, character select, the five stages, signature and leaderboard. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const handlers = {}, saved = {};
let next = null, now = 0;
const nameInput = { style: {}, value: '', focus() {}, blur() {} };
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
const sandbox = {
  console, Math, URLSearchParams, Promise, setTimeout, innerWidth: 800, innerHeight: 450,
  location: { search: '' },
  document: {
    documentElement: {}, hidden: false, addEventListener() {},
    getElementById: id => id === 'name' ? nameInput : { width: 320, height: 180, getContext: () => ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }) }
  },
  localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } },
  addEventListener: (type, fn) => { handlers[type] = fn; },
  requestAnimationFrame: fn => { next = fn; }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const load = f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sandbox);
['pixel-font.js', 'characters.js', 'stages.js', 'engine.js', 'leaderboard.js', 'sound.js'].forEach(load);
sandbox.LEADERBOARD_CONFIG = {};   // offline: scores stay on the phone
const played = new Set(), said = [];
sandbox.Sound.play = name => { assert(sandbox.Sound.SOUNDS[name], 'unknown sound ' + name); played.add(name); };
sandbox.Sound.say = s => said.push(s);
load('game.js');
const G = sandbox.DRV, S = G.scenes;

const wait = seconds => { for (let i = 0; i < seconds * 60; i++) next(now += 1000 / 60); };
const ev = (type, x, y, id = 1, pointerType = 'touch') => handlers[type]({ clientX: x, clientY: y, pointerId: id, pointerType, preventDefault() {} });
const tap = (x, y) => { ev('pointerdown', x, y, 9); ev('pointerup', x, y, 9); wait(.1); };
const key = k => { handlers.keydown({ key: k, preventDefault() {}, target: null }); handlers.keyup({ key: k }); wait(.05); };

wait(.1);
assert.strictEqual(G.scene, S.Title);
tap(90, 110);                         // play
assert.strictEqual(G.scene, S.Heroes);
tap(280, 60);                         // the warrior
tap(160, 155);                        // next
assert.strictEqual(G.scene, S.Intro);
wait(.5); tap(160, 159);              // go
assert.strictEqual(G.scene, S.Play);
assert.strictEqual(G.run.ch.id, 'warrior');
assert.strictEqual(G.run.weapon, 'DP', 'the warrior starts with twin pistols');

// touch: the left half moves player and crosshair, the right half fires, the magazine button throws
const px = G.run.px, cx = G.run.cx;
ev('pointerdown', 80, 120, 1); ev('pointermove', 100, 120, 1); wait(.4);
assert(G.run.px > px + 5 && G.run.cx > cx + 10, 'aiming with the finger does not move crosshair and player');
ev('pointerdown', 200, 150, 2); const px2 = G.run.px; wait(.3);
assert(Math.abs(G.run.px - px2) < .01, 'the player must stand still while firing');
ev('pointerup', 200, 150, 2); ev('pointerup', 100, 120, 1); wait(.1);
// two quick flicks to the right make a roll
const swipe = (id, x) => { ev('pointerdown', x, 120, id); wait(.03); ev('pointermove', x + 20, 120, id); wait(.03); ev('pointerup', x + 20, 120, id); wait(.05); };
swipe(4, 40); swipe(5, 40);
assert(G.run.roll > 0 && G.run.rollDir === 1, 'two flicks to the right do not roll');
wait(.5);
const mags = G.run.mags; tap(258, 116);
assert.strictEqual(G.run.mags, mags - 1, 'the magazine button does not throw');
assert.deepStrictEqual(said, ['Lancia il caricatore!'], 'the magazine throw is not called out');

// pause from the top-left corner
tap(10, 5); assert(G.scene === S.Play); const t0 = G.run.t; wait(.3); assert.strictEqual(G.run.t, t0, 'pause does not stop the game');
tap(160, 90); wait(.8); assert(G.run.t > t0, 'cannot resume');

// play the five stages, finishing each one by hand
for (let n = 0; n < 5; n++) {
  assert.strictEqual(G.run.stage, n);
  G.run.killed = G.run.goal - 1; G.run.enemies = []; G.run.eb = []; G.run.inv = 999;
  G.run.enemies.push({ x: 160, y: 120, tx: 160, t: 0, fireT: 999 });
  G.run.cx = 160; G.run.cy = 112;
  ev('pointerdown', 250, 160, 3); wait(.3); ev('pointerup', 250, 160, 3);
  wait(1.5);
  if (n < 4) {
    assert.strictEqual(G.scene, S.Cleared, 'stage ' + (n + 1) + ' not cleared');
    wait(1); tap(160, 140); wait(.5); tap(160, 159);
  }
}
assert.strictEqual(G.scene, S.Victory, 'the game does not end after stage 5');
wait(1);
assert.strictEqual(nameInput.style.display, 'block', 'the name box does not appear');
nameInput.value = 'tester'; tap(160, 135);
assert.strictEqual(G.scene, S.Scores);
const board = JSON.parse(saved['drv.scores']);
assert.strictEqual(board[0].name, 'TESTER'); assert.strictEqual(board[0].level, 6); assert.strictEqual(board[0].hero, 'warrior');
tap(160, 170); assert.strictEqual(G.scene, S.Title);

// game over path with the keyboard
key('Enter'); key('Enter'); wait(.5); key('Enter');
assert.strictEqual(G.scene, S.Play);
G.run.lives = 1; G.run.inv = 0; G.run.eb.push({ x0: G.run.px, y0: 100, tx: G.run.px, t: 74, dur: 75, x: G.run.px, y: 150, r: 3 });
wait(2);
assert.strictEqual(G.scene, S.Over, 'no game over');
for (const s of ['shot', 'throw', 'boom', 'clear', 'hit', 'over', 'start']) assert(played.has(s), 'sound never played: ' + s);
console.log('flow ok');
