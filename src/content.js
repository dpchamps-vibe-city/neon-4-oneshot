// Rich RPG Content Database: Biomes, Classes, Equipment, Affixes, Recipes, Bestiary, Perks, NPCs & Lore

export const RARITIES = {
  common:   { id: 'common',   name: 'Common',   color: '#d6d3c8', mult: 1.0,  affixes: 0, valueMult: 1.0 },
  uncommon: { id: 'uncommon', name: 'Uncommon', color: '#6ee787', mult: 1.22, affixes: 1, valueMult: 1.8 },
  rare:     { id: 'rare',     name: 'Rare',     color: '#5cc8ff', mult: 1.48, affixes: 2, valueMult: 3.2 },
  epic:     { id: 'epic',     name: 'Epic',     color: '#c985ff', mult: 1.82, affixes: 2, valueMult: 5.5 },
  mythic:   { id: 'mythic',   name: 'Mythic',   color: '#ffb84d', mult: 2.25, affixes: 3, valueMult: 9.5 },
};

export const BIOMES = {
  meadow: {
    id: 'meadow',
    name: 'Sunlit Meadow',
    subtitle: 'Heartland of Wildflowers & Villages',
    minDist: 0,
    dangerBase: 1,
    music: 'meadow',
    ambientTint: null,
    weatherPool: ['clear', 'clear', 'petals', 'rain'],
    minimapColor: '#6ca844',
    enemies: ['slime', 'meadow_wolf', 'goblin_scout', 'bandit_cutthroat'],
    boss: 'bandit_warlord',
    herbs: ['sunbloom', 'honeyberry'],
    ore: 'iron_ore',
  },
  pinewoods: {
    id: 'pinewoods',
    name: 'Whispering Pinewoods',
    subtitle: 'Ancient Evergreens & Ranger Groves',
    minDist: 16,
    dangerBase: 2,
    music: 'meadow',
    ambientTint: 'rgba(18, 44, 30, 0.08)',
    weatherPool: ['clear', 'petals', 'rain', 'rain'],
    minimapColor: '#3f7c4a',
    enemies: ['goblin_scout', 'goblin_archer', 'dire_wolf', 'orc_raider', 'forest_wisp'],
    boss: 'emerald_warden',
    herbs: ['moonleaf', 'glowcap'],
    ore: 'iron_ore',
  },
  autumn: {
    id: 'autumn',
    name: 'Amber Autumn Vale',
    subtitle: 'Golden Canopy & Ruined Watchtowers',
    minDist: 28,
    dangerBase: 3,
    music: 'meadow',
    ambientTint: 'rgba(195, 108, 28, 0.09)',
    weatherPool: ['leaves', 'leaves', 'clear', 'rain'],
    minimapColor: '#c77a32',
    enemies: ['bandit_cutthroat', 'bandit_archer', 'skeleton_knight', 'autumn_wisp', 'orc_brute'],
    boss: 'crimson_paladin',
    herbs: ['amber_petal', 'honeyberry'],
    ore: 'silver_ore',
  },
  desert: {
    id: 'desert',
    name: 'Sunken Dunes',
    subtitle: 'Sun-Scorched Oases & Buried Vaults',
    minDist: 42,
    dangerBase: 4,
    music: 'meadow',
    ambientTint: 'rgba(235, 185, 85, 0.10)',
    weatherPool: ['clear', 'clear', 'sand', 'clear'],
    minimapColor: '#d9c286',
    enemies: ['dune_scorpion', 'nomad_raider', 'sand_mage', 'skeleton_knight'],
    boss: 'sun_colossus',
    herbs: ['sunbloom', 'cactus_nectar'],
    ore: 'gold_ore',
  },
  frostpeaks: {
    id: 'frostpeaks',
    name: 'Frostpeak Highlands',
    subtitle: 'Glacial Crags & Forgotten Citadels',
    minDist: 56,
    dangerBase: 5,
    music: 'dungeon',
    ambientTint: 'rgba(115, 175, 230, 0.12)',
    weatherPool: ['snow', 'snow', 'clear', 'snow'],
    minimapColor: '#9eb6c4',
    enemies: ['frost_wraith', 'frost_berserker', 'dire_wolf', 'ice_mage', 'orc_brute'],
    boss: 'frost_minotaur',
    herbs: ['frost_lotus', 'moonleaf'],
    ore: 'mythril_ore',
  },
  mire: {
    id: 'mire',
    name: 'Blighted Mire',
    subtitle: 'Arcane Crystal Marsh & Eldritch Obelisks',
    minDist: 68,
    dangerBase: 6,
    music: 'dungeon',
    ambientTint: 'rgba(118, 42, 145, 0.14)',
    weatherPool: ['spores', 'spores', 'rain', 'storm'],
    minimapColor: '#8d4c9c',
    enemies: ['mire_slime', 'void_cultist', 'shadow_stalker', 'skeleton_knight', 'arcane_wisp'],
    boss: 'arch_lich',
    herbs: ['glowcap', 'void_orchid'],
    ore: 'arcane_crystal',
  },
  dungeon: {
    id: 'dungeon',
    name: 'Ancient Crypt',
    subtitle: 'Subterranean Vault of Shadows & Relics',
    minDist: 0,
    dangerBase: 3,
    music: 'dungeon',
    ambientTint: 'rgba(15, 16, 30, 0.15)',
    weatherPool: ['spores'],
    minimapColor: '#565c6e',
    enemies: ['skeleton_knight', 'void_cultist', 'shadow_stalker', 'orc_brute', 'mire_slime'],
    boss: 'arch_lich',
    herbs: ['glowcap'],
    ore: 'arcane_crystal',
  },
};

export const HERO_CLASSES = [
  {
    id: 'vanguard',
    name: 'Vanguard Knight',
    title: 'Stalwart Blade & Bulwark',
    desc: 'Durable frontliner with shield parry. Read telegraphs and punish openings or be overwhelmed.',
    stats: { maxHp: 64, maxMana: 42, atk: 9, def: 5, spd: 0.98, crit: 0.08 },
    weaponId: 'rusty_sword',
    shieldId: 'wood_buckler',
    armorId: 'traveler_leather',
    helmetId: 'red_bandana',
    pants: 'charcoal',
    boots: 'charcoal',
    perk: 'bulwark_heart',
  },
  {
    id: 'ranger',
    name: 'Woodland Ranger',
    title: 'Swift Marksman & Scout',
    desc: 'Fragile marksman. Kite packs, time dodges, and land lethal crits — getting cornered is fatal.',
    stats: { maxHp: 56, maxMana: 50, atk: 9, def: 2, spd: 1.10, crit: 0.15 },
    weaponId: 'short_bow',
    shieldId: null,
    armorId: 'teal_tunic',
    helmetId: 'ranger_hood',
    pants: 'forest',
    boots: 'leather',
    perk: 'keen_eye',
  },
  {
    id: 'arcanist',
    name: 'Ember Arcanist',
    title: 'Wielder of Runic Flame',
    desc: 'Explosive glass cannon. Commands elemental fire & novas, but falls fast if caught in melee.',
    stats: { maxHp: 52, maxMana: 80, atk: 10, def: 2, spd: 1.03, crit: 0.12 },
    weaponId: 'ember_staff',
    shieldId: null,
    armorId: 'arcane_robe',
    helmetId: 'ember_hat',
    pants: 'royal',
    boots: 'royal',
    perk: 'arcane_well',
  },
  {
    id: 'rogue',
    name: 'Shadow Wayfarer',
    title: 'Twin-Strike Duelist',
    desc: 'Razor-thin margin for error. Master Perfect Dodges and bleed stacks to shred armored bosses.',
    stats: { maxHp: 54, maxMana: 46, atk: 9, def: 2, spd: 1.14, crit: 0.19 },
    weaponId: 'iron_dagger',
    shieldId: null,
    armorId: 'shadow_garb',
    helmetId: 'shadow_cowl',
    pants: 'charcoal',
    boots: 'leather',
    perk: 'phantom_step',
  },
];

// Persistent Meta-Progression Upgrades ("Shrine of Echoes" — purchased with Soul Embers earned across runs & deaths!)
export const LEGACY_UPGRADES = [
  { id: 'echo_vitality', name: 'Vitality Echo',  icon: '❤️', maxLvl: 5, baseCost: 15, desc: '+10 Starting Max HP per rank.',        apply: (p, n) => { p.bonusStats.maxHp += n * 10; } },
  { id: 'echo_edge',     name: 'Tempered Edge',  icon: '⚔️', maxLvl: 5, baseCost: 18, desc: '+2 Base Attack Power per rank.',       apply: (p, n) => { p.bonusStats.atk += n * 2; } },
  { id: 'echo_ward',     name: 'Iron Ward',      icon: '🛡️', maxLvl: 5, baseCost: 16, desc: '+2 Base Defense per rank.',            apply: (p, n) => { p.bonusStats.def += n * 2; } },
  { id: 'echo_swift',    name: 'Shadow Stride',  icon: '💨', maxLvl: 4, baseCost: 22, desc: '-6% Dash Cooldown & +3% Speed/rank.',  apply: (p, n) => { p.bonusStats.spd += n * 0.03; p.bonusStats.dashCdMult *= Math.pow(0.94, n); } },
  { id: 'echo_pouch',    name: 'Wayfarer Pouch', icon: '🧪', maxLvl: 4, baseCost: 20, desc: '+25 Starting Gold & +1 Potion/rank.',  apply: (p, n) => { p.gold += n * 25; p.consumables.health_potion = (p.consumables.health_potion || 0) + n; } },
  { id: 'echo_fortune',  name: 'Relic Instinct', icon: '✨', maxLvl: 4, baseCost: 25, desc: '+12% XP Gain & +10% Loot Luck/rank.',  apply: (p, n) => { p.bonusStats.xpMult += n * 0.12; p.bonusStats.luck += n * 0.10; } },
];

// 6 Weapon Archetypes & their Signature Q Skills
export const WEAPON_ARCHETYPES = {
  sword: {
    name: 'Sword',
    range: 1.75,
    arc: Math.PI * 0.85,
    cooldown: 0.34,
    knockback: 4.2,
    skillName: 'Whirlwind Slash',
    skillDesc: 'Spin 360° in a steel tempest dealing 185% damage around you.',
    skillMana: 18,
    skillCd: 4.5,
    sfx: 'sword_swing',
  },
  dagger: {
    name: 'Dagger',
    range: 1.35,
    arc: Math.PI * 0.65,
    cooldown: 0.21,
    knockback: 2.0,
    critBonus: 0.14,
    skillName: 'Shadow Lunge',
    skillDesc: 'Dart rapidly through foes with guaranteed critical strikes & Bleed.',
    skillMana: 16,
    skillCd: 4.0,
    sfx: 'sword_swing',
  },
  axe: {
    name: 'Axe / Hammer',
    range: 1.85,
    arc: Math.PI * 0.95,
    cooldown: 0.52,
    knockback: 7.5,
    skillName: 'Earthshatter Slam',
    skillDesc: 'Smash the earth in a shockwave dealing 220% damage & stunning foes.',
    skillMana: 22,
    skillCd: 5.5,
    sfx: 'heavy_swing',
  },
  spear: {
    name: 'Spear / Halberd',
    range: 2.45,
    arc: Math.PI * 0.42,
    cooldown: 0.40,
    knockback: 5.0,
    skillName: 'Piercing Charge',
    skillDesc: 'Surge forward impaling all enemies in a line for 200% damage.',
    skillMana: 20,
    skillCd: 5.0,
    sfx: 'sword_swing',
  },
  bow: {
    name: 'Bow',
    range: 9.5,
    cooldown: 0.40,
    projSpeed: 16.5,
    knockback: 2.8,
    ranged: true,
    skillName: 'Fan of Arrows',
    skillDesc: 'Loose 5 piercing arrows in a wide arc dealing 135% damage each.',
    skillMana: 20,
    skillCd: 4.5,
    sfx: 'bow_shoot',
  },
  staff: {
    name: 'Arcane Staff',
    range: 8.8,
    cooldown: 0.42,
    projSpeed: 13.5,
    knockback: 3.2,
    ranged: true,
    manaCost: 4,
    skillName: 'Elemental Nova',
    skillDesc: 'Unleash an expanding ring of elemental magic bolts around you.',
    skillMana: 24,
    skillCd: 5.0,
    sfx: 'magic_cast',
  },
};

export const WEAPONS = [
  // Swords
  { id: 'rusty_sword',    name: 'Traveler Blade',     type: 'sword',  sprite: 'rusty_sword',    tier: 1, atk: 9,  value: 25 },
  { id: 'bronze_sword',   name: 'Bronze Longsword',   type: 'sword',  sprite: 'bronze_sword',   tier: 2, atk: 14, value: 55 },
  { id: 'steel_sword',    name: 'Knight Steelblade',  type: 'sword',  sprite: 'steel_sword',    tier: 2, atk: 16, value: 85 },
  { id: 'bronze_scimitar',name: 'Dune Scimitar',      type: 'sword',  sprite: 'bronze_scimitar',tier: 3, atk: 21, value: 140, crit: 0.06 },
  { id: 'steel_scimitar', name: 'Tempest Saber',      type: 'sword',  sprite: 'steel_scimitar', tier: 4, atk: 27, value: 230, crit: 0.08 },
  { id: 'sun_sword',      name: 'Dawnbreaker Blade',  type: 'sword',  sprite: 'sun_sword',      tier: 5, atk: 35, value: 390, element: 'fire' },
  { id: 'mythril_sword',  name: 'Aether Mythril Sword',type:'sword',  sprite: 'mythril_sword',  tier: 6, atk: 44, value: 620, element: 'frost' },

  // Daggers
  { id: 'iron_dagger',    name: 'Iron Dirk',          type: 'dagger', sprite: 'iron_dagger',    tier: 1, atk: 7,  value: 22 },
  { id: 'steel_dagger',   name: 'Nightfang Dagger',   type: 'dagger', sprite: 'steel_dagger',   tier: 2, atk: 12, value: 78 },
  { id: 'gold_dagger',    name: 'Gilded Stiletto',    type: 'dagger', sprite: 'gold_dagger',    tier: 4, atk: 22, value: 220, crit: 0.1 },
  { id: 'frost_dagger',   name: 'Glacier Fang',       type: 'dagger', sprite: 'frost_dagger',   tier: 5, atk: 31, value: 420, element: 'frost', crit: 0.12 },

  // Axes & Hammers
  { id: 'iron_axe',       name: 'Woodsman Hatchet',   type: 'axe',    sprite: 'iron_axe',       tier: 1, atk: 12, value: 30 },
  { id: 'steel_axe',      name: 'Ravager Battleaxe',  type: 'axe',    sprite: 'steel_axe',      tier: 3, atk: 24, value: 150 },
  { id: 'iron_hammer',    name: 'Forge Warhammer',    type: 'axe',    sprite: 'iron_hammer',    tier: 2, atk: 19, value: 95 },
  { id: 'gold_hammer',    name: 'Sunforged Maul',     type: 'axe',    sprite: 'gold_hammer',    tier: 5, atk: 42, value: 430, element: 'fire' },
  { id: 'mythril_greataxe',name:'Titan Mythril Cleaver',type:'axe',   sprite: 'mythril_greataxe',tier:6, atk: 54, value: 680, element: 'frost' },

  // Spears & Halberds
  { id: 'iron_spear',     name: 'Ashwood Pike',       type: 'spear',  sprite: 'iron_spear',     tier: 1, atk: 10, value: 28 },
  { id: 'steel_spear',    name: 'Vanguard Lance',     type: 'spear',  sprite: 'steel_spear',    tier: 3, atk: 22, value: 145 },
  { id: 'halberd_steel',  name: 'Citadel Halberd',    type: 'spear',  sprite: 'halberd_steel',  tier: 4, atk: 30, value: 260 },
  { id: 'mythril_spear',  name: 'Starlight Partisan', type: 'spear',  sprite: 'mythril_spear',  tier: 6, atk: 45, value: 610, element: 'arcane' },

  // Bows
  { id: 'short_bow',      name: 'Yew Shortbow',       type: 'bow',    sprite: 'short_bow',      tier: 1, atk: 10, value: 32 },
  { id: 'recurve_bow',    name: 'Pinewood Recurve',   type: 'bow',    sprite: 'recurve_bow',    tier: 2, atk: 16, value: 92 },
  { id: 'elven_bow',      name: 'Sunleaf Longbow',    type: 'bow',    sprite: 'elven_bow',      tier: 4, atk: 27, value: 250, crit: 0.08 },
  { id: 'shadow_bow',     name: 'Duskstalker Bow',    type: 'bow',    sprite: 'shadow_bow',     tier: 5, atk: 34, value: 400, element: 'poison', crit: 0.12 },
  { id: 'mythril_bow',    name: 'Astral Windbow',     type: 'bow',    sprite: 'mythril_bow',    tier: 6, atk: 43, value: 640, element: 'frost', crit: 0.14 },

  // Staves
  { id: 'ember_staff',    name: 'Ember Ash Staff',    type: 'staff',  sprite: 'ember_staff',    tier: 1, atk: 11, value: 36, element: 'fire',   manaBonus: 15 },
  { id: 'frost_staff',    name: 'Rimefrost Spire',    type: 'staff',  sprite: 'frost_staff',    tier: 3, atk: 21, value: 160, element: 'frost', manaBonus: 25 },
  { id: 'nature_staff',   name: 'Verdant Druid Staff',type: 'staff',  sprite: 'nature_staff',   tier: 3, atk: 20, value: 155, element: 'poison',manaBonus: 25, hpBonus: 15 },
  { id: 'arcane_staff',   name: 'Amethyst Conduit',   type: 'staff',  sprite: 'arcane_staff',   tier: 4, atk: 29, value: 270, element: 'arcane',manaBonus: 40 },
  { id: 'inferno_staff',  name: 'Solarflare Scepter', type: 'staff',  sprite: 'inferno_staff',  tier: 5, atk: 38, value: 450, element: 'fire',  manaBonus: 50 },
  { id: 'astral_staff',   name: 'Eternity Starstaff', type: 'staff',  sprite: 'astral_staff',   tier: 6, atk: 47, value: 700, element: 'arcane',manaBonus: 65 },
];

export const ARMORS = [
  { id: 'traveler_leather', name: 'Traveler Tunic',     sprite: 'traveler_leather', tier: 1, def: 3,  hpBonus: 4,  value: 24 },
  { id: 'teal_tunic',       name: 'Wayfarer Vest',      sprite: 'teal_tunic',       tier: 1, def: 3,  hpBonus: 6,  spdBonus: 0.04, value: 38 },
  { id: 'ranger_cloak',     name: 'Pinewood Cloak',     sprite: 'ranger_cloak',     tier: 2, def: 6,  hpBonus: 12, spdBonus: 0.06, value: 80 },
  { id: 'arcane_robe',      name: 'Runic Scholar Robe', sprite: 'arcane_robe',      tier: 2, def: 4,  manaBonus: 24, value: 85 },
  { id: 'shadow_garb',      name: 'Nightweaver Garb',   sprite: 'shadow_garb',      tier: 2, def: 5,  crit: 0.05, spdBonus: 0.07, value: 90 },
  { id: 'silver_vest',      name: 'Steel Chainmail',    sprite: 'silver_vest',      tier: 2, def: 8,  hpBonus: 18, value: 95 },
  { id: 'bronze_plate',     name: 'Amber Brigandine',   sprite: 'bronze_plate',     tier: 3, def: 12, hpBonus: 28, value: 165 },
  { id: 'woodland_mail',    name: 'Warden Leafmail',    sprite: 'woodland_mail',    tier: 4, def: 15, hpBonus: 36, spdBonus: 0.05, value: 260 },
  { id: 'paladin_plate',    name: 'Dawnplate Armor',    sprite: 'paladin_plate',    tier: 5, def: 20, hpBonus: 54, value: 420 },
  { id: 'mystic_plate',     name: 'Astral Vestments',   sprite: 'mystic_plate',     tier: 5, def: 16, hpBonus: 34, manaBonus: 50, value: 430 },
  { id: 'obsidian_plate',   name: 'Voidsteel Cuirass',  sprite: 'obsidian_plate',   tier: 6, def: 26, hpBonus: 76, crit: 0.05, value: 680 },
];

export const HELMETS = [
  { id: 'red_bandana',    name: 'Crimson Bandana',   sprite: 'red_bandana',    tier: 1, def: 2, spdBonus: 0.04, value: 20 },
  { id: 'ranger_hood',    name: 'Mossleaf Hood',     sprite: 'ranger_hood',    tier: 2, def: 3, crit: 0.04, value: 55 },
  { id: 'shadow_cowl',    name: 'Whisper Cowl',      sprite: 'shadow_cowl',    tier: 2, def: 3, crit: 0.06, spdBonus: 0.04, value: 65 },
  { id: 'ember_hat',      name: 'Ember Wizard Hat',  sprite: 'ember_hat',      tier: 2, def: 3, manaBonus: 22, atk: 2, value: 70 },
  { id: 'steel_helm',     name: 'Steel Greathelm',   sprite: 'steel_helm',     tier: 2, def: 5, hpBonus: 18, value: 72 },
  { id: 'arcane_hat',     name: 'Starweaver Hat',    sprite: 'arcane_hat',     tier: 4, def: 6, manaBonus: 45, atk: 5, value: 210 },
  { id: 'viking_horn',    name: 'Frostpeak Hornhelm',sprite: 'viking_horn',    tier: 4, def: 9, hpBonus: 38, atk: 4, value: 235 },
  { id: 'gold_helm',      name: 'Solar Knight Helm', sprite: 'gold_helm',      tier: 5, def: 12, hpBonus: 55, value: 380 },
  { id: 'valkyrie_helm',  name: 'Aether Winghelm',   sprite: 'valkyrie_helm',  tier: 6, def: 15, hpBonus: 70, spdBonus: 0.06, crit: 0.06, value: 590 },
];

export const SHIELDS = [
  { id: 'wood_buckler',   name: 'Oak Buckler',       sprite: 'wood_buckler',   tier: 1, def: 3, block: 0.12, value: 22 },
  { id: 'wood_kite',      name: 'Sturdy Kite Shield',sprite: 'wood_kite',      tier: 2, def: 5, block: 0.16, hpBonus: 12, value: 62 },
  { id: 'iron_round',     name: 'Iron Vanguard',     sprite: 'iron_round',     tier: 2, def: 6, block: 0.18, hpBonus: 15, value: 78 },
  { id: 'herald_forest',  name: 'Warden Crest',      sprite: 'herald_forest',  tier: 3, def: 9, block: 0.22, hpBonus: 28, value: 165 },
  { id: 'gold_kite',      name: 'Suncrest Aegis',    sprite: 'gold_kite',      tier: 5, def: 14, block: 0.28, hpBonus: 48, value: 370 },
  { id: 'mythril_tower',  name: 'Aether Bulwark',    sprite: 'mythril_tower',  tier: 6, def: 19, block: 0.34, hpBonus: 72, value: 610 },
];

export const RELICS = [
  { id: 'amber_ring',     name: 'Amber Hearth Ring',     icon: 'GEM_AMBER',  tier: 1, hpBonus: 20, value: 45, desc: '+20 Max HP & warm lantern glow' },
  { id: 'swift_charm',    name: 'Windfeather Charm',     icon: 'LEAVES_GREEN',tier:2, spdBonus: 0.10, crit: 0.04, value: 95, desc: '+10% Speed, +4% Crit' },
  { id: 'vampire_fang',   name: 'Crimson Fang Amulet',   icon: 'GEM_PURPLE', tier: 3, lifesteal: 0.08, atk: 4, value: 185, desc: '8% Lifesteal on hit, +4 ATK' },
  { id: 'frost_signet',   name: 'Glacier Signet',        icon: 'GEM_CYAN',   tier: 4, def: 6, manaBonus: 35, value: 260, desc: '+6 DEF, +35 Mana' },
  { id: 'crown_sigil',    name: 'Wayfarer Gold Sigil',   icon: 'GEM_GOLD',   tier: 5, atk: 8, def: 6, crit: 0.08, goldFind: 0.25, value: 440, desc: '+8 ATK, +6 DEF, +25% Gold' },
  { id: 'aether_heart',   name: 'Heart of the Reach',    icon: 'GEM_CLUSTER',tier: 6, atk: 12, def: 10, hpBonus: 65, manaBonus: 55, lifesteal: 0.06, value: 750, desc: 'Ancient relic pulsing with timeless power' },
];

export const AFFIXES = [
  { id: 'blazing',     prefix: 'Blazing',     stat: { element: 'fire', atk: 3 },     desc: 'Ignites enemies on hit' },
  { id: 'frostbite',   prefix: 'Frostbound',  stat: { element: 'frost', atk: 3 },    desc: 'Chills & slows enemies' },
  { id: 'venomous',    prefix: 'Venomous',    stat: { element: 'poison', atk: 2 },   desc: 'Inflicts stacking poison' },
  { id: 'vampiric',    prefix: 'Vampiric',    stat: { lifesteal: 0.07 },             desc: 'Steals 7% HP on hit' },
  { id: 'keen',        prefix: 'Keen',        stat: { crit: 0.08, atk: 2 },          desc: '+8% Crit Chance' },
  { id: 'swift',       prefix: 'Swift',       stat: { spdBonus: 0.08 },              desc: '+8% Move Speed' },
  { id: 'stalwart',    prefix: 'Stalwart',    stat: { def: 4, hpBonus: 20 },         desc: '+4 DEF, +20 HP' },
  { id: 'arcane',      prefix: 'Arcane',      stat: { manaBonus: 25, atk: 3 },       desc: '+25 Mana, +3 ATK' },
  { id: 'executioner', prefix: 'Executioner', stat: { atk: 5, crit: 0.05 },          desc: '+5 ATK, +5% Crit' },
  { id: 'lucky',       prefix: 'Fortunate',   stat: { goldFind: 0.22 },              desc: '+22% Gold & Loot Luck' },
];

export const CONSUMABLES = {
  health_potion:  { id: 'health_potion',  name: 'Crimson Potion',    icon: 'POTION_RED',   value: 25, healHp: 36,  desc: 'Restores 36 HP (3s cooldown).', giftTag: 'alchemy' },
  greater_potion: { id: 'greater_potion', name: 'Elixir of Vitality',icon: 'POTION_GOLD',  value: 65, healHp: 85,  desc: 'Restores 85 HP (3s cooldown).', giftTag: 'alchemy' },
  mana_potion:    { id: 'mana_potion',    name: 'Aether Tonic',      icon: 'POTION_BLUE',  value: 24, healMana: 50,desc: 'Restores 50 Mana immediately.', giftTag: 'alchemy' },
  meadow_stew:    { id: 'meadow_stew',    name: 'Hearthfire Stew',   icon: 'FOOD_ROAST',   value: 36, healHp: 28, buff: { id: 'well_fed', name: 'Well Fed', duration: 90, atkBonus: 4, regen: 1.2 }, desc: 'Heals 28 HP & grants +4 ATK + gentle Regen for 90s. Beloved gift!', giftTag: 'food' },
  spiced_roast:   { id: 'spiced_roast',   name: 'Golden Roast',      icon: 'FOOD_ROAST',   value: 58, healHp: 55, buff: { id: 'feast', name: 'Hero Feast', duration: 120, atkBonus: 7, defBonus: 4, regen: 2.0 }, desc: 'Heals 55 HP & +7 ATK/+4 DEF for 120s. Prized gift!', giftTag: 'food' },
  recall_scroll:  { id: 'recall_scroll',  name: 'Waystone Scroll',   icon: 'SCROLL',       value: 45, recall: true, desc: 'Instantly teleports you back to your nearest Waystone.' },
  speed_tonic:    { id: 'speed_tonic',    name: 'Zephyr Draught',    icon: 'POTION_GREEN', value: 34, buff: { id: 'haste', name: 'Zephyr Haste', duration: 45, spdBonus: 0.22, critBonus: 0.1 }, desc: '+22% Speed & +10% Crit for 45s.', giftTag: 'alchemy' },
};

export const MATERIALS = {
  iron_ore:       { id: 'iron_ore',       name: 'Iron Ore',         icon: 'ROCK_GREY_A',   value: 10, desc: 'Forged at anvils to upgrade weapons & armor.', giftTag: 'ore' },
  silver_ore:     { id: 'silver_ore',     name: 'Silver Ore',       icon: 'ROCK_GREY_B',   value: 22, desc: 'Fine ore for mid-tier upgrades & enchanting.', giftTag: 'ore' },
  gold_ore:       { id: 'gold_ore',       name: 'Sunstone Ore',     icon: 'GEM_GOLD',      value: 35, desc: 'Precious ore prized by master smiths.', giftTag: 'gem' },
  mythril_ore:    { id: 'mythril_ore',    name: 'Mythril Shard',    icon: 'GEM_CYAN',      value: 55, desc: 'Rare gleaming metal for high-tier forging.', giftTag: 'gem' },
  arcane_crystal: { id: 'arcane_crystal', name: 'Arcane Crystal',   icon: 'GEM_PURPLE',    value: 60, desc: 'Used to enchant gear with elemental runes.', giftTag: 'arcane' },
  sunbloom:       { id: 'sunbloom',       name: 'Sunbloom Flower',  icon: 'FLOWER_RED',    value: 8,  desc: 'Bright meadow blossom for potions & warm gifts.', giftTag: 'flower' },
  moonleaf:       { id: 'moonleaf',       name: 'Moonleaf Herb',    icon: 'FLOWER_BLUE',   value: 12, desc: 'Fragrant forest herb for mana tonics.', giftTag: 'flower' },
  honeyberry:     { id: 'honeyberry',     name: 'Wild Honeyberry',  icon: 'BUSH_BERRY',    value: 9,  desc: 'Sweet berries for campfire cooking.', giftTag: 'food' },
  glowcap:        { id: 'glowcap',        name: 'Glowcap Shroom',   icon: 'MUSHROOM_GLOW', value: 16, desc: 'Bioluminescent fungi for elixirs & stews.', giftTag: 'alchemy' },
  amber_petal:    { id: 'amber_petal',    name: 'Amber Petal',      icon: 'LEAVES_ORANGE', value: 15, desc: 'Warm autumn petal prized by bards & mystics.', giftTag: 'flower' },
  cactus_nectar:  { id: 'cactus_nectar',  name: 'Oasis Nectar',     icon: 'FLOWER_WHITE',  value: 18, desc: 'Sweet desert bloom nectar.', giftTag: 'alchemy' },
  frost_lotus:    { id: 'frost_lotus',    name: 'Frost Lotus',      icon: 'FLOWER_BLUE',   value: 28, desc: 'Crystalline mountain flower. Treasured gift!', giftTag: 'flower' },
  void_orchid:    { id: 'void_orchid',    name: 'Void Orchid',      icon: 'FLOWER_PURPLE', value: 36, desc: 'Rare violet blossom humming with arcane energy.', giftTag: 'arcane' },
  monster_trophy: { id: 'monster_trophy', name: 'Beast Fang Trophy',icon: 'SKULL',         value: 20, desc: 'Proof of valor. Warriors & guards admire it.', giftTag: 'trophy' },
  ancient_tome:   { id: 'ancient_tome',   name: 'Ancient Chronicle',icon: 'BOOK_BLUE',     value: 45, desc: 'Lost lore of the Reach. Scholars adore it!', giftTag: 'lore' },
};

export const RECIPES = [
  { id: 'craft_hp_pot',    name: 'Brew Crimson Potion',   out: { kind: 'consumable', id: 'health_potion', qty: 2 },  cost: { sunbloom: 2, honeyberry: 1 }, desc: 'Brew 2 health potions from fresh herbs.' },
  { id: 'craft_mp_pot',    name: 'Brew Aether Tonic',     out: { kind: 'consumable', id: 'mana_potion', qty: 2 },    cost: { moonleaf: 2, glowcap: 1 },    desc: 'Distill 2 mana tonics.' },
  { id: 'craft_stew',      name: 'Cook Hearthfire Stew',  out: { kind: 'consumable', id: 'meadow_stew', qty: 1 },    cost: { honeyberry: 2, glowcap: 1 },  desc: 'Warm savory stew (+ATK, Regen, great gift!).' },
  { id: 'craft_roast',     name: 'Cook Golden Roast',     out: { kind: 'consumable', id: 'spiced_roast', qty: 1 },   cost: { monster_trophy: 1, honeyberry: 2, amber_petal: 1 }, desc: 'Hearty feast fit for heroes and allies.' },
  { id: 'craft_elixir',    name: 'Brew Vitality Elixir',  out: { kind: 'consumable', id: 'greater_potion', qty: 1 }, cost: { glowcap: 2, sunbloom: 2, arcane_crystal: 1 }, desc: 'Potent restorative elixir.' },
  { id: 'craft_haste',     name: 'Brew Zephyr Draught',   out: { kind: 'consumable', id: 'speed_tonic', qty: 1 },    cost: { moonleaf: 2, amber_petal: 1 }, desc: 'Swiftness & crit battle elixir.' },
  { id: 'craft_scroll',    name: 'Inscribe Waystone Scroll',out:{ kind: 'consumable', id: 'recall_scroll', qty: 1 }, cost: { arcane_crystal: 1, moonleaf: 1 }, desc: 'Teleport safely to your nearest Waystone.' },
];

// 24 Synergistic Roguelike Level-Up Perks (Draft 1 of 3 on each level up!)
export const PERKS = [
  { id: 'bulwark_heart',    name: 'Bulwark Heart',     icon: '🛡️', desc: '+14 Max HP & +3 Defense.',                          apply: (p) => { p.bonusStats.maxHp += 14; p.hp += 14; p.bonusStats.def += 3; } },
  { id: 'keen_eye',         name: 'Keen Eye',          icon: '🎯', desc: '+9% Critical Chance & +20% Crit Damage.',           apply: (p) => { p.bonusStats.crit += 0.09; p.bonusStats.critMult += 0.2; } },
  { id: 'arcane_well',      name: 'Arcane Wellspring', icon: '✨', desc: '+30 Max Mana & +50% Mana Regeneration.',            apply: (p) => { p.bonusStats.maxMana += 30; p.mana += 30; p.bonusStats.manaRegen += 2.2; } },
  { id: 'phantom_step',     name: 'Phantom Step',      icon: '💨', desc: '-25% Dash Cooldown & +10% Move Speed.',             apply: (p) => { p.bonusStats.spd += 0.10; p.bonusStats.dashCdMult *= 0.75; } },
  { id: 'vampiric_edge',    name: 'Sanguine Edge',     icon: '🩸', desc: 'Heal for 7% of all attack damage dealt.',           apply: (p) => { p.bonusStats.lifesteal += 0.07; } },
  { id: 'chain_lightning',  name: 'Stormcaller Strikes',icon:'⚡', desc: 'Critical hits arc lightning to 2 nearby foes.',     apply: (p) => { p.flags.chainLightning = (p.flags.chainLightning || 0) + 1; } },
  { id: 'flame_wake',       name: 'Cinder Dash',       icon: '🔥', desc: 'Dashing leaves blazing embers that scorch enemies.',apply: (p) => { p.flags.cinderDash = (p.flags.cinderDash || 0) + 1; } },
  { id: 'frost_aura',       name: 'Winter Guard',      icon: '❄️', desc: 'Taking a hit freezes & chills nearby attackers.',   apply: (p) => { p.flags.frostGuard = (p.flags.frostGuard || 0) + 1; } },
  { id: 'twin_volley',      name: 'Twin Volley',       icon: '🏹', desc: 'Ranged attacks fire an extra bonus projectile.',    apply: (p) => { p.flags.extraProj = (p.flags.extraProj || 0) + 1; } },
  { id: 'whirl_mastery',    name: 'Blade Mastery',     icon: '⚔️', desc: '+18% Attack Power & +12% Attack Speed.',            apply: (p) => { p.bonusStats.atkPct += 0.18; p.bonusStats.atkSpd += 0.12; } },
  { id: 'skill_echo',       name: 'Runic Echo',        icon: '🌀', desc: '-25% Weapon Skill Cooldown & -20% Mana cost.',      apply: (p) => { p.bonusStats.skillCdMult *= 0.75; } },
  { id: 'treasure_sense',   name: 'Fortune Seeker',    icon: '💰', desc: '+35% Gold Find & improved rare loot odds.',         apply: (p) => { p.bonusStats.goldFind += 0.35; p.bonusStats.luck += 0.25; } },
  { id: 'bonded_fury',      name: 'Sworn Vanguard',    icon: '❤️', desc: 'Companions gain +35% Attack & +40% Max HP.',        apply: (p) => { p.bonusStats.companionPower += 0.35; } },
  { id: 'iron_thorns',      name: 'Bramble Armor',     icon: '🌿', desc: 'Reflect 35% of blocked or taken damage to foes.',   apply: (p) => { p.bonusStats.thorns += 0.35; } },
  { id: 'bloodlust',        name: 'Executioner Momentum',icon:'💀',desc: 'Slaying a foe grants +20% speed & restores 8 HP.',  apply: (p) => { p.flags.killHeal = (p.flags.killHeal || 0) + 8; } },
  { id: 'second_wind',      name: 'Phoenix Blessing',  icon: '🔥', desc: '+18 Max HP & auto-regen 1.5 HP/sec out of combat.', apply: (p) => { p.bonusStats.maxHp += 18; p.hp += 18; p.bonusStats.hpRegen += 1.5; } },
  { id: 'scholar_insight',  name: 'Chronicle Wisdom',  icon: '📖', desc: '+25% Experience gained from all sources.',          apply: (p) => { p.bonusStats.xpMult += 0.25; } },
  { id: 'diplomat_charm',   name: 'Golden Tongue',     icon: '🤝', desc: '+40% Relationship affinity gain & 15% shop discount.',apply:(p) => { p.bonusStats.affinityMult += 0.4; p.bonusStats.discount += 0.15; } },
  { id: 'heavy_impact',     name: 'Titan Force',       icon: '🔨', desc: '+45% Knockback & 20% chance to stun foes briefly.', apply: (p) => { p.flags.stunChance = (p.flags.stunChance || 0) + 0.2; } },
  { id: 'alchemist_bag',    name: 'Alchemist Grace',   icon: '🧪', desc: 'Potions & food heal 40% more & grant brief shield.',apply: (p) => { p.bonusStats.potionPower += 0.4; } },
];

// Bestiary: Challenging, telegraphed enemies + lethal Elites & 2-Phase Bosses!
export const ENEMIES = {
  slime: {
    id: 'slime', name: 'Meadow Slime', kind: 'slime', color: '#58d66b', colorDark: '#2c8c3d',
    hp: 42, atk: 14, def: 2, spd: 2.3, xp: 16, gold: [4, 8], range: 1.0, ai: 'hop',
    loot: ['sunbloom', 'honeyberry'],
  },
  mire_slime: {
    id: 'mire_slime', name: 'Blighted Ooze', kind: 'slime', color: '#b855e8', colorDark: '#692291',
    hp: 155, atk: 34, def: 8, spd: 2.5, xp: 58, gold: [15, 28], range: 1.1, ai: 'hop', element: 'poison',
    loot: ['glowcap', 'arcane_crystal'],
  },
  meadow_wolf: {
    id: 'meadow_wolf', name: 'Wild Timberwolf', kind: 'wolf', color: '#8f897e', colorDark: '#55504a',
    hp: 58, atk: 19, def: 3, spd: 3.7, xp: 24, gold: [5, 11], range: 1.1, ai: 'lunge',
    loot: ['monster_trophy'],
  },
  dire_wolf: {
    id: 'dire_wolf', name: 'Shadowfang Direwolf', kind: 'wolf', color: '#4c5463', colorDark: '#282d38',
    hp: 112, atk: 28, def: 6, spd: 4.1, xp: 42, gold: [10, 18], range: 1.2, ai: 'lunge',
    loot: ['monster_trophy', 'moonleaf'],
  },
  dune_scorpion: {
    id: 'dune_scorpion', name: 'Sandshell Scorpion', kind: 'scorpion', color: '#d4873b', colorDark: '#824715',
    hp: 135, atk: 31, def: 11, spd: 3.1, xp: 52, gold: [14, 25], range: 1.2, ai: 'chase', element: 'poison',
    loot: ['monster_trophy', 'gold_ore'],
  },
  forest_wisp: {
    id: 'forest_wisp', name: 'Verdant Wisp', kind: 'wisp', color: '#6ff7b0', colorDark: '#1b9e6c',
    hp: 82, atk: 24, def: 4, spd: 2.9, xp: 36, gold: [9, 17], range: 5.8, ai: 'ranged', projColor: '#6ff7b0',
    loot: ['moonleaf', 'arcane_crystal'],
  },
  autumn_wisp: {
    id: 'autumn_wisp', name: 'Ember Lantern Wisp', kind: 'wisp', color: '#ff9b42', colorDark: '#c94312',
    hp: 108, atk: 29, def: 5, spd: 3.0, xp: 46, gold: [13, 24], range: 6.2, ai: 'ranged', projColor: '#ff822e', element: 'fire',
    loot: ['amber_petal', 'arcane_crystal'],
  },
  frost_wraith: {
    id: 'frost_wraith', name: 'Glacial Wraith', kind: 'wisp', color: '#8ee7ff', colorDark: '#2d8bb8',
    hp: 158, atk: 38, def: 8, spd: 3.2, xp: 68, gold: [18, 32], range: 6.5, ai: 'ranged', projColor: '#8ee7ff', element: 'frost',
    loot: ['frost_lotus', 'mythril_ore'],
  },
  arcane_wisp: {
    id: 'arcane_wisp', name: 'Void Specter', kind: 'wisp', color: '#df7aff', colorDark: '#7c24b8',
    hp: 185, atk: 44, def: 9, spd: 3.3, xp: 78, gold: [22, 40], range: 6.8, ai: 'ranged', projColor: '#df7aff', element: 'arcane',
    loot: ['void_orchid', 'arcane_crystal'],
  },

  // Paper-Doll Armed Humanoid Enemies!
  goblin_scout: {
    id: 'goblin_scout', name: 'Goblin Raider', kind: 'humanoid',
    appearance: { body: 'orc', pants: 'leather', boots: 'leather', armor: 'rust_jerkin', weapon: 'iron_dagger', shield: 'wood_buckler' },
    hp: 62, atk: 18, def: 4, spd: 3.3, xp: 26, gold: [7, 15], range: 1.15, ai: 'lunge',
    loot: ['iron_ore', 'honeyberry'],
  },
  goblin_archer: {
    id: 'goblin_archer', name: 'Goblin Marksman', kind: 'humanoid',
    appearance: { body: 'orc', pants: 'forest', boots: 'leather', armor: 'forest_garb', helmet: 'ranger_hood', weapon: 'short_bow' },
    hp: 74, atk: 23, def: 4, spd: 2.8, xp: 34, gold: [9, 18], range: 6.4, ai: 'ranged', projColor: '#e8d7a5',
    loot: ['moonleaf', 'iron_ore'],
  },
  bandit_cutthroat: {
    id: 'bandit_cutthroat', name: 'Highway Cutthroat', kind: 'humanoid',
    appearance: { body: 'tan', pants: 'charcoal', boots: 'charcoal', armor: 'bandit_coat', helmet: 'red_bandana', weapon: 'iron_saber' },
    hp: 88, atk: 24, def: 6, spd: 3.5, xp: 38, gold: [12, 24], range: 1.25, ai: 'lunge',
    loot: ['iron_ore', 'silver_ore'],
  },
  bandit_archer: {
    id: 'bandit_archer', name: 'Briar Crossbowman', kind: 'humanoid',
    appearance: { body: 'light', pants: 'leather', boots: 'leather', armor: 'rust_jerkin', helmet: 'red_bandana', weapon: 'recurve_bow' },
    hp: 86, atk: 27, def: 5, spd: 2.9, xp: 42, gold: [14, 26], range: 6.8, ai: 'ranged', projColor: '#f5dc95',
    loot: ['amber_petal', 'silver_ore'],
  },
  orc_raider: {
    id: 'orc_raider', name: 'Ironjaw Orc', kind: 'humanoid',
    appearance: { body: 'orc', pants: 'charcoal', boots: 'charcoal', armor: 'copper_brigandine', weapon: 'iron_axe', shield: 'iron_round' },
    hp: 128, atk: 30, def: 9, spd: 2.7, xp: 50, gold: [15, 28], range: 1.35, ai: 'heavy',
    loot: ['iron_ore', 'monster_trophy'],
  },
  orc_brute: {
    id: 'orc_brute', name: 'Orc Cleaver', kind: 'humanoid',
    appearance: { body: 'orc', pants: 'rust', boots: 'charcoal', armor: 'bronze_plate', helmet: 'viking_horn', weapon: 'iron_greataxe' },
    hp: 178, atk: 38, def: 11, spd: 2.6, xp: 65, gold: [18, 35], range: 1.45, ai: 'heavy',
    loot: ['silver_ore', 'monster_trophy'],
  },
  skeleton_knight: {
    id: 'skeleton_knight', name: 'Crypt Knight', kind: 'humanoid',
    appearance: { body: 'light', pants: 'white', boots: 'white', armor: 'silver_plate', helmet: 'steel_helm', weapon: 'steel_sword', shield: 'steel_kite' },
    hp: 158, atk: 34, def: 12, spd: 2.8, xp: 62, gold: [17, 32], range: 1.35, ai: 'chase',
    loot: ['silver_ore', 'ancient_tome'],
  },
  nomad_raider: {
    id: 'nomad_raider', name: 'Sunblade Nomad', kind: 'humanoid',
    appearance: { body: 'dark', pants: 'cream', boots: 'gold', armor: 'desert_cloth', helmet: 'teal_bandana', weapon: 'bronze_scimitar' },
    hp: 148, atk: 36, def: 9, spd: 3.7, xp: 66, gold: [20, 38], range: 1.35, ai: 'lunge',
    loot: ['gold_ore', 'cactus_nectar'],
  },
  sand_mage: {
    id: 'sand_mage', name: 'Dune Pyromancer', kind: 'humanoid',
    appearance: { body: 'dark', pants: 'rust', boots: 'gold', armor: 'ember_robe', helmet: 'ember_hat', weapon: 'ember_staff' },
    hp: 126, atk: 39, def: 7, spd: 2.8, xp: 68, gold: [22, 38], range: 6.8, ai: 'ranged', projColor: '#ff7d30', element: 'fire',
    loot: ['gold_ore', 'arcane_crystal'],
  },
  frost_berserker: {
    id: 'frost_berserker', name: 'Frostpeak Berserker', kind: 'humanoid',
    appearance: { body: 'light', pants: 'white', boots: 'charcoal', armor: 'silver_vest', helmet: 'silver_horns', weapon: 'steel_axe', shield: 'check_round' },
    hp: 215, atk: 44, def: 13, spd: 3.2, xp: 85, gold: [26, 46], range: 1.45, ai: 'heavy', element: 'frost',
    loot: ['mythril_ore', 'frost_lotus'],
  },
  ice_mage: {
    id: 'ice_mage', name: 'Glacier Cryomancer', kind: 'humanoid',
    appearance: { body: 'light', pants: 'teal', boots: 'white', armor: 'mystic_plate', helmet: 'teal_hat', weapon: 'frost_staff' },
    hp: 165, atk: 42, def: 9, spd: 2.9, xp: 82, gold: [26, 48], range: 7.0, ai: 'ranged', projColor: '#7be3ff', element: 'frost',
    loot: ['mythril_ore', 'arcane_crystal'],
  },
  void_cultist: {
    id: 'void_cultist', name: 'Blight Cultist', kind: 'humanoid',
    appearance: { body: 'tan', pants: 'royal', boots: 'charcoal', armor: 'void_mantle', helmet: 'arcane_hat', weapon: 'arcane_staff' },
    hp: 192, atk: 46, def: 10, spd: 2.9, xp: 92, gold: [28, 52], range: 7.0, ai: 'ranged', projColor: '#cc6bff', element: 'arcane',
    loot: ['void_orchid', 'arcane_crystal', 'ancient_tome'],
  },
  shadow_stalker: {
    id: 'shadow_stalker', name: 'Umbral Assassin', kind: 'humanoid',
    appearance: { body: 'dark', pants: 'charcoal', boots: 'charcoal', armor: 'obsidian_plate', helmet: 'shadow_cowl', weapon: 'frost_dagger' },
    hp: 205, atk: 48, def: 10, spd: 4.1, xp: 98, gold: [30, 56], range: 1.35, ai: 'lunge', element: 'poison',
    loot: ['arcane_crystal', 'mythril_ore'],
  },

  // 2-PHASE BOSSES! (Larger scale, enrage at 50% HP, shockwaves, spirals & minion summons!)
  bandit_warlord: {
    id: 'bandit_warlord', name: 'Varek the Briar King', title: 'Bandit Warlord', kind: 'humanoid', boss: true, scale: 1.35,
    appearance: { body: 'tan', pants: 'rust', boots: 'charcoal', armor: 'bronze_plate', helmet: 'gold_horns', weapon: 'steel_greataxe', shield: 'herald_tower' },
    hp: 540, atk: 38, def: 13, spd: 3.2, xp: 260, gold: [105, 160], range: 1.85, ai: 'boss', projColor: '#ff9640', summonId: 'bandit_cutthroat',
    loot: ['silver_ore', 'monster_trophy', 'ancient_tome'],
  },
  emerald_warden: {
    id: 'emerald_warden', name: 'Thornback the Ancient', title: 'Corrupted Grove Warden', kind: 'humanoid', boss: true, scale: 1.4,
    appearance: { body: 'orc', pants: 'forest', boots: 'forest', armor: 'woodland_mail', helmet: 'valkyrie_helm', weapon: 'nature_staff', shield: 'herald_forest' },
    hp: 640, atk: 42, def: 14, spd: 3.0, xp: 340, gold: [125, 195], range: 1.85, ai: 'boss', projColor: '#66f296', element: 'poison', summonId: 'forest_wisp',
    loot: ['moonleaf', 'arcane_crystal', 'ancient_tome'],
  },
  crimson_paladin: {
    id: 'crimson_paladin', name: 'Sir Aldric the Fallen', title: 'Oathbreaker Paladin', kind: 'humanoid', boss: true, scale: 1.35,
    appearance: { preset: 'paladin', weapon: 'sun_sword', shield: 'gold_tower' },
    hp: 840, atk: 49, def: 17, spd: 3.2, xp: 450, gold: [165, 250], range: 1.85, ai: 'boss', projColor: '#ffb545', element: 'fire', summonId: 'skeleton_knight',
    loot: ['gold_ore', 'amber_petal', 'ancient_tome'],
  },
  sun_colossus: {
    id: 'sun_colossus', name: 'Khepri the Sunbound', title: 'Vault Sentinel', kind: 'humanoid', boss: true, scale: 1.45,
    appearance: { body: 'dark', pants: 'cream', boots: 'gold', armor: 'sun_gilded', helmet: 'gold_helm', weapon: 'gold_hammer', shield: 'gold_kite' },
    hp: 1080, atk: 56, def: 20, spd: 2.9, xp: 580, gold: [210, 320], range: 1.95, ai: 'boss', projColor: '#ffd452', element: 'fire', summonId: 'dune_scorpion',
    loot: ['gold_ore', 'arcane_crystal', 'ancient_tome'],
  },
  frost_minotaur: {
    id: 'frost_minotaur', name: 'Kraghor the Glacierhorn', title: 'Minotaur Warlord', kind: 'humanoid', boss: true, scale: 1.5,
    appearance: { preset: 'minotaur', weapon: 'mythril_greataxe' },
    hp: 1360, atk: 64, def: 22, spd: 3.3, xp: 750, gold: [260, 400], range: 2.05, ai: 'boss', projColor: '#82e6ff', element: 'frost', summonId: 'frost_wraith',
    loot: ['mythril_ore', 'frost_lotus', 'monster_trophy'],
  },
  arch_lich: {
    id: 'arch_lich', name: 'Malakor the Undying', title: 'Arch-Lich of the Reach', kind: 'humanoid', boss: true, scale: 1.45,
    appearance: { body: 'light', pants: 'royal', boots: 'charcoal', armor: 'obsidian_plate', helmet: 'arcane_hat', weapon: 'astral_staff' },
    hp: 1680, atk: 72, def: 22, spd: 3.1, xp: 980, gold: [350, 520], range: 2.05, ai: 'boss', projColor: '#d973ff', element: 'arcane', summonId: 'void_cultist',
    loot: ['arcane_crystal', 'void_orchid', 'ancient_tome'],
  },
};

// NPC Roles, Names, Gifts, Personalities & Companionship
export const NPC_ROLES = {
  blacksmith: {
    role: 'blacksmith', title: 'Master Blacksmith', icon: '⚒️',
    services: ['forge', 'shop_gear', 'quest'],
    lovedGifts: ['ore', 'gem', 'trophy'],
    likedGifts: ['food'],
    bondPerkName: 'Masterwork Tempering',
    bondPerkDesc: '+15% Weapon Attack & -30% Forging Costs.',
    bondBonus: { atkPct: 0.15, forgeDiscount: 0.30 },
    appearances: [
      { preset: 'smith_m', weapon: 'iron_hammer' },
      { body: 'tan', pants: 'charcoal', boots: 'charcoal', armor: 'copper_brigandine', hair: 'black_beard', weapon: 'iron_hammer' },
    ],
    greetings: [
      'Hear that ring of steel? Nothing warms the soul like a freshly tempered blade.',
      'Bring me ore from the wilds and I will make your weapon sing.',
      'Every dent on your shield tells a story, traveler. Let me mend it.',
    ],
    friendlyLines: [
      'You have the hands of a true hero. Between us, I keep my finest ingots set aside for you.',
      'Whenever you ride back from the wilds, my forge burns a little brighter.',
    ],
    bondedLines: [
      'My hearth, my hammer, and my oath are yours forever, my friend. May no blade ever break you.',
    ],
  },
  alchemist: {
    role: 'alchemist', title: 'Herbalist & Alchemist', icon: '🧪',
    services: ['shop_potions', 'quest'],
    lovedGifts: ['flower', 'alchemy'],
    likedGifts: ['arcane', 'food'],
    bondPerkName: 'Elixir Harmony',
    bondPerkDesc: '+35% Potion Healing & +20 Max Mana.',
    bondBonus: { potionPower: 0.35, maxMana: 20 },
    appearances: [
      { preset: 'herbalist' },
      { body: 'light', pants: 'forest', boots: 'leather', armor: 'emerald_vest', hair: 'blonde_braid' },
    ],
    greetings: [
      'Mind the simmering cauldron! Fresh sunbloom and glowcaps make the sweetest draughts.',
      'The wilds bloom brightest where ancient magic still sleeps beneath the roots.',
      'Need a tonic before delving into the dark? I just bottled a fresh batch.',
    ],
    friendlyLines: [
      'I brewed a sweeter blend with you in mind—takes the chill right out of dungeon air.',
      'Every flower you bring me tells me where you have wandered. I treasure them.',
    ],
    bondedLines: [
      'Our fates are braided like twin vines. Take my blessing wherever the endless roads carry you.',
    ],
  },
  innkeeper: {
    role: 'innkeeper', title: 'Tavern Keeper & Bard', icon: '🍺',
    services: ['rest', 'shop_food', 'rumor', 'quest'],
    lovedGifts: ['food', 'flower'],
    likedGifts: ['lore', 'gem'],
    bondPerkName: 'Hearthsong Vigour',
    bondPerkDesc: '+30 Max HP & +2 HP/sec Regeneration.',
    bondBonus: { maxHp: 30, hpRegen: 2.0 },
    appearances: [
      { preset: 'bard' },
      { preset: 'peasant_f' },
      { preset: 'merchant_m' },
    ],
    greetings: [
      'Pull up a stool by the fire! Warm stew, fresh rumors, and soft beds till dawn.',
      'Songs travel fast down the dirt roads—folks are already humming tales of your deeds!',
      'Rest your boots a spell, adventurer. Night in the Reach is no joke.',
    ],
    friendlyLines: [
      'Your tab is practically half-forgotten already! Tell me everything you saw past the ridge.',
      'I wrote a new verse about you last night—the whole tavern raised their mugs!',
    ],
    bondedLines: [
      'No matter how far across the infinite Reach you roam, this hearth will always wait for you.',
    ],
  },
  mystic: {
    role: 'mystic', title: 'Arcane Chronicler', icon: '🔮',
    services: ['enchant', 'rumor', 'quest'],
    lovedGifts: ['arcane', 'lore', 'gem'],
    likedGifts: ['flower'],
    bondPerkName: 'Starlight Insight',
    bondPerkDesc: '+25% XP Gain & +8% Critical Chance.',
    bondBonus: { xpMult: 0.25, crit: 0.08 },
    appearances: [
      { preset: 'mystic_f', weapon: 'arcane_wand' },
      { preset: 'elder', weapon: 'astral_staff' },
      { preset: 'mage_f', weapon: 'frost_wand' },
    ],
    greetings: [
      'The Shattered Waystones still hum across the horizon. Can you feel their pull?',
      'Bring me Arcane Crystals and I shall weave elemental runes directly into your steel.',
      'The world stretches without end, yet every ruin remembers the old kingdom.',
    ],
    friendlyLines: [
      'Your spirit resonates cleanly with the Waystones. Rare few can walk so deep and stay whole.',
      'I charted new starlines for your journey. Promise me you will return safely.',
    ],
    bondedLines: [
      'By starlight and ancient rune, my soul walks beside yours across every endless horizon.',
    ],
  },
  companion_knight: {
    role: 'companion_knight', title: 'Sworn Shieldbearer', icon: '⚔️', recruitable: true,
    combatStyle: 'melee',
    services: ['recruit', 'quest'],
    lovedGifts: ['food', 'trophy', 'ore'],
    likedGifts: ['alchemy'],
    bondPerkName: 'Shieldmate Oath',
    bondPerkDesc: '+8 Defense & Companion deals +30% damage.',
    bondBonus: { def: 8, companionPower: 0.30 },
    appearances: [
      { body: 'light', pants: 'charcoal', boots: 'charcoal', armor: 'paladin_plate', hair: 'blonde_short', weapon: 'steel_sword', shield: 'herald_forest' },
      { body: 'tan', pants: 'leather', boots: 'charcoal', armor: 'silver_vest', hair: 'red_long', weapon: 'halberd_steel', shield: 'iron_round' },
    ],
    greetings: [
      'Looking for steel at your flank? The roads grow fiercer the farther we walk from the hearth.',
      'A good blade wins a duel. A trusted partner wins the whole campaign.',
    ],
    friendlyLines: [
      'Say the word and I will march into any crypt at your side. I trust your lead.',
      'You fight with real heart. Let us share a meal by the campfire soon.',
    ],
    bondedLines: [
      'Shield to shield, breath to breath—nothing in this endless world can stand against us.',
    ],
  },
  companion_ranger: {
    role: 'companion_ranger', title: 'Wildland Scout', icon: '🏹', recruitable: true,
    combatStyle: 'ranged',
    services: ['recruit', 'quest'],
    lovedGifts: ['flower', 'trophy', 'food'],
    likedGifts: ['alchemy'],
    bondPerkName: 'Twin Trails',
    bondPerkDesc: '+10% Move Speed & +10% Crit Chance.',
    bondBonus: { spd: 0.10, crit: 0.10 },
    appearances: [
      { preset: 'ranger_m', weapon: 'recurve_bow' },
      { body: 'dark', pants: 'forest', boots: 'leather', armor: 'ranger_cloak', hair: 'black_long', helmet: 'ranger_hood', weapon: 'elven_bow' },
    ],
    greetings: [
      'Tracks lead north into the deep woods. Stay light on your feet out there.',
      'My bow is strung and ready if you ever want eyes watching your back.',
    ],
    friendlyLines: [
      'I have scouted half the Reach, and you are the best company I have ever met on the trail.',
      'Whenever you whistle, I will cover your flank with a volley.',
    ],
    bondedLines: [
      'Every trail I walk leads back to you. Let us see what lies past the farthest horizon together.',
    ],
  },
  companion_mage: {
    role: 'companion_mage', title: 'Wandering Spellweaver', icon: '🔥', recruitable: true,
    combatStyle: 'mage',
    services: ['recruit', 'quest'],
    lovedGifts: ['arcane', 'lore', 'flower'],
    likedGifts: ['food'],
    bondPerkName: 'Arcane Resonance',
    bondPerkDesc: '+12% Attack Power & +25 Max Mana.',
    bondBonus: { atkPct: 0.12, maxMana: 25 },
    appearances: [
      { body: 'light', pants: 'royal', boots: 'royal', armor: 'arcane_robe', hair: 'silver_long', helmet: 'arcane_circlet', weapon: 'frost_staff' },
      { body: 'tan', pants: 'rust', boots: 'leather', armor: 'ember_robe', hair: 'red_short', helmet: 'ember_hat', weapon: 'ember_staff' },
    ],
    greetings: [
      'The ley lines here crackle with wild fire! Fascinating—and perilous.',
      'Have you seen the ancient crystals beneath the ruins? I could use a brave escort.',
    ],
    friendlyLines: [
      'With your steel and my spells, even an Arch-Lich will think twice!',
      'Let me walk with you—there is so much magic left to uncover.',
    ],
    bondedLines: [
      'My spells burn twice as bright when you are near. Together we are unstoppable.',
    ],
  },
};

export const NPC_FIRST_NAMES = [
  'Rowan', 'Lyra', 'Garrick', 'Sera', 'Thorn', 'Elara', 'Bram', 'Mira',
  'Caelen', 'Faye', 'Doran', 'Isolde', 'Kael', 'Nadia', 'Orin', 'Talia',
  'Vance', 'Wren', 'Alden', 'Sylvi', 'Elowen', 'Cedric', 'Maeve', 'Ronan',
];

export const VILLAGE_PREFIXES = [
  'Willow', 'Oak', 'Briar', 'Sun', 'Hearth', 'Amber', 'Moss', 'Silver',
  'Frost', 'Star', 'Pine', 'Meadow', 'River', 'Dawn', 'Thistle', 'Ember',
];
export const VILLAGE_SUFFIXES = [
  'brook', 'haven', 'hollow', 'stead', 'vale', 'crossing', 'watch', 'hearth', 'glen', 'ford',
];

export const DUNGEON_NAMES = [
  'Sunken Crypt', 'Whispering Catacombs', 'Vault of Embers', 'Hall of Forgotten Kings',
  'Gloomstone Sanctum', 'Blighted Reliquary', 'Ironheart Mine', 'Crystalline Barrow',
];

export const RELATIONSHIP_TIERS = [
  { min: 0,  name: 'Stranger',     color: '#a8a29e', hearts: 0, discount: 0 },
  { min: 15, name: 'Acquaintance', color: '#8fd4a4', hearts: 1, discount: 0.10 },
  { min: 35, name: 'Friend',       color: '#6ec4ff', hearts: 2, discount: 0.18 },
  { min: 60, name: 'Trusted Ally', color: '#d58cff', hearts: 3, discount: 0.26 },
  { min: 85, name: 'Sworn Bond',   color: '#ff7aa8', hearts: 4, discount: 0.35 },
];

export function getRelationshipTier(affinity) {
  let tier = RELATIONSHIP_TIERS[0];
  for (const t of RELATIONSHIP_TIERS) {
    if (affinity >= t.min) tier = t;
  }
  return tier;
}

export function rollEquipmentItem(rng, slot, tier, forcedRarity = null) {
  let pool;
  if (slot === 'weapon') pool = WEAPONS;
  else if (slot === 'armor') pool = ARMORS;
  else if (slot === 'helmet') pool = HELMETS;
  else if (slot === 'shield') pool = SHIELDS;
  else pool = RELICS;

  const targetTier = Math.max(1, Math.min(6, Math.round(tier)));
  const candidates = pool.filter((x) => Math.abs(x.tier - targetTier) <= 1);
  const base = rng.pick(candidates.length ? candidates : pool);

  // Rarity roll
  let rarityId = forcedRarity;
  if (!rarityId) {
    const r = rng.float();
    const tBoost = (targetTier - 1) * 0.04;
    if (r < 0.03 + tBoost * 0.4) rarityId = 'mythic';
    else if (r < 0.12 + tBoost * 0.8) rarityId = 'epic';
    else if (r < 0.32 + tBoost) rarityId = 'rare';
    else if (r < 0.62 + tBoost) rarityId = 'uncommon';
    else rarityId = 'common';
  }
  const rar = RARITIES[rarityId];

  const item = {
    uid: `eq_${Date.now().toString(36)}_${Math.floor(rng.float() * 1e6).toString(36)}`,
    kind: 'equip',
    slot,
    baseId: base.id,
    name: base.name,
    sprite: base.sprite || null,
    icon: base.icon || null,
    weaponType: base.type || null,
    rarity: rarityId,
    tier: base.tier,
    upgradeLevel: 0,
    atk: base.atk ? Math.max(1, Math.round(base.atk * rar.mult)) : 0,
    def: base.def ? Math.max(1, Math.round(base.def * rar.mult)) : 0,
    hpBonus: base.hpBonus ? Math.round(base.hpBonus * rar.mult) : 0,
    manaBonus: base.manaBonus ? Math.round(base.manaBonus * rar.mult) : 0,
    spdBonus: base.spdBonus || 0,
    crit: base.crit || 0,
    block: base.block || 0,
    lifesteal: base.lifesteal || 0,
    goldFind: base.goldFind || 0,
    element: base.element || null,
    affixes: [],
    value: Math.round((base.value || 30) * rar.valueMult),
    desc: base.desc || '',
  };

  // Apply procedural affixes
  if (rar.affixes > 0) {
    const avail = rng.shuffle(AFFIXES);
    for (let i = 0; i < rar.affixes && i < avail.length; i++) {
      const af = avail[i];
      if (af.stat.element && slot !== 'weapon') continue;
      item.affixes.push({ id: af.id, prefix: af.prefix, desc: af.desc });
      if (af.stat.atk) item.atk += af.stat.atk;
      if (af.stat.def) item.def += af.stat.def;
      if (af.stat.hpBonus) item.hpBonus += af.stat.hpBonus;
      if (af.stat.manaBonus) item.manaBonus += af.stat.manaBonus;
      if (af.stat.spdBonus) item.spdBonus += af.stat.spdBonus;
      if (af.stat.crit) item.crit += af.stat.crit;
      if (af.stat.lifesteal) item.lifesteal += af.stat.lifesteal;
      if (af.stat.goldFind) item.goldFind += af.stat.goldFind;
      if (af.stat.element && !item.element) item.element = af.stat.element;
    }
    if (item.affixes.length > 0) {
      item.name = `${item.affixes[0].prefix} ${item.name}`;
    }
  }
  return item;
}

export function createStarterItem(slot, baseId) {
  if (!baseId) return null;
  let pool = slot === 'weapon' ? WEAPONS : slot === 'armor' ? ARMORS : slot === 'helmet' ? HELMETS : slot === 'shield' ? SHIELDS : RELICS;
  const base = pool.find((x) => x.id === baseId) || pool[0];
  return {
    uid: `start_${slot}_${base.id}`,
    kind: 'equip',
    slot,
    baseId: base.id,
    name: base.name,
    sprite: base.sprite || null,
    icon: base.icon || null,
    weaponType: base.type || null,
    rarity: 'uncommon',
    tier: base.tier,
    upgradeLevel: 0,
    atk: base.atk || 0,
    def: base.def || 0,
    hpBonus: base.hpBonus || 0,
    manaBonus: base.manaBonus || 0,
    spdBonus: base.spdBonus || 0,
    crit: base.crit || 0,
    block: base.block || 0,
    lifesteal: base.lifesteal || 0,
    goldFind: base.goldFind || 0,
    element: base.element || null,
    affixes: [],
    value: base.value || 30,
    desc: base.desc || '',
  };
}
