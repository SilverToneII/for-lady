/* The guest of honour: modelled from scratch, soft all over, and he can dance.
   He is one unit tall here, standing on y = 0 and facing +z. */
import * as THREE from "three";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, DEEP = .86;                 // a little flatter front to back

export function buildParty({ canvasTex, rnd, n2, T, piece }) {
  const cast = m => { m.castShadow = m.receiveShadow = true; return m; }, phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
  const all = new THREE.Group(), star = new THREE.Group(), body = new THREE.Group(); all.add(star); star.add(body);
  const R = y => .318 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y * 2 - 1.02), 3.1)), .44) * (1 - .05 * smooth(.35, 0, y));
  const at = (y, a, off = 0, out = new THREE.Vector3()) => { const r = R(y) + off; return out.set(Math.sin(a) * r, y, Math.cos(a) * r * DEEP); };   // a = 0 is the front
  const skin = (y0, y1, off, mat, ny = 60, na = 96) => { const g = new THREE.PlaneGeometry(1, 1, na, ny), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const y = mix(y0, y1, p.getY(i) + .5), a = (p.getX(i)) * TAU; at(y, a, typeof off === "function" ? off(y, a) : off, v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const m = cast(new THREE.Mesh(g, mat)); body.add(m); return m; };

  // fluffy rice
  const white = std({ color: "#ffffff", emissive: "#fff6ee", emissiveIntensity: .20, roughness: 1 }), curl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), white, 5200); cast(curl); curl.castShadow = false; skin(.012, .992, -.012, white);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i < 5200; i++) { const q = rnd(), y = q < .26 ? .012 + q / .26 * .125 : .448 + (q - .26) / .74 * .36, a = rnd(0, TAU); at(y, a, -.006 + rnd(0, .008), P); const s = rnd(.0075, .0155); S.set(s * rnd(.8, 1.3), s, s * rnd(.8, 1.2)); Q.setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), 0)); curl.setMatrixAt(i, M.compose(P, Q, S)); }
  body.add(curl);
  // seaweed wrap, velvety
  const velvet = canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#1f8259"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.strokeStyle = rnd() > .5 ? `rgba(120,205,160,${rnd(.05, .2)})` : `rgba(6,60,38,${rnd(.05, .22)})`; g.lineWidth = 1.4; const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y + rnd(4, 10)); g.stroke(); } });
  skin(.13, .455, (y, a) => .020 + .010 * Math.sin((y - .13) / .325 * Math.PI) + (n2(a * 2 + 9, y * 9) - .5) * .006, phys({ map: velvet, roughness: .9, sheen: 1, sheenColor: new THREE.Color("#7fe0b0"), sheenRoughness: .5, side: THREE.DoubleSide }));
  // salmon, draped over the top
  const fish = canvasTex(1024, 1024, (g, w, h) => {
    const q = g.createLinearGradient(w * .12, 0, w * .92, 0); q.addColorStop(0, "#ffc79a"); q.addColorStop(.3, "#ff9470"); q.addColorStop(.65, "#fb6f50"); q.addColorStop(1, "#ea4a35"); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#fffaf3"; g.lineCap = "round"; g.lineWidth = 44; for (const [x, k] of [[.20, .13], [.44, .17], [.70, .15], [.90, .10]]) { g.beginPath(); g.moveTo(w * x, h); g.bezierCurveTo(w * (x - .02), h * .62, w * (x + k * .4), h * .30, w * (x + k * 1.5), h * .06); g.stroke(); }
    for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(255,255,255,${rnd(.02, .10)})`; g.lineWidth = 1.5; const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y + rnd(-6, 6)); g.stroke(); } });
  const edge = a => { const c = Math.cos(a), s = Math.abs(Math.sin(a)); return .60 + .155 * smooth(.15, 1, c) - .035 * smooth(.75, 1, s) + (c < 0 ? .02 * c : 0); };
  { const NA = 120, NV = 46, g = new THREE.PlaneGeometry(1, 1, NA, NV), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3(), prof = [];
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) * TAU, k = .5 - p.getY(i), e = edge(a), f = Math.min(1, k / .86), y = mix(.996, e, Math.pow(f, 1.25)), fold = clamp((k - .86) / .14), puff = .064 * Math.pow(Math.sin(Math.min(1, f * .9 + .12) * Math.PI * .62), .8);
      at(y, a, mix(puff, .004, smooth(0, 1, fold)), v); v.y += (.045 * (1 - f * f)) - .022 * Math.sin(fold * Math.PI); v.x *= 1.02; p.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, v.x / .86 + .5, (v.y - .5) / .56); }
    g.computeVertexNormals(); body.add(cast(new THREE.Mesh(g, phys({ map: fish, roughness: .85, sheen: .8, sheenColor: new THREE.Color("#ffd9c9"), side: THREE.DoubleSide }))));
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; prof.push(at(edge(a) - .008, a, .030)); }
    body.add(cast(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof, true), 200, .0165, 10, true), std({ color: "#ff9a2e", roughness: .8 })))); }
  // face
  const face = new THREE.Group(); body.add(face); const jet = phys({ color: "#14100f", roughness: .12, clearcoat: 1 }), spark = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), eyes = [];
  const on = (x, y, off) => { const r = R(y) + off; return new THREE.Vector3(x, y, Math.sqrt(Math.max(0, r * r - x * x)) * DEEP); };
  [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.copy(on(s * .108, .635, .016)); const b = cast(new THREE.Mesh(new THREE.SphereGeometry(.034, 32, 24), jet)); b.scale.set(1, 1.14, .7); e.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.0095, 16, 12), spark); h.position.set(-.010, .014, .024); e.add(h); const h2 = new THREE.Mesh(new THREE.SphereGeometry(.0045, 12, 8), spark); h2.position.set(.011, -.010, .025); e.add(h2); face.add(e); eyes.push(e);
    const c = new THREE.Mesh(new THREE.SphereGeometry(.034, 24, 16), std({ color: "#ff9db4", roughness: .95 })); c.position.copy(on(s * .178, .555, .008)); c.scale.set(1.1, .8, .42); c.rotation.y = s * .55; face.add(c); });
  const smile = [[-.056, .572], [-.047, .549], [-.026, .543], [-.006, .554], [0, .568], [.006, .554], [.026, .543], [.047, .549], [.056, .572]].map(([x, y]) => on(x, y, .020));
  face.add(cast(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smile), 60, .0085, 10), jet))); [smile[0], smile[8]].forEach(p => { const d = new THREE.Mesh(new THREE.SphereGeometry(.0085, 12, 10), jet); d.position.copy(p); face.add(d); });
  // small fluffy arms and feet, so there is something to dance with
  const nub = (len, r) => { const g = new THREE.Group(), n = 230, core = cast(new THREE.Mesh(new THREE.CapsuleGeometry(r * .9, len, 8, 20), white)); core.position.y = -len / 2; g.add(core); const f = cast(new THREE.InstancedMesh(curl.geometry, white, n));
    for (let i = 0; i < n; i++) { const y = -len - r + (i + .5) / n * (len + 2 * r), a = i * 2.39996, d = y > 0 ? Math.sqrt(Math.max(0, r * r - y * y)) : y < -len ? Math.sqrt(Math.max(0, r * r - (y + len) ** 2)) : r; const s = rnd(.0075, .014); f.setMatrixAt(i, M.compose(P.set(Math.cos(a) * d, y, Math.sin(a) * d), Q.identity(), S.set(s, s, s))); } g.add(f); return g; };
  const arms = [-1, 1].map(s => { const a = nub(.140, .044); a.position.set(s * .318, .515, .05); body.add(a); return a; }), feet = [-1, 1].map(s => { const f = nub(.012, .062); f.position.set(s * .135, .062, .10); f.scale.set(1.05, .8, 1.35); star.add(f); return f; });
  // the keychain comes too
  const steel = std({ color: "#dfe5ea", metalness: 1, roughness: .22, envMap: T.env, envMapIntensity: 1.3 }), tag = cast(new THREE.Mesh(new THREE.TorusGeometry(.026, .009, 10, 28), white)), chain = new THREE.Group(); tag.position.y = 1.055; body.add(tag); chain.position.y = 1.075; body.add(chain);
  const bead = new THREE.SphereGeometry(.0105, 14, 10), beads = []; for (let i = 0; i < 22; i++) { const b = cast(new THREE.Mesh(bead, steel)); chain.add(b); beads.push(b); }

  /* --- the backing dancers: tonight's dinner --- */
  const crew = [[-.205, -.13], [-.10, -.20], [.165, -.17], [.27, -.07], [.335, .11], [.37, -.18], [.46, -.05], [.02, -.24]].map(([x, z], i) => { const g = new THREE.Group(), p = piece(); p.rotation.x = Math.PI / 2; p.position.y = .0215; g.add(p); [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0021, 12, 10), jet); e.position.set(s * .0062, .0262, .0112); g.add(e); }); const m = new THREE.Mesh(new THREE.TorusGeometry(.0026, .0007, 8, 16, Math.PI), jet); m.rotation.z = Math.PI; m.position.set(0, .0235, .0112); g.add(m);
    g.position.set(x, 0, z); g.scale.setScalar(2.1); all.add(g); return { g, x, z, i }; });

  /* --- bunting --- */
  const flags = [], cols = ["#ff7a5c", "#ffd65c", "#2f9d70", "#ffb3c1", "#ffffff"]; const tri = new THREE.Shape([new THREE.Vector2(-.034, 0), new THREE.Vector2(.034, 0), new THREE.Vector2(0, -.075)]), tg = new THREE.ShapeGeometry(tri), hang = x => .47 - .10 * (1 - Math.pow(Math.abs(((x + 3) % 1.2) / .6 - 1), 2));
  for (let i = 0; i < 34; i++) { const x = -1.35 + i * .082, f = cast(new THREE.Mesh(tg, std({ color: cols[i % 5], roughness: .9, side: THREE.DoubleSide }))); f.position.set(x, hang(x), -.34); all.add(f); flags.push(f); }
  all.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => { const x = -1.4 + i * .036; return new THREE.Vector3(x, hang(x), -.342); })), 200, .0022, 6), std({ color: "#ffffff" })));

  const SIZE = .30, SX = .045; star.scale.setScalar(SIZE); star.position.set(SX, 0, .05);
  /* t: scroll seconds, b: beats */
  function set(t, b, still) {
    all.visible = t > 77.2; if (!all.visible) return;
    const drop = clamp((t - 78.5) / 1.1), fall = 1 - drop * drop, landed = drop >= 1, go = still ? 0 : smooth(79.8, 80.6, t), bar = Math.floor(b / 8) % 4, k = b % 8, pulse = Math.abs(Math.sin(b * Math.PI)), hit = Math.pow(1 - pulse, 3);
    const soft = smooth(0, .5, k) * (1 - smooth(7.5, 8, k)); let x = 0, y = pulse * .07, spin = Math.sin(b * Math.PI / 2) * .22, lean = Math.sin(b * Math.PI) * .13, la = .5 + .35 * Math.sin(b * Math.PI), ra = .5 - .35 * Math.sin(b * Math.PI);
    if (bar === 1) { la = mix(la, 2.5 + .3 * Math.sin(b * TAU), soft); ra = mix(ra, 2.5 - .3 * Math.sin(b * TAU), soft); spin = mix(spin, Math.sin(b * Math.PI) * .12, soft); y += soft * pulse * .10; }                     // hands in the air
    if (bar === 2) { x = Math.sin(k / 8 * TAU) * .30 * soft; la = mix(la, 1.5 + Math.sin(b * Math.PI) * .9, soft); ra = mix(ra, 1.5 + Math.sin(b * Math.PI) * -.9, soft); lean += Math.cos(k / 8 * TAU) * .10 * soft; }       // side to side
    if (bar === 3) { spin += smooth(1, 3, k) * TAU + smooth(5, 7, k) * TAU; y += (Math.sin(clamp((k - 1) / 2) * Math.PI) + Math.sin(clamp((k - 5) / 2) * Math.PI)) * .26; la = ra = mix(la, 1.7, soft); }                     // two jumping spins
    const squash = 1 - .13 * hit * go - (landed ? .28 * Math.sin(clamp((t - 79.6) / .7) * Math.PI) : 0) + (landed ? 0 : .10 * drop), wide = 1 / Math.sqrt(squash);
    star.position.set(SX + x * go * SIZE, fall * .95 + y * go * SIZE, .05); star.rotation.y = -.12 + spin * go; body.rotation.z = lean * go; body.scale.set(wide, squash, wide);
    arms[0].rotation.z = -(landed ? mix(.45, la, go) : 2.4); arms[1].rotation.z = landed ? mix(.45, ra, go) : 2.4; arms.forEach((a, i) => { a.rotation.x = -.25 * go * Math.sin(b * Math.PI + i * 2); });
    feet.forEach((f, i) => { const s = i ? 1 : -1; f.position.y = .062 + Math.max(0, Math.sin(b * Math.PI + (i ? Math.PI : 0))) * .06 * go; f.rotation.x = -Math.max(0, Math.sin(b * Math.PI + (i ? Math.PI : 0))) * .5 * go; f.rotation.y = s * .25; });
    const bl = b % 6.5, blink = still ? 1 : 1 - .92 * Math.sin(clamp((bl - 6.1) / .4) * Math.PI); eyes.forEach(e => { e.scale.y = blink; });
    const sw = -lean * go * 2.6 + Math.sin(b * Math.PI - .9) * .35 * go, up = landed ? .55 * go * pulse : 1; beads.forEach((d, i) => { const q = i / 21 * TAU, h = (1 - Math.cos(q)) * .5; d.position.set(Math.sin(q) * .030 + Math.sin(sw) * h * .23, h * mix(.13, .23, up), .02 + h * .05); });
    crew.forEach(({ g, x: cx, z, i }) => { const inn = smooth(78.9 + i * .09, 79.7 + i * .09, t), bb = b * Math.PI + (i % 2) * Math.PI / 2, j = Math.abs(Math.sin(bb)); g.visible = inn > 0; g.position.set(cx, Math.sin(inn * Math.PI) * .12 + j * .045 * go * inn, z); g.scale.setScalar(2.1 * Math.max(.001, inn)); g.rotation.set(0, Math.sin(b * Math.PI / 2 + i) * .4 * go, Math.sin(b * Math.PI + i * .8) * .22 * go); });
    flags.forEach((f, i) => { f.rotation.x = Math.sin(b * .9 + i * .7) * .16 * (still ? 0 : 1); });
  }
  return { all, set };
}
