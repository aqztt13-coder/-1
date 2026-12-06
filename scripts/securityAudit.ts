import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_PLAYER_STATE } from '../src/hooks/usePlayerState';
import {
  MAX_COINS,
  computeStateIntegrityTag,
  isValidPlayerEnvelope,
  parseAndRestorePlayerStorage,
  sanitizePlayerName,
  sanitizePlayerState,
  serializePlayerEnvelope,
} from '../src/utils/playerStateSecurity';

function runRuntimeSecurityTests(): void {
  // 0. A new installation must not inherit demo progress or starter currency.
  assert.equal(INITIAL_PLAYER_STATE.coins, 0);
  assert.equal(INITIAL_PLAYER_STATE.level, 1);
  assert.equal(INITIAL_PLAYER_STATE.completedStageIds.length, 0);
  assert.equal(INITIAL_PLAYER_STATE.bonusWordsTotal, 0);

  // 1. Name sanitization: strips HTML tags, control chars, and bidi overrides
  assert.equal(sanitizePlayerName('<script>alert(1)</script>سارة'), 'scriptalert(1)/scriptسارة');
  assert.equal(sanitizePlayerName('\u202Eأحمد\u0000\u0007'), 'أحمد');
  assert.equal(sanitizePlayerName('   \u202E\u200B   ', 'fallback'), 'fallback');

  // 2. DoS prevention: xpGoal <= 0 must clamp >= 100
  const dosFixed = sanitizePlayerState(
    { xpGoal: 0, xp: 999999, coins: -500, level: -10 },
    INITIAL_PLAYER_STATE
  );
  assert.ok(dosFixed.xpGoal >= 100, 'xpGoal must be clamped >= 100 to avoid infinite level-up loops');
  assert.equal(dosFixed.coins, 0, 'negative coins must clamp to 0');
  assert.equal(dosFixed.level, 1, 'invalid level must clamp >= 1');

  // 3. Bounds & NaN/Infinity resistance
  const extremeFixed = sanitizePlayerState(
    { coins: Number.POSITIVE_INFINITY, linguisticIq: Number.NaN, dailyPoolIndex: 999 },
    INITIAL_PLAYER_STATE
  );
  assert.equal(extremeFixed.coins, INITIAL_PLAYER_STATE.coins);
  assert.equal(extremeFixed.linguisticIq, INITIAL_PLAYER_STATE.linguisticIq);
  assert.equal(extremeFixed.dailyPoolIndex, 6);

  // 4. Unowned avatar frame rejection + prototype pollution key stripping
  const tamperedFrames = sanitizePlayerState(
    {
      unlockedFrames: ['gold', 'invalid-frame'],
      activeFrame: 'violet',
      stageStars: {
        __proto__: 3,
        constructor: 3,
        'stage-40': 99,
        'stage-99999': 3,
      },
      completedStageIds: ['stage-40', 'stage-99999', '../evil'],
    },
    INITIAL_PLAYER_STATE
  );
  assert.deepEqual(tamperedFrames.unlockedFrames, ['gold']);
  assert.equal(tamperedFrames.activeFrame, 'gold', 'cannot equip unowned frame');
  assert.equal(tamperedFrames.stageStars['stage-40'], 3);
  assert.equal(Object.prototype.hasOwnProperty.call(tamperedFrames.stageStars, 'stage-99999'), false);
  assert.deepEqual(tamperedFrames.completedStageIds, ['stage-40']);

  // 5. Integrity envelope verification + automatic backup fallback
  const validBackupState = { ...INITIAL_PLAYER_STATE, coins: 2400, streak: 18 };
  const validBackupRaw = serializePlayerEnvelope(validBackupState);
  const tamperedPrimary = JSON.stringify({
    v: 2,
    integrity: '00000000deadbeef',
    data: { ...INITIAL_PLAYER_STATE, coins: MAX_COINS },
  });
  const recovered = parseAndRestorePlayerStorage(
    tamperedPrimary,
    validBackupRaw,
    null,
    INITIAL_PLAYER_STATE
  );
  assert.equal(recovered.recoveredFromBackup, true, 'must recover valid backup when primary tampered');
  assert.equal(recovered.integrityWarning, true);
  assert.equal(recovered.state.coins, 2400);
  assert.equal(isValidPlayerEnvelope(validBackupRaw, INITIAL_PLAYER_STATE), true);

  // 6. Previous v2 saves without the newly introduced date fields must migrate.
  const previousV2State = { ...INITIAL_PLAYER_STATE, coins: 1337 } as Record<string, unknown>;
  delete previousV2State.claimedMissionDate;
  delete previousV2State.adsWatchedDate;
  const previousV2Raw = JSON.stringify({
    v: 2,
    integrity: computeStateIntegrityTag(previousV2State as unknown as typeof INITIAL_PLAYER_STATE),
    data: previousV2State,
  });
  const migratedV2 = parseAndRestorePlayerStorage(
    previousV2Raw,
    null,
    null,
    INITIAL_PLAYER_STATE
  );
  assert.equal(migratedV2.state.coins, 1337, 'must preserve old v2 player progress');
  assert.equal(migratedV2.state.claimedMissionDate, '');
  assert.equal(migratedV2.state.adsWatchedDate, '');

  // 7. Legacy save migration preserves existing player progress
  const legacySave = JSON.stringify({
    coins: 1950,
    completedStageIds: ['stage-40', 'stage-41', 'stage-42'],
    streak: 15,
  });
  const migrated = parseAndRestorePlayerStorage(
    legacySave,
    null,
    null,
    INITIAL_PLAYER_STATE
  );
  assert.equal(migrated.state.coins, 1950);
  assert.deepEqual(migrated.state.completedStageIds, ['stage-40', 'stage-41', 'stage-42']);
  assert.equal(migrated.state.streak, 15);
}

function scanSourceFiles(): string[] {
  const root = process.cwd();
  const srcDir = path.join(root, 'src');
  const findings: string[] = [];

  const forbiddenPatterns: { label: string; regex: RegExp }[] = [
    { label: 'raw DOM HTML injection', regex: /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|document\.write\(/ },
    { label: 'dynamic code execution', regex: /\beval\(|new\s+Function\(/ },
    { label: 'hardcoded credential literal', regex: /(AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{20,})/ },
    { label: 'insecure cleartext http URL', regex: /http:\/\/(?!localhost|127\.0\.0\.1)/ },
    { label: 'browser console log in src', regex: /\bconsole\.(log|debug|warn|error)\(/ },
  ];

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        const rel = path.relative(root, fullPath);
        for (const p of forbiddenPatterns) {
          if (p.regex.test(content)) {
            findings.push(`${rel}: matched ${p.label}`);
          }
        }
      }
    }
  }

  walk(srcDir);
  return findings;
}

function verifyProductionArtifacts(): void {
  const vercelPath = path.join(process.cwd(), 'vercel.json');
  assert.ok(fs.existsSync(vercelPath), 'vercel.json must exist for production response headers');
  const vercelConfig = JSON.parse(fs.readFileSync(vercelPath, 'utf8')) as {
    headers?: Array<{ headers?: Array<{ key: string; value: string }> }>;
  };
  const configuredHeaders = new Map(
    (vercelConfig.headers ?? []).flatMap((entry) => entry.headers ?? []).map((header) => [
      header.key.toLowerCase(),
      header.value,
    ])
  );
  for (const required of [
    'content-security-policy',
    'strict-transport-security',
    'x-content-type-options',
    'x-frame-options',
    'referrer-policy',
    'permissions-policy',
  ]) {
    assert.ok(configuredHeaders.has(required), `Missing production response header: ${required}`);
  }
  assert.ok(
    configuredHeaders.get('content-security-policy')?.includes("frame-ancestors 'none'"),
    'Production CSP must prevent framing'
  );

  const distDir = path.join(process.cwd(), 'dist');
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ directory not found. Run npm run build before security artifact verification.');
  }
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  assert.ok(
    indexHtml.includes('http-equiv="Content-Security-Policy"'),
    'Production dist/index.html must include strict Content-Security-Policy meta tag'
  );
  assert.ok(
    indexHtml.includes('name="referrer" content="strict-origin-when-cross-origin"'),
    'Production dist/index.html must include strict Referrer-Policy meta tag'
  );

  // Confirm no source maps exist in dist/
  const mapFiles: string[] = [];
  function walkDist(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkDist(full);
      else if (entry.name.endsWith('.map')) mapFiles.push(full);
    }
  }
  walkDist(distDir);
  assert.equal(mapFiles.length, 0, `Production dist/ must not expose .map sourcemaps (found ${mapFiles.length})`);
}

runRuntimeSecurityTests();
const scanFindings = scanSourceFiles();
assert.equal(scanFindings.length, 0, `Static source scan issues:\n${scanFindings.join('\n')}`);
verifyProductionArtifacts();

console.log('=== SECURITY VERIFICATION PASSED ===');
console.log('- Save-state schema sanitization, bounds clamping & prototype safety: PASSED');
console.log('- Save checksum, previous-version migration & backup restoration: PASSED');
console.log('- Production response security headers configuration: PASSED');
console.log('- Static source code scan (XSS, eval, secrets, HTTP, console logs): 0 issues');
console.log('- Production dist/ CSP meta & zero-sourcemap artifact check: PASSED');
