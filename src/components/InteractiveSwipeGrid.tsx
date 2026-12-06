import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalizeArabicLoose } from '../data/puzzles';
import { GridCrushTarget } from '../types/game';
import { soundFx } from '../utils/sound';

interface InteractiveSwipeGridProps {
  grid: string[][];
  targets: GridCrushTarget[];
  foundWords: string[];
  solvedPaths?: Record<string, [number, number][]>;
  hintedCell?: [number, number] | null;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  onWordMatched: (word: string, path: [number, number][]) => void;
  onWrongSwipe?: () => void;
}

const SOLVED_PALETTE = [
  { tile: 'bg-success text-on-success border-on-success-container', stroke: '#10B981' },
  { tile: 'bg-primary text-on-primary border-on-primary-container', stroke: '#1B2A4A' },
  { tile: 'bg-tertiary text-on-tertiary border-on-tertiary-container', stroke: '#6366F1' },
  { tile: 'bg-secondary text-on-secondary border-on-secondary-container', stroke: '#F59E0B' },
  { tile: 'bg-error text-on-error border-on-error-container', stroke: '#EF4444' },
];

export const InteractiveSwipeGrid: React.FC<InteractiveSwipeGridProps> = ({
  grid,
  targets,
  foundWords,
  solvedPaths = {},
  hintedCell = null,
  soundEnabled,
  animationsEnabled,
  onWordMatched,
  onWrongSwipe,
}) => {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 4;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedCells, setSelectedCells] = useState<[number, number][]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [wrongPulse, setWrongPulse] = useState(false);
  const [cellCenters, setCellCenters] = useState<Record<string, { x: number; y: number }>>({});

  const dragMovedRef = useRef(false);
  const selectedRef = useRef<[number, number][]>([]);
  selectedRef.current = selectedCells;

  // Map each solved cell to the first word index that claimed it for distinct color tinting
  const solvedCellColorMap = new Map<string, number>();
  foundWords.forEach((word, idx) => {
    const target = targets.find((t) => t.word === word);
    const path = solvedPaths[word] ?? target?.path ?? [];
    path.forEach(([r, c]) => {
      const k = `${r}-${c}`;
      if (!solvedCellColorMap.has(k)) {
        solvedCellColorMap.set(k, idx % SOLVED_PALETTE.length);
      }
    });
  });

  const recomputeCenters = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const next: Record<string, { x: number; y: number }> = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = cellRefs.current[`${r}-${c}`];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        next[`${r}-${c}`] = {
          x: rect.left - cRect.left + rect.width / 2,
          y: rect.top - cRect.top + rect.height / 2,
        };
      }
    }
    setCellCenters(next);
  }, [rows, cols]);

  useLayoutEffect(() => {
    recomputeCenters();
  }, [recomputeCenters, grid]);

  useEffect(() => {
    window.addEventListener('resize', recomputeCenters);
    return () => window.removeEventListener('resize', recomputeCenters);
  }, [recomputeCenters]);

  const tryMatchCells = useCallback(
    (cells: [number, number][], triggerWrongOnFail: boolean): boolean => {
      if (cells.length < 2) return false;
      const spelled = normalizeArabicLoose(cells.map(([r, c]) => grid[r][c]).join(''));
      const matchedTarget = targets.find(
        (t) => !foundWords.includes(t.word) && normalizeArabicLoose(t.word) === spelled
      );
      if (matchedTarget) {
        soundFx.wordSolved(soundEnabled);
        onWordMatched(matchedTarget.word, cells);
        setSelectedCells([]);
        return true;
      }
      if (triggerWrongOnFail) {
        soundFx.errorShake(soundEnabled);
        setWrongPulse(true);
        onWrongSwipe?.();
        window.setTimeout(() => setWrongPulse(false), 380);
        setSelectedCells([]);
      }
      return false;
    },
    [grid, targets, foundWords, soundEnabled, onWordMatched, onWrongSwipe]
  );

  const findCellAtPoint = (clientX: number, clientY: number, strictRadius: boolean): [number, number] | null => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = cellRefs.current[`${r}-${c}`];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (strictRadius) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const radius = Math.min(rect.width, rect.height) * 0.44;
          if (Math.hypot(clientX - cx, clientY - cy) <= radius) {
            return [r, c];
          }
        } else if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return [r, c];
        }
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const hit = findCellAtPoint(e.clientX, e.clientY, false);
    if (!hit) return;

    const [r, c] = hit;
    setIsDragging(true);
    dragMovedRef.current = false;

    const prev = selectedRef.current;
    if (prev.length === 0) {
      soundFx.tileSelect(soundEnabled, 0);
      setSelectedCells([[r, c]]);
      return;
    }

    // Tap-mode continuation: if user taps an already-selected last cell, undo it
    const last = prev[prev.length - 1];
    if (last[0] === r && last[1] === c) {
      setSelectedCells(prev.slice(0, -1));
      return;
    }

    const alreadyIdx = prev.findIndex(([sr, sc]) => sr === r && sc === c);
    if (alreadyIdx !== -1) {
      setSelectedCells(prev.slice(0, alreadyIdx + 1));
      return;
    }

    const isAdjacent = Math.abs(last[0] - r) <= 1 && Math.abs(last[1] - c) <= 1;
    if (isAdjacent) {
      const next: [number, number][] = [...prev, [r, c]];
      soundFx.tileSelect(soundEnabled, next.length - 1);
      setSelectedCells(next);
    } else {
      soundFx.tileSelect(soundEnabled, 0);
      setSelectedCells([[r, c]]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const hit = findCellAtPoint(e.clientX, e.clientY, true);
    if (!hit) return;

    const [r, c] = hit;
    const prev = selectedRef.current;
    if (prev.length === 0) {
      soundFx.tileSelect(soundEnabled, 0);
      setSelectedCells([[r, c]]);
      return;
    }

    const last = prev[prev.length - 1];
    if (last[0] === r && last[1] === c) return;

    // Backtrack one step if returning to second-to-last cell
    if (prev.length >= 2) {
      const secondLast = prev[prev.length - 2];
      if (secondLast[0] === r && secondLast[1] === c) {
        dragMovedRef.current = true;
        setSelectedCells(prev.slice(0, -1));
        return;
      }
    }

    const alreadySelected = prev.some(([sr, sc]) => sr === r && sc === c);
    if (alreadySelected) return;

    const isAdjacent = Math.abs(last[0] - r) <= 1 && Math.abs(last[1] - c) <= 1;
    if (!isAdjacent) return;

    dragMovedRef.current = true;
    const next: [number, number][] = [...prev, [r, c]];
    soundFx.tileSelect(soundEnabled, next.length - 1);
    setSelectedCells(next);
  };

  useEffect(() => {
    if (!isDragging) return;

    const finishSwipe = () => {
      setIsDragging(false);
      const curr = selectedRef.current;
      if (curr.length < 2) return;

      const spelled = normalizeArabicLoose(curr.map(([r, c]) => grid[r][c]).join(''));
      const hasExactMatch = targets.some(
        (t) => !foundWords.includes(t.word) && normalizeArabicLoose(t.word) === spelled
      );
      const hasLongerPrefix = targets.some(
        (t) =>
          !foundWords.includes(t.word) &&
          normalizeArabicLoose(t.word).startsWith(spelled) &&
          normalizeArabicLoose(t.word).length > spelled.length
      );

      if (dragMovedRef.current) {
        // User actually swiped across tiles: resolve on release
        tryMatchCells(curr, true);
      } else if (hasExactMatch && !hasLongerPrefix) {
        // Tap mode: auto-commit if matched and not prefix of another unsolved word
        tryMatchCells(curr, false);
      } else if (hasExactMatch) {
        tryMatchCells(curr, false);
      }
    };

    window.addEventListener('pointerup', finishSwipe);
    window.addEventListener('pointercancel', finishSwipe);
    return () => {
      window.removeEventListener('pointerup', finishSwipe);
      window.removeEventListener('pointercancel', finishSwipe);
    };
  }, [isDragging, grid, targets, foundWords, tryMatchCells]);

  const activePoints = selectedCells
    .map(([r, c]) => cellCenters[`${r}-${c}`])
    .filter(Boolean)
    .map((pt) => `${pt.x},${pt.y}`)
    .join(' ');

  const tileSizeClass =
    cols >= 6
      ? 'w-11 h-11 sm:w-13 sm:h-13 text-tile-md'
      : cols === 5
        ? 'w-12 h-12 sm:w-14 sm:h-14 text-tile-lg'
        : 'w-14 h-14 sm:w-16 sm:h-16 text-tile-lg';

  const currentSpelled = selectedCells.map(([r, c]) => grid[r][c]).join('');

  return (
    <div className="flex flex-col items-center gap-gutter-md w-full">
      {/* Live Swiped Word Preview Bar */}
      <div className="min-h-11 flex items-center justify-center gap-gutter-sm">
        {selectedCells.length > 0 ? (
          <>
            <div
              className={`inline-flex items-center gap-1.5 px-gutter-lg py-gutter-xs rounded-full font-tile text-tile-md shadow-sm transition-colors ${
                wrongPulse
                  ? 'bg-error text-on-error animate-shake'
                  : 'bg-primary text-on-primary border border-secondary'
              }`}
            >
              <span>{currentSpelled}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCells([])}
              className="font-label text-label-sm text-on-surface-variant hover:text-on-surface px-gutter-sm py-1 rounded-full bg-surface-container-low border border-outline-variant cursor-pointer"
            >
              مسح
            </button>
          </>
        ) : (
          <span className="font-label text-label-sm text-on-surface-variant text-center">
            اسحب بإصبعك عبر الحروف المتجاورة (أفقيًا أو عموديًا أو قطريًا)
          </span>
        )}
      </div>

      {/* Grid Board + SVG Path Overlay */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        className={`relative touch-none select-none p-gutter-md bg-surface-container-low rounded-2xl border-2 border-outline-variant shadow-inner ${
          wrongPulse && animationsEnabled ? 'animate-shake' : ''
        }`}
      >
        {/* SVG Overlay connecting centers */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          aria-hidden="true"
        >
          {/* Solved word subtle path lines */}
          {foundWords.map((word, idx) => {
            const target = targets.find((t) => t.word === word);
            const path = solvedPaths[word] ?? target?.path ?? [];
            const pts = path
              .map(([r, c]) => cellCenters[`${r}-${c}`])
              .filter(Boolean)
              .map((p) => `${p.x},${p.y}`)
              .join(' ');
            if (!pts) return null;
            const palette = SOLVED_PALETTE[idx % SOLVED_PALETTE.length];
            return (
              <polyline
                key={`solved-line-${word}`}
                points={pts}
                fill="none"
                stroke={palette.stroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.24"
              />
            );
          })}

          {/* Active swipe glowing trail */}
          {selectedCells.length >= 2 && activePoints && (
            <polyline
              points={activePoints}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.72"
            />
          )}
        </svg>

        <div
          className="relative z-20 grid gap-2 sm:gap-2.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((letter, c) => {
              const key = `${r}-${c}`;
              const selIdx = selectedCells.findIndex(([sr, sc]) => sr === r && sc === c);
              const isSelected = selIdx !== -1;
              const solvedPaletteIdx = solvedCellColorMap.get(key);
              const isSolved = solvedPaletteIdx !== undefined;
              const isHinted = hintedCell?.[0] === r && hintedCell?.[1] === c;

              let cellStyle =
                'bg-surface-container text-on-surface border border-outline-variant border-b-4 hover:border-primary';
              if (isSelected) {
                cellStyle =
                  'bg-secondary text-on-secondary border border-on-secondary-container border-b-4 scale-105 shadow-md ring-2 ring-secondary/50';
              } else if (isSolved) {
                cellStyle = `${SOLVED_PALETTE[solvedPaletteIdx].tile} border-b-4 shadow-sm`;
              } else if (isHinted) {
                cellStyle =
                  'bg-secondary-container text-on-secondary-container border-2 border-secondary border-b-4 ring-2 ring-secondary animate-pulse';
              }

              return (
                <button
                  key={key}
                  ref={(el) => {
                    cellRefs.current[key] = el;
                  }}
                  type="button"
                  data-cell={key}
                  aria-label={`حرف ${letter}`}
                  className={`${tileSizeClass} rounded-xl font-tile flex items-center justify-center transition-transform duration-150 select-none touch-none cursor-pointer ${cellStyle}`}
                >
                  {letter}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
