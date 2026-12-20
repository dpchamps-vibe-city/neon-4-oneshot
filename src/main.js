// EVERWILD: Chronicles of the Endless Reach — Main Game Loop, Chunk Streaming & Input Controller

import { SpriteAtlas, MAP } from './sprites.js';
import { AudioEngine } from './audio.js';
import { World, CHUNK_SIZE, chunkKey, tileKey } from './world.js';
import {
  computePlayerStats,
  createCompanionEntity,
  createNpcInstance,
  createPlayer,
  generateLootDrops,
  spawnEnemy,
} from './entities.js';
import { QuestManager } from './quests.js';
import {
  performBondOrFlare,
  performDash,
  performPlayerAttack,
  performWeaponSkill,
  updateCombatEntities,
} from './combat.js';
import { DRAW_TILE, Renderer } from './renderer.js';
import { UIController } from './ui.js';
import {
  addSoulEmbers,
  clearGameState,
  loadGameState,
  loadMetaProgress,
  recordChronicleEntry,
  saveGameState,
} from './save.js';
import { BIOMES, CONSUMABLES, MATERIALS } from './content.js';
import { SeededRandom } from './rng.js';

export class EverwildGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.atlas = new SpriteAtlas();
    this.audio = new AudioEngine();
    this.renderer = new Renderer(this.canvas, this.minimapCanvas, this.atlas);
    this.ui = new UIController(this);

    this.world = new World('WILLOW-404');
    this.player = createPlayer({});
    this.relationships = {};
    this.quests = new QuestManager();
    this.stats = computePlayerStats(this.player, this.relationships);

    this.companion = null;
    this.npcs = [];
    this.enemies = [];
    this.activeObjects = [];
    this.lootDrops = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.slashes = [];
    this.rings = [];
    this.bolts = [];

    this.loadedChunkKeys = new Set();
    this.killedUniqueIds = new Set();
    this.corpseBeacon = null; // { x, y, gold, mode } — Souls-style gold recovery on Adventurer death!
    this._dotTick = 0;

    // Environment & Camera state
    this.time = 0;
    this.dayTime = 0.36; // Start on a crisp sunlit morning!
    this.weather = 'petals';
    this.weatherTimer = 55;
    this.camera = { x: 8, y: 8 };
    this.shake = 0;
    this.hitStop = 0;
    this.inCombat = false;
    this.bossNearby = false;
    this.nearestInteract = null;
    this.titlePreview = true;

    // Input state (Keyboard + Mouse + Multi-Touch Virtual Controls)
    this.keys = new Set();
    this.mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, down: false, worldX: 8, worldY: 8, active: false };
    this.touchEnabled = !!(
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
    );
    this.touchJoy = { active: false, touchId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
    this.touchAttackHeld = false;

    // Timers
    this._hudAccum = 0;
    this._musicAccum = 0;
    this._saveAccum = 0;
    this._lastFrame = 0;

    this.notify = (msg, kind) => this.ui.notify(msg, kind);
  }

  async init() {
    await this.atlas.load();
    this._bindEvents();
    this._hydrateWorldAround(8, 8);
    this.ui.showTitleScreen();

    this._lastFrame = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  startNewGame(config) {
    this.world = new World(config.seed || 'EVERWILD-1');
    const meta = loadMetaProgress();
    this.player = createPlayer(config, meta.upgrades);
    this.relationships = {};
    this.quests = new QuestManager();
    this.quests.initStarterQuests(this.world);
    this.companion = null;
    this.corpseBeacon = null;

    this.npcs = [];
    this.enemies = [];
    this.activeObjects = [];
    this.lootDrops = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.slashes = [];
    this.rings = [];
    this.bolts = [];
    this.loadedChunkKeys.clear();
    this.killedUniqueIds.clear();

    this.dayTime = 0.34;
    this.weather = 'petals';
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.titlePreview = false;

    this._hydrateWorldAround(this.player.x, this.player.y);
    // Register starting Village Waystone immediately!
    const startWs = this.activeObjects.find((o) => o.kind === 'waystone');
    if (startWs) {
      startWs.purified = true;
      this.world.registerWaystone(startWs);
    }

    this.refreshStats();
    this.ui.hideTitleScreen();
    this.ui.updateHud();
    this.audio.setMusic('village');
    const actHint = this.touchEnabled ? 'Tap villagers or' : 'Press [E] to speak with villagers or';
    this.notify(`Welcome to Willowbrook Hearth, ${this.player.name}! ${actHint} venture out!`, 'quest');
    this.saveNow(false);
  }

  continueSavedGame() {
    const data = loadGameState();
    if (!data) {
      this.notify('No saved journey found!', 'warn');
      return;
    }
    this.world = new World(data.seedStr || 'EVERWILD-1');
    this.player = Object.assign(createPlayer({}), data.player);
    this.relationships = data.relationships || {};
    this.quests = new QuestManager();
    if (data.quests) {
      this.quests.quests = data.quests.quests || [];
      this.quests.completedIds = data.quests.completedIds || [];
      this.quests.trackedQuestId = data.quests.trackedQuestId || null;
    }
    if (data.worldMeta) {
      this.world.discoveredWaystones = data.worldMeta.discoveredWaystones || [];
      this.world.modifiedObjects = new Map(data.worldMeta.modifiedObjects || []);
      this.world.clearedPoiIds = new Set(data.worldMeta.clearedPoiIds || []);
      this.killedUniqueIds = new Set(data.worldMeta.killedUniqueIds || []);
      if (data.worldMeta.overworldReturn) this.world.overworldReturn = data.worldMeta.overworldReturn;
    }

    this.dayTime = data.dayTime ?? 0.36;
    this.weather = data.weather || 'clear';
    this.npcs = [];
    this.enemies = [];
    this.activeObjects = [];
    this.lootDrops = [];
    this.projectiles = [];
    this.loadedChunkKeys.clear();
    this.titlePreview = false;

    // Rehydrate active companion if player had one recruited!
    this.companion = null;
    if (this.player.activeCompanionId && this.relationships[this.player.activeCompanionId]) {
      this.companion = createCompanionEntity(this.relationships[this.player.activeCompanionId], this.player);
    }

    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this._hydrateWorldAround(this.player.x, this.player.y);
    this.refreshStats();
    this.ui.hideTitleScreen();
    this.ui.updateHud();
    this.audio.setMusic('meadow');
    this.notify(`Welcome back, ${this.player.name}!`, 'info');
  }

  returnToTitle() {
    this.titlePreview = true;
    this.world.mode = 'overworld';
    this.world.dungeon = null;
    this.ui.showTitleScreen();
  }

  refreshStats() {
    this.stats = computePlayerStats(this.player, this.relationships);
    this.player.hp = Math.min(this.stats.maxHp, this.player.hp);
    this.player.mana = Math.min(this.stats.maxMana, this.player.mana);
    this.ui.updateHud();
  }

  saveNow(showToast = true) {
    if (this.titlePreview) return;
    const ok = saveGameState(this);
    if (showToast) this.notify(ok ? 'Journey saved to browser storage! 💾' : 'Save failed', ok ? 'info' : 'warn');
  }

  grantXp(amount) {
    const p = this.player;
    p.xp += amount;
    this.spawnFloatingText(p.x, p.y - 0.85, `+${amount} XP`, '#a8e6ff', 0.9);
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = Math.round(85 * Math.pow(1.38, p.level - 1));
      p.pendingLevelUps++;
      this.refreshStats();
      // Leveling up grants a crisp 40% breath of vitality instead of a free full-heal cheese
      p.hp = Math.min(this.stats.maxHp, p.hp + Math.round(this.stats.maxHp * 0.40));
      p.mana = Math.min(this.stats.maxMana, p.mana + Math.round(this.stats.maxMana * 0.50));
      this.audio.playSfx('level_up', { volume: 0.9 });
      this.rings.push({ x: p.x, y: p.y, r: 0.3, maxR: 3.4, color: '#ffe159', life: 0.55, maxLife: 0.55 });
      this.notify(`LEVEL UP! Reached Level ${p.level}! Press [L] or click LEVEL UP to pick a Blessing!`, 'quest');
    }
  }

  recruitCompanion(npc) {
    this.player.activeCompanionId = npc.id;
    this.companion = createCompanionEntity(npc.rel, this.player);
    this.companion.speechBubble = 'At your side!';
    this.companion.speechTimer = 2.5;
    // Remove duplicate stationary NPC while they adventure with you
    this.npcs = this.npcs.filter((n) => n.id !== npc.id);
    this.audio.playSfx('level_up', { volume: 0.65, rate: 1.15 });
    this.notify(`${npc.name} joined your party! Press [R] for Sworn Rally!`, 'bond');
    this.refreshStats();
  }

  dismissCompanion() {
    if (!this.companion) return;
    const name = this.companion.name;
    this.player.activeCompanionId = null;
    this.companion = null;
    this.notify(`${name} returned to rest at their village.`, 'info');
    this.refreshStats();
  }

  useConsumable(cid) {
    const p = this.player;
    const def = CONSUMABLES[cid];
    if (!def || (p.consumables[cid] || 0) <= 0) return false;

    if (def.recall) {
      const ws = this.world.discoveredWaystones.find((w) => w.purified);
      if (!ws) {
        this.notify('No attuned Waystone to recall to yet!', 'warn');
        return false;
      }
      p.consumables[cid]--;
      this.fastTravelTo(ws);
      return true;
    }

    if (def.healHp || def.healMana) {
      if (p.potionCd > 0) {
        this.spawnFloatingText(p.x, p.y - 0.75, `Potion Ready in ${p.potionCd.toFixed(1)}s`, '#ffb86b', 0.9);
        return false;
      }
      p.potionCd = 3.0;
    }

    p.consumables[cid]--;
    const mult = 1 + this.stats.potionPower;
    if (def.healHp) {
      const heal = Math.round(def.healHp * mult);
      p.hp = Math.min(this.stats.maxHp, p.hp + heal);
      this.spawnFloatingText(p.x, p.y - 0.7, `+${heal} HP`, '#6eff9a');
    }
    if (def.healMana) {
      const mp = Math.round(def.healMana * mult);
      p.mana = Math.min(this.stats.maxMana, p.mana + mp);
      this.spawnFloatingText(p.x, p.y - 0.85, `+${mp} MP`, '#78d2ff');
    }
    if (def.buff) {
      p.buffs = p.buffs.filter((b) => b.id !== def.buff.id);
      p.buffs.push({ ...def.buff, timer: def.buff.duration });
      this.refreshStats();
    }
    this.audio.playSfx('potion_drink', { volume: 0.85 });
    for (let i = 0; i < 8; i++) {
      this.spawnParticle(p.x, p.y, (Math.random() - 0.5) * 2.5, -1 - Math.random() * 2, def.healMana ? '#78d2ff' : '#6eff9a', 0.45, 3);
    }
    this.ui.updateHud();
    return true;
  }

  fastTravelTo(ws) {
    if (this.world.mode === 'dungeon') this.world.exitDungeon();
    this.loadedChunkKeys.clear();
    this.npcs = [];
    this.enemies = [];
    this.activeObjects = [];
    this.projectiles = [];
    this.lootDrops = [];

    this.player.x = ws.tx + 0.5;
    this.player.y = ws.ty + 1.4;
    if (this.companion) {
      this.companion.x = this.player.x - 1;
      this.companion.y = this.player.y;
    }
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this._hydrateWorldAround(this.player.x, this.player.y);
    this.audio.playSfx('magic_cast', { volume: 0.85 });
    this.rings.push({ x: this.player.x, y: this.player.y, r: 0.3, maxR: 3.0, color: '#6eeeff', life: 0.5, maxLife: 0.5 });
    this.notify(`Fast-traveled to ${ws.name}!`, 'info');
  }

  isNightDanger() {
    if (this.world.mode !== 'overworld') return false;
    return Math.sin((this.dayTime - 0.25) * Math.PI * 2) < -0.10;
  }

  onPlayerDefeated() {
    const p = this.player;
    p.statsLog.deaths = (p.statsLog.deaths || 0) + 1;
    this.audio.playSfx('hit_crit', { rate: 0.65 });

    // Award Soul Embers based on bravery & progress so EVERY death teaches & empowers you!
    const baseEmbers =
      6 +
      p.level * 4 +
      Math.floor(p.statsLog.enemiesSlain * 0.6) +
      (p.statsLog.elitesSlain || 0) * 3 +
      p.statsLog.bossesSlain * 10 +
      (p.statsLog.perfectDodges || 0) * 2;
    const earnedEmbers = Math.round(baseEmbers * (p.mode === 'ironbound' ? 1.6 : 1.0));
    addSoulEmbers(earnedEmbers, true);

    if (p.mode === 'ironbound') {
      const cause = p.lastHitBy?.name ? `Slain by ${p.lastHitBy.name}` : 'Fallen in Ironbound Mode';
      const score = recordChronicleEntry(p, this.world.seedStr, cause);
      clearGameState();
      this.ui.openDefeatModal(true, score, earnedEmbers, 0);
    } else {
      const lostGold = Math.round(p.gold * 0.40);
      p.gold = Math.max(0, p.gold - lostGold);
      if (lostGold > 0 && this.world.mode === 'overworld') {
        this.corpseBeacon = { x: p.x, y: p.y, gold: lostGold, mode: 'overworld' };
      } else {
        this.corpseBeacon = null;
      }
      this.ui.openDefeatModal(false, 0, earnedEmbers, lostGold);
    }
  }

  respawnAtWaystone() {
    const ws = this.world.discoveredWaystones.find((w) => w.purified) || { tx: 5, ty: 8, name: 'Willowbrook Hearth' };
    this.fastTravelTo(ws);
    this.player.hp = this.stats.maxHp;
    this.player.mana = this.stats.maxMana;
    this.player.invulnTimer = 2.0;
    this.saveNow(false);
  }

  // =========================================================================
  // INTERACT [E]: NPCs, CHESTS, HERBS, ORE, CAMPFIRES, WAYSTONES, DUNGEONS
  // =========================================================================
  triggerInteract() {
    const it = this.nearestInteract;
    if (!it) return;
    const { player, world, audio } = this;

    if (it.kind === 'npc') {
      this.ui.openNpcModal(it.entity, 'talk');
    } else if (it.kind === 'chest') {
      const obj = it.entity;
      if (obj.opened) return;
      obj.opened = true;
      world.modifiedObjects.set(tileKey(obj.tx, obj.ty), { opened: true });
      const t = world.getTileAt(obj.tx, obj.ty);
      if (t) t.prop = MAP.CHEST_OPEN;

      audio.playSfx('chest_open', { volume: 0.9 });
      const rng = new SeededRandom(`${obj.id}_${Date.now()}`);
      const drops = generateLootDrops(rng, obj.tx + 0.5, obj.ty + 0.85, obj.tier || 1, false, true, [], this.stats.luck);
      for (const d of drops) this.lootDrops.push(d);
      for (let i = 0; i < 14; i++) {
        this.spawnParticle(obj.tx + 0.5, obj.ty + 0.4, (Math.random() - 0.5) * 4, -1.5 - Math.random() * 2.5, '#ffe066', 0.55, 3.5);
      }
      this.quests.onEvent('open_chest', {}, player, this.relationships, this.notify, world);
    } else if (it.kind === 'herb') {
      const obj = it.entity;
      obj.harvested = true;
      world.modifiedObjects.set(tileKey(obj.tx, obj.ty), { harvested: true });
      const qty = 1 + (Math.random() < 0.35 ? 1 : 0);
      player.materials[obj.itemId] = (player.materials[obj.itemId] || 0) + qty;
      audio.playSfx('coin_pickup', { rate: 1.25, volume: 0.65 });
      const name = MATERIALS[obj.itemId]?.name || obj.itemId;
      this.spawnFloatingText(obj.tx + 0.5, obj.ty, `+${qty} ${name}`, '#8cff9e');
      this.quests.onEvent('gather', { itemId: obj.itemId }, player, this.relationships, this.notify, world);
    } else if (it.kind === 'ore') {
      const obj = it.entity;
      obj.harvested = true;
      world.modifiedObjects.set(tileKey(obj.tx, obj.ty), { harvested: true });
      const t = world.getTileAt(obj.tx, obj.ty);
      if (t) t.solid = false;
      const qty = 1 + (Math.random() < 0.45 ? 1 : 0);
      player.materials[obj.itemId] = (player.materials[obj.itemId] || 0) + qty;
      audio.playSfx('forge_anvil', { rate: 1.35, volume: 0.65 });
      const name = MATERIALS[obj.itemId]?.name || obj.itemId;
      this.spawnFloatingText(obj.tx + 0.5, obj.ty, `+${qty} ${name}`, '#8ee8ff');
      for (let i = 0; i < 10; i++) {
        this.spawnParticle(obj.tx + 0.5, obj.ty + 0.5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, '#b8e8ff', 0.4, 3);
      }
      this.quests.onEvent('gather', { itemId: obj.itemId }, player, this.relationships, this.notify, world);
    } else if (it.kind === 'campfire') {
      // Campfire warms your spirit slightly out of combat (no infinite free full-heals!)
      if (!this.inCombat && !it.entity._rested) {
        it.entity._rested = true;
        const warm = Math.round(this.stats.maxHp * 0.22);
        player.hp = Math.min(this.stats.maxHp, player.hp + warm);
        this.spawnFloatingText(player.x, player.y - 0.7, `Warmed +${warm} HP`, '#ffba66');
      }
      this.ui.openCraftModal();
    } else if (it.kind === 'anvil') {
      const smith = this.npcs.find((n) => n.services.includes('forge'));
      if (smith) this.ui.openNpcModal(smith, 'forge');
      else this.notify('Visit a Village Blacksmith to temper your gear!', 'info');
    } else if (it.kind === 'sign') {
      this.notify(it.entity.text || it.entity.name, 'info');
    } else if (it.kind === 'waystone') {
      const obj = it.entity;
      if (!obj.purified) {
        const guardianAlive = this.enemies.some((e) => e.boss && Math.hypot(e.x - obj.tx, e.y - obj.ty) < 12);
        if (guardianAlive) {
          this.notify('Defeat the Waystone Guardian first to purify this shrine!', 'warn');
          return;
        }
        obj.purified = true;
        world.modifiedObjects.set(tileKey(obj.tx, obj.ty), { purified: true });
        world.clearedPoiIds.add(obj.id);
        world.registerWaystone(obj);
        player.statsLog.waystonesPurified++;
        player.hp = this.stats.maxHp;
        player.mana = this.stats.maxMana;
        this.grantXp(90);
        audio.playSfx('level_up', { volume: 0.9 });
        this.rings.push({ x: obj.tx + 0.5, y: obj.ty + 0.5, r: 0.4, maxR: 4.5, color: '#6eeeff', life: 0.7, maxLife: 0.7 });
        this.notify(`Purified ${obj.name}! Fast Travel unlocked! 💠`, 'quest');
        this.quests.onEvent('purify_waystone', { id: obj.id }, player, this.relationships, this.notify, world);
        this.saveNow(false);
      } else {
        world.registerWaystone(obj);
        this.ui.openWorldMap();
      }
    } else if (it.kind === 'dungeon_entrance') {
      this._transitionToDungeon(it.entity, 1);
    } else if (it.kind === 'dungeon_deeper') {
      this._transitionToDungeon(world.dungeon.entranceObj, world.dungeon.floor + 1);
    } else if (it.kind === 'dungeon_exit') {
      if (world.dungeon && world.dungeon.floor > 1 && it.entity.id.startsWith('stairs_up')) {
        this._transitionToDungeon(world.dungeon.entranceObj, world.dungeon.floor - 1);
      } else {
        const ret = world.exitDungeon();
        this.loadedChunkKeys.clear();
        this.npcs = [];
        this.enemies = [];
        this.activeObjects = [];
        this.projectiles = [];
        this.lootDrops = [];
        player.x = ret.x;
        player.y = ret.y;
        if (this.companion) { this.companion.x = ret.x - 0.8; this.companion.y = ret.y; }
        this.camera.x = ret.x;
        this.camera.y = ret.y;
        this._hydrateWorldAround(ret.x, ret.y);
        audio.playSfx('magic_cast', { rate: 1.1 });
        this.notify('Returned to the sunlit Reach!', 'info');
      }
    }
  }

  _transitionToDungeon(entranceObj, floor) {
    const d = this.world.enterDungeon(entranceObj, floor);
    this.npcs = [];
    this.enemies = [];
    this.activeObjects = [];
    this.projectiles = [];
    this.lootDrops = [];
    this.loadedChunkKeys.clear();

    for (const o of d.objects) this.activeObjects.push({ ...o });
    for (const bp of d.enemies) this.enemies.push(spawnEnemy(bp, floor * 17));

    this.player.x = d.spawn.x;
    this.player.y = d.spawn.y;
    if (this.companion) { this.companion.x = d.spawn.x - 0.8; this.companion.y = d.spawn.y; }
    this.camera.x = d.spawn.x;
    this.camera.y = d.spawn.y;

    this.audio.playSfx('magic_cast', { rate: 0.85 });
    this.audio.setMusic('dungeon');
    this.notify(`Entered ${d.name} — Floor ${floor}${floor >= 3 ? ' (Boss Sanctum!)' : ''}`, 'boss');
  }

  // =========================================================================
  // INFINITE CHUNK STREAMING & ENTITY HYDRATION
  // =========================================================================
  _hydrateWorldAround(wx, wy) {
    if (this.world.mode === 'dungeon') return;
    const pcx = Math.floor(wx / CHUNK_SIZE);
    const pcy = Math.floor(wy / CHUNK_SIZE);
    const radius = 2;

    const needed = new Set();
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const cx = pcx + dx;
        const cy = pcy + dy;
        const key = chunkKey(cx, cy);
        needed.add(key);
        if (!this.loadedChunkKeys.has(key)) {
          this.loadedChunkKeys.add(key);
          const chunk = this.world.getChunk(cx, cy);
          this._spawnChunkContents(chunk);
        }
      }
    }

    // Prune distant non-loaded chunk entities cleanly to keep performance rock-solid forever!
    for (const key of Array.from(this.loadedChunkKeys)) {
      if (!needed.has(key)) {
        const [cx, cy] = key.split(',').map(Number);
        if (Math.abs(cx - pcx) > 3 || Math.abs(cy - pcy) > 3) {
          this.loadedChunkKeys.delete(key);
          this.enemies = this.enemies.filter((e) => e._chunkKey !== key);
          this.npcs = this.npcs.filter((n) => n._chunkKey !== key);
          this.activeObjects = this.activeObjects.filter((o) => o._chunkKey !== key);
        }
      }
    }
  }

  _spawnChunkContents(chunk) {
    if (chunk.poi) {
      this.world.discoveredPOIs.set(chunk.poi.id, chunk.poi);
    }

    for (const obj of chunk.objects) {
      const mod = this.world.modifiedObjects.get(tileKey(obj.tx, obj.ty));
      const inst = { ...obj, _chunkKey: chunk.key };
      if (mod) Object.assign(inst, mod);
      if (inst.opened) {
        const t = this.world.getTileAt(inst.tx, inst.ty);
        if (t) t.prop = MAP.CHEST_OPEN;
      }
      if (inst.harvested && inst.kind === 'ore') {
        const t = this.world.getTileAt(inst.tx, inst.ty);
        if (t) t.solid = false;
      }
      if (inst.kind === 'waystone' && inst.purified) {
        this.world.registerWaystone(inst);
      }
      this.activeObjects.push(inst);
    }

    for (const bp of chunk.npcs) {
      if (this.player.activeCompanionId === bp.id) continue; // Already adventuring with player!
      const npc = createNpcInstance(bp, this.relationships);
      npc._chunkKey = chunk.key;
      this.npcs.push(npc);
    }

    for (const bp of chunk.enemies) {
      if (this.killedUniqueIds.has(bp.id)) continue;
      const en = spawnEnemy(bp, chunk.cx * 31 + chunk.cy * 17);
      en._chunkKey = chunk.key;
      this.enemies.push(en);
    }
  }

  // =========================================================================
  // MAIN GAME LOOP
  // =========================================================================
  _loop(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this._lastFrame) / 1000));
    this._lastFrame = now;
    this.time += rawDt;

    if (this.titlePreview) {
      // Serene animated scenic pan around Willowbrook Hearth behind title screen!
      this.camera.x = 7.5 + Math.cos(this.time * 0.14) * 5.2;
      this.camera.y = 8.5 + Math.sin(this.time * 0.11) * 3.8;
      this.dayTime = (this.dayTime + rawDt * 0.004) % 1;
      this._updateNpcs(rawDt);
      this.renderer.render(this, rawDt);
    } else if (!this.ui.isModalOpen()) {
      if (this.hitStop > 0) {
        this.hitStop -= rawDt;
      } else {
        this._updateGameplay(rawDt);
      }
      this.renderer.render(this, rawDt);
    } else {
      // Keep rendering crisp world underneath modal while simulation is safely paused!
      this.renderer.render(this, 0);
    }

    requestAnimationFrame((t) => this._loop(t));
  }

  _updateGameplay(dt) {
    const p = this.player;
    const s = this.stats;
    p.statsLog.playTime += dt;

    // 1. Day/Night Cycle (~6 min full cycle) & Dynamic Biome Weather
    if (this.world.mode === 'overworld') {
      this.dayTime = (this.dayTime + dt / 360) % 1;
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 45 + Math.random() * 55;
        const b = this.world.getBiome(p.x, p.y);
        this.weather = b.weatherPool[Math.floor(Math.random() * b.weatherPool.length)] || 'clear';
      }
    }

    // 2. Cooldowns, Buffs, Hazard DoTs & Natural Regeneration
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.swingTimer > 0) p.swingTimer -= dt;
    if (p.skillCd > 0) p.skillCd -= dt;
    if (p.bondSkillCd > 0) p.bondSkillCd -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.potionCd > 0) p.potionCd -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    if (p.combatTimer > 0) p.combatTimer -= dt;
    if (p.counterBuffTimer > 0) p.counterBuffTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.8);

    // Expire buffs & tick Burning/Poisoned hazard damage on player!
    let buffExpired = false;
    this._dotTick += dt;
    const doDot = this._dotTick >= 0.75;
    if (doDot) this._dotTick = 0;
    for (let i = p.buffs.length - 1; i >= 0; i--) {
      const b = p.buffs[i];
      b.timer -= dt;
      if (doDot && b.dot && p.hp > 0) {
        p.hp = Math.max(0, p.hp - b.dot);
        this.spawnFloatingText(p.x, p.y - 0.7, `-${b.dot} ${b.name}`, '#ff7e52', 0.9);
        if (p.hp <= 0) {
          this.onPlayerDefeated();
          return;
        }
      }
      if (b.timer <= 0) {
        p.buffs.splice(i, 1);
        buffExpired = true;
      }
    }
    if (buffExpired) this.refreshStats();

    // Reclaim Fallen Soul Beacon (Corpse Run gold recovery!)
    if (this.corpseBeacon && this.world.mode === this.corpseBeacon.mode) {
      if (Math.hypot(p.x - this.corpseBeacon.x, p.y - this.corpseBeacon.y) < 1.3) {
        const rec = this.corpseBeacon.gold;
        p.gold += rec;
        this.corpseBeacon = null;
        this.audio.playSfx('level_up', { volume: 0.7, rate: 1.15 });
        this.rings.push({ x: p.x, y: p.y, r: 0.3, maxR: 2.5, color: '#ffe159', life: 0.45, maxLife: 0.45 });
        this.notify(`Reclaimed ${rec}g from your Fallen Soul Beacon!`, 'loot');
      }
    }

    // Regen HP (out of combat or from stew/perks) & Mana
    if (p.hp < s.maxHp && (p.combatTimer <= 0 || s.hpRegen > 1.2)) {
      p.hp = Math.min(s.maxHp, p.hp + s.hpRegen * dt);
    }
    if (p.mana < s.maxMana) {
      p.mana = Math.min(s.maxMana, p.mana + s.manaRegen * dt);
    }

    // 3. Responsive Player Movement with Smooth Corner-Sliding (Keyboard + Touch Analog Joystick!)
    let mx = 0, my = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.touchJoy.active && (Math.abs(this.touchJoy.dx) > 0.08 || Math.abs(this.touchJoy.dy) > 0.08)) {
      mx = this.touchJoy.dx;
      my = this.touchJoy.dy;
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      this._moveEntity(p, p.dashVx * dt, p.dashVy * dt, 0.28);
    } else if (mx !== 0 || my !== 0) {
      const mag = Math.min(1, Math.hypot(mx, my));
      const len = Math.hypot(mx, my);
      const nx = mx / len;
      const ny = my / len;
      // Tactical attack commitment: swinging slows movement to 52% so greedy slashing gets punished!
      const swingSlow = p.swingTimer > 0 ? 0.52 : 1.0;
      const moveSpeed = 4.9 * s.spd * mag * swingSlow;
      p.vx = nx * moveSpeed;
      p.vy = ny * moveSpeed;
      this._moveEntity(p, p.vx * dt, p.vy * dt, 0.28);
      p.walkAnim += dt * 11 * s.spd;
      if (Math.abs(nx) > 0.1) p.flipX = nx < 0;
      if (this.touchEnabled && !this.mouse.active) {
        p.aimAngle = Math.atan2(ny, nx);
      }

      // Soft footstep dust & subtle foley!
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.29 / s.spd;
        this.audio.playSfx('footstep', { volume: 0.26, pitchVar: 0.16 });
        this.spawnParticle(p.x, p.y + 0.35, -nx * 0.6, -ny * 0.6, 'rgba(220,210,185,0.65)', 0.28, 3);
      }
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    // Aim toward cursor on desktop, or Smart Auto-Aim nearest enemy on touch devices!
    const tilePx = this.renderer.drawTile;
    const camPx = this.camera.x * tilePx - this.renderer.width * 0.5;
    const camPy = this.camera.y * tilePx - this.renderer.height * 0.5;
    this.mouse.worldX = (this.mouse.x + camPx) / tilePx;
    this.mouse.worldY = (this.mouse.y + camPy) / tilePx;
    if (this.mouse.active && (this.mouse.down || Math.hypot(this.mouse.worldX - p.x, this.mouse.worldY - p.y) > 0.25)) {
      p.aimAngle = Math.atan2(this.mouse.worldY - p.y, this.mouse.worldX - p.x);
    }
    if (this.touchAttackHeld) {
      this._applyTouchAutoAim();
      performPlayerAttack(this);
    } else if (this.mouse.down || this.keys.has('Space')) {
      performPlayerAttack(this);
    }

    // Track distance record
    const distOrigin = Math.round(Math.hypot(p.x - 8, p.y - 8));
    if (distOrigin > p.statsLog.maxDistance) p.statsLog.maxDistance = distOrigin;

    // 4. Smooth Camera Follow + Infinite Chunk Streaming
    const lerp = 1 - Math.exp(-8.5 * dt);
    this.camera.x += (p.x - this.camera.x) * lerp;
    this.camera.y += (p.y - this.camera.y) * lerp;
    this._hydrateWorldAround(p.x, p.y);

    // 5. Update Combat, NPCs, Loot Magnetic Vacuum, VFX
    updateCombatEntities(this, dt);
    this._updateNpcs(dt);
    this._updateLootDrops(dt);
    this._updateVfx(dt);
    this._findNearestInteract();

    // 6. Throttled HUD, Adaptive Music & Auto-Save (every 20s!)
    this._hudAccum += dt;
    if (this._hudAccum >= 0.08) {
      this._hudAccum = 0;
      this.ui.updateHud();
    }

    this._musicAccum += dt;
    if (this._musicAccum >= 1.2) {
      this._musicAccum = 0;
      this._updateAdaptiveMusic();
    }

    this._saveAccum += dt;
    if (this._saveAccum >= 20) {
      this._saveAccum = 0;
      this.saveNow(false);
    }
  }

  _moveEntity(ent, dx, dy, radius) {
    if (this.world.canStandAt(ent.x + dx, ent.y, radius)) ent.x += dx;
    if (this.world.canStandAt(ent.x, ent.y + dy, radius)) ent.y += dy;
  }

  _updateNpcs(dt) {
    for (const npc of this.npcs) {
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 3 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * 1.8;
        npc.targetX = npc.homeX + Math.cos(a) * d;
        npc.targetY = npc.homeY + Math.sin(a) * d;
      }
      const dx = npc.targetX - npc.x;
      const dy = npc.targetY - npc.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.15) {
        const step = Math.min(dist, 0.9 * dt);
        const nx = npc.x + (dx / dist) * step;
        const ny = npc.y + (dy / dist) * step;
        if (this.world.canStandAt(nx, ny, 0.25)) {
          npc.x = nx;
          npc.y = ny;
        }
        npc.flipX = dx < -0.05;
      }
    }
  }

  _updateLootDrops(dt) {
    const p = this.player;
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.age += dt;
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      if (dist < 2.4 && d.age > 0.22) {
        // Magnetic vacuum pull!
        const pull = 7.5 * dt;
        d.x += ((p.x - d.x) / Math.max(0.1, dist)) * pull;
        d.y += ((p.y - d.y) / Math.max(0.1, dist)) * pull;
      }
      if (dist < 0.65 && d.age > 0.18) {
        if (d.kind === 'gold') {
          p.gold += d.amount;
          this.audio.playSfx('coin_pickup', { volume: 0.72 });
          this.spawnFloatingText(p.x, p.y - 0.5, `+${d.amount}g`, '#ffe159', 0.95);
        } else if (d.kind === 'equip') {
          p.gearBag.push(d.item);
          this.audio.playSfx('coin_pickup', { rate: 1.15, volume: 0.75 });
          this.spawnFloatingText(p.x, p.y - 0.65, `+${d.item.name}`, d.rarityColor || '#fff', 0.92);
          this.notify(`Found ${d.item.name}! Open Pack [I] to equip.`, 'loot');
        } else if (d.kind === 'consumable') {
          p.consumables[d.itemId] = (p.consumables[d.itemId] || 0) + (d.qty || 1);
          this.audio.playSfx('coin_pickup', { rate: 1.2, volume: 0.6 });
          this.spawnFloatingText(p.x, p.y - 0.6, `+${d.qty || 1} ${CONSUMABLES[d.itemId]?.name || 'Item'}`, '#96ffa8', 0.88);
        } else if (d.kind === 'material') {
          p.materials[d.itemId] = (p.materials[d.itemId] || 0) + (d.qty || 1);
          this.audio.playSfx('coin_pickup', { rate: 1.3, volume: 0.6 });
          this.spawnFloatingText(p.x, p.y - 0.6, `+${d.qty || 1} ${MATERIALS[d.itemId]?.name || 'Material'}`, '#8ee8ff', 0.88);
          this.quests.onEvent('gather', { itemId: d.itemId }, p, this.relationships, this.notify);
        }
        this.lootDrops.splice(i, 1);
      }
    }
  }

  _updateVfx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 0.9 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
  }

  _findNearestInteract() {
    const p = this.player;
    let best = null;
    let bestD = 2.0;

    for (const npc of this.npcs) {
      const d = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'npc', entity: npc, x: npc.x, y: npc.y, label: `Talk to ${npc.name}` };
      }
    }
    for (const o of this.activeObjects) {
      if (o.opened || o.harvested) continue;
      const ox = o.tx + 0.5, oy = o.ty + 0.5;
      const d = Math.hypot(ox - p.x, oy - p.y);
      if (d < bestD) {
        bestD = d;
        let label = o.name || 'Interact';
        if (o.kind === 'chest') label = `Open ${o.name || 'Chest'}`;
        else if (o.kind === 'herb') label = `Gather ${MATERIALS[o.itemId]?.name || 'Herb'}`;
        else if (o.kind === 'ore') label = `Mine ${MATERIALS[o.itemId]?.name || 'Ore'}`;
        else if (o.kind === 'campfire') label = 'Cook & Rest at Campfire';
        else if (o.kind === 'anvil') label = 'Forge Gear';
        else if (o.kind === 'waystone') label = o.purified ? `Waystone Travel (${o.name})` : `Purify ${o.name}`;
        else if (o.kind === 'dungeon_entrance') label = `Enter ${o.name}`;
        else if (o.kind === 'dungeon_deeper' || o.kind === 'dungeon_exit') label = o.name;
        else if (o.kind === 'sign') label = `Read Sign`;
        best = { kind: o.kind, entity: o, x: ox, y: oy, label };
      }
    }
    this.nearestInteract = best;
  }

  _updateAdaptiveMusic() {
    if (this.bossNearby) {
      this.audio.setMusic('combat');
      return;
    }
    const closeFoes = this.enemies.filter((e) => Math.hypot(e.x - this.player.x, e.y - this.player.y) < 7.5).length;
    if (closeFoes >= 2 && this.inCombat) {
      this.audio.setMusic('combat');
      return;
    }
    if (this.world.mode === 'dungeon') {
      this.audio.setMusic('dungeon');
      return;
    }
    const nearVillage = this.npcs.some((n) => Math.hypot(n.x - this.player.x, n.y - this.player.y) < 11);
    if (nearVillage) {
      this.audio.setMusic('village');
      return;
    }
    const b = this.world.getBiome(this.player.x, this.player.y);
    this.audio.setMusic(b.music || 'meadow');
  }

  spawnParticle(x, y, vx, vy, color, life = 0.4, size = 3) {
    if (this.particles.length > 260) return;
    this.particles.push({ x, y, vx, vy, color, life, maxLife: life, size });
  }

  spawnFloatingText(x, y, text, color = '#fff', scale = 1.0) {
    this.floatingTexts.push({ x, y, text, color, scale, life: 0.95 });
  }

  addShake(amount) {
    this.shake = Math.min(1.0, this.shake + amount);
  }

  _applyTouchAutoAim() {
    const p = this.player;
    const maxR = (this.stats.weaponArch?.ranged ? 10.5 : 4.2);
    let best = null;
    let bestD = maxR;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const d = Math.hypot(en.x - p.x, en.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    if (best) {
      p.aimAngle = Math.atan2(best.y - p.y, best.x - p.x);
      p.flipX = best.x < p.x;
    } else if (this.touchJoy.active && Math.hypot(this.touchJoy.dx, this.touchJoy.dy) > 0.15) {
      p.aimAngle = Math.atan2(this.touchJoy.dy, this.touchJoy.dx);
    }
  }

  setTouchEnabled(enabled) {
    this.touchEnabled = !!enabled;
    const el = document.getElementById('touch-controls');
    if (el) el.classList.toggle('hidden', !this.touchEnabled);
    document.body.classList.toggle('touch-mode', this.touchEnabled);
    this.renderer.resize();
  }

  // =========================================================================
  // INPUT & HUD BUTTON WIRING
  // =========================================================================
  _bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.renderer.resize(), 150));

    // Automatically switch into smooth Touch Mode on first touch interaction
    window.addEventListener('touchstart', () => {
      this.audio.unlock();
      if (!this.touchEnabled) this.setTouchEnabled(true);
    }, { passive: true, once: true });
    this.setTouchEnabled(this.touchEnabled);

    window.addEventListener('keydown', (e) => {
      if (this.titlePreview) return;
      // Don't hijack typing in inputs
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;

      this.audio.unlock();

      if (e.code === 'Escape') {
        if (this.ui.isModalOpen()) {
          if (this.ui.activeModal !== 'levelup' && this.ui.activeModal !== 'defeat') this.ui.closeModal();
        } else {
          this.ui.openPauseModal();
        }
        return;
      }

      if (this.ui.isModalOpen()) {
        if (e.code === 'KeyI' && this.ui.activeModal === 'inventory') this.ui.closeModal();
        else if (e.code === 'KeyJ' && this.ui.activeModal === 'quests') this.ui.closeModal();
        else if (e.code === 'KeyC' && this.ui.activeModal === 'craft') this.ui.closeModal();
        else if (e.code === 'KeyM' && this.ui.activeModal === 'map') this.ui.closeModal();
        return;
      }

      this.keys.add(e.code);

      if (e.code === 'KeyE' || e.code === 'KeyF') this.triggerInteract();
      else if (e.code === 'KeyQ') performWeaponSkill(this);
      else if (e.code === 'KeyR') performBondOrFlare(this);
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        let dx = 0, dy = 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
        performDash(this, dx, dy);
      } else if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        this.ui.openInventory();
      } else if (e.code === 'KeyJ') this.ui.openQuestsModal('quests');
      else if (e.code === 'KeyB') this.ui.openQuestsModal('bonds');
      else if (e.code === 'KeyC') this.ui.openCraftModal();
      else if (e.code === 'KeyM') this.ui.openWorldMap();
      else if (e.code === 'KeyL' && this.player.pendingLevelUps > 0) this.ui.openLevelUpModal();
      else if (e.code === 'Digit1') this.useConsumable(this.player.quickSlots[0]);
      else if (e.code === 'Digit2') this.useConsumable(this.player.quickSlots[1]);
      else if (e.code === 'Digit3') this.useConsumable(this.player.quickSlots[2]);
      else if (e.code === 'Digit4') this.useConsumable(this.player.quickSlots[3]);
    });

    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.touchAttackHeld = false;
      this._resetTouchJoy();
    });

    this.canvas.addEventListener('mousemove', (e) => {
      this.mouse.active = true;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.titlePreview || this.ui.isModalOpen()) return;
      this.audio.unlock();
      this.mouse.active = true;
      if (e.button === 0) {
        // Click directly on a nearby NPC or Chest to interact smoothly!
        const tilePx = this.renderer.drawTile;
        const camPx = this.camera.x * tilePx - this.renderer.width * 0.5;
        const camPy = this.camera.y * tilePx - this.renderer.height * 0.5;
        const wx = (e.clientX + camPx) / tilePx;
        const wy = (e.clientY + camPy) / tilePx;
        if (this.nearestInteract && Math.hypot(wx - this.nearestInteract.x, wy - this.nearestInteract.y) < 0.95) {
          this.triggerInteract();
          return;
        }
        this.mouse.down = true;
        performPlayerAttack(this);
      } else if (e.button === 2) {
        performDash(this, this.mouse.worldX - this.player.x, this.mouse.worldY - this.player.y);
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.down = false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Direct canvas tap on mobile to interact with nearby NPC/Chest/Object!
    this.canvas.addEventListener('touchstart', (e) => {
      if (this.titlePreview || this.ui.isModalOpen()) return;
      this.audio.unlock();
      this.mouse.active = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const tilePx = this.renderer.drawTile;
      const camPx = this.camera.x * tilePx - this.renderer.width * 0.5;
      const camPy = this.camera.y * tilePx - this.renderer.height * 0.5;
      const wx = (t.clientX + camPx) / tilePx;
      const wy = (t.clientY + camPy) / tilePx;
      if (this.nearestInteract && Math.hypot(wx - this.nearestInteract.x, wy - this.nearestInteract.y) < 1.35) {
        e.preventDefault();
        this.triggerInteract();
      }
    }, { passive: false });

    // Multi-Touch Virtual Analog Joystick (Left Thumb — window-tracked so dragging outside ring stays silky smooth!)
    const joyZone = document.getElementById('touch-joy-zone');
    const joyKnob = document.getElementById('touch-joy-knob');
    const maxR = 42;
    const updateJoy = (clientX, clientY) => {
      const dx = clientX - this.touchJoy.originX;
      const dy = clientY - this.touchJoy.originY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const kx = dist > 1 ? Math.cos(ang) * clamped : 0;
      const ky = dist > 1 ? Math.sin(ang) * clamped : 0;
      this.touchJoy.dx = kx / maxR;
      this.touchJoy.dy = ky / maxR;
      if (joyKnob) joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    };
    this._resetTouchJoy = () => {
      this.touchJoy.active = false;
      this.touchJoy.touchId = null;
      this.touchJoy.dx = 0;
      this.touchJoy.dy = 0;
      if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    };

    if (joyZone) {
      joyZone.addEventListener('touchstart', (e) => {
        if (this.titlePreview || this.ui.isModalOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        this.audio.unlock();
        this.mouse.active = false;
        const t = e.changedTouches[0];
        if (!t) return;
        const rect = joyZone.getBoundingClientRect();
        this.touchJoy.active = true;
        this.touchJoy.touchId = t.identifier;
        this.touchJoy.originX = rect.left + rect.width * 0.5;
        this.touchJoy.originY = rect.top + rect.height * 0.5;
        updateJoy(t.clientX, t.clientY);
      }, { passive: false });

      window.addEventListener('touchmove', (e) => {
        if (!this.touchJoy.active) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.touchJoy.touchId) {
            e.preventDefault();
            updateJoy(t.clientX, t.clientY);
            return;
          }
        }
        // Fallback if browser updates touches list without matching changedTouches
        for (const t of e.touches) {
          if (t.identifier === this.touchJoy.touchId) {
            updateJoy(t.clientX, t.clientY);
            return;
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        if (!this.touchJoy.active) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.touchJoy.touchId) {
            this._resetTouchJoy();
            return;
          }
        }
        if (e.touches && e.touches.length === 0) this._resetTouchJoy();
      };
      window.addEventListener('touchend', endJoy);
      window.addEventListener('touchcancel', endJoy);

      // Also support pointer/mouse drag on the joystick if touch overlay is manually enabled on desktop/tablet
      joyZone.addEventListener('mousedown', (e) => {
        if (this.titlePreview || this.ui.isModalOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = joyZone.getBoundingClientRect();
        this.touchJoy.active = true;
        this.touchJoy.touchId = 'mouse';
        this.touchJoy.originX = rect.left + rect.width * 0.5;
        this.touchJoy.originY = rect.top + rect.height * 0.5;
        updateJoy(e.clientX, e.clientY);
      });
      window.addEventListener('mousemove', (e) => {
        if (this.touchJoy.active && this.touchJoy.touchId === 'mouse') updateJoy(e.clientX, e.clientY);
      });
      window.addEventListener('mouseup', () => {
        if (this.touchJoy.active && this.touchJoy.touchId === 'mouse') this._resetTouchJoy();
      });
    }

    // Multi-Touch Right-Thumb Action Buttons
    const bindTouchHold = (id, onStart, onEnd) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.audio.unlock();
        this.mouse.active = false;
        btn.classList.add('pressed');
        onStart();
      }, { passive: false });
      const stop = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        if (onEnd) onEnd();
      };
      btn.addEventListener('touchend', stop, { passive: false });
      btn.addEventListener('touchcancel', stop, { passive: false });
      btn.addEventListener('click', (e) => {
        // Also allow desktop clicks if touch overlay is manually enabled
        if (e.detail > 0) { onStart(); if (onEnd) onEnd(); }
      });
    };

    bindTouchHold(
      'touch-btn-attack',
      () => {
        this.touchAttackHeld = true;
        this._applyTouchAutoAim();
        performPlayerAttack(this);
      },
      () => { this.touchAttackHeld = false; }
    );
    bindTouchHold('touch-btn-dash', () => performDash(this, this.touchJoy.dx, this.touchJoy.dy));
    bindTouchHold('touch-btn-skill', () => {
      this._applyTouchAutoAim();
      performWeaponSkill(this);
    });
    bindTouchHold('touch-btn-rally', () => performBondOrFlare(this));
    bindTouchHold('touch-btn-interact', () => this.triggerInteract());

    // Tapping Minimap opens World Atlas; tapping Quest Card opens Quest Log!
    document.getElementById('minimap-canvas')?.addEventListener('click', () => {
      if (!this.titlePreview && !this.ui.isModalOpen()) this.ui.openWorldMap();
    });
    document.getElementById('hud-quest')?.addEventListener('click', () => {
      if (!this.titlePreview && !this.ui.isModalOpen()) this.ui.openQuestsModal('quests');
    });

    // HUD Quick Buttons
    document.getElementById('btn-hud-inv')?.addEventListener('click', () => this.ui.openInventory());
    document.getElementById('btn-hud-quests')?.addEventListener('click', () => this.ui.openQuestsModal('quests'));
    document.getElementById('btn-hud-bonds')?.addEventListener('click', () => this.ui.openQuestsModal('bonds'));
    document.getElementById('btn-hud-craft')?.addEventListener('click', () => this.ui.openCraftModal());
    document.getElementById('btn-hud-map')?.addEventListener('click', () => this.ui.openWorldMap());
    document.getElementById('btn-hud-menu')?.addEventListener('click', () => this.ui.openPauseModal());
    document.getElementById('btn-levelup-alert')?.addEventListener('click', () => this.ui.openLevelUpModal());
    document.getElementById('btn-hud-mute')?.addEventListener('click', (e) => {
      this.audio.unlock();
      this.audio.setMuted(!this.audio.muted);
      e.currentTarget.textContent = this.audio.muted ? '🔇' : '🔊';
    });

    // Clickable bottom action slots
    document.getElementById('slot-skill-q')?.addEventListener('click', () => performWeaponSkill(this));
    document.getElementById('slot-skill-r')?.addEventListener('click', () => performBondOrFlare(this));
    document.getElementById('slot-dash')?.addEventListener('click', () => performDash(this, 0, 0));
    [1, 2, 3, 4].forEach((n) => {
      document.getElementById(`quick-slot-${n}`)?.addEventListener('click', () => {
        this.useConsumable(this.player.quickSlots[n - 1]);
      });
    });

    // Close modal when clicking backdrop
    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop' && this.ui.activeModal !== 'levelup' && this.ui.activeModal !== 'defeat') {
        this.ui.closeModal();
      }
    });
  }
}

// Boot the world!
const game = new EverwildGame();
window.__EVERWILD__ = game; // Helpful for inspection/debugging
game.init().catch((err) => {
  console.error('Failed to boot Everwild:', err);
});
