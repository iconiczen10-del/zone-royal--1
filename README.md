# ⚔️ Zone Royale

A **2D top‑down battle royale** built entirely with vanilla JavaScript and HTML5 Canvas.  
Drop into a 4800×4800 map, loot weapons, survive the shrinking zone, and be the last one standing — against up to 50 AI bots.

![Version](https://img.shields.io/badge/version-1.9.0C-brightgreen)
![License](https://img.shields.io/badge/license-All%20Rights%20Reserved-red)
![Platform](https://img.shields.io/badge/platform-Web%20Browser-blue)

---

## 🎮 Play Now

**[▶️ Play Zone Royale](https://iconiczen10-del.github.io/zone-royale/)**


## 🧠 Game Modes

| Mode | Description |
|------|-------------|
| **Standard** | Classic battle royale — 15‑50 bots fight each other and you. |
| **THE Target** | You are the target. Bots prioritise hunting you (80% focus). Pings reveal your location every 10 seconds. |

---

## 🔫 Weapons

| Weapon | Damage | Range | Fire Rate |
|--------|--------|-------|-----------|
| Fists | 8 | 40px | Fast |
| Pistol | 18 | 350px | Medium |
| Shotgun | 12×5 | 200px | Slow |
| Shotgun Pro | 8×15 | 150px | Slow |
| Rifle | 22 | 500px | Very Fast |
| Sniper | 75 | 800px | Very Slow |

---

## 🎛️ Controls

| Key | Action |
|-----|--------|
| `WASD` / Arrow Keys | Move |
| Mouse | Aim |
| Left Click | Shoot |
| `R` | Reload |
| `F` | Use Heal (Bandage / Medkit) |
| `E` | Pick Up Loot / Open Crate |
| `1‑4` | Switch Weapon |
| `Tab` | Inventory & Stats |

---

## 🗺️ Map

- **Size:** 4800×4800 pixels
- **Structures:** 20 buildings, 80 trees, 50 bushes, 60 loot crates
- **Safe Zone:** Shrinks in 5 phases — stay inside or take damage

---

## 🤖 AI Bots

- **Count:** 15 / 25 / 40 / 50 (selectable)
- **Behaviour:** Wander, Loot, Chase, Engage, Flee Zone, Hunt (Target mode)
- **Abilities:** Auto‑loot crates, auto‑heal, weapon switching, vision‑based detection
- **Communication:** Bots speak via speech bubbles based on their state (v1.9.0C)

---

## 📊 Match Report

After every match, see a full breakdown:
- Kills, damage dealt/taken, accuracy
- Favourite weapon, weapon‑specific kills
- Distance travelled, zone phases survived
- Top killer bot, pings received (Target mode)
- Match duration and placement

---

## 🎧 Audio

All sounds are synthesised in real‑time using the **Web Audio API** — no external audio files.
- Unique sounds per weapon
- Spatial panning (sounds come from the correct direction)
- Environmental alerts (zone warning, crate open)
- UI sounds (reload, heal, low ammo)

---

## 🏗️ Architecture

Zone Royale is built with a **modular "one file, one job" architecture**.
