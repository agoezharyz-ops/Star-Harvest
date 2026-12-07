// Star Harvest — screenshot staging for the maker's own screenshots. Reading
// ?shot=start (or howto), ?shot=play or ?shot=end puts the real game into a
// fixed, representative state: briefing, a chained mid-flight harvest with a
// plotted route, or the completed expedition report. The scene is frozen so
// the screenshot does not drift; launching or replaying unfreezes it. Main
// sets window.__shotReady after the first staged frame is painted.
import { PLANETS, planetById } from './planets.js';

export function applyShot(game, helpers) {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  window.__shotReady = false;

  if (shot === 'start' || shot === 'howto') {
    game.phase = 'howto';
    game.shotFrozen = true;
    game.ship.x = 92;
    game.ship.y = 408;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = -0.35;
    game.ship.moving = false;
    helpers.selectPlanet(planetById('kepler7'), true);
    document.getElementById('howto').classList.remove('hidden');
    document.getElementById('end').classList.add('hidden');
    document.getElementById('banner').classList.add('hidden');
    document.getElementById('scan-line').textContent =
      '⌖ Kepler-7 plotted — Crystal Caves, 40cr. Launch when ready, Captain.';
    helpers.updateHud();
    return;
  }

  if (shot === 'play') {
    helpers.reset();
    // Four chained harvests, no refuel: the multiplier is the story.
    for (const id of ['kepler7', 'tidepool', 'auroria', 'verdania']) {
      helpers.harvest(planetById(id));
    }
    const verdania = planetById('verdania');
    const rustfall = planetById('rustfall');
    game.scanned.add(rustfall.id);
    game.score += 5; // first-scan bonus for the plotted target
    helpers.selectPlanet(rustfall, true);

    game.ship.x = 786;
    game.ship.y = 326;
    game.ship.vx = 210;
    game.ship.vy = 112;
    game.ship.angle = Math.atan2(rustfall.y - game.ship.y, rustfall.x - game.ship.x);
    game.ship.moving = true;
    game.fuel.amount = 58;
    game.hull = 88;
    game.time = 96;
    game.invulnerable = 0;

    // Keep the nearest asteroid readable rather than on top of the ship.
    game.asteroids[2].x = 664;
    game.asteroids[2].y = 258;
    game.asteroids[1].x = 586;
    game.asteroids[1].y = 492;

    helpers.setBeam(verdania, 1.45);
    helpers.burstAt(verdania.x, verdania.y, verdania.color, 58);
    helpers.burstAt(game.ship.x - 34, game.ship.y - 18, '#ffb347', 24);
    helpers.pulseAt(verdania.x, verdania.y, verdania.color, 145);
    helpers.pulseAt(rustfall.x, rustfall.y, '#7dffcb', 130);
    game.floaters = [];
    helpers.addFloater(verdania.x, verdania.y - 82, '+105cr ×2.5', '#ffe66d', 23);
    helpers.addFloater(verdania.x, verdania.y - 108, '+10t Alien Flora', '#c6ff7a', 15);
    helpers.addFloater(rustfall.x, rustfall.y - 72, 'NEXT: 90cr ×3.0', '#7dffcb', 16);
    helpers.showBanner('🔥 CHAIN ×2.5 — Rustfall will pay 90cr if you skip refuelling', 60000);
    document.getElementById('scan-line').textContent =
      '⌖ SCAN: Rustfall — Iron Ore, 24t, pays 90cr ×3.0. 414px · ⛽ 17 · ETA 2s.';
    game.shotFrozen = true;
    helpers.renderLog();
    helpers.updateHud();
    return;
  }

  if (shot === 'end') {
    helpers.reset();
    // A plausible rich route: two refinery stops, a five-link chain, and the
    // dark-matter prize last. The final harvest triggers the real end screen,
    // including the route bonus for fuel, hull and best chain.
    for (const id of ['kepler7', 'ember3', 'tidepool', 'verdania', 'rustfall', 'auroria', 'pyre2']) {
      helpers.harvest(planetById(id));
    }
    game.score += 25; // five first-scan bonuses along the route
    game.time = 214;
    game.fuel.amount = 28;
    game.hull = 88;
    const nocturne = planetById('nocturne');
    game.ship.x = 606;
    game.ship.y = 596;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = Math.atan2(nocturne.y - game.ship.y, nocturne.x - game.ship.x);
    game.ship.moving = false;
    helpers.harvest(nocturne);
    helpers.setBeam(nocturne, 1.45);
    helpers.burstAt(nocturne.x, nocturne.y, nocturne.color, 72);
    helpers.burstAt(game.ship.x, game.ship.y, '#ffe66d', 44);
    helpers.pulseAt(nocturne.x, nocturne.y, nocturne.color, 175);
    game.floaters = [];
    document.getElementById('banner').classList.add('hidden');
    document.getElementById('scan-line').textContent =
      '✦ Nocturne secured — Dark Matter Shards complete the manifest.';
    game.shotFrozen = true;
    helpers.renderLog();
    helpers.updateHud();
    return;
  }

  // Unknown preset: leave the normal title screen alone.
  window.__shotReady = false;
}

export { PLANETS };
