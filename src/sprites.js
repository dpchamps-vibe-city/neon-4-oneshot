// Verified Kenney Roguelike RPG & Character Spritesheet Atlas & Paper-Doll Composer
// Tile size: 16x16, Margin: 1px -> step = 17px

export const TILE_SIZE = 16;
export const TILE_MARGIN = 1;
export const TILE_STEP = TILE_SIZE + TILE_MARGIN;

export const MAP_SHEET_PATH = './assets/map-assets/Spritesheet/roguelikeSheet_transparent.png';
export const CHAR_SHEET_PATH = './assets/character-assets/Spritesheet/roguelikeChar_transparent.png';

// Map Tilesheet coordinates [col, row] visually verified against roguelikeSheet_transparent.png
export const MAP = {
  // Water
  WATER_DEEP: [0, 0],
  WATER_SHIMMER: [1, 0],
  WATER_SPARKLE_A: [0, 1],
  WATER_SPARKLE_B: [1, 1],
  WATER_SHORE_TL: [2, 0], WATER_SHORE_T: [3, 0], WATER_SHORE_TR: [4, 0],
  WATER_SHORE_L: [2, 1],  WATER_SHORE_C: [3, 1], WATER_SHORE_R: [4, 1],
  WATER_SHORE_BL: [2, 2], WATER_SHORE_B: [3, 2], WATER_SHORE_BR: [4, 2],

  POOL_TL: [2, 3], POOL_T: [3, 3], POOL_TR: [4, 3],
  POOL_L: [2, 4],  POOL_C: [3, 4], POOL_R: [4, 4],
  POOL_BL: [2, 5], POOL_B: [3, 5], POOL_BR: [4, 5],

  // Ground Terrain Bases
  GRASS_A: [5, 0],
  GRASS_B: [5, 1],
  GRASS_LUSH: [3, 16],
  GRASS_LUSH_ALT: [1, 15],
  DIRT_A: [6, 0],
  DIRT_B: [6, 1],
  DIRT_ROAD: [7, 9],
  DIRT_ROAD_ALT: [8, 9],
  DIRT_ROUND: [8, 12],
  STONE_A: [7, 0],
  STONE_B: [7, 1],
  COBBLE: [9, 0],
  COBBLE_MOSS: [9, 1],
  SAND_A: [8, 0],
  SAND_B: [8, 1],
  AUTUMN_A: [0, 18],
  AUTUMN_B: [1, 18],
  AUTUMN_SOLID: [3, 19],
  MIRE_A: [0, 21],
  MIRE_B: [1, 21],
  MIRE_SOLID: [3, 22],

  // Indoor & Dungeon Floors
  FLOOR_WOOD: [5, 2],
  FLOOR_WOOD_ALT: [5, 3],
  FLOOR_DARK_WOOD: [8, 2],
  FLOOR_TAVERN: [9, 2],
  FLOOR_STONE: [6, 2],
  FLOOR_STONE_ALT: [6, 3],
  FLOOR_SANDSTONE: [7, 2],
  FLOOR_SANDSTONE_ALT: [7, 3],

  // Rugs
  RUG_GREEN_C: [11, 17],
  RUG_ORANGE_C: [11, 20],
  RUG_TEAL_C: [11, 23],

  // Ground Flowers (full grass tile)
  GRASS_FLOWER_RED: [0, 6],
  GRASS_FLOWER_WHITE: [0, 9],
  GRASS_FLOWER_BLUE: [0, 12],

  // Transparent Floral & Nature Overlays
  FLOWER_BLUE: [28, 9],
  FLOWER_RED: [29, 9],
  FLOWER_PURPLE: [30, 9],
  FLOWER_WHITE: [31, 9],
  GRASS_TUFT_A: [22, 10],
  GRASS_TUFT_B: [22, 11],
  LILY_FLOWER: [25, 11],
  LILYPAD_A: [28, 10],
  LILYPAD_B: [28, 11],

  // Trees (1-tile & 2-tile tall [top, bottom])
  TREE_GREEN_SM: [13, 9],
  TREE_AUTUMN_SM: [14, 9],
  TREE_TEAL_SM: [15, 9],
  TREE_GREEN_TOP: [13, 10], TREE_GREEN_BOT: [13, 11],
  TREE_AUTUMN_TOP: [14, 10], TREE_AUTUMN_BOT: [14, 11],
  TREE_TEAL_TOP: [15, 10], TREE_TEAL_BOT: [15, 11],

  PINE_GREEN_SM: [16, 9],
  PINE_AUTUMN_SM: [17, 9],
  PINE_DARK_SM: [18, 9],
  PINE_GREEN_TOP: [16, 10], PINE_GREEN_BOT: [16, 11],
  PINE_AUTUMN_TOP: [17, 10], PINE_AUTUMN_BOT: [17, 11],
  PINE_DARK_TOP: [18, 10], PINE_DARK_BOT: [18, 11],

  BUSH_GREEN: [19, 9],
  BUSH_AUTUMN: [20, 9],
  BUSH_DARK: [21, 9],
  BUSH_BERRY: [23, 10],
  BUSH_FLOWER: [24, 10],
  CACTUS_A: [22, 9],
  CACTUS_B: [26, 9],
  CACTUS_FLOWER: [25, 10],
  DEAD_TREE_SM: [27, 9],
  DEAD_TREE_TOP: [27, 10], DEAD_TREE_BOT: [27, 11],

  MUSHROOM_BROWN: [48, 2],
  MUSHROOM_ORANGE: [48, 3],
  MUSHROOM_RED: [48, 4],
  MUSHROOM_SPOT: [48, 5],
  MUSHROOM_GLOW: [48, 6],

  LEAVES_PURPLE: [41, 23],
  LEAVES_GOLD: [42, 23],
  LEAVES_ORANGE: [43, 23],
  LEAVES_GREEN: [44, 23],

  // Rocks, Ore & Resources
  ROCK_BROWN_A: [54, 19],
  ROCK_BROWN_B: [55, 19],
  ROCK_MOSS_A: [54, 20],
  ROCK_GREY_A: [54, 21],
  ROCK_GREY_B: [55, 21],
  ROCK_GREY_MOSS: [54, 22],
  ROCK_WATER_A: [54, 23],
  ROCK_WATER_B: [54, 24],
  STUMP: [53, 19],
  STUMP_AXE: [53, 21],

  GEM_CLUSTER: [32, 9],
  GEM_CYAN: [33, 9],
  GEM_PURPLE: [34, 9],
  GEM_GOLD: [35, 9],
  GEM_AMBER: [36, 9],

  // Lights, Fire & Forge
  CAMPFIRE_OFF: [13, 8],
  CAMPFIRE_A: [14, 8],
  CAMPFIRE_B: [15, 8],
  TORCH_OFF: [16, 8],
  TORCH_A: [17, 8],
  TORCH_B: [18, 8],
  WALL_TORCH_A: [17, 7],
  WALL_TORCH_B: [18, 7],
  LANTERN_A: [51, 17],
  LANTERN_B: [52, 17],
  FORGE_OFF: [12, 0],
  FORGE_A: [13, 0],
  FORGE_B: [14, 0],
  ANVIL: [15, 0],
  FIREPLACE_A: [54, 6],
  FIREPLACE_B: [55, 6],

  // Loot, Chests & Props
  CHEST_SMALL: [37, 9],
  CHEST_CLOSED: [38, 10],
  CHEST_OPEN: [38, 11],
  GOLD_PILE_A: [41, 11],
  GOLD_PILE_B: [42, 11],
  GOLD_PILE_C: [43, 11],
  COINS: [45, 10],
  BARREL: [23, 0],
  BARREL_ALT: [24, 0],
  CRATE: [26, 0],
  SACK: [26, 2],
  POTION_GREEN: [54, 11],
  POTION_RED: [55, 11],
  POTION_GOLD: [56, 11],
  POTION_BLUE: [54, 12],
  FOOD_ROAST: [54, 15],
  BOOK_RED: [46, 15],
  BOOK_BLUE: [49, 15],
  SCROLL: [44, 15],

  // Structures, Camps & Landmarks
  TENT_GREEN_TL: [46, 10], TENT_GREEN_TR: [47, 10],
  TENT_GREEN_BL: [46, 11], TENT_GREEN_BR: [47, 11],
  TENT_TAN_TL: [48, 10],   TENT_TAN_TR: [49, 10],
  TENT_TAN_BL: [48, 11],   TENT_TAN_BR: [49, 11],

  WAYSTONE: [50, 9],
  SKULL: [49, 9],
  STATUE_TOP: [50, 10], STATUE_BOT: [50, 11],
  GRAVE_A: [51, 9], GRAVE_B: [52, 9], GRAVE_CROSS: [53, 9],
  GRAVE_STONE_CROSS: [51, 10], GRAVE_SLAB: [51, 11],

  SIGN_POST: [19, 0],
  SIGN_LEFT: [20, 0],
  SIGN_RIGHT: [21, 0],
  FENCE_H: [48, 23],
  FENCE_POST: [47, 23],
  FENCE_GATE: [46, 23],
  FENCE_V: [50, 23],
  BOAT: [53, 18],
  DOCK: [53, 22],

  STALL_RED: [10, 0],
  STALL_GREEN: [11, 0],
  STALL_TABLE: [10, 4],
  STALL_FOOD: [11, 4],
  STALL_POTIONS: [12, 4],
  STALL_GOLD: [13, 4],

  // House Walls
  WALL_BEIGE_TOP: [14, 12], WALL_BEIGE_MID: [14, 15], WALL_BEIGE_BOT: [14, 16],
  WALL_GREY_TOP: [21, 12],  WALL_GREY_MID: [21, 15],  WALL_GREY_BOT: [21, 16],
  WALL_DARK_TOP: [28, 12],  WALL_DARK_MID: [28, 15],  WALL_DARK_BOT: [28, 16],
  WALL_WOOD_TOP: [35, 12],  WALL_WOOD_MID: [35, 15],  WALL_WOOD_BOT: [35, 16],
  WALL_RUIN_CRACK: [24, 19],
  WALL_DARK_CRACK: [31, 19],

  // Roofs (3x3 blocks)
  ROOF_WOOD:   { tl: [0,25],  t: [1,25],  tr: [2,25],  l: [0,26],  c: [1,26],  r: [2,26],  bl: [0,27],  b: [1,27],  br: [2,27] },
  ROOF_SLATE:  { tl: [3,25],  t: [4,25],  tr: [5,25],  l: [3,26],  c: [4,26],  r: [5,26],  bl: [3,27],  b: [4,27],  br: [5,27] },
  ROOF_GREEN:  { tl: [9,25],  t: [10,25], tr: [11,25], l: [9,26],  c: [10,26], r: [11,26], bl: [9,27],  b: [10,27], br: [11,27] },
  ROOF_TERRA:  { tl: [12,25], t: [13,25], tr: [14,25], l: [12,26], c: [13,26], r: [14,26], bl: [12,27], b: [13,27], br: [14,27] },
  ROOF_TEAL:   { tl: [15,25], t: [16,25], tr: [17,25], l: [15,26], c: [16,26], r: [17,26], bl: [15,27], b: [16,27], br: [17,27] },

  // Doors & Windows
  DOOR_WOOD: [32, 0],
  DOOR_WOOD_BARRED: [34, 0],
  DOOR_OPEN_DARK: [36, 2],
  DOOR_CRYPT: [37, 0],
  DOOR_IRON: [32, 3],
  DOOR_MAGIC: [36, 3],

  WIN_DARK: [40, 0],
  WIN_LIT: [45, 2],
  WIN_LIT_RECT: [42, 2],
  WIN_ARCH: [44, 2],
  WIN_TEAL: [46, 2],

  // Dungeon features
  STAIRS_DOWN: [27, 18],
  STAIRS_UP: [29, 18],
  STAIRS_STONE: [20, 18],
  RAIL_H: [43, 18],
  RAIL_V: [43, 19],
  MINECART_GOLD: [49, 21],
  MINECART_COAL: [49, 22],
  BANNER_RED: [50, 0],
  BANNER_TEAL: [50, 3],
  BANNER_GREEN: [50, 6],
  BOOKSHELF: [43, 12],
  BED_RED: [15, 1],
  BED_GREEN: [12, 2],
  TABLE_WOOD: [16, 0],
  CHAIR: [20, 2],
};

// Character Paper-Doll Spritesheet coordinates [col, row] verified against roguelikeChar_transparent.png
export const CHAR = {
  // Base Bodies (skin tones + goblin/orc green)
  BODIES: {
    light:  [0, 0],
    tan:    [0, 1],
    dark:   [0, 2],
    orc:    [0, 3],
  },
  BODIES_ALT: {
    light:  [1, 0],
    tan:    [1, 1],
    dark:   [1, 2],
    orc:    [1, 3],
  },

  // Pre-made Iconic Characters / Monsters (full single sprite)
  PRESETS: {
    peasant_f:  [0, 5],
    mystic_f:   [1, 5],
    smith_m:    [0, 6],
    ranger_m:   [1, 6],
    maid_f:     [0, 7],
    herbalist:  [1, 7],
    monk_m:     [0, 8],
    scholar_m:  [1, 8],
    mage_f:     [0, 9],
    merchant_m: [1, 9],
    bard:       [0, 10],
    minotaur:   [1, 10],
    paladin:    [0, 11],
    elder:      [1, 11],
  },

  // Pants [col 3] & Boots [col 4]
  PANTS: {
    charcoal: [3, 0],
    leather:  [3, 1],
    white:    [3, 2],
    cream:    [3, 3],
    rust:     [3, 5],
    teal:     [3, 6],
    royal:    [3, 7],
    forest:   [3, 8],
  },
  BOOTS: {
    charcoal: [4, 0],
    leather:  [4, 1],
    white:    [4, 2],
    gold:     [4, 3],
    rust:     [4, 5],
    teal:     [4, 6],
    royal:    [4, 7],
    forest:   [4, 8],
  },

  // Armor / Tunic Chestpieces
  ARMORS: {
    traveler_leather: [6, 0],
    rust_jerkin:      [7, 0],
    copper_brigandine:[8, 0],
    bronze_plate:     [9, 4],
    teal_tunic:       [10, 0],
    emerald_vest:     [11, 0],
    ranger_cloak:     [12, 2],
    forest_garb:      [7, 5],
    woodland_mail:    [8, 5],
    silver_vest:      [14, 0],
    arcane_robe:      [15, 0],
    royal_tunic:      [16, 1],
    paladin_plate:    [10, 4],
    silver_plate:     [12, 4],
    mystic_plate:     [16, 4],
    desert_cloth:     [10, 5],
    sun_gilded:       [12, 9],
    shadow_garb:      [14, 5],
    obsidian_plate:   [15, 5],
    void_mantle:      [16, 7],
    bandit_coat:      [17, 5],
    ember_robe:       [8, 3],
  },

  // Hair styles (grouped by color: brown, red, blonde, black, silver)
  HAIR: {
    brown_short:  [19, 0],
    brown_long:   [20, 0],
    brown_beard:  [22, 0],
    brown_braid:  [21, 1],
    red_short:    [23, 0],
    red_long:     [24, 0],
    red_beard:    [26, 0],
    red_wild:     [25, 2],
    blonde_short: [19, 4],
    blonde_long:  [20, 4],
    blonde_beard: [22, 4],
    blonde_braid: [21, 5],
    black_short:  [23, 4],
    black_long:   [24, 4],
    black_beard:  [26, 4],
    silver_short: [19, 8],
    silver_long:  [20, 8],
    silver_beard: [22, 8],
  },

  // Helmets & Hats
  HELMETS: {
    none:          null,
    steel_helm:    [28, 0],
    knight_helm:   [29, 0],
    gold_helm:     [30, 0],
    champion_helm: [31, 0],
    iron_visor:    [28, 1],
    royal_visor:   [29, 1],
    red_bandana:   [28, 2],
    teal_bandana:  [28, 3],
    arcane_circlet:[28, 4],
    ranger_hood:   [31, 5],
    viking_horn:   [28, 6],
    valkyrie_helm: [29, 6],
    silver_horns:  [30, 6],
    gold_horns:    [31, 6],
    shadow_cowl:   [29, 7],
    jester_cap:    [28, 7],
    ember_hat:     [28, 8],
    teal_hat:      [29, 8],
    arcane_hat:    [30, 8],
    forest_hat:    [31, 8],
  },

  // Shields / Offhands
  SHIELDS: {
    none:          null,
    wood_buckler:  [33, 0],
    wood_round:    [33, 1],
    wood_kite:     [34, 2],
    wood_tower:    [35, 0],
    iron_round:    [37, 1],
    steel_kite:    [38, 2],
    steel_tower:   [39, 0],
    gold_buckler:  [33, 3],
    gold_round:    [33, 4],
    gold_kite:     [34, 5],
    gold_tower:    [35, 3],
    check_round:   [33, 7],
    check_kite:    [34, 8],
    herald_forest: [38, 5],
    herald_tower:  [39, 3],
    mythril_round: [37, 7],
    mythril_kite:  [38, 8],
    mythril_tower: [39, 6],
  },

  // Weapons (left hand slot)
  WEAPONS: {
    // Swords
    rusty_sword:    [42, 6],
    bronze_sword:   [43, 6],
    steel_sword:    [44, 6],
    sun_sword:      [45, 6],
    mythril_sword:  [46, 6],
    // Daggers
    iron_dagger:    [42, 7],
    bronze_dagger:  [43, 7],
    steel_dagger:   [44, 7],
    gold_dagger:    [45, 7],
    frost_dagger:   [46, 7],
    // Sabers / Scimitars
    iron_saber:     [42, 8],
    bronze_scimitar:[43, 9],
    steel_scimitar: [44, 9],
    sun_scimitar:   [45, 9],
    mythril_scimitar:[46, 9],
    // Maces & Hammers
    iron_mace:      [47, 0],
    steel_mace:     [47, 2],
    knight_mace:    [47, 4],
    holy_mace:      [47, 6],
    arcane_mace:    [47, 8],
    iron_hammer:    [50, 0],
    steel_hammer:   [50, 2],
    knight_hammer:  [50, 4],
    gold_hammer:    [50, 6],
    mythril_hammer: [50, 8],
    // Axes
    iron_axe:       [47, 1],
    steel_axe:      [47, 3],
    knight_axe:     [47, 5],
    gold_axe:       [47, 7],
    mythril_axe:    [47, 9],
    iron_greataxe:  [51, 1],
    steel_greataxe: [51, 3],
    gold_greataxe:  [51, 7],
    mythril_greataxe:[51, 9],
    // Spears & Halberds
    iron_spear:     [49, 0],
    steel_spear:    [49, 2],
    knight_spear:   [49, 4],
    gold_spear:     [49, 6],
    mythril_spear:  [49, 8],
    halberd_iron:   [51, 0],
    halberd_steel:  [51, 2],
    halberd_gold:   [46, 4],
    // Bows
    short_bow:      [52, 0],
    recurve_bow:    [52, 1],
    elven_bow:      [52, 2],
    shadow_bow:     [52, 3],
    mythril_bow:    [52, 4],
    hunter_bow:     [53, 0],
    war_bow:        [53, 2],
    astral_bow:     [53, 4],
    // Staves & Wands
    ember_wand:     [42, 0],
    ember_staff:    [44, 0],
    inferno_staff:  [46, 0],
    frost_wand:     [42, 1],
    frost_staff:    [44, 1],
    glacier_staff:  [46, 1],
    arcane_wand:    [42, 2],
    arcane_staff:   [44, 2],
    astral_staff:   [46, 2],
    nature_wand:    [42, 3],
    nature_staff:   [44, 3],
    elder_staff:    [46, 3],
  },
};

export class SpriteAtlas {
  constructor() {
    this.mapImg = null;
    this.charImg = null;
    this.loaded = false;
    this._portraitCache = new Map();
  }

  async load() {
    const loadImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(new Error(`Failed to load image: ${src}`));
        img.src = src;
      });

    const [mapImg, charImg] = await Promise.all([
      loadImg(MAP_SHEET_PATH),
      loadImg(CHAR_SHEET_PATH),
    ]);
    this.mapImg = mapImg;
    this.charImg = charImg;
    this.loaded = true;
    return this;
  }

  drawMapTile(ctx, coord, dx, dy, size = TILE_SIZE) {
    if (!coord || !this.mapImg) return;
    const sx = coord[0] * TILE_STEP;
    const sy = coord[1] * TILE_STEP;
    ctx.drawImage(this.mapImg, sx, sy, TILE_SIZE, TILE_SIZE, dx, dy, size, size);
  }

  drawCharTile(ctx, coord, dx, dy, size = TILE_SIZE, flipX = false) {
    if (!coord || !this.charImg) return;
    const sx = coord[0] * TILE_STEP;
    const sy = coord[1] * TILE_STEP;
    if (flipX) {
      ctx.save();
      ctx.translate(dx + size, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(this.charImg, sx, sy, TILE_SIZE, TILE_SIZE, 0, 0, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(this.charImg, sx, sy, TILE_SIZE, TILE_SIZE, dx, dy, size, size);
    }
  }

  /**
   * Draws a layered paper-doll character!
   * appearance = {
   *   preset?: string,         // optional full preset from CHAR.PRESETS
   *   body?: 'light'|'tan'|'dark'|'orc',
   *   pants?: string,
   *   boots?: string,
   *   armor?: string,
   *   hair?: string,
   *   helmet?: string,
   *   weapon?: string,
   *   shield?: string,
   *   tint?: string,           // optional subtle color tint for special monsters
   * }
   */
  drawPaperDoll(ctx, appearance, dx, dy, size = TILE_SIZE, opts = {}) {
    if (!this.charImg || !appearance) return;
    const flipX = !!opts.flipX;
    const bob = opts.bob || 0;
    const swingAngle = opts.swingAngle || 0;

    ctx.save();
    if (flipX) {
      ctx.translate(dx + size, dy + bob);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(dx, dy + bob);
    }

    const drawPart = (coord, ox = 0, oy = 0) => {
      if (!coord) return;
      ctx.drawImage(
        this.charImg,
        coord[0] * TILE_STEP,
        coord[1] * TILE_STEP,
        TILE_SIZE,
        TILE_SIZE,
        ox,
        oy,
        size,
        size
      );
    };

    if (appearance.preset && CHAR.PRESETS[appearance.preset]) {
      drawPart(CHAR.PRESETS[appearance.preset]);
    } else {
      const bodyCoord = (opts.alert ? CHAR.BODIES_ALT[appearance.body] : CHAR.BODIES[appearance.body]) || CHAR.BODIES.light;
      drawPart(bodyCoord);
      if (appearance.pants && CHAR.PANTS[appearance.pants]) drawPart(CHAR.PANTS[appearance.pants]);
      if (appearance.boots && CHAR.BOOTS[appearance.boots]) drawPart(CHAR.BOOTS[appearance.boots]);
      if (appearance.armor && CHAR.ARMORS[appearance.armor]) drawPart(CHAR.ARMORS[appearance.armor]);
      if (appearance.hair && CHAR.HAIR[appearance.hair]) drawPart(CHAR.HAIR[appearance.hair]);
      if (appearance.helmet && CHAR.HELMETS[appearance.helmet]) drawPart(CHAR.HELMETS[appearance.helmet]);
    }

    // Weapon (with optional attack swing pivot)
    const wCoord = appearance.weapon ? CHAR.WEAPONS[appearance.weapon] : null;
    if (wCoord) {
      if (swingAngle) {
        ctx.save();
        ctx.translate(size * 0.25, size * 0.55);
        ctx.rotate(swingAngle);
        ctx.translate(-size * 0.25, -size * 0.55);
        drawPart(wCoord);
        ctx.restore();
      } else {
        drawPart(wCoord);
      }
    }

    // Shield
    const sCoord = appearance.shield ? CHAR.SHIELDS[appearance.shield] : null;
    if (sCoord) {
      drawPart(sCoord);
    }

    ctx.restore();
  }

  /**
   * Renders a crisp dataURL portrait of a paper-doll character or item sprite for UI cards!
   */
  getPaperDollDataURL(appearance, scale = 4) {
    const key = JSON.stringify(appearance) + '@' + scale;
    if (this._portraitCache.has(key)) return this._portraitCache.get(key);
    const c = document.createElement('canvas');
    c.width = TILE_SIZE * scale;
    c.height = TILE_SIZE * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    this.drawPaperDoll(ctx, appearance, 0, 0, TILE_SIZE * scale);
    const url = c.toDataURL();
    if (this._portraitCache.size > 250) this._portraitCache.clear();
    this._portraitCache.set(key, url);
    return url;
  }

  getIconDataURL(sheet, coord, scale = 3) {
    if (!coord) return '';
    const key = `${sheet}:${coord[0]},${coord[1]}@${scale}`;
    if (this._portraitCache.has(key)) return this._portraitCache.get(key);
    const c = document.createElement('canvas');
    c.width = TILE_SIZE * scale;
    c.height = TILE_SIZE * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (sheet === 'char') this.drawCharTile(ctx, coord, 0, 0, TILE_SIZE * scale);
    else this.drawMapTile(ctx, coord, 0, 0, TILE_SIZE * scale);
    const url = c.toDataURL();
    this._portraitCache.set(key, url);
    return url;
  }
}
