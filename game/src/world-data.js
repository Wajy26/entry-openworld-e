// Vesperfall Courier — world data: five-tier cliff port of Vesper Quay.
// 18 landmarks, 12 delivery tasks, 30 beacons. Coordinates are metres:
// x runs east, y runs south down the cliff toward the harbor.

export const PATH = [
  [0, -40], [0, 45], [-58, 112], [56, 178], [-52, 244], [38, 308], [0, 368], [0, 438],
];

export const LANDMARKS = [
  { name: 'Crown Lantern Tower', x: -34, y: -6, kind: 'tower', note: 'The first lamp lit each dusk' },
  { name: 'Vesper Post House', x: 26, y: 18, kind: 'post', note: 'Where every parcel begins' },
  { name: 'Marigold Market', x: -24, y: 52, kind: 'market', note: 'Spices, silk and hot plums' },
  { name: 'Ink & Sail Books', x: 30, y: 74, kind: 'shop', note: 'Charts for impossible coasts' },
  { name: 'The Plum Stair', x: -70, y: 104, kind: 'stair', note: 'Two hundred painted steps' },
  { name: 'Copper Kettle Row', x: -34, y: 128, kind: 'market', note: 'Tea steam over the switchback' },
  { name: 'Glasshouse of Tides', x: 74, y: 150, kind: 'glass', note: 'Orchids watered with sea mist' },
  { name: 'Bellmaker\u2019s Yard', x: 30, y: 188, kind: 'forge', note: 'Harbor bells cast at sunset' },
  { name: 'Coral Shrine', x: -78, y: 216, kind: 'shrine', note: 'Leave a ribbon for safe winds' },
  { name: 'The Teal Arcade', x: -24, y: 252, kind: 'arcade', note: 'Awnings like folded sails' },
  { name: 'Night Bakery', x: 58, y: 268, kind: 'shop', note: 'Cardamom buns at midnight' },
  { name: 'Ropewalk Terrace', x: -66, y: 292, kind: 'terrace', note: 'Sailcloth drying in the breeze' },
  { name: 'Harborlight Steps', x: 56, y: 322, kind: 'stair', note: 'The last lanterns before the quay' },
  { name: 'Salt & Cedar Chandlery', x: -30, y: 344, kind: 'shop', note: 'Rope, tar and cedar oil' },
  { name: 'The Gilded Ferry', x: 24, y: 386, kind: 'ferry', note: 'Crosses to the outer isles' },
  { name: 'Lighthouse of Vesper', x: 118, y: 408, kind: 'lighthouse', note: 'Its beam combs the harbor' },
  { name: 'Sunset Breakwater', x: -96, y: 414, kind: 'pier', note: 'Fishermen mend nets here' },
  { name: 'Isle of the First Star', x: 0, y: 520, kind: 'isle', note: 'Seen only in clear dusk' },
];

export const TASKS = [
  { item: 'Bottled morning cloud', to: 'Glasshouse of Tides', reward: 42, note: 'Keep upright. It hums.' },
  { item: 'A bell that rings backward', to: 'Bellmaker\u2019s Yard', reward: 55, note: 'Wrap twice; mind the echo.' },
  { item: 'Hot plums in cedar paper', to: 'Marigold Market', reward: 18, note: 'Still warm from the oven.' },
  { item: 'Charts of a drowned coast', to: 'Ink & Sail Books', reward: 36, note: 'Do not unfold near water.' },
  { item: 'Coral ribbons, twelve', to: 'Coral Shrine', reward: 24, note: 'For the safe-wind rail.' },
  { item: 'Midnight cardamom buns', to: 'Night Bakery', reward: 21, note: 'Deliver before the glaze sets.' },
  { item: 'A lantern for the ferry', to: 'The Gilded Ferry', reward: 48, note: 'It must arrive already lit.' },
  { item: 'Sea-mist orchid cuttings', to: 'Glasshouse of Tides', reward: 39, note: 'Fragile as first light.' },
  { item: 'Copper kettle, singing', to: 'Copper Kettle Row', reward: 27, note: 'It whistles in B-flat.' },
  { item: 'Sailcloth for one small boat', to: 'Ropewalk Terrace', reward: 33, note: 'Smells of salt and sun.' },
  { item: 'The lighthouse keeper\u2019s supper', to: 'Lighthouse of Vesper', reward: 64, note: 'Soup, bread, and a letter.' },
  { item: 'The harbor seal, in wax', to: 'Vesper Post House', reward: 80, note: 'The final stamp of Vesper Quay.' },
];

// 30 beacons strung along the switchback, alternating sides of the street.
export const BEACONS = (() => {
  const out = [];
  let total = 0;
  const segs = [];
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, ay] = PATH[i], [bx, by] = PATH[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    segs.push({ ax, ay, bx, by, len, start: total });
    total += len;
  }
  for (let i = 0; i < 30; i++) {
    const d = (i + 0.5) / 30 * total;
    const s = segs.find(sg => d >= sg.start && d <= sg.start + sg.len) || segs[segs.length - 1];
    const t = (d - s.start) / s.len;
    const px = s.ax + (s.bx - s.ax) * t, py = s.ay + (s.by - s.ay) * t;
    const nx = -(s.by - s.ay) / s.len, ny = (s.bx - s.ax) / s.len;
    const side = i % 2 === 0 ? 1 : -1;
    out.push({ id: i + 1, x: px + nx * 11 * side, y: py + ny * 11 * side, name: `Harbor Beacon ${['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV','XXVI','XXVII','XXVIII','XXIX','XXX'][i]}` });
  }
  return out;
})();

export const SIGNS = ['TEA', 'MAPS', 'BREAD', 'POST', 'SAILS', 'SPICES', 'INK', 'BELLS', 'SILK', 'PLUMS', 'ROPE', 'LAMPS', 'BOOKS', 'CEDAR', 'HONEY', 'CHARTS'];

export function pathDistance(x, y) {
  let best = 1e9;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, ay] = PATH[i], [bx, by] = PATH[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

export function elevAt(y) {
  // Five inhabited tiers stepping down to the quay.
  return Math.max(2, 118 - y * 0.30);
}
