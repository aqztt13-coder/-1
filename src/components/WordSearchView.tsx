import React, { useState } from 'react';
import { normalizeArabic } from '../data/puzzles';
import { PlayerState, VictorySummary, WordSearchStage } from '../types/game';
import { soundFx } from '../utils/sound';
import { InteractiveSwipeGrid } from './InteractiveSwipeGrid';

interface WordSearchViewProps {
  stage: WordSearchStage;
  player: PlayerState;
  onBack: () => void;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary) => void;
  onNotify: (message: string) => void;
}

export const WordSearchView: React.FC<WordSearchViewProps> = ({
  stage,
  player,
  onBack,
  onRecordAttempt,
  onStageComplete,
  onNotify,
}) => {
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [solvedPaths, setSolvedPaths] = useState<Record<string, [number, number][]>>({});
  const [secretInput, setSecretInput] = useState('');
  const [wrongPulse, setWrongPulse] = useState(false);

  const allTargetsFound = foundWords.length === stage.targets.length;

  const swipeTargets = stage.targets.map((t) => ({
    word: t.word,
    path: t.cells,
  }));

  const handleWordMatched = (word: string, path: [number, number][]) => {
    if (foundWords.includes(word)) return;
    setFoundWords((prev) => [...prev, word]);
    setSolvedPaths((prev) => ({ ...prev, [word]: path }));
    onRecordAttempt(true, 1);
  };

  const handleCheckSecret = (e: React.FormEvent) => {
    e.preventDefault();
    if (normalizeArabic(secretInput) === normalizeArabic(stage.secretWord)) {
      soundFx.victory(player.soundEnabled);
      onRecordAttempt(true, 1);
      onStageComplete({
        stageTitle: stage.title,
        stageBadge: 'تم كشف كلمة السر بنجاح',
        summaryText: `عثرْت على جميع الكلمات واكتشفت كلمة السر «${stage.secretWord}» بمهارة عالية!`,
        stars: 3,
        coinsEarned: stage.rewardCoins,
        streakBonus: stage.streakBonus,
        linguisticFact: stage.linguisticFact,
        nextAction: { type: 'return-modes' },
      });
    } else {
      soundFx.errorShake(player.soundEnabled);
      setWrongPulse(true);
      onRecordAttempt(false, 0);
      onNotify('ليست هذه كلمة السر — اجمع الأحرف المتبقية غير المظللة!');
      window.setTimeout(() => setWrongPulse(false), 450);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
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
            <h1 className="font-headline text-title-md text-on-surface">{stage.title}</h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {foundWords.length} / {stage.targets.length} كلمات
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

      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col gap-gutter-lg">
        {/* Target words list */}
        <section className="bg-surface-container rounded-xl border border-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            {stage.themeLabel}
          </span>
          <div className="flex flex-wrap gap-gutter-sm">
            {stage.targets.map((t) => {
              const found = foundWords.includes(t.word);
              return (
                <span
                  key={t.word}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-lg transition-colors ${
                    found
                      ? 'bg-success text-on-success line-through'
                      : 'bg-surface-container-low text-on-surface border border-outline-variant'
                  }`}
                >
                  {t.word}
                </span>
              );
            })}
          </div>
        </section>

        {/* 5x5 Interactive Swipe Grid */}
        <section
          aria-label="شبكة كلمة السر"
          className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col items-center gap-gutter-md"
        >
          <InteractiveSwipeGrid
            grid={stage.grid}
            targets={swipeTargets}
            foundWords={foundWords}
            solvedPaths={solvedPaths}
            soundEnabled={player.soundEnabled}
            animationsEnabled={player.animationsEnabled}
            onWordMatched={handleWordMatched}
          />
        </section>

        {/* Secret Word Reveal Card */}
        <section className="bg-surface-container rounded-xl border border-secondary p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">كلمة السر النهائية</h2>
            <span className="font-label text-label-sm text-on-secondary-container bg-secondary-container px-gutter-sm py-0.5 rounded-full">
              {allTargetsFound ? 'جاهز للحل' : 'الأحرف المتبقية'}
            </span>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">{stage.secretClue}</p>
          <form onSubmit={handleCheckSecret} className="flex items-center gap-gutter-sm pt-gutter-xs">
            <input
              type="text"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder="اكتب كلمة السر..."
              className={`flex-1 rounded-lg border-2 px-gutter-md py-gutter-sm font-title text-title-md bg-surface-container-low text-on-surface focus:outline-none focus:border-primary ${
                wrongPulse ? 'border-error animate-shake' : 'border-outline-variant'
              }`}
            />
            <button
              type="submit"
              className="bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-lg border-b-4 border-on-primary-container font-label text-label-lg cursor-pointer active:translate-y-0.5"
            >
              تأكيد
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
