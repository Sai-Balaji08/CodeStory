export interface TraceVariable {
  name: string;
  value: string;
  note?: string;
  badge?: 'move' | '&borrow' | '&mut' | 'ptr' | 'ref';
}

export interface TraceStep {
  stepIndex: number;
  line: number;
  codeText: string;
  explanation: string;
  variables: TraceVariable[];
  changedNames: string[];
}

export interface TraceResult {
  steps: TraceStep[];
  mode: 'live-sim' | 'static-walk';
  summary: string;
  truncated: boolean;
}

const MAX_STEPS = 40;

function formatVal(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) {
    return String(v);
  }
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function extractParamNames(code: string, functionName: string, languageId: string): string[] {
  const escaped = functionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`function\\s+${escaped}\\s*\\(([^)]*)\\)`),
    new RegExp(`def\\s+${escaped}\\s*\\(([^)]*)\\)`),
    new RegExp(`fn\\s+${escaped}\\s*\\(([^)]*)\\)`),
    new RegExp(`func\\s+${escaped}\\s*\\(([^)]*)\\)`),
    new RegExp(`${escaped}\\s*\\(([^)]*)\\)\\s*(?:->|:|\\{)`),
  ];
  for (const rx of patterns) {
    const m = code.match(rx);
    if (m && m[1].trim()) {
      return m[1]
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const withoutDefault = part.split('=')[0].trim();
          const beforeColon = withoutDefault.split(':')[0].trim();
          const tokens = beforeColon.split(/\s+/).filter(Boolean);
          const candidate =
            languageId === 'c' || languageId === 'cpp' || languageId === 'java'
              ? tokens[tokens.length - 1]
              : tokens[0];
          return (candidate || '').replace(/^[*&]+/, '').replace(/\[\]$/, '').trim();
        })
        .filter((n) => /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(n));
    }
  }
  return [];
}

function detectLanguageMemoryNote(
  lineText: string,
  languageId: string,
): { note?: string; badge?: TraceVariable['badge'] } {
  if (languageId === 'rs' || languageId === 'rust') {
    if (/&mut\s+/.test(lineText)) {
      return { note: 'Exclusive mutable borrow (&mut) — prevents data races', badge: '&mut' };
    }
    if (/&\w+/.test(lineText) && !/&&/.test(lineText)) {
      return { note: 'Immutable shared borrow (&) — value stays owned by caller', badge: '&borrow' };
    }
    if (/\bmatch\b|\bSome\(|\bNone|\bOk\(|\bErr\(/.test(lineText)) {
      return { note: 'Exhaustive pattern match checks every enum variant', badge: 'move' };
    }
    if (/\.into_iter\(|\.collect\(|\bmove\b/.test(lineText)) {
      return { note: 'Ownership transferred into iterator / binding', badge: 'move' };
    }
  }
  if (languageId === 'c' || languageId === 'cpp') {
    if (/\*\w+/.test(lineText) && !/\/\*/.test(lineText)) {
      return { note: 'Pointer dereference accesses memory address directly', badge: 'ptr' };
    }
    if (/&\w+/.test(lineText) && !/&&/.test(lineText)) {
      return { note: 'Address-of / reference binds directly to existing storage', badge: 'ref' };
    }
    if (/\bconst\s+.*&/.test(lineText)) {
      return { note: 'Const reference avoids copying while preventing mutation', badge: 'ref' };
    }
  }
  return {};
}

function evalSimpleJsExpr(expr: string, scope: Record<string, unknown>): unknown {
  const trimmed = expr.trim().replace(/;$/, '');
  if (!trimmed) return undefined;
  try {
    const keys = Object.keys(scope).filter((k) => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k));
    const vals = keys.map((k) => scope[k]);
    // Pure local safe sandboxed expression eval for simple step-trace watch preview
    if (/\b(window|document|fetch|globalThis|process|Function|eval|import)\b/.test(trimmed)) {
      return trimmed;
    }
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, `"use strict"; return (${trimmed});`);
    return fn(...vals);
  } catch {
    return trimmed;
  }
}

export function traceCodeExecution(
  code: string,
  languageId: string,
  testInput: readonly unknown[],
  functionName: string,
): TraceResult {
  const lines = code.split(/\r?\n/);
  const params = extractParamNames(code, functionName, languageId);
  const scope: Record<string, unknown> = {};
  const watchMap = new Map<string, TraceVariable>();

  params.forEach((p, idx) => {
    const val = idx < testInput.length ? testInput[idx] : undefined;
    scope[p] = val;
    watchMap.set(p, {
      name: p,
      value: formatVal(val),
      note: 'Input parameter bound on call',
    });
  });

  const steps: TraceStep[] = [];
  const isJsFamily = languageId === 'js' || languageId === 'ts';
  let truncated = false;

  const pushStep = (lineNum: number, codeText: string, explanation: string, changedNames: string[]) => {
    if (steps.length >= MAX_STEPS) {
      truncated = true;
      return;
    }
    steps.push({
      stepIndex: steps.length,
      line: lineNum,
      codeText: codeText.trim() || '(blank)',
      explanation,
      variables: Array.from(watchMap.values()).map((v) => ({ ...v })),
      changedNames,
    });
  };

  pushStep(
    1,
    `Call ${functionName}(${testInput.map((v) => formatVal(v)).join(', ')})`,
    params.length > 0
      ? `Enter ${functionName} with ${params.map((p, i) => `${p} = ${formatVal(testInput[i])}`).join(', ')}.`
      : `Enter ${functionName} with ${testInput.length} input argument${testInput.length === 1 ? '' : 's'}.`,
    params,
  );

  for (let i = 0; i < lines.length; i += 1) {
    if (steps.length >= MAX_STEPS) {
      truncated = true;
      break;
    }
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (
      trimmed.startsWith('//') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('/*') ||
      trimmed.startsWith('*') ||
      trimmed === '{' ||
      trimmed === '}' ||
      trimmed === '};'
    ) {
      continue;
    }

    const lineNum = i + 1;
    const memMeta = detectLanguageMemoryNote(trimmed, languageId);
    const changed: string[] = [];

    // Detect variable declaration / assignment
    const jsDecl = trimmed.match(/^(?:let|const|var)\s+([a-zA-Z_]\w*)(?:\s*:[^=]+)?\s*=\s*(.+?);?$/);
    const pyDecl = !jsDecl && (languageId === 'py' || languageId === 'python' || languageId === 'go')
      ? trimmed.match(/^([a-zA-Z_]\w*)\s*:?=\s*(.+?);?$/)
      : null;
    const rustDecl =
      languageId === 'rs' || languageId === 'rust'
        ? trimmed.match(/^let\s+(mut\s+)?([a-zA-Z_]\w*)(?:\s*:[^=]+)?\s*=\s*(.+?);?$/)
        : null;
    const cDecl =
      languageId === 'c' || languageId === 'cpp' || languageId === 'java'
        ? trimmed.match(/^(?:const\s+)?(?:int|long|float|double|bool|char|auto|String|size_t)\s*[*&]?\s*([a-zA-Z_]\w*)\s*=\s*(.+?);?$/)
        : null;
    const returnMatch = trimmed.match(/^return\s+(.+?);?$/);

    if (jsDecl && isJsFamily) {
      const [, varName, expr] = jsDecl;
      const val = evalSimpleJsExpr(expr, scope);
      scope[varName] = val;
      watchMap.set(varName, {
        name: varName,
        value: formatVal(val),
        note: 'Allocated in function frame',
      });
      changed.push(varName);
      pushStep(lineNum, trimmed, `Assign ${varName} = ${formatVal(val)}.`, changed);
    } else if (rustDecl) {
      const [, isMut, varName, expr] = rustDecl;
      watchMap.set(varName, {
        name: varName,
        value: expr,
        note: memMeta.note ?? (isMut ? 'Mutable stack binding' : 'Immutable stack binding'),
        badge: memMeta.badge ?? (isMut ? '&mut' : 'move'),
      });
      changed.push(varName);
      pushStep(
        lineNum,
        trimmed,
        `Bind ${isMut ? 'mutable ' : 'immutable '}${varName} to ${expr}.`,
        changed,
      );
    } else if (cDecl) {
      const [, varName, expr] = cDecl;
      watchMap.set(varName, {
        name: varName,
        value: expr,
        note: memMeta.note ?? 'Typed stack variable',
        badge: memMeta.badge,
      });
      changed.push(varName);
      pushStep(lineNum, trimmed, `Initialize ${varName} with ${expr}.`, changed);
    } else if (pyDecl) {
      const [, varName, expr] = pyDecl;
      if (!/^(def|class|if|elif|for|while|return|import|from)$/.test(varName)) {
        watchMap.set(varName, {
          name: varName,
          value: expr,
          note: languageId === 'go' ? 'Short variable declaration' : 'Bound in local scope',
        });
        changed.push(varName);
        pushStep(lineNum, trimmed, `Set ${varName} = ${expr}.`, changed);
      }
    } else if (returnMatch) {
      const expr = returnMatch[1];
      const val = isJsFamily ? evalSimpleJsExpr(expr, scope) : expr;
      watchMap.set('return', {
        name: 'return',
        value: isJsFamily ? formatVal(val) : expr,
        note: 'Output sent back to chapter scene',
      });
      changed.push('return');
      pushStep(
        lineNum,
        trimmed,
        `Return ${isJsFamily ? formatVal(val) : expr} to verify the story test case.`,
        changed,
      );
    } else if (/^(if|elif|else\s+if|else|switch|match)\b/.test(trimmed)) {
      pushStep(
        lineNum,
        trimmed,
        memMeta.note ?? 'Evaluate branch condition to pick the next path.',
        [],
      );
    } else if (/^(for|while)\b/.test(trimmed)) {
      pushStep(
        lineNum,
        trimmed,
        'Iterate across items or repeat until the loop condition turns false.',
        [],
      );
    } else if (trimmed.includes('function ') || trimmed.startsWith('def ') || trimmed.startsWith('fn ') || trimmed.startsWith('func ')) {
      pushStep(
        lineNum,
        trimmed,
        `Define ${functionName} signature and parameter bindings.`,
        params,
      );
    } else {
      pushStep(
        lineNum,
        trimmed,
        memMeta.note ?? 'Execute statement and update local state.',
        [],
      );
    }
  }

  return {
    steps,
    mode: isJsFamily ? 'live-sim' : 'static-walk',
    summary:
      steps.length > 0
        ? `Traced ${steps.length} execution ${steps.length === 1 ? 'step' : 'steps'} across ${functionName}.`
        : 'Add a few lines of code to inspect step-by-step execution.',
    truncated,
  };
}
