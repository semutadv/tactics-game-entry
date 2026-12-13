// Emberfall Tactics — game flow, input, animation and HUD.
import { COLS, ROWS, TILE, TERRAIN, CLASSES, MAPS, TUTORIAL } from './data.js';
import { key, inBoard, dist, makeUnit, clsOf, terrainAt, unitAt, rangeOf, inRange, moveField, attackTiles, threatTiles, forecast, rollStrike, gainXp, planEnemy, starsFor } from './engine.js';
import { drawBoard } from './render.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 0);
const rng = seed ? () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } : Math.random;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const S = {
  mapIndex: 0, map: MAPS[0], units: [], round: 1, phase: 'title',
  selected: null, activeUnit: null, moveTiles: null, attackSet: null,
  skillMode: false, threat: null, cursor: { x: 4, y: 8 }, hover: null,
  particles: [], floaters: [], projectiles: [], pathPreview: null,
  busy: false, paused: false, time: 0, shake: 0, undoPos: null, startedAt: 0,
};
let unlocked = 0;
try { unlocked = Math.min(2, Number(localStorage.getItem('emberfall-unlocked') || 0)); } catch { unlocked = 0; }

const players = () => S.units.filter(u => u.side === 'player' && !u.dead);
const enemies = () => S.units.filter(u => u.side === 'enemy' && !u.dead);
const log = msg => {
  const li = document.createElement('li'); li.textContent = msg;
  const el = $('log'); el.prepend(li);
  while (el.children.length > 7) el.lastChild.remove();
};
function banner(text, ms = 1100) {
  const b = $('banner'); b.textContent = text; b.classList.remove('hidden');
  setTimeout(() => b.classList.add('hidden'), ms);
}
function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.28, v = speed * (0.3 + rng() * 0.9);
    S.particles.push({ x: x * TILE + 36, y: y * TILE + 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55, r: 2 + rng() * 3.4, color, life: 0.55 + rng() * 0.4, maxLife: 0.95 });
  }
}
function floater(x, y, text, color = '#ffe9bd', size = 21) {
  S.floaters.push({ x: x * TILE + 36, y: y * TILE + 8, text, color, size, life: 1.25 });
}

// ------------------------------------------------------------------ setup
function loadMap(index, keepPhase = 'player') {
  S.mapIndex = index; S.map = MAPS[index];
  S.units = S.map.units.map(makeUnit);
  S.round = 1; S.phase = keepPhase; S.selected = null; S.activeUnit = null;
  S.moveTiles = S.attackSet = S.pathPreview = null; S.skillMode = false;
  S.particles = []; S.floaters = []; S.projectiles = []; S.busy = false; S.undoPos = null;
  S.threat = threatTiles(S.map, S.units, 'enemy');
  $('objective').innerHTML = `<b>Objective:</b> ${S.map.objective}`;
  $('log').innerHTML = '';
  log(`${S.map.name} — ${S.map.sub}.`);
  log('Select a hero. Blue = move, red = attack range.');
  refreshHud();
}
function refreshHud() {
  const p = players().length, e = enemies().length;
  $('phase-label').textContent = S.phase === 'enemy' ? 'ENEMY PHASE' : S.phase === 'player' ? 'PLAYER PHASE' : 'EMBERFALL';
  $('phase-label').classList.toggle('foe', S.phase === 'enemy');
  $('round-label').textContent = 'Round ' + S.round;
  $('map-label').textContent = `Map ${S.mapIndex + 1} · ${S.map.name}`;
  $('army-meter').style.width = (p + e ? p / (p + e) * 100 : 50) + '%';
  $('army-count').textContent = `⚑ Your banner ${p} · Enemy force ${e} · Par ${S.map.par} rounds`;
  // turn order: fastest first, both armies interleaved
  const order = [...S.units].filter(u => !u.dead).sort((a, b) => b.spd - a.spd || a.id - b.id);
  $('turn-order').innerHTML = '<span class="to-label">TURN ORDER</span>' + order.map(u => {
    const active = (S.selected === u || S.activeUnit === u) ? ' active' : '';
    const done = (u.side === 'player' && u.acted) || u.stunned ? ' done' : '';
    return `<div class="chip ${u.side === 'enemy' ? 'foe' : ''}${active}${done}" title="${u.name} — ${clsOf(u).label}, SPD ${u.spd}"><b>${clsOf(u).icon}</b>${u.name.split(' ').pop()}<span>${u.hp}♥</span></div>`;
  }).join('');
  const u = (S.hover && !S.hover.dead) ? S.hover : S.selected || players().find(v => !v.acted) || players()[0];
  if (u) showUnit(u);
  const sel = S.selected, canAct = S.phase === 'player' && sel && !sel.acted && !S.busy;
  $('btn-attack').disabled = !canAct;
  $('btn-skill').disabled = !canAct || sel.mp < clsOf(sel).skillMp;
  $('btn-skill').textContent = sel ? `✦ ${clsOf(sel).skill} (${clsOf(sel).skillMp} MP)` : '✦ Skill';
  $('btn-wait').disabled = !canAct;
  $('btn-undo').disabled = !(canAct && S.undoPos);
  $('btn-end').disabled = S.phase !== 'player' || S.busy;
  const t = terrainAt(S.map, S.cursor.x, S.cursor.y);
  $('terrain-card').innerHTML = `<b>${t.name}</b> — ${t.desc}`;
}
function showUnit(u) {
  const c = clsOf(u);
  $('unit-card').innerHTML = `
    <div class="uhead"><div class="portrait" style="color:${c.color}">${c.icon}</div>
      <div><h2>${u.name}</h2><div class="cls">${c.label} · Lv ${u.lv} · ${u.side === 'player' ? 'Your banner' : 'Enemy'}</div>
      <div style="font-size:13px;color:#b8a888">${c.weapon} · range ${rangeOf(S.map, u).join('–')} · move ${u.move}${c.fly ? ' · flies' : ''}${u.stunned ? ' · <b style="color:#ffe066">STUNNED</b>' : ''}${u.acted ? ' · acted' : ''}</div></div></div>
    <div style="font-size:13px;margin-top:7px">HP ${u.hp}/${u.maxHp}</div>
    <div class="bar hp ${u.hp / u.maxHp < 0.3 ? 'low' : ''}"><i style="width:${u.hp / u.maxHp * 100}%"></i></div>
    <div style="font-size:13px">MP ${u.mp}/${u.maxMp}</div>
    <div class="bar mp"><i style="width:${u.maxMp ? u.mp / u.maxMp * 100 : 0}%"></i></div>
    ${u.side === 'player' ? `<div style="font-size:12px;color:#b8a888">XP ${u.xp}/100</div><div class="bar xp"><i style="width:${u.xp}%"></i></div>` : ''}
    <div class="statgrid">
      <div>ATK<b>${u.atk}</b></div><div>DEF<b>${u.def}</b></div><div>SPD<b>${u.spd}</b></div><div>MOV<b>${u.move}</b></div>
    </div>
    ${c.skill ? `<div class="skill-line">✦ <b>${c.skill}</b> (${c.skillMp} MP) — ${c.skillDesc}</div>` : ''}`;
}
function showForecast(atk, def, bonus = 0, label = '⚔ DAMAGE FORECAST') {
  const f = forecast(S.map, atk, def, bonus, S.units), el = $('forecast');
  el.classList.remove('hidden');
  el.innerHTML = `<h3>${label}</h3>
    <div class="fc-row"><span>${atk.name} → ${def.name}</span><b>${f.dmg} dmg · ${f.hit}% hit · ${f.crit}% crit</b></div>
    <div class="fc-row"><span>${def.name} HP ${def.hp} → ${Math.max(0, def.hp - f.dmg)}</span>${f.kills ? '<span class="fc-kill">LETHAL ✦</span>' : '<span>survives</span>'}</div>
    ${f.flank ? '<div class="fc-row"><span>Flanking ally beside foe</span><b>+1 dmg · +10 hit</b></div>' : ''}
    <div class="fc-row"><span>Counter</span><b>${f.counter ? `${f.cDmg} dmg · ${f.cHit}% hit` : 'none'}</b></div>
    ${f.cKills ? '<div class="fc-row"><span class="fc-kill">⚠ Counter would fell ' + atk.name + '!</span></div>' : ''}`;
}
const hideForecast = () => $('forecast').classList.add('hidden');

// -------------------------------------------------------------- selection
function select(u) {
  S.selected = u; S.skillMode = false; S.undoPos = null;
  S.moveTiles = u.moved ? null : moveField(S.map, S.units, u);
  S.attackSet = new Set(attackTiles(S.map, u).map(([x, y]) => key(x, y)));
  S.cursor = { x: u.x, y: u.y };
  sfx.select(); refreshHud();
}
function deselect() {
  S.selected = null; S.moveTiles = null; S.attackSet = null;
  S.skillMode = false; S.pathPreview = null; hideForecast(); refreshHud();
}
function skillTiles(u) {
  const out = new Set();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y), occ = unitAt(S.units, x, y);
    if (u.cls === 'knight' || u.cls === 'lancer') { if (occ && occ.side === 'enemy' && d === 1) out.add(key(x, y)); }
    else if (u.cls === 'archer' || u.cls === 'mage') { if (d >= 2 && d <= 3) out.add(key(x, y)); }
    else if (u.cls === 'cleric') { if (occ && occ.side === 'player' && d <= 2) out.add(key(x, y)); }
  }
  return out;
}
async function animatePath(u, path) {
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1], [x1, y1] = path[i], t0 = performance.now();
    while (performance.now() - t0 < 130) {
      const t = (performance.now() - t0) / 130;
      u.px = x0 + (x1 - x0) * t; u.py = y0 + (y1 - y0) * t;
      await sleep(16);
    }
    u.px = x1; u.py = y1;
  }
  u.x = path[path.length - 1][0]; u.y = path[path.length - 1][1];
  u.px = u.x; u.py = u.y;
}
async function moveSelected(node) {
  const u = S.selected;
  S.busy = true; S.undoPos = { x: u.x, y: u.y };
  u.movedTiles = node.path.length - 1;
  sfx.move();
  await animatePath(u, node.path);
  u.moved = true; S.moveTiles = null; S.pathPreview = null;
  S.attackSet = new Set(attackTiles(S.map, u).map(([x, y]) => key(x, y)));
  S.busy = false;
  log(`${u.name} advances to ${terrainAt(S.map, u.x, u.y).name}. Attack, skill, or wait.`);
  refreshHud();
}

// ----------------------------------------------------------------- combat
async function strikeAnim(atk, def) {
  const ranged = dist(atk, def) > 1 || atk.cls === 'archer' || atk.cls === 'mage' || atk.cls === 'cultist';
  if (ranged) {
    const p = { x0: atk.x, y0: atk.y, x1: def.x, y1: def.y, t: 0, arc: atk.cls === 'archer' ? 46 : 18, r: atk.cls === 'archer' ? 3.4 : 6, color: clsOf(atk).color, arrow: atk.cls === 'archer' };
    S.projectiles.push(p);
    (atk.cls === 'archer' ? sfx.bow : sfx.magic)();
    while (p.t < 1) { p.t = Math.min(1, p.t + 0.09); await sleep(16); }
    S.projectiles = S.projectiles.filter(v => v !== p);
  } else {
    atk.lungeDir = [Math.sign(def.x - atk.x), Math.sign(def.y - atk.y)];
    sfx.sword();
    for (let i = 0; i <= 6; i++) { atk.lunge = Math.sin(i / 6 * Math.PI); await sleep(22); }
    atk.lunge = 0;
  }
}
async function applyDamage(atk, def, result) {
  if (!result.hit) {
    floater(def.x, def.y, 'MISS', '#cfd8e3', 19); sfx.miss();
    log(`${atk.name} strikes — ${def.name} slips aside!`);
    await sleep(340); return;
  }
  def.hp -= result.dmg; def.flash = 0.4; S.shake = result.crit ? 7 : 3.5;
  burst(def.x, def.y, result.crit ? '#ffe066' : '#ff8a5c', result.crit ? 26 : 15);
  floater(def.x, def.y, (result.crit ? 'CRIT ' : '') + '-' + result.dmg, result.crit ? '#ffe066' : '#ffb0a0', result.crit ? 27 : 22);
  (result.crit ? sfx.crit : sfx.hurt)();
  log(`${atk.name} hits ${def.name} for ${result.dmg}${result.crit ? ' — a critical blow!' : ''}.`);
  await sleep(430);
  if (def.hp <= 0 && !def.dead) {
    def.dead = true; def.hp = 0;
    burst(def.x, def.y, clsOf(def).color, 34, 170);
    floater(def.x, def.y, 'FALLEN', '#ff5d5d', 24); sfx.die();
    log(`✦ ${def.name} has fallen!`);
    if (atk.side === 'player' && gainXp(atk, 55)) { floater(atk.x, atk.y, 'LEVEL UP!', '#ffe066', 24); sfx.level(); log(`★ ${atk.name} reaches level ${atk.lv}!`); }
    await sleep(420);
  } else if (atk.side === 'player' && gainXp(atk, 22)) {
    floater(atk.x, atk.y, 'LEVEL UP!', '#ffe066', 24); sfx.level(); log(`★ ${atk.name} reaches level ${atk.lv}!`);
  }
}
async function resolveAttack(atk, def, bonus = 0, opts = {}) {
  await strikeAnim(atk, def);
  const result = rollStrike(S.map, atk, def, bonus, rng, S.units);
  await applyDamage(atk, def, result);
  if (!opts.noCounter && !def.dead && !atk.dead && !def.stunned && inRange(S.map, def, atk.x, atk.y)) {
    await sleep(180);
    log(`${def.name} counterattacks!`);
    await strikeAnim(def, atk);
    await applyDamage(def, atk, rollStrike(S.map, def, atk, 0, rng, S.units));
  }
}
async function finishAction(u) {
  u.acted = true;
  if (S.selected === u) deselect();
  S.threat = threatTiles(S.map, S.units, 'enemy');
  refreshHud();
  if (checkEnd()) return;
  if (S.phase === 'player' && players().every(v => v.acted)) {
    log('Every hero has acted — the enemy moves.');
    await sleep(650);
    if (S.phase === 'player') endTurn();
  }
}
async function playerAttack(def) {
  const u = S.selected; if (!u || S.busy) return;
  S.busy = true; hideForecast(); refreshHud();
  await resolveAttack(u, def);
  S.busy = false;
  await finishAction(u);
}
async function playerSkill(tx, ty) {
  const u = S.selected, c = clsOf(u);
  if (!u || S.busy || u.mp < c.skillMp) return;
  S.busy = true; u.mp -= c.skillMp; hideForecast();
  log(`✦ ${u.name} unleashes ${c.skill}!`);
  if (u.cls === 'knight' || u.cls === 'lancer') {
    const def = unitAt(S.units, tx, ty);
    const bonus = u.cls === 'knight' ? 4 : Math.min(8, u.movedTiles * 2);
    await resolveAttack(u, def, bonus, { noCounter: u.cls === 'knight' });
    if (u.cls === 'knight' && !def.dead) { def.stunned = true; floater(def.x, def.y, 'STUNNED', '#ffe066', 20); log(`${def.name} is stunned and will lose a turn.`); }
  } else if (u.cls === 'cleric') {
    const ally = unitAt(S.units, tx, ty), healed = Math.min(14, ally.maxHp - ally.hp);
    ally.hp += healed; ally.stunned = false;
    burst(ally.x, ally.y, '#9be15d', 22, 90);
    floater(ally.x, ally.y, '+' + healed + ' HP', '#7ee08a', 23); sfx.heal();
    log(`☀ ${u.name} mends ${ally.name} for ${healed} HP.`);
    if (gainXp(u, 26)) { floater(u.x, u.y, 'LEVEL UP!', '#ffe066', 24); sfx.level(); }
    await sleep(520);
  } else {
    // area skills: volley cross / falling star 3x3
    const tiles = u.cls === 'archer'
      ? [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]
      : [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => [tx + dx, ty + dy]));
    const p = { x0: u.x, y0: u.y, x1: tx, y1: ty, t: 0, arc: 90, r: 7, color: c.color, arrow: u.cls === 'archer' };
    S.projectiles.push(p); (u.cls === 'archer' ? sfx.bow : sfx.magic)();
    while (p.t < 1) { p.t = Math.min(1, p.t + 0.07); await sleep(16); }
    S.projectiles = S.projectiles.filter(v => v !== p);
    S.shake = 8;
    for (const [x, y] of tiles) if (inBoard(x, y)) burst(x, y, c.color, 13, 120);
    const victims = tiles.map(([x, y]) => unitAt(S.units, x, y)).filter(v => v && (u.cls === 'mage' || v.side === 'enemy'));
    for (const v of victims) {
      const dmg = Math.max(2, u.atk + 2 - v.def - terrainAt(S.map, v.x, v.y).def);
      await applyDamage(u, v, { hit: true, crit: false, dmg });
    }
    if (!victims.length) log('The blast scorches empty ground.');
  }
  S.busy = false;
  await finishAction(u);
}

// -------------------------------------------------------------- enemy AI
async function endTurn() {
  if (S.phase !== 'player' || S.busy) return;
  deselect();
  S.phase = 'enemy'; banner('ENEMY PHASE'); sfx.enemyTurn(); refreshHud();
  await sleep(900);
  for (const u of enemies()) {
    if (u.dead || S.phase !== 'enemy') continue;
    S.activeUnit = u; refreshHud();
    if (u.stunned) {
      u.stunned = false;
      floater(u.x, u.y, 'STUNNED', '#ffe066', 19);
      log(`${u.name} reels, stunned, and loses the turn.`);
      await sleep(620); continue;
    }
    const plan = planEnemy(S.map, S.units, u);
    if (!plan) continue;
    if (plan.node.path.length > 1) { sfx.move(); await animatePath(u, plan.node.path); }
    let target = plan.target && !plan.target.dead && inRange(S.map, u, plan.target.x, plan.target.y) ? plan.target : null;
    if (!target) target = players().filter(v => inRange(S.map, u, v.x, v.y))
      .sort((a, b) => forecast(S.map, u, b).dmg - forecast(S.map, u, a).dmg)[0] || null;
    if (target) { showForecast(u, target, 0, '⚠ INCOMING'); await sleep(420); hideForecast(); await resolveAttack(u, target); }
    else await sleep(260);
    refreshHud();
    if (checkEnd()) return;
  }
  S.activeUnit = null;
  S.round++;
  for (const u of S.units) {
    if (u.dead) continue;
    u.acted = false; u.moved = false; u.movedTiles = 0;
    u.mp = Math.min(u.maxMp, u.mp + 2);
    const t = terrainAt(S.map, u.x, u.y);
    if (t.heal && u.hp < u.maxHp) {
      const healed = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += healed; floater(u.x, u.y, '+' + healed, '#7ee08a', 18);
      if (u.side === 'player') log(`The Banner Fort restores ${healed} HP to ${u.name}.`);
    }
  }
  S.phase = 'player';
  S.threat = threatTiles(S.map, S.units, 'enemy');
  banner('PLAYER PHASE · ROUND ' + S.round); sfx.turn();
  log(`— Round ${S.round}. MP restored. —`);
  refreshHud();
}
function checkEnd() {
  const bossDead = S.map.bossWin && S.units.some(u => u.cls === 'boss' && u.dead);
  if (!enemies().length || bossDead) { victory(); return true; }
  if (!players().length) { defeat(); return true; }
  return false;
}
function victory() {
  S.phase = 'won'; deselect(); sfx.win();
  const total = S.units.filter(u => u.side === 'player').length;
  const stars = starsFor(S.map, S.round, players().length, total);
  unlocked = Math.max(unlocked, Math.min(2, S.mapIndex + 1));
  try { localStorage.setItem('emberfall-unlocked', String(unlocked)); } catch { /* private mode */ }
  for (let i = 0; i < 5; i++) setTimeout(() => burst(2 + rng() * 8, 1 + rng() * 6, ['#ffe066', '#ff7a3c', '#7ee08a'][i % 3], 30, 190), i * 220);
  const last = S.mapIndex >= MAPS.length - 1;
  showSheet(`
    <div class="sigil">✦</div><h2>${last ? 'THE VALE IS FREE' : 'VICTORY'}</h2>
    <div class="stars">${'★'.repeat(stars)}<span class="off">${'★'.repeat(3 - stars)}</span></div>
    <p>${S.map.name} cleared in <b>${S.round} rounds</b> (par ${S.map.par}) with <b>${players().length}/${total}</b> heroes standing.</p>
    <p>${last ? 'The Ashen Herald is ash on the wind. The banner of Emberfall flies over a quiet vale — thank you for playing.' : 'The banner advances. The next map is unlocked.'}</p>
    <div class="row">
      ${last ? '' : `<button class="primary" id="ov-next">Next map: ${MAPS[S.mapIndex + 1].name} ▶</button>`}
      <button id="ov-replay">Replay map</button><button id="ov-title">Title</button>
    </div>`);
  if (!last) $('ov-next').onclick = () => { hideSheet(); loadMap(S.mapIndex + 1); banner(MAPS[S.mapIndex].name.toUpperCase()); };
  $('ov-replay').onclick = () => { hideSheet(); loadMap(S.mapIndex); };
  $('ov-title').onclick = showTitle;
  refreshHud();
}
function defeat() {
  S.phase = 'lost'; deselect(); sfx.lose();
  showSheet(`
    <div class="sigil">☾</div><h2>THE BANNER FALLS</h2>
    <p>Your heroes are scattered on ${S.map.name} in round ${S.round}. Hold the forts, mind the forecast, and bait foes out of the Cinderwood.</p>
    <div class="row"><button class="primary" id="ov-retry">Try again</button><button id="ov-title">Title</button></div>`);
  $('ov-retry').onclick = () => { hideSheet(); loadMap(S.mapIndex); };
  $('ov-title').onclick = showTitle;
  refreshHud();
}

// ---------------------------------------------------------------- overlays
function showSheet(html) { $('sheet').innerHTML = html; $('overlay').classList.remove('hidden'); }
function hideSheet() { $('overlay').classList.add('hidden'); S.paused = false; }
function showTitle() {
  S.phase = 'title'; deselect();
  showSheet(`
    <div class="sigil">✦</div><h1>EMBERFALL</h1><div class="sub">Tactics · Banner of the Ashen Vale</div>
    <p>Five heroes. Three maps. One banner. Command a knight, archer, mage, cleric and wyvern lancer across river, forest and throne — every move previews its damage, every forest and fort changes the maths.</p>
    <div class="cols">${['knight', 'archer', 'mage', 'cleric', 'lancer'].map(k => `<div class="card"><b style="color:${CLASSES[k].color}">${CLASSES[k].icon}</b><span>${CLASSES[k].label}</span>${CLASSES[k].skill}</div>`).join('')}</div>
    <div class="map-pick">${MAPS.map((m, i) => `<button data-map="${i}" ${i > unlocked ? 'disabled' : ''}>${i > unlocked ? '🔒 ' : ''}Map ${i + 1} · ${m.name}<small>${m.sub}</small></button>`).join('')}</div>
    <div class="row"><button class="primary" id="ov-start">⚔ Begin the campaign</button><button id="ov-how">How to play</button></div>`);
  $('ov-start').onclick = () => { initAudio(); hideSheet(); loadMap(0); banner('EMBER FORD'); };
  $('ov-how').onclick = showHelp;
  document.querySelectorAll('[data-map]').forEach(b => b.onclick = () => {
    initAudio(); hideSheet(); loadMap(Number(b.dataset.map)); banner(MAPS[S.mapIndex].name.toUpperCase());
  });
  refreshHud();
}
function showHelp() {
  const wasTitle = S.phase === 'title';
  showSheet(`
    <h2>How to play</h2>
    <div class="tut">${TUTORIAL.map(([h, b]) => `<p><b>${h}.</b> ${b}</p>`).join('')}
    <p><b>Keys.</b> WASD/arrows move the cursor, Enter selects, Tab cycles heroes, E ends the turn, Space waits, Esc cancels, P pauses, M mutes.</p>
    <p><b>Reading the board.</b> Blue tiles = movement, red = attack range, purple = skill target, red corner marks = tiles the enemy threatens next phase. The top bar is the turn order, fastest first.</p></div>
    <div class="row"><button class="primary" id="ov-back">${wasTitle ? 'Back to title' : 'Back to battle'}</button></div>`);
  $('ov-back').onclick = () => wasTitle ? showTitle() : hideSheet();
}
function showPause() {
  S.paused = true;
  showSheet(`
    <h2>❚❚ Paused</h2><p>${S.map.name} · Round ${S.round} · ${players().length} heroes vs ${enemies().length} foes.</p>
    <div class="row"><button class="primary" id="ov-resume">Resume</button><button id="ov-restart">Restart map</button><button id="ov-title">Title</button></div>`);
  $('ov-resume').onclick = hideSheet;
  $('ov-restart').onclick = () => { hideSheet(); loadMap(S.mapIndex); };
  $('ov-title').onclick = showTitle;
}

// ------------------------------------------------------------------- input
async function clickTile(x, y) {
  initAudio();
  if (S.phase !== 'player' || S.busy || S.paused) return;
  S.cursor = { x, y };
  const occ = unitAt(S.units, x, y), sel = S.selected;
  if (sel && S.skillMode && S.attackSet && S.attackSet.has(key(x, y))) { S.skillMode = false; await playerSkill(x, y); return; }
  if (sel && occ && occ.side === 'enemy' && S.attackSet && S.attackSet.has(key(x, y))) { await playerAttack(occ); return; }
  if (sel && S.moveTiles && S.moveTiles.has(key(x, y)) && !(occ && occ !== sel)) {
    const node = S.moveTiles.get(key(x, y));
    if (node.path.length > 1) { await moveSelected(node); return; }
  }
  if (occ && occ.side === 'player' && !occ.acted) { select(occ); return; }
  if (occ && occ.side === 'player' && occ.acted) { log(`${occ.name} has already acted this round.`); sfx.error(); return; }
  if (sel) deselect();
  refreshHud();
}
function tileFromEvent(ev) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - r.left) / r.width * COLS);
  const y = Math.floor((ev.clientY - r.top) / r.height * ROWS);
  return inBoard(x, y) ? { x, y } : null;
}
canvas.addEventListener('click', ev => { const t = tileFromEvent(ev); if (t) clickTile(t.x, t.y); });
canvas.addEventListener('mousemove', ev => {
  const t = tileFromEvent(ev); if (!t) return;
  S.cursor = t;
  S.hover = unitAt(S.units, t.x, t.y) || null;
  const sel = S.selected;
  S.pathPreview = sel && S.moveTiles && S.moveTiles.has(key(t.x, t.y)) ? S.moveTiles.get(key(t.x, t.y)).path : null;
  if (sel && S.hover && S.hover.side === 'enemy' && S.attackSet && S.attackSet.has(key(t.x, t.y)) && !S.skillMode) showForecast(sel, S.hover);
  else if (sel && S.skillMode && S.hover && S.hover.side === 'enemy' && (sel.cls === 'knight' || sel.cls === 'lancer') && S.attackSet.has(key(t.x, t.y)))
    showForecast(sel, S.hover, sel.cls === 'knight' ? 4 : Math.min(8, sel.movedTiles * 2), '✦ ' + clsOf(sel).skill.toUpperCase());
  else if (!S.busy) hideForecast();
  refreshHud();
});
canvas.addEventListener('mouseleave', () => { S.hover = null; S.pathPreview = null; hideForecast(); });
document.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { toggleSound(); return; }
  if (k === 'h') { showHelp(); return; }
  if (k === 'p' || (k === 'escape' && S.paused)) { S.paused ? hideSheet() : showPause(); return; }
  if (S.phase !== 'player' || S.busy || S.paused) return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    ev.preventDefault();
    S.cursor.x = Math.max(0, Math.min(COLS - 1, S.cursor.x + moves[k][0]));
    S.cursor.y = Math.max(0, Math.min(ROWS - 1, S.cursor.y + moves[k][1]));
    S.hover = unitAt(S.units, S.cursor.x, S.cursor.y) || null;
    refreshHud();
  } else if (k === 'enter') { ev.preventDefault(); clickTile(S.cursor.x, S.cursor.y); }
  else if (k === 'tab') {
    ev.preventDefault();
    const ready = players().filter(u => !u.acted);
    if (ready.length) select(ready[(ready.indexOf(S.selected) + 1) % ready.length]);
  } else if (k === 'e') endTurn();
  else if (k === ' ') { ev.preventDefault(); waitSelected(); }
  else if (k === 'escape') { S.skillMode ? (S.skillMode = false, select(S.selected)) : deselect(); }
});
async function waitSelected() {
  const u = S.selected;
  if (!u || S.busy || S.phase !== 'player') return;
  log(`${u.name} holds position on ${terrainAt(S.map, u.x, u.y).name}.`);
  burst(u.x, u.y, '#ffe9bd', 8, 70);
  await finishAction(u);
}
function toggleSound() {
  initAudio();
  $('btn-sound').textContent = setMuted(!isMuted()) ? '♪ Off' : '♪ On';
}
$('btn-end').onclick = () => { initAudio(); endTurn(); };
$('btn-wait').onclick = () => waitSelected();
$('btn-attack').onclick = () => {
  const u = S.selected; if (!u) return;
  S.skillMode = false;
  S.attackSet = new Set(attackTiles(S.map, u).map(([x, y]) => key(x, y)));
  log(`${u.name}: click a foe on a red tile (range ${rangeOf(S.map, u).join('–')}).`);
  refreshHud();
};
$('btn-skill').onclick = () => {
  const u = S.selected; if (!u) return;
  S.skillMode = true;
  S.attackSet = skillTiles(u);
  log(`✦ ${clsOf(u).skill}: ${clsOf(u).skillDesc} Click a purple tile.`);
  sfx.select(); refreshHud();
};
$('btn-undo').onclick = () => {
  const u = S.selected;
  if (!u || !S.undoPos || S.busy) return;
  u.x = u.px = S.undoPos.x; u.y = u.py = S.undoPos.y;
  u.moved = false; u.movedTiles = 0; S.undoPos = null;
  select(u); log(`${u.name} steps back. Move again freely.`);
};
$('btn-help').onclick = showHelp;
$('btn-pause').onclick = () => S.paused ? hideSheet() : showPause();
$('btn-sound').onclick = toggleSound;

// -------------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.paused) {
    S.time += dt;
    for (const u of S.units) u.flash = Math.max(0, u.flash - dt);
    S.particles = S.particles.filter(p => (p.life -= dt) > 0);
    for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
    S.floaters = S.floaters.filter(f => (f.life -= dt) > 0);
    for (const f of S.floaters) f.y -= 34 * dt;
    S.shake = Math.max(0, S.shake - dt * 26);
  }
  ctx.save();
  if (S.shake > 0) ctx.translate((rng() - 0.5) * S.shake, (rng() - 0.5) * S.shake);
  drawBoard(ctx, S);
  ctx.restore();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------- screenshot staging
function stageShot(name) {
  if (name === 'cover' || name === 'start') {
    loadMap(0); hideSheet();
    const put = (n, x, y) => { const u = S.units.find(v => v.name === n); u.x = u.px = x; u.y = u.py = y; return u; };
    put('Ser Bram', 6, 3); put('Wren', 5, 4); put('Kael', 8, 5); put('Mother Sefa', 4, 6);
    const iso = put('Isolde', 5, 5);
    S.round = 3; S.threat = threatTiles(S.map, S.units, 'enemy');
    select(iso);
    log('Round 3 at the bridge: blue = Isolde’s move, red = her spell range.');
    log('Kael crossed the river; the raiders close in from the east bank.');
    refreshHud();
  } else if (name === 'move' || name === 'play') {
    loadMap(0); hideSheet();
    const kael = S.units.find(u => u.name === 'Kael');
    select(kael);
    S.pathPreview = S.moveTiles.get(key(8, 5))?.path || null;
    S.cursor = { x: 8, y: 5 };
    log('Kael flies over the Glasswater — six tiles of sky.');
    refreshHud();
  } else if (name === 'forecast') {
    loadMap(0); hideSheet();
    const bram = S.units.find(u => u.name === 'Ser Bram');
    const raider = S.units.filter(u => u.name === 'Raider').find(u => u.x === 8 && u.y === 6);
    bram.x = bram.px = 9; bram.y = bram.py = 6; bram.moved = true; bram.movedTiles = 5;
    const kael = S.units.find(u => u.name === 'Kael');
    kael.x = kael.px = 8; kael.y = kael.py = 7; // flanking ally beside the raider
    const iso = S.units.find(u => u.name === 'Isolde');
    iso.x = iso.px = 6; iso.y = iso.py = 5;
    const wren = S.units.find(u => u.name === 'Wren');
    wren.x = wren.px = 5; wren.y = wren.py = 4;
    S.round = 4;
    select(bram); S.moveTiles = null; S.undoPos = { x: 4, y: 8 };
    S.hover = raider; S.cursor = { x: raider.x, y: raider.y };
    log('Forecast: Bram strikes the raider — Kael flanks for +1 dmg, +10 hit.');
    refreshHud(); showForecast(bram, raider);
  } else if (name === 'victory' || name === 'end') {
    loadMap(0); hideSheet();
    for (const u of enemies()) { u.dead = true; u.hp = 0; }
    S.round = 6;
    victory();
  } else if (name === 'level2') {
    loadMap(1); hideSheet();
    select(S.units.find(u => u.name === 'Wren'));
  } else {
    loadMap(0); showTitle();
  }
}
stageShot(params.get('shot') || 'title');
requestAnimationFrame(frame);
void TERRAIN; void dist;
