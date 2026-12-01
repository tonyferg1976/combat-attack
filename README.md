# Combat Attack: Iron & Wing

A top-down scrolling shooter for the browser (PC and phone). You fight as a **tank** on the ground and a **fighter plane** in the air, switching between them as you go. Blast your way through levels that each end in boss fights.

All graphics, sound effects and music are generated in code. There are no image or audio files and nothing to install.

## Play

Open `index.html` in any modern browser, or play online at **https://tonyferg1976.github.io/combat-attack/** once GitHub Pages is turned on (Settings → Pages → Deploy from branch `main`, folder `/ (root)`).

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | Arrows / WASD | Left stick / D-pad | Drag anywhere |
| Fire | Automatic (Space if auto-fire is off) | A | Automatic |
| Smart bomb | B | B / X | BOMB button |
| Special (Tank POUND / Plane ROLL) | Shift | Y / bumpers | POUND / ROLL button |
| Pause | P / Esc | Start | ❚❚ button |
| Mute | M | | |

## What's in this build

### Phase 2: shop and saving

- **Shop** (title screen, level clear and game over), with four tabs:
  - **Upgrades** (permanent): Reinforced Armour, Hot Rounds (damage), Turbo Engine, Pre-Charged Guns, Bomb Bay, Quick Recharge, Coin Magnet, Spare Pilot (extra lives)
  - **Items** (used up automatically on your next run): Shield Charge, Repair Kit (auto-heals when health is low), Bomb Crate, Extra Life
  - **Paint:** six paint jobs each for the tank and the plane, previewed live
  - **Loadout:** buy and equip the weapon you start each level with
- **Checkpoints:** progress is saved at every section. CONTINUE on the title screen picks up where you left off, and game over offers RETRY SECTION.
- **Lifetime stats** saved (kills, bosses, coins earned, play time), plus a RESET PROGRESS option in Settings
- Chain Lightning now has a longer range, so it can reach bosses from the bottom of the screen

### Phase 1: core game

- **Engine:** canvas renderer scaled for any screen, fixed-step game loop, keyboard + touch + gamepad input
- **Two vehicles**
  - **Tank:** tough and slow, with an auto-aiming turret. Rocks and crates block it, and it crushes infantry. Special: **Ground Pound** shockwave.
  - **Plane:** fast and agile. Its guns hit air units, and it auto-drops bombs on ground targets under the reticle. Special: **Barrel Roll** (brief invincibility).
- **Switch gates:** runways that transform you between tank and plane mid-section, with a full animation
- **Five weapons with five power levels each:** Cannon, Spread, Laser, Homing Missiles, Flamethrower (tank) / Chain Lightning (plane)
- **Pickups:** Power, Repair, Shield, Rapid Fire, Magnet, Smart Bomb, 1-Up, plus coins
- **Level 1: Green Valley,** in three sections:
  1. Tank section → mini-boss **Armoured Convoy** (destroy the escorts to enrage the command APC)
  2. Plane section → mini-boss **Twin-Rotor Gunship** (sweeping chin gun, homing missile pods, drone swarm)
  3. Plane → switch gate → Tank → main boss **Ironclad** (four turrets shield its armoured core; three phases with a sweeping beam cannon, mines and reinforcements)
- **Sound:** synthesized sound effects, plus chiptune music for the title, level, mini-boss, boss and results screens
- **Menus:** title, level select, settings (music/SFX volume, auto-fire, difficulty, screen shake), how to play, pause, game over with coin continues, level-clear stats
- **Saving:** coins, high scores, unlocked levels and settings are kept in the browser

## Roadmap

| Phase | Content |
|---|---|
| 1 ✅ | Core engine, both vehicles, weapons, pickups, sound, Level 1 + 3 bosses |
| 2 ✅ | Shop (upgrades, consumables, paint jobs, loadouts), checkpoints and expanded saving |
| 3 | Levels 2–5: Desert Canyon, Frozen Tundra, Jungle Ruins, Ocean Strike |
| 4 | Levels 6–10: Volcano Core, Neon City, Storm Skies, Alien Swamp, Orbital Station + final boss |
| 5 | Polish, balancing, mobile tuning |

## Testing shortcuts

Add URL parameters to jump around while testing:

- `?level=1&section=3`: start at a given level and section
- `&boss=1`: skip straight to the section's boss
- `&god=1`: enemy bullets can't hurt you

## Project layout

```
index.html        page shell
css/style.css     layout
js/util.js        maths helpers, constants
js/audio.js       Web Audio sound effects + music sequencer and songs
js/input.js       keyboard / touch / gamepad
js/save.js        browser save data
js/particles.js   explosions, sparks, floating text, screen shake
js/draw.js        vector art for vehicles and units
js/themes.js      level themes and the scrolling background
js/weapons.js     player weapons, bullets, pickups
js/player.js      tank / plane player
js/enemies.js     regular enemies and obstacles
js/bosses.js      boss framework + boss designs
js/levels.js      level data and wave patterns
js/ui.js          menus and HUD
js/shop.js        the shop screen and its catalogue
js/game.js        game flow, collisions, rendering
js/main.js        boot + main loop
```
