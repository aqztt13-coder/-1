export type NavTab = 'map' | 'modes' | 'shop' | 'stats';

export type ModeCategory = 'all' | 'grids' | 'logic' | 'language';

export type ClueModeId = 'proverbs' | 'symbols' | 'roots' | 'synonyms' | 'chain';

export type ExtendedModeId =
  | 'wordle'
  | 'odd-one-out'
  | 'common-link'
  | 'syllables'
  | 'word-ladder'
  | 'spelling-detective'
  | 'classic-riddles'
  | 'missing-letter';

export type GameModeId =
  | 'word-grid'
  | 'letter-wheel'
  | 'symbols'
  | 'proverbs'
  | 'word-search'
  | 'roots'
  | 'synonyms'
  | 'chain'
  | 'grid-crush'
  | 'picture-crush'
  | 'scrambled-letters'
  | 'category-puzzles'
  | 'guess-expression'
  | ExtendedModeId;

export type ActiveScreen =
  | { type: 'tab'; tab: NavTab }
  | { type: 'crossword'; stageId: string; journeyStageNumber?: number }
  | { type: 'clue-puzzle'; modeId: ClueModeId; journeyStageNumber?: number }
  | { type: 'word-search'; puzzleId: string; journeyStageNumber?: number }
  | { type: 'grid-crush'; stageIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'picture-crush'; stageIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'scrambled-letters'; stageIndex: number; isDaily?: boolean; isWeekly?: boolean; journeyStageNumber?: number }
  | { type: 'category-puzzles'; stageIndex: number; isDaily?: boolean; isSeasonal?: boolean; journeyStageNumber?: number }
  | { type: 'guess-expression'; stageIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'wordle'; puzzleIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'odd-one-out'; stageIndex: number; journeyStageNumber?: number }
  | { type: 'common-link'; stageIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'syllables'; stageIndex: number; journeyStageNumber?: number }
  | { type: 'word-ladder'; stageIndex: number; journeyStageNumber?: number }
  | { type: 'spelling-detective'; stageIndex: number; journeyStageNumber?: number }
  | { type: 'classic-riddles'; stageIndex: number; isDaily?: boolean; journeyStageNumber?: number }
  | { type: 'missing-letter'; stageIndex: number; journeyStageNumber?: number };

export interface CrosswordWordPlacement {
  word: string;
  row: number;
  col: number;
  direction: 'H' | 'V';
  initiallySolved?: boolean;
}

export interface LinguisticFact {
  word: string;
  explanation: string;
}

export interface CrosswordStage {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  worldId: number;
  isDailyChallenge?: boolean;
  modeId?: GameModeId;
  gridRows: number;
  gridCols: number;
  wheelLetters: string[];
  words: CrosswordWordPlacement[];
  bonusWords: string[];
  rewardCoins: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
}

export interface CluePuzzleItem {
  id: string;
  modeId: ClueModeId;
  categoryLabel: string;
  promptBefore: string;
  promptAfter: string;
  answer: string;
  letterBank: string[];
  clueIcons: { icon: string; colorClass: string }[];
  clueText: string;
}

export interface ClueModeStage {
  id: ClueModeId;
  title: string;
  stageLabel: string;
  rewardCoins: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
  puzzles: CluePuzzleItem[];
}

export interface WordSearchTarget {
  word: string;
  cells: [number, number][];
}

export interface WordSearchStage {
  id: string;
  title: string;
  themeLabel: string;
  grid: string[][];
  targets: WordSearchTarget[];
  secretWord: string;
  secretClue: string;
  rewardCoins: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
}

// --- 8 New Extended Game Mode Types ---

export interface WordlePuzzle {
  id: string;
  word: string; // 5 Arabic letters
  category: string;
  hint: string;
  linguisticFact: LinguisticFact;
}

export interface OddOneOutPuzzle {
  id: string;
  words: string[]; // 4 or 5 words
  oddWord: string;
  reason: string;
  category: string;
}

export interface CommonLinkPuzzle {
  id: string;
  clues: [string, string, string, string];
  answer: string;
  letterBank: string[];
  hintText: string;
}

export interface SyllablesStage {
  id: string;
  themeTitle: string;
  words: string[]; // 4 to 6 words
  syllables: string[]; // 12 to 16 shuffled syllables
  linguisticFact: LinguisticFact;
}

export interface WordLadderPuzzle {
  id: string;
  startWord: string;
  targetWord: string;
  validSteps: string[]; // Complete chain including startWord and targetWord
  hintTip: string;
}

export interface SpellingDetectivePuzzle {
  id: string;
  style: 'pick-correct' | 'tap-mistake';
  // For 'pick-correct': 4 options, 1 correct
  options?: string[];
  correctOption?: string;
  // For 'tap-mistake': sentence tokens, 1 wrong word
  sentenceTokens?: string[];
  wrongTokenIndex?: number;
  correction: string;
  rule: string;
}

export interface ClassicRiddlePuzzle {
  id: string;
  riddle: string;
  answer: string;
  letterBank: string[];
  category: string;
  hintClue: string;
}

export interface MissingLetterPuzzle {
  id: string;
  // Each item has prefix + '_' + suffix, e.g., { before: 'ك', after: 'اب', full: 'كتاب' }
  words: { before: string; after: string; full: string }[];
  missingLetter: string;
  candidates: string[]; // 6-8 Arabic letters
  themeHint: string;
}

export interface GridCrushTarget {
  word: string;
  path: [number, number][];
}

export interface GridCrushStage {
  id: string;
  levelNumber: number;
  title: string;
  category: string;
  difficulty: 'سهل' | 'متوسط' | 'متقدم';
  gridSize: number;
  grid: string[][];
  targets: GridCrushTarget[];
  rewardCoins: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
}

export type PictureSvgScene =
  | 'garden'
  | 'library'
  | 'mountain'
  | 'classroom'
  | 'mosque'
  | 'farm';

export interface PictureCrushStage {
  id: string;
  levelNumber: number;
  title: string;
  category: string;
  difficulty: 'سهل' | 'متوسط' | 'متقدم';
  imageSrc?: string;
  svgScene?: PictureSvgScene;
  imageAlt: string;
  clueCaption: string;
  gridSize: number;
  grid: string[][];
  targets: GridCrushTarget[];
  rewardCoins: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
}

export interface ScrambledLettersPuzzle {
  id: string;
  word: string;
  scrambledLetters: string[];
  category: string;
  clue: string;
  extraClue: string;
}

export interface CategoryPuzzleStage {
  id: string;
  categoryTitle: string;
  categoryIcon: string;
  clue: string;
  extraClue: string;
  correctWords: string[];
  distractorWords: string[];
  allWords: string[];
  linguisticFact: LinguisticFact;
}

export interface GuessExpressionPuzzle {
  id: string;
  expression: string; // e.g. 'عصفور باليد'
  visualIcons: { icon: string; colorClass: string; label: string }[];
  clue: string;
  extraClue: string;
  letterBank: string[];
  category: string;
  meaning: string;
}

export interface ModeMeta {
  id: GameModeId;
  title: string;
  category: Exclude<ModeCategory, 'all'>;
  difficultyLabel: string;
  difficultyTone: 'success' | 'secondary' | 'error';
  icon: string;
  iconContainerClass: string;
  progressBarClass: string;
  completed: number;
  total: number;
}

export type AchievementMetricKey =
  | 'rootsSolved'
  | 'proverbsSolved'
  | 'streak'
  | 'stagesCompleted'
  | 'bestCorrectStreak'
  | 'noHintStages'
  | 'hardChaptersCompleted'
  | 'dailyStreak'
  | 'wordsDiscovered'
  | 'wordleSolved'
  | 'spellingSolved'
  | 'oddOneOutSolved'
  | 'syllablesSolved'
  | 'ladderSolved'
  | 'riddlesSolved'
  | 'gridCrushSolved'
  | 'pictureCrushSolved'
  | 'scrambledSolved'
  | 'categorySolved'
  | 'expressionSolved';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  containerClass: string;
  target: number;
  metricKey: AchievementMetricKey;
  rewardCoins: number;
}

export type AvatarFrameId = 'gold' | 'emerald' | 'violet';

export interface VictorySummary {
  stageTitle: string;
  stageBadge: string;
  summaryText: string;
  stars: number;
  coinsEarned: number;
  streakBonus: number;
  linguisticFact: LinguisticFact;
  nextAction:
    | { type: 'next-crossword'; stageId: string }
    | { type: 'next-extended'; screen: ActiveScreen }
    | { type: 'return-map' }
    | { type: 'return-modes' };
}

export interface PlayerState {
  playerName: string;
  coins: number;
  streak: number;
  longestStreak: number;
  xp: number;
  xpGoal: number;
  level: number;
  linguisticIq: number;
  solvedWordsCount: number;
  totalAttempts: number;
  correctAttempts: number;
  currentCorrectStreak: number;
  bestCorrectStreak: number;
  noHintStagesCount: number;
  completedStageIds: string[];
  stageStars: Record<string, number>;
  dailyChallengeCompleted: boolean;
  dailyPoolIndex: number;
  dailyChallengeStreak: number;
  lastDailyDate: string;
  lastDailyWordDate: string;
  loginStreakDay: number;
  lastLoginClaimDate: string;
  weeklyBestScore: number;
  weeklyAttempts: number;
  seasonalEventProgress: number;
  claimedAchievementIds: string[];
  claimedMissionIds: string[];
  claimedMissionDate: string;
  adsWatchedToday: number;
  adsWatchedDate: string;
  modeProgress: Record<GameModeId, number>;
  boosters: {
    hints: number;
    reveals: number;
    streakFreezes: number;
  };
  unlockedFrames: AvatarFrameId[];
  activeFrame: AvatarFrameId;
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  animationsEnabled: boolean;
  darkMode: boolean;
  bonusWordsTotal: number;
}
