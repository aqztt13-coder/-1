import React, { useEffect, useState } from 'react';
import { SPELLING_DETECTIVE_PUZZLES } from '../data/extendedPuzzlesData';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface SpellingDetectiveViewProps {
  stageIndex: number;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary) => void;
}

const ROUNDS_PER_STAGE = 5;

export const SpellingDetectiveView: React.FC<SpellingDetectiveViewProps> = ({
  stageIndex,
  journeyStageNumber,
  player,
  onBack,
  onRecordAttempt,
  onStageComplete,
}) => {
  const startOffset = (stageIndex * ROUNDS_PER_STAGE) % SPELLING_DETECTIVE_PUZZLES.length;
  const stageRounds = Array.from({ length: ROUNDS_PER_STAGE }).map(
    (_, idx) => SPELLING_DETECTIVE_PUZZLES[(startOffset + idx) % SPELLING_DETECTIVE_PUZZLES.length]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setSolved(false);
    setWrongPicks([]);
    setMistakes(0);
  }, [stageIndex]);

  const current = stageRounds[roundIdx];

  const handlePickOption = (opt: string) => {
    if (solved || wrongPicks.includes(opt)) return;
    if (opt === current.correctOption) {
      soundFx.wordSolved(player.soundEnabled);
      setSolved(true);
      onRecordAttempt(true, 1);
    } else {
      soundFx.errorShake(player.soundEnabled);
      setWrongPicks((prev) => [...prev, opt]);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
    }
  };

  const handleTapToken = (idx: number, token: string) => {
    const key = `${idx}-${token}`;
    if (solved || wrongPicks.includes(key)) return;
    if (idx === current.wrongTokenIndex) {
      soundFx.wordSolved(player.soundEnabled);
      setSolved(true);
      onRecordAttempt(true, 1);
    } else {
      soundFx.errorShake(player.soundEnabled);
      setWrongPicks((prev) => [...prev, key]);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
    }
  };

  const handleNext = () => {
    if (roundIdx + 1 < stageRounds.length) {
      setRoundIdx((i) => i + 1);
      setSolved(false);
      setWrongPicks([]);
    } else {
      soundFx.victory(player.soundEnabled);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      onStageComplete({
        stageTitle: `صائد الأخطاء الإملائية — المجموعة ${stageIndex + 1}`,
        stageBadge: journeyStageNumber
          ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
          : 'أحسنت أيها المدقق اللغوي!',
        summaryText:
          mistakes === 0
            ? 'اكتشفت جميع الأخطاء الإملائية دون أي هفوة!'
            : `أتممت 5 تحديات إملائية وحصلت على ${stars} نجوم.`,
        stars,
        coinsEarned: 35,
        streakBonus: 14,
        linguisticFact: {
          word: `«${current.correction}»`,
          explanation: current.rule,
        },
        nextAction: {
          type: 'next-extended',
          screen: {
            type: 'spelling-detective',
            stageIndex: (stageIndex + 1) % Math.ceil(SPELLING_DETECTIVE_PUZZLES.length / ROUNDS_PER_STAGE),
          },
        },
      });
    }
  };

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
      <header className="bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant border-b-2 active:translate-y-0.5 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>

          <div className="flex flex-col items-center text-center">
            <h1 className="font-headline text-title-md text-on-surface">
              {journeyStageNumber
                ? `المرحلة ${journeyStageNumber} — صائد الأخطاء`
                : 'صائد الأخطاء الإملائية'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              السؤال {roundIdx + 1} من {stageRounds.length}
            </span>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-gutter-xs rounded-full shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] icon-filled">
              monetization_on
            </span>
            <span className="font-label text-label-sm tabular-nums">
              {player.coins.toLocaleString('en-US')}
            </span>
          </span>
        </div>
      </header>

      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col justify-between gap-gutter-lg">
        {/* Prompt Card */}
        <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md">
          <span className="inline-flex items-center gap-gutter-xs bg-primary-container text-on-primary-container px-gutter-md py-gutter-xs rounded-full font-label text-label-sm">
            <span className="material-symbols-outlined text-[16px] icon-filled">spellcheck</span>
            <span>
              {current.style === 'pick-correct'
                ? 'اختر الرسم الإملائي الصحيح'
                : 'اكشف الخطأ داخل الجملة'}
            </span>
          </span>

          <h2 className="font-headline text-headline-md text-on-surface">
            {current.style === 'pick-correct'
              ? 'أيٌّ من الكلمات التالية مكتوبة كتابة إملائية صحيحة؟'
              : 'اضغط على الكلمة التي تحتوي على خطأ إملائي:'}
          </h2>
        </section>

        {/* Challenge Body */}
        {current.style === 'pick-correct' && current.options ? (
          <section className="grid grid-cols-2 gap-gutter-md">
            {current.options.map((opt) => {
              const isCorrect = solved && opt === current.correctOption;
              const isWrong = wrongPicks.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={solved || isWrong}
                  onClick={() => handlePickOption(opt)}
                  className={`h-20 rounded-xl font-headline text-headline-md flex items-center justify-center border-b-4 transition-all cursor-pointer ${
                    isCorrect
                      ? 'bg-success text-on-success border-on-success-container shadow-md animate-word-pop'
                      : isWrong
                        ? 'bg-error-container text-on-error-container border-error/40 animate-shake'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm hover:border-primary active:translate-y-0.5'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </section>
        ) : (
          <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-xl shadow-sm flex flex-wrap items-center justify-center gap-gutter-sm">
            {(current.sentenceTokens ?? []).map((token, idx) => {
              const key = `${idx}-${token}`;
              const isTarget = solved && idx === current.wrongTokenIndex;
              const isWrongTap = wrongPicks.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  disabled={solved || isWrongTap}
                  onClick={() => handleTapToken(idx, token)}
                  className={`px-gutter-md py-gutter-sm rounded-lg font-headline text-headline-md border-b-2 transition-all cursor-pointer ${
                    isTarget
                      ? 'bg-success text-on-success border-on-success-container animate-word-pop'
                      : isWrongTap
                        ? 'bg-error-container text-on-error-container border-error/40 animate-shake'
                        : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary active:translate-y-0.5'
                  }`}
                >
                  {isTarget ? current.correction : token}
                </button>
              );
            })}
          </section>
        )}

        {/* Linguistic Rule Feedback */}
        {solved ? (
          <section className="bg-success-container border border-success rounded-xl p-gutter-lg flex flex-col gap-gutter-md animate-word-pop">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-success-container">
                الصواب: «{current.correction}»
              </span>
              <p className="font-body text-body-md text-on-success-container">
                <strong>القاعدة الإملائية:</strong> {current.rule}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="w-full bg-primary text-on-primary py-gutter-md rounded-lg border-b-4 border-on-primary-container font-label text-label-lg cursor-pointer"
            >
              {roundIdx + 1 < stageRounds.length ? 'السؤال التالي' : 'إنهاء واستلام المكافأة'}
            </button>
          </section>
        ) : (
          <div className="h-12 flex items-center justify-center font-label text-label-sm text-on-surface-variant">
            دقّق في الهمزات والتاء المربوطة والألف اللينة
          </div>
        )}
      </main>
    </div>
  );
};
