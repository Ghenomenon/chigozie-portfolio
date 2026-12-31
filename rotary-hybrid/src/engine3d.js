// The engine as a lit 3D model. Sizes are millimetres. The shapes come from the same geometry as the fuel model.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial, PCFShadowMap, Path, PerspectiveCamera, PMREMGenerator, PointLight, RepeatWrapping, SphereGeometry, AdditiveBlending, ConeGeometry, Scene, Shape,
  SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { housing } from '../model.js';

const TAU = Math.PI * 2, PORT = { out: 3.95, in: 5.47 }, NOZZLE = .27, DEEP = 62;
const GAS = { in: 0x4cc4ee, squeeze: 0xf5ac2e, burn: 0xff2f92, out: 0x8a9bb0 };
function job(a) {
  const t = (((a - Math.PI / 2) % (6 * Math.PI)) + 6 * Math.PI) % (6 * Math.PI) / (1.5 * Math.PI);
  return t < 1 ? ['burn', 1 - t] : t < 2 ? ['out', t - 1] : t < 3 ? ['in', t - 2] : ['squeeze', t - 3];
}
const wall = (R, e, t, grow) => {
  const p = housing(t, R, e), dx = -(R * Math.sin(t) + 3 * e * Math.sin(3 * t)), dy = R * Math.cos(t) + 3 * e * Math.cos(3 * t), n = Math.hypot(dx, dy);
  return [p[0] + dy / n * grow, p[1] - dx / n * grow, Math.atan2(-dx, dy)];
};
const trace = (into, points) => { points.forEach((p, i) => into[i ? 'lineTo' : 'moveTo'](p[0], p[1])); into.closePath(); return into; };
const loop = (R, e, grow, n = 160) => Array.from({ length: n }, (_, i) => wall(R, e, TAU * i / n, grow));
const ringOf = (r, n = 64) => Array.from({ length: n }, (_, i) => [Math.cos(TAU * i / n) * r, Math.sin(TAU * i / n) * r]);
const teeth = (r, n, high) => Array.from({ length: n * 4 }, (_, i) => { const at = [-.34, -.15, .15, .34][i % 4], q = r + (i % 4 === 1 || i % 4 === 2 ? high : -high), t = TAU * (Math.floor(i / 4) + at) / n; return [Math.cos(t) * q, Math.sin(t) * q]; });
const solid = (shape, depth, bevel = 0, steps = 2) => new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: 24 }).translate(0, 0, bevel);
function flank(R, bulge, scale = 1, n = 26) {
  const out = [];
  for (let k = 0; k < 3; k += 1) { const at = (t, r) => [Math.cos(t) * r * scale, Math.sin(t) * r * scale], p = at(TAU * k / 3, R), c = at(TAU * (k + .5) / 3, R / 2 + bulge * 2), q = at(TAU * (k + 1) / 3, R); for (let i = 0; i < n; i += 1) { const s = i / n, u = 1 - s; out.push([u * u * p[0] + 2 * u * s * c[0] + s * s * q[0], u * u * p[1] + 2 * u * s * c[1] + s * s * q[1]]); } }
  return out;
}
// A dark studio with long softboxes: this is what the metal reflects.
export function studio(renderer) {
  const s = new Scene(), box = (x, y, z, w, h, d, c, i) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const room = new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: 0x0a1422, side: DoubleSide })); s.add(room);
  // The wide panels sit where the engine's front faces look, so the machined metal reads bright. Gaps between them give it contrast.
  box(-9, -3.2, 11.5, 4.6, 5, .1, 0xffffff, .95); box(-12.8, -2.4, 7, 2, 6, .1, 0xe6f0ff, 1.5); box(-14.6, -2.6, 2, 3.6, 5, .1, 0xffffff, .9); box(-3, 4, 15, 3, 3, .1, 0xffffff, 2.4);
  box(-4, 13, 9, 22, 3.2, .1, 0xffffff, 8); box(15, 1, 6, 2, 16, .1, 0xcfe6ff, 6); box(3, -13, 8, 16, 2, .1, 0x5b86b8, 2); box(0, 6, -14, 20, 4, .1, 0x9cc4ee, 3);
  const p = new PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
function marks(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  if (kind === 'turned') for (let r = 2; r < 362; r += 1.1) { g.beginPath(); g.arc(256, 256, r, 0, TAU); const v = 96 + rnd() * 80; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.2; g.stroke(); }
  else { const d = g.getImageData(0, 0, 512, 512); for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = 100 + rnd() * 70; g.putImageData(d, 0, 0); }
  const t = new CanvasTexture(c); t.anisotropy = 4; return t;
}

// Which way the turning tool ran, so the metal shows fan-shaped highlights like a machined disc.
export function spun() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256);
  for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1) { const t = Math.atan2(127.5 - y, x - 127.5) + Math.PI / 2, i = (y * 256 + x) * 4; d.data[i] = 127.5 + Math.cos(t) * 127.5; d.data[i + 1] = 127.5 + Math.sin(t) * 127.5; d.data[i + 2] = 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return new CanvasTexture(c);
}

// Fuel mist: streaks that start bright at the nozzle and fade away.
function mist() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 150; i += 1) { const x = rnd() * 256, far = 40 + rnd() * 80, f = g.createLinearGradient(0, 0, 0, far), v = .25 + rnd() * .5; f.addColorStop(0, `rgb(200 255 240 / ${v})`); f.addColorStop(1, 'rgb(200 255 240 / 0)'); g.fillStyle = f; g.fillRect(x, 0, 1 + rnd() * 2.4, far); }
  for (let i = 0; i < 160; i += 1) { g.fillStyle = `rgb(255 255 255 / ${rnd() * .6})`; g.fillRect(rnd() * 256, 30 + rnd() * 90, 1.6, 1.6); }
  const t = new CanvasTexture(c); t.wrapS = RepeatWrapping; return t;
}

export function mount(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 100, 6000), world = new Group(); scene.add(world); scene.environment = studio(renderer);
  const key = new DirectionalLight(0xffffff, 2.1); key.position.set(-260, 420, 560); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = 1.2;
  Object.assign(key.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 100, far: 1500 }); scene.add(key, key.target, new AmbientLight(0x8fb4de, .25));
  // A lamp close to the engine, so flat faces fade from bright to dark.
  const lamp = new PointLight(0xffffff, 420000, 0, 2); lamp.position.set(-190, 210, 330); scene.add(lamp); const cool = new PointLight(0x7fc0ff, 160000, 0, 2); cool.position.set(260, -120, 260); scene.add(cool);
  const turned = marks('turned'), cast = marks('cast'); cast.wrapS = cast.wrapT = RepeatWrapping; cast.repeat.set(1 / 60, 1 / 60); turned.repeat.set(1 / 300, 1 / 300); turned.offset.set(.5, .5);
  const grain = spun(); grain.repeat.set(1 / 300, 1 / 300); grain.offset.set(.5, .5);
  const metal = (color, roughness, extra = {}) => new MeshStandardMaterial({ color, metalness: 1, roughness, ...extra });
  const M = {
    graphite: new MeshPhysicalMaterial({ color: 0x4a617b, metalness: .92, roughness: .34, clearcoat: .55, clearcoatRoughness: .22 }), castAlloy: metal(0xa9b3bd, .56, { bumpMap: cast, bumpScale: 1.1 }), plate: metal(0x1a2636, .3), castPlate: metal(0x59646f, .5),
    titan: new MeshPhysicalMaterial({ color: 0xd9e0e8, metalness: 1, roughness: .36, anisotropy: .85, anisotropyMap: grain, bumpMap: turned, bumpScale: .16 }), iron: metal(0xb4bcc4, .4, { bumpMap: cast, bumpScale: .7 }), pocket: metal(0x46586d, .4), steel: metal(0xe4eaf0, .16), dark: metal(0x18222f, .36), brass: metal(0xd9b27a, .24),
    ceramic: new MeshPhysicalMaterial({ color: 0xf7f9fb, metalness: 0, roughness: .16, clearcoat: 1, clearcoatRoughness: .08 }), chrome: metal(0xf2f5f8, .1), teal: new MeshPhysicalMaterial({ color: 0x2fbf9f, metalness: .75, roughness: .24, clearcoat: .8, clearcoatRoughness: .1 }),
    coolant: new MeshStandardMaterial({ color: 0x0c3a36, emissive: 0x38e0bd, emissiveIntensity: 1.1, roughness: .3 }), water: metal(0x26343f, .5),
    air: new MeshStandardMaterial({ color: 0x0b2f42, emissive: 0x2fa9d8, emissiveIntensity: .8, side: DoubleSide }), spent: new MeshStandardMaterial({ color: 0x28313d, emissive: 0x66788e, emissiveIntensity: .45, side: DoubleSide }),
  };
  // Each upgrade has its own finish, so it can light up when it is switched on.
  const F = {}; for (const [k, base] of [['DI', M.teal], ['EGR', M.teal], ['MIL', M.teal], ['CER', M.ceramic]]) { F[k] = base.clone(); F[k].emissive = new Color(k === 'CER' ? 0xffffff : 0x4dffd2); F[k].emissiveIntensity = 0; }
  const pulse = { DI: 0, EGR: 0, MIL: 0, CER: 0 }, spray = new MeshBasicMaterial({ color: 0xe8fffa, map: mist(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }), bead = new MeshBasicMaterial({ color: 0xd8fff5 });
  let units = [], shaft = null, S = null, g = null, made = '', yaw = 0, pitch = 0, wantYaw = 0, wantPitch = 0, size = '', then = 0;

  function unit(e, look) {
    const { R, L } = S, bulge = Math.max(0, 1.5 * g.flank / (R * Math.sqrt(3))), D = DEEP * L / 80, concept = look === 'concept', u = new Group();
    const add = (geo, mat, to = u, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
    const block = concept ? M.graphite : M.castAlloy, ears = [.62, Math.PI - .62, Math.PI + .62, TAU - .62];
    const stand = (t, grow, z, parts) => { const [x, y, turn] = wall(R, e, t, grow), h = new Group(); h.position.set(x, y, z); h.rotation.z = turn - Math.PI / 2; parts.forEach(([pts, mat, seg = 28]) => add(new LatheGeometry(pts.map((p) => new Vector2(p[0], p[1])), seg), mat, h)); u.add(h); return h; };
    const screw = (x, y, z, r, mat = concept ? M.steel : M.dark) => { add(new LatheGeometry([[0, 0], [r, 0], [r, 3.4], [r * .9, 4.2], [r * .56, 4.2]].map((p) => new Vector2(...p)), 22), mat, u, x, y, z).rotation.x = Math.PI / 2; add(new CylinderGeometry(r * .57, r * .57, .6, 6), M.dark, u, x, y, z + 3.4).rotation.x = Math.PI / 2; };
    // Housing: one block with the running surface and the coolant channels cut right through.
    const outer = trace(new Shape(), loop(R, e, 25)); outer.holes.push(trace(new Path(), loop(R, e, 2.6)));
    const busy = [PORT.out, PORT.in, Math.PI / 2, ...(S.DI ? [NOZZLE] : [])], free = (t) => busy.every((b) => Math.abs(Math.atan2(Math.sin(t - b), Math.cos(t - b))) > .25), slots = [];
    for (let n = 0; n < 28; n += 1) {
      const i = n % 14, half = (i + .5) * Math.PI / 14 - Math.PI / 2, t = n < 14 ? half : Math.PI - half; if (!free(t)) continue;
      if (i % 4 === 1) { const [x, y] = wall(R, e, t, 13.5); screw(x, y, D, 4.3); continue; }
      const edge = []; for (let j = 0; j <= 8; j += 1) edge.push(wall(R, e, t + (j / 8 - .5) * .15, 17)); for (let j = 8; j >= 0; j -= 1) edge.push(wall(R, e, t + (j / 8 - .5) * .15, 9.6)); outer.holes.push(trace(new Path(), edge)); slots.push(edge);
    }
    add(solid(outer, D, 1.5, 3), block);
    slots.forEach((s) => add(solid(trace(new Shape(), s), 3), concept ? M.coolant : M.water, u, 0, 0, D * (concept ? .82 : .4)));
    ears.forEach((t) => { const [x, y] = wall(R, e, t, 24); add(new CylinderGeometry(13, 13, D, 36), block, u, x, y, D / 2).rotation.x = Math.PI / 2; add(new CylinderGeometry(9.4, 9.4, 1.4, 32), M.steel, u, x, y, D + .4).rotation.x = Math.PI / 2; screw(x, y, D + 1, 6); });
    const liner = trace(new Shape(), loop(R, e, 3)); liner.holes.push(trace(new Path(), loop(R, e, 0))); add(solid(liner, D + 1.4, .4), S.CER ? F.CER : M.chrome);
    const marks3 = {}, extra = {};
    if (S.CER) { const [x, y] = wall(R, e, 2.62, 1.5); marks3.CER = new Vector3(x, y, D + 1.5); }
    const back = trace(new Shape(), loop(R, e, 27)); add(solid(back, 12, 1.5), concept ? M.plate : M.castPlate, u, 0, 0, -12);
    if (concept) { const trim = trace(new Shape(), loop(R, e, 28)); trim.holes.push(trace(new Path(), loop(R, e, 24))); add(solid(trim, 2.4, .5), M.teal, u, 0, 0, 3); }
    // Port windows in the running surface. Longer expansion keeps the intake open later, so its window reaches further round.
    const window3 = (from, to, mat) => { const ring = [], n = 18; for (let j = 0; j <= n; j += 1) ring.push(wall(R, e, from + (to - from) * j / n, 1.2)); for (let j = n; j >= 0; j -= 1) ring.push(wall(R, e, from + (to - from) * j / n, -.7)); add(solid(trace(new Shape(), ring), D * .62), mat, u, 0, 0, D * .2); };
    window3(PORT.out - .13, PORT.out + .13, M.spent); window3(PORT.in - .14, PORT.in + .14, M.air); if (S.MIL) window3(PORT.in + .15, PORT.in + .52, F.MIL);
    // Ports, plugs, injector and the exhaust gas cooler.
    for (const [name, t] of Object.entries(PORT)) {
      const [x, y, turn] = wall(R, e, t, 0), h = new Group(), wide = name === 'in' && S.MIL ? 28 : 19; h.position.set(x, y, D * .52); h.rotation.z = turn; u.add(h);
      const duct = trace(new Shape(), [[-wide / 2 - 3, -14], [wide / 2 + 3, -14], [wide / 2 + 3, 14], [-wide / 2 - 3, 14]]); duct.holes.push(trace(new Path(), [[-wide / 2, -11], [wide / 2, -11], [wide / 2, 11], [-wide / 2, 11]]));
      const stub = add(solid(duct, 36, .8), concept ? M.steel : M.castAlloy, h, 1); stub.rotation.set(Math.PI / 2, Math.PI / 2, 0); add(new BoxGeometry(34, wide - .6, 21), name === 'in' ? M.air : M.spent, h, 18.4);
      add(new BoxGeometry(5, wide + 26, 34), concept ? M.graphite : M.steel, h, 29); for (const s of [-1, 1]) for (const v of [-1, 1]) add(new CylinderGeometry(2.6, 2.6, 4, 6), M.dark, h, 33, s * (wide / 2 + 8.5), v * 10).rotation.z = Math.PI / 2;
    }
    if (S.MIL) {
      // A second, longer intake runner with a throttle collar feeds the late window.
      const p = wall(R, e, PORT.in + .36, 24), out = (k) => { const q = wall(R, e, PORT.in + .36, k); return new Vector3(q[0], q[1], D * .52); }, q = out(62);
      add(new TubeGeometry(new CatmullRomCurve3([out(18), out(40), new Vector3(q.x + 12, q.y - 2, q.z), new Vector3(q.x + 26, q.y - 20, q.z)], false, 'catmullrom', .4), 50, 11, 26), M.steel);
      for (const k of [27, 34, 41]) { const c = out(k), h = add(new CylinderGeometry(15, 15, 3.4, 40), F.MIL, u, c.x, c.y, c.z); h.rotation.z = p[2] - Math.PI / 2; } marks3.MIL = new Vector3(q.x + 14, q.y - 4, q.z + 10);
    }
    if (concept) stand(Math.PI / 2, 0, D * .52, [[[[0, -1], [3, -1], [3.4, 8], [7, 12], [7, 27]], M.dark], [[[12, 26], [12, 33], [10.5, 34.5], [0, 34.5]], M.steel, 6], [[[7.6, 34], [7.6, 44], [6.6, 47], [6.6, 52], [5, 54], [0, 54]], M.teal], [[[7.9, 37], [8.3, 37.6], [8.3, 39], [7.9, 39.6]], M.chrome], [[[3.2, 54], [3.2, 62], [0, 62]], M.dark]]);
    else for (const t of [1.42, 1.72]) stand(t, 0, D * .52, [[[[0, 0], [2.6, 0], [2.6, 22], [0, 22]], M.steel], [[[6, 22], [6, 29], [5, 30], [0, 30]], M.steel, 6], [[[3.6, 30], [3.1, 45], [2.4, 46.5], [0, 46.5]], M.ceramic], [[[1.7, 46], [1.7, 52], [0, 52]], M.steel]]);
    if (S.DI) stand(NOZZLE, 0, D * .52, [[[[0, 0], [2, 0], [2.4, 11], [5.6, 13], [5.6, 28]], M.dark], [[[8.4, 27], [8.4, 41], [7, 43], [0, 43]], F.DI], [[[5, 43], [5, 48], [0, 48]], M.steel, 6], [[[3, 48], [3, 58], [0, 58]], M.dark]]);
    if (S.DI) {
      const tip = wall(R, e, NOZZLE, 0), end = wall(R, e, NOZZLE, 44), cone = add(new ConeGeometry(20, 54, 48, 1, true), spray, u, tip[0] - Math.cos(tip[2]) * 28, tip[1] - Math.sin(tip[2]) * 28, D * .55); cone.rotation.z = tip[2] - Math.PI / 2; cone.castShadow = cone.receiveShadow = false; extra.spray = cone; marks3.DI = new Vector3(end[0], end[1], D * .6);
      add(new TubeGeometry(new CatmullRomCurve3([new Vector3(end[0] - 4, end[1] + 7, D * .52), new Vector3(end[0] - 6, end[1] + 26, D * .4), new Vector3(end[0] - 34, end[1] + 50, D * .2), new Vector3(end[0] - 60, end[1] + 58, 2)], false, 'catmullrom', .5), 40, 2.6, 14), F.DI);
    }
    if (S.EGR) {
      const a = wall(R, e, PORT.out, 33), b = wall(R, e, PORT.in, 33), low = -(R - e + 64), z = D * .52, at = (x, y) => new Vector3(x, y, z);
      const loop3 = new CatmullRomCurve3([at(a[0], a[1]), at(a[0] * 1.13, a[1] * 1.17), at(a[0] * 1.02, low + 5), at(-44, low), at(0, low), at(44, low), at(b[0] * 1.02, low + 5), at(b[0] * 1.13, b[1] * 1.17), at(b[0], b[1])], false, 'catmullrom', .35); add(new TubeGeometry(loop3, 110, 6.2, 20), M.steel); marks3.EGR = new Vector3(0, low - 13, z);
      extra.path = loop3; extra.beads = [0, 1, 2, 3, 4, 5].map(() => { const m = add(new SphereGeometry(3, 14, 12), bead); m.castShadow = false; return m; });
      for (let i = -7; i <= 7; i += 1) add(new CylinderGeometry(14.5, 14.5, 1.7, 36), F.EGR, u, i * 4.6, low, z).rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) add(new CylinderGeometry(11, 11, 6, 32), M.dark, u, s * 38, low, z).rotation.z = Math.PI / 2;
    }
    // Rotor: milled face over a solid back, a toothed bore, and seals that stand just proud.
    const rotor = new Group(), bore = 3 * e, thick = D - 3, milled = concept, face = milled ? 13 : 7, body = milled ? M.titan : M.iron; u.add(rotor);
    const shape = (holes) => { const s = trace(new Shape(), flank(R - .8, bulge)); s.holes.push(trace(new Path(), ringOf(bore + 5))); holes.forEach((h) => s.holes.push(trace(new Path(), h))); return s; }, pockets = [], from = bore + 17, to = R - 27;
    if (to - from > 9) for (let k = 0; k < 3; k += 1) {
      const spin = (p) => { const t = TAU * k / 3, c = Math.cos(t), s = Math.sin(t); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
      if (milled) for (const side of [-1, 1]) { const far = Math.min(31, (to - from) * .75 + 7), tri = [[from, side * 3.4], [to + 2, side * 3.4], [from, side * far]], soft = []; tri.forEach((p, i) => { const a = tri[(i + 2) % 3], b = tri[(i + 1) % 3]; for (let j = 0; j <= 5; j += 1) { const s = j / 5, u1 = 1 - s, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(6, la * .3, lb * .3), A = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], B = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r]; soft.push([u1 * u1 * A[0] + 2 * u1 * s * p[0] + s * s * B[0], u1 * u1 * A[1] + 2 * u1 * s * p[1] + s * s * B[1]]); } }); pockets.push(soft.map(spin)); }
      else pockets.push(ringOf(1, 28).map(([x, y]) => spin([(from + to) / 2 + x * (to - from) / 2, y * 10])));
    }
    add(solid(shape([]), thick - face, 0), milled ? M.pocket : M.iron, rotor, 0, 0, 1); add(solid(shape(pockets), face, .9, 3), body, rotor, 0, 0, thick - face + 1);
    const seal = trace(new Shape(), flank(R, bulge, .935)); seal.holes.push(trace(new Path(), flank(R, bulge, .915))); add(solid(seal, 2, .3), milled ? M.brass : M.dark, rotor, 0, 0, thick - .5);
    for (const [r, w, m] of [[bore + 11, 1.5, milled ? M.teal : M.dark], [bore + 7.4, .8, M.steel]]) { const s = trace(new Shape(), ringOf(r + w, 90)); s.holes.push(trace(new Path(), ringOf(r - w, 90))); add(solid(s, 2, .3), m, rotor, 0, 0, thick - .6); }
    const cog = trace(new Shape(), ringOf(bore + 5.2, 90)); cog.holes.push(trace(new Path(), teeth(bore, 36, -e * .14))); add(solid(cog, 17, .4), M.steel, rotor, 0, 0, thick - 16);
    add(new CylinderGeometry(bore + 5, bore + 5, thick - 20, 72), M.dark, rotor, 0, 0, (thick - 20) / 2 + 1).rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k += 1) { const t = TAU * k / 3, h = new Group(); h.rotation.z = t; rotor.add(h); add(new BoxGeometry(12, S.CER ? 4.6 : 3, D - 1), S.CER ? F.CER : M.steel, h, R - 6.2, 0, D / 2 + .4); add(new CylinderGeometry(5, 5, 2.4, 28), milled ? M.brass : M.steel, h, R - 14, 0, thick + .8).rotation.x = Math.PI / 2; add(new CylinderGeometry(2, 2, .6, 6), M.dark, h, R - 14, 0, thick + 2.1).rotation.x = Math.PI / 2; }
    // The fixed gear, and the shaft with its nut.
    const pinion = trace(new Shape(), teeth(2 * e, 24, e * .14)); pinion.holes.push(trace(new Path(), ringOf(1.28 * e, 60))); add(solid(pinion, 15, .5), M.steel, u, 0, 0, thick - 14);
    const cap = trace(new Shape(), ringOf(2 * e - 5, 72)); cap.holes.push(trace(new Path(), ringOf(1.28 * e, 60))); add(solid(cap, 5, .6), concept ? M.graphite : M.dark, u, 0, 0, thick - 1); for (let i = 0; i < 6; i += 1) screw(Math.cos(TAU * i / 6) * 1.52 * e, Math.sin(TAU * i / 6) * 1.52 * e, thick + 3.4, e * .11);
    const pin = new Group(); u.add(pin); add(new LatheGeometry([[0, 0], [1.2 * e, 0], [1.2 * e, thick + 11], [1.08 * e, thick + 13], [0, thick + 13]].map((p) => new Vector2(...p)), 48), M.steel, pin).rotation.x = Math.PI / 2;
    add(new CylinderGeometry(.82 * e, .82 * e, 9, 6), M.dark, pin, 0, 0, thick + 17).rotation.x = Math.PI / 2; add(new CylinderGeometry(.46 * e, .4 * e, 6, 30), M.chrome, pin, 0, 0, thick + 24).rotation.x = Math.PI / 2; add(new CylinderGeometry(e * .1, e * .1, 1, 16), concept ? M.teal : M.dark, pin, e * .98, 0, thick + 13).rotation.x = Math.PI / 2;
    // Gas: a thin sheet for each chamber, reshaped every frame, and a light that fires with the burn.
    const gas = [0, 1, 2].map(() => Array.from({ length: 12 }, (_, i) => .03 + i * .084).map((at) => { const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(33 * 2 * 3), 3)); const idx = []; for (let i = 0; i < 32; i += 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx); const m = new Mesh(geo, new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false })); m.frustumCulled = false; m.position.z = D * at; u.add(m); return m; }));
    const flash = new PointLight(0xff9a70, 0, 170, 1.4); flash.position.set(0, R - e - 8, D * .7); u.add(flash);
    return { u, rotor, pin, gas, flash, marks3, extra, e, R, D, side: flank(R - 1, bulge, 1, 32) };
  }
  function build() {
    const key2 = JSON.stringify([S.R, S.K, S.L, S.CR, S.DI, S.EGR, S.MIL, S.CER, S.rotors, S.concept]); if (key2 === made) return; made = key2;
    world.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); world.clear(); units = [];
    const e = S.R / S.K, look = S.concept ? 'concept' : 'stock', gap = S.rotors > 1 ? 205 : 0;
    for (let i = 0; i < S.rotors; i += 1) { const u = unit(e, look); u.u.position.z = -i * gap; world.add(u.u); units.push(u); }
    if (gap) { const m = new Mesh(new CylinderGeometry(1.2 * e, 1.2 * e, gap, 48), M.steel); m.rotation.x = Math.PI / 2; m.position.z = -gap / 2 + 20; world.add(m); }
    size = '';
  }
  function frame(w, h, dpr) {
    const now = [w, h, dpr, S.rotors].join(); if (now === size) return; size = now;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    // One fixed distance for every size of rotor, so a bigger rotor looks bigger.
    const two = S.rotors > 1, tall = two ? 420 : 430, wide = two ? 520 : 470, f = Math.tan(camera.fov * Math.PI / 360); camera.position.set(0, two ? 14 : 4, Math.max(tall / 2 / f, wide / 2 / f / camera.aspect)); camera.lookAt(0, two ? 0 : 2, 0); camera.updateProjectionMatrix();
  }
  return {
    set(state, geometry) { const old = S; S = state; g = geometry; if (old) for (const k in F) if (S[k] && !old[k]) pulse[k] = 1; build(); },
    // Where each fitted upgrade sits on the picture, for its label.
    marks(w, h) { const out = {}; world.updateMatrixWorld(); for (const [k, v] of Object.entries(units[0].marks3)) { const p = units[0].u.localToWorld(v.clone()).project(camera); out[k] = [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; } return out; },
    // A still of this exact engine, for the one inside the car.
    still(a, w, h) { const keep = [yaw, pitch, wantYaw, wantPitch]; yaw = pitch = wantYaw = wantPitch = 0; const lit = { ...pulse }; for (const k in pulse) pulse[k] = 0; this.draw(a, w, h, 2); camera.zoom = 1.24; camera.updateProjectionMatrix(); renderer.render(scene, camera); const url = canvas.toDataURL('image/png'); Object.assign(pulse, lit); camera.zoom = 1; size = ''; [yaw, pitch, wantYaw, wantPitch] = keep; return url; },
    look(x, y) { wantYaw = x; wantPitch = y; },
    draw(a, w, h, dpr) {
      frame(w, h, dpr);
      yaw += (wantYaw - yaw) * .12; pitch += (wantPitch - pitch) * .12; const two = S.rotors > 1;
      world.rotation.set(.12 + pitch, (two ? -.62 : -.36) + yaw, 0); world.position.set(two ? -52 : 10, S.EGR ? 12 : -6, two ? 60 : -30);
      units.forEach((u, i) => {
        const at = a + Math.PI * i, { e, R } = u, mx = e * Math.cos(at), my = e * Math.sin(at), c = Math.cos(at / 3), s = Math.sin(at / 3); u.rotor.position.set(mx, my, 0); u.rotor.rotation.z = at / 3; u.pin.rotation.z = at;
        let lit = 0;
        u.gas.forEach((pair, k) => {
          const [name, t] = job(at + TAU * k), strong = name === 'burn' ? .72 + t * .26 : name === 'squeeze' ? .55 + t * .4 : name === 'in' ? .74 : .66;
          pair.forEach((m) => { const p = m.geometry.attributes.position; for (let j = 0; j <= 32; j += 1) { const o = housing(at / 3 + TAU * (k + j / 32) / 3, R, e), q = u.side[(k * 32 + j) % 96]; p.setXYZ(j * 2, o[0], o[1], 0); p.setXYZ(j * 2 + 1, mx + q[0] * c - q[1] * s, my + q[0] * s + q[1] * c, 0); } p.needsUpdate = true; m.material.color.setHex(GAS[name]); if (name === 'burn' && t > .6) m.material.color.lerp(new Color(0xffe2a8), (t - .6) * 1.7); m.material.opacity = 1 - (1 - strong) ** (1 / 12); });
          if (name === 'burn') lit = Math.max(lit, t * t);
        });
        // Fuel sprays while a chamber passing the nozzle fills. Cooled gas runs round its pipe.
        if (u.extra.beads) u.extra.beads.forEach((m, k) => m.position.copy(u.extra.path.getPointAt((a / 7 + k / 6) % 1)).setZ(u.D * .52 + 6.5));
        if (u.extra.spray) { const beat = (Math.sin(at * 2 / 3 * 1 + 1.2) + 1) / 2; spray.opacity = .15 + beat * .85; u.extra.spray.rotation.y = a * 3; }
        u.flash.intensity = lit * 9000;
      });
      const now = performance.now(); for (const k in pulse) { pulse[k] = Math.max(0, pulse[k] - Math.min(.1, (now - then) / 900)); F[k].emissiveIntensity = Math.sin(pulse[k] * Math.PI) * 1.5; }
      then = now; renderer.render(scene, camera);
    },
    dispose() { renderer.dispose(); },
  };
}
