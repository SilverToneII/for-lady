/* The part where the seaweed turns into dinner.
   Everything here lives in the mat's own space: x runs away from the camera (the way it rolls), z runs across the screen, y is up. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const land = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t < .72 ? Math.pow(t / .72, 2) : 1 - Math.sin((t - .72) / .28 * Math.PI) * .045; };   // falls, then settles

export const MAKE = { rice: [36.5, 39.2], seeds: [40.2, 41.8], cucumber: [42.9, 44.4], avocado: [45.7, 47.2], salmon: [48.5, 50.0], roll: [51.8, 55.6], open: [56.2, 57.7], away: [57.6, 58.8], cut: [59.3, 63.1], plate: [63.75, 65.85] };
const W = .172, L = .142, X0 = -.089, R = .0215, N = 40, STEP = .0052, PIECES = 8, PW = W / PIECES, END = X0 + L;

export function buildRoll({ canvasTex, rnd, n2, T, mat, knife, sticks, strings, stickQ, table }) {
  const cast = m => { m.castShadow = m.receiveShadow = true; return m; }, std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1);

  /* where a point s along the sheet, h above it, ends up once the roll has travelled as far as c */
  const out = { x: 0, y: 0, a: 0 };
  function wrap(s, h, c, r, aMax = 99) {
    const a = (c - s) / r; if (a <= 0) { out.x = s; out.y = h; out.a = 0; return out; }
    const k = Math.min(a, aMax), rr = r - h - .0016 * smooth(5.8, 6.7, k), rest = (a - k) * r;
    out.x = c - rr * Math.sin(k) - rest * Math.cos(k); out.y = r - rr * Math.cos(k) + rest * Math.sin(k); out.a = k; return out;
  }

  /* --- seaweed --- */
  const NX = 90, NZ = 12, ng = new THREE.PlaneGeometry(L, W, NX, NZ); ng.rotateX(-Math.PI / 2);
  const np = ng.attributes.position, ns = new Float32Array(np.count), nw = new Float32Array(np.count);
  for (let i = 0; i < np.count; i++) { ns[i] = np.getX(i) + L / 2 + X0; nw[i] = n2(np.getX(i) * 60 + 40, np.getZ(i) * 60 + 40) * .0011; }
  const nori = cast(new THREE.Mesh(ng, phys({ map: T.nori, bumpMap: T.nori, bumpScale: .8, roughness: .5, side: THREE.DoubleSide, sheen: .3 }))); nori.position.y = .0052; mat.add(nori);

  /* --- rice: a soft bed with separate grains on top --- */
  const riceMat = phys({ color: "#fffaf0", roughness: .55, clearcoat: .25, clearcoatRoughness: .5, sheen: .4, sheenColor: new THREE.Color("#fff2dc") }), RL = .119, RH = .0052;
  const bed = new THREE.PlaneGeometry(RL, W - .003, 60, 40); bed.rotateX(-Math.PI / 2); const bp = bed.attributes.position, bs = new Float32Array(bp.count), bh = new Float32Array(bp.count);
  for (let i = 0; i < bp.count; i++) { const e = Math.min(1, Math.min(RL / 2 - Math.abs(bp.getX(i)), W / 2 - .0015 - Math.abs(bp.getZ(i))) / .005); bs[i] = bp.getX(i) + RL / 2 + X0 + .002; bh[i] = .0006 + (RH - .0014) * Math.sqrt(Math.max(0, e)) + (n2(i * .37, i * .11) - .5) * .001; }
  const bedMesh = cast(new THREE.Mesh(bed, std({ color: "#efe6d4", roughness: .9, side: THREE.DoubleSide }))); bedMesh.position.y = .0052; mat.add(bedMesh);
  const G = 2700, gg = new THREE.SphereGeometry(1, 7, 5); gg.scale(.0033, .00135, .00145);
  const grains = cast(new THREE.InstancedMesh(gg, riceMat, G)); grains.frustumCulled = false; grains.position.y = .0052; mat.add(grains);
  const gr = []; for (let i = 0; i < G; i++) { const u = rnd(), z = rnd(-1, 1) * (W / 2 - .003), edge = Math.min(1, Math.min(u * RL, (1 - u) * RL, W / 2 - Math.abs(z)) / .005);
    gr.push({ s: X0 + .003 + u * (RL - .003), z, h: RH * (.55 + .45 * edge) + rnd(-.0012, .0006), yaw: rnd(0, 6.28), tip: rnd(-.5, .5), at: rnd() * .55 + Math.abs(z) / W * .5, up: rnd(.06, .13), k: rnd(.85, 1.15) }); }

  /* --- toasted sesame --- */
  const SN = 150, sg = new THREE.SphereGeometry(1, 8, 6); sg.scale(.0017, .0006, .00105);
  const seeds = cast(new THREE.InstancedMesh(sg, std({ color: "#ffffff", roughness: .6 }), SN)); seeds.frustumCulled = false; seeds.position.y = .0052; mat.add(seeds);
  const sd = []; for (let i = 0; i < SN; i++) { sd.push({ s: X0 + rnd(.008, .112), z: rnd(-1, 1) * (W / 2 - .008), yaw: rnd(0, 6.28), at: rnd(), up: rnd(.08, .15) }); seeds.setColorAt(i, new THREE.Color(rnd() > .32 ? "#e2b878" : "#241c16").multiplyScalar(rnd(.8, 1.1))); }

  /* --- the fillings, each its own shape and skin --- */
  const long = (w, h, r, len = W + .004) => new RoundedBoxGeometry(w, h, len, 5, r);
  const cukeSkin = canvasTex(256, 512, (g, w, h) => { g.fillStyle = "#1f4a22"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "120,165,84" : "14,40,18"},${rnd(.1, .4)})`; g.fillRect(rnd(0, w), 0, rnd(1, 7), h); } });
  const cukeFlesh = canvasTex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "#a9cf82"); q.addColorStop(.3, "#d9ebb8"); q.addColorStop(1, "#e8f1cd"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const y = i / 26 * h + rnd(-4, 4), x = w * rnd(.55, .78); g.fillStyle = "rgba(250,250,226,.75)"; g.beginPath(); g.ellipse(x, y, 26, 6, .25, 0, 7); g.fill(); g.strokeStyle = "rgba(150,180,100,.5)"; g.lineWidth = 1.5; g.stroke(); } });
  const avoTex = canvasTex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "#5d8a2c"); q.addColorStop(.14, "#9dbe4f"); q.addColorStop(.5, "#d5dc83"); q.addColorStop(1, "#ece6a4"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "255,255,220" : "110,140,50"},${rnd(.03, .12)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(2, 10), rnd(6, 34), 0, 0, 7); g.fill(); } });
  const fishTex = canvasTex(512, 1024, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#f2703a"); q.addColorStop(.5, "#ee6230"); q.addColorStop(1, "#f58450"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.lineCap = "round";
    for (let i = -3; i < 15; i++) { const y = i / 12 * h; for (const [lw, a] of [[30, .16], [16, .4], [7, .75]]) { g.strokeStyle = `rgba(255,222,196,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(-20, y); g.bezierCurveTo(w * .3, y + 74, w * .7, y + 74, w + 20, y + 14); g.stroke(); } }
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${rnd() > .5 ? "255,190,150" : "190,60,20"},.09)`; g.lineWidth = 1.5; const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y + rnd(10, 40)); g.stroke(); } });
  const wet = (map, o = {}) => phys({ map, roughness: .38, clearcoat: .6, clearcoatRoughness: .22, ...o });
  const flesh = wet(cukeFlesh), skin = wet(cukeSkin), avo = wet(avoTex, { roughness: .5, clearcoat: .3 }), fish = wet(fishTex, { clearcoat: .8 });
  /* [mesh, where it lands along s, where it ends up in the finished roll, lift, step, delay] */
  const fill = [];
  const lay = (geo, m, s, dx, dy, h, key, delay, zoff = 0, tilt = 0) => { const o = cast(new THREE.Mesh(geo, m)); mat.add(o); fill.push({ o, s, dx, dy, h, key, delay, zoff, tilt }); };
  const cuke = long(.0088, .0082, .0014); lay(cuke, [skin, flesh, flesh, flesh, flesh, flesh], X0 + .035, -.0068, -.0050, .0041, "cucumber", 0, .001, .01); lay(cuke, [flesh, skin, flesh, flesh, flesh, flesh], X0 + .0445, .0036, -.0082, .0041, "cucumber", .22, -.002, -.012);
  for (let j = 0; j < 3; j++) { const g = long(.0105, .0070, .0030, W / 3 + .006); lay(g, avo, X0 + .0560 + (j % 2) * .0012, .0078, .0016, .0036 + (j % 2) * .0006, "avocado", j * .16, (j - 1) * W / 3, (j - 1) * .035 + .02); }
  const salmon = long(.0128, .0108, .0022); lay(salmon, fish, X0 + .0405, -.0026, .0052, .0140, "salmon", 0, 0, -.008);

  /* --- the finished pieces, with a proper cut face --- */
  const face = canvasTex(1024, 1024, (g, w) => {
    const c = w / 2, u = c / R; g.fillStyle = "#0c130e"; g.fillRect(0, 0, w, w); g.save(); g.beginPath(); g.arc(c, c, c * .945, 0, 7); g.clip(); g.fillStyle = "#e2d6bd"; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1500; i++) { const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * c * .95; g.save(); g.translate(c + Math.cos(a) * d, c + Math.sin(a) * d); g.rotate(rnd(0, 6.28)); const l = rnd(26, 40), b = rnd(14, 19); g.fillStyle = "rgba(120,96,60,.30)"; g.beginPath(); g.ellipse(2, 4, l, b, 0, 0, 7); g.fill(); const q = g.createLinearGradient(0, -b, 0, b); q.addColorStop(0, "#fffaf0"); q.addColorStop(1, "#e9dfc9"); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, l, b, 0, 0, 7); g.fill(); g.restore(); }
    const box = (dx, dy, bw, bh, r, rot, paint) => { const big = 1.28; dx *= 1.18; dy *= 1.18; bw *= big; bh *= big; g.save(); g.translate(c + dx * u, c - dy * u); g.rotate(rot); const W2 = bw * u, H2 = bh * u; g.shadowColor = "rgba(70,45,20,.5)"; g.shadowBlur = 16; g.beginPath(); g.roundRect(-W2 / 2, -H2 / 2, W2, H2, r * u); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent"; g.clip(); paint(W2, H2); g.restore(); };
    const cu = (W2, H2) => { const q = g.createLinearGradient(-W2 / 2, 0, W2 / 2, 0); q.addColorStop(0, "#1f4a22"); q.addColorStop(.10, "#2f6a2c"); q.addColorStop(.16, "#a4cc7a"); q.addColorStop(.5, "#dcecbe"); q.addColorStop(1, "#edf4d6"); g.fillStyle = q; g.fillRect(-W2, -H2, W2 * 2, H2 * 2); for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,236,.85)"; g.beginPath(); g.ellipse(W2 * .24, (i - 1) * H2 * .3, W2 * .13, H2 * .07, .3, 0, 7); g.fill(); } };
    box(-.0070, -.0056, .0090, .0086, .0013, .12, cu); box(.0030, -.0088, .0090, .0086, .0013, Math.PI / 2 * 3 + .1, cu);
    box(.0084, .0010, .0092, .0118, .0036, -.25, (W2, H2) => { const q = g.createLinearGradient(W2 / 2, 0, -W2 / 2, 0); q.addColorStop(0, "#5d8a2c"); q.addColorStop(.18, "#a9c659"); q.addColorStop(1, "#ece6a4"); g.fillStyle = q; g.fillRect(-W2, -H2, W2 * 2, H2 * 2); });
    box(-.0030, .0062, .0146, .0112, .0022, -.12, (W2, H2) => { g.fillStyle = "#f06a35"; g.fillRect(-W2, -H2, W2 * 2, H2 * 2); for (let i = -3; i < 5; i++) for (const [lw, a] of [[22, .22], [9, .8]]) { g.strokeStyle = `rgba(255,224,200,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(i * W2 * .24 - 40, H2); g.quadraticCurveTo(i * W2 * .24 + 30, 0, i * W2 * .24 + 10, -H2); g.stroke(); } });
    for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), d = rnd(.55, .84) * c; g.save(); g.translate(c + Math.cos(a) * d, c + Math.sin(a) * d); g.rotate(rnd(0, 6)); g.fillStyle = rnd() > .3 ? "#d6a35c" : "#2a2019"; g.beginPath(); g.ellipse(0, 0, 21, 11, 0, 0, 7); g.fill(); g.restore(); } g.restore();
  });
  const round = [], rr = .0019; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; round.push(new THREE.Vector2(R - rr + Math.sin(a) * rr, PW / 2 - rr + Math.cos(a) * rr)); }
  const tube = new THREE.LatheGeometry([...round.map(p => new THREE.Vector2(p.x, -p.y)).reverse(), ...round].sort((a, b) => a.y - b.y), 72);
  { const p = tube.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (n2(a * 2 + 9, p.getY(i) * 120 + 9) - .5) * .035; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } tube.computeVertexNormals(); }
  const noriSide = phys({ color: "#cfd8cf", map: T.nori, bumpMap: T.nori, bumpScale: 1, roughness: .48, sheen: .3 }), cutFace = phys({ map: face, bumpMap: face, bumpScale: 1.6, roughness: .5, clearcoat: .3, clearcoatRoughness: .4 });
  const disc = new THREE.CircleGeometry(R - .0008, 64), pieces = [];
  const grain = (geo, from, len) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, .46 + .077 * (from + p.getY(i) * len) / W); uv.needsUpdate = true; return geo; };   // one continuous sheet of seaweed, cut or not
  for (let i = 0; i < PIECES; i++) { const g = new THREE.Group(), side = cast(new THREE.Mesh(grain(tube.clone(), W - PW * (i + .5), 1), noriSide)); g.add(side); [1, -1].forEach(d => { const f = cast(new THREE.Mesh(disc, cutFace)); f.rotation.x = -d * Math.PI / 2; f.rotation.z = d > 0 ? 0 : Math.PI; f.position.y = d * (PW / 2 + .00015); g.add(f); }); table.add(g); pieces.push(g); }

  const whole = new THREE.Group(), lg = tube.clone(); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sign(p.getY(i)) * (W - PW) / 2); } let grown = 0;   // still in one piece
  whole.add(cast(new THREE.Mesh(lg, noriSide))); [1, -1].forEach(d => { const f = cast(new THREE.Mesh(disc, cutFace)); f.rotation.x = -d * Math.PI / 2; f.position.y = d * (W / 2 + .00015); whole.add(f); }); whole.rotation.x = Math.PI / 2; table.add(whole);

  /* --- one frame of cooking --- */
  const home = { p: knife.position.clone(), q: knife.quaternion.clone() }, m0 = mat.position.clone(), cos = Math.cos(mat.rotation.y), sin = Math.sin(mat.rotation.y);
  const cx = m0.x + END * cos, cz = m0.z - END * sin, kq = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), kq2 = new THREE.Quaternion(); let was = "";
  function sheets(c) {
    for (let i = 0; i < np.count; i++) { wrap(ns[i], nw[i] * (c > X0 ? .4 : 1), c, R); np.setXY(i, out.x, out.y); } np.needsUpdate = true; ng.computeVertexNormals();
  }
  function rice(t, c) {
    const k = clamp((t - MAKE.rice[0]) / (MAKE.rice[1] - MAKE.rice[0])), up = smooth(.25, .95, k); bedMesh.visible = grains.visible = k > 0 && t < MAKE.open[0]; if (!grains.visible) return;
    for (let i = 0; i < bp.count; i++) { wrap(bs[i], mix(-.0009, bh[i], up), c, R); bp.setXY(i, out.x, out.y); } bp.needsUpdate = true; bed.computeVertexNormals();
    for (let i = 0; i < G; i++) { const g = gr[i], f = clamp((k - g.at * .72) / .28), e = f * f; wrap(g.s, g.h + (1 - e) * g.up * (c > X0 ? 0 : 1), c, R); V.set(out.x, out.y, g.z); Q.setFromEuler(E.set(0, g.yaw + (1 - e) * 5, g.tip * .5 + out.a + (1 - e) * 4)); const s = f > 0 ? g.k : 0; M.compose(V, Q, S.set(s, s, s)); grains.setMatrixAt(i, M); } grains.instanceMatrix.needsUpdate = true;
  }
  function sesame(t, c) {
    const k = clamp((t - MAKE.seeds[0]) / (MAKE.seeds[1] - MAKE.seeds[0])); seeds.visible = k > 0 && t < MAKE.open[0]; if (!seeds.visible) return;
    for (let i = 0; i < SN; i++) { const g = sd[i], f = clamp((k - g.at * .65) / .35), e = f * f; wrap(g.s, RH + .0008 + (1 - e) * g.up, c, R); V.set(out.x, out.y, g.z); Q.setFromEuler(E.set(0, g.yaw, out.a + (1 - e) * 6)); const s = f > 0 ? 1 : 0; M.compose(V, Q, S.set(s, s, s)); seeds.setMatrixAt(i, M); } seeds.instanceMatrix.needsUpdate = true;
  }
  function bamboo(c, aMax, flat) {
    const lift = i => .030 * Math.pow(clamp((i - 32) / 8), 1.8) * (1 - flat), rm = R + .0076;
    const put = (x, h, i) => { wrap(x, h - .0048 * smooth(0, .3, (c - x) / rm), c, rm, aMax); if (c <= x) out.y = h; out.y += lift(i); };
    for (let i = 0; i < N; i++) { put((i - N / 2) * STEP, .0024, i); V.set(out.x, Math.max(.0024, out.y), 0); M.compose(V, stickQ, S.set(1, 1, 1)); sticks.setMatrixAt(i, M); } sticks.instanceMatrix.needsUpdate = true;
    strings.forEach(({ geo, z, base }) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const s = base[i * 3], h = base[i * 3 + 1], j = s / STEP + N / 2; put(s, h, j); p.setXYZ(i, out.x, Math.max(.0004, out.y), base[i * 3 + 2]); } p.needsUpdate = true; });
  }
  function set(t) {
    t = clamp(t, 30, 67); const key = t.toFixed(4); if (key === was) return; was = key;
    const p = smooth(...MAKE.roll, t), c = mix(X0 - .002, END, p), open = smooth(...MAKE.open, t), away = smooth(...MAKE.away, t), done = t >= MAKE.open[0], rolled = t > MAKE.roll[0];
    nori.visible = !done; if (!done) sheets(c); rice(t, c); sesame(t, c);
    bamboo(mix(X0 - .016, END, p), mix(3.0, 0, open), smooth(50.5, 52, t)); mat.position.set(m0.x - away * .05, m0.y, m0.z - away * .52); mat.visible = away < 1;
    // fillings drop in, then get carried round with the roll
    for (const f of fill) { const [a, b] = MAKE[f.key], k = land(a + f.delay * (b - a), a + (f.delay + .6) * (b - a), t); f.o.visible = t > a + f.delay * (b - a) && !done; if (!f.o.visible) continue;
      const q = smooth(.12, .62, p), roll = Math.max(0, (c - X0) / R) * smooth(.3, 1, p), aim = -(L / R) * smooth(.3, 1, p) + (L / R); void roll;
      const ex = f.dx * Math.cos(aim) + f.dy * Math.sin(aim), ey = -f.dx * Math.sin(aim) + f.dy * Math.cos(aim), hold = Math.max(c, f.s - .004);
      f.o.position.set(mix(f.s, hold + ex, q), .0052 + mix(RH + f.h + (1 - k) * .16, R + ey * .8, q), f.zoff + (1 - k) * .05); f.o.rotation.set((1 - k) * .5, f.tilt * (1 - q), -aim * q * 0 + (1 - k) * .4); }
    // slicing: a row of clean pulls from right to left
    const cp = clamp((t - MAKE.cut[0]) / (MAKE.cut[1] - MAKE.cut[0])) * 7, n = Math.min(6, Math.floor(cp)), f = cp >= 7 ? 1 : cp - n, cutsDone = i => clamp(cp - i - .50, 0, .22) / .22;   // the gap opens around the blade while it is down
    const hop = Math.sin(clamp((t - MAKE.away[0]) / 1.1) * Math.PI) * .012, base = m0.y + R, pl = i => smooth(MAKE.plate[0] + i * .12, MAKE.plate[0] + 1.2 + i * .12, t);
    const cuts = cp >= 7 ? 7 : n + (f >= .50 ? 1 : 0), left = PIECES - cuts; whole.visible = done && left > 1;
    if (whole.visible) { if (grown !== left) { grown = left; grain(lg, W / 2 * left / PIECES, left / PIECES); } let s = 0; for (let j = 0; j < cuts; j++) s -= .0019 * smooth(0, 1, cutsDone(j)); whole.scale.y = left / PIECES; whole.position.set(cx, base + .0052 * (1 - away) + hop, cz - W / 2 + PW * left / 2 + s); }
    pieces.forEach((g, i) => { g.visible = done && (i < cuts || left === 1); if (!g.visible) return; let slide = 0; for (let j = 0; j < 7; j++) slide += smooth(0, 1, cutsDone(j)) * (i <= j ? .5 : -.5) * .0038;
      const e = pl(i), row = i % 2, col = i >> 1, z = cz + W / 2 - PW * (i + .5) + slide; V.set(mix(cx, cx - .052 + row * .062, e), base + .0052 * (1 - away) + hop + Math.sin(e * Math.PI) * .035 + e * (PW / 2 - R + .0004), mix(z, m0.z + .087 - col * .058, e));
      g.position.copy(V); g.rotation.set(mix(Math.PI / 2, 0, e), 0, 0); g.rotation.order = "YXZ"; g.rotation.y = e * (.35 + i * .5) * .5; });
    // the knife leaves its place, works, and goes back
    const go = smooth(58.0, 59.25, t) * (1 - smooth(63.25, 64.2, t)); if (go <= 0) { knife.position.copy(home.p); knife.quaternion.copy(home.q); return; }
    // it always aims at where the roll is now (every cut nudges the rest along), goes straight down, and only moves over once it is clear
    const plane = j => cz + W / 2 - PW * (j + 1) - .0019 * j - .0011, zz = mix(plane(n), plane(Math.min(6, n + 1)), n < 6 ? smooth(.80, 1, f) : 0), down = smooth(.04, .48, f) * (1 - smooth(.60, .86, f)), pull = smooth(.10, .56, f) - smooth(.74, 1, f);
    V.set(cx - .125 - pull * .040, m0.y + .0168 + (1 - down) * .049, zz); knife.position.lerpVectors(home.p, V, go); knife.position.y += Math.sin(go * Math.PI) * (t > 62 ? .085 : .055); kq2.setFromAxisAngle(new THREE.Vector3(0, 0, 1), .11 * (1 - down)).multiply(kq); knife.quaternion.copy(home.q).slerp(kq2, go);
  }
  const piece = () => { const g = new THREE.Group(); pieces[0].children.forEach((c, i) => { const k = c.clone(); if (!i) k.geometry = tube; g.add(k); }); return g; };   // for the party
  return { set, piece };
}
