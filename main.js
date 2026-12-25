import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { buildRoll } from "./bench.js";
import { buildParty } from "./party.js";
import { buildGifts } from "./gifts.js";
import { buildRoom, roomEnv, throughWindow, windowLight, AO, WALL } from "./room.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

/* ============================================================
   TIMELINE  (all times are "scroll seconds"; the page is 84 long)
   ============================================================ */
const END = 84;
const OPEN = 0.85;                                   // where the film rests at the top of the page, with the first line up
const REST = [OPEN, 4.4, 9.8, 15.2, 21.2, 28.9, 35.6, 39.4, 42.0, 44.9, 47.7, 50.8, 55.6, 63.2, 65.9, 70.4, 74.8, END];   // where the arrow keys stop, one per shot
const STARTS = [0, 1.5, 7, 12.5, 18, 24.5, 33, 36.4, 40, 42.7, 45.5, 48.3, 51.6, 58.2, 63.3, 66.6, 71.7, 77.7], LAST = REST.length - 1;
const CARD = 16;                                     // index of the title card shot

/* camera: t, position, look-at, phone distance multiplier */
const CAM = [
  [ 0.0, [-1.30, .170, 2.00], [-.50, .63, .10], 1.15],
  [ 1.5, [-1.29, .166, 1.72], [-.58, .52, .05], 1.15],
  [ 2.9, [-1.10, .152,  .90], [-.86, .12,  .00], 1.1],
  [ 4.2, [ -.98, .146,  .56], [-.89, .055, .00], 1.1],
  [ 5.8, [ -.88, .142,  .52], [-.87, .050, .00], 1.1],
  [ 7.6, [ -.66, .138,  .56], [-.62, .045, .00], 1.1],
  [ 9.2, [ -.54, .150,  .49], [-.47, .022, .02], 1.15],
  [11.0, [ -.43, .152,  .47], [-.45, .020, .02], 1.15],
  [12.9, [ -.22, .142,  .54], [-.17, .035, .02], 1.1],
  [14.6, [ -.13, .150,  .49], [-.07, .026, .02], 1.1],
  [16.4, [ -.03, .152,  .47], [-.05, .026, .02], 1.1],
  [18.4, [  .20, .152,  .64], [ .27, .045, .00], 1.2],
  [20.2, [  .36, .156,  .80], [ .42, .055, .00], 1.32],
  [22.6, [  .50, .162,  .80], [ .47, .055, .00], 1.32],
  [24.5, [  .66, .210,  .80], [ .50, .050, .00], 1.25],
  [26.0, [  .88, .560,  .68], [ .48, .020, -.05], 1.1],
  [27.4, [ 1.04, 1.13,  .28], [ .46, .000, -.12], 1],
  [28.6, [ 1.02, 1.36, -.32], [ .46, .000, -.12], 1],
  [29.8, [  .84, 1.00, -.88], [ .50, .000, -.08], 1],
  [31.2, [  .52, .480, -1.22], [ .52, .010, -.06], 1],
  [32.6, [  .06, .320, -1.25], [ .30, -.08, -.40], 1],
  [33.9, [ -.36, .260, -1.02], [-.02, -.13, -.70], 1],
  [35.0, [ -.33, .165,  -.80], [-.09, -.13, -.685], 1],
  [36.4, [ -.292, .152, -.70], [-.090, -.135, -.685], 1],
  [39.6, [ -.284, .148, -.692], [-.088, -.135, -.685], 1],
  [42.6, [ -.292, .132, -.672], [-.086, -.135, -.680], 1],
  [45.4, [ -.300, .122, -.684], [-.086, -.135, -.680], 1],
  [48.2, [ -.302, .112, -.700], [-.084, -.135, -.680], 1],
  [51.0, [ -.312, .070, -.760], [-.074, -.133, -.675], 1],
  [52.8, [ -.300, .000, -.880], [-.060, -.128, -.665], 1],
  [55.4, [ -.280, .000, -.900], [-.040, -.122, -.665], 1],
  [58.6, [ -.310, .070, -.780], [-.040, -.128, -.680], 1],
  [62.8, [ -.300, .098, -.740], [-.045, -.128, -.685], 1],
  [65.0, [ -.262, .165, -.690], [-.062, -.135, -.680], 1],
  [66.5, [ -.300, .220,  -.560], [-.050, -.10, -.76], 1],
  [67.8, [ -.33, .320,  -.02], [-.10, .02, -1.10], 1.1],
  [69.6, [ -.27, .340,   .24], [-.36, .10, -1.56], 1.3],
  [72.0, [ -.20, .350,   .36], [-.28, .02, -1.56], 1.3],
  [73.8, [  .00, .390,   .66], [ .00, -.88, -1.56], .98],
  [76.5, [  .00, .395,   .72], [ .00, -.88, -1.56], .98],
  [77.9, [  .00, .430,  1.20], [ .00, -.42, -1.30], 1.1],
  [79.4, [ -.08, .300, 1.22], [-.16, .150, .00], 1],
  [81.5, [ -.16, .250, 1.10], [-.19, .135, .00], 1],
  [84.0, [ -.19, .225, 1.04], [-.20, .130, .00], 1],
];
/* what is in focus */
const FOCUS = [
  [ 0.0, [0, 1.05, .20]], [1.4, [0, 1.05, .20]], [3.2, [-.78, .05, 0]], [6.2, [-.78, .05, 0]],
  [ 8.4, [-.36, .01, .03]], [11.8, [-.36, .01, .03]], [14.0, [.04, .03, .02]], [17.2, [.04, .03, .02]],
  [19.6, [.59, .05, -.05]], [25.6, [.59, .05, -.05]], [29.4, [.30, -.14, -.62]], [32.4, [-.05, -.13, -.63]],
  [34.6, [-.09, -.125, -.63]], [51.6, [-.08, -.12, -.63]], [55.6, [-.035, -.11, -.63]], [65.8, [-.05, -.12, -.63]], [69.0, [0, .1, -1.55]], [77.6, [0, .1, -1.55]], [79.2, [.04, .14, .08]], [84, [.04, .14, .08]],
];
/* ============================================================
   SMALL TOOLS
   ============================================================ */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEV = location.hash === "#dev";
const PHONE = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;      // smaller chip, smaller screen: spend less on each frame
let seed = 11;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const aside = f => { const s = seed, r = f(); seed = s; return r; };        // chance for the room, without disturbing anyone else's
const V = a => new THREE.Vector3(...a);
const C = h => new THREE.Color(h);
const COL = { sky: "#bfe6f8", hinoki: "#f7e4c3", shade: "#dfc190", lamp: "#fff0c9", coral: "#ff7a5c", blush: "#ffc4cb", leaf: "#2f9d70", butter: "#ffd65c" };

/* value noise, one and two dimensional */
const table = new Float32Array(65536); for (let i = 0; i < 65536; i++) table[i] = rnd();
const n1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(table[i & 65535], table[(i + 1) & 65535], u); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const h = (a, b) => table[(a * 157 + b * 7919) & 65535]; return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };

/* ============================================================
   THE WORDS
   ============================================================ */
const lines = $$(".line").map(el => ({ el, from: +el.dataset.in, to: +el.dataset.out }));
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/); el.textContent = "";
  words.forEach((w, i) => { if (i) el.append(" "); const o = document.createElement("span"), s = document.createElement("span");
    o.className = "w"; s.textContent = w; o.style.setProperty("--i", i); o.append(s); el.append(o); });
}
lines.forEach(l => { if (l.el.tagName === "P") splitWords(l.el); });
$$(".what").forEach(splitWords); splitWords($("#card h1")); $$(".sign p").forEach(splitWords);
$$("#card .rise").forEach((el, i) => el.style.setProperty("--d", (i ? 520 + i * 120 : 0) + "ms"));

let showing = null, clearedAt = -1e9;
function words(t, now) {
  const want = lines.find(l => t >= l.from && t < l.to) || null;
  if (want === showing) return;
  if (showing) { showing.el.classList.remove("on"); $("#scrim").classList.remove("on"); showing = null; clearedAt = now; return; }
  if (now - clearedAt < 480) return;                 // one line at a time, even on a hard flick
  showing = want; want.el.classList.add("on");
  $("#scrim").classList.toggle("on", want.el.id !== "card" && !want.el.classList.contains("sign"));   // the title has its own green, and the ending needs none
}

/* ============================================================
   SOUND
   ============================================================ */
const sound = {
  on: true, ac: null, out: null, played: {},
  start() {
    if (this.ac) return;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const ac = this.ac, sr = ac.sampleRate; ac.resume?.().catch(() => {});
    this.out = ac.createGain(); this.out.gain.value = this.on ? 1 : 0; { const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; c.release.value = .3; const lv = ac.createGain(); lv.gain.value = .8; this.out.connect(c).connect(lv).connect(ac.destination); }
    const len = sr * 6, buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
    for (let i = 0; i < sr * .5; i++) { const k = i / (sr * .5); d[i] = d[i] * k + d[len - (sr * .5 | 0) + i] * (1 - k); }   // seamless loop
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(); src.buffer = buf; src.loop = true; src.loopEnd = 5.5;
    lp.type = "lowpass"; lp.frequency.value = 420; this.room = ac.createGain(); this.room.gain.value = 0;
    src.connect(lp).connect(this.room).connect(this.out); src.start();
    const bus = (v, wet, to = this.out) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); if (wet) { const s = ac.createGain(); s.gain.value = wet; g.connect(s).connect(this.verb); } return g; };
    this.verb = this.room2(ac); this.verb.connect(this.out); const sway = ac.createStereoPanner?.(), lfo = ac.createOscillator(), wide = ac.createGain(); let to = this.out; if (sway) { lfo.frequency.value = .11; wide.gain.value = .14; lfo.connect(wide).connect(sway.pan); lfo.start(); sway.connect(this.out); to = sway; }
    this.keys = bus(0, .42, to); this.strings = {}; for (let m = 50; m < 85; m++) this.strings[m] = this.string(ac, m); this.bassOut = bus(0, 0); this.groove = bus(0, .35); this.lead = bus(0, 1.3); this.at = ac.currentTime + .3; this.step = 0; this.marks = [];
    this.hiss = ac.createBuffer(1, sr * .5, sr); { const x = this.hiss.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  },
  set(on) {
    this.on = on;
    $$(".sound").forEach(b => { b.lastElementChild.textContent = on ? "Sound on" : "Sound off"; b.setAttribute("aria-pressed", on); });
    if (this.ac) { this.ac.resume?.().catch(() => {}); this.out.gain.setTargetAtTime(on ? 1 : 0, this.ac.currentTime, .12); }
  },
  tick() {
    if (!this.ac) return; const ac = this.ac, t = ac.currentTime + .38;
    [[0, .05], [.031, .025], [.09, .012]].forEach(([dt, v]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = 2600 - dt * 6000;
      g.gain.setValueAtTime(v, t + dt); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .014); o.connect(g).connect(this.out); o.start(t + dt); o.stop(t + dt + .02); });
  },
  /* a soft bossa nova: nylon guitar, upright bass, a shaker and a rim click, a breathy flute over the top. Eight chords, sixteen steps each, played straight.
     It strolls at 54 through the story and eases up to 58 before he appears, which is half the speed he dances, so he lands on it. */
  BPM: 116, pace: 54, at: 0, step: 0, marks: [],
  beat(time) {
    if (!this.ac || this.ac.state !== "running" || !this.marks.length) return time * this.BPM / 60;
    const now = this.ac.currentTime; let m = this.marks[0]; for (const k of this.marks) if (k.at <= now) m = k; return (m.step + (now - m.at) / m.six) / 2;
  },
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  room2(ac) {                                        // a warm, dark room for it to ring in
    const n = ac.sampleRate * 2.4 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * mix(.45, .06, k); x[i] = lp * Math.pow(1 - k, 2.6) * Math.min(1, i / 400); } }
    const v = ac.createConvolver(); v.buffer = b; return v;
  },
  string(ac, m) {                                    // one plucked nylon string: a soft burst going round and round, losing its edge each time
    const sr = ac.sampleRate, f = this.hz(m), N = Math.floor(sr / f - .5), len = sr * 2.4 | 0, b = ac.createBuffer(1, len, sr), x = b.getChannelData(0), rho = Math.pow(10, -3 / (f * mix(3.4, 1.7, (m - 50) / 35))), ex = new Float32Array(N); let lp = 0, avg = 0, pk = 0;
    for (let i = 0; i < N * 2; i++) { lp += ((Math.random() * 2 - 1) - lp) * .30; ex[i % N] = lp; } const near = N * .22 | 0, ex2 = ex.map((v, i) => v - ex[(i + N - near) % N] * .8); for (const v of ex2) avg += v / N;
    for (let i = 0; i < len; i++) { x[i] = i < N ? ex2[i] - avg : rho * .5 * (x[i - N] + (i > N ? x[i - N - 1] : 0)); }
    for (let i = 0; i < len; i++) { x[i] *= Math.min(1, i / 60) * Math.min(1, (len - i) / 3000); pk = Math.max(pk, Math.abs(x[i])); } for (let i = 0; i < len; i++) x[i] /= pk; return { b, rate: f * (N + .5) / sr };
  },
  pluck(m, t, v, d) { const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(), k = this.strings[m]; s.buffer = k.b; s.playbackRate.value = k.rate; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .09); s.connect(g).connect(this.keys); s.start(t); s.stop(t + d + .1); },
  keysNote(m, t, v, d) {                             // electric piano: a sine bent by another sine, with a little bell at the front
    const ac = this.ac, f = this.hz(m), o = ac.createOscillator(), mod = ac.createOscillator(), idx = ac.createGain(), g = ac.createGain(), bell = ac.createOscillator(), bg = ac.createGain();
    o.frequency.value = f; mod.frequency.value = f * 1.002; idx.gain.setValueAtTime(f * (.9 + v * 5), t); idx.gain.exponentialRampToValueAtTime(f * .12, t + d * .6); mod.connect(idx).connect(o.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(v * .45, t + d * .45); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    bell.frequency.value = f * 7; bg.gain.setValueAtTime(v * .10, t); bg.gain.exponentialRampToValueAtTime(.0001, t + .16); bell.connect(bg).connect(this.keys); o.connect(g).connect(this.keys); for (const q of [o, mod, bell]) { q.start(t); q.stop(t + d + .05); }
  },
  bassNote(m, t, d, v = .34, from = 0) {              // upright bass: a finger pulls the string, the wood keeps ringing
    const ac = this.ac, g = ac.createGain(), lp = ac.createBiquadFilter(), f = this.hz(m); lp.type = "lowpass"; lp.Q.value = 1.1; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(420, t + .25);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .010); g.gain.exponentialRampToValueAtTime(v * .42, t + d * .55); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    [["sine", 1], ["triangle", .95]].forEach(([type, k]) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; a.gain.value = k; o.frequency.setValueAtTime(from ? this.hz(m + from) : f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + (from ? .12 : .05)); o.connect(a).connect(lp); o.start(t); o.stop(t + d + .03); });
    lp.connect(g).connect(this.bassOut); this.hush(t, v * .10, 1300, .025, this.bassOut);
  },
  hush(t, v, f, d, out, type = "bandpass", q0 = .9) { const ac = this.ac, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.hiss; q.type = type; q.frequency.value = f; q.Q.value = q0; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q).connect(g).connect(out); s.start(t, Math.random() * .3, d + .02); },
  brush(t, v, d) {                                   // a wire brush drawn round the drum
    const ac = this.ac, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.hiss; s.loop = true; q.type = "bandpass"; q.Q.value = .6; q.frequency.setValueAtTime(2600, t); q.frequency.linearRampToValueAtTime(4600, t + d * .6); q.frequency.linearRampToValueAtTime(2900, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .55); g.gain.linearRampToValueAtTime(.0001, t + d); s.connect(q).connect(g).connect(this.groove); s.start(t, Math.random() * .3); s.stop(t + d + .02);
  },
  sing(m, t, d, v, from = 0) {                       // a low, breathy flute: nearly a pure tone, a little air, vibrato only once the note has settled
    const ac = this.ac, f = this.hz(m), g = ac.createGain(), vib = ac.createOscillator(), dep = ac.createGain(), all = [vib]; vib.frequency.value = 4.8; dep.gain.setValueAtTime(0, t); dep.gain.setValueAtTime(0, t + Math.min(.35, d * .45)); dep.gain.linearRampToValueAtTime(f * .006, t + d * .9); vib.connect(dep);
    [[1, 1], [2, .16], [3, .05]].forEach(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); q.gain.value = a; o.frequency.setValueAtTime(this.hz(m + from) * k, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .07); dep.connect(o.frequency); o.connect(q).connect(g); all.push(o); });
    const air = ac.createBufferSource(), bp = ac.createBiquadFilter(), ag = ac.createGain(); air.buffer = this.hiss; air.loop = true; bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 1.6; ag.gain.setValueAtTime(.30, t); ag.gain.linearRampToValueAtTime(.09, t + .12); air.connect(bp).connect(ag).connect(g); all.push(air);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .055); g.gain.linearRampToValueAtTime(v * .82, t + d * .7); g.gain.linearRampToValueAtTime(.0001, t + d); g.connect(this.lead); for (const q of all) { q.start(t); q.stop(t + d + .03); }
  },
  play(ahead = .22) {
    const ac = this.ac; let six = 15 / this.pace; if (this.at < ac.currentTime - .2) { const n = Math.ceil((ac.currentTime - this.at) / six); this.step += n; this.at += n * six; }
    const BARS = [{ b: 38, c: [53, 57, 60, 64] }, { b: 43, c: [53, 59, 64, 69] }, { b: 36, c: [52, 59, 62, 67] }, { b: 33, c: [55, 61, 65, 70] },      // Dm9, G13, Cmaj9, A7 altered
      { b: 41, c: [52, 57, 60, 67] }, { b: 41, c: [53, 56, 62, 67] }, { b: 40, c: [55, 59, 62, 66] }, { b: 33, c: [55, 58, 61, 64] }];                  // Fmaj9, Fm6/9, Em9, A7b9
    const FLUTE = [[[3, 69, 2.8, 0], [6, 72, 3.6, 0], [10, 76, 6.5, -1]], [[3, 76, 2.6, 0], [6, 74, 3.6, 0], [10, 71, 6.5, 0]], [[2, 67, 3.6, 0], [6, 71, 3.6, 0], [10, 74, 9, -1]], [[6, 73, 3.4, 0], [10, 77, 2.8, -1], [13, 76, 5, 0]],
      [[3, 76, 2.8, 0], [6, 79, 3.6, -1], [10, 76, 6.5, 0]], [[3, 74, 2.6, 0], [6, 80, 3.8, -1], [10, 79, 2.8, 0], [13, 77, 3.8, 0]], [[2, 76, 3.6, 0], [6, 74, 3.4, 0], [10, 71, 9, 0]], []];
    const CLAVE = [0, 3, 6, 10, 13], HELD = { 0: 2.6, 3: 2.6, 6: 3.4, 10: 2.6, 13: 2.6 };
    while (this.at < ac.currentTime + ahead) {
      six = 15 / this.pace; const s = this.step, e = s % 16, n = (s >> 4) % 8, { b, c } = BARS[n], next = BARS[(n + 1) % 8], on = this.at, t = on + (e % 2 ? .07 * six : 0) + .004, soft = .88 + Math.random() * .24;
      this.marks.push({ at: on, step: s, six }); if (this.marks.length > 12) this.marks.shift();
      if (CLAVE.includes(e)) c.forEach((m, i) => this.pluck(m, t + i * (e ? .005 : .016), (e ? .150 : .175) * soft * (1 - i * .06), six * HELD[e]));                 // the guitar, on the pattern the whole style hangs from
      if (n === 7) { const k = [7, 8, 9, 11, 12, 14, 15].indexOf(e); if (k >= 0) this.pluck([76, 73, 70, 67, 70, 73, 74][k], t, .17 * soft, six * 2.2); }              // and a run of its own while the flute breathes
      if (e === 0) c.slice(1).forEach((m, i) => this.keysNote(m, t + i * .02, .016 * soft, six * 14));                                                               // electric piano, far back
      const h = e % 8, low = b > 38 ? b - 5 : b + 7; if (h === 0) this.bassNote(b, t, six * 3, .34); if (h === 3) this.bassNote(b, t, six * 1.1, .20); if (h === 4) this.bassNote(low, t, six * 3, .32); if (h === 7) this.bassNote(e === 15 ? next.b + (next.b > b ? -1 : 1) : low, t, six * 1.1, .19);
      this.hush(t, [.050, .020, .026, .038][e % 4] * soft, 6200, .055, this.groove, "bandpass", .7);                                                                 // shaker
      if (CLAVE.includes(e)) { this.hush(t, .17 * soft, 1750, .035, this.groove, "bandpass", 5); this.hush(t, .05 * soft, 3400, .02, this.groove, "bandpass", 3); }   // rim click
      if (e % 8 === 4) this.brush(on, .022, six * 3.4);
      for (const [when, m, d, from] of FLUTE[n]) if (when === e) this.sing(m, t + .015, d * six, .092 * soft, from);
      this.step++; this.at += six;
    }
  },
  pop() { if (!this.ac) return; const t = this.ac.currentTime; [52, 59, 62, 64, 67, 71].forEach((m, i) => this.pluck(m + 12, t + i * .075, .13, 2.1)); },   // a slow strum
  tap(f, v, d = .07) {                               // something small being put down
    const ac = this.ac, t = ac.currentTime, n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = "bandpass"; q.frequency.value = f; q.Q.value = 1.1; g.gain.value = v; s.connect(q).connect(g).connect(this.out); s.start(t);
  },
  patter(v) { for (let i = 0; i < 26; i++) setTimeout(() => this.ac && this.tap(2400 + Math.random() * 2600, v * Math.random(), .018), i * 34 + Math.random() * 30); },
  bench(t) {                                         // each sounds the first time she gets there
    for (const [at, f] of BEATS) if (t > at && this.from <= at && !this.played[at]) { this.played[at] = 1; f(this); } this.from = t;
  }, from: 0,
  /* levels follow the scroll; each one-off sounds once and never again */
  follow(t) {
    if (!this.ac || this.ac.state !== "running") return;
    const now = this.ac.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, now, .25);
    const party = smooth(78.4, 80, t); this.pace = mix(54, 58, smooth(71.5, 76.5, t)); this.play(); set(this.room, .010); set(this.keys, mix(.95, 1.15, party)); set(this.bassOut, mix(.35, .85, smooth(2, 8, t)) + .2 * party);
    set(this.groove, .30 * smooth(16, 26, t) + .22 * smooth(33, 38, t) + .42 * party); set(this.lead, .34 * smooth(12, 20, t) + .20 * smooth(66, 72, t) + .40 * party);
    this.bench(t);
  },
};
const BEATS = [[37.3, s => s.patter(.10)], [40.7, s => s.patter(.06)], [43.5, s => s.tap(520, .35)], [44.0, s => s.tap(560, .3)], [46.3, s => s.tap(340, .3)], [46.8, s => s.tap(360, .3)], [49.3, s => s.tap(260, .5, .1)], [52.6, s => s.patter(.05)], [58.5, s => s.tap(240, .5, .1)],
  ...[0, 1, 2, 3, 4, 5, 6].map(i => [59.3 + (i + .47) * 3.8 / 7, s => s.tap(900, .5, .05)]), [64.8, s => s.tap(420, .4)]];
$$(".sound").forEach(b => b.addEventListener("click", () => sound.set(!sound.on)));

/* ============================================================
   TEXTURES, drawn at load
   ============================================================ */
let renderer, maxAniso = 8;
function canvasTex(w, h, draw, { color = true, repeat } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/* long straight grain running along u */
function wood(w, h, light, dark, { bands = 9, fibre = 1, wander = 1, off = 0, planks = 1, uneven = 0, pores = 0 } = {}) {
  const a = C(light).convertLinearToSRGB(), b = C(dark).convertLinearToSRGB(), data = new Uint8ClampedArray(w * h * 4), bump = new Uint8ClampedArray(w * h * 4);
  const warp = new Float32Array(w * 17); for (let j = 0; j < 17; j++) for (let x = 0; x < w; x++) warp[j * w + x] = (n2(x / w * 3 + off, j * .55 + off) - .5) * .05 * wander;
  for (let y = 0; y < h; y++) {
    const v = y / h, pl = Math.floor(v * planks), shift = pl * 5.37, seam = planks > 1 ? Math.min(v * planks - pl, pl + 1 - v * planks) * h / planks : 99, tone = planks > 1 ? (n1(pl * 7.7 + off) - .5) * .30 : 0, jv = v * 15.999, j = jv | 0, f = jv - j;
    for (let x = 0; x < w; x++) {
      const yy = v + mix(warp[j * w + x], warp[(j + 1) * w + x], f), q = (yy + uneven * (n1(yy * 5 + shift) - .5) * .16 + uneven * (n2(x / w * 2 + shift, v * 3) - .5) * .10) * bands + off + shift;
      const ring = q - Math.floor(q), late = Math.pow(ring, 5) * .85;                        // soft early wood, then a crisp dark line
      let k = late * (.55 + .45 * n1(Math.floor(q) * 3.1)) + (n1(yy * 46 + off) - .5) * .26 + (n1(yy * 190) - .5) * .13;
      k += (n2(x / w * 26, y * .62 + off) - .5) * .30 * fibre + (n2(x / w * 7, v * 5) - .5) * .16;
      if (pores) { const s = n2(x / w * 60 + shift, y * .9); if (s > .80) k += (s - .80) * pores; } k += tone; if (seam < 2) k += .5;
      k = clamp(k * .8 + .16); const i = (y * w + x) * 4;
      data[i] = mix(a.r, b.r, k) * 255; data[i + 1] = mix(a.g, b.g, k) * 255; data[i + 2] = mix(a.b, b.b, k) * 255; data[i + 3] = 255;
      bump[i] = bump[i + 1] = bump[i + 2] = 255 - k * 190; bump[i + 3] = 255;
    }
  }
  return [data, bump].map((d, i) => canvasTex(w, h, g => g.putImageData(new ImageData(d, w, h), 0, 0), { color: !i, repeat: [1, 1] }));
}
const weave = (base, contrast, n = 64) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const over = (x + y) & 1, k = rnd(.5, 1) * contrast;
    g.fillStyle = over ? `rgba(255,255,255,${k * .7})` : `rgba(0,0,0,${k})`; g.fillRect(x * s, y * s, s, s);
    g.fillStyle = `rgba(0,0,0,${contrast * .9})`; over ? g.fillRect(x * s, y * s + s * .8, s, s * .2) : g.fillRect(x * s + s * .8, y * s, s * .2, s); }
};
const paperCard = name => canvasTex(1024, 660, (g, w, h) => {
  g.fillStyle = "#fffdf7"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = rnd() > .5 ? "rgba(120,95,60,.07)" : "rgba(255,255,255,.35)"; g.lineWidth = rnd(.6, 1.8); const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.3), l = rnd(5, 26); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + rnd(-4, 4), y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.font = '400 262px "Young Serif"'; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = g.strokeStyle = "#17402f"; g.lineWidth = 1; g.lineJoin = "round";
  g.fillText(name, w / 2, h * .62); g.strokeText(name, w / 2, h * .62);
});
const APRON = { w: .5, h: .74 };
const apronTex = (name, base) => canvasTex(1536, 2272, (g, w, h) => {
  weave(base, .07, 256)(g, w, h);
  for (let i = 0; i < 26; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(120, 420), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rnd() > .5 ? "255,255,255" : "60,20,10"},.09)`); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  const px = w / APRON.w;
  g.strokeStyle = "rgba(255,250,235,.9)"; g.lineWidth = 3; g.setLineDash([13, 8]);
  g.strokeRect(w / 2 - .115 * px, .43 * px, .23 * px, .15 * px); g.beginPath(); g.moveTo(w / 2, .43 * px); g.lineTo(w / 2, .58 * px); g.stroke(); g.setLineDash([]);
  // satin stitch: the letters, then thread direction, then an edge
  const t = document.createElement("canvas"); t.width = w; t.height = 460; const q = t.getContext("2d");
  q.font = '400 226px "Young Serif"'; q.textAlign = "center"; q.fillStyle = q.strokeStyle = "#fffaf0"; q.lineWidth = 3; q.lineJoin = "round"; q.fillText(name, w / 2, 300); q.strokeText(name, w / 2, 300);
  q.globalCompositeOperation = "source-atop"; for (let x = -460; x < w; x += 5.5) { q.strokeStyle = `rgba(150,120,80,${rnd(.12, .3)})`; q.lineWidth = 1.7; q.beginPath(); q.moveTo(x, 460); q.lineTo(x + 210, 0); q.stroke(); }
  g.shadowColor = "rgba(60,20,10,.45)"; g.shadowBlur = 7; g.shadowOffsetY = 5; g.drawImage(t, 0, .13 * px - 220); g.shadowColor = "transparent";
});
const softDot = () => canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "#fff"); q.addColorStop(.35, "rgba(255,255,255,.45)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });

/* ============================================================
   THE SET
   ============================================================ */
const scene = new THREE.Scene(), LAMP_POS = new THREE.Vector3(0, 1.1, .20);
const cast = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
const std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o);
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = cast(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); parent.add(m); return m; };
const T = {}, set = {};

function buildCounter() {
  const len = 6, geo = new RoundedBoxGeometry(len, .06, .70, 3, .004), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 3) / 1.5, (p.getZ(i) + .35) / .7 + p.getY(i) * 1.4);
  const m = set.top = phys({ color: "#efe4d4", map: T.hinoki[0], bumpMap: T.hinoki[1], bumpScale: .55, roughnessMap: T.hinoki[1], roughness: .72, clearcoat: .22, clearcoatRoughness: .42 });
  add(geo, m, 0, -.03, 0);
  const under = set.under = phys({ color: "#ff9c85", roughness: .26, clearcoat: .5, clearcoatRoughness: .18 });
  [[1, .04, -.56, .27], [.10, .012, -.075, -.352]].forEach(([h, d, y, z]) => { const b = new THREE.BoxGeometry(len, h, d), u = b.attributes.uv, q = b.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) + .5, (q.getY(i) + y) / .5); add(b, under, 0, y, z); });
}
function buildLamp() {
  const g = new THREE.Group(); g.position.copy(LAMP_POS); scene.add(g); set.lamp = g;
  const black = phys({ color: COL.coral, roughness: .35, clearcoat: .8, clearcoatRoughness: .2 });
  const outer = [[.012, .165], [.022, .162], [.03, .15], [.036, .135], [.168, .012], [.171, .0]].reverse().map(a => new THREE.Vector2(...a));
  const shade = new THREE.Mesh(new THREE.LatheGeometry(outer, 96), black); g.add(shade);
  set.glow = new THREE.MeshBasicMaterial({ color: C(COL.lamp), side: THREE.DoubleSide, fog: false });
  const inner = [[.171, .0], [.164, .012], [.032, .133], [.001, .137]].map(a => new THREE.Vector2(...a));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(inner, 96), set.glow));
  set.bulb = new THREE.MeshBasicMaterial({ color: C(COL.lamp), fog: false });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.026, 32, 24), set.bulb); bulb.position.y = .06; g.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, 3, 10), black); cord.position.y = 1.66; g.add(cord);
}
function lathe(pts, mat, seg = 96) { const m = cast(new THREE.Mesh(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), seg), mat)); return m; }
function buildCup() {
  const g = set.cup = new THREE.Group(); g.position.set(-.78, 0, 0); scene.add(g);
  const prof = []; const outer = y => .0315 + .0085 * Math.pow(clamp((y - .008) / .03), .55) + .00025 * Math.sin(y * 170);
  prof.push([.0, .003], [.022, .003], [.0235, .0], [.0265, .0], [.0275, .003], [.0275, .008], [.0315, .0105]);
  for (let i = 0; i <= 44; i++) { const y = .0105 + i / 44 * .0745; prof.push([outer(y), y]); }
  prof.push([.0396, .0862], [.0388, .0868], [.0379, .0862], [.0372, .084]);
  for (let i = 1; i <= 12; i++) prof.push([.0370 - .0004 * i, .084 - i * .0058]);
  const geo = new THREE.LatheGeometry(prof.map(a => new THREE.Vector2(...a)), 128), p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const glaze = C("#fffaf0"), foot = C("#54809c"), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(z(i), x); function z(k) { return p.getZ(k); }
    const edge = .0165 + (n1(a * 2.2 + 20) - .5) * .007; tmp.copy(foot).lerp(glaze, smooth(edge - .0012, edge + .0016, y));
    tmp.multiplyScalar(1 - .10 * n2(a * 6 + 30, y * 190)); col.set([tmp.r, tmp.g, tmp.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = cast(new THREE.Mesh(geo, phys({ vertexColors: true, map: T.speckle, roughness: .35, clearcoat: .5, clearcoatRoughness: .22, envMap: T.env, envMapIntensity: .55, side: THREE.DoubleSide }))); g.add(m);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(.0362, 64), phys({ color: "#4c5a1e", roughness: .06, envMap: T.env, envMapIntensity: .5 })); tea.rotation.x = -Math.PI / 2; tea.position.y = .072; tea.receiveShadow = true; g.add(tea);
  // steam: a few soft sheets, drifting up
  set.steam = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uGain: { value: 1 } },
    vertexShader: `uniform float uTime; attribute float aSeed; varying vec2 vUv; varying float vS;
      void main(){ vUv = uv; vS = aSeed; vec3 p = position; float h = uv.y;
        p.x += (sin(h*5.0 - uTime*.55 + aSeed*4.0)*.010 + sin(h*11.0 - uTime*.9 + aSeed)*.004) * h * (1.0 + h); p.z += cos(h*4.0 - uTime*.45 + aSeed*2.0)*.010*h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
    fragmentShader: `uniform float uTime, uGain; varying vec2 vUv; varying float vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 q = vec2(vUv.x*2.2 + vS*7.0, vUv.y*3.2 - uTime*.17); float f = n(q + n(q*1.7)*.9)*.65 + n(q*2.6)*.35;
        float side = smoothstep(0.0,.42,vUv.x)*smoothstep(1.0,.58,vUv.x), up = smoothstep(0.0,.12,vUv.y)*pow(max(0.0, 1.0-vUv.y),1.6);
        float a = smoothstep(.42,.86,f)*side*up; gl_FragColor = vec4(vec3(1.0), a*.55*uGain); }`,
  });
  for (let i = 0; i < 4; i++) { const s = new THREE.PlaneGeometry(.062, .20, 10, 36); s.translate(0, .10, 0); s.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(s.attributes.position.count).fill(i * 1.37), 1));
    const q = new THREE.Mesh(s, set.steam); q.position.set(rnd(-.006, .006), .074, rnd(-.008, .008)); q.rotation.y = -.35 + i * .24; g.add(q); }
}
function chopstick(len = .23) { const geo = new THREE.CylinderGeometry(.0017, .0041, len, 20, 30); geo.rotateZ(Math.PI / 2); geo.translate(-len / 2, 0, 0); return geo; }   // tip points to -x, butt at 0
function buildSticks() {
  const g = set.sticks = new THREE.Group(); g.position.set(-.36, 0, .02); scene.add(g);
  const s = new THREE.IcosahedronGeometry(1, 24), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + (n2(v.x * 1.6 + 9, v.z * 1.6 + v.y + 9) - .5) * .22; p.setXYZ(i, v.x * .020 * k, Math.sign(v.y) * Math.pow(Math.abs(v.y), .62) * .0075, v.z * .036 * k); }
  s.computeVertexNormals(); const stone = add(s, std({ color: "#cfe0e6", roughness: .82, map: T.stone, bumpMap: T.stone, bumpScale: .5 }), -.085, .0072, 0, g); stone.rotation.y = .12;
  const mat = phys({ color: "#ff6a4d", map: T.dark[0], roughness: .42, clearcoat: .4, clearcoatRoughness: .3, envMap: T.env, envMapIntensity: .2 });
  [[-.0065, .02], [.0065, -.012]].forEach(([z, yaw]) => { const c = add(chopstick(), mat, .125, .0044, z, g); c.rotation.set(0, yaw, -.062); });
  g.rotation.y = .30;
}
function buildTowel() {
  const g = set.towel = new THREE.Group(); g.position.set(.05, 0, .01); g.rotation.y = .16; scene.add(g);
  const lacquer = phys({ color: "#ff8fa3", roughness: .28, clearcoat: 1, clearcoatRoughness: .08, envMap: T.env, envMapIntensity: .55 });
  add(new RoundedBoxGeometry(.235, .007, .092, 4, .0034), lacquer, 0, .0036, 0, g);
  const rim = (w, d, r) => { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const sh = rim(.235, .092, .012); sh.holes.push(rim(.227, .084, .009)); const rg = new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2, curveSegments: 10 }); rg.rotateX(-Math.PI / 2); add(rg, lacquer, 0, .0065, 0, g);
  // the cloth: a real spiral, rolled three and a half times
  const L = .172, turns = 3.4, r0 = .0045, r1 = .0186, th = .0021, N = 190, out = [], inn = [];
  for (let i = 0; i <= N; i++) { const k = i / N, a = -Math.PI / 2 - .5 + (k - 1) * turns * Math.PI * 2, r = mix(r0, r1, k), taper = Math.min(1, (1 - k) * 26 + .3); out.push([Math.cos(a) * (r + th * taper), Math.sin(a) * (r + th * taper)]); inn.push([Math.cos(a) * (r - th * taper * .88), Math.sin(a) * (r - th * taper * .88)]); }
  const s = new THREE.Shape([...out, ...inn.reverse()].map(a => new THREE.Vector2(...a)));
  let geo = new THREE.ExtrudeGeometry(s, { depth: L, steps: 26, bevelEnabled: true, bevelSize: .0009, bevelThickness: .0012, bevelSegments: 2 }); geo.translate(0, 0, -L / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + (n2(z * 38 + 9, a * 1.3 + 9) - .5) * .085 - .05 * Math.pow(Math.abs(z) / (L / 2), 6); p.setXY(i, p.getX(i) * k, p.getY(i) * k * .95); }
  geo = toCreasedNormals(geo, .75);
  const q = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < q.count; i++) { let a = Math.atan2(q.getX(i), -q.getY(i)) + Math.PI; uv.setXY(i, q.getZ(i) / .040, a * .02 / .040); }
  geo.rotateY(Math.PI / 2);
  const cloth = std({ color: "#ffffff", map: T.linen, bumpMap: T.linen, bumpScale: .9, roughness: 1, envMap: T.env, envMapIntensity: .3 }); add(geo, cloth, 0, .0272, 0, g);
}
function buildSeats() {
  const g = set.seats = new THREE.Group(); scene.add(g);
  const lacquer = phys({ color: "#ffffff", map: T.speckle, roughness: .5, clearcoat: .15, clearcoatRoughness: .4, envMap: T.env, envMapIntensity: .3 });
  const mat = phys({ color: "#ff6a4d", map: T.dark[0], roughness: .42, clearcoat: .4 }), cloth = std({ color: "#a9dcc3", map: T.linen, roughness: 1 });
  [["Lady", .425, -.03], ["Boots", .755, .035]].forEach(([name, x, yaw]) => {
    const s = new THREE.Group(); s.position.set(x, 0, 0); g.add(s);
    add(new RoundedBoxGeometry(.255, .0026, .185, 2, .0012), cloth, 0, .0013, .085, s);
    const plate = lathe([[0, .003], [.040, .003], [.043, 0], [.047, 0], [.050, .0045], [.070, .0088], [.0725, .0104], [.0715, .0114], [.048, .0072], [0, .0066]], lacquer); plate.position.set(0, .0026, .075); s.add(plate);
    const c = add(chopstick(.20), mat, .10, .0066, .160, s), d = add(chopstick(.20), mat, .10, .0066, .1505, s); c.rotation.y = .004; d.rotation.y = -.012;
    const card = new THREE.Group(); card.position.set(0, 0, -.055); card.rotation.y = yaw; s.add(card);
    const w = .124, h = .080, lean = .33, tex = paperCard(name), paper = std({ map: tex, roughness: .94, side: THREE.DoubleSide }), blank = std({ color: "#e9e0cf", roughness: .95 });
    [1, -1].forEach(side => { const f = new THREE.Group(); f.position.y = h * Math.cos(lean); f.rotation.y = side > 0 ? 0 : Math.PI; const flap = new THREE.Group(); flap.rotation.x = -lean; f.add(flap); card.add(f);
      const box = cast(new THREE.Mesh(new THREE.BoxGeometry(w, h, .0007), [blank, blank, blank, blank, paper, blank])); box.position.y = -h / 2; flap.add(box); });
  });
  // the seats themselves, below the edge of the counter
  const leather = std({ color: COL.butter, roughness: .7 }), leg = std({ color: "#f0d3a4", roughness: .7 });
  [.425, .755].forEach(x => { const s = new THREE.Group(); s.position.set(x, -.30, .66); g.add(s); s.add(lathe([[0, .035], [.12, .035], [.145, .028], [.152, .014], [.145, 0], [0, -.004]], leather, 48));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; const l = add(new THREE.CylinderGeometry(.010, .008, .62, 10), leg, Math.cos(a) * .110, -.322, Math.sin(a) * .115, s); l.rotation.set(Math.sin(a) * .06, 0, -Math.cos(a) * .06); } });
}
const PREP = -.16;
function buildPrep() {
  const g = set.prep = new THREE.Group(); scene.add(g);
  const top = add(new RoundedBoxGeometry(3.4, .04, .50, 2, .003), set.stone = phys({ color: "#a9d6e2", map: T.slab, roughness: .38, clearcoat: .25, clearcoatRoughness: .25 }), 0, PREP - .02, -.63, g);
  { const uv = top.geometry.attributes.uv, p = top.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.1, p.getZ(i) / .5 + p.getY(i)); }
  add(new THREE.BoxGeometry(3.4, .8, .02), std({ color: "#e8e2d6", map: T.linen, roughness: .8 }), 0, PREP - .44, -.86, g);
  const bw = .46, bd = .27, bh = .028, bgeo = new RoundedBoxGeometry(bw, bh, bd, 3, .004), bu = bgeo.attributes.uv, bp = bgeo.attributes.position;
  for (let i = 0; i < bu.count; i++) bu.setXY(i, bp.getX(i) / .9 + .3, bp.getZ(i) / .42 + bp.getY(i) * 2 + .2);
  add(bgeo, phys({ map: T.hinoki[0], bumpMap: T.hinoki[1], bumpScale: .4, roughness: .68, clearcoat: .1 }), 0, PREP + bh / 2, -.63, g);
  const Y = PREP + bh;
  // rolling mat: round bamboo sticks tied with two strings
  const n = 40, step = .0052, ml = .235, m = new THREE.Group(); m.position.set(-.085, Y, -.63); m.rotation.y = .10; g.add(m);
  const sticks = cast(new THREE.InstancedMesh(new THREE.CylinderGeometry(.0024, .0024, ml, 10), std({ color: "#ffffff", map: T.bamboo, roughness: .62 }), n)), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1);
  const lift = () => .0024;                 // bench.js curls the far edge
  for (let i = 0; i < n; i++) { M.compose(new THREE.Vector3((i - n / 2) * step, lift(i), rnd(-.0009, .0009)), Q, one); sticks.setMatrixAt(i, M); sticks.setColorAt(i, C("#dcc48e").lerp(C("#b9995c"), rnd())); }
  m.add(sticks);
  sticks.frustumCulled = false; const strings = [];
  const string = std({ color: "#efe4cc", roughness: 1 });
  [-.062, .062].forEach(z => { const pts = []; for (let i = 0; i < n; i++) { const x = (i - n / 2) * step; pts.push(new THREE.Vector3(x - step / 2, lift(i) + .0004, z), new THREE.Vector3(x, lift(i) + .0029, z)); } const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, .00055, 6), sm = cast(new THREE.Mesh(sg, string)); sm.frustumCulled = false; m.add(sm); strings.push({ geo: sg, base: sg.attributes.position.array.slice() }); });
  // the knife: a long single-bevel blade
  const k = set.knife = new THREE.Group(); k.position.set(.150, Y + .0022, -.505); k.rotation.y = Math.PI / 2 - .16; g.add(k);
  const b = new THREE.Shape(); b.moveTo(-.006, .0075); b.lineTo(.007, .0075); b.quadraticCurveTo(.010, .0143, .016, .0143); b.lineTo(.215, .0125); b.quadraticCurveTo(.246, .010, .262, -.0135); b.quadraticCurveTo(.20, -.0165, .016, -.0165); b.quadraticCurveTo(.0125, -.0075, .007, -.0075); b.lineTo(-.006, -.0075);
  const bg = new THREE.ExtrudeGeometry(b, { depth: .0022, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0004, bevelSegments: 2, curveSegments: 24 }); bg.rotateX(-Math.PI / 2);
  { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), e = clamp((z - .0055) / .0115); if (p.getY(i) > .001) p.setY(i, p.getY(i) - e * .0021); } bg.computeVertexNormals(); }   // the single bevel runs along one side
  const steel = std({ color: "#d9dcdd", metalness: 1, roughness: .25, roughnessMap: T.brushed, envMap: T.env, envMapIntensity: .8 }); { const uv = bg.attributes.uv, p = bg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / .26, p.getZ(i) / .034 + .5); }
  add(bg, steel, 0, 0, 0, k);
  const hg = new THREE.CylinderGeometry(.0105, .0118, .125, 8); hg.rotateZ(Math.PI / 2); hg.scale(1, .82, 1); add(hg, phys({ map: T.hinoki[0], color: "#d8bd92", roughness: .6 }), -.078, .0072, -.0005, k);
  const cg = new THREE.CylinderGeometry(.0112, .0112, .020, 8); cg.rotateZ(Math.PI / 2); cg.scale(1, .84, 1); add(cg, phys({ color: "#0e0b0a", roughness: .3, clearcoat: .6 }), -.0085, .0072, -.0005, k);
  set.roll = buildRoll({ canvasTex, rnd, n2, T, mat: m, knife: k, sticks, strings, stickQ: Q.clone(), table: g });
}
const swayUniform = { value: 0 };
function buildAprons() {
  const g = set.aprons = new THREE.Group(); scene.add(g);
  const iron = std({ color: "#ffd65c", roughness: .4, metalness: .1, envMap: T.env, envMapIntensity: .4 }), straps = ["#f0694b", "#268a61"].map(c => std({ color: c, map: T.linen, roughness: .95 }));
  [["Lady", -.325, 0], ["Boots", .325, 2.1]].forEach(([name, x, phase], idx) => {
    const strap = straps[idx], a = new THREE.Group(); a.position.set(x, .50, WALL + .018); g.add(a);
    const half = v => v < .10 ? .118 : v < .34 ? mix(.118, .232, Math.pow(smooth(.10, .34, v), 1.25)) : mix(.232, .242, (v - .34) / .66);
    const nx = 70, ny = 90, geo = new THREE.PlaneGeometry(1, 1, nx, ny), p = geo.attributes.position, uv = geo.attributes.uv, ph = idx * 5.3;
    const fold = (sx, v) => { const d = smooth(.12, 1, v); return .012 + d * (.020 * Math.sin(sx * 7.2 + ph + v * .9) + .011 * Math.sin(sx * 15.5 + 1.7 + ph - v) + .006 * Math.sin(sx * 27 + ph)) + .006 * Math.sin(sx * 3.0) * (1 - d) - .010 * Math.sin(v * 3) * (1 - sx * sx); };
    for (let i = 0; i < p.count; i++) { const sx = p.getX(i) * 2, v = .5 - p.getY(i), hw = half(v), squeeze = 1 - .10 * smooth(.3, 1, v); const X = sx * hw * squeeze, Y = -v * APRON.h - (v < .05 ? .010 * (1 - sx * sx) * (1 - v / .05) : 0) - .006 * Math.sin(sx * 7.2 + ph) * v;
      const z = .030 + fold(sx, v) - .014; p.setXYZ(i, X, Y, .014 + .5 * (z + Math.sqrt(z * z + .00006))); uv.setXY(i, sx * hw / APRON.w + .5, 1 - v); }
    geo.computeVertexNormals();
    const mat = std({ map: apronTex(name, idx ? "#2f9d70" : "#ff7a5c"), roughness: .93, side: THREE.DoubleSide, bumpMap: T.linenBig, bumpScale: .5 });
    const sway = s => { s.uniforms.uSway = swayUniform; s.vertexShader = "uniform float uSway;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      { float d = clamp(-position.y / ${APRON.h.toFixed(2)}, 0.0, 1.0); d *= d; float t = uSway * .7 + ${phase.toFixed(1)};
        transformed.x += d * (.0075 * sin(t) + .003 * sin(t * 1.7 + position.y * 5.0)); transformed.z += d * (.006 * sin(t * .83 + position.x * 5.0) + .006); }`); };
    mat.onBeforeCompile = sway; mat.customProgramCacheKey = () => "sway" + idx;
    const m = cast(new THREE.Mesh(geo, mat)); m.position.y = -.135; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.customDepthMaterial.onBeforeCompile = sway; m.customDepthMaterial.customProgramCacheKey = () => "swayd" + idx; a.add(m);
    // neck strap over the hook, two ties hanging at the waist
    const loop = new THREE.CatmullRomCurve3([V([-.108, -.145, .040]), V([-.082, -.085, .044]), V([-.034, -.018, .050]), V([0, .004, .052]), V([.034, -.018, .050]), V([.082, -.085, .044]), V([.108, -.145, .040])]);
    const lg = new THREE.TubeGeometry(loop, 60, .0052, 8); add(lg, strap, 0, 0, 0, a);
    [-1, 1].forEach(s => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V([s * .208, -.385, .040]), V([s * .240, -.42, .036]), V([s * .247, -.54, .026]), V([s * (.238 + idx * .012), -.70, .024])]), 40, .0036, 6), strap, 0, 0, 0, a));
    // the hook
    const plate = add(new THREE.CylinderGeometry(.017, .017, .006, 28), iron, 0, .010, .003, a); plate.rotation.x = Math.PI / 2;
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V([0, .010, 0]), V([0, .006, .030]), V([0, -.004, .052]), V([0, .006, .072]), V([0, .026, .076])]), 30, .0042, 10), iron, 0, 0, 0, a);
    add(new THREE.SphereGeometry(.0066, 16, 12), iron, 0, .028, .076, a);
  });
}
/* ============================================================
   LIGHT
   ============================================================ */
const sun = new THREE.DirectionalLight("#fff4e0", 2.5), hemi = new THREE.HemisphereLight("#eaf7ff", "#ffe3d3", 1.25), SUN = new THREE.Vector3(-.55, 1.15, .62).normalize();
sun.castShadow = true; sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048); sun.shadow.camera.near = .2; sun.shadow.camera.far = 6; sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = 5; sun.shadow.intensity = .62;
scene.add(sun, sun.target, hemi);

/* late afternoon until the secret is out, then the whole room brightens for the party */
const DUSK = { c4e9fa: "#c3d2c9", bfe6f8: "#a9c6c6", a5d8e4: "#9dbcb0", ff9c85: "#c9664c", a9d6e2: "#c9cfc6", ffa792: "#d88f78", ff9a84: "#cf8069", ff7a5c: "#d4654b", "8fd3ee": "#9cc3c8", ff6a4d: "#b04430", ff8fa3: "#d59a94", a9dcc3: "#9cc0a8", ffd65c: "#d3a552", f0694b: "#b4553f", "268a61": "#2a6b50" };
const tints = [], tint = (color, calm) => tints.push([color, C(calm), color.clone()]), SUNS = [new THREE.Vector3(-.90, .66, .60).normalize(), SUN.clone()]; let mood = -1;
function buildMood() {
  const seen = new Set(); scene.traverse(o => { for (let q = o; q; q = q.parent) if (q === set.party.all) return; [o.material].flat().forEach(m => { if (!m || seen.has(m)) return; seen.add(m); for (const c of [m.color, m.emissive]) { const d = c && DUSK[c.getHexString()]; if (d) tint(c, d); } }); });
  set.aprons.traverse(o => { if (o.material?.map && o.material.color.getHex() === 0xffffff) tint(o.material.color, "#e6dfda"); });
  tint(sun.color, "#ffe6c6"); tint(hemi.color, "#e4eff0"); tint(hemi.groundColor, "#f8d8c2"); tint(scene.background, "#bfd6d6"); tint(scene.fog.color, "#bfd6d6");
}
function light(t) {
  const m = smooth(71.7, 73.8, t); if (m === mood) return; mood = m; for (const [c, a, b] of tints) c.lerpColors(a, b, m);
  hemi.intensity = mix(.86, 1.25, m); sun.shadow.intensity = mix(.88, .62, m); sun.intensity = mix(2.75, 2.5, m); SUN.lerpVectors(SUNS[0], SUNS[1], m).normalize();
}
scene.fog = new THREE.FogExp2(COL.sky, .012); scene.background = C(COL.sky);

/* a bright white room for polished things to reflect */
function buildEnv() {
  const s = new THREE.Scene(); s.background = C("#dff2fb"); const box = (w, h, d, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  box(3, .2, 2, "#fff8ea", 4, -1.5, 3.4, 1); box(.2, 2.4, 3, "#ffffff", 2.2, -4, .6, 0); box(8, .2, 8, "#ffe9d6", .9, 0, -3, 0);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}

/* ============================================================
   TRACKS
   ============================================================ */
/* monotone cubic: smooth pace, never stops, never runs backwards */
function monotone(xs, ys) {
  const n = xs.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  return x => { x = clamp(x, xs[0], xs[n - 1]); let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const t = (x - xs[i]) / h[i], u = t * t, w = u * t; return (2 * w - 3 * u + 1) * ys[i] + (w - 2 * u + t) * h[i] * m[i] + (3 * u - 2 * w) * ys[i + 1] + (w - u) * h[i] * m[i + 1]; };
}
const pace = monotone(CAM.map(k => k[0]), CAM.map((_, i) => i / (CAM.length - 1)));
const posCurve = new THREE.CatmullRomCurve3(CAM.map(k => V(k[1])), false, "catmullrom", .5), lookCurve = new THREE.CatmullRomCurve3(CAM.map(k => V(k[2])), false, "catmullrom", .5);
const farCurve = monotoneFree(CAM.map(k => [k[0], k[3]]));
function monotoneFree(keys) { return t => track(keys, t, (a, b, k) => mix(a[1], b[1], k)); }
function track(keys, t, f) { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; return f(keys[i], keys[i + 1], smooth(keys[i][0], keys[i + 1][0], t)); }
const focusAt = (t, out) => track(FOCUS, t, (a, b, k) => out.set(mix(a[1][0], b[1][0], k), mix(a[1][1], b[1][1], k), mix(a[1][2], b[1][2], k)));

/* ============================================================
   LENS
   ============================================================ */
const camera = new THREE.PerspectiveCamera(38, 1.6, .05, 14);
let W = 0, H = 0, tall = false, dpr = 1, useDof = true, useAo = true, rt, half, half2, comp, dark;
const fsVert = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (uniforms, fragmentShader, o = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: fsVert, fragmentShader, depthTest: false, depthWrite: false, ...o }));
const COC = `uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uAperture, uSoft;
  float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uNear * uFar) / (uFar - (uFar - uNear) * d); }
  float coc(vec2 uv){ float z = dist(uv); float c = (z - uFocus) / z * uAperture; c = sign(c) * max(0.0, abs(c) - .045); return clamp(c + sign(c + .0001) * uSoft, -1.0, 1.0); }`;
const lensU = { tDepth: { value: null }, uNear: { value: .05 }, uFar: { value: 14 }, uFocus: { value: 1 }, uAperture: { value: 1.15 }, uSoft: { value: 0 } };
const aoU = { tAo: { value: null }, uAoPx: { value: new THREE.Vector2() } }, SOFT = `uniform sampler2D tAo; uniform vec2 uAoPx; float shade(vec2 uv){ float s = 0.0; for (int i = 0; i < 9; i++) s += texture2D(tAo, uv + (vec2(i % 3, i / 3) - 1.0) * uAoPx * 1.35).r; return s / 9.0; }`;
const pAo = pass({ ...lensU, uTan: { value: new THREE.Vector2() }, uAo: { value: 0 }, uKeep: { value: 0 } }, COC + AO);
const pShrink = pass({ ...aoU, tColor: { value: null }, uPx: { value: new THREE.Vector2() }, ...lensU }, `${COC} ${SOFT} uniform sampler2D tColor; uniform vec2 uPx; varying vec2 vUv;
  void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec2 o = (vec2(i & 1, i >> 1) - .5) * uPx; vec3 s = min(texture2D(tColor, vUv + o).rgb, vec3(12.0)); if (!(dot(s, s) < 1e6)) s = vec3(0.0); float k = 1.0 / (1.0 + max(s.r, s.g)); c += s * k; w += k; } gl_FragColor = vec4(c / w * shade(vUv), coc(vUv)); }`);
const pBlur = pass({ tHalf: { value: null }, uRadius: { value: new THREE.Vector2() } }, `uniform sampler2D tHalf; uniform vec2 uRadius; varying vec2 vUv;
  void main(){ vec4 c0 = texture2D(tHalf, vUv); vec3 sum = c0.rgb; float tot = 1.0, near = max(0.0, -c0.a), n = 1.0;
    for (int i = 1; i < ${PHONE ? 22 : 44}; i++) { float r = sqrt(float(i) / ${PHONE ? "22.0" : "44.0"}), a = float(i) * 2.39996; vec4 s = texture2D(tHalf, vUv + vec2(cos(a), sin(a)) * r * uRadius);
      float reach = s.a > c0.a ? min(abs(s.a), max(abs(c0.a), near)) : abs(s.a); float w = smoothstep(r - .12, r + .12, reach + .001); sum += s.rgb * w; tot += w; near += max(0.0, -s.a) * step(r, -s.a); n += 1.0; }
    gl_FragColor = vec4(sum / tot, max(abs(c0.a), clamp(near / n * 2.2, 0.0, 1.0))); }`);
const pMix = pass({ ...aoU, tColor: { value: null }, tBlur: { value: null } }, `${SOFT} uniform sampler2D tColor, tBlur; varying vec2 vUv;
  void main(){ vec3 a = texture2D(tColor, vUv).rgb * shade(vUv); vec4 b = texture2D(tBlur, vUv); vec3 c = mix(a, b.rgb, smoothstep(.06, .30, b.a)); if (!(dot(c, c) < 1e6)) c = vec3(1.0); gl_FragColor = vec4(c, 1.0); }`);
const pOut = pass({ tColor: { value: null } }, `uniform sampler2D tColor; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec3 c = texture2D(tColor, vUv).rgb;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) / 255.0; }`, { toneMapped: true });

function sizeUp() {
  const s = $("#stage"); W = s.clientWidth; H = s.clientHeight; tall = W / H < .9; dpr = Math.min(devicePixelRatio || 1, quality.maxDpr);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.fov = tall ? 52 : 38; camera.updateProjectionMatrix();
  const w = Math.max(2, Math.round(W * dpr)), h = Math.max(2, Math.round(H * dpr)); [rt, half, half2, comp, dark].forEach(t => { t?.depthTexture?.dispose(); t?.dispose(); });
  const o = { type: THREE.HalfFloatType }; rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: PHONE || dpr > 1.6 ? 2 : 4 }); rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  half = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { ...o, depthBuffer: false }); half2 = half.clone(); comp = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
  lensU.tDepth.value = rt.depthTexture; pShrink.material.uniforms.tDepth.value = rt.depthTexture; pShrink.material.uniforms.uPx.value.set(1 / w, 1 / h);
  dark = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); pAo.material.uniforms.tDepth.value = rt.depthTexture; pAo.material.uniforms.uTan.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360));
  for (const q of [pShrink, pMix]) q.material.uniforms.uAoPx.value.set(2 / w, 2 / h); const b = tall ? .011 : .017; pBlur.material.uniforms.uRadius.value.set(b * h / w, b);
}
const draw = (quad, target) => { renderer.setRenderTarget(target); quad.render(renderer); };
function shoot() {
  renderer.setRenderTarget(rt); renderer.render(scene, camera); let src = rt; if (useAo) draw(pAo, dark); for (const q of [pShrink, pMix]) q.material.uniforms.tAo.value = useAo ? dark.texture : white;
  if (useDof) {
    pShrink.material.uniforms.tColor.value = rt.texture; draw(pShrink, half);
    pBlur.material.uniforms.tHalf.value = half.texture; draw(pBlur, half2);
    pMix.material.uniforms.tColor.value = rt.texture; pMix.material.uniforms.tBlur.value = half2.texture; draw(pMix, comp); src = comp;
  } else { pMix.material.uniforms.tColor.value = rt.texture; pMix.material.uniforms.tBlur.value = black; draw(pMix, comp); src = comp; }
  pOut.material.uniforms.tColor.value = src.texture; draw(pOut, null);
}
let black, white;

/* keep it smooth: sharpness first, then depth of field */
const quality = { maxDpr: PHONE ? 1.75 : 2, sum: 0, n: 0, step: 0, jam: 0,
  watch(ms) { if (document.hidden || (ms > 120 && ++this.jam < 4)) { this.sum = this.n = 0; return; } if (ms <= 120) this.jam = 0;   // one hiccup is forgiven, a run of them is not
    this.sum += ms; this.n++; if (this.sum < 1000) return; const avg = this.sum / this.n; this.sum = this.n = 0; if (avg <= 20) return; this.down(); if (avg > 34) this.down(); },      // really struggling: two steps at once
  down() { this.step++; if (this.step === 1 && devicePixelRatio > 1.5) { this.maxDpr = 1.5; sizeUp(); } else if (useAo) useAo = false; else if (useDof) useDof = false; else if (this.maxDpr > 1.2) { this.maxDpr = 1.2; sizeUp(); } } };

/* ============================================================
   ONE FRAME OF FILM AT TIME t
   ============================================================ */
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _f = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const TABLE = ["cup", "sticks", "towel", "seats"];
let lampWarm = 0;                                    // 0 to 1 over a second and a half, after Enter
const warmth = s => smooth(0, 1.5, s) * (1 - .55 * Math.exp(-(((s - .4) / .045) ** 2))) + .22 * Math.exp(-(((s - .33) / .05) ** 2));
function frame(t, time, ease) {
  const u = pace(t); posCurve.getPoint(u, _p); lookCurve.getPoint(u, _l); focusAt(t, _f);
  if (tall) {
    const k = smooth(1.5, 3, t) * (1 - smooth(25, 28, t)) + smooth(66.4, 68, t) * (1 - smooth(77.2, 79.2, t));
    _l.x = mix(_l.x, _f.x, k * .92); _l.z = mix(_l.z, _f.z, k * .5); _l.y -= .055 * smooth(1.5, 3, t) * (1 - smooth(24, 27, t)); if (t < 3) _l.x = mix(_l.x, 0, .8); { const e = smooth(77.2, 79, t), d = (.045 - _l.x) * e; _l.x += d; _p.x += d * .8; }
    _l.y -= .62 * smooth(71.5, 73.4, t) * (1 - smooth(77.0, 78.8, t));             // the aprons ride up, clear of the title
    _l.y -= .17 * smooth(78.4, 80, t); _p.y -= .05 * smooth(78.4, 80, t);                               // he dances above the words
    _p.sub(_l).multiplyScalar(farCurve(t) * 1.12).add(_l); _p.y += .035 * smooth(1.5, 3, t) * (1 - smooth(24, 27, t));
  }
  { const b = smooth(33.4, 35, t) * (1 - smooth(65.8, 67.4, t));
    if (tall && b) { const dz = -.63 - _l.z; _p.z += dz * b; _l.z += dz * b; _p.sub(_l).multiplyScalar(mix(1, 1.18, b)).add(_l); _l.x -= .055 * b; _p.x -= .03 * b; } }
  camera.position.copy(_p); _m.lookAt(_p, _l, UP); _q.setFromRotationMatrix(_m); camera.quaternion.slerp(_q, ease);

  light(t); windowLight(time, mood); set.top.envMapIntensity = mix(.30, .06, mood); const on = warmth(lampWarm), dist = camera.position.distanceTo(_f), ext = clamp(dist * 1.05, .42, 1.9), sc = sun.shadow.camera;
  // sunshine, with the shadow map kept tight around whatever we are looking at
  sun.target.position.copy(_f); sun.target.position.y = Math.min(_f.y, .1); sun.target.updateMatrixWorld(); sun.position.copy(sun.target.position).addScaledVector(SUN, 3); if (Math.abs(sc.right - ext) > .004) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
  set.glow.color.set("#fff6e0").multiplyScalar(mix(.80, 1.15, on)); set.bulb.color.set("#ffe08a").multiplyScalar(mix(.6, 1.5, on));

  // nothing gives the game away early, and the counter is cleared for dancing while we look at the wall
  set.aprons.visible = t > 26.5; set.roll.set(t); set.prep.visible = t > 24.6; const laid = t < 70.5; for (const k of TABLE) set[k].visible = laid; set.lamp.visible = t < 40 || t > 77.6;
  set.party.set(t, sound.beat(time), RM); set.gifts.set(t, time, tall, RM); set.steam.uniforms.uTime.value = time; set.steam.uniforms.uGain.value = smooth(1.2, 3, t) * (1 - smooth(8, 11, t)); swayUniform.value = time;

  pAo.material.uniforms.uAo.value = .85 * (1 - .8 * smooth(71.7, 73.2, t) * (1 - smooth(77.2, 78.4, t))); pAo.material.uniforms.uKeep.value = smooth(76, 78, t);
  const bench = smooth(32.4, 35, t) * (1 - smooth(66, 68.6, t)), end = smooth(78, 80, t), fwd = _l.set(0, 0, -1).applyQuaternion(camera.quaternion), fz = Math.max(.12, _f.sub(camera.position).dot(fwd)), q = pShrink.material.uniforms;
  q.uFocus.value = fz; q.uSoft.value = .45 * smooth(71.8, 73.4, t) * (1 - smooth(77.2, 78.6, t)); q.uAperture.value = mix(mix(.95, .3, bench), .62, end);
}

/* ============================================================
   RUNNING IT
   ============================================================ */
let entered = false, shown = 0, last = 0, vel = 0, gateGone = 0, shotNow = -1;
/* a phone's address bar sliding away changes the height many times a second: stretch the picture (object-fit) and redraw at the new size once it has settled */
let grewAt = 0, grewTo = 0;
function fit(now) { const s = $("#stage"), w = s.clientWidth, h = s.clientHeight; if (w === W && h === H) { grewTo = 0; return false; } if (w === W && Math.abs(h - H) < H * .3) { if (h !== grewTo) { grewTo = h; grewAt = now; } if (now - grewAt < 250) return false; } grewTo = 0; sizeUp(); return true; }
const span = () => Math.max(1, $("#film").offsetHeight - innerHeight);
/* Every section has the same length of page. "u" counts sections: 3 is resting on the fourth, 3.5 is half way to the fifth.
   Close to a whole number the film barely moves, so each line holds while she reads it. */
const flow = f => mix(f, f * f * f * (f * (f * 6 - 15) + 10), .8);
const tOf = u => { u = clamp(u, 0, LAST); const i = Math.min(LAST - 1, Math.floor(u)); return mix(REST[i], REST[i + 1], flow(u - i)); };
const uOf = t => { t = clamp(t, OPEN, END); let i = 0; while (i < LAST - 1 && t >= REST[i + 1]) i++; const k = (t - REST[i]) / (REST[i + 1] - REST[i]); let a = 0, b = 1; for (let n = 0; n < 24; n++) { const m = (a + b) / 2; flow(m) < k ? a = m : b = m; } return i + (a + b) / 2; };
const sect = () => span() / LAST, timeAt = y => tOf(y / sect()), yAt = t => uOf(t) * sect();

/* The page scrolls natively, but one swipe or flick carries the film one section at most, then it settles.
   The picture is pinned, so the page can be quietly lined up with the film again once things are still. */
const hand = { on: false, finger: false, goal: 0, from: 0, lo: 0, hi: 1, y: 0, moved: 0, wheelAt: 0, began: 0, arrived: 0, size: 0, peak: 0, dir: 0 };
function lineUp() { scrollTo({ top: hand.goal * sect(), behavior: "instant" }); hand.y = scrollY; }
function begin(now) { const at = Math.round(uOf(shown)), going = hand.on; hand.on = true; hand.from = hand.goal; hand.lo = Math.max(0, at - 1); hand.hi = Math.min(LAST, at + 1); hand.began = now; hand.arrived = 0; hand.peak = hand.size = 0; hand.moved = now; if (going) lineUp(); }     // from rest, keep the first bit of movement: the browser may already have made it
/* On a touch screen the film follows the finger directly. The page itself never moves, so there is no leftover momentum to fight and the address bar stays put. */
const grip = { on: false, y: 0, goal: 0, at: 0, last: 0, v: 0 };
addEventListener("touchstart", e => { if (!entered || root.classList.contains("flat")) return; if (e.touches.length > 1) { grip.on = hand.finger = false; return; } const now = performance.now(); hand.finger = true; begin(now); Object.assign(grip, { on: true, y: e.touches[0].clientY, last: e.touches[0].clientY, goal: hand.goal, at: now, v: 0 }); }, { passive: true });
addEventListener("touchmove", e => {
  if (!grip.on || e.touches.length > 1) return; if (e.cancelable) e.preventDefault(); const y = e.touches[0].clientY, now = performance.now(), dt = Math.max(1, now - grip.at);
  grip.v += ((grip.last - y) / dt - grip.v) * Math.min(1, dt / 40); grip.last = y; grip.at = now; hand.goal = clamp(grip.goal + (grip.y - y) / (H * .6), hand.lo, hand.hi); hand.moved = now;
}, { passive: false });
for (const n of ["touchend", "touchcancel"]) addEventListener(n, e => {
  if (e.touches.length || !hand.finger) return; hand.finger = false; const far = grip.y - grip.last, now = performance.now();
  if (grip.on && now - grip.at < 90 && Math.abs(grip.v) > .3 && Math.abs(far) > 12 && far * grip.v > 0) hand.goal = clamp(hand.from + Math.sign(far) * Math.max(.12, Math.abs(hand.goal - hand.from)), hand.lo, hand.hi);      // a short, quick flick counts too
  grip.on = false; hand.moved = hand.wheelAt = now - 1000;                       // let go: settle at once
}, { passive: true });
addEventListener("wheel", e => {
  if (!entered || e.ctrlKey || !e.deltaY) return; const now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(e.deltaY), h = hand;
  const fresh = !h.on || now - h.wheelAt > 220 || (dir !== h.dir && d > 3),
    again = now - h.began > 500 && d > h.size * 1.8 + 12,                                      // a new flick on top of the tail of the last one
    steady = h.arrived && now - h.arrived > 1100 && d > 6 && d > h.peak * .6;                   // still really scrolling after a pause to read
  if (fresh || again || steady) begin(now); h.dir = dir; h.wheelAt = now; h.size += (d - h.size) * .35; h.peak = Math.max(h.peak, d);
}, { passive: true });
function follow(now) {
  const h = hand, y = scrollY, dy = y - h.y; h.y = y;
  if (dy) { h.moved = now; h.goal = h.on ? clamp(h.goal + dy / sect(), h.lo, h.hi) : clamp(y / sect(), 0, LAST); }
  if (!h.on) return; if (!h.arrived && Math.abs(shown - tOf(h.goal)) < .2 && (h.goal === h.hi || h.goal === h.lo)) h.arrived = now;
  if (h.finger || now - h.moved < 170 || now - h.wheelAt < 170) return;
  const went = (h.goal - h.from) * sect(); h.goal = clamp(Math.abs(went) < 50 ? Math.round(h.goal) : went > 0 ? Math.ceil(h.goal - .02) : Math.floor(h.goal + .02), h.lo, h.hi); h.on = false; lineUp();
}

const shotAt = t => { let i = 0; while (i < LAST && t >= STARTS[i + 1]) i++; return i; };

function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), ms = now - last, dt = Math.min(.1, ms / 1000); last = now; if (!entered) { if (fit(now)) { frame(0, 0, 1); shoot(); } return; }
  fit(now);
  quality.watch(ms); lampWarm = Math.min(3, lampWarm + dt);
  follow(now); const target = tOf(hand.goal);
  if (RM) {
    const s = Math.round(hand.goal); if (s !== shotNow) { if (shotNow >= 0) crossFade(); shotNow = s; } shown = REST[s];
    frame(shown, 0, 1);
  } else {
    const top = 2.8 - 1.5 * smooth(58.4, 59.4, shown) * (1 - smooth(62.9, 63.6, shown));      // no rushing the knife
    vel += (clamp((target - shown) * 2.4, -top, top) - vel) * (1 - Math.exp(-dt * 9.6)); shown = clamp(shown + vel * dt, 0, END);
    frame(shown, now / 1000, 1 - Math.exp(-dt * 11));
  }
  shoot(); celebrate(); words(shown, now); sound.follow(shown);
}
let before = 0;
function celebrate() {                               // a few bright notes when the secret is out, and again when he lands
  if (RM) return; for (const at of [73.3, 79.6]) if (before < at && shown >= at) sound.pop(); before = shown;
}
function crossFade() {                               // hold the old picture on top and let it go
  const c = $("#still"), v = $("#view"); shoot(); c.width = v.width; c.height = v.height; c.getContext("2d").drawImage(v, 0, 0);
  c.classList.remove("fade"); c.style.opacity = 1; c.offsetWidth; c.classList.add("fade"); c.style.opacity = 0;
}
function glide(i) { hand.on = false; hand.goal = i; lineUp(); }
function step(d) { glide(clamp(d > 0 ? Math.floor(hand.goal + .02) + 1 : Math.ceil(hand.goal - .02) - 1, 0, LAST)); }
function skip(i = CARD) {
  if (!root.classList.contains("ready")) return; if (!entered) enter();
  const t = REST[i], go = () => { glide(i); vel = 0; shown = t; lampWarm = 3; if (!RM) frame(t, performance.now() / 1000, 1); };
  if (RM) return go(); $("#cover").classList.add("on"); setTimeout(() => { go(); $("#cover").classList.remove("on"); }, 360);
}
function enter() {
  if (entered) return; entered = true; sound.start(); sound.tick(); lampWarm = 0; shown = 0; last = performance.now();
  root.classList.remove("waiting"); glide(0); $("#film").inert = false; $("#gate").classList.add("gone"); $("#gate").inert = true; $("#sound").classList.add("on"); $("#sound").inert = false; document.activeElement?.blur();
}
$("#enter").addEventListener("click", enter);
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const onButton = document.activeElement?.tagName === "BUTTON";
  if (e.key === "k" || e.key === "K") { if (!e.repeat) skip(); return; }
  if (!entered || root.classList.contains("flat")) return;
  if (e.key === "ArrowDown" || (e.key === " " && !onButton)) { e.preventDefault(); if (!e.repeat) step(e.shiftKey && e.key === " " ? -1 : 1); }
  else if (e.key === "End" || e.key === "Home") { e.preventDefault(); if (!e.repeat) skip(e.key === "End" ? LAST : 0); }
  else if (e.key === "PageDown") { e.preventDefault(); if (!e.repeat) step(1); }
  else if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); if (!e.repeat) step(-1); }
});
let corner = [];
addEventListener("pointerdown", e => { if (e.clientX > 90 || e.clientY > 90) return; const n = performance.now(); corner = corner.filter(t => n - t < 900); corner.push(n); if (corner.length > 2) { corner = []; skip(); } });

/* ============================================================
   LOADING
   ============================================================ */
let pct = 0, goal = 0;
const counter = setInterval(() => { if (pct < goal) { pct = Math.min(goal, pct + 3); $("#count").textContent = pct; $("#gate").style.setProperty("--p", pct / 100); } }, 16);
const breathe = () => new Promise(r => setTimeout(r, 0));
function quiet() {                                   // no 3D here: tell the story in type alone
  clearInterval(counter); root.classList.add("flat"); root.classList.remove("waiting"); $("#gate").remove(); $("#sound").remove();
}
async function load() {
  history.scrollRestoration = "manual"; scrollTo(0, 0); root.classList.add("waiting"); $("#film").inert = true; $("#sound").inert = true;
  try { renderer = new THREE.WebGLRenderer({ canvas: $("#view"), antialias: false, powerPreference: "high-performance" }); } catch { return quiet(); }
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // the soft one: PCFSoftShadowMap is now only an old name for it
  maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true; white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const steps = [
    () => Promise.all(['400 40px "Young Serif"', '700 20px Nunito'].map(f => document.fonts.load(f))),
    () => { T.hinoki = wood(1536, 1024, "#f3e0c0", "#c69c69", { bands: 26, planks: 3, uneven: 1, pores: 1.1 }); },
    () => { T.oak = wood(768, 512, "#c79f70", "#7d5836", { bands: 13, uneven: 1, pores: 1.6, off: 6 }); },
    () => { T.dark = wood(256, 256, "#ffffff", "#e9d6cc", { bands: 7, off: 2 }); },
    () => { T.linen = canvasTex(512, 512, weave("#f2ede3", .11, 56), { repeat: [1, 1] }); T.linenBig = canvasTex(512, 512, weave("#808080", .3, 64), { color: false, repeat: [9, 13] }); T.brushed = canvasTex(512, 128, (g, w, h) => { for (let y = 0; y < h; y++) { const k = 150 + rnd(0, 105) | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(0, y, w, 1); } }, { color: false });
      T.speckle = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(74,48,28,${rnd(.10, .5)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(.6, 2.1), rnd(1, 4), 0, 0, 7); g.fill(); } }); },
    () => { T.stone = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = 150 + n2(x * .09, y * .09) * 60 + rnd(-22, 22) | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, y, 2, 2); } });
      T.nori = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#1f3d2c"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.strokeStyle = rnd() > .5 ? `rgba(70,100,74,${rnd(.1, .4)})` : `rgba(5,9,6,${rnd(.2, .6)})`; g.lineWidth = rnd(.6, 2.4); const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.3), l = rnd(3, 18); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
      T.slab = aside(() => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const s = Math.pow(rnd(), 4) * 9 + .7; g.fillStyle = ["rgba(90,96,92,.42)", "rgba(255,255,255,.7)", "rgba(176,128,98,.45)", "rgba(120,140,138,.4)"][rnd(0, 4) | 0]; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), s, s * rnd(.5, 1), rnd(0, 3), 0, 7); g.fill(); } }, { repeat: [1.8, 1.8] }));
      T.bamboo = canvasTex(64, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,84,36,${rnd(.04, .2)})`; g.fillRect(rnd(0, w), 0, rnd(.6, 2), h); } }); },
    () => { T.env = buildEnv(); buildCounter(); buildLamp(); buildCup(); },
    () => { buildSticks(); buildTowel(); },
    () => { buildSeats(); buildPrep(); },
    () => aside(() => { const kit = buildRoom({ canvasTex, rnd, n2, n1, T, set, scene, COL }), long = kit.run(kit.tiles(1024, 512, 40, 4, { gap: .07, soft: .16 }), 1, 1); Object.assign(set.under, { map: long[0], bumpMap: long[1], bumpScale: 1.4 }); }),
    () => { buildAprons(); T.room = roomEnv(renderer); { const seen = new Set(), lit = o => [o.material].flat().forEach(m => { if (!m?.isMeshStandardMaterial || seen.has(m)) return; seen.add(m); m.envMap = T.room; m.envMapIntensity = m.metalness > .5 ? 1.5 : m.isMeshPhysicalMaterial ? .32 : .22; if (!m.defines?.USE_PANES) throughWindow(m); }); scene.traverse(lit); } set.party = buildParty({ canvasTex, rnd, n2, T, piece: set.roll.piece }); scene.add(set.party.all); set.gifts = buildGifts({ canvasTex, RoundedBoxGeometry }); set.party.all.add(set.gifts.all); buildMood(); },
    () => { sizeUp(); },
    // draw every shot once behind the black, so every shader and texture is already on the graphics card
    async () => { lampWarm = 3; set.aprons.visible = set.prep.visible = true; goal = 92; renderer.setRenderTarget(rt);   // compile for the lens, not for the bare screen
      const parts = []; scene.traverse(o => { if (o.isMesh || o.isPoints) parts.push(o); });          // the slowest step on a first visit: build the shaders a few at a time so the counter keeps moving
      for (let i = 0; i < parts.length; i += 6) { const g = new THREE.Group(); g.children = parts.slice(i, i + 6); await renderer.compileAsync(g, camera, scene); goal = 92 + Math.round(i / parts.length * 5); }
      const film = [...REST, 26, 30.5, 34, 54, 57, 61]; for (let i = 0; i < film.length; i++) { frame(film[i], 0, 1); shoot(); goal = 97 + Math.round(i / film.length * 2); await breathe(); } lampWarm = 0; frame(0, 0, 1); shoot(); },
  ];
  for (let i = 0; i < steps.length; i++) { await breathe(); await steps[i](); goal = i === steps.length - 1 ? 100 : Math.round((i + 1) / steps.length * 90); }
  while (pct < 100) await new Promise(r => setTimeout(r, 30));
  clearInterval(counter); $("#enter").disabled = false; root.classList.add("ready"); requestAnimationFrame(loop); last = performance.now();
  if (DEV) window.dev = { party: set.party, ms: performance.now(), programs: renderer.info.programs.length, fx(d, a = true) { useDof = d; useAo = a; }, THREE, scene, camera, set, frame, shoot, sizeUp, sun, quality, posCurve, lookCurve, pace, get state() { return { shown, tall, useDof, dpr, showing: showing?.el.textContent.trim().replace(/\s+/g, " ") }; }, seek(t) { hand.on = false; hand.goal = uOf(t); lineUp(); vel = 0; shown = t; lampWarm = 3; frame(t, performance.now() / 1000, 1); }, yAt, timeAt, hand, uOf, sound };
}
load().catch(e => { console.error(e); quiet(); });
