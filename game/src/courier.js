// The courier, seen over the shoulder: large, centre-frame, red glider wings,
// marigold scarf, parcel satchel. mode: 'walk' | 'glide'. s = height in px.
import { PAL, poly, circ, rr, lantern } from './paint.js';

export function paintCourier(c, cx, feetY, s, mode, t, lean = 0) {
  const u = s / 300; // unit: design height 300
  const bob = mode === 'walk' ? Math.abs(Math.sin(t * 7)) * 5 * u : Math.sin(t * 2.2) * 6 * u;
  const hipY = feetY - 118 * u - bob;
  const shoulderY = hipY - 92 * u;
  const headY = shoulderY - 44 * u;
  c.save();
  c.translate(cx, 0); c.rotate(lean);
  // soft shadow
  c.fillStyle = 'rgba(36,19,50,0.38)';
  c.beginPath(); c.ellipse(0, feetY + 8 * u, (mode === 'glide' ? 60 : 86) * u, 15 * u, 0, 0, Math.PI * 2); c.fill();

  // ---- glider wings (behind body) ----
  const spread = mode === 'glide' ? 1 : 0.86;
  const flap = mode === 'glide' ? Math.sin(t * 2.2) * 10 * u : Math.sin(t * 7) * 3 * u;
  for (const dir of [-1, 1]) {
    const tipX = dir * 272 * u * spread;
    const tipY = shoulderY - (mode === 'glide' ? 26 : 74) * u + flap * dir * 0.4;
    const midX = dir * 150 * u * spread, midY = shoulderY - (mode === 'glide' ? 44 : 96) * u + flap * 0.5;
    // membrane panels: coral -> magenta -> marigold tips
    poly(c, [[dir * 18 * u, shoulderY + 6 * u], [midX, midY], [dir * 120 * u * spread, shoulderY + 52 * u]], '#e04a34', true, 3 * u);
    poly(c, [[midX, midY], [tipX, tipY], [dir * 196 * u * spread, shoulderY + 34 * u], [dir * 120 * u * spread, shoulderY + 52 * u]], PAL.coral, true, 3 * u);
    poly(c, [[tipX, tipY], [dir * 238 * u * spread, shoulderY + 6 * u], [dir * 196 * u * spread, shoulderY + 34 * u]], PAL.marigold, true, 3 * u);
    // ribs
    c.strokeStyle = 'rgba(90,26,40,0.75)'; c.lineWidth = 3.4 * u; c.lineCap = 'round';
    for (const f of [0.35, 0.62, 0.85]) {
      c.beginPath(); c.moveTo(dir * 16 * u, shoulderY + 4 * u);
      c.quadraticCurveTo(dir * 150 * u * spread * f, midY + 26 * u, dir * (60 + 200 * f) * u * spread, shoulderY + (44 - 60 * f) * u + flap * f * 0.4);
      c.stroke();
    }
    // spar along leading edge + tip lantern
    c.strokeStyle = '#5c2438'; c.lineWidth = 6 * u;
    c.beginPath(); c.moveTo(dir * 14 * u, shoulderY);
    c.quadraticCurveTo(midX, midY - 6 * u, tipX, tipY); c.stroke();
    lantern(c, tipX, tipY + 14 * u, 9 * u, dir < 0 ? PAL.marigold : PAL.coral);
  }

  // ---- legs / boots ----
  const stride = mode === 'walk' ? Math.sin(t * 7) * 30 * u : 8 * u;
  for (const [dir, ph] of [[-1, stride], [1, -stride]]) {
    const kneeX = dir * 24 * u + ph * 0.4, footX = dir * 30 * u + ph;
    const footY = mode === 'glide' ? feetY - 26 * u : feetY - Math.max(0, ph) * 0.35;
    poly(c, [[dir * 10 * u, hipY], [dir * 34 * u, hipY + 6 * u], [kneeX + 13 * u, hipY + 62 * u], [kneeX - 13 * u, hipY + 62 * u]], '#3a2a5e', true, 2.6 * u);
    poly(c, [[kneeX - 12 * u, hipY + 58 * u], [kneeX + 12 * u, hipY + 58 * u], [footX + 11 * u, footY - 16 * u], [footX - 11 * u, footY - 16 * u]], '#4a3468', true, 2.6 * u);
    // boot
    poly(c, [[footX - 13 * u, footY - 20 * u], [footX + 13 * u, footY - 20 * u], [footX + 20 * u, footY], [footX - 16 * u, footY]], '#7a3b2e', true, 2.6 * u);
    c.fillStyle = PAL.marigold; c.fillRect(footX - 13 * u, footY - 24 * u, 26 * u, 6 * u);
  }

  // ---- coat: teal, flared, cream trim, magenta sash ----
  poly(c, [[-52 * u, shoulderY + 8 * u], [52 * u, shoulderY + 8 * u], [66 * u, hipY + 44 * u],
           [30 * u, hipY + 58 * u], [0, hipY + 44 * u], [-30 * u, hipY + 58 * u], [-66 * u, hipY + 44 * u]],
       PAL.teal, true, 3.4 * u);
  poly(c, [[-52 * u, shoulderY + 8 * u], [-16 * u, shoulderY + 2 * u], [-24 * u, hipY + 50 * u], [-66 * u, hipY + 44 * u]], '#0e6b7a', false);
  c.strokeStyle = PAL.cream; c.lineWidth = 4 * u;
  c.beginPath(); c.moveTo(0, shoulderY + 14 * u); c.lineTo(0, hipY + 42 * u); c.stroke();
  for (let i = 0; i < 3; i++) circ(c, 0, shoulderY + (34 + i * 30) * u, 4.4 * u, PAL.marigold, true);
  // sash diagonal
  poly(c, [[-48 * u, shoulderY + 30 * u], [44 * u, hipY + 6 * u], [48 * u, hipY + 30 * u], [-40 * u, shoulderY + 58 * u]], PAL.magenta, true, 2.4 * u);
  // coat hem pattern: marigold diamonds
  for (let i = -2; i <= 2; i++) {
    const x = i * 26 * u, y = hipY + 40 * u - Math.abs(i) * 3 * u;
    poly(c, [[x, y - 8 * u], [x + 8 * u, y], [x, y + 8 * u], [x - 8 * u, y]], PAL.marigold, false);
  }

  // ---- arms reaching to wing spars ----
  for (const dir of [-1, 1]) {
    const handX = dir * (mode === 'glide' ? 128 : 104) * u;
    const handY = shoulderY - (mode === 'glide' ? 18 : 46) * u + flap * 0.3;
    c.strokeStyle = PAL.tealD; c.lineWidth = 24 * u; c.lineCap = 'round';
    c.beginPath(); c.moveTo(dir * 44 * u, shoulderY + 22 * u);
    c.quadraticCurveTo(dir * 84 * u, shoulderY + 2 * u, handX, handY); c.stroke();
    c.strokeStyle = PAL.coral; c.lineWidth = 25 * u;
    c.beginPath(); c.moveTo(handX - dir * 16 * u, handY + 5 * u); c.lineTo(handX - dir * 4 * u, handY + 1 * u); c.stroke();
    circ(c, handX, handY, 11 * u, '#c97e56', true);
  }

  // ---- parcel satchel on the back ----
  const px = 30 * u, py = hipY - 8 * u;
  c.save(); c.translate(px, py); c.rotate(0.1);
  c.fillStyle = '#a06a3c'; rr(c, -34 * u, -40 * u, 68 * u, 62 * u, 7 * u); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 3 * u; c.stroke();
  c.fillStyle = '#c98d54'; rr(c, -34 * u, -40 * u, 68 * u, 24 * u, 7 * u); c.fill(); c.stroke();
  c.strokeStyle = PAL.coralD; c.lineWidth = 5 * u;
  c.beginPath(); c.moveTo(0, -40 * u); c.lineTo(0, 22 * u); c.moveTo(-34 * u, -9 * u); c.lineTo(34 * u, -9 * u); c.stroke();
  // wax seal + address tag
  circ(c, 0, -9 * u, 9 * u, PAL.magenta, true);
  circ(c, 0, -9 * u, 4 * u, PAL.marigold, false);
  c.fillStyle = PAL.cream; rr(c, 8 * u, 2 * u, 30 * u, 17 * u, 3 * u); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 1.6 * u; c.stroke();
  c.strokeStyle = '#8a6a4a'; c.lineWidth = 2 * u;
  c.beginPath(); c.moveTo(13 * u, 8 * u); c.lineTo(33 * u, 8 * u); c.moveTo(13 * u, 14 * u); c.lineTo(28 * u, 14 * u); c.stroke();
  c.restore();
  // rolled chart tube
  c.save(); c.translate(-38 * u, shoulderY + 46 * u); c.rotate(0.5);
  c.fillStyle = PAL.cream; rr(c, -9 * u, -42 * u, 18 * u, 84 * u, 8 * u); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 2.4 * u; c.stroke();
  c.fillStyle = PAL.coral; c.fillRect(-9 * u, -8 * u, 18 * u, 12 * u);
  c.restore();

  // ---- head from behind: hair bun, coral cap band, ear, scarf ----
  circ(c, 0, headY, 34 * u, '#c97e56', true);
  // hair mass
  c.beginPath(); c.arc(0, headY - 4 * u, 35 * u, Math.PI * 0.95, Math.PI * 2.05);
  c.quadraticCurveTo(30 * u, headY + 30 * u, 12 * u, headY + 34 * u);
  c.lineTo(-12 * u, headY + 34 * u); c.quadraticCurveTo(-30 * u, headY + 30 * u, -35 * u, headY - 4 * u);
  c.closePath(); c.fillStyle = '#33203e'; c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2.6 * u; c.stroke();
  circ(c, 16 * u, headY - 36 * u, 15 * u, '#33203e', true); // bun
  circ(c, 16 * u, headY - 36 * u, 6 * u, PAL.marigold, false);
  // cap band + small brim at back
  c.strokeStyle = PAL.coral; c.lineWidth = 11 * u;
  c.beginPath(); c.arc(0, headY - 8 * u, 33 * u, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  poly(c, [[-20 * u, headY + 22 * u], [24 * u, headY + 22 * u], [30 * u, headY + 34 * u], [-26 * u, headY + 34 * u]], PAL.coralD, true, 2.2 * u);
  circ(c, -33 * u, headY + 8 * u, 7 * u, '#c97e56', true); // ear
  circ(c, -33 * u, headY + 16 * u, 3.4 * u, PAL.marigold, false);
  // scarf: wrap + two flowing tails to the left
  const wave = Math.sin(t * 5) * 8 * u;
  poly(c, [[-30 * u, shoulderY - 6 * u], [30 * u, shoulderY - 6 * u], [26 * u, shoulderY + 16 * u], [-26 * u, shoulderY + 16 * u]], PAL.marigold, true, 2.6 * u);
  poly(c, [[-24 * u, shoulderY + 8 * u], [-96 * u, shoulderY - 16 * u + wave], [-128 * u, shoulderY + 6 * u + wave],
           [-92 * u, shoulderY + 20 * u + wave * 0.6], [-30 * u, shoulderY + 24 * u]], PAL.cream, true, 2.6 * u);
  poly(c, [[-20 * u, shoulderY + 20 * u], [-78 * u, shoulderY + 30 * u - wave], [-104 * u, shoulderY + 52 * u - wave],
           [-58 * u, shoulderY + 52 * u], [-22 * u, shoulderY + 34 * u]], PAL.magenta, true, 2.6 * u);
  c.restore();
}
