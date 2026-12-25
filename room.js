/* The room itself: plaster, tile, timber, a shelf of pottery, and windows with the afternoon coming through them. */
import * as THREE from "three";

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const WALL = -1.62, FLOOR = -.94, CEIL = 1.86, SIDE = 3, FRONT = 2.7, SHELF = .80;

/* ---- window light: sunshine only arrives through the panes ---- */
const wallPanes = { value: 1 }, roomPanes = { value: 1 }, paneTime = { value: 0 };
THREE.ShaderChunk.lights_pars_begin = `#ifdef USE_PANES
  uniform float uPanes, uPaneTime;
  float slat(float v, float period, float gap, float s){ float d = abs(mod(v, period) - period * .5); return 1.0 - smoothstep(period * .5 - gap - s, period * .5 - gap + s, d); }
  float panes(vec3 viewPos){ vec3 p = (viewPos - viewMatrix[3].xyz) * mat3(viewMatrix); vec2 k = vec2(p.z + .667 * (p.x + 3.0), p.y + .60 * (p.x + 3.0) + .13);
    float m = slat(k.x, .34, .016, .020) * slat(k.y, .52, .018, .022) * slat(k.x + .34, 1.70, .13, .030);
    vec2 l = k * 5.0 + vec2(sin(uPaneTime * .5) * .10, cos(uPaneTime * .37) * .07); float leaf = sin(l.x * 2.1 + sin(l.y * 1.7)) + sin(l.y * 2.9 + 1.3 + sin(l.x * 1.3 + 2.0)) + .5 * sin(l.x * 5.3 - l.y * 3.1);
    m *= mix(1.0, smoothstep(-1.9, .5, leaf), .5); return mix(1.0, mix(.10, 1.12, m), uPanes); }
#endif
` + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", `getDirectionalLightInfo( directionalLight, directLight );
		#ifdef USE_PANES
		directLight.color *= panes( geometryPosition );
		#endif`);
export function throughWindow(m, wall) {
  const before = m.onBeforeCompile; m.defines = { ...m.defines, USE_PANES: "" };
  m.onBeforeCompile = function (s, r) { before?.call(m, s, r); s.uniforms.uPanes = wall ? wallPanes : roomPanes; s.uniforms.uPaneTime = paneTime; };
}
export function windowLight(time, party) { paneTime.value = time; roomPanes.value = .72 * (1 - party); wallPanes.value = mix(.92, .60, party); }

export function buildRoom({ canvasTex, rnd, n2, n1, T, set, scene, COL }) {
  const std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o), C = h => new THREE.Color(h), V2 = (x, y) => new THREE.Vector2(x, y);
  const g = set.room = new THREE.Group(); scene.add(g);
  const add = (geo, mat, x, y, z, casts = true, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = casts; m.receiveShadow = true; parent.add(m); return m; };
  const pixels = (w, h, f, color) => canvasTex(w, h, c => { const im = c.createImageData(w, h), d = im.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const k = f(x / w, y / h) * 255; d[i] = d[i + 1] = d[i + 2] = k; d[i + 3] = 255; } c.putImageData(im, 0, 0); }, { color, repeat: [1, 1] });

  /* --- plaster: cloudy pigment, trowel marks, and the darkness that gathers in corners --- */
  const trowel = pixels(512, 512, (u, v) => { const a = n2(u * 7 + n2(u * 5, v * 5) * 2, v * 16), b = n2(u * 60, v * 60), c = n2(u * 190, v * 190); return .5 + (a - .5) * .55 + (b - .5) * .18 + (c - .5) * .16; }, false); trowel.repeat.set(3, 1.5);
  const wallMap = pixels(1024, 512, (u, v) => {
    const x = (u - .5) * SIDE * 2, y = mix(CEIL, FLOOR, v); let k = .93 + (n2(u * 9 + 3, v * 5) - .5) * .13 + (n2(u * 30, v * 16) - .5) * .07 + (n2(u * 110, v * 60) - .5) * .035;
    k *= 1 - .34 * Math.exp(-(CEIL - y) / .16) - .30 * Math.exp(-(SIDE - Math.abs(x)) / .22); const s = SHELF - y; if (s > 0) k *= 1 - .42 * Math.exp(-s / .075); else k *= 1 - .16 * Math.exp(s / .05); return clamp(k); }, true);
  const plaster = std({ color: "#c4e9fa", emissive: "#bfe6f8", emissiveIntensity: .10, map: wallMap, bumpMap: trowel, bumpScale: 1.6, roughness: .96 });
  add(new THREE.PlaneGeometry(SIDE * 2, CEIL - FLOOR), plaster, 0, (CEIL + FLOOR) / 2, WALL, false); throughWindow(plaster, true);
  const side = std({ color: "#c4e9fa", bumpMap: trowel, bumpScale: 1.6, roughness: .96 }); [-1, 1].forEach(s => { const m = add(new THREE.PlaneGeometry(FRONT - WALL, CEIL - FLOOR), side, s * SIDE, (CEIL + FLOOR) / 2, (FRONT + WALL) / 2, false); m.rotation.y = -s * Math.PI / 2; });
  const lid = add(new THREE.PlaneGeometry(SIDE * 2, FRONT - WALL), std({ color: "#f7f2e8", emissive: "#e9dfcf", emissiveIntensity: .22, bumpMap: trowel, bumpScale: 1, roughness: 1 }), 0, CEIL, (FRONT + WALL) / 2, false); lid.rotation.x = Math.PI / 2;
  const oak = std({ map: T.oak[0], bumpMap: T.oak[1], bumpScale: .7, roughness: .62 }), beamGeo = (w, h, d) => { const b = new THREE.BoxGeometry(w, h, d), uv = b.attributes.uv, p = b.attributes.position, n = b.attributes.normal; const long = w >= d; for (let i = 0; i < uv.count; i++) { const a = long ? p.getX(i) : p.getZ(i), c = Math.abs(n.getY(i)) > .5 ? (long ? p.getZ(i) : p.getX(i)) : p.getY(i); uv.setXY(i, a / 1.2 + .3, c / .5 + .37); } return b; };
  for (let i = -2; i <= 2; i++) add(beamGeo(.10, .13, FRONT - WALL), oak, i * 1.15 + .2, CEIL - .065, (FRONT + WALL) / 2, false);

  /* --- tiles: each one fired a little differently --- */
  const tiles = (w, h, nx, ny, { gap = .05, vary = .16, soft = .10, grout = .60 } = {}) => {
    const tone = Array.from({ length: nx * ny }, () => rnd(-1, 1)), tip = Array.from({ length: nx * ny }, () => [rnd(-1, 1), rnd(-1, 1)]), cell = (u, v) => { const X = u * nx, Y = v * ny, i = Math.min(nx - 1, X | 0), j = Math.min(ny - 1, Y | 0), fx = X - i, fy = Y - j, ax = w / nx, ay = h / ny, s = Math.min(ax, ay), e = Math.min(Math.min(fx, 1 - fx) * ax, Math.min(fy, 1 - fy) * ay) / s; return [j * nx + i, fx, fy, e]; };
    return [pixels(w, h, (u, v) => { const [i, , , e] = cell(u, v), inn = smooth(gap * .6, gap * 1.5, e); return mix(grout, clamp(.90 + tone[i] * vary * .5 + (n2(u * nx * 2.3, v * ny * 2.3) - .5) * .12 - (1 - smooth(gap, gap + .14, e)) * .10), inn); }, true),
      pixels(w, h, (u, v) => { const [i, fx, fy, e] = cell(u, v); return clamp(.12 + smooth(gap * .5, gap + soft, e) * .62 + ((fx - .5) * tip[i][0] + (fy - .5) * tip[i][1]) * .16 + (n2(u * nx * 3, v * ny * 3) - .5) * .10); }, false)];
  };
  const small = tiles(1024, 512, 16, 8), run = (pair, x, y) => pair.map(t => { const c = t.clone(); c.repeat.set(x, y); return c; });
  const top = .20, wt = run(small, 5, (top - FLOOR) / .6), glaze = phys({ color: "#a5d8e4", map: wt[0], bumpMap: wt[1], bumpScale: 1.6, roughness: .24, clearcoat: .5, clearcoatRoughness: .16 }); throughWindow(glaze, true);
  add(new THREE.BoxGeometry(SIDE * 2, top - FLOOR, .012), glaze, 0, (top + FLOOR) / 2, WALL + .006, false);
  add(beamGeo(SIDE * 2, .022, .024), oak, 0, top + .011, WALL + .012);

  /* --- peg rail and a shelf of pottery --- */
  add(beamGeo(SIDE * 2, .062, .018), oak, 0, .505, WALL + .009);
  const pegs = new THREE.CylinderGeometry(.0075, .0095, .058, 14); pegs.rotateX(Math.PI / 2 - .16); for (let x = -2.6; x <= 2.61; x += .325) if (Math.abs(Math.abs(x) - .325) > .02) add(pegs, oak, x, .507, WALL + .044);
  add(beamGeo(4.6, .030, .20), oak, 0, SHELF - .015, WALL + .10); [-1.9, -.65, .65, 1.9].forEach(x => { add(beamGeo(.026, .11, .022), oak, x, SHELF - .085, WALL + .012); const b = add(beamGeo(.024, .020, .19), oak, x, SHELF - .068, WALL + .088); b.rotation.x = -.62; });
  const pot = (pts, mat, x, z = 0, s = 1) => { const m = add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(a => V2(...a))).getPoints(40), 48), mat, x, SHELF, WALL + .10 + z); m.scale.setScalar(s); m.rotation.y = rnd(0, 6); return m; };
  const ware = (c, r = .45, o = {}) => phys({ color: c, map: T.speckle, roughness: r, clearcoat: .35, clearcoatRoughness: .3, side: THREE.DoubleSide, ...o }), rice = ware("#f4eee2"), sage = ware("#8fa893"), ink = ware("#3f6076", .32), clay = ware("#b97a58", .85, { clearcoat: 0 }), char = ware("#4d4a47", .7);
  const bowl = [[0, .004], [.030, .004], [.032, 0], [.036, .006], [.058, .024], [.070, .052], [.068, .053], [.054, .028], [.030, .012], [0, .011]], vase = [[0, 0], [.040, 0], [.052, .03], [.058, .075], [.044, .125], [.021, .160], [.019, .185], [.026, .198], [.022, .197], [.015, .18]], jar = [[0, 0], [.044, 0], [.048, .008], [.048, .096], [.043, .106], [.049, .110], [.049, .122], [.012, .130], [.010, .140], [.014, .150], [0, .154]], cup = [[0, .003], [.026, .003], [.034, .010], [.037, .075], [.035, .076], [.031, .014], [0, .010]], jug = [[0, 0], [.036, 0], [.056, .035], [.054, .08], [.034, .115], [.036, .14], [.033, .139], [.031, .115], [.048, .08], [0, .012]], plate = [[0, .004], [.05, .004], [.054, 0], [.10, .014], [.099, .017], [.05, .008], [0, .008]];
  const stack = (pts, mat, x, n, dy, z = 0) => { for (let i = 0; i < n; i++) { const m = pot(pts, mat, x + rnd(-.003, .003), z); m.position.y += i * dy; } };
  stack(bowl, rice, -2.02, 4, .019); pot(jar, char, -1.80); pot(vase, sage, -1.55, .01, 1.12); stack(cup, ink, -1.36, 1, 0, .02); stack(cup, ink, -1.27, 1, 0, -.02); pot(jug, rice, -1.08, 0, 1.15); stack(plate, rice, -.80, 7, .0085); pot(jar, clay, -.52, 0, 1.05); pot(jar, clay, -.39, .01, .82);
  stack(bowl, sage, -.17, 3, .020); pot(vase, ink, .06, 0, .98); stack(cup, rice, .24, 2, .05); stack(cup, rice, .33, 1, 0, .03); pot(jug, clay, .55, 0, 1.1); stack(bowl, ink, .80, 5, .018); pot(jar, rice, 1.0, 0, 1.1); pot(vase, char, 1.60, 0, 1.2); stack(plate, sage, 1.86, 5, .0085); pot(jug, rice, 2.08);
  { // a trailing plant
    const px = 1.29, n = 190, leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.bezierCurveTo(.022, .006, .020, .032, 0, .050); leaf.bezierCurveTo(-.020, .032, -.022, .006, 0, 0); const lg = new THREE.ShapeGeometry(leaf, 6), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.abs(lp.getX(i)) * .35 - lp.getY(i) * lp.getY(i) * 3); lg.computeVertexNormals();
    pot([[0, 0], [.042, 0], [.058, .08], [.060, .088], [.054, .088], [.05, .07], [0, .07]], clay, px, .02, 1.05); const m = new THREE.InstancedMesh(lg, std({ color: "#ffffff", roughness: .55, side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), vines = Array.from({ length: 11 }, (_, i) => ({ a: i / 11 * Math.PI * 1.5 - .75 + rnd(-.2, .2), l: rnd(.10, .46) })), stem = std({ color: "#5f7a45", roughness: .8 });
    const along = (v, k) => { const out = .055 + .05 * Math.sin(Math.min(1, k * 2.2) * 1.57), drop = Math.max(0, k * v.l - .05); return new THREE.Vector3(px + Math.sin(v.a) * out + Math.sin(k * 5 + v.a * 9) * .012, SHELF + .10 + .035 * Math.sin(Math.min(1, k * 3) * Math.PI) - drop * 1.15, WALL + .12 + Math.max(-.02, Math.cos(v.a) * out + .02)); };
    vines.forEach(v => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .15, .3, .5, .75, 1].map(k => along(v, k))), 24, .0013, 5), stem); t.castShadow = true; g.add(t); });
    for (let i = 0; i < n; i++) { const v = vines[i % 11], k = ((i / 11 | 0) + rnd()) / 18, p = along(v, k), s = rnd(.7, 1.25) * mix(1.1, .75, k); E.set(rnd(.3, 1.1) + Math.PI, rnd(-1, 1) + v.a, rnd(-.8, .8), "YXZ"); M.compose(p, Q.setFromEuler(E), new THREE.Vector3(s, s, s)); m.setMatrixAt(i, M); m.setColorAt(i, C("#3f6b3a").lerp(C("#86a65a"), rnd())); } m.castShadow = m.receiveShadow = true; g.add(m); }

  /* --- underfoot --- */
  const slab = tiles(1024, 1024, 5, 5, { gap: .012, vary: .10, soft: .02, grout: .55 }); slab.forEach(t => t.repeat.set(3, 2.2)); const ground = add(new THREE.PlaneGeometry(SIDE * 2, FRONT - WALL), std({ color: "#b9b1a4", map: slab[0], bumpMap: slab[1], bumpScale: .8, roughness: .55 }), 0, FLOOR, (FRONT + WALL) / 2, false); ground.rotation.x = -Math.PI / 2;

  /* --- the street side: a timber screen of windows with a garden behind --- */
  const garden = canvasTex(256, 160, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#fbfaf0"); q.addColorStop(.45, "#e6eed6"); q.addColorStop(1, "#b9c39a"); c.fillStyle = q; c.fillRect(0, 0, w, h); c.filter = "blur(3px)";
    for (let i = 0; i < 260; i++) { const y = rnd(.12, 1), r = rnd(3, 17); c.fillStyle = `hsla(${rnd(70, 125)},${rnd(22, 46)}%,${rnd(34, 74) + (1 - y) * 12}%,${rnd(.2, .6)})`; c.beginPath(); c.arc(rnd(0, w), y * h, r * (.5 + y * .5), 0, 7); c.fill(); } for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,252,235,${rnd(.25, .7)})`; c.beginPath(); c.arc(rnd(0, w), rnd(0, h * .7), rnd(2, 7), 0, 7); c.fill(); } });
  const view = new THREE.MeshBasicMaterial({ map: garden, color: C("#ffffff").multiplyScalar(1.05), fog: false }), glass = new THREE.Mesh(new THREE.PlaneGeometry(SIDE * 2, 2.1), view); glass.position.set(0, FLOOR + 1.13, FRONT + .02); glass.rotation.y = Math.PI; g.add(glass);
  const frontWall = add(new THREE.PlaneGeometry(SIDE * 2, .66), side, 0, CEIL - .33, FRONT, false); frontWall.rotation.y = Math.PI;
  for (let x = -3; x <= 3.01; x += .5) add(beamGeo(.045 + (Math.round(x * 2) % 3 === 0 ? .045 : 0), 2.2, .05), oak, x, FLOOR + 1.1, FRONT - .02, false); [.05, .62, 1.18, 1.74, 2.18].forEach((y, i) => add(beamGeo(SIDE * 2, i % 4 ? .024 : .10, .045), oak, 0, FLOOR + y, FRONT - .02, false));

  return { tiles, run, small };
}

/* what glazed and polished things see: a dim room, one bright wall of windows */
export function roomEnv(renderer) {
  const s = new THREE.Scene(), C = h => new THREE.Color(h), box = (w, h, d, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); }; s.background = C("#a9b3ad").multiplyScalar(.75);
  box(12, .2, 12, "#efe6d8", .75, 0, 3, 0); box(12, .2, 12, "#a08f7c", .45, 0, -2, 0); for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) { box(.95, .75, .1, "#fff6e6", 5.5, i * 1.1, -.5 + j * .9, 5); box(.1, .75, .95, "#ffefd8", 7, -5, -.5 + j * .9, i * 1.1); }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .015).texture; g.dispose(); return t;
}

/* soft darkness where things meet, read from the depth of the picture */
export const AO = `uniform vec2 uTan; uniform float uAo, uKeep; varying vec2 vUv;
  vec3 at(vec2 uv){ float z = dist(uv); return vec3((uv * 2.0 - 1.0) * uTan * z, -z); }
  void main(){ vec3 P = at(vUv); float z = -P.z; vec3 N = normalize(cross(dFdx(P), dFdy(P))); float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, R = .035 + .055 * z, o = 0.0;
    vec2 S = min(vec2(R / z) / uTan * .5, vec2(.12)); for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.0), a = float(i) * 2.39996 + spin; vec3 v = at(vUv + vec2(cos(a), sin(a)) * r * S) - P; float d = dot(v, v); o += max(0.0, dot(v, N) - .012 * z * .5) / (sqrt(d) + .001) * max(0.0, 1.0 - d / (R * R)); }
    float k = clamp(1.0 - o / 12.0 * 2.3, 0.0, 1.0), on = uAo * mix(1.0, smoothstep(1.55, 1.95, z), uKeep); if (z > 13.0) on = 0.0; gl_FragColor = vec4(vec3(mix(1.0, k, on)), 1.0); }`;
