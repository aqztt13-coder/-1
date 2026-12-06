import React, { useCallback, useEffect, useState } from 'react';
import { CLASSIC_RIDDLES_PUZZLES } from '../data/extendedPuzzlesData';
import { displayWheelLetter, normalizeArabicLoose } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface ClassicRiddlesViewProps {
  stageIndex: number;
  isDaily?: boolean;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onSpendCoins: (amount: number) => boolean;
  onUseFreeBooster: (type: 'hints' | 'reveals') => boolean;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary, usedHintsCount?: number) => void;
  onNotify: (message: string) => void;
}

interface PlacedSlot {
  letter: string;
  bankIndex: number | null;
  locked: boolean;
}

const RIDDLES_PER_STAGE = 3;

export const ClassicRiddlesView: React.FC<ClassicRiddlesViewProps> = ({
  stageIndex,
  isDaily,
  journeyStageNumber,
  player,
  onBack,
  onSpendCoins,
  onUseFreeBooster,
  onRecordAttempt,
  onStageComplete,
  onNotify,
}) => {
  const count = isDaily ? 1 : RIDDLES_PER_STAGE;
  const startOffset = (stageIndex * RIDDLES_PER_STAGE) % CLASSIC_RIDDLES_PUZZLES.length;
  const stageRiddles = Array.from({ length: count }).map(
    (_, idx) => CLASSIC_RIDDLES_PUZZLES[(startOffset + idx) % CLASSIC_RIDDLES_PUZZLES.length]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const current = stageRiddles[roundIdx];
  const answerChars = [...current.answer];

  const [slots, setSlots] = useState<(PlacedSlot | null)[]>(() =>
    Array.from({ length: answerChars.length }, () => null)
  );
  const [removedBankIndices, setRemovedBankIndices] = useState<number[]>([]);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setMistakes(0);
    setHintsUsed(0);
  }, [stageIndex]);

  useEffect(() => {
    const chars = [...stageRiddles[roundIdx].answer];
    setSlots(Array.from({ length: chars.length }, () => null));
    setRemovedBankIndices([]);
    setStatus('playing');
  }, [roundIdx, stageIndex]);

  const usedBankIndices = new Set<number>(
    slots
      .map((s) => s?.bankIndex)
      .filter((idx): idx is number => idx !== null && idx !== undefined)
  );

  const advanceOrFinish = useCallback(() => {
    if (roundIdx + 1 < stageRiddles.length) {
      setRoundIdx((i) => i + 1);
    } else {
      soundFx.victory(player.soundEnabled);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      onStageComplete(
        {
          stageTitle: isDaily
            ? 'التحدي اليومي — فوازير الذكاء'
            : `فوازير وألغاز الذكاء — المجموعة ${stageIndex + 1}`,
          stageBadge: journeyStageNumber
            ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
            : 'فطنة وسرعة بديهة!',
          summaryText: 'حللت جميع الفوازير الكلاسيكية ببراعة وذكاء!',
          stars,
          coinsEarned: isDaily ? 50 : 32,
          streakBonus: isDaily ? 20 : 12,
          linguisticFact: {
            word: `«${current.answer}»`,
            explanation: `${current.riddle} — ${current.hintClue}.`,
          },
          nextAction: {
            type: 'next-extended',
            screen: {
              type: 'classic-riddles',
              stageIndex:
                (stageIndex + 1) % Math.floor(CLASSIC_RIDDLES_PUZZLES.length / RIDDLES_PER_STAGE),
            },
          },
        },
        hintsUsed
      );
    }
  }, [
    roundIdx,
    stageRiddles.length,
    player.soundEnabled,
    mistakes,
    onStageComplete,
    isDaily,
    stageIndex,
    journeyStageNumber,
    current,
  ]);

  useEffect(() => {
    if (status !== 'playing') return;
    if (slots.every((s) => s !== null)) {
      const attempt = normalizeArabicLoose(slots.map((s) => s!.letter).join(''));
      const target = normalizeArabicLoose(current.answer);
      if (attempt === target) {
        setStatus('correct');
        soundFx.wordSolved(player.soundEnabled);
        onRecordAttempt(true, 1);
        const timer = window.setTimeout(() => advanceOrFinish(), 650);
        return () => window.clearTimeout(timer);
      } else {
        setStatus('wrong');
        soundFx.errorShake(player.soundEnabled);
        setMistakes((m) => m + 1);
        onRecordAttempt(false, 0);
        const timer = window.setTimeout(() => setStatus('playing'), 460);
        return () => window.clearTimeout(timer);
      }
    }
  }, [slots, status, current.answer, player.soundEnabled, onRecordAttempt, advanceOrFinish]);

  const handleSelectBank = (bankIdx: number, letter: string) => {
    if (status !== 'playing' || usedBankIndices.has(bankIdx) || removedBankIndices.includes(bankIdx))
      return;
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    soundFx.tileSelect(player.soundEnabled, emptyIdx);
    setSlots((prev) => {
      const next = [...prev];
      next[emptyIdx] = { letter, bankIndex: bankIdx, locked: false };
      return next;
    });
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (status !== 'playing') return;
    const item = slots[slotIdx];
    if (!item || item.locked) return;
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  };

  const handleRevealLetter = () => {
    if (status !== 'playing') return;
    const targetIdx = answerChars.findIndex((ch, idx) => {
      const placed = slots[idx];
      return !placed || normalizeArabicLoose(placed.letter) !== normalizeArabicLoose(ch);
    });
    if (targetIdx === -1) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(15)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 15 عملة لتلميح الحرف.');
      return;
    }

    const correctChar = answerChars[targetIdx];
    const bankIdx = current.letterBank.findIndex(
      (b, idx) =>
        normalizeArabicLoose(b) === normalizeArabicLoose(correctChar) &&
        !usedBankIndices.has(idx) &&
        !removedBankIndices.includes(idx)
    );
    soundFx.hintReveal(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    setSlots((prev) => {
      const next = [...prev];
      next[targetIdx] = {
        letter: correctChar,
        bankIndex: bankIdx !== -1 ? bankIdx : null,
        locked: true,
      };
      return next;
    });
  };

  const handleRemoveDistractors = () => {
    if (status !== 'playing') return;
    // Count needed frequency of each char in answer
    const neededCounts: Record<string, number> = {};
    answerChars.forEach((ch) => {
      const n = normalizeArabicLoose(ch);
      neededCounts[n] = (neededCounts[n] ?? 0) + 1;
    });

    // Identify bank indices that are pure distractors beyond neededCounts
    const seenNeeded: Record<string, number> = {};
    const distractorIndices: number[] = [];
    current.letterBank.forEach((b, idx) => {
      const n = normalizeArabicLoose(b);
      seenNeeded[n] = (seenNeeded[n] ?? 0) + 1;
      if (
        seenNeeded[n] > (neededCounts[n] ?? 0) &&
        !usedBankIndices.has(idx) &&
        !removedBankIndices.includes(idx)
      ) {
        distractorIndices.push(idx);
      }
    });

    if (distractorIndices.length === 0) {
      onNotify('تمت إزالة كافة الأحرف المشتتة بالفعل!');
      return;
    }

    if (!onSpendCoins(15)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 15 عملة لحذف المشتتات.');
      return;
    }

    soundFx.hintReveal(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    setRemovedBankIndices((prev) => [...prev, ...distractorIndices.slice(0, 3)]);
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
                ? `المرحلة ${journeyStageNumber} — فوازير الذكاء`
                : isDaily
                  ? 'التحدي اليومي — فوازير الذكاء'
                  : 'فوازير وألغاز الذكاء'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              الفزورة {roundIdx + 1} من {stageRiddles.length}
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
        {/* Ornate Parchment Riddle Card */}
        <section aria-label="الفزورة">
          <article className="bg-surface-container rounded-xl border-2 border-secondary p-gutter-xl shadow-md flex flex-col items-center text-center gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container px-gutter-md py-gutter-xs rounded-full font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px] icon-filled">
                tips_and_updates
              </span>
              <span>{current.category}</span>
            </span>

            <p className="font-headline text-headline-lg text-on-surface leading-relaxed text-balance">
              «{current.riddle}»
            </p>

            <div className="bg-surface-container-low px-gutter-md py-gutter-xs rounded-full border border-outline-variant font-label text-label-sm text-on-surface-variant">
              تلميح: {current.hintClue}
            </div>
          </article>
        </section>

        {/* Answer Slots */}
        <section aria-label="مربعات الإجابة" className="flex flex-col items-center gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            الحل ({answerChars.length} أحرف)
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
                    className="w-13 h-13 sm:w-15 sm:h-15 rounded-lg bg-success text-on-success border-b-4 border-on-success-container shadow-md flex items-center justify-center font-tile text-tile-lg animate-word-pop"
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
                    className={`w-13 h-13 sm:w-15 sm:h-15 rounded-lg bg-surface-container text-on-surface border-2 ${
                      status === 'wrong' ? 'border-error' : 'border-primary'
                    } border-b-4 shadow-sm flex items-center justify-center font-tile text-tile-lg cursor-pointer`}
                  >
                    {displayWheelLetter(slot.letter)}
                  </button>
                );
              }
              return (
                <div
                  key={idx}
                  className="w-13 h-13 sm:w-15 sm:h-15 rounded-lg bg-surface-container-low border-2 border-dashed border-outline shadow-inner"
                />
              );
            })}
          </div>
        </section>

        {/* Letter Bank + Dual Boosters */}
        <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="grid grid-cols-5 gap-gutter-sm">
            {current.letterBank.map((letter, idx) => {
              const isUsed = usedBankIndices.has(idx);
              const isRemoved = removedBankIndices.includes(idx);
              return (
                <button
                  key={`${idx}-${letter}`}
                  type="button"
                  disabled={isUsed || isRemoved || status !== 'playing'}
                  onClick={() => handleSelectBank(idx, letter)}
                  className={`h-12 rounded-md flex items-center justify-center font-tile text-tile-md transition-all ${
                    isRemoved
                      ? 'opacity-20 bg-surface-container-low border border-outline-variant cursor-default'
                      : isUsed
                        ? 'bg-surface-container-low text-on-surface/40 border border-dashed border-outline cursor-default'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm active:translate-y-0.5 hover:border-primary cursor-pointer'
                  }`}
                >
                  {displayWheelLetter(letter)}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={handleRevealLetter}
              className="inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary px-gutter-md py-gutter-md rounded-lg border-b-4 border-on-secondary-container shadow-sm font-label text-label-sm sm:text-label-lg cursor-pointer active:translate-y-0.5"
            >
              <span className="material-symbols-outlined text-[18px] icon-filled">lightbulb</span>
              <span>{player.boosters.hints > 0 ? 'كشف حرف (مجاني)' : 'كشف حرف (15)'}</span>
            </button>

            <button
              type="button"
              onClick={handleRemoveDistractors}
              className="inline-flex items-center justify-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container border border-tertiary/30 border-b-4 px-gutter-md py-gutter-md rounded-lg shadow-sm font-label text-label-sm sm:text-label-lg cursor-pointer active:translate-y-0.5"
            >
              <span className="material-symbols-outlined text-[18px] icon-filled">auto_fix_high</span>
              <span>حذف المشتتات (15)</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
