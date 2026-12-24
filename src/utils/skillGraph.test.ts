import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_PROGRESS } from './progress';
import { buildLocalAdaptiveChallenge, computeSkillProfile } from './skillGraph';

test('computeSkillProfile aggregates all 8 languages and identifies weakest track', () => {
  const profile = computeSkillProfile(EMPTY_PROGRESS);
  assert.equal(profile.languages.length, 8);
  assert.equal(profile.overallPct, 0);
  assert.ok(profile.concepts.length >= 3);
  assert.ok(profile.weakestLanguage.name.length > 0);
});

test('buildLocalAdaptiveChallenge returns a tailored mini-challenge', () => {
  const profile = computeSkillProfile({
    ...EMPTY_PROGRESS,
    completedIds: ['js-lantern-1', 'js-tide-2', 'js-beacon-3', 'js-harbor-4'],
  });
  const card = buildLocalAdaptiveChallenge(profile);
  assert.equal(card.source, 'local');
  assert.ok(card.starterSnippet.length > 10);
  assert.ok(card.xpBonus > 0);
});
