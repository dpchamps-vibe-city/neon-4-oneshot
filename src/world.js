// Infinite Deterministic Chunk World Generator + Multi-Floor Procedural Dungeons

import { fbm2D, hash2D, hash2DInt, hashString, SeededRandom } from './rng.js';
import { MAP } from './sprites.js';
import {
  BIOMES,
  DUNGEON_NAMES,
  NPC_FIRST_NAMES,
  NPC_ROLES,
  VILLAGE_PREFIXES,
  VILLAGE_SUFFIXES,
} from './content.js';

export const CHUNK_SIZE = 16; // 16x16 tiles per chunk
export const REGION_CHUNKS = 4; // 4x4 chunks = 64x64 tiles per macro-region

export function chunkKey(cx, cy) {
  return `${cx},${cy}`;
}

export function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

export class World {
  constructor(seedStr = 'EVERWILD-1') {
    this.seedStr = String(seedStr || 'EVERWILD-1');
    this.seed = hashString(this.seedStr);
    this.chunks = new Map();       // "cx,cy" -> Chunk
    this.regions = new Map();      // "rx,ry" -> RegionPOI
    this.modifiedObjects = new Map(); // "tx,ty" -> { looted, purified, harvestedAt, ... }
    this.discoveredWaystones = []; // [{ id, name, tx, ty, biome, purified }]
    this.discoveredPOIs = new Map(); // id -> { id, kind, name, tx, ty, biome, floorCount, cleared }
    this.clearedPoiIds = new Set();  // POI IDs whose boss/shrine has already been cleared

    // Active zone: 'overworld' or 'dungeon'
    this.mode = 'overworld';
    this.dungeon = null;
    this.overworldReturn = { x: 8, y: 8 };
  }

  // Compute deterministic biome at world tile (tx, ty)
  getBiomeId(tx, ty) {
    if (this.mode === 'dungeon') return 'dungeon';
    return this.getOverworldBiomeId(tx, ty);
  }

  getOverworldBiomeId(tx, ty) {
    const dist = Math.hypot(tx - 8, ty - 8);
    // Keep starting heartland lush & welcoming
    if (dist < 28) return 'meadow';

    const temp = fbm2D(tx * 0.0085 + 100, ty * 0.0085 - 50, this.seed + 11, 3);
    const moist = fbm2D(tx * 0.0085 - 75, ty * 0.0085 + 130, this.seed + 29, 3);
    const blight = fbm2D(tx * 0.011 + 220, ty * 0.011 + 40, this.seed + 71, 3);

    if (dist > 62 && blight > 0.64) return 'mire';
    if (dist > 46 && temp < 0.36) return 'frostpeaks';
    if (dist > 38 && temp > 0.63 && moist < 0.48) return 'desert';
    if (dist > 26 && temp > 0.50 && moist >= 0.44 && moist < 0.62) return 'autumn';
    if (moist > 0.56) return 'pinewoods';
    return 'meadow';
  }

  getOverworldBiome(tx, ty) {
    return BIOMES[this.getOverworldBiomeId(tx, ty)] || BIOMES.meadow;
  }

  getBiome(tx, ty) {
    return BIOMES[this.getBiomeId(tx, ty)] || BIOMES.meadow;
  }

  // Danger tier increases smoothly with distance from origin
  getDangerTier(tx, ty) {
    if (this.mode === 'dungeon' && this.dungeon) {
      return Math.max(1, Math.min(7, this.dungeon.baseTier + this.dungeon.floor - 1));
    }
    const dist = Math.hypot(tx - 8, ty - 8);
    const biome = this.getBiome(tx, ty);
    const distTier = 1 + Math.floor(dist / 36);
    return Math.max(1, Math.min(7, Math.round((distTier + biome.dangerBase) * 0.55)));
  }

  // Macro-region deterministic POI layout
  getRegion(rx, ry) {
    const key = `${rx},${ry}`;
    if (this.regions.has(key)) return this.regions.get(key);

    const rng = new SeededRandom(hash2DInt(rx, ry, this.seed + 503));
    const baseCx = rx * REGION_CHUNKS;
    const baseCy = ry * REGION_CHUNKS;

    // Origin region (0, 0) is ALWAYS our lush starting hamlet + nearby first crypt + bandit camp!
    if (rx === 0 && ry === 0) {
      const poi = {
        id: 'village_origin',
        rx, ry,
        kind: 'village',
        name: 'Willowbrook Hearth',
        cx: 0, cy: 0,
        tx: 8, ty: 8,
        biome: 'meadow',
        isStarter: true,
        // Extra starter points in adjacent chunks of region (0,0)
        subPois: [
          { id: 'dungeon_starter', kind: 'dungeon', name: 'Sunken Crypt of Willowbrook', cx: 1, cy: 0, tx: 24, ty: 8, tier: 1 },
          { id: 'camp_starter', kind: 'stronghold', name: 'Briarwood Bandit Camp', cx: 0, cy: 1, tx: 8, ty: 26, tier: 1 },
          { id: 'waystone_1', kind: 'waystone', name: 'Sunmeadow Waystone', cx: 2, cy: 1, tx: 40, ty: 24, tier: 1 },
        ],
      };
      this.regions.set(key, poi);
      return poi;
    }

    // Place main POI in one of the inner chunks of this 4x4 region
    const localCx = rng.int(1, 2);
    const localCy = rng.int(1, 2);
    const cx = baseCx + localCx;
    const cy = baseCy + localCy;
    const tx = cx * CHUNK_SIZE + 8;
    const ty = cy * CHUNK_SIZE + 8;
    const biome = this.getBiomeId(tx, ty);
    const dist = Math.hypot(tx - 8, ty - 8);

    const roll = rng.float();
    let kind;
    if (roll < 0.28) kind = 'village';
    else if (roll < 0.56) kind = 'dungeon';
    else if (roll < 0.74) kind = 'waystone';
    else if (roll < 0.88) kind = 'camp';
    else kind = 'stronghold';

    let name = '';
    if (kind === 'village') {
      name = rng.pick(VILLAGE_PREFIXES) + rng.pick(VILLAGE_SUFFIXES);
    } else if (kind === 'dungeon') {
      name = `${rng.pick(DUNGEON_NAMES)} of ${rng.pick(VILLAGE_PREFIXES)}fall`;
    } else if (kind === 'waystone') {
      name = `${BIOMES[biome].name.split(' ')[0]} Waystone`;
    } else if (kind === 'camp') {
      name = `${rng.pick(VILLAGE_PREFIXES)} Ranger Camp`;
    } else {
      name = `${rng.pick(VILLAGE_PREFIXES)} Raider Keep`;
    }

    const poi = {
      id: `${kind}_${rx}_${ry}`,
      rx, ry,
      kind,
      name,
      cx, cy,
      tx, ty,
      biome,
      tier: Math.max(1, Math.min(6, 1 + Math.floor(dist / 34))),
      subPois: [],
    };
    this.regions.set(key, poi);
    return poi;
  }

  // Find POI owning chunk (cx, cy) if any
  getPoiForChunk(cx, cy) {
    const rx = Math.floor(cx / REGION_CHUNKS);
    const ry = Math.floor(cy / REGION_CHUNKS);
    const reg = this.getRegion(rx, ry);
    if (reg.cx === cx && reg.cy === cy) return reg;
    if (reg.subPois) {
      for (const sp of reg.subPois) {
        if (sp.cx === cx && sp.cy === cy) return sp;
      }
    }
    return null;
  }

  // Raw height / water function (consistent across chunk seams!)
  isNaturalWater(tx, ty) {
    // Keep POI centers & roads dry!
    const cx = Math.floor(tx / CHUNK_SIZE);
    const cy = Math.floor(ty / CHUNK_SIZE);
    const poi = this.getPoiForChunk(cx, cy);
    if (poi) {
      const d = Math.hypot(tx - poi.tx, ty - poi.ty);
      if (d < 8.5) return false;
    }
    // Starter scenic pond just southwest of Willowbrook!
    if (Math.hypot(tx - (-5), ty - 14) < 4.3 || Math.hypot(tx - (-3), ty - 17) < 3.4) {
      return true;
    }
    const biome = this.getBiomeId(tx, ty);
    const n = fbm2D(tx * 0.048, ty * 0.048, this.seed + 199, 3);
    const threshold = biome === 'desert' ? 0.25 : biome === 'mire' ? 0.36 : 0.31;
    return n < threshold;
  }

  isRoad(tx, ty) {
    // Gentle meandering dirt roads along macro-grid lines near villages
    const rx = Math.floor(tx / (REGION_CHUNKS * CHUNK_SIZE));
    const ry = Math.floor(ty / (REGION_CHUNKS * CHUNK_SIZE));
    const warpX = Math.round((fbm2D(ty * 0.06, 13.7, this.seed + 311, 2) - 0.5) * 6);
    const warpY = Math.round((fbm2D(tx * 0.06, 41.3, this.seed + 317, 2) - 0.5) * 6);
    const roadX = rx * REGION_CHUNKS * CHUNK_SIZE + 8 + warpX;
    const roadY = ry * REGION_CHUNKS * CHUNK_SIZE + 8 + warpY;
    return Math.abs(tx - roadX) <= 1 || Math.abs(ty - roadY) <= 1;
  }

  getChunk(cx, cy) {
    const key = chunkKey(cx, cy);
    if (this.chunks.has(key)) return this.chunks.get(key);
    const chunk = this._generateChunk(cx, cy);
    this.chunks.set(key, chunk);
    return chunk;
  }

  _generateChunk(cx, cy) {
    const rng = new SeededRandom(hash2DInt(cx, cy, this.seed + 997));
    const baseTx = cx * CHUNK_SIZE;
    const baseTy = cy * CHUNK_SIZE;
    const poi = this.getPoiForChunk(cx, cy);

    const tiles = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const objects = []; // interactive objects { id, kind, tx, ty, ... }
    const npcs = [];    // static NPC spawn blueprints
    const enemies = []; // enemy spawn blueprints
    const lights = [];  // static light sources { tx, ty, radius, color, flicker }

    // 1. Base Terrain + Water Autotiling + Roads + Ground Decor
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = baseTx + lx;
        const ty = baseTy + ly;
        const biomeId = this.getBiomeId(tx, ty);
        const h = hash2D(tx, ty, this.seed + 7);
        const water = this.isNaturalWater(tx, ty);
        const road = !water && this.isRoad(tx, ty);

        let ground = MAP.GRASS_A;
        let overlay = null;
        let solid = false;
        let isWater = false;
        let tallTop = null;  // overhead tile (tree canopy / roof)
        let prop = null;     // midground prop tile

        if (water) {
          isWater = true;
          solid = true;
          // Autotile shoreline edges against neighboring non-water tiles
          const n = !this.isNaturalWater(tx, ty - 1);
          const s = !this.isNaturalWater(tx, ty + 1);
          const w = !this.isNaturalWater(tx - 1, ty);
          const e = !this.isNaturalWater(tx + 1, ty);
          if (n && w) ground = MAP.WATER_SHORE_TL;
          else if (n && e) ground = MAP.WATER_SHORE_TR;
          else if (s && w) ground = MAP.WATER_SHORE_BL;
          else if (s && e) ground = MAP.WATER_SHORE_BR;
          else if (n) ground = MAP.WATER_SHORE_T;
          else if (s) ground = MAP.WATER_SHORE_B;
          else if (w) ground = MAP.WATER_SHORE_L;
          else if (e) ground = MAP.WATER_SHORE_R;
          else ground = h < 0.72 ? MAP.WATER_DEEP : MAP.WATER_SHIMMER;

          // Waterlilies, rocks, occasional rowboat!
          if (!n && !s && !w && !e) {
            if (h > 0.96) overlay = MAP.LILY_FLOWER;
            else if (h > 0.925) overlay = MAP.LILYPAD_A;
            else if (h > 0.90) overlay = MAP.ROCK_WATER_A;
          } else if (biomeId === 'meadow' && h > 0.98) {
            overlay = MAP.BOAT;
          }
        } else {
          // Land ground per biome
          if (biomeId === 'meadow') {
            ground = h < 0.62 ? MAP.GRASS_A : MAP.GRASS_B;
          } else if (biomeId === 'pinewoods') {
            ground = h < 0.55 ? MAP.GRASS_LUSH : MAP.GRASS_LUSH_ALT;
          } else if (biomeId === 'autumn') {
            ground = MAP.AUTUMN_SOLID;
          } else if (biomeId === 'desert') {
            ground = h < 0.6 ? MAP.SAND_A : MAP.SAND_B;
          } else if (biomeId === 'frostpeaks') {
            ground = h < 0.5 ? MAP.STONE_A : h < 0.82 ? MAP.STONE_B : MAP.COBBLE;
          } else if (biomeId === 'mire') {
            ground = MAP.MIRE_SOLID;
          }

          if (road) {
            ground = (biomeId === 'frostpeaks') ? MAP.COBBLE : (h < 0.5 ? MAP.DIRT_A : MAP.DIRT_B);
          } else {
            // Subtle flowers / tufts / fallen leaves
            if (biomeId === 'meadow') {
              if (h > 0.94) overlay = MAP.FLOWER_RED;
              else if (h > 0.89) overlay = MAP.FLOWER_BLUE;
              else if (h > 0.85) overlay = MAP.FLOWER_WHITE;
              else if (h > 0.77) overlay = MAP.GRASS_TUFT_A;
            } else if (biomeId === 'pinewoods') {
              if (h > 0.94) overlay = MAP.MUSHROOM_BROWN;
              else if (h > 0.86) overlay = MAP.GRASS_TUFT_B;
            } else if (biomeId === 'autumn') {
              if (h > 0.91) overlay = MAP.LEAVES_ORANGE;
              else if (h > 0.85) overlay = MAP.LEAVES_GOLD;
            } else if (biomeId === 'mire') {
              if (h > 0.92) overlay = MAP.MUSHROOM_GLOW;
              else if (h > 0.86) overlay = MAP.LEAVES_PURPLE;
            }
          }
        }

        tiles[ly * CHUNK_SIZE + lx] = {
          tx, ty, biomeId, ground, overlay, prop, tallTop, solid, isWater, roof: null,
        };
      }
    }

    const setTile = (lx, ly, patch) => {
      if (lx < 0 || ly < 0 || lx >= CHUNK_SIZE || ly >= CHUNK_SIZE) return;
      Object.assign(tiles[ly * CHUNK_SIZE + lx], patch);
    };
    const getTile = (lx, ly) => {
      if (lx < 0 || ly < 0 || lx >= CHUNK_SIZE || ly >= CHUNK_SIZE) return null;
      return tiles[ly * CHUNK_SIZE + lx];
    };

    // Helper: Stamp a picturesque house (w x h wall/roof) with lit windows & door
    const placeHouse = (ox, oy, w, roofStyle, wallStyle, lit = true, banner = null) => {
      const roof = MAP[roofStyle] || MAP.ROOF_TERRA;
      const wMid = MAP[`WALL_${wallStyle}_MID`] || MAP.WALL_BEIGE_MID;
      const wBot = MAP[`WALL_${wallStyle}_BOT`] || MAP.WALL_BEIGE_BOT;
      // Roof rows (oy, oy+1)
      for (let rx = 0; rx < w; rx++) {
        const isL = rx === 0, isR = rx === w - 1;
        setTile(ox + rx, oy, {
          roof: isL ? roof.tl : isR ? roof.tr : roof.t,
          solid: false, prop: null,
        });
        setTile(ox + rx, oy + 1, {
          roof: isL ? roof.bl : isR ? roof.br : roof.b,
          solid: true, prop: wMid,
        });
        // Front wall row (oy+2)
        const isDoor = rx === Math.floor(w / 2);
        setTile(ox + rx, oy + 2, {
          prop: isDoor ? MAP.DOOR_WOOD : wBot,
          overlay: !isDoor && (rx === 1 || rx === w - 2) ? (lit ? MAP.WIN_LIT : MAP.WIN_DARK) : null,
          solid: true,
        });
        // Clear doorstep
        setTile(ox + rx, oy + 3, {
          ground: MAP.COBBLE, overlay: null, prop: null, solid: false,
        });
      }
      if (banner) {
        setTile(ox, oy + 2, { overlay: banner });
      }
      if (lit) {
        lights.push({ tx: baseTx + ox + w * 0.5, ty: baseTy + oy + 2.5, radius: 4.8, color: '#ffbd69', flicker: 0.08 });
      }
    };

    // 2. Stamp Macro-Region POI if this chunk owns one!
    if (poi) {
      if (poi.kind === 'village') {
        // Clear cozy cobblestone village square
        for (let ly = 2; ly <= 13; ly++) {
          for (let lx = 2; lx <= 13; lx++) {
            const d = Math.hypot(lx - 8, ly - 8);
            if (d < 6.4) {
              setTile(lx, ly, {
                ground: d < 3.6 ? MAP.COBBLE : MAP.DIRT_A,
                overlay: null, prop: null, solid: false, isWater: false,
              });
            }
          }
        }

        // Two charming buildings framing the square
        placeHouse(2, 1, 5, 'ROOF_TERRA', 'BEIGE', true, MAP.BANNER_RED);
        placeHouse(9, 1, 5, 'ROOF_TEAL', 'WOOD', true, MAP.BANNER_TEAL);

        // Central crackling Campfire & Ancient Village Waystone
        setTile(8, 8, { prop: MAP.CAMPFIRE_A, solid: true });
        objects.push({
          id: `campfire_${poi.id}`, kind: 'campfire', tx: baseTx + 8, ty: baseTy + 8,
          name: `${poi.name} Hearthfire`,
        });
        lights.push({ tx: baseTx + 8.5, ty: baseTy + 8.5, radius: 6.5, color: '#ff9642', flicker: 0.18 });

        // Village Waystone
        setTile(5, 8, { prop: MAP.WAYSTONE, solid: true });
        objects.push({
          id: `waystone_${poi.id}`, kind: 'waystone', tx: baseTx + 5, ty: baseTy + 8,
          name: `${poi.name} Waystone`, purified: !!poi.isStarter, biome: poi.biome,
        });
        lights.push({ tx: baseTx + 5.5, ty: baseTy + 8.5, radius: 5.0, color: '#69e5ff', flicker: 0.1 });

        // Blacksmith Forge & Anvil (left side of square)
        setTile(3, 10, { prop: MAP.FORGE_A, solid: true });
        setTile(4, 10, { prop: MAP.ANVIL, solid: true });
        objects.push({ id: `anvil_${poi.id}`, kind: 'anvil', tx: baseTx + 4, ty: baseTy + 10, name: 'Village Forge' });
        lights.push({ tx: baseTx + 3.5, ty: baseTy + 10.5, radius: 4.5, color: '#ff702e', flicker: 0.22 });

        // Herbalist / Market Stall (right side of square)
        setTile(11, 10, { prop: MAP.STALL_GREEN, solid: true });
        setTile(12, 10, { prop: MAP.STALL_POTIONS, solid: true });
        setTile(11, 11, { prop: MAP.BARREL, solid: true });

        // Street Lanterns & Signpost
        setTile(6, 5, { prop: MAP.LANTERN_A, solid: true });
        setTile(10, 5, { prop: MAP.LANTERN_A, solid: true });
        lights.push({ tx: baseTx + 6.5, ty: baseTy + 5.5, radius: 4.2, color: '#ffd27a', flicker: 0.08 });
        lights.push({ tx: baseTx + 10.5, ty: baseTy + 5.5, radius: 4.2, color: '#ffd27a', flicker: 0.08 });
        setTile(8, 12, { prop: MAP.SIGN_POST, solid: true });
        objects.push({
          id: `sign_${poi.id}`, kind: 'sign', tx: baseTx + 8, ty: baseTy + 12,
          name: poi.name,
          text: poi.isStarter
            ? `Welcome to ${poi.name}! East: Sunken Crypt. South: Briarwood Camp. Press [E] to speak with townsfolk or light Waystones.`
            : `${poi.name} — Safe haven in the ${BIOMES[poi.biome]?.name || 'Reach'}.`,
        });

        // Flower fence border at bottom corners
        setTile(4, 13, { prop: MAP.FENCE_H, solid: true });
        setTile(5, 13, { prop: MAP.FENCE_H, solid: true });
        setTile(11, 13, { prop: MAP.FENCE_H, solid: true });
        setTile(12, 13, { prop: MAP.FENCE_H, solid: true });

        // Starter bonus supply chest in Willowbrook!
        if (poi.isStarter) {
          setTile(13, 7, { prop: MAP.CHEST_CLOSED, solid: true });
          objects.push({
            id: `chest_starter_${poi.id}`, kind: 'chest', tx: baseTx + 13, ty: baseTy + 7,
            tier: 1, name: 'Wayfarer Supply Chest',
          });
        }

        // Spawn 4-5 distinct named Villagers + a Recruitable Companion!
        const roles = poi.isStarter
          ? ['blacksmith', 'alchemist', 'innkeeper', 'mystic', 'companion_knight']
          : rng.shuffle(['blacksmith', 'alchemist', 'innkeeper', 'mystic', 'companion_knight', 'companion_ranger', 'companion_mage']).slice(0, 4);
        const offsets = [[4, 11], [12, 11], [7, 6], [10, 6], [9, 9]];
        const usedNames = new Set();
        roles.forEach((roleId, idx) => {
          const def = NPC_ROLES[roleId];
          let nm = rng.pick(NPC_FIRST_NAMES);
          while (usedNames.has(nm)) nm = rng.pick(NPC_FIRST_NAMES);
          usedNames.add(nm);
          const [ox, oy] = offsets[idx % offsets.length];
          npcs.push({
            id: `npc_${poi.id}_${roleId}`,
            name: nm,
            role: roleId,
            villageName: poi.name,
            tx: baseTx + ox + 0.5,
            ty: baseTy + oy + 0.5,
            appearance: rng.pick(def.appearances),
            tier: poi.tier || 1,
          });
        });
      } else if (poi.kind === 'dungeon') {
        // Ruined Crypt Plaza & Entrance
        for (let ly = 4; ly <= 12; ly++) {
          for (let lx = 4; lx <= 12; lx++) {
            const d = Math.hypot(lx - 8, ly - 8);
            if (d < 4.8) {
              setTile(lx, ly, {
                ground: d < 2.8 ? MAP.FLOOR_STONE : MAP.COBBLE_MOSS,
                overlay: null, prop: null, solid: false, isWater: false,
              });
            }
          }
        }
        // Crypt facade
        for (let lx = 6; lx <= 10; lx++) {
          setTile(lx, 5, { prop: MAP.WALL_DARK_MID, solid: true });
          setTile(lx, 6, { prop: lx === 8 ? MAP.DOOR_CRYPT : MAP.WALL_DARK_BOT, solid: lx !== 8 });
        }
        setTile(6, 7, { prop: MAP.TORCH_A, solid: true });
        setTile(10, 7, { prop: MAP.TORCH_A, solid: true });
        lights.push({ tx: baseTx + 6.5, ty: baseTy + 7.5, radius: 4.5, color: '#ff8a38', flicker: 0.2 });
        lights.push({ tx: baseTx + 10.5, ty: baseTy + 7.5, radius: 4.5, color: '#ff8a38', flicker: 0.2 });

        setTile(5, 9, { prop: MAP.GRAVE_A, solid: true });
        setTile(11, 9, { prop: MAP.GRAVE_STONE_CROSS, solid: true });

        objects.push({
          id: poi.id,
          kind: 'dungeon_entrance',
          tx: baseTx + 8, ty: baseTy + 6,
          name: poi.name,
          tier: poi.tier || 1,
          biome: poi.biome || this.getBiomeId(poi.tx, poi.ty),
        });

        // Guards outside dungeon
        const biome = BIOMES[poi.biome || this.getBiomeId(poi.tx, poi.ty)] || BIOMES.meadow;
        for (let i = 0; i < 3; i++) {
          enemies.push({
            id: `guard_${poi.id}_${i}`,
            enemyId: rng.pick(biome.enemies),
            tx: baseTx + 6 + i * 2 + 0.5,
            ty: baseTy + 10.5,
            tier: poi.tier || 1,
          });
        }
      } else if (poi.kind === 'waystone') {
        // Ancient Corrupted Waystone Dais + Boss/Elite Guardian!
        for (let ly = 4; ly <= 12; ly++) {
          for (let lx = 4; lx <= 12; lx++) {
            const d = Math.hypot(lx - 8, ly - 8);
            if (d < 4.5) {
              setTile(lx, ly, {
                ground: d < 2.5 ? MAP.FLOOR_STONE : MAP.COBBLE_MOSS,
                overlay: null, prop: null, solid: false, isWater: false,
              });
            }
          }
        }
        setTile(8, 7, { prop: MAP.WAYSTONE, solid: true });
        setTile(5, 6, { prop: MAP.STATUE_BOT, tallTop: MAP.STATUE_TOP, solid: true });
        setTile(11, 6, { prop: MAP.STATUE_BOT, tallTop: MAP.STATUE_TOP, solid: true });
        setTile(6, 10, { prop: MAP.TORCH_A, solid: true });
        setTile(10, 10, { prop: MAP.TORCH_A, solid: true });
        lights.push({ tx: baseTx + 8.5, ty: baseTy + 7.5, radius: 6.0, color: '#b56bff', flicker: 0.16 });

        objects.push({
          id: poi.id,
          kind: 'waystone',
          tx: baseTx + 8, ty: baseTy + 7,
          name: poi.name,
          purified: false,
          biome: poi.biome || this.getBiomeId(poi.tx, poi.ty),
        });

        // Guardian + Reward Chest
        setTile(8, 5, { prop: MAP.CHEST_CLOSED, solid: true });
        objects.push({
          id: `chest_${poi.id}`, kind: 'chest', tx: baseTx + 8, ty: baseTy + 5,
          tier: (poi.tier || 1) + 1, name: 'Ancient Waystone Coffer',
        });

        const biome = BIOMES[poi.biome || this.getBiomeId(poi.tx, poi.ty)] || BIOMES.meadow;
        enemies.push({
          id: `boss_${poi.id}`,
          enemyId: biome.boss,
          tx: baseTx + 8.5,
          ty: baseTy + 9.5,
          tier: poi.tier || 1,
          isBoss: true,
        });
      } else if (poi.kind === 'camp') {
        // Friendly Ranger / Wandering Caravan Camp!
        for (let ly = 4; ly <= 12; ly++) {
          for (let lx = 4; lx <= 12; lx++) {
            if (Math.hypot(lx - 8, ly - 8) < 4.5) {
              setTile(lx, ly, { ground: MAP.DIRT_A, overlay: null, prop: null, solid: false, isWater: false });
            }
          }
        }
        // Two tents (2x2)
        setTile(5, 5, { prop: MAP.TENT_GREEN_TL, solid: true });
        setTile(6, 5, { prop: MAP.TENT_GREEN_TR, solid: true });
        setTile(5, 6, { prop: MAP.TENT_GREEN_BL, solid: true });
        setTile(6, 6, { prop: MAP.TENT_GREEN_BR, solid: true });

        setTile(10, 5, { prop: MAP.TENT_TAN_TL, solid: true });
        setTile(11, 5, { prop: MAP.TENT_TAN_TR, solid: true });
        setTile(10, 6, { prop: MAP.TENT_TAN_BL, solid: true });
        setTile(11, 6, { prop: MAP.TENT_TAN_BR, solid: true });

        setTile(8, 8, { prop: MAP.CAMPFIRE_A, solid: true });
        objects.push({ id: `campfire_${poi.id}`, kind: 'campfire', tx: baseTx + 8, ty: baseTy + 8, name: `${poi.name} Fire` });
        lights.push({ tx: baseTx + 8.5, ty: baseTy + 8.5, radius: 6.0, color: '#ff9642', flicker: 0.2 });

        setTile(6, 9, { prop: MAP.CHEST_SMALL, solid: true });
        objects.push({ id: `chest_${poi.id}`, kind: 'chest', tx: baseTx + 6, ty: baseTy + 9, tier: poi.tier || 1, name: 'Scout Supply Box' });

        // Recruitable Ranger or Mage NPC!
        const roleId = rng.pick(['companion_ranger', 'companion_mage', 'companion_knight']);
        const def = NPC_ROLES[roleId];
        npcs.push({
          id: `npc_${poi.id}`,
          name: rng.pick(NPC_FIRST_NAMES),
          role: roleId,
          villageName: poi.name,
          tx: baseTx + 9.5,
          ty: baseTy + 8.5,
          appearance: rng.pick(def.appearances),
          tier: poi.tier || 1,
        });
      } else if (poi.kind === 'stronghold') {
        // Hostile Bandit/Monster Camp with Boss & Loot!
        for (let ly = 3; ly <= 13; ly++) {
          for (let lx = 3; lx <= 13; lx++) {
            if (Math.hypot(lx - 8, ly - 8) < 5.2) {
              setTile(lx, ly, { ground: MAP.DIRT_B, overlay: null, prop: null, solid: false, isWater: false });
            }
          }
        }
        // Palisade perimeter with entrance south
        for (let lx = 4; lx <= 12; lx++) {
          setTile(lx, 4, { prop: MAP.FENCE_H, solid: true });
          if (lx < 7 || lx > 9) setTile(lx, 12, { prop: MAP.FENCE_H, solid: true });
        }
        setTile(5, 5, { prop: MAP.TENT_TAN_TL, solid: true });
        setTile(6, 5, { prop: MAP.TENT_TAN_TR, solid: true });
        setTile(5, 6, { prop: MAP.TENT_TAN_BL, solid: true });
        setTile(6, 6, { prop: MAP.TENT_TAN_BR, solid: true });
        setTile(8, 8, { prop: MAP.CAMPFIRE_A, solid: true });
        lights.push({ tx: baseTx + 8.5, ty: baseTy + 8.5, radius: 5.5, color: '#ff7a30', flicker: 0.2 });

        setTile(10, 6, { prop: MAP.CHEST_CLOSED, solid: true });
        objects.push({ id: `chest_${poi.id}`, kind: 'chest', tx: baseTx + 10, ty: baseTy + 6, tier: (poi.tier || 1) + 1, name: 'Warlord Plunder Chest' });

        const biome = BIOMES[poi.biome || this.getBiomeId(poi.tx, poi.ty)] || BIOMES.meadow;
        enemies.push({
          id: `boss_${poi.id}`, enemyId: biome.boss, tx: baseTx + 8.5, ty: baseTy + 8.4, tier: poi.tier || 1, isBoss: true,
        });
        // Formidable guard formation: ranged archer + aggressive melee raiders flanking the camp!
        const guardPool = poi.id === 'camp_starter'
          ? ['bandit_cutthroat', 'bandit_archer', 'bandit_cutthroat', 'goblin_archer']
          : [rng.pick(biome.enemies), rng.pick(biome.enemies), rng.pick(biome.enemies), rng.pick(biome.enemies)];
        const guardSpots = [[5.5, 10.5], [11.5, 10.5], [6.5, 6.8], [10.8, 7.2]];
        guardPool.forEach((eid, i) => {
          const [gx, gy] = guardSpots[i];
          enemies.push({
            id: `mob_${poi.id}_${i}`, enemyId: eid,
            tx: baseTx + gx, ty: baseTy + gy, tier: poi.tier || 1,
          });
        });
      }
    }

    // 3. Natural Foliage (Trees, Bushes, Rocks, Harvestable Herbs, Mineable Ore, Wild Chests)
    const isNearPoiCenter = (lx, ly) => poi && Math.hypot(lx - 8, ly - 8) < 6.8;
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const t = getTile(lx, ly);
        if (t.solid || t.isWater || t.prop || t.roof || isNearPoiCenter(lx, ly)) continue;
        const tx = baseTx + lx;
        const ty = baseTy + ly;
        if (this.isRoad(tx, ty)) continue;

        const r = rng.float();
        const forestNoise = fbm2D(tx * 0.09, ty * 0.09, this.seed + 701, 2);
        const biomeId = t.biomeId;

        const treeChance =
          biomeId === 'pinewoods' ? (forestNoise > 0.44 ? 0.24 : 0.06) :
          biomeId === 'autumn'    ? (forestNoise > 0.48 ? 0.18 : 0.05) :
          biomeId === 'meadow'    ? (forestNoise > 0.54 ? 0.16 : 0.04) :
          biomeId === 'frostpeaks'? (forestNoise > 0.52 ? 0.12 : 0.03) :
          biomeId === 'mire'      ? (forestNoise > 0.50 ? 0.11 : 0.03) :
          0.03;

        if (r < treeChance) {
          if (biomeId === 'meadow') {
            if (rng.chance(0.55)) { t.prop = MAP.TREE_GREEN_BOT; t.tallTop = MAP.TREE_GREEN_TOP; }
            else if (rng.chance(0.5)) { t.prop = MAP.PINE_GREEN_BOT; t.tallTop = MAP.PINE_GREEN_TOP; }
            else t.prop = MAP.TREE_GREEN_SM;
          } else if (biomeId === 'pinewoods') {
            if (rng.chance(0.65)) { t.prop = MAP.PINE_DARK_BOT; t.tallTop = MAP.PINE_DARK_TOP; }
            else { t.prop = MAP.TREE_TEAL_BOT; t.tallTop = MAP.TREE_TEAL_TOP; }
          } else if (biomeId === 'autumn') {
            if (rng.chance(0.6)) { t.prop = MAP.TREE_AUTUMN_BOT; t.tallTop = MAP.TREE_AUTUMN_TOP; }
            else { t.prop = MAP.PINE_AUTUMN_BOT; t.tallTop = MAP.PINE_AUTUMN_TOP; }
          } else if (biomeId === 'desert') {
            t.prop = rng.pick([MAP.CACTUS_A, MAP.CACTUS_B, MAP.CACTUS_FLOWER, MAP.DEAD_TREE_SM]);
          } else if (biomeId === 'frostpeaks') {
            if (rng.chance(0.6)) { t.prop = MAP.PINE_DARK_BOT; t.tallTop = MAP.PINE_DARK_TOP; }
            else t.prop = MAP.ROCK_GREY_A;
          } else if (biomeId === 'mire') {
            if (rng.chance(0.5)) { t.prop = MAP.DEAD_TREE_BOT; t.tallTop = MAP.DEAD_TREE_TOP; }
            else t.prop = MAP.TREE_TEAL_SM;
          }
          t.solid = true;
        } else if (r < treeChance + 0.025) {
          // Bush or decorative rock
          t.prop = biomeId === 'autumn' ? MAP.BUSH_AUTUMN
                 : biomeId === 'desert' ? MAP.ROCK_BROWN_A
                 : biomeId === 'frostpeaks' ? MAP.ROCK_GREY_MOSS
                 : biomeId === 'mire' ? MAP.MUSHROOM_RED
                 : rng.pick([MAP.BUSH_GREEN, MAP.BUSH_FLOWER, MAP.ROCK_MOSS_A]);
          t.solid = true;
        } else if (r < treeChance + 0.036) {
          // Harvestable Herb!
          const b = BIOMES[biomeId] || BIOMES.meadow;
          const herbId = rng.pick(b.herbs);
          objects.push({ id: `herb_${tx}_${ty}`, kind: 'herb', itemId: herbId, tx, ty });
        } else if (r < treeChance + 0.044) {
          // Mineable Ore / Crystal Vein!
          const b = BIOMES[biomeId] || BIOMES.meadow;
          objects.push({ id: `ore_${tx}_${ty}`, kind: 'ore', itemId: b.ore, tx, ty });
          t.solid = true;
        }
      }
    }

    // Occasional hidden wilderness Treasure Chest or Roadside Campfire!
    if (!poi && rng.chance(0.32)) {
      const lx = rng.int(3, 12), ly = rng.int(3, 12);
      const t = getTile(lx, ly);
      if (t && !t.solid && !t.isWater) {
        t.prop = MAP.CHEST_CLOSED;
        t.solid = true;
        objects.push({
          id: `chest_wild_${cx}_${cy}`, kind: 'chest',
          tx: baseTx + lx, ty: baseTy + ly,
          tier: this.getDangerTier(baseTx + lx, baseTy + ly),
          name: 'Hidden Wilderness Chest',
        });
      }
    }

    // 4. Wilderness Monster Packs (never inside safe villages or friendly camps!)
    const isSafePoi = poi && (poi.kind === 'village' || poi.kind === 'camp');
    if (!isSafePoi) {
      const mobCount = (cx === 0 && cy === 0) ? 0 : rng.int(3, 5);
      // Spawn coordinated hunting packs (cluster near a pack center so wild encounters feel tense!)
      const packCx = rng.int(4, CHUNK_SIZE - 5);
      const packCy = rng.int(4, CHUNK_SIZE - 5);
      for (let i = 0; i < mobCount; i++) {
        const lx = Math.max(2, Math.min(CHUNK_SIZE - 3, packCx + rng.int(-3, 3)));
        const ly = Math.max(2, Math.min(CHUNK_SIZE - 3, packCy + rng.int(-3, 3)));
        const t = getTile(lx, ly);
        if (!t || t.solid || t.isWater) continue;
        const b = BIOMES[t.biomeId] || BIOMES.meadow;
        const tier = this.getDangerTier(t.tx, t.ty);
        enemies.push({
          id: `wild_${cx}_${cy}_${i}`,
          enemyId: rng.pick(b.enemies),
          tx: t.tx + 0.5,
          ty: t.ty + 0.5,
          tier,
        });
      }
    }

    return {
      cx, cy, key: chunkKey(cx, cy),
      tiles, objects, npcs, enemies, lights, poi,
      bakedCanvas: null, // lazily baked by renderer for 60fps terrain!
    };
  }

  // =========================================================================
  // PROCEDURAL MULTI-FLOOR DUNGEON GENERATOR
  // =========================================================================
  enterDungeon(entranceObj, floor = 1) {
    if (this.mode === 'overworld') {
      this.overworldReturn = { x: entranceObj.tx + 0.5, y: entranceObj.ty + 1.5 };
    }
    const seed = hash2DInt(entranceObj.tx, entranceObj.ty, this.seed + floor * 1337);
    const rng = new SeededRandom(seed);
    const W = 40, H = 40;
    const tiles = new Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        tiles[y * W + x] = {
          tx: x, ty: y, biomeId: 'dungeon',
          ground: null, overlay: null, prop: MAP.WALL_DARK_MID, tallTop: null, roof: null,
          solid: true, isWater: false, void: true,
        };
      }
    }

    const carveRect = (rx, ry, rw, rh) => {
      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          if (x <= 1 || y <= 1 || x >= W - 2 || y >= H - 2) continue;
          const t = tiles[y * W + x];
          t.void = false;
          t.solid = false;
          t.prop = null;
          t.ground = (x + y) % 2 === 0 ? MAP.FLOOR_STONE : MAP.FLOOR_STONE_ALT;
        }
      }
    };

    // Generate 8-10 connected rooms
    const rooms = [];
    for (let attempt = 0; attempt < 45 && rooms.length < 9; attempt++) {
      const rw = rng.int(5, 9);
      const rh = rng.int(5, 8);
      const rx = rng.int(3, W - rw - 4);
      const ry = rng.int(3, H - rh - 4);
      const overlaps = rooms.some(
        (r) => rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y
      );
      if (!overlaps) {
        carveRect(rx, ry, rw, rh);
        rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: Math.floor(rx + rw / 2), cy: Math.floor(ry + rh / 2) });
      }
    }

    // Connect rooms with 2-tile wide corridors
    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1];
      const b = rooms[i];
      let x = a.cx, y = a.cy;
      while (x !== b.cx) {
        carveRect(x, y, 2, 2);
        x += x < b.cx ? 1 : -1;
      }
      while (y !== b.cy) {
        carveRect(x, y, 2, 2);
        y += y < b.cy ? 1 : -1;
      }
    }

    // Decorate walls bordering carved floors
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const t = tiles[y * W + x];
        if (!t.void) continue;
        const belowOpen = !tiles[(y + 1) * W + x].void;
        const nearOpen =
          belowOpen ||
          !tiles[(y - 1) * W + x].void ||
          !tiles[y * W + (x - 1)].void ||
          !tiles[y * W + (x + 1)].void;
        if (nearOpen) {
          t.void = false;
          t.prop = belowOpen ? MAP.WALL_DARK_BOT : MAP.WALL_DARK_TOP;
          t.ground = MAP.FLOOR_STONE;
        }
      }
    }

    const objects = [];
    const enemies = [];
    const lights = [];

    const startRoom = rooms[0];
    const endRoom = rooms[rooms.length - 1];
    const isBossFloor = floor >= 3;
    const baseTier = entranceObj.tier || 1;
    const floorTier = Math.min(7, baseTier + floor - 1);

    // Exit / Stairs Up in Start Room
    tiles[startRoom.cy * W + startRoom.cx].prop = MAP.STAIRS_UP;
    objects.push({
      id: `stairs_up_${floor}`,
      kind: 'dungeon_exit',
      tx: startRoom.cx, ty: startRoom.cy,
      name: floor === 1 ? 'Exit to Surface' : `Ascend to Floor ${floor - 1}`,
    });
    lights.push({ tx: startRoom.cx + 0.5, ty: startRoom.cy + 0.5, radius: 5.5, color: '#8ad8ff', flicker: 0.1 });

    // Stairs Down or Boss Portal in End Room
    if (!isBossFloor) {
      tiles[endRoom.cy * W + endRoom.cx].prop = MAP.STAIRS_DOWN;
      objects.push({
        id: `stairs_down_${floor}`,
        kind: 'dungeon_deeper',
        tx: endRoom.cx, ty: endRoom.cy,
        name: `Descend to Floor ${floor + 1}`,
      });
    } else {
      // Boss Sanctum!
      tiles[endRoom.cy * W + endRoom.cx].prop = MAP.WAYSTONE;
      objects.push({
        id: `boss_portal_${floor}`,
        kind: 'dungeon_exit',
        tx: endRoom.cx, ty: endRoom.cy - 1,
        name: 'Return Portal to Surface',
      });
      const biome = BIOMES[entranceObj.biome] || BIOMES.dungeon;
      const bossId = floorTier >= 5 ? 'arch_lich' : biome.boss;
      enemies.push({
        id: `dungeon_boss_${floor}`,
        enemyId: bossId,
        tx: endRoom.cx + 0.5,
        ty: endRoom.cy + 1.2,
        tier: floorTier + 1,
        isBoss: true,
      });
      // Golden Boss Treasure Chests!
      const c1x = Math.max(endRoom.x + 1, endRoom.cx - 2);
      const c2x = Math.min(endRoom.x + endRoom.w - 2, endRoom.cx + 2);
      tiles[(endRoom.y + 1) * W + c1x].prop = MAP.CHEST_CLOSED;
      tiles[(endRoom.y + 1) * W + c1x].solid = true;
      objects.push({ id: `boss_chest_1`, kind: 'chest', tx: c1x, ty: endRoom.y + 1, tier: floorTier + 2, name: 'Sanctum Hoard Chest' });
      tiles[(endRoom.y + 1) * W + c2x].prop = MAP.CHEST_CLOSED;
      tiles[(endRoom.y + 1) * W + c2x].solid = true;
      objects.push({ id: `boss_chest_2`, kind: 'chest', tx: c2x, ty: endRoom.y + 1, tier: floorTier + 2, name: 'Ancient Relic Coffer' });
    }

    // Furnish middle rooms with torches, rugs, chests, ore, crates, minecarts, & enemies
    const dungeonPool = BIOMES.dungeon.enemies;
    rooms.forEach((room, idx) => {
      // Torches in room corners
      const torchX = room.x;
      const torchY = room.y;
      if (tiles[torchY * W + torchX] && !tiles[torchY * W + torchX].solid) {
        tiles[torchY * W + torchX].prop = MAP.TORCH_A;
        tiles[torchY * W + torchX].solid = true;
        lights.push({ tx: torchX + 0.5, ty: torchY + 0.5, radius: 5.5, color: '#ff903b', flicker: 0.22 });
      }
      if (idx === 0) return;

      // Decorative rug, bookshelves, crates, barrels & minecart props!
      if (idx % 2 === 0 && room.w >= 6 && room.h >= 6) {
        const rugTile = idx % 4 === 0 ? MAP.RUG_ORANGE_C : MAP.RUG_TEAL_C;
        for (let y = room.y + 2; y < room.y + room.h - 2; y++) {
          for (let x = room.x + 2; x < room.x + room.w - 2; x++) {
            tiles[y * W + x].overlay = rugTile;
          }
        }
      }
      // Corner dungeon furnishings (barrels, crates, bookshelves, minecarts)
      const decorX = room.x + room.w - 1;
      const decorY = room.y + room.h - 1;
      if (tiles[decorY * W + decorX] && !tiles[decorY * W + decorX].solid) {
        tiles[decorY * W + decorX].prop = rng.pick([MAP.BARREL, MAP.CRATE, MAP.BOOKSHELF, MAP.MINECART_GOLD, MAP.GOLD_PILE_A]);
        tiles[decorY * W + decorX].solid = true;
      }
      // Second corner torch for rich atmospheric lighting!
      const t2x = room.x + room.w - 1;
      const t2y = room.y;
      if (idx % 2 === 1 && tiles[t2y * W + t2x] && !tiles[t2y * W + t2x].solid) {
        tiles[t2y * W + t2x].prop = MAP.TORCH_A;
        tiles[t2y * W + t2x].solid = true;
        lights.push({ tx: t2x + 0.5, ty: t2y + 0.5, radius: 5.0, color: '#ff903b', flicker: 0.22 });
      }

      // Chest in ~55% of rooms
      if (idx !== rooms.length - 1 && rng.chance(0.55)) {
        const cx = room.x + room.w - 2;
        const cy = room.y + 1;
        tiles[cy * W + cx].prop = MAP.CHEST_CLOSED;
        tiles[cy * W + cx].solid = true;
        objects.push({ id: `dchest_${floor}_${idx}`, kind: 'chest', tx: cx, ty: cy, tier: floorTier, name: 'Crypt Chest' });
      }

      // Arcane crystal / ore node
      if (rng.chance(0.45)) {
        const ox = room.x + 1;
        const oy = room.y + room.h - 2;
        if (!tiles[oy * W + ox].solid) {
          tiles[oy * W + ox].solid = true;
          objects.push({ id: `dore_${floor}_${idx}`, kind: 'ore', itemId: floor >= 2 ? 'arcane_crystal' : 'silver_ore', tx: ox, ty: oy });
        }
      }

      // Dangerous Crypt Packs (3-5 foes per room — pull carefully!)
      if (idx !== rooms.length - 1 || !isBossFloor) {
        const count = rng.int(3, 5);
        for (let m = 0; m < count; m++) {
          enemies.push({
            id: `dmob_${floor}_${idx}_${m}`,
            enemyId: rng.pick(dungeonPool),
            tx: room.x + 1.5 + rng.float() * (room.w - 3),
            ty: room.y + 1.5 + rng.float() * (room.h - 3),
            tier: floorTier,
          });
        }
      }
    });

    this.mode = 'dungeon';
    this.dungeon = {
      entranceObj,
      name: entranceObj.name,
      floor,
      baseTier,
      width: W,
      height: H,
      tiles,
      objects,
      enemies,
      lights,
      spawn: { x: startRoom.cx + 0.5, y: startRoom.cy + 1.2 },
      bakedCanvas: null,
    };
    return this.dungeon;
  }

  exitDungeon() {
    this.mode = 'overworld';
    this.dungeon = null;
    return { ...this.overworldReturn };
  }

  // Unified Tile Query (works identically in Overworld & Dungeon!)
  getTileAt(tx, ty) {
    const itx = Math.floor(tx);
    const ity = Math.floor(ty);
    if (this.mode === 'dungeon' && this.dungeon) {
      if (itx < 0 || ity < 0 || itx >= this.dungeon.width || ity >= this.dungeon.height) return null;
      return this.dungeon.tiles[ity * this.dungeon.width + itx];
    }
    const cx = Math.floor(itx / CHUNK_SIZE);
    const cy = Math.floor(ity / CHUNK_SIZE);
    const lx = ((itx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((ity % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const chunk = this.getChunk(cx, cy);
    return chunk.tiles[ly * CHUNK_SIZE + lx];
  }

  isSolid(tx, ty) {
    const t = this.getTileAt(tx, ty);
    if (!t) return true;
    return !!t.solid || !!t.void;
  }

  // Smooth circle vs tile collision check
  canStandAt(x, y, radius = 0.30) {
    const pts = [
      [x - radius, y - radius],
      [x + radius, y - radius],
      [x - radius, y + radius],
      [x + radius, y + radius],
    ];
    for (const [px, py] of pts) {
      if (this.isSolid(px, py)) return false;
    }
    return true;
  }

  // Register a discovered waystone for Fast Travel
  registerWaystone(obj) {
    const existing = this.discoveredWaystones.find((w) => w.id === obj.id);
    if (existing) {
      if (obj.purified) existing.purified = true;
      return existing;
    }
    const entry = {
      id: obj.id,
      name: obj.name,
      tx: obj.tx,
      ty: obj.ty,
      biome: obj.biome || 'meadow',
      purified: !!obj.purified,
    };
    this.discoveredWaystones.push(entry);
    return entry;
  }

  // Find nearest POI of a given kind, skipping already-cleared/purified POIs when requested!
  findNearbyPOI(playerTx, playerTy, kind, minDist = 12, opts = {}) {
    const prx = Math.floor(playerTx / (REGION_CHUNKS * CHUNK_SIZE));
    const pry = Math.floor(playerTy / (REGION_CHUNKS * CHUNK_SIZE));
    const onlyUncleared = opts.onlyUncleared !== false;
    const maxRing = opts.maxRing || 5;
    let best = null;
    let bestDist = Infinity;

    for (let ring = 0; ring <= maxRing; ring++) {
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (ring > 0 && Math.abs(dx) !== ring && Math.abs(dy) !== ring) continue;
          const reg = this.getRegion(prx + dx, pry + dy);
          const list = [reg, ...(reg.subPois || [])];
          for (const p of list) {
            if (p.kind !== kind) continue;
            if (onlyUncleared && this.isPoiCleared(p)) continue;
            const d = Math.hypot(p.tx - playerTx, p.ty - playerTy);
            if (d >= minDist && d < bestDist) {
              bestDist = d;
              best = p;
            }
          }
        }
      }
      if (best) return best;
    }
    return best;
  }

  isPoiCleared(poi) {
    if (!poi) return false;
    if (this.clearedPoiIds.has(poi.id)) return true;
    if (poi.kind === 'waystone') {
      const ws = this.discoveredWaystones.find((w) => w.id === poi.id || (Math.abs(w.tx - poi.tx) <= 3 && Math.abs(w.ty - poi.ty) <= 3));
      if (ws?.purified) return true;
    }
    return false;
  }

  markPoiClearedAt(tx, ty) {
    const cx = Math.floor(tx / CHUNK_SIZE);
    const cy = Math.floor(ty / CHUNK_SIZE);
    const poi = this.getPoiForChunk(cx, cy);
    if (poi) {
      this.clearedPoiIds.add(poi.id);
      const disc = this.discoveredPOIs.get(poi.id);
      if (disc) disc.cleared = true;
      return poi.id;
    }
    return null;
  }
}
