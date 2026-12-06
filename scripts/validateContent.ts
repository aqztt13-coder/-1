import { validateAllGameContent } from '../src/utils/contentValidator';

const report = validateAllGameContent();

console.log('=== CONTENT AUDIT & VALIDATION REPORT ===');
console.log(`Journey Levels Audited : ${report.levelsAudited}`);
console.log(`Unique Puzzle IDs      : ${report.uniquePuzzleIds}`);
console.log(`Total Sub-Exercises    : ${report.totalSubExercises}`);
console.log(`Consecutive Same-Kind  : ${report.consecutiveSameKind}`);
console.log(`Consecutive Same-Stage : ${report.consecutiveSameStage}`);
console.log(`Distinct Stage Sets    : ${report.distinctJourneyPuzzleAssignments}`);
console.log(`Reused Stage Sets      : ${report.reusedJourneyAssignments}`);
console.log(`Errors                 : ${report.errors.length}`);
console.log(`Warnings               : ${report.warnings.length}`);
console.log('Mode Distribution:', report.modeDistribution);

if (report.warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of report.warnings) console.log(`  - ${w}`);
}

if (report.errors.length > 0) {
  console.error('\nValidation Errors:');
  for (const err of report.errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  report.warnings.length === 0
    ? '\nAll game content and 2,000 journey stages passed validation with 0 errors and 0 warnings.'
    : '\nStructural validation passed with warnings. Review repeated content and manual-review items before release.'
);
