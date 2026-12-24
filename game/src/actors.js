// actors.js — paints the living vale: the lantern-bearer you play,
// villagers with their own colours and hats, deer, sheep, gulls and
// crabs, and the two vehicles that cross the island, sailboat and
// wind-cart. Movement lives in main.js and npcs.js; this file only draws.

function blob(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function groundShadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(24,38,30,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.3, y, rx, rx * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
}

// A little person, seen from the vale's tilted camera. `walk` is a phase
// in radians; `facing` 1 looks right, -1 left. The lantern-bearer gets
// a teal cloak, a flying scarf and the lantern itself.
export function drawPerson(ctx, x, y, opts) {
  const {
    walk = 0, moving = false, facing = 1, cloak = '#1f7a72',
    skin = '#e8b48c', hair = '#4a3220', hat = null, lantern = false,
    scarf = null, scale = 1, t = 0, night = 0,
  } = opts;
  const s = scale;
  const bob = moving ? Math.abs(Math.sin(walk)) * 3.2 * s : Math.sin(t * 1.8 + x * 0.01) * 0.8 * s;
  const legSwing = moving ? Math.sin(walk) * 9 * s : 0;
  groundShadow(ctx, x, y, 15 * s);
  // Legs and boots.
  ctx.strokeStyle = '#4a3a2c';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 16 * s - bob);
  ctx.lineTo(x - 4 * s + legSwing, y - 1 * s);
  ctx.moveTo(x + 4 * s, y - 16 * s - bob);
  ctx.lineTo(x + 4 * s - legSwing, y - 1 * s);
  ctx.stroke();
  // Cloak body, wider at the hem, leaning into the stride.
  const lean = moving ? facing * 2.4 * s : 0;
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s + lean, y - 14 * s - bob);
  ctx.quadraticCurveTo(x - 12 * s + lean, y - 38 * s - bob, x + lean, y - 42 * s - bob);
  ctx.quadraticCurveTo(x + 12 * s + lean, y - 38 * s - bob, x + 13 * s + lean, y - 14 * s - bob);
  ctx.quadraticCurveTo(x + lean, y - 9 * s - bob, x - 13 * s + lean, y - 14 * s - bob);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(x - 5 * s + lean, y - 30 * s - bob, 5 * s, 11 * s, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 11 * s + lean, y - 24 * s - bob, 22 * s, 4.5 * s);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(x - facing * 15 * s + lean - 5 * s, y - 22 * s - bob, 10 * s, 11 * s);
  // Arms swing opposite the legs; the lantern arm reaches forward.
  ctx.strokeStyle = cloak;
  ctx.lineWidth = 6.5 * s;
  const armSwing = moving ? Math.sin(walk) * 8 * s : 0;
  ctx.beginPath();
  ctx.moveTo(x - 10 * s + lean, y - 38 * s - bob);
  ctx.lineTo(x - 14 * s + lean - armSwing * facing, y - 22 * s - bob);
  ctx.stroke();
  const handX = x + facing * (lantern ? 19 : 14) * s + lean + (lantern ? 0 : armSwing * facing);
  const handY = y - (lantern ? 30 : 22) * s - bob;
  ctx.beginPath();
  ctx.moveTo(x + 10 * s + lean, y - 38 * s - bob);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  blob(ctx, handX, handY, 3.6 * s, skin);
  // Head, hair or hat, and a face turned the way they walk.
  const headY = y - 52 * s - bob;
  blob(ctx, x + lean + facing * 1.5 * s, headY, 10.5 * s, skin);
  if (hat === 'straw') {
    ctx.fillStyle = '#e0bc54';
    ctx.beginPath();
    ctx.ellipse(x + lean, headY - 6 * s, 17 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + lean, headY - 7 * s, 9 * s, Math.PI, 0);
    ctx.fill();
  } else if (hat === 'hood') {
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.arc(x + lean - facing * 2 * s, headY - 1 * s, 12.5 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.quadraticCurveTo(x + lean - facing * 13 * s, headY + 9 * s, x + lean - facing * 4 * s, headY + 10 * s);
    ctx.closePath();
    ctx.fill();
    blob(ctx, x + lean + facing * 2.5 * s, headY, 9 * s, skin);
  } else {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(x + lean, headY - 2.5 * s, 10.5 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(x + lean, headY - 13 * s, x + lean - 10 * s, headY - 2 * s);
    ctx.fill();
    if (hat === 'bun') blob(ctx, x + lean - facing * 8 * s, headY - 10 * s, 5 * s, hair);
  }
  blob(ctx, x + lean + facing * 6.5 * s, headY + 0.5 * s, 1.7 * s, '#22303c');
  ctx.fillStyle = 'rgba(232,120,110,0.55)';
  ctx.beginPath();
  ctx.ellipse(x + lean + facing * 8 * s, headY + 4 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // The scarf streams behind, more the faster you go.
  if (scarf) {
    const flutter = Math.sin(t * 6 + walk) * 3 * s;
    ctx.fillStyle = scarf;
    ctx.beginPath();
    ctx.moveTo(x + lean - facing * 6 * s, headY + 9 * s);
    ctx.quadraticCurveTo(
      x + lean - facing * 24 * s, headY + 10 * s + flutter,
      x + lean - facing * (moving ? 36 : 24) * s, headY + 16 * s - flutter);
    ctx.quadraticCurveTo(
      x + lean - facing * 22 * s, headY + 17 * s + flutter,
      x + lean - facing * 5 * s, headY + 15 * s);
    ctx.closePath();
    ctx.fill();
  }
  if (lantern) drawHandLantern(ctx, handX + facing * 3 * s, handY + 8 * s, s, t, night);
}

// The carried lantern: brass cage, warm heart, a halo after dark.
export function drawHandLantern(ctx, x, y, s, t, night) {
  const flicker = 0.88 + Math.sin(t * 9 + x * 0.05) * 0.12;
  const halo = ctx.createRadialGradient(x, y, 2, x, y, 64 * s);
  halo.addColorStop(0, `rgba(255,214,120,${(0.35 + night * 0.45) * flicker})`);
  halo.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 64 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3a2c';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.arc(x, y - 11 * s, 5 * s, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#33414f';
  ctx.fillRect(x - 7 * s, y - 9 * s, 14 * s, 17 * s);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.ellipse(x, y, 3.6 * s, 5.6 * s * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 9 * s);
  ctx.lineTo(x, y - 16 * s);
  ctx.lineTo(x + 9 * s, y - 9 * s);
  ctx.closePath();
  ctx.fill();
}

// ---- Wildlife ----------------------------------------------------------
export function drawAnimal(ctx, a, t) {
  const { kind, x, y, facing = 1, walk = 0, moving = false } = a;
  if (kind === 'deer') {
    groundShadow(ctx, x, y, 24);
    const leg = moving ? Math.sin(walk) * 7 : 0;
    ctx.strokeStyle = '#9a6a44';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 22); ctx.lineTo(x - 14 + leg, y);
    ctx.moveTo(x - 8, y - 22); ctx.lineTo(x - 8 - leg, y);
    ctx.moveTo(x + 13, y - 22); ctx.lineTo(x + 13 - leg, y);
    ctx.moveTo(x + 18, y - 22); ctx.lineTo(x + 18 + leg, y);
    ctx.stroke();
    ctx.fillStyle = '#b07a4e';
    ctx.beginPath();
    ctx.ellipse(x, y - 30, 25, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245,239,226,0.85)';
    for (let i = 0; i < 5; i++) blob(ctx, x - 14 + i * 7, y - 34 + (i % 2) * 6, 2.6, 'rgba(245,239,226,0.85)');
    // Neck, head and antlers, all reaching the way it faces.
    ctx.strokeStyle = '#b07a4e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x + facing * 20, y - 36);
    ctx.lineTo(x + facing * 32, y - 56);
    ctx.stroke();
    ctx.fillStyle = '#c08a58';
    ctx.beginPath();
    ctx.ellipse(x + facing * 38, y - 58, 11, 7.5, facing * 0.35, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, x + facing * 42, y - 60, 2, '#22303c');
    ctx.strokeStyle = '#8a6844';
    ctx.lineWidth = 3;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + facing * 34, y - 64);
      ctx.quadraticCurveTo(x + facing * (30 + sgn * 4), y - 84, x + facing * (24 + sgn * 8), y - 92);
      ctx.moveTo(x + facing * 31, y - 76);
      ctx.lineTo(x + facing * (38 + sgn * 4), y - 86);
      ctx.stroke();
    }
    blob(ctx, x - facing * 25, y - 38, 5, '#f5efe2');
  } else if (kind === 'sheep') {
    groundShadow(ctx, x, y, 20);
    ctx.strokeStyle = '#5d4a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 14); ctx.lineTo(x - 10, y);
    ctx.moveTo(x + 10, y - 14); ctx.lineTo(x + 10, y);
    ctx.stroke();
    const wool = ['#f2ead8', '#e8dcc4', '#f7f1e2'];
    [[0, -26, 19], [-14, -20, 13], [14, -20, 13], [-6, -36, 13], [8, -35, 12]].forEach(([dx, dy, r], i) =>
      blob(ctx, x + dx, y + dy, r, wool[i % 3]));
    ctx.fillStyle = '#5d4a3a';
    ctx.beginPath();
    ctx.ellipse(x + facing * 24, y - 26 + (moving ? 0 : 6), 8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, x + facing * 27, y - 28 + (moving ? 0 : 6), 1.7, '#f5efe2');
  } else if (kind === 'rabbit') {
    const hop = moving ? Math.abs(Math.sin(walk * 1.6)) * 12 : 0;
    groundShadow(ctx, x, y, 11);
    ctx.fillStyle = '#c9b8a4';
    ctx.beginPath();
    ctx.ellipse(x, y - 9 - hop, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, x + facing * 12, y - 15 - hop, 7, '#d8c8b4');
    ctx.strokeStyle = '#c9b8a4';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + facing * 10, y - 20 - hop); ctx.lineTo(x + facing * 7, y - 36 - hop);
    ctx.moveTo(x + facing * 14, y - 20 - hop); ctx.lineTo(x + facing * 15, y - 37 - hop);
    ctx.stroke();
    blob(ctx, x - facing * 13, y - 12 - hop, 4.5, '#f5efe2');
    blob(ctx, x + facing * 14, y - 16 - hop, 1.6, '#22303c');
  } else if (kind === 'crab') {
    groundShadow(ctx, x, y, 12);
    ctx.strokeStyle = '#c95a3d';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 4); ctx.lineTo(x - 16, y + i * 5);
      ctx.moveTo(x + 8, y - 4); ctx.lineTo(x + 16, y + i * 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#d96a44';
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, x - 15, y - 13, 6, '#d96a44');
    blob(ctx, x + 15, y - 13, 6, '#d96a44');
    blob(ctx, x - 4, y - 15, 2, '#22303c');
    blob(ctx, x + 4, y - 15, 2, '#22303c');
  } else if (kind === 'fox') {
    groundShadow(ctx, x, y, 20);
    const leg = moving ? Math.sin(walk) * 6 : 0;
    ctx.strokeStyle = '#b85a30';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 16); ctx.lineTo(x - 11 + leg, y);
    ctx.moveTo(x + 11, y - 16); ctx.lineTo(x + 11 - leg, y);
    ctx.stroke();
    // Brush tail first, so the body overlaps its root.
    ctx.strokeStyle = '#d96a35';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x - facing * 18, y - 24);
    ctx.quadraticCurveTo(x - facing * 34, y - 26, x - facing * 40, y - 14);
    ctx.stroke();
    ctx.strokeStyle = '#f5efe2';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - facing * 36, y - 18);
    ctx.lineTo(x - facing * 41, y - 13);
    ctx.stroke();
    ctx.fillStyle = '#d96a35';
    ctx.beginPath();
    ctx.ellipse(x, y - 24, 21, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + facing * 24, y - 32, 10, 7.5, facing * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b85a30';
    for (const dx of [18, 27]) {
      ctx.beginPath();
      ctx.moveTo(x + facing * dx, y - 38);
      ctx.lineTo(x + facing * (dx + 3), y - 50);
      ctx.lineTo(x + facing * (dx + 7), y - 37);
      ctx.closePath();
      ctx.fill();
    }
    blob(ctx, x + facing * 27, y - 33, 1.8, '#22303c');
    blob(ctx, x + facing * 33, y - 29, 2.2, '#22303c');
  }
}

// A gull or songbird in flight, drawn above the world with its shadow
// left on the ground far below.
export function drawBird(ctx, b, t) {
  const flap = Math.sin(t * 9 + b.phase) * 9;
  ctx.strokeStyle = b.kind === 'gull' ? '#f5f7f8' : '#5d7a9e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - 15, b.y - flap);
  ctx.quadraticCurveTo(b.x - 6, b.y + 3, b.x, b.y);
  ctx.quadraticCurveTo(b.x + 6, b.y + 3, b.x + 15, b.y - flap);
  ctx.stroke();
  blob(ctx, b.x, b.y + 1, 4.4, b.kind === 'gull' ? '#ffffff' : '#7a9ec9');
  if (b.kind === 'gull') blob(ctx, b.x + 7, b.y, 2, '#e0a83c');
}

// ---- Vehicles ----------------------------------------------------------
// The sailboat "Petrel's Sister": hull, mast, a cream sail that bellies
// with speed, and a lantern at the stern.
export function drawBoat(ctx, boat, t, night) {
  const { x, y, angle, speed } = boat;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Wake and bow foam scale with speed.
  if (speed > 30) {
    ctx.fillStyle = `rgba(220,240,245,${Math.min(0.30, speed / 1100)})`;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-34 - speed * 0.30, -13 - speed * 0.035);
    ctx.lineTo(-34 - speed * 0.30, 13 + speed * 0.035);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,50,70,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 46, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull.
  ctx.fillStyle = '#8a5a3c';
  ctx.beginPath();
  ctx.moveTo(-42, -15);
  ctx.quadraticCurveTo(18, -19, 48, 0);
  ctx.quadraticCurveTo(18, 19, -42, 15);
  ctx.quadraticCurveTo(-50, 0, -42, -15);
  ctx.fill();
  ctx.fillStyle = '#a8744c';
  ctx.beginPath();
  ctx.moveTo(-36, -11);
  ctx.quadraticCurveTo(16, -14, 40, 0);
  ctx.quadraticCurveTo(16, 14, -36, 11);
  ctx.quadraticCurveTo(-42, 0, -36, -11);
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-30, -3, 34, 6);
  ctx.restore();
  // Mast and sail stay upright to the camera, like the trees do,
  // bellied by the wind and speed.
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y - 82); ctx.stroke();
  const belly = 8 + Math.min(18, speed * 0.05) + Math.sin(t * 2.2) * 2.4;
  const sailDir = Math.cos(angle) >= 0 ? 1 : -1;
  ctx.fillStyle = '#f7efdc';
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 80);
  ctx.quadraticCurveTo(x + 2 + belly * sailDir, y - 50, x + 2, y - 16);
  ctx.lineTo(x - 30 * sailDir, y - 16);
  ctx.quadraticCurveTo(x - 13 * sailDir, y - 50, x + 2, y - 80);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 62); ctx.quadraticCurveTo(x - 10 * sailDir, y - 42, x - 24 * sailDir, y - 17);
  ctx.moveTo(x + 1, y - 40); ctx.quadraticCurveTo(x - 6 * sailDir, y - 30, x - 15 * sailDir, y - 16);
  ctx.stroke();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.arc(x - 9 * sailDir, y - 48, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // A red pennant at the masthead and the stern lantern.
  const wave = Math.sin(t * 7) * 3;
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(x, y - 84);
  ctx.lineTo(x + 26 * sailDir, y - 79 + wave);
  ctx.lineTo(x, y - 73);
  ctx.closePath();
  ctx.fill();
  drawHandLantern(ctx, x - Math.cos(angle) * 40, y - Math.sin(angle) * 40 - 14, 0.9, t, night);
}

// The wind-cart: two big wheels, a bench, crates and a sail that catches
// the vale wind. It is quicker than feet and slower than thought.
export function drawCart(ctx, cart, t, night) {
  const { x, y, angle, speed, wheel } = cart;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  groundShadow(ctx, 0, 12, 44);
  // Wheels with spokes, turning as it rolls.
  for (const dy of [-24, 24]) {
    ctx.save();
    ctx.translate(-6, dy);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = wheel + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -15, Math.sin(a) * -15);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    blob(ctx, 0, 0, 4.5, '#4a3a2c');
    ctx.restore();
  }
  // Bed, rails, crates and a barrel.
  ctx.fillStyle = '#9a7a52';
  ctx.fillRect(-40, -24, 76, 48);
  ctx.fillStyle = '#b08a5e';
  ctx.fillRect(-40, -24, 76, 8);
  ctx.fillRect(-40, 16, 76, 8);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(-36, -18, 26, 36);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-36, -18, 26, 36);
  ctx.beginPath();
  ctx.moveTo(-36, -18); ctx.lineTo(-10, 18);
  ctx.moveTo(-10, -18); ctx.lineTo(-36, 18);
  ctx.stroke();
  blob(ctx, -22, 0, 11, '#a8744c');
  ctx.strokeStyle = '#6b4a2f';
  ctx.beginPath(); ctx.arc(-22, 0, 11, 0, Math.PI * 2); ctx.stroke();
  // Bench and footboard at the front.
  ctx.fillStyle = '#7a5c3c';
  ctx.fillRect(14, -20, 12, 40);
  ctx.fillRect(30, -16, 10, 32);
  // Mast and the little sail that gives the cart its name.
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-2, -66); ctx.stroke();
  const belly = 8 + Math.min(20, speed * 0.05) + Math.sin(t * 2.6) * 2.5;
  ctx.fillStyle = '#f2e2c4';
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(belly, -40, 0, -14);
  ctx.lineTo(-28, -14);
  ctx.quadraticCurveTo(-14, -40, 0, -64);
  ctx.fill();
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.arc(-12, -38, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawHandLantern(ctx, x + Math.cos(angle) * 38, y + Math.sin(angle) * 38 - 16, 0.85, t, night);
}
