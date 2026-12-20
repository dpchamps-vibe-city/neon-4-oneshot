# EVERWILD — Chronicles of the Endless Reach

An infinite procedurally generated browser roguelike RPG built with pure ES Modules, HTML5 Canvas, Kenney Roguelike pixel-art paper-doll & tile spritesheets, custom ACE Music V1 Flash soundtrack, and Sony Woosh sound effects. Zero build step and 100% ready for GitHub Pages.

## Playing & Deploying on GitHub Pages

- **Local preview**: serve the repository root over HTTP (e.g. `python3 -m http.server 8080` or `npx serve .`) and open `http://localhost:8080/`.
- **GitHub Pages**: push to GitHub and enable **Settings → Pages → Deploy from a branch (`main` / `/(root)`)**. All asset URLs are relative (`./...`), `.nojekyll` is included, and all save/chronicle state persists cleanly in browser `localStorage` with JSON export/import.

## Highlights

- **Infinite Chunk-Streamed World & Procedural Multi-Floor Dungeons**: Seeded deterministic overworld spanning **6 distinct biomes** (Sunlit Meadow, Whispering Pinewoods, Amber Autumn Vale, Sunken Dunes, Frostpeak Highlands, Blighted Mire) with villages, ranger camps, bandit strongholds, corrupted Waystones, and enterable 3-floor procedural crypts with Boss Sanctums.
- **Dynamic Living Environment**: Full Dawn/Day/Dusk/Night lighting cycle with flickering campfires, forges, cottage windows, street lanterns, torches, and glowing crystal shaders; biome-specific weather (petals, butterflies, falling leaves, rain, thunderstorms, snow, arcane spores, night fireflies).
- **Live Paper-Doll Equipment & Combat**: Equip Weapons (6 archetypes: Sword, Dagger, Axe/Hammer, Spear/Halberd, Bow, Arcane Staff — each with a unique `Q` Signature Skill), Armor, Helmets, Shields, and Relics that visibly render on your hero sprite. Dodge-roll with i-frames & Perfect-Dodge Counterstrikes, Elemental Runes, and 20 synergistic Roguelike Level-Up Blessings.
- **Relationships, Gifts & Recruitable Companions**: Befriend and build Sworn Bonds with named Blacksmiths, Alchemists, Innkeepers, Mystics, and Wandering Adventurers through conversation, quests, and favorite gifts — unlocking shop discounts, permanent Sworn Bond Auras, and AI Party Companions who fight alongside you and share a `R` Sworn Rally skill.
- **Forging, Enchanting & Campfire Cooking**: Upgrade equipped gear from `+1` to `+10` at Blacksmith Forges, infuse elemental runes with Arcane Crystals, and cook buff stews or brew potions at campfires.
- **Lethal Roguelike Combat & Die-Learn-Grow Loop**: Tighter HP pools, diminishing-returns armor mitigation, swing movement commitment, pack-alert hunting groups, **Champion Elites** (*Frenzied, Blazing, Frostborne, Vampiric*), **2-Phase Enraging Bosses** with progressive telegraph rings, dangerous **Night-Enraged Wilds**, **Fallen Soul Beacon** gold corpse-runs, tailored post-mortem Tactical Lessons, and permanent **Shrine of Echoes (Soul Embers 🔥)** legacy upgrades across runs!
- **Mobile & Touch Ready**: Automatic multi-touch virtual analog thumbstick, ergonomic right-thumb Attack/Dodge/Skill/Rally/Context-Interact cluster, smart mobile auto-aim assist, direct tap-to-interact, and responsive portrait & landscape HUD layouts (plus a manual Touch Controls toggle in `⚙️`).
- **Custom Adaptive Audio**: 4 crossfading original music tracks (`music_meadow`, `music_village`, `music_dungeon`, `music_combat`) and 14 bespoke sound effects in `./assets/audio/`.

## Controls

| Key / Input | Action |
|---|---|
| `W A S D` / Arrow Keys | Move |
| `Left Click` / `Space` | Attack (aimed toward cursor) |
| `Right Click` / `Shift` | Dodge Dash (invulnerability frames + Perfect Dodge counter) |
| `Q` | Weapon Signature Skill |
| `R` | Companion Sworn Rally / Sunflare Burst |
| `E` / `F` (or click adjacent NPC/Object) | Interact (Talk, Open Chest, Gather, Mine, Cook, Travel, Enter Dungeon) |
| `1` – `4` | Quick Consumables (Potions, Stews, Waystone Recall Scroll) |
| `I` / `Tab` | Hero Pack, Equipment & Paper-Doll |
| `J` / `B` | Quest Chronicle & NPC Relationships Ledger |
| `C` | Campfire Cooking & Alchemy |
| `M` | World Atlas & Waystone Fast Travel |
| `L` | Open Level-Up Blessing Draft |
| `Esc` | Menu, Audio Volume, Save / JSON Export & Import |
