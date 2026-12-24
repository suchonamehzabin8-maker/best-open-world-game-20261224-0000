// map.js — the parchment map of Lanternmere (M), the bearer's journal
// (J), and the title, pause and completion screens. The map matches
// the painted terrain exactly, because it is the same canvas.

import { TILE, WORLD_W, WORLD_H, PLACES, LANTERNS } from './config.js';
import { roundRect } from './render.js';
import { panel, wrapText, INK, BRASS, formatHour } from './hud.js';
import { currentStage, RELICS } from './quests.js';
import { CONTROLS } from './input.js';
import { clamp } from './random.js';

// Where the map sits on screen; main.js uses this to turn clicks into
// world positions for fast travel.
export function mapLayout(view) {
  const margin = 46;
  const availW = view.w - margin * 2, availH = view.h - margin * 2 - 54;
  const aspect = WORLD_W / WORLD_H;
  let w = availW, h = w / aspect;
  if (h > availH) { h = availH; w = h * aspect; }
  return { x: view.w / 2 - w / 2, y: margin + 40, w, h };
}

export function mapToWorld(layout, sx, sy) {
  return {
    x: ((sx - layout.x) / layout.w) * WORLD_W * TILE,
    y: ((sy - layout.y) / layout.h) * WORLD_H * TILE,
  };
}

function dimBackground(ctx, view, alpha = 0.55) {
  ctx.fillStyle = `rgba(13,21,38,${alpha})`;
  ctx.fillRect(0, 0, view.w, view.h);
}

export function drawFullMap(ctx, G, view) {
  dimBackground(ctx, view, 0.62);
  const L = mapLayout(view);
  // Parchment sheet with a deckled double border.
  ctx.fillStyle = '#e9d9ae';
  roundRect(ctx, L.x - 18, L.y - 58, L.w + 36, L.h + 92, 14);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  roundRect(ctx, L.x - 18, L.y - 58, L.w + 36, L.h + 92, 14);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  roundRect(ctx, L.x - 11, L.y - 51, L.w + 22, L.h + 78, 10);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦  Lanternmere  ✦', view.w / 2, L.y - 18);
  ctx.textAlign = 'left';

  ctx.save();
  roundRect(ctx, L.x, L.y, L.w, L.h, 8);
  ctx.clip();
  ctx.drawImage(G.terrain, L.x, L.y, L.w, L.h);
  // A warm wash so it reads as ink on parchment, not a photograph.
  ctx.fillStyle = 'rgba(240,220,170,0.16)';
  ctx.fillRect(L.x, L.y, L.w, L.h);
  const toMap = (wx, wy) => ({
    x: L.x + (wx / (WORLD_W * TILE)) * L.w,
    y: L.y + (wy / (WORLD_H * TILE)) * L.h,
  });
  // The route: gold dashes to the objective, blue to your waypoint.
  const route = (pt, color) => {
    if (!pt) return;
    const a = toMap(G.player.x, G.player.y), b = toMap(pt.x, pt.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -G.time * 30;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    // A gentle bow, like a route inked by hand.
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.08;
    ctx.quadraticCurveTo(mx, my, b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  route(G.waypoint, 'rgba(50,140,200,0.9)');
  if (G.questStage < 13) route(G.objective, 'rgba(200,130,30,0.95)');

  // Place labels; undiscovered places stay faint questions.
  ctx.textAlign = 'center';
  const labelShift = { village: [-34, 6], harbor: [42, 4], lighthouse: [-26, -6], farm: [16, 10] };
  for (const [id, place] of Object.entries(PLACES)) {
    const dot = toMap(place.x * TILE, place.y * TILE);
    const shift = labelShift[id] || [0, 0];
    const m = { x: dot.x + shift[0], y: dot.y + shift[1] };
    const known = G.discovered.has(id);
    ctx.fillStyle = known ? 'rgba(34,48,60,0.92)' : 'rgba(34,48,60,0.38)';
    ctx.beginPath(); ctx.arc(dot.x, dot.y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = known ? '600 15px Georgia, serif' : 'italic 14px Georgia, serif';
    ctx.fillStyle = 'rgba(243,229,195,0.75)';
    const label = known ? place.name : '?';
    const tw = ctx.measureText(label).width;
    ctx.fillRect(m.x - tw / 2 - 4, m.y - 24, tw + 8, 19);
    ctx.fillStyle = known ? INK : 'rgba(34,48,60,0.45)';
    ctx.fillText(label, m.x, m.y - 10);
  }
  // Relic markers while that chapter lasts.
  if (currentStage(G).id === 'relics') {
    for (const r of RELICS) {
      if (G.relicsTaken.has(r.id)) continue;
      const m = toMap(r.x, r.y);
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y - 11); ctx.lineTo(m.x + 7, m.y);
      ctx.lineTo(m.x, m.y + 11); ctx.lineTo(m.x - 7, m.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a4a1e';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  // Lantern shrines: lit ones are fast-travel doors.
  for (const l of LANTERNS) {
    const m = toMap(l.x * TILE, l.y * TILE);
    const lit = G.lit.has(l.id);
    if (lit) {
      const glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 26);
      glow.addColorStop(0, 'rgba(255,200,100,0.8)');
      glow.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(m.x, m.y, 26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#33414f';
    ctx.fillRect(m.x - 6, m.y - 8, 12, 15);
    ctx.fillStyle = lit ? '#ffca6a' : '#7a8a98';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, 3.4, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.moveTo(m.x - 8, m.y - 8); ctx.lineTo(m.x, m.y - 15); ctx.lineTo(m.x + 8, m.y - 8);
    ctx.closePath(); ctx.fill();
  }
  // Objective diamond and the bearer.
  if (G.objective && G.questStage < 13) {
    const m = toMap(G.objective.x, G.objective.y);
    const pulse = 1 + Math.sin(G.time * 4) * 0.2;
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 13 * pulse); ctx.lineTo(m.x + 9 * pulse, m.y);
    ctx.lineTo(m.x, m.y + 13 * pulse); ctx.lineTo(m.x - 9 * pulse, m.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5c1e';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  const pm = toMap(G.player.x, G.player.y);
  ctx.save();
  ctx.translate(pm.x, pm.y);
  ctx.rotate(G.player.angle);
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f3e5c3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.textAlign = 'left';

  // Compass rose, top-right of the sheet.
  const rx = L.x + L.w - 44, ry = L.y + 56;
  ctx.strokeStyle = 'rgba(122,92,52,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(rx, ry, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 ? 17 : 28;
    ctx.fillStyle = i % 2 ? 'rgba(176,138,62,0.75)' : '#8a5c1e';
    ctx.beginPath();
    ctx.moveTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len);
    ctx.lineTo(rx + Math.cos(a + 0.32) * 7, ry + Math.sin(a + 0.32) * 7);
    ctx.lineTo(rx + Math.cos(a - 0.32) * 7, ry + Math.sin(a - 0.32) * 7);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', rx, ry - 38);
  ctx.textAlign = 'left';

  // Legend and instructions under the sheet.
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = INK;
  const legendY = L.y + L.h + 26;
  ctx.fillText('◆ your task', L.x + 6, legendY);
  ctx.fillStyle = '#b08a3e';
  ctx.fillText('✦ lit lantern — click to travel', L.x + L.w * 0.20, legendY);
  ctx.fillStyle = '#7a6a4c';
  ctx.fillText('Click elsewhere: waypoint · M / Esc: close', L.x + L.w * 0.58, legendY);
}

export function drawJournal(ctx, G, view) {
  dimBackground(ctx, view, 0.6);
  const w = Math.min(920, view.w - 90), h = Math.min(620, view.h - 90);
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(176,138,62,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(view.w / 2, y + 26);
  ctx.lineTo(view.w / 2, y + h - 26);
  ctx.stroke();
  const stage = currentStage(G);
  ctx.fillStyle = INK;
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('Bearer’s Journal', x + 36, y + 52);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  ctx.fillText(`${G.regionName} · ${formatHour(G.hour)} · day ${G.day}`, x + 36, y + 78);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(stage.title, x + 36, y + 120);
  ctx.font = '17px Georgia, serif';
  wrapText(ctx, stage.task, w / 2 - 70).forEach((l, i) => ctx.fillText(l, x + 36, y + 150 + i * 24));
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#5d4a2c';
  wrapText(ctx, stage.hint, w / 2 - 70).forEach((l, i) => ctx.fillText(l, x + 36, y + 212 + i * 23));
  // The seven lanterns, checked off as they catch.
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('The Seven Lanterns', x + 36, y + 316);
  ctx.font = '16px Georgia, serif';
  LANTERNS.forEach((l, i) => {
    const lit = G.lit.has(l.id);
    ctx.fillStyle = lit ? '#9a6a1e' : 'rgba(34,48,60,0.5)';
    ctx.fillText(`${lit ? '✦' : '·'}  ${l.name}${lit ? ' — burning' : ''}`, x + 44, y + 346 + i * 25);
  });
  // Right page: discoveries and tallies.
  const rx = view.w / 2 + 36;
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Discoveries  ${G.discovered.size} / ${Object.keys(PLACES).length}`, rx, y + 120);
  ctx.font = '16px Georgia, serif';
  Object.entries(PLACES).forEach(([id, place], i) => {
    const known = G.discovered.has(id);
    ctx.fillStyle = known ? INK : 'rgba(34,48,60,0.42)';
    const col = i < 8 ? 0 : 1;
    const row = i % 8;
    ctx.fillText(known ? `✦ ${place.name}` : '·  — — —', rx + col * (w / 4 - 16), y + 150 + row * 25);
  });
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('Tallies', rx, y + 380);
  ctx.font = '16px Georgia, serif';
  const mins = Math.floor(G.playTime / 60), secs = Math.floor(G.playTime % 60);
  const tallies = [
    `Ember shards gathered: ${G.inv.shards} of 24`,
    `Relics recovered: ${G.relicsTaken.size} of 3`,
    `Apples in satchel: ${G.inv.apples}`,
    `Time on the road: ${mins}m ${String(secs).padStart(2, '0')}s`,
    `Distance crossed: ${(G.stats.distance / TILE).toFixed(0)} paces`,
    `By boat: ${(G.stats.boatDistance / TILE).toFixed(0)} · by cart: ${(G.stats.cartDistance / TILE).toFixed(0)}`,
  ];
  tallies.forEach((l, i) => ctx.fillText(l, rx, y + 410 + i * 25));
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  ctx.fillText('J or Esc to close the journal', x + 36, y + h - 24);
}

// ---- Title, pause and completion ---------------------------------------
// Button rectangles are shared with main.js for mouse handling.
export function titleButtons(view) {
  const bw = 320, bh = 56;
  const x = view.w / 2 - bw / 2;
  return [
    { id: 'begin', label: '✦  Begin the Errand', x, y: view.h * 0.60, w: bw, h: bh },
    { id: 'how', label: 'How to Play', x, y: view.h * 0.60 + bh + 16, w: bw, h: bh },
  ];
}

export function pauseButtons(view) {
  const bw = 300, bh = 52;
  const x = view.w / 2 - bw / 2;
  const top = view.h / 2 - 40;
  return [
    { id: 'resume', label: 'Resume the Road', x, y: top, w: bw, h: bh },
    { id: 'sound', label: 'Sound: On / Off  (N)', x, y: top + bh + 14, w: bw, h: bh },
    { id: 'restart', label: 'Begin Anew', x, y: top + (bh + 14) * 2, w: bw, h: bh },
  ];
}

export function completeButtons(view) {
  const bw = 320, bh = 54;
  const x = view.w / 2 - bw / 2;
  return [
    { id: 'roam', label: 'Keep Roaming the Vale', x, y: view.h * 0.74, w: bw, h: bh },
    { id: 'again', label: 'Begin Anew', x, y: view.h * 0.74 + bh + 14, w: bw, h: bh },
  ];
}

function drawButton(ctx, b, hovered) {
  ctx.fillStyle = 'rgba(20,30,40,0.35)';
  roundRect(ctx, b.x + 3, b.y + 5, b.w, b.h, 14);
  ctx.fill();
  ctx.fillStyle = hovered ? '#ffe9b0' : 'rgba(243,229,195,0.96)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.4;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 7);
  ctx.textAlign = 'left';
}

const inRect = (mx, my, r) => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;

export function drawTitle(ctx, G, view, mouse) {
  // A dusk wash over the living vale behind the title.
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(20,32,64,0.42)');
  grad.addColorStop(0.55, 'rgba(60,40,70,0.18)');
  grad.addColorStop(1, 'rgba(16,26,44,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,233,176,0.95)';
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillText('an open vale of roads, sails and lantern-light', view.w / 2, view.h * 0.17);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 104px Georgia, serif';
  ctx.fillText('LANTERNMERE', view.w / 2, view.h * 0.17 + 104);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // A row of seven lanterns, the errand in miniature.
  for (let i = 0; i < 7; i++) {
    const lx = view.w / 2 + (i - 3) * 54;
    const ly = view.h * 0.17 + 148 + Math.sin(G.time * 2 + i * 1.3) * 4;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
    glow.addColorStop(0, 'rgba(255,205,105,0.75)');
    glow.addColorStop(1, 'rgba(255,205,105,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33414f';
    ctx.fillRect(lx - 8, ly - 11, 16, 22);
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.6, 7.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly - 11); ctx.lineTo(lx, ly - 20); ctx.lineTo(lx + 11, ly - 11);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,246,221,0.96)';
  ctx.font = '20px Georgia, serif';
  const blurb = [
    'The seven lanterns of the vale have gone dark, and the roads are forgetting themselves.',
    'Cross the island on foot, by sailboat and by wind-cart. Light them all, bearer.',
  ];
  blurb.forEach((l, i) => ctx.fillText(l, view.w / 2, view.h * 0.17 + 206 + i * 29));
  ctx.textAlign = 'left';
  for (const b of titleButtons(view)) drawButton(ctx, b, inRect(mouse.x, mouse.y, b));
  if (G.showHow) {
    const w = 560, h = 44 + CONTROLS.length * 27;
    const x = view.w / 2 - w / 2, y = view.h - h - 26;
    panel(ctx, x, y, w, h, 16);
    ctx.fillStyle = INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText('How to Play', x + 30, y + 36);
    ctx.font = '16px Georgia, serif';
    CONTROLS.forEach(([key, what], i) => {
      ctx.font = '700 15px Georgia, serif';
      ctx.fillStyle = '#8a5c1e';
      ctx.fillText(key, x + 30, y + 66 + i * 27);
      ctx.font = '16px Georgia, serif';
      ctx.fillStyle = INK;
      ctx.fillText(what, x + 212, y + 66 + i * 27);
    });
  } else {
    ctx.fillStyle = 'rgba(255,246,221,0.85)';
    ctx.font = '600 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD walk · Shift run · E talk & light · F boat & cart · M map · J journal',
      view.w / 2, view.h - 30);
    ctx.textAlign = 'left';
  }
}

export function drawPause(ctx, G, view, mouse) {
  dimBackground(ctx, view, 0.58);
  const w = 520, h = 470;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h, 18);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('Resting by the Road', view.w / 2, y + 66);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  ctx.fillText(`${currentStage(G).title} · ${G.lit.size} of 7 lanterns burning`, view.w / 2, y + 96);
  ctx.textAlign = 'left';
  for (const b of pauseButtons(view)) drawButton(ctx, b, inRect(mouse.x, mouse.y, b));
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = INK;
  const lines = CONTROLS.slice(0, 6).map(([k, v]) => `${k} — ${v}`);
  lines.forEach((l, i) => ctx.fillText(l, x + 56, y + h - 108 + i * 21));
}

export function completionGrade(G) {
  const score = G.inv.shards * 2 + G.discovered.size * 2 + G.relicsTaken.size * 4 +
    Math.max(0, 30 - Math.floor(G.playTime / 60));
  if (score >= 95) return { grade: 'S', title: 'Lantern-keeper of Legend' };
  if (score >= 75) return { grade: 'A', title: 'Warden of the Vale' };
  if (score >= 55) return { grade: 'B', title: 'Trusted Bearer' };
  if (score >= 38) return { grade: 'C', title: 'Bearer of Lanternmere' };
  return { grade: 'D', title: 'Bearer, Barely Singed' };
}

export function drawComplete(ctx, G, view, mouse) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(24,36,72,0.55)');
  grad.addColorStop(1, 'rgba(70,44,60,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  // Fireworks of lantern-sparks over Thornkeep.
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2;
    const r = ((G.time * 90 + i * 37) % 300);
    const sx = view.w / 2 + Math.cos(a + Math.floor(G.time)) * r * 1.7;
    const sy = view.h * 0.30 + Math.sin(a + Math.floor(G.time)) * r * 0.62;
    ctx.fillStyle = `rgba(255,${190 + (i % 4) * 14},110,${clamp(1 - r / 300, 0, 1) * 0.85})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6dd';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillText('the Great Lantern burns, and every road remembers itself', view.w / 2, view.h * 0.16);
  ctx.font = '700 76px Georgia, serif';
  ctx.fillText('LANTERNMERE, LIT', view.w / 2, view.h * 0.16 + 82);
  ctx.shadowBlur = 0;
  const { grade, title } = completionGrade(G);
  const w = 620, h = 252;
  const x = view.w / 2 - w / 2, y = view.h * 0.16 + 118;
  panel(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.arc(x + 92, y + 92, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + 92, y + 92, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText(grade, x + 92, y + 114);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(title, x + 176, y + 62);
  const mins = Math.floor(G.playTime / 60), secs = Math.floor(G.playTime % 60);
  ctx.font = '18px Georgia, serif';
  const stats = [
    `Time on the road: ${mins}m ${String(secs).padStart(2, '0')}s over ${G.day} day${G.day > 1 ? 's' : ''}`,
    `Ember shards: ${G.inv.shards} of 24 · Relics: ${G.relicsTaken.size} of 3`,
    `Places discovered: ${G.discovered.size} of ${Object.keys(PLACES).length}`,
    `Crossed ${(G.stats.distance / TILE).toFixed(0)} paces — ${(G.stats.boatDistance / TILE).toFixed(0)} by sail, ${(G.stats.cartDistance / TILE).toFixed(0)} by cart`,
  ];
  stats.forEach((l, i) => ctx.fillText(l, x + 176, y + 98 + i * 30));
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  ctx.fillText('Maera will pretend she never doubted you. She doubted you beautifully.',
    x + 40, y + h - 28);
  for (const b of completeButtons(view)) drawButton(ctx, b, inRect(mouse.x, mouse.y, b));
}
