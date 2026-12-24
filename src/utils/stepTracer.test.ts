import assert from 'node:assert/strict';
import test from 'node:test';
import { traceCodeExecution } from './stepTracer';

test('traceCodeExecution traces JS variables and return value step by step', () => {
  const code = `function addBoost(base, bonus) {
  const total = base + bonus;
  return total;
}`;
  const trace = traceCodeExecution(code, 'js', [10, 5], 'addBoost');
  assert.equal(trace.mode, 'live-sim');
  assert.ok(trace.steps.length >= 3);
  const lastStep = trace.steps[trace.steps.length - 1];
  const retVar = lastStep.variables.find((v) => v.name === 'return');
  assert.equal(retVar?.value, '15');
});

test('traceCodeExecution annotates Rust borrowing and C++ references', () => {
  const rustCode = `fn inspect(items: &[i32]) -> i32 {
  let mut sum = 0;
  match items.len() { 0 => 0, _ => sum }
}`;
  const rustTrace = traceCodeExecution(rustCode, 'rust', [[1, 2]], 'inspect');
  assert.equal(rustTrace.mode, 'static-walk');
  assert.ok(rustTrace.steps.some((s) => s.variables.some((v) => v.badge === '&mut' || v.badge === 'move')));

  const cppCode = `int doubleRef(const int& val) {
  int out = val * 2;
  return out;
}`;
  const cppTrace = traceCodeExecution(cppCode, 'cpp', [6], 'doubleRef');
  assert.ok(cppTrace.steps.some((s) => s.explanation.toLowerCase().includes('reference') || s.variables.some((v) => v.badge === 'ref')));
});

test('traceCodeExecution caps step output safely at 40 steps', () => {
  const lines = Array.from({ length: 60 }, (_, i) => `const x${i} = ${i};`).join('\n');
  const code = `function huge() {\n${lines}\nreturn x59;\n}`;
  const trace = traceCodeExecution(code, 'js', [], 'huge');
  assert.equal(trace.steps.length, 40);
  assert.equal(trace.truncated, true);
});
