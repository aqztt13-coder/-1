import { ACHIEVEMENTS_LIST, INITIAL_MODES_META } from '../data/puzzles';
import { TOTAL_JOURNEY_STAGES } from '../data/extendedPuzzlesData';
import {
  AchievementBadge,
  AvatarFrameId,
  GameModeId,
  PlayerState,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'abqari_alkalimat_player_v2';
export const SAVE_BACKUP_KEY = 'abqari_alkalimat_player_backup_v2';
export const LEGACY_STORAGE_KEY = 'abqari_alkalimat_player_v1';

export const MAX_COINS = 9_999_999;
export const MAX_BOOSTER_QTY = 9_999;
export const MAX_DAILY_REWARDED_ADS = 20;
export const REWARDED_AD_COINS = 50;
export const DAILY_WORD_REWARD_COINS = 35;

export const SHOP_BOOSTER_CATALOG: Record<
  'hints' | 'reveals' | 'streakFreezes',
  { cost: number; qty: number }
> = {
  hints: { cost: 35, qty: 3 },
  reveals: { cost: 65, qty: 2 },
  streakFreezes: { cost: 80, qty: 1 },
};

export const SHOP_FRAME_COSTS: Record<AvatarFrameId, number> = {
  gold: 0,
  emerald: 120,
  violet: 180,
};

export const DAILY_MISSIONS_CATALOG: Record<
  'mission-daily-word' | 'mission-streak-10' | 'mission-no-hint-3',
  { target: number; rewardCoins: number }
> = {
  'mission-daily-word': { target: 1, rewardCoins: 30 },
  'mission-streak-10': { target: 10, rewardCoins: 45 },
  'mission-no-hint-3': { target: 3, rewardCoins: 60 },
};

const VALID_FRAMES = new Set<AvatarFrameId>(['gold', 'emerald', 'violet']);
const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS_LIST.map((a) => a.id));
const VALID_MISSION_IDS = new Set<string>(Object.keys(DAILY_MISSIONS_CATALOG));
const MODE_META_BY_ID = new Map(INITIAL_MODES_META.map((m) => [m.id, m]));
const STAGE_ID_REGEX = /^stage-([1-9]\d{0,3})$/;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const INTEGRITY_DOMAIN = 'abqari-alkalimat-save-v2';

export function sanitizePlayerName(raw: unknown, fallback = 'سارة المنصور'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    // Remove ASCII C0/C1 control characters and Unicode bidi/zero-width override chars
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    // Strip angle brackets to keep plain text safe across contexts
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return fallback;
  const bounded = Array.from(cleaned).slice(0, 28).join('').trim();
  return bounded || fallback;
}

export function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const intVal = Math.trunc(value);
  if (intVal < min) return min;
  if (intVal > max) return max;
  return intVal;
}

export function isValidStageId(stageId: unknown): stageId is string {
  if (typeof stageId !== 'string') return false;
  if (stageId === 'daily-challenge') return true;
  const match = STAGE_ID_REGEX.exec(stageId);
  if (!match) return false;
  const num = Number(match[1]);
  return Number.isInteger(num) && num >= 1 && num <= TOTAL_JOURNEY_STAGES;
}

function sanitizeDateKey(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!DATE_KEY_REGEX.test(trimmed)) return '';
  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) return '';
  return trimmed;
}

function sanitizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizePlayerState(
  raw: unknown,
  defaultState: PlayerState
): PlayerState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...defaultState };
  }

  const src = raw as Record<string, unknown>;

  const rawModeProgress =
    src.modeProgress && typeof src.modeProgress === 'object' && !Array.isArray(src.modeProgress)
      ? (src.modeProgress as Record<string, unknown>)
      : {};

  const modeProgress = { ...defaultState.modeProgress } as Record<GameModeId, number>;
  for (const meta of INITIAL_MODES_META) {
    const val = Object.prototype.hasOwnProperty.call(rawModeProgress, meta.id)
      ? rawModeProgress[meta.id]
      : undefined;
    modeProgress[meta.id] = clampInt(val, 0, meta.total, defaultState.modeProgress[meta.id] ?? 0);
  }

  const rawBoosters =
    src.boosters && typeof src.boosters === 'object' && !Array.isArray(src.boosters)
      ? (src.boosters as Record<string, unknown>)
      : {};

  const boosters = {
    hints: clampInt(rawBoosters.hints, 0, MAX_BOOSTER_QTY, defaultState.boosters.hints),
    reveals: clampInt(rawBoosters.reveals, 0, MAX_BOOSTER_QTY, defaultState.boosters.reveals),
    streakFreezes: clampInt(
      rawBoosters.streakFreezes,
      0,
      MAX_BOOSTER_QTY,
      defaultState.boosters.streakFreezes
    ),
  };

  const completedSet = new Set<string>();
  if (Array.isArray(src.completedStageIds)) {
    for (const item of src.completedStageIds) {
      if (isValidStageId(item) && item !== 'daily-challenge') {
        completedSet.add(item);
      }
    }
  } else {
    defaultState.completedStageIds.forEach((id) => completedSet.add(id));
  }

  const stageStars: Record<string, number> = {};
  if (src.stageStars && typeof src.stageStars === 'object' && !Array.isArray(src.stageStars)) {
    for (const [key, val] of Object.entries(src.stageStars as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (isValidStageId(key)) {
        stageStars[key] = clampInt(val, 1, 3, 3);
      }
    }
  } else {
    Object.assign(stageStars, defaultState.stageStars);
  }

  const unlockedSet = new Set<AvatarFrameId>(['gold']);
  if (Array.isArray(src.unlockedFrames)) {
    for (const f of src.unlockedFrames) {
      if (typeof f === 'string' && VALID_FRAMES.has(f as AvatarFrameId)) {
        unlockedSet.add(f as AvatarFrameId);
      }
    }
  }
  const unlockedFrames = Array.from(unlockedSet);
  const candidateFrame =
    typeof src.activeFrame === 'string' && VALID_FRAMES.has(src.activeFrame as AvatarFrameId)
      ? (src.activeFrame as AvatarFrameId)
      : defaultState.activeFrame;
  const activeFrame: AvatarFrameId = unlockedSet.has(candidateFrame) ? candidateFrame : 'gold';

  const claimedAchievementIds = Array.isArray(src.claimedAchievementIds)
    ? Array.from(
        new Set(
          src.claimedAchievementIds.filter(
            (id): id is string => typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id)
          )
        )
      )
    : [];

  const claimedMissionIds = Array.isArray(src.claimedMissionIds)
    ? Array.from(
        new Set(
          src.claimedMissionIds.filter(
            (id): id is string => typeof id === 'string' && VALID_MISSION_IDS.has(id)
          )
        )
      )
    : [];

  const level = clampInt(src.level, 1, 500, defaultState.level);
  const xpGoal = clampInt(src.xpGoal, 100, 10_000_000, defaultState.xpGoal);
  const xp = clampInt(src.xp, 0, xpGoal * 10, defaultState.xp);
  const streak = clampInt(src.streak, 0, 99_999, defaultState.streak);
  const longestStreak = Math.max(
    streak,
    clampInt(src.longestStreak, 0, 99_999, defaultState.longestStreak)
  );
  const totalAttempts = clampInt(src.totalAttempts, 0, 9_999_999, defaultState.totalAttempts);
  const correctAttempts = clampInt(
    src.correctAttempts,
    0,
    totalAttempts,
    Math.min(totalAttempts, defaultState.correctAttempts)
  );
  const currentCorrectStreak = clampInt(
    src.currentCorrectStreak,
    0,
    99_999,
    defaultState.currentCorrectStreak
  );
  const bestCorrectStreak = Math.max(
    currentCorrectStreak,
    clampInt(src.bestCorrectStreak, 0, 99_999, defaultState.bestCorrectStreak)
  );

  return {
    playerName: sanitizePlayerName(src.playerName, defaultState.playerName),
    coins: clampInt(src.coins, 0, MAX_COINS, defaultState.coins),
    streak,
    longestStreak,
    xp,
    xpGoal,
    level,
    linguisticIq: clampInt(src.linguisticIq, 80, 500, defaultState.linguisticIq),
    solvedWordsCount: clampInt(src.solvedWordsCount, 0, 9_999_999, defaultState.solvedWordsCount),
    totalAttempts,
    correctAttempts,
    currentCorrectStreak,
    bestCorrectStreak,
    noHintStagesCount: clampInt(src.noHintStagesCount, 0, 99_999, defaultState.noHintStagesCount),
    completedStageIds: Array.from(completedSet),
    stageStars,
    dailyChallengeCompleted: sanitizeBoolean(
      src.dailyChallengeCompleted,
      defaultState.dailyChallengeCompleted
    ),
    dailyPoolIndex: clampInt(src.dailyPoolIndex, 0, 6, defaultState.dailyPoolIndex),
    dailyChallengeStreak: clampInt(
      src.dailyChallengeStreak,
      0,
      99_999,
      defaultState.dailyChallengeStreak
    ),
    lastDailyDate: sanitizeDateKey(src.lastDailyDate),
    lastDailyWordDate: sanitizeDateKey(src.lastDailyWordDate),
    loginStreakDay: clampInt(src.loginStreakDay, 0, 6, defaultState.loginStreakDay),
    lastLoginClaimDate: sanitizeDateKey(src.lastLoginClaimDate),
    weeklyBestScore: clampInt(src.weeklyBestScore, 0, 9_999_999, defaultState.weeklyBestScore),
    weeklyAttempts: clampInt(src.weeklyAttempts, 0, 999_999, defaultState.weeklyAttempts),
    seasonalEventProgress: clampInt(
      src.seasonalEventProgress,
      0,
      5,
      defaultState.seasonalEventProgress
    ),
    claimedAchievementIds,
    claimedMissionIds,
    claimedMissionDate: sanitizeDateKey(src.claimedMissionDate),
    adsWatchedToday: clampInt(src.adsWatchedToday, 0, MAX_DAILY_REWARDED_ADS, defaultState.adsWatchedToday),
    adsWatchedDate: sanitizeDateKey(src.adsWatchedDate),
    modeProgress,
    boosters,
    unlockedFrames,
    activeFrame,
    soundEnabled: sanitizeBoolean(src.soundEnabled, defaultState.soundEnabled),
    musicEnabled: sanitizeBoolean(src.musicEnabled, defaultState.musicEnabled),
    vibrationEnabled: sanitizeBoolean(src.vibrationEnabled, defaultState.vibrationEnabled),
    animationsEnabled: sanitizeBoolean(src.animationsEnabled, defaultState.animationsEnabled),
    darkMode: sanitizeBoolean(src.darkMode, defaultState.darkMode),
    bonusWordsTotal: clampInt(src.bonusWordsTotal, 0, 9_999_999, defaultState.bonusWordsTotal),
  };
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(',')}}`;
}

/**
 * Non-cryptographic checksum used to detect accidental corruption and malformed
 * local saves. It is NOT a cryptographic signature and cannot prevent a user from
 * deliberately editing client-side storage.
 */
export function computeStateIntegrityTag(state: PlayerState): string {
  const payload = `${INTEGRITY_DOMAIN}:${canonicalStringify(state)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function serializePlayerEnvelope(state: PlayerState): string {
  return JSON.stringify({
    v: 2,
    integrity: computeStateIntegrityTag(state),
    data: state,
  });
}

function tryReadRawState(
  raw: string | null,
  defaultState: PlayerState
): { state: PlayerState; validIntegrity: boolean; isEnvelope: boolean } | null {
  if (!raw || raw.length > 512_000) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;

    // Version 2 checksum envelope. Older v2 saves may not contain fields
    // introduced in later releases; verify their original checksum before migration.
    if (obj.v === 2 && typeof obj.integrity === 'string' && obj.data && typeof obj.data === 'object') {
      const rawData = obj.data as Record<string, unknown>;
      const sanitized = sanitizePlayerState(obj.data, defaultState);
      const expectedRaw = computeStateIntegrityTag(obj.data as PlayerState);
      const rawCanonical = canonicalStringify(obj.data);
      const sanitizedCanonical = canonicalStringify(sanitized);
      const addedFields = new Set(['claimedMissionDate', 'adsWatchedDate']);
      const onlyNewFieldsMissing =
        Object.keys(rawData).every((key) => Object.prototype.hasOwnProperty.call(sanitized, key)) &&
        Object.keys(sanitized).every(
          (key) => Object.prototype.hasOwnProperty.call(rawData, key) || addedFields.has(key)
        );
      const valid =
        obj.integrity === expectedRaw &&
        (rawCanonical === sanitizedCanonical || onlyNewFieldsMissing);
      return { state: sanitized, validIntegrity: valid, isEnvelope: true };
    }

    // Legacy un-enveloped player state (backward-compatible migration)
    const migrated = sanitizePlayerState(obj, defaultState);
    return { state: migrated, validIntegrity: true, isEnvelope: false };
  } catch {
    return null;
  }
}

export function isValidPlayerEnvelope(
  raw: string | null,
  defaultState: PlayerState
): boolean {
  const parsed = tryReadRawState(raw, defaultState);
  return Boolean(parsed && parsed.isEnvelope && parsed.validIntegrity);
}

export function parseAndRestorePlayerStorage(
  primaryRaw: string | null,
  backupRaw: string | null,
  legacyRaw: string | null,
  defaultState: PlayerState
): { state: PlayerState; recoveredFromBackup: boolean; integrityWarning: boolean } {
  const primary = tryReadRawState(primaryRaw, defaultState);
  if (primary && primary.validIntegrity) {
    return { state: primary.state, recoveredFromBackup: false, integrityWarning: false };
  }

  const backup = tryReadRawState(backupRaw, defaultState);
  if (backup && backup.validIntegrity) {
    return {
      state: backup.state,
      recoveredFromBackup: true,
      integrityWarning: Boolean(primary),
    };
  }

  if (primary) {
    // Primary envelope failed integrity check and no valid backup existed: keep sanitized bounds safely
    return { state: primary.state, recoveredFromBackup: false, integrityWarning: true };
  }

  const legacy = tryReadRawState(legacyRaw, defaultState);
  if (legacy) {
    return { state: legacy.state, recoveredFromBackup: false, integrityWarning: false };
  }

  return { state: { ...defaultState }, recoveredFromBackup: false, integrityWarning: false };
}

export function getAchievementProgress(
  player: PlayerState,
  badge: AchievementBadge
): number {
  const completedStagesTotal = player.completedStageIds.length;
  switch (badge.metricKey) {
    case 'rootsSolved':
      return player.modeProgress.roots ?? 0;
    case 'proverbsSolved':
      return player.modeProgress.proverbs ?? 0;
    case 'streak':
      return player.streak;
    case 'stagesCompleted':
      return completedStagesTotal;
    case 'bestCorrectStreak':
      return player.bestCorrectStreak;
    case 'noHintStages':
      return player.noHintStagesCount;
    case 'hardChaptersCompleted':
      return Math.floor(completedStagesTotal / 50);
    case 'dailyStreak':
      return player.dailyChallengeStreak;
    case 'wordsDiscovered':
      return player.solvedWordsCount;
    case 'wordleSolved':
      return Math.min(badge.target, player.modeProgress.wordle ?? 0);
    case 'spellingSolved':
      return Math.min(badge.target, player.modeProgress['spelling-detective'] ?? 0);
    case 'oddOneOutSolved':
      return Math.min(badge.target, player.modeProgress['odd-one-out'] ?? 0);
    case 'syllablesSolved':
      return Math.min(badge.target, player.modeProgress.syllables ?? 0);
    case 'ladderSolved':
      return Math.min(badge.target, player.modeProgress['word-ladder'] ?? 0);
    case 'riddlesSolved':
      return Math.min(badge.target, player.modeProgress['classic-riddles'] ?? 0);
    case 'gridCrushSolved':
      return Math.min(badge.target, player.modeProgress['grid-crush'] ?? 0);
    case 'pictureCrushSolved':
      return Math.min(badge.target, player.modeProgress['picture-crush'] ?? 0);
    case 'scrambledSolved':
      return Math.min(badge.target, player.modeProgress['scrambled-letters'] ?? 0);
    case 'categorySolved':
      return Math.min(badge.target, player.modeProgress['category-puzzles'] ?? 0);
    case 'expressionSolved':
      return Math.min(badge.target, player.modeProgress['guess-expression'] ?? 0);
  }
}

export function getMissionProgress(
  player: PlayerState,
  missionId: keyof typeof DAILY_MISSIONS_CATALOG,
  todayKey: string
): number {
  switch (missionId) {
    case 'mission-daily-word':
      return player.lastDailyWordDate === todayKey ? 1 : 0;
    case 'mission-streak-10':
      return Math.min(10, player.bestCorrectStreak);
    case 'mission-no-hint-3':
      return Math.min(3, player.noHintStagesCount);
  }
}

export function getModeProgressCap(modeId: GameModeId): number {
  return MODE_META_BY_ID.get(modeId)?.total ?? 60;
}
