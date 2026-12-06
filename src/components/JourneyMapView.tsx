import React, { useEffect, useMemo, useState } from 'react';
import { SCRAMBLED_LETTERS_PUZZLES } from '../data/advancedModesData';
import {
  JOURNEY_WORLDS,
  TOTAL_JOURNEY_STAGES,
  getJourneyStageConfig,
} from '../data/extendedPuzzlesData';
import { normalizeArabic } from '../data/puzzles';
import { LOGIN_REWARD_SCHEDULE } from '../hooks/usePlayerState';
import { PlayerState } from '../types/game';
import { soundFx } from '../utils/sound';

interface JourneyMapViewProps {
  player: PlayerState;
  onStartJourneyStage: (stageNumber: number) => void;
  onStartDailyChallenge: () => void;
  onStartWeeklyTournament: () => void;
  onStartSeasonalEvent: () => void;
  onClaimLoginReward: () => { ok: boolean; label?: string };
  onClaimMissionReward: (missionId: string, rewardCoins: number) => boolean;
  onCompleteDailyWord: () => void;
  onNotify: (message: string) => void;
}

function formatCountdown(secondsLeft: number): string {
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function getSecondsUntilLocalMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.ceil((midnight.getTime() - now.getTime()) / 1000));
}

const DAILY_POOL_DESCRIPTIONS = [
  'لغز الكلمات النادرة — اربح 50 عملة ذهبية ووسام اليوم.',
  'تحدي خمّن الكلمة اليومي — اكتشف الكلمة الخماسية لمكافأة مضاعفة ×2.',
  'الرابط المشترك اليومي — اجمع خيوط الإشارات الأربع واربح 70 عملة.',
  'فزورة اليوم الذهبية — حل الفزورة التراثية واربح وسام العبقري.',
  'كراش الحروف اليومي — اسحب الحروف المتصلة لمكافأة مضاعفة ×2.',
  'لغز الصورة اليومي — اكتشف الكلمات المخفية من المشهد لمكافأة ×2.',
  'خمّن التعبير اليومي — استنتج التعبير العربي من الرموز لمكافأة ×2.',
];

const STAGES_PER_PAGE = 8;

type EventsTab = 'daily' | 'events' | 'missions';

export const JourneyMapView: React.FC<JourneyMapViewProps> = ({
  player,
  onStartJourneyStage,
  onStartDailyChallenge,
  onStartWeeklyTournament,
  onStartSeasonalEvent,
  onClaimLoginReward,
  onClaimMissionReward,
  onCompleteDailyWord,
  onNotify,
}) => {
  const [countdown, setCountdown] = useState(getSecondsUntilLocalMidnight);
  const [eventsTab, setEventsTab] = useState<EventsTab>('daily');
  const [dailyWordSlots, setDailyWordSlots] = useState<(number | null)[]>([]);

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const dailyWordCompleted = player.lastDailyWordDate === todayKey;
  const loginClaimedToday = player.lastLoginClaimDate === todayKey;
  const dailyChallengeCompleted = player.lastDailyDate === todayKey;

  const dailyWordPuzzle = useMemo(() => {
    const dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return SCRAMBLED_LETTERS_PUZZLES[dayNum % SCRAMBLED_LETTERS_PUZZLES.length];
  }, [todayKey]);

  const dailyWordChars = useMemo(
    () => Array.from(dailyWordPuzzle.word),
    [dailyWordPuzzle.word]
  );

  useEffect(() => {
    setDailyWordSlots(Array.from({ length: dailyWordChars.length }, () => null));
  }, [dailyWordChars.length, dailyWordPuzzle.id]);

  // Determine the first genuinely incomplete stage. New players start at stage 1.
  const getCurrentActiveStage = () => {
    for (let n = 1; n <= TOTAL_JOURNEY_STAGES; n++) {
      if (!player.completedStageIds.includes(`stage-${n}`)) {
        return n;
      }
    }
    return TOTAL_JOURNEY_STAGES;
  };

  const activeStageNum = getCurrentActiveStage();
  const activeStageWorld =
    JOURNEY_WORLDS.find(
      (w) => activeStageNum >= w.startStage && activeStageNum <= w.endStage
    ) ?? JOURNEY_WORLDS[1];

  const [selectedWorldId, setSelectedWorldId] = useState<number>(activeStageWorld.id);
  const [worldPage, setWorldPage] = useState<number>(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getSecondsUntilLocalMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isStageCompleted = (n: number) =>
    player.completedStageIds.includes(`stage-${n}`);

  const activeWorld =
    JOURNEY_WORLDS.find((w) => w.id === selectedWorldId) ?? activeStageWorld;

  const worldTotalStages = activeWorld.endStage - activeWorld.startStage + 1;
  const totalPages = Math.max(1, Math.ceil(worldTotalStages / STAGES_PER_PAGE));

  const handleSelectWorld = (worldId: number) => {
    setSelectedWorldId(worldId);
    const targetWorld = JOURNEY_WORLDS.find((w) => w.id === worldId);
    if (targetWorld && activeStageNum >= targetWorld.startStage && activeStageNum <= targetWorld.endStage) {
      const offset = Math.max(0, activeStageNum - targetWorld.startStage - 1);
      setWorldPage(Math.floor(offset / STAGES_PER_PAGE));
    } else {
      setWorldPage(0);
    }
  };

  const handleJumpToCurrent = () => {
    handleSelectWorld(activeStageWorld.id);
  };

  const handleDailyWordPick = (bankIdx: number) => {
    if (dailyWordCompleted || dailyWordSlots.includes(bankIdx)) return;
    const emptyIdx = dailyWordSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    soundFx.tileSelect(player.soundEnabled, emptyIdx, player.vibrationEnabled);
    const nextSlots = [...dailyWordSlots];
    nextSlots[emptyIdx] = bankIdx;
    setDailyWordSlots(nextSlots);

    if (nextSlots.every((s) => s !== null)) {
      const built = nextSlots.map((idx) => dailyWordPuzzle.scrambledLetters[idx!]).join('');
      if (normalizeArabic(built) === normalizeArabic(dailyWordPuzzle.word)) {
        soundFx.victory(player.soundEnabled, player.vibrationEnabled);
        onCompleteDailyWord();
        onNotify(`أحسنت! حللت كلمة اليوم «${dailyWordPuzzle.word}» وربحت +35 عملة!`);
      } else {
        soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
        onNotify('حاول ترتيب الحروف مرة أخرى!');
        window.setTimeout(() => {
          setDailyWordSlots(Array.from({ length: dailyWordChars.length }, () => null));
        }, 450);
      }
    }
  };

  const missions = [
    {
      id: 'mission-daily-word',
      title: 'كلمة اليوم السريعة',
      description: 'أكمل تحدي كلمة اليوم السريعة.',
      progress: dailyWordCompleted ? 1 : 0,
      target: 1,
      rewardCoins: 30,
    },
    {
      id: 'mission-streak-10',
      title: 'دقة متواصلة',
      description: 'حقق سلسلة من 10 إجابات صحيحة متتالية.',
      progress: Math.min(10, player.bestCorrectStreak),
      target: 10,
      rewardCoins: 45,
    },
    {
      id: 'mission-no-hint-3',
      title: 'عبقرية ذاتية',
      description: 'أكمل 3 مراحل دون استخدام أي تلميح.',
      progress: Math.min(3, player.noHintStagesCount),
      target: 3,
      rewardCoins: 60,
    },
  ];

  const safePage = Math.min(totalPages - 1, Math.max(0, worldPage));
  const pageStart = activeWorld.startStage + safePage * STAGES_PER_PAGE;
  const pageEnd = Math.min(activeWorld.endStage, pageStart + STAGES_PER_PAGE - 1);

  const visibleStages: number[] = [];
  for (let s = pageEnd; s >= pageStart; s--) {
    visibleStages.push(s);
  }

  const renderNode = (stageNumber: number, indexInList: number) => {
    const stageId = `stage-${stageNumber}`;
    const completed = isStageCompleted(stageNumber);
    const isCurrent = stageNumber === activeStageNum;
    const stars = player.stageStars[stageId] ?? 0;
    const config = getJourneyStageConfig(stageNumber);

    const offsets = ['translate-x-10', '-translate-x-10', '', 'translate-x-8', '-translate-x-8'];
    const offsetClass = isCurrent ? '' : offsets[indexInList % offsets.length];

    if (isCurrent) {
      return (
        <div key={stageNumber} className="relative flex flex-col items-center">
          <span
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full shadow-sm mb-gutter-sm ${
              config.isBoss
                ? 'bg-error text-on-error'
                : config.isMilestone
                  ? 'bg-tertiary text-on-tertiary'
                  : 'bg-secondary text-on-secondary'
            }`}
          >
            <span className="material-symbols-outlined text-[14px] icon-filled" aria-hidden="true">
              {config.isBoss ? 'crown' : 'workspace_premium'}
            </span>
            <span className="font-label text-label-sm">
              {config.isBoss
                ? `زعيم الفصل (×2) · ${config.modeLabel}`
                : config.isMilestone
                  ? `مرحلة إنجاز (×1.5) · ${config.modeLabel}`
                  : `المرحلة الحالية · ${config.modeLabel}`}
            </span>
          </span>

          <div className="relative flex items-center justify-center">
            {player.animationsEnabled && (
              <span
                className={`absolute w-24 h-24 rounded-full animate-pulse-ring ${
                  config.isBoss ? 'bg-error' : 'bg-secondary'
                }`}
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={() => onStartJourneyStage(stageNumber)}
              aria-label={`المرحلة ${stageNumber} - العب الآن`}
              className={`relative w-20 h-20 rounded-full border-4 border-surface-container border-b-4 shadow-lg flex flex-col items-center justify-center active:translate-y-0.5 transition-transform hover:brightness-105 cursor-pointer ${
                config.isBoss
                  ? 'bg-gradient-to-br from-error to-secondary text-on-error'
                  : 'bg-secondary text-on-secondary'
              }`}
            >
              <span className="font-tile text-tile-lg tabular-nums leading-none">{stageNumber}</span>
              <span className="font-label text-label-sm leading-tight">
                {config.isBoss ? 'تحدي الزعيم' : 'العب الآن'}
              </span>
            </button>
          </div>
        </div>
      );
    }

    if (completed) {
      return (
        <button
          key={stageNumber}
          type="button"
          onClick={() => onStartJourneyStage(stageNumber)}
          aria-label={`إعادة المرحلة ${stageNumber}`}
          className={`flex flex-col items-center group cursor-pointer ${offsetClass}`}
        >
          <div
            className={`relative w-16 h-16 rounded-full border-4 border-surface-container border-b-4 shadow-md flex items-center justify-center group-hover:scale-105 active:translate-y-0.5 transition-transform ${
              config.isBoss
                ? 'bg-secondary text-on-secondary border-on-secondary-container'
                : 'bg-success text-on-success border-on-success-container'
            }`}
          >
            <span className="font-tile text-tile-md tabular-nums">{stageNumber}</span>
            {config.isBoss && (
              <span className="absolute -top-2 bg-error text-on-error text-[10px] font-label px-1.5 rounded-full">
                زعيم
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5 mt-gutter-xs text-secondary">
            {[1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`material-symbols-outlined text-[16px] ${
                  idx <= stars ? 'icon-filled text-secondary' : 'text-outline-variant'
                }`}
              >
                star
              </span>
            ))}
          </div>
          <span className="font-label text-[11px] text-on-surface-variant">{config.modeLabel}</span>
        </button>
      );
    }

    return (
      <button
        key={stageNumber}
        type="button"
        onClick={() =>
          onNotify(
            `أكمل المرحلة ${activeStageNum} أولاً لفتح المرحلة ${stageNumber} (${config.modeLabel}).`
          )
        }
        aria-label={`المرحلة ${stageNumber} مقفلة`}
        className={`flex items-center justify-center cursor-pointer group ${offsetClass}`}
      >
        <div
          className={`w-14 h-14 rounded-full border-2 border-b-4 flex items-center justify-center transition-opacity ${
            config.isBoss
              ? 'bg-error-container/60 border-error text-error'
              : config.isMilestone
                ? 'bg-tertiary-container/60 border-tertiary text-tertiary'
                : 'bg-surface-container-low border-outline-variant text-on-surface-variant opacity-80 group-hover:opacity-100'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {config.isBoss ? 'crown' : 'lock'}
          </span>
        </div>
        <div className="flex flex-col items-start mr-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            {stageNumber}
            {config.isBoss ? ' (زعيم ×2)' : config.isMilestone ? ' (إنجاز ×1.5)' : ''}
          </span>
          <span className="font-label text-[11px] text-on-surface-variant/80">
            {config.modeLabel}
          </span>
        </div>
      </button>
    );
  };

  const dailyDesc =
    DAILY_POOL_DESCRIPTIONS[player.dailyPoolIndex % DAILY_POOL_DESCRIPTIONS.length];

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Featured Hero Card: Daily Genius Challenge */}
      <section aria-label="التحدي اليومي">
        <article className="bg-gradient-to-br from-tertiary to-primary text-on-primary rounded-xl p-gutter-lg lg:p-gutter-xl shadow-md border-b-4 border-on-tertiary-container relative overflow-hidden">
          <div className="flex items-start justify-between gap-gutter-md mb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="inline-flex items-center gap-gutter-xs bg-secondary text-on-secondary px-gutter-md py-gutter-xs rounded-full w-fit">
                <span className="material-symbols-outlined text-[14px] icon-filled" aria-hidden="true">
                  auto_awesome
                </span>
                <span className="font-label text-label-sm">
                  {dailyChallengeCompleted
                    ? `تم الإنجاز · سلسلة ${player.dailyChallengeStreak} أيام`
                    : 'مكافأة مضاعفة ×2'}
                </span>
              </span>
              <h1 className="font-headline text-headline-md lg:text-headline-lg text-on-primary">
                التحدي اليومي
              </h1>
              <p className="font-body text-body-md text-primary-container text-pretty">
                {dailyDesc}
              </p>
            </div>

            <div className="bg-on-tertiary-container border border-on-primary/20 rounded-lg px-gutter-md py-gutter-sm flex flex-col items-center shrink-0">
              <span className="font-label text-label-sm text-primary-container">ينتهي خلال</span>
              <span className="font-headline text-title-md text-secondary tabular-nums" dir="ltr">
                {formatCountdown(countdown)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartDailyChallenge}
            disabled={dailyChallengeCompleted}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary py-gutter-md rounded-lg border-b-4 border-on-secondary-container shadow-md active:translate-y-0.5 active:border-b-2 transition-transform hover:brightness-105 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[20px] icon-filled" aria-hidden="true">
              {dailyChallengeCompleted ? 'replay' : 'play_arrow'}
            </span>
            <span className="font-label text-label-lg">
              {dailyChallengeCompleted ? 'تم إكمال تحدي اليوم' : 'ابدأ التحدي اليومي'}
            </span>
          </button>
        </article>
      </section>

      {/* Offline Daily Rewards, Daily Word, Weekly Tournament & Seasonal Events Hub */}
      <section
        aria-label="الفعاليات والمكافآت"
        className="bg-surface-container rounded-2xl border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
          {[
            { id: 'daily' as const, label: 'الدخول وكلمة اليوم', icon: 'calendar_today' },
            { id: 'events' as const, label: 'البطولة والحدث الموسمي', icon: 'emoji_events' },
            { id: 'missions' as const, label: 'المهام اليومية', icon: 'task_alt' },
          ].map((tab) => {
            const active = eventsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEventsTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface-variant border border-outline-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[16px] icon-filled">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {eventsTab === 'daily' && (
          <div className="flex flex-col gap-gutter-md">
            {/* 7-Day Login Streak Calendar */}
            <div className="bg-surface-container-low rounded-xl border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-title-md text-on-surface">
                  مكافأة الدخول المتواصل (7 أيام)
                </h2>
                <button
                  type="button"
                  disabled={loginClaimedToday}
                  onClick={() => {
                    const res = onClaimLoginReward();
                    if (res.ok) {
                      soundFx.victory(player.soundEnabled, player.vibrationEnabled);
                      onNotify(`تم استلام مكافأة الدخول اليومي: ${res.label}!`);
                    }
                  }}
                  className="bg-secondary text-on-secondary px-gutter-md py-1.5 rounded-lg border-b-2 border-on-secondary-container font-label text-label-sm disabled:opacity-50 cursor-pointer disabled:cursor-default"
                >
                  {loginClaimedToday ? 'تم الاستلام اليوم' : 'استلام مكافأة اليوم'}
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {LOGIN_REWARD_SCHEDULE.map((item, idx) => {
                  const isPast = idx < player.loginStreakDay;
                  const isCurrent = idx === player.loginStreakDay && !loginClaimedToday;
                  return (
                    <div
                      key={item.day}
                      className={`rounded-lg p-1.5 text-center border flex flex-col items-center justify-center gap-0.5 ${
                        isCurrent
                          ? 'bg-secondary-container border-secondary text-on-secondary-container'
                          : isPast
                            ? 'bg-success-container border-success text-on-success-container'
                            : 'bg-surface-container border-outline-variant text-on-surface-variant'
                      }`}
                    >
                      <span className="font-label text-[10px]">يوم {item.day}</span>
                      <span className="font-label text-[10px] font-bold tabular-nums">
                        +{item.coins}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inline Daily Word Challenge */}
            <div className="bg-surface-container-low rounded-xl border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-title text-title-md text-on-surface">كلمة اليوم السريعة</h2>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {dailyWordPuzzle.clue} ({dailyWordPuzzle.category})
                  </p>
                </div>
                <span
                  className={`px-gutter-sm py-0.5 rounded-full font-label text-[11px] ${
                    dailyWordCompleted
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-secondary-container text-on-secondary-container'
                  }`}
                >
                  {dailyWordCompleted ? 'مكتملة' : '+35 عملة'}
                </span>
              </div>

              {dailyWordCompleted ? (
                <div className="bg-success-container text-on-success-container rounded-lg py-gutter-sm text-center font-title text-title-md">
                  أحسنت! كلمة اليوم هي «{dailyWordPuzzle.word}»
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-1.5">
                    {dailyWordChars.map((_, idx) => {
                      const bankIdx = dailyWordSlots[idx];
                      const ch = bankIdx !== null && bankIdx !== undefined ? dailyWordPuzzle.scrambledLetters[bankIdx] : '';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setDailyWordSlots((prev) =>
                              prev.map((v, i) => (i === idx ? null : v))
                            )
                          }
                          className={`w-10 h-10 rounded-lg border-b-2 font-tile text-tile-md flex items-center justify-center cursor-pointer ${
                            ch
                              ? 'bg-primary text-on-primary border-on-primary-container'
                              : 'bg-surface border border-dashed border-outline text-transparent'
                          }`}
                        >
                          {ch || '•'}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {dailyWordPuzzle.scrambledLetters.map((ch, idx) => {
                      const used = dailyWordSlots.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={used}
                          onClick={() => handleDailyWordPick(idx)}
                          className={`w-9 h-9 rounded-lg border font-tile text-body-md flex items-center justify-center ${
                            used
                              ? 'opacity-30 bg-surface-container cursor-default'
                              : 'bg-surface text-on-surface border-outline-variant border-b-2 hover:border-primary cursor-pointer'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {eventsTab === 'events' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <article className="bg-surface-container-low rounded-xl border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] text-secondary font-bold">
                  بطولة نهاية الأسبوع (دون اتصال)
                </span>
                <h2 className="font-title text-title-md text-on-surface">
                  حطّم رقمك القياسي الشخصي
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant tabular-nums">
                  أعلى نتيجة مسجلة: {player.weeklyBestScore} نقطة ({player.weeklyAttempts} محاولات)
                </p>
              </div>
              <button
                type="button"
                onClick={onStartWeeklyTournament}
                className="w-full bg-primary text-on-primary py-gutter-xs rounded-lg font-label text-label-sm cursor-pointer hover:brightness-110"
              >
                دخول جولة البطولة (+75 عملة)
              </button>
            </article>

            <article className="bg-surface-container-low rounded-xl border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] text-tertiary font-bold">
                  حدث موسمي محدود • مهرجان الفصحى
                </span>
                <h2 className="font-title text-title-md text-on-surface">
                  تحدي تصنيف الفئات التراثية
                </h2>
                <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-tertiary rounded-full transition-all"
                    style={{ width: `${Math.min(100, (player.seasonalEventProgress / 5) * 100)}%` }}
                  />
                </div>
                <span className="font-label text-[11px] text-on-surface-variant tabular-nums">
                  التقدم: {player.seasonalEventProgress} / 5 جولات
                </span>
              </div>
              <button
                type="button"
                onClick={onStartSeasonalEvent}
                className="w-full bg-tertiary text-on-tertiary py-gutter-xs rounded-lg font-label text-label-sm cursor-pointer hover:brightness-110"
              >
                العب جولة المهرجان (+70 عملة)
              </button>
            </article>
          </div>
        )}

        {eventsTab === 'missions' && (
          <div className="flex flex-col gap-gutter-sm">
            {missions.map((m) => {
              const done = m.progress >= m.target;
              const claimed = player.claimedMissionIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className="bg-surface-container-low rounded-xl border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-md text-on-surface">{m.title}</span>
                    <span className="font-body text-[12px] text-on-surface-variant">
                      {m.description} ({m.progress}/{m.target})
                    </span>
                  </div>
                  {claimed ? (
                    <span className="font-label text-[11px] bg-success-container text-on-success-container px-gutter-sm py-1 rounded-full shrink-0">
                      مكتملة
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onClaimMissionReward(m.id, m.rewardCoins)) {
                          soundFx.victory(player.soundEnabled, player.vibrationEnabled);
                          onNotify(`تم استلام مكافأة المهمة: +${m.rewardCoins} عملة!`);
                        }
                      }}
                      className="bg-secondary text-on-secondary px-gutter-md py-1.5 rounded-lg border-b-2 border-on-secondary-container font-label text-label-sm shrink-0 cursor-pointer"
                    >
                      استلام +{m.rewardCoins}
                    </button>
                  ) : (
                    <span className="font-label text-[11px] bg-surface-container text-on-surface-variant px-gutter-sm py-1 rounded-full shrink-0 tabular-nums">
                      +{m.rewardCoins} عملة
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2,000-Stage World Selector */}
      <section aria-label="عوالم الرحلة الألفي" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-md text-on-surface">رحلة الألفَي مرحلة</h2>
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={handleJumpToCurrent}
              className="inline-flex items-center gap-1 bg-secondary-container text-on-secondary-container px-gutter-sm py-1 rounded-full font-label text-[11px] cursor-pointer hover:brightness-95"
            >
              <span className="material-symbols-outlined text-[14px] icon-filled">my_location</span>
              <span>المرحلة {activeStageNum} / {TOTAL_JOURNEY_STAGES.toLocaleString('en-US')}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
          {JOURNEY_WORLDS.map((w) => {
            const isSel = w.id === selectedWorldId;
            const hasCurrent = activeStageNum >= w.startStage && activeStageNum <= w.endStage;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => handleSelectWorld(w.id)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-primary text-on-primary shadow-sm'
                    : hasCurrent
                      ? 'bg-secondary-container text-on-secondary-container border border-secondary'
                      : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px] icon-filled">{w.icon}</span>
                <span>
                  العالم {w.id} ({w.startStage}–{w.endStage})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Winding Vertical Journey Path */}
      <section aria-label="خريطة المراحل" className="flex flex-col gap-gutter-lg pb-gutter-lg">
        {/* Selected World Header with Unique Chapter Visual Theme */}
        <div
          className={`w-full flex items-center justify-between bg-gradient-to-l ${activeWorld.bannerClass} text-white rounded-xl px-gutter-lg py-gutter-md shadow-md`}
        >
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeWorld.badgeClass}`}
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[22px] icon-filled">
                {activeWorld.icon}
              </span>
            </span>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-md text-white">{activeWorld.title}</h2>
              <span className="font-body text-[12px] text-white/80">{activeWorld.subtitle}</span>
            </div>
          </div>
          <span className="font-label text-label-sm text-amber-300 tabular-nums shrink-0">
            {pageStart} – {pageEnd}
          </span>
        </div>

        {/* World Stage Window Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-gutter-sm bg-surface-container rounded-lg border border-outline-variant px-gutter-md py-gutter-xs">
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setWorldPage((p) => Math.min(totalPages - 1, p + 1))}
              className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <span className="material-symbols-outlined text-[18px]">expand_less</span>
              <span>مراحل أعلى</span>
            </button>
            <span className="font-label text-[11px] text-on-surface-variant tabular-nums">
              نطاق {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage <= 0}
              onClick={() => setWorldPage((p) => Math.max(0, p - 1))}
              className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <span>مراحل أدنى</span>
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </button>
          </div>
        )}

        {/* Nodes */}
        <div className="flex flex-col items-center gap-gutter-md w-full">
          {visibleStages.map((stageNumber, idx) => (
            <React.Fragment key={stageNumber}>
              {idx > 0 && (
                <div
                  className={`w-1.5 h-6 rounded-full ${
                    isStageCompleted(stageNumber) ? 'bg-success' : 'bg-outline-variant'
                  }`}
                />
              )}
              {renderNode(stageNumber, idx)}
            </React.Fragment>
          ))}
        </div>
      </section>
    </div>
  );
};
