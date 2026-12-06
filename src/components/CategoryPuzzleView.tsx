import React, { useEffect, useState } from 'react';
import { CATEGORY_PUZZLE_STAGES } from '../data/advancedModesData';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface CategoryPuzzleViewProps {
  stageIndex: number;
  isDaily?: boolean;
  isSeasonal?: boolean;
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

export const CategoryPuzzleView: React.FC<CategoryPuzzleViewProps> = ({
  stageIndex,
  isDaily,
  isSeasonal,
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
    ((stageIndex % CATEGORY_PUZZLE_STAGES.length) + CATEGORY_PUZZLE_STAGES.length) %
    CATEGORY_PUZZLE_STAGES.length;
  const stage = CATEGORY_PUZZLE_STAGES[safeIdx];

  const [selectedCorrect, setSelectedCorrect] = useState<string[]>([]);
  const [eliminatedDistractors, setEliminatedDistractors] = useState<string[]>([]);
  const [shakingWord, setShakingWord] = useState<string | null>(null);
  const [showExtraClue, setShowExtraClue] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setSelectedCorrect([]);
    setEliminatedDistractors([]);
    setShakingWord(null);
    setShowExtraClue(false);
    setMistakes(0);
    setHintsUsed(0);
  }, [stage.id]);

  const finishStage = (finalHints: number, finalMistakes: number) => {
    soundFx.victory(player.soundEnabled, player.vibrationEnabled);
    const stars = finalMistakes <= 1 && finalHints <= 1 ? 3 : finalMistakes <= 3 ? 2 : 1;
    const baseCoins = isSeasonal ? 70 : isDaily ? 75 : 50;
    const label = journeyStageNumber
      ? `المرحلة ${journeyStageNumber} · تحدي الفئات`
      : isSeasonal
        ? 'مهرجان الفصحى · تحدي الفئات'
        : `تحدي الفئات: ${stage.categoryTitle}`;

    onStageComplete(
      {
        stageTitle: label,
        stageBadge: isSeasonal ? 'أتممت جولة من الحدث الموسمي!' : 'تصنيف لغوي متقن',
        summaryText: `ميّزت جميع مفردات «${stage.categoryTitle}» الأربع دون تشتّت.`,
        stars,
        coinsEarned: baseCoins,
        streakBonus: 14,
        linguisticFact: stage.linguisticFact,
        nextAction:
          journeyStageNumber || isDaily || isSeasonal
            ? { type: 'return-map' }
            : {
                type: 'next-extended',
                screen: {
                  type: 'category-puzzles',
                  stageIndex: (safeIdx + 1) % CATEGORY_PUZZLE_STAGES.length,
                },
              },
      },
      finalHints
    );
  };

  const handleTapWord = (word: string) => {
    if (selectedCorrect.includes(word) || eliminatedDistractors.includes(word)) return;

    if (stage.correctWords.includes(word)) {
      soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
      const next = [...selectedCorrect, word];
      setSelectedCorrect(next);
      onRecordAttempt(true, 1);
      if (next.length === stage.correctWords.length) {
        window.setTimeout(() => {
          finishStage(hintsUsed, mistakes);
        }, 550);
      }
    } else {
      soundFx.errorShake(player.soundEnabled, player.vibrationEnabled);
      setShakingWord(word);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
      window.setTimeout(() => {
        setShakingWord(null);
      }, 450);
    }
  };

  const hintOptions: HintOptionConfig[] = [
    {
      type: 'letter',
      label: 'تحديد كلمة صحيحة',
      description: 'يكشف إحدى الكلمات الأربع المنتمية للفئة.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'check_circle',
      disabled: selectedCorrect.length >= stage.correctWords.length,
      onExecute: () => {
        const remaining = stage.correctWords.find((w) => !selectedCorrect.includes(w));
        if (!remaining) return;
        const usedFree = onUseFreeBooster('hints');
        if (!usedFree && !onSpendCoins(15)) {
          onNotify('تحتاج إلى 15 عملة لتحديد كلمة صحيحة.');
          return;
        }
        soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
        const nextHints = hintsUsed + 1;
        setHintsUsed(nextHints);
        const next = [...selectedCorrect, remaining];
        setSelectedCorrect(next);
        onRecordAttempt(true, 1);
        if (next.length === stage.correctWords.length) {
          window.setTimeout(() => finishStage(nextHints, mistakes), 550);
        }
      },
    },
    {
      type: 'remove-extra',
      label: 'استبعاد كلمتين خاطئتين',
      description: 'يزيل كلمتين دخيلتين عن الفئة من اللوحة.',
      cost: 20,
      icon: 'filter_alt_off',
      disabled:
        stage.distractorWords.filter((w) => !eliminatedDistractors.includes(w)).length === 0 ||
        selectedCorrect.length >= stage.correctWords.length,
      onExecute: () => {
        const availableDistractors = stage.distractorWords.filter(
          (w) => !eliminatedDistractors.includes(w)
        );
        if (availableDistractors.length === 0) return;
        if (!onSpendCoins(20)) {
          onNotify('تحتاج إلى 20 عملة لاستبعاد المشتتات.');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setEliminatedDistractors((prev) => [...prev, ...availableDistractors.slice(0, 2)]);
      },
    },
    {
      type: 'extra-clue',
      label: 'عرض تلميح إضافي',
      description: 'يوضح سمة مشتركة بين كلمات الفئة.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || selectedCorrect.length >= stage.correctWords.length,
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
      label: 'إكمال الفئة بالكامل',
      description: 'يحدد جميع الكلمات المتبقية تلقائيًا.',
      cost: 40,
      freeBoosterKey: 'reveals',
      icon: 'magic_button',
      disabled: selectedCorrect.length >= stage.correctWords.length,
      onExecute: () => {
        const usedFree = onUseFreeBooster('reveals');
        if (!usedFree && !onSpendCoins(40)) {
          onNotify('تحتاج إلى 40 عملة لإكمال الفئة.');
          return;
        }
        const nextHints = hintsUsed + 1;
        setHintsUsed(nextHints);
        setSelectedCorrect([...stage.correctWords]);
        soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
        onRecordAttempt(true, stage.correctWords.length - selectedCorrect.length);
        window.setTimeout(() => finishStage(nextHints, mistakes), 600);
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
                ? `المرحلة ${journeyStageNumber} · تحدي الفئات`
                : isSeasonal
                  ? 'مهرجان الفصحى · الفئات'
                  : 'تحدي الفئات'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {selectedCorrect.length} / {stage.correctWords.length} كلمات مطابقة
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
        {/* Category Header Card */}
        <section className="w-full bg-gradient-to-br from-primary to-tertiary text-on-primary rounded-2xl p-gutter-lg shadow-md flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-14 h-14 rounded-2xl bg-secondary text-on-secondary flex items-center justify-center shadow">
            <span className="material-symbols-outlined text-[30px] icon-filled">
              {stage.categoryIcon}
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-on-primary">{stage.categoryTitle}</h2>
          <p className="font-body text-body-md text-primary-container">{stage.clue}</p>
          {showExtraClue && (
            <p className="font-body text-body-md bg-secondary text-on-secondary px-gutter-md py-gutter-xs rounded-lg animate-word-pop">
              تلميح إضافي: {stage.extraClue}
            </p>
          )}
        </section>

        {/* 8 Interactive Word Cards */}
        <section aria-label="اختيارات الكلمات" className="w-full grid grid-cols-2 gap-gutter-md">
          {stage.allWords.map((word) => {
            const isMatched = selectedCorrect.includes(word);
            const isEliminated = eliminatedDistractors.includes(word);
            const isShaking = shakingWord === word;

            return (
              <button
                key={word}
                type="button"
                disabled={isMatched || isEliminated}
                onClick={() => handleTapWord(word)}
                className={`min-h-[60px] rounded-xl border-b-4 px-gutter-md py-gutter-md font-title text-title-md flex items-center justify-between gap-2 transition-all ${
                  isMatched
                    ? 'bg-success text-on-success border-on-success-container animate-word-pop cursor-default'
                    : isEliminated
                      ? 'bg-surface-container-low text-on-surface-variant/40 border-outline-variant line-through cursor-not-allowed'
                      : isShaking
                        ? 'bg-error-container text-on-error-container border-error animate-shake'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 hover:border-secondary active:translate-y-0.5 cursor-pointer shadow-sm'
                }`}
              >
                <span>{word}</span>
                {isMatched && (
                  <span className="material-symbols-outlined text-[20px] icon-filled">
                    check_circle
                  </span>
                )}
              </button>
            );
          })}
        </section>

        <button
          type="button"
          onClick={() => setShowHintPanel(true)}
          className="w-full max-w-xs inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary border-b-4 border-on-secondary-container rounded-xl py-gutter-sm px-gutter-lg font-label text-label-lg cursor-pointer hover:brightness-105"
        >
          <span className="material-symbols-outlined text-[20px] icon-filled">lightbulb</span>
          <span>تلميحات الفئة</span>
        </button>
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
