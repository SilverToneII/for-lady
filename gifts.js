/* Christmas, for the last shot only: soft snow through the room and a few wrapped presents on the counter. */
import * as THREE from "three";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 2412; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

export function buildGifts({ canvasTex, RoundedBoxGeometry }) {
  const all = new THREE.Group(), cast = m => { m.castShadow = m.receiveShadow = true; return m; }, std = o => new THREE.MeshStandardMaterial(o);

  const paper = (ground, mark, draw) => std({ roughness: .62, map: canvasTex(512, 512, (g, w) => { g.fillStyle = ground; g.fillRect(0, 0, w, w); g.fillStyle = g.strokeStyle = mark; draw(g, w); }) });
  const dots = (g, w) => { for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc((x + (y % 2 ? .75 : .25)) * w / 6, (y + .5) * w / 6, 11, 0, 7); g.fill(); } };
  const stripes = (g, w) => { for (let i = 0; i < 8; i++) g.fillRect((i + .3) * w / 8, 0, w / 8 * .36, w); };
  const trees = (g, w) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const a = (x + (y % 2 ? .75 : .25)) * w / 4, b = (y + .5) * w / 4; for (const [r, h] of [[13, -20], [19, -4], [25, 14]]) { g.beginPath(); g.moveTo(a, b + h - 18); g.lineTo(a + r, b + h + 8); g.lineTo(a - r, b + h + 8); g.fill(); } g.fillRect(a - 4, b + 20, 8, 12); } };

  function gift(w, h, d, wrap, silk) {
    const g = new THREE.Group(), ribbon = std({ color: silk, roughness: .38 }), put = (geo, m, x, y, z) => { const o = cast(new THREE.Mesh(geo, m)); o.position.set(x, y, z); g.add(o); return o; }, r = w * .17;
    put(new RoundedBoxGeometry(w, h, d, 3, .002), wrap, 0, h / 2, 0); put(new RoundedBoxGeometry(w * 1.05, h * .24, d * 1.05, 3, .002), wrap, 0, h * .90, 0);
    for (const k of [0, 1]) { const a = k ? r : w, b = k ? d : r; put(new RoundedBoxGeometry(a + (k ? 0 : .0016), h, b + (k ? .0016 : 0), 2, .0006), ribbon, 0, h / 2, 0); put(new RoundedBoxGeometry(a * (k ? 1 : 1.05) + .0016, h * .24 + .0016, b * (k ? 1.05 : 1) + .0016, 2, .0006), ribbon, 0, h * .90, 0); }
    const top = h * 1.02, loop = new THREE.TorusGeometry(w * .15, w * .042, 10, 32); for (const s of [-1, 1]) { const o = put(loop, ribbon, s * w * .165, top + w * .115, 0); o.scale.set(1.25, .82, 1.7); o.rotation.set(0, s * .25, s * .42);
      const tail = put(new RoundedBoxGeometry(w * .34, w * .025, w * .13, 2, .0005), ribbon, s * w * .20, top + w * .025, w * .16); tail.rotation.set(.10, -s * .75, -s * .06); }
    const knot = put(new THREE.SphereGeometry(w * .075, 20, 14), ribbon, 0, top + w * .075, 0); knot.scale.set(1, .85, 1.1); all.add(g); return g;
  }
  const boxes = [
    { g: gift(.110, .088, .095, paper("#1f6b4a", "#e9f0dc", trees), "#d8452b"), wide: [-.455, 0, -.17, .32, 1], tall: [-.150, 0, .205, .35, .62] },
    { g: gift(.066, .056, .066, paper("#d8452b", "#fff3e2", dots), "#fff8ea"), wide: [-.452, .0905, -.17, -.25, 1], tall: [.205, 0, .235, -.4, .80] },
    { g: gift(.086, .060, .078, paper("#fff6e6", "#cf4326", stripes), "#1f6b4a"), wide: [-.345, 0, -.085, -.38, 1], tall: [-.085, 0, .255, -.35, .60] },
  ];

  const flake = canvasTex(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.45, "rgba(255,255,255,.95)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, w, w); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const TOP = .82, snow = [[150, .020], [110, .030], [46, .042]].map(([n, size]) => {
    const geo = new THREE.BufferGeometry(), at = Array.from({ length: n }, () => ({ x: rnd(-1.15, 1.15), y: rnd(0, TOP), z: rnd(-.32, .46), v: rnd(.045, .085), a: rnd(0, 6.28), w: rnd(.010, .030) }));
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.PointsMaterial({ map: flake, color: "#ffffff", size, transparent: true, depthWrite: false, opacity: 0 }), o = new THREE.Points(geo, m); o.frustumCulled = false; all.add(o); return { p: geo.attributes.position, at, m };
  });

  /* t: scroll seconds, time: real seconds, tall: phone */
  function set(t, time, tall, still) {
    all.visible = t > 78.6; if (!all.visible) return; if (still) time = 0;
    boxes.forEach((b, i) => { const [x, y, z, yaw, k] = tall ? b.tall : b.wide, q = clamp((t - 80 - i * .42) / .8), s = q <= 0 ? 0 : q >= 1 ? 1 : 1 - Math.pow(1 - q, 3) * Math.cos(q * 7.5); b.g.visible = s > .001; b.g.position.set(x, y, z); b.g.rotation.y = yaw + (1 - q) * .9; b.g.scale.set(k * Math.max(.001, s), k * Math.max(.001, mix(s, s * s, .5)), k * Math.max(.001, s)); });
    const on = smooth(79.4, 82, t); for (const { p, at, m } of snow) { m.opacity = on * .95; at.forEach((f, i) => { const y = (((f.y - time * f.v) % TOP) + TOP) % TOP; p.setXYZ(i, f.x + Math.sin(time * .7 + f.a) * f.w, y, f.z + Math.cos(time * .5 + f.a) * f.w * .5); }); p.needsUpdate = true; }
  }
  return { all, set };
}
