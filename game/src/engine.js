// Core tactics rules: movement fields, combat maths and the enemy brain.
import { COLS, ROWS, TERRAIN, CLASSES } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let uid = 1;
export function makeUnit(spec) {
  const c = CLASSES[spec.cls], lv = spec.lv || 1, grow = lv - 1;
  const maxHp = c.hp + grow * 3;
  return {
    id: uid++, cls: spec.cls, name: spec.name, side: spec.side, x: spec.x, y: spec.y,
    px: spec.x, py: spec.y, lv, xp: 0, hp: maxHp, maxHp,
    mp: c.mp, maxMp: c.mp, atk: c.atk + grow, def: c.def + Math.floor(grow / 2),
    spd: c.spd, move: c.move, acted: false, moved: false, stunned: false,
    movedTiles: 0, flash: 0, lunge: 0, lungeDir: [0, 0], dead: false, bob: Math.random() * 6.28,
  };
}
export const clsOf = u => CLASSES[u.cls];
export const terrainAt = (map, x, y) => TERRAIN[map.grid[y][x]];
export const unitAt = (units, x, y) => units.find(u => !u.dead && u.x === x && u.y === y);

export function rangeOf(map, u) {
  const [lo, hi] = clsOf(u).range;
  const high = terrainAt(map, u.x, u.y).high && hi >= 2;
  return [lo, hi + (high ? 1 : 0)];
}
export function inRange(map, u, tx, ty) {
  const [lo, hi] = rangeOf(map, u), d = Math.abs(u.x - tx) + Math.abs(u.y - ty);
  return d >= lo && d <= hi;
}
// Dijkstra movement field; returns Map key -> {x,y,cost,path}
export function moveField(map, units, u) {
  const fly = !!clsOf(u).fly;
  const best = new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, path: [[u.x, u.y]] }]]);
  const queue = [best.get(key(u.x, u.y))];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = terrainAt(map, nx, ny);
      let cost = fly ? 1 : t.cost;
      if (cost > 50) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== u.side) continue;               // foes block passage
      const total = cur.cost + cost;
      if (total > u.move) continue;
      const k = key(nx, ny), old = best.get(k);
      if (!old || total < old.cost) {
        const node = { x: nx, y: ny, cost: total, path: [...cur.path, [nx, ny]] };
        best.set(k, node); queue.push(node);
      }
    }
  }
  // cannot stop on an occupied tile (own tile is allowed: stay put)
  for (const [k, n] of [...best]) {
    const occ = unitAt(units, n.x, n.y);
    if (occ && occ !== u) best.delete(k);
  }
  return best;
}
export function attackTiles(map, u, fromX = u.x, fromY = u.y) {
  const ghost = { ...u, x: fromX, y: fromY };
  const [lo, hi] = rangeOf(map, ghost), out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= lo && d <= hi) out.push([x, y]);
  }
  return out;
}
export function threatTiles(map, units, side) {
  const set = new Set();
  for (const u of units) {
    if (u.dead || u.side !== side) continue;
    const field = moveField(map, units, u);
    for (const n of field.values())
      for (const [x, y] of attackTiles(map, u, n.x, n.y)) set.add(key(x, y));
  }
  return set;
}
// Damage forecast between two units standing where they stand.
// Flanking: an ally of the attacker already beside the defender grants
// +1 damage and +10 hit — positioning two heroes together pays off.
export function flankBonus(units, atk, def) {
  if (!units) return 0;
  return units.some(u => !u.dead && u !== atk && u.side === atk.side &&
    Math.abs(u.x - def.x) + Math.abs(u.y - def.y) === 1) ? 1 : 0;
}
export function forecast(map, atk, def, bonus = 0, units = null) {
  const dt = terrainAt(map, def.x, def.y);
  const flank = flankBonus(units, atk, def);
  const dmg = Math.max(1, atk.atk + bonus + flank - def.def - dt.def);
  const hit = clamp(clsOf(atk).hit + (atk.spd - def.spd) * 2 - dt.avoid + flank * 10, 35, 100);
  const crit = clamp(clsOf(atk).crit + Math.max(0, atk.spd - def.spd), 0, 45);
  const counter = !def.dead && inRange(map, def, atk.x, atk.y) && def.hp > dmg;
  let cDmg = 0, cHit = 0;
  if (counter) {
    const at = terrainAt(map, atk.x, atk.y);
    cDmg = Math.max(1, def.atk - atk.def - at.def);
    cHit = clamp(clsOf(def).hit + (def.spd - atk.spd) * 2 - at.avoid, 35, 100);
  }
  return { dmg, hit, crit, flank, kills: dmg >= def.hp, counter, cDmg, cHit, cKills: counter && cDmg >= atk.hp };
}
export function rollStrike(map, atk, def, bonus = 0, rng = Math.random, units = null) {
  const f = forecast(map, atk, def, bonus, units);
  if (rng() * 100 >= f.hit) return { hit: false, dmg: 0, crit: false, f };
  const crit = rng() * 100 < f.crit;
  return { hit: true, crit, dmg: crit ? Math.round(f.dmg * 1.6) : f.dmg, f };
}
export function gainXp(u, amount) {
  if (u.side !== 'player' || u.dead) return false;
  u.xp += amount;
  if (u.xp < 100) return false;
  u.xp -= 100; u.lv++; u.maxHp += 3; u.hp = Math.min(u.maxHp, u.hp + 8);
  u.atk += 1; if (u.lv % 2 === 0) u.def += 1; u.maxMp += 1; u.mp = u.maxMp;
  return true;
}
// Enemy brain: score every reachable tile + target, pick the best plan.
export function planEnemy(map, units, u) {
  const foes = units.filter(v => !v.dead && v.side === 'player');
  if (!foes.length) return null;
  const field = moveField(map, units, u);
  let best = null;
  for (const node of field.values()) {
    const ghost = { ...u, x: node.x, y: node.y };
    const t = terrainAt(map, node.x, node.y);
    const cover = t.def * 1.6 + t.avoid * 0.06;
    let acted = false;
    for (const foe of foes) {
      if (!inRange(map, ghost, foe.x, foe.y)) continue;
      acted = true;
      const f = forecast(map, ghost, foe);
      let score = f.dmg * (f.hit / 100) * 3 + cover - node.cost * 0.15;
      if (f.kills) score += 60;
      if (foe.cls === 'cleric') score += 9;                  // hunt the healer
      if (foe.cls === 'mage' || foe.cls === 'archer') score += 5;
      score -= f.counter ? f.cDmg * (f.cHit / 100) * 1.7 : 0;
      if (f.cKills) score -= 45;
      if (u.cls === 'boss' && u.hp < u.maxHp * 0.4) score += 6; // Herald presses when wounded
      if (!best || score > best.score) best = { score, node, target: foe };
    }
    if (!acted) {
      // advance toward the nearest foe, preferring cover on the way
      const near = Math.min(...foes.map(f => Math.abs(f.x - node.x) + Math.abs(f.y - node.y)));
      const score = -near * 4 + cover - node.cost * 0.1 + (node.x === u.x && node.y === u.y ? -2 : 0);
      if (!best || score > best.score) best = { score, node, target: null };
    }
  }
  return best;
}
export function starsFor(map, round, survivors, total) {
  let s = 1;
  if (round <= map.par) s++;
  if (survivors >= total - 1) s++;
  return s;
}
