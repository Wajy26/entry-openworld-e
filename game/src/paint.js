// Gouache-poster painters: ink-outlined shapes, flat rich colour, dense detail.
export const PAL = {
  plum: '#241332', plum2: '#3a1e4d', coral: '#ff6b4a', coralD: '#d94f30',
  marigold: '#ffb340', teal: '#128091', tealD: '#0b5563', cream: '#fff1cf',
  creamD: '#f2d492', magenta: '#c93b78', sea: '#1b6f8e', seaD: '#144e6b',
  ink: 'rgba(36,19,50,0.62)',
};
export const WALLS = ['#fff1cf', '#ffd9a0', '#ffb59a', '#a8d8d2', '#f4b8c9', '#ffe9b8', '#ffc4a3', '#bfe3da'];
export const ROOFS = ['#d94f30', '#128091', '#c93b78', '#8a3b5e', '#e07b39', '#0b5563'];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export function poly(c, pts, fill, stroke = true, lw = 2) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = PAL.ink; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
export function circ(c, x, y, r, fill, stroke = false) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke(); }
}
export function lantern(c, x, y, s, color = PAL.marigold) {
  const g = c.createRadialGradient(x, y, 1, x, y, s * 3.2);
  g.addColorStop(0, 'rgba(255,196,90,0.55)'); g.addColorStop(1, 'rgba(255,196,90,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 3.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x, y, s * 0.72, s, 0, 0, Math.PI * 2);
  c.fillStyle = color; c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = Math.max(1, s * 0.14); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.4, y - s * 0.85); c.lineTo(x + s * 0.4, y - s * 0.85);
  c.moveTo(x - s * 0.4, y + s * 0.85); c.lineTo(x + s * 0.4, y + s * 0.85); c.stroke();
}

export function paintSky(c, W, H, shift, t) {
  const g = c.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, '#241332'); g.addColorStop(0.34, '#5c2358');
  g.addColorStop(0.58, '#c93b78'); g.addColorStop(0.78, '#ff6b4a'); g.addColorStop(1, '#ffb340');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const R = rng(77);
  c.fillStyle = 'rgba(255,241,207,0.85)';
  for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * 150; c.globalAlpha = 0.25 + R() * 0.7; c.fillRect(x, y, 2, 2); }
  c.globalAlpha = 1;
  // sun low over the harbor, right of centre
  const sunX = 830 + shift, sunY = 282;
  const sg = c.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  sg.addColorStop(0, 'rgba(255,220,150,0.85)'); sg.addColorStop(1, 'rgba(255,150,80,0)');
  c.fillStyle = sg; c.fillRect(sunX - 260, sunY - 260, 520, 520);
  circ(c, sunX, sunY, 74, '#ffe9b8'); circ(c, sunX, sunY, 62, '#fff6da');
  // gouache cloud bands
  const clouds = [[150, 92, 300, '#4a2456'], [560, 64, 380, '#5c2358'], [1020, 108, 340, '#7a2a5e'],
    [300, 168, 420, '#a83a6e'], [900, 196, 460, '#d94f30'], [90, 226, 300, '#e07b39'], [1180, 250, 300, '#c93b78']];
  for (const [x, y, w, col] of clouds) {
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + shift * 0.5 + (i - 2) * w * 0.18, y + Math.sin(i * 2.1) * 7, w * 0.22, 15 - i % 2 * 4, 0, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,205,140,0.5)';
    c.beginPath(); c.ellipse(x + shift * 0.5, y + 13, w * 0.42, 6, 0, 0, Math.PI * 2); c.fill();
  }
  // birds
  c.strokeStyle = 'rgba(36,19,50,0.8)'; c.lineWidth = 2.4; c.lineCap = 'round';
  const birds = [[420, 150], [478, 132], [540, 158], [980, 140], [1040, 122]];
  for (const [x, y] of birds) {
    const f = Math.sin(t * 3 + x) * 3;
    c.beginPath(); c.moveTo(x - 13, y + f); c.quadraticCurveTo(x - 4, y - 6, x, y);
    c.quadraticCurveTo(x + 4, y - 6, x + 13, y + f); c.stroke();
  }
  // sea + sun glitter path
  const sea = c.createLinearGradient(0, 296, 0, 560);
  sea.addColorStop(0, '#2a8aa8'); sea.addColorStop(0.4, PAL.sea); sea.addColorStop(1, PAL.seaD);
  c.fillStyle = sea; c.fillRect(0, 302, W, 334);
  const R2 = rng(9);
  for (let i = 0; i < 130; i++) {
    const y = 308 + R2() * 180, spread = 26 + (y - 302) * 0.55;
    const x = sunX + (R2() - 0.5) * 2 * spread;
    c.strokeStyle = `rgba(255,${190 + R2() * 50 | 0},110,${0.35 + R2() * 0.5})`;
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 9 - R2() * 16, y); c.lineTo(x + 9 + R2() * 16, y); c.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const x = R2() * W, y = 310 + R2() * 170;
    c.strokeStyle = 'rgba(255,241,207,0.28)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + R2() * 22, y); c.stroke();
  }
  // outer isles
  poly(c, [[-40 + shift, 312], [150 + shift, 262], [330 + shift, 312]], '#3a2a5e');
  poly(c, [[1010 + shift, 312], [1170 + shift, 270], [1330 + shift, 312]], '#33245a');
  poly(c, [[430 + shift, 312], [520 + shift, 288], [620 + shift, 312]], '#4a2a66');
}

export function paintShip(c, x, y, s, sailCol) {
  poly(c, [[x - 34 * s, y], [x + 38 * s, y], [x + 26 * s, y + 13 * s], [x - 22 * s, y + 13 * s]], '#5c2e3e');
  c.strokeStyle = PAL.plum; c.lineWidth = 3 * s;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 58 * s); c.stroke();
  poly(c, [[x + 3 * s, y - 56 * s], [x + 3 * s, y - 6 * s], [x + 34 * s, y - 8 * s]], sailCol);
  poly(c, [[x - 3 * s, y - 50 * s], [x - 3 * s, y - 6 * s], [x - 28 * s, y - 8 * s]], '#fff1cf');
  poly(c, [[x, y - 58 * s], [x + 16 * s, y - 53 * s], [x, y - 48 * s]], PAL.coral, false);
  lantern(c, x + 30 * s, y - 4 * s, 4 * s);
}

export function paintHouse(c, bx, by, w, h, seed, sign) {
  const R = rng(seed);
  const wall = WALLS[(R() * WALLS.length) | 0];
  const roof = ROOFS[(R() * ROOFS.length) | 0];
  const x = bx - w / 2, y = by - h;
  const side = bx < 640 ? 1 : -1;
  const dx = side * Math.min(w * 0.30, 46), dy = -h * 0.10;
  const lw = Math.max(1.2, w * 0.016);
  // side wall (toward street centre) + roof prism
  poly(c, [[x + (side > 0 ? w : 0), y], [x + (side > 0 ? w : 0) + dx, y + dy],
           [x + (side > 0 ? w : 0) + dx, by + dy], [x + (side > 0 ? w : 0), by]], shade(wall, -38), true, lw);
  poly(c, [[x - w * 0.07, y], [x + w * 0.5 + dx * 0.4, y - h * 0.34], [x + w * 1.07, y]], roof, true, lw);
  poly(c, [[x + w * 0.5 + dx * 0.4, y - h * 0.34], [x + w * 1.07, y],
           [x + w * 1.07 + dx * 0.8, y + dy], [x + w * 0.5 + dx * 1.1, y - h * 0.34 + dy]], shade(roof, -34), true, lw);
  if (w > 60 && R() > 0.45) { // chimney + smoke curl
    const cxp = x + w * (0.2 + R() * 0.55);
    c.fillStyle = '#8a4a52'; c.fillRect(cxp, y - h * 0.34, w * 0.09, h * 0.2);
    c.strokeStyle = 'rgba(255,241,207,0.55)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(cxp + w * 0.045, y - h * 0.36);
    c.quadraticCurveTo(cxp + w * 0.16, y - h * 0.5, cxp + w * 0.05, y - h * 0.62); c.stroke();
  }
  // front wall with gouache wash bands
  c.fillStyle = wall; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(201,59,120,0.10)'; c.fillRect(x, y + h * 0.55, w, h * 0.45);
  c.strokeStyle = PAL.ink; c.lineWidth = lw; c.strokeRect(x, y, w, h);
  // windows: lit, shuttered, flower boxes
  const cols = Math.max(1, Math.round(w / 54)), rows = Math.max(1, Math.round(h / 60));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const wx = x + w * (i + 0.5) / cols, wy = y + h * (j + 0.42) / (rows + 0.25);
    const ww = Math.min(24, w / cols * 0.42), wh = ww * 1.35;
    if (ww < 5) { circ(c, wx, wy, Math.max(2, ww * 0.5), R() > 0.3 ? PAL.marigold : PAL.tealD, false); continue; }
    c.fillStyle = R() > 0.22 ? '#ffd98a' : '#9ad4d8';
    c.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
    c.strokeStyle = PAL.ink; c.lineWidth = Math.max(1, lw * 0.8); c.strokeRect(wx - ww / 2, wy - wh / 2, ww, wh);
    c.beginPath(); c.moveTo(wx, wy - wh / 2); c.lineTo(wx, wy + wh / 2); c.stroke();
    if (ww > 11) {
      c.fillStyle = R() > 0.5 ? PAL.teal : PAL.magenta;
      c.fillRect(wx - ww / 2 - ww * 0.42, wy - wh / 2, ww * 0.38, wh);
      c.fillRect(wx + ww / 2 + ww * 0.04, wy - wh / 2, ww * 0.38, wh);
      c.fillStyle = PAL.coralD; c.fillRect(wx - ww * 0.62, wy + wh / 2 + 1, ww * 1.24, wh * 0.16);
      for (let k = 0; k < 4; k++) circ(c, wx - ww * 0.45 + k * ww * 0.3, wy + wh / 2 + 1, ww * 0.11, k % 2 ? PAL.magenta : PAL.marigold, false);
    }
  }
  // door + step + awning / sign
  if (w > 54) {
    const dw = w * 0.17, dh = h * 0.34, dxp = bx - dw / 2 + (R() - 0.5) * w * 0.3;
    c.fillStyle = R() > 0.5 ? PAL.tealD : '#7a2a4e';
    rr(c, dxp, by - dh, dw, dh, dw * 0.45); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = lw; c.stroke();
    circ(c, dxp + dw * 0.78, by - dh * 0.5, Math.max(1.6, dw * 0.07), PAL.marigold, false);
    if (sign) {
      const sw = Math.min(w * 0.86, sign.length * w * 0.085 + 22);
      c.fillStyle = PAL.plum; rr(c, bx - sw / 2, by - dh - h * 0.17, sw, h * 0.13, 5); c.fill();
      c.strokeStyle = PAL.marigold; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = PAL.cream; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${Math.max(9, h * 0.085)}px Georgia, serif`;
      c.fillText(sign, bx, by - dh - h * 0.103);
      // striped shop awning
      awning(c, bx - w * 0.44, by - dh - h * 0.02, w * 0.88, h * 0.1, R() > 0.5 ? PAL.coral : PAL.teal);
    }
  }
}

export function awning(c, x, y, w, h, col) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? PAL.cream : col;
    c.beginPath();
    c.moveTo(x + w * i / n, y); c.lineTo(x + w * (i + 1) / n, y);
    c.lineTo(x + w * (i + 1) / n + w * 0.03, y + h); c.lineTo(x + w * i / n + w * 0.03, y + h);
    c.closePath(); c.fill();
  }
  c.strokeStyle = PAL.ink; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w * 1.03, y + h); c.lineTo(x + w * 0.03, y + h); c.closePath(); c.stroke();
  for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x + w * (i + 0.53) / n, y + h, w / n * 0.5, 0, Math.PI); c.fillStyle = i % 2 ? col : PAL.cream; c.fill(); }
}

export function paintStall(c, bx, by, w, seed, sign) {
  const R = rng(seed);
  const h = w * 0.92, x = bx - w / 2;
  const col = [PAL.coral, PAL.teal, PAL.magenta, PAL.marigold][(R() * 4) | 0];
  // shadow rug
  c.fillStyle = 'rgba(36,19,50,0.35)';
  c.beginPath(); c.ellipse(bx, by + w * 0.03, w * 0.58, w * 0.09, 0, 0, Math.PI * 2); c.fill();
  // back cloth + posts
  c.fillStyle = shade(col, -52); c.fillRect(x + w * 0.06, by - h * 0.72, w * 0.88, h * 0.72);
  c.fillStyle = '#5c3428';
  c.fillRect(x + w * 0.03, by - h * 0.86, w * 0.045, h * 0.86);
  c.fillRect(x + w * 0.925, by - h * 0.86, w * 0.045, h * 0.86);
  // hanging goods: jars, ribbons, bread
  for (let i = 0; i < 6; i++) {
    const gx = x + w * (0.14 + i * 0.145), gy = by - h * (0.52 + (i % 2) * 0.1);
    circ(c, gx, gy, w * 0.045, [PAL.marigold, PAL.coral, PAL.teal, PAL.magenta, PAL.cream, '#e07b39'][i], true);
    c.strokeStyle = PAL.ink; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(gx, by - h * 0.74); c.lineTo(gx, gy - w * 0.045); c.stroke();
  }
  // counter with produce piles
  c.fillStyle = '#7a4630'; c.fillRect(x, by - h * 0.34, w, h * 0.34);
  c.strokeStyle = PAL.ink; c.lineWidth = 2; c.strokeRect(x, by - h * 0.34, w, h * 0.34);
  c.fillStyle = '#96603e'; c.fillRect(x - w * 0.03, by - h * 0.4, w * 1.06, h * 0.08);
  const piles = [PAL.coral, PAL.marigold, PAL.magenta, '#7fb069', PAL.creamD];
  for (let i = 0; i < 5; i++) {
    const px = x + w * (0.12 + i * 0.19);
    for (let k = 0; k < 5; k++) circ(c, px + (k % 3 - 1) * w * 0.038, by - h * 0.42 - ((k / 3) | 0) * w * 0.045, w * 0.04, piles[i], true);
  }
  // crates + sacks at the foot
  for (let i = 0; i < 3; i++) {
    const cxp = x + w * (0.02 + i * 0.3), s = w * 0.2;
    c.fillStyle = i % 2 ? '#a06a3c' : '#8a5a34'; c.fillRect(cxp, by - s * 0.62, s, s * 0.62);
    c.strokeStyle = PAL.ink; c.lineWidth = 1.6; c.strokeRect(cxp, by - s * 0.62, s, s * 0.62);
    c.beginPath(); c.moveTo(cxp, by - s * 0.62); c.lineTo(cxp + s, by); c.moveTo(cxp + s, by - s * 0.62); c.lineTo(cxp, by); c.stroke();
  }
  // big striped awning + scalloped valance
  awning(c, x - w * 0.09, by - h * 0.98, w * 1.18, h * 0.2, col);
  poly(c, [[x - w * 0.09, by - h * 0.98], [bx, by - h * 1.14], [x + w * 1.09, by - h * 0.98]], shade(col, -18));
  if (sign && w > 80) {
    c.fillStyle = PAL.cream; rr(c, bx - w * 0.3, by - h * 0.74, w * 0.6, h * 0.13, 6); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke();
    c.fillStyle = PAL.plum; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${h * 0.085}px Georgia, serif`; c.fillText(sign, bx, by - h * 0.672);
  }
  lantern(c, x + w * 0.05, by - h * 0.68, w * 0.045);
  lantern(c, x + w * 0.95, by - h * 0.68, w * 0.045, PAL.coral);
}

export function paintCypress(c, bx, by, h, seed) {
  const R = rng(seed);
  c.fillStyle = '#5c3428'; c.fillRect(bx - h * 0.03, by - h * 0.18, h * 0.06, h * 0.18);
  for (let i = 0; i < 4; i++) {
    const w = h * (0.30 - i * 0.055), y = by - h * (0.12 + i * 0.22);
    poly(c, [[bx - w / 2, y], [bx + (R() - 0.5) * 6, y - h * 0.34], [bx + w / 2, y]], i % 2 ? '#0b5563' : '#128091', true, 1.6);
  }
  circ(c, bx, by - h * 0.98, h * 0.035, PAL.marigold, false);
}

export function paintLighthouse(c, x, y, s) {
  // y = base at waterline, s = scale (height ~ 190*s)
  poly(c, [[x - 46 * s, y + 8 * s], [x - 20 * s, y - 26 * s], [x + 26 * s, y - 22 * s], [x + 52 * s, y + 8 * s]], '#3a2a5e');
  const tw = 30 * s, th = 150 * s;
  for (let i = 0; i < 5; i++) {
    const w0 = tw * (1 - i * 0.09), w1 = tw * (1 - (i + 1) * 0.09);
    poly(c, [[x - w0 / 2, y - th * i / 5], [x + w0 / 2, y - th * i / 5],
             [x + w1 / 2, y - th * (i + 1) / 5], [x - w1 / 2, y - th * (i + 1) / 5]],
         i % 2 ? PAL.cream : PAL.coral, true, 2);
  }
  c.fillStyle = PAL.plum; c.fillRect(x - tw * 0.42, y - th - 12 * s, tw * 0.84, 12 * s);
  lantern(c, x, y - th - 26 * s, 13 * s, '#ffe9b8');
  poly(c, [[x - tw * 0.5, y - th - 38 * s], [x, y - th - 62 * s], [x + tw * 0.5, y - th - 38 * s]], PAL.tealD);
  // beam
  const bg = c.createLinearGradient(x, y - th - 26 * s, x - 330 * s, y - th + 30 * s);
  bg.addColorStop(0, 'rgba(255,230,160,0.5)'); bg.addColorStop(1, 'rgba(255,230,160,0)');
  c.fillStyle = bg;
  c.beginPath(); c.moveTo(x, y - th - 26 * s);
  c.lineTo(x - 340 * s, y - th - 52 * s); c.lineTo(x - 340 * s, y - th + 44 * s); c.closePath(); c.fill();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, (n >> 8 & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
