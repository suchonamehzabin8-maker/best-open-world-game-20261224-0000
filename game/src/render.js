// render.js — paints the vale. The terrain is pre-rendered once into a
// big painterly canvas (biomes, roads, bridges, shoreline foam), then
// each frame draws the camera's slice of it, y-sorts everything that
// stands on it, and lays the hour's light and weather over the top.

import { TILE, WORLD_W, WORLD_H, PALETTE, LANTERNS } from './config.js';
import { BIOME, biomeAtPx, ROADS } from './world.js';
import { drawProp, drawBuilding } from './structures.js';
import { drawPerson, drawAnimal, drawBird, drawBoat, drawCart } from './actors.js';
import { hash2, clamp, lerp } from './random.js';

const TERRAIN_SCALE = 10;   // pre-render pixels per tile

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

// The ground colour of one tile, before roads and detail.
function groundColor(world, x, y) {
  const i = y * WORLD_W + x;
  const b = world.biome[i], e = world.elev[i];
  const n = hash2(x, y, 5);
  const patch = hash2(Math.floor(x / 3), Math.floor(y / 3), 6);
  switch (b) {
    case BIOME.DEEP: return mix('#173f5c', PALETTE.deepWater, clamp(e / 0.145, 0, 1) * 0.7 + n * 0.3);
    case BIOME.WATER: return mix(PALETTE.deepWater, PALETTE.water, (e - 0.145) / 0.055 * 0.8 + n * 0.2);
    case BIOME.SHALLOW: return mix(PALETTE.water, PALETTE.shallow, 0.45 + n * 0.4);
    case BIOME.SAND: return mix(PALETTE.sandDark, PALETTE.sand, 0.35 + patch * 0.65);
    case BIOME.GRASS: return mix(PALETTE.grassDark, PALETTE.grassLight, patch * 0.75 + n * 0.25);
    case BIOME.MEADOW: return mix(PALETTE.grass, PALETTE.meadow, 0.4 + patch * 0.6);
    case BIOME.FOREST: return mix('#3f6b3a', PALETTE.forestFloor, patch * 0.8 + n * 0.2);
    case BIOME.PINE: return mix('#33573e', PALETTE.pineFloor, patch * 0.8 + n * 0.2);
    case BIOME.DESERT: {
      const dune = 0.5 + 0.5 * Math.sin((x * 0.55 + y * 0.22) + patch * 3);
      return mix(PALETTE.desertDark, PALETTE.dune, dune * 0.75 + n * 0.25);
    }
    case BIOME.ROCK: return mix(PALETTE.rockDark, PALETTE.rock, patch * 0.7 + n * 0.3);
    case BIOME.SNOW: return mix(PALETTE.snowShade, PALETTE.snow, 0.45 + patch * 0.55);
    case BIOME.SWAMP: return mix(PALETTE.swampDark, PALETTE.swamp, patch * 0.8 + n * 0.2);
    case BIOME.FIELD_GOLD: return mix('#c9a83c', PALETTE.farmGold, (y % 2) * 0.28 + n * 0.4);
    case BIOME.FIELD_GREEN: return mix('#7a9a42', PALETTE.farmGreen, (x % 2) * 0.28 + n * 0.4);
    case BIOME.PLOWED: return mix('#755636', PALETTE.plowed, (y % 2) * 0.34 + n * 0.3);
    case BIOME.PLAZA: return mix('#b3a284', PALETTE.plaza, ((x + y) % 2) * 0.22 + n * 0.4);
    default: return PALETTE.grass;
  }
}

const isWater = (b) => b === BIOME.DEEP || b === BIOME.WATER || b === BIOME.SHALLOW;

// Paint the whole island once. 2600x1900 of painterly ground; the
// camera then blits slices of it, which keeps the frame cheap and the
// style soft at any zoom.
export function prerenderTerrain(world) {
  const c = document.createElement('canvas');
  c.width = WORLD_W * TERRAIN_SCALE;
  c.height = WORLD_H * TERRAIN_SCALE;
  const ctx = c.getContext('2d');
  const S = TERRAIN_SCALE;
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      ctx.fillStyle = groundColor(world, x, y);
      ctx.fillRect(x * S, y * S, S + 1, S + 1);
    }
  }
  // Soft biome blending: a translucent wash of each tile over its
  // southern neighbour melts the grid away.
  ctx.globalAlpha = 0.35;
  for (let y = 0; y < WORLD_H - 1; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      ctx.fillStyle = groundColor(world, x, y);
      ctx.fillRect(x * S, y * S + S * 0.55, S + 1, S * 0.9);
    }
  }
  ctx.globalAlpha = 1;
  // Painterly soften: shrink the whole island and lay it back over
  // itself, melting tile squares into washes of colour.
  const soft = document.createElement('canvas');
  soft.width = Math.round(c.width / 4);
  soft.height = Math.round(c.height / 4);
  const sctx = soft.getContext('2d');
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(c, 0, 0, soft.width, soft.height);
  ctx.globalAlpha = 0.62;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(soft, 0, 0, c.width, c.height);
  ctx.globalAlpha = 1;

  for (let y = 1; y < WORLD_H - 1; y++) {
    for (let x = 1; x < WORLD_W - 1; x++) {
      const i = y * WORLD_W + x;
      const b = world.biome[i], e = world.elev[i];
      const px = x * S, py = y * S;
      // Cliff shade where the ground falls away to the south.
      const drop = e - world.elev[i + WORLD_W];
      if (drop > 0.055 && !isWater(b)) {
        ctx.fillStyle = `rgba(70,58,48,${clamp(drop * 2.4, 0.15, 0.5)})`;
        ctx.fillRect(px, py + S * 0.72, S + 1, S * 0.3);
      }
      // Shoreline foam where water meets land.
      if (isWater(b)) {
        const touchesLand = !isWater(world.biome[i - 1]) || !isWater(world.biome[i + 1]) ||
          !isWater(world.biome[i - WORLD_W]) || !isWater(world.biome[i + WORLD_W]);
        if (touchesLand) {
          ctx.fillStyle = 'rgba(230,245,247,0.34)';
          ctx.beginPath();
          ctx.ellipse(px + S / 2, py + S / 2, S * 0.58, S * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (hash2(x, y, 31) > 0.93) {
          ctx.fillStyle = 'rgba(255,255,255,0.20)';
          ctx.fillRect(px + 2, py + 4, S - 4, 1.6);
        }
      }
      // Bridges are planks; roads themselves are stroked smooth below.
      if (world.road[i] === 2) {
        ctx.fillStyle = '#9a7a52';
        ctx.fillRect(px - 0.5, py - 0.5, S + 1, S + 1);
        ctx.fillStyle = 'rgba(90,64,40,0.8)';
        ctx.fillRect(px, py + (y % 2) * S * 0.5, S, 1.4);
        ctx.fillStyle = '#7a5c3c';
        ctx.fillRect(px, py, 1.6, S);
        ctx.fillRect(px + S - 1.6, py, 1.6, S);
      }
      // Sparkle on snow, glint on swamp pools.
      if (b === BIOME.SNOW && hash2(x, y, 36) > 0.9) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(px + hash2(x, y, 37) * 8, py + hash2(x, y, 38) * 8, 1.8, 1.8);
      }
      if (b === BIOME.SWAMP && hash2(x, y, 39) > 0.86) {
        ctx.fillStyle = 'rgba(90,140,130,0.55)';
        ctx.beginPath();
        ctx.ellipse(px + 5, py + 5, 4.4, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Roads stroked as smooth worn paths: a darker shoulder, a pale
  // centre, and wheel-ruts where the carts run.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokeRoads = (width, style, dash = null) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    for (const line of ROADS) {
      ctx.beginPath();
      line.forEach(([tx, ty], i) => {
        const px = (tx + 0.5) * S, py = (ty + 0.5) * S;
        if (i === 0) ctx.moveTo(px, py);
        else {
          const [qx, qy] = line[i - 1];
          const mx = ((qx + tx) / 2 + 0.5) * S, my = ((qy + ty) / 2 + 0.5) * S;
          ctx.quadraticCurveTo((qx + 0.5) * S, (qy + 0.5) * S, mx, my);
          if (i === line.length - 1) ctx.lineTo(px, py);
        }
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };
  strokeRoads(S * 1.42, 'rgba(150,118,78,0.85)');
  strokeRoads(S * 1.14, PALETTE.road);
  strokeRoads(S * 0.72, 'rgba(222,196,154,0.85)');
  strokeRoads(1.6, 'rgba(150,120,80,0.4)', [3, 7]);
  // Bridge planks ride on top of the road stroke where it crosses water.
  for (let y = 1; y < WORLD_H - 1; y++) {
    for (let x = 1; x < WORLD_W - 1; x++) {
      if (world.road[y * WORLD_W + x] !== 2) continue;
      ctx.fillStyle = 'rgba(154,122,82,0.75)';
      ctx.fillRect(x * S - 0.5, y * S - 0.5, S + 1, S + 1);
      ctx.fillStyle = 'rgba(90,64,40,0.9)';
      ctx.fillRect(x * S - 0.5, y * S + (y % 2) * S * 0.5, S + 1, 1.5);
    }
  }
  return c;
}

// Sun position and darkness for an hour of the vale's day.
export function daylight(hour) {
  const sunA = ((hour - 6) / 12) * Math.PI;           // 6h sunrise, 18h sunset
  const elevation = Math.sin(sunA);
  const night = clamp(0.42 - elevation * 1.05, 0, 1);
  const dusk = clamp(1 - Math.abs(elevation) * 3.2, 0, 1) * (hour > 4 && hour < 21 ? 1 : 0);
  return { elevation, night, dusk, sunX: Math.cos(sunA) };
}

// ---- The frame ---------------------------------------------------------
// G carries the whole game state; view is the canvas size in CSS pixels.
export function drawScene(ctx, G, view) {
  const { w, h } = view;
  const cam = G.camera;
  const light = daylight(G.hour);
  const t = G.time;

  ctx.fillStyle = '#1d4e6e';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const vx0 = cam.x - w / 2 / cam.zoom - 90, vx1 = cam.x + w / 2 / cam.zoom + 90;
  const vy0 = cam.y - h / 2 / cam.zoom - 140, vy1 = cam.y + h / 2 / cam.zoom + 90;

  // Terrain slice (pre-rendered at TERRAIN_SCALE px per tile).
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(G.terrain,
    vx0 / TILE * TERRAIN_SCALE, vy0 / TILE * TERRAIN_SCALE,
    (vx1 - vx0) / TILE * TERRAIN_SCALE, (vy1 - vy0) / TILE * TERRAIN_SCALE,
    vx0, vy0, vx1 - vx0, vy1 - vy0);

  // Animated water shimmer over the painted sea.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  const tx0 = Math.max(0, Math.floor(vx0 / TILE)), tx1 = Math.min(WORLD_W - 1, Math.ceil(vx1 / TILE));
  const ty0 = Math.max(0, Math.floor(vy0 / TILE)), ty1 = Math.min(WORLD_H - 1, Math.ceil(vy1 / TILE));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const b = G.world.biome[ty * WORLD_W + tx];
      if (!isWater(b)) continue;
      const ph = hash2(tx, ty, 51);
      if (ph < 0.72) continue;
      const sx = tx * TILE + 6 + ph * 14 + Math.sin(t * 1.3 + ph * 20) * 3;
      const sy = ty * TILE + 8 + hash2(tx, ty, 52) * 16;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 11 + ph * 8, sy);
      ctx.stroke();
    }
  }

  // Cloud shadows drifting over the vale.
  ctx.fillStyle = 'rgba(30,50,60,0.13)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 1730 + t * (14 + i * 3)) % (WORLD_W * TILE + 900)) - 450;
    const cy = (i * 977) % (WORLD_H * TILE);
    if (cx < vx0 - 320 || cx > vx1 + 320 || cy < vy0 - 200 || cy > vy1 + 200) continue;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 240 + i * 26, 92 + i * 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 130, cy + 34, 160, 64, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // The objective beacon: a pillar of light you can navigate by.
  if (G.objective && G.mode === 'play') {
    const o = G.objective;
    if (o.x > vx0 - 60 && o.x < vx1 + 60 && o.y > vy0 - 60 && o.y < vy1 + 60) {
      const pulse = 0.6 + Math.sin(t * 3.2) * 0.25;
      const grad = ctx.createLinearGradient(o.x, o.y - 190, o.x, o.y);
      grad.addColorStop(0, 'rgba(255,214,120,0)');
      grad.addColorStop(1, `rgba(255,196,90,${0.42 * pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(o.x - 13, o.y - 190, 26, 190);
      ctx.strokeStyle = `rgba(255,205,105,${0.85 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, 30 + Math.sin(t * 3.2) * 5, 12 + Math.sin(t * 3.2) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      const bobY = o.y - 74 + Math.sin(t * 2.6) * 7;
      ctx.fillStyle = '#ffca6a';
      ctx.beginPath();
      ctx.moveTo(o.x, bobY - 15); ctx.lineTo(o.x + 11, bobY);
      ctx.lineTo(o.x, bobY + 15); ctx.lineTo(o.x - 11, bobY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3d0';
      ctx.beginPath();
      ctx.moveTo(o.x, bobY - 8); ctx.lineTo(o.x + 6, bobY);
      ctx.lineTo(o.x, bobY + 8); ctx.lineTo(o.x - 6, bobY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Player waypoint flag.
  if (G.waypoint) {
    const wp = G.waypoint;
    ctx.strokeStyle = '#5d4030';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x, wp.y - 44); ctx.stroke();
    const wave = Math.sin(t * 6) * 3;
    ctx.fillStyle = '#3f9ec9';
    ctx.beginPath();
    ctx.moveTo(wp.x, wp.y - 44);
    ctx.lineTo(wp.x + 26, wp.y - 37 + wave);
    ctx.lineTo(wp.x, wp.y - 29);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,190,230,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(wp.x, wp.y, 17, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ember shards and relics glint where they sleep.
  for (const s of G.world.shards) {
    if (s.taken || s.x < vx0 || s.x > vx1 || s.y < vy0 || s.y > vy1) continue;
    const bobY = s.y - 16 + Math.sin(t * 2.8 + s.id * 1.7) * 4;
    const glow = ctx.createRadialGradient(s.x, bobY, 1, s.x, bobY, 30);
    glow.addColorStop(0, 'rgba(255,190,90,0.65)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(s.x, bobY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(s.x, bobY - 11); ctx.lineTo(s.x + 7, bobY);
    ctx.lineTo(s.x, bobY + 11); ctx.lineTo(s.x - 7, bobY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.moveTo(s.x, bobY - 6); ctx.lineTo(s.x + 4, bobY);
    ctx.lineTo(s.x, bobY + 6); ctx.lineTo(s.x - 4, bobY);
    ctx.closePath(); ctx.fill();
  }
  for (const r of G.relics) {
    if (G.relicsTaken.has(r.id) || r.x < vx0 || r.x > vx1 || r.y < vy0 || r.y > vy1) continue;
    const bobY = r.y - 26 + Math.sin(t * 2.2) * 5;
    const glow = ctx.createRadialGradient(r.x, bobY, 2, r.x, bobY, 58);
    glow.addColorStop(0, 'rgba(255,150,60,0.8)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(r.x, bobY, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(r.x, bobY - 19); ctx.lineTo(r.x + 12, bobY);
    ctx.lineTo(r.x, bobY + 19); ctx.lineTo(r.x - 12, bobY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0c8';
    ctx.beginPath();
    ctx.moveTo(r.x, bobY - 10); ctx.lineTo(r.x + 6, bobY);
    ctx.lineTo(r.x, bobY + 10); ctx.lineTo(r.x - 6, bobY);
    ctx.closePath(); ctx.fill();
  }

  // Everything that stands, sorted by its feet so the vale has depth.
  const drawables = [];
  for (const p of G.world.props) {
    if (p.x < vx0 || p.x > vx1 || p.y < vy0 - 40 || p.y > vy1) continue;
    drawables.push({ y: p.y, draw: () => drawProp(ctx, p, t) });
  }
  for (const b of G.world.buildings) {
    const bx = b.x * TILE, by = b.y * TILE + (b.h * TILE) / 2;
    if (bx < vx0 - 260 || bx > vx1 + 260 || by < vy0 - 320 || by > vy1 + 80) continue;
    const lit = b.lanternId ? G.lit.has(b.lanternId) : false;
    drawables.push({ y: by, draw: () => drawBuilding(ctx, b, bx, by, t, light.night, lit) });
  }
  for (const a of G.animals) {
    if (a.x < vx0 || a.x > vx1 || a.y < vy0 || a.y > vy1) continue;
    drawables.push({ y: a.y, draw: () => drawAnimal(ctx, a, t) });
  }
  for (const n of G.npcs) {
    if (n.x < vx0 || n.x > vx1 || n.y < vy0 || n.y > vy1) continue;
    drawables.push({ y: n.y, draw: () => {
      drawPerson(ctx, n.x, n.y, {
        walk: n.walk, moving: n.moving, facing: n.facing, cloak: n.cloak,
        skin: n.skin, hair: n.hair, hat: n.hat, scale: n.scale, t, night: light.night,
      });
      const pd = Math.hypot(G.player.x - n.x, G.player.y - n.y);
      if (pd < 190 && G.mode === 'play') drawNamePlate(ctx, n.x, n.y - 78 * n.scale, n.name, n.role);
    } });
  }
  // Vehicles, with the bearer aboard when riding.
  drawables.push({ y: G.boat.y + 8, draw: () => {
    drawBoat(ctx, G.boat, t, light.night);
    if (G.riding === 'boat') {
      drawPerson(ctx, G.boat.x - Math.cos(G.boat.angle) * 16, G.boat.y - Math.sin(G.boat.angle) * 16 + 6, {
        facing: Math.cos(G.boat.angle) >= 0 ? 1 : -1, cloak: '#1f7a72', hat: 'hood',
        scarf: '#e0a83c', lantern: true, t, night: light.night, scale: 0.94,
      });
    }
  } });
  drawables.push({ y: G.cart.y + 10, draw: () => {
    drawCart(ctx, G.cart, t, light.night);
    if (G.riding === 'cart') {
      drawPerson(ctx, G.cart.x + Math.cos(G.cart.angle) * 20, G.cart.y + Math.sin(G.cart.angle) * 20 + 8, {
        facing: Math.cos(G.cart.angle) >= 0 ? 1 : -1, cloak: '#1f7a72', hat: 'hood',
        scarf: '#e0a83c', lantern: true, t, night: light.night, scale: 0.94,
      });
    }
  } });
  if (!G.riding) {
    const p = G.player;
    drawables.push({ y: p.y, draw: () => {
      // A soft golden ring keeps the bearer readable in any crowd.
      ctx.strokeStyle = 'rgba(255,205,105,0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 21 + Math.sin(t * 3) * 2, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawPerson(ctx, p.x, p.y - p.hop, {
      walk: p.walk, moving: p.moving, facing: p.facing, cloak: '#1f7a72',
        hat: 'hood', scarf: '#e0a83c', lantern: true, t, night: light.night,
      });
    } });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Particles: leaves, sparks, fireflies, splashes, dust.
  for (const p of G.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === 'firefly') {
      const glow = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 13);
      glow.addColorStop(0, `rgba(220,255,160,${0.85 * a})`);
      glow.addColorStop(1, 'rgba(220,255,160,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,205,105,${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'leaf' || p.kind === 'petal') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'splash' || p.kind === 'dust' || p.kind === 'smoke') {
      ctx.fillStyle = p.color.replace('A', String(a * 0.55));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds overhead, above roofs and treetops.
  for (const b of G.birds) {
    if (b.x < vx0 || b.x > vx1 || b.y < vy0 - 160 || b.y > vy1) continue;
    drawBird(ctx, b, t);
  }

  ctx.restore();

  // ---- Screen-space light and weather ----------------------------------
  if (light.dusk > 0.03) {
    const grad = ctx.createLinearGradient(light.sunX > 0 ? w : 0, 0, light.sunX > 0 ? 0 : w, h * 0.4);
    grad.addColorStop(0, `rgba(255,150,70,${0.40 * light.dusk})`);
    grad.addColorStop(0.55, `rgba(255,120,90,${0.16 * light.dusk})`);
    grad.addColorStop(1, 'rgba(255,120,90,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  if (light.night > 0.03) {
    ctx.fillStyle = `rgba(16,26,58,${0.46 * light.night})`;
    ctx.fillRect(0, 0, w, h);
    // Stars in the upper sky band, and an aurora over the Pale Crown.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = hash2(i, 3, 61) * w, sy = hash2(i, 4, 61) * h * 0.42;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i));
      ctx.globalAlpha = light.night * tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (G.nearPeak) {
      for (let band = 0; band < 3; band++) {
        ctx.strokeStyle = `rgba(${90 + band * 40},230,190,${0.16 * light.night})`;
        ctx.lineWidth = 26 - band * 6;
        ctx.beginPath();
        for (let sx = 0; sx <= w; sx += 32) {
          const sy = 60 + band * 34 + Math.sin(sx * 0.006 + t * 0.5 + band * 1.4) * 30;
          if (sx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
    }
  }
  drawWeather(ctx, G, view, t);

  // Vignette to frame the distance.
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vig.addColorStop(0, 'rgba(10,18,28,0)');
  vig.addColorStop(1, 'rgba(10,18,28,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawNamePlate(ctx, x, y, name, role) {
  ctx.font = '600 15px Georgia, serif';
  const wName = ctx.measureText(name).width;
  ctx.font = 'italic 12px Georgia, serif';
  const wRole = ctx.measureText(role).width;
  const bw = Math.max(wName, wRole) + 20;
  ctx.fillStyle = 'rgba(24,34,44,0.72)';
  roundRect(ctx, x - bw / 2, y - 34, bw, 40, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,105,0.55)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x - bw / 2, y - 34, bw, 40, 9);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText(name, x, y - 17);
  ctx.fillStyle = 'rgba(240,230,205,0.85)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(role, x, y - 2);
  ctx.textAlign = 'left';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Rain, snow and blowing sand, in screen space.
function drawWeather(ctx, G, view, t) {
  const { w, h } = view;
  const kind = G.localWeather;
  if (kind === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const sx = (hash2(i, 7, 71) * (w + 200) + t * 260) % (w + 200) - 100;
      const sy = (hash2(i, 8, 71) * h + t * 780) % h;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 5, sy + 17);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,100,130,0.14)';
    ctx.fillRect(0, 0, w, h);
  } else if (kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 150; i++) {
      const sx = (hash2(i, 9, 73) * (w + 120) + t * 46 + Math.sin(t * 1.4 + i) * 22) % (w + 120) - 60;
      const sy = (hash2(i, 10, 73) * h + t * 95) % h;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6 + hash2(i, 11, 73) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'sand') {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(227,192,126,0.05)');
    grad.addColorStop(0.6, 'rgba(227,192,126,0.20)');
    grad.addColorStop(1, 'rgba(227,192,126,0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(240,214,160,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const sx = (hash2(i, 12, 79) * (w + 300) + t * 620) % (w + 300) - 150;
      const sy = hash2(i, 13, 79) * h + Math.sin(t * 3 + i) * 8;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 42, sy - 3);
    }
    ctx.stroke();
  }
}

export { LANTERNS, biomeAtPx };
