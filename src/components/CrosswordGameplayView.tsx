import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { displayWheelLetter, normalizeArabic } from '../data/puzzles';
import { CrosswordStage, PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface CrosswordGameplayViewProps {
  stage: CrosswordStage;
  player: PlayerState;
  onBack: () => void;
  onSpendCoins: (amount: number) => boolean;
  onAddCoins: (amount: number) => void;
  onUseFreeBooster: (type: 'hints' | 'reveals') => boolean;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary, usedHintsCount?: number) => void;
  onNotify: (message: string) => void;
  onOpenRewardedAd?: () => void;
  nextStageId?: string;
}

interface WheelNode {
  index: number;
  letter: string;
  x: number;
  y: number;
}

const WHEEL_SIZE = 256;
const WHEEL_CENTER = WHEEL_SIZE / 2;
const WHEEL_RADIUS = 88;

export const CrosswordGameplayView: React.FC<CrosswordGameplayViewProps> = ({
  stage,
  player,
  onBack,
  onSpendCoins,
  onAddCoins,
  onUseFreeBooster,
  onRecordAttempt,
  onStageComplete,
  onNotify,
  onOpenRewardedAd,
  nextStageId,
}) => {
  const [wheelOrder, setWheelOrder] = useState<string[]>(() => [...stage.wheelLetters]);
  const [solvedWords, setSolvedWords] = useState<string[]>(() => {
    const alreadyDone = player.completedStageIds.includes(stage.id);
    if (alreadyDone) return [];
    return stage.words
      .filter((w) => w.initiallySolved)
      .map((w) => normalizeArabic(w.word));
  });
  const [revealedCells, setRevealedCells] = useState<Record<string, string>>({});
  const [bonusFound, setBonusFound] = useState<string[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [feedbackState, setFeedbackState] = useState<'idle' | 'success' | 'error' | 'bonus'>('idle');
  const [feedbackLabel, setFeedbackLabel] = useState<string>('');
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [showExtraClue, setShowExtraClue] = useState(false);
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [lastSolvedWord, setLastSolvedWord] = useState<string | null>(null);

  const wheelRef = useRef<HTMLDivElement | null>(null);
  const hasDraggedAcrossRef = useRef(false);
  const victoryTriggeredRef = useRef(false);

  // Reset stage local state whenever stage.id changes
  useEffect(() => {
    setWheelOrder([...stage.wheelLetters]);
    const alreadyDone = player.completedStageIds.includes(stage.id);
    setSolvedWords(
      alreadyDone
        ? []
        : stage.words.filter((w) => w.initiallySolved).map((w) => normalizeArabic(w.word))
    );
    setRevealedCells({});
    setBonusFound([]);
    setSelectedIndices([]);
    setIsDragging(false);
    setPointerPos(null);
    setFeedbackState('idle');
    setFeedbackLabel('');
    setMistakes(0);
    setHintsUsed(0);
    setShowExtraClue(false);
    setLastSolvedWord(null);
    victoryTriggeredRef.current = false;
  }, [stage]);

  // Compute wheel node coordinates around circle (starting at top -90deg)
  const wheelNodes: WheelNode[] = useMemo(() => {
    const count = wheelOrder.length;
    return wheelOrder.map((letter, index) => {
      const angle = (-Math.PI / 2) + (index * 2 * Math.PI) / count;
      return {
        index,
        letter,
        x: WHEEL_CENTER + WHEEL_RADIUS * Math.cos(angle),
        y: WHEEL_CENTER + WHEEL_RADIUS * Math.sin(angle),
      };
    });
  }, [wheelOrder]);

  // Build cell map for the crossword grid
  const gridCells = useMemo(() => {
    const map: Record<
      string,
      {
        letter: string;
        solved: boolean;
        hinted: boolean;
        belongsToWords: string[];
      }
    > = {};

    for (const placement of stage.words) {
      const normWord = normalizeArabic(placement.word);
      const isSolved = solvedWords.includes(normWord);
      const chars = [...placement.word];
      chars.forEach((ch, idx) => {
        const r = placement.direction === 'H' ? placement.row : placement.row + idx;
        const c = placement.direction === 'H' ? placement.col + idx : placement.col;
        const key = `${r}-${c}`;
        const existing = map[key];
        map[key] = {
          letter: ch,
          solved: (existing?.solved ?? false) || isSolved,
          hinted: Boolean(revealedCells[key]),
          belongsToWords: existing ? [...existing.belongsToWords, normWord] : [normWord],
        };
      });
    }
    return map;
  }, [stage.words, solvedWords, revealedCells]);

  // Check if stage is complete
  useEffect(() => {
    if (victoryTriggeredRef.current) return;
    if (solvedWords.length === stage.words.length && stage.words.length > 0) {
      victoryTriggeredRef.current = true;
      const timer = window.setTimeout(() => {
        soundFx.victory(player.soundEnabled, player.vibrationEnabled);
        const stars = mistakes <= 1 && hintsUsed <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
        onStageComplete(
          {
            stageTitle: stage.title,
            stageBadge: stage.isDailyChallenge
              ? 'تم اجتياز التحدي اليومي بنجاح'
              : `تم اجتياز المرحلة ${stage.stageNumber} بنجاح`,
            summaryText:
              mistakes === 0
                ? `أنهيت لغز «${stage.title.split(' - ')[1] ?? stage.title}» بدقة 100% ودون أي أخطاء.`
                : `أنهيت لغز «${stage.title.split(' - ')[1] ?? stage.title}» بتفوق وحصلت على ${stars} نجوم.`,
            stars,
            coinsEarned: stage.rewardCoins,
            streakBonus: stage.streakBonus,
            linguisticFact: stage.linguisticFact,
            nextAction: nextStageId
              ? { type: 'next-crossword', stageId: nextStageId }
              : { type: 'return-map' },
          },
          hintsUsed
        );
      }, 500);
      return () => window.clearTimeout(timer);
    }
  }, [solvedWords, stage, mistakes, hintsUsed, player.soundEnabled, player.vibrationEnabled, onStageComplete, nextStageId]);

  const submitWord = useCallback(
    (indicesToSubmit: number[]) => {
      if (indicesToSubmit.length < 2) {
        setSelectedIndices([]);
        return;
      }

      const rawWord = indicesToSubmit.map((i) => wheelOrder[i]).join('');
      const norm = normalizeArabic(rawWord);

      const targetMatch = stage.words.find((w) => normalizeArabic(w.word) === norm);
      if (targetMatch) {
        if (solvedWords.includes(norm)) {
          soundFx.tileSelect(player.soundEnabled, 0);
          setFeedbackState('idle');
          setFeedbackLabel('موجودة بالفعل');
          window.setTimeout(() => setFeedbackLabel(''), 900);
        } else {
          soundFx.wordSolved(player.soundEnabled);
          setSolvedWords((prev) => [...prev, norm]);
          setLastSolvedWord(norm);
          setFeedbackState('success');
          setFeedbackLabel(rawWord.split('').map(displayWheelLetter).join(' '));
          onRecordAttempt(true, 1);
          window.setTimeout(() => {
            setFeedbackState('idle');
            setFeedbackLabel('');
            setLastSolvedWord(null);
          }, 900);
        }
        setSelectedIndices([]);
        return;
      }

      const isBonus = stage.bonusWords.some((bw) => normalizeArabic(bw) === norm);
      if (isBonus) {
        if (bonusFound.includes(norm)) {
          setFeedbackState('bonus');
          setFeedbackLabel('كلمة إضافية مسجلة');
        } else {
          soundFx.bonusWord(player.soundEnabled);
          setBonusFound((prev) => [...prev, norm]);
          onAddCoins(5);
          setFeedbackState('bonus');
          setFeedbackLabel('كلمة إضافية +5 عملات!');
          onRecordAttempt(true, 0);
        }
        window.setTimeout(() => {
          setFeedbackState('idle');
          setFeedbackLabel('');
        }, 1100);
        setSelectedIndices([]);
        return;
      }

      // Invalid word
      soundFx.errorShake(player.soundEnabled);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
      setFeedbackState('error');
      window.setTimeout(() => {
        setFeedbackState('idle');
        setSelectedIndices([]);
      }, 420);
    },
    [wheelOrder, stage, solvedWords, bonusFound, player.soundEnabled, onAddCoins, onRecordAttempt]
  );

  // Convert client pointer position to local SVG/wheel coordinates
  const getWheelCoords = useCallback((clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const handleWheelPointerMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!isDragging) return;
      const coords = getWheelCoords(clientX, clientY);
      if (!coords) return;
      setPointerPos(coords);

      for (const node of wheelNodes) {
        const dx = coords.x - node.x;
        const dy = coords.y - node.y;
        if (Math.hypot(dx, dy) <= 28) {
          setSelectedIndices((prev) => {
            // Backtrack to previous node
            if (prev.length >= 2 && prev[prev.length - 2] === node.index) {
              hasDraggedAcrossRef.current = true;
              soundFx.tileSelect(player.soundEnabled, prev.length - 2);
              return prev.slice(0, -1);
            }
            if (!prev.includes(node.index)) {
              hasDraggedAcrossRef.current = true;
              soundFx.tileSelect(player.soundEnabled, prev.length);
              return [...prev, node.index];
            }
            return prev;
          });
          break;
        }
      }
    },
    [isDragging, getWheelCoords, wheelNodes, player.soundEnabled]
  );

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (e: PointerEvent) => {
      handleWheelPointerMove(e.clientX, e.clientY);
    };

    const onUp = () => {
      setIsDragging(false);
      setPointerPos(null);
      if (hasDraggedAcrossRef.current) {
        setSelectedIndices((current) => {
          if (current.length >= 2) {
            window.setTimeout(() => submitWord(current), 0);
          }
          return current;
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDragging, handleWheelPointerMove, submitWord]);

  const handleNodePointerDown = (index: number, e: React.PointerEvent) => {
    e.preventDefault();
    const coords = getWheelCoords(e.clientX, e.clientY);
    setPointerPos(coords);
    setIsDragging(true);
    hasDraggedAcrossRef.current = false;

    setSelectedIndices((prev) => {
      // If user is tapping letters one by one:
      if (prev.length === 0) {
        soundFx.tileSelect(player.soundEnabled, 0);
        return [index];
      }
      if (prev[prev.length - 1] === index) {
        // Tapping last letter again removes it when in tap mode
        return prev.slice(0, -1);
      }
      if (!prev.includes(index)) {
        soundFx.tileSelect(player.soundEnabled, prev.length);
        return [...prev, index];
      }
      soundFx.tileSelect(player.soundEnabled, 0);
      return [index];
    });
  };

  // Keyboard support for desktop players
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (selectedIndices.length >= 2) submitWord(selectedIndices);
      } else if (e.key === 'Backspace') {
        setSelectedIndices((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setSelectedIndices([]);
      } else if (e.key === ' ') {
        e.preventDefault();
        setWheelOrder((prev) => [...prev].sort(() => Math.random() - 0.5));
        setSelectedIndices([]);
      } else if (e.key.length === 1) {
        const keyNorm = normalizeArabic(e.key);
        const matchIdx = wheelOrder.findIndex(
          (ch, idx) => normalizeArabic(ch) === keyNorm && !selectedIndices.includes(idx)
        );
        if (matchIdx !== -1) {
          soundFx.tileSelect(player.soundEnabled, selectedIndices.length);
          setSelectedIndices((prev) => [...prev, matchIdx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndices, wheelOrder, submitWord, player.soundEnabled]);

  const handleShuffle = () => {
    soundFx.tileSelect(player.soundEnabled, 2);
    setWheelOrder((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    setSelectedIndices([]);
  };

  const handleRevealLetterHint = () => {
    const unsolvedTargets = stage.words.filter(
      (w) => !solvedWords.includes(normalizeArabic(w.word))
    );
    if (unsolvedTargets.length === 0) return;

    // Collect unrevealed cells
    const candidates: { key: string; letter: string; placementWord: string }[] = [];
    for (const placement of unsolvedTargets) {
      const normWord = normalizeArabic(placement.word);
      [...placement.word].forEach((ch, idx) => {
        const r = placement.direction === 'H' ? placement.row : placement.row + idx;
        const c = placement.direction === 'H' ? placement.col + idx : placement.col;
        const key = `${r}-${c}`;
        const cell = gridCells[key];
        if (cell && !cell.solved && !cell.hinted) {
          candidates.push({ key, letter: ch, placementWord: normWord });
        }
      });
    }

    if (candidates.length === 0) return;

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree) {
      if (!onSpendCoins(15)) {
        onNotify('رصيدك لا يكفي! تحتاج إلى 15 عملة لاستخدام التلميح.');
        return;
      }
    }

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const nextRevealed = { ...revealedCells, [pick.key]: pick.letter };
    setRevealedCells(nextRevealed);
    setHintsUsed((h) => h + 1);
    soundFx.hintReveal(player.soundEnabled, player.vibrationEnabled);

    // Check if revealing this letter completed any unsolved word
    for (const placement of unsolvedTargets) {
      const normWord = normalizeArabic(placement.word);
      const allLettersVisible = [...placement.word].every((_, idx) => {
        const r = placement.direction === 'H' ? placement.row : placement.row + idx;
        const c = placement.direction === 'H' ? placement.col + idx : placement.col;
        const k = `${r}-${c}`;
        return Boolean(nextRevealed[k]) || gridCells[k]?.solved;
      });
      if (allLettersVisible) {
        setSolvedWords((prev) => (prev.includes(normWord) ? prev : [...prev, normWord]));
        soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
      }
    }
  };

  const handleRevealFullWord = () => {
    const unsolvedTargets = stage.words.filter(
      (w) => !solvedWords.includes(normalizeArabic(w.word))
    );
    if (unsolvedTargets.length === 0) return;

    const usedFree = onUseFreeBooster('reveals');
    if (!usedFree) {
      if (!onSpendCoins(40)) {
        onNotify('رصيدك لا يكفي! تحتاج إلى 40 عملة لكشف كلمة كاملة.');
        return;
      }
    }

    const pick = unsolvedTargets[0];
    const normWord = normalizeArabic(pick.word);
    soundFx.wordSolved(player.soundEnabled, player.vibrationEnabled);
    setHintsUsed((h) => h + 1);
    setSolvedWords((prev) => [...prev, normWord]);
    setLastSolvedWord(normWord);
    window.setTimeout(() => setLastSolvedWord(null), 800);
  };

  const unsolvedTargetsList = stage.words.filter(
    (w) => !solvedWords.includes(normalizeArabic(w.word))
  );

  const hintOptions: HintOptionConfig[] = [
    {
      type: 'letter',
      label: 'كشف حرف واحد',
      description: 'يفتح حرفًا داخل الشبكة المتقاطعة.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'lightbulb',
      disabled: unsolvedTargetsList.length === 0,
      onExecute: handleRevealLetterHint,
    },
    {
      type: 'extra-clue',
      label: 'عرض تلميح إضافي',
      description: 'يكشف الحرف الأول وطول إحدى الكلمات المتبقية.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || unsolvedTargetsList.length === 0,
      onExecute: () => {
        if (!onSpendCoins(10)) {
          onNotify('رصيدك لا يكفي! تحتاج إلى 10 عملات.');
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
      description: 'يحِلّ إحدى الكلمات المتبقية في الشبكة.',
      cost: 40,
      freeBoosterKey: 'reveals',
      icon: 'magic_button',
      disabled: unsolvedTargetsList.length === 0,
      onExecute: handleRevealFullWord,
    },
  ];

  // Build SVG path for selected nodes
  const svgPathD = useMemo(() => {
    if (selectedIndices.length === 0) return '';
    const pts = selectedIndices.map((idx) => {
      const node = wheelNodes[idx];
      return `${node.x} ${node.y}`;
    });
    if (isDragging && pointerPos) {
      pts.push(`${pointerPos.x} ${pointerPos.y}`);
    }
    return `M ${pts.join(' L ')}`;
  }, [selectedIndices, wheelNodes, isDragging, pointerPos]);

  const currentSpelled = selectedIndices.map((i) => displayWheelLetter(wheelOrder[i])).join(' ');
  const progressPct = Math.round((solvedWords.length / stage.words.length) * 100);

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-3xl mx-auto bg-surface flex flex-col justify-between pb-gutter-xl">
      {/* Contextual Gameplay Top Bar */}
      <header className="bg-surface-container border-b border-outline-variant px-page-margin py-gutter-md shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="العودة للخريطة"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant border-b-2 active:translate-y-0.5 transition-transform shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>

          <div className="flex flex-col items-center text-center min-w-0">
            <h1 className="font-headline text-title-md text-on-surface truncate max-w-[200px] sm:max-w-none">
              {stage.title}
            </h1>
            <div className="flex items-center gap-gutter-sm mt-0.5">
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {solvedWords.length} / {stage.words.length} كلمات
              </span>
              <div className="w-20 h-1.5 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-success rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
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

      {/* Main Arena */}
      <main className="flex-1 px-page-margin pt-gutter-lg flex flex-col items-center justify-between gap-gutter-md">
        <div className="w-full flex flex-col lg:grid lg:grid-cols-2 lg:items-center gap-gutter-lg">
          {/* Crossword Grid */}
          <section
            aria-label="شبكة الكلمات المتقاطعة"
            className="w-full bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col items-center justify-center gap-gutter-sm min-h-[260px]"
          >
            {Array.from({ length: stage.gridRows }).map((_, r) => (
              <div
                key={r}
                className="grid gap-gutter-sm"
                style={{ gridTemplateColumns: `repeat(${stage.gridCols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: stage.gridCols }).map((__, c) => {
                  const key = `${r}-${c}`;
                  const cell = gridCells[key];
                  if (!cell) {
                    return <div key={key} className="w-11 h-11" />;
                  }

                  const isPopping =
                    lastSolvedWord && cell.belongsToWords.includes(lastSolvedWord);

                  if (cell.solved) {
                    return (
                      <div
                        key={key}
                        className={`w-11 h-11 rounded-md bg-success text-on-success border-b-4 border-on-success-container flex items-center justify-center font-tile text-tile-md shadow-sm ${
                          isPopping ? 'animate-word-pop' : ''
                        }`}
                      >
                        {displayWheelLetter(cell.letter)}
                      </div>
                    );
                  }

                  if (cell.hinted) {
                    return (
                      <div
                        key={key}
                        className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container border-2 border-secondary flex items-center justify-center font-tile text-tile-md shadow-sm animate-word-pop"
                      >
                        {displayWheelLetter(cell.letter)}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={key}
                      className="w-11 h-11 rounded-md bg-surface-container-low border-2 border-outline-variant shadow-inner flex items-center justify-center"
                    />
                  );
                })}
              </div>
            ))}
          </section>

          {/* Feedback Pill + Letter Wheel Column */}
          <div className="flex flex-col items-center gap-gutter-md">
            {/* Middle Feedback Pill */}
            <div className="h-12 flex items-center justify-center">
              {selectedIndices.length > 0 ? (
                <button
                  type="button"
                  onClick={() => submitWord(selectedIndices)}
                  title="اضغط للتحقق من الكلمة"
                  className={`inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full shadow-md border-b-4 transition-colors cursor-pointer ${
                    feedbackState === 'error'
                      ? 'bg-error text-on-error border-on-error-container animate-shake'
                      : 'bg-primary text-on-primary border-on-primary-container'
                  }`}
                >
                  <span className="font-tile text-tile-lg tracking-wider">{currentSpelled}</span>
                  {selectedIndices.length >= 2 && (
                    <span className="material-symbols-outlined text-[18px] text-secondary">
                      check_circle
                    </span>
                  )}
                </button>
              ) : feedbackLabel ? (
                <div
                  className={`inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full shadow-md border-b-4 animate-word-pop ${
                    feedbackState === 'success'
                      ? 'bg-success text-on-success border-on-success-container'
                      : feedbackState === 'bonus'
                        ? 'bg-tertiary text-on-tertiary border-on-tertiary-container'
                        : 'bg-surface-container text-on-surface border-outline-variant'
                  }`}
                >
                  <span className="font-label text-label-lg">{feedbackLabel}</span>
                </div>
              ) : (
                <span className="font-label text-label-sm text-on-surface-variant">
                  اسحب أو انقر على الحروف لتكوين كلمة
                </span>
              )}
            </div>

            {/* Circular Letter Wheel with Glowing Gold Swipe Trail */}
            <section
              ref={wheelRef}
              aria-label="عجلة الحروف التفاعلية"
              className="relative w-64 h-64 rounded-full bg-surface-container border-4 border-outline-variant shadow-md flex items-center justify-center touch-none select-none"
            >
              {/* Glowing Gold Swipe Trail SVG */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 256 256"
                aria-hidden="true"
              >
                <defs>
                  <filter id="gold-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>
                {svgPathD && (
                  <path
                    d={svgPathD}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#gold-glow)"
                  />
                )}
              </svg>

              {/* Center Shuffle / Submit Indicator */}
              <button
                type="button"
                onClick={() =>
                  selectedIndices.length >= 2 ? submitWord(selectedIndices) : handleShuffle()
                }
                aria-label={selectedIndices.length >= 2 ? 'تحقق من الكلمة' : 'خلط الحروف'}
                className="w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-primary-container hover:text-primary transition-colors cursor-pointer z-10"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {selectedIndices.length >= 2 ? 'check' : 'gesture'}
                </span>
              </button>

              {/* Dynamic Letter Nodes */}
              {wheelNodes.map((node) => {
                const isSelected = selectedIndices.includes(node.index);
                return (
                  <button
                    key={`${node.index}-${node.letter}`}
                    type="button"
                    onPointerDown={(e) => handleNodePointerDown(node.index, e)}
                    style={{
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute w-14 h-14 rounded-full border-b-4 shadow-md flex items-center justify-center font-tile text-tile-lg transition-colors cursor-pointer z-10 ${
                      isSelected
                        ? 'bg-secondary text-on-secondary border-on-secondary-container scale-105'
                        : 'bg-surface-container text-on-surface border border-outline-variant border-b-4 hover:border-primary'
                    }`}
                  >
                    {displayWheelLetter(node.letter)}
                  </button>
                );
              })}
            </section>
          </div>
        </div>

        {/* Bottom Floating Action Bar */}
        <section
          aria-label="المعززات والكلمات الإضافية"
          className="w-full flex items-center justify-between gap-gutter-sm pt-gutter-sm"
        >
          {/* Bonus Words Jar */}
          <button
            type="button"
            onClick={() => setShowBonusModal(true)}
            className="relative flex flex-col items-center gap-gutter-xs bg-tertiary-container text-on-tertiary-container border border-tertiary/30 rounded-xl px-gutter-md py-gutter-sm shadow-sm active:translate-y-0.5 transition-transform cursor-pointer"
          >
            <span className="absolute -top-2 -left-1 bg-tertiary text-on-tertiary px-gutter-sm py-0.5 rounded-full font-label text-label-sm tabular-nums shadow-sm">
              {player.bonusWordsTotal + bonusFound.length}
            </span>
            <span className="material-symbols-outlined text-[22px] icon-filled" aria-hidden="true">
              auto_stories
            </span>
            <span className="font-label text-label-sm">كلمات إضافية</span>
          </button>

          {/* 3 Circular Booster Buttons */}
          <div className="flex items-center gap-gutter-md">
            {/* Smart Hints Center (with explicit cost confirmation) */}
            <button
              type="button"
              onClick={() => setShowHintPanel(true)}
              className="flex flex-col items-center gap-gutter-xs cursor-pointer group"
            >
              <span className="relative w-12 h-12 rounded-full bg-secondary text-on-secondary border border-secondary border-b-4 shadow-sm flex items-center justify-center group-active:translate-y-0.5 transition-transform">
                <span
                  className="material-symbols-outlined text-[22px] icon-filled"
                  aria-hidden="true"
                >
                  lightbulb
                </span>
                {(player.boosters.hints + player.boosters.reveals) > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-success text-on-success text-[10px] font-label font-bold px-1.5 rounded-full tabular-nums">
                    {player.boosters.hints + player.boosters.reveals}
                  </span>
                )}
              </span>
              <span className="font-label text-label-sm text-on-surface">تلميحات</span>
            </button>

            {/* Shuffle */}
            <button
              type="button"
              onClick={handleShuffle}
              className="flex flex-col items-center gap-gutter-xs cursor-pointer group"
            >
              <span className="w-12 h-12 rounded-full bg-surface-container text-on-surface border border-outline-variant border-b-4 shadow-sm flex items-center justify-center group-active:translate-y-0.5 transition-transform">
                <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                  shuffle
                </span>
              </span>
              <span className="font-label text-label-sm text-on-surface">خلط</span>
            </button>
          </div>
        </section>

        {showExtraClue && unsolvedTargetsList[0] && (
          <div className="w-full bg-secondary-container text-on-secondary-container border border-secondary/40 rounded-xl px-gutter-md py-gutter-xs text-center font-body text-body-md animate-word-pop">
            تلميح إضافي: ابحث عن كلمة مكونة من {Array.from(unsolvedTargetsList[0].word).length} أحرف تبدأ بحرف «{unsolvedTargetsList[0].word[0]}».
          </div>
        )}
      </main>

      <PuzzleHintPanel
        open={showHintPanel}
        player={player}
        options={hintOptions}
        onClose={() => setShowHintPanel(false)}
        onOpenRewardedAd={onOpenRewardedAd}
      />

      {/* Bonus Words Modal */}
      {showBonusModal && (
        <div
          className="fixed inset-0 z-50 bg-primary/70 flex items-center justify-center p-page-margin"
          role="dialog"
          aria-modal="true"
          aria-label="سجل الكلمات الإضافية"
        >
          <div className="w-full max-w-sm bg-surface rounded-xl border border-outline-variant p-gutter-xl shadow-2xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">الكلمات الإضافية</h2>
              <button
                type="button"
                onClick={() => setShowBonusModal(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              كل كلمة عربية صحيحة خارج الشبكة تمنحك <strong className="text-on-surface">5 عملات ذهبية</strong> فورًا!
            </p>
            {bonusFound.length > 0 ? (
              <div className="flex flex-wrap gap-gutter-sm">
                {bonusFound.map((word) => (
                  <span
                    key={word}
                    className="bg-tertiary-container text-on-tertiary-container font-tile text-tile-md px-gutter-md py-gutter-xs rounded-lg border border-tertiary/30"
                  >
                    {word}
                  </span>
                ))}
              </div>
            ) : (
              <div className="bg-surface-container-low rounded-lg p-gutter-md text-center font-body text-body-md text-on-surface-variant">
                لم تكتشف كلمات إضافية في هذه المرحلة بعد. جرّب تكوين كلمات ثلاثية إضافية من العجلة!
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowBonusModal(false)}
              className="w-full bg-primary text-on-primary py-gutter-sm rounded-lg font-label text-label-lg cursor-pointer"
            >
              متابعة اللعب
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
