// Star Harvest — the game itself: flight, route plotting, scanning, chained
// harvests, hazards, fuel canisters, the discovery log and the expedition HUD.
import { HOME, PLANETS, chainMultiplier, harvestValue, planetById } from './planets.js';
import {
  ASTEROID_FUEL_LOSS, ASTEROID_HULL_LOSS, CANISTER_FUEL, FUEL_PER_PX,
  burnFuel, createFuel, fuelOut, isLow, loseFuel, refuel, routeBonus,
} from './fuel.js';
import {
  MAP_H, MAP_W, buildStarfield, createAsteroids, createCanisters, distance,
  legFuelCost, routeEta, updateAsteroids, updateCanisters,
} from './map.js';
import { createLog, logEntry } from './log.js';
import { createInput, steerVector } from './input.js';
import {
  createParticles, render, spawnBeamMotes, spawnBurst, spawnTrail, updateParticles,
} from './render.js';
import { applyShot } from './shots.js';

const SHIP_SPEED = 268;
const ARRIVE_AT = 10;
const SCAN_RANGE = 430;
const SCAN_BONUS = 5;
const CANISTER_BONUS = 10;

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const shotMode = new URLSearchParams(window.location.search).has('shot');

const game = {
  phase: 'howto', // howto | playing | won | lost
  paused: false,
  shotFrozen: false,
  ship: { x: HOME.x, y: HOME.y, vx: 0, vy: 0, angle: -0.35, moving: false },
  target: { x: PLANETS[0].x, y: PLANETS[0].y, planetId: PLANETS[0].id },
  selectedId: PLANETS[0].id,
  scanned: new Set(),
  harvested: new Set(),
  fuel: createFuel(),
  hull: 100,
  score: 0,
  cargo: 0,
  chain: 0,
  bestChain: 0,
  routeBonus: 0,
  bonusApplied: false,
  time: 0,
  log: createLog(),
  stars: buildStarfield(),
  asteroids: createAsteroids(),
  canisters: createCanisters(),
  particles: createParticles(),
  floaters: [],
  pulses: [],
  beam: null,
  bannerTimer: 0,
  invulnerable: 0,
  lowFuelWarned: false,
  trailTimer: 0,
  endReason: null,
};

const input = createInput(canvas);
input.onClick = (x, y) => {
  if (game.phase !== 'playing' || game.paused || !$('howto').classList.contains('hidden')) return;
  const planet = nearestPlanet(x, y, 76);
  if (planet) {
    selectPlanet(planet, true);
    announce(`Course plotted to ${planet.name}.`);
  } else {
    game.selectedId = null;
    game.target = { x, y, planetId: null };
    announce('Waypoint plotted.');
  }
  updateHud();
};

function nearestPlanet(x, y, maxDist, unharvestedOnly = false) {
  let best = null;
  let bestDist = maxDist;
  for (const planet of PLANETS) {
    if (unharvestedOnly && game.harvested.has(planet.id)) continue;
    const d = distance(x, y, planet.x, planet.y);
    if (d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  return best;
}

function selectPlanet(planet, plotCourse = false) {
  game.selectedId = planet.id;
  if (plotCourse) game.target = { x: planet.x, y: planet.y, planetId: planet.id };
}

function showBanner(text, ms = 2800) {
  const el = $('banner');
  el.textContent = text;
  el.classList.remove('hidden');
  game.bannerTimer = ms / 1000;
}

function addFloater(x, y, text, color = '#ffe66d', size = 19) {
  game.floaters.push({ x, y: Math.max(86, y), text, color, size, life: 1.55 });
}

function pulseAt(x, y, color, radius = 125) {
  game.pulses.push({ x, y, color, radius, life: 0.85, maxLife: 0.85 });
}

function burstAt(x, y, color, count = 42) {
  spawnBurst(game.particles, x, y, color, count);
}

function setBeam(planet, seconds = 1.45) {
  game.beam = { planetId: planet.id, color: planet.color, life: seconds, maxLife: seconds };
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function fmtMultiplier(chain) {
  return `×${chainMultiplier(chain).toFixed(1)}`;
}

function announce(text) {
  $('status').textContent = text;
}

function buildPips() {
  const wrap = $('mission-pips');
  wrap.innerHTML = '';
  for (const planet of PLANETS) {
    const pip = document.createElement('span');
    pip.style.setProperty('--c', planet.color);
    pip.title = planet.name;
    wrap.appendChild(pip);
  }
}

function updatePips() {
  [...$('mission-pips').children].forEach((pip, i) => {
    pip.classList.toggle('done', game.harvested.has(PLANETS[i].id));
  });
}

function logItem(entry) {
  const li = document.createElement('li');
  const icon = document.createElement('span');
  icon.className = 'log-icon';
  icon.style.setProperty('--c', entry.color);
  icon.textContent = entry.icon;
  const body = document.createElement('span');
  const title = document.createElement('b');
  title.textContent = entry.title;
  body.appendChild(title);
  if (entry.detail) {
    const detail = document.createElement('small');
    detail.textContent = entry.detail;
    body.appendChild(detail);
  }
  li.append(icon, body);
  return li;
}

function renderLog() {
  const list = $('log-list');
  list.innerHTML = '';
  $('log-count').textContent = `${game.harvested.size} / ${PLANETS.length} finds`;
  if (game.log.entries.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No discoveries yet — plot a course and harvest a world.';
    list.appendChild(li);
    return;
  }
  for (const entry of game.log.entries.slice(-4)) list.appendChild(logItem(entry));
}

function routeInfoFor(target = game.target) {
  if (!target) return null;
  const px = distance(game.ship.x, game.ship.y, target.x, target.y);
  return {
    distance: px,
    fuel: legFuelCost(px, FUEL_PER_PX),
    eta: routeEta(px, SHIP_SPEED),
  };
}

function updateTargetCard() {
  const name = $('target-name');
  const meta = $('target-meta');
  const route = $('target-route');
  const planet = game.selectedId ? planetById(game.selectedId) : null;
  const info = routeInfoFor();

  if (planet) {
    const harvested = game.harvested.has(planet.id);
    const scanned = game.scanned.has(planet.id);
    const nextChain = game.chain + 1;
    name.textContent = `${planet.icon} ${planet.name}`;
    meta.textContent = harvested
      ? `${planet.resource} secured · ${planet.cargo}t in the hold`
      : `${planet.resource} · ${planet.trait} · ${planet.cargo}t cargo`;
    if (harvested) {
      route.textContent = info ? `Orbit plotted · ${Math.round(info.distance)}px · ⛽ ${info.fuel}` : 'World harvested — choose the next prize.';
    } else if (info && game.target?.planetId === planet.id) {
      route.textContent = `${scanned ? '⌖ Scanned' : 'Unscanned'} · ${Math.round(info.distance)}px · ⛽ ${info.fuel} · ETA ${info.eta}s · pays ${harvestValue(planet, nextChain)}cr ${fmtMultiplier(nextChain)}`;
    } else {
      route.textContent = `Click ${planet.name} to plot a course · pays ${harvestValue(planet, nextChain)}cr at ${fmtMultiplier(nextChain)}`;
    }
    return;
  }

  if (game.target && info) {
    name.textContent = '⌖ Open-space waypoint';
    meta.textContent = `Sector ${Math.round(game.target.x)}, ${Math.round(game.target.y)}`;
    route.textContent = `${Math.round(info.distance)}px · ⛽ ${info.fuel} fuel · ETA ${info.eta}s`;
    return;
  }

  const suggested = nearestPlanet(game.ship.x, game.ship.y, Infinity, true);
  if (suggested) {
    const px = distance(game.ship.x, game.ship.y, suggested.x, suggested.y);
    name.textContent = `Suggested: ${suggested.icon} ${suggested.name}`;
    meta.textContent = `${suggested.resource} · ${suggested.points}cr · ${suggested.cargo}t`;
    route.textContent = `${Math.round(px)}px away · ⛽ ${legFuelCost(px, FUEL_PER_PX)} fuel · click to plot`;
  } else {
    name.textContent = 'Manifest complete';
    meta.textContent = 'Every world has been harvested.';
    route.textContent = 'The hold is full. Beautiful flying, Captain.';
  }
}

function updateHud() {
  $('fuel-num').textContent = String(Math.ceil(game.fuel.amount));
  const fill = $('fuel-fill');
  fill.style.width = `${Math.max(0, Math.min(100, game.fuel.amount))}%`;
  fill.classList.toggle('low', isLow(game.fuel));
  $('harvest-num').textContent = `${game.harvested.size} / ${PLANETS.length}`;
  $('score-num').textContent = String(game.score);
  $('cargo-num').textContent = `${game.cargo}t cargo`;
  $('chain-num').textContent = fmtMultiplier(Math.max(1, game.chain));
  $('chain-sub').textContent = game.chain === 0
    ? 'next harvest pays ×1.0'
    : `${game.chain} in a row · next ${fmtMultiplier(game.chain + 1)}`;
  $('chain-card').classList.toggle('hot', game.chain >= 2);
  $('hull-num').textContent = `${Math.ceil(game.hull)}%`;
  const hullFill = $('hull-fill');
  hullFill.style.width = `${Math.max(0, Math.min(100, game.hull))}%`;
  hullFill.classList.toggle('low', game.hull <= 35);
  $('time-num').textContent = fmtTime(game.time);
  updateTargetCard();
}

function harvest(planet) {
  if (!planet || game.harvested.has(planet.id)) return false;
  game.harvested.add(planet.id);
  game.scanned.add(planet.id);
  game.selectedId = planet.id;
  game.chain += 1;
  game.bestChain = Math.max(game.bestChain, game.chain);
  const multiplier = chainMultiplier(game.chain);
  const awarded = harvestValue(planet, game.chain);
  game.score += awarded;
  game.cargo += planet.cargo;
  if (game.target?.planetId === planet.id) game.target = null;

  setBeam(planet);
  burstAt(planet.x, planet.y, planet.color, 54);
  pulseAt(planet.x, planet.y, planet.color, 135);
  addFloater(planet.x, planet.y - planet.radius - 34, `+${awarded}cr ${multiplier > 1 ? `×${multiplier.toFixed(1)}` : ''}`, '#ffe66d', 22);
  addFloater(planet.x, planet.y - planet.radius - 58, `+${planet.cargo}t ${planet.resource}`, planet.accent, 15);

  let refuelNote = '';
  if (planet.refuel) {
    const gained = refuel(game.fuel, planet.refuel);
    if (gained > 0) {
      addFloater(planet.x, planet.y - planet.radius - 82, `+${Math.round(gained)} FUEL`, '#7dffcb', 18);
      refuelNote = ` · +${Math.round(gained)} fuel, chain reset`;
    } else {
      refuelNote = ' · tank already full, chain reset';
    }
  }

  showBanner(`${planet.icon} ${planet.name} harvested! +${awarded}cr${multiplier > 1 ? ` · CHAIN ×${multiplier.toFixed(1)}` : ''}${refuelNote}`);
  logEntry(game.log, {
    kind: 'harvest',
    icon: planet.icon,
    color: planet.color,
    title: `${planet.name} — ${planet.resource}`,
    detail: `+${awarded}cr · +${planet.cargo}t cargo${multiplier > 1 ? ` · chain ×${multiplier.toFixed(1)}` : ''}${planet.refuel ? ' · refuelled +45' : ''}`,
  });
  $('scan-line').textContent = planet.log;
  if (planet.refuel) game.chain = 0;
  updatePips();
  renderLog();
  updateHud();
  announce(`${planet.resource} harvested on ${planet.name}. ${game.harvested.size} of ${PLANETS.length}. Score ${game.score}.`);

  if (game.harvested.size === PLANETS.length) {
    endGame(true);
  } else if (fuelOut(game.fuel)) {
    endGame(false, 'fuel');
  }
  return true;
}

function scan() {
  const planet = nearestPlanet(game.ship.x, game.ship.y, SCAN_RANGE, true)
    ?? nearestPlanet(game.ship.x, game.ship.y, SCAN_RANGE, false);
  const line = $('scan-line');
  if (!planet) {
    line.textContent = '⌖ Scan: nothing in range. Fly closer to a glowing world.';
    pulseAt(game.ship.x, game.ship.y, '#7dffcb', 150);
    announce('Scan found nothing in range.');
    return;
  }

  const firstScan = !game.scanned.has(planet.id);
  game.scanned.add(planet.id);
  selectPlanet(planet, true);
  pulseAt(planet.x, planet.y, '#7dffcb', 150);
  burstAt(planet.x, planet.y, '#7dffcb', 18);
  const px = distance(game.ship.x, game.ship.y, planet.x, planet.y);
  const fuel = legFuelCost(px, FUEL_PER_PX);
  const eta = routeEta(px, SHIP_SPEED);
  const nextChain = game.chain + 1;
  const value = harvestValue(planet, nextChain);
  const harvested = game.harvested.has(planet.id);

  if (firstScan && !harvested) {
    game.score += SCAN_BONUS;
    addFloater(planet.x, planet.y - planet.radius - 34, `SCAN +${SCAN_BONUS}cr`, '#7dffcb', 16);
    logEntry(game.log, {
      kind: 'scan',
      icon: '⌖',
      color: '#7dffcb',
      title: `Scanned ${planet.name}`,
      detail: `${planet.resource} · ${value}cr at ${fmtMultiplier(nextChain)} · ${Math.round(px)}px · ⛽ ${fuel}`,
    });
    renderLog();
  }
  line.textContent = harvested
    ? `⌖ SCAN: ${planet.name} already harvested. ${Math.round(px)}px away, ~${fuel} fuel.`
    : `⌖ SCAN: ${planet.name} — ${planet.resource}, ${planet.cargo}t, pays ${value}cr ${fmtMultiplier(nextChain)}. ${Math.round(px)}px · ⛽ ${fuel} · ETA ${eta}s.`;
  updateHud();
  announce(line.textContent);
}

function collectCanister(canister) {
  canister.active = false;
  canister.timer = 14;
  const gained = refuel(game.fuel, CANISTER_FUEL);
  game.score += CANISTER_BONUS;
  burstAt(canister.x, canister.y, '#18d99a', 34);
  pulseAt(canister.x, canister.y, '#18d99a', 95);
  addFloater(canister.x, canister.y - 38, `+${Math.round(gained)} FUEL`, '#7dffcb', 19);
  addFloater(canister.x, canister.y - 62, `+${CANISTER_BONUS}cr`, '#ffe66d', 15);
  showBanner(`⛽ Emergency canister recovered! +${Math.round(gained)} fuel · chain kept`, 2200);
  logEntry(game.log, {
    kind: 'pickup',
    icon: '⛽',
    color: '#18d99a',
    title: 'Fuel canister recovered',
    detail: `+${Math.round(gained)} fuel · +${CANISTER_BONUS}cr · chain preserved`,
  });
  renderLog();
  updateHud();
  announce(`Fuel canister recovered. Fuel ${Math.ceil(game.fuel.amount)}.`);
}

function hitAsteroid(asteroid) {
  const dx = game.ship.x - asteroid.x;
  const dy = game.ship.y - asteroid.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / d;
  const uy = dy / d;
  game.ship.x += ux * 44;
  game.ship.y += uy * 44;
  game.ship.vx = ux * 150;
  game.ship.vy = uy * 150;
  game.hull = Math.max(0, game.hull - ASTEROID_HULL_LOSS);
  loseFuel(game.fuel, ASTEROID_FUEL_LOSS);
  const brokenChain = game.chain;
  game.chain = 0;
  game.invulnerable = 1.7;
  burstAt(game.ship.x, game.ship.y, '#ff8a3d', 46);
  pulseAt(game.ship.x, game.ship.y, '#ff5c5c', 105);
  addFloater(game.ship.x, game.ship.y - 46, `-${ASTEROID_HULL_LOSS} HULL · -${ASTEROID_FUEL_LOSS} FUEL`, '#ff9a9a', 17);
  showBanner(`☄ Asteroid impact! Hull ${Math.ceil(game.hull)}%${brokenChain > 1 ? ' · chain broken' : ''}`, 2600);
  $('scan-line').textContent = '⚠ Hull breach sealed. Asteroids break your chain — give the red rings room.';
  logEntry(game.log, {
    kind: 'hazard',
    icon: '☄',
    color: '#ff8a3d',
    title: 'Asteroid impact',
    detail: `-${ASTEROID_HULL_LOSS} hull · -${ASTEROID_FUEL_LOSS} fuel${brokenChain > 1 ? ` · chain of ${brokenChain} broken` : ''}`,
  });
  renderLog();
  updateHud();
  announce(`Asteroid impact. Hull ${Math.ceil(game.hull)} percent.`);
  if (game.hull <= 0) endGame(false, 'hull');
  else if (fuelOut(game.fuel)) endGame(false, 'fuel');
}

function rankFor(won) {
  if (won && game.score >= 680) return '★★★ LEGENDARY HARVESTER';
  if (won && game.score >= 540) return '★★ MASTER OF THE BELT';
  if (won && game.score >= 420) return '★ ACE HARVESTER';
  if (won) return '★ SECTOR HARVESTER';
  if (game.harvested.size >= 6) return '☆ SO CLOSE, CAPTAIN';
  if (game.harvested.size >= 3) return '☆ PROMISING EXPLORER';
  return '☆ ROOKIE HARVESTER';
}

function endGame(won, reason = null) {
  if (game.phase === 'won' || game.phase === 'lost') return;
  game.phase = won ? 'won' : 'lost';
  game.endReason = won ? 'complete' : reason;
  game.paused = false;
  game.target = null;
  game.ship.moving = false;
  $('paused').classList.add('hidden');

  if (won && !game.bonusApplied) {
    game.routeBonus = routeBonus(game.fuel.amount, game.hull, game.bestChain);
    game.score += game.routeBonus;
    game.bonusApplied = true;
    burstAt(game.ship.x, game.ship.y, '#ffe66d', 90);
    pulseAt(game.ship.x, game.ship.y, '#ffe66d', 190);
  }

  $('end-eyebrow').textContent = won ? 'EXPEDITION REPORT · MANIFEST COMPLETE' : 'EXPEDITION REPORT · SIGNAL LOST';
  $('end-title').innerHTML = won ? 'MISSION <span>COMPLETE</span>' : (reason === 'hull' ? 'SHIP <span>DISABLED</span>' : 'OUT OF <span>FUEL</span>');
  $('end-sub').textContent = won
    ? 'All eight worlds harvested. The crew sings your name across the belt.'
    : reason === 'hull'
      ? 'The Combine drifts, scarred but silent. Dodge the red rings next run.'
      : 'Your ship drifts silent among the stars. Plan a braver, tighter route.';
  $('end-rank').textContent = rankFor(won);
  $('end-score').textContent = String(game.score);
  $('end-harvest').textContent = `${game.harvested.size} / ${PLANETS.length}`;
  $('end-cargo').textContent = `${game.cargo}t`;
  $('end-chain').textContent = fmtMultiplier(Math.max(1, game.bestChain));
  $('end-bonus').textContent = `+${game.routeBonus}`;
  $('end-fuel').textContent = String(Math.ceil(game.fuel.amount));
  $('end-hull').textContent = `${Math.ceil(game.hull)}%`;
  $('end-time').textContent = fmtTime(game.time);

  const list = $('end-log');
  list.innerHTML = '';
  const harvestEntries = game.log.entries.filter((entry) => entry.kind === 'harvest');
  if (harvestEntries.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No worlds harvested — the belt keeps its secrets.';
    list.appendChild(li);
  } else {
    for (const entry of harvestEntries) list.appendChild(logItem(entry));
  }
  $('end').classList.remove('hidden');
  updateHud();
  announce(won ? `Mission complete. Score ${game.score}.` : `Mission failed. Score ${game.score}.`);
}

function reset() {
  game.phase = 'playing';
  game.paused = false;
  game.shotFrozen = false;
  game.ship = { x: HOME.x, y: HOME.y, vx: 0, vy: 0, angle: -0.35, moving: false };
  game.target = null;
  game.selectedId = null;
  game.scanned = new Set();
  game.harvested = new Set();
  game.fuel = createFuel();
  game.hull = 100;
  game.score = 0;
  game.cargo = 0;
  game.chain = 0;
  game.bestChain = 0;
  game.routeBonus = 0;
  game.bonusApplied = false;
  game.time = 0;
  game.log = createLog();
  game.asteroids = createAsteroids();
  game.canisters = createCanisters();
  game.particles = createParticles();
  game.floaters = [];
  game.pulses = [];
  game.beam = null;
  game.bannerTimer = 0;
  game.invulnerable = 0;
  game.lowFuelWarned = false;
  game.trailTimer = 0;
  game.endReason = null;
  $('end').classList.add('hidden');
  $('howto').classList.add('hidden');
  $('banner').classList.add('hidden');
  $('paused').classList.add('hidden');
  $('launch-btn').textContent = '🚀 LAUNCH MISSION';
  $('scan-line').textContent = 'Press SPACE near a planet to scan its value, distance and fuel cost.';
  updatePips();
  renderLog();
  updateHud();
}

function openHelp() {
  if (game.phase !== 'playing') return;
  game.paused = true;
  $('paused').classList.add('hidden');
  $('launch-btn').textContent = '▶ RESUME MISSION';
  $('howto').classList.remove('hidden');
}

function closeHelp() {
  $('howto').classList.add('hidden');
  if (game.phase === 'playing') game.paused = false;
}

function handleUiInput() {
  if (input.helpPressed) {
    input.helpPressed = false;
    if (game.phase === 'playing') {
      if ($('howto').classList.contains('hidden')) openHelp();
      else closeHelp();
    }
  }
  if (input.pausePressed) {
    input.pausePressed = false;
    if (game.phase === 'playing' && $('howto').classList.contains('hidden')) {
      game.paused = !game.paused;
      $('paused').classList.toggle('hidden', !game.paused);
      announce(game.paused ? 'Paused.' : 'Resumed.');
    }
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (game.phase === 'won' || game.phase === 'lost') reset();
  }
  if (input.confirmPressed) {
    input.confirmPressed = false;
    if (game.phase === 'howto') {
      reset();
      announce('Mission launched. Fly to a planet to harvest it.');
    } else if (game.phase === 'won' || game.phase === 'lost') {
      reset();
    } else if (game.phase === 'playing' && !$('howto').classList.contains('hidden')) {
      closeHelp();
    }
  }
}

function turnToward(current, desired, dt) {
  let diff = desired - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const maxTurn = 7.5 * dt;
  return current + Math.max(-maxTurn, Math.min(maxTurn, diff));
}

function step(dt) {
  handleUiInput();
  if (game.shotFrozen) return;

  // Ambient feedback keeps moving on the title and end screens.
  updateParticles(game.particles, dt);
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    const f = game.floaters[i];
    f.y -= 24 * dt;
    f.life -= dt;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
  for (let i = game.pulses.length - 1; i >= 0; i--) {
    game.pulses[i].life -= dt;
    if (game.pulses[i].life <= 0) game.pulses.splice(i, 1);
  }
  if (game.beam) {
    game.beam.life -= dt;
    const planet = planetById(game.beam.planetId);
    if (planet && Math.random() > 0.35) spawnBeamMotes(game.particles, planet.x, planet.y, planet.color);
    if (game.beam.life <= 0) game.beam = null;
  }
  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) $('banner').classList.add('hidden');
  }

  if (game.phase !== 'playing' || game.paused) {
    input.scanPressed = false;
    return;
  }
  game.time += dt;
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  updateAsteroids(game.asteroids, dt);
  updateCanisters(game.canisters, dt);

  const steer = steerVector(input);
  let desiredVx = 0;
  let desiredVy = 0;
  if (steer) {
    desiredVx = steer.x * SHIP_SPEED;
    desiredVy = steer.y * SHIP_SPEED;
  } else if (game.target) {
    const d = distance(game.ship.x, game.ship.y, game.target.x, game.target.y);
    if (d <= ARRIVE_AT) {
      game.target = null;
    } else {
      const speed = Math.min(SHIP_SPEED, Math.max(92, d * 1.55));
      desiredVx = ((game.target.x - game.ship.x) / d) * speed;
      desiredVy = ((game.target.y - game.ship.y) / d) * speed;
    }
  }

  const blend = 1 - Math.pow(0.0015, dt);
  game.ship.vx += (desiredVx - game.ship.vx) * blend;
  game.ship.vy += (desiredVy - game.ship.vy) * blend;
  if (!steer && !game.target && Math.hypot(game.ship.vx, game.ship.vy) < 7) {
    game.ship.vx = 0;
    game.ship.vy = 0;
  }
  const oldX = game.ship.x;
  const oldY = game.ship.y;
  game.ship.x = Math.max(22, Math.min(MAP_W - 22, game.ship.x + game.ship.vx * dt));
  game.ship.y = Math.max(92, Math.min(MAP_H - 22, game.ship.y + game.ship.vy * dt));
  if (game.ship.x === 22 || game.ship.x === MAP_W - 22) game.ship.vx = 0;
  if (game.ship.y === 92 || game.ship.y === MAP_H - 22) game.ship.vy = 0;
  const moved = distance(oldX, oldY, game.ship.x, game.ship.y);
  const speed = Math.hypot(game.ship.vx, game.ship.vy);
  game.ship.moving = speed > 20;
  if (speed > 8) game.ship.angle = turnToward(game.ship.angle, Math.atan2(game.ship.vy, game.ship.vx), dt);
  if (moved > 0) {
    burnFuel(game.fuel, moved);
    game.trailTimer -= dt;
    if (game.ship.moving && game.trailTimer <= 0) {
      spawnTrail(
        game.particles,
        game.ship.x - Math.cos(game.ship.angle) * 17,
        game.ship.y - Math.sin(game.ship.angle) * 17,
        game.ship.angle,
      );
      game.trailTimer = 0.028;
    }
  }

  if (!game.lowFuelWarned && isLow(game.fuel) && game.harvested.size < PLANETS.length) {
    game.lowFuelWarned = true;
    showBanner('⚠ LOW FUEL — Ember-3, Pyre-2 or a green canister can save the run', 3400);
    $('scan-line').textContent = '⚠ Low fuel. Refuelling breaks the chain, but drifting forever breaks the mission.';
    announce('Low fuel warning.');
  }

  // Arrival harvests before the empty-tank check, so reaching a refinery
  // world on fumes is a rescue rather than a technicality.
  for (const planet of PLANETS) {
    if (game.harvested.has(planet.id)) continue;
    if (distance(game.ship.x, game.ship.y, planet.x, planet.y) <= planet.radius + 30) {
      harvest(planet);
      break;
    }
  }
  if (game.phase !== 'playing') return;

  for (const canister of game.canisters) {
    if (canister.active && distance(game.ship.x, game.ship.y, canister.x, canister.y) <= 36) {
      collectCanister(canister);
      break;
    }
  }

  if (game.invulnerable <= 0) {
    for (const asteroid of game.asteroids) {
      if (distance(game.ship.x, game.ship.y, asteroid.x, asteroid.y) <= asteroid.r + 20) {
        hitAsteroid(asteroid);
        break;
      }
    }
  }
  if (game.phase !== 'playing') return;

  if (input.scanPressed) {
    input.scanPressed = false;
    scan();
  }
  if (fuelOut(game.fuel)) endGame(false, 'fuel');
}

let last = performance.now();
let shotReadySent = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render(ctx, {
    stars: game.stars,
    planets: PLANETS,
    harvested: game.harvested,
    scanned: game.scanned,
    selectedId: game.selectedId,
    ship: game.ship,
    target: game.target,
    routeInfo: routeInfoFor(),
    asteroids: game.asteroids,
    canisters: game.canisters,
    beam: game.beam,
    pulses: game.pulses,
    particles: game.particles,
    floaters: game.floaters,
    invulnerable: game.invulnerable,
    fuelLow: isLow(game.fuel),
    phase: game.phase,
    time: now / 1000,
  });
  updateHud();
  if (shotMode && !shotReadySent) {
    shotReadySent = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

$('launch-btn').addEventListener('click', () => {
  if (game.phase === 'playing') {
    closeHelp();
    return;
  }
  reset();
  announce('Mission launched. Fly to a planet to harvest it.');
});
$('again-btn').addEventListener('click', reset);
$('help-btn').addEventListener('click', () => {
  if (game.phase === 'playing') openHelp();
});

buildPips();
updatePips();
renderLog();
updateHud();
applyShot(game, {
  reset,
  harvest,
  showBanner,
  renderLog,
  updateHud,
  updatePips,
  selectPlanet,
  addFloater,
  burstAt,
  pulseAt,
  setBeam,
});
requestAnimationFrame(frame);
