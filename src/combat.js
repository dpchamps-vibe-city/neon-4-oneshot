// Responsive Real-Time Combat System, Weapon Q-Skills, Enemy & Boss AI, Companion AI & VFX

import { computePlayerStats, generateLootDrops, spawnEnemy } from './entities.js';
import { SeededRandom } from './rng.js';
import { addSoulEmbers } from './save.js';

export function performPlayerAttack(game) {
  const { player, stats, audio } = game;
  if (player.attackCd > 0 || player.dashTimer > 0) return false;

  const arch = stats.weaponArch;
  const cd = Math.max(0.14, arch.cooldown / (1 + stats.atkSpd));
  player.attackCd = cd;
  player.swingTimer = Math.min(0.24, cd * 0.9);
  player.swingDuration = player.swingTimer;
  player.swingDir = -player.swingDir;
  player.combatTimer = 6.0;

  const angle = player.aimAngle;
  player.facingX = Math.cos(angle);
  player.facingY = Math.sin(angle);
  player.flipX = player.facingX < -0.1;

  audio.playSfx(arch.sfx || 'sword_swing', { volume: 0.85, pitchVar: 0.12 });

  if (arch.ranged) {
    // Ranged Bow or Staff Projectile(s)
    if (arch.manaCost && player.mana < arch.manaCost) {
      // Staff still casts a weaker spark if out of mana so player is never helpless!
      spawnPlayerProjectile(game, angle, 0.65, false);
    } else {
      if (arch.manaCost) player.mana = Math.max(0, player.mana - arch.manaCost);
      const count = 1 + (player.flags.extraProj || 0);
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.14;
        spawnPlayerProjectile(game, angle + spread, 1.0, false);
      }
    }
    return true;
  }

  // Melee Arc Sweep!
  const reach = arch.range;
  const halfArc = arch.arc * 0.55;
  const elemColor = getElementColor(stats.element) || '#fff0c2';

  game.slashes.push({
    x: player.x,
    y: player.y,
    angle,
    arc: arch.arc,
    radius: reach,
    color: elemColor,
    life: 0.18,
    maxLife: 0.18,
    dir: player.swingDir,
  });

  // Lunge gently into swing
  const stepX = player.x + Math.cos(angle) * 0.14;
  const stepY = player.y + Math.sin(angle) * 0.14;
  if (game.world.canStandAt(stepX, stepY, 0.28)) {
    player.x = stepX;
    player.y = stepY;
  }

  let hitAny = false;
  for (const en of game.enemies) {
    if (en.hp <= 0) continue;
    const dx = en.x - player.x;
    const dy = en.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > reach + 0.45 * en.scale) continue;
    const aDiff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - angle));
    if (aDiff <= halfArc || dist < 0.75) {
      applyDamageToEnemy(game, en, stats.atk, {
        knockback: arch.knockback * (player.flags.stunChance ? 1.4 : 1.0),
        angle: Math.atan2(dy, dx),
        element: stats.element,
        source: 'player',
      });
      hitAny = true;
    }
  }
  if (hitAny && player.counterBuffTimer > 0) {
    player.counterBuffTimer = 0;
  }
  return true;
}

export function performWeaponSkill(game) {
  const { player, stats, audio } = game;
  const arch = stats.weaponArch;
  const manaCost = Math.round(arch.skillMana * stats.skillCdMult);
  if (player.skillCd > 0) return false;
  if (player.mana < manaCost) {
    game.spawnFloatingText(player.x, player.y - 0.6, 'Low Mana!', '#7ac8ff');
    return false;
  }

  player.mana -= manaCost;
  player.skillCd = Math.max(1.5, arch.skillCd * stats.skillCdMult);
  player.combatTimer = 6.0;

  const wType = player.equipment.weapon?.weaponType || 'sword';
  const angle = player.aimAngle;
  const color = getElementColor(stats.element) || '#ffcf66';

  if (wType === 'sword') {
    // Whirlwind Slash 360°
    audio.playSfx('heavy_swing', { rate: 1.25 });
    game.slashes.push({
      x: player.x, y: player.y, angle: 0, arc: Math.PI * 2, radius: 2.35,
      color, life: 0.28, maxLife: 0.28, dir: 1,
    });
    game.addShake(0.22);
    for (const en of game.enemies) {
      if (en.hp <= 0) continue;
      const dist = Math.hypot(en.x - player.x, en.y - player.y);
      if (dist <= 2.6 + 0.4 * en.scale) {
        applyDamageToEnemy(game, en, stats.atk * 1.85, {
          knockback: 7.5, angle: Math.atan2(en.y - player.y, en.x - player.x),
          element: stats.element, source: 'player',
        });
      }
    }
  } else if (wType === 'dagger') {
    // Shadow Lunge (fast dash + guaranteed crit bleed!)
    audio.playSfx('dash', { rate: 1.3 });
    audio.playSfx('sword_swing', { rate: 1.4 });
    player.dashTimer = 0.20;
    player.invulnTimer = Math.max(player.invulnTimer, 0.32);
    player.dashVx = Math.cos(angle) * 14.5;
    player.dashVy = Math.sin(angle) * 14.5;
    game.slashes.push({
      x: player.x + Math.cos(angle) * 1.1, y: player.y + Math.sin(angle) * 1.1,
      angle, arc: Math.PI * 0.9, radius: 2.1, color: '#df7aff', life: 0.26, maxLife: 0.26, dir: 1,
    });
    for (const en of game.enemies) {
      if (en.hp <= 0) continue;
      const dist = Math.hypot(en.x - (player.x + Math.cos(angle) * 1.2), en.y - (player.y + Math.sin(angle) * 1.2));
      if (dist <= 2.2) {
        en.bleedTimer = 5.0;
        applyDamageToEnemy(game, en, stats.atk * 1.65, {
          forceCrit: true, knockback: 3.5, angle, element: stats.element, source: 'player',
        });
      }
    }
  } else if (wType === 'axe') {
    // Earthshatter Slam (AoE shockwave + stun!)
    audio.playSfx('heavy_swing', { rate: 0.85 });
    audio.playSfx('hit_crit', { volume: 0.7, rate: 0.75 });
    game.addShake(0.45);
    game.rings.push({ x: player.x, y: player.y, r: 0.4, maxR: 3.1, color: '#ff9d47', life: 0.38, maxLife: 0.38 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      game.spawnParticle(player.x, player.y, Math.cos(a) * 4.5, Math.sin(a) * 4.5, '#e8a258', 0.45, 4);
    }
    for (const en of game.enemies) {
      if (en.hp <= 0) continue;
      const dist = Math.hypot(en.x - player.x, en.y - player.y);
      if (dist <= 3.2) {
        en.stunTimer = Math.max(en.stunTimer, en.boss ? 0.9 : 1.9);
        applyDamageToEnemy(game, en, stats.atk * 2.2, {
          knockback: 9.5, angle: Math.atan2(en.y - player.y, en.x - player.x),
          element: stats.element, source: 'player',
        });
      }
    }
  } else if (wType === 'spear') {
    // Piercing Charge
    audio.playSfx('dash', { rate: 1.1 });
    audio.playSfx('sword_swing', { rate: 0.95 });
    player.dashTimer = 0.24;
    player.invulnTimer = Math.max(player.invulnTimer, 0.30);
    player.dashVx = Math.cos(angle) * 14.0;
    player.dashVy = Math.sin(angle) * 14.0;
    for (const en of game.enemies) {
      if (en.hp <= 0) continue;
      const dx = en.x - player.x;
      const dy = en.y - player.y;
      const proj = dx * Math.cos(angle) + dy * Math.sin(angle);
      const perp = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle));
      if (proj > -0.3 && proj < 3.8 && perp < 1.1) {
        applyDamageToEnemy(game, en, stats.atk * 2.0, {
          knockback: 6.5, angle, element: stats.element, source: 'player',
        });
      }
    }
  } else if (wType === 'bow') {
    // Fan of 5 Piercing Arrows
    audio.playSfx('bow_shoot', { rate: 1.12 });
    for (let i = -2; i <= 2; i++) {
      spawnPlayerProjectile(game, angle + i * 0.16, 1.35, true);
    }
  } else {
    // Elemental Nova (8 glowing arcane bolts!)
    audio.playSfx('magic_cast', { rate: 0.95 });
    game.rings.push({ x: player.x, y: player.y, r: 0.3, maxR: 2.6, color, life: 0.35, maxLife: 0.35 });
    for (let i = 0; i < 8; i++) {
      const a = angle + (i / 8) * Math.PI * 2;
      spawnPlayerProjectile(game, a, 1.35, true);
    }
  }

  game.spawnFloatingText(player.x, player.y - 0.85, arch.skillName + '!', color);
  return true;
}

// R Key: Companion Bond Rally or Wayfarer Lantern Flare
export function performBondOrFlare(game) {
  const { player, audio } = game;
  if (player.bondSkillCd > 0) return false;
  player.bondSkillCd = 14.0;

  audio.playSfx('level_up', { volume: 0.65, rate: 1.15 });
  game.rings.push({ x: player.x, y: player.y, r: 0.4, maxR: 4.0, color: '#ffe07d', life: 0.5, maxLife: 0.5 });

  // Grant inspiring buff + small heal
  const heal = Math.round(game.stats.maxHp * 0.18);
  player.hp = Math.min(game.stats.maxHp, player.hp + heal);
  player.buffs.push({
    id: 'rally',
    name: game.companion ? 'Sworn Rally' : 'Lantern Flare',
    timer: 10,
    duration: 10,
    atkBonus: 6 + player.level,
    spdBonus: 0.15,
    critBonus: 0.10,
  });

  if (game.companion) {
    game.companion.downedTimer = 0;
    game.companion.hp = game.companion.maxHp;
    game.companion.speechBubble = 'Together we stand!';
    game.companion.speechTimer = 2.6;
    game.spawnFloatingText(player.x, player.y - 0.9, 'Sworn Bond Rally!', '#ff9cc2');
  } else {
    game.spawnFloatingText(player.x, player.y - 0.9, 'Sunflare Burst!', '#ffe07d');
  }

  // Knockback & scorch close enemies
  for (const en of game.enemies) {
    if (en.hp <= 0) continue;
    const dist = Math.hypot(en.x - player.x, en.y - player.y);
    if (dist < 3.6) {
      en.burnTimer = 4.0;
      applyDamageToEnemy(game, en, game.stats.atk * 1.1, {
        knockback: 8.0, angle: Math.atan2(en.y - player.y, en.x - player.x),
        element: 'fire', source: 'player',
      });
    }
  }
  return true;
}

export function performDash(game, dirX, dirY) {
  const { player, stats, audio } = game;
  if (player.dashCd > 0 || player.dashTimer > 0) return false;

  let dx = dirX, dy = dirY;
  if (Math.hypot(dx, dy) < 0.05) {
    dx = Math.cos(player.aimAngle);
    dy = Math.sin(player.aimAngle);
  } else {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  }

  player.dashTimer = 0.17;
  player.dashCd = Math.max(0.55, 1.25 * stats.dashCdMult);
  player.invulnTimer = Math.max(player.invulnTimer, 0.24);
  player.dashVx = dx * 12.8;
  player.dashVy = dy * 12.8;

  audio.playSfx('dash', { volume: 0.75 });
  for (let i = 0; i < 8; i++) {
    game.spawnParticle(
      player.x, player.y + 0.2,
      -dx * (1.5 + Math.random() * 2) + (Math.random() - 0.5) * 2,
      -dy * (1.5 + Math.random() * 2) + (Math.random() - 0.5) * 2,
      player.flags.cinderDash ? '#ff8b38' : '#d8d2c0',
      0.32, 3
    );
  }
  return true;
}

function spawnPlayerProjectile(game, angle, dmgMult = 1.0, piercing = false) {
  const { player, stats } = game;
  const arch = stats.weaponArch;
  const isStaff = (player.equipment.weapon?.weaponType === 'staff');
  const elem = stats.element || (isStaff ? 'fire' : null);
  const color = isStaff ? (getElementColor(elem) || '#ff9c42') : '#f5e6ba';

  game.projectiles.push({
    friendly: true,
    x: player.x + Math.cos(angle) * 0.45,
    y: player.y + Math.sin(angle) * 0.45,
    vx: Math.cos(angle) * (arch.projSpeed || 14),
    vy: Math.sin(angle) * (arch.projSpeed || 14),
    angle,
    dmg: stats.atk * dmgMult,
    element: elem,
    color,
    kind: isStaff ? 'orb' : 'arrow',
    piercing,
    hitIds: new Set(),
    life: (arch.range || 8.5) / (arch.projSpeed || 14),
    knockback: arch.knockback || 2.5,
  });
}

export function applyDamageToEnemy(game, enemy, rawDmg, opts = {}) {
  const { player, stats, audio } = game;
  if (enemy.hp <= 0) return;

  const isCrit = opts.forceCrit || (opts.source !== 'dot' && Math.random() < stats.crit);
  const mit = 100 / (100 + enemy.def * 2.8);
  let dmg = Math.max(2, Math.round(rawDmg * mit * (isCrit ? stats.critMult : 1.0) * (0.92 + Math.random() * 0.16)));

  enemy.hp -= dmg;
  enemy.hurtFlash = 0.14;
  enemy.state = 'chase';

  // Pack-alert shout: hitting one enemy alerts nearby allies within 6 tiles so charging blindly into a camp is dangerous!
  if (opts.source === 'player') {
    for (const ally of game.enemies) {
      if (ally !== enemy && ally.hp > 0 && ally.state === 'idle' && Math.hypot(ally.x - enemy.x, ally.y - enemy.y) < 6.2) {
        ally.state = 'chase';
      }
    }
  }

  // Knockback
  if (opts.knockback && !enemy.boss) {
    const kb = opts.knockback * 0.08;
    const nx = enemy.x + Math.cos(opts.angle || 0) * kb;
    const ny = enemy.y + Math.sin(opts.angle || 0) * kb;
    if (game.world.canStandAt(nx, ny, 0.28)) {
      enemy.x = nx;
      enemy.y = ny;
    }
  }

  // Elemental & Stun procs
  if (opts.element === 'fire') enemy.burnTimer = Math.max(enemy.burnTimer, 3.5);
  if (opts.element === 'frost') enemy.chillTimer = Math.max(enemy.chillTimer, 3.2);
  if (opts.element === 'poison') enemy.poisonTimer = Math.max(enemy.poisonTimer, 4.5);
  if (opts.source === 'player' && player.flags.stunChance && Math.random() < player.flags.stunChance) {
    enemy.stunTimer = Math.max(enemy.stunTimer, enemy.boss ? 0.5 : 1.1);
  }

  // Hit-stop, sound & particles
  if (opts.source !== 'dot') {
    if (isCrit) {
      audio.playSfx('hit_crit', { volume: 0.78 });
      game.hitStop = Math.max(game.hitStop, 0.032);
      game.addShake(0.18);
    } else {
      audio.playSfx('hit_flesh', { volume: 0.72 });
    }
  }

  // Floating damage number
  const textColor = isCrit ? '#ffe159' : opts.element ? getElementColor(opts.element) : '#ffffff';
  game.spawnFloatingText(enemy.x, enemy.y - 0.55, isCrit ? `${dmg}!` : `${dmg}`, textColor, isCrit ? 1.25 : 1.0);

  for (let i = 0; i < (isCrit ? 10 : 5); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.8 + Math.random() * 3.5;
    game.spawnParticle(enemy.x, enemy.y, Math.cos(a) * sp, Math.sin(a) * sp, isCrit ? '#ffe159' : '#ff6b6b', 0.28, isCrit ? 3.5 : 2.5);
  }

  // Lifesteal
  if (opts.source === 'player' && stats.lifesteal > 0) {
    const heal = Math.max(1, Math.round(dmg * stats.lifesteal));
    player.hp = Math.min(stats.maxHp, player.hp + heal);
  }

  // Stormcaller Chain Lightning Perk on Crit!
  if (opts.source === 'player' && isCrit && player.flags.chainLightning && !opts.isChain) {
    let arcs = 0;
    for (const other of game.enemies) {
      if (other === enemy || other.hp <= 0) continue;
      if (Math.hypot(other.x - enemy.x, other.y - enemy.y) < 4.2) {
        game.bolts.push({ x1: enemy.x, y1: enemy.y, x2: other.x, y2: other.y, color: '#7be8ff', life: 0.22 });
        applyDamageToEnemy(game, other, dmg * 0.55, { source: 'player', isChain: true, element: 'arcane' });
        arcs++;
        if (arcs >= 2) break;
      }
    }
  }

  // Death!
  if (enemy.hp <= 0) {
    handleEnemyDeath(game, enemy);
  }
}

export function handleEnemyDeath(game, enemy) {
  const { player, stats, audio } = game;
  player.statsLog.enemiesSlain++;
  if (enemy.elite) {
    player.statsLog.elitesSlain = (player.statsLog.elitesSlain || 0) + 1;
    const embers = player.mode === 'ironbound' ? 8 : 5;
    addSoulEmbers(embers, false);
    game.spawnFloatingText(enemy.x, enemy.y - 0.9, `+${embers} 🔥 Embers`, '#ffad5c', 0.95);
  }
  if (enemy.boss) {
    player.statsLog.bossesSlain++;
    game.killedUniqueIds.add(enemy.id);
    const embers = (player.mode === 'ironbound' ? 28 : 18) + enemy.tier * 4;
    addSoulEmbers(embers, false);
    if (game.world.mode === 'dungeon' && game.world.dungeon?.entranceObj) {
      game.world.clearedPoiIds.add(game.world.dungeon.entranceObj.id);
      player.statsLog.dungeonsCleared++;
    } else {
      game.world.markPoiClearedAt(enemy.homeX, enemy.homeY);
    }
    game.addShake(0.45);
    audio.playSfx('level_up', { volume: 0.85, rate: 0.92 });
    game.notify(`Victory! Defeated ${enemy.name}! (+${embers} 🔥 Soul Embers)`, 'boss');
  }

  // Burst particles
  for (let i = 0; i < (enemy.boss ? 28 : enemy.elite ? 18 : 12); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.5 + Math.random() * (enemy.boss ? 6 : 3.8);
    game.spawnParticle(enemy.x, enemy.y, Math.cos(a) * sp, Math.sin(a) * sp, enemy.boss ? '#ffd059' : enemy.elite ? '#d47aff' : enemy.color || '#d95763', 0.5, enemy.boss ? 4.5 : 3);
  }

  // Experience & Level Up check
  const xpGain = Math.round(enemy.xp * (1 + stats.xpMult));
  game.grantXp(xpGain);

  // Executioner Momentum kill heal
  if (player.flags.killHeal) {
    player.hp = Math.min(stats.maxHp, player.hp + player.flags.killHeal);
    player.buffs.push({ id: 'momentum', name: 'Momentum', timer: 3.5, duration: 3.5, spdBonus: 0.2 });
  }

  // Companion gains affinity when fighting together!
  if (game.companion && game.relationships[game.companion.id]) {
    const rel = game.relationships[game.companion.id];
    rel.affinity = Math.min(100, (rel.affinity || 0) + (enemy.boss ? 8 : enemy.elite ? 2 : 0.4));
  }

  // Loot Drops!
  const rng = new SeededRandom(`${enemy.id}_${Date.now()}`);
  const drops = generateLootDrops(
    rng,
    enemy.x,
    enemy.y,
    enemy.tier + (enemy.elite ? 1 : 0),
    enemy.boss,
    enemy.elite,
    enemy.loot,
    stats.luck + (enemy.elite ? 0.35 : 0)
  );
  for (const d of drops) {
    if (d.kind === 'gold') d.amount = Math.round(d.amount * (1 + stats.goldFind));
    game.lootDrops.push(d);
  }

  // Quest event hook
  game.quests.onEvent('kill', { enemyId: enemy.enemyId, boss: enemy.boss }, player, game.relationships, game.notify, game.world);
}

export function applyDamageToPlayer(game, rawDmg, attacker = null, element = null) {
  const { player, stats, audio } = game;
  if (player.invulnTimer > 0 || player.hp <= 0) {
    // Skillful Perfect Dodge Counterstrike! (+18 Mana + Huge Counterstrike!)
    if (player.dashTimer > 0 && player.counterBuffTimer <= 0) {
      player.counterBuffTimer = 3.5;
      player.mana = Math.min(stats.maxMana, player.mana + 18);
      player.statsLog.perfectDodges = (player.statsLog.perfectDodges || 0) + 1;
      audio.playSfx('magic_cast', { volume: 0.55, rate: 1.45 });
      game.hitStop = Math.max(game.hitStop, 0.04);
      game.spawnFloatingText(player.x, player.y - 0.85, 'PERFECT DODGE! +18 MP', '#7be8ff', 1.15);
    }
    return;
  }

  // Shield Block roll! (Parries 75% of the hit instead of full zero so shields feel gritty & tactical!)
  let blocked = false;
  if (stats.block > 0 && Math.random() < stats.block) {
    blocked = true;
    audio.playSfx('shield_block', { volume: 0.85 });
    if (stats.thorns > 0 && attacker) {
      applyDamageToEnemy(game, attacker, rawDmg * stats.thorns, { source: 'dot' });
    }
  }

  // Nighttime Enrage bonus (+28% enemy damage in dark wilds!)
  const nightMult = game.isNightDanger() ? 1.28 : 1.0;

  // Diminishing-returns Armor Formula: armor cuts damage significantly, but hits ALWAYS hurt!
  const mitigation = 100 / (100 + stats.def * 2.7);
  const blockMult = blocked ? 0.30 : 1.0;
  const dmg = Math.max(blocked ? 2 : 5, Math.round(rawDmg * nightMult * mitigation * blockMult));

  player.hp = Math.max(0, player.hp - dmg);
  player.invulnTimer = blocked ? 0.18 : 0.22;
  player.hurtFlash = 0.25;
  player.combatTimer = 7.5;
  player.lastHitBy = {
    name: attacker?.name || 'Wilderness Hazard',
    boss: !!attacker?.boss,
    elite: !!attacker?.elite,
    tier: attacker?.tier || game.world.getDangerTier(player.x, player.y),
    element: element || attacker?.element || null,
    atNight: game.isNightDanger(),
  };

  // Vampiric Elite lifesteal
  if (attacker?.lifesteal && attacker.hp > 0) {
    const drain = Math.max(3, Math.round(dmg * attacker.lifesteal));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + drain);
    game.spawnFloatingText(attacker.x, attacker.y - 0.6, `+${drain}`, '#ff70a6', 0.85);
  }

  if (blocked) {
    game.spawnFloatingText(player.x, player.y - 0.72, `BLOCKED (-${dmg})`, '#a8e4ff', 1.0);
  } else {
    audio.playSfx('hit_flesh', { volume: 0.88, rate: 0.85 });
    game.addShake(Math.min(0.45, 0.18 + (dmg / Math.max(40, stats.maxHp)) * 0.55));
    game.spawnFloatingText(player.x, player.y - 0.65, `-${dmg}`, '#ff4d63', 1.15);
  }

  // Elemental hazard debuffs on non-blocked hits!
  if (!blocked && element === 'frost') {
    player.buffs = player.buffs.filter((b) => b.id !== 'chilled');
    player.buffs.push({ id: 'chilled', name: 'Chilled', timer: 2.5, duration: 2.5, spdBonus: -0.22 });
    game.refreshStats();
  } else if (!blocked && (element === 'fire' || element === 'poison')) {
    player.buffs = player.buffs.filter((b) => b.id !== 'afflicted');
    player.buffs.push({ id: 'afflicted', name: element === 'fire' ? 'Burning' : 'Poisoned', timer: 3.0, duration: 3.0, dot: 3 + (attacker?.tier || 1) * 2 });
  }

  if (!blocked && stats.thorns > 0 && attacker) {
    applyDamageToEnemy(game, attacker, dmg * stats.thorns, { source: 'dot' });
  }
  if (player.flags.frostGuard) {
    for (const en of game.enemies) {
      if (en.hp > 0 && Math.hypot(en.x - player.x, en.y - player.y) < 3.0) {
        en.chillTimer = 4.0;
        applyDamageToEnemy(game, en, 8 + player.level * 2, { source: 'dot', element: 'frost' });
      }
    }
  }

  if (player.hp <= 0) {
    game.onPlayerDefeated();
  }
}

export function updateCombatEntities(game, dt) {
  const { player, world } = game;

  // 1. Update Enemies & Bosses
  let inActiveFight = false;
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const en = game.enemies[i];
    if (en.hp <= 0) {
      game.enemies.splice(i, 1);
      continue;
    }

    en.animTime += dt;
    if (en.hurtFlash > 0) en.hurtFlash -= dt;
    if (en.attackCd > 0) en.attackCd -= dt;
    if (en.stunTimer > 0) { en.stunTimer -= dt; continue; }

    // Status Effects DoT
    en.statusTick += dt;
    if (en.burnTimer > 0) en.burnTimer -= dt;
    if (en.poisonTimer > 0) en.poisonTimer -= dt;
    if (en.bleedTimer > 0) en.bleedTimer -= dt;
    if (en.chillTimer > 0) en.chillTimer -= dt;

    if (en.statusTick >= 0.7) {
      en.statusTick = 0;
      if (en.burnTimer > 0) applyDamageToEnemy(game, en, 5 + en.tier * 2, { source: 'dot', element: 'fire' });
      if (en.poisonTimer > 0 && en.hp > 0) applyDamageToEnemy(game, en, 4 + en.tier * 2, { source: 'dot', element: 'poison' });
      if (en.bleedTimer > 0 && en.hp > 0) applyDamageToEnemy(game, en, 6 + en.tier * 2, { source: 'dot' });
      if (en.hp <= 0) continue;
    }

    // Choose target: Player or active Companion (whichever is closer!)
    let target = player;
    let dist = Math.hypot(player.x - en.x, player.y - en.y);
    if (game.companion && game.companion.downedTimer <= 0) {
      const cd = Math.hypot(game.companion.x - en.x, game.companion.y - en.y);
      if (cd < dist * 0.85) {
        target = game.companion;
        dist = cd;
      }
    }

    const isNight = game.isNightDanger();
    const aggroRange = (en.boss ? 13.5 : 10.5) + (isNight ? 3.0 : 0);
    if (dist < aggroRange) inActiveFight = true;

    const nightSpd = isNight ? 1.20 : 1.0;
    const bossEnrageSpd = (en.boss && en.bossPhase >= 2) ? 1.22 : 1.0;
    const speedMult = (en.chillTimer > 0 ? 0.60 : 1.0) * nightSpd * bossEnrageSpd;

    // Boss Phase 2 Enrage at 50% HP!
    if (en.boss && en.bossPhase === 1 && en.hp <= en.maxHp * 0.5) {
      en.bossPhase = 2;
      game.addShake(0.45);
      game.audio.playSfx('heavy_swing', { rate: 0.72, volume: 0.9 });
      game.rings.push({ x: en.x, y: en.y, r: 0.5, maxR: 4.5, color: '#ff4f4f', life: 0.55, maxLife: 0.55 });
      game.spawnFloatingText(en.x, en.y - 1.1, 'PHASE 2: ENRAGED!', '#ff6147', 1.3);
      if (!en.bossSummoned && en.summonId && game.enemies.length < 28) {
        en.bossSummoned = true;
        for (let s = 0; s < 2; s++) {
          const sx = en.x + (s === 0 ? -1.6 : 1.6);
          const sy = en.y + 0.8;
          if (world.canStandAt(sx, sy, 0.3)) {
            const minion = spawnEnemy({ id: `summon_${en.id}_${s}_${Date.now()}`, enemyId: en.summonId, tx: sx, ty: sy, tier: en.tier, noElite: true }, s + 3);
            minion._chunkKey = en._chunkKey;
            game.enemies.push(minion);
          }
        }
      }
    }

    if (en.state === 'windup') {
      en.stateTimer -= dt;
      if (en.stateTimer <= 0) {
        // Execute telegraphed attack!
        const dx = en.windupTargetX - en.x;
        const dy = en.windupTargetY - en.y;
        const a = Math.atan2(dy, dx);
        if (en.windupMode === 'radial') {
          // Boss Radial Spiral Volley!
          en.bossSpecialCd = en.bossPhase >= 2 ? 3.2 : 4.4;
          const bolts = en.bossPhase >= 2 ? 12 : 8;
          for (let b = 0; b < bolts; b++) {
            const ba = a + (b / bolts) * Math.PI * 2;
            game.projectiles.push({
              friendly: false, x: en.x, y: en.y,
              vx: Math.cos(ba) * (en.bossPhase >= 2 ? 9.2 : 8.0), vy: Math.sin(ba) * (en.bossPhase >= 2 ? 9.2 : 8.0),
              angle: ba, dmg: en.atk * 0.95, color: en.projColor, kind: 'orb', life: 1.6, attacker: en, element: en.element,
            });
          }
          game.audio.playSfx('magic_cast', { volume: 0.6, rate: 0.8 });
        } else if (en.windupMode === 'slam') {
          // Boss / Heavy Ground-Slam AoE Shockwave!
          en.bossSpecialCd = en.bossPhase >= 2 ? 3.0 : 4.2;
          const slamR = 2.75;
          game.addShake(0.35);
          game.audio.playSfx('heavy_swing', { rate: 0.78, volume: 0.8 });
          game.rings.push({ x: en.x, y: en.y, r: 0.3, maxR: slamR, color: '#ff5c47', life: 0.35, maxLife: 0.35 });
          if (Math.hypot(player.x - en.x, player.y - en.y) <= slamR + 0.35) {
            applyDamageToPlayer(game, en.atk * 1.35, en, en.element);
          }
        } else if (en.ai === 'ranged') {
          const shots = en.elite ? 3 : 1;
          for (let s = 0; s < shots; s++) {
            const spread = shots === 1 ? 0 : (s - 1) * 0.22;
            game.projectiles.push({
              friendly: false, x: en.x, y: en.y,
              vx: Math.cos(a + spread) * 11.2, vy: Math.sin(a + spread) * 11.2,
              angle: a + spread, dmg: en.atk, color: en.projColor, kind: 'orb', life: 1.5, attacker: en, element: en.element,
            });
          }
        } else {
          // Melee strike or fast predatory lunge!
          if (en.ai === 'lunge' || en.boss) {
            const lx = en.x + Math.cos(a) * (en.boss ? 1.35 : 1.1);
            const ly = en.y + Math.sin(a) * (en.boss ? 1.35 : 1.1);
            if (world.canStandAt(lx, ly, 0.3)) { en.x = lx; en.y = ly; }
          }
          const hitDist = Math.hypot(target.x - en.x, target.y - en.y);
          if (hitDist <= en.range + 0.68 * en.scale) {
            if (target === player) {
              applyDamageToPlayer(game, en.atk * (en.ai === 'heavy' ? 1.25 : 1.05), en, en.element);
            } else {
              target.hp = Math.max(0, target.hp - Math.max(4, Math.round(en.atk * 0.9)));
              target.hurtFlash = 0.2;
              if (target.hp <= 0) {
                target.downedTimer = 16;
                target.speechBubble = 'I need a moment...';
                target.speechTimer = 2.5;
              }
            }
          }
        }
        const baseCd = en.ai === 'heavy' ? 1.1 : en.boss ? (en.bossPhase >= 2 ? 0.65 : 0.85) : 0.72;
        en.attackCd = baseCd * (en.cdMult || 1.0);
        en.state = 'chase';
      }
      continue;
    }

    if (en.boss && en.bossSpecialCd > 0) en.bossSpecialCd -= dt;

    if (dist < aggroRange || en.state === 'chase') {
      // Stop chasing only if pulled far beyond leash distance
      if (dist > 17 && !en.boss) { en.state = 'idle'; continue; }
      const dx = target.x - en.x;
      const dy = target.y - en.y;
      en.flipX = dx < -0.08;

      if (en.attackCd <= 0 && (dist <= en.range || (en.boss && en.bossSpecialCd <= 0 && dist < 9.5))) {
        en.state = 'windup';
        if (en.boss && en.bossSpecialCd <= 0) {
          en.windupMode = dist < 3.4 && Math.random() < 0.55 ? 'slam' : 'radial';
          en.windupDuration = en.bossPhase >= 2 ? 0.50 : 0.62;
        } else {
          en.windupMode = 'melee';
          en.windupDuration = en.ai === 'heavy' ? 0.50 : en.ai === 'lunge' ? 0.28 : en.boss ? 0.42 : 0.32;
        }
        en.stateTimer = en.windupDuration;
        en.windupTargetX = target.x;
        en.windupTargetY = target.y;
      } else {
        // Move toward target (or kite if ranged and too close)
        let dir = 1;
        if (en.ai === 'ranged' && dist < 3.2) dir = -0.8;
        else if (en.ai === 'ranged' && dist < en.range * 0.85) dir = 0;

        if (dir !== 0 && dist > 0.45) {
          const step = en.spd * speedMult * dt * dir;
          const mx = (dx / dist) * step;
          const my = (dy / dist) * step;
          if (world.canStandAt(en.x + mx, en.y, 0.28)) en.x += mx;
          if (world.canStandAt(en.x, en.y + my, 0.28)) en.y += my;
        }
      }
    } else {
      // Gentle idle patrol around home point
      en.stateTimer -= dt;
      if (en.stateTimer <= 0) {
        en.stateTimer = 2.0 + Math.random() * 2.5;
        const a = Math.random() * Math.PI * 2;
        en.vx = Math.cos(a) * en.spd * 0.35;
        en.vy = Math.sin(a) * en.spd * 0.35;
      }
      if (Math.hypot(en.x - en.homeX, en.y - en.homeY) > 4.5) {
        en.vx = (en.homeX - en.x) * 0.5;
        en.vy = (en.homeY - en.y) * 0.5;
      }
      const nx = en.x + en.vx * dt;
      const ny = en.y + en.vy * dt;
      if (world.canStandAt(nx, en.y, 0.28)) en.x = nx;
      if (world.canStandAt(en.x, ny, 0.28)) en.y = ny;
      if (Math.abs(en.vx) > 0.1) en.flipX = en.vx < 0;
    }
  }

  // Trigger combat music smoothly if fighting a Boss or multiple aggro foes
  game.inCombat = inActiveFight || player.combatTimer > 0;
  game.bossNearby = game.enemies.some((e) => e.boss && Math.hypot(e.x - player.x, e.y - player.y) < 10.5);

  // 2. Update Companion AI!
  if (game.companion) {
    updateCompanion(game, game.companion, dt);
  }

  // 3. Update Projectiles
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const pr = game.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.life <= 0 || world.isSolid(pr.x, pr.y)) {
      for (let k = 0; k < 4; k++) {
        game.spawnParticle(pr.x, pr.y, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, pr.color, 0.2, 2.5);
      }
      game.projectiles.splice(i, 1);
      continue;
    }

    if (pr.friendly) {
      let hit = false;
      for (const en of game.enemies) {
        if (en.hp <= 0 || pr.hitIds.has(en.id)) continue;
        if (Math.hypot(en.x - pr.x, en.y - pr.y) < 0.58 * en.scale) {
          pr.hitIds.add(en.id);
          applyDamageToEnemy(game, en, pr.dmg, {
            knockback: pr.knockback, angle: pr.angle, element: pr.element, source: pr.fromCompanion ? 'companion' : 'player',
          });
          hit = true;
          if (!pr.piercing) break;
        }
      }
      if (hit && !pr.piercing) {
        game.projectiles.splice(i, 1);
      }
    } else {
      if (Math.hypot(player.x - pr.x, player.y - pr.y) < 0.45) {
        applyDamageToPlayer(game, pr.dmg, pr.attacker, pr.element);
        game.projectiles.splice(i, 1);
      }
    }
  }

  // 4. Cinder Dash ember wake damage
  if (player.dashTimer > 0 && player.flags.cinderDash) {
    for (const en of game.enemies) {
      if (en.hp > 0 && Math.hypot(en.x - player.x, en.y - player.y) < 1.3 && en.burnTimer < 2.8) {
        en.burnTimer = 3.5;
        applyDamageToEnemy(game, en, 8 + player.level * 2, { source: 'dot', element: 'fire' });
      }
    }
  }
}

function updateCompanion(game, comp, dt) {
  const { player, world, stats } = game;
  if (comp.hurtFlash > 0) comp.hurtFlash -= dt;
  if (comp.swingTimer > 0) comp.swingTimer -= dt;
  if (comp.attackCd > 0) comp.attackCd -= dt;
  if (comp.speechTimer > 0) comp.speechTimer -= dt;

  // Recover if downed
  if (comp.downedTimer > 0) {
    comp.downedTimer -= dt;
    if (comp.downedTimer <= 0) {
      comp.hp = Math.round(comp.maxHp * 0.6);
      comp.speechBubble = 'Back in the fight!';
      comp.speechTimer = 2.0;
    }
    return;
  }

  // Slowly regenerate out of combat
  if (!game.inCombat && comp.hp < comp.maxHp) {
    comp.hp = Math.min(comp.maxHp, comp.hp + comp.maxHp * 0.08 * dt);
  }

  // Teleport closer if player fast-traveled or got far away
  const distToPlayer = Math.hypot(player.x - comp.x, player.y - comp.y);
  if (distToPlayer > 14) {
    comp.x = player.x - 0.8;
    comp.y = player.y + 0.5;
  }

  // Find nearest enemy within 8 tiles of player
  let nearest = null;
  let bestD = 8.5;
  for (const en of game.enemies) {
    if (en.hp <= 0) continue;
    const d = Math.hypot(en.x - player.x, en.y - player.y);
    if (d < bestD) {
      bestD = d;
      nearest = en;
    }
  }

  const powerMult = 1 + stats.companionPower;
  const atk = Math.round(comp.atk * powerMult);

  if (nearest && distToPlayer < 10) {
    const dx = nearest.x - comp.x;
    const dy = nearest.y - comp.y;
    const d = Math.hypot(dx, dy);
    comp.flipX = dx < 0;
    const desiredRange = comp.combatStyle === 'melee' ? 1.35 : 5.2;

    if (d <= desiredRange && comp.attackCd <= 0) {
      comp.attackCd = comp.combatStyle === 'melee' ? 0.85 : 1.05;
      comp.swingTimer = 0.22;
      const a = Math.atan2(dy, dx);
      if (comp.combatStyle === 'melee') {
        game.slashes.push({ x: comp.x, y: comp.y, angle: a, arc: 1.4, radius: 1.4, color: '#9ee8ff', life: 0.16, maxLife: 0.16, dir: 1 });
        applyDamageToEnemy(game, nearest, atk, { knockback: 3.0, angle: a, source: 'companion' });
      } else {
        game.projectiles.push({
          friendly: true, fromCompanion: true, x: comp.x, y: comp.y,
          vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, angle: a,
          dmg: atk, color: comp.combatStyle === 'mage' ? '#7be3ff' : '#f0dda8',
          kind: comp.combatStyle === 'mage' ? 'orb' : 'arrow',
          element: comp.combatStyle === 'mage' ? 'frost' : null,
          hitIds: new Set(), life: 0.85, knockback: 2.0,
        });
      }
    } else if (d > desiredRange * 0.85) {
      const step = comp.spd * dt;
      const mx = (dx / d) * step;
      const my = (dy / d) * step;
      if (world.canStandAt(comp.x + mx, comp.y, 0.25)) comp.x += mx;
      if (world.canStandAt(comp.x, comp.y + my, 0.25)) comp.y += my;
      comp.walkAnim += dt * 9;
    }
  } else if (distToPlayer > 1.8) {
    // Follow player warmly
    const dx = player.x - comp.x;
    const dy = player.y - comp.y;
    const step = Math.min(distToPlayer - 1.4, comp.spd * (distToPlayer > 5 ? 1.35 : 1.0) * dt);
    const mx = (dx / distToPlayer) * step;
    const my = (dy / distToPlayer) * step;
    if (world.canStandAt(comp.x + mx, comp.y, 0.25)) comp.x += mx;
    if (world.canStandAt(comp.x, comp.y + my, 0.25)) comp.y += my;
    comp.flipX = dx < -0.1;
    comp.walkAnim += dt * 8;
  }
}

export function getElementColor(el) {
  if (el === 'fire') return '#ff8f3d';
  if (el === 'frost') return '#7ee6ff';
  if (el === 'poison') return '#76f073';
  if (el === 'arcane') return '#d482ff';
  return null;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
