import { AchievementId, CubeSkinId, LevelId, LevelItem, ShipSkinId } from './types';

const KEYS = {
  bestProgress: 'free_dash_best_progress',
  bestLevel2: 'free_dash_best_level2',
  totalAttempts: 'free_dash_total_attempts',
  muted: 'free_dash_muted',
  customLevel: 'free_dash_custom_level_v1',
  customLevelName: 'free_dash_custom_level_name_v1',
  achievements: 'free_dash_achievements_v1',
  practiceCleared: 'free_dash_practice_cleared_v1',
  cubeSkin: 'free_dash_cube_skin_v1',
  shipSkin: 'free_dash_ship_skin_v1',
};

export interface SavedStats {
  bestByLevel: Record<LevelId, number>;
  totalAttempts: number;
  muted: boolean;
  unlockedAchievements: AchievementId[];
  practiceCleared: Record<LevelId, boolean>;
  cubeSkin: CubeSkinId;
  shipSkin: ShipSkinId;
}

function clampPct(v: number) {
  return Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 0;
}

const VALID_CUBE_SKINS: CubeSkinId[] = ['classic', 'cyber', 'crimson', 'emerald'];
const VALID_SHIP_SKINS: ShipSkinId[] = ['classic', 'rocket', 'comet', 'shark'];

export function loadStats(): SavedStats {
  try {
    const b1 = Number(localStorage.getItem(KEYS.bestProgress) || '0');
    const b2 = Number(localStorage.getItem(KEYS.bestLevel2) || '0');
    const attempts = Number(localStorage.getItem(KEYS.totalAttempts) || '0');
    const muted = localStorage.getItem(KEYS.muted) === '1';

    let unlockedAchievements: AchievementId[] = [];
    const rawAch = localStorage.getItem(KEYS.achievements);
    if (rawAch) {
      const parsed = JSON.parse(rawAch);
      if (Array.isArray(parsed)) unlockedAchievements = parsed;
    }

    let practiceCleared: Record<LevelId, boolean> = { level1: false, level2: false };
    const rawPc = localStorage.getItem(KEYS.practiceCleared);
    if (rawPc) {
      const parsed = JSON.parse(rawPc);
      if (parsed && typeof parsed === 'object') {
        practiceCleared = {
          level1: Boolean(parsed.level1),
          level2: Boolean(parsed.level2),
        };
      }
    }

    const rawCube = localStorage.getItem(KEYS.cubeSkin) as CubeSkinId;
    const rawShip = localStorage.getItem(KEYS.shipSkin) as ShipSkinId;

    return {
      bestByLevel: {
        level1: clampPct(b1),
        level2: clampPct(b2),
      },
      totalAttempts: Number.isFinite(attempts) ? Math.max(0, Math.round(attempts)) : 0,
      muted,
      unlockedAchievements,
      practiceCleared,
      cubeSkin: VALID_CUBE_SKINS.includes(rawCube) ? rawCube : 'classic',
      shipSkin: VALID_SHIP_SKINS.includes(rawShip) ? rawShip : 'classic',
    };
  } catch {
    return {
      bestByLevel: { level1: 0, level2: 0 },
      totalAttempts: 0,
      muted: false,
      unlockedAchievements: [],
      practiceCleared: { level1: false, level2: false },
      cubeSkin: 'classic',
      shipSkin: 'classic',
    };
  }
}

export function saveBestProgress(levelId: LevelId, progress: number) {
  try {
    const key = levelId === 'level2' ? KEYS.bestLevel2 : KEYS.bestProgress;
    const current = Number(localStorage.getItem(key) || '0');
    const clamped = clampPct(progress);
    if (clamped > current) {
      localStorage.setItem(key, String(clamped));
    }
  } catch {
    // ignore
  }
}

export function saveTotalAttempts(attempts: number) {
  try {
    localStorage.setItem(KEYS.totalAttempts, String(Math.max(0, Math.round(attempts))));
  } catch {
    // ignore
  }
}

export function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(KEYS.muted, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function saveAchievements(
  unlocked: AchievementId[],
  practiceCleared: Record<LevelId, boolean>
) {
  try {
    localStorage.setItem(KEYS.achievements, JSON.stringify(unlocked));
    localStorage.setItem(KEYS.practiceCleared, JSON.stringify(practiceCleared));
  } catch {
    // ignore
  }
}

export function saveCubeSkin(skin: CubeSkinId) {
  try {
    localStorage.setItem(KEYS.cubeSkin, skin);
  } catch {
    // ignore
  }
}

export function saveShipSkin(skin: ShipSkinId) {
  try {
    localStorage.setItem(KEYS.shipSkin, skin);
  } catch {
    // ignore
  }
}

export function saveCustomLevel(items: LevelItem[], name = 'Мой уровень') {
  try {
    localStorage.setItem(KEYS.customLevel, JSON.stringify(items));
    localStorage.setItem(KEYS.customLevelName, name);
    return true;
  } catch {
    return false;
  }
}

export function loadCustomLevel(): { items: LevelItem[]; name: string } | null {
  try {
    const raw = localStorage.getItem(KEYS.customLevel);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(
      (it): it is LevelItem =>
        it && typeof it.kind === 'string' && typeof it.x === 'number' && typeof it.y === 'number'
    );
    const name = localStorage.getItem(KEYS.customLevelName) || 'Мой уровень';
    return { items: valid, name };
  } catch {
    return null;
  }
}

export function createStarterCustomLevel(): LevelItem[] {
  return [
    { kind: 'spike', x: 10, y: 0, w: 1, h: 1 },
    { kind: 'block', x: 15, y: 0, w: 3, h: 1 },
    { kind: 'spike', x: 19, y: 0, w: 1, h: 1 },
    { kind: 'pad', x: 24, y: 0, w: 1, h: 1 },
    { kind: 'block', x: 27, y: 0, w: 4, h: 2 },
    { kind: 'portalShip', x: 35, y: 0, w: 1, h: 9 },
    { kind: 'block', x: 43, y: 0, w: 2, h: 2 },
    { kind: 'spike', x: 43, y: 2, w: 1, h: 1 },
    { kind: 'block', x: 50, y: 6, w: 2, h: 3 },
    { kind: 'portalGravityInvert', x: 56, y: 0, w: 1, h: 9 },
    { kind: 'block', x: 64, y: 0, w: 2, h: 3 },
    { kind: 'portalGravityNormal', x: 70, y: 0, w: 1, h: 9 },
    { kind: 'portalCube', x: 76, y: 0, w: 1, h: 9 },
    { kind: 'spike', x: 84, y: 0, w: 1, h: 1, finale: true },
    { kind: 'spike', x: 85, y: 0, w: 1, h: 1, finale: true },
    { kind: 'finish', x: 94, y: 0, w: 1.5, h: 9 },
  ];
}
