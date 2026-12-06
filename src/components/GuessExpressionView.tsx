import React, { useEffect, useMemo, useState } from 'react';
import { GUESS_EXPRESSION_PUZZLES } from '../data/advancedModesData';
import { normalizeArabic } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface GuessExpressionViewProps {
  stageIndex: number;
  isDaily?: boolean;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onSpendCoins: (amount: number) => boolean;
  onUseFreeBooster: (type: 'hints' | 'reveals') => boolean;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary, usedHintsCount: number) => void;
  onNotify: (message: string) => void;
  onOpenRewardedAd?: () => void;
}

export const GuessExpressionView: React.FC<GuessExpressionViewProps> = ({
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
  onOpenRewardedAd,
}) => {
  const safeIdx =
    ((stageIndex % GUESS_EXPRESSION_PUZZLES.length) + GUESS_EXPRESSION_PUZZLES.length) %
    GUESS_EXPRESSION_PUZZLES.length;
  const puzzle = GUESS_EXPRESSION_PUZZLES[safeIdx];

  // Split multi-word Arabic expression into words and letter slots (ignoring spaces)
  const words = useMemo(() => puzzle.expression.split(' '), [puzzle.expression]);
  const targetChars = useMemo(() => Array.from(puzzle.expression.replace(/\s+/g, '')), [puzzle.expression]);

  const [slots, setSlots] = useState<(number | null)[]>(() =>
    Array.from({ length: targetChars.length }, () => null)
  );
  const [lockedSlots, setLockedSlots] = useState<boolean[]>(() =>
    Array.from({ length: targetChars.length }, () => false)
  );
  const [hiddenBankIndices, setHiddenBankIndices] = useState<number[]>([]);
  const [showExtraClue, setShowExtraClue] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [status, setStatus] = useState<'playing' | 'correct' | 'error'>('playing');
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setSlots(Array.from({ length: targetChars.length }, () => null));
    setLockedSlots(Array.from({ length: targetChars.length }, () => false));
    setHiddenBankIndices([]);
    setShowExtraClue(false);
    setStatus('playing');
    setMistakes(0);
    setHintsUsed(0);
  }, [puzzle.id, targetChars.length]);

  const finishStage = (finalHints: number, finalMistakes: number) => {
    soundFx.victory(player.soundEnabled, player.vibrationEnabled);
    const stars = finalMistakes <= 1 && finalHints <= 1 ? 3 : finalMistakes <= 3 ? 2 : 1;
    const label = journeyStageNumber
      ? `المرحلة ${journeyStageNumber} · خمّن التعبير`
      : isDaily
        ? 'تحدي اليوم · خمّن التعبير'
        : 'خمّن التعبير';

    onStageComplete(
      {
        stageTitle: label,
        stageBadge: 'كشفت التعبير العربي الأصيل',
        summaryText: `التعبير «${puzzle.expression}» — ${puzzle.meaning}`,
        stars,
        coinsEarned: isDaily ? 80 : 55,
        streakBonus: 15,
        linguisticFact: {
          word: `«${puzzle.expression}»`,
          explanation: puzzle.meaning,
        },
        nextAction:
          journeyStageNumber || isDaily
            ? { type: 'return-map' }
            : {
                type: 'next-extended',
                screen: {
                  type: 'guess-expression',
                  stageIndex: (safeIdx + 1) % GUESS_EXPRESSION_PUZZLES.length,
                },
              },
      },
      finalHints
    );
  };

  const evaluateExpression = (nextSlots: (number | null)[], activeHints: number) => {
    if (nextSlots.some((s) => s === null)) return;
    const built = nextSlots.map((idx) => puzzle.letterBank[idx!]).join('');
    if (normalizeArabic(built) === normalizeArabic(targetChars.join(''))) {
      soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
      setStatus('correct');
      onRecordAttempt(true, 1);
      window.setTimeout(() => {
        finishStage(activeHints, mistakes);
      }, 750);
    } else {
      soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
      setStatus('error');
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
      window.setTimeout(() => {
        setStatus('playing');
        setSlots((prev) => prev.map((v, i) => (lockedSlots[i] ? v : null)));
      }, 500);
    }
  };

  const handlePickBankLetter = (bankIdx: number) => {
    if (status === 'correct') return;
    if (slots.includes(bankIdx) || hiddenBankIndices.includes(bankIdx)) return;

    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    soundFx.tileSelect(player.soundEnabled, emptyIdx, player.vibrationEnabled);
    const nextSlots = [...slots];
    nextSlots[emptyIdx] = bankIdx;
    setSlots(nextSlots);
    evaluateExpression(nextSlots, hintsUsed);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (status === 'correct' || lockedSlots[slotIdx]) return;
    if (slots[slotIdx] === null) return;
    soundFx.tileSelect(player.soundEnabled, 0, player.vibrationEnabled);
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    setSlots(nextSlots);
  };

  const hintOptions: HintOptionConfig[] = [
    {
      type: 'letter',
      label: 'كشف حرف واحد',
      description: 'يضع أول حرف ناقص في موقعه الصحيح.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'lightbulb',
      disabled: status === 'correct' || lockedSlots.every(Boolean),
      onExecute: () => {
        const targetSlotIdx = targetChars.findIndex((_, i) => !lockedSlots[i]);
        if (targetSlotIdx === -1) return;
        const neededNorm = normalizeArabic(targetChars[targetSlotIdx]);
        const bankIdx = puzzle.letterBank.findIndex(
          (ch, idx) =>
            normalizeArabic(ch) === neededNorm &&
            !slots.some((s, si) => lockedSlots[si] && s === idx)
        );
        if (bankIdx === -1) return;

        const usedFree = onUseFreeBooster('hints');
        if (!usedFree && !onSpendCoins(15)) {
          onNotify('تحتاج إلى 15 عملة لاستخدام التلميح.');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        const nextHints = hintsUsed + 1;
        setHintsUsed(nextHints);
        const nextLocked = [...lockedSlots];
        nextLocked[targetSlotIdx] = true;
        setLockedSlots(nextLocked);
        const nextSlots = slots.map((s) => (s === bankIdx ? null : s));
        nextSlots[targetSlotIdx] = bankIdx;
        setSlots(nextSlots);
        evaluateExpression(nextSlots, nextHints);
      },
    },
    {
      type: 'remove-extra',
      label: 'حذف الحروف الزائدة',
      description: 'يستبعد الحروف غير الداخلة في التعبير.',
      cost: 20,
      icon: 'cleaning_services',
      disabled:
        status === 'correct' ||
        puzzle.letterBank.length <= targetChars.length ||
        hiddenBankIndices.length >= puzzle.letterBank.length - targetChars.length,
      onExecute: () => {
        const needed = targetChars.map(normalizeArabic);
        const keep = new Set<number>();
        for (const normCh of needed) {
          const match = puzzle.letterBank.findIndex(
            (ch, idx) => normalizeArabic(ch) === normCh && !keep.has(idx)
          );
          if (match !== -1) keep.add(match);
        }
        const toHide = puzzle.letterBank.map((_, i) => i).filter((i) => !keep.has(i));
        if (toHide.length === 0) return;

        if (!onSpendCoins(20)) {
          onNotify('تحتاج إلى 20 عملة لحذف الحروف الزائدة.');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setHiddenBankIndices(toHide);
        setSlots((prev) => prev.map((v) => (v !== null && toHide.includes(v) ? null : v)));
      },
    },
    {
      type: 'extra-clue',
      label: 'عرض تلميح إضافي',
      description: 'يعرض سياقًا أو تكملة مساعدة للتعبير.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || status === 'correct',
      onExecute: () => {
        if (!onSpendCoins(10)) {
          onNotify('تحتاج إلى 10 عملات للتلميح الإضافي.');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setShowExtraClue(true);
      },
    },
    {
      type: 'word',
      label: 'كشف التعبير كاملاً',
      description: 'يملأ جميع الخانات ويُنهي المرحلة.',
      cost: 40,
      freeBoosterKey: 'reveals',
      icon: 'magic_button',
      disabled: status === 'correct',
      onExecute: () => {
        const usedFree = onUseFreeBooster('reveals');
        if (!usedFree && !onSpendCoins(40)) {
          onNotify('تحتاج إلى 40 عملة لكشف التعبير.');
          return;
        }
        const used = new Set<number>();
        const solvedSlots = targetChars.map((ch) => {
          const idx = puzzle.letterBank.findIndex(
            (bCh, bIdx) => normalizeArabic(bCh) === normalizeArabic(ch) && !used.has(bIdx)
          );
          if (idx !== -1) used.add(idx);
          return idx === -1 ? 0 : idx;
        });
        const nextHints = hintsUsed + 1;
        setHintsUsed(nextHints);
        setSlots(solvedSlots);
        setLockedSlots(Array.from({ length: targetChars.length }, () => true));
        soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
        setStatus('correct');
        onRecordAttempt(true, 1);
        window.setTimeout(() => finishStage(nextHints, mistakes), 750);
      },
    },
  ];

  // Build slot rendering grouped by words so multi-word idioms stay legible
  let runningOffset = 0;

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
      <header className="bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant border-b-2 active:translate-y-0.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>

          <div className="flex flex-col items-center text-center">
            <h1 className="font-headline text-title-md text-on-surface">
              {journeyStageNumber ? `المرحلة ${journeyStageNumber} · خمّن التعبير` : 'خمّن التعبير'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant">
              {puzzle.category} • لغز #{safeIdx + 1}
            </span>
          </div>

          <span className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-gutter-xs rounded-full shadow-sm">
            <span className="material-symbols-outlined text-[16px] icon-filled">monetization_on</span>
            <span className="font-label text-label-sm tabular-nums">
              {player.coins.toLocaleString('en-US')}
            </span>
          </span>
        </div>
      </header>

      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col items-center justify-between gap-gutter-lg">
        {/* Visual Expression Clue Card */}
        <section className="w-full bg-surface-container rounded-2xl border-2 border-secondary/50 p-gutter-lg shadow-sm flex flex-col items-center text-center gap-gutter-md">
          <div className="flex items-center justify-center gap-gutter-md flex-wrap">
            {puzzle.visualIcons.map((v, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && (
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
                    add
                  </span>
                )}
                <div className="flex flex-col items-center gap-1 bg-surface-container-low border border-outline-variant rounded-xl px-gutter-md py-gutter-sm min-w-[92px]">
                  <span className={`material-symbols-outlined text-[34px] icon-filled ${v.colorClass}`}>
                    {v.icon}
                  </span>
                  <span className="font-label text-[11px] text-on-surface-variant">{v.label}</span>
                </div>
              </React.Fragment>
            ))}
          </div>

          <p className="font-body text-body-md text-on-surface">{puzzle.clue}</p>
          {showExtraClue && (
            <p className="font-body text-body-md bg-secondary-container text-on-secondary-container px-gutter-md py-gutter-xs rounded-lg border border-secondary/40 animate-word-pop">
              تلميح إضافي: {puzzle.extraClue}
            </p>
          )}
        </section>

        {/* Word-grouped letter slots */}
        <section
          aria-label="خانات التعبير"
          className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-2 ${
            status === 'error' ? 'animate-shake' : ''
          }`}
        >
          {words.map((word, wIdx) => {
            const wordLen = Array.from(word).length;
            const startIdx = runningOffset;
            runningOffset += wordLen;

            return (
              <div key={wIdx} className="flex items-center gap-1.5">
                {Array.from({ length: wordLen }).map((_, cIdx) => {
                  const globalIdx = startIdx + cIdx;
                  const bankIdx = slots[globalIdx];
                  const letter = bankIdx !== null ? puzzle.letterBank[bankIdx] : '';
                  const isLocked = lockedSlots[globalIdx];

                  return (
                    <button
                      key={globalIdx}
                      type="button"
                      onClick={() => handleRemoveSlot(globalIdx)}
                      className={`w-10 h-11 rounded-lg border-b-4 font-tile text-tile-md flex items-center justify-center transition-all cursor-pointer ${
                        status === 'correct'
                          ? 'bg-success text-on-success border-on-success-container animate-word-pop'
                          : isLocked
                            ? 'bg-secondary text-on-secondary border-on-secondary-container'
                            : letter
                              ? 'bg-primary text-on-primary border-on-primary-container'
                              : 'bg-surface-container-low border-2 border-dashed border-outline text-transparent'
                      }`}
                    >
                      {letter || '•'}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </section>

        {/* Letter Bank + Actions */}
        <section className="w-full bg-surface-container rounded-2xl border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            {puzzle.letterBank.map((letter, idx) => {
              const isHidden = hiddenBankIndices.includes(idx);
              const isUsed = slots.includes(idx);

              if (isHidden) {
                return <div key={idx} className="w-11 h-11 opacity-0 pointer-events-none" />;
              }

              return (
                <button
                  key={`${puzzle.id}-${idx}`}
                  type="button"
                  disabled={isUsed || status === 'correct'}
                  onClick={() => handlePickBankLetter(idx)}
                  className={`w-11 h-11 rounded-xl border-b-4 font-tile text-tile-md flex items-center justify-center transition-transform ${
                    isUsed
                      ? 'bg-surface-container-low text-on-surface-variant/30 border-outline-variant cursor-default scale-95'
                      : 'bg-surface text-on-surface border border-outline-variant border-b-4 shadow-sm hover:border-primary active:translate-y-0.5 cursor-pointer'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-gutter-md">
            <button
              type="button"
              onClick={() =>
                status !== 'correct' &&
                setSlots((prev) => prev.map((v, i) => (lockedSlots[i] ? v : null)))
              }
              className="inline-flex items-center gap-1 bg-surface-container-low border border-outline-variant rounded-xl px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">backspace</span>
              <span>مسح</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHintPanel(true)}
              className="inline-flex items-center gap-1 bg-secondary text-on-secondary border-b-4 border-on-secondary-container rounded-xl px-gutter-lg py-gutter-sm font-label text-label-sm cursor-pointer hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px] icon-filled">lightbulb</span>
              <span>تلميحات التعبير</span>
            </button>
          </div>
        </section>
      </main>

      <PuzzleHintPanel
        open={showHintPanel}
        player={player}
        options={hintOptions}
        onClose={() => setShowHintPanel(false)}
        onOpenRewardedAd={onOpenRewardedAd}
      />
    </div>
  );
};
