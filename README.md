# Map Completion Adventure

A browser-based 2D exploration game built with only **plain HTML, CSS, and JavaScript** (no frameworks or external libraries). Explore three handcrafted maps, clear the fog of war, discover special landmarks, collect relics, and reach **100%** completion.

## How to Run

Open [`index.html`](index.html) directly in any modern web browser. No server, build step, or internet connection is required.

## Levels

1. **Level 1 — The Forgotten Meadow**
   - Relaxed, beginner-friendly exploration with wide open spaces, no timer, and no moving blockers.
   - Discover **Cozy Hut**, **Trail Signboard**, **Stone Arch**, **Whispering Pond**, **Old Bridge**, **Treasure Spot**, and **Sunlit Shrine**.
2. **Level 2 — The Lost Ruins**
   - Tighter fog radius, courtyard walls, narrow corridors, **Patrol Guards**, a **Rolling Rock**, and a **2:00 countdown timer**.
   - Reach **100%** before time runs out!
3. **Level 3 — The Ember Highlands**
   - Dramatic highland maze palette with an amber gorge, **two narrow bridges**, dense obsidian walls, **Patrol Guards**, and **Rolling Rocks**.
   - Complete all three levels to reach the **Final Victory** screen.

## Controls

### Desktop
- **Move:** `W` `A` `S` `D` or **Arrow keys** (smooth 8-direction movement)

### Mobile / Tablet
- **Move:** On-screen directional pad (`▲ ◀ ▼ ▶`), displayed automatically on smaller screens

### Buttons
- **Level 1 / Level 2 / Level 3:** Switch between levels at any time
- **Start:** Begin exploring the current level
- **Pause / Resume:** Freeze and resume player movement, moving blockers, and timers
- **Restart:** Reset the current level completely
- **Next Level:** Appears after reaching **100%** on Level 1 or Level 2
- **Sound: On / Off:** Toggle built-in Web Audio sound effects

## Features

- **Permanent Fog of War:** Unexplored areas stay hidden under dark mist; visited areas remain permanently revealed.
- **Completion Percentage & Progress Bar:** Tracks explored `40×40` map cells from `0%` to `100%`.
- **Scoring Without Duplicates:** Earn points once for each newly explored cell (`+5`), relic (`+25`), and landmark (`+30` to `+150`).
- **Obstacle Collisions:** Trees, rocks, stone ruin walls, rivers/lakes (crossable via bridges), and moving blockers in Levels 2 and 3.
- **Visual & Audio Polish:** Sparkle particles, rising score popups, pulsing relics, discovery toast banners, and lightweight synthesized sound effects.

## Project Structure

- `index.html` — Page layout, HUD, level selector, canvas, action buttons, and mobile touch controls
- `style.css` — Adventure parchment & forest theme, responsive layout, progress bar, and button styling
- `script.js` — Game loop, level data, fog-of-war canvas, smooth movement, collisions, landmarks, hazards, effects, and Web Audio sound effects
