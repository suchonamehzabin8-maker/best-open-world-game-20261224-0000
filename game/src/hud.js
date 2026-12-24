// hud.js — everything the bearer reads while walking: the quest
// tracker, compass, minimap with its dashed route, hearts and stamina,
// the satchel, toasts, dialogue and the interact prompt. Parchment,
// brass and ink, to match the vale's storybook temper.

import { TILE, WORLD_W, WORLD_H, LANTERNS } from './config.js';
import { roundRect } from './render.js';
import { currentStage } from './quests.js';
import { clamp } from './random.js';

const INK = '#22303c';
const PARCH = 'rgba(243,229,195,0.94)';
const BRASS = '#b08a3e';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(20,30,40,0.28)';
  roundRect(ctx, x + 3, y + 5, w, h, r);
  ctx.fill();
  ctx.fillStyle = PARCH;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r - 1);
  ctx.stroke();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// The quest tracker, top-left: chapter, task, distance to the beacon.
function drawQuestTracker(ctx, G) {
  const stage = currentStage(G);
  const distTiles = G.objective
    ? Math.round(Math.hypot(G.objective.x - G.player.x, G.objective.y - G.player.y) / TILE)
    : 0;
  ctx.font = '600 17px Georgia, serif';
  const titleW = ctx.measureText(stage.title).width;
  ctx.font = '15px Georgia, serif';
  const taskLines = wrapText(ctx, stage.task, 292);
  const w = Math.max(332, titleW + 132);
  const h = 52 + taskLines.length * 20;
  panel(ctx, 18, 18, w, h);
  // Lantern glyph.
  ctx.fillStyle = '#33414f';
  ctx.fillRect(34, 36, 17, 22);
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.ellipse(42.5, 47, 4.6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(31, 36); ctx.lineTo(42.5, 27); ctx.lineTo(54, 36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(stage.title, 62, 44);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  ctx.fillText(`Lanterns lit ${G.lit.size} / 7`, 62, 63);
  ctx.fillStyle = INK;
  ctx.font = '15px Georgia, serif';
  taskLines.forEach((line, i) => ctx.fillText(line, 34, 86 + i * 20));
  if (G.questStage < 13) {
    ctx.font = '600 14px Georgia, serif';
    ctx.fillStyle = '#9a6a1e';
    const label = `◆ ${distTiles} paces`;
    ctx.fillText(label, 18 + w - ctx.measureText(label).width - 16, 44);
  }
}

// Compass strip: cardinals slide with your facing; the gold diamond is
// the objective's bearing, the blue tick your waypoint.
function drawCompass(ctx, G, view) {
  const w = 380, x = view.w / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 40, 20);
  const facing = G.player.angle;   // radians, 0 = east, -PI/2 = north
  const bearingTo = (pt) => Math.atan2(pt.y - G.player.y, pt.x - G.player.x);
  const offsetFor = (angle) => {
    let d = angle - facing;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return (d / (Math.PI * 0.75)) * (w / 2);
  };
  ctx.save();
  roundRect(ctx, x + 4, y + 3, w - 8, 34, 17);
  ctx.clip();
  const cardinals = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI],
    ['NE', -Math.PI / 4], ['SE', Math.PI / 4], ['SW', Math.PI * 0.75], ['NW', -Math.PI * 0.75]];
  ctx.textAlign = 'center';
  for (const [label, angle] of cardinals) {
    const off = offsetFor(angle);
    if (Math.abs(off) > w / 2 - 14) continue;
    ctx.fillStyle = label.length === 1 ? INK : '#8a7a5c';
    ctx.font = label.length === 1 ? '700 17px Georgia, serif' : '600 12px Georgia, serif';
    ctx.fillText(label, view.w / 2 + off, y + 27);
  }
  if (G.waypoint) {
    const off = clamp(offsetFor(bearingTo(G.waypoint)), -w / 2 + 16, w / 2 - 16);
    ctx.fillStyle = '#3f9ec9';
    ctx.beginPath();
    ctx.moveTo(view.w / 2 + off, y + 6);
    ctx.lineTo(view.w / 2 + off + 6, y + 14);
    ctx.lineTo(view.w / 2 + off - 6, y + 14);
    ctx.closePath(); ctx.fill();
  }
  if (G.objective && G.questStage < 13) {
    const off = clamp(offsetFor(bearingTo(G.objective)), -w / 2 + 16, w / 2 - 16);
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath();
    ctx.moveTo(view.w / 2 + off, y + 5);
    ctx.lineTo(view.w / 2 + off + 7, y + 13);
    ctx.lineTo(view.w / 2 + off, y + 21);
    ctx.lineTo(view.w / 2 + off - 7, y + 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath();
    ctx.moveTo(view.w / 2 + off, y + 9);
    ctx.lineTo(view.w / 2 + off + 3.5, y + 13);
    ctx.lineTo(view.w / 2 + off, y + 17);
    ctx.lineTo(view.w / 2 + off - 3.5, y + 13);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'left';
  // Centre needle.
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(view.w / 2 - 6, y + 2);
  ctx.lineTo(view.w / 2 + 6, y + 2);
  ctx.lineTo(view.w / 2, y + 11);
  ctx.closePath(); ctx.fill();
}

// The minimap: a brass-rimmed circle of the painted terrain, the route
// dashed in gold, lanterns and places marked, you at its heart.
function drawMinimap(ctx, G, view) {
  const R = 96;
  const cx = view.w - R - 20, cy = R + 20;
  const spanTiles = 54;                       // world width shown
  const spanPx = spanTiles * TILE;
  const scale = (R * 2) / spanPx;
  ctx.fillStyle = 'rgba(20,30,40,0.3)';
  ctx.beginPath(); ctx.arc(cx + 3, cy + 5, R + 5, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const srcScale = 10 / TILE;                 // terrain canvas px per world px
  ctx.drawImage(G.terrain,
    (G.player.x - spanPx / 2) * srcScale, (G.player.y - spanPx / 2) * srcScale,
    spanPx * srcScale, spanPx * srcScale,
    cx - R, cy - R, R * 2, R * 2);
  const toMap = (pt) => ({
    x: cx + (pt.x - G.player.x) * scale,
    y: cy + (pt.y - G.player.y) * scale,
  });
  // Route to the objective, dashed gold; to the waypoint, dashed blue.
  const route = (pt, color) => {
    if (!pt) return;
    const m = toMap(pt);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -G.time * 26;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  route(G.waypoint, 'rgba(90,190,230,0.9)');
  if (G.questStage < 13) route(G.objective, 'rgba(255,190,80,0.95)');
  // Lanterns: lit burn gold, dark wait grey.
  for (const l of LANTERNS) {
    const m = toMap({ x: l.x * TILE, y: l.y * TILE });
    if (Math.hypot(m.x - cx, m.y - cy) > R - 8) continue;
    ctx.fillStyle = G.lit.has(l.id) ? '#ffca6a' : 'rgba(70,84,98,0.9)';
    ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#33414f';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.stroke();
  }
  // Objective diamond, clamped to the rim when far.
  if (G.objective && G.questStage < 13) {
    let m = toMap(G.objective);
    const d = Math.hypot(m.x - cx, m.y - cy);
    if (d > R - 14) {
      m = { x: cx + ((m.x - cx) / d) * (R - 14), y: cy + ((m.y - cy) / d) * (R - 14) };
    }
    const pulse = 1 + Math.sin(G.time * 4) * 0.18;
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 9 * pulse); ctx.lineTo(m.x + 6.5 * pulse, m.y);
    ctx.lineTo(m.x, m.y + 9 * pulse); ctx.lineTo(m.x - 6.5 * pulse, m.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5c1e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // The bearer, a teal arrow turned the way they face.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(G.player.angle);
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3.5, 0); ctx.lineTo(-7, 7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f3e5c3';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Brass rim and north mark.
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(34,48,60,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PARCH;
  ctx.beginPath(); ctx.arc(cx, cy - R - 2, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy - R - 2, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - R + 3);
  ctx.textAlign = 'left';
  // Region and hour beneath the map.
  const label = `${G.regionName} · ${formatHour(G.hour)}`;
  ctx.font = '600 14px Georgia, serif';
  const lw = ctx.measureText(label).width + 26;
  panel(ctx, cx - lw / 2, cy + R + 14, lw, 30, 15);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + R + 34);
  ctx.textAlign = 'left';
}

export function formatHour(hour) {
  const hh = Math.floor(hour) % 24;
  const mm = Math.floor((hour % 1) * 60);
  const suffix = hh < 12 ? 'am' : 'pm';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

// Hearts, stamina and the satchel, bottom-left.
function drawVitals(ctx, G, view) {
  const x = 20, y = view.h - 96;
  panel(ctx, x, y, 252, 78);
  for (let i = 0; i < 5; i++) {
    const hx = x + 30 + i * 34, hy = y + 26;
    const filled = G.player.health >= (i + 1) * 20;
    const half = !filled && G.player.health >= i * 20 + 10;
    ctx.fillStyle = filled ? '#d94f5e' : half ? '#e88a96' : 'rgba(120,110,100,0.4)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 15, hy - 4, hx - 8, hy - 15, hx, hy - 6);
    ctx.bezierCurveTo(hx + 8, hy - 15, hx + 15, hy - 4, hx, hy + 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,50,0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Stamina: a green ribbon that flashes when spent.
  const sw = 214;
  ctx.fillStyle = 'rgba(90,80,60,0.35)';
  roundRect(ctx, x + 19, y + 44, sw, 13, 6);
  ctx.fill();
  const frac = clamp(G.player.stamina / 100, 0, 1);
  ctx.fillStyle = G.player.exhausted && Math.sin(G.time * 10) > 0 ? '#d94f5e' : '#6fa34e';
  if (frac > 0.01) {
    roundRect(ctx, x + 19, y + 44, sw * frac, 13, 6);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText(G.riding === 'boat' ? 'Sailing the Petrel’s Sister'
    : G.riding === 'cart' ? 'Riding the wind-cart'
    : 'Bearer of the Keeper’s Lantern', x + 19, y + 72);
}

// Satchel contents, bottom-centre: apples, shards, relics, charms.
function drawSatchel(ctx, G, view) {
  const items = [
    { icon: 'apple', label: `× ${G.inv.apples}`, hint: 'Q' },
    { icon: 'shard', label: `${G.inv.shards} / 24`, hint: '' },
    { icon: 'relic', label: `${G.relicsTaken.size} / 3`, hint: '' },
  ];
  if (G.flags.boatUnlocked) items.push({ icon: 'boat', label: 'Boat', hint: 'F' });
  if (G.flags.waterskin) items.push({ icon: 'water', label: 'Waterskin', hint: '' });
  if (G.flags.fenCharm) items.push({ icon: 'charm', label: 'Fen charm', hint: '' });
  const slotW = 86, w = items.length * slotW + 16, h = 62;
  const x = view.w / 2 - w / 2, y = view.h - h - 16;
  panel(ctx, x, y, w, h, 14);
  items.forEach((item, i) => {
    const cx = x + 16 + i * slotW + slotW / 2 - 8;
    const cy = y + 24;
    if (item.icon === 'apple') {
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.arc(cx, cy + 3, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx + 3, cy - 14); ctx.stroke();
      ctx.fillStyle = '#6fa34e';
      ctx.beginPath(); ctx.ellipse(cx + 8, cy - 11, 6, 3.4, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (item.icon === 'shard' || item.icon === 'relic') {
      ctx.fillStyle = item.icon === 'shard' ? '#ffb84d' : '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14); ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 14); ctx.lineTo(cx - 9, cy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7); ctx.lineTo(cx + 4.5, cy);
      ctx.lineTo(cx, cy + 7); ctx.lineTo(cx - 4.5, cy);
      ctx.closePath(); ctx.fill();
    } else if (item.icon === 'boat') {
      ctx.fillStyle = '#8a5a3c';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 6); ctx.lineTo(cx + 16, cy + 6);
      ctx.lineTo(cx + 10, cy + 14); ctx.lineTo(cx - 10, cy + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f7efdc';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 4); ctx.lineTo(cx + 13, cy + 4);
      ctx.closePath(); ctx.fill();
    } else if (item.icon === 'water') {
      ctx.fillStyle = '#3f9ec9';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 15);
      ctx.quadraticCurveTo(cx + 11, cy + 2, cx + 8, cy + 9);
      ctx.quadraticCurveTo(cx, cy + 16, cx - 8, cy + 9);
      ctx.quadraticCurveTo(cx - 11, cy + 2, cx, cy - 15);
      ctx.fill();
    } else if (item.icon === 'charm') {
      ctx.fillStyle = '#46603f';
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a8d89a';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 4, cy - 3, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.font = '600 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.label, cx, y + 54);
    if (item.hint) {
      ctx.font = '700 11px Georgia, serif';
      ctx.fillStyle = '#7a5c34';
      ctx.fillText(item.hint, cx + 26, y + 18);
    }
    ctx.textAlign = 'left';
  });
}

// Toasts: discoveries, pickups and small triumphs, top-centre.
function drawToasts(ctx, G, view) {
  let y = 74;
  for (const toast of G.toasts) {
    const age = G.time - toast.born;
    const alpha = clamp(Math.min(age * 4, (toast.until - G.time) * 1.6), 0, 1);
    if (alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = toast.big ? '700 24px Georgia, serif' : '600 17px Georgia, serif';
    const w = ctx.measureText(toast.text).width + 48;
    const h = toast.big ? 52 : 42;
    panel(ctx, view.w / 2 - w / 2, y, w, h, h / 2);
    ctx.fillStyle = toast.big ? '#8a5c1e' : INK;
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, view.w / 2, y + h / 2 + (toast.big ? 8 : 6));
    ctx.textAlign = 'left';
    ctx.restore();
    y += h + 10;
  }
}

// The interact prompt, a pill above the satchel.
function drawPrompt(ctx, G, view) {
  if (!G.prompt || G.dialogue) return;
  ctx.font = '600 17px Georgia, serif';
  const w = ctx.measureText(G.prompt).width + 44;
  const x = view.w / 2 - w / 2, y = view.h - 152;
  ctx.fillStyle = 'rgba(24,34,44,0.86)';
  roundRect(ctx, x, y, w, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,105,0.8)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, 40, 20);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(G.prompt, view.w / 2, y + 26);
  ctx.textAlign = 'left';
}

// Dialogue: a storybook panel with the speaker's words.
function drawDialogue(ctx, G, view) {
  if (!G.dialogue) return;
  const line = G.dialogue.lines[G.dialogue.index];
  const w = Math.min(860, view.w - 120);
  ctx.font = '19px Georgia, serif';
  const lines = wrapText(ctx, line, w - 56);
  const h = 58 + lines.length * 27;
  const x = view.w / 2 - w / 2, y = view.h - h - 96;
  panel(ctx, x, y, w, h, 16);
  ctx.fillStyle = '#33414f';
  ctx.fillRect(x + 24, y + 20, 15, 20);
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.ellipse(x + 31.5, y + 30, 4, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  lines.forEach((l, i) => ctx.fillText(l, x + 54, y + 42 + i * 27));
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = '#7a5c34';
  const more = G.dialogue.index < G.dialogue.lines.length - 1;
  const hint = more ? 'E or click — continue ▸' : 'E or click — close';
  ctx.fillText(hint, x + w - ctx.measureText(hint).width - 22, y + h - 14);
}

// A quiet controls reminder, bottom-right, fading after the start.
function drawControlsHint(ctx, G, view) {
  if (G.playTime > 75) return;
  const alpha = clamp((75 - G.playTime) / 12, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha * 0.95;
  const lines = ['WASD walk · Shift run · E talk / light', 'F boat & cart · M map · J journal · Q apple'];
  ctx.font = '600 14px Georgia, serif';
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 32;
  panel(ctx, view.w - w - 18, view.h - 84, w, 66);
  ctx.fillStyle = INK;
  lines.forEach((l, i) => ctx.fillText(l, view.w - w - 2, view.h - 56 + i * 24));
  ctx.restore();
}

export function drawHud(ctx, G, view) {
  drawQuestTracker(ctx, G);
  drawCompass(ctx, G, view);
  drawMinimap(ctx, G, view);
  drawVitals(ctx, G, view);
  drawSatchel(ctx, G, view);
  drawToasts(ctx, G, view);
  drawPrompt(ctx, G, view);
  drawDialogue(ctx, G, view);
  drawControlsHint(ctx, G, view);
}

export { panel, wrapText, INK, BRASS, PARCH };
