import React, { useCallback, useEffect, useState } from 'react';
import { WORDLE_PUZZLES } from '../data/extendedPuzzlesData';
import { normalizeArabic } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface WordleGameViewProps {
  puzzleIndex: number;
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

type TileState = 'empty' | 'typing' | 'correct' | 'present' | 'absent';

const ARABIC_KEYBOARD_ROWS = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  ['أ', 'ئ', 'ء', 'ة', 'و', 'ز', 'ظ', 'ذ', 'ر', 'ى'],
];

const MAX_ROWS = 6;
const WORD_LEN = 5;

function evaluateGuess(guessChars: string[], targetChars: string[]): TileState[] {
  const result: TileState[] = Array(WORD_LEN).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < WORD_LEN; i++) {
    const t = normalizeArabic(targetChars[i]);
    const g = normalizeArabic(guessChars[i]);
    if (g === t) {
      result[i] = 'correct';
    } else {
      remaining[t] = (remaining[t] ?? 0) + 1;
    }
  }

  for (let i = 0; i < WORD_LEN; i++) {
    if (result[i] === 'correct') continue;
    const g = normalizeArabic(guessChars[i]);
    if ((remaining[g] ?? 0) > 0) {
      result[i] = 'present';
      remaining[g] -= 1;
    }
  }

  return result;
}

export const WordleGameView: React.FC<WordleGameViewProps> = ({
  puzzleIndex,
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
  const puzzle = WORDLE_PUZZLES[puzzleIndex % WORDLE_PUZZLES.length];
  const targetChars = [...puzzle.word];

  const [guesses, setGuesses] = useState<{ chars: string[]; states: TileState[] }[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string[]>([]);
  const [revealedHintPositions, setRevealedHintPositions] = useState<Record<number, string>>({});
  const [rowShake, setRowShake] = useState(false);
  const [gameEnded, setGameEnded] = useState<'playing' | 'won' | 'lost'>('playing');
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setGuesses([]);
    setCurrentGuess([]);
    setRevealedHintPositions({});
    setRowShake(false);
    setGameEnded('playing');
    setHintsUsed(0);
  }, [puzzleIndex, puzzle.id]);

  // Compute keyboard letter states
  const keyStates: Record<string, TileState> = {};
  const priority: Record<TileState, number> = {
    empty: 0,
    typing: 0,
    absent: 1,
    present: 2,
    correct: 3,
  };

  for (const row of guesses) {
    row.chars.forEach((ch, idx) => {
      const norm = normalizeArabic(ch);
      const st = row.states[idx];
      if ((priority[st] ?? 0) > (priority[keyStates[norm] ?? 'empty'] ?? 0)) {
        keyStates[norm] = st;
      }
    });
  }

  Object.values(revealedHintPositions).forEach((ch) => {
    keyStates[normalizeArabic(ch)] = 'correct';
  });

  const handleKeyInput = useCallback(
    (letter: string) => {
      if (gameEnded !== 'playing') return;
      if (currentGuess.length >= WORD_LEN) return;
      soundFx.tileSelect(player.soundEnabled, currentGuess.length);
      setCurrentGuess((prev) => [...prev, letter]);
    },
    [gameEnded, currentGuess.length, player.soundEnabled]
  );

  const handleBackspace = useCallback(() => {
    if (gameEnded !== 'playing') return;
    if (currentGuess.length === 0) return;
    setCurrentGuess((prev) => prev.slice(0, -1));
  }, [gameEnded, currentGuess.length]);

  const handleSubmit = useCallback(() => {
    if (gameEnded !== 'playing') return;
    if (currentGuess.length < WORD_LEN) {
      soundFx.errorShake(player.soundEnabled);
      setRowShake(true);
      onNotify('أكمل 5 أحرف قبل التحقق.');
      window.setTimeout(() => setRowShake(false), 400);
      return;
    }

    // Reject obvious nonsense (4+ identical letters)
    const uniqueCount = new Set(currentGuess.map((c) => normalizeArabic(c))).size;
    if (uniqueCount <= 1) {
      soundFx.errorShake(player.soundEnabled);
      setRowShake(true);
      onNotify('أدخل كلمة عربية حقيقية من 5 أحرف.');
      window.setTimeout(() => setRowShake(false), 400);
      return;
    }

    const states = evaluateGuess(currentGuess, targetChars);
    const nextGuesses = [...guesses, { chars: currentGuess, states }];
    setGuesses(nextGuesses);
    setCurrentGuess([]);

    const isWin = states.every((s) => s === 'correct');
    if (isWin) {
      setGameEnded('won');
      soundFx.victory(player.soundEnabled);
      onRecordAttempt(true, 1);
      const stars = nextGuesses.length <= 3 ? 3 : nextGuesses.length <= 5 ? 2 : 1;
      const baseCoins = isDaily ? 50 : 35;
      const streakBonus = isDaily ? 20 : 12;

      window.setTimeout(() => {
        onStageComplete(
          {
            stageTitle: isDaily
              ? 'التحدي اليومي — خمّن الكلمة'
              : `خمّن الكلمة — اللغز ${(puzzleIndex % WORDLE_PUZZLES.length) + 1}`,
            stageBadge: journeyStageNumber
              ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
              : 'تخمين موفق!',
            summaryText: `اكتشفت كلمة «${puzzle.word}» في ${nextGuesses.length} محاولات.`,
            stars,
            coinsEarned: baseCoins,
            streakBonus,
            linguisticFact: puzzle.linguisticFact,
            nextAction: {
              type: 'next-extended',
              screen: {
                type: 'wordle',
                puzzleIndex: (puzzleIndex + 1) % WORDLE_PUZZLES.length,
              },
            },
          },
          hintsUsed
        );
      }, 650);
      return;
    }

    if (nextGuesses.length >= MAX_ROWS) {
      setGameEnded('lost');
      soundFx.errorShake(player.soundEnabled);
      onRecordAttempt(false, 0);
    } else {
      soundFx.tileSelect(player.soundEnabled, 2);
      onRecordAttempt(false, 0);
    }
  }, [
    gameEnded,
    currentGuess,
    targetChars,
    guesses,
    player.soundEnabled,
    onRecordAttempt,
    isDaily,
    puzzleIndex,
    journeyStageNumber,
    puzzle,
    onStageComplete,
    onNotify,
  ]);

  // Physical keyboard support
  useEffect(() => {
    const allKeys = new Set(ARABIC_KEYBOARD_ROWS.flat());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleSubmit();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (allKeys.has(e.key)) {
        handleKeyInput(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit, handleBackspace, handleKeyInput]);

  const handleHint = () => {
    if (gameEnded !== 'playing') return;
    // Find an index not yet green in any guess and not already hinted
    const greenIndices = new Set<number>(Object.keys(revealedHintPositions).map(Number));
    guesses.forEach((g) => {
      g.states.forEach((st, idx) => {
        if (st === 'correct') greenIndices.add(idx);
      });
    });

    const unrevealedIdx = targetChars.findIndex((_, idx) => !greenIndices.has(idx));
    if (unrevealedIdx === -1) {
      onNotify('جميع الحروف مكشوفة بالفعل!');
      return;
    }

    const usedFree = onUseFreeBooster('hints');
    if (!usedFree && !onSpendCoins(15)) {
      onNotify('رصيدك لا يكفي! تحتاج إلى 15 عملة للتلميح.');
      return;
    }

    soundFx.hintReveal(player.soundEnabled);
    setHintsUsed((h) => h + 1);
    setRevealedHintPositions((prev) => ({
      ...prev,
      [unrevealedIdx]: targetChars[unrevealedIdx],
    }));
  };

  const handleRetrySame = () => {
    setGuesses([]);
    setCurrentGuess([]);
    setRevealedHintPositions({});
    setGameEnded('playing');
    setHintsUsed(0);
  };

  return (
    <div className="min-h-screen w-full max-w-md lg:max-w-2xl mx-auto bg-surface flex flex-col justify-between pb-gutter-lg">
      {/* Top Bar */}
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
                ? `المرحلة ${journeyStageNumber} — خمّن الكلمة`
                : isDaily
                  ? 'التحدي اليومي — خمّن الكلمة'
                  : `خمّن الكلمة — لغز ${(puzzleIndex % WORDLE_PUZZLES.length) + 1}`}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant">
              التصنيف: {puzzle.category}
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

      <main className="flex-1 px-page-margin pt-gutter-md flex flex-col items-center justify-between gap-gutter-md">
        {/* Clue strip */}
        <div className="w-full flex items-center justify-between gap-gutter-sm bg-surface-container rounded-lg border border-outline-variant px-gutter-md py-gutter-sm">
          <div className="flex items-center gap-gutter-xs text-on-surface-variant min-w-0">
            <span className="material-symbols-outlined text-[18px] text-secondary icon-filled shrink-0">
              tips_and_updates
            </span>
            <span className="font-body text-body-md truncate">{puzzle.hint}</span>
          </div>

          <button
            type="button"
            onClick={handleHint}
            className="inline-flex items-center gap-gutter-xs bg-secondary-container text-on-secondary-container border border-secondary px-gutter-sm py-1 rounded-full font-label text-label-sm shrink-0 cursor-pointer hover:brightness-95"
          >
            <span className="material-symbols-outlined text-[15px] icon-filled">lightbulb</span>
            <span>{player.boosters.hints > 0 ? 'تلميح (مجاني)' : 'تلميح (15)'}</span>
          </button>
        </div>

        {/* 6x5 Wordle Grid */}
        <section aria-label="شبكة التخمين" className="flex flex-col gap-gutter-sm">
          {Array.from({ length: MAX_ROWS }).map((_, rIdx) => {
            const submitted = guesses[rIdx];
            const isCurrentRow = rIdx === guesses.length && gameEnded === 'playing';

            return (
              <div
                key={rIdx}
                className={`grid grid-cols-5 gap-gutter-sm ${
                  isCurrentRow && rowShake ? 'animate-shake' : ''
                }`}
              >
                {Array.from({ length: WORD_LEN }).map((__, cIdx) => {
                  let char = '';
                  let tileStyle =
                    'bg-surface-container-low border-2 border-outline-variant text-on-surface';

                  if (submitted) {
                    char = submitted.chars[cIdx];
                    const st = submitted.states[cIdx];
                    if (st === 'correct') {
                      tileStyle =
                        'bg-success text-on-success border-b-4 border-on-success-container';
                    } else if (st === 'present') {
                      tileStyle =
                        'bg-secondary text-on-secondary border-b-4 border-on-secondary-container';
                    } else {
                      tileStyle =
                        'bg-slate-500 text-white border-b-4 border-slate-700 dark:bg-slate-600 dark:border-slate-800';
                    }
                  } else if (isCurrentRow) {
                    if (currentGuess[cIdx]) {
                      char = currentGuess[cIdx];
                      tileStyle =
                        'bg-surface-container text-on-surface border-2 border-primary border-b-4 animate-word-pop';
                    } else if (revealedHintPositions[cIdx]) {
                      char = revealedHintPositions[cIdx];
                      tileStyle =
                        'bg-success-container/60 text-on-success-container border-2 border-dashed border-success';
                    }
                  }

                  return (
                    <div
                      key={cIdx}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-lg flex items-center justify-center font-tile text-tile-lg shadow-sm ${tileStyle}`}
                    >
                      {char}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>

        {/* Lost Banner */}
        {gameEnded === 'lost' && (
          <div className="w-full bg-error-container border border-error/40 rounded-xl p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-error-container">
                انتهت المحاولات! الكلمة هي: «{puzzle.word}»
              </span>
              <span className="font-body text-body-md text-on-error-container/80">
                {puzzle.linguisticFact.explanation}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRetrySame}
              className="bg-primary text-on-primary px-gutter-md py-gutter-sm rounded-lg font-label text-label-lg shrink-0 cursor-pointer"
            >
              إعادة
            </button>
          </div>
        )}

        {/* On-Screen Arabic Keyboard (RTL) */}
        <section
          aria-label="لوحة المفاتيح العربية"
          className="w-full bg-surface-container rounded-xl border border-outline-variant p-gutter-sm sm:p-gutter-md shadow-sm flex flex-col gap-gutter-xs"
        >
          {ARABIC_KEYBOARD_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-center justify-center gap-1 sm:gap-1.5">
              {row.map((letter) => {
                const st = keyStates[normalizeArabic(letter)] ?? 'empty';
                let keyCls =
                  'bg-surface-container-low text-on-surface border border-outline-variant border-b-2 hover:border-primary';
                if (st === 'correct') {
                  keyCls = 'bg-success text-on-success border-b-2 border-on-success-container';
                } else if (st === 'present') {
                  keyCls = 'bg-secondary text-on-secondary border-b-2 border-on-secondary-container';
                } else if (st === 'absent') {
                  keyCls =
                    'bg-slate-400/70 text-white border-b-2 border-slate-500 dark:bg-slate-700 dark:border-slate-900';
                }

                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleKeyInput(letter)}
                    className={`flex-1 min-w-[26px] h-11 rounded-md font-tile text-body-lg flex items-center justify-center active:translate-y-0.5 transition-transform cursor-pointer ${keyCls}`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          ))}

          <div className="flex items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 h-11 rounded-lg bg-primary text-on-primary border-b-4 border-on-primary-container font-label text-label-lg flex items-center justify-center gap-gutter-xs active:translate-y-0.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>تحقق من الكلمة</span>
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="مسح حرف"
              className="w-20 h-11 rounded-lg bg-surface-container-low text-on-surface border border-outline-variant border-b-4 flex items-center justify-center gap-gutter-xs font-label text-label-lg active:translate-y-0.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">backspace</span>
              <span>مسح</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
