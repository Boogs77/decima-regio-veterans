/* Decima Regio Veterans: scenes, touch and keyboard controls, drawing, leaderboard and main loop. */
(() => {
'use strict';
const E = window.Engine, ST = window.Stages.STAGES, CH = window.Characters.CHARS, Board = window.Leaderboard, Sound = window.Sound;
const PF = window.PixelFont, Stages = window.Stages, Characters = window.Characters;
const W = E.W, H = E.H, HZ = E.HZ, LAST = ST.length;
const cv = document.getElementById('c'), nameInput = document.getElementById('name'), g = cv.getContext('2d');
const R = { rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } };
const rect = R.rect;
const txt = (s, x, y, c, sc = 1) => PF.text(R, s, x, y, c, sc);
const ctxt = (s, y, c, sc = 1, x0 = 0, w = W) => txt(s, x0 + (w - PF.width(s, sc)) / 2, y, c, sc);
const rnd = (a, b) => a + Math.random() * (b - a);

const store = {
  get(k, d) { try { const v = localStorage.getItem('drv.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('drv.' + k, JSON.stringify(v)); } catch (e) { /* the game works without storage */ } }
};
let lang = store.get('lang', 'it') === 'en' ? 'en' : 'it';
const TEXT = {
  it: { play: 'GIOCA', scores: 'CLASSIFICA', next: 'AVANTI', start: 'VIA!', back: 'MENU', who: 'SCEGLI IL PERSONAGGIO',
    weapon: 'ARMA', stage: 'STAGE', paused: 'PAUSA', resume: 'TOCCA PER CONTINUARE', clear: 'STAGE COMPLETATO!',
    nextStage: 'PROSSIMO', over: 'GAME OVER', won: 'MISSIONE COMPIUTA!', score: 'PUNTEGGIO', sign: 'FIRMA IL TUO PUNTEGGIO',
    save: 'SALVA', again: 'GIOCA ANCORA', best: 'I MIGLIORI', boardOnline: 'CLASSIFICA ONLINE', loading: 'CARICO...',
    offline: 'SENZA RETE: PUNTEGGI DEL TELEFONO', none: 'ANCORA NESSUN PUNTEGGIO', end: 'FINE',
    soundOn: 'SUONO SI', soundOff: 'SUONO NO', rotate: 'RUOTA IL TELEFONO', mags: 'CARICATORI', allLamps: 'TUTTE LE LUCI!',
    roll: 'R', life: 'VITA IN PIU!',
    howTouch: ['SINISTRA: TRASCINA IL DITO PER MIRARE', 'DESTRA: TIENI PREMUTO PER SPARARE', 'DUE COLPETTI VELOCI DI LATO: CAPRIOLA'],
    howKeys: 'PC: FRECCE, Z SPARA, X CARICATORE, C CAPRIOLA',
    story: [
      'LE BARENE DELLA LAGUNA. ABBATTI I CASONI E LA TORRETTA PER TROVARE ARMI.',
      'LA CAVA DI SABBIA. ESCAVATORE E CONTAINER NASCONDONO ARMI.',
      'NOTTE DI TORNEO SOTTO LA LUNA PIENA.',
      'IL FORTE RESTA IN PIEDI: SPARA ALLE LUCI DEI LAMPIONI PER I BONUS.',
      "L'ULTIMA NOTTE DAVANTI AL BAROSKI, TRA I BIDONI ACCESI."
    ] },
  en: { play: 'PLAY', scores: 'SCORES', next: 'NEXT', start: 'GO!', back: 'MENU', who: 'CHOOSE YOUR FIGHTER',
    weapon: 'WEAPON', stage: 'STAGE', paused: 'PAUSED', resume: 'TAP TO RESUME', clear: 'STAGE CLEAR!',
    nextStage: 'NEXT', over: 'GAME OVER', won: 'MISSION COMPLETE!', score: 'SCORE', sign: 'SIGN YOUR SCORE',
    save: 'SAVE', again: 'PLAY AGAIN', best: 'BEST PLAYERS', boardOnline: 'ONLINE LEADERBOARD', loading: 'LOADING...',
    offline: 'NO NETWORK: SCORES ON THIS PHONE', none: 'NO SCORE YET', end: 'END',
    soundOn: 'SOUND ON', soundOff: 'SOUND OFF', rotate: 'TURN YOUR PHONE', mags: 'MAGAZINES', allLamps: 'ALL THE LIGHTS!',
    roll: 'R', life: 'EXTRA LIFE!',
    howTouch: ['LEFT: DRAG TO AIM', 'RIGHT: HOLD TO FIRE', 'TWO QUICK FLICKS SIDEWAYS: ROLL'],
    howKeys: 'PC: ARROWS, Z FIRE, X MAGAZINE, C ROLL',
    story: [
      'THE SALT MARSHES OF THE LAGOON. BRING DOWN THE HUTS AND THE TOWER TO FIND WEAPONS.',
      'THE SAND QUARRY. THE DIGGER AND THE CONTAINER HIDE WEAPONS.',
      'A TOURNAMENT NIGHT UNDER THE FULL MOON.',
      'THE FORT STAYS STANDING: SHOOT THE STREET LIGHTS FOR BONUSES.',
      'THE LAST NIGHT OUTSIDE THE BAROSKI, AMONG THE BURNING BARRELS.'
    ] }
};
const t = k => TEXT[lang][k];
/* the magazine call is the game's signature: it stays in Italian in both languages */
const MAG_CALL = 'LANCIA IL CARICATORE';

let scene = null, btns = [], run = null, stage = 0, carry = {};
let hero = CH.some(c => c.id === store.get('hero')) ? store.get('hero') : CH[0].id;
Sound.setMuted(store.get('muted', false));
function toggleSound() { Sound.setMuted(!Sound.isMuted()); store.set('muted', Sound.isMuted()); Sound.play('select'); }
function setLang(l) { lang = l; store.set('lang', l); document.documentElement.lang = l; }

function box(x, y, w, h, fill, line = '#1a1418') { rect(line, x, y, w, h); rect(fill, x + 1, y + 1, w - 2, h - 2); }
function button(x, y, w, h, label, fn, fill = '#ffd040', tc = '#1a1418', sc = 1) {
  box(x, y, w, h, fill); ctxt(label, y + Math.floor((h - 5 * sc) / 2), tc, sc, x, w);
  btns.push({ x, y, w, h, fn });
}
function para(s, y, c, max = 70, lh = 8) { PF.wrap(s, max).forEach(l => { ctxt(l, y, c); y += lh; }); return y; }
function go(s) { hideName(); fingers.clear(); scene = s; s.enter && s.enter(); }
function backdrop(n, dim = .6) { ST[n].bg(rect, frameNo); for (const b of ST[n].builds) Stages.drawBuild(rect, ST[n], { ...b, max: b.hp }, frameNo); Stages.drawGround(rect, ST[n]); rect('rgba(10,8,14,' + dim + ')', 0, 0, W, H); }

/* ---------- leaderboard: online list cached on the phone, plus the phone's own scores ---------- */
function loadScores() { return store.get('scores', []).filter(s => s && typeof s.name === 'string'); }
function saveScore(row) { store.set('scores', loadScores().concat(row).sort((a, b) => b.score - a.score).slice(0, 10)); }
const top = {
  list: store.get('board', null), online: false, failed: false, asking: null,
  refresh(after) {
    if (!Board.online()) return;
    const ask = this.asking = Promise.resolve(after).then(() => Board.top())
      .then(list => { if (ask === this.asking) { this.list = list; this.online = true; this.failed = false; store.set('board', list); } })
      .catch(() => { if (ask === this.asking) this.failed = true; });
    return ask;
  },
  rows() {
    const local = loadScores();
    if (!this.list) return local;
    return this.list.concat(local.filter(l => !this.list.some(o => o.name === l.name && o.score === l.score)))
      .sort((a, b) => b.score - a.score).slice(0, 10);
  }
};
const stageLabel = n => n > LAST ? t('end') : 'ST' + (n || 1);
function scoreRows(list, x, y, w, count, gap, mine) {
  list.slice(0, count).forEach((s, i) => {
    const c = mine && s.name === mine.name && s.score === mine.score ? '#ffd040' : '#f0e8d8', pts = String(s.score), l = stageLabel(s.level);
    txt((i + 1) + '.', x, y + i * gap, c); txt(s.name, x + 12, y + i * gap, c);
    txt(l, x + w - 34 - PF.width(l), y + i * gap, '#7fc8c8'); txt(pts, x + w - PF.width(pts), y + i * gap, c);
  });
}

/* ---------- scenes ---------- */
const Title = {
  enter() { top.refresh(); },
  draw() {
    backdrop(3, .7);
    ctxt('DECIMA REGIO', 14, '#f0e8d8', 3, 0, 180);
    ctxt('VETERANS', 36, '#ffd040', 4, 0, 180);
    CH.forEach((c, i) => Characters.drawSprite(R, c, 'front', 30 + i * 32, 62));
    button(20, 100, 140, 20, t('play'), () => go(Heroes), '#ffd040', '#1a1418', 2);
    button(20, 126, 140, 16, t('scores'), () => go(Scores), '#7fc8c8');
    ['it', 'en'].forEach((l, i) => button(20 + i * 28, 150, 24, 12, l.toUpperCase(), () => setLang(l), lang === l ? '#ffd040' : '#a89a80'));
    button(80, 150, 80, 12, t(Sound.isMuted() ? 'soundOff' : 'soundOn'), toggleSound, Sound.isMuted() ? '#a89a80' : '#ffd040');
    box(190, 12, 122, 156, 'rgba(26,20,24,0.85)', '#ffd040');
    ctxt(t('best'), 18, '#ffd040', 1, 190, 122);
    const list = top.rows();
    if (!list.length) ctxt(t(Board.online() && !top.list && !top.failed ? 'loading' : 'none'), 60, '#f0e8d8', 1, 190, 122);
    scoreRows(list, 196, 32, 110, 10, 13);
    btns.push({ x: 190, y: 12, w: 122, h: 156, fn: () => go(Scores) });
  },
  key(k) { if (k === 'Enter' || k === ' ') go(Heroes); }
};

const Heroes = {
  draw() {
    rect('#1c1820', 0, 0, W, H);
    ctxt(t('who'), 6, '#ffd040');
    CH.forEach((c, i) => {
      const cx = i * 80 + 40, on = c.id === hero;
      if (on) { rect(frameNo % 30 < 15 ? '#ffd040' : '#c08020', cx - 22, 16, 44, 74); rect('#1c1820', cx - 20, 18, 40, 70); }
      Characters.drawSprite(R, c, 'front', cx - 16, 22, 2);
      ctxt(c.name[lang], 96, on ? '#fff' : '#888', 1, cx - 40, 80);
      btns.push({ x: cx - 40, y: 14, w: 80, h: 92, fn: () => { hero = c.id; store.set('hero', hero); Sound.play('select'); } });
    });
    const c = CH.find(c => c.id === hero);
    ctxt(c.desc[lang], 112, '#e0d0b0');
    ctxt(t('weapon') + ': ' + E.WEAPONS[c.start].name[lang], 124, '#7fe07f');
    button(110, 144, 100, 22, t('next'), newGame, '#ffd040', '#1a1418', 2);
    button(8, 150, 40, 14, t('back'), () => go(Title), '#a89a80');
  },
  key(k) {
    const i = CH.findIndex(c => c.id === hero), d = { ArrowLeft: -1, ArrowRight: 1 }[k];
    if (d) { hero = CH[(i + d + 4) % 4].id; Sound.play('select'); }
    if (k === 'Enter' || k === 'z' || k === ' ') { store.set('hero', hero); newGame(); }
  }
};

/* intro of a stage: name, one line of story, the controls */
const Intro = {
  enter() { this.t = 0; },
  update() { this.t++; },
  draw() {
    backdrop(stage, .82);
    ctxt(t('stage') + ' ' + (stage + 1), 12, '#f0e8d8');
    ctxt(ST[stage].name, 24, '#ffd040', 3);
    let y = para(t('story')[stage], 50, '#f0e8d8') + 8;
    for (const l of t('howTouch')) { ctxt(l, y, '#7fc8c8'); y += 9; }
    ctxt(MAG_CALL + ': X', y, '#ffd040'); y += 9;
    ctxt(t('howKeys'), y + 2, '#a89a80');
    if (this.t > 20) button(110, 148, 100, 22, t('start'), start, '#ffd040', '#1a1418', 2);
  },
  key(k) { if (this.t > 20 && (k === 'Enter' || k === ' ' || k === 'z')) start(); }
};
function newGame() { stage = 0; carry = {}; go(Intro); }
function start() { run = E.create(stage, hero, carry); Sound.play('start'); go(Play); }

/* ---------- controls: left half = touchpad aiming, right half = fire, buttons for magazine and roll ---------- */
const fingers = new Map(), keys = new Set(), hits = new Set();
const BTN = { mag: [258, 116, 30, 11], roll: [292, 96, 12, 11] };
const onBtn = (p, b) => Math.abs(p[0] - b[0]) < b[2] + 3 && Math.abs(p[1] - b[1]) < b[3] + 3;
/* touchpad: the crosshair moves as much as the finger, times the gain, a little more on fast moves */
const AIM = { gain: 1.6, boost: 0.08, maxBoost: 2.6 };
let usedTouch = false, pressed = {}, sideWas = 0, lastFlick = { dir: 0, at: -99 }, frameNo = 0;
/* double tap to the side = roll. Keyboard: the same arrow twice within ~0.3 s.
   Touch: two short flicks (quick touch moving sideways) in the same direction within ~0.4 s. */
function flick(dir) {
  if (lastFlick.dir === dir && frameNo - lastFlick.at < 25) { pressed.rollDir = dir; lastFlick = { dir: 0, at: -99 }; }
  else lastFlick = { dir, at: frameNo };
}
function readInput() {
  let dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
  let fire = keys.has('z') || keys.has('Z') || keys.has(' '), ax = 0, ay = 0, follow = false;
  for (const f of fingers.values()) {
    if (f.role === 'aim') {
      const mx = f.x - f.lx, my = f.y - f.ly, k = AIM.gain * Math.min(AIM.maxBoost, 1 + Math.hypot(mx, my) * AIM.boost);
      ax += mx * k; ay += my * k; f.lx = f.x; f.ly = f.y; follow = true;
    } else if (f.role === 'fire') fire = true;
  }
  const side = dx > .6 ? 1 : dx < -.6 ? -1 : 0;
  if (side && side !== sideWas) {
    if (lastFlick.dir === side && frameNo - lastFlick.at < 18) { pressed.rollDir = side; lastFlick = { dir: 0, at: -99 }; }
    else lastFlick = { dir: side, at: frameNo };
  }
  sideWas = side;
  const rollDir = pressed.rollDir || 0;
  const inp = { dx, dy, ax, ay, follow, fire, rollDir, mag: hits.has('x') || hits.has('X') || pressed.mag,
    roll: hits.has('c') || hits.has('C') || pressed.roll || !!rollDir };
  hits.clear(); pressed = {};
  return inp;
}

let paused = false;
const Play = {
  enter() { paused = false; },
  update() {
    if (paused) return;
    E.step(run, readInput());
    for (const e of run.events) {
      if (e === 'say:magazine') Sound.say('Lancia il caricatore!');
      else Sound.play(e);
    }
    run.events.length = 0;
    if (run.state !== 'play' && !this.wait) this.wait = 70;
    if (this.wait && --this.wait === 0) {
      carry = { score: run.score, lives: run.lives, mags: run.mags, nextLife: run.nextLife };
      go(run.state === 'over' ? Over : stage === LAST - 1 ? Victory : Cleared);
    }
  },
  draw() {
    drawWorld(run);
    drawHud(run);
    if (usedTouch && run.state === 'play') drawButtons();
    if (paused) {
      rect('rgba(0,0,0,0.6)', 0, 0, W, H); ctxt(t('paused'), 70, '#ffd040', 2); ctxt(t('resume'), 92, '#fff');
      btns.push({ x: 0, y: 0, w: W, h: H, fn: () => { paused = false; } });
    } else btns.push({ x: 0, y: 0, w: 40, h: 16, fn: () => { paused = true; } });
  },
  key(k) { if (k === 'Escape' || k === 'p' || k === 'P') paused = !paused; }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === Play) paused = true; });

const Cleared = {
  enter() { this.t = 0; },
  update() { this.t++; },
  draw() {
    backdrop(stage, .6);
    ctxt(t('clear'), 30, '#ffd040', 2);
    ctxt(ST[stage].name, 52, '#f0e8d8');
    ctxt(t('score'), 72, '#7fc8c8'); ctxt(String(carry.score), 82, '#fff', 3);
    ctxt(t('nextStage') + ': ' + ST[stage + 1].name, 112, '#ffd040');
    if (this.t > 40) {
      button(110, 130, 100, 20, t('next'), () => { stage++; go(Intro); }, '#ffd040', '#1a1418', 2);
      button(130, 156, 60, 14, t('back'), () => go(Title), '#a89a80');
    }
  },
  key(k) { if (this.t > 40 && k === 'Enter') { stage++; go(Intro); } }
};

/* ---------- end of the game: signature ---------- */
function showName() {
  nameInput.value = store.get('name', '');
  Object.assign(nameInput.style, { display: 'block', left: 100 / W * 100 + '%', top: 104 / H * 100 + '%',
    width: 120 / W * 100 + '%', height: 16 / H * 100 + '%', fontSize: Math.max(16, cv.getBoundingClientRect().height * 10 / H) + 'px' });
}
function hideName() { if (nameInput.style.display === 'block') nameInput.blur(); nameInput.style.display = 'none'; }
function sign() {
  const name = nameInput.value.trim().toUpperCase().slice(0, 10);
  if (!name) return nameInput.focus();
  store.set('name', name);
  const reached = scene === Victory ? LAST + 1 : stage + 1;
  const row = { name, score: carry.score || 0, level: reached, hero };
  saveScore(row);
  Scores.mine = row;
  // the list is read again after the new score has arrived
  Scores.pending = Board.online() ? Board.add(name, row.score, reached, hero).catch(() => {}) : null;
  go(Scores);
}
const final = (title, color) => ({
  enter() { this.t = 0; this.asked = false; },
  update() { this.t++; if (!this.asked && this.t > 40) { this.asked = true; showName(); } },
  draw() {
    backdrop(stage, .7);
    ctxt(t(title), 14, color, 3);
    ctxt(t('score') + ' ' + (carry.score || 0), 44, '#fff', 2);
    if (title === 'won') CH.forEach((c, i) => Characters.drawSprite(R, c, 'front', 104 + i * 30, 56));
    if (!this.asked) return;
    ctxt(t('sign'), 95, '#ffd040');
    button(110, 126, 100, 18, t('save'), sign, '#ffd040', '#1a1418', 2);
    button(60, 152, 96, 14, t('again'), () => go(Heroes), '#7fc8c8');
    button(164, 152, 96, 14, t('back'), () => go(Title), '#a89a80');
  }
});
const Over = final('over', '#ff4040');
const Victory = final('won', '#ffd040');

const Scores = {
  mine: null, pending: null,
  enter() { top.refresh(this.pending); this.pending = null; },
  draw() {
    backdrop(0, .75);
    ctxt(t('scores'), 8, '#ffd040', 2);
    const list = top.rows(), waiting = Board.online() && !top.list && !top.failed;
    box(60, 26, 200, 124, 'rgba(26,20,24,0.9)', '#ffd040');
    if (!list.length) ctxt(t(waiting ? 'loading' : 'none'), 70, '#f0e8d8');
    scoreRows(list, 68, 32, 184, 10, 11.6, this.mine);
    ctxt(t(top.online && !top.failed ? 'boardOnline' : Board.online() && !top.failed ? 'loading' : 'offline'), 154, '#7fc8c8');
    button(130, 163, 60, 14, t('back'), () => { this.mine = null; go(Title); }, '#ffd040');
  },
  key(k) { if (k === 'Escape' || k === 'Enter') go(Title); }
};

/* ---------- drawing the stage being played ---------- */
function drawSoldier(x, y, run2, tt, night) {
  const leg = (tt >> 3) & 1, c = night ? '#2e4424' : '#3c5a2a', d = night ? '#22341a' : '#2c4420';
  rect(c, x - 3, y - 12, 6, 7); rect(night ? '#b08868' : '#e0b088', x - 2, y - 15, 4, 3); rect(d, x - 3, y - 16, 6, 2);
  rect(run2 ? '#6a3a2a' : c, x - 3, y - 5, 2, 5 - leg); rect(run2 ? '#6a3a2a' : c, x + 1, y - 5, 2, 4 + leg);
  rect('#222', x + 2, y - 10, 5, 2);
}
function drawPlayer(r) {
  if (r.state === 'play' && r.inv > 0 && (r.inv >> 2) & 1) return;
  const ch = r.ch, x = Math.round(r.px), top = H - 32;
  if (r.roll > 0) { rect('#1a1418', x - 8, H - 15, 16, 12); rect(ch.ball, x - 7, H - 14, 14, 10); return; }
  Characters.drawSprite(R, ch, 'back', x - 8, top);
  /* raised arms and weapon, leaning towards the crosshair */
  const ax = Math.max(-1, Math.min(1, (r.cx - x) / 60)), big = !!E.WEAPONS[r.weapon].ammo;
  rect(ch.arm, x - 6 + ax * 2, top + 7, 3, 7); rect(ch.arm, x + 3 + ax * 2, top + 7, 3, 7);
  rect(ch.gun, x - 1 + ax * 5, top + (big ? -2 : 1), big ? 4 : 3, big ? 13 : 10);
}
/* a whole magazine flying end over end */
function drawMagazine(x, y, tt) {
  if ((tt >> 2) & 1) { rect('#1a1a1a', x - 4, y - 2, 8, 4); rect('#c8a040', x + 2, y - 1, 2, 2); }
  else { rect('#1a1a1a', x - 2, y - 4, 4, 8); rect('#c8a040', x - 1, y - 4, 2, 2); }
}
const ITEM_LABEL = { MG: 'M', SG: 'P', RL: 'L', GR: 'C' };
function drawItem(it) {
  if (it.t < 120 && (it.t >> 3) & 1) return;
  rect('#1a1418', it.x - 6, it.y - 6, 12, 12);
  rect(it.kind === 'GR' ? '#c8a040' : '#e8e8e8', it.x - 5, it.y - 5, 10, 10);
  txt(ITEM_LABEL[it.kind], it.x - 1, it.y - 2, '#1a1418');
}
function fxText(s) {
  if (s === 'allLamps') return t('allLamps') + ' +' + run.st.allLampsBonus;
  if (s === 'mags') return '+3 ' + t('mags');
  if (s.startsWith('weapon:')) return E.WEAPONS[s.slice(7)].name[lang] + '!';
  return s;
}
function drawWorld(r) {
  const st = r.st, night = st.night;
  g.save();
  if (r.shake) g.translate(rnd(-2, 2), rnd(-2, 2));
  st.bg(rect, r.t);
  for (const b of r.build) Stages.drawBuild(rect, st, b, r.t);
  Stages.drawGround(rect, st);
  if (st.after) st.after(rect, r.t);
  for (const l of r.lamps) Stages.drawLamp(rect, l.x, l.broken, r.t);
  for (const e of [...r.enemies].sort((a, b) => a.y - b.y)) drawSoldier(e.x, e.y, e.run, e.t, night);
  for (const it of r.items) drawItem(it);
  for (const f of r.fx) {
    if (f.k === 'body') rect(night ? '#2e4424' : '#3c5a2a', f.x - 6 + f.dir * (30 - f.t) * .2, f.y - 4, 12, 4);
    else if (f.k === 'spark') rect('#fff6a0', f.x - 1, f.y - 1, 3, 3);
    else if (f.k === 'block') { const s = 2 + (12 - f.t) * .6; rect('#fff', f.x - s, f.y, s * 2 + 1, 1); rect('#fff', f.x, f.y - s, 1, s * 2 + 1); rect('#ffe080', f.x - 1, f.y - 1, 3, 3); }
    else if (f.k === 'chip') rect('#d8c8a8', f.x - 1 + rnd(-2, 2), f.y + (8 - f.t), 2, 2);
    else if (f.k === 'debris') rect(st.rubble, f.x, f.y, 3, 3);
    else if (f.k === 'glass') rect(f.t % 6 < 3 ? '#fff6c0' : '#c8d8e8', f.x, f.y, 1, 1);
    else if (f.k === 'boom') { const s = (f.rad / 4) + (20 - f.t) * f.rad / 22; rect('#ffd040', f.x - s, f.y - s / 2, s * 2, s); rect('#ff7020', f.x - s / 2, f.y - s / 3, s, s * .66); }
    else if (f.k === 'rocket') { const k = 1 - f.t / 10; rect('#ffe080', f.x0 + (f.x1 - f.x0) * k - 1, f.y0 + (f.y1 - f.y0) * k - 1, 3, 3); }
  }
  for (const m of r.mag) { const k = m.t / 32; drawMagazine(m.x0 + (m.x1 - m.x0) * k, m.y0 + (m.y1 - m.y0) * k - Math.sin(k * Math.PI) * 40, m.t); }
  for (const b of r.eb) { rect('#ff3020', b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); rect('#ffe080', b.x - b.r / 2, b.y - b.r / 2, b.r, b.r); }
  drawPlayer(r);
  if (st.fg) st.fg(rect, r.t);
  const c = r.t % 20 < 10 ? '#fff' : '#ff4040', x = r.cx | 0, y = r.cy | 0;
  rect(c, x - 6, y, 4, 1); rect(c, x + 3, y, 4, 1); rect(c, x, y - 6, 1, 4); rect(c, x, y + 3, 1, 4);
  g.restore();
  for (const f of r.fx) if (f.k === 'text') { const s = fxText(f.s); txt(s, f.x - PF.width(s) / 2, f.y, '#fff'); }
  if (r.callout > 0) {
    const s = MAG_CALL + '!', w = PF.width(s, 2);
    rect('rgba(0,0,0,0.6)', (W - w) / 2 - 4, 40, w + 8, 16);
    ctxt(s, 44, r.callout % 10 < 5 ? '#ffd040' : '#fff', 2);
  }
  if (r.state === 'clear') { rect('rgba(0,0,0,0.5)', 0, 64, W, 30); ctxt(t('clear'), 72, '#fff', 2); }
  if (r.state === 'over') { rect('rgba(0,0,0,0.5)', 0, 64, W, 30); ctxt(t('over'), 72, '#ff4040', 2); }
}
function drawHud(r) {
  /* the stage name is always on screen */
  rect('rgba(0,0,0,0.55)', 0, 0, W, 16);
  ctxt((r.stage + 1) + ' - ' + r.st.name, 2, '#ffd040');
  txt(String(r.score), 3, 2, '#fff');
  for (let i = 0; i < Math.min(r.lives, 6); i++) rect(r.ch.ball, W - 8 - i * 7, 2, 5, 5);
  txt('ENEMY', 3, 9, '#fff');
  rect('#400', 25, 10, 120, 4); rect('#e03020', 25, 10, 120 * (1 - r.killed / r.goal), 4);
  const w = E.WEAPONS[r.weapon], bonus = !!w.ammo, wn = w.name[lang] + (bonus ? ' ' + r.ammo : '');
  txt(wn, 152, 9, bonus ? '#7fe07f' : '#aaa');
  for (let i = 0; i < Math.min(r.mags, 10); i++) { rect('#1a1a1a', W - 8 - i * 5, 9, 3, 6); rect('#c8a040', W - 8 - i * 5, 9, 3, 1); }
}
function drawButtons() {
  const [mx, my, mw, mh] = BTN.mag, [rx, ry, rw, rh] = BTN.roll;
  g.globalAlpha = .4; rect('#000', mx - mw, my - mh, mw * 2, mh * 2); rect('#000', rx - rw, ry - rh, rw * 2, rh * 2); g.globalAlpha = 1;
  PF.wrap(MAG_CALL, 12).forEach((s, i) => txt(s, mx - PF.width(s) / 2, my - 6 + i * 7, '#ffd040'));
  txt(t('roll'), rx - 1, ry - 2, '#fff');
  for (const f of fingers.values()) if (f.role === 'aim') { g.globalAlpha = .25; rect('#fff', f.x - 4, f.y - 4, 8, 8); g.globalAlpha = 1; }
}
/* phones that allow it (Android) go full screen and landscape at the first touch */
let triedFull = false;
function goFullScreen() {
  if (triedFull) return;
  triedFull = true;
  const el = document.documentElement;
  try {
    if (el.requestFullscreen && !document.fullscreenElement)
      el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
  } catch (e) { /* not supported: the game works in the page */ }
}

/* ---------- input ---------- */
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
addEventListener('pointerdown', e => {
  Sound.unlock();
  if (e.target === nameInput) return;   // let the phone open the keyboard
  e.preventDefault();
  const p = pos(e);
  if (e.pointerType === 'touch') { usedTouch = true; goFullScreen(); }
  const b = btns.find(b => p[0] >= b.x && p[0] < b.x + b.w && p[1] >= b.y && p[1] < b.y + b.h);
  if (b) { b.fn(); return; }
  if (scene !== Play) return;
  let role = p[0] < W / 2 ? 'aim' : 'fire';
  for (const k in BTN) if (onBtn(p, BTN[k])) role = k;
  if (role === 'mag' || role === 'roll') pressed[role] = true;
  fingers.set(e.pointerId, { role, ox: p[0], oy: p[1], x: p[0], y: p[1], lx: p[0], ly: p[1], at: frameNo });
}, { passive: false });
addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f) [f.x, f.y] = pos(e); });
const lift = e => {
  const f = fingers.get(e.pointerId);
  /* a short touch that moved sideways is a flick: two in the same direction make a roll */
  if (f && f.role === 'aim' && frameNo - f.at < 15 && Math.abs(f.x - f.ox) > 10 && Math.abs(f.x - f.ox) > Math.abs(f.y - f.oy) * 1.5) flick(Math.sign(f.x - f.ox));
  fingers.delete(e.pointerId);
};
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
addEventListener('blur', () => { fingers.clear(); keys.clear(); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  Sound.unlock();
  if (e.target === nameInput) { if (e.key === 'Enter') sign(); return; }
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  if (!e.repeat) { keys.add(e.key); hits.add(e.key); scene.key && scene.key(e.key); }
});
addEventListener('keyup', e => keys.delete(e.key));

/* ---------- loop: fixed 60 steps per second ---------- */
let last = 0, acc = 0;
function frame(now) {
  acc += Math.min(100, now - last || 0); last = now;
  while (acc >= 1000 / 60) { frameNo++; scene.update && scene.update(); acc -= 1000 / 60; }
  btns = [];
  scene.draw();
  if (innerHeight > innerWidth) { rect('rgba(0,0,0,.88)', 0, 0, W, H); ctxt(t('rotate'), 84, '#fff', 2); }
  requestAnimationFrame(frame);
}
document.documentElement.lang = lang;
// ?scene=heroes|intro|play|scores|over|won&stage=1..5 opens a screen directly, for tests and screenshots
const q = new URLSearchParams(location.search), wanted = q.get('scene');
if (q.get('stage')) stage = Math.max(0, Math.min(LAST - 1, Number(q.get('stage')) - 1));
if (wanted === 'play') start();
else if (wanted === 'over' || wanted === 'won') { carry = { score: 12345 }; if (wanted === 'won') stage = LAST - 1; go(wanted === 'over' ? Over : Victory); }
else go({ heroes: Heroes, intro: Intro, scores: Scores }[wanted] || Title);
requestAnimationFrame(frame);
// exposed for the flow test
window.DRV = { get run() { return run; }, get scene() { return scene; }, scenes: { Title, Heroes, Intro, Play, Cleared, Over, Victory, Scores } };
})();
