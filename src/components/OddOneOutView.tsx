import React, { useEffect, useState } from 'react';
import { ODD_ONE_OUT_PUZZLES } from '../data/extendedPuzzlesData';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface OddOneOutViewProps {
  stageIndex: number;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary) => void;
}

const ROUNDS_PER_STAGE = 5;

export const OddOneOutView: React.FC<OddOneOutViewProps> = ({
  stageIndex,
  journeyStageNumber,
  player,
  onBack,
  onRecordAttempt,
  onStageComplete,
}) => {
  const totalStages = Math.floor(ODD_ONE_OUT_PUZZLES.length / ROUNDS_PER_STAGE);
  const safeStageIdx = stageIndex % totalStages;
  const stageRounds = ODD_ONE_OUT_PUZZLES.slice(
    safeStageIdx * ROUNDS_PER_STAGE,
    (safeStageIdx + 1) * ROUNDS_PER_STAGE
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [wrongWords, setWrongWords] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setSelectedWord(null);
    setWrongWords([]);
    setMistakes(0);
  }, [stageIndex]);

  const currentRound = stageRounds[roundIdx];
  const isRoundSolved = selectedWord === currentRound.oddWord;

  const handlePickWord = (word: string) => {
    if (isRoundSolved || wrongWords.includes(word)) return;
    if (word === currentRound.oddWord) {
      soundFx.wordSolved(player.soundEnabled);
      setSelectedWord(word);
      onRecordAttempt(true, 1);
    } else {
      soundFx.errorShake(player.soundEnabled);
      setWrongWords((prev) => [...prev, word]);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
    }
  };

  const handleNextRound = () => {
    if (roundIdx + 1 < stageRounds.length) {
      setRoundIdx((i) => i + 1);
      setSelectedWord(null);
      setWrongWords([]);
    } else {
      soundFx.victory(player.soundEnabled);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      onStageComplete({
        stageTitle: `الكلمة الدخيلة — المجموعة ${safeStageIdx + 1}`,
        stageBadge: journeyStageNumber
          ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
          : 'تم اجتياز جولة الكلمة الدخيلة',
        summaryText:
          mistakes === 0
            ? 'ميزت جميع الكلمات الدخيلة بدقة 100% ومن المرة الأولى!'
            : `أتممت 5 جولات بنجاح وحصلت على ${stars} نجوم.`,
        stars,
        coinsEarned: 30,
        streakBonus: 10,
        linguisticFact: {
          word: '«شَاذّ / دَخِيل»',
          explanation:
            'اللفظ الخارج عن النسق العام أو القاعدة المطّردة في المجموعة اللغوية أو الدلالية.',
        },
        nextAction: {
          type: 'next-extended',
          screen: {
            type: 'odd-one-out',
            stageIndex: (safeStageIdx + 1) % totalStages,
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
                ? `المرحلة ${journeyStageNumber} — الكلمة الدخيلة`
                : `الكلمة الدخيلة — المجموعة ${safeStageIdx + 1}`}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              الجولة {roundIdx + 1} من {stageRounds.length}
            </span>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-gutter-xs rounded-full shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] icon-filled" aria-hidden="true">
              monetization_on
            </span>
            <span className="font-label text-label-sm tabular-nums">
              {player.coins.toLocaleString('en-US')}
            </span>
          </span>
        </div>
      </header>

      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col justify-between gap-gutter-lg">
        <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs bg-error-container text-on-error-container px-gutter-md py-gutter-xs rounded-full">
            <span className="material-symbols-outlined text-[16px] icon-filled">filter_alt</span>
            <span className="font-label text-label-sm">{currentRound.category}</span>
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            اختر الكلمة الدخيلة التي لا تنتمي إلى المجموعة
          </h2>
        </section>

        {/* Word Cards */}
        <section aria-label="الكلمات الخمس" className="flex flex-col gap-gutter-sm">
          {currentRound.words.map((word) => {
            const isCorrect = isRoundSolved && word === currentRound.oddWord;
            const isWrong = wrongWords.includes(word);
            const isDimmed = isRoundSolved && word !== currentRound.oddWord;

            return (
              <button
                key={word}
                type="button"
                disabled={isRoundSolved || isWrong}
                onClick={() => handlePickWord(word)}
                className={`w-full py-gutter-md px-gutter-lg rounded-xl border-b-4 font-headline text-headline-md flex items-center justify-between transition-all cursor-pointer ${
                  isCorrect
                    ? 'bg-success text-on-success border-on-success-container shadow-md animate-word-pop'
                    : isWrong
                      ? 'bg-error-container text-on-error-container border-error/40 animate-shake'
                      : isDimmed
                        ? 'bg-surface-container-low text-on-surface-variant border-outline-variant opacity-60'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm hover:border-primary active:translate-y-0.5'
                }`}
              >
                <span>{word}</span>
                {isCorrect && (
                  <span className="material-symbols-outlined text-[24px] icon-filled">
                    check_circle
                  </span>
                )}
                {isWrong && (
                  <span className="material-symbols-outlined text-[24px]">cancel</span>
                )}
              </button>
            );
          })}
        </section>

        {/* Explanation & Next Button */}
        {isRoundSolved ? (
          <section className="bg-success-container border border-success rounded-xl p-gutter-lg flex flex-col gap-gutter-md animate-word-pop">
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-on-success-container icon-filled mt-0.5">
                auto_awesome
              </span>
              <p className="font-body text-body-lg text-on-success-container">
                <strong>السبب:</strong> {currentRound.reason}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNextRound}
              className="w-full bg-primary text-on-primary py-gutter-md rounded-lg border-b-4 border-on-primary-container font-label text-label-lg cursor-pointer"
            >
              {roundIdx + 1 < stageRounds.length ? 'الجولة التالية' : 'إنهاء المرحلة واستلام المكافأة'}
            </button>
          </section>
        ) : (
          <div className="h-12 flex items-center justify-center text-on-surface-variant font-label text-label-sm">
            اضغط على الكلمة المختلفة دلاليًا أو نحويًا
          </div>
        )}
      </main>
    </div>
  );
};
