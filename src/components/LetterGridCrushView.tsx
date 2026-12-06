import React, { useEffect, useState } from 'react';
import { GRID_CRUSH_STAGES } from '../data/kalimatKrashData';
import { GridCrushStage, PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { InteractiveSwipeGrid } from './InteractiveSwipeGrid';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface LetterGridCrushViewProps {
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
  onOpenRewardedAd?: () => void;
}

export const LetterGridCrushView: React.FC<LetterGridCrushViewProps> = ({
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
    ((stageIndex % GRID_CRUSH_STAGES.length) + GRID_CRUSH_STAGES.length) %
    GRID_CRUSH_STAGES.length;
  const stage: GridCrushStage = GRID_CRUSH_STAGES[safeIdx];

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [solvedPaths, setSolvedPaths] = useState<Record<string, [number, number][]>>({});
  const [revealedFirstLetterWords, setRevealedFirstLetterWords] = useState<string[]>([]);
  const [hintedCell, setHintedCell] = useState<[number, number] | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [showExtraClue, setShowExtraClue] = useState(false);

  useEffect(() => {
    setFoundWords([]);
    setSolvedPaths({});
    setRevealedFirstLetterWords([]);
    setHintedCell(null);
    setHintsUsed(0);
    setWrongCount(0);
    setShowExtraClue(false);
  }, [stage.id]);

  const finishStage = (finalHintsUsed: number, finalWrongCount: number) => {
    soundFx.victory(player.soundEnabled, player.vibrationEnabled);
    const stars = finalWrongCount <= 2 && finalHintsUsed <= 1 ? 3 : finalWrongCount <= 5 ? 2 : 1;
    const rewardMultiplier = isDaily ? 2 : 1;
    const label = journeyStageNumber
      ? `المرحلة ${journeyStageNumber} — ${stage.title}`
      : isDaily
        ? `التحدي اليومي — ${stage.title}`
        : stage.title;

    onStageComplete(
      {
        stageTitle: label,
        stageBadge: 'تم كسح شبكة الحروف بنجاح',
        summaryText: `اكتشفت جميع الكلمات الـ ${stage.targets.length} في فئة «${stage.category}» بتمريرٍ متقن!`,
        stars,
        coinsEarned: stage.rewardCoins * rewardMultiplier,
        streakBonus: stage.streakBonus,
        linguisticFact: stage.linguisticFact,
        nextAction: journeyStageNumber
          ? { type: 'return-map' }
          : isDaily
            ? { type: 'return-map' }
            : {
                type: 'next-extended',
                screen: {
                  type: 'grid-crush',
                  stageIndex: (safeIdx + 1) % GRID_CRUSH_STAGES.length,
                },
              },
      },
      finalHintsUsed
    );
  };

  const handleWordMatched = (word: string, path: [number, number][]) => {
    if (foundWords.includes(word)) return;
    const nextFound = [...foundWords, word];
    setFoundWords(nextFound);
    setSolvedPaths((prev) => ({ ...prev, [word]: path }));
    setHintedCell(null);
    onRecordAttempt(true, 1);

    if (nextFound.length === stage.targets.length) {
      window.setTimeout(() => {
        finishStage(hintsUsed, wrongCount);
      }, 420);
    }
  };

  const handleWrongSwipe = () => {
    setWrongCount((c) => c + 1);
    onRecordAttempt(false, 0);
  };

  const handleHintLetter = () => {
    const nextTarget = stage.targets.find((t) => !foundWords.includes(t.word));
    if (!nextTarget) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(15)) {
      onNotify('تحتاج إلى 15 عملة لاستخدام تلميح الحرف!');
      return;
    }

    soundFx.hintReveal(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    if (!revealedFirstLetterWords.includes(nextTarget.word)) {
      setRevealedFirstLetterWords((prev) => [...prev, nextTarget.word]);
    }
    setHintedCell(nextTarget.path[0]);
    onNotify(`تلميح: كلمة تبدأ بحرف «${nextTarget.word[0]}» مظللة على الشبكة!`);
  };

  const handleRevealWord = () => {
    const nextTarget = stage.targets.find((t) => !foundWords.includes(t.word));
    if (!nextTarget) return;

    const usedFree = onUseFreeBooster('reveals');
    if (!usedFree && !onSpendCoins(40)) {
      onNotify('تحتاج إلى 40 عملة لكشف كلمة كاملة!');
      return;
    }

    soundFx.wordSolved(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    const nextFound = [...foundWords, nextTarget.word];
    setFoundWords(nextFound);
    setSolvedPaths((prev) => ({ ...prev, [nextTarget.word]: nextTarget.path }));
    setHintedCell(null);
    onRecordAttempt(true, 1);
    onNotify(`تم كشف كلمة «${nextTarget.word}»!`);

    if (nextFound.length === stage.targets.length) {
      window.setTimeout(() => {
        finishStage(hintsUsed + 1, wrongCount);
      }, 420);
    }
  };

  const remainingTargets = stage.targets.filter((t) => !foundWords.includes(t.word));

  const hintOptions: HintOptionConfig[] = [
    {
      type: 'letter',
      label: 'كشف أول حرف وموقعه',
      description: 'يضيء نقطة البداية لإحدى الكلمات المخفية على الشبكة.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'lightbulb',
      disabled: remainingTargets.length === 0,
      onExecute: handleHintLetter,
    },
    {
      type: 'extra-clue',
      label: 'تلميح عن أطوال الكلمات',
      description: 'يعرض الحروف الأولى لجميع الكلمات المتبقية.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || remainingTargets.length === 0,
      onExecute: () => {
        if (!onSpendCoins(10)) {
          onNotify('تحتاج إلى 10 عملات لعرض التلميح الإضافي!');
          return;
        }
        soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);
        setHintsUsed((h) => h + 1);
        setShowExtraClue(true);
      },
    },
    {
      type: 'word',
      label: 'كشف كلمة كاملة',
      description: 'يحل إحدى الكلمات المخفية ويمررها تلقائيًا.',
      cost: 40,
      freeBoosterKey: 'reveals',
      icon: 'auto_fix_high',
      disabled: remainingTargets.length === 0,
      onExecute: handleRevealWord,
    },
  ];

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
      <header className="bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm sticky top-0 z-30">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant border-b-2 active:translate-y-0.5 transition-transform shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>

          <div className="flex flex-col items-center text-center min-w-0">
            <h1 className="font-headline text-title-md text-on-surface truncate max-w-full">
              {journeyStageNumber ? `المرحلة ${journeyStageNumber} · كراش الحروف` : stage.title}
            </h1>
            <div className="flex items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                {stage.category} • {stage.difficulty} ({stage.gridSize}×{stage.gridSize})
              </span>
              <span className="font-label text-label-sm text-secondary tabular-nums">
                {foundWords.length}/{stage.targets.length}
              </span>
            </div>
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

      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col items-center gap-gutter-lg">
        {/* Word Slots Card (automatic placement as words are found) */}
        <section
          aria-label="الكلمات المطلوبة"
          className="w-full bg-surface-container rounded-xl border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">
              خانات الكلمات المخفية
            </span>
            <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-gutter-sm py-0.5 rounded-full">
              {stage.category}
            </span>
          </div>

          <div className="flex flex-wrap gap-gutter-sm justify-center">
            {stage.targets.map((target) => {
              const isFound = foundWords.includes(target.word);
              const showFirst = revealedFirstLetterWords.includes(target.word) || showExtraClue;
              const chars = Array.from(target.word);

              return (
                <div
                  key={target.word}
                  className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-lg border transition-all ${
                    isFound
                      ? 'bg-success-container border-success animate-word-pop'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  {chars.map((ch, idx) => {
                    const visible = isFound || (showFirst && idx === 0);
                    return (
                      <span
                        key={idx}
                        className={`w-6 h-7 rounded font-tile text-body-md flex items-center justify-center ${
                          isFound
                            ? 'bg-success text-on-success'
                            : visible
                              ? 'bg-secondary text-on-secondary'
                              : 'bg-surface-container border border-outline-variant text-transparent'
                        }`}
                      >
                        {visible ? ch : '•'}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Swipe Grid */}
        <InteractiveSwipeGrid
          grid={stage.grid}
          targets={stage.targets}
          foundWords={foundWords}
          solvedPaths={solvedPaths}
          hintedCell={hintedCell}
          soundEnabled={player.soundEnabled}
          animationsEnabled={player.animationsEnabled}
          onWordMatched={handleWordMatched}
          onWrongSwipe={handleWrongSwipe}
        />

        {/* Smart Hint Center Button */}
        <section className="w-full flex items-center justify-center">
          <button
            type="button"
            onClick={() => setShowHintPanel(true)}
            className="w-full max-w-xs inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary border-b-4 border-on-secondary-container rounded-xl py-gutter-sm px-gutter-lg font-label text-label-lg active:translate-y-0.5 transition-transform cursor-pointer hover:brightness-105"
          >
            <span className="material-symbols-outlined text-[20px] icon-filled">lightbulb</span>
            <span>التلميحات الذكية</span>
          </button>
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
