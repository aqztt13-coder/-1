import React, { useEffect, useMemo, useState } from 'react';
import { SCRAMBLED_LETTERS_PUZZLES } from '../data/advancedModesData';
import { normalizeArabic } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface ScrambledLettersViewProps {
  stageIndex: number;
  isDaily?: boolean;
  isWeekly?: boolean;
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

const ROUNDS_PER_STAGE = 3;

export const ScrambledLettersView: React.FC<ScrambledLettersViewProps> = ({
  stageIndex,
  isDaily,
  isWeekly,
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
  const startOffset =
    ((stageIndex % SCRAMBLED_LETTERS_PUZZLES.length) + SCRAMBLED_LETTERS_PUZZLES.length) %
    SCRAMBLED_LETTERS_PUZZLES.length;

  const roundPuzzles = useMemo(
    () =>
      Array.from({ length: ROUNDS_PER_STAGE }, (_, idx) => {
        const i = (startOffset + idx * 3) % SCRAMBLED_LETTERS_PUZZLES.length;
        return SCRAMBLED_LETTERS_PUZZLES[i];
      }),
    [startOffset]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const current = roundPuzzles[roundIdx];
  const answerChars = useMemo(() => Array.from(current.word), [current.word]);

  const [slots, setSlots] = useState<(number | null)[]>(() =>
    Array.from({ length: answerChars.length }, () => null)
  );
  const [lockedSlots, setLockedSlots] = useState<boolean[]>(() =>
    Array.from({ length: answerChars.length }, () => false)
  );
  const [hiddenBankIndices, setHiddenBankIndices] = useState<number[]>([]);
  const [showExtraClue, setShowExtraClue] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [status, setStatus] = useState<'playing' | 'correct' | 'error'>('playing');
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setMistakes(0);
    setHintsUsed(0);
  }, [stageIndex]);

  useEffect(() => {
    setSlots(Array.from({ length: answerChars.length }, () => null));
    setLockedSlots(Array.from({ length: answerChars.length }, () => false));
    setHiddenBankIndices([]);
    setShowExtraClue(false);
    setStatus('playing');
  }, [roundIdx, answerChars.length]);

  const finishStage = (finalHints: number, finalMistakes: number) => {
    soundFx.victory(player.soundEnabled, player.vibrationEnabled);
    const stars = finalMistakes <= 1 && finalHints <= 1 ? 3 : finalMistakes <= 3 ? 2 : 1;
    const baseCoins = isWeekly ? 75 : isDaily ? 80 : 45;
    const label = journeyStageNumber
      ? `المرحلة ${journeyStageNumber} · حروف مبعثرة`
      : isWeekly
        ? 'البطولة الأسبوعية · حروف مبعثرة'
        : isDaily
          ? 'تحدي اليوم · حروف مبعثرة'
          : 'حروف مبعثرة';

    onStageComplete(
      {
        stageTitle: label,
        stageBadge: isWeekly ? 'نقاط قياسية جديدة في البطولة!' : 'تم ترتيب الحروف بنجاح',
        summaryText: `أعدت ترتيب ${ROUNDS_PER_STAGE} كلمات عربية بدقة ومهارة عالية.`,
        stars,
        coinsEarned: baseCoins,
        streakBonus: 12,
        linguisticFact: {
          word: `«${current.word}»`,
          explanation: `${current.clue} — ${current.extraClue}.`,
        },
        nextAction:
          journeyStageNumber || isDaily || isWeekly
            ? { type: 'return-map' }
            : {
                type: 'next-extended',
                screen: {
                  type: 'scrambled-letters',
                  stageIndex: (stageIndex + 1) % SCRAMBLED_LETTERS_PUZZLES.length,
                },
              },
      },
      finalHints
    );
  };

  const handleAdvanceRound = (nextHints: number) => {
    if (roundIdx + 1 < ROUNDS_PER_STAGE) {
      setRoundIdx((r) => r + 1);
    } else {
      finishStage(nextHints, mistakes);
    }
  };

  const evaluateWord = (nextSlots: (number | null)[], activeHints: number) => {
    if (nextSlots.some((s) => s === null)) return;
    const built = nextSlots.map((idx) => current.scrambledLetters[idx!]).join('');
    if (normalizeArabic(built) === normalizeArabic(current.word)) {
      soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
      setStatus('correct');
      onRecordAttempt(true, 1);
      window.setTimeout(() => {
        handleAdvanceRound(activeHints);
      }, 650);
    } else {
      soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
      setStatus('error');
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
      window.setTimeout(() => {
        setStatus('playing');
        setSlots((prev) => prev.map((val, idx) => (lockedSlots[idx] ? val : null)));
      }, 500);
    }
  };

  const handlePickLetter = (bankIdx: number) => {
    if (status === 'correct') return;
    if (slots.includes(bankIdx) || hiddenBankIndices.includes(bankIdx)) return;

    const emptySlotIdx = slots.findIndex((s) => s === null);
    if (emptySlotIdx === -1) return;

    soundFx.tileSelect(player.soundEnabled, emptySlotIdx, player.vibrationEnabled);
    const nextSlots = [...slots];
    nextSlots[emptySlotIdx] = bankIdx;
    setSlots(nextSlots);
    evaluateWord(nextSlots, hintsUsed);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (status === 'correct' || lockedSlots[slotIdx]) return;
    if (slots[slotIdx] === null) return;
    soundFx.tileSelect(player.soundEnabled, 0, player.vibrationEnabled);
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    setSlots(nextSlots);
  };

  const handleClearUnlocked = () => {
    if (status === 'correct') return;
    setSlots((prev) => prev.map((v, i) => (lockedSlots[i] ? v : null)));
  };

  const hintOptions: HintOptionConfig[] = [
    {
      type: 'letter',
      label: 'كشف حرف واحد',
      description: 'يثبّت الحرف الصحيح في أول خانة فارغة.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'lightbulb',
      disabled: status === 'correct' || slots.every((v, i) => v !== null && lockedSlots[i]),
      onExecute: () => {
        const targetSlotIdx = answerChars.findIndex((_, i) => !lockedSlots[i]);
        if (targetSlotIdx === -1) return;
        const neededNorm = normalizeArabic(answerChars[targetSlotIdx]);
        const bankIdx = current.scrambledLetters.findIndex(
          (ch, idx) =>
            normalizeArabic(ch) === neededNorm &&
            !slots.some((s, si) => lockedSlots[si] && s === idx)
        );
        if (bankIdx === -1) return;

        const usedFree = onUseFreeBooster('hints');
        if (!usedFree && !onSpendCoins(15)) {
          onNotify('تحتاج إلى 15 عملة لاستخدام هذا التلميح.');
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
        evaluateWord(nextSlots, nextHints);
      },
    },
    {
      type: 'remove-extra',
      label: 'حذف الحروف الزائدة',
      description: 'يُخفي الحروف المشتّتة غير المستخدمة في الكلمة.',
      cost: 20,
      icon: 'cleaning_services',
      disabled:
        status === 'correct' ||
        current.scrambledLetters.length <= answerChars.length ||
        hiddenBankIndices.length >= current.scrambledLetters.length - answerChars.length,
      onExecute: () => {
        // Determine exact multiset of letters needed for answer
        const neededPool = answerChars.map(normalizeArabic);
        const keepIndices = new Set<number>();
        for (const chNorm of neededPool) {
          const match = current.scrambledLetters.findIndex(
            (ch, idx) => normalizeArabic(ch) === chNorm && !keepIndices.has(idx)
          );
          if (match !== -1) keepIndices.add(match);
        }
        const toHide = current.scrambledLetters
          .map((_, idx) => idx)
          .filter((idx) => !keepIndices.has(idx));

        if (toHide.length === 0) return;
        if (!onSpendCoins(20)) {
          onNotify('تحتاج إلى 20 عملة لحذف الحروف الزائدة.');
          return;
        }

        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setHiddenBankIndices(toHide);
        setSlots((prev) => prev.map((v) => (v !== null && toHide.includes(v) ? null : v)));
        onNotify(`تم استبعاد ${toHide.length} حروف زائدة!`);
      },
    },
    {
      type: 'extra-clue',
      label: 'عرض تلميح إضافي',
      description: 'يُظهر معلومة توضيحية إضافية عن الكلمة.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || status === 'correct',
      onExecute: () => {
        if (!onSpendCoins(10)) {
          onNotify('تحتاج إلى 10 عملات لعرض التلميح الإضافي.');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setShowExtraClue(true);
      },
    },
    {
      type: 'word',
      label: 'كشف الكلمة كاملة',
      description: 'يُكمل الكلمة الحالية تلقائيًا وينقلك للتالي.',
      cost: 35,
      freeBoosterKey: 'reveals',
      icon: 'magic_button',
      disabled: status === 'correct',
      onExecute: () => {
        const usedFree = onUseFreeBooster('reveals');
        if (!usedFree && !onSpendCoins(35)) {
          onNotify('تحتاج إلى 35 عملة لكشف الكلمة كاملة.');
          return;
        }
        const usedIndices = new Set<number>();
        const solvedSlots = answerChars.map((ch) => {
          const idx = current.scrambledLetters.findIndex(
            (bCh, bIdx) => normalizeArabic(bCh) === normalizeArabic(ch) && !usedIndices.has(bIdx)
          );
          if (idx !== -1) usedIndices.add(idx);
          return idx === -1 ? 0 : idx;
        });

        const nextHints = hintsUsed + 1;
        setHintsUsed(nextHints);
        setSlots(solvedSlots);
        setLockedSlots(Array.from({ length: answerChars.length }, () => true));
        soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
        setStatus('correct');
        onRecordAttempt(true, 1);
        window.setTimeout(() => {
          handleAdvanceRound(nextHints);
        }, 700);
      },
    },
  ];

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
              {journeyStageNumber
                ? `المرحلة ${journeyStageNumber} · حروف مبعثرة`
                : isWeekly
                  ? 'البطولة الأسبوعية · حروف مبعثرة'
                  : 'حروف مبعثرة'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              الكلمة {roundIdx + 1} من {ROUNDS_PER_STAGE} • {current.category}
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
        {/* Clue Card */}
        <section className="w-full bg-surface-container rounded-2xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col items-center text-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1 bg-primary-container text-on-primary-container px-gutter-md py-1 rounded-full font-label text-label-sm">
            <span className="material-symbols-outlined text-[15px] icon-filled">category</span>
            <span>{current.category}</span>
          </span>
          <p className="font-headline text-title-md text-on-surface">{current.clue}</p>
          {showExtraClue && (
            <p className="font-body text-body-md bg-secondary-container text-on-secondary-container px-gutter-md py-gutter-xs rounded-lg border border-secondary/40 animate-word-pop">
              تلميح إضافي: {current.extraClue}
            </p>
          )}
        </section>

        {/* Answer Slots */}
        <section
          aria-label="خانات الكلمة"
          className={`flex flex-wrap items-center justify-center gap-gutter-sm ${
            status === 'error' ? 'animate-shake' : ''
          }`}
        >
          {answerChars.map((_, idx) => {
            const bankIdx = slots[idx];
            const letter = bankIdx !== null ? current.scrambledLetters[bankIdx] : '';
            const isLocked = lockedSlots[idx];

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleRemoveSlot(idx)}
                aria-label={letter ? `إزالة حرف ${letter}` : `خانة فارغة ${idx + 1}`}
                className={`w-12 h-13 rounded-xl border-b-4 font-tile text-tile-lg flex items-center justify-center transition-all cursor-pointer ${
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
        </section>

        {/* Scrambled Letter Bank */}
        <section
          aria-label="الحروف المبعثرة"
          className="w-full bg-surface-container rounded-2xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            {current.scrambledLetters.map((letter, idx) => {
              const isHidden = hiddenBankIndices.includes(idx);
              const isUsed = slots.includes(idx);

              if (isHidden) {
                return <div key={idx} className="w-12 h-12 opacity-0 pointer-events-none" />;
              }

              return (
                <button
                  key={`${roundIdx}-${idx}`}
                  type="button"
                  disabled={isUsed || status === 'correct'}
                  onClick={() => handlePickLetter(idx)}
                  className={`w-12 h-12 rounded-xl border-b-4 font-tile text-tile-lg flex items-center justify-center transition-transform ${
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

          <div className="flex items-center justify-center gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={handleClearUnlocked}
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
              <span>التلميحات الذكية</span>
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
