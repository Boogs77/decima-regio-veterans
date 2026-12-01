/* Short synthesized sounds (Web Audio, no audio files) and the spoken "Lancia il caricatore!". */
(function (root) {
'use strict';
// each sound is a list of notes: [frequency, start, duration, wave, volume]; wave 'noise' = white noise
const SOUNDS = {
  shot: [[220, 0, .04, 'square', .05], [0, 0, .04, 'noise', .05]],
  mg: [[180, 0, .03, 'square', .04], [0, 0, .03, 'noise', .04]],
  shotgun: [[0, 0, .16, 'noise', .12], [110, 0, .08, 'square', .06]],
  rocket: [[0, 0, .25, 'noise', .07], [300, 0, .2, 'sawtooth', .04]],
  boom: [[0, 0, .45, 'noise', .16], [70, 0, .35, 'sine', .2]],
  crumble: [[0, 0, .7, 'noise', .14], [55, 0, .6, 'sine', .2]],
  enemy: [[160, 0, .06, 'square', .03]],
  glass: [[2200, 0, .05, 'square', .04], [0, 0, .12, 'noise', .07], [1700, .05, .08, 'square', .03]],
  block: [[1400, 0, .05, 'square', .05], [900, .04, .06, 'square', .04]],
  down: [[260, 0, .05, 'square', .03], [130, .04, .08, 'square', .03]],
  roll: [[200, 0, .08, 'triangle', .06]],
  life: [[784, 0, .08], [988, .08, .08], [1319, .16, .2]],
  hit: [[400, 0, .1, 'sawtooth', .08], [200, .08, .2, 'sawtooth', .08]],
  item: [[523, 0, .07], [784, .07, .07], [1047, .14, .14]],
  throw: [[300, 0, .06], [500, .05, .08]],
  select: [[660, 0, .05]],
  start: [[523, 0, .08], [784, .08, .12]],
  clear: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .3]],
  over: [[392, 0, .18], [330, .18, .18], [262, .36, .4]]
};
let ctx = null, noise = null, muted = false, voice = null;

/* browsers allow audio only after a tap or a key: call this from the first input event */
function unlock() {
  const AC = root.AudioContext || root.webkitAudioContext;
  if (AC) try {
    if (!ctx) {
      ctx = new AC();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
  pickVoice();
}
function play(name) {
  if (muted || !ctx || !SOUNDS[name]) return;
  for (const [f, at, len, wave = 'square', vol = .06] of SOUNDS[name]) {
    const t = ctx.currentTime + at, v = ctx.createGain();
    let src;
    if (wave == 'noise') { src = ctx.createBufferSource(); src.buffer = noise; }
    else { src = ctx.createOscillator(); src.type = wave; src.frequency.setValueAtTime(f, t); src.frequency.exponentialRampToValueAtTime(Math.max(30, f * .6), t + len); }
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    src.connect(v); v.connect(ctx.destination);
    src.start(t); src.stop(t + len);
  }
}

/* speech: prefer an Italian voice installed on the device, then any Italian one */
function pickVoice() {
  if (!('speechSynthesis' in root)) return;
  const all = root.speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('it'));
  voice = all.find(v => v.localService) || all[0] || null;
}
if ('speechSynthesis' in root) { pickVoice(); root.speechSynthesis.addEventListener('voiceschanged', pickVoice); }
function say(text) {
  if (muted || !('speechSynthesis' in root)) return;
  try {
    const s = root.speechSynthesis;
    if (s.speaking || s.pending) s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT'; u.rate = 1.15; u.volume = 1;
    if (voice) u.voice = voice;
    s.speak(u);
  } catch (e) {}
}

root.Sound = { SOUNDS, unlock, play, say, setMuted: m => { muted = !!m; }, isMuted: () => muted };
})(typeof window != 'undefined' ? window : globalThis);
