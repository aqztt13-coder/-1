import React, { useState } from 'react';
import { INITIAL_MODES_META } from '../data/puzzles';
import { GameModeId, ModeCategory, PlayerState } from '../types/game';

interface GameModesViewProps {
  player: PlayerState;
  onSelectMode: (modeId: GameModeId) => void;
}

const BADGE_CLASSES = {
  success: 'bg-success-container text-on-success-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  error: 'bg-error-container text-on-error-container',
};

const CATEGORY_TABS: { id: ModeCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'grids', label: 'شبكات وحروف' },
  { id: 'logic', label: 'ألغاز وذكاء' },
  { id: 'language', label: 'لغة وإملاء' },
];

export const GameModesView: React.FC<GameModesViewProps> = ({ player, onSelectMode }) => {
  const [activeCategory, setActiveCategory] = useState<ModeCategory>('all');

  const filteredModes =
    activeCategory === 'all'
      ? INITIAL_MODES_META
      : INITIAL_MODES_META.filter((m) => m.category === activeCategory);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h1 className="font-headline text-headline-lg text-on-surface">أوضاع اللعب المتنوعة</h1>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums whitespace-nowrap">
            {filteredModes.length} / {INITIAL_MODES_META.length} وضعًا
          </span>
        </div>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">
          اختر التحدي الذي يناسب ذكاءك اللغوي وارتقِ بتصنيفك بين العباقرة.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="تصنيف أوضاع اللعب"
        className="flex items-center gap-gutter-xs overflow-x-auto pb-1 no-scrollbar"
      >
        {CATEGORY_TABS.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-on-surface'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Mobile / 4-Column Desktop Grid of Mode Cards */}
      <section
        className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md items-stretch"
        aria-label="قائمة أوضاع اللعب"
      >
        {filteredModes.map((mode) => {
          const currentCompleted = Math.min(
            mode.total,
            player.modeProgress[mode.id] ?? mode.completed
          );
          const pct = Math.round((currentCompleted / mode.total) * 100);

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className="h-full text-right bg-surface-container rounded-lg border border-outline-variant border-b-4 p-gutter-md shadow-sm hover:border-primary active:translate-y-0.5 transition-transform flex flex-col justify-between gap-gutter-md cursor-pointer"
            >
              <div className="w-full flex items-center justify-between gap-gutter-xs">
                <div
                  className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${mode.iconContainerClass}`}
                >
                  <span className="material-symbols-outlined text-[22px] icon-filled">
                    {mode.icon}
                  </span>
                </div>
                <span
                  className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-full whitespace-nowrap ${BADGE_CLASSES[mode.difficultyTone]}`}
                >
                  {mode.difficultyLabel}
                </span>
              </div>

              <div className="w-full flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-on-surface">{mode.title}</h2>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {currentCompleted} / {mode.total}
                </p>
                <div className="w-full h-2 bg-surface-container-low rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${mode.progressBarClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
