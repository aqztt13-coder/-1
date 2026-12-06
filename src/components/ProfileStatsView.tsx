import React, { useState } from 'react';
import { ACHIEVEMENTS_LIST } from '../data/puzzles';
import { getNextRankName, getPlayerRank } from '../hooks/usePlayerState';
import { AchievementBadge, PlayerState } from '../types/game';
import { getAchievementProgress } from '../utils/playerStateSecurity';
import { soundFx } from '../utils/sound';

interface ProfileStatsViewProps {
  player: PlayerState;
  onClaimAchievementReward?: (badgeId: string, rewardCoins: number) => boolean;
  onNotify?: (message: string) => void;
}

export const ProfileStatsView: React.FC<ProfileStatsViewProps> = ({
  player,
  onClaimAchievementReward,
  onNotify,
}) => {
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);

  const circumference = 264;
  const xpRatio = player.xpGoal > 0 ? Math.min(1, player.xp / player.xpGoal) : 0;
  const strokeDashoffset = Math.round(circumference * (1 - xpRatio));

  const accuracyPct =
    player.totalAttempts > 0
      ? Math.min(100, Math.round((player.correctAttempts / player.totalAttempts) * 100))
      : 94;

  const completedStagesTotal = 39 + player.completedStageIds.length;

  const getBadgeProgress = (badge: AchievementBadge): number =>
    getAchievementProgress(player, badge);

  const unlockedCount = ACHIEVEMENTS_LIST.filter(
    (b) => getBadgeProgress(b) >= b.target
  ).length;

  const handleClaimBadge = (badge: AchievementBadge) => {
    if (!onClaimAchievementReward) return;
    const ok = onClaimAchievementReward(badge.id, badge.rewardCoins);
    if (ok) {
      soundFx.victory(player.soundEnabled, player.vibrationEnabled);
      onNotify?.(`تم استلام مكافأة الوسام: +${badge.rewardCoins} عملة ذهبية!`);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Genius IQ / XP Progress Ring Card */}
      <section aria-label="مستوى الذكاء اللغوي">
        <article className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex items-center gap-gutter-lg">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-surface-container-low" strokeWidth="10" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
                {player.linguisticIq}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">IQ لغوي</span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs flex-1">
            <span className="font-label text-label-sm bg-secondary-container text-on-secondary-container px-gutter-sm py-0.5 rounded-full w-fit">
              المستوى {player.level}
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              {getPlayerRank(player.level)}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant tabular-nums">
              {player.xp.toLocaleString('en-US')} / {player.xpGoal.toLocaleString('en-US')} نقطة
              خبرة للترقية إلى «{getNextRankName(player.level)}».
            </p>
          </div>
        </article>
      </section>

      {/* 4-Card Stats Grid */}
      <section aria-label="إحصائيات الأداء" className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">الكلمات المحلولة</span>
            <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
              spellcheck
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {player.solvedWordsCount.toLocaleString('en-US')}
          </span>
        </div>

        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">أطول سلسلة</span>
            <span
              className="material-symbols-outlined text-[20px] text-error icon-filled"
              aria-hidden="true"
            >
              local_fire_department
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {player.longestStreak} يوم
          </span>
        </div>

        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">نسبة الدقة</span>
            <span
              className="material-symbols-outlined text-[20px] text-success icon-filled"
              aria-hidden="true"
            >
              verified
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {accuracyPct}%
          </span>
        </div>

        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">المراحل المكتملة</span>
            <span
              className="material-symbols-outlined text-[20px] text-secondary icon-filled"
              aria-hidden="true"
            >
              emoji_events
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {completedStagesTotal}
          </span>
        </div>

        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">دقة متواصلة</span>
            <span className="material-symbols-outlined text-[20px] text-tertiary icon-filled" aria-hidden="true">
              bolt
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {player.bestCorrectStreak} إجابة
          </span>
        </div>

        <div className="bg-surface-container rounded-lg border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">بلا تلميح</span>
            <span className="material-symbols-outlined text-[20px] text-success icon-filled" aria-hidden="true">
              psychology
            </span>
          </div>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {player.noHintStagesCount} مراحل
          </span>
        </div>
      </section>

      {/* Unlockable Arabic Achievement Badges */}
      <section aria-label="الأوسمة والإنجازات" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">الأوسمة والإنجازات</h2>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            {unlockedCount} / {ACHIEVEMENTS_LIST.length} مفتوحة
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          {ACHIEVEMENTS_LIST.map((badge) => {
            const currentVal = getBadgeProgress(badge);
            const isUnlocked = currentVal >= badge.target;
            const isClaimed = player.claimedAchievementIds.includes(badge.id);

            if (isUnlocked) {
              return (
                <div
                  key={badge.id}
                  className={`bg-surface-container rounded-xl border p-gutter-md shadow-sm flex items-center justify-between gap-gutter-sm ${
                    isClaimed ? 'border-outline-variant' : 'border-secondary border-2'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedBadge(badge)}
                    className="flex items-center gap-gutter-sm min-w-0 flex-1 text-right cursor-pointer"
                  >
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${badge.containerClass}`}
                    >
                      <span className="material-symbols-outlined text-[22px] icon-filled">
                        {badge.icon}
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface truncate">
                        {badge.title}
                      </span>
                      <span className="font-label text-label-sm text-on-success-container">
                        {isClaimed ? 'مكتمل ومستلم' : `جاهز (+${badge.rewardCoins} عملة)`}
                      </span>
                    </div>
                  </button>

                  {!isClaimed && onClaimAchievementReward && (
                    <button
                      type="button"
                      onClick={() => handleClaimBadge(badge)}
                      className="bg-secondary text-on-secondary px-gutter-sm py-gutter-xs rounded-lg border-b-2 border-on-secondary-container font-label text-[11px] shrink-0 cursor-pointer hover:brightness-105"
                    >
                      استلام
                    </button>
                  )}
                </div>
              );
            }

            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setSelectedBadge(badge)}
                className="text-right bg-surface-container-low rounded-xl border border-dashed border-outline p-gutter-md flex items-center gap-gutter-sm hover:border-primary transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 border border-outline-variant">
                  <span className="material-symbols-outlined text-[22px]">lock</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface-variant truncate">
                    {badge.title}
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {currentVal} / {badge.target} • مكافأة +{badge.rewardCoins}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedBadge && (
        <div
          className="fixed inset-0 z-50 bg-primary/60 flex items-center justify-center p-page-margin"
          role="dialog"
          aria-modal="true"
          aria-label={selectedBadge.title}
        >
          <div className="w-full max-w-sm bg-surface rounded-xl border border-outline-variant p-gutter-xl shadow-2xl flex flex-col items-center text-center gap-gutter-md">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center ${selectedBadge.containerClass}`}
            >
              <span className="material-symbols-outlined text-[32px] icon-filled">
                {selectedBadge.icon}
              </span>
            </div>
            <h3 className="font-headline text-headline-md text-on-surface">
              {selectedBadge.title}
            </h3>
            <p className="font-body text-body-md text-on-surface-variant">
              {selectedBadge.description}
            </p>
            <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-gutter-md py-gutter-xs rounded-full tabular-nums">
              التقدم: {Math.min(selectedBadge.target, getBadgeProgress(selectedBadge))} /{' '}
              {selectedBadge.target}
            </span>

            {getBadgeProgress(selectedBadge) >= selectedBadge.target &&
              !player.claimedAchievementIds.includes(selectedBadge.id) &&
              onClaimAchievementReward && (
                <button
                  type="button"
                  onClick={() => {
                    handleClaimBadge(selectedBadge);
                    setSelectedBadge(null);
                  }}
                  className="w-full bg-secondary text-on-secondary py-gutter-sm rounded-lg border-b-4 border-on-secondary-container font-label text-label-lg cursor-pointer"
                >
                  استلام المكافأة (+{selectedBadge.rewardCoins} عملة)
                </button>
              )}

            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="w-full bg-primary text-on-primary py-gutter-sm rounded-lg font-label text-label-lg cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
