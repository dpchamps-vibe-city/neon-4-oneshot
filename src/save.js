// LocalStorage Persistence, Auto-Save, Ironbound Hall of Chronicles & JSON Export/Import

const SAVE_KEY = 'everwild_rpg_save_v1';
const CHRONICLE_KEY = 'everwild_rpg_chronicles_v1';
const META_KEY = 'everwild_rpg_meta_v1';

export function loadMetaProgress() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { embers: 0, deaths: 0, upgrades: {} };
    const parsed = JSON.parse(raw);
    return {
      embers: Math.max(0, Number(parsed.embers) || 0),
      deaths: Math.max(0, Number(parsed.deaths) || 0),
      upgrades: parsed.upgrades || {},
    };
  } catch {
    return { embers: 0, deaths: 0, upgrades: {} };
  }
}

export function saveMetaProgress(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {}
}

export function addSoulEmbers(amount, countDeath = false) {
  const meta = loadMetaProgress();
  meta.embers += Math.max(0, Math.round(amount));
  if (countDeath) meta.deaths++;
  saveMetaProgress(meta);
  return meta;
}

export function saveGameState(game) {
  try {
    const payload = {
      version: 1,
      savedAt: Date.now(),
      seedStr: game.world.seedStr,
      dayTime: game.dayTime,
      weather: game.weather,
      player: game.player,
      relationships: game.relationships,
      quests: {
        quests: game.quests.quests,
        completedIds: game.quests.completedIds,
        trackedQuestId: game.quests.trackedQuestId,
      },
      worldMeta: {
        discoveredWaystones: game.world.discoveredWaystones,
        modifiedObjects: Array.from(game.world.modifiedObjects.entries()),
        clearedPoiIds: Array.from(game.world.clearedPoiIds),
        killedUniqueIds: Array.from(game.killedUniqueIds),
        overworldReturn: game.world.overworldReturn,
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.warn('Save failed:', err);
    return false;
  }
}

export function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !data.player) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearGameState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
}

export function hasSavedGame() {
  return !!loadGameState();
}

export function recordChronicleEntry(player, seedStr, cause = 'Fallen in Battle') {
  try {
    const list = loadChronicles();
    const score =
      player.level * 120 +
      player.statsLog.enemiesSlain * 15 +
      player.statsLog.bossesSlain * 220 +
      player.statsLog.waystonesPurified * 180 +
      player.statsLog.questsCompleted * 100;
    list.unshift({
      name: player.name,
      className: player.className,
      mode: player.mode,
      level: player.level,
      score,
      enemiesSlain: player.statsLog.enemiesSlain,
      bossesSlain: player.statsLog.bossesSlain,
      waystones: player.statsLog.waystonesPurified,
      seedStr,
      cause,
      date: new Date().toLocaleDateString(),
    });
    localStorage.setItem(CHRONICLE_KEY, JSON.stringify(list.slice(0, 20)));
    return score;
  } catch {
    return 0;
  }
}

export function loadChronicles() {
  try {
    return JSON.parse(localStorage.getItem(CHRONICLE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function exportSaveString() {
  return localStorage.getItem(SAVE_KEY) || '';
}

export function importSaveString(jsonStr) {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || !parsed.player || !parsed.seedStr) throw new Error('Invalid save file');
  localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
  return parsed;
}
