// Rich RPG UI Controller: Title Creator, HUD, Inventory/Paper-Doll, NPC Dialogue/Relationships, Forge/Enchant/Shop/Craft, Perks & World Map

import {
  CONSUMABLES,
  getRelationshipTier,
  HERO_CLASSES,
  LEGACY_UPGRADES,
  MATERIALS,
  NPC_ROLES,
  PERKS,
  RARITIES,
  RECIPES,
} from './content.js';
import { CHAR, MAP } from './sprites.js';
import { computePlayerStats, evaluateGiftReaction, getPlayerAppearance } from './entities.js';
import { exportSaveString, hasSavedGame, importSaveString, loadChronicles, loadMetaProgress, saveMetaProgress } from './save.js';

const SKIN_OPTIONS = [
  { id: 'light', label: 'Fair' },
  { id: 'tan', label: 'Warm' },
  { id: 'dark', label: 'Deep' },
  { id: 'orc', label: 'Wildkin' },
];

const HAIR_OPTIONS = [
  { id: 'brown_short', label: 'Chestnut Short' },
  { id: 'brown_long', label: 'Chestnut Long' },
  { id: 'red_long', label: 'Crimson Flowing' },
  { id: 'red_beard', label: 'Crimson Beard' },
  { id: 'blonde_braid', label: 'Golden Braid' },
  { id: 'blonde_short', label: 'Golden Crop' },
  { id: 'black_long', label: 'Raven Long' },
  { id: 'black_beard', label: 'Raven Beard' },
  { id: 'silver_long', label: 'Silver Sage' },
];

export class UIController {
  constructor(game) {
    this.game = game;
    this.activeModal = null; // null | 'inventory' | 'npc' | 'quests' | 'craft' | 'map' | 'levelup' | 'pause' | 'defeat'
    this.activeNpc = null;
    this.npcTab = 'talk'; // talk | gift | shop | forge | enchant
    this.questTab = 'quests'; // quests | bonds
    this.levelChoices = [];
    this.creator = {
      name: 'Aiden',
      classId: 'vanguard',
      body: 'light',
      hair: 'brown_short',
      mode: 'adventurer',
      seed: this._randomSeed(),
    };

    this._el = {
      titleOverlay: document.getElementById('title-overlay'),
      hud: document.getElementById('hud'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalContent: document.getElementById('modal-content'),
      toasts: document.getElementById('toast-container'),
      bossBar: document.getElementById('boss-bar'),
    };
  }

  _randomSeed() {
    const words = ['AETHER', 'WILLOW', 'STARFALL', 'BRIAR', 'EMBER', 'DAWN', 'RUNE', 'FROST'];
    return `${words[Math.floor(Math.random() * words.length)]}-${Math.floor(100 + Math.random() * 899)}`;
  }

  isModalOpen() {
    return this.activeModal !== null;
  }

  closeModal() {
    this.activeModal = null;
    this.activeNpc = null;
    this._el.modalBackdrop.classList.add('hidden');
    this._el.modalContent.innerHTML = '';
    this.game.audio.playUiClick(false);
  }

  notify(msg, kind = 'info') {
    while (this._el.toasts.children.length >= 2) {
      this._el.toasts.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `toast toast-${kind}`;
    el.textContent = msg;
    this._el.toasts.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  // =========================================================================
  // TITLE SCREEN & LIVE PAPER-DOLL CHARACTER CREATOR
  // =========================================================================
  showTitleScreen() {
    this._el.hud.classList.add('hidden');
    this._el.modalBackdrop.classList.add('hidden');
    this._el.titleOverlay.classList.remove('hidden');
    this.renderTitleCreator();
  }

  hideTitleScreen() {
    this._el.titleOverlay.classList.add('hidden');
    this._el.hud.classList.remove('hidden');
  }

  renderTitleCreator() {
    const c = this.creator;
    const cls = HERO_CLASSES.find((x) => x.id === c.classId) || HERO_CLASSES[0];
    const previewApp = {
      body: c.body,
      hair: c.hair,
      pants: cls.pants,
      boots: cls.boots,
      armor: cls.armorId,
      helmet: cls.helmetId,
      weapon: cls.weaponId,
      shield: cls.shieldId,
    };
    const portraitUrl = this.game.atlas.loaded ? this.game.atlas.getPaperDollDataURL(previewApp, 6) : '';
    const canContinue = hasSavedGame();
    const chronicles = loadChronicles();
    const meta = loadMetaProgress();

    this._el.titleOverlay.innerHTML = `
      <div class="title-card">
        <div class="title-header">
          <div class="title-kicker">INFINITE PROCEDURAL ROGUELIKE RPG</div>
          <h1>EVERWILD</h1>
          <div class="title-sub">Chronicles of the Endless Reach</div>
        </div>

        <div class="creator-grid">
          <div class="creator-preview">
            <div class="portrait-frame large">
              ${portraitUrl ? `<img src="${portraitUrl}" alt="Hero Preview" class="pixel-img" />` : ''}
            </div>
            <div class="creator-class-title">${cls.name}</div>
            <div class="creator-class-desc">${cls.desc}</div>
            <div class="creator-stats-mini">
              <span>❤️ ${cls.stats.maxHp}</span>
              <span>✨ ${cls.stats.maxMana}</span>
              <span>⚔️ ${cls.stats.atk}</span>
              <span>🛡️ ${cls.stats.def}</span>
              <span>🎯 ${Math.round(cls.stats.crit * 100)}%</span>
            </div>
            <div class="ember-badge">🔥 Soul Embers: <strong>${meta.embers}</strong>${meta.deaths ? ` · Runs: ${meta.deaths + 1}` : ''}</div>
          </div>

          <div class="creator-form">
            <div class="field-row">
              <label>Hero Name</label>
              <input id="inp-hero-name" type="text" maxlength="18" value="${this._esc(c.name)}" />
            </div>

            <div class="field-row">
              <label>Class Archetype</label>
              <div class="pill-group">
                ${HERO_CLASSES.map(
                  (cl) => `<button class="pill ${cl.id === c.classId ? 'active' : ''}" data-class="${cl.id}">${cl.name.split(' ')[0]}</button>`
                ).join('')}
              </div>
            </div>

            <div class="field-row two-col">
              <div>
                <label>Lineage</label>
                <select id="sel-skin">
                  ${SKIN_OPTIONS.map((s) => `<option value="${s.id}" ${s.id === c.body ? 'selected' : ''}>${s.label}</option>`).join('')}
                </select>
              </div>
              <div>
                <label>Hair Style</label>
                <select id="sel-hair">
                  ${HAIR_OPTIONS.map((h) => `<option value="${h.id}" ${h.id === c.hair ? 'selected' : ''}>${h.label}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="field-row two-col">
              <div>
                <label>World Seed</label>
                <div class="seed-box">
                  <input id="inp-seed" type="text" maxlength="20" value="${this._esc(c.seed)}" />
                  <button id="btn-rand-seed" class="btn-mini" title="Random Seed">🎲</button>
                </div>
              </div>
              <div>
                <label>Journey Mode</label>
                <div class="pill-group">
                  <button class="pill ${c.mode === 'adventurer' ? 'active' : ''}" data-mode="adventurer" title="Drop 40% gold in a Soul Beacon & awaken at Waystone on defeat">Adventurer</button>
                  <button class="pill ${c.mode === 'ironbound' ? 'active' : ''}" data-mode="ironbound" title="True Permadeath + Hall of Chronicles + 60% Bonus Soul Embers!">Ironbound (+60% 🔥)</button>
                </div>
              </div>
            </div>

            <div class="title-actions">
              ${canContinue ? `<button id="btn-continue" class="btn btn-gold">▶ Continue Journey</button>` : ''}
              <button id="btn-start-new" class="btn btn-primary">⚔️ Begin New Chronicle</button>
              ${meta.embers > 0 || meta.deaths > 0 ? `<button id="btn-open-shrine" class="btn">🔥 Shrine of Echoes</button>` : ''}
            </div>
          </div>
        </div>

        ${
          chronicles.length
            ? `<div class="chronicles-strip">
                <strong>Hall of Chronicles:</strong>
                ${chronicles.slice(0, 3).map((ch) => `<span class="chron-pill">${this._esc(ch.name)} (Lv.${ch.level} ${ch.className.split(' ')[0]} · ${ch.score} pts)</span>`).join('')}
              </div>`
            : `<div class="controls-hint">${this.game.touchEnabled ? 'Left Thumb: Move · Right Buttons: Attack, Skill, Dodge, Interact · Tap NPCs, Minimap & Quests' : 'WASD Move · Click/Space Attack · Shift/Right-Click Dodge · Q Weapon Skill · R Rally · E Interact · I Pack · J Quests & Bonds · M World Map'}</div>`
        }
      </div>
    `;

    // Wire events
    const el = this._el.titleOverlay;
    el.querySelector('#inp-hero-name')?.addEventListener('input', (e) => (this.creator.name = e.target.value));
    el.querySelector('#inp-seed')?.addEventListener('input', (e) => (this.creator.seed = e.target.value));
    el.querySelector('#sel-skin')?.addEventListener('change', (e) => {
      this.creator.body = e.target.value;
      this.renderTitleCreator();
    });
    el.querySelector('#sel-hair')?.addEventListener('change', (e) => {
      this.creator.hair = e.target.value;
      this.renderTitleCreator();
    });
    el.querySelector('#btn-rand-seed')?.addEventListener('click', () => {
      this.creator.seed = this._randomSeed();
      this.renderTitleCreator();
    });
    el.querySelectorAll('[data-class]').forEach((b) =>
      b.addEventListener('click', () => {
        this.creator.classId = b.dataset.class;
        this.renderTitleCreator();
      })
    );
    el.querySelectorAll('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        this.creator.mode = b.dataset.mode;
        this.renderTitleCreator();
      })
    );
    el.querySelector('#btn-start-new')?.addEventListener('click', () => {
      this.game.audio.unlock();
      this.game.startNewGame({ ...this.creator });
    });
    el.querySelector('#btn-continue')?.addEventListener('click', () => {
      this.game.audio.unlock();
      this.game.continueSavedGame();
    });
    el.querySelector('#btn-open-shrine')?.addEventListener('click', () => {
      this.game.audio.unlock();
      this.openShrineModal(() => this.renderTitleCreator());
    });
  }

  openShrineModal(onBack = null) {
    this.activeModal = 'shrine';
    this._el.modalBackdrop.classList.remove('hidden');
    const meta = loadMetaProgress();

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>🔥 Shrine of Echoes — Legacy Mastery</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="hint-line">Spend <strong>Soul Embers (🔥 ${meta.embers})</strong> earned from bosses, elites, and past runs to permanently strengthen every future hero!</div>
      <div class="scroll-list">
        ${LEGACY_UPGRADES.map((u) => {
          const rank = meta.upgrades[u.id] || 0;
          const maxed = rank >= u.maxLvl;
          const cost = Math.round(u.baseCost * (1 + rank * 0.75));
          const can = !maxed && meta.embers >= cost;
          return `<div class="item-card">
            <div class="item-icon-box" style="font-size:22px">${u.icon}</div>
            <div class="item-info">
              <div class="item-name">${this._esc(u.name)} <span class="gold-txt">Rank ${rank}/${u.maxLvl}</span></div>
              <div class="item-stats">${this._esc(u.desc)}</div>
            </div>
            <button class="btn-mini btn-gold" data-buy-echo="${u.id}" ${!can ? 'disabled' : ''}>${maxed ? 'MAX' : `🔥 ${cost}`}</button>
          </div>`;
        }).join('')}
      </div>
    `;

    this._el.modalContent.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => {
        this.closeModal();
        if (onBack) onBack();
      })
    );
    this._el.modalContent.querySelectorAll('[data-buy-echo]').forEach((b) =>
      b.addEventListener('click', () => {
        const up = LEGACY_UPGRADES.find((x) => x.id === b.dataset.buyEcho);
        if (!up) return;
        const m = loadMetaProgress();
        const rank = m.upgrades[up.id] || 0;
        const cost = Math.round(up.baseCost * (1 + rank * 0.75));
        if (rank >= up.maxLvl || m.embers < cost) return;
        m.embers -= cost;
        m.upgrades[up.id] = rank + 1;
        saveMetaProgress(m);
        // Apply immediately to current hero too if currently alive/respawning!
        if (!this.game.titlePreview && this.game.player) {
          up.apply(this.game.player, 1);
          this.game.refreshStats();
        }
        this.game.audio.playSfx('level_up', { volume: 0.75, rate: 1.1 });
        this.openShrineModal(onBack);
      })
    );
  }

  // =========================================================================
  // LIVE HUD UPDATE (lightweight, runs at ~15Hz so zero DOM thrashing!)
  // =========================================================================
  updateHud() {
    const g = this.game;
    const p = g.player;
    const s = g.stats;
    if (!p || !s) return;

    // Vitals
    this._setBar('hud-hp-fill', 'hud-hp-text', p.hp, s.maxHp, `${Math.ceil(p.hp)} / ${s.maxHp}`);
    this._setBar('hud-mp-fill', 'hud-mp-text', p.mana, s.maxMana, `${Math.floor(p.mana)} / ${s.maxMana}`);
    this._setBar('hud-xp-fill', 'hud-xp-text', p.xp, p.xpNext, `Lv.${p.level} · ${p.xp}/${p.xpNext} XP`);

    const nameEl = document.getElementById('hud-hero-name');
    if (nameEl) nameEl.textContent = `${p.name}`;
    const goldEl = document.getElementById('hud-gold');
    if (goldEl) goldEl.textContent = `${p.gold}g`;

    // Pending level up badge!
    const lvlBtn = document.getElementById('btn-levelup-alert');
    if (lvlBtn) {
      if (p.pendingLevelUps > 0) {
        lvlBtn.classList.remove('hidden');
        lvlBtn.textContent = `✨ LEVEL UP! (${p.pendingLevelUps}) [L]`;
      } else {
        lvlBtn.classList.add('hidden');
      }
    }

    // Companion mini card
    const compCard = document.getElementById('hud-companion');
    if (compCard) {
      if (g.companion) {
        compCard.classList.remove('hidden');
        const hpPct = Math.max(0, Math.min(100, (g.companion.hp / g.companion.maxHp) * 100));
        compCard.innerHTML = `
          <div class="comp-head">
            <span>🤝 ${this._esc(g.companion.name)}</span>
            <span class="comp-sub">${g.companion.downedTimer > 0 ? 'Recovering...' : `${Math.ceil(g.companion.hp)}/${g.companion.maxHp}`}</span>
          </div>
          <div class="mini-bar"><div class="mini-fill hp" style="width:${hpPct}%"></div></div>
        `;
      } else {
        compCard.classList.add('hidden');
      }
    }

    // Active Buff pills
    const buffBox = document.getElementById('hud-buffs');
    if (buffBox) {
      buffBox.innerHTML = p.buffs
        .map((b) => `<span class="buff-pill">${this._esc(b.name)} ${Math.ceil(b.timer)}s</span>`)
        .join('');
    }

    // Biome, Time of Day & Weather
    const biome = g.world.getBiome(p.x, p.y);
    const locEl = document.getElementById('hud-location');
    if (locEl) {
      locEl.textContent =
        g.world.mode === 'dungeon' && g.world.dungeon
          ? `${g.world.dungeon.name} · Floor ${g.world.dungeon.floor}`
          : `${biome.name} (Tier ${g.world.getDangerTier(p.x, p.y)})`;
    }
    const clockEl = document.getElementById('hud-clock');
    if (clockEl) {
      const hour = Math.floor(g.dayTime * 24);
      const isNight = g.isNightDanger();
      const timeLabel = isNight ? '🌙 Night · Fierce!' : hour < 8 ? '🌅 Dawn' : hour < 17 ? '☀️ Day' : '🌇 Dusk';
      const wEmoji = { clear: '✨', rain: '🌧️', storm: '⛈️', snow: '❄️', petals: '🌸', leaves: '🍂', sand: '🏜️', spores: '🍄' }[g.weather] || '';
      clockEl.textContent = `${timeLabel} ${wEmoji} · ${Math.round(p.x)}, ${Math.round(p.y)}`;
      clockEl.style.color = isNight ? '#ff9ea8' : '';
    }

    // Active Quest Card
    const qCard = document.getElementById('hud-quest');
    const q = g.quests.getTrackedQuest();
    if (qCard) {
      if (q) {
        qCard.innerHTML = `
          <div class="q-title">${q.isMain ? '⭐ ' : '📜 '}${this._esc(q.title)}</div>
          <div class="q-prog">${this._esc(q.target?.label || q.giver)} · <strong>${q.progress}/${q.goal}</strong></div>
        `;
      } else {
        qCard.innerHTML = `<div class="q-title">Explore the Endless Reach</div><div class="q-prog">Talk to villagers [E] for quests</div>`;
      }
    }

    // Boss HP Bar!
    const boss = g.enemies.find((e) => e.boss && Math.hypot(e.x - p.x, e.y - p.y) < 10.5);
    if (this._el.bossBar) {
      if (boss) {
        this._el.bossBar.classList.remove('hidden');
        const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
        this._el.bossBar.innerHTML = `
          <div class="boss-name">👑 ${this._esc(boss.name)} <span class="boss-title">${this._esc(boss.title || '')}</span></div>
          <div class="boss-track"><div class="boss-fill" style="width:${pct}%"></div></div>
        `;
      } else {
        this._el.bossBar.classList.add('hidden');
      }
    }

    // Bottom Hotbar: Weapon Q Skill, Bond/Flare R, Dash, Quick Consumables 1-4
    const skillSlot = document.getElementById('slot-skill-q');
    if (skillSlot) {
      const cd = p.skillCd > 0 ? `${p.skillCd.toFixed(1)}s` : `${Math.round(s.weaponArch.skillMana * s.skillCdMult)} MP`;
      skillSlot.classList.toggle('on-cd', p.skillCd > 0);
      skillSlot.innerHTML = `<span class="k">Q</span><span class="lbl">${this._esc(s.weaponArch.skillName.split(' ')[0])}</span><span class="sub">${cd}</span>`;
    }
    const bondSlot = document.getElementById('slot-skill-r');
    if (bondSlot) {
      bondSlot.classList.toggle('on-cd', p.bondSkillCd > 0);
      bondSlot.innerHTML = `<span class="k">R</span><span class="lbl">${g.companion ? 'Rally' : 'Flare'}</span><span class="sub">${p.bondSkillCd > 0 ? p.bondSkillCd.toFixed(0) + 's' : 'Ready'}</span>`;
    }
    const dashSlot = document.getElementById('slot-dash');
    if (dashSlot) {
      dashSlot.classList.toggle('on-cd', p.dashCd > 0);
      dashSlot.innerHTML = `<span class="k">Shift</span><span class="lbl">Dodge</span><span class="sub">${p.dashCd > 0 ? p.dashCd.toFixed(1) + 's' : 'Ready'}</span>`;
    }

    p.quickSlots.forEach((cid, idx) => {
      const slotEl = document.getElementById(`quick-slot-${idx + 1}`);
      if (!slotEl) return;
      const def = CONSUMABLES[cid];
      const qty = p.consumables[cid] || 0;
      slotEl.classList.toggle('empty', qty <= 0);
      const iconUrl = def ? g.atlas.getIconDataURL('map', MAP[def.icon], 2) : '';
      slotEl.innerHTML = `
        <span class="k">${idx + 1}</span>
        ${iconUrl ? `<img src="${iconUrl}" class="pixel-img slot-icon" alt="" />` : ''}
        <span class="qty">x${qty}</span>
      `;
      slotEl.title = def ? `${def.name}: ${def.desc}` : '';
    });

    // Sync Mobile Touch Controls labels, cooldown states & dynamic contextual Interact button!
    if (g.touchEnabled) {
      const tSkill = document.getElementById('touch-btn-skill');
      const tSkillLbl = document.getElementById('touch-skill-lbl');
      if (tSkill && tSkillLbl) {
        tSkill.classList.toggle('on-cd', p.skillCd > 0);
        tSkillLbl.textContent = p.skillCd > 0 ? `${p.skillCd.toFixed(1)}s` : s.weaponArch.skillName.split(' ')[0];
      }
      const tRally = document.getElementById('touch-btn-rally');
      const tRallyLbl = document.getElementById('touch-rally-lbl');
      if (tRally && tRallyLbl) {
        tRally.classList.toggle('on-cd', p.bondSkillCd > 0);
        tRallyLbl.textContent = p.bondSkillCd > 0 ? `${Math.ceil(p.bondSkillCd)}s` : (g.companion ? 'Rally' : 'Flare');
      }
      const tDash = document.getElementById('touch-btn-dash');
      if (tDash) tDash.classList.toggle('on-cd', p.dashCd > 0);

      const tAct = document.getElementById('touch-btn-interact');
      const tActLbl = document.getElementById('touch-interact-lbl');
      if (tAct && tActLbl) {
        if (g.nearestInteract) {
          tAct.classList.remove('hidden');
          const shortWord = (g.nearestInteract.label || 'Act').split(' ')[0];
          tActLbl.textContent = shortWord.slice(0, 8);
        } else {
          tAct.classList.add('hidden');
        }
      }
    }
  }

  _setBar(fillId, textId, val, max, label) {
    const f = document.getElementById(fillId);
    const t = document.getElementById(textId);
    if (f) f.style.width = `${Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100))}%`;
    if (t) t.textContent = label;
  }

  // =========================================================================
  // INVENTORY, EQUIPMENT & PAPER-DOLL MODAL [I]
  // =========================================================================
  openInventory() {
    this._releaseInputs();
    this.activeModal = 'inventory';
    this._el.modalBackdrop.classList.remove('hidden');
    this.game.audio.playUiClick(true);
    this.renderInventory();
  }

  _releaseInputs() {
    this.game.touchAttackHeld = false;
    this.game.mouse.down = false;
    this.game.keys.clear();
    if (this.game._resetTouchJoy) this.game._resetTouchJoy();
  }

  renderInventory() {
    const g = this.game;
    const p = g.player;
    const s = computePlayerStats(p, g.relationships);
    const portrait = g.atlas.getPaperDollDataURL(getPlayerAppearance(p), 6);

    const slots = [
      { key: 'weapon', label: 'Weapon' },
      { key: 'shield', label: 'Shield / Offhand' },
      { key: 'armor', label: 'Armor' },
      { key: 'helmet', label: 'Helmet / Hat' },
      { key: 'relic', label: 'Relic / Ring' },
    ];

    const renderEquipItemCard = (item, actionHtml) => {
      const rar = RARITIES[item.rarity] || RARITIES.common;
      const up = item.upgradeLevel ? ` +${item.upgradeLevel}` : '';
      const iconUrl = this._getEquipIconUrl(item);
      const statsParts = [];
      if (item.atk) statsParts.push(`⚔️ ${Math.round(item.atk * (1 + (item.upgradeLevel || 0) * 0.14))}`);
      if (item.def) statsParts.push(`🛡️ ${Math.round(item.def * (1 + (item.upgradeLevel || 0) * 0.14))}`);
      if (item.hpBonus) statsParts.push(`❤️ +${item.hpBonus}`);
      if (item.manaBonus) statsParts.push(`✨ +${item.manaBonus}`);
      if (item.crit) statsParts.push(`🎯 +${Math.round(item.crit * 100)}%`);
      if (item.block) statsParts.push(`🔰 ${Math.round(item.block * 100)}%`);
      if (item.lifesteal) statsParts.push(`🩸 ${Math.round(item.lifesteal * 100)}%`);
      if (item.element) statsParts.push(`⚡ ${item.element.toUpperCase()}`);
      return `
        <div class="item-card" style="border-color:${rar.color}">
          <div class="item-icon-box">${iconUrl ? `<img src="${iconUrl}" class="pixel-img" />` : ''}</div>
          <div class="item-info">
            <div class="item-name" style="color:${rar.color}">${this._esc(item.name)}${up}</div>
            <div class="item-stats">${statsParts.join(' · ') || this._esc(item.desc || item.slot)}</div>
          </div>
          <div class="item-actions">${actionHtml}</div>
        </div>
      `;
    };

    const matEntries = Object.entries(p.materials).filter(([, q]) => q > 0);
    const consEntries = Object.entries(p.consumables).filter(([, q]) => q > 0);

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>🎒 Hero Pack & Equipment</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="inv-layout">
        <div class="inv-left">
          <div class="hero-paperdoll-panel">
            <div class="portrait-frame large"><img src="${portrait}" class="pixel-img" alt="Hero" /></div>
            <div class="hero-name-tag">${this._esc(p.name)} · Lv.${p.level} ${this._esc(p.className)}</div>
            <div class="stat-grid">
              <div><span>Attack</span><strong>${s.atk}</strong></div>
              <div><span>Defense</span><strong>${s.def}</strong></div>
              <div><span>Max HP</span><strong>${s.maxHp}</strong></div>
              <div><span>Max Mana</span><strong>${s.maxMana}</strong></div>
              <div><span>Crit</span><strong>${Math.round(s.crit * 100)}%</strong></div>
              <div><span>Block</span><strong>${Math.round(s.block * 100)}%</strong></div>
              <div><span>Speed</span><strong>${Math.round(s.spd * 100)}%</strong></div>
              <div><span>Gold</span><strong class="gold-txt">${p.gold}g</strong></div>
            </div>
          </div>

          <h3>Equipped Gear</h3>
          <div class="equip-list">
            ${slots
              .map((sl) => {
                const it = p.equipment[sl.key];
                if (!it) return `<div class="equip-empty">${sl.label}: <em>Empty</em></div>`;
                return renderEquipItemCard(it, sl.key !== 'weapon' ? `<button class="btn-mini" data-unequip="${sl.key}">Remove</button>` : `<span class="tag-eq">Equipped</span>`);
              })
              .join('')}
          </div>

          ${
            p.perks.length
              ? `<h3>Learned Perks (${p.perks.length})</h3>
                 <div class="perk-chips">
                   ${p.perks
                     .map((pid) => {
                       const pk = PERKS.find((x) => x.id === pid);
                       return pk ? `<span class="perk-chip" title="${this._esc(pk.desc)}">${pk.icon} ${this._esc(pk.name)}</span>` : '';
                     })
                     .join('')}
                 </div>`
              : ''
          }
        </div>

        <div class="inv-right">
          <h3>Gear Satchel (${p.gearBag.length})</h3>
          <div class="scroll-list">
            ${
              p.gearBag.length
                ? p.gearBag
                    .map((it, idx) =>
                      renderEquipItemCard(
                        it,
                        `<button class="btn-mini btn-gold" data-equip="${idx}">Equip</button>
                         <button class="btn-mini" data-salvage="${idx}" title="Salvage for Gold & Ore">♻️ ${Math.round(it.value * 0.45)}g</button>`
                      )
                    )
                    .join('')
                : `<div class="empty-note">Defeat monsters and open chests to discover weapons, armor, shields & relics!</div>`
            }
          </div>

          <h3>Potions & Food</h3>
          <div class="chip-grid">
            ${
              consEntries.length
                ? consEntries
                    .map(([cid, qty]) => {
                      const def = CONSUMABLES[cid];
                      if (!def) return '';
                      return `<button class="mat-chip clickable" data-use-cons="${cid}" title="${this._esc(def.desc)}">
                        <strong>${this._esc(def.name)}</strong> <span>x${qty}</span>
                      </button>`;
                    })
                    .join('')
                : `<div class="empty-note">No consumables. Cook at campfires [C] or visit an Alchemist!</div>`
            }
          </div>

          <h3>Materials, Herbs & Gifts</h3>
          <div class="chip-grid">
            ${
              matEntries.length
                ? matEntries
                    .map(([mid, qty]) => {
                      const def = MATERIALS[mid];
                      if (!def) return '';
                      return `<div class="mat-chip" title="${this._esc(def.desc)}"><strong>${this._esc(def.name)}</strong> <span>x${qty}</span></div>`;
                    })
                    .join('')
                : `<div class="empty-note">Mine ore veins, gather wildflowers, or slay beasts to collect crafting materials & gifts.</div>`
            }
          </div>
        </div>
      </div>
    `;

    this._wireClose();
    this._el.modalContent.querySelectorAll('[data-equip]').forEach((b) =>
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.equip);
        const item = p.gearBag[idx];
        if (!item) return;
        const prev = p.equipment[item.slot];
        p.equipment[item.slot] = item;
        p.gearBag.splice(idx, 1);
        if (prev) p.gearBag.push(prev);
        g.refreshStats();
        g.audio.playUiClick(true);
        this.renderInventory();
      })
    );
    this._el.modalContent.querySelectorAll('[data-unequip]').forEach((b) =>
      b.addEventListener('click', () => {
        const sl = b.dataset.unequip;
        if (p.equipment[sl]) {
          p.gearBag.push(p.equipment[sl]);
          p.equipment[sl] = null;
          g.refreshStats();
          g.audio.playUiClick(false);
          this.renderInventory();
        }
      })
    );
    this._el.modalContent.querySelectorAll('[data-salvage]').forEach((b) =>
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.salvage);
        const item = p.gearBag[idx];
        if (!item) return;
        const gold = Math.max(5, Math.round(item.value * 0.45));
        p.gold += gold;
        p.materials.iron_ore = (p.materials.iron_ore || 0) + 1;
        p.gearBag.splice(idx, 1);
        g.audio.playSfx('coin_pickup');
        this.notify(`Salvaged ${item.name} for ${gold}g + 1 Iron Ore`, 'loot');
        this.renderInventory();
      })
    );
    this._el.modalContent.querySelectorAll('[data-use-cons]').forEach((b) =>
      b.addEventListener('click', () => {
        g.useConsumable(b.dataset.useCons);
        this.renderInventory();
      })
    );
  }

  // =========================================================================
  // NPC DIALOGUE, RELATIONSHIPS, GIFTS, RECRUIT, SHOP, FORGE & ENCHANT
  // =========================================================================
  openNpcModal(npc, defaultTab = 'talk') {
    this._releaseInputs();
    this.activeModal = 'npc';
    this.activeNpc = npc;
    this.npcTab = defaultTab;
    this._el.modalBackdrop.classList.remove('hidden');
    this.game.audio.playUiClick(true);
    this.renderNpcModal();
  }

  renderNpcModal(customDialogue = null) {
    const g = this.game;
    const npc = this.activeNpc;
    if (!npc) return;
    const p = g.player;
    const rel = npc.rel;
    const def = NPC_ROLES[npc.role] || NPC_ROLES.innkeeper;
    const tier = getRelationshipTier(rel.affinity || 0);
    const portrait = g.atlas.getPaperDollDataURL(npc.appearance, 3);
    const hearts = '❤️'.repeat(tier.hearts) + '🤍'.repeat(4 - tier.hearts);

    const defaultLine =
      rel.affinity >= 85
        ? def.bondedLines[0]
        : rel.affinity >= 35
        ? def.friendlyLines[Math.floor(rel.affinity) % def.friendlyLines.length]
        : def.greetings[Math.floor(Math.abs(npc.homeX)) % def.greetings.length];

    const tabs = [
      { id: 'talk', label: '💬 Converse' },
      { id: 'gift', label: '🎁 Give Gift' },
    ];
    if (npc.shopItems?.length) tabs.push({ id: 'shop', label: '🛒 Trade' });
    if (npc.services.includes('forge')) tabs.push({ id: 'forge', label: '⚒️ Forge Upgrade' });
    if (npc.services.includes('enchant')) tabs.push({ id: 'enchant', label: '🔮 Enchant' });

    let bodyHtml = '';
    if (this.npcTab === 'talk') {
      const isCompanion = p.activeCompanionId === npc.id;
      const canRecruit = npc.recruitable && (rel.affinity >= 25 || isCompanion);
      const activeQ = g.quests.quests.find((q) => q.giverId === npc.id && q.status === 'active');

      bodyHtml = `
        <div class="dialogue-box">"${this._esc(customDialogue || defaultLine)}"</div>
        <div class="bond-perk-banner ${rel.affinity >= 85 ? 'unlocked' : ''}">
          <strong>Sworn Bond Perk (${rel.affinity >= 85 ? 'ACTIVE ✨' : 'Unlocks at 85 Affinity'}):</strong>
          ${this._esc(def.bondPerkName)} — ${this._esc(def.bondPerkDesc)}
        </div>
        <div class="npc-action-grid">
          <button class="btn" id="npc-chat">💬 Share Stories (+Affinity)</button>
          ${rel.affinity >= 30 ? `<button class="btn" id="npc-flirt">💖 Warm Compliment (+Bond)</button>` : ''}
          ${npc.services.includes('quest') ? `<button class="btn btn-gold" id="npc-quest">${activeQ ? `📜 Quest Active (${activeQ.progress}/${activeQ.goal})` : '📜 Ask for Quest / Bounty'}</button>` : ''}
          ${npc.services.includes('rest') ? `<button class="btn" id="npc-rest">🛏️ Rest at Inn (15g · Full Heal & Dawn)</button>` : ''}
          ${npc.services.includes('rumor') ? `<button class="btn" id="npc-rumor">🧭 Ask Local Rumors (Reveal POI)</button>` : ''}
          ${
            npc.recruitable
              ? `<button class="btn ${isCompanion ? '' : 'btn-primary'}" id="npc-recruit" ${!canRecruit ? 'disabled' : ''}>
                  ${isCompanion ? '👋 Rest at Village (Dismiss)' : canRecruit ? '⚔️ Recruit as Party Companion!' : '🔒 Reach 25 Affinity to Recruit'}
                </button>`
              : ''
          }
        </div>
      `;
    } else if (this.npcTab === 'gift') {
      const giftables = [];
      for (const [mid, qty] of Object.entries(p.materials)) {
        if (qty > 0 && MATERIALS[mid]) giftables.push({ kind: 'material', id: mid, qty, info: MATERIALS[mid] });
      }
      for (const [cid, qty] of Object.entries(p.consumables)) {
        if (qty > 0 && CONSUMABLES[cid]?.giftTag) giftables.push({ kind: 'consumable', id: cid, qty, info: CONSUMABLES[cid] });
      }
      bodyHtml = `
        <div class="hint-line">Loved gifts for ${this._esc(def.title)}: <strong>${def.lovedGifts.join(', ')}</strong></div>
        <div class="scroll-list">
          ${
            giftables.length
              ? giftables
                  .map(
                    (it) => `<div class="item-card">
                      <div class="item-info">
                        <div class="item-name">${this._esc(it.info.name)} <span class="muted">x${it.qty}</span></div>
                        <div class="item-stats">${this._esc(it.info.desc)}</div>
                      </div>
                      <button class="btn-mini btn-gold" data-give-gift="${it.kind}:${it.id}">🎁 Gift</button>
                    </div>`
                  )
                  .join('')
              : `<div class="empty-note">Gather flowers, gems, cooked stews, or monster trophies in the wilds to give as gifts!</div>`
          }
        </div>
      `;
    } else if (this.npcTab === 'shop') {
      const disc = Math.min(0.48, tier.discount + g.stats.discount);
      bodyHtml = `
        <div class="hint-line">Your Gold: <strong class="gold-txt">${p.gold}g</strong> · Relationship Discount: <strong>${Math.round(disc * 100)}%</strong></div>
        <div class="scroll-list">
          ${npc.shopItems
            .map((it, idx) => {
              const price = Math.max(4, Math.round((it.value || 25) * (1 - disc)));
              const rarCol = it.rarity ? RARITIES[it.rarity]?.color : '#a6f0c6';
              return `<div class="item-card" style="border-color:${rarCol}">
                <div class="item-info">
                  <div class="item-name" style="color:${rarCol}">${this._esc(it.name)}</div>
                  <div class="item-stats">${it.desc || `ATK ${it.atk || 0} · DEF ${it.def || 0} · HP +${it.hpBonus || 0}`}</div>
                </div>
                <button class="btn-mini btn-gold" data-buy="${idx}" ${p.gold < price ? 'disabled' : ''}>Buy ${price}g</button>
              </div>`;
            })
            .join('')}
        </div>
        ${
          p.gearBag.length
            ? `<h4>Sell from Satchel</h4>
               <div class="chip-grid">
                 ${p.gearBag
                   .map((it, idx) => {
                     const sell = Math.max(4, Math.round(it.value * 0.55));
                     return `<button class="mat-chip clickable" data-sell="${idx}">Sell ${this._esc(it.name)} (+${sell}g)</button>`;
                   })
                   .join('')}
               </div>`
            : ''
        }
      `;
    } else if (this.npcTab === 'forge') {
      const eqList = Object.entries(p.equipment).filter(([, it]) => it && it.slot !== 'relic');
      const fDisc = Math.min(0.45, tier.discount + g.stats.forgeDiscount);
      bodyHtml = `
        <div class="hint-line">Temper equipped gear (+14% Power per level). Gold: <strong class="gold-txt">${p.gold}g</strong> · Iron Ore: <strong>${p.materials.iron_ore || 0}</strong> · Silver/Mythril: <strong>${(p.materials.silver_ore || 0) + (p.materials.mythril_ore || 0)}</strong></div>
        <div class="scroll-list">
          ${eqList
            .map(([slot, it]) => {
              const lvl = it.upgradeLevel || 0;
              const goldCost = Math.round((35 + lvl * 35) * (1 - fDisc));
              const oreKind = lvl >= 4 ? 'silver_ore' : 'iron_ore';
              const oreNeed = 1 + Math.floor(lvl / 2);
              const haveOre = p.materials[oreKind] || 0;
              const maxed = lvl >= 10;
              const can = !maxed && p.gold >= goldCost && haveOre >= oreNeed;
              return `<div class="item-card" style="border-color:${RARITIES[it.rarity]?.color || '#ccc'}">
                <div class="item-info">
                  <div class="item-name">${this._esc(it.name)} <strong class="gold-txt">+${lvl}</strong></div>
                  <div class="item-stats">${maxed ? 'Masterwork Max Level!' : `Next: +${lvl + 1} (${goldCost}g + ${oreNeed}x ${MATERIALS[oreKind].name})`}</div>
                </div>
                <button class="btn-mini btn-gold" data-forge="${slot}" ${!can ? 'disabled' : ''}>⚒️ Forge</button>
              </div>`;
            })
            .join('')}
        </div>
      `;
    } else if (this.npcTab === 'enchant') {
      const w = p.equipment.weapon;
      const crystals = p.materials.arcane_crystal || 0;
      const elems = [
        { id: 'fire', name: '🔥 Blazing Rune', desc: 'Ignites foes for Burning damage over time.' },
        { id: 'frost', name: '❄️ Frostbound Rune', desc: 'Chills & slows enemies on every strike.' },
        { id: 'poison', name: '☠️ Venombite Rune', desc: 'Inflicts potent stacking poison.' },
        { id: 'arcane', name: '✨ Astral Rune', desc: 'Channels pure arcane lightning energy (+4 ATK).' },
      ];
      bodyHtml = `
        <div class="hint-line">Infuse <strong>${this._esc(w?.name || 'Weapon')}</strong> with an Elemental Rune (Cost: 1 Arcane Crystal + 50g). Crystals: <strong>${crystals}</strong> · Gold: <strong class="gold-txt">${p.gold}g</strong></div>
        <div class="scroll-list">
          ${elems
            .map(
              (el) => `<div class="item-card">
                <div class="item-info">
                  <div class="item-name">${el.name} ${w?.element === el.id ? '<span class="tag-eq">Active</span>' : ''}</div>
                  <div class="item-stats">${el.desc}</div>
                </div>
                <button class="btn-mini btn-primary" data-enchant="${el.id}" ${crystals < 1 || p.gold < 50 ? 'disabled' : ''}>🔮 Infuse</button>
              </div>`
            )
            .join('')}
        </div>
      `;
    }

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <div class="npc-title-bar">
          <div class="portrait-frame small"><img src="${portrait}" class="pixel-img" /></div>
          <div>
            <h2>${npc.icon} ${this._esc(npc.name)} <span class="muted">· ${this._esc(npc.title)}</span></h2>
            <div class="affinity-row">
              <span style="color:${tier.color}">${hearts} ${tier.name} (${Math.floor(rel.affinity)}/100)</span>
              <span class="muted">· ${this._esc(npc.villageName)}</span>
            </div>
          </div>
        </div>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="tab-bar">
        ${tabs.map((t) => `<button class="tab-btn ${this.npcTab === t.id ? 'active' : ''}" data-npc-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="npc-body">${bodyHtml}</div>
    `;

    this._wireClose();
    this._el.modalContent.querySelectorAll('[data-npc-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.npcTab = b.dataset.npcTab;
        g.audio.playUiClick(false);
        this.renderNpcModal();
      })
    );

    // Wire Talk actions
    this._el.modalContent.querySelector('#npc-chat')?.addEventListener('click', () => {
      const gain = rel.talkedToday ? 2 : Math.round(7 * (1 + g.stats.affinityMult));
      rel.talkedToday = true;
      rel.affinity = Math.min(100, (rel.affinity || 0) + gain);
      g.refreshStats();
      g.audio.playUiClick(true);
      this.notify(`+${gain} Affinity with ${npc.name}!`, 'bond');
      this.renderNpcModal(`It's always good to catch up, ${p.name}! Have you explored past the eastern ridge yet?`);
    });

    this._el.modalContent.querySelector('#npc-flirt')?.addEventListener('click', () => {
      const gain = Math.round(6 * (1 + g.stats.affinityMult));
      rel.affinity = Math.min(100, (rel.affinity || 0) + gain);
      g.refreshStats();
      g.audio.playSfx('level_up', { volume: 0.4, rate: 1.3 });
      this.notify(`+${gain} Bond with ${npc.name} ❤️`, 'bond');
      this.renderNpcModal(`Oh—you know just how to brighten a long day in ${npc.villageName}, ${p.name}!`);
    });

    this._el.modalContent.querySelector('#npc-quest')?.addEventListener('click', () => {
      const { quest: q, alreadyDone } = g.quests.offerNpcQuest(npc, g.world, p, g.relationships, g.notify);
      g.audio.playUiClick(true);
      if (alreadyDone) {
        this.renderNpcModal(`Wait—you ALREADY fulfilled "${q.title}"?! Incredible work, ${p.name}! Take your reward with my gratitude!`);
      } else {
        this.notify(`Quest Accepted: ${q.title}`, 'quest');
        this.renderNpcModal(`Thank you, ${p.name}! ${q.desc}`);
      }
    });

    this._el.modalContent.querySelector('#npc-rest')?.addEventListener('click', () => {
      const cost = rel.affinity >= 60 ? 0 : 15;
      if (p.gold < cost) {
        this.notify('Not enough gold (15g needed)!', 'warn');
        return;
      }
      p.gold -= cost;
      p.hp = g.stats.maxHp;
      p.mana = g.stats.maxMana;
      g.dayTime = 0.28; // Fresh morning dawn!
      for (const r of Object.values(g.relationships)) {
        r.talkedToday = false;
        r.giftedToday = false;
      }
      g.audio.playSfx('potion_drink');
      this.notify('Rested warmly until dawn! Full HP & Mana restored.', 'heal');
      this.renderNpcModal('Slept like a stone, eh? Fresh morning air awaits outside!');
    });

    this._el.modalContent.querySelector('#npc-rumor')?.addEventListener('click', () => {
      const poi = g.world.findNearbyPOI(p.x, p.y, 'dungeon', 16) || g.world.findNearbyPOI(p.x, p.y, 'waystone', 16);
      if (poi) {
        g.world.discoveredPOIs.set(poi.id, poi);
        const dx = Math.round(poi.tx - p.x), dy = Math.round(poi.ty - p.y);
        const dir = `${dy < -5 ? 'north' : dy > 5 ? 'south' : ''}${dx < -5 ? 'west' : dx > 5 ? 'east' : ''}` || 'nearby';
        this.renderNpcModal(`Word from travelers: ${poi.name} lies ${Math.round(Math.hypot(dx, dy))} paces ${dir} of here. I marked it on your World Map [M]!`);
      } else {
        this.renderNpcModal('Keep walking outward—the Reach reveals fresh villages and vaults in every direction.');
      }
    });

    this._el.modalContent.querySelector('#npc-recruit')?.addEventListener('click', () => {
      if (p.activeCompanionId === npc.id) {
        g.dismissCompanion();
        this.renderNpcModal('I will sharpen my gear here until you call on me again!');
      } else {
        g.recruitCompanion(npc);
        this.renderNpcModal(`Lead the way, ${p.name}! I have your back through whatever waits ahead!`);
      }
    });

    // Wire Gift buttons
    this._el.modalContent.querySelectorAll('[data-give-gift]').forEach((b) =>
      b.addEventListener('click', () => {
        const [kind, id] = b.dataset.giveGift.split(':');
        if (kind === 'material') {
          if (!p.materials[id]) return;
          p.materials[id]--;
        } else {
          if (!p.consumables[id]) return;
          p.consumables[id]--;
        }
        const react = evaluateGiftReaction(npc.role, kind, id);
        const gain = Math.round(react.affinity * (1 + g.stats.affinityMult));
        rel.affinity = Math.min(100, (rel.affinity || 0) + gain);
        p.statsLog.giftsGiven++;
        g.refreshStats();
        g.audio.playSfx('level_up', { volume: 0.45, rate: 1.25 });
        this.notify(`${npc.name} ${react.mood} your gift! (+${gain} Affinity)`, 'bond');
        this.npcTab = 'talk';
        this.renderNpcModal(react.line);
      })
    );

    // Wire Shop Buy/Sell
    this._el.modalContent.querySelectorAll('[data-buy]').forEach((b) =>
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.buy);
        const it = npc.shopItems[idx];
        const disc = Math.min(0.48, tier.discount + g.stats.discount);
        const price = Math.max(4, Math.round((it.value || 25) * (1 - disc)));
        if (p.gold < price) return;
        p.gold -= price;
        if (it.kind === 'equip') {
          p.gearBag.push(structuredClone(it));
          npc.shopItems.splice(idx, 1);
        } else {
          p.consumables[it.id] = (p.consumables[it.id] || 0) + 1;
        }
        rel.affinity = Math.min(100, (rel.affinity || 0) + 2);
        g.audio.playSfx('coin_pickup');
        this.notify(`Purchased ${it.name}!`, 'loot');
        this.renderNpcModal();
      })
    );
    this._el.modalContent.querySelectorAll('[data-sell]').forEach((b) =>
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.sell);
        const it = p.gearBag[idx];
        if (!it) return;
        const sell = Math.max(4, Math.round(it.value * 0.55));
        p.gold += sell;
        p.gearBag.splice(idx, 1);
        g.audio.playSfx('coin_pickup');
        this.notify(`Sold ${it.name} for ${sell}g`, 'loot');
        this.renderNpcModal();
      })
    );

    // Wire Forge Upgrade!
    this._el.modalContent.querySelectorAll('[data-forge]').forEach((b) =>
      b.addEventListener('click', () => {
        const slot = b.dataset.forge;
        const it = p.equipment[slot];
        if (!it || (it.upgradeLevel || 0) >= 10) return;
        const lvl = it.upgradeLevel || 0;
        const fDisc = Math.min(0.45, tier.discount + g.stats.forgeDiscount);
        const goldCost = Math.round((35 + lvl * 35) * (1 - fDisc));
        const oreKind = lvl >= 4 ? 'silver_ore' : 'iron_ore';
        const oreNeed = 1 + Math.floor(lvl / 2);
        if (p.gold < goldCost || (p.materials[oreKind] || 0) < oreNeed) return;
        p.gold -= goldCost;
        p.materials[oreKind] -= oreNeed;
        it.upgradeLevel = lvl + 1;
        p.statsLog.itemsForged++;
        rel.affinity = Math.min(100, (rel.affinity || 0) + 4);
        g.refreshStats();
        g.audio.playSfx('forge_anvil', { volume: 0.9 });
        this.notify(`Forged ${it.name} to +${it.upgradeLevel}! ⚒️`, 'loot');
        this.renderNpcModal();
      })
    );

    // Wire Enchant!
    this._el.modalContent.querySelectorAll('[data-enchant]').forEach((b) =>
      b.addEventListener('click', () => {
        const elId = b.dataset.enchant;
        const w = p.equipment.weapon;
        if (!w || p.gold < 50 || (p.materials.arcane_crystal || 0) < 1) return;
        p.gold -= 50;
        p.materials.arcane_crystal--;
        w.element = elId;
        if (elId === 'arcane') w.atk += 4;
        rel.affinity = Math.min(100, (rel.affinity || 0) + 5);
        g.refreshStats();
        g.audio.playSfx('magic_cast', { volume: 0.9 });
        this.notify(`Enchanted ${w.name} with ${elId.toUpperCase()} rune! ✨`, 'loot');
        this.renderNpcModal();
      })
    );
  }

  // =========================================================================
  // QUEST CHRONICLE & RELATIONSHIPS LEDGER [J]
  // =========================================================================
  openQuestsModal(tab = 'quests') {
    this._releaseInputs();
    this.activeModal = 'quests';
    this.questTab = tab;
    this._el.modalBackdrop.classList.remove('hidden');
    this.game.audio.playUiClick(true);
    this.renderQuestsModal();
  }

  renderQuestsModal() {
    const g = this.game;
    const active = g.quests.quests.filter((q) => q.status === 'active');
    const done = g.quests.quests.filter((q) => q.status === 'completed');
    const rels = Object.values(g.relationships).sort((a, b) => (b.affinity || 0) - (a.affinity || 0));

    let body = '';
    if (this.questTab === 'quests') {
      body = `
        <h3>Active Quests (${active.length})</h3>
        <div class="scroll-list">
          ${active
            .map((q) => {
              const tracked = g.quests.trackedQuestId === q.id;
              return `<div class="item-card ${tracked ? 'highlight' : ''}">
                <div class="item-info">
                  <div class="item-name">${q.isMain ? '⭐ ' : '📜 '}${this._esc(q.title)} <span class="gold-txt">${q.progress}/${q.goal}</span></div>
                  <div class="item-stats">${this._esc(q.desc)}</div>
                  <div class="muted">From ${this._esc(q.giver)} · Reward: ${q.rewards?.gold || 0}g, ${q.rewards?.xp || 0} XP</div>
                </div>
                <button class="btn-mini ${tracked ? 'btn-gold' : ''}" data-track-q="${q.id}">${tracked ? 'Tracked' : 'Track'}</button>
              </div>`;
            })
            .join('') || '<div class="empty-note">Speak with villagers [E] to take on fresh quests and bounties!</div>'}
        </div>
        ${done.length ? `<h4>Completed (${done.length})</h4><div class="chip-grid">${done.map((q) => `<span class="mat-chip">✓ ${this._esc(q.title)}</span>`).join('')}</div>` : ''}
      `;
    } else {
      body = `
        <div class="hint-line">Build relationships via Dialogue, Gifts & Quests. Reach 85 Affinity for permanent Sworn Bond Auras!</div>
        <div class="scroll-list">
          ${rels
            .map((r) => {
              const tier = getRelationshipTier(r.affinity || 0);
              const def = NPC_ROLES[r.role] || NPC_ROLES.innkeeper;
              const portrait = g.atlas.getPaperDollDataURL(r.appearance, 4);
              const hearts = '❤️'.repeat(tier.hearts) + '🤍'.repeat(4 - tier.hearts);
              return `<div class="item-card">
                <div class="item-icon-box"><img src="${portrait}" class="pixel-img" /></div>
                <div class="item-info">
                  <div class="item-name">${def.icon} ${this._esc(r.name)} <span class="muted">· ${this._esc(def.title)} (${this._esc(r.villageName)})</span></div>
                  <div class="item-stats" style="color:${tier.color}">${hearts} ${tier.name} (${Math.floor(r.affinity)}/100)</div>
                  <div class="muted">Bond Aura: ${this._esc(def.bondPerkName)} (${this._esc(def.bondPerkDesc)})</div>
                </div>
              </div>`;
            })
            .join('') || '<div class="empty-note">Meet villagers in settlements to forge friendships and sworn bonds!</div>'}
        </div>
      `;
    }

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>📖 Chronicle & Relationships</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="tab-bar">
        <button class="tab-btn ${this.questTab === 'quests' ? 'active' : ''}" data-qtab="quests">📜 Quests (${active.length})</button>
        <button class="tab-btn ${this.questTab === 'bonds' ? 'active' : ''}" data-qtab="bonds">❤️ Bonds (${rels.length})</button>
      </div>
      ${body}
    `;
    this._wireClose();
    this._el.modalContent.querySelectorAll('[data-qtab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.questTab = b.dataset.qtab;
        this.renderQuestsModal();
      })
    );
    this._el.modalContent.querySelectorAll('[data-track-q]').forEach((b) =>
      b.addEventListener('click', () => {
        g.quests.trackedQuestId = b.dataset.trackQ;
        g.audio.playUiClick(true);
        this.renderQuestsModal();
      })
    );
  }

  // =========================================================================
  // CAMPFIRE COOKING & FIELD CRAFTING [C]
  // =========================================================================
  openCraftModal() {
    this._releaseInputs();
    this.activeModal = 'craft';
    this._el.modalBackdrop.classList.remove('hidden');
    this.game.audio.playUiClick(true);
    this.renderCraftModal();
  }

  renderCraftModal() {
    const g = this.game;
    const p = g.player;
    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>🔥 Campfire Cooking & Alchemy</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="hint-line">Brew restorative potions, cook buff meals (also beloved NPC gifts!), and inscribe scrolls.</div>
      <div class="scroll-list">
        ${RECIPES.map((rec) => {
          const costs = Object.entries(rec.cost);
          const can = costs.every(([mid, need]) => (p.materials[mid] || 0) >= need);
          const costStr = costs
            .map(([mid, need]) => {
              const have = p.materials[mid] || 0;
              return `<span class="${have >= need ? 'ok-txt' : 'bad-txt'}">${MATERIALS[mid]?.name || mid} ${have}/${need}</span>`;
            })
            .join(' · ');
          return `<div class="item-card">
            <div class="item-info">
              <div class="item-name">${this._esc(rec.name)}</div>
              <div class="item-stats">${this._esc(rec.desc)}</div>
              <div class="muted">Requires: ${costStr}</div>
            </div>
            <button class="btn-mini btn-gold" data-craft="${rec.id}" ${!can ? 'disabled' : ''}>Craft</button>
          </div>`;
        }).join('')}
      </div>
    `;
    this._wireClose();
    this._el.modalContent.querySelectorAll('[data-craft]').forEach((b) =>
      b.addEventListener('click', () => {
        const rec = RECIPES.find((r) => r.id === b.dataset.craft);
        if (!rec) return;
        for (const [mid, need] of Object.entries(rec.cost)) {
          if ((p.materials[mid] || 0) < need) return;
        }
        for (const [mid, need] of Object.entries(rec.cost)) p.materials[mid] -= need;
        p.consumables[rec.out.id] = (p.consumables[rec.out.id] || 0) + rec.out.qty;
        g.audio.playSfx('potion_drink', { rate: 1.15 });
        this.notify(`Crafted ${rec.out.qty}x ${CONSUMABLES[rec.out.id]?.name}!`, 'loot');
        this.renderCraftModal();
      })
    );
  }

  // =========================================================================
  // WORLD MAP & WAYSTONE FAST TRAVEL [M]
  // =========================================================================
  openWorldMap() {
    this._releaseInputs();
    this.activeModal = 'map';
    this._el.modalBackdrop.classList.remove('hidden');
    this.game.audio.playUiClick(true);

    const g = this.game;
    const waystones = g.world.discoveredWaystones;
    const pois = Array.from(g.world.discoveredPOIs.values());

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>🗺️ World Atlas & Waystone Fast Travel</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="map-layout">
        <canvas id="world-map-canvas" width="380" height="320"></canvas>
        <div class="waystone-list">
          <h3>Purified Waystones (${waystones.filter((w) => w.purified).length})</h3>
          <div class="scroll-list">
            ${waystones
              .map(
                (ws) => `<div class="item-card">
                  <div class="item-info">
                    <div class="item-name">💠 ${this._esc(ws.name)}</div>
                    <div class="item-stats">Coords (${ws.tx}, ${ws.ty}) · ${ws.purified ? 'Attuned' : 'Corrupted'}</div>
                  </div>
                  <button class="btn-mini btn-primary" data-travel="${ws.id}" ${!ws.purified ? 'disabled' : ''}>Travel</button>
                </div>`
              )
              .join('') || '<div class="empty-note">Attune Waystones in villages and shrines to unlock instant Fast Travel!</div>'}
          </div>
          <h4>Known Landmarks (${pois.length})</h4>
          <div class="chip-grid">
            ${pois.slice(0, 8).map((po) => `<span class="mat-chip">${po.kind === 'dungeon' ? '🕳️' : po.kind === 'village' ? '🏡' : '⚔️'} ${this._esc(po.name)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;

    this._wireClose();
    this._paintAtlasMap();
    this._el.modalContent.querySelectorAll('[data-travel]').forEach((b) =>
      b.addEventListener('click', () => {
        const ws = waystones.find((w) => w.id === b.dataset.travel);
        if (ws && ws.purified) {
          this.closeModal();
          g.fastTravelTo(ws);
        }
      })
    );
  }

  _paintAtlasMap() {
    const canvas = document.getElementById('world-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const g = this.game;
    const p = g.world.mode === 'dungeon' ? g.world.overworldReturn : g.player;

    ctx.fillStyle = '#111622';
    ctx.fillRect(0, 0, W, H);

    // Sample macro biome map around player (~160 tile radius!)
    const step = 4;
    const tilesPerPx = 0.9;
    for (let py = 0; py < H; py += step) {
      for (let px = 0; px < W; px += step) {
        const tx = p.x + (px - W * 0.5) * tilesPerPx;
        const ty = p.y + (py - H * 0.5) * tilesPerPx;
        const water = g.world.isNaturalWater(Math.floor(tx), Math.floor(ty));
        const b = g.world.getOverworldBiome(tx, ty);
        ctx.fillStyle = water ? '#387fb0' : b.minimapColor;
        ctx.fillRect(px, py, step, step);
      }
    }

    const toPx = (tx, ty) => [W * 0.5 + (tx - p.x) / tilesPerPx, H * 0.5 + (ty - p.y) / tilesPerPx];
    // Plot Waystones & Discovered POIs
    for (const po of g.world.discoveredPOIs.values()) {
      const [x, y] = toPx(po.tx, po.ty);
      if (x < 6 || y < 6 || x > W - 6 || y > H - 6) continue;
      ctx.fillStyle = po.kind === 'village' ? '#6eff9a' : po.kind === 'dungeon' ? '#ff9642' : '#d87eff';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d1018';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const ws of g.world.discoveredWaystones) {
      const [x, y] = toPx(ws.tx, ws.ty);
      ctx.fillStyle = '#5eeeff';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player marker
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // =========================================================================
  // ROGUELIKE LEVEL-UP PERK DRAFT (Choose 1 of 3!)
  // =========================================================================
  openLevelUpModal() {
    const p = this.game.player;
    if (p.pendingLevelUps <= 0) return;
    this._releaseInputs();
    this.activeModal = 'levelup';
    this._el.modalBackdrop.classList.remove('hidden');

    // Pick 3 distinct perks
    const pool = PERKS.slice().sort(() => Math.random() - 0.5);
    this.levelChoices = pool.slice(0, 3);

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>✨ Level ${p.level} — Choose a Heroic Blessing</h2>
      </div>
      <div class="hint-line">Your core Vitals, Attack, and Defense have grown! Select 1 permanent roguelike perk:</div>
      <div class="perk-draft-grid">
        ${this.levelChoices
          .map(
            (pk, idx) => `<button class="perk-card" data-pick-perk="${idx}">
              <div class="perk-icon">${pk.icon}</div>
              <div class="perk-title">${this._esc(pk.name)}</div>
              <div class="perk-desc">${this._esc(pk.desc)}</div>
            </button>`
          )
          .join('')}
      </div>
    `;

    this._el.modalContent.querySelectorAll('[data-pick-perk]').forEach((b) =>
      b.addEventListener('click', () => {
        const pk = this.levelChoices[Number(b.dataset.pickPerk)];
        if (pk) {
          pk.apply(p);
          p.perks.push(pk.id);
          p.pendingLevelUps = Math.max(0, p.pendingLevelUps - 1);
          this.game.refreshStats();
          this.game.audio.playSfx('level_up', { volume: 0.85 });
          this.notify(`Blessing Acquired: ${pk.name}!`, 'quest');
          if (p.pendingLevelUps > 0) this.openLevelUpModal();
          else this.closeModal();
        }
      })
    );
  }

  // =========================================================================
  // PAUSE, AUDIO SETTINGS, SAVE/EXPORT & DEFEAT SCREEN
  // =========================================================================
  openPauseModal() {
    this._releaseInputs();
    this.activeModal = 'pause';
    this._el.modalBackdrop.classList.remove('hidden');
    const a = this.game.audio;
    const p = this.game.player;

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>⚙️ Chronicle Menu & Settings</h2>
        <button class="btn-close" data-close>✕</button>
      </div>
      <div class="settings-stack">
        <div class="setting-row">
          <label>🎵 Music Volume (${Math.round(a.musicVolume * 100)}%)</label>
          <input id="rng-music" type="range" min="0" max="100" value="${Math.round(a.musicVolume * 100)}" />
        </div>
        <div class="setting-row">
          <label>🔊 SFX Volume (${Math.round(a.sfxVolume * 100)}%)</label>
          <input id="rng-sfx" type="range" min="0" max="100" value="${Math.round(a.sfxVolume * 100)}" />
        </div>
        <div class="setting-row">
          <span>World Seed: <strong>${this._esc(this.game.world.seedStr)}</strong> · Mode: <strong>${p.mode.toUpperCase()}</strong></span>
          <span>Slain: ${p.statsLog.enemiesSlain} · Bosses: ${p.statsLog.bossesSlain} · Waystones: ${p.statsLog.waystonesPurified}</span>
        </div>
        <div class="pause-btn-row">
          <button id="btn-toggle-touch" class="btn">📱 Touch Controls: ${this.game.touchEnabled ? 'ON' : 'OFF'}</button>
          <button id="btn-save-now" class="btn btn-gold">💾 Save Journey Now</button>
          <button id="btn-export-save" class="btn">📋 Copy Save JSON</button>
          <button id="btn-import-save" class="btn">📥 Import Save JSON</button>
          <button id="btn-return-title" class="btn btn-danger">🏠 Return to Title</button>
        </div>
      </div>
    `;
    this._wireClose();
    this._el.modalContent.querySelector('#btn-toggle-touch')?.addEventListener('click', () => {
      this.game.setTouchEnabled(!this.game.touchEnabled);
      this.openPauseModal();
    });
    this._el.modalContent.querySelector('#rng-music')?.addEventListener('input', (e) => {
      a.setMusicVolume(Number(e.target.value) / 100);
    });
    this._el.modalContent.querySelector('#rng-sfx')?.addEventListener('input', (e) => {
      a.setSfxVolume(Number(e.target.value) / 100);
    });
    this._el.modalContent.querySelector('#btn-save-now')?.addEventListener('click', () => {
      this.game.saveNow(true);
    });
    this._el.modalContent.querySelector('#btn-export-save')?.addEventListener('click', () => {
      this.game.saveNow(false);
      const txt = exportSaveString();
      navigator.clipboard?.writeText(txt).then(
        () => this.notify('Save JSON copied to clipboard!', 'info'),
        () => window.prompt('Copy your save JSON:', txt)
      );
    });
    this._el.modalContent.querySelector('#btn-import-save')?.addEventListener('click', () => {
      const txt = window.prompt('Paste your exported Everwild Save JSON:');
      if (!txt) return;
      try {
        importSaveString(txt);
        this.closeModal();
        this.game.continueSavedGame();
        this.notify('Save imported successfully!', 'quest');
      } catch {
        this.notify('Invalid Save JSON!', 'warn');
      }
    });
    this._el.modalContent.querySelector('#btn-return-title')?.addEventListener('click', () => {
      this.game.saveNow(false);
      this.closeModal();
      this.game.returnToTitle();
    });
  }

  openDefeatModal(isPermadeath, score, earnedEmbers = 0, lostGold = 0) {
    this._releaseInputs();
    this.activeModal = 'defeat';
    this._el.modalBackdrop.classList.remove('hidden');
    const p = this.game.player;
    const hit = p.lastHitBy || {};
    const meta = loadMetaProgress();

    // Contextual Roguelike Tactical Lesson based on what actually killed the player!
    let tip = 'Watch red filling telegraph rings and Dodge right as attacks land to trigger Perfect Dodge (+18 MP & +45% Crit Counterstrike)!';
    if (hit.atNight) {
      tip = 'Nighttime enrages wild monsters (+20% ATK, +14% Speed). Rest at a Village Inn till dawn or bring cooked Hearthfire Stew before night hunts!';
    } else if (hit.boss) {
      tip = 'Bosses enrage below 50% HP with AoE Ground Slams & Spiral Volleys! Temper weapons (+1..+10) at the Blacksmith, recruit a Companion, and dash through windups.';
    } else if ((p.equipment.weapon?.upgradeLevel || 0) === 0 && hit.tier >= 2) {
      tip = 'Higher-tier biomes & crypts scale steeply! Mine Iron/Silver Ore and visit the Village Blacksmith to forge +1..+10 upgrades before pushing deeper.';
    } else if (!this.game.companion) {
      tip = 'Befriend a Shieldbearer, Scout, or Spellweaver in villages/camps (25+ Affinity via Chat & Gifts) to recruit a fighting Party Companion!';
    }

    this._el.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>${isPermadeath ? '💀 Fallen in the Endless Reach' : '💫 Slain — Spirit Pulled to the Waystone'}</h2>
      </div>
      <div class="defeat-box">
        <div class="death-cause-banner">
          Slain by <strong>${this._esc(hit.name || 'the Wilds')}</strong>${hit.atNight ? ' (Night Enraged 🌙)' : ''} · Earned <strong class="gold-txt">+${earnedEmbers} 🔥 Soul Embers</strong> (Total: ${meta.embers} 🔥)
        </div>
        <p>${
          isPermadeath
            ? `<strong>${this._esc(p.name)}</strong> fought bravely to Level ${p.level} and has been etched into the Hall of Chronicles (Score: <strong>${score}</strong>). Spend your Soul Embers at the Shrine of Echoes to empower your next lineage!`
            : `Your spirit was pulled back to the Waystone.${lostGold > 0 ? ` You dropped <strong class="gold-txt">${lostGold}g</strong> in a glowing <strong>Fallen Soul Beacon</strong> — return to reclaim it!` : ''} Spend Soul Embers at the Shrine of Echoes to grow permanently stronger!`
        }</p>
        <div class="tactical-tip"><strong>💡 Tactical Lesson:</strong> ${this._esc(tip)}</div>
        <div class="stat-grid">
          <div><span>Level</span><strong>${p.level}</strong></div>
          <div><span>Foes / Elites</span><strong>${p.statsLog.enemiesSlain} / ${p.statsLog.elitesSlain || 0}</strong></div>
          <div><span>Bosses Defeated</span><strong>${p.statsLog.bossesSlain}</strong></div>
          <div><span>Perfect Dodges</span><strong>${p.statsLog.perfectDodges || 0}</strong></div>
        </div>
        <div class="pause-btn-row">
          <button id="btn-defeat-shrine" class="btn">🔥 Shrine of Echoes (${meta.embers} 🔥)</button>
          ${
            isPermadeath
              ? `<button id="btn-defeat-title" class="btn btn-primary">⚔️ Forge a New Hero</button>`
              : `<button id="btn-respawn" class="btn btn-gold">✨ Awaken at Waystone</button>`
          }
        </div>
      </div>
    `;

    this._el.modalContent.querySelector('#btn-defeat-shrine')?.addEventListener('click', () => {
      this.openShrineModal(() => this.openDefeatModal(isPermadeath, score, earnedEmbers, lostGold));
    });
    this._el.modalContent.querySelector('#btn-respawn')?.addEventListener('click', () => {
      this.closeModal();
      this.game.respawnAtWaystone();
    });
    this._el.modalContent.querySelector('#btn-defeat-title')?.addEventListener('click', () => {
      this.closeModal();
      this.game.returnToTitle();
    });
  }

  _wireClose() {
    this._el.modalContent.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => this.closeModal())
    );
  }

  _getEquipIconUrl(item) {
    if (!item) return '';
    if (item.sprite) {
      const c = CHAR.WEAPONS[item.sprite] || CHAR.ARMORS[item.sprite] || CHAR.HELMETS[item.sprite] || CHAR.SHIELDS[item.sprite];
      if (c) return this.game.atlas.getIconDataURL('char', c, 3);
    }
    if (item.icon && MAP[item.icon]) {
      return this.game.atlas.getIconDataURL('map', MAP[item.icon], 3);
    }
    return '';
  }

  _esc(s) {
    return String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }
}
