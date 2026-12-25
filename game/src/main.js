// Vesperfall Courier — over-shoulder pseudo-3D descent through a lantern-lit
// five-tier cliff port. WASD/arrows move, F glider, E deliver/light, M map, Q book.
import { PAL, rng, rr, poly, circ, lantern, paintSky, paintShip, paintHouse, paintStall, paintCypress, paintLighthouse, shade } from './paint.js';
import { paintCourier } from './courier.js';
import { paintHUD, paintMap, paintBook } from './hud.js';
import { PATH, LANDMARKS, TASKS, BEACONS, SIGNS, pathDistance, elevAt } from './world-data.js';

const canvas = document.getElementById('game-canvas');
const c = canvas.getContext('2d');
const W = 1280, H = 720, FOCAL = 620, HORIZON = 212;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const st = {
  x: 0, y: 20, heading: 0, altOff: 0, mode: 'walk', speed: 0,
  lit: 0, litSet: new Set(), found: 1, foundSet: new Set([1]),
  stamps: 0, taskIdx: 0, overlay: null, toast: 'Follow the lantern street — E to deliver',
  toastUntil: 6, place: 'Vesper Post House · Tier V', look: 0,
};
if (SHOT) {
  Object.assign(st, { lit: 17, found: 9, stamps: 6, taskIdx: 6, toast: '★ Harbor Beacon XVII lit — the harbor route glows' });
  for (let i = 0; i < 17; i++) st.litSet.add(i);
  for (let i = 0; i < 9; i++) st.foundSet.add(i);
  if (SHOT === 'glider') Object.assign(st, { x: -16, y: 274, mode: 'glide', altOff: 36, speed: 31, toast: 'Gliding over Sunset Harbor — F to land' });
  if (SHOT === 'map') st.overlay = 'map';
  if (SHOT === 'book') st.overlay = 'book';
}

// ---------- town generation (deterministic) ----------
const houses = [], stalls = [], trees = [], props = [], people = [];
{
  const R = rng(20261225);
  for (let y = -24; y < 372; y += 25) {
    for (let x = -252; x <= 252; x += 26) {
      const jx = x + (R() - 0.5) * 12, jy = y + (R() - 0.5) * 10;
      if (pathDistance(jx, jy) < 27) continue;
      if (R() < 0.12) { trees.push({ x: jx, y: jy, h: 15 + R() * 9, seed: (R() * 1e9) | 0 }); continue; }
      houses.push({ x: jx, y: jy, w: 13 + R() * 5, h: 12 + R() * 8, seed: (R() * 1e9) | 0,
                    sign: pathDistance(jx, jy) < 40 && R() > 0.35 ? SIGNS[(R() * SIGNS.length) | 0] : null });
    }
  }
  // stalls hugging the switchback + big foreground framers at spawn
  const stallAt = (x, y, sign) => stalls.push({ x, y, w: 8.2, seed: (R() * 1e9) | 0, sign });
  stallAt(-13, 34, 'SILK'); stallAt(13.5, 38, 'TEA'); stallAt(-14.5, 58, 'PLUMS'); stallAt(14.5, 64, 'MAPS');
  props.push({x:-9.5,y:30,kind:'jars',seed:11},{x:9.5,y:33,kind:'crate',seed:12},{x:-10,y:44,kind:'rug',seed:13},{x:10,y:47,kind:'barrel',seed:14});
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, ay] = PATH[i], [bx, by] = PATH[i + 1];
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let d = 34; d < len; d += 42) {
      const side = (i + (d / 42 | 0)) % 2 ? 1 : -1;
      stallAt(ax + (bx - ax) * d / len + nx * 14.5 * side, ay + (by - ay) * d / len + ny * 14.5 * side,
              SIGNS[(R() * SIGNS.length) | 0]);
    }
    for (let d = 12; d < len; d += 15) {
      const side = (d / 15 | 0) % 2 ? 1 : -1;
      const px = ax + (bx - ax) * d / len, py = ay + (by - ay) * d / len;
      props.push({ x: px + nx * 10.6 * side, y: py + ny * 10.6 * side, kind: ['crate', 'barrel', 'jars', 'rug', 'pole'][(R() * 5) | 0], seed: (R() * 1e9) | 0 });
      if (R() > 0.45) people.push({ x: px + nx * 8.6 * -side + (R() - 0.5) * 4, y: py + ny * 8.6 * -side, seed: (R() * 1e9) | 0 });
    }
  }
}
// street centreline samples
const street = [];
for (let i = 0; i < PATH.length - 1; i++) {
  const [ax, ay] = PATH[i], [bx, by] = PATH[i + 1];
  const len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 9);
  for (let k = 0; k < n; k++) street.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n, -(by - ay) / len, (bx - ax) / len]);
}
street.push([...PATH[PATH.length - 1], 1, 0]);

// ---------- projection ----------
let cam = { x: 0, y: 0, elev: 130, fx: 0, fy: 1, rx: 1, ry: 0 };
function project(x, y, h = 0) {
  const dx = x - cam.x, dy = y - cam.y;
  const fwd = dx * cam.fx + dy * cam.fy;
  if (fwd < 3) return null;
  const right = dx * cam.rx + dy * cam.ry;
  const s = FOCAL / fwd;
  return { x: W / 2 + right * s, y: HORIZON + (cam.elev - (elevAt(y) + h)) * s, s, fwd };
}

function paintGround() {
  const g = c.createLinearGradient(0, 330, 0, 720);
  g.addColorStop(0, '#6e3a4e'); g.addColorStop(1, '#3a1e3e');
  c.fillStyle = g; c.fillRect(0, 330, W, 390);
  // tier terrace bands
  const bandCols = ['#7a4250', '#6e3a52', '#63365a', '#57325e', '#4c2e60', '#6e3a52'];
  const bands = [];
  for (let y = -40; y < 400; y += 24) bands.push(y);
  bands.sort((a, b) => Math.abs(b - st.y) - Math.abs(a - st.y));
  // draw far bands first relative to camera
  bands.sort((a, b) => (b - cam.y) * cam.fy - (a - cam.y) * cam.fy);
  for (const y of bands) {
    const pts = [];
    for (const x of [-300, -150, 0, 150, 300]) { const p = project(x, y); if (p) pts.push(p); }
    const pts2 = [];
    for (const x of [300, 150, 0, -150, -300]) { const p = project(x, y + 24); if (p) pts2.push(p); }
    if (pts.length < 2 || pts2.length < 2) continue;
    const all = [...pts, ...pts2].map(p => [p.x, Math.min(760, p.y)]);
    poly(c, all, bandCols[Math.abs((y / 24) | 0) % bandCols.length], false);
    // terrace lip light line
    c.strokeStyle = 'rgba(255,205,140,0.35)'; c.lineWidth = 2.4; c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
  }
  // quay + harbor water plane
  const q = [project(-300, 392), project(300, 392), project(300, 560), project(-300, 560)];
  if (q.every(Boolean)) poly(c, q.map(p => [p.x, Math.min(760, p.y)]), '#1b6f8e', false);
  // switchback street ribbon, far to near
  const segs = [];
  for (let i = 0; i < street.length - 1; i++) {
    const a = street[i], b = street[i + 1];
    const mid = project((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (mid) segs.push({ a, b, fwd: mid.fwd, i });
  }
  segs.sort((p, q2) => q2.fwd - p.fwd);
  for (const { a, b, i } of segs) {
    const hw = 9.2;
    const pts = [project(a[0] + a[2] * hw, a[1] + a[3] * hw), project(a[0] - a[2] * hw, a[1] - a[3] * hw),
                 project(b[0] - b[2] * hw, b[1] - b[3] * hw), project(b[0] + b[2] * hw, b[1] + b[3] * hw)];
    if (!pts.every(Boolean)) continue;
    poly(c, pts.map(p => [p.x, Math.min(780, p.y)]), i % 2 ? '#96604e' : '#a06a52', false);
    // cobble step line + centre lantern dashes
    c.strokeStyle = 'rgba(255,241,207,0.4)'; c.lineWidth = Math.max(1, pts[0].s * 0.14);
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y); c.lineTo(pts[1].x, pts[1].y); c.stroke();
    const mid = project(a[0], a[1]);
    if (mid && i % 2 === 0) circ(c, mid.x, mid.y, Math.max(1.4, mid.s * 0.32), 'rgba(255,205,120,0.85)', false);
    // cobble arcs + fallen marigold petals across the street
    if (mid && mid.fwd < 190) {
      for (let k = -2; k <= 2; k++) {
        const cp = project(a[0] + a[2] * k * 3.4, a[1] + a[3] * k * 3.4);
        if (!cp) continue;
        c.strokeStyle = 'rgba(74,40,44,0.4)'; c.lineWidth = Math.max(1, cp.s * 0.12);
        c.beginPath(); c.ellipse(cp.x, cp.y, cp.s * 1.35, cp.s * 0.5, 0, 0, Math.PI); c.stroke();
        if ((i + k) % 3 === 0) circ(c, cp.x + cp.s, cp.y - cp.s * 0.4, Math.max(1.2, cp.s * 0.22),
          (i + k) % 6 ? 'rgba(255,179,64,0.8)' : 'rgba(201,59,120,0.8)', false);
      }
    }
    // patterned festival runner down the street centre
    if (mid && mid.fwd < 150) {
      const n1 = project(b[0], b[1]);
      if (n1) { c.strokeStyle = i % 2 ? 'rgba(201,59,120,0.5)' : 'rgba(18,128,145,0.5)';
        c.lineWidth = Math.max(3, mid.s * 3.4); c.lineCap = 'round';
        c.beginPath(); c.moveTo(mid.x, mid.y); c.lineTo(n1.x, n1.y); c.stroke();
        circ(c, mid.x, mid.y, Math.max(1.6, mid.s * 0.5), 'rgba(255,241,207,0.75)', false); }
    }
    // patterned rug strips at street edges
    if (i % 3 === 0) {
      const r1 = project(a[0] + a[2] * 7.4, a[1] + a[3] * 7.4), r2 = project(b[0] + b[2] * 7.4, b[1] + b[3] * 7.4);
      if (r1 && r2) { c.strokeStyle = i % 6 ? PAL.magenta : PAL.teal; c.lineWidth = Math.max(2, r1.s * 1.1);
        c.beginPath(); c.moveTo(r1.x, r1.y); c.lineTo(r2.x, r2.y); c.stroke(); }
    }
  }
}

function paintProp(p, pr) {
  const s = pr.s, R = rng(p.seed);
  if (p.kind === 'pole') {
    c.strokeStyle = '#4a2a34'; c.lineWidth = Math.max(2, s * 0.22);
    c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x, pr.y - 7.5 * s); c.stroke();
    lantern(c, pr.x, pr.y - 8.2 * s, Math.max(3, s * 0.85));
    lantern(c, pr.x - 1.1 * s, pr.y - 6.6 * s, Math.max(2.4, s * 0.6), PAL.coral);
    lantern(c, pr.x + 1.1 * s, pr.y - 6.6 * s, Math.max(2.4, s * 0.6), PAL.magenta);
  } else if (p.kind === 'barrel') {
    c.fillStyle = '#8a5a34'; rr(c, pr.x - 1.1 * s, pr.y - 2.6 * s, 2.2 * s, 2.6 * s, 0.7 * s); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 1.8; c.stroke();
    c.strokeStyle = PAL.tealD; c.lineWidth = Math.max(1.6, s * 0.2);
    c.beginPath(); c.moveTo(pr.x - 1.1 * s, pr.y - 1.9 * s); c.lineTo(pr.x + 1.1 * s, pr.y - 1.9 * s);
    c.moveTo(pr.x - 1.1 * s, pr.y - 0.7 * s); c.lineTo(pr.x + 1.1 * s, pr.y - 0.7 * s); c.stroke();
  } else if (p.kind === 'jars') {
    for (let i = 0; i < 3; i++) {
      const jx = pr.x + (i - 1) * 0.95 * s;
      c.beginPath(); c.ellipse(jx, pr.y - 0.62 * s, 0.46 * s, 0.62 * s, 0, 0, Math.PI * 2);
      c.fillStyle = [PAL.teal, PAL.coral, PAL.marigold][i]; c.fill();
      c.strokeStyle = PAL.ink; c.lineWidth = 1.6; c.stroke();
    }
  } else if (p.kind === 'rug') {
    poly(c, [[pr.x - 2.4 * s, pr.y], [pr.x + 2.4 * s, pr.y], [pr.x + 1.7 * s, pr.y - 1.5 * s], [pr.x - 1.7 * s, pr.y - 1.5 * s]],
         R() > 0.5 ? PAL.magenta : PAL.teal);
    poly(c, [[pr.x, pr.y - 1.25 * s], [pr.x + 0.8 * s, pr.y - 0.72 * s], [pr.x, pr.y - 0.2 * s], [pr.x - 0.8 * s, pr.y - 0.72 * s]], PAL.marigold, false);
  } else {
    c.fillStyle = '#a06a3c'; c.fillRect(pr.x - 1.5 * s, pr.y - 2 * s, 3 * s, 2 * s);
    c.strokeStyle = PAL.ink; c.lineWidth = 1.8; c.strokeRect(pr.x - 1.5 * s, pr.y - 2 * s, 3 * s, 2 * s);
    c.beginPath(); c.moveTo(pr.x - 1.5 * s, pr.y - 2 * s); c.lineTo(pr.x + 1.5 * s, pr.y);
    c.moveTo(pr.x + 1.5 * s, pr.y - 2 * s); c.lineTo(pr.x - 1.5 * s, pr.y); c.stroke();
    circ(c, pr.x - 0.6 * s, pr.y - 2.4 * s, 0.55 * s, PAL.coral, true);
    circ(c, pr.x + 0.5 * s, pr.y - 2.5 * s, 0.55 * s, PAL.marigold, true);
  }
}

function paintPerson(p, pr, t) {
  const s = pr.s * 1.9, R = rng(p.seed);
  if (s < 7) return;
  const coat = [PAL.magenta, PAL.teal, PAL.coral, '#7a2a4e', PAL.marigold][(R() * 5) | 0];
  const bob = Math.sin(t * 4 + p.seed % 9) * s * 0.03;
  poly(c, [[pr.x - s * 0.34, pr.y], [pr.x + s * 0.34, pr.y], [pr.x + s * 0.2, pr.y - s * 1.15 + bob], [pr.x - s * 0.2, pr.y - s * 1.15 + bob]], coat, true, 1.6);
  circ(c, pr.x, pr.y - s * 1.42 + bob, s * 0.24, '#c97e56', true);
  c.beginPath(); c.ellipse(pr.x, pr.y - s * 1.6 + bob, s * 0.42, s * 0.1, 0, 0, Math.PI * 2);
  c.fillStyle = R() > 0.5 ? PAL.creamD : PAL.coral; c.fill(); c.strokeStyle = PAL.ink; c.stroke();
  lantern(c, pr.x + s * 0.45, pr.y - s * 0.8 + bob, s * 0.16);
}

function paintBeacon(b, i, pr, t) {
  const s = pr.s, lit = st.litSet.has(i);
  if (lit) {
    const g = c.createLinearGradient(0, pr.y - 46 * s, 0, pr.y);
    g.addColorStop(0, 'rgba(255,205,120,0)'); g.addColorStop(1, 'rgba(255,205,120,0.4)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(pr.x - 1.6 * s, pr.y); c.lineTo(pr.x - 0.5 * s, pr.y - 46 * s);
    c.lineTo(pr.x + 0.5 * s, pr.y - 46 * s); c.lineTo(pr.x + 1.6 * s, pr.y); c.closePath(); c.fill();
  }
  c.strokeStyle = '#4a2a34'; c.lineWidth = Math.max(2, s * 0.3);
  c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x, pr.y - 8.6 * s); c.stroke();
  poly(c, [[pr.x - 1.7 * s, pr.y - 8.6 * s], [pr.x, pr.y - 11 * s], [pr.x + 1.7 * s, pr.y - 8.6 * s]], PAL.tealD, true, 1.6);
  lantern(c, pr.x, pr.y - 7.4 * s, Math.max(3.4, s * 1.05), lit ? '#ffd98a' : '#8a7a8e');
  if (!lit && s > 3 && st.mode === 'walk') {
    c.fillStyle = 'rgba(36,19,50,0.8)'; rr(c, pr.x - 26, pr.y - 8.6 * s - 26, 52, 19, 8); c.fill();
    c.fillStyle = PAL.cream; c.font = '800 11px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('UNLIT', pr.x, pr.y - 8.6 * s - 12);
  }
}

function lanternStrings(t) {
  if (st.mode === 'glide') return;
  const strings = [
    { x0: -30, y0: 96, x1: 520, y1: 150, sag: 86 },
    { x0: 760, y0: 140, x1: 1310, y1: 84, sag: 92 },
    { x0: 300, y0: 60, x1: 980, y1: 66, sag: 70 },
  ];
  for (const s of strings) {
    c.strokeStyle = 'rgba(36,19,50,0.85)'; c.lineWidth = 2.6; c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, x = s.x0 + (s.x1 - s.x0) * u;
      const y = s.y0 + (s.y1 - s.y0) * u + Math.sin(u * Math.PI) * s.sag;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
    for (let i = 1; i < 12; i++) {
      const u = i / 12, x = s.x0 + (s.x1 - s.x0) * u;
      const y = s.y0 + (s.y1 - s.y0) * u + Math.sin(u * Math.PI) * s.sag;
      const sway = Math.sin(t * 2 + i * 1.7) * 3;
      if (i % 2) lantern(c, x + sway, y + 17, 10.5, [PAL.marigold, PAL.coral, PAL.magenta, '#ffd98a'][i % 4]);
      else poly(c, [[x - 11, y + 2], [x + 11, y + 2], [x + sway, y + 30]], [PAL.teal, PAL.coral, PAL.marigold][i % 3], true, 1.6);
    }
  }
}

function targetLandmark() {
  return LANDMARKS.find(l => l.name === TASKS[st.taskIdx].to) || LANDMARKS[1];
}

function render(t) {
  const lookA = st.heading + st.look;
  cam.fx = Math.sin(lookA); cam.fy = Math.cos(lookA);
  cam.rx = Math.cos(lookA); cam.ry = -Math.sin(lookA);
  const back = st.mode === 'glide' ? 20 : 15;
  cam.x = st.x - cam.fx * back; cam.y = st.y - cam.fy * back;
  cam.elev = elevAt(st.y) + st.altOff + 11;
  const shift = -Math.sin(lookA) * 300;

  paintSky(c, W, H, shift, t);
  paintShip(c, 300 + shift, 368, 0.85, PAL.cream);
  paintShip(c, 606 + shift, 382, 0.62, '#f4b8c9');
  paintShip(c, 700 + shift, 356, 0.5, PAL.cream);
  paintLighthouse(c, 908 + shift, 414, 0.98);
  paintGround();

  // collect + depth-sort world objects
  const objs = [];
  const add = (kind, o, x, y) => { const pr = project(x, y); const minF = kind === 'house' || kind === 'stall' ? 12 : 17; if (pr && pr.fwd > minF && pr.fwd < 460 && pr.x > -340 && pr.x < W + 340) objs.push({ kind, o, pr }); };
  houses.forEach(h => add('house', h, h.x, h.y));
  stalls.forEach(s2 => add('stall', s2, s2.x, s2.y));
  trees.forEach(tr => add('tree', tr, tr.x, tr.y));
  props.forEach(p => add('prop', p, p.x, p.y));
  people.forEach(p => add('person', p, p.x, p.y));
  BEACONS.forEach((b, i) => add('beacon', { b, i }, b.x, b.y));
  // harbor traffic: sailing ships, the gilded ferry, lantern buoys
  [[-72, 438, 1.15, PAL.cream], [84, 462, 0.95, '#f4b8c9'], [-30, 492, 0.8, '#ffe9b8'],
   [128, 512, 0.7, PAL.cream], [-140, 500, 0.75, '#a8d8d2']].forEach(([x, y, sc, col]) =>
    add('ship', { sc, col }, x, y));
  add('ferry', {}, 24, 392);
  for (let i = 0; i < 9; i++) add('buoy', { i }, -64 + i * 16, 408 + (i % 3) * 22);
  objs.sort((a, b) => b.pr.fwd - a.pr.fwd);
  for (const { kind, o, pr } of objs) {
    if (kind === 'house') paintHouse(c, pr.x, pr.y, o.w * pr.s, o.h * pr.s, o.seed, o.sign);
    else if (kind === 'stall') paintStall(c, pr.x, pr.y, o.w * pr.s, o.seed, o.sign);
    else if (kind === 'tree') paintCypress(c, pr.x, pr.y, o.h * pr.s, o.seed);
    else if (kind === 'prop') paintProp(o, pr);
    else if (kind === 'person') paintPerson(o, pr, t);
    else if (kind === 'beacon') paintBeacon(o.b, o.i, pr, t);
    else if (kind === 'ship') paintShip(c, pr.x, pr.y, Math.max(0.34, pr.s * 0.30) * o.sc, o.col);
    else if (kind === 'buoy') {
      circ(c, pr.x, pr.y, Math.max(3, pr.s * 0.7), PAL.coral, true);
      lantern(c, pr.x, pr.y - Math.max(8, pr.s * 2.2), Math.max(3.4, pr.s * 0.8));
      c.strokeStyle = 'rgba(255,220,150,0.6)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(pr.x - pr.s * 2.4, pr.y + 5); c.lineTo(pr.x + pr.s * 2.4, pr.y + 5); c.stroke();
    } else if (kind === 'ferry') {
      const s2 = pr.s;
      poly(c, [[pr.x - 11 * s2, pr.y], [pr.x + 12 * s2, pr.y], [pr.x + 8 * s2, pr.y + 2.6 * s2], [pr.x - 8 * s2, pr.y + 2.6 * s2]], '#7a2a4e');
      c.fillStyle = PAL.cream; rr(c, pr.x - 7 * s2, pr.y - 4.6 * s2, 14 * s2, 4.6 * s2, 1.2 * s2); c.fill();
      c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 5; i++) circ(c, pr.x + (i - 2) * 2.7 * s2, pr.y - 2.3 * s2, Math.max(2, 0.75 * s2), PAL.marigold, false);
      poly(c, [[pr.x - 8 * s2, pr.y - 4.6 * s2], [pr.x, pr.y - 8.6 * s2], [pr.x + 8 * s2, pr.y - 4.6 * s2]], PAL.coral);
      lantern(c, pr.x, pr.y - 9.6 * s2, Math.max(3.4, 1.1 * s2), '#ffd98a');
    }
  }

  // landmark labels for the nearest few in view
  const labelled = LANDMARKS
    .map(l => ({ l, pr: project(l.x, l.y, 16), d: Math.hypot(l.x - st.x, l.y - st.y) }))
    .filter(o => o.pr && o.pr.fwd > 30 && o.pr.fwd < 300 && o.pr.x > 110 && o.pr.x < W - 110 && o.d < 190)
    .sort((a, b) => a.d - b.d)
    .filter((o, i, arr) => arr.slice(0, i).every(p => Math.abs(p.pr.x - o.pr.x) > 210 || Math.abs(p.pr.y - o.pr.y) > 44))
    .slice(0, 3);
  for (const { l, pr } of labelled) {
    c.font = '700 15px Georgia, serif';
    const w = c.measureText('★ ' + l.name).width + 26;
    c.fillStyle = 'rgba(255,241,207,0.94)'; rr(c, pr.x - w / 2, pr.y - 16, w, 30, 15); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = PAL.plum; c.textAlign = 'center'; c.fillText('★ ' + l.name, pr.x, pr.y + 5);
    poly(c, [[pr.x - 7, pr.y + 13], [pr.x + 7, pr.y + 13], [pr.x, pr.y + 26]], PAL.coral, true, 1.4);
  }

  // route arc to the delivery target
  const tgt = targetLandmark();
  let routePt = tgt;
  if (Math.hypot(tgt.x - st.x, tgt.y - st.y) > 170) {
    const ahead = BEACONS.filter(b => b.y > st.y + 46).sort((a, b) => a.y - b.y)[0];
    if (ahead) routePt = ahead;
  }
  const tp = project(routePt.x, routePt.y, 10);
  const courierY = st.mode === 'glide' ? 618 : 664;
  if (tp && tp.x > -100 && tp.x < W + 100) {
    c.strokeStyle = 'rgba(255,179,64,0.95)'; c.lineWidth = 4; c.setLineDash([12, 10]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(640, courierY - 190);
    c.quadraticCurveTo((640 + tp.x) / 2, Math.min(courierY - 260, tp.y - 90), tp.x, tp.y);
    c.stroke(); c.setLineDash([]);
    lantern(c, tp.x, tp.y - 8, 11, '#ffd98a');
  }

  if (st.mode === 'glide') {
    const R = rng(4242);
    for (let i = 0; i < 110; i++) {
      const y = 372 + R() * 330, spread = 60 + (y - 360) * 1.15;
      const x = 830 + shift + (R() - 0.5) * 2 * spread;
      c.strokeStyle = `rgba(255,${195 + R() * 45 | 0},120,${0.3 + R() * 0.5})`;
      c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 10 - R() * 20, y); c.lineTo(x + 10 + R() * 20, y); c.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const x = R() * W, y = 380 + R() * 320;
      c.strokeStyle = 'rgba(255,241,207,0.25)'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18 + R() * 26, y); c.stroke();
    }
  }
  if (st.mode === 'walk') {
    // dense foreground market floor: cobble rows, runner diamonds, petals
    const R = rng(2026);
    for (let row = 0; row < 7; row++) {
      const y = 548 + row * 30, wdt = 54 + row * 16;
      for (let x = -30 + (row % 2) * 34; x < W + 40; x += wdt) {
        c.strokeStyle = 'rgba(58,30,50,0.42)'; c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(x + R() * 10, y + R() * 5, wdt * 0.44, 11 + row * 1.7, 0, 0, Math.PI); c.stroke();
        c.strokeStyle = 'rgba(255,214,150,0.20)';
        c.beginPath(); c.ellipse(x, y - 3, wdt * 0.34, 8 + row, 0, Math.PI, Math.PI * 2); c.stroke();
      }
    }
    poly(c, [[548, 720], [640, 516], [732, 720]], 'rgba(201,59,120,0.34)', false);
    for (let i = 0; i < 6; i++) {
      const y = 556 + i * 30, s = 10 + i * 4;
      poly(c, [[640, y - s], [640 + s, y], [640, y + s], [640 - s, y]], i % 2 ? 'rgba(255,179,64,0.75)' : 'rgba(18,128,145,0.75)', false);
    }
    for (let i = 0; i < 90; i++) circ(c, R() * W, 536 + R() * 178, 2.4 + R() * 3.6, [PAL.marigold, PAL.coral, PAL.magenta, PAL.cream][i % 4], false);
    // long sunset shadows + foreground crates, jars, rugs framing corners
    poly(c, [[70, 720], [330, 566], [410, 566], [250, 720]], 'rgba(36,19,50,0.26)', false);
    poly(c, [[1030, 720], [870, 566], [950, 566], [1210, 720]], 'rgba(36,19,50,0.26)', false);
    paintStall(c, 58, 742, 270, 991, 'SPICES');
    paintStall(c, 1222, 742, 270, 992, 'LANTERNS');
    paintProp({ kind: 'jars', seed: 7 }, { x: 318, y: 716, s: 17 });
    paintProp({ kind: 'crate', seed: 8 }, { x: 962, y: 716, s: 17 });
    paintProp({ kind: 'rug', seed: 9 }, { x: 420, y: 718, s: 16 });
    paintProp({ kind: 'rug', seed: 10 }, { x: 862, y: 718, s: 16 });
  }
  lanternStrings(t);
  paintCourier(c, 640, courierY, st.mode === 'glide' ? 336 : 318, st.mode, t, st.lean || 0);

  // HUD state
  const headingDeg = ((180 - lookA * 180 / Math.PI) % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const near = LANDMARKS.map(l => ({ l, d: Math.hypot(l.x - st.x, l.y - st.y) })).sort((a, b) => a.d - b.d)[0];
  const tier = st.y < 60 ? 'Tier V' : st.y < 150 ? 'Tier IV' : st.y < 230 ? 'Tier III' : st.y < 310 ? 'Tier II' : 'Tier I · the Quay';
  const hudSt = {
    ...st, heading: lookA, headingDeg, compass: dirs[Math.round(headingDeg / 45) % 8],
    altitude: elevAt(st.y) + st.altOff + 2, target: tgt,
    distToTarget: Math.hypot(tgt.x - st.x, tgt.y - st.y),
    place: near.d < 52 ? `${near.l.name} · ${tier.split(' ')[0]} ${tier.split(' ')[1]}` : `Lantern street · ${tier.split(' ')[0]} ${tier.split(' ')[1]}`,
    toast: (SHOT || t < st.toastUntil) ? st.toast : null,
  };
  paintHUD(c, hudSt);
  if (st.overlay === 'map') paintMap(c, hudSt);
  if (st.overlay === 'book') paintBook(c, hudSt);
}

// ---------- input + update ----------
const keys = new Set();
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') st.overlay = st.overlay === 'map' ? null : 'map';
  if (k === 'q') st.overlay = st.overlay === 'book' ? null : 'book';
  if (k === 'escape') st.overlay = null;
  if (k === 'f' && !e.repeat) {
    st.mode = st.mode === 'glide' ? 'walk' : 'glide';
    toast(st.mode === 'glide' ? 'Glider out — ride the harbor wind' : 'Landed on the lantern street');
  }
  if (k === 'e' && !e.repeat) interact();
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
let dragging = false, dragX = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; dragX = e.clientX; });
addEventListener('pointermove', e => { if (dragging) { st.look = Math.max(-0.9, Math.min(0.9, (e.clientX - dragX) * 0.004)); } });
addEventListener('pointerup', () => { dragging = false; st.look = 0; });

let now = 0;
function toast(msg) { st.toast = msg; st.toastUntil = now + 4.5; }
function interact() {
  const tgt = targetLandmark();
  if (Math.hypot(tgt.x - st.x, tgt.y - st.y) < 24) {
    st.stamps = Math.min(12, st.stamps + 1);
    const done = TASKS[st.taskIdx];
    st.taskIdx = (st.taskIdx + 1) % TASKS.length;
    toast(`✉ Delivered: ${done.item} · +${done.reward}◉ · stamp ${st.stamps}/12`);
    return;
  }
  let bi = -1, bd = 18;
  BEACONS.forEach((b, i) => { const d = Math.hypot(b.x - st.x, b.y - st.y); if (!st.litSet.has(i) && d < bd) { bd = d; bi = i; } });
  if (bi >= 0) {
    st.litSet.add(bi); st.lit = st.litSet.size;
    toast(`★ ${BEACONS[bi].name} lit — ${st.lit}/30 · a wind route opens`);
    return;
  }
  let li = -1, ld = 22;
  LANDMARKS.forEach((l, i) => { const d = Math.hypot(l.x - st.x, l.y - st.y); if (!st.foundSet.has(i) && d < ld) { ld = d; li = i; } });
  if (li >= 0) {
    st.foundSet.add(li); st.found = st.foundSet.size;
    toast(`★ ${LANDMARKS[li].name} — ${LANDMARKS[li].note} (${st.found}/18)`);
    return;
  }
  toast(`Nothing here — ${Math.round(Math.hypot(tgt.x - st.x, tgt.y - st.y))} m to ${tgt.name}`);
}

function update(dt) {
  if (st.overlay) return;
  const turn = (keys.has('a') || keys.has('arrowleft') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') ? 1 : 0);
  st.heading += turn * 1.55 * dt;
  st.lean = turn * -0.07;
  const fwdIn = (keys.has('w') || keys.has('arrowup') ? 1 : 0) + (keys.has('s') || keys.has('arrowdown') ? -1 : 0);
  const targetAlt = st.mode === 'glide' ? 52 + fwdIn * 16 : 0;
  st.altOff += (targetAlt - st.altOff) * Math.min(1, dt * 1.8);
  const speed = st.mode === 'glide' ? 31 : 13.5;
  st.speed = fwdIn !== 0 || st.mode === 'glide' ? speed : 0;
  const move = st.mode === 'glide' ? speed : fwdIn * speed;
  st.x += Math.sin(st.heading) * move * dt;
  st.y += Math.cos(st.heading) * move * dt;
  st.x = Math.max(-245, Math.min(245, st.x));
  st.y = Math.max(-28, Math.min(st.mode === 'glide' ? 520 : 428, st.y));
  // discover landmarks by passing close
  LANDMARKS.forEach((l, i) => {
    if (!st.foundSet.has(i) && Math.hypot(l.x - st.x, l.y - st.y) < 26) {
      st.foundSet.add(i); st.found = st.foundSet.size;
      toast(`★ ${l.name} — ${l.note} (${st.found}/18)`);
    }
  });
}

if (SHOT) {
  render(2.35);
} else {
  let last = performance.now();
  const frame = ts => {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    now = ts / 1000;
    update(dt); render(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
