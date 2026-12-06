import { useCallback, useEffect, useRef, useState } from 'react';
import { ACHIEVEMENTS_LIST, INITIAL_MODES_META } from '../data/puzzles';
import { AvatarFrameId, GameModeId, PlayerState } from '../types/game';
import {
  DAILY_MISSIONS_CATALOG,
  DAILY_WORD_REWARD_COINS,
  LEGACY_STORAGE_KEY,
  MAX_BOOSTER_QTY,
  MAX_COINS,
  MAX_DAILY_REWARDED_ADS,
  REWARDED_AD_COINS,
  SAVE_BACKUP_KEY,
  SAVE_STORAGE_KEY,
  SHOP_BOOSTER_CATALOG,
  SHOP_FRAME_COSTS,
  clampInt,
  getAchievementProgress,
  getMissionProgress,
  getModeProgressCap,
  isValidPlayerEnvelope,
  isValidStageId,
  parseAndRestorePlayerStorage,
  sanitizePlayerName,
  serializePlayerEnvelope,
} from '../utils/playerStateSecurity';
import { soundFx } from '../utils/sound';

function getTodayDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateKey(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return getTodayDateKey(yesterday);
}

function normalizeDailyPlayerState(state: PlayerState): PlayerState {
  const today = getTodayDateKey();
  const yesterday = getYesterdayDateKey();
  const missionDateIsToday = state.claimedMissionDate === today;
  const isLegacyMissionSchema = !state.claimedMissionDate;
  const adsDateIsToday = state.adsWatchedDate === today;
  const isLegacyAdsSchema = !state.adsWatchedDate;
  const loginIsContiguous =
    state.lastLoginClaimDate === today || state.lastLoginClaimDate === yesterday;
  const challengeIsContiguous =
    state.lastDailyDate === today || state.lastDailyDate === yesterday;

  return {
    ...state,
    dailyChallengeCompleted: state.lastDailyDate === today,
    dailyChallengeStreak: challengeIsContiguous ? state.dailyChallengeStreak : 0,
    loginStreakDay: loginIsContiguous ? state.loginStreakDay : 0,
    claimedMissionIds:
      missionDateIsToday || isLegacyMissionSchema ? state.claimedMissionIds : [],
    claimedMissionDate: today,
    adsWatchedToday:
      adsDateIsToday || isLegacyAdsSchema ? state.adsWatchedToday : 0,
    adsWatchedDate: today,
  };
}

const DEFAULT_MODE_PROGRESS: Record<GameModeId, number> = INITIAL_MODES_META.reduce(
  (acc, mode) => {
    acc[mode.id] = 0;
    return acc;
  },
  {} as Record<GameModeId, number>
);

export const LOGIN_REWARD_SCHEDULE = [
  { day: 1, label: '+20 عملة', coins: 20, booster: undefined },
  { day: 2, label: '+35 عملة', coins: 35, booster: undefined },
  { day: 3, label: '+50 عملة', coins: 50, booster: undefined },
  { day: 4, label: 'تلميح مجاني', coins: 15, booster: 'hints' as const },
  { day: 5, label: '+75 عملة', coins: 75, booster: undefined },
  { day: 6, label: 'كشف كلمة مجاني', coins: 25, booster: 'reveals' as const },
  { day: 7, label: '+150 عملة + درع', coins: 150, booster: 'streakFreezes' as const },
];

export const INITIAL_PLAYER_STATE: PlayerState = {
  playerName: 'اللاعب',
  coins: 0,
  streak: 0,
  longestStreak: 0,
  xp: 0,
  xpGoal: 100,
  level: 1,
  linguisticIq: 80,
  solvedWordsCount: 0,
  totalAttempts: 0,
  correctAttempts: 0,
  currentCorrectStreak: 0,
  bestCorrectStreak: 0,
  noHintStagesCount: 0,
  completedStageIds: [],
  stageStars: {},
  dailyChallengeCompleted: false,
  dailyPoolIndex: 0,
  dailyChallengeStreak: 0,
  lastDailyDate: '',
  lastDailyWordDate: '',
  loginStreakDay: 0,
  lastLoginClaimDate: '',
  weeklyBestScore: 0,
  weeklyAttempts: 0,
  seasonalEventProgress: 0,
  claimedAchievementIds: [],
  claimedMissionIds: [],
  claimedMissionDate: '',
  adsWatchedToday: 0,
  adsWatchedDate: '',
  modeProgress: DEFAULT_MODE_PROGRESS,
  boosters: {
    hints: 0,
    reveals: 0,
    streakFreezes: 0,
  },
  unlockedFrames: ['gold'],
  activeFrame: 'gold',
  soundEnabled: true,
  musicEnabled: false,
  vibrationEnabled: true,
  animationsEnabled: true,
  darkMode: false,
  bonusWordsTotal: 0,
};

function loadInitialState(): PlayerState {
  if (typeof window === 'undefined') return INITIAL_PLAYER_STATE;
  try {
    const primaryRaw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    const backupRaw = window.localStorage.getItem(SAVE_BACKUP_KEY);
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    const restored = parseAndRestorePlayerStorage(
      primaryRaw,
      backupRaw,
      legacyRaw,
      INITIAL_PLAYER_STATE
    );

    // Migrate only the exact pre-release demo seed. Real player saves are preserved.
    const state = restored.state;
    const isOldDemoSeed =
      state.playerName === 'سارة المنصور' &&
      state.coins === 1250 &&
      state.xp === 1480 &&
      state.level === 7 &&
      state.linguisticIq === 138 &&
      state.solvedWordsCount === 1248 &&
      state.totalAttempts === 1328 &&
      state.completedStageIds.length === 2 &&
      state.completedStageIds.includes('stage-40') &&
      state.completedStageIds.includes('stage-41');
    if (isOldDemoSeed) {
      return normalizeDailyPlayerState(INITIAL_PLAYER_STATE);
    }

    // Before this release, stages 1–41 were displayed as completed implicitly.
    // Preserve that visible progress for existing saves while new installations start at stage 1.
    const hadLegacyJourneyProgress =
      state.completedStageIds.includes('stage-40') &&
      state.completedStageIds.includes('stage-41');
    if (hadLegacyJourneyProgress) {
      const implicitCompletedIds = Array.from({ length: 41 }, (_, index) => `stage-${index + 1}`);
      const implicitStars = Object.fromEntries(
        implicitCompletedIds.map((id) => [id, 3])
      );
      return normalizeDailyPlayerState({
        ...state,
        completedStageIds: Array.from(new Set([...implicitCompletedIds, ...state.completedStageIds])),
        stageStars: { ...implicitStars, ...state.stageStars },
      });
    }

    return normalizeDailyPlayerState(state);
  } catch {
    return INITIAL_PLAYER_STATE;
  }
}

export function getPlayerRank(level: number): string {
  if (level >= 15) return 'أستاذ البيان';
  if (level >= 11) return 'عبقري مخضرم';
  if (level >= 8) return 'عبقري متقدم';
  return 'عبقري مبتدئ';
}

export function getNextRankName(level: number): string {
  if (level >= 15) return 'أسطورة اللغة';
  if (level >= 11) return 'أستاذ البيان';
  if (level >= 8) return 'عبقري مخضرم';
  return 'عبقري متقدم';
}

export function usePlayerState() {
  const [player, setPlayer] = useState<PlayerState>(loadInitialState);
  const playerRef = useRef<PlayerState>(player);
  playerRef.current = player;

  useEffect(() => {
    try {
      const envelope = serializePlayerEnvelope(player);
      const previousPrimary = window.localStorage.getItem(SAVE_STORAGE_KEY);
      // Rotate a known-good previous snapshot before writing the new primary.
      // Never replace a valid backup with a corrupted or legacy primary value.
      if (
        previousPrimary &&
        previousPrimary !== envelope &&
        isValidPlayerEnvelope(previousPrimary, INITIAL_PLAYER_STATE)
      ) {
        window.localStorage.setItem(SAVE_BACKUP_KEY, previousPrimary);
      }
      window.localStorage.setItem(SAVE_STORAGE_KEY, envelope);
    } catch {
      // Ignore quota or storage restriction errors in private contexts
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', Boolean(player.darkMode));
    }
    soundFx.syncMusic(Boolean(player.musicEnabled));
  }, [player]);

  // Start ambient music after first user gesture when musicEnabled is true
  useEffect(() => {
    if (!player.musicEnabled) {
      soundFx.stopMusic();
      return;
    }
    const unlock = () => soundFx.startMusic();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [player.musicEnabled]);

  const spendCoins = useCallback((amount: number): boolean => {
    const validAmount = clampInt(amount, 0, MAX_COINS, -1);
    if (validAmount <= 0) return false;
    if (playerRef.current.coins < validAmount) return false;
    setPlayer((prev) => {
      if (prev.coins < validAmount) return prev;
      return {
        ...prev,
        coins: Math.max(0, prev.coins - validAmount),
      };
    });
    return true;
  }, []);

  const addCoins = useCallback((amount: number) => {
    const validAmount = clampInt(amount, 0, 5_000, 0);
    if (validAmount <= 0) return;
    setPlayer((prev) => ({
      ...prev,
      coins: Math.min(MAX_COINS, prev.coins + validAmount),
    }));
  }, []);

  const recordAttempt = useCallback((isCorrect: boolean, wordsSolvedDelta = 0) => {
    const safeWordsDelta = clampInt(wordsSolvedDelta, 0, 20, 0);
    setPlayer((prev) => {
      const nextCurrentStreak = isCorrect ? prev.currentCorrectStreak + 1 : 0;
      return {
        ...prev,
        totalAttempts: prev.totalAttempts + 1,
        correctAttempts: prev.correctAttempts + (isCorrect ? 1 : 0),
        solvedWordsCount: prev.solvedWordsCount + safeWordsDelta,
        currentCorrectStreak: nextCurrentStreak,
        bestCorrectStreak: Math.max(prev.bestCorrectStreak, nextCurrentStreak),
      };
    });
  }, []);

  const completeStage = useCallback(
    (params: {
      stageId?: string;
      modeId?: GameModeId;
      stars: number;
      coinsEarned: number;
      xpEarned: number;
      isDaily?: boolean;
      isWeekly?: boolean;
      isSeasonal?: boolean;
      usedHintsCount?: number;
      bonusWordsFound?: number;
      progressIncrement?: number;
    }) => {
      const safeStars = clampInt(params.stars, 1, 3, 1);
      const safeCoins = clampInt(params.coinsEarned, 0, 500, 0);
      const safeXp = clampInt(params.xpEarned, 0, 1_000, 0);
      const safeBonusWords = clampInt(params.bonusWordsFound, 0, 50, 0);
      const safeProgressDelta = clampInt(params.progressIncrement, 0, 10, 1);
      const safeHints = clampInt(params.usedHintsCount, 0, 500, 0);
      const validStageId =
        params.stageId && isValidStageId(params.stageId) && params.stageId !== 'daily-challenge'
          ? params.stageId
          : undefined;

      setPlayer((prev) => {
        let nextXp = prev.xp + safeXp;
        let nextLevel = Math.max(1, prev.level);
        let nextXpGoal = Math.max(100, prev.xpGoal);
        let nextIq = prev.linguisticIq;

        let levelUps = 0;
        while (nextXp >= nextXpGoal && levelUps < 20) {
          nextXp -= nextXpGoal;
          nextLevel = Math.min(500, nextLevel + 1);
          nextXpGoal = Math.min(10_000_000, Math.max(100, Math.round(nextXpGoal * 1.25)));
          nextIq = Math.min(500, nextIq + 3);
          levelUps += 1;
        }

        const nextCompletedIds =
          validStageId && !prev.completedStageIds.includes(validStageId)
            ? [...prev.completedStageIds, validStageId]
            : prev.completedStageIds;

        const nextStageStars = validStageId
          ? {
              ...prev.stageStars,
              [validStageId]: Math.max(prev.stageStars[validStageId] ?? 0, safeStars),
            }
          : prev.stageStars;

        const nextModeProgress = { ...prev.modeProgress };
        if (params.modeId) {
          const cap = getModeProgressCap(params.modeId);
          nextModeProgress[params.modeId] = Math.min(
            cap,
            (nextModeProgress[params.modeId] ?? 0) + safeProgressDelta
          );
        }

        const today = getTodayDateKey();
        const yesterday = getYesterdayDateKey();
        const nextDailyStreak = params.isDaily
          ? prev.lastDailyDate === today
            ? prev.dailyChallengeStreak
            : prev.lastDailyDate === yesterday
              ? prev.dailyChallengeStreak + 1
              : 1
          : prev.dailyChallengeStreak;

        const solvedNoHints = safeHints === 0;
        const tournamentScore = safeStars * 85 + safeCoins;

        return {
          ...prev,
          coins: Math.min(MAX_COINS, prev.coins + safeCoins),
          xp: nextXp,
          xpGoal: nextXpGoal,
          level: nextLevel,
          linguisticIq: nextIq,
          completedStageIds: nextCompletedIds,
          stageStars: nextStageStars,
          dailyChallengeCompleted: params.isDaily ? true : prev.dailyChallengeCompleted,
          dailyPoolIndex: params.isDaily ? (prev.dailyPoolIndex + 1) % 7 : prev.dailyPoolIndex,
          dailyChallengeStreak: nextDailyStreak,
          lastDailyDate: params.isDaily ? today : prev.lastDailyDate,
          noHintStagesCount: solvedNoHints ? prev.noHintStagesCount + 1 : prev.noHintStagesCount,
          weeklyBestScore: params.isWeekly
            ? Math.max(prev.weeklyBestScore, tournamentScore)
            : prev.weeklyBestScore,
          weeklyAttempts: params.isWeekly ? prev.weeklyAttempts + 1 : prev.weeklyAttempts,
          seasonalEventProgress: params.isSeasonal
            ? Math.min(5, prev.seasonalEventProgress + 1)
            : prev.seasonalEventProgress,
          modeProgress: nextModeProgress,
          bonusWordsTotal: prev.bonusWordsTotal + safeBonusWords,
        };
      });
    },
    []
  );

  const claimLoginReward = useCallback((): { ok: boolean; label?: string } => {
    const today = getTodayDateKey();
    const curr = playerRef.current;
    if (curr.lastLoginClaimDate === today) {
      return { ok: false };
    }
    const dayIdx =
      curr.lastLoginClaimDate === getYesterdayDateKey()
        ? curr.loginStreakDay % LOGIN_REWARD_SCHEDULE.length
        : 0;
    const reward = LOGIN_REWARD_SCHEDULE[dayIdx];
    setPlayer((prev) => {
      if (prev.lastLoginClaimDate === today) return prev;
      const nextBoosters = { ...prev.boosters };
      if (reward.booster) {
        nextBoosters[reward.booster] = Math.min(
          MAX_BOOSTER_QTY,
          nextBoosters[reward.booster] + 1
        );
      }
      return {
        ...prev,
        coins: Math.min(MAX_COINS, prev.coins + reward.coins),
        boosters: nextBoosters,
        loginStreakDay: (dayIdx + 1) % LOGIN_REWARD_SCHEDULE.length,
        lastLoginClaimDate: today,
        streak: (prev.lastLoginClaimDate === getYesterdayDateKey() ? prev.streak : 0) + 1,
        longestStreak: Math.max(
          prev.longestStreak,
          (prev.lastLoginClaimDate === getYesterdayDateKey() ? prev.streak : 0) + 1
        ),
      };
    });
    return { ok: true, label: reward.label };
  }, []);

  const claimAchievementReward = useCallback((badgeId: string, _rewardCoins: number): boolean => {
    const badge = ACHIEVEMENTS_LIST.find((b) => b.id === badgeId);
    if (!badge) return false;
    const curr = playerRef.current;
    if (curr.claimedAchievementIds.includes(badge.id)) return false;
    if (getAchievementProgress(curr, badge) < badge.target) return false;

    setPlayer((prev) => {
      if (prev.claimedAchievementIds.includes(badge.id)) return prev;
      if (getAchievementProgress(prev, badge) < badge.target) return prev;
      return {
        ...prev,
        coins: Math.min(MAX_COINS, prev.coins + badge.rewardCoins),
        claimedAchievementIds: [...prev.claimedAchievementIds, badge.id],
      };
    });
    return true;
  }, []);

  const claimMissionReward = useCallback((missionId: string, _rewardCoins: number): boolean => {
    if (!Object.prototype.hasOwnProperty.call(DAILY_MISSIONS_CATALOG, missionId)) return false;
    const typedId = missionId as keyof typeof DAILY_MISSIONS_CATALOG;
    const spec = DAILY_MISSIONS_CATALOG[typedId];
    const today = getTodayDateKey();
    const curr = playerRef.current;
    const alreadyClaimed =
      curr.claimedMissionDate === today && curr.claimedMissionIds.includes(typedId);
    if (alreadyClaimed) return false;
    if (getMissionProgress(curr, typedId, today) < spec.target) return false;

    setPlayer((prev) => {
      const currentClaims = prev.claimedMissionDate === today ? prev.claimedMissionIds : [];
      if (currentClaims.includes(typedId)) return prev;
      if (getMissionProgress(prev, typedId, today) < spec.target) return prev;
      return {
        ...prev,
        coins: Math.min(MAX_COINS, prev.coins + spec.rewardCoins),
        claimedMissionIds: [...currentClaims, typedId],
        claimedMissionDate: today,
      };
    });
    return true;
  }, []);

  const grantRewardedAdCoins = useCallback((amount = REWARDED_AD_COINS): boolean => {
    const safeAmount = clampInt(amount, 1, REWARDED_AD_COINS, REWARDED_AD_COINS);
    const today = getTodayDateKey();
    const usedToday =
      playerRef.current.adsWatchedDate === today ? playerRef.current.adsWatchedToday : 0;
    if (usedToday >= MAX_DAILY_REWARDED_ADS) return false;

    setPlayer((prev) => {
      const currentCount = prev.adsWatchedDate === today ? prev.adsWatchedToday : 0;
      if (currentCount >= MAX_DAILY_REWARDED_ADS) return prev;
      return {
        ...prev,
        coins: Math.min(MAX_COINS, prev.coins + safeAmount),
        adsWatchedToday: currentCount + 1,
        adsWatchedDate: today,
      };
    });
    return true;
  }, []);

  const markDailyWordCompleted = useCallback(() => {
    const today = getTodayDateKey();
    setPlayer((prev) => {
      if (prev.lastDailyWordDate === today) return prev;
      return {
        ...prev,
        lastDailyWordDate: today,
        coins: Math.min(MAX_COINS, prev.coins + DAILY_WORD_REWARD_COINS),
        solvedWordsCount: prev.solvedWordsCount + 1,
      };
    });
  }, []);

  const buyShopItem = useCallback(
    (item: {
      cost: number;
      boosterType?: 'hints' | 'reveals' | 'streakFreezes';
      boosterQty?: number;
      frameId?: AvatarFrameId;
    }): boolean => {
      let canonicalCost = 0;
      let canonicalQty = 0;

      if (item.boosterType) {
        const pack = SHOP_BOOSTER_CATALOG[item.boosterType];
        if (!pack) return false;
        canonicalCost = pack.cost;
        canonicalQty = pack.qty;
      } else if (item.frameId) {
        if (!(item.frameId in SHOP_FRAME_COSTS)) return false;
        canonicalCost = SHOP_FRAME_COSTS[item.frameId];
        if (canonicalCost <= 0 && item.frameId !== 'gold') return false;
      } else {
        return false;
      }

      if (playerRef.current.coins < canonicalCost) return false;
      if (item.frameId && playerRef.current.unlockedFrames.includes(item.frameId)) {
        return false;
      }

      setPlayer((prev) => {
        if (prev.coins < canonicalCost) return prev;
        if (item.frameId && prev.unlockedFrames.includes(item.frameId)) return prev;

        const nextBoosters = { ...prev.boosters };
        if (item.boosterType && canonicalQty > 0) {
          nextBoosters[item.boosterType] = Math.min(
            MAX_BOOSTER_QTY,
            nextBoosters[item.boosterType] + canonicalQty
          );
        }
        const nextFrames =
          item.frameId && !prev.unlockedFrames.includes(item.frameId)
            ? [...prev.unlockedFrames, item.frameId]
            : prev.unlockedFrames;
        return {
          ...prev,
          coins: Math.max(0, prev.coins - canonicalCost),
          boosters: nextBoosters,
          unlockedFrames: nextFrames,
          activeFrame: item.frameId ?? prev.activeFrame,
        };
      });
      return true;
    },
    []
  );

  const useFreeBooster = useCallback((type: 'hints' | 'reveals'): boolean => {
    if (playerRef.current.boosters[type] <= 0) return false;
    setPlayer((prev) => {
      if (prev.boosters[type] <= 0) return prev;
      return {
        ...prev,
        boosters: {
          ...prev.boosters,
          [type]: prev.boosters[type] - 1,
        },
      };
    });
    return true;
  }, []);

  const equipFrame = useCallback((frameId: AvatarFrameId) => {
    if (!(frameId in SHOP_FRAME_COSTS)) return;
    setPlayer((prev) => {
      if (!prev.unlockedFrames.includes(frameId)) return prev;
      return { ...prev, activeFrame: frameId };
    });
  }, []);

  const updateSettings = useCallback(
    (
      patch: Partial<
        Pick<
          PlayerState,
          | 'playerName'
          | 'soundEnabled'
          | 'musicEnabled'
          | 'vibrationEnabled'
          | 'animationsEnabled'
          | 'darkMode'
        >
      >
    ) => {
      setPlayer((prev) => {
        const next: PlayerState = { ...prev };
        if (patch.playerName !== undefined) {
          next.playerName = sanitizePlayerName(patch.playerName, prev.playerName);
        }
        if (typeof patch.soundEnabled === 'boolean') next.soundEnabled = patch.soundEnabled;
        if (typeof patch.musicEnabled === 'boolean') next.musicEnabled = patch.musicEnabled;
        if (typeof patch.vibrationEnabled === 'boolean') {
          next.vibrationEnabled = patch.vibrationEnabled;
        }
        if (typeof patch.animationsEnabled === 'boolean') {
          next.animationsEnabled = patch.animationsEnabled;
        }
        if (typeof patch.darkMode === 'boolean') next.darkMode = patch.darkMode;
        return next;
      });
    },
    []
  );

  const resetProgress = useCallback(() => {
    soundFx.stopMusic();
    setPlayer(INITIAL_PLAYER_STATE);
  }, []);

  return {
    player,
    spendCoins,
    addCoins,
    recordAttempt,
    completeStage,
    claimLoginReward,
    claimAchievementReward,
    claimMissionReward,
    grantRewardedAdCoins,
    markDailyWordCompleted,
    buyShopItem,
    useFreeBooster,
    equipFrame,
    updateSettings,
    resetProgress,
  };
}
