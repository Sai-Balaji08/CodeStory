import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import {
  ALL_UNIQUE_CHAPTERS,
  LANGUAGE_TRACKS,
  getTrackForLanguage,
} from '../data/languageTracks';
import {
  computeLevel,
  evaluateChallengeSync,
  evaluateNewlyEarnedBadges,
} from './testRunner';

test('8 language tracks define 32 globally unique chapters with distinct titles and approaches', () => {
  assert.equal(LANGUAGE_TRACKS.length, 8);
  assert.equal(ALL_UNIQUE_CHAPTERS.length, 32);

  const ids = new Set<string>();
  const titles = new Set<string>();
  const approachTitles = new Set<string>();

  for (const track of LANGUAGE_TRACKS) {
    assert.equal(track.chapters.length, 4, `${track.id} must have 4 unique chapters`);
    assert.ok(track.approachSummary.length > 20, `${track.id} needs approachSummary`);
    assert.ok(track.keyStrengths.length >= 2, `${track.id} needs keyStrengths`);
    assert.ok(!approachTitles.has(track.approachTitle), `duplicate approachTitle: ${track.approachTitle}`);
    approachTitles.add(track.approachTitle);

    for (const ch of track.chapters) {
      assert.equal(ch.lang, track.id);
      assert.ok(!ids.has(ch.id), `duplicate chapter id: ${ch.id}`);
      assert.ok(!titles.has(ch.title), `duplicate chapter title: ${ch.title}`);
      ids.add(ch.id);
      titles.add(ch.title);

      assert.ok(ch.languageApproach.length > 15, `${ch.id} missing languageApproach`);
      assert.ok(ch.functionName.length > 0, `${ch.id} missing functionName`);
      assert.ok(ch.functionSignature.length > 0, `${ch.id} missing functionSignature`);
      assert.ok(ch.starterCode.length > 0, `${ch.id} missing starterCode`);
      assert.ok(ch.solutionCode.length > 0, `${ch.id} missing solutionCode`);
      assert.ok(ch.quickSnippets.length >= 2, `${ch.id} needs quickSnippets`);
      assert.ok(ch.tests.length >= 2, `${ch.id} needs at least 2 test cases`);
    }
  }
});

test('all 4 JavaScript track starters fail and reference solutions pass 100%', () => {
  const jsTrack = getTrackForLanguage('js');
  for (const ch of jsTrack.chapters) {
    const starterRes = evaluateChallengeSync(ch.starterCode, ch.functionName, ch.tests);
    assert.equal(starterRes.passedAll, false, `${ch.id} starter should fail initially`);

    const solRes = evaluateChallengeSync(ch.solutionCode, ch.functionName, ch.tests);
    assert.equal(
      solRes.passedAll,
      true,
      `${ch.id} JS solution failed: ${JSON.stringify(solRes.results)}`,
    );
    assert.equal(solRes.passedCount, ch.tests.length);
    assert.equal(solRes.syntaxError, undefined);
  }
});

test('all 4 TypeScript track starters fail and reference solutions transpile and pass 100%', () => {
  const tsTrack = getTrackForLanguage('ts');
  for (const ch of tsTrack.chapters) {
    const starterCompiled = esbuild.transformSync(ch.starterCode, {
      loader: 'ts',
      target: 'es2022',
    });
    const starterRes = evaluateChallengeSync(starterCompiled.code, ch.functionName, ch.tests);
    assert.equal(starterRes.passedAll, false, `${ch.id} TS starter should fail initially`);

    const solCompiled = esbuild.transformSync(ch.solutionCode, {
      loader: 'ts',
      target: 'es2022',
    });
    const solRes = evaluateChallengeSync(solCompiled.code, ch.functionName, ch.tests);
    assert.equal(
      solRes.passedAll,
      true,
      `${ch.id} TS solution failed: ${JSON.stringify(solRes.results)}`,
    );
    assert.equal(solRes.passedCount, ch.tests.length);
    assert.equal(solRes.syntaxError, undefined);
  }
});

test('syntax error and missing function are reported cleanly', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const badSyntax = evaluateChallengeSync(
    'function greetTraveler(name) { return "oops;',
    ch.functionName,
    ch.tests,
  );
  assert.equal(badSyntax.passedAll, false);
  assert.ok(badSyntax.syntaxError);

  const missingFn = evaluateChallengeSync(
    'function wrongName(name) { return name; }',
    ch.functionName,
    ch.tests,
  );
  assert.equal(missingFn.passedAll, false);
  assert.match(missingFn.syntaxError ?? '', /greetTraveler/);
});

test('computeLevel scales XP accurately', () => {
  assert.deepEqual(computeLevel(0), { level: 1, currentXp: 0, nextLevelXp: 250, progressPct: 0 });
  assert.deepEqual(computeLevel(250), { level: 2, currentXp: 0, nextLevelXp: 250, progressPct: 0 });
  assert.deepEqual(computeLevel(375), { level: 2, currentXp: 125, nextLevelXp: 250, progressPct: 50 });
});

test('evaluateNewlyEarnedBadges unlocks track-master, logic-explorer, and polyglot-coder', () => {
  const jsIds = getTrackForLanguage('js').chapters.map((c) => c.id);
  const earned = evaluateNewlyEarnedBadges({
    completedIds: jsIds,
    earnedBadgeIds: ['first-light'],
    xp: 550,
    streak: 4,
    hintsUsed: 1,
    sceneEdited: true,
    bestClarityPercent: 85,
    solvedLangs: ['js', 'py'],
  });
  assert.ok(!earned.includes('first-light'));
  assert.ok(earned.includes('logic-explorer'));
  assert.ok(earned.includes('track-master'));
  assert.ok(earned.includes('streak-keeper'));
  assert.ok(earned.includes('scene-artist'));
  assert.ok(earned.includes('clean-thinker'));
  assert.ok(earned.includes('polyglot-coder'));
  assert.ok(!earned.includes('harbor-captain'));
});
