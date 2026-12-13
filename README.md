[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/semutadv/tactics-game-entry/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/semutadv/tactics-game-entry/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

# Emberfall Tactics — Banner of the Ashen Vale

A complete turn-based tactics game built for the make.fun
[best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
competition ([bounty page](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)).
Static files, no network, desktop browser, keyboard + mouse.

Command five heroes — Ember Knight, Thorn Archer, Cinder Mage, Dawn Cleric
and a wyvern lancer who flies over rivers — across three maps (Ember Ford,
Cinderwood Ambush, Throne of Ash). Every hero shows a blue movement field
and red attack range, hovers preview exact damage / hit / crit / counter,
terrain (forest, hill, fort, bridge, water) and flanking change the maths, each class
has an MP skill, foes hunt your healer and take cover, and victories earn
1–3 stars for speed and survivors. Original canvas art, generated WebAudio
sound, tutorial, pause and a turn-order bar included.

## Play

Serve `game/` with any static server, or:

```sh
node serve.ts        # http://localhost:8080
```

Click a hero, click a blue tile to move, hover a foe for the forecast,
click to strike. Keys: WASD/arrows cursor, Enter select, Tab next hero,
E end turn, Space wait, Esc cancel, H help, P pause, M mute.

## Layout

- `game/index.html` + `game/style.css` — page and HUD
- `game/src/data.js` — terrain, classes, the three maps
- `game/src/engine.js` — movement fields, combat maths, enemy brain
- `game/src/render.js` — all canvas art, drawn in code
- `game/src/audio.js` — generated WebAudio music and effects
- `game/src/main.js` — flow, input, animation, screenshot staging
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes the dossier
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — four real renders of the game

## License

MIT — see `LICENSE`.
