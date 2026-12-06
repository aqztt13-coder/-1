import React, { useCallback, useEffect, useState } from 'react';
import { COMMON_LINK_PUZZLES } from '../data/extendedPuzzlesData';
import { displayWheelLetter, normalizeArabicLoose } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface CommonLinkViewProps {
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

const PUZZLES_PER_STAGE = 3;

export const CommonLinkView: React.FC<CommonLinkViewProps> = ({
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
  const count = isDaily ? 1 : PUZZLES_PER_STAGE;
  const startOffset = (stageIndex * PUZZLES_PER_STAGE) % COMMON_LINK_PUZZLES.length;
  const roundPuzzles = Array.from({ length: count }).map(
    (_, idx) => COMMON_LINK_PUZZLES[(startOffset + idx) % COMMON_LINK_PUZZLES.length]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const currentPuzzle = roundPuzzles[roundIdx];
  const answerChars = [...currentPuzzle.answer];

  const [slots, setSlots] = useState<(PlacedSlot | null)[]>(() =>
    Array.from({ length: answerChars.length }, () => null)
  );
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setMistakes(0);
    setHintsUsed(0);
  }, [stageIndex]);

  useEffect(() => {
    const chars = [...roundPuzzles[roundIdx].answer];
    setSlots(Array.from({ length: chars.length }, () => null));
    setStatus('playing');
  }, [roundIdx, stageIndex]);

  const usedBankIndices = new Set<number>(
    slots
      .map((s) => s?.bankIndex)
      .filter((idx): idx is number => idx !== null && idx !== undefined)
  );

  const finishOrAdvance = useCallback(() => {
    if (roundIdx + 1 < roundPuzzles.length) {
      setRoundIdx((i) => i + 1);
    } else {
      soundFx.victory(player.soundEnabled);
      const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      onStageComplete(
        {
          stageTitle: isDaily
            ? 'التحدي اليومي — الرابط المشترك'
            : `الرابط المشترك — المجموعة ${stageIndex + 1}`,
          stageBadge: journeyStageNumber
            ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
            : 'تم اكتشاف الروابط المشتركة',
          summaryText: 'ربطت جميع الإشارات الأربعة بالكلمة الدقيقة بكل ذكاء!',
          stars,
          coinsEarned: isDaily ? 50 : 30,
          streakBonus: isDaily ? 20 : 12,
          linguisticFact: {
            word: `«${currentPuzzle.answer}»`,
            explanation: `الرابط الدلالي الذي جمع الإشارات الأربع: ${currentPuzzle.clues.join(' · ')}.`,
          },
          nextAction: {
            type: 'next-extended',
            screen: {
              type: 'common-link',
              stageIndex: (stageIndex + 1) % Math.floor(COMMON_LINK_PUZZLES.length / PUZZLES_PER_STAGE),
            },
          },
        },
        hintsUsed
      );
    }
  }, [
    roundIdx,
    roundPuzzles.length,
    player.soundEnabled,
    mistakes,
    onStageComplete,
    isDaily,
    stageIndex,
    journeyStageNumber,
    currentPuzzle,
  ]);

  useEffect(() => {
    if (status !== 'playing') return;
    if (slots.every((s) => s !== null)) {
      const attempt = normalizeArabicLoose(slots.map((s) => s!.letter).join(''));
      const target = normalizeArabicLoose(currentPuzzle.answer);
      if (attempt === target) {
        setStatus('correct');
        soundFx.wordSolved(player.soundEnabled);
        onRecordAttempt(true, 1);
        const timer = window.setTimeout(() => finishOrAdvance(), 650);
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
  }, [slots, status, currentPuzzle.answer, player.soundEnabled, onRecordAttempt, finishOrAdvance]);

  const handleSelectBank = (bankIndex: number, letter: string) => {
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
    const targetIdx = answerChars.findIndex((ch, idx) => {
      const placed = slots[idx];
      return !placed || normalizeArabicLoose(placed.letter) !== normalizeArabicLoose(ch);
    });
    if (targetIdx === -1) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(20)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 20 عملة لاستخدام التلميح.');
      return;
    }

    const correctChar = answerChars[targetIdx];
    const bankIdx = currentPuzzle.letterBank.findIndex(
      (b, idx) =>
        normalizeArabicLoose(b) === normalizeArabicLoose(correctChar) && !usedBankIndices.has(idx)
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
                ? `المرحلة ${journeyStageNumber} — الرابط المشترك`
                : isDaily
                  ? 'التحدي اليومي — الرابط المشترك'
                  : 'الرابط المشترك'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              اللغز {roundIdx + 1} من {roundPuzzles.length}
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
        {/* 2x2 Clue Grid */}
        <section aria-label="الإشارات الأربع" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">
              ما الكلمة التي تربط الإشارات الأربع؟
            </span>
            <span className="font-label text-label-sm text-tertiary">{currentPuzzle.hintText}</span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            {currentPuzzle.clues.map((clue, idx) => (
              <div
                key={idx}
                className="bg-surface-container rounded-xl border border-outline-variant border-b-4 p-gutter-lg shadow-sm flex flex-col items-center justify-center text-center min-h-[88px]"
              >
                <span className="font-headline text-headline-md text-on-surface">{clue}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Answer Slots */}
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
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-surface-container text-on-surface border-2 ${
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
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-surface-container-low border-2 border-dashed border-outline shadow-inner"
                />
              );
            })}
          </div>
        </section>

        {/* Letter Bank */}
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
                  onClick={() => handleSelectBank(idx, letter)}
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
              <span className="material-symbols-outlined text-[18px]">backspace</span>
              <span className="font-label text-label-lg">مسح</span>
            </button>

            <button
              type="button"
              onClick={handleHintLetter}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary px-gutter-lg py-gutter-md rounded-lg border-b-4 border-on-secondary-container shadow-md active:translate-y-0.5 cursor-pointer hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[20px] icon-filled">lightbulb</span>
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
