import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeCodeDiff } from './codeDiff';

describe('codeDiff', () => {
  it('returns 100% similarity for identical code', () => {
    const code = 'function greet(name) {\n  return `Welcome, ${name}!`;\n}';
    const diff = computeCodeDiff(code, code);
    assert.equal(diff.similarityPct, 100);
    assert.equal(diff.addedCount, 0);
    assert.equal(diff.removedCount, 0);
  });

  it('tracks added and removed lines accurately when comparing draft to idiomatic solution', () => {
    const before = 'function greet(name) {\n  return "Welcome, " + name + "!";\n}';
    const after = 'function greet(name) {\n  return `Welcome, ${name}!`;\n}';
    const diff = computeCodeDiff(before, after);
    assert.equal(diff.addedCount, 1);
    assert.equal(diff.removedCount, 1);
    assert.ok(diff.similarityPct > 0 && diff.similarityPct < 100);
    assert.ok(diff.lines.some((l) => l.kind === 'removed'));
    assert.ok(diff.lines.some((l) => l.kind === 'added'));
  });
});
