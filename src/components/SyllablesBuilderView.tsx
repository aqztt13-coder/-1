import React, { useEffect, useMemo, useState } from 'react';
import { SYLLABLES_STAGES } from '../data/extendedPuzzlesData';
import { normalizeArabicLoose } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface SyllablesBuilderViewProps {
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

export const SyllablesBuilderView: React.FC<SyllablesBuilderViewProps> = ({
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
  const safeIdx = stageIndex % SYLLABLES_STAGES.length;
  const stage = SYLLABLES_STAGES[safeIdx];

  const shuffledSyllables = useMemo(() => {
    const arr = stage.syllables.map((text, idx) => ({ id: `${stage.id}-${idx}`, text }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [stage]);

  const [solvedWords, setSolvedWords] = useState<string[]>([]);
  const [usedTileIds, setUsedTileIds] = useState<string[]>([]);
  const [selectedTileIds, setSelectedTileIds] = useState<string[]>([]);
  const [shakeTray, setShakeTray] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setSolvedWords([]);
    setUsedTileIds([]);
    setSelectedTileIds([]);
    setShakeTray(false);
    setHintsUsed(0);
  }, [stage.id]);

  const selectedText = selectedTileIds
    .map((id) => shuffledSyllables.find((s) => s.id === id)?.text ?? '')
    .join('');

  // Auto-check assembled word
  useEffect(() => {
    if (selectedTileIds.length < 2) return;
    const normAttempt = normalizeArabicLoose(selectedText);
    const matchedTarget = stage.words.find(
      (w) => !solvedWords.includes(w) && normalizeArabicLoose(w) === normAttempt
    );

    if (matchedTarget) {
      soundFx.wordSolved(player.soundEnabled);
      const nextSolved = [...solvedWords, matchedTarget];
      setSolvedWords(nextSolved);
      setUsedTileIds((prev) => [...prev, ...selectedTileIds]);
      setSelectedTileIds([]);
      onRecordAttempt(true, 1);

      if (nextSolved.length === stage.words.length) {
        window.setTimeout(() => {
          soundFx.victory(player.soundEnabled);
          onStageComplete(
            {
              stageTitle: `مقاطع الكلمات — ${stage.themeTitle}`,
              stageBadge: journeyStageNumber
                ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
                : `تم إتقان موضوع «${stage.themeTitle}»`,
              summaryText: `ركّبت جميع الكلمات (${stage.words.length}) من مقاطعها الصوتية بنجاح!`,
              stars: 3,
              coinsEarned: 30,
              streakBonus: 12,
              linguisticFact: stage.linguisticFact,
              nextAction: {
                type: 'next-extended',
                screen: {
                  type: 'syllables',
                  stageIndex: (safeIdx + 1) % SYLLABLES_STAGES.length,
                },
              },
            },
            hintsUsed
          );
        }, 550);
      }
      return;
    }

    if (selectedTileIds.length >= 3) {
      soundFx.errorShake(player.soundEnabled);
      setShakeTray(true);
      onRecordAttempt(false, 0);
      const timer = window.setTimeout(() => {
        setShakeTray(false);
        setSelectedTileIds([]);
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [
    selectedTileIds,
    selectedText,
    stage,
    solvedWords,
    player.soundEnabled,
    onRecordAttempt,
    onStageComplete,
    journeyStageNumber,
    safeIdx,
  ]);

  const handleTileTap = (tileId: string) => {
    if (usedTileIds.includes(tileId)) return;
    if (selectedTileIds.includes(tileId)) {
      setSelectedTileIds((prev) => prev.filter((id) => id !== tileId));
      return;
    }
    soundFx.tileSelect(player.soundEnabled, selectedTileIds.length);
    setSelectedTileIds((prev) => [...prev, tileId]);
  };

  const findTilesForWord = (word: string, unused: { id: string; text: string }[]): string[] | null => {
    const target = normalizeArabicLoose(word);
    const dfs = (currentNorm: string, pickedIds: string[]): string[] | null => {
      if (currentNorm === target) return pickedIds;
      if (currentNorm.length >= target.length || pickedIds.length >= 4) return null;
      for (const tile of unused) {
        if (pickedIds.includes(tile.id)) continue;
        const nextNorm = currentNorm + normalizeArabicLoose(tile.text);
        if (target.startsWith(nextNorm)) {
          const match = dfs(nextNorm, [...pickedIds, tile.id]);
          if (match) return match;
        }
      }
      return null;
    };
    return dfs('', []);
  };

  const handleHintWord = () => {
    const remainingWord = stage.words.find((w) => !solvedWords.includes(w));
    if (!remainingWord) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(20)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 20 عملة لكشف كلمة.');
      return;
    }

    soundFx.hintReveal(player.soundEnabled);
    const nextHints = hintsUsed + 1;
    setHintsUsed(nextHints);

    const unusedTiles = shuffledSyllables.filter((t) => !usedTileIds.includes(t.id));
    const matchedTileIds = findTilesForWord(remainingWord, unusedTiles);
    if (matchedTileIds) {
      setUsedTileIds((prev) => [...prev, ...matchedTileIds]);
    }

    const nextSolved = [...solvedWords, remainingWord];
    setSolvedWords(nextSolved);
    setSelectedTileIds([]);
    onRecordAttempt(true, 1);

    if (nextSolved.length === stage.words.length) {
      window.setTimeout(() => {
        soundFx.victory(player.soundEnabled);
        onStageComplete(
          {
            stageTitle: `مقاطع الكلمات — ${stage.themeTitle}`,
            stageBadge: journeyStageNumber
              ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
              : `تم إتقان موضوع «${stage.themeTitle}»`,
            summaryText: `أكملت جميع كلمات «${stage.themeTitle}» بنجاح!`,
            stars: 3,
            coinsEarned: 30,
            streakBonus: 12,
            linguisticFact: stage.linguisticFact,
            nextAction: {
              type: 'next-extended',
              screen: {
                type: 'syllables',
                stageIndex: (safeIdx + 1) % SYLLABLES_STAGES.length,
              },
            },
          },
          nextHints
        );
      }, 500);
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
                ? `المرحلة ${journeyStageNumber} — مقاطع الكلمات`
                : `مقاطع الكلمات — ${stage.themeTitle}`}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {solvedWords.length} / {stage.words.length} كلمات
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
        {/* Theme + Solved Words Tray */}
        <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container px-gutter-md py-gutter-xs rounded-full font-label text-label-sm">
              <span className="material-symbols-outlined text-[16px] icon-filled">view_module</span>
              <span>الموضوع: {stage.themeTitle}</span>
            </span>
            <button
              type="button"
              onClick={handleHintWord}
              className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] icon-filled">lightbulb</span>
              <span>{player.boosters.hints > 0 ? 'كلمة (مجاني)' : 'كلمة (20)'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            {stage.words.map((word, idx) => {
              const isSolved = solvedWords.includes(word);
              return (
                <div
                  key={word}
                  className={`h-12 rounded-lg flex items-center justify-center font-headline text-title-md transition-all ${
                    isSolved
                      ? 'bg-success text-on-success border-b-4 border-on-success-container animate-word-pop'
                      : 'bg-surface-container-low text-on-surface-variant border-2 border-dashed border-outline'
                  }`}
                >
                  {isSolved ? word : `كلمة ${idx + 1} (${[...word].length} أحرف)`}
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Assembly Preview */}
        <section className="flex items-center justify-center gap-gutter-sm min-h-[56px]">
          {selectedTileIds.length > 0 ? (
            <div
              className={`inline-flex items-center gap-gutter-sm bg-primary text-on-primary px-gutter-xl py-gutter-sm rounded-full shadow-md border-b-4 border-on-primary-container ${
                shakeTray ? 'animate-shake bg-error border-on-error-container' : ''
              }`}
            >
              <span className="font-tile text-tile-lg">{selectedText}</span>
              <button
                type="button"
                onClick={() => setSelectedTileIds([])}
                aria-label="مسح التحديد"
                className="w-7 h-7 rounded-full bg-on-primary/20 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          ) : (
            <span className="font-label text-label-sm text-on-surface-variant">
              اختر مقطعين أو ثلاثة بالترتيب لتكوين كلمة من موضوع «{stage.themeTitle}»
            </span>
          )}
        </section>

        {/* Shuffled Syllables Board */}
        <section
          aria-label="لوحة المقاطع الصوتية"
          className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-gutter-sm">
            {shuffledSyllables.map((tile) => {
              const isUsed = usedTileIds.includes(tile.id);
              const isSelected = selectedTileIds.includes(tile.id);

              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isUsed}
                  onClick={() => handleTileTap(tile.id)}
                  className={`h-14 rounded-lg font-tile text-tile-md flex items-center justify-center transition-all cursor-pointer ${
                    isUsed
                      ? 'bg-surface-container-low text-on-surface/30 border border-dashed border-outline cursor-default'
                      : isSelected
                        ? 'bg-secondary text-on-secondary border-b-4 border-on-secondary-container scale-105 shadow-md'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm hover:border-primary active:translate-y-0.5'
                  }`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
