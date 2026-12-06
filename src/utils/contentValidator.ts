import {
  CATEGORY_PUZZLE_STAGES,
  GUESS_EXPRESSION_PUZZLES,
  SCRAMBLED_LETTERS_PUZZLES,
} from '../data/advancedModesData';
import {
  CLASSIC_RIDDLES_PUZZLES,
  COMMON_LINK_PUZZLES,
  JOURNEY_WORLDS,
  MISSING_LETTER_PUZZLES,
  ODD_ONE_OUT_PUZZLES,
  SPELLING_DETECTIVE_PUZZLES,
  SYLLABLES_STAGES,
  TOTAL_JOURNEY_STAGES,
  WORDLE_PUZZLES,
  WORD_LADDER_PUZZLES,
  getJourneyStageConfig,
} from '../data/extendedPuzzlesData';
import { GRID_CRUSH_STAGES, PICTURE_CRUSH_STAGES } from '../data/kalimatKrashData';
import {
  CLUE_MODE_STAGES,
  CROSSWORD_STAGES,
  INITIAL_MODES_META,
  WORD_SEARCH_STAGE,
  normalizeArabic,
  normalizeArabicLoose,
} from '../data/puzzles';

export interface ContentAuditReport {
  levelsAudited: number;
  uniquePuzzleIds: number;
  totalSubExercises: number;
  errors: string[];
  warnings: string[];
  consecutiveSameKind: number;
  consecutiveSameStage: number;
  distinctJourneyPuzzleAssignments: number;
  reusedJourneyAssignments: number;
  modeDistribution: Record<string, number>;
}

const ARABIC_BOILERPLATE_STOPWORDS = new Set([
  'ما',
  'الشيء',
  'الذي',
  'التي',
  'من',
  'في',
  'على',
  'بلا',
  'ولا',
  'الا',
  'كلما',
  'اذا',
  'ان',
  'عن',
  'عند',
  'هو',
  'هي',
  'له',
  'لها',
  'لك',
  'انه',
  'وانت',
  'انت',
]);

export function stripDiacriticsAndPunct(value: string): string {
  return value
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[«»""''،؛؟!.:\-()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normText(value: string): string {
  return normalizeArabicLoose(stripDiacriticsAndPunct(value));
}

function countCharMultiset(chars: string[], loose: boolean): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ch of chars) {
    if (ch === ' ') continue;
    const key = loose ? normalizeArabicLoose(ch) : normalizeArabic(ch);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function findMissingLetters(bank: string[], target: string, loose: boolean): string[] {
  const bankCounts = countCharMultiset(bank, loose);
  const targetCounts = countCharMultiset([...target], loose);
  const missing: string[] = [];
  for (const [ch, needed] of Object.entries(targetCounts)) {
    if ((bankCounts[ch] ?? 0) < needed) {
      missing.push(`${ch}(need ${needed}, got ${bankCounts[ch] ?? 0})`);
    }
  }
  return missing;
}

function canPartitionSyllables(words: string[], syllables: string[]): boolean {
  const used = new Array<boolean>(syllables.length).fill(false);
  const normalizedWords = words.map((w) => normalizeArabicLoose(w));
  const normalizedSyllables = syllables.map((s) => normalizeArabicLoose(s));

  function dfs(wordIdx: number, pos: number): boolean {
    if (wordIdx === normalizedWords.length) return true;
    const currentWord = normalizedWords[wordIdx];
    if (pos === currentWord.length) return dfs(wordIdx + 1, 0);
    for (let i = 0; i < normalizedSyllables.length; i++) {
      if (used[i]) continue;
      const syl = normalizedSyllables[i];
      if (currentWord.startsWith(syl, pos)) {
        used[i] = true;
        if (dfs(wordIdx, pos + syl.length)) return true;
        used[i] = false;
      }
    }
    return false;
  }

  return dfs(0, 0);
}

export function validateAllGameContent(): ContentAuditReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const addError = (section: string, msg: string) => errors.push(`[${section}] ${msg}`);

  // 1. Unique IDs across every dataset
  const allIds: { id: string; src: string }[] = [];
  CROSSWORD_STAGES.forEach((s) => allIds.push({ id: s.id, src: 'CROSSWORD_STAGES' }));
  Object.values(CLUE_MODE_STAGES).forEach((m) =>
    m.puzzles.forEach((p) => allIds.push({ id: p.id, src: `CLUE:${m.id}` }))
  );
  allIds.push({ id: WORD_SEARCH_STAGE.id, src: 'WORD_SEARCH_STAGE' });
  WORDLE_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'WORDLE_PUZZLES' }));
  ODD_ONE_OUT_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'ODD_ONE_OUT_PUZZLES' }));
  COMMON_LINK_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'COMMON_LINK_PUZZLES' }));
  SYLLABLES_STAGES.forEach((p) => allIds.push({ id: p.id, src: 'SYLLABLES_STAGES' }));
  WORD_LADDER_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'WORD_LADDER_PUZZLES' }));
  SPELLING_DETECTIVE_PUZZLES.forEach((p) =>
    allIds.push({ id: p.id, src: 'SPELLING_DETECTIVE_PUZZLES' })
  );
  CLASSIC_RIDDLES_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'CLASSIC_RIDDLES_PUZZLES' }));
  MISSING_LETTER_PUZZLES.forEach((p) => allIds.push({ id: p.id, src: 'MISSING_LETTER_PUZZLES' }));
  GRID_CRUSH_STAGES.forEach((p) => allIds.push({ id: p.id, src: 'GRID_CRUSH_STAGES' }));
  PICTURE_CRUSH_STAGES.forEach((p) => allIds.push({ id: p.id, src: 'PICTURE_CRUSH_STAGES' }));
  SCRAMBLED_LETTERS_PUZZLES.forEach((p) =>
    allIds.push({ id: p.id, src: 'SCRAMBLED_LETTERS_PUZZLES' })
  );
  CATEGORY_PUZZLE_STAGES.forEach((p) => allIds.push({ id: p.id, src: 'CATEGORY_PUZZLE_STAGES' }));
  GUESS_EXPRESSION_PUZZLES.forEach((p) =>
    allIds.push({ id: p.id, src: 'GUESS_EXPRESSION_PUZZLES' })
  );

  const seenIds = new Map<string, string>();
  for (const item of allIds) {
    if (!item.id || !item.id.trim()) {
      addError('IDS', `Empty ID in ${item.src}`);
    } else if (seenIds.has(item.id)) {
      addError('IDS', `Duplicate ID "${item.id}" in ${item.src} and ${seenIds.get(item.id)}`);
    } else {
      seenIds.set(item.id, item.src);
    }
  }

  // 2. Crossword stages validation
  for (const st of CROSSWORD_STAGES) {
    const cellOwner = new Map<string, string>();
    for (const w of st.words) {
      const chars = [...w.word];
      const missingWheel = findMissingLetters(st.wheelLetters, w.word, false);
      if (missingWheel.length > 0) {
        addError(
          'CROSSWORD',
          `${st.id} word "${w.word}" missing wheelLetters: ${missingWheel.join(', ')}`
        );
      }
      for (let i = 0; i < chars.length; i++) {
        const r = w.direction === 'H' ? w.row : w.row + i;
        const c = w.direction === 'H' ? w.col + i : w.col;
        if (r < 0 || r >= st.gridRows || c < 0 || c >= st.gridCols) {
          addError('CROSSWORD', `${st.id} word "${w.word}" out of bounds at (${r},${c})`);
        }
        const key = `${r},${c}`;
        const existing = cellOwner.get(key);
        if (existing && existing !== chars[i]) {
          addError(
            'CROSSWORD',
            `${st.id} intersection conflict at (${key}): "${existing}" vs "${chars[i]}"`
          );
        }
        cellOwner.set(key, chars[i]);
      }
    }
    if (new Set(st.words.map((w) => normText(w.word))).size !== st.words.length) {
      addError('CROSSWORD', `${st.id} contains duplicate target words`);
    }
    for (const bw of st.bonusWords) {
      const missingBonus = findMissingLetters(st.wheelLetters, bw, false);
      if (missingBonus.length > 0) {
        addError(
          'CROSSWORD',
          `${st.id} bonusWord "${bw}" missing wheelLetters: ${missingBonus.join(', ')}`
        );
      }
    }
  }

  // 3. Clue mode stages validation
  for (const [modeId, mode] of Object.entries(CLUE_MODE_STAGES)) {
    const seenPrompts = new Map<string, string>();
    for (const p of mode.puzzles) {
      const missing = findMissingLetters(p.letterBank, p.answer, false);
      if (missing.length > 0) {
        addError(
          'CLUE',
          `${modeId}:${p.id} answer "${p.answer}" missing letterBank: ${missing.join(', ')}`
        );
      }
      const promptKey = normText(`${p.promptBefore} ${p.promptAfter} ${p.answer}`);
      if (seenPrompts.has(promptKey)) {
        addError('CLUE', `${modeId}:${p.id} duplicate prompt with ${seenPrompts.get(promptKey)}`);
      }
      seenPrompts.set(promptKey, p.id);
    }
  }

  // 4. Word search validation
  {
    const ws = WORD_SEARCH_STAGE;
    const usedCells = new Set<string>();
    for (const target of ws.targets) {
      const chars = [...target.word];
      if (chars.length !== target.cells.length) {
        addError('WORD_SEARCH', `Word "${target.word}" length mismatch with cell coordinates`);
      }
      chars.forEach((ch, idx) => {
        const [r, c] = target.cells[idx];
        if (ws.grid[r]?.[c] !== ch) {
          addError(
            'WORD_SEARCH',
            `Word "${target.word}" char "${ch}" !== grid[${r}][${c}]="${ws.grid[r]?.[c]}"`
          );
        }
        usedCells.add(`${r},${c}`);
      });
    }
    let remaining = '';
    for (let r = 0; r < ws.grid.length; r++) {
      for (let c = 0; c < ws.grid[r].length; c++) {
        if (!usedCells.has(`${r},${c}`)) remaining += ws.grid[r][c];
      }
    }
    if (normText(remaining) !== normText(ws.secretWord)) {
      addError(
        'WORD_SEARCH',
        `Remaining cells "${remaining}" do not match secretWord "${ws.secretWord}"`
      );
    }
  }

  // 5. Wordle puzzles
  {
    const seen = new Map<string, string>();
    for (const p of WORDLE_PUZZLES) {
      if ([...p.word].length !== 5) {
        addError('WORDLE', `${p.id} "${p.word}" is not 5 letters`);
      }
      const key = normText(p.word);
      if (seen.has(key)) {
        addError('WORDLE', `${p.id} duplicate word "${p.word}" with ${seen.get(key)}`);
      }
      seen.set(key, p.id);
      if (!p.hint.trim() || !p.category.trim() || !p.linguisticFact.explanation.trim()) {
        addError('WORDLE', `${p.id} has empty hint/category/fact`);
      }
    }
  }

  // 6. Odd One Out puzzles
  {
    const seenSets = new Map<string, string>();
    for (const p of ODD_ONE_OUT_PUZZLES) {
      if (p.words.length < 4 || p.words.length > 5) {
        addError('ODD_ONE_OUT', `${p.id} invalid option count ${p.words.length}`);
      }
      if (!p.words.includes(p.oddWord)) {
        addError('ODD_ONE_OUT', `${p.id} oddWord "${p.oddWord}" not present in words`);
      }
      const normalizedSet = new Set(p.words.map(normText));
      if (normalizedSet.size !== p.words.length) {
        addError('ODD_ONE_OUT', `${p.id} duplicate options inside puzzle`);
      }
      const sortedKey = [...normalizedSet].sort().join('|');
      if (seenSets.has(sortedKey)) {
        addError('ODD_ONE_OUT', `${p.id} duplicate word set with ${seenSets.get(sortedKey)}`);
      }
      seenSets.set(sortedKey, p.id);
    }
    if (ODD_ONE_OUT_PUZZLES.length % 5 !== 0) {
      warnings.push(`ODD_ONE_OUT_PUZZLES count (${ODD_ONE_OUT_PUZZLES.length}) not multiple of 5`);
    }
  }

  // 7. Common Link puzzles
  {
    const seenClues = new Map<string, string>();
    for (const p of COMMON_LINK_PUZZLES) {
      if (p.clues.length !== 4 || new Set(p.clues.map(normText)).size !== 4) {
        addError('COMMON_LINK', `${p.id} invalid or duplicate clues`);
      }
      const missing = findMissingLetters(p.letterBank, p.answer, true);
      if (missing.length > 0) {
        addError(
          'COMMON_LINK',
          `${p.id} answer "${p.answer}" missing letterBank: ${missing.join(', ')}`
        );
      }
      const clueKey = [...p.clues].map(normText).sort().join('|');
      if (seenClues.has(clueKey)) {
        addError('COMMON_LINK', `${p.id} duplicate clues with ${seenClues.get(clueKey)}`);
      }
      seenClues.set(clueKey, p.id);
    }
    if (COMMON_LINK_PUZZLES.length % 3 !== 0) {
      warnings.push(`COMMON_LINK_PUZZLES count (${COMMON_LINK_PUZZLES.length}) not multiple of 3`);
    }
  }

  // 8. Syllables stages
  for (const st of SYLLABLES_STAGES) {
    if (st.words.length < 4 || st.words.length > 6) {
      addError('SYLLABLES', `${st.id} words count ${st.words.length} out of range`);
    }
    if (st.syllables.length < 12 || st.syllables.length > 16) {
      addError('SYLLABLES', `${st.id} syllables count ${st.syllables.length} out of range`);
    }
    if (!canPartitionSyllables(st.words, st.syllables)) {
      addError('SYLLABLES', `${st.id} cannot simultaneously form all target words from tiles`);
    }
  }

  // 9. Word Ladder puzzles
  for (const p of WORD_LADDER_PUZZLES) {
    if (p.validSteps[0] !== p.startWord || p.validSteps[p.validSteps.length - 1] !== p.targetWord) {
      addError('WORD_LADDER', `${p.id} startWord/targetWord mismatch`);
    }
    if (new Set(p.validSteps).size !== p.validSteps.length) {
      addError('WORD_LADDER', `${p.id} duplicate intermediate step`);
    }
    for (let i = 0; i < p.validSteps.length - 1; i++) {
      const a = [...p.validSteps[i]];
      const b = [...p.validSteps[i + 1]];
      if (a.length !== b.length) {
        addError('WORD_LADDER', `${p.id} step ${i} length mismatch`);
      } else {
        let diff = 0;
        for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) diff++;
        if (diff !== 1) {
          addError(
            'WORD_LADDER',
            `${p.id} step ${i} invalid diff=${diff}: "${p.validSteps[i]}" -> "${p.validSteps[i + 1]}"`
          );
        }
      }
    }
  }

  // 10. Spelling Detective puzzles
  for (const p of SPELLING_DETECTIVE_PUZZLES) {
    if (p.style === 'pick-correct') {
      if (
        !p.options ||
        p.options.length !== 4 ||
        !p.correctOption ||
        !p.options.includes(p.correctOption)
      ) {
        addError('SPELLING', `${p.id} invalid pick-correct options`);
      } else {
        const bareOptions = p.options.map((opt) => stripDiacriticsAndPunct(opt));
        if (new Set(bareOptions).size !== 4) {
          addError('SPELLING', `${p.id} duplicate options after stripping tashkeel`);
        }
      }
    } else {
      if (
        !p.sentenceTokens ||
        p.wrongTokenIndex === undefined ||
        !p.sentenceTokens[p.wrongTokenIndex]
      ) {
        addError('SPELLING', `${p.id} invalid tap-mistake fields`);
      } else if (p.sentenceTokens.some((tok) => [...stripDiacriticsAndPunct(tok)].length <= 1)) {
        addError('SPELLING', `${p.id} contains isolated 1-char token`);
      }
    }
  }
  if (SPELLING_DETECTIVE_PUZZLES.length % 5 !== 0) {
    warnings.push(
      `SPELLING_DETECTIVE_PUZZLES count (${SPELLING_DETECTIVE_PUZZLES.length}) not multiple of 5`
    );
  }

  // 11. Classic Riddles
  {
    const seen = new Map<string, string>();
    for (const p of CLASSIC_RIDDLES_PUZZLES) {
      const missing = findMissingLetters(p.letterBank, p.answer, true);
      if (missing.length > 0) {
        addError(
          'CLASSIC_RIDDLES',
          `${p.id} answer "${p.answer}" missing letterBank: ${missing.join(', ')}`
        );
      }
      const key = normText(p.riddle);
      if (seen.has(key)) {
        addError('CLASSIC_RIDDLES', `${p.id} duplicate riddle with ${seen.get(key)}`);
      }
      seen.set(key, p.id);
    }
    if (CLASSIC_RIDDLES_PUZZLES.length % 3 !== 0) {
      warnings.push(
        `CLASSIC_RIDDLES_PUZZLES count (${CLASSIC_RIDDLES_PUZZLES.length}) not multiple of 3`
      );
    }
  }

  // 12. Missing Letter puzzles
  for (const p of MISSING_LETTER_PUZZLES) {
    if (p.words.length !== 4) {
      addError('MISSING_LETTER', `${p.id} expected 4 words, got ${p.words.length}`);
    }
    if (!p.candidates.includes(p.missingLetter)) {
      addError('MISSING_LETTER', `${p.id} missingLetter "${p.missingLetter}" not in candidates`);
    }
    if (new Set(p.candidates).size !== p.candidates.length) {
      addError('MISSING_LETTER', `${p.id} duplicate candidates`);
    }
    if (new Set(p.words.map((w) => normText(w.full))).size !== p.words.length) {
      addError('MISSING_LETTER', `${p.id} duplicate word inside puzzle`);
    }
    for (const w of p.words) {
      if (w.before + p.missingLetter + w.after !== w.full) {
        addError(
          'MISSING_LETTER',
          `${p.id} invalid split: "${w.before}" + "${p.missingLetter}" + "${w.after}" !== "${w.full}"`
        );
      }
    }
  }
  if (MISSING_LETTER_PUZZLES.length % 4 !== 0) {
    warnings.push(
      `MISSING_LETTER_PUZZLES count (${MISSING_LETTER_PUZZLES.length}) not multiple of 4`
    );
  }

  // 13. Grid Crush & Picture Crush swipe path validation
  for (const [label, stages] of [
    ['GRID_CRUSH', GRID_CRUSH_STAGES],
    ['PICTURE_CRUSH', PICTURE_CRUSH_STAGES],
  ] as const) {
    for (const st of stages) {
      const seenWords = new Set<string>();
      for (const target of st.targets) {
        const wn = normText(target.word);
        if (seenWords.has(wn)) {
          addError(label, `${st.id} duplicate target "${target.word}"`);
        }
        seenWords.add(wn);
        const chars = [...target.word];
        if (chars.length !== target.path.length) {
          addError(label, `${st.id} "${target.word}" length !== path length`);
        }
        const seenCells = new Set<string>();
        for (let i = 0; i < target.path.length; i++) {
          const [r, c] = target.path[i];
          const cellKey = `${r},${c}`;
          if (seenCells.has(cellKey)) {
            addError(label, `${st.id} "${target.word}" reuses cell (${cellKey})`);
          }
          seenCells.add(cellKey);
          const gridCh = st.grid[r]?.[c];
          if (!gridCh || normalizeArabicLoose(gridCh) !== normalizeArabicLoose(chars[i])) {
            addError(
              label,
              `${st.id} "${target.word}" mismatch at (${cellKey}): grid="${gridCh}" vs char="${chars[i]}"`
            );
          }
          if (i > 0) {
            const [pr, pc] = target.path[i - 1];
            if (Math.abs(pr - r) > 1 || Math.abs(pc - c) > 1) {
              addError(
                label,
                `${st.id} "${target.word}" non-adjacent step (${pr},${pc}) -> (${r},${c})`
              );
            }
          }
        }
      }
    }
  }

  // 14. Scrambled Letters, Category Puzzles, Guess Expression
  for (const p of SCRAMBLED_LETTERS_PUZZLES) {
    const missing = findMissingLetters(p.scrambledLetters, p.word, false);
    if (missing.length > 0 || p.scrambledLetters.length < [...p.word].length) {
      addError('SCRAMBLED', `${p.id} "${p.word}" scrambledLetters insufficient`);
    }
    if (p.scrambledLetters.join('') === p.word) {
      addError('SCRAMBLED', `${p.id} "${p.word}" is unscrambled`);
    }
  }

  for (const st of CATEGORY_PUZZLE_STAGES) {
    if (
      st.correctWords.length !== 4 ||
      st.distractorWords.length !== 4 ||
      st.allWords.length !== 8
    ) {
      addError('CATEGORY', `${st.id} invalid word count`);
    }
    if (new Set(st.allWords.map(normText)).size !== 8) {
      addError('CATEGORY', `${st.id} duplicate words inside allWords`);
    }
    for (const cw of st.correctWords) {
      if (!st.allWords.includes(cw)) addError('CATEGORY', `${st.id} missing correctWord "${cw}"`);
    }
    for (const dw of st.distractorWords) {
      if (!st.allWords.includes(dw)) {
        addError('CATEGORY', `${st.id} missing distractorWord "${dw}"`);
      }
    }
  }

  for (const p of GUESS_EXPRESSION_PUZZLES) {
    const compact = p.expression.replace(/\s+/g, '');
    const missing = findMissingLetters(p.letterBank, compact, false);
    if (missing.length > 0) {
      addError(
        'EXPRESSION',
        `${p.id} "${p.expression}" missing letterBank: ${missing.join(', ')}`
      );
    }
  }

  // 15. Cross-mode near-duplicate semantic overlap detector
  const tokenize = (s: string) =>
    new Set(
      normText(s)
        .split(' ')
        .filter((tok) => tok.length >= 2 && !ARABIC_BOILERPLATE_STOPWORDS.has(tok))
    );

  const corpus: { id: string; src: string; tokens: Set<string> }[] = [];
  ODD_ONE_OUT_PUZZLES.forEach((p) =>
    corpus.push({ id: p.id, src: 'odd-one-out', tokens: tokenize(p.words.join(' ')) })
  );
  CATEGORY_PUZZLE_STAGES.forEach((p) =>
    corpus.push({ id: p.id, src: 'category', tokens: tokenize(p.allWords.join(' ')) })
  );
  SYLLABLES_STAGES.forEach((p) =>
    corpus.push({ id: p.id, src: 'syllables', tokens: tokenize(p.words.join(' ')) })
  );
  CLASSIC_RIDDLES_PUZZLES.forEach((p) =>
    corpus.push({ id: p.id, src: 'riddles', tokens: tokenize(p.riddle) })
  );
  COMMON_LINK_PUZZLES.forEach((p) =>
    corpus.push({ id: p.id, src: 'common-link', tokens: tokenize(p.clues.join(' ')) })
  );

  for (let i = 0; i < corpus.length; i++) {
    for (let j = i + 1; j < corpus.length; j++) {
      const a = corpus[i];
      const b = corpus[j];
      const inter = [...a.tokens].filter((t) => b.tokens.has(t)).length;
      const union = new Set([...a.tokens, ...b.tokens]).size;
      const jaccard = union > 0 ? inter / union : 0;
      if (jaccard >= 0.45 && inter >= 3) {
        addError(
          'NEAR_DUP',
          `${a.src}:${a.id} overlaps with ${b.src}:${b.id} (jaccard=${jaccard.toFixed(2)}, shared=${inter})`
        );
      }
    }
  }

  // 16. Verify INITIAL_MODES_META totals match real datasets
  const expectedTotals: Record<string, number> = {
    wordle: WORDLE_PUZZLES.length,
    'odd-one-out': ODD_ONE_OUT_PUZZLES.length,
    'common-link': COMMON_LINK_PUZZLES.length,
    syllables: SYLLABLES_STAGES.length,
    'word-ladder': WORD_LADDER_PUZZLES.length,
    'spelling-detective': SPELLING_DETECTIVE_PUZZLES.length,
    'classic-riddles': CLASSIC_RIDDLES_PUZZLES.length,
    'missing-letter': MISSING_LETTER_PUZZLES.length,
    'grid-crush': GRID_CRUSH_STAGES.length,
    'picture-crush': PICTURE_CRUSH_STAGES.length,
    'scrambled-letters': SCRAMBLED_LETTERS_PUZZLES.length,
    'category-puzzles': CATEGORY_PUZZLE_STAGES.length,
    'guess-expression': GUESS_EXPRESSION_PUZZLES.length,
  };
  for (const meta of INITIAL_MODES_META) {
    if (expectedTotals[meta.id] !== undefined && expectedTotals[meta.id] !== meta.total) {
      addError(
        'META',
        `INITIAL_MODES_META "${meta.id}" total=${meta.total} !== dataset length ${expectedTotals[meta.id]}`
      );
    }
  }

  // 17. Validate all 2,000 Journey Stages & 20 Worlds
  for (let i = 0; i < JOURNEY_WORLDS.length; i++) {
    const world = JOURNEY_WORLDS[i];
    const expectedStart = i === 0 ? 1 : JOURNEY_WORLDS[i - 1].endStage + 1;
    if (world.startStage !== expectedStart) {
      addError('WORLDS', `World ${world.id} startStage=${world.startStage} !== ${expectedStart}`);
    }
  }
  if (JOURNEY_WORLDS[JOURNEY_WORLDS.length - 1]?.endStage !== TOTAL_JOURNEY_STAGES) {
    addError('WORLDS', `Last world does not end at ${TOTAL_JOURNEY_STAGES}`);
  }

  const modeDistribution: Record<string, number> = {};
  const journeyAssignmentCounts = new Map<string, number>();
  let prevSig = '';
  let prevKind = '';
  let consecutiveSameStage = 0;
  let consecutiveSameKind = 0;

  for (let stage = 1; stage <= TOTAL_JOURNEY_STAGES; stage++) {
    const cfg = getJourneyStageConfig(stage);
    modeDistribution[cfg.kind] = (modeDistribution[cfg.kind] ?? 0) + 1;

    if (stage >= 40 && stage <= 45) {
      if (cfg.kind !== 'crossword' || cfg.stageId !== `stage-${stage}`) {
        addError('JOURNEY', `Stage ${stage} failed to preserve classic stage-${stage}`);
      }
    }

    if (stage % 50 === 0 && (!cfg.isBoss || cfg.rewardMultiplier !== 2)) {
      addError('JOURNEY', `Boss stage ${stage} missing isBoss=true or rewardMultiplier=2`);
    }
    if (stage % 25 === 0 && stage % 50 !== 0 && (!cfg.isMilestone || cfg.rewardMultiplier !== 1.5)) {
      addError('JOURNEY', `Milestone stage ${stage} missing isMilestone=true or 1.5x multiplier`);
    }

    // Bounds verification
    if (cfg.kind === 'crossword') {
      if (!CROSSWORD_STAGES.some((s) => s.id === cfg.stageId)) {
        addError('JOURNEY', `Stage ${stage} references missing crossword "${cfg.stageId}"`);
      }
    } else if (cfg.kind === 'wordle') {
      if (cfg.puzzleIndex < 0 || cfg.puzzleIndex >= WORDLE_PUZZLES.length) {
        addError('JOURNEY', `Stage ${stage} wordle puzzleIndex ${cfg.puzzleIndex} out of bounds`);
      }
    } else {
      const upperBoundByKind: Record<string, number> = {
        'grid-crush': GRID_CRUSH_STAGES.length,
        'picture-crush': PICTURE_CRUSH_STAGES.length,
        'scrambled-letters': SCRAMBLED_LETTERS_PUZZLES.length,
        'category-puzzles': CATEGORY_PUZZLE_STAGES.length,
        'guess-expression': GUESS_EXPRESSION_PUZZLES.length,
        'odd-one-out': Math.floor(ODD_ONE_OUT_PUZZLES.length / 5),
        'common-link': Math.floor(COMMON_LINK_PUZZLES.length / 3),
        syllables: SYLLABLES_STAGES.length,
        'word-ladder': WORD_LADDER_PUZZLES.length,
        'spelling-detective': Math.floor(SPELLING_DETECTIVE_PUZZLES.length / 5),
        'classic-riddles': Math.floor(CLASSIC_RIDDLES_PUZZLES.length / 3),
        'missing-letter': Math.floor(MISSING_LETTER_PUZZLES.length / 4),
      };
      const maxLen = upperBoundByKind[cfg.kind] ?? 0;
      if (cfg.stageIndex < 0 || cfg.stageIndex >= maxLen) {
        addError(
          'JOURNEY',
          `Stage ${stage} ${cfg.kind} stageIndex=${cfg.stageIndex} out of bounds [0..${maxLen - 1}]`
        );
      }
    }

    const sig =
      cfg.kind === 'crossword'
        ? `cw:${cfg.stageId}`
        : cfg.kind === 'wordle'
          ? `wordle:${cfg.puzzleIndex}`
          : `${cfg.kind}:${cfg.stageIndex}`;

    journeyAssignmentCounts.set(sig, (journeyAssignmentCounts.get(sig) ?? 0) + 1);

    const isLegacyCrosswordChain = stage >= 41 && stage <= 45;
    if (sig === prevSig) consecutiveSameStage++;
    if (cfg.kind === prevKind && !isLegacyCrosswordChain) consecutiveSameKind++;
    prevSig = sig;
    prevKind = cfg.kind;
  }

  if (consecutiveSameStage > 0) {
    addError('JOURNEY', `Found ${consecutiveSameStage} consecutive identical stages`);
  }
  if (consecutiveSameKind > 0) {
    addError('JOURNEY', `Found ${consecutiveSameKind} consecutive same-kind stages`);
  }

  const distinctJourneyPuzzleAssignments = journeyAssignmentCounts.size;
  const reusedJourneyAssignments = Math.max(
    0,
    TOTAL_JOURNEY_STAGES - distinctJourneyPuzzleAssignments
  );
  if (reusedJourneyAssignments > 0) {
    warnings.push(
      `Journey rotation reuses ${reusedJourneyAssignments} of ${TOTAL_JOURNEY_STAGES} stage assignments; this is caused by finite puzzle pools and requires additional original content to eliminate globally.`
    );
  }

  // Count granular sub-exercises across all datasets
  const totalSubExercises =
    CROSSWORD_STAGES.reduce((sum, s) => sum + s.words.length, 0) +
    Object.values(CLUE_MODE_STAGES).reduce((sum, m) => sum + m.puzzles.length, 0) +
    WORD_SEARCH_STAGE.targets.length +
    WORDLE_PUZZLES.length +
    ODD_ONE_OUT_PUZZLES.length +
    COMMON_LINK_PUZZLES.length +
    SYLLABLES_STAGES.reduce((sum, s) => sum + s.words.length, 0) +
    WORD_LADDER_PUZZLES.length +
    SPELLING_DETECTIVE_PUZZLES.length +
    CLASSIC_RIDDLES_PUZZLES.length +
    MISSING_LETTER_PUZZLES.reduce((sum, p) => sum + p.words.length, 0) +
    GRID_CRUSH_STAGES.reduce((sum, s) => sum + s.targets.length, 0) +
    PICTURE_CRUSH_STAGES.reduce((sum, s) => sum + s.targets.length, 0) +
    SCRAMBLED_LETTERS_PUZZLES.length +
    CATEGORY_PUZZLE_STAGES.length +
    GUESS_EXPRESSION_PUZZLES.length;

  return {
    levelsAudited: TOTAL_JOURNEY_STAGES,
    uniquePuzzleIds: new Set(allIds.map((item) => item.id)).size,
    totalSubExercises,
    errors,
    warnings,
    consecutiveSameKind,
    consecutiveSameStage,
    distinctJourneyPuzzleAssignments,
    reusedJourneyAssignments,
    modeDistribution,
  };
}
