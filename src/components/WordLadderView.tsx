import React, { useEffect, useMemo, useState } from 'react';
import { WORD_LADDER_PUZZLES } from '../data/extendedPuzzlesData';
import { normalizeArabic } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface WordLadderViewProps {
  stageIndex: number;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onSpendCoins: (amount: number) => boolean;
  onUseFreeBooster: (type: 'hints' | 'reveals') => boolean;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary, usedHintsCount?: number) => void;
  onNotify: (message: string) => void;
}

const DISTRACTOR_LETTERS = ['ب', 'ت', 'ر', 'س', 'م', 'ن', 'ل', 'ق', 'ح', 'ج', 'ع', 'ف', 'ك', 'د'];

export const WordLadderView: React.FC<WordLadderViewProps> = ({
  stageIndex,
  journeyStageNumber,
  player,
  onBack,
  onSpendCoins,
  onUseFreeBooster,
  onRecordAttempt,
  onStageComplete,
  onNotify,
}) => {
  const safeIdx = stageIndex % WORD_LADDER_PUZZLES.length;
  const puzzle = WORD_LADDER_PUZZLES[safeIdx];
  const intermediateCount = puzzle.validSteps.length - 2;

  const [completedStepIdx, setCompletedStepIdx] = useState(0); // 0 = startWord already fixed
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [typedWord, setTypedWord] = useState('');
  const [shakeActive, setShakeActive] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setCompletedStepIdx(0);
    setSelectedSlotIdx(null);
    setTypedWord('');
    setShakeActive(false);
    setHintsUsed(0);
  }, [puzzle.id]);

  const currentPrevWord = puzzle.validSteps[completedStepIdx];
  const expectedNextWord = puzzle.validSteps[completedStepIdx + 1];
  const isFinished = completedStepIdx >= intermediateCount;

  // Build curated letter choices for the currently selected slot
  const letterChoices = useMemo(() => {
    if (selectedSlotIdx === null || !expectedNextWord) return [];
    const neededLetter = [...expectedNextWord][selectedSlotIdx];
    const pool = new Set<string>([neededLetter]);
    for (const d of DISTRACTOR_LETTERS) {
      if (pool.size >= 8) break;
      if (d !== [...currentPrevWord][selectedSlotIdx]) {
        pool.add(d);
      }
    }
    return Array.from(pool).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [selectedSlotIdx, expectedNextWord, currentPrevWord]);

  const advanceLadder = (hintDelta = 0) => {
    soundFx.wordSolved(player.soundEnabled);
    onRecordAttempt(true, 1);
    const nextIdx = completedStepIdx + 1;
    const totalHints = hintsUsed + hintDelta;
    setCompletedStepIdx(nextIdx);
    setSelectedSlotIdx(null);
    setTypedWord('');

    if (nextIdx >= intermediateCount) {
      window.setTimeout(() => {
        soundFx.victory(player.soundEnabled);
        onStageComplete(
          {
            stageTitle: `سُلّم الكلمات — ${puzzle.startWord} ← ${puzzle.targetWord}`,
            stageBadge: journeyStageNumber
              ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
              : 'تم تسلّق السُّلّم بنجاح',
            summaryText: `انتقلت من «${puzzle.startWord}» إلى «${puzzle.targetWord}» بتغيير حرف واحد في كل خطوة.`,
            stars: 3,
            coinsEarned: 35,
            streakBonus: 14,
            linguisticFact: {
              word: `«${puzzle.validSteps.join(' ← ')}»`,
              explanation:
                'سلسلة التحول الصرفي بتبديل حرف واحد في كل درجة حتى الوصول إلى الكلمة الهدف.',
            },
            nextAction: {
              type: 'next-extended',
              screen: {
                type: 'word-ladder',
                stageIndex: (safeIdx + 1) % WORD_LADDER_PUZZLES.length,
              },
            },
          },
          totalHints
        );
      }, 600);
    }
  };

  const handlePickReplacementLetter = (letter: string) => {
    if (selectedSlotIdx === null || isFinished) return;
    const prevChars = [...currentPrevWord];
    prevChars[selectedSlotIdx] = letter;
    const candidate = prevChars.join('');

    if (normalizeArabic(candidate) === normalizeArabic(expectedNextWord)) {
      advanceLadder();
    } else {
      soundFx.errorShake(player.soundEnabled);
      setShakeActive(true);
      onRecordAttempt(false, 0);
      window.setTimeout(() => setShakeActive(false), 400);
    }
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFinished) return;
    const normTyped = normalizeArabic(typedWord);
    const normExpected = normalizeArabic(expectedNextWord);
    if (normTyped === normExpected) {
      advanceLadder();
    } else {
      soundFx.errorShake(player.soundEnabled);
      setShakeActive(true);
      onRecordAttempt(false, 0);
      onNotify('تأكد من تغيير حرف واحد فقط لتكوين كلمة عربية صحيحة.');
      window.setTimeout(() => setShakeActive(false), 400);
    }
  };

  const handleStepHint = () => {
    if (isFinished) return;
    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(15)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 15 عملة لتلميح الخطوة.');
      return;
    }
    soundFx.hintReveal(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    advanceLadder(1);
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
                ? `المرحلة ${journeyStageNumber} — سُلّم الكلمات`
                : `سُلّم الكلمات — لغز ${safeIdx + 1}`}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              الخطوة {Math.min(completedStepIdx + 1, intermediateCount)} من {intermediateCount}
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
        {/* Tip + Hint */}
        <div className="flex items-center justify-between gap-gutter-sm bg-surface-container rounded-lg border border-outline-variant px-gutter-md py-gutter-sm">
          <span className="font-body text-body-md text-on-surface-variant">{puzzle.hintTip}</span>
          <button
            type="button"
            onClick={handleStepHint}
            className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-1 rounded-full font-label text-label-sm shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px] icon-filled">lightbulb</span>
            <span>{player.boosters.hints > 0 ? 'تلميح (مجاني)' : 'تلميح (15)'}</span>
          </button>
        </div>

        {/* Ladder Rungs */}
        <section aria-label="درجات السلم" className="flex flex-col items-center gap-gutter-sm">
          {puzzle.validSteps.map((stepWord, idx) => {
            const isStart = idx === 0;
            const isTarget = idx === puzzle.validSteps.length - 1;
            const isSolved = idx <= completedStepIdx || (isTarget && isFinished);
            const isCurrentActive = idx === completedStepIdx + 1 && !isFinished;

            if (isStart || isTarget || isSolved) {
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-xl border-b-4 shadow-sm w-full max-w-xs ${
                    isTarget && !isFinished
                      ? 'bg-primary text-on-primary border-on-primary-container'
                      : 'bg-success text-on-success border-on-success-container animate-word-pop'
                  }`}
                >
                  <span className="font-label text-label-sm opacity-80">
                    {isStart ? 'البداية' : isTarget ? 'الهدف' : `خطوة ${idx}`}
                  </span>
                  <span className="font-tile text-tile-lg tracking-widest">
                    {[...stepWord].join(' ')}
                  </span>
                </div>
              );
            }

            if (isCurrentActive) {
              const baseChars = [...currentPrevWord];
              return (
                <div
                  key={idx}
                  className={`w-full max-w-xs bg-surface-container rounded-xl border-2 border-secondary p-gutter-md shadow-md flex flex-col items-center gap-gutter-sm ${
                    shakeActive ? 'animate-shake' : ''
                  }`}
                >
                  <span className="font-label text-label-sm text-on-secondary-container">
                    اضغط على الحرف الذي تريد تغييره في «{currentPrevWord}»
                  </span>
                  <div className="flex items-center justify-center gap-gutter-sm">
                    {baseChars.map((ch, cIdx) => {
                      const isSlotSelected = selectedSlotIdx === cIdx;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => {
                            soundFx.tileSelect(player.soundEnabled, cIdx);
                            setSelectedSlotIdx(cIdx);
                          }}
                          className={`w-12 h-12 rounded-lg font-tile text-tile-lg flex items-center justify-center border-b-4 cursor-pointer transition-transform ${
                            isSlotSelected
                              ? 'bg-secondary text-on-secondary border-on-secondary-container scale-105'
                              : 'bg-surface-container-low text-on-surface border border-outline-variant border-b-4 hover:border-primary'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={idx}
                className="w-full max-w-xs h-12 rounded-xl bg-surface-container-low border-2 border-dashed border-outline flex items-center justify-center font-label text-label-sm text-on-surface-variant"
              >
                خطوة {idx}
              </div>
            );
          })}
        </section>

        {/* Letter Choices / Direct Input */}
        {!isFinished && (
          <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            {selectedSlotIdx !== null ? (
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-on-surface-variant">
                  اختر الحرف البديل للموضع {selectedSlotIdx + 1}:
                </span>
                <div className="grid grid-cols-4 gap-gutter-sm">
                  {letterChoices.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => handlePickReplacementLetter(ch)}
                      className="h-12 rounded-lg bg-surface-container-low text-on-surface border border-outline-variant border-b-4 font-tile text-tile-md hover:border-primary active:translate-y-0.5 cursor-pointer"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={handleTypedSubmit} className="flex items-center gap-gutter-sm">
                <input
                  type="text"
                  value={typedWord}
                  onChange={(e) => setTypedWord(e.target.value)}
                  placeholder={`أو اكتب الكلمة التالية (${[...currentPrevWord].length} أحرف)...`}
                  className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-title text-title-md text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-lg border-b-4 border-on-primary-container font-label text-label-lg cursor-pointer"
                >
                  تحقق
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
