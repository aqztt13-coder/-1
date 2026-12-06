import { useCallback, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CategoryPuzzleView } from './components/CategoryPuzzleView';
import { ClassicRiddlesView } from './components/ClassicRiddlesView';
import { CluePuzzleView } from './components/CluePuzzleView';
import { CommonLinkView } from './components/CommonLinkView';
import { CrosswordGameplayView } from './components/CrosswordGameplayView';
import { GameModesView } from './components/GameModesView';
import { GuessExpressionView } from './components/GuessExpressionView';
import { JourneyMapView } from './components/JourneyMapView';
import { LetterGridCrushView } from './components/LetterGridCrushView';
import { MissingLetterView } from './components/MissingLetterView';
import { OddOneOutView } from './components/OddOneOutView';
import { PicturePuzzleView } from './components/PicturePuzzleView';
import { ProfileStatsView } from './components/ProfileStatsView';
import { RewardedAdModal } from './components/RewardedAdModal';
import { ScrambledLettersView } from './components/ScrambledLettersView';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { SpellingDetectiveView } from './components/SpellingDetectiveView';
import { StageVictoryModal } from './components/StageVictoryModal';
import { SyllablesBuilderView } from './components/SyllablesBuilderView';
import { WordLadderView } from './components/WordLadderView';
import { WordSearchView } from './components/WordSearchView';
import { WordleGameView } from './components/WordleGameView';
import {
  CATEGORY_PUZZLE_STAGES,
  GUESS_EXPRESSION_PUZZLES,
  SCRAMBLED_LETTERS_PUZZLES,
} from './data/advancedModesData';
import {
  CLASSIC_RIDDLES_PUZZLES,
  COMMON_LINK_PUZZLES,
  MISSING_LETTER_PUZZLES,
  ODD_ONE_OUT_PUZZLES,
  SPELLING_DETECTIVE_PUZZLES,
  SYLLABLES_STAGES,
  TOTAL_JOURNEY_STAGES,
  WORDLE_PUZZLES,
  WORD_LADDER_PUZZLES,
  getJourneyStageConfig,
} from './data/extendedPuzzlesData';
import { GRID_CRUSH_STAGES, PICTURE_CRUSH_STAGES } from './data/kalimatKrashData';
import {
  CLUE_MODE_STAGES,
  CROSSWORD_STAGES,
  WORD_SEARCH_STAGE,
} from './data/puzzles';
import { usePlayerState } from './hooks/usePlayerState';
import { ActiveScreen, GameModeId, NavTab, VictorySummary } from './types/game';

function getLocalDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function buildJourneyScreen(stageNumber: number): ActiveScreen {
  const cfg = getJourneyStageConfig(stageNumber);
  switch (cfg.kind) {
    case 'crossword':
      return { type: 'crossword', stageId: cfg.stageId, journeyStageNumber: stageNumber };
    case 'grid-crush':
      return { type: 'grid-crush', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'picture-crush':
      return { type: 'picture-crush', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'scrambled-letters':
      return {
        type: 'scrambled-letters',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
    case 'category-puzzles':
      return {
        type: 'category-puzzles',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
    case 'guess-expression':
      return {
        type: 'guess-expression',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
    case 'wordle':
      return { type: 'wordle', puzzleIndex: cfg.puzzleIndex, journeyStageNumber: stageNumber };
    case 'odd-one-out':
      return { type: 'odd-one-out', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'common-link':
      return { type: 'common-link', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'syllables':
      return { type: 'syllables', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'word-ladder':
      return { type: 'word-ladder', stageIndex: cfg.stageIndex, journeyStageNumber: stageNumber };
    case 'spelling-detective':
      return {
        type: 'spelling-detective',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
    case 'classic-riddles':
      return {
        type: 'classic-riddles',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
    case 'missing-letter':
      return {
        type: 'missing-letter',
        stageIndex: cfg.stageIndex,
        journeyStageNumber: stageNumber,
      };
  }
}

export default function App() {
  const {
    player,
    spendCoins,
    addCoins,
    recordAttempt,
    completeStage,
    claimLoginReward,
    claimAchievementReward,
    claimMissionReward,
    grantRewardedAdCoins,
    markDailyWordCompleted,
    buyShopItem,
    useFreeBooster,
    equipFrame,
    updateSettings,
    resetProgress,
  } = usePlayerState();

  const [screen, setScreen] = useState<ActiveScreen>({ type: 'tab', tab: 'map' });
  const [showSettings, setShowSettings] = useState(false);
  const [showRewardedAd, setShowRewardedAd] = useState(false);
  const [victorySummary, setVictorySummary] = useState<VictorySummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  const handleSelectTab = (tab: NavTab) => {
    setScreen({ type: 'tab', tab });
  };

  const handleStartJourneyStage = (stageNumber: number) => {
    setScreen(buildJourneyScreen(stageNumber));
  };

  const handleStartDailyChallenge = () => {
    if (player.lastDailyDate === getLocalDateKey()) {
      notify('لقد أكملت تحدي اليوم بالفعل. عد غداً إلى تحدٍ جديد.');
      return;
    }
    const poolIdx = player.dailyPoolIndex % 7;
    if (poolIdx === 0) {
      setScreen({ type: 'crossword', stageId: 'daily-challenge' });
    } else if (poolIdx === 1) {
      setScreen({ type: 'wordle', puzzleIndex: player.streak % WORDLE_PUZZLES.length, isDaily: true });
    } else if (poolIdx === 2) {
      setScreen({
        type: 'common-link',
        stageIndex: player.streak % Math.floor(COMMON_LINK_PUZZLES.length / 3),
        isDaily: true,
      });
    } else if (poolIdx === 3) {
      setScreen({
        type: 'classic-riddles',
        stageIndex: player.streak % Math.floor(CLASSIC_RIDDLES_PUZZLES.length / 3),
        isDaily: true,
      });
    } else if (poolIdx === 4) {
      setScreen({
        type: 'grid-crush',
        stageIndex: player.streak % GRID_CRUSH_STAGES.length,
        isDaily: true,
      });
    } else if (poolIdx === 5) {
      setScreen({
        type: 'picture-crush',
        stageIndex: player.streak % PICTURE_CRUSH_STAGES.length,
        isDaily: true,
      });
    } else {
      setScreen({
        type: 'guess-expression',
        stageIndex: player.streak % GUESS_EXPRESSION_PUZZLES.length,
        isDaily: true,
      });
    }
  };

  const handleStartWeeklyTournament = () => {
    const idx = (player.weeklyAttempts * 3 + player.streak) % SCRAMBLED_LETTERS_PUZZLES.length;
    setScreen({ type: 'scrambled-letters', stageIndex: idx, isWeekly: true });
  };

  const handleStartSeasonalEvent = () => {
    const idx = (player.seasonalEventProgress * 2 + 1) % CATEGORY_PUZZLE_STAGES.length;
    setScreen({ type: 'category-puzzles', stageIndex: idx, isSeasonal: true });
  };

  const handleSelectMode = (modeId: GameModeId) => {
    switch (modeId) {
      case 'word-grid':
        setScreen({ type: 'crossword', stageId: 'stage-42' });
        break;
      case 'letter-wheel':
        setScreen({ type: 'crossword', stageId: 'stage-41' });
        break;
      case 'word-search':
        setScreen({ type: 'word-search', puzzleId: WORD_SEARCH_STAGE.id });
        break;
      case 'grid-crush':
        setScreen({
          type: 'grid-crush',
          stageIndex: (player.modeProgress['grid-crush'] ?? 0) % GRID_CRUSH_STAGES.length,
        });
        break;
      case 'picture-crush':
        setScreen({
          type: 'picture-crush',
          stageIndex: (player.modeProgress['picture-crush'] ?? 0) % PICTURE_CRUSH_STAGES.length,
        });
        break;
      case 'scrambled-letters':
        setScreen({
          type: 'scrambled-letters',
          stageIndex: (player.modeProgress['scrambled-letters'] ?? 0) % SCRAMBLED_LETTERS_PUZZLES.length,
        });
        break;
      case 'category-puzzles':
        setScreen({
          type: 'category-puzzles',
          stageIndex: (player.modeProgress['category-puzzles'] ?? 0) % CATEGORY_PUZZLE_STAGES.length,
        });
        break;
      case 'guess-expression':
        setScreen({
          type: 'guess-expression',
          stageIndex: (player.modeProgress['guess-expression'] ?? 0) % GUESS_EXPRESSION_PUZZLES.length,
        });
        break;
      case 'proverbs':
      case 'symbols':
      case 'roots':
      case 'synonyms':
      case 'chain':
        setScreen({ type: 'clue-puzzle', modeId });
        break;
      case 'wordle':
        setScreen({
          type: 'wordle',
          puzzleIndex: (player.modeProgress.wordle ?? 0) % WORDLE_PUZZLES.length,
        });
        break;
      case 'odd-one-out':
        setScreen({
          type: 'odd-one-out',
          stageIndex:
            (player.modeProgress['odd-one-out'] ?? 0) % Math.floor(ODD_ONE_OUT_PUZZLES.length / 5),
        });
        break;
      case 'common-link':
        setScreen({
          type: 'common-link',
          stageIndex:
            (player.modeProgress['common-link'] ?? 0) % Math.floor(COMMON_LINK_PUZZLES.length / 3),
        });
        break;
      case 'syllables':
        setScreen({
          type: 'syllables',
          stageIndex: (player.modeProgress.syllables ?? 0) % SYLLABLES_STAGES.length,
        });
        break;
      case 'word-ladder':
        setScreen({
          type: 'word-ladder',
          stageIndex: (player.modeProgress['word-ladder'] ?? 0) % WORD_LADDER_PUZZLES.length,
        });
        break;
      case 'spelling-detective':
        setScreen({
          type: 'spelling-detective',
          stageIndex:
            (player.modeProgress['spelling-detective'] ?? 0) %
            Math.floor(SPELLING_DETECTIVE_PUZZLES.length / 5),
        });
        break;
      case 'classic-riddles':
        setScreen({
          type: 'classic-riddles',
          stageIndex:
            (player.modeProgress['classic-riddles'] ?? 0) %
            Math.floor(CLASSIC_RIDDLES_PUZZLES.length / 3),
        });
        break;
      case 'missing-letter':
        setScreen({
          type: 'missing-letter',
          stageIndex:
            (player.modeProgress['missing-letter'] ?? 0) %
            Math.floor(MISSING_LETTER_PUZZLES.length / 4),
        });
        break;
    }
  };

  const handleModeStageComplete = (params: {
    modeId: GameModeId;
    summary: VictorySummary;
    stageId?: string;
    journeyStageNumber?: number;
    isDaily?: boolean;
    isWeekly?: boolean;
    isSeasonal?: boolean;
    usedHintsCount?: number;
    progressIncrement?: number;
  }) => {
    const resolvedStageId =
      params.journeyStageNumber !== undefined
        ? `stage-${params.journeyStageNumber}`
        : params.stageId;

    const journeyCfg =
      params.journeyStageNumber !== undefined
        ? getJourneyStageConfig(params.journeyStageNumber)
        : undefined;
    const multiplier = journeyCfg?.rewardMultiplier ?? 1;
    const adjustedCoinsEarned = Math.round(params.summary.coinsEarned * multiplier);

    completeStage({
      stageId: params.isDaily || params.isWeekly || params.isSeasonal ? undefined : resolvedStageId,
      modeId: params.modeId,
      stars: params.summary.stars,
      coinsEarned: adjustedCoinsEarned + params.summary.streakBonus,
      xpEarned: Math.round((params.isDaily ? 180 : 140) * multiplier),
      isDaily: params.isDaily,
      isWeekly: params.isWeekly,
      isSeasonal: params.isSeasonal,
      usedHintsCount: params.usedHintsCount,
      progressIncrement: params.progressIncrement,
    });

    const finalSummary: VictorySummary = {
      ...params.summary,
      coinsEarned: adjustedCoinsEarned,
      stageBadge: journeyCfg?.isBoss
        ? `انتصار على زعيم المرحلة (×2)!`
        : journeyCfg?.isMilestone
          ? `إنجاز خاص (×1.5)!`
          : params.summary.stageBadge,
    };

    if (params.journeyStageNumber !== undefined && params.journeyStageNumber < TOTAL_JOURNEY_STAGES) {
      const nextNum = params.journeyStageNumber + 1;
      const nextScreen = buildJourneyScreen(nextNum);
      setVictorySummary({
        ...finalSummary,
        nextAction: { type: 'next-extended', screen: nextScreen },
      });
      return;
    }

    setVictorySummary(finalSummary);
  };

  const handleVictoryContinue = () => {
    if (!victorySummary) return;
    const action = victorySummary.nextAction;
    setVictorySummary(null);
    if (action.type === 'next-crossword') {
      setScreen({ type: 'crossword', stageId: action.stageId });
    } else if (action.type === 'next-extended') {
      setScreen(action.screen);
    } else if (action.type === 'return-modes') {
      setScreen({ type: 'tab', tab: 'modes' });
    } else {
      setScreen({ type: 'tab', tab: 'map' });
    }
  };

  const renderMainContent = () => {
    if (screen.type === 'crossword') {
      const stage =
        CROSSWORD_STAGES.find((s) => s.id === screen.stageId) ?? CROSSWORD_STAGES[2];
      const mapOrder = ['stage-40', 'stage-41', 'stage-42', 'stage-43', 'stage-44', 'stage-45'];
      const currentIdx = mapOrder.indexOf(stage.id);
      const nextStageId =
        currentIdx !== -1 && currentIdx + 1 < mapOrder.length
          ? mapOrder[currentIdx + 1]
          : undefined;

      return (
        <CrosswordGameplayView
          stage={stage}
          player={player}
          onBack={() => setScreen({ type: 'tab', tab: 'map' })}
          onSpendCoins={spendCoins}
          onAddCoins={addCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'word-grid',
              stageId: stage.id,
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: stage.isDailyChallenge,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
          nextStageId={nextStageId}
        />
      );
    }

    if (screen.type === 'clue-puzzle') {
      const modeStage = CLUE_MODE_STAGES[screen.modeId];
      return (
        <CluePuzzleView
          modeStage={modeStage}
          player={player}
          onBack={() => setScreen({ type: 'tab', tab: 'modes' })}
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary) =>
            handleModeStageComplete({
              modeId: screen.modeId,
              journeyStageNumber: screen.journeyStageNumber,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'word-search') {
      return (
        <WordSearchView
          stage={WORD_SEARCH_STAGE}
          player={player}
          onBack={() => setScreen({ type: 'tab', tab: 'modes' })}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary) =>
            handleModeStageComplete({
              modeId: 'word-search',
              journeyStageNumber: screen.journeyStageNumber,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'grid-crush') {
      return (
        <LetterGridCrushView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'grid-crush',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
        />
      );
    }

    if (screen.type === 'picture-crush') {
      return (
        <PicturePuzzleView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'picture-crush',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
        />
      );
    }

    if (screen.type === 'scrambled-letters') {
      return (
        <ScrambledLettersView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          isWeekly={screen.isWeekly}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab:
                screen.journeyStageNumber || screen.isDaily || screen.isWeekly ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'scrambled-letters',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              isWeekly: screen.isWeekly,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
        />
      );
    }

    if (screen.type === 'category-puzzles') {
      return (
        <CategoryPuzzleView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          isSeasonal={screen.isSeasonal}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab:
                screen.journeyStageNumber || screen.isDaily || screen.isSeasonal ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'category-puzzles',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              isSeasonal: screen.isSeasonal,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
        />
      );
    }

    if (screen.type === 'guess-expression') {
      return (
        <GuessExpressionView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'guess-expression',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
          onOpenRewardedAd={() => setShowRewardedAd(true)}
        />
      );
    }

    if (screen.type === 'wordle') {
      return (
        <WordleGameView
          puzzleIndex={screen.puzzleIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'wordle',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'odd-one-out') {
      return (
        <OddOneOutView
          stageIndex={screen.stageIndex}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber ? 'map' : 'modes',
            })
          }
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary) =>
            handleModeStageComplete({
              modeId: 'odd-one-out',
              journeyStageNumber: screen.journeyStageNumber,
              progressIncrement: 5,
              summary,
            })
          }
        />
      );
    }

    if (screen.type === 'common-link') {
      return (
        <CommonLinkView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'common-link',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              progressIncrement: screen.isDaily ? 1 : 3,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'syllables') {
      return (
        <SyllablesBuilderView
          stageIndex={screen.stageIndex}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'syllables',
              journeyStageNumber: screen.journeyStageNumber,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'word-ladder') {
      return (
        <WordLadderView
          stageIndex={screen.stageIndex}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'word-ladder',
              journeyStageNumber: screen.journeyStageNumber,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'spelling-detective') {
      return (
        <SpellingDetectiveView
          stageIndex={screen.stageIndex}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber ? 'map' : 'modes',
            })
          }
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary) =>
            handleModeStageComplete({
              modeId: 'spelling-detective',
              journeyStageNumber: screen.journeyStageNumber,
              progressIncrement: 5,
              summary,
            })
          }
        />
      );
    }

    if (screen.type === 'classic-riddles') {
      return (
        <ClassicRiddlesView
          stageIndex={screen.stageIndex}
          isDaily={screen.isDaily}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber || screen.isDaily ? 'map' : 'modes',
            })
          }
          onSpendCoins={spendCoins}
          onUseFreeBooster={useFreeBooster}
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary, usedHintsCount) =>
            handleModeStageComplete({
              modeId: 'classic-riddles',
              journeyStageNumber: screen.journeyStageNumber,
              isDaily: screen.isDaily,
              progressIncrement: screen.isDaily ? 1 : 3,
              usedHintsCount,
              summary,
            })
          }
          onNotify={notify}
        />
      );
    }

    if (screen.type === 'missing-letter') {
      return (
        <MissingLetterView
          stageIndex={screen.stageIndex}
          journeyStageNumber={screen.journeyStageNumber}
          player={player}
          onBack={() =>
            setScreen({
              type: 'tab',
              tab: screen.journeyStageNumber ? 'map' : 'modes',
            })
          }
          onRecordAttempt={recordAttempt}
          onStageComplete={(summary) =>
            handleModeStageComplete({
              modeId: 'missing-letter',
              journeyStageNumber: screen.journeyStageNumber,
              progressIncrement: 4,
              summary,
            })
          }
        />
      );
    }

    return (
      <AppShell
        player={player}
        activeTab={screen.tab}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setShowSettings(true)}
      >
        {screen.tab === 'map' && (
          <JourneyMapView
            player={player}
            onStartJourneyStage={handleStartJourneyStage}
            onStartDailyChallenge={handleStartDailyChallenge}
            onStartWeeklyTournament={handleStartWeeklyTournament}
            onStartSeasonalEvent={handleStartSeasonalEvent}
            onClaimLoginReward={claimLoginReward}
            onClaimMissionReward={claimMissionReward}
            onCompleteDailyWord={markDailyWordCompleted}
            onNotify={notify}
          />
        )}
        {screen.tab === 'modes' && (
          <GameModesView player={player} onSelectMode={handleSelectMode} />
        )}
        {screen.tab === 'shop' && (
          <ShopView
            player={player}
            onBuyItem={buyShopItem}
            onEquipFrame={equipFrame}
            onNotify={notify}
            onOpenRewardedAd={() => setShowRewardedAd(true)}
          />
        )}
        {screen.tab === 'stats' && (
          <ProfileStatsView
            player={player}
            onClaimAchievementReward={claimAchievementReward}
            onNotify={notify}
          />
        )}
      </AppShell>
    );
  };

  return (
    <>
      {renderMainContent()}

      {victorySummary && (
        <StageVictoryModal
          summary={victorySummary}
          onContinue={handleVictoryContinue}
          onCloseToMap={() => {
            setVictorySummary(null);
            setScreen({ type: 'tab', tab: 'map' });
          }}
          onNotify={notify}
        />
      )}

      {showSettings && (
        <SettingsModal
          player={player}
          onUpdateSettings={updateSettings}
          onResetProgress={resetProgress}
          onClose={() => setShowSettings(false)}
          onNotify={notify}
        />
      )}

      <RewardedAdModal
        open={showRewardedAd}
        soundEnabled={player.soundEnabled}
        vibrationEnabled={player.vibrationEnabled}
        onClose={() => setShowRewardedAd(false)}
        onClaimReward={(coins) => {
          const granted = grantRewardedAdCoins(coins);
          if (granted) {
            notify(`تمت إضافة +${coins} عملة ذهبية إلى رصيدك!`);
          } else {
            notify('بلغت الحد اليومي لمكافآت البطاقات الاختيارية.');
          }
        }}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-lg border border-secondary font-label text-label-sm whitespace-nowrap animate-word-pop"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}
