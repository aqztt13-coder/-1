import React from 'react';
import { VictorySummary } from '../types/game';

interface StageVictoryModalProps {
  summary: VictorySummary;
  onContinue: () => void;
  onCloseToMap: () => void;
  onNotify: (message: string) => void;
}

export const StageVictoryModal: React.FC<StageVictoryModalProps> = ({
  summary,
  onContinue,
  onCloseToMap,
  onNotify,
}) => {
  const handleShare = async () => {
    const shareText = `حققت ${summary.stars} نجوم في «عبقري الكلمات» — ${summary.stageTitle}!\nربحت +${
      summary.coinsEarned + summary.streakBonus
    } عملة ذهبية.`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'عبقري الكلمات',
          text: shareText,
        });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        onNotify('تم نسخ نتيجتك للمشاركة!');
        return;
      }
    } catch {
      // Fallback below
    }
    onNotify('تم تجهيز ملخص نتيجتك بنجاح!');
  };

  const primaryButtonLabel =
    summary.nextAction.type === 'next-crossword' || summary.nextAction.type === 'next-extended'
      ? 'المرحلة التالية'
      : summary.nextAction.type === 'return-modes'
        ? 'العودة إلى الأوضاع'
        : 'العودة إلى الخريطة';

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/95 flex items-center justify-center p-page-margin overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة الفوز والمكافآت"
    >
      <main className="w-full max-w-md bg-surface rounded-xl border-2 border-secondary p-gutter-xl shadow-2xl flex flex-col items-center text-center gap-gutter-lg relative z-10 mt-6">
        {/* 3 Animated Gold Stars */}
        <div className="flex items-end justify-center gap-gutter-sm -mt-12 bg-surface-container px-gutter-lg py-gutter-sm rounded-full border-2 border-secondary shadow-lg">
          <span
            className={`material-symbols-outlined text-[36px] animate-star-pop ${
              summary.stars >= 1 ? 'text-secondary icon-filled' : 'text-outline-variant'
            }`}
            aria-hidden="true"
          >
            star
          </span>
          <span
            className={`material-symbols-outlined text-[48px] animate-star-pop -translate-y-1 ${
              summary.stars >= 2 ? 'text-secondary icon-filled' : 'text-outline-variant'
            }`}
            aria-hidden="true"
          >
            star
          </span>
          <span
            className={`material-symbols-outlined text-[36px] animate-star-pop ${
              summary.stars >= 3 ? 'text-secondary icon-filled' : 'text-outline-variant'
            }`}
            aria-hidden="true"
          >
            star
          </span>
        </div>

        {/* Headline & Stage Summary */}
        <div className="flex flex-col items-center gap-gutter-xs">
          <span className="font-label text-label-sm bg-success-container text-on-success-container px-gutter-md py-gutter-xs rounded-full">
            {summary.stageBadge}
          </span>
          <h1 className="font-display text-display-lg-mobile text-on-surface">
            {summary.stars === 3 ? 'عبقري!' : summary.stars === 2 ? 'أحسنت!' : 'ممتاز!'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            {summary.summaryText}
          </p>
        </div>

        {/* Rewards Row: Coins + Streak Bonus */}
        <div className="w-full grid grid-cols-2 gap-gutter-md">
          <div className="bg-secondary-container border border-secondary rounded-lg p-gutter-md flex flex-col items-center gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs text-on-secondary-container">
              <span className="material-symbols-outlined text-[22px] icon-filled" aria-hidden="true">
                monetization_on
              </span>
              <span className="font-headline text-headline-md tabular-nums" dir="ltr">
                +{summary.coinsEarned}
              </span>
            </div>
            <span className="font-label text-label-sm text-on-secondary-container">عملة المرحلة</span>
          </div>

          <div className="bg-tertiary-container border border-tertiary/30 rounded-lg p-gutter-md flex flex-col items-center gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs text-on-tertiary-container">
              <span className="material-symbols-outlined text-[22px] icon-filled" aria-hidden="true">
                local_fire_department
              </span>
              <span className="font-headline text-headline-md tabular-nums" dir="ltr">
                +{summary.streakBonus}
              </span>
            </div>
            <span className="font-label text-label-sm text-on-tertiary-container">
              مكافأة السلسلة
            </span>
          </div>
        </div>

        {/* Word of the Day Linguistic Fact Card */}
        <article className="w-full bg-surface-container rounded-lg border border-outline-variant p-gutter-lg text-right flex flex-col gap-gutter-xs shadow-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span
                className="material-symbols-outlined text-[18px] text-tertiary icon-filled"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <h2 className="font-title text-title-md text-on-surface">
                كلمة اليوم: {summary.linguisticFact.word}
              </h2>
            </div>
            <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-gutter-sm py-0.5 rounded-full whitespace-nowrap">
              فائدة لغوية
            </span>
          </header>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            {summary.linguisticFact.explanation}
          </p>
        </article>

        {/* Primary CTA & Secondary Actions */}
        <div className="w-full flex flex-col gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={onContinue}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-md rounded-lg border-b-4 border-on-primary-container shadow-md active:translate-y-0.5 active:border-b-2 transition-transform cursor-pointer"
          >
            <span className="font-label text-label-lg">{primaryButtonLabel}</span>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <div className="flex items-center justify-center gap-gutter-lg">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-gutter-xs py-gutter-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                share
              </span>
              <span className="font-label text-label-sm">مشاركة النتيجة</span>
            </button>

            {(summary.nextAction.type === 'next-crossword' ||
              summary.nextAction.type === 'next-extended') && (
              <button
                type="button"
                onClick={onCloseToMap}
                className="inline-flex items-center justify-center gap-gutter-xs py-gutter-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  explore
                </span>
                <span className="font-label text-label-sm">الخريطة</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
