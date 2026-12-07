// Star Harvest — everything drawn on the canvas: layered nebula and parallax
// starfield, eight visually distinct worlds, a detailed harvest ship with an
// engine trail and tractor beam, asteroids, fuel canisters and route chart.
import { MAP_W, MAP_H, mulberry32 } from './map.js';
import { HOME } from './planets.js';

export function createParticles() {
  return [];
}

export function spawnTrail(particles, x, y, angle) {
  if (particles.length > 260) particles.splice(0, particles.length - 260);
  for (let i = 0; i < 2; i++) {
    particles.push({
      kind: 'trail',
      x: x + (Math.random() - 0.5) * 5,
      y: y + (Math.random() - 0.5) * 5,
      vx: -Math.cos(angle) * (55 + Math.random() * 45) + (Math.random() - 0.5) * 26,
      vy: -Math.sin(angle) * (55 + Math.random() * 45) + (Math.random() - 0.5) * 26,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      size: 2 + Math.random() * 3.4,
      color: Math.random() > 0.45 ? '#ffb347' : '#7dffcb',
    });
  }
}

export function spawnBurst(particles, x, y, color, count = 42) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 190;
    particles.push({
      kind: Math.random() > 0.72 ? 'spark' : 'burst',
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      angle: a,
      life: 0.65 + Math.random() * 0.75,
      maxLife: 1.4,
      size: 1.6 + Math.random() * 3.6,
      color: Math.random() > 0.78 ? '#ffffff' : color,
    });
  }
}

export function spawnBeamMotes(particles, x, y, color) {
  particles.push({
    kind: 'mote',
    x: x + (Math.random() - 0.5) * 34,
    y: y + (Math.random() - 0.5) * 34,
    vx: (Math.random() - 0.5) * 22,
    vy: -28 - Math.random() * 36,
    life: 0.55 + Math.random() * 0.4,
    maxLife: 0.95,
    size: 1.5 + Math.random() * 2.6,
    color,
  });
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.42, dt);
    p.vy *= Math.pow(0.42, dt);
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function pill(ctx, x, y, text, fill, stroke, color = '#fff', font = '800 12px "Segoe UI", sans-serif') {
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width + 20;
  roundedRect(ctx, x - w / 2, y - 13, w, 26, 13);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
  return w;
}

function seedFor(text) {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) {
    seed ^= text.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

function drawBackdrop(ctx, view) {
  const bg = ctx.createLinearGradient(0, 0, MAP_W, MAP_H);
  bg.addColorStop(0, '#07122f');
  bg.addColorStop(0.38, '#050a20');
  bg.addColorStop(0.72, '#12082e');
  bg.addColorStop(1, '#02040e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, MAP_W, MAP_H);

  // A diagonal galactic band behind everything.
  ctx.save();
  ctx.translate(MAP_W * 0.52, MAP_H * 0.48);
  ctx.rotate(-0.42);
  const band = ctx.createLinearGradient(0, -190, 0, 190);
  band.addColorStop(0, 'rgba(90,120,255,0)');
  band.addColorStop(0.42, 'rgba(130,160,255,0.075)');
  band.addColorStop(0.52, 'rgba(255,230,190,0.11)');
  band.addColorStop(0.64, 'rgba(190,120,255,0.07)');
  band.addColorStop(1, 'rgba(90,120,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-900, -190, 1800, 380);
  ctx.restore();

  const nebulae = [
    { x: 210, y: 650, rx: 360, ry: 190, a: -0.35, c: 'rgba(84,55,205,0.20)' },
    { x: 1080, y: 170, rx: 390, ry: 210, a: 0.3, c: 'rgba(0,132,190,0.18)' },
    { x: 660, y: 390, rx: 430, ry: 230, a: -0.12, c: 'rgba(190,55,130,0.11)' },
    { x: 930, y: 690, rx: 330, ry: 180, a: 0.22, c: 'rgba(0,190,150,0.10)' },
    { x: 390, y: 105, rx: 300, ry: 150, a: 0.18, c: 'rgba(255,145,60,0.075)' },
  ];
  for (const n of nebulae) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.a);
    ctx.scale(1, n.ry / n.rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, n.rx);
    g.addColorStop(0, n.c);
    g.addColorStop(0.55, n.c.replace(/0\.\d+\)$/, '0.055)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, n.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sector chart grid with coordinates, like a navigator's table.
  ctx.save();
  ctx.strokeStyle = 'rgba(125,165,235,0.075)';
  ctx.lineWidth = 1;
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(150,180,235,0.34)';
  for (let x = 160; x < MAP_W; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 76); ctx.lineTo(x, MAP_H); ctx.stroke();
  }
  for (let y = 160; y < MAP_H; y += 160) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); ctx.stroke();
  }
  const cols = 'ABCDEFGH';
  for (let i = 0; i < 8; i++) ctx.fillText(cols[i], 72 + i * 160, 92);
  for (let i = 0; i < 4; i++) ctx.fillText(String(i + 1), 14, 238 + i * 160);
  ctx.restore();
}

function drawGalaxies(ctx, galaxies, ship) {
  if (!galaxies) return;
  for (const g of galaxies) {
    const x = g.x - (ship.x - MAP_W / 2) * 0.008;
    const y = g.y - (ship.y - MAP_H / 2) * 0.008;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(g.angle);
    ctx.scale(1, 0.34);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, g.r);
    grad.addColorStop(0, `${g.hue}0.34)`);
    grad.addColorStop(0.45, `${g.hue}0.13)`);
    grad.addColorStop(1, `${g.hue}0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawStarfield(ctx, starfield, ship, time) {
  const stars = Array.isArray(starfield) ? starfield : starfield.stars;
  ctx.save();
  for (const s of stars) {
    const depth = s.depth ?? 0.03;
    let x = (s.x - (ship.x - MAP_W / 2) * depth) % MAP_W;
    let y = (s.y - (ship.y - MAP_H / 2) * depth) % MAP_H;
    if (x < 0) x += MAP_W;
    if (y < 0) y += MAP_H;
    const twinkle = 0.58 + 0.42 * Math.sin(time * (s.speed ?? 1) + (s.twinkle ?? 0));
    ctx.globalAlpha = (s.alpha ?? 0.85) * twinkle;
    ctx.fillStyle = s.color ?? '#cfe0ff';
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.cross) {
      ctx.globalAlpha *= 0.55;
      ctx.strokeStyle = s.color ?? '#fff';
      ctx.lineWidth = 1;
      const len = s.r * 5.2;
      ctx.beginPath();
      ctx.moveTo(x - len, y); ctx.lineTo(x + len, y);
      ctx.moveTo(x, y - len); ctx.lineTo(x, y + len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHome(ctx, time) {
  ctx.save();
  ctx.translate(HOME.x, HOME.y);
  const pulse = 1 + 0.045 * Math.sin(time * 2.2);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 72);
  glow.addColorStop(0, 'rgba(255,217,61,0.28)');
  glow.addColorStop(1, 'rgba(255,217,61,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = 'rgba(255,217,61,0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath(); ctx.arc(0, 0, 39 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // Solar wings and a docking ring: a station, not just a marker.
  ctx.fillStyle = '#274b8f';
  ctx.strokeStyle = 'rgba(184,244,255,0.75)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    roundedRect(ctx, side > 0 ? 18 : -48, -11, 30, 22, 4);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(side > 0 ? 18 + i * 7.5 : -48 + i * 7.5, -11);
      ctx.lineTo(side > 0 ? 18 + i * 7.5 : -48 + i * 7.5, 11);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffe66d';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(0, -25, 3.5 + Math.sin(time * 5) * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  pill(ctx, HOME.x, HOME.y + 58, '⌂ HEARTH STATION', 'rgba(42,32,4,0.78)', 'rgba(255,217,61,0.55)', '#ffe66d', '900 11px "Segoe UI", sans-serif');
}

function planetSurface(ctx, planet, rand) {
  const r = planet.radius;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  if (planet.kind === 'crystal') {
    for (let i = 0; i < 15; i++) {
      const x = (rand() - 0.5) * r * 1.7;
      const y = (rand() - 0.5) * r * 1.7;
      const h = 8 + rand() * 20;
      ctx.fillStyle = i % 3 ? 'rgba(232,251,255,0.5)' : 'rgba(45,170,220,0.55)';
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.lineTo(x + 5 + rand() * 6, y + h * 0.45);
      ctx.lineTo(x - 5 - rand() * 6, y + h * 0.45);
      ctx.closePath(); ctx.fill();
    }
  } else if (planet.kind === 'fuel') {
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(122,45,18,0.34)' : 'rgba(255,224,102,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, i * r * 0.28, r * 1.05, r * 0.13, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(255,240,194,0.75)';
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * r * 1.5, (rand() - 0.5) * r * 1.5, 1.5 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'ice') {
    ctx.fillStyle = 'rgba(234,247,255,0.88)';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.78, r * 0.72, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, r * 0.84, r * 0.62, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(234,247,255,0.72)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      let x = (rand() - 0.5) * r * 1.3;
      let y = (rand() - 0.5) * r * 1.3;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        x += (rand() - 0.5) * 24;
        y += (rand() - 0.5) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (planet.kind === 'flora') {
    for (let i = 0; i < 13; i++) {
      const x = (rand() - 0.5) * r * 1.45;
      const y = (rand() - 0.5) * r * 1.45;
      ctx.fillStyle = i % 3 ? 'rgba(20,83,45,0.5)' : 'rgba(198,255,122,0.42)';
      ctx.beginPath();
      ctx.ellipse(x, y, 7 + rand() * 15, 5 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,214,242,0.9)';
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * r * 1.55, (rand() - 0.5) * r * 1.55, 1.4 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'ore') {
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(100,37,29,0.4)' : 'rgba(255,177,153,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, i * r * 0.34, r * 1.05, r * 0.16, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = (rand() - 0.5) * r * 1.35;
      const y = (rand() - 0.5) * r * 1.35;
      const cr = 3 + rand() * 7;
      ctx.fillStyle = 'rgba(70,25,20,0.55)';
      ctx.beginPath(); ctx.arc(x, y, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,226,199,0.45)';
      ctx.beginPath(); ctx.arc(x, y, cr, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    }
  } else if (planet.kind === 'dark') {
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = `rgba(224,170,255,${0.24 + i * 0.07})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + i * r * 0.13, i * 0.72, i * 0.72 + Math.PI * 1.25);
      ctx.stroke();
    }
    ctx.fillStyle = '#090314';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(244,228,255,0.95)';
    for (let i = 0; i < 18; i++) {
      const a = rand() * Math.PI * 2;
      const d = r * (0.35 + rand() * 0.58);
      ctx.save();
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
      ctx.rotate(a);
      ctx.fillRect(-1, -4, 2, 8);
      ctx.restore();
    }
  } else if (planet.kind === 'plankton') {
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(125,255,203,0.5)' : 'rgba(255,248,207,0.42)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, i * r * 0.3, r * 0.92, r * 0.2, -0.16, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 4 ? 'rgba(255,248,207,0.9)' : 'rgba(125,255,203,0.95)';
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * r * 1.65, (rand() - 0.5) * r * 1.65, 1 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Terminator shadow and a bright limb sell the sphere.
  const shade = ctx.createLinearGradient(-r, -r, r, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.18)');
  shade.addColorStop(0.48, 'rgba(255,255,255,0)');
  shade.addColorStop(0.78, 'rgba(0,0,18,0.34)');
  shade.addColorStop(1, 'rgba(0,0,18,0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

function drawPlanet(ctx, planet, state, time) {
  const harvested = state.harvested.has(planet.id);
  const selected = state.selectedId === planet.id;
  const scanned = state.scanned?.has(planet.id);
  const bob = Math.sin(time * 0.75 + planet.x * 0.01) * 2.2;
  const rand = mulberry32(seedFor(planet.id));
  const r = planet.radius;

  ctx.save();
  ctx.translate(planet.x, planet.y + bob);

  const atmosphere = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 2.05);
  atmosphere.addColorStop(0, harvested ? 'rgba(120,150,190,0.12)' : planet.glow);
  atmosphere.addColorStop(0.58, harvested ? 'rgba(120,150,190,0.04)' : planet.glow.replace(/0\.\d+\)$/, '0.10)'));
  atmosphere.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = atmosphere;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.05, 0, Math.PI * 2); ctx.fill();

  // Two chart rings; the outer one carries a moon on some worlds.
  for (const ring of [r + 13, r + 22]) {
    ctx.strokeStyle = harvested ? 'rgba(140,165,205,0.2)' : planet.glow;
    ctx.lineWidth = ring === r + 13 ? 1.7 : 1;
    ctx.setLineDash(ring === r + 13 ? [5, 7] : [2, 9]);
    ctx.lineDashOffset = time * (ring === r + 13 ? 9 : -6);
    ctx.beginPath();
    ctx.ellipse(0, 0, ring, ring * 0.92, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (['tidepool', 'verdania', 'nocturne'].includes(planet.id)) {
    const a = time * 0.42 + planet.x;
    const mx = Math.cos(a) * (r + 22);
    const my = Math.sin(a) * (r + 20);
    ctx.fillStyle = '#dbe7ff';
    ctx.shadowColor = planet.color;
    ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(mx, my, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  if (selected) {
    ctx.strokeStyle = '#7dffcb';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath(); ctx.arc(0, 0, r + 31, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = time * 0.7 + i * Math.PI / 2;
      const x = Math.cos(a) * (r + 31);
      const y = Math.sin(a) * (r + 31);
      ctx.fillStyle = '#7dffcb';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  const body = ctx.createRadialGradient(-r * 0.42, -r * 0.46, r * 0.08, 0, 0, r * 1.08);
  body.addColorStop(0, planet.light);
  body.addColorStop(0.28, planet.color);
  body.addColorStop(0.72, planet.dark);
  body.addColorStop(1, '#050816');
  ctx.fillStyle = body;
  ctx.shadowColor = harvested ? 'rgba(120,150,190,0.35)' : planet.color;
  ctx.shadowBlur = harvested ? 8 : 24;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  planetSurface(ctx, planet, rand);

  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, r - 0.7, Math.PI * 0.92, Math.PI * 1.62); ctx.stroke();

  if (planet.kind === 'fuel') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = '#ffe66d';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(0, 0, r + 10, (r + 10) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  if (harvested) {
    ctx.fillStyle = 'rgba(3,10,28,0.34)';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18d99a';
    ctx.shadowColor = '#18d99a';
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(r * 0.68, -r * 0.68, 13, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#04251a';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.68 - 6, -r * 0.68);
    ctx.lineTo(r * 0.68 - 1.5, -r * 0.68 + 5);
    ctx.lineTo(r * 0.68 + 7, -r * 0.68 - 6);
    ctx.stroke();
  } else if (scanned) {
    pill(ctx, r * 0.72, -r * 0.82, '⌖ SCANNED', 'rgba(4,42,38,0.86)', 'rgba(125,255,203,0.7)', '#7dffcb', '900 9px "Segoe UI", sans-serif');
  }

  ctx.restore();

  const labelY = planet.y + bob + r + 25;
  const title = `${planet.icon} ${planet.name}`;
  const detail = harvested ? '✓ HARVESTED' : `${planet.resource} · ${planet.points}cr · ${planet.cargo}t`;
  ctx.save();
  ctx.font = '950 14px "Segoe UI", sans-serif';
  const titleW = ctx.measureText(title).width;
  ctx.font = '750 11px "Segoe UI", sans-serif';
  const detailW = ctx.measureText(detail).width;
  const w = Math.max(titleW, detailW) + 24;
  roundedRect(ctx, planet.x - w / 2, labelY - 17, w, 40, 12);
  ctx.fillStyle = harvested ? 'rgba(5,30,28,0.78)' : 'rgba(5,12,34,0.78)';
  ctx.fill();
  ctx.strokeStyle = harvested ? 'rgba(24,217,154,0.55)' : planet.glow;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '950 14px "Segoe UI", sans-serif';
  ctx.fillText(title, planet.x, labelY - 1);
  ctx.fillStyle = harvested ? '#7dffcb' : '#b9d4ff';
  ctx.font = '750 11px "Segoe UI", sans-serif';
  ctx.fillText(detail, planet.x, labelY + 15);
  ctx.restore();
}

function drawRoute(ctx, ship, target, routeInfo, time) {
  if (!target) return;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 12) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(125,255,203,0.2)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,109,0.92)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([11, 9]);
  ctx.lineDashOffset = -time * 34;
  ctx.shadowColor = '#ffd93d';
  ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  // Moving chevrons show the direction of travel along the plotted course.
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  for (let d = 54 + ((time * 58) % 64); d < dist - 34; d += 64) {
    const x = ship.x + ux * d;
    const y = ship.y + uy * d;
    ctx.strokeStyle = 'rgba(255,247,214,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - ux * 7 + px * 6, y - uy * 7 + py * 6);
    ctx.lineTo(x + ux * 7, y + uy * 7);
    ctx.lineTo(x - ux * 7 - px * 6, y - uy * 7 - py * 6);
    ctx.stroke();
  }

  const pulse = 12 + Math.sin(time * 4.5) * 2.5;
  ctx.strokeStyle = '#7dffcb';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(target.x - pulse - 8, target.y); ctx.lineTo(target.x - 5, target.y);
  ctx.moveTo(target.x + 5, target.y); ctx.lineTo(target.x + pulse + 8, target.y);
  ctx.moveTo(target.x, target.y - pulse - 8); ctx.lineTo(target.x, target.y - 5);
  ctx.moveTo(target.x, target.y + 5); ctx.lineTo(target.x, target.y + pulse + 8);
  ctx.stroke();

  if (routeInfo) {
    const mx = ship.x + dx * 0.38;
    const my = ship.y + dy * 0.38 - 20;
    pill(
      ctx, mx, my,
      `⌖ ${Math.round(routeInfo.distance)}px · ⛽ ${routeInfo.fuel} · ${routeInfo.eta}s`,
      'rgba(5,28,34,0.88)', 'rgba(125,255,203,0.65)', '#dffcf1',
      '900 11.5px "Segoe UI", sans-serif',
    );
  }
  ctx.restore();
}

function drawAsteroids(ctx, asteroids, ship, time) {
  for (const a of asteroids ?? []) {
    const near = Math.hypot(a.x - ship.x, a.y - ship.y) < 145;
    ctx.save();
    ctx.translate(a.x, a.y);
    if (near) {
      ctx.strokeStyle = `rgba(255,92,92,${0.45 + 0.3 * Math.sin(time * 6)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(0, 0, a.r + 11, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.rotate(a.angle);
    const grad = ctx.createRadialGradient(-a.r * 0.4, -a.r * 0.45, 2, 0, 0, a.r * 1.15);
    grad.addColorStop(0, '#c8b8a6');
    grad.addColorStop(0.45, '#77685c');
    grad.addColorStop(1, '#241d24');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255,226,199,0.42)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    a.points.forEach((scale, i) => {
      const angle = (i / a.points.length) * Math.PI * 2;
      const x = Math.cos(angle) * a.r * scale;
      const y = Math.sin(angle) * a.r * scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const c of a.craters) {
      ctx.fillStyle = 'rgba(35,26,28,0.58)';
      ctx.beginPath();
      ctx.arc(c.x * a.r, c.y * a.r, c.r * a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,220,0.28)';
      ctx.beginPath();
      ctx.arc(c.x * a.r, c.y * a.r, c.r * a.r, Math.PI, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCanisters(ctx, canisters, time) {
  for (const c of canisters ?? []) {
    if (!c.active) continue;
    const bob = Math.sin(time * 2.1 + c.phase) * 4;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.sin(time * 1.4 + c.phase) * 0.16);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 42);
    glow.addColorStop(0, 'rgba(24,217,154,0.34)');
    glow.addColorStop(1, 'rgba(24,217,154,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(125,255,203,0.65)';
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = -time * 16;
    ctx.beginPath(); ctx.arc(0, 0, 25 + Math.sin(time * 3 + c.phase) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const body = ctx.createLinearGradient(-11, -17, 11, 17);
    body.addColorStop(0, '#baffd9');
    body.addColorStop(0.45, '#18d99a');
    body.addColorStop(1, '#087a5b');
    ctx.fillStyle = body;
    ctx.shadowColor = '#18d99a';
    ctx.shadowBlur = 15;
    roundedRect(ctx, -11, -17, 22, 34, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#dffcf1';
    ctx.fillRect(-6, -22, 12, 7);
    ctx.fillStyle = '#04382a';
    ctx.font = '1000 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛽', 0, 5);
    ctx.restore();
    pill(ctx, c.x, c.y + bob + 34, '+12 FUEL', 'rgba(4,42,32,0.82)', 'rgba(125,255,203,0.55)', '#7dffcb', '900 10px "Segoe UI", sans-serif');
  }
}

function drawBeam(ctx, ship, beam, planets, time) {
  if (!beam) return;
  const planet = planets.find((p) => p.id === beam.planetId);
  if (!planet) return;
  const alpha = Math.max(0, Math.min(1, beam.life / Math.min(0.35, beam.maxLife)));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const [width, style] of [[17, 'rgba(255,255,255,0.10)'], [9, beam.color], [3.5, '#ffffff']]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.shadowColor = beam.color;
    ctx.shadowBlur = width;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(planet.x, planet.y);
    ctx.stroke();
  }
  // Cargo motes stream from the surface into the hold.
  for (let i = 0; i < 13; i++) {
    const t = (time * 0.85 + i / 13) % 1;
    const x = planet.x + (ship.x - planet.x) * t;
    const y = planet.y + (ship.y - planet.y) * t + Math.sin(t * 18 + i) * 5;
    ctx.fillStyle = i % 3 ? beam.color : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 2 + (1 - t) * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPulses(ctx, pulses) {
  for (const pulse of pulses ?? []) {
    const t = 1 - pulse.life / pulse.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t) * 0.85;
    ctx.strokeStyle = pulse.color;
    ctx.lineWidth = 3 - t * 1.8;
    ctx.shadowColor = pulse.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, 18 + t * (pulse.radius ?? 120), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, time, invulnerable) {
  ctx.save();
  ctx.translate(ship.x, ship.y);

  const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 58);
  aura.addColorStop(0, 'rgba(125,255,203,0.2)');
  aura.addColorStop(1, 'rgba(125,255,203,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();

  if (invulnerable > 0 && Math.sin(time * 18) > -0.25) {
    ctx.strokeStyle = 'rgba(125,255,203,0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.rotate(ship.angle);
  if (ship.moving) {
    const flame = 25 + Math.sin(time * 34) * 7 + Math.random() * 4;
    const fire = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(0.28, '#ffe66d');
    fire.addColorStop(0.62, '#ff8a3d');
    fire.addColorStop(1, 'rgba(255,61,90,0)');
    ctx.fillStyle = fire;
    ctx.shadowColor = '#ff8a3d';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.quadraticCurveTo(-22, 0, -14 - flame, 0);
    ctx.quadraticCurveTo(-22, 0, -13, 7);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Swept harvest wings with glowing tips.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(-4, 0, -18, side * 24);
    wing.addColorStop(0, '#f4f8ff');
    wing.addColorStop(0.55, '#7d9bdc');
    wing.addColorStop(1, '#24365f');
    ctx.fillStyle = wing;
    ctx.strokeStyle = 'rgba(219,231,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, side * 5);
    ctx.lineTo(-15, side * 25);
    ctx.lineTo(-19, side * 12);
    ctx.lineTo(-8, side * 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = side < 0 ? '#ff5c7a' : '#37e0a0';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(-15, side * 23, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Layered hull, cargo spine and glass cockpit.
  const hull = ctx.createLinearGradient(-18, -12, 25, 12);
  hull.addColorStop(0, '#8fa8d8');
  hull.addColorStop(0.38, '#ffffff');
  hull.addColorStop(0.72, '#c8d8ff');
  hull.addColorStop(1, '#5f78ad');
  ctx.fillStyle = hull;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.4;
  ctx.shadowColor = 'rgba(160,200,255,0.65)';
  ctx.shadowBlur = 13;
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.quadraticCurveTo(14, -11, -4, -10);
  ctx.lineTo(-17, -6);
  ctx.lineTo(-13, 0);
  ctx.lineTo(-17, 6);
  ctx.lineTo(-4, 10);
  ctx.quadraticCurveTo(14, 11, 27, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffb347';
  roundedRect(ctx, -13, -4.5, 17, 9, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(32,19,0,0.72)';
  ctx.font = '1000 7px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CARGO', -4.5, 2.5);

  const cockpit = ctx.createRadialGradient(11, -4, 1, 12, 0, 10);
  cockpit.addColorStop(0, '#ffffff');
  cockpit.addColorStop(0.35, '#7dffcb');
  cockpit.addColorStop(1, '#087a8b');
  ctx.fillStyle = cockpit;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(12, 0, 9, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#24365f';
  ctx.beginPath(); ctx.arc(-15, -6, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-15, 6, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife ?? 1)));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color ?? '#ffb347';
    ctx.strokeStyle = p.color ?? '#ffb347';
    ctx.shadowColor = p.color ?? '#ffb347';
    ctx.shadowBlur = p.kind === 'trail' ? 8 : 11;
    if (p.kind === 'spark') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.55 + alpha * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `1000 ${f.size ?? 19}px "Segoe UI", sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(2,6,20,0.82)';
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 13;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function render(ctx, view) {
  ctx.clearRect(0, 0, MAP_W, MAP_H);
  drawBackdrop(ctx, view);
  drawGalaxies(ctx, view.stars.galaxies, view.ship);
  drawStarfield(ctx, view.stars, view.ship, view.time);
  drawHome(ctx, view.time);
  drawAsteroids(ctx, view.asteroids, view.ship, view.time);
  drawCanisters(ctx, view.canisters, view.time);
  for (const planet of view.planets) {
    drawPlanet(ctx, planet, view, view.time);
  }
  drawRoute(ctx, view.ship, view.target, view.routeInfo, view.time);
  drawBeam(ctx, view.ship, view.beam, view.planets, view.time);
  drawPulses(ctx, view.pulses);
  drawParticles(ctx, view.particles);
  drawShip(ctx, view.ship, view.time, view.invulnerable ?? 0);
  drawFloaters(ctx, view.floaters);

  if (view.fuelLow && view.phase === 'playing') {
    const pulse = 0.1 + 0.07 * Math.sin(view.time * 5.5);
    const edge = ctx.createRadialGradient(MAP_W / 2, MAP_H / 2, MAP_H * 0.34, MAP_W / 2, MAP_H / 2, MAP_H * 0.78);
    edge.addColorStop(0, 'rgba(255,40,70,0)');
    edge.addColorStop(1, `rgba(255,40,70,${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, MAP_W, MAP_H);
  }
}
