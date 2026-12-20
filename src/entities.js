// Entities, Player Stats, Equipment/Inventory, NPCs/Relationships, Companions, Enemies & Loot

import {
  CONSUMABLES,
  createStarterItem,
  ENEMIES,
  getRelationshipTier,
  HERO_CLASSES,
  LEGACY_UPGRADES,
  MATERIALS,
  NPC_ROLES,
  PERKS,
  RARITIES,
  rollEquipmentItem,
  WEAPON_ARCHETYPES,
} from './content.js';
import { SeededRandom } from './rng.js';

export function createPlayer(config = {}, metaUpgrades = null) {
  const cls = HERO_CLASSES.find((c) => c.id === config.classId) || HERO_CLASSES[0];
  const player = {
    name: (config.name || 'Aiden').trim().slice(0, 18) || 'Aiden',
    classId: cls.id,
    className: cls.name,
    mode: config.mode || 'adventurer', // 'adventurer' | 'ironbound'
    x: 7.5,
    y: 9.5,
    vx: 0,
    vy: 0,
    facingX: 1,
    facingY: 0,
    aimAngle: 0,
    flipX: false,

    // Paper-doll appearance base
    body: config.body || 'light',
    hair: config.hair || 'brown_short',
    pants: cls.pants || 'charcoal',
    boots: cls.boots || 'leather',

    // Core progression
    level: 1,
    xp: 0,
    xpNext: 85,
    gold: 35,
    hp: cls.stats.maxHp,
    mana: cls.stats.maxMana,
    baseStats: { ...cls.stats },
    bonusStats: {
      maxHp: 0,
      maxMana: 0,
      atk: 0,
      def: 0,
      spd: 0,
      crit: 0,
      critMult: 1.75,
      atkPct: 0,
      atkSpd: 0,
      lifesteal: 0,
      goldFind: 0,
      luck: 0,
      hpRegen: 0.0,
      manaRegen: 2.8,
      dashCdMult: 1.0,
      skillCdMult: 1.0,
      companionPower: 0,
      thorns: 0,
      xpMult: 0,
      affinityMult: 0,
      discount: 0,
      potionPower: 0,
    },
    flags: {},
    perks: [],
    pendingLevelUps: 0,

    // Equipment slots (affect both stats AND visible paper-doll sprite!)
    equipment: {
      weapon: createStarterItem('weapon', cls.weaponId),
      shield: cls.shieldId ? createStarterItem('shield', cls.shieldId) : null,
      armor: createStarterItem('armor', cls.armorId),
      helmet: cls.helmetId ? createStarterItem('helmet', cls.helmetId) : null,
      relic: null,
    },

    // Inventory bags (scarcer starter potions -> crafting, stews & dodging really matter!)
    gearBag: [], // array of equip items
    consumables: {
      health_potion: 2,
      mana_potion: 1,
      meadow_stew: 1,
      recall_scroll: 1,
    },
    quickSlots: ['health_potion', 'mana_potion', 'meadow_stew', 'recall_scroll'],
    materials: {
      iron_ore: 2,
      sunbloom: 2,
      honeyberry: 1,
    },

    // Active temporary buffs
    buffs: [],

    // Combat timers
    attackCd: 0,
    swingTimer: 0,
    swingDuration: 0.22,
    swingDir: 1,
    skillCd: 0,
    bondSkillCd: 0,
    dashCd: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    potionCd: 0,
    invulnTimer: 0,
    hurtFlash: 0,
    combatTimer: 0,
    walkAnim: 0,
    stepTimer: 0,
    counterBuffTimer: 0,
    lastHitBy: null,

    // Chronicle stats
    statsLog: {
      enemiesSlain: 0,
      elitesSlain: 0,
      bossesSlain: 0,
      waystonesPurified: 1,
      dungeonsCleared: 0,
      questsCompleted: 0,
      giftsGiven: 0,
      itemsForged: 0,
      perfectDodges: 0,
      deaths: 0,
      maxDistance: 0,
      playTime: 0,
    },

    // Active recruited companion ID (if any)
    activeCompanionId: null,
  };

  // Apply starting class perk!
  const startPerk = PERKS.find((p) => p.id === cls.perk);
  if (startPerk) {
    startPerk.apply(player);
    player.perks.push(startPerk.id);
  }

  // Apply permanent Shrine of Echoes Legacy Meta-Upgrades earned across past deaths & runs!
  if (metaUpgrades) {
    for (const up of LEGACY_UPGRADES) {
      const rank = Math.min(up.maxLvl, Number(metaUpgrades[up.id]) || 0);
      if (rank > 0) up.apply(player, rank);
    }
  }

  const s = computePlayerStats(player);
  player.hp = s.maxHp;
  player.mana = s.maxMana;
  return player;
}

export function getPlayerAppearance(player) {
  return {
    body: player.body,
    hair: player.hair,
    pants: player.pants,
    boots: player.boots,
    armor: player.equipment.armor?.sprite || 'traveler_leather',
    helmet: player.equipment.helmet?.sprite || null,
    weapon: player.equipment.weapon?.sprite || 'rusty_sword',
    shield: player.equipment.shield?.sprite || null,
  };
}

export function computePlayerStats(player, relationships = null) {
  const b = player.baseStats;
  const x = player.bonusStats;
  const lvl = player.level - 1;

  let maxHp = b.maxHp + lvl * 7 + x.maxHp;
  let maxMana = b.maxMana + lvl * 4 + x.maxMana;
  let atk = b.atk + lvl * 1.8 + x.atk;
  let def = b.def + lvl * 0.9 + x.def;
  let spd = b.spd + x.spd;
  let crit = b.crit + x.crit;
  let block = 0;
  let lifesteal = x.lifesteal;
  let goldFind = x.goldFind;
  let atkPct = x.atkPct;
  let atkSpd = x.atkSpd;
  let hpRegen = x.hpRegen;
  let manaRegen = x.manaRegen;
  let xpMult = x.xpMult;
  let discount = x.discount;
  let potionPower = x.potionPower;
  let companionPower = x.companionPower;
  let forgeDiscount = 0;
  let element = null;

  // Equipment bonuses (including Blacksmith +N upgrade scaling!)
  for (const eq of Object.values(player.equipment)) {
    if (!eq) continue;
    const up = eq.upgradeLevel || 0;
    const upMult = 1 + up * 0.14;
    if (eq.atk) atk += Math.round(eq.atk * upMult);
    if (eq.def) def += Math.round(eq.def * upMult);
    if (eq.hpBonus) maxHp += Math.round(eq.hpBonus * (1 + up * 0.10));
    if (eq.manaBonus) maxMana += Math.round(eq.manaBonus * (1 + up * 0.10));
    if (eq.spdBonus) spd += eq.spdBonus;
    if (eq.crit) crit += eq.crit + (up >= 6 ? 0.03 : 0);
    if (eq.block) block += eq.block;
    if (eq.lifesteal) lifesteal += eq.lifesteal;
    if (eq.goldFind) goldFind += eq.goldFind;
    if (eq.slot === 'weapon' && eq.element) element = eq.element;
  }

  // Weapon archetype crit bonus
  const arch = WEAPON_ARCHETYPES[player.equipment.weapon?.weaponType || 'sword'] || WEAPON_ARCHETYPES.sword;
  if (arch.critBonus) crit += arch.critBonus;

  // Sworn Bond NPC Relationship Auras! (Tier 4 / >= 85 affinity)
  if (relationships) {
    for (const rel of Object.values(relationships)) {
      if ((rel.affinity || 0) >= 85) {
        const defRole = NPC_ROLES[rel.role];
        if (defRole?.bondBonus) {
          const bb = defRole.bondBonus;
          if (bb.atkPct) atkPct += bb.atkPct;
          if (bb.forgeDiscount) forgeDiscount += bb.forgeDiscount;
          if (bb.potionPower) potionPower += bb.potionPower;
          if (bb.maxMana) maxMana += bb.maxMana;
          if (bb.maxHp) maxHp += bb.maxHp;
          if (bb.hpRegen) hpRegen += bb.hpRegen;
          if (bb.xpMult) xpMult += bb.xpMult;
          if (bb.crit) crit += bb.crit;
          if (bb.def) def += bb.def;
          if (bb.companionPower) companionPower += bb.companionPower;
          if (bb.spd) spd += bb.spd;
        }
      }
    }
  }

  // Active temporary buffs (Stew, Roast, Potions, Counterstrike, Rally)
  for (const buff of player.buffs) {
    if (buff.atkBonus) atk += buff.atkBonus;
    if (buff.defBonus) def += buff.defBonus;
    if (buff.spdBonus) spd += buff.spdBonus;
    if (buff.critBonus) crit += buff.critBonus;
    if (buff.regen) hpRegen += buff.regen;
  }

  if (player.counterBuffTimer > 0) {
    crit += 0.45;
    atkPct += 0.45;
  }

  atk = Math.max(4, Math.round(atk * (1 + atkPct)));
  def = Math.max(0, Math.round(def));
  maxHp = Math.max(50, Math.round(maxHp));
  maxMana = Math.max(20, Math.round(maxMana));
  spd = Math.max(0.7, Math.min(1.9, spd));
  crit = Math.max(0.02, Math.min(0.85, crit));
  block = Math.min(0.55, block);

  return {
    maxHp,
    maxMana,
    atk,
    def,
    spd,
    crit,
    critMult: x.critMult,
    block,
    lifesteal: Math.min(0.35, lifesteal),
    goldFind,
    luck: x.luck,
    atkSpd,
    hpRegen,
    manaRegen,
    dashCdMult: x.dashCdMult,
    skillCdMult: x.skillCdMult,
    companionPower,
    thorns: x.thorns,
    xpMult,
    affinityMult: x.affinityMult,
    discount: Math.min(0.5, discount),
    forgeDiscount: Math.min(0.5, forgeDiscount),
    potionPower,
    element,
    weaponArch: arch,
  };
}

const ELITE_TRAITS = [
  { id: 'frenzied',   prefix: 'Frenzied',   spdMult: 1.24, cdMult: 0.72, atkMult: 1.22, element: null },
  { id: 'blazing',    prefix: 'Blazing',    spdMult: 1.08, cdMult: 0.88, atkMult: 1.30, element: 'fire' },
  { id: 'frostborne', prefix: 'Frostborne', spdMult: 1.06, cdMult: 0.88, atkMult: 1.28, element: 'frost' },
  { id: 'vampiric',   prefix: 'Vampiric',   spdMult: 1.12, cdMult: 0.86, atkMult: 1.26, lifesteal: 0.35, element: null },
];

// Create live Enemy entity from blueprint (with steeper exponential tier scaling & Elite Champions!)
export function spawnEnemy(bp, seedNum = 1) {
  const def = ENEMIES[bp.enemyId] || ENEMIES.slime;
  const tier = Math.max(1, bp.tier || 1);
  const isBoss = !!def.boss || !!bp.isBoss;
  const rng = new SeededRandom(`${bp.id}_${seedNum}`);

  // ~18% chance to spawn as a dangerous Champion Elite (higher HP, ATK, special modifier, better loot!)
  const isElite = !isBoss && !bp.noElite && (tier >= 2 ? rng.chance(0.22) : rng.chance(0.14));
  const trait = isElite ? rng.pick(ELITE_TRAITS) : null;

  const hpScale = Math.pow(1.36, tier - 1) * (isElite ? 1.65 : 1.0);
  const atkScale = Math.pow(1.30, tier - 1) * (trait ? trait.atkMult : 1.0);
  const defScale = 1 + (tier - 1) * 0.24;
  const maxHp = Math.round(def.hp * hpScale);

  return {
    id: bp.id,
    enemyId: def.id,
    name: trait ? `${trait.prefix} ${def.name}` : def.name,
    title: def.title || (isElite ? 'Champion' : null),
    kind: def.kind,
    boss: isBoss,
    elite: isElite,
    trait: trait?.id || null,
    lifesteal: trait?.lifesteal || 0,
    cdMult: trait?.cdMult || 1.0,
    summonId: def.summonId || null,
    scale: (def.scale || 1.0) * (isElite ? 1.16 : 1.0),
    color: def.color || '#ccc',
    colorDark: def.colorDark || '#555',
    appearance: def.appearance || null,
    x: bp.tx,
    y: bp.ty,
    homeX: bp.tx,
    homeY: bp.ty,
    vx: 0,
    vy: 0,
    flipX: false,
    tier,
    maxHp,
    hp: maxHp,
    atk: Math.round(def.atk * atkScale),
    def: Math.round(def.def * defScale),
    spd: def.spd * (trait ? trait.spdMult : 1.0),
    xp: Math.round(def.xp * Math.pow(1.26, tier - 1) * (isElite ? 2.1 : 1.0)),
    goldMin: Math.round(def.gold[0] * hpScale),
    goldMax: Math.round(def.gold[1] * hpScale),
    range: def.range,
    ai: def.ai,
    element: trait?.element || def.element || null,
    projColor: def.projColor || '#ffaa55',
    loot: def.loot || [],

    // AI / Combat state
    state: 'idle', // idle | chase | windup | attack | recover
    stateTimer: 0.35 + (seedNum % 10) * 0.06,
    windupDuration: 0.4,
    attackCd: 0.55,
    windupTargetX: 0,
    windupTargetY: 0,
    windupMode: 'melee', // melee | radial | slam
    hurtFlash: 0,
    animTime: (seedNum % 100) * 0.1,
    bossPhase: 1,
    bossSummoned: false,
    bossSpecialCd: 3.4,

    // Status Effects
    burnTimer: 0,
    poisonTimer: 0,
    chillTimer: 0,
    bleedTimer: 0,
    stunTimer: 0,
    statusTick: 0,
  };
}

// Create live NPC entity (linked with persistent relationship record)
export function createNpcInstance(bp, relationships) {
  const def = NPC_ROLES[bp.role] || NPC_ROLES.innkeeper;
  if (!relationships[bp.id]) {
    relationships[bp.id] = {
      id: bp.id,
      name: bp.name,
      role: bp.role,
      villageName: bp.villageName || 'Wilds',
      affinity: bp.role.startsWith('companion_') ? 15 : 5,
      talkedToday: false,
      giftedToday: false,
      appearance: bp.appearance,
      questsDone: 0,
      homeTx: bp.tx,
      homeTy: bp.ty,
    };
  }
  const rel = relationships[bp.id];
  const rng = new SeededRandom(bp.id + '_shop');

  // Generate personalized shop stock for merchants/smiths/alchemists
  const shopItems = [];
  if (def.services.includes('shop_gear')) {
    const slots = ['weapon', 'weapon', 'armor', 'helmet', 'shield', 'relic'];
    for (const sl of slots) {
      shopItems.push(rollEquipmentItem(rng, sl, Math.max(1, bp.tier || 1)));
    }
  }
  if (def.services.includes('shop_potions')) {
    shopItems.push(
      { kind: 'consumable', id: 'health_potion', ...CONSUMABLES.health_potion },
      { kind: 'consumable', id: 'mana_potion', ...CONSUMABLES.mana_potion },
      { kind: 'consumable', id: 'speed_tonic', ...CONSUMABLES.speed_tonic },
      { kind: 'consumable', id: 'greater_potion', ...CONSUMABLES.greater_potion },
      { kind: 'consumable', id: 'recall_scroll', ...CONSUMABLES.recall_scroll }
    );
  }
  if (def.services.includes('shop_food')) {
    shopItems.push(
      { kind: 'consumable', id: 'meadow_stew', ...CONSUMABLES.meadow_stew },
      { kind: 'consumable', id: 'spiced_roast', ...CONSUMABLES.spiced_roast },
      { kind: 'consumable', id: 'health_potion', ...CONSUMABLES.health_potion }
    );
  }

  return {
    id: bp.id,
    name: bp.name,
    role: bp.role,
    title: def.title,
    icon: def.icon,
    villageName: bp.villageName || 'The Reach',
    x: bp.tx,
    y: bp.ty,
    homeX: bp.tx,
    homeY: bp.ty,
    flipX: false,
    wanderTimer: 2 + rng.float() * 4,
    targetX: bp.tx,
    targetY: bp.ty,
    appearance: bp.appearance,
    services: def.services,
    recruitable: !!def.recruitable,
    combatStyle: def.combatStyle || 'melee',
    shopItems,
    tier: bp.tier || 1,
    rel,
    speechBubble: null,
    speechTimer: 0,
  };
}

// Create active Companion fighting entity from an NPC relationship record
export function createCompanionEntity(rel, player) {
  const def = NPC_ROLES[rel.role] || NPC_ROLES.companion_knight;
  const tier = getRelationshipTier(rel.affinity || 0);
  const scale = 1 + (player.level - 1) * 0.22 + tier.hearts * 0.14;
  const maxHp = Math.round(115 * scale);
  return {
    id: rel.id,
    name: rel.name,
    role: rel.role,
    title: def.title,
    combatStyle: def.combatStyle || 'melee',
    appearance: rel.appearance,
    x: player.x - 1.1,
    y: player.y + 0.3,
    vx: 0,
    vy: 0,
    flipX: false,
    maxHp,
    hp: maxHp,
    atk: Math.round(13 * scale),
    spd: 4.4,
    attackCd: 0,
    swingTimer: 0,
    hurtFlash: 0,
    walkAnim: 0,
    downedTimer: 0,
    speechBubble: null,
    speechTimer: 0,
  };
}

// Roll rich loot drop from a defeated enemy or treasure chest
export function generateLootDrops(rng, x, y, tier, isBoss = false, isChest = false, bonusLoot = [], luck = 0) {
  const drops = [];
  const scatter = () => ({
    dx: (rng.float() - 0.5) * 1.1,
    dy: (rng.float() - 0.5) * 1.1,
  });

  // Gold coins
  const goldAmt = isBoss
    ? rng.int(75, 130) * tier
    : isChest
    ? rng.int(28, 65) * tier
    : rng.int(6, 15) * tier;
  drops.push({
    id: `drop_g_${Date.now().toString(36)}_${Math.floor(rng.float() * 1e5)}`,
    kind: 'gold',
    amount: goldAmt,
    x: x + scatter().dx,
    y: y + scatter().dy,
    age: 0,
  });

  // Equipment drop chance
  const eqChance = isBoss ? 1.0 : isChest ? 0.85 : 0.24 + luck * 0.12;
  if (rng.chance(eqChance)) {
    const count = isBoss ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const slot = rng.pick(['weapon', 'weapon', 'armor', 'helmet', 'shield', 'relic']);
      const forced = isBoss ? (rng.chance(0.32 + luck * 0.15) ? 'mythic' : 'epic') : isChest && rng.chance(0.35) ? 'rare' : null;
      const item = rollEquipmentItem(rng, slot, tier + (isBoss ? 1 : 0), forced);
      const s = scatter();
      drops.push({
        id: `drop_e_${item.uid}`,
        kind: 'equip',
        item,
        rarityColor: RARITIES[item.rarity]?.color || '#fff',
        x: x + s.dx,
        y: y + s.dy,
        age: 0,
      });
    }
  }

  // Potion / Consumable drop
  if (isBoss || isChest || rng.chance(0.26)) {
    const potId = rng.pick(tier >= 3 ? ['health_potion', 'greater_potion', 'mana_potion', 'meadow_stew', 'speed_tonic'] : ['health_potion', 'mana_potion', 'meadow_stew']);
    const s = scatter();
    drops.push({
      id: `drop_c_${Date.now().toString(36)}_${Math.floor(rng.float() * 1e5)}`,
      kind: 'consumable',
      itemId: potId,
      qty: isBoss ? 2 : 1,
      x: x + s.dx,
      y: y + s.dy,
      age: 0,
    });
  }

  // Material / Trophy / Gift item drop
  if (bonusLoot.length > 0 && (isBoss || isChest || rng.chance(0.45))) {
    const matId = rng.pick(bonusLoot);
    if (MATERIALS[matId]) {
      const s = scatter();
      drops.push({
        id: `drop_m_${Date.now().toString(36)}_${Math.floor(rng.float() * 1e5)}`,
        kind: 'material',
        itemId: matId,
        qty: isBoss ? rng.int(2, 4) : 1,
        x: x + s.dx,
        y: y + s.dy,
        age: 0,
      });
    }
  } else if (isChest) {
    const matId = rng.pick(tier >= 4 ? ['mythril_ore', 'arcane_crystal', 'ancient_tome'] : ['iron_ore', 'silver_ore', 'arcane_crystal', 'ancient_tome']);
    const s = scatter();
    drops.push({
      id: `drop_m_${Date.now().toString(36)}_${Math.floor(rng.float() * 1e5)}`,
      kind: 'material',
      itemId: matId,
      qty: rng.int(1, 3),
      x: x + s.dx,
      y: y + s.dy,
      age: 0,
    });
  }

  return drops;
}

export function evaluateGiftReaction(npcRole, itemKind, itemId) {
  const def = NPC_ROLES[npcRole] || NPC_ROLES.innkeeper;
  const info = itemKind === 'consumable' ? CONSUMABLES[itemId] : MATERIALS[itemId];
  const tag = info?.giftTag || 'misc';
  if (def.lovedGifts.includes(tag)) {
    return {
      affinity: 16,
      mood: 'loved',
      line: `Oh! ${info.name} — you remembered my absolute favorite! Thank you from the bottom of my heart!`,
    };
  }
  if (def.likedGifts.includes(tag)) {
    return {
      affinity: 10,
      mood: 'liked',
      line: `A ${info.name}? How thoughtful of you! I will put this to good use.`,
    };
  }
  return {
    affinity: 5,
    mood: 'neutral',
    line: `Thank you for the ${info?.name || 'gift'}, traveler. It is kind of you to think of me.`,
  };
}
