// Main Chronicle ("The Shattered Waystones") + Dynamic Procedural Quests & Waypoints

import { MATERIALS, ENEMIES, rollEquipmentItem } from './content.js';
import { SeededRandom } from './rng.js';

export class QuestManager {
  constructor() {
    this.quests = [];
    this.completedIds = [];
    this.trackedQuestId = null;
  }

  initStarterQuests(world) {
    if (this.quests.length > 0) return;

    // 1. Main Chronicle Quest: Purify the Shattered Waystones across the infinite Reach
    const ws1 = world.getRegion(0, 0).subPois.find((p) => p.kind === 'waystone');
    this.quests.push({
      id: 'main_chronicle',
      isMain: true,
      title: 'The Shattered Waystones',
      giver: 'Chronicler of Willowbrook',
      desc: 'Purify corrupted Waystones across the Endless Reach to restore the ancient ley network and unlock Fast Travel.',
      kind: 'purify_waystones',
      progress: 0,
      goal: 3,
      target: ws1 ? { tx: ws1.tx, ty: ws1.ty, label: ws1.name } : null,
      rewards: { gold: 320, xp: 240, rarity: 'epic' },
      status: 'active',
    });

    // 2. Immediate Local Adventure: Clear Briarwood Bandit Camp
    const camp = world.getRegion(0, 0).subPois.find((p) => p.kind === 'stronghold');
    if (camp) {
      this.quests.push({
        id: 'quest_briarwood_boss',
        isMain: false,
        title: 'Bounty: Varek the Briar King',
        giver: 'Willowbrook Notice Board',
        desc: 'Bandits led by Varek have fortified a camp south of Willowbrook. Defeat their warlord to secure the meadow road!',
        kind: 'slay_boss',
        targetEnemy: 'bandit_warlord',
        targetPoiId: camp.id,
        progress: 0,
        goal: 1,
        target: { tx: camp.tx, ty: camp.ty, label: camp.name },
        rewards: { gold: 160, xp: 140, affinityAll: 8, rarity: 'rare' },
        status: 'active',
      });
    }

    // 3. First Crypt Delve!
    const crypt = world.getRegion(0, 0).subPois.find((p) => p.kind === 'dungeon');
    if (crypt) {
      this.quests.push({
        id: 'quest_first_crypt',
        isMain: false,
        title: 'Delve the Sunken Crypt',
        giver: 'Willowbrook Village',
        desc: 'Explore the Sunken Crypt east of Willowbrook and defeat the monsters guarding its depths.',
        kind: 'slay_any',
        progress: 0,
        goal: 6,
        target: { tx: crypt.tx, ty: crypt.ty, label: crypt.name },
        rewards: { gold: 120, xp: 110, material: 'arcane_crystal', materialQty: 2 },
        status: 'active',
      });
    }

    this.trackedQuestId = 'quest_briarwood_boss';
  }

  // Generate a fresh procedural quest offered by an NPC (NEVER targets an already-cleared objective!)
  offerNpcQuest(npc, world, player, relationships = null, notify = null) {
    // Check if this NPC already has an active quest
    const existing = this.quests.find((q) => q.giverId === npc.id && q.status === 'active');
    if (existing) {
      // Re-validate in case the player already satisfied it!
      this.reconcileProgress(world, player, relationships, notify);
      if (existing.status === 'active') return { quest: existing, alreadyDone: false };
    }

    const rng = new SeededRandom(`${npc.id}_${this.completedIds.length}_${Date.now()}`);
    const tier = Math.max(1, Math.min(6, Math.round((player.level + (npc.tier || 1)) * 0.55)));
    const qid = `npc_q_${npc.id}_${Date.now().toString(36)}`;

    const roll = rng.float();
    let quest;

    if (roll < 0.40) {
      // Bounty Hunt targeting a FRESH uncleared Stronghold or unpurified Waystone!
      const poi =
        world.findNearbyPOI(player.x, player.y, 'stronghold', 14, { onlyUncleared: true }) ||
        world.findNearbyPOI(player.x, player.y, 'waystone', 14, { onlyUncleared: true });
      const isBossHunt = !!poi && rng.chance(0.5);
      quest = {
        id: qid,
        giverId: npc.id,
        giver: `${npc.name} (${npc.title})`,
        title: isBossHunt ? `Bounty: Leader of ${poi.name}` : `${npc.name}'s Wilds Bounty`,
        desc: isBossHunt
          ? `A fearsome warlord holds ${poi.name}. Slay the guardian there (or any regional boss) to claim ${npc.name}'s bounty.`
          : poi
          ? `Dangerous foes are prowling near ${poi.name}. Defeat ${5 + tier} monsters across the wilds to earn ${npc.name}'s gratitude.`
          : `Hunt down ${5 + tier} dangerous creatures prowling the wilds beyond ${npc.villageName}.`,
        kind: isBossHunt ? 'slay_boss' : 'slay_any',
        targetPoiId: poi?.id || null,
        progress: 0,
        goal: isBossHunt ? 1 : 5 + tier,
        target: poi ? { tx: poi.tx, ty: poi.ty, label: poi.name } : null,
        rewards: { gold: (isBossHunt ? 115 : 75) * tier, xp: (isBossHunt ? 105 : 65) * tier, affinity: 18, rarity: tier >= 3 || isBossHunt ? 'rare' : 'uncommon' },
        status: 'active',
      };
    } else if (roll < 0.72) {
      // Gather Rare Materials / Herbs / Ore — if player already has enough, offer a NEW material or auto-fulfill cleanly!
      const matPool =
        npc.role === 'blacksmith' ? ['iron_ore', 'silver_ore', 'gold_ore'] :
        npc.role === 'alchemist' ? ['sunbloom', 'moonleaf', 'glowcap'] :
        npc.role === 'mystic' ? ['arcane_crystal', 'ancient_tome', 'glowcap'] :
        ['honeyberry', 'sunbloom', 'monster_trophy'];
      const matId = rng.pick(matPool);
      const matName = MATERIALS[matId]?.name || matId;
      const qty = rng.int(2, 4);
      const currentQty = player.materials[matId] || 0;
      quest = {
        id: qid,
        giverId: npc.id,
        giver: `${npc.name} (${npc.title})`,
        title: `Supplies for ${npc.name}`,
        desc: `Gather ${qty}x ${matName} from the surrounding wilds for ${npc.name}.`,
        kind: 'gather',
        itemId: matId,
        progress: Math.min(qty, currentQty),
        goal: qty,
        target: { tx: npc.homeX, ty: npc.homeY, label: npc.name },
        rewards: { gold: 65 * tier, xp: 55 * tier, affinity: 20, material: 'health_potion' },
        status: 'active',
      };
    } else {
      // Dungeon Expedition targeting a FRESH uncleared Dungeon!
      const poi = world.findNearbyPOI(player.x, player.y, 'dungeon', 10, { onlyUncleared: true });
      quest = {
        id: qid,
        giverId: npc.id,
        giver: `${npc.name} (${npc.title})`,
        title: `Expedition: ${poi ? poi.name : 'Ancient Crypt'}`,
        desc: `Delve into ${poi ? poi.name : 'any dungeon or wild ruin'} and open 2 treasure chests.`,
        kind: 'loot_chests',
        targetPoiId: poi?.id || null,
        progress: 0,
        goal: 2,
        target: poi ? { tx: poi.tx, ty: poi.ty, label: poi.name } : null,
        rewards: { gold: 95 * tier, xp: 85 * tier, affinity: 22, rarity: 'rare' },
        status: 'active',
      };
    }

    this.quests.push(quest);
    this.trackedQuestId = quest.id;

    // Immediately reconcile in case player ALREADY holds the gathered supplies or already cleared the target!
    const doneNow = this.reconcileProgress(world, player, relationships, notify);
    return { quest, alreadyDone: doneNow.some((q) => q.id === quest.id) };
  }

  // Ensures pre-completed deeds (e.g. already killed boss, purified waystones, already holding materials) ALWAYS credit cleanly!
  reconcileProgress(world, player, relationships, notify) {
    const newlyCompleted = [];
    const purifiedCount = Math.max(
      0,
      world.discoveredWaystones.filter((w) => w.purified && w.id !== 'waystone_village_origin').length
    );

    for (const q of this.quests) {
      if (q.status !== 'active') continue;
      let changed = false;

      if (q.kind === 'slay_boss' && q.targetPoiId && world.clearedPoiIds.has(q.targetPoiId)) {
        q.progress = q.goal;
        changed = true;
      } else if (q.kind === 'gather' && q.itemId) {
        const have = player.materials[q.itemId] || 0;
        if (have !== q.progress) {
          q.progress = Math.min(q.goal, have);
          changed = true;
        }
      } else if (q.kind === 'purify_waystones') {
        if (purifiedCount > q.progress) {
          q.progress = Math.min(q.goal, purifiedCount);
          changed = true;
        }
        // Keep Main Chronicle compass pointing to the nearest UNPURIFIED Waystone!
        const nextWs = world.findNearbyPOI(player.x, player.y, 'waystone', 4, { onlyUncleared: true });
        if (nextWs) {
          q.target = { tx: nextWs.tx, ty: nextWs.ty, label: nextWs.name };
        }
      }

      if (changed && q.progress >= q.goal) {
        q.status = 'completed';
        this.completedIds.push(q.id);
        newlyCompleted.push(q);
      }
    }

    for (const q of newlyCompleted) {
      this._finishCompletedQuest(q, world, player, relationships, notify);
    }
    return newlyCompleted;
  }

  getTrackedQuest() {
    const active = this.quests.filter((q) => q.status === 'active' || q.status === 'ready');
    if (!active.length) return null;
    return active.find((q) => q.id === this.trackedQuestId) || active[0];
  }

  // Event hooks called by engine on kills, gathers, chest opens, waystone purifications
  onEvent(eventType, payload, player, relationships, notify, world = null) {
    const newlyCompleted = [];

    for (const q of this.quests) {
      if (q.status !== 'active') continue;
      let changed = false;

      if (q.kind === 'slay_any' && eventType === 'kill') {
        q.progress = Math.min(q.goal, q.progress + 1);
        changed = true;
      } else if (q.kind === 'slay_boss' && eventType === 'kill' && (payload.boss || (q.targetEnemy && payload.enemyId === q.targetEnemy))) {
        q.progress = Math.min(q.goal, q.progress + 1);
        changed = true;
      } else if (q.kind === 'purify_waystones' && eventType === 'purify_waystone') {
        q.progress = Math.min(q.goal, q.progress + 1);
        changed = true;
      } else if (q.kind === 'loot_chests' && eventType === 'open_chest') {
        q.progress = Math.min(q.goal, q.progress + 1);
        changed = true;
      } else if (q.kind === 'gather' && (eventType === 'gather' || eventType === 'inventory')) {
        const have = player.materials[q.itemId] || 0;
        if (have !== q.progress) {
          q.progress = Math.min(q.goal, have);
          changed = true;
        }
      }

      if (changed && q.progress >= q.goal) {
        q.status = 'completed';
        this.completedIds.push(q.id);
        newlyCompleted.push(q);
      }
    }

    // Grant rewards immediately (with celebratory toast!) so pacing feels snappy & rewarding!
    for (const q of newlyCompleted) {
      this._finishCompletedQuest(q, world, player, relationships, notify);
    }
    // Keep main chronicle compass synced to next unpurified Waystone!
    if (world && eventType === 'purify_waystone') {
      const mainQ = this.quests.find((q) => q.isMain && q.status === 'active');
      if (mainQ) {
        const nextWs = world.findNearbyPOI(player.x, player.y, 'waystone', 4, { onlyUncleared: true });
        if (nextWs) mainQ.target = { tx: nextWs.tx, ty: nextWs.ty, label: nextWs.name };
      }
    }
    return newlyCompleted;
  }

  _finishCompletedQuest(q, world, player, relationships, notify) {
    this._grantRewards(q, player, relationships, notify);
    if (q.isMain) {
      const nextGoal = q.goal + 3;
      const nextWs = world ? world.findNearbyPOI(player.x, player.y, 'waystone', 4, { onlyUncleared: true }) : null;
      this.quests.push({
        id: `main_chronicle_${nextGoal}`,
        isMain: true,
        title: `Waystones of the Deep Reach (${nextGoal})`,
        giver: 'Ancient Chronicle',
        desc: `Continue venturing deeper into uncharted biomes and purify ${nextGoal} total Waystones.`,
        kind: 'purify_waystones',
        progress: q.progress,
        goal: nextGoal,
        target: nextWs ? { tx: nextWs.tx, ty: nextWs.ty, label: nextWs.name } : null,
        rewards: { gold: 450 + nextGoal * 60, xp: 340 + nextGoal * 45, rarity: 'mythic' },
        status: 'active',
      });
    }
  }

  _grantRewards(q, player, relationships, notify) {
    const r = q.rewards || {};
    player.statsLog.questsCompleted++;
    const msgs = [];
    if (r.gold) {
      player.gold += r.gold;
      msgs.push(`+${r.gold}g`);
    }
    if (r.xp) {
      player.xp += r.xp;
      msgs.push(`+${r.xp} XP`);
    }
    if (r.affinity && q.giverId && relationships[q.giverId]) {
      relationships[q.giverId].affinity = Math.min(100, (relationships[q.giverId].affinity || 0) + r.affinity);
      relationships[q.giverId].questsDone = (relationships[q.giverId].questsDone || 0) + 1;
      msgs.push(`+${r.affinity} Bond w/ ${relationships[q.giverId].name}`);
    }
    if (r.affinityAll) {
      for (const rel of Object.values(relationships)) {
        rel.affinity = Math.min(100, (rel.affinity || 0) + r.affinityAll);
      }
      msgs.push(`+${r.affinityAll} Village Renown`);
    }
    if (r.material) {
      if (MATERIALS[r.material]) {
        player.materials[r.material] = (player.materials[r.material] || 0) + (r.materialQty || 1);
        msgs.push(`+${r.materialQty || 1} ${MATERIALS[r.material].name}`);
      } else {
        player.consumables[r.material] = (player.consumables[r.material] || 0) + 2;
        msgs.push(`+2 Potions`);
      }
    }
    if (r.rarity) {
      const rng = new SeededRandom(q.id + Date.now());
      const slot = rng.pick(['weapon', 'armor', 'helmet', 'shield', 'relic']);
      const item = rollEquipmentItem(rng, slot, Math.max(1, Math.min(6, Math.ceil(player.level / 2))), r.rarity);
      player.gearBag.push(item);
      msgs.push(`Looted ${item.name}`);
    }
    if (notify) {
      notify(`Quest Complete: ${q.title}! (${msgs.join(', ')})`, 'quest');
    }
  }
}
