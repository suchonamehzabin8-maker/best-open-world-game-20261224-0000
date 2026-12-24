// structures.js — paints everything that stands on the island: trees,
// rocks and reeds, then cottages, the lighthouse, the windmill,
// Thornkeep and the lantern shrines. Procedural canvas art, no assets.

import { TILE } from './config.js';

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(24,38,30,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.35, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// A round-canopy tree with a lit rim; sways a breath in the wind.
function drawOak(ctx, x, y, s, seed, t, apples) {
  const sway = Math.sin(t * 0.9 + seed * 9) * 2.2;
  shadow(ctx, x, y, 26 * s, 9 * s);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.4, y - 22 * s, x + sway, y - 38 * s);
  ctx.stroke();
  const greens = ['#4e7d3a', '#5d8f42', '#6fa34e', '#86b85c'];
  const puffs = [[0, -52, 27], [-20, -42, 19], [20, -44, 20], [-9, -64, 18], [11, -63, 17]];
  puffs.forEach(([dx, dy, r], i) => blob(ctx, x + dx * s + sway, y + dy * s, r * s, greens[i % greens.length]));
  blob(ctx, x - 8 * s + sway, y - 66 * s, 10 * s, 'rgba(196,226,140,0.55)');
  if (apples) {
    ctx.fillStyle = '#d94f3d';
    for (let i = 0; i < 7; i++) {
      const a = seed * 20 + i * 2.4;
      blob(ctx, x + Math.cos(a) * 20 * s + sway, y - 50 * s + Math.sin(a) * 15 * s, 3.2 * s, '#d94f3d');
    }
  }
}

function drawPine(ctx, x, y, s, seed, t, snowy) {
  const sway = Math.sin(t * 0.7 + seed * 7) * 1.6;
  shadow(ctx, x, y, 20 * s, 8 * s);
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s);
  const tiers = [[26, -14], [21, -34], [15, -52], [9, -68]];
  tiers.forEach(([w, dy], i) => {
    ctx.fillStyle = snowy ? ['#3c6650', '#45755a', '#4f8464', '#5a9370'][i]
                          : ['#2f5d3e', '#376c47', '#407b50', '#4a8a5a'][i];
    ctx.beginPath();
    ctx.moveTo(x - w * s + sway * (i / 3), y + dy * s);
    ctx.lineTo(x + w * s + sway * (i / 3), y + dy * s);
    ctx.lineTo(x + sway, y + (dy - 26) * s);
    ctx.closePath();
    ctx.fill();
    if (snowy) {
      ctx.fillStyle = 'rgba(238,244,248,0.85)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.55 * s + sway * (i / 3), y + (dy - 13) * s);
      ctx.lineTo(x + w * 0.55 * s + sway * (i / 3), y + (dy - 13) * s);
      ctx.lineTo(x + sway, y + (dy - 26) * s);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawPalm(ctx, x, y, s, seed, t) {
  const sway = Math.sin(t * 1.1 + seed * 11) * 3;
  shadow(ctx, x, y, 22 * s, 8 * s);
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * s, y - 30 * s, x + 16 * s + sway, y - 52 * s);
  ctx.stroke();
  const tx = x + 16 * s + sway, ty = y - 52 * s;
  ctx.strokeStyle = '#4e9a52';
  ctx.lineWidth = 4.5 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed * 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(a) * 22 * s, ty + Math.sin(a) * 10 * s - 12 * s,
      tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 16 * s + 6 * s);
    ctx.stroke();
  }
  blob(ctx, tx - 4 * s, ty + 4 * s, 4 * s, '#7a5a34');
  blob(ctx, tx + 5 * s, ty + 5 * s, 4 * s, '#7a5a34');
}

function drawRock(ctx, x, y, s, seed) {
  shadow(ctx, x, y, 18 * s, 7 * s);
  const pts = [[-18, 0], [-12, -14], [-2, -22], [10, -17], [18, -4], [14, 0]];
  ctx.fillStyle = '#8d8a94';
  ctx.beginPath();
  pts.forEach(([dx, dy], i) => {
    const wob = 1 + ((seed * (i + 3)) % 0.3);
    if (i === 0) ctx.moveTo(x + dx * s * wob, y + dy * s);
    else ctx.lineTo(x + dx * s * wob, y + dy * s);
  });
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 14 * s);
  ctx.lineTo(x - 2 * s, y - 22 * s);
  ctx.lineTo(x + 4 * s, y - 8 * s);
  ctx.lineTo(x - 6 * s, y - 6 * s);
  ctx.closePath();
  ctx.fill();
}

function drawCactus(ctx, x, y, s, seed) {
  shadow(ctx, x, y, 14 * s, 6 * s);
  ctx.strokeStyle = '#4e8a5a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40 * s); ctx.stroke();
  ctx.lineWidth = 8 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 24 * s); ctx.lineTo(x - 14 * s, y - 24 * s); ctx.lineTo(x - 14 * s, y - 36 * s);
  ctx.moveTo(x, y - 30 * s); ctx.lineTo(x + 14 * s, y - 30 * s); ctx.lineTo(x + 14 * s, y - 44 * s);
  ctx.stroke();
  blob(ctx, x, y - 44 * s, 4 * s, '#e88bb0');
}

function drawDeadTree(ctx, x, y, s, seed) {
  shadow(ctx, x, y, 18 * s, 6 * s, 0.16);
  ctx.strokeStyle = '#7d7468';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3 * s, y - 26 * s, x - 2 * s, y - 46 * s);
  ctx.stroke();
  ctx.lineWidth = 3.5 * s;
  for (let i = 0; i < 4; i++) {
    const a = -2.4 + i * 0.55 + seed;
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, y - 42 * s);
    ctx.quadraticCurveTo(
      x + Math.cos(a) * 18 * s, y - 46 * s + Math.sin(a) * 14 * s,
      x + Math.cos(a) * 30 * s, y - 52 * s + Math.sin(a) * 24 * s);
    ctx.stroke();
  }
}

// Small ground dressing: bushes, flowers, tufts, mushrooms, reeds...
function drawSmallProp(ctx, p, t) {
  const { kind, x, y, s, seed } = p;
  if (kind === 'bush') {
    blob(ctx, x, y - 8 * s, 13 * s, '#5d8f42');
    blob(ctx, x - 9 * s, y - 5 * s, 9 * s, '#6fa34e');
    blob(ctx, x + 9 * s, y - 5 * s, 9 * s, '#54853c');
    if (seed > 0.6) { blob(ctx, x - 4 * s, y - 12 * s, 2.6 * s, '#e88bb0'); blob(ctx, x + 6 * s, y - 9 * s, 2.6 * s, '#e88bb0'); }
  } else if (kind === 'flowers') {
    const cols = ['#f2d06b', '#e88bb0', '#f5f0e6', '#b48ce0'];
    for (let i = 0; i < 6; i++) {
      const dx = Math.cos(seed * 30 + i * 2.1) * 13 * s;
      const dy = Math.sin(seed * 30 + i * 2.1) * 7 * s;
      blob(ctx, x + dx, y + dy - 3 * s, 3 * s, cols[i % 4]);
    }
  } else if (kind === 'tuft') {
    ctx.strokeStyle = '#6fa34e';
    ctx.lineWidth = 2 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 4 * s, y);
      ctx.quadraticCurveTo(x + i * 5 * s, y - 9 * s, x + i * 7 * s + Math.sin(t * 2 + seed * 9) * 2, y - 14 * s);
      ctx.stroke();
    }
  } else if (kind === 'mushroom') {
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(x - 2.5 * s, y - 9 * s, 5 * s, 9 * s);
    ctx.fillStyle = seed > 0.5 ? '#c94f4f' : '#7a9ec9';
    ctx.beginPath();
    ctx.arc(x, y - 9 * s, 9 * s, Math.PI, 0);
    ctx.fill();
    blob(ctx, x - 3 * s, y - 13 * s, 2 * s, 'rgba(255,255,255,0.8)');
    blob(ctx, x + 4 * s, y - 11 * s, 1.6 * s, 'rgba(255,255,255,0.8)');
  } else if (kind === 'reeds') {
    ctx.strokeStyle = '#5d8a5a';
    ctx.lineWidth = 2.4 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5 * s, y);
      ctx.quadraticCurveTo(x + i * 6 * s, y - 18 * s, x + i * 8 * s, y - 30 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6844';
    ctx.fillRect(x - 2 * s, y - 34 * s, 4 * s, 10 * s);
  } else if (kind === 'lily') {
    blob(ctx, x, y, 11 * s, '#4e8a5a');
    blob(ctx, x + 3 * s, y - 2 * s, 4 * s, '#e8a8c8');
  } else if (kind === 'crop') {
    ctx.strokeStyle = seed > 0.5 ? '#c9a83c' : '#7fae4e';
    ctx.lineWidth = 2.2 * s;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 6 * s, y);
      ctx.lineTo(x + i * 7 * s, y - 16 * s);
      ctx.stroke();
      blob(ctx, x + i * 7 * s, y - 18 * s, 3 * s, seed > 0.5 ? '#e0bc54' : '#9cc46e');
    }
  } else if (kind === 'shells') {
    blob(ctx, x, y, 4 * s, '#f2e2d0');
    blob(ctx, x + 8 * s, y + 3 * s, 3 * s, '#e8b8c8');
    blob(ctx, x - 7 * s, y + 4 * s, 3 * s, '#f5f0e6');
  } else if (kind === 'bones') {
    ctx.strokeStyle = '#efe6d4';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.arc(x, y - 4 * s, 13 * s, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y); ctx.lineTo(x + 16 * s, y - 2 * s);
    ctx.stroke();
  }
}

export function drawProp(ctx, p, t) {
  switch (p.kind) {
    case 'oak': drawOak(ctx, p.x, p.y, p.s, p.seed, t, false); break;
    case 'appleTree': drawOak(ctx, p.x, p.y, p.s, p.seed, t, true); break;
    case 'pine': drawPine(ctx, p.x, p.y, p.s, p.seed, t, false); break;
    case 'snowPine': drawPine(ctx, p.x, p.y, p.s, p.seed, t, true); break;
    case 'palm': drawPalm(ctx, p.x, p.y, p.s, p.seed, t); break;
    case 'rock': drawRock(ctx, p.x, p.y, p.s, p.seed); break;
    case 'cactus': drawCactus(ctx, p.x, p.y, p.s, p.seed); break;
    case 'deadTree': drawDeadTree(ctx, p.x, p.y, p.s, p.seed); break;
    default: drawSmallProp(ctx, p, t);
  }
}

// ---- Buildings ---------------------------------------------------------
function drawHouse(ctx, x, y, w, roof, t, night) {
  const hw = w * TILE, wallH = 44, roofH = 40;
  shadow(ctx, x, y, hw * 0.58, 14);
  ctx.fillStyle = '#f0e2c4';
  ctx.fillRect(x - hw / 2, y - wallH, hw, wallH);
  ctx.fillStyle = 'rgba(160,120,80,0.35)';
  ctx.fillRect(x - hw / 2, y - 8, hw, 8);
  // Timber framing.
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - hw / 2 + 2, y - wallH + 2, hw - 4, wallH - 4);
  ctx.beginPath();
  ctx.moveTo(x - hw / 2, y - wallH); ctx.lineTo(x, y - 6);
  ctx.moveTo(x + hw / 2, y - wallH); ctx.lineTo(x, y - 6);
  ctx.stroke();
  // Roof with a lit slope and a shadow slope.
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - hw / 2 - 12, y - wallH + 4);
  ctx.lineTo(x, y - wallH - roofH);
  ctx.lineTo(x + hw / 2 + 12, y - wallH + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - hw / 2 - 12, y - wallH + 4);
  ctx.lineTo(x, y - wallH - roofH);
  ctx.lineTo(x, y - wallH + 4);
  ctx.closePath();
  ctx.fill();
  // Chimney with drifting smoke.
  ctx.fillStyle = '#9a8a7a';
  ctx.fillRect(x + hw * 0.24, y - wallH - roofH + 8, 12, 24);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.22 + i / 3) % 1;
    ctx.fillStyle = `rgba(240,240,245,${0.35 * (1 - ph)})`;
    ctx.beginPath();
    ctx.arc(x + hw * 0.24 + 6 + ph * 16, y - wallH - roofH + 2 - ph * 34, 5 + ph * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Door and windows; windows glow after dusk.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 9, y - 30, 18, 30);
  blob(ctx, x + 5, y - 15, 2.4, '#e0bc54');
  const win = night > 0.35 ? '#ffca6a' : '#7fb2c9';
  ctx.fillStyle = win;
  ctx.fillRect(x - hw / 2 + 12, y - 34, 16, 16);
  ctx.fillRect(x + hw / 2 - 28, y - 34, 16, 16);
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - hw / 2 + 12, y - 34, 16, 16);
  ctx.strokeRect(x + hw / 2 - 28, y - 34, 16, 16);
  // Flower boxes.
  blob(ctx, x - hw / 2 + 16, y - 15, 4, '#c94f6a');
  blob(ctx, x - hw / 2 + 24, y - 15, 4, '#e88bb0');
  blob(ctx, x + hw / 2 - 24, y - 15, 4, '#c94f6a');
  blob(ctx, x + hw / 2 - 16, y - 15, 4, '#f2d06b');
}

function drawLighthouse(ctx, x, y, t, night) {
  shadow(ctx, x, y, 52, 15);
  // Tapered striped tower.
  for (let i = 0; i < 5; i++) {
    const y0 = y - i * 34, w0 = 34 - i * 3.4, w1 = 34 - (i + 1) * 3.4;
    ctx.fillStyle = i % 2 ? '#c94f4f' : '#f5efe2';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0);
    ctx.lineTo(x + w1, y0 - 34); ctx.lineTo(x - w1, y0 - 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(x - 8, y - 30, 16, 30);
  // Lamp room and cap.
  ctx.fillStyle = '#33414f';
  ctx.fillRect(x - 20, y - 196, 40, 10);
  const lampGlow = 0.35 + night * 0.65;
  ctx.fillStyle = `rgba(255,214,120,${lampGlow})`;
  ctx.fillRect(x - 14, y - 220, 28, 24);
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 14, y - 220, 28, 24);
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 220); ctx.lineTo(x, y - 246); ctx.lineTo(x + 20, y - 220);
  ctx.closePath();
  ctx.fill();
  // The turning beam, strongest at night.
  if (night > 0.12) {
    const a = t * 0.45;
    const grad = ctx.createRadialGradient(x, y - 208, 8, x, y - 208, 340);
    grad.addColorStop(0, `rgba(255,226,150,${0.5 * night})`);
    grad.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = grad;
    for (const dir of [a, a + Math.PI]) {
      ctx.beginPath();
      ctx.moveTo(x, y - 208);
      ctx.lineTo(x + Math.cos(dir - 0.09) * 340, y - 208 + Math.sin(dir - 0.09) * 340);
      ctx.lineTo(x + Math.cos(dir + 0.09) * 340, y - 208 + Math.sin(dir + 0.09) * 340);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWindmill(ctx, x, y, t, night) {
  shadow(ctx, x, y, 58, 16);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x - 40, y); ctx.lineTo(x - 24, y - 118);
  ctx.lineTo(x + 24, y - 118); ctx.lineTo(x + 40, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(160,120,80,0.3)';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x, y - 118); ctx.lineTo(x + 24, y - 118); ctx.lineTo(x + 40, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a3c';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 116); ctx.lineTo(x, y - 152); ctx.lineTo(x + 30, y - 116);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 9, y - 34, 18, 34);
  ctx.fillStyle = night > 0.35 ? '#ffca6a' : '#7fb2c9';
  ctx.fillRect(x - 8, y - 84, 16, 16);
  // Four lattice sails, turning with the vale wind.
  const hubY = y - 128;
  ctx.save();
  ctx.translate(x, hubY);
  ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86); ctx.stroke();
    ctx.fillStyle = 'rgba(245,239,226,0.92)';
    ctx.fillRect(3, -84, 26, 62);
    ctx.strokeStyle = 'rgba(138,104,68,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, -84, 26, 62);
    ctx.beginPath();
    ctx.moveTo(3, -63); ctx.lineTo(29, -63);
    ctx.moveTo(3, -42); ctx.lineTo(29, -42);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  blob(ctx, x, hubY, 8, '#5d4030');
}

function drawCastle(ctx, x, y, t, night) {
  const W = 13 * TILE;
  shadow(ctx, x, y + 30, W * 0.55, 26);
  // Curtain wall with crenellations and a gate arch.
  ctx.fillStyle = '#9a97a3';
  ctx.fillRect(x - W / 2, y - 66, W, 96);
  ctx.fillStyle = '#83808d';
  for (let i = 0; i < 13; i++) ctx.fillRect(x - W / 2 + i * TILE + 3, y - 82, 20, 18);
  ctx.fillStyle = 'rgba(70,68,82,0.35)';
  for (let i = 0; i < 26; i++) ctx.fillRect(x - W / 2 + (i % 13) * TILE + 6, y - 40 + Math.floor(i / 13) * 34, 18, 5);
  ctx.fillStyle = '#4a3a2c';
  ctx.beginPath();
  ctx.arc(x, y + 30, 30, Math.PI, 0);
  ctx.lineTo(x + 30, y + 30); ctx.lineTo(x - 30, y + 30);
  ctx.closePath();
  ctx.fill();
  // Corner towers with conical roofs and banners.
  for (const dx of [-W / 2 + 26, W / 2 - 26]) {
    ctx.fillStyle = '#a8a5b2';
    ctx.fillRect(x + dx - 30, y - 150, 60, 180);
    ctx.fillStyle = '#83808d';
    ctx.fillRect(x + dx + 8, y - 150, 22, 180);
    ctx.fillStyle = '#5d6e9e';
    ctx.beginPath();
    ctx.moveTo(x + dx - 40, y - 148); ctx.lineTo(x + dx, y - 212); ctx.lineTo(x + dx + 40, y - 148);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3a2c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + dx, y - 212); ctx.lineTo(x + dx, y - 238); ctx.stroke();
    const wave = Math.sin(t * 3 + dx) * 4;
    ctx.fillStyle = '#c94f6a';
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 238);
    ctx.lineTo(x + dx + 30, y - 231 + wave);
    ctx.lineTo(x + dx, y - 222);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#33414f';
    ctx.fillRect(x + dx - 6, y - 122, 12, 20);
  }
  // The keep behind the wall.
  ctx.fillStyle = '#b2afbc';
  ctx.fillRect(x - 74, y - 196, 148, 132);
  ctx.fillStyle = '#5d6e9e';
  ctx.beginPath();
  ctx.moveTo(x - 88, y - 194); ctx.lineTo(x, y - 262); ctx.lineTo(x + 88, y - 194);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#33414f';
  for (const dx of [-44, 0, 44]) ctx.fillRect(x + dx - 7, y - 168, 14, 24);
  ctx.fillStyle = '#c94f6a';
  ctx.fillRect(x - 16, y - 150, 32, 54);
  blob(ctx, x, y - 132, 8, '#f2d06b');
}

function drawShrine(ctx, x, y, t, lit, great) {
  const s = great ? 1.9 : 1;
  shadow(ctx, x, y, 30 * s, 10 * s);
  ctx.fillStyle = '#8d8a94';
  ctx.fillRect(x - 20 * s, y - 10 * s, 40 * s, 10 * s);
  ctx.fillRect(x - 14 * s, y - 20 * s, 28 * s, 12 * s);
  ctx.fillStyle = '#a8a5b2';
  ctx.fillRect(x - 6 * s, y - 64 * s, 12 * s, 46 * s);
  // Lantern cage.
  ctx.fillStyle = '#33414f';
  ctx.fillRect(x - 16 * s, y - 96 * s, 32 * s, 34 * s);
  const flicker = 0.85 + Math.sin(t * 7 + x) * 0.15;
  if (lit) {
    const grad = ctx.createRadialGradient(x, y - 79 * s, 2, x, y - 79 * s, 90 * s);
    grad.addColorStop(0, `rgba(255,214,120,${0.75 * flicker})`);
    grad.addColorStop(0.35, `rgba(255,170,70,${0.35 * flicker})`);
    grad.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 79 * s, 90 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.ellipse(x, y - 79 * s, 7 * s, 11 * s * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#5a6a78';
    ctx.fillRect(x - 11 * s, y - 91 * s, 22 * s, 24 * s);
    // A cold shrine still beckons: a slow ring of pale motes.
    for (let i = 0; i < 5; i++) {
      const a = t * 0.8 + (i / 5) * Math.PI * 2;
      blob(ctx, x + Math.cos(a) * 30 * s, y - 79 * s + Math.sin(a) * 12 * s, 2.6 * s, 'rgba(190,220,240,0.8)');
    }
  }
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y - 96 * s);
  ctx.lineTo(x, y - 118 * s);
  ctx.lineTo(x + 22 * s, y - 96 * s);
  ctx.closePath();
  ctx.fill();
  blob(ctx, x, y - 120 * s, 4 * s, '#e0bc54');
}

function drawStones(ctx, x, y, t) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const sx = x + Math.cos(a) * 3.1 * TILE;
    const sy = y + Math.sin(a) * 2.2 * TILE;
    const h = 58 + ((i * 37) % 30);
    shadow(ctx, sx, sy, 20, 7);
    ctx.fillStyle = i % 2 ? '#8d8a94' : '#9a97a3';
    ctx.beginPath();
    ctx.moveTo(sx - 15, sy);
    ctx.lineTo(sx - 11, sy - h);
    ctx.quadraticCurveTo(sx, sy - h - 10, sx + 12, sy - h + 4);
    ctx.lineTo(sx + 15, sy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,180,140,0.5)';
    ctx.fillRect(sx - 12, sy - 16, 24, 7);
  }
  // Rune-light drifting in the circle.
  for (let i = 0; i < 7; i++) {
    const a = t * 0.5 + i * 0.9;
    blob(ctx, x + Math.cos(a) * 60, y - 26 + Math.sin(t * 1.4 + i) * 12, 3, 'rgba(160,230,200,0.75)');
  }
}

function drawRuins(ctx, x, y, t) {
  shadow(ctx, x, y + 40, 170, 24, 0.16);
  ctx.fillStyle = '#b8b2a4';
  ctx.fillRect(x - 160, y + 26, 320, 16);
  const cols = [[-140, 92], [-92, 128], [-44, 64], [44, 118], [92, 80], [140, 104]];
  for (const [dx, h] of cols) {
    ctx.fillStyle = '#cfc8b8';
    ctx.fillRect(x + dx - 13, y + 26 - h, 26, h);
    ctx.fillStyle = 'rgba(120,110,90,0.45)';
    ctx.fillRect(x + dx + 4, y + 26 - h, 9, h);
    ctx.fillStyle = '#b8b2a4';
    ctx.fillRect(x + dx - 17, y + 18 - h, 34, 10);
    ctx.fillStyle = 'rgba(110,160,90,0.65)';
    ctx.fillRect(x + dx - 13, y + 6 - h, 26, 8);
  }
  // A fallen arch and a mossy altar.
  ctx.save();
  ctx.translate(x + 6, y + 18);
  ctx.rotate(0.5);
  ctx.fillStyle = '#cfc8b8';
  ctx.fillRect(-70, -12, 140, 24);
  ctx.restore();
  ctx.fillStyle = '#a8a294';
  ctx.fillRect(x - 30, y - 6, 60, 34);
  blob(ctx, x, y - 14, 7 + Math.sin(t * 2.4) * 1.5, 'rgba(255,200,110,0.9)');
}

function drawGiantTree(ctx, x, y, t) {
  shadow(ctx, x, y, 120, 30);
  ctx.strokeStyle = '#5d4030';
  ctx.lineCap = 'round';
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 10, y - 90, x + 6, y - 160);
  ctx.stroke();
  ctx.lineWidth = 20;
  for (const [dx, dy] of [[-110, -210], [110, -205], [-60, -255], [70, -260]]) {
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 155);
    ctx.quadraticCurveTo(x + dx * 0.5, y - 190, x + dx, y + dy);
    ctx.stroke();
  }
  const sway = Math.sin(t * 0.6) * 4;
  const puffs = [[0, -285, 105], [-105, -235, 72], [105, -230, 74], [-55, -320, 66], [60, -325, 64], [0, -225, 80]];
  const greens = ['#4e7d3a', '#5d8f42', '#6fa34e', '#86b85c'];
  puffs.forEach(([dx, dy, r], i) => blob(ctx, x + dx + sway, y + dy, r, greens[i % 4]));
  blob(ctx, x - 40 + sway, y - 330, 34, 'rgba(196,226,140,0.5)');
  // Lanterns the village hangs in her branches.
  for (let i = 0; i < 9; i++) {
    const lx = x - 130 + i * 32 + sway;
    const ly = y - 185 + Math.sin(i * 1.7) * 22;
    ctx.strokeStyle = 'rgba(90,70,50,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, ly - 26); ctx.lineTo(lx, ly); ctx.stroke();
    blob(ctx, lx, ly + 6, 6, '#ffca6a');
    blob(ctx, lx, ly + 6, 12, 'rgba(255,190,90,0.30)');
  }
  // A rope swing and a door in the trunk.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(x, y - 34, 20, Math.PI, 0);
  ctx.lineTo(x + 20, y); ctx.lineTo(x - 20, y);
  ctx.closePath();
  ctx.fill();
}

function drawDock(ctx, x, y, w, h) {
  const horiz = w > h;
  ctx.fillStyle = '#9a7a52';
  ctx.fillRect(x - (w * TILE) / 2, y - (h * TILE) / 2, w * TILE, h * TILE);
  ctx.strokeStyle = 'rgba(90,64,40,0.7)';
  ctx.lineWidth = 2;
  const n = Math.floor(horiz ? w * 2 : h * 2);
  for (let i = 1; i < n; i++) {
    ctx.beginPath();
    if (horiz) { const px = x - (w * TILE) / 2 + (i * TILE) / 2; ctx.moveTo(px, y - (h * TILE) / 2); ctx.lineTo(px, y + (h * TILE) / 2); }
    else { const py = y - (h * TILE) / 2 + (i * TILE) / 2; ctx.moveTo(x - (w * TILE) / 2, py); ctx.lineTo(x + (w * TILE) / 2, py); }
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5c3c';
  for (const [dx, dy] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
    blob(ctx, x + dx * w * TILE, y + dy * h * TILE, 6, '#7a5c3c');
  }
}

function drawStall(ctx, x, y, roof) {
  shadow(ctx, x, y, 42, 12);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(x - 34, y - 26, 68, 26);
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(x - 34, y - 26, 68, 7);
  for (let i = 0; i < 5; i++) blob(ctx, x - 24 + i * 12, y - 30, 6, ['#d94f3d', '#e0a83c', '#7fae4e', '#c94f6a', '#f2d06b'][i]);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 36, y); ctx.lineTo(x - 36, y - 52);
  ctx.moveTo(x + 36, y); ctx.lineTo(x + 36, y - 52);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f5efe2' : roof;
    ctx.beginPath();
    ctx.moveTo(x - 44 + i * 15, y - 50);
    ctx.lineTo(x - 29 + i * 15, y - 50);
    ctx.lineTo(x - 22 + i * 15, y - 72);
    ctx.lineTo(x - 37 + i * 15, y - 72);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWell(ctx, x, y) {
  shadow(ctx, x, y, 30, 10);
  ctx.fillStyle = '#9a97a3';
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 26, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a4a5e';
  ctx.beginPath();
  ctx.ellipse(x, y - 11, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 6); ctx.lineTo(x - 24, y - 52);
  ctx.moveTo(x + 24, y - 6); ctx.lineTo(x + 24, y - 52);
  ctx.moveTo(x - 24, y - 48); ctx.lineTo(x + 24, y - 48);
  ctx.stroke();
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(x - 32, y - 50); ctx.lineTo(x, y - 72); ctx.lineTo(x + 32, y - 50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3a2c';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x, y - 30); ctx.stroke();
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(x - 7, y - 30, 14, 11);
}

function drawTent(ctx, x, y, roof) {
  shadow(ctx, x, y, 52, 14);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 52, y); ctx.lineTo(x, y - 64); ctx.lineTo(x + 52, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(x - 52, y); ctx.lineTo(x, y - 64); ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3a2c';
  ctx.beginPath();
  ctx.moveTo(x - 14, y); ctx.lineTo(x, y - 38); ctx.lineTo(x + 14, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.lineTo(x, y - 80); ctx.stroke();
  blob(ctx, x, y - 83, 4, '#f2d06b');
}

function drawWreck(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.16 + Math.sin(t * 0.8) * 0.012);
  shadow(ctx, 0, 16, 84, 16, 0.18);
  ctx.fillStyle = '#7a5c44';
  ctx.beginPath();
  ctx.moveTo(-86, 0); ctx.quadraticCurveTo(0, 34, 92, -12);
  ctx.lineTo(70, -26); ctx.quadraticCurveTo(0, 4, -70, -20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-20, -118); ctx.stroke();
  ctx.fillStyle = 'rgba(245,239,226,0.85)';
  ctx.beginPath();
  ctx.moveTo(-20, -116); ctx.lineTo(38, -88); ctx.lineTo(-14, -58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// One entry point: draw a building at pixel (x, y), its base centre.
// `lit` says whether its lantern burns; `night` is 0..1 darkness.
export function drawBuilding(ctx, b, x, y, t, night, lit) {
  switch (b.kind) {
    case 'house': case 'barn': drawHouse(ctx, x, y, b.w, b.roof || '#b5533c', t, night); break;
    case 'lighthouse': drawLighthouse(ctx, x, y, t, night); break;
    case 'windmill': drawWindmill(ctx, x, y, t, night); break;
    case 'castle': drawCastle(ctx, x, y, t, night); break;
    case 'shrine': drawShrine(ctx, x, y, t, lit, false); break;
    case 'greatLantern': drawShrine(ctx, x, y, t, lit, true); break;
    case 'stones': drawStones(ctx, x, y, t); break;
    case 'ruins': drawRuins(ctx, x, y, t); break;
    case 'giantTree': drawGiantTree(ctx, x, y, t); break;
    case 'dock': drawDock(ctx, x, y, b.w, b.h); break;
    case 'stall': drawStall(ctx, x, y, b.roof || '#c94f4f'); break;
    case 'well': drawWell(ctx, x, y); break;
    case 'tent': drawTent(ctx, x, y, b.roof || '#c96f3d'); break;
    case 'wreck': drawWreck(ctx, x, y, t); break;
  }
}
