// HUD cards, illustrated map overlay and delivery task book.
import { PAL, rr, circ, poly, lantern, rng } from './paint.js';
import { LANDMARKS, TASKS, BEACONS, PATH } from './world-data.js';

function card(c, x, y, w, h, fill = 'rgba(36,19,50,0.88)') {
  c.fillStyle = 'rgba(20,8,32,0.45)'; rr(c, x + 4, y + 6, w, h, 16); c.fill();
  c.fillStyle = fill; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = PAL.marigold; c.lineWidth = 2.2; c.stroke();
}
function text(c, s, x, y, font, col, align = 'left') {
  c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}

export function paintHUD(c, st) {
  const task = TASKS[st.taskIdx];
  // title card
  card(c, 16, 14, 352, 84);
  text(c, 'Vesperfall Courier', 36, 56, '700 34px Georgia, serif', PAL.cream);
  text(c, `${st.place} · altitude ${Math.round(st.altitude)} m`, 36, 84, '600 16px system-ui, sans-serif', '#a8d8d2');
  // delivery card
  card(c, 16, 108, 352, 104, 'rgba(255,241,207,0.96)');
  text(c, '✉  CURRENT DELIVERY', 36, 136, '800 14px system-ui, sans-serif', PAL.coralD);
  text(c, task.item, 36, 166, '700 23px Georgia, serif', PAL.plum);
  text(c, `To ${task.to} · ${Math.round(st.distToTarget)} m`, 36, 190, '600 16px system-ui, sans-serif', PAL.tealD);
  text(c, `★ stamps ${st.stamps}  ·  landmarks ${st.found}/18  ·  Q tasks`, 36, 208, '700 14px system-ui, sans-serif', '#a83a2e');
  // beacons pill
  card(c, 490, 14, 300, 58);
  lantern(c, 524, 43, 12);
  text(c, `${st.lit} / 30 beacons`, 656, 55, '700 27px Georgia, serif', '#ffd98a', 'center');
  // compass card
  card(c, 968, 14, 296, 92);
  text(c, 'HEADING', 990, 42, '800 14px system-ui, sans-serif', '#a8d8d2');
  text(c, st.compass, 1090, 48, '700 30px Georgia, serif', PAL.cream);
  text(c, st.mode === 'glide' ? `gliding · ${Math.round(st.speed * 3.6)} km/h` : `on foot · the lantern street`, 990, 72, '600 15px system-ui, sans-serif', PAL.marigold);
  c.strokeStyle = 'rgba(255,241,207,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(990, 90); c.lineTo(1242, 90); c.stroke();
  const dirs = ['NW', 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W'];
  dirs.forEach((d, i) => {
    let rel = ((i * 45 - st.headingDeg) % 360 + 540) % 360 - 180;
    if (Math.abs(rel) < 70) text(c, d, 1116 + rel * 1.7, 88, '700 12px system-ui, sans-serif', d === 'S' ? PAL.coral : '#cdb8e8', 'center');
  });
  poly(c, [[1116, 94], [1110, 104], [1122, 104]], PAL.coral, false);
  // toast banner
  if (st.toast) {
    c.font = '700 21px Georgia, serif';
    const w = c.measureText(st.toast).width + 64;
    card(c, 640 - w / 2, 86, w, 48, 'rgba(201,59,80,0.94)');
    text(c, st.toast, 640, 118, '700 21px Georgia, serif', PAL.cream, 'center');
  }
  // minimap
  const mx = 1152, my = 582, mr = 96;
  c.fillStyle = 'rgba(20,8,32,0.5)'; circ(c, mx + 4, my + 6, mr, 'rgba(20,8,32,0.5)');
  circ(c, mx, my, mr, '#2a1a44', true);
  c.save(); c.beginPath(); c.arc(mx, my, mr - 4, 0, Math.PI * 2); c.clip();
  const tiers = ['#4a2a66', '#5c2a5e', '#7a2a5e', '#a83a5e', '#c95a4a'];
  tiers.forEach((col, i) => { c.fillStyle = col; c.fillRect(mx - mr, my - mr + i * 30, mr * 2, 30); });
  c.fillStyle = PAL.sea; c.fillRect(mx - mr, my + 56, mr * 2, mr);
  const mm = (x, y) => [mx + x * 0.34, my - 78 + y * 0.30];
  const MR = rng(7);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = ['#fff1cf', '#ffd9a0', '#a8d8d2'][(MR() * 3) | 0]; c.globalAlpha = 0.8;
    c.fillRect(mx - mr + MR() * mr * 2, my - mr + MR() * 140, 4, 3); c.globalAlpha = 1;
  }
  c.strokeStyle = PAL.marigold; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath();
  PATH.forEach(([x, y], i) => { const [sx, sy] = mm(x, y); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); });
  c.stroke();
  BEACONS.forEach((b, i) => { const [sx, sy] = mm(b.x, b.y); circ(c, sx, sy, 2.6, i < st.lit ? PAL.marigold : 'rgba(255,241,207,0.4)', false); });
  LANDMARKS.slice(0, 15).forEach(l => { const [sx, sy] = mm(l.x, l.y); circ(c, sx, sy, 3.4, PAL.cream, false); });
  const [px, py] = mm(st.x, st.y);
  const a = st.heading;
  poly(c, [[px + Math.sin(a) * 13, py + Math.cos(a) * 13],
           [px + Math.sin(a + 2.5) * 9, py + Math.cos(a + 2.5) * 9],
           [px + Math.sin(a - 2.5) * 9, py + Math.cos(a - 2.5) * 9]], PAL.coral, true, 1.6);
  const [tx, ty] = mm(st.target.x, st.target.y);
  text(c, '★', tx, ty + 6, '700 18px Georgia, serif', PAL.marigold, 'center');
  text(c, 'N', mx + 70, my - 66, '700 16px Georgia, serif', PAL.cream, 'center');
  c.restore();
  c.strokeStyle = PAL.marigold; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.stroke();
  text(c, 'VESPER QUAY · M MAP', mx, my + mr + 22, '800 13px system-ui, sans-serif', PAL.cream, 'center');
  // controls bar
  card(c, 16, 668, 800, 40, 'rgba(36,19,50,0.82)');
  text(c, 'W walk · A/D turn · F glider · E deliver / light · M map · Q tasks · drag to look',
       36, 694, '600 16.5px system-ui, sans-serif', PAL.cream);
}

export function paintMap(c, st) {
  c.fillStyle = 'rgba(24,10,38,0.55)'; c.fillRect(0, 0, 1280, 720);
  card(c, 90, 36, 1100, 648, '#2a1a44');
  text(c, 'Vesper Quay — the five lantern tiers', 640, 92, '700 36px Georgia, serif', PAL.cream, 'center');
  text(c, '18 landmarks · 30 beacons · 12 parcels · one sunset harbor', 640, 120, '600 16px system-ui, sans-serif', PAL.marigold, 'center');
  const X = x => 640 + x * 1.55, Y = y => 152 + y * 0.94;
  c.save(); c.beginPath(); c.rect(128, 132, 1024, 528); c.clip();
  // tier bands with contour ink
  const tiers = ['#4a2a66', '#5c2a5e', '#7a2a5e', '#a83a5e', '#c95a4a'];
  tiers.forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(130, 138 + i * 92);
    for (let x = 130; x <= 1150; x += 60) c.lineTo(x, 138 + i * 92 + Math.sin(x * 0.011 + i * 2) * 12);
    c.lineTo(1150, 640); c.lineTo(130, 640); c.closePath(); c.fill();
  });
  // harbor
  const sea = c.createLinearGradient(0, 560, 0, 660);
  sea.addColorStop(0, '#2a8aa8'); sea.addColorStop(1, PAL.seaD);
  c.fillStyle = sea; c.fillRect(130, 566, 1020, 92);
  const R = rng(31);
  for (let i = 0; i < 60; i++) {
    c.strokeStyle = 'rgba(255,220,150,0.55)'; c.lineWidth = 2.4;
    const x = 160 + R() * 960, y = 576 + R() * 72;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18 + R() * 26, y); c.stroke();
  }
  circ(c, 1010, 596, 30, '#ffe9b8');
  text(c, 'SUNSET HARBOR', 330, 622, '700 19px Georgia, serif', PAL.cream, 'center');
  text(c, 'Isle of the First Star', 640, 650, 'italic 600 15px Georgia, serif', '#a8d8d2', 'center');
  // house speckle per tier
  for (let i = 0; i < 340; i++) {
    const x = 150 + R() * 980, y = 150 + R() * 400;
    c.fillStyle = ['#fff1cf', '#ffd9a0', '#a8d8d2', '#f4b8c9'][(R() * 4) | 0];
    c.globalAlpha = 0.75; c.fillRect(x, y, 9, 7); c.globalAlpha = 1;
    c.fillStyle = PAL.coralD; c.beginPath(); c.moveTo(x - 1, y); c.lineTo(x + 4.5, y - 5); c.lineTo(x + 10, y); c.closePath(); c.fill();
  }
  // switchback route
  c.strokeStyle = 'rgba(36,19,50,0.6)'; c.lineWidth = 13; c.lineJoin = 'round'; c.beginPath();
  PATH.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.stroke();
  c.strokeStyle = PAL.cream; c.lineWidth = 8; c.stroke();
  c.strokeStyle = PAL.coral; c.lineWidth = 3; c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]);
  BEACONS.forEach((b, i) => {
    circ(c, X(b.x), Y(b.y), 5, i < st.lit ? PAL.marigold : 'rgba(255,241,207,0.35)', true);
  });
  LANDMARKS.forEach((l, i) => {
    const x = X(l.x), y = Math.min(640, Y(l.y));
    text(c, '★', x, y + 6, '700 19px Georgia, serif', i < st.found ? PAL.marigold : 'rgba(255,241,207,0.55)', 'center');
    if (i % 1 === 0 && l.y < 430) {
      c.font = '700 13.5px Georgia, serif';
      const w = c.measureText(l.name).width + 14;
      const lx = Math.max(140 + w / 2, Math.min(1140 - w / 2, x + (l.x < 0 ? -w / 2 - 8 : w / 2 + 8)));
      c.fillStyle = 'rgba(255,241,207,0.93)'; rr(c, lx - w / 2, y - 13, w, 24, 8); c.fill();
      c.strokeStyle = PAL.ink; c.lineWidth = 1.2; c.stroke();
      text(c, l.name, lx, y + 4, '700 13.5px Georgia, serif', PAL.plum, 'center');
    }
  });
  // tier labels + compass + player
  ['TIER V · CROWN', 'TIER IV · SHRINE GARDENS', 'TIER III · ARCADE', 'TIER II · ROPEWALK', 'TIER I · THE QUAY']
    .forEach((s, i) => { c.fillStyle = 'rgba(36,19,50,0.55)'; rr(c, 144, 158 + i * 92, 196, 24, 8); c.fill();
    text(c, s, 156, 175 + i * 92, '800 13px system-ui, sans-serif', 'rgba(255,241,207,0.92)'); });
  const [px, py] = [X(st.x), Y(st.y)];
  circ(c, px, py, 15, 'rgba(255,107,74,0.35)');
  poly(c, [[px, py + 16], [px - 10, py - 10], [px + 10, py - 10]], PAL.coral, true, 2);
  text(c, 'YOU', px - 46, py + 5, '800 13px system-ui, sans-serif', PAL.cream);
  circ(c, 1096, 176, 34, 'rgba(36,19,50,0.75)', true);
  poly(c, [[1096, 148], [1088, 176], [1104, 176]], PAL.coral, false);
  poly(c, [[1096, 204], [1088, 176], [1104, 176]], PAL.cream, false);
  text(c, 'N', 1096, 140, '700 17px Georgia, serif', PAL.cream, 'center');
  c.restore();
  text(c, 'M close map · follow the marigold beacons down to the harbor', 640, 712 - 34, '600 15px system-ui, sans-serif', '#cdb8e8', 'center');
}

export function paintBook(c, st) {
  c.fillStyle = 'rgba(24,10,38,0.55)'; c.fillRect(0, 0, 1280, 720);
  // open book
  c.fillStyle = 'rgba(20,8,32,0.5)'; rr(c, 146, 74, 1000, 580, 22); c.fill();
  c.fillStyle = '#7a2a4e'; rr(c, 136, 60, 1008, 592, 22); c.fill();
  c.strokeStyle = PAL.marigold; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#fff6da'; rr(c, 156, 80, 472, 552, 14); c.fill();
  rr(c, 652, 80, 472, 552, 14); c.fill();
  const spine = c.createLinearGradient(600, 0, 680, 0);
  spine.addColorStop(0, 'rgba(122,74,42,0)'); spine.addColorStop(0.5, 'rgba(122,74,42,0.35)'); spine.addColorStop(1, 'rgba(122,74,42,0)');
  c.fillStyle = spine; c.fillRect(600, 80, 80, 552);
  text(c, 'The Delivery Book', 392, 132, '700 34px Georgia, serif', PAL.plum, 'center');
  text(c, 'Vesper Quay Post House · dusk round', 392, 158, 'italic 600 15px Georgia, serif', '#8a5a34', 'center');
  TASKS.forEach((task, i) => {
    const y = 196 + i * 36;
    const done = i < st.stamps, now = i === st.taskIdx;
    if (now) { c.fillStyle = 'rgba(255,179,64,0.35)'; rr(c, 182, y - 24, 420, 34, 9); c.fill(); }
    circ(c, 206, y - 6, 11, done ? PAL.teal : now ? PAL.coral : 'rgba(122,74,42,0.25)', true);
    text(c, done ? '✓' : String(i + 1), 206, y - 1, '800 12px system-ui, sans-serif', PAL.cream, 'center');
    text(c, task.item, 228, y, `${now ? '700' : '600'} 16.5px Georgia, serif`, done ? '#9a8468' : PAL.plum);
    text(c, `${task.reward}◉`, 592, y, '700 15px Georgia, serif', '#a83a2e', 'right');
  });
  const task = TASKS[st.taskIdx];
  text(c, 'Now carrying', 888, 132, '700 30px Georgia, serif', PAL.plum, 'center');
  // parcel illustration
  c.save(); c.translate(888, 248); c.rotate(-0.06);
  c.fillStyle = '#c98d54'; rr(c, -86, -62, 172, 124, 10); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#e0aa6e'; rr(c, -86, -62, 172, 44, 10); c.fill(); c.stroke();
  c.strokeStyle = PAL.coralD; c.lineWidth = 8;
  c.beginPath(); c.moveTo(0, -62); c.lineTo(0, 62); c.moveTo(-86, 0); c.lineTo(86, 0); c.stroke();
  circ(c, 0, 0, 21, PAL.magenta, true); circ(c, 0, 0, 9, PAL.marigold, false);
  c.fillStyle = PAL.cream; rr(c, 22, 16, 56, 30, 4); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#8a6a4a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(30, 27); c.lineTo(70, 27); c.moveTo(30, 37); c.lineTo(60, 37); c.stroke();
  c.restore();
  text(c, task.item, 888, 362, '700 25px Georgia, serif', PAL.plum, 'center');
  text(c, `Deliver to ${task.to}`, 888, 392, '600 18px system-ui, sans-serif', PAL.tealD, 'center');
  text(c, `“${task.note}”`, 888, 422, 'italic 600 16px Georgia, serif', '#8a5a34', 'center');
  // stamps row + progress
  for (let i = 0; i < 12; i++) {
    const x = 712 + i * 32, y = 472;
    circ(c, x, y, 13, i < st.stamps ? PAL.magenta : 'rgba(122,74,42,0.18)', true);
    text(c, i < st.stamps ? '★' : '·', x, y + 5, '700 14px Georgia, serif', PAL.cream, 'center');
  }
  text(c, `${st.stamps} of 12 stamps · ${st.found} of 18 landmarks · ${st.lit} of 30 beacons lit`,
       888, 522, '700 16px system-ui, sans-serif', PAL.plum, 'center');
  text(c, 'Press E at the door to deliver. Light beacons along the way —', 888, 556, '600 15px system-ui, sans-serif', '#6a4a6e', 'center');
  text(c, 'a lit street is a fast street, and the harbor is waiting.', 888, 578, '600 15px system-ui, sans-serif', '#6a4a6e', 'center');
  text(c, 'Q close book', 888, 618, '800 13px system-ui, sans-serif', PAL.coralD, 'center');
}
