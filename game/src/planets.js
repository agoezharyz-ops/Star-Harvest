// Star Harvest — the eight worlds worth reaching. Every planet is a distinct
// harvest: a resource, cargo mass, credit value, visual identity, and the
// discovery line written to the log when the ship first arrives.
export const HOME = { name: 'Hearth Station', x: 92, y: 408 };

export const PLANETS = [
  {
    id: 'kepler7', name: 'Kepler-7', resource: 'Crystal Caves', kind: 'crystal',
    x: 286, y: 184, radius: 36, points: 40, cargo: 12, icon: '◆',
    color: '#7fe7ff', light: '#e8fbff', dark: '#155e86', accent: '#b8f4ff',
    glow: 'rgba(127,231,255,0.42)', trait: 'Singing crystal vaults',
    log: 'Crystal Caves on Kepler-7 — light that sings when you touch it.',
  },
  {
    id: 'ember3', name: 'Ember-3', resource: 'Fuel Reserves', kind: 'fuel',
    x: 512, y: 126, radius: 31, points: 25, cargo: 8, icon: '⛽', refuel: 45,
    color: '#ff9a3d', light: '#fff0c2', dark: '#7a2d12', accent: '#ffe066',
    glow: 'rgba(255,154,61,0.45)', trait: 'Orbital fuel depot',
    log: 'Fuel Reserves on Ember-3 — tanks topped up, +45 fuel.',
  },
  {
    id: 'tidepool', name: 'Tidepool', resource: 'Water Ice', kind: 'ice',
    x: 742, y: 178, radius: 38, points: 35, cargo: 18, icon: '❄',
    color: '#5aa8ff', light: '#eaf7ff', dark: '#173f7a', accent: '#aee6ff',
    glow: 'rgba(90,168,255,0.42)', trait: 'Frozen ocean world',
    log: 'Water Ice on Tidepool — enough drinking water for a decade.',
  },
  {
    id: 'verdania', name: 'Verdania', resource: 'Alien Flora', kind: 'flora',
    x: 902, y: 392, radius: 40, points: 35, cargo: 10, icon: '✿',
    color: '#65e58a', light: '#eaffdf', dark: '#14532d', accent: '#c6ff7a',
    glow: 'rgba(101,229,138,0.42)', trait: 'Harmonising jungle canopy',
    log: 'Alien Flora on Verdania — leaves that hum in four-part harmony.',
  },
  {
    id: 'rustfall', name: 'Rustfall', resource: 'Iron Ore', kind: 'ore',
    x: 1152, y: 522, radius: 34, points: 30, cargo: 24, icon: '⬢',
    color: '#ff7a5c', light: '#ffe2c7', dark: '#64251d', accent: '#ffb199',
    glow: 'rgba(255,122,92,0.42)', trait: 'Red cliffs, rich seams',
    log: 'Iron Ore on Rustfall — red cliffs, rich seams, easy digging.',
  },
  {
    id: 'pyre2', name: 'Pyre-2', resource: 'Fuel Reserves', kind: 'fuel',
    x: 982, y: 654, radius: 31, points: 25, cargo: 8, icon: '⛽', refuel: 45,
    color: '#ffb347', light: '#fff3c4', dark: '#7c3410', accent: '#ffdf6b',
    glow: 'rgba(255,179,71,0.45)', trait: 'Southern refinery moon',
    log: 'Fuel Reserves on Pyre-2 — tanks topped up, +45 fuel.',
  },
  {
    id: 'nocturne', name: 'Nocturne', resource: 'Dark Matter Shards', kind: 'dark',
    x: 692, y: 656, radius: 38, points: 50, cargo: 6, icon: '✦',
    color: '#c77dff', light: '#f4e4ff', dark: '#2b1055', accent: '#e0aaff',
    glow: 'rgba(199,125,255,0.5)', trait: 'The far, valuable prize',
    log: 'Dark Matter Shards on Nocturne — the far prize, worth the long burn.',
  },
  {
    id: 'auroria', name: 'Auroria', resource: 'Sky Plankton', kind: 'plankton',
    x: 430, y: 610, radius: 36, points: 45, cargo: 9, icon: '✺',
    color: '#ffd93d', light: '#fff8cf', dark: '#7a5510', accent: '#7dffcb',
    glow: 'rgba(255,217,61,0.45)', trait: 'Glowing atmospheric drifters',
    log: 'Sky Plankton on Auroria — clouds of glowing drifters, gently caught.',
  },
];

export function planetById(id) {
  return PLANETS.find((p) => p.id === id) ?? null;
}

// Consecutive harvests since the last refuel build a chain. The first pays
// face value; every extra link adds half again, capped at triple value.
export function chainMultiplier(chain) {
  if (chain <= 1) return 1;
  return 1 + Math.min(chain - 1, 4) * 0.5;
}

export function harvestValue(planet, chain) {
  return Math.round(planet.points * chainMultiplier(chain));
}
