// Emberfall Tactics — all names, maps and numbers are original to this game.
export const COLS = 12, ROWS = 9, TILE = 72;

export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, def: 0, avoid: 0, desc: 'Open ground. No bonus.' },
  'R': { name: 'Old Ember Road', cost: 1, def: 0, avoid: 5, desc: 'Firm footing: +5 avoid.' },
  'F': { name: 'Cinderwood', cost: 2, def: 2, avoid: 20, desc: 'Cover: +2 DEF, +20 avoid. Slow to cross.' },
  'H': { name: 'Watch Hill', cost: 2, def: 1, avoid: 10, high: true, desc: 'High ground: +1 DEF, +10 avoid, +1 range for bow & spell.' },
  'W': { name: 'Glasswater', cost: 99, def: 0, avoid: 0, water: true, desc: 'Deep river. Only the wyvern rider may cross.' },
  'M': { name: 'Basalt Crag', cost: 99, def: 0, avoid: 0, desc: 'Sheer rock. Impassable.' },
  'T': { name: 'Banner Fort', cost: 1, def: 3, avoid: 15, heal: 6, desc: 'Fortified: +3 DEF, +15 avoid, heals 6 HP each round.' },
  'B': { name: 'Rune Bridge', cost: 1, def: 1, avoid: 0, desc: 'A narrow bridge over the Glasswater. +1 DEF.' },
};

export const CLASSES = {
  knight: { label: 'Ember Knight', icon: '♞', weapon: 'Oathblade', hp: 34, mp: 6, atk: 11, def: 7, spd: 5, move: 4, range: [1, 1], hit: 92, crit: 8, color: '#e8b34b', skill: 'Shield Bash', skillMp: 3, skillDesc: 'Strike for +4 damage and stun the foe for a round.' },
  archer: { label: 'Thorn Archer', icon: '➶', weapon: 'Yew Longbow', hp: 24, mp: 6, atk: 10, def: 4, spd: 8, move: 4, range: [2, 3], hit: 94, crit: 14, color: '#7ee08a', skill: 'Thorn Volley', skillMp: 4, skillDesc: 'Rain arrows on a tile and its neighbours (range 2–3).' },
  mage:   { label: 'Cinder Mage', icon: '✦', weapon: 'Ashwood Staff', hp: 22, mp: 12, atk: 13, def: 3, spd: 6, move: 4, range: [1, 2], hit: 90, crit: 10, color: '#ff7a3c', skill: 'Falling Star', skillMp: 5, skillDesc: 'Blast a 3×3 area at range 2–3. Friendly fire applies!' },
  cleric: { label: 'Dawn Cleric', icon: '☀', weapon: 'Dawn Mace', hp: 25, mp: 12, atk: 8, def: 5, spd: 6, move: 4, range: [1, 1], hit: 90, crit: 5, color: '#ffe9a8', skill: 'Mend', skillMp: 3, skillDesc: 'Restore 14 HP to an ally within range 2 and cleanse stun.' },
  lancer: { label: 'Wyvern Lancer', icon: '♜', weapon: 'Sky Lance', hp: 28, mp: 6, atk: 11, def: 5, spd: 9, move: 6, range: [1, 1], hit: 93, crit: 12, color: '#57b7ff', fly: true, skill: 'Sky Charge', skillMp: 3, skillDesc: '+2 damage per tile moved this turn (max +8). Flies over water.' },
  brigand:{ label: 'Ash Brigand', icon: '⚔', weapon: 'Notched Axe', hp: 26, mp: 4, atk: 10, def: 4, spd: 6, move: 4, range: [1, 1], hit: 88, crit: 8, color: '#c96a5a' },
  cultist:{ label: 'Veil Cultist', icon: '☾', weapon: 'Gloom Bolt', hp: 20, mp: 10, atk: 12, def: 2, spd: 5, move: 4, range: [1, 2], hit: 88, crit: 8, color: '#b48ce8' },
  hound:  { label: 'Cinder Hound', icon: '♟', weapon: 'Ember Fangs', hp: 20, mp: 0, atk: 9, def: 3, spd: 10, move: 6, range: [1, 1], hit: 92, crit: 16, color: '#e07840' },
  warden: { label: 'Basalt Warden', icon: '♟', weapon: 'Stone Maul', hp: 40, mp: 4, atk: 12, def: 9, spd: 3, move: 3, range: [1, 1], hit: 86, crit: 5, color: '#9a8f7d' },
  boss:   { label: 'The Ashen Herald', icon: '♛', weapon: 'Herald’s Brand', hp: 52, mp: 10, atk: 15, def: 8, spd: 7, move: 4, range: [1, 2], hit: 92, crit: 14, color: '#ff5d5d' },
};

const P = (cls, name, x, y, lv = 1) => ({ cls, name, x, y, lv, side: 'player' });
const E = (cls, name, x, y, lv = 1) => ({ cls, name, x, y, lv, side: 'enemy' });

export const MAPS = [
  {
    name: 'Ember Ford', sub: 'Hold the bridge, break the raiders',
    objective: 'Defeat every raider. The bridge is the only dry crossing — your lancer flies.',
    par: 7,
    grid: [
      '..FF....FF..',
      '.F..HH...F..',
      '....HH..WW..',
      '.RRRRRRBWWF.',
      '..F..R.WW...',
      '....FR.WW.H.',
      '.H..FR.WW...',
      '....FR..F.F.',
      '..T.RR....T.',
    ],
    units: [
      P('knight', 'Ser Bram', 4, 8), P('archer', 'Wren', 3, 7), P('mage', 'Isolde', 5, 8),
      P('cleric', 'Mother Sefa', 2, 8), P('lancer', 'Kael', 6, 7),
      E('brigand', 'Raider', 8, 2), E('brigand', 'Raider', 9, 4), E('hound', 'Hound', 10, 3),
      E('cultist', 'Veil Acolyte', 10, 1), E('brigand', 'Raider', 8, 6), E('warden', 'Bridge Warden', 7, 3, 2),
    ],
  },
  {
    name: 'Cinderwood Ambush', sub: 'The trees hide teeth',
    objective: 'Rout the ambush. Forest cover cuts both ways — bait them onto the road.',
    par: 8,
    grid: [
      'FFF....FFF..',
      'FF..HH..FF..',
      'F..H..H...F.',
      '..RRRRRRR...',
      '.FR.FF.RF.T.',
      '..R.FF.R....',
      '.HR....R.HF.',
      '..RRRRRR....',
      '.T...FF...T.',
    ],
    units: [
      P('knight', 'Ser Bram', 1, 8, 2), P('archer', 'Wren', 2, 7, 2), P('mage', 'Isolde', 0, 7, 2),
      P('cleric', 'Mother Sefa', 1, 6, 2), P('lancer', 'Kael', 3, 8, 2),
      E('hound', 'Hound', 5, 1), E('hound', 'Hound', 8, 2), E('brigand', 'Ambusher', 6, 4),
      E('brigand', 'Ambusher', 9, 5), E('cultist', 'Veil Acolyte', 10, 1, 2), E('cultist', 'Veil Acolyte', 7, 0),
      E('warden', 'Crag Warden', 10, 7, 2), E('brigand', 'Ambusher', 11, 4),
    ],
  },
  {
    name: 'Throne of Ash', sub: 'The Herald waits',
    objective: 'Slay the Ashen Herald (♛) or rout his guard. Forts heal — hold them.',
    par: 9, bossWin: true,
    grid: [
      'M..T....T..M',
      '.FF.HHHH.FF.',
      '..F.H..H.F..',
      '.RRR....RRR.',
      '....FMMF....',
      '.H..FMMF..H.',
      '..RR....RR..',
      '.F.RRTTRR.F.',
      '....R..R....',
    ],
    units: [
      P('knight', 'Ser Bram', 4, 8, 3), P('archer', 'Wren', 3, 7, 3), P('mage', 'Isolde', 7, 8, 3),
      P('cleric', 'Mother Sefa', 5, 8, 3), P('lancer', 'Kael', 8, 7, 3),
      E('boss', 'Ashen Herald', 6, 1, 4), E('warden', 'Throne Warden', 5, 2, 3), E('warden', 'Throne Warden', 7, 2, 3),
      E('cultist', 'Veil Priest', 3, 1, 3), E('cultist', 'Veil Priest', 9, 1, 3),
      E('hound', 'Hound', 2, 4), E('hound', 'Hound', 9, 4), E('brigand', 'Herald’s Guard', 5, 4, 2),
      E('brigand', 'Herald’s Guard', 6, 4, 2),
    ],
  },
];

export const TUTORIAL = [
  ['Select a hero', 'Click a blue-banner hero (or Tab). Blue tiles are where they can move; red tiles are attack range.'],
  ['Move, then strike', 'Click a blue tile to move. Hover a foe in range to see the damage forecast, then click to attack. Undo is free until you act.'],
  ['Terrain matters', 'Forest and forts blunt damage and dodge blows. Hills extend bow and spell range. Only Kael’s wyvern crosses water.'],
  ['Flank together', 'An ally already beside your target grants +1 damage and +10 hit. The forecast shows it — pair heroes up before striking.'],
  ['Skills & MP', 'Each hero has a signature skill paid in MP, restored a little each round. Sefa mends, Isolde burns areas — mind friendly fire.'],
  ['Win the map', 'Rout the enemy (or fell the Herald on map 3) before your banner falls. Stars reward speed and survivors.'],
];
