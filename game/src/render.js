// Canvas art for Emberfall: every tile, tree and hero is drawn in code.
import { COLS, ROWS, TILE, CLASSES } from './data.js';
import { key } from './engine.js';

const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 974634211) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
};
const PALETTES = [
  { a: '#4a6b35', b: '#42622f', road: '#9a7d52', water: '#2e6f8e' },
  { a: '#3d5c33', b: '#35522c', road: '#8f7350', water: '#2e6f8e' },
  { a: '#5c4a38', b: '#53402f', road: '#a08055', water: '#3a5a74' },
];

function tree(ctx, cx, cy, s, dark) {
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(cx - 2 * s, cy + 8 * s, 4 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const w = (17 - i * 4) * s, y = cy + (10 - i * 10) * s;
    ctx.fillStyle = dark ? ['#23401f', '#2b4d26', '#35602e'][i] : ['#2b4d26', '#35602e', '#41753a'][i];
    ctx.beginPath();
    ctx.moveTo(cx - w, y); ctx.lineTo(cx + w, y); ctx.lineTo(cx, y - 17 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,150,70,.8)';
  ctx.beginPath(); ctx.arc(cx + 6 * s, cy - 4 * s, 1.8 * s, 0, 7); ctx.fill();
}
function drawTile(ctx, map, x, y, time, pal) {
  const px = x * TILE, py = y * TILE, ch = map.grid[y][x], r = hash(x, y);
  ctx.fillStyle = (x + y) % 2 ? pal.a : pal.b;
  if (ch === 'W') ctx.fillStyle = pal.water;
  if (ch === 'M') ctx.fillStyle = '#5a5148';
  if (ch === 'R' || ch === 'B') ctx.fillStyle = pal.road;
  if (ch === 'T') ctx.fillStyle = '#7a6a4e';
  ctx.fillRect(px, py, TILE, TILE);
  // ground texture: grass strokes / ash flecks
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const gx = px + 8 + hash(x, y, i + 1) * 56, gy = py + 10 + hash(x, y, i + 9) * 52;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 6); ctx.moveTo(gx + 5, gy); ctx.lineTo(gx + 8, gy - 5); ctx.stroke();
  }
  if (r > 0.82 && ch === '.') { // ember flowers
    ctx.fillStyle = '#ffb066';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(px + 14 + hash(x, y, i + 20) * 44, py + 14 + hash(x, y, i + 30) * 44, 2.4, 0, 7); ctx.fill(); }
  }
  if (ch === 'R') {
    ctx.fillStyle = 'rgba(60,40,20,.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + i * 22, py + 30 + (hash(x, y, i) * 10 - 5), 15, 5);
  }
  if (ch === 'B') {
    ctx.fillStyle = '#6e4f2c';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 3, py + 4 + i * 14, TILE - 6, 9);
    ctx.fillStyle = '#54391e'; ctx.fillRect(px + 8, py, 5, TILE); ctx.fillRect(px + TILE - 13, py, 5, TILE);
  }
  if (ch === 'W') {
    ctx.strokeStyle = 'rgba(190,235,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 20 + Math.sin(time * 1.6 + x + i * 2) * 2.5;
      ctx.beginPath();
      for (let wx = 0; wx <= TILE; wx += 8) ctx.lineTo(px + wx, wy + Math.sin(wx * 0.22 + time * 2.4 + y) * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(px, py, TILE, 9);
  }
  if (ch === 'F') {
    tree(ctx, px + 22, py + 34, 1.05, true);
    tree(ctx, px + 50, py + 26, 0.85, false);
    tree(ctx, px + 38, py + 52, 0.95, true);
  }
  if (ch === 'H') {
    ctx.fillStyle = '#8a7a52';
    ctx.beginPath(); ctx.moveTo(px + 6, py + 62); ctx.lineTo(px + 36, py + 14); ctx.lineTo(px + 66, py + 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8925e';
    ctx.beginPath(); ctx.moveTo(px + 36, py + 14); ctx.lineTo(px + 66, py + 62); ctx.lineTo(px + 36, py + 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8ddba';
    ctx.beginPath(); ctx.moveTo(px + 28, py + 27); ctx.lineTo(px + 36, py + 14); ctx.lineTo(px + 44, py + 27); ctx.lineTo(px + 36, py + 33); ctx.closePath(); ctx.fill();
  }
  if (ch === 'M') {
    ctx.fillStyle = '#6b6055';
    ctx.beginPath(); ctx.moveTo(px + 2, py + 68); ctx.lineTo(px + 26, py + 10); ctx.lineTo(px + 46, py + 44); ctx.lineTo(px + 58, py + 20); ctx.lineTo(px + 71, py + 68); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#857768';
    ctx.beginPath(); ctx.moveTo(px + 26, py + 10); ctx.lineTo(px + 46, py + 44); ctx.lineTo(px + 26, py + 68); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,122,60,.75)';
    ctx.beginPath(); ctx.arc(px + 26, py + 14, 3, 0, 7); ctx.fill();
  }
  if (ch === 'T') {
    ctx.fillStyle = '#8d7c5c'; ctx.fillRect(px + 9, py + 16, 54, 46);
    ctx.fillStyle = '#6e5f45';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 9 + i * 15, py + 8, 9, 12);
    ctx.fillStyle = '#3d2f1e'; ctx.fillRect(px + 29, py + 38, 14, 24);
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 2; ctx.strokeRect(px + 9, py + 16, 54, 46);
    ctx.fillStyle = '#e8b34b';
    ctx.beginPath(); ctx.moveTo(px + 36, py + 2); ctx.lineTo(px + 36, py + 16); ctx.lineTo(px + 50, py + 8); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,14,8,.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function weapon(ctx, u, cx, cy, dir) {
  const c = CLASSES[u.cls];
  ctx.strokeStyle = '#d9d9e2'; ctx.fillStyle = c.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const hx = cx + 13 * dir, hy = cy + 2;
  if (u.cls === 'knight' || u.cls === 'boss') {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 15 * dir, hy - 15); ctx.stroke();
    ctx.strokeStyle = '#e8b34b'; ctx.beginPath(); ctx.moveTo(hx - 3 * dir, hy - 4); ctx.lineTo(hx + 4 * dir, hy + 3); ctx.stroke();
    ctx.fillStyle = '#8a93a6'; // shield
    ctx.beginPath(); ctx.moveTo(cx - 15 * dir, cy - 8); ctx.lineTo(cx - 6 * dir, cy - 10); ctx.lineTo(cx - 6 * dir, cy + 8); ctx.lineTo(cx - 11 * dir, cy + 14); ctx.lineTo(cx - 15 * dir, cy + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b34b'; ctx.beginPath(); ctx.arc(cx - 10.5 * dir, cy, 3, 0, 7); ctx.fill();
  } else if (u.cls === 'archer') {
    ctx.strokeStyle = '#7a4f26'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(hx + 4 * dir, hy - 4, 15, dir > 0 ? -1.25 : Math.PI - 1.9, dir > 0 ? 1.25 : Math.PI + 1.9, dir < 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx + 4 * dir + Math.cos(-1.25) * 15 * dir, hy - 4 - 14); ctx.lineTo(hx + 4 * dir + Math.cos(1.25) * 15 * dir, hy - 4 + 14); ctx.stroke();
  } else if (u.cls === 'mage' || u.cls === 'cultist') {
    ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(hx, hy + 14); ctx.lineTo(hx + 5 * dir, hy - 20); ctx.stroke();
    const glow = ctx.createRadialGradient(hx + 5 * dir, hy - 23, 1, hx + 5 * dir, hy - 23, 13);
    glow.addColorStop(0, '#fff2cc'); glow.addColorStop(0.4, c.color); glow.addColorStop(1, 'rgba(255,122,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(hx + 5 * dir, hy - 23, 13, 0, 7); ctx.fill();
  } else if (u.cls === 'cleric') {
    ctx.strokeStyle = '#8a6a35'; ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx + 8 * dir, hy - 12); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(hx + 9 * dir, hy - 15, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ctx.beginPath(); ctx.moveTo(hx + 9 * dir + Math.cos(a) * 8, hy - 15 + Math.sin(a) * 8); ctx.lineTo(hx + 9 * dir + Math.cos(a) * 12, hy - 15 + Math.sin(a) * 12); ctx.stroke(); }
  } else if (u.cls === 'lancer') {
    ctx.strokeStyle = '#c8ccd8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx - 8 * dir, hy + 10); ctx.lineTo(hx + 22 * dir, hy - 18); ctx.stroke();
    ctx.fillStyle = '#57b7ff';
    ctx.beginPath(); ctx.moveTo(hx + 22 * dir, hy - 18); ctx.lineTo(hx + 13 * dir, hy - 14); ctx.lineTo(hx + 18 * dir, hy - 9); ctx.closePath(); ctx.fill();
  } else if (u.cls === 'hound') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(cx + 16 * dir, cy - 2); ctx.lineTo(cx + 21 * dir, cy + 3); ctx.lineTo(cx + 15 * dir, cy + 4); ctx.closePath(); ctx.fill();
  } else if (u.cls === 'warden') { // stone maul
    ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(hx, hy + 9); ctx.lineTo(hx + 10 * dir, hy - 13); ctx.stroke();
    ctx.fillStyle = '#9a8f7d';
    ctx.save(); ctx.translate(hx + 12 * dir, hy - 15); ctx.rotate(0.5 * dir);
    ctx.fillRect(-8, -6, 16, 12); ctx.restore();
  } else { // notched axe: crescent blade
    ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(hx, hy + 10); ctx.lineTo(hx + 9 * dir, hy - 14); ctx.stroke();
    ctx.fillStyle = '#c8ccd8';
    ctx.beginPath();
    ctx.moveTo(hx + 8 * dir, hy - 22);
    ctx.quadraticCurveTo(hx + 22 * dir, hy - 16, hx + 19 * dir, hy - 3);
    ctx.quadraticCurveTo(hx + 12 * dir, hy - 8, hx + 8 * dir, hy - 7);
    ctx.closePath(); ctx.fill();
  }
}

function drawUnit(ctx, u, time) {
  const c = CLASSES[u.cls];
  const bob = Math.sin(time * 2.6 + u.bob) * 1.6;
  const fly = c.fly ? -7 + Math.sin(time * 3.4 + u.bob) * 2.4 : 0;
  const cx = u.px * TILE + TILE / 2 + u.lunge * u.lungeDir[0] * 17;
  const cy = u.py * TILE + TILE / 2 + 7 + bob + fly + u.lunge * u.lungeDir[1] * 17;
  const dir = u.side === 'player' ? 1 : -1;
  // shadow + side ring
  ctx.fillStyle = 'rgba(0,0,0,.34)';
  ctx.beginPath(); ctx.ellipse(u.px * TILE + 36, u.py * TILE + 61, 19, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#57b7ff' : '#ff5d5d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(u.px * TILE + 36, u.py * TILE + 61, 21, 7.5, 0, 0, 7); ctx.stroke();
  ctx.save();
  if (u.acted && u.side === 'player') ctx.globalAlpha = 0.55;
  if (c.fly) { // wyvern wings + tail
    const flap = Math.sin(time * 7 + u.bob) * 7;
    ctx.fillStyle = '#2e6f8e';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.quadraticCurveTo(cx + s * 30, cy - 26 - flap, cx + s * 36, cy - 6 - flap);
      ctx.quadraticCurveTo(cx + s * 20, cy - 2, cx, cy + 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#2e6f8e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 8 * dir, cy + 12); ctx.quadraticCurveTo(cx - 24 * dir, cy + 18, cx - 28 * dir, cy + 6); ctx.stroke();
  }
  if (u.cls === 'hound') {
    ctx.fillStyle = '#7a4630';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 20, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8f543a';
    ctx.beginPath(); ctx.arc(cx + 17 * dir, cy - 4, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#5e3624';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + (13 + s * 3) * dir, cy - 12); ctx.lineTo(cx + (17 + s * 4) * dir, cy - 21); ctx.lineTo(cx + (20 + s * 3) * dir, cy - 11); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#ffb066'; ctx.beginPath(); ctx.arc(cx + 20 * dir, cy - 6, 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5e3624'; ctx.lineWidth = 4;
    for (const lx of [-13, -6, 8, 14]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 12); ctx.lineTo(cx + lx, cy + 20); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,122,60,.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.quadraticCurveTo(cx, cy - 7, cx + 12 * dir, cy - 2); ctx.stroke();
  } else {
    const big = u.cls === 'boss' || u.cls === 'warden' ? 1.14 : 1;
    ctx.scale(1, 1);
    // cloak / armour body
    const body = ctx.createLinearGradient(cx, cy - 18 * big, cx, cy + 22 * big);
    body.addColorStop(0, c.color); body.addColorStop(1, '#241a10');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(cx - 13 * big, cy + 21 * big);
    ctx.quadraticCurveTo(cx - 15 * big, cy - 6, cx - 8 * big, cy - 13 * big);
    ctx.lineTo(cx + 8 * big, cy - 13 * big);
    ctx.quadraticCurveTo(cx + 15 * big, cy - 6, cx + 13 * big, cy + 21 * big);
    ctx.quadraticCurveTo(cx, cy + 16 * big, cx - 13 * big, cy + 21 * big);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    // sash in side colour
    ctx.strokeStyle = u.side === 'player' ? '#57b7ff' : '#ff5d5d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 9 * big, cy + 9); ctx.lineTo(cx + 9 * big, cy - 3); ctx.stroke();
    // head + helm / hood / crown
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath(); ctx.arc(cx, cy - 20 * big, 8.6 * big, 0, 7); ctx.fill();
    if (u.cls === 'knight' || u.cls === 'warden') {
      ctx.fillStyle = '#aab3c4';
      ctx.beginPath(); ctx.arc(cx, cy - 21 * big, 9.4 * big, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 9.4 * big, cy - 21 * big, 18.8 * big, 3);
      ctx.fillStyle = c.color; ctx.fillRect(cx - 1.6, cy - 35 * big, 3.2, 8 * big);
    } else if (u.cls === 'boss') {
      ctx.fillStyle = '#2b1616';
      ctx.beginPath(); ctx.arc(cx, cy - 21 * big, 10 * big, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 3;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 8 * big, cy - 27 * big); ctx.quadraticCurveTo(cx + s * 16 * big, cy - 34 * big, cx + s * 14 * big, cy - 42 * big); ctx.stroke(); }
      ctx.fillStyle = '#ff8a5c'; ctx.beginPath(); ctx.arc(cx, cy - 29 * big, 3.4, 0, 7); ctx.fill();
    } else if (u.cls === 'mage' || u.cls === 'cultist' || u.cls === 'archer') {
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(cx - 10 * big, cy - 16 * big);
      ctx.quadraticCurveTo(cx, cy - 38 * big, cx + 13 * big, cy - 30 * big);
      ctx.quadraticCurveTo(cx + 8 * big, cy - 20 * big, cx + 10 * big, cy - 15 * big);
      ctx.closePath(); ctx.fill();
    } else if (u.cls === 'cleric') {
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, cy - 31 * big, 8, 3, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#f3e9d2'; ctx.beginPath(); ctx.arc(cx, cy - 22 * big, 9 * big, Math.PI, 0); ctx.fill();
    } else {
      ctx.fillStyle = '#3a2c1c'; ctx.beginPath(); ctx.arc(cx, cy - 22 * big, 9 * big, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = '#241a10';
    ctx.beginPath(); ctx.arc(cx + 3.4 * dir, cy - 20 * big, 1.5, 0, 7); ctx.fill();
    weapon(ctx, u, cx, cy, dir);
  }
  if (u.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, u.flash * 2.4);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy - 4, 24, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (u.stunned) {
    ctx.fillStyle = '#ffe066'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 3 + i * 2.1;
      ctx.fillText('✦', cx + Math.cos(a) * 13, cy - 38 + Math.sin(a) * 4);
    }
  }
  // HP bar + level
  const bx = u.px * TILE + 11, by = u.py * TILE + 3, bw = 50;
  ctx.fillStyle = 'rgba(10,6,4,.78)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
  ctx.fillStyle = '#3d1512'; ctx.fillRect(bx, by, bw, 6);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#7ee08a' : frac > 0.25 ? '#e8b34b' : '#ff5d5d';
  ctx.fillRect(bx, by, bw * frac, 6);
  ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,6,4,.9)';
  ctx.strokeText(`${u.hp}`, bx + bw / 2, by + 5.5);
  ctx.fillStyle = '#fff'; ctx.fillText(`${u.hp}`, bx + bw / 2, by + 5.5);
  ctx.fillStyle = 'rgba(10,6,4,.8)';
  ctx.beginPath(); ctx.arc(u.px * TILE + 63, u.py * TILE + 62, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 10px Georgia';
  ctx.fillText('L' + u.lv, u.px * TILE + 63, u.py * TILE + 65.5);
}

export function drawBoard(ctx, s) {
  const { map, time } = s, pal = PALETTES[s.mapIndex % PALETTES.length];
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, map, x, y, time, pal);
  // enemy threat corners
  if (s.threat && s.phase === 'player') {
    ctx.fillStyle = 'rgba(255,60,60,.30)';
    for (const k of s.threat) {
      const [x, y] = k.split(',').map(Number);
      ctx.beginPath(); ctx.moveTo(x * TILE + TILE, y * TILE); ctx.lineTo(x * TILE + TILE - 13, y * TILE); ctx.lineTo(x * TILE + TILE, y * TILE + 13); ctx.closePath(); ctx.fill();
    }
  }
  // move field
  if (s.moveTiles) {
    for (const n of s.moveTiles.values()) {
      ctx.fillStyle = 'rgba(70,160,255,.34)';
      ctx.fillRect(n.x * TILE + 2, n.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(190,230,255,.9)';
      ctx.beginPath(); ctx.arc(n.x * TILE + 36, n.y * TILE + 36, 4.5, 0, 7); ctx.fill();
    }
  }
  if (s.attackSet) {
    for (const k of s.attackSet) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = s.skillMode ? 'rgba(190,110,255,.34)' : 'rgba(255,70,60,.30)';
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = s.skillMode ? '#d8a8ff' : '#ff8a7a'; ctx.lineWidth = 2;
      ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  if (s.pathPreview && s.pathPreview.length > 1) {
    ctx.strokeStyle = 'rgba(255,233,189,.95)'; ctx.lineWidth = 4; ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
    ctx.beginPath();
    s.pathPreview.forEach(([x, y], i) => i ? ctx.lineTo(x * TILE + 36, y * TILE + 36) : ctx.moveTo(x * TILE + 36, y * TILE + 36));
    ctx.stroke(); ctx.setLineDash([]);
  }
  const sorted = [...s.units].filter(u => !u.dead).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, u, time);
  // selected / active marker
  const mark = s.selected && !s.selected.dead ? s.selected : s.activeUnit;
  if (mark && !mark.dead) {
    const mx = mark.px * TILE, my = mark.py * TILE, pulse = 3 + Math.sin(time * 5) * 1.6;
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    for (const [cx, cy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(mx + cx * TILE + dx * pulse, my + cy * TILE + dy * (pulse + 14));
      ctx.lineTo(mx + cx * TILE + dx * pulse, my + cy * TILE + dy * pulse);
      ctx.lineTo(mx + cx * TILE + dx * (pulse + 14), my + cy * TILE + dy * pulse);
      ctx.stroke();
    }
  }
  // keyboard cursor
  if (s.cursor) {
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.strokeRect(s.cursor.x * TILE + 5, s.cursor.y * TILE + 5, TILE - 10, TILE - 10);
    ctx.setLineDash([]);
  }
  // projectiles
  for (const p of s.projectiles) {
    const x = (p.x0 + (p.x1 - p.x0) * p.t) * TILE + 36;
    const y = (p.y0 + (p.y1 - p.y0) * p.t) * TILE + 30 - Math.sin(p.t * Math.PI) * p.arc;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    if (p.arrow) {
      const a = Math.atan2(p.y1 - p.y0, p.x1 - p.x0);
      ctx.strokeStyle = '#e8ddba'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 13, y - Math.sin(a) * 13); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  // particles
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // floating combat text
  ctx.textAlign = 'center';
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `bold ${f.size}px Georgia`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,4,.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // drifting embers over the whole vale
  ctx.fillStyle = 'rgba(255,160,80,.5)';
  for (let i = 0; i < 26; i++) {
    const ex = (hash(i, 7) * COLS * TILE + time * (9 + hash(i, 3) * 14)) % (COLS * TILE);
    const ey = (hash(i, 11) * ROWS * TILE - time * (6 + hash(i, 5) * 10)) % (ROWS * TILE);
    ctx.beginPath(); ctx.arc(ex, ey < 0 ? ey + ROWS * TILE : ey, 1.5 + hash(i, 13) * 1.6, 0, 7); ctx.fill();
  }
  if (s.shake > 0) { /* shake applied by caller via transform */ }
  void key;
}
