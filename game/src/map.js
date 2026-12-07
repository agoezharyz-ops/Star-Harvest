// Star Harvest — the sector map: a seeded parallax sky, drifting hazards and
// fuel canisters, and the distance maths behind every route decision.
export const MAP_W = 1280;
export const MAP_H = 800;

// A tiny seeded random generator: the same sky on every load and screenshot.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_COLORS = ['#ffffff', '#cfe0ff', '#ffe9b8', '#b8f4ff', '#ffd6f2'];

// Three parallax layers. Far stars barely move against the ship; near stars
// slide enough to sell depth while the ship crosses the sector.
export function buildStarfield(seed = 20261204) {
  const rand = mulberry32(seed);
  const layers = [
    { count: 260, depth: 0.012, minR: 0.5, maxR: 1.2, alpha: 0.55 },
    { count: 170, depth: 0.03, minR: 0.8, maxR: 1.8, alpha: 0.8 },
    { count: 80, depth: 0.06, minR: 1.2, maxR: 2.6, alpha: 1 },
  ];
  const stars = [];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: rand() * MAP_W,
        y: rand() * MAP_H,
        r: layer.minR + rand() * (layer.maxR - layer.minR),
        depth: layer.depth,
        alpha: layer.alpha,
        color: STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)],
        twinkle: rand() * Math.PI * 2,
        speed: 0.35 + rand() * 1.5,
        cross: rand() > 0.93,
      });
    }
  }
  const galaxies = [];
  for (let i = 0; i < 7; i++) {
    galaxies.push({
      x: 70 + rand() * (MAP_W - 140),
      y: 70 + rand() * (MAP_H - 140),
      r: 16 + rand() * 30,
      angle: rand() * Math.PI,
      hue: ['rgba(150,180,255,', 'rgba(255,190,220,', 'rgba(170,255,230,'][i % 3],
    });
  }
  return { stars, galaxies };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Fuel a leg of `px` pixels would cost, shown by the scan and route readouts.
export function legFuelCost(px, perPx) {
  return Math.ceil(px * perPx);
}

export function routeEta(px, speed) {
  return Math.max(1, Math.round(px / speed));
}

// Asteroids drift on slow, readable paths. They are hazards, not walls: a
// glancing hit costs hull and fuel and breaks the harvest chain.
export function createAsteroids() {
  const seeds = [
    { x: 430, y: 330, r: 25, vx: 13, vy: 7 },
    { x: 620, y: 470, r: 31, vx: -10, vy: 12 },
    { x: 812, y: 292, r: 21, vx: 16, vy: -6 },
    { x: 1046, y: 250, r: 27, vx: -12, vy: 9 },
    { x: 190, y: 548, r: 23, vx: 11, vy: -8 },
    { x: 540, y: 690, r: 19, vx: 15, vy: -5 },
    { x: 1088, y: 690, r: 24, vx: -14, vy: -7 },
  ];
  return seeds.map((a, i) => {
    const rand = mulberry32(9100 + i * 137);
    const points = [];
    const spokes = 11;
    for (let s = 0; s < spokes; s++) {
      points.push(0.72 + rand() * 0.42);
    }
    return {
      ...a,
      angle: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.55,
      points,
      craters: Array.from({ length: 4 }, () => ({
        x: (rand() - 0.5) * 1.05,
        y: (rand() - 0.5) * 1.05,
        r: 0.13 + rand() * 0.18,
      })),
    };
  });
}

export function updateAsteroids(asteroids, dt) {
  for (const a of asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < a.r + 8 || a.x > MAP_W - a.r - 8) a.vx *= -1;
    if (a.y < 92 + a.r || a.y > MAP_H - a.r - 8) a.vy *= -1;
    a.x = Math.max(a.r + 8, Math.min(MAP_W - a.r - 8, a.x));
    a.y = Math.max(92 + a.r, Math.min(MAP_H - a.r - 8, a.y));
  }
}

// Emergency canisters reward a detour with a small top-up. Each one respawns
// at its alternate drift point, so a route can be replanned mid-flight.
export function createCanisters() {
  return [
    { x: 402, y: 452, altX: 884, altY: 548, active: true, timer: 0, phase: 0.4 },
    { x: 662, y: 318, altX: 238, altY: 300, active: true, timer: 0, phase: 2.1 },
    { x: 1018, y: 468, altX: 574, altY: 586, active: true, timer: 0, phase: 4.2 },
  ];
}

export function updateCanisters(canisters, dt) {
  for (const c of canisters) {
    if (c.active) continue;
    c.timer -= dt;
    if (c.timer <= 0) {
      const x = c.x;
      const y = c.y;
      c.x = c.altX;
      c.y = c.altY;
      c.altX = x;
      c.altY = y;
      c.active = true;
    }
  }
}
