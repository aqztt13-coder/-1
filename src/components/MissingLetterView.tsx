import React, { useEffect, useState } from 'react';
import { MISSING_LETTER_PUZZLES } from '../data/extendedPuzzlesData';
import { displayWheelLetter } from '../data/puzzles';
import { PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';

interface MissingLetterViewProps {
  stageIndex: number;
  journeyStageNumber?: number;
  player: PlayerState;
  onBack: () => void;
  onRecordAttempt: (isCorrect: boolean, wordsSolvedDelta?: number) => void;
  onStageComplete: (summary: VictorySummary) => void;
}

const ROUNDS_PER_STAGE = 4;

export const MissingLetterView: React.FC<MissingLetterViewProps> = ({
  stageIndex,
  journeyStageNumber,
  player,
  onBack,
  onRecordAttempt,
  onStageComplete,
}) => {
  const startOffset = (stageIndex * ROUNDS_PER_STAGE) % MISSING_LETTER_PUZZLES.length;
  const stageRounds = Array.from({ length: ROUNDS_PER_STAGE }).map(
    (_, idx) => MISSING_LETTER_PUZZLES[(startOffset + idx) % MISSING_LETTER_PUZZLES.length]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [solvedLetter, setSolvedLetter] = useState<string | null>(null);
  const [wrongLetters, setWrongLetters] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    setRoundIdx(0);
    setSolvedLetter(null);
    setWrongLetters([]);
    setMistakes(0);
  }, [stageIndex]);

  const current = stageRounds[roundIdx];

  const handleSelectCandidate = (letter: string) => {
    if (solvedLetter || wrongLetters.includes(letter)) return;
    if (letter === current.missingLetter) {
      soundFx.wordSolved(player.soundEnabled);
      setSolvedLetter(letter);
      onRecordAttempt(true, 1);

      window.setTimeout(() => {
        if (roundIdx + 1 < stageRounds.length) {
          setRoundIdx((i) => i + 1);
          setSolvedLetter(null);
          setWrongLetters([]);
        } else {
          soundFx.victory(player.soundEnabled);
          const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
          onStageComplete({
            stageTitle: `الحرف المشترك — المجموعة ${stageIndex + 1}`,
            stageBadge: journeyStageNumber
              ? `تم اجتياز المرحلة ${journeyStageNumber} بنجاح`
              : 'ملاحظة لغوية فائقة!',
            summaryText: `اكتشفت الحرف المشترك في جميع الكلمات الأربع خلال ${stageRounds.length} جولات.`,
            stars,
            coinsEarned: 28,
            streakBonus: 10,
            linguisticFact: {
              word: `حرف «${displayWheelLetter(current.missingLetter)}»`,
              explanation: `اكتملت به الكلمات: ${current.words.map((w) => w.full).join(' · ')}.`,
            },
            nextAction: {
              type: 'next-extended',
              screen: {
                type: 'missing-letter',
                stageIndex:
                  (stageIndex + 1) % Math.ceil(MISSING_LETTER_PUZZLES.length / ROUNDS_PER_STAGE),
              },
            },
          });
        }
      }, 1050);
    } else {
      soundFx.errorShake(player.soundEnabled);
      setWrongLetters((prev) => [...prev, letter]);
      setMistakes((m) => m + 1);
      onRecordAttempt(false, 0);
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
                ? `المرحلة ${journeyStageNumber} — الحرف المشترك`
                : 'الحرف المشترك'}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              الجولة {roundIdx + 1} من {stageRounds.length}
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
        <div className="flex flex-col items-center text-center gap-gutter-xs">
          <span className="font-label text-label-sm bg-secondary-container text-on-secondary-container px-gutter-md py-gutter-xs rounded-full">
            {current.themeHint}
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            اختر الحرف الواحد الذي يُكمل الكلمات الأربع
          </h2>
        </div>

        {/* 4 Words with Glowing Golden Blank Box */}
        <section aria-label="الكلمات الأربع" className="grid grid-cols-2 gap-gutter-md">
          {current.words.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-gutter-lg shadow-sm flex items-center justify-center gap-1 min-h-[88px] transition-colors ${
                solvedLetter
                  ? 'bg-success-container border-success'
                  : 'bg-surface-container border-outline-variant border-b-4'
              }`}
            >
              <span className="font-headline text-headline-lg text-on-surface" dir="rtl">
                {item.before}
                <span
                  className={`inline-flex items-center justify-center min-w-[34px] h-10 mx-1 px-2 rounded-lg font-tile text-tile-lg align-middle transition-all ${
                    solvedLetter
                      ? 'bg-success text-on-success animate-word-pop shadow-sm'
                      : 'bg-secondary-container text-on-secondary-container border-2 border-secondary shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                  }`}
                >
                  {solvedLetter ? displayWheelLetter(solvedLetter) : '؟'}
                </span>
                {item.after}
              </span>
            </div>
          ))}
        </section>

        {/* Candidate Letters */}
        <section
          aria-label="الحروف المرشحة"
          className="bg-surface-container rounded-xl border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
        >
          <span className="font-label text-label-sm text-on-surface-variant text-center">
            اضغط على الحرف المشترك الصحيح:
          </span>
          <div className="grid grid-cols-4 gap-gutter-sm">
            {current.candidates.map((letter) => {
              const isCorrect = solvedLetter === letter;
              const isWrong = wrongLetters.includes(letter);

              return (
                <button
                  key={letter}
                  type="button"
                  disabled={Boolean(solvedLetter) || isWrong}
                  onClick={() => handleSelectCandidate(letter)}
                  className={`h-14 rounded-xl font-tile text-tile-lg flex items-center justify-center border-b-4 transition-all cursor-pointer ${
                    isCorrect
                      ? 'bg-success text-on-success border-on-success-container scale-105 shadow-md'
                      : isWrong
                        ? 'bg-error-container text-on-error-container border-error/40 animate-shake'
                        : 'bg-surface-container-low text-on-surface border border-outline-variant border-b-4 hover:border-primary active:translate-y-0.5'
                  }`}
                >
                  {displayWheelLetter(letter)}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
