import React, { useCallback, useEffect, useState } from 'react';
import { displayWheelLetter, normalizeArabic } from '../data/puzzles';
import { ClueModeStage, PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface CluePuzzleViewProps {
  modeStage: ClueModeStage;
  player: PlayerState;
  onBack: () => void;
  onSpendCoins: (amount: number) => boolean;
  onUseFreeBooster: (type: 'hints' | 'reveals') => boolean;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary) => void;
  onNotify: (message: string) => void;
}

interface PlacedSlot {
  letter: string;
  bankIndex: number | null;
  locked: boolean;
}

export const CluePuzzleView: React.FC<CluePuzzleViewProps> = ({
  modeStage,
  player,
  onBack,
  onSpendCoins,
  onUseFreeBooster,
  onRecordAttempt,
  onStageComplete,
  onNotify,
}) => {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const currentPuzzle = modeStage.puzzles[puzzleIndex];
  const answerChars = [...currentPuzzle.answer];

  const [slots, setSlots] = useState<(PlacedSlot | null)[]>(() =>
    Array.from({ length: answerChars.length }, () => null)
  );
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [mistakes, setMistakes] = useState(0);

  // Reset slots when moving to a new puzzle
  useEffect(() => {
    const chars = [...modeStage.puzzles[puzzleIndex].answer];
    setSlots(Array.from({ length: chars.length }, () => null));
    setStatus('playing');
  }, [puzzleIndex, modeStage]);

  const usedBankIndices = new Set<number>(
    slots
      .map((s) => s?.bankIndex)
      .filter((idx): idx is number => idx !== null && idx !== undefined)
  );

  const advanceOrFinish = useCallback(() => {
    if (puzzleIndex + 1 < modeStage.puzzles.length) {
      setPuzzleIndex((i) => i + 1);
    } else {
      soundFx.victory(player.soundEnabled);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      onStageComplete({
        stageTitle: modeStage.stageLabel,
        stageBadge: `تم اجتياز تحدي «${modeStage.title}» بنجاح`,
        summaryText:
          mistakes === 0
            ? `أنهيت جميع ألغاز «${modeStage.title}» بدقة 100% ودون أي أخطاء.`
            : `أنهيت جميع ألغاز «${modeStage.title}» وحصلت على ${stars} نجوم.`,
        stars,
        coinsEarned: modeStage.rewardCoins,
        streakBonus: modeStage.streakBonus,
        linguisticFact: modeStage.linguisticFact,
        nextAction: { type: 'return-modes' },
      });
    }
  }, [puzzleIndex, modeStage, mistakes, player.soundEnabled, onStageComplete]);

  // Check completion whenever slots fill up
  useEffect(() => {
    if (status !== 'playing') return;
    if (slots.every((s) => s !== null)) {
      const attempt = normalizeArabic(slots.map((s) => s!.letter).join(''));
      const target = normalizeArabic(currentPuzzle.answer);
      if (attempt === target) {
        setStatus('correct');
        soundFx.wordSolved(player.soundEnabled);
        onRecordAttempt(true, 1);
        const timer = window.setTimeout(() => {
          advanceOrFinish();
        }, 650);
        return () => window.clearTimeout(timer);
      } else {
        setStatus('wrong');
        soundFx.errorShake(player.soundEnabled);
        setMistakes((m) => m + 1);
        onRecordAttempt(false, 0);
        const timer = window.setTimeout(() => {
          setStatus('playing');
        }, 480);
        return () => window.clearTimeout(timer);
      }
    }
  }, [slots, status, currentPuzzle.answer, player.soundEnabled, onRecordAttempt, advanceOrFinish]);

  const handleSelectBankLetter = (bankIndex: number, letter: string) => {
    if (status !== 'playing' || usedBankIndices.has(bankIndex)) return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    soundFx.tileSelect(player.soundEnabled, emptyIdx);
    setSlots((prev) => {
      const next = [...prev];
      next[emptyIdx] = { letter, bankIndex, locked: false };
      return next;
    });
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (status !== 'playing') return;
    const item = slots[slotIdx];
    if (!item || item.locked) return;
    soundFx.tileSelect(player.soundEnabled, 0);
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  };

  const handleBackspace = () => {
    if (status !== 'playing') return;
    for (let i = slots.length - 1; i >= 0; i--) {
      if (slots[i] && !slots[i]!.locked) {
        handleRemoveSlot(i);
        return;
      }
    }
  };

  const handleHintLetter = () => {
    if (status !== 'playing') return;
    // Find first slot that is empty or doesn't match target letter
    const targetIdx = answerChars.findIndex((ch, idx) => {
      const placed = slots[idx];
      return !placed || normalizeArabic(placed.letter) !== normalizeArabic(ch);
    });
    if (targetIdx === -1) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(20)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 20 عملة لاستخدام تلميح الحرف.');
      return;
    }

    const correctChar = answerChars[targetIdx];
    // Find matching unused bank index if present so the bank reflects it cleanly
    const matchingBankIdx = currentPuzzle.letterBank.findIndex(
      (b, idx) =>
        normalizeArabic(b) === normalizeArabic(correctChar) && !usedBankIndices.has(idx)
    );

    soundFx.hintReveal(player.soundEnabled);
    setSlots((prev) => {
      const next = [...prev];
      next[targetIdx] = {
        letter: correctChar,
        bankIndex: matchingBankIdx !== -1 ? matchingBankIdx : null,
        locked: true,
      };
      return next;
    });
  };

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
      {/* Contextual Top Bar */}
      <header className="bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="العودة للأوضاع"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant border-b-2 active:translate-y-0.5 transition-transform shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>

          <div className="flex flex-col items-center text-center">
            <h1 className="font-headline text-title-md text-on-surface">
              {modeStage.stageLabel}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              اللغز {puzzleIndex + 1} من {modeStage.puzzles.length}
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
        {/* Clue Card */}
        <section aria-label="بطاقة اللغز">
          <article className="bg-surface-container rounded-lg border border-outline-variant border-b-4 p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container px-gutter-md py-gutter-xs rounded-full">
              <span className="material-symbols-outlined text-[16px] icon-filled" aria-hidden="true">
                menu_book
              </span>
              <span className="font-label text-label-sm">{currentPuzzle.categoryLabel}</span>
            </span>

            <p className="font-headline text-headline-lg text-on-surface leading-relaxed text-balance">
              {currentPuzzle.promptBefore}
              <span className="inline-block px-gutter-md py-0.5 mx-1 rounded-md bg-secondary-container text-on-secondary-container border-b-2 border-secondary min-w-[68px]">
                {status === 'correct' ? currentPuzzle.answer : '.......'}
              </span>
              {currentPuzzle.promptAfter}
            </p>

            {/* Expressive Visual Icon Clue Row */}
            <div className="flex items-center gap-gutter-sm bg-surface-container-low px-gutter-md py-gutter-sm rounded-full border border-outline-variant">
              {currentPuzzle.clueIcons.map((ci, idx) => (
                <span
                  key={idx}
                  className={`material-symbols-outlined text-[20px] icon-filled ${ci.colorClass}`}
                  aria-hidden="true"
                >
                  {ci.icon}
                </span>
              ))}
              <span className="font-label text-label-sm text-on-surface-variant">
                {currentPuzzle.clueText}
              </span>
            </div>
          </article>
        </section>

        {/* Middle Answer Letter Boxes */}
        <section aria-label="مربعات الإجابة" className="flex flex-col items-center gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            الكلمة المطلوبة ({answerChars.length} أحرف)
          </span>
          <div
            className={`flex items-center justify-center flex-wrap gap-gutter-sm ${
              status === 'wrong' ? 'animate-shake' : ''
            }`}
          >
            {answerChars.map((_, idx) => {
              const slot = slots[idx];
              if (status === 'correct' || slot?.locked) {
                return (
                  <div
                    key={idx}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-success text-on-success border-b-4 border-on-success-container shadow-md flex items-center justify-center font-tile text-tile-lg animate-word-pop"
                  >
                    {slot ? displayWheelLetter(slot.letter) : ''}
                  </div>
                );
              }
              if (slot) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label={`إزالة حرف ${slot.letter}`}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-surface-container text-on-surface border-2 ${
                      status === 'wrong' ? 'border-error' : 'border-primary'
                    } border-b-4 shadow-sm flex items-center justify-center font-tile text-tile-lg cursor-pointer active:translate-y-0.5 transition-transform`}
                  >
                    {displayWheelLetter(slot.letter)}
                  </button>
                );
              }
              return (
                <div
                  key={idx}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-surface-container-low border-2 border-dashed border-outline shadow-inner flex items-center justify-center"
                />
              );
            })}
          </div>
        </section>

        {/* Bottom Tactile Arabic Letter Bank + Hint */}
        <section
          aria-label="لوحة الحروف"
          className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="grid grid-cols-5 gap-gutter-sm">
            {currentPuzzle.letterBank.map((letter, idx) => {
              const isUsed = usedBankIndices.has(idx);
              return (
                <button
                  key={`${idx}-${letter}`}
                  type="button"
                  disabled={isUsed || status !== 'playing'}
                  onClick={() => handleSelectBankLetter(idx, letter)}
                  className={`h-12 rounded-md flex items-center justify-center font-tile text-tile-md transition-transform ${
                    isUsed
                      ? 'bg-surface-container-low text-on-surface/40 border border-dashed border-outline cursor-default'
                      : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm active:translate-y-0.5 hover:border-primary cursor-pointer'
                  }`}
                >
                  {displayWheelLetter(letter)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={handleBackspace}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-md rounded-lg bg-surface-container-low text-on-surface border border-outline-variant border-b-4 active:translate-y-0.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                backspace
              </span>
              <span className="font-label text-label-lg">مسح</span>
            </button>

            <button
              type="button"
              onClick={handleHintLetter}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary px-gutter-lg py-gutter-md rounded-lg border-b-4 border-on-secondary-container shadow-md active:translate-y-0.5 cursor-pointer hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[20px] icon-filled" aria-hidden="true">
                lightbulb
              </span>
              <span className="font-label text-label-lg tabular-nums">
                {player.boosters.hints > 0
                  ? `تلميح حرف (مجاني · ${player.boosters.hints})`
                  : 'تلميح حرف (20)'}
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
