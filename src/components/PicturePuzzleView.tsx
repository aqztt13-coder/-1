import React, { useEffect, useState } from 'react';
import { PICTURE_CRUSH_STAGES } from '../data/kalimatKrashData';
import { PictureCrushStage, PictureSvgScene, PlayerState, VictorySummary } from '../types/game';
import { soundFx } from '../utils/sound';
import { InteractiveSwipeGrid } from './InteractiveSwipeGrid';
import { HintOptionConfig, PuzzleHintPanel } from './PuzzleHintPanel';

interface PicturePuzzleViewProps {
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

const PictureSceneSvg: React.FC<{ scene: PictureSvgScene; alt: string }> = ({ scene, alt }) => {
  switch (scene) {
    case 'garden':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#E0F2FE" />
          <circle cx="340" cy="48" r="24" fill="#F59E0B" />
          <path d="M0 165 Q100 140 210 160 T400 155 L400 220 L0 220 Z" fill="#10B981" />
          {/* Tree */}
          <rect x="80" y="95" width="22" height="75" rx="4" fill="#78350F" />
          <circle cx="91" cy="80" r="40" fill="#059669" />
          <circle cx="65" cy="95" r="26" fill="#10B981" />
          <circle cx="118" cy="92" r="28" fill="#047857" />
          {/* Flowers */}
          <circle cx="210" cy="178" r="10" fill="#F43F5E" />
          <circle cx="210" cy="178" r="4" fill="#FDE047" />
          <circle cx="255" cy="186" r="9" fill="#EC4899" />
          <circle cx="255" cy="186" r="4" fill="#FDE047" />
          {/* Butterfly */}
          <ellipse cx="220" cy="112" rx="11" ry="7" fill="#8B5CF6" transform="rotate(-25 220 112)" />
          <ellipse cx="235" cy="112" rx="11" ry="7" fill="#A78BFA" transform="rotate(25 235 112)" />
          {/* Bird */}
          <path d="M275 68 Q286 58 295 68 Q304 58 315 68" stroke="#1B2A4A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'library':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#FAF7F2" />
          <rect x="24" y="22" width="352" height="176" rx="10" fill="#1B2A4A" />
          <rect x="38" y="36" width="324" height="148" fill="#3B2F2F" />
          {/* Shelves */}
          <rect x="38" y="95" width="324" height="8" fill="#78350F" />
          <rect x="38" y="155" width="324" height="8" fill="#78350F" />
          {/* Books row 1 */}
          <rect x="52" y="46" width="22" height="49" rx="2" fill="#F59E0B" />
          <rect x="78" y="52" width="18" height="43" rx="2" fill="#10B981" />
          <rect x="100" y="44" width="24" height="51" rx="2" fill="#EF4444" />
          <rect x="128" y="54" width="20" height="41" rx="2" fill="#6366F1" />
          {/* Lamp */}
          <ellipse cx="290" cy="70" rx="22" ry="12" fill="#FBBF24" />
          <rect x="287" y="70" width="6" height="25" fill="#D97706" />
          {/* Books row 2 */}
          <rect x="65" y="108" width="26" height="47" rx="2" fill="#3B82F6" />
          <rect x="96" y="114" width="20" height="41" rx="2" fill="#F59E0B" />
          <rect x="200" y="109" width="24" height="46" rx="2" fill="#10B981" />
          <rect x="228" y="116" width="20" height="39" rx="2" fill="#EC4899" />
        </svg>
      );
    case 'mountain':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#DBEAFE" />
          {/* Clouds */}
          <ellipse cx="95" cy="48" rx="34" ry="14" fill="#FFFFFF" />
          <ellipse cx="295" cy="42" rx="40" ry="15" fill="#FFFFFF" />
          {/* Mountains */}
          <polygon points="20,220 140,55 260,220" fill="#475569" />
          <polygon points="155,220 270,40 390,220" fill="#334155" />
          {/* Snow caps */}
          <polygon points="140,55 112,96 140,86 168,96" fill="#F8FAFC" />
          <polygon points="270,40 238,88 270,78 302,88" fill="#F8FAFC" />
          {/* Waterfall */}
          <path d="M196 130 Q204 165 200 220 L218 220 Q222 165 212 130 Z" fill="#38BDF8" />
          {/* Eagle */}
          <path d="M190 48 Q205 38 215 48 Q225 38 240 48" stroke="#1B2A4A" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'classroom':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#FEF3C7" />
          {/* Chalkboard */}
          <rect x="65" y="24" width="270" height="106" rx="8" fill="#065F46" stroke="#92400E" strokeWidth="8" />
          <line x1="100" y1="62" x2="210" y2="62" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
          <line x1="130" y1="86" x2="260" y2="86" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
          {/* Desk & Chair */}
          <rect x="135" y="152" width="130" height="14" rx="4" fill="#B45309" />
          <rect x="150" y="166" width="10" height="44" fill="#78350F" />
          <rect x="240" y="166" width="10" height="44" fill="#78350F" />
          {/* Ruler */}
          <rect x="155" y="143" width="60" height="9" rx="2" fill="#F59E0B" />
        </svg>
      );
    case 'mosque':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#E0E7FF" />
          <rect y="175" width="400" height="45" fill="#F59E0B" opacity="0.25" />
          {/* Minaret */}
          <rect x="75" y="48" width="28" height="135" fill="#1B2A4A" />
          <polygon points="75,48 89,22 103,48" fill="#F59E0B" />
          {/* Dome */}
          <path d="M135 125 A65 65 0 0 1 265 125 Z" fill="#F59E0B" />
          <rect x="125" y="125" width="150" height="60" fill="#FAF7F2" stroke="#1B2A4A" strokeWidth="4" />
          {/* Arch */}
          <path d="M180 185 L180 150 A20 20 0 0 1 220 150 L220 185 Z" fill="#1B2A4A" />
          {/* Fountain */}
          <ellipse cx="320" cy="184" rx="34" ry="12" fill="#38BDF8" stroke="#1B2A4A" strokeWidth="3" />
        </svg>
      );
    case 'farm':
      return (
        <svg viewBox="0 0 400 220" className="w-full h-full" role="img" aria-label={alt}>
          <rect width="400" height="220" fill="#BAE6FD" />
          <circle cx="65" cy="48" r="24" fill="#F59E0B" />
          <path d="M0 155 Q120 135 240 155 T400 148 L400 220 L0 220 Z" fill="#22C55E" />
          {/* Windmill */}
          <polygon points="275,165 292,78 318,78 335,165" fill="#FAF7F2" stroke="#1B2A4A" strokeWidth="3" />
          <line x1="270" y1="55" x2="340" y2="125" stroke="#B45309" strokeWidth="6" strokeLinecap="round" />
          <line x1="340" y1="55" x2="270" y2="125" stroke="#B45309" strokeWidth="6" strokeLinecap="round" />
          {/* Wheat */}
          <line x1="90" y1="190" x2="90" y2="145" stroke="#D97706" strokeWidth="4" />
          <line x1="108" y1="192" x2="108" y2="148" stroke="#F59E0B" strokeWidth="4" />
          <line x1="126" y1="190" x2="126" y2="144" stroke="#D97706" strokeWidth="4" />
          {/* Tractor */}
          <rect x="170" y="150" width="46" height="24" rx="4" fill="#EF4444" />
          <circle cx="182" cy="178" r="12" fill="#1B2A4A" />
          <circle cx="212" cy="181" r="8" fill="#1B2A4A" />
        </svg>
      );
  }
};

export const PicturePuzzleView: React.FC<PicturePuzzleViewProps> = ({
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
    ((stageIndex % PICTURE_CRUSH_STAGES.length) + PICTURE_CRUSH_STAGES.length) %
    PICTURE_CRUSH_STAGES.length;
  const stage: PictureCrushStage = PICTURE_CRUSH_STAGES[safeIdx];

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [solvedPaths, setSolvedPaths] = useState<Record<string, [number, number][]>>({});
  const [revealedFirstLetterWords, setRevealedFirstLetterWords] = useState<string[]>([]);
  const [hintedCell, setHintedCell] = useState<[number, number] | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);
  const [showExtraClue, setShowExtraClue] = useState(false);

  useEffect(() => {
    setFoundWords([]);
    setSolvedPaths({});
    setRevealedFirstLetterWords([]);
    setHintedCell(null);
    setHintsUsed(0);
    setWrongCount(0);
    setImageFailed(false);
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
        stageBadge: 'اكتمل لغز الصورة بنجاح',
        summaryText: `قراءة بصرية رائعة! وجدت جميع الكلمات الـ ${stage.targets.length} المستوحاة من الصورة.`,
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
                  type: 'picture-crush',
                  stageIndex: (safeIdx + 1) % PICTURE_CRUSH_STAGES.length,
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
    onNotify(`تلميح: الكلمة تبدأ بحرف «${nextTarget.word[0]}» والموقع مضيء بالشبكة!`);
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
      description: 'يُظهر الحرف الأول لإحدى كلمات المشهد على الشبكة.',
      cost: 15,
      freeBoosterKey: 'hints',
      icon: 'lightbulb',
      disabled: remainingTargets.length === 0,
      onExecute: handleHintLetter,
    },
    {
      type: 'extra-clue',
      label: 'إظهار الحرف الأول لكل كلمة',
      description: 'يساعدك في ربط عناصر الصورة بالكلمات المطلوبة.',
      cost: 10,
      icon: 'psychology',
      disabled: showExtraClue || remainingTargets.length === 0,
      onExecute: () => {
        if (!onSpendCoins(10)) {
          onNotify('تحتاج إلى 10 عملات للتلميح الإضافي!');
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
      description: 'يكمل إحدى كلمات المشهد تلقائيًا.',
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
              {journeyStageNumber ? `المرحلة ${journeyStageNumber} · ألغاز الصور` : stage.title}
            </h1>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {stage.category} • {foundWords.length} / {stage.targets.length} كلمات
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

      <main className="flex-1 px-page-margin pt-gutter-md flex flex-col items-center gap-gutter-md">
        {/* Visual Clue Image / Scene Card */}
        <section
          aria-label="الصورة الدلالية"
          className="w-full bg-surface-container rounded-2xl border-2 border-secondary/60 overflow-hidden shadow-md"
        >
          <div className="relative w-full aspect-[16/9] bg-surface-container-low overflow-hidden">
            {stage.imageSrc && !imageFailed ? (
              <img
                src={stage.imageSrc}
                alt={stage.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : stage.svgScene ? (
              <PictureSceneSvg scene={stage.svgScene} alt={stage.imageAlt} />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-primary-container text-on-primary-container p-4 text-center">
                <span className="material-symbols-outlined text-[42px]">image</span>
                <span className="font-body text-body-md">{stage.imageAlt}</span>
              </div>
            )}
            <span className="absolute top-2.5 right-2.5 bg-primary/90 text-on-primary px-gutter-md py-1 rounded-full font-label text-label-sm shadow">
              {stage.category}
            </span>
          </div>
          <p className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface text-center">
            {stage.clueCaption}
          </p>
        </section>

        {/* Discovered Word Slots */}
        <section className="w-full flex flex-wrap gap-gutter-sm justify-center">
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
                    : 'bg-surface-container border-outline-variant'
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
                            : 'bg-surface-container-low border border-outline-variant text-transparent'
                      }`}
                    >
                      {visible ? ch : '•'}
                    </span>
                  );
                })}
              </div>
            );
          })}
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
