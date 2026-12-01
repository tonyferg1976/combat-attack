# Combat Attack: Iron & Wing

A top-down scrolling shooter for the browser (PC and phone). You fight as a **tank** on the ground and a **fighter plane** in the air, switching between them as you go. Blast your way through levels that each end in boss fights.

All graphics, sound effects and music are generated in code. There are no image or audio files and nothing to install.

## Play

Open `index.html` in any modern browser. On a phone, use **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android) to install it like an app. You can or play online at **https://tonyferg1976.github.io/combat-attack/** once GitHub Pages is turned on (Settings → Pages → Deploy from branch `main`, folder `/ (root)`).

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | Arrows / WASD | Left stick / D-pad | Drag anywhere, or a floating joystick (Settings → Controls) |
| Fire | Automatic (Space if auto-fire is off) | A | Automatic |
| Smart bomb | B | B / X | BOMB button |
| Special (Tank POUND / Plane ROLL) | Shift | Y / bumpers | POUND / ROLL button |
| Pause | P / Esc | Start | ❚❚ button |
| Mute | M | | 🔊 button (top bar in game, bottom-left on menus) |

## What's in this build

### Phase 5: mobile controls and polish

- **Touch controls**
  - Choose **DRAG** (your vehicle follows your finger) or **JOYSTICK** (a thumb-stick appears wherever you touch) in Settings → Controls
  - Adjustable drag speed
  - Bigger BOMB and special buttons, lifted clear of the screen edge
  - Vibration on hits, deaths, bombs and boss kills (Android)
  - A first-play hint explains the controls
- **Fullscreen** option, plus **Add to Home Screen** support (app icon and manifest), so it launches like an app
- **Shop stop between sections:** after each mini-boss a VISIT SHOP button appears. Upgrades apply straight away.
- **Coins are worth more in later levels** (x1 for Levels 1–3, up to x4 for Level 10), so the full shop is reachable
- **Flash effects** toggle for anyone sensitive to screen flashes
- A level and section label on the HUD; the settings menu now has a separate Controls page


### Phase 4: Levels 6–10 and the final boss

| Level | Hazard | Mini-boss 1 | Mini-boss 2 | Main boss |
|---|---|---|---|---|
| 6 · Volcano Core | Lava lakes burn the tank; eruptions rain lava bombs | Magma Golem (rock armour, lava boulders, ground slams) | Lava Drill (burrows under you, erupts, spirals) | Inferno Dragon Mech (fire-breath sweeps, wing guns, dive attacks) |
| 7 · Neon City | Darkness: ground units only show near lights; searchlights call in drones if they spot you | Hover Police (spotlight that locks on, drone bay) | Rooftop Laser Grid (sweeping laser fences with a gap, so find it!) | Titan Robot (fist slams on your position, tracking eye laser, missiles) |
| 8 · Storm Skies | Wind gusts push the plane; lightning strikes (move out of the marked column) | War Blimp (broadsides, bomb bay) | Tesla Tower (arcs between pylons, zaps, lightning) | Sky Fortress (propeller armour, broadside cannons, fighters, beam) |
| 9 · Alien Swamp | Toxic pools slow and sting the tank; alien crawlers and spore pods | Spitter Beast (acid that leaves toxic puddles, homing spores) | Spore Pod Cluster (orbiting pods, pulsing spore rings) | Hive Queen (egg sacs hatch minions, acid rain, charges) |
| 10 · Orbital Station | Zero-g drift for both vehicles; asteroids; tank confined to the station deck | Twin Sentinels (deadly energy tether between them) | Core Defence Grid (rotating beam cross, shield nodes) | **The Mothership:** a three-stage final boss that turns the attacks of earlier bosses against you |

Also new:
- Beat Level 10 for a **MISSION COMPLETE** screen with fireworks and your all-time stats
- New enemies: alien crawlers, spore pods and asteroids
- Six new music tracks, including a final-boss theme
- Big bosses flash less when hit, so their colours stay readable


### Phase 3: Levels 2–5

| Level | Hazard | Mini-boss 1 | Mini-boss 2 | Main boss |
|---|---|---|---|---|
| 2 · Desert Canyon | Sandstorms cut visibility; mortars | Dune Raiders (orbiting buggies; leader rams you) | Scorpion Walker (claws, laser stinger, acid spit) | Sand Crawler (drone hangars, mortar cannons, sweeping sand beam) |
| 3 · Frozen Tundra | Icy ground makes the tank slide | Frost Hovercraft (ice-shard arcs, mines) | Ice-Breaker Cannon (shield generators, cluster shells, icicle rain, freeze ray) | Polar Mech (gatling, homing missiles, stomp waves, freeze breath that slows you) |
| 4 · Jungle Ruins | Tree canopy hides ground units; rain | Canopy Hunter (vanishes into the trees, ambushes) | Temple Gate (fire-beam eyes, rolling boulders, jade gem) | Stone Serpent (10-segment snake; each segment you break speeds it up) |
| 5 · Ocean Strike | Tank is confined to a causeway; gunboats on the water | Sea Devil Sub (dives and resurfaces with torpedoes) | Gunboat Pack (three boats; the last one goes berserk) | Super Carrier (launches jets, CIWS guns, radar-guided missiles) |

Also new in this phase:
- New enemies: dune buggies, gunboats, and mortars that lob shells at where you're standing (watch for the red target circles)
- Weather for every world: sand, snow, rain and sea spray
- Each level has its own music track, and the boss themes change key per level
- Difficulty ramps up across levels, with tougher enemies and bosses
- Balance: the tank's weapons hit harder so it keeps pace with the plane, and hit-flashes no longer turn bosses white
- The player's plane has a dark outline, so it stays visible over snow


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
| 3 ✅ | Levels 2–5: Desert Canyon, Frozen Tundra, Jungle Ruins, Ocean Strike |
| 4 ✅ | Levels 6–10: Volcano Core, Neon City, Storm Skies, Alien Swamp, Orbital Station + final boss |
| 5 ✅ | Polish, balancing, mobile controls |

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
js/bosses.js      boss framework + Level 1 bosses
js/bosses2.js     Level 2–5 bosses
js/bosses3.js     Level 6–10 bosses, including the Mothership
js/levels.js      level data and wave patterns
js/ui.js          menus and HUD
js/shop.js        the shop screen and its catalogue
js/game.js        game flow, collisions, rendering
js/main.js        boot + main loop
```
