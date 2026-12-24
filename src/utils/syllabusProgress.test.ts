import assert from 'node:assert/strict';
import test from 'node:test';
import { LANGUAGE_SYLLABUS } from '../data/syllabus';
import {
  computeModuleSyllabusProgress,
  computeTrackSyllabusProgress,
  toggleSyllabusTopic,
} from './syllabusProgress';

test('all 8 languages define 4 syllabus modules with 5 topics and valid https reference links', () => {
  const ids = Object.keys(LANGUAGE_SYLLABUS) as Array<keyof typeof LANGUAGE_SYLLABUS>;
  assert.equal(ids.length, 8);
  for (const id of ids) {
    const s = LANGUAGE_SYLLABUS[id];
    assert.equal(s.modules.length, 4, `${id} should have 4 modules`);
    assert.ok(s.references.length >= 2, `${id} should link free references`);
    for (const ref of s.references) {
      assert.match(ref.url, /^https:\/\//);
    }
    for (const mod of s.modules) {
      assert.equal(mod.topics.length, 5, `${mod.id} should have 5 topics`);
    }
  }
});

test('toggleSyllabusTopic toggles topics immutably and progress computes accurately', () => {
  const first = toggleSyllabusTopic([], 'js-1-1');
  assert.deepEqual(first, ['js-1-1']);
  const second = toggleSyllabusTopic(first, 'js-1-2');
  assert.equal(second.length, 2);
  const modStats = computeModuleSyllabusProgress(LANGUAGE_SYLLABUS.js.modules[0], second);
  assert.equal(modStats.done, 2);
  assert.equal(modStats.total, 5);
  assert.equal(modStats.pct, 40);

  const trackStats = computeTrackSyllabusProgress(LANGUAGE_SYLLABUS.js, second);
  assert.equal(trackStats.done, 2);
  assert.equal(trackStats.total, 20);
  assert.equal(trackStats.pct, 10);

  const removed = toggleSyllabusTopic(second, 'js-1-1');
  assert.deepEqual(removed, ['js-1-2']);
});
