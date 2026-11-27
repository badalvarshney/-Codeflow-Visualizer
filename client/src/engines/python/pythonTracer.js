/**
 * Real Python Subset Step-by-Step Execution Tracer.
 * Parses indentation blocks, def functions, loops, conditions, lists, dicts,
 * shared object references (id()), and print() statements.
 */

export function tracePython(code) {
  const rawLines = code.split('\n');
  const lines = rawLines.map((text, idx) => ({
    line: idx + 1,
    indent: text.search(/\S|$/),
    trimmed: text.trim(),
  })).filter((l) => l.trimmed && !l.trimmed.startsWith('#'));

  if (!lines.length) {
    return { supported: true, steps: [], error: { name: 'EmptyProgram', message: 'Enter Python code to trace.', line: 1 } };
  }

  let heapIdCounter = 0x7f1000;
  const heap = new Map();
  const consoleLogs = [];
  const steps = [];
  const callStack = [{ name: '<module>', line: 1, locals: new Map() }];
  const functions = new Map();
  let iterGuard = 0;

  class PyReturn {
    constructor(val) { this.val = val; }
  }

  function allocObj(kind, value) {
    heapIdCounter += 16;
    const addr = `0x${heapIdCounter.toString(16)}`;
    heap.set(addr, { id: addr, kind, value });
    return { __pyRef: addr };
  }

  function formatPy(val) {
    if (val === null || val === undefined) return 'None';
    if (typeof val === 'boolean') return val ? 'True' : 'False';
    if (typeof val === 'string') return `'${val}'`;
    if (typeof val === 'number') return String(val);
    if (val?.__pyRef) {
      const obj = heap.get(val.__pyRef);
      if (!obj) return 'None';
      if (obj.kind === 'list') return `[${obj.value.map(formatPy).join(', ')}]`;
      if (obj.kind === 'dict') {
        return `{${Object.entries(obj.value).map(([k, v]) => `'${k}': ${formatPy(v)}`).join(', ')}}`;
      }
    }
    return String(val);
  }

  function snapshot(line, label, explanation) {
    if (steps.length > 400) throw new Error('Python step limit (400) reached.');
    const frames = callStack.map((f) => ({
      name: f.name,
      line: f.line,
      variables: Array.from(f.locals.entries()).map(([k, v]) => ({
        name: k,
        value: formatPy(v),
        type: v?.__pyRef ? heap.get(v.__pyRef)?.kind : v === null ? 'NoneType' : typeof v,
        refId: v?.__pyRef || null,
      })),
    }));

    const topVars = frames.flatMap((f) =>
      f.variables.map((v) => ({
        name: v.name,
        kind: 'py',
        scope: f.name,
        value: v.value,
        type: v.type,
        heapRef: v.refId,
      }))
    );

    // Group object references so shared references (e.g., b = a) are highlighted!
    const refUsage = new Map();
    for (const f of frames) {
      for (const v of f.variables) {
        if (v.refId) {
          const list = refUsage.get(v.refId) || [];
          list.push(`${f.name}.${v.name}`);
          refUsage.set(v.refId, list);
        }
      }
    }

    const heapItems = Array.from(heap.values()).map((h) => ({
      address: h.id,
      kind: h.kind,
      label: `${h.kind} @ ${h.id}`,
      preview: formatPy({ __pyRef: h.id }),
      referencedBy: refUsage.get(h.id) || [],
    }));

    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      callStack: frames.map((f, i) => ({ id: `py-${i}`, name: f.name, type: i === 0 ? 'global' : 'function', line: f.line })),
      variables: topVars,
      memoryHeap: heapItems,
      console: consoleLogs.map((c) => ({ ...c })),
      pythonData: {
        executionFrames: frames,
        objectReferences: heapItems,
        functionCount: functions.size,
      },
    });
  }

  function resolveVar(name) {
    for (let i = callStack.length - 1; i >= 0; i--) {
      if (callStack[i].locals.has(name)) return callStack[i].locals.get(name);
    }
    throw new Error(`NameError: name '${name}' is not defined`);
  }

  function evalExpr(exprStr, line) {
    const s = exprStr.trim();
    if (s === 'True') return true;
    if (s === 'False') return false;
    if (s === 'None') return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1);
    }
    if (s.startsWith('f"') || s.startsWith("f'")) {
      const inner = s.slice(2, -1);
      return inner.replace(/\{([^}]+)\}/g, (_m, e) => {
        const v = evalExpr(e, line);
        return typeof v === 'string' ? v : formatPy(v);
      });
    }
    if (s.startsWith('[') && s.endsWith(']')) {
      const inner = s.slice(1, -1).trim();
      const items = inner ? splitTopLevel(inner, ',').map((x) => evalExpr(x, line)) : [];
      return allocObj('list', items);
    }
    if (s.startsWith('{') && s.endsWith('}')) {
      const inner = s.slice(1, -1).trim();
      const dict = {};
      if (inner) {
        for (const pair of splitTopLevel(inner, ',')) {
          const [k, v] = splitTopLevel(pair, ':');
          const key = String(evalExpr(k, line));
          dict[key] = evalExpr(v, line);
        }
      }
      return allocObj('dict', dict);
    }
    // Function or method call
    const callMatch = s.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\((.*)\)$/);
    if (callMatch) {
      const target = callMatch[1];
      const argParts = callMatch[2].trim() ? splitTopLevel(callMatch[2], ',') : [];
      const args = argParts.map((a) => evalExpr(a, line));
      if (target === 'len') {
        const v = args[0];
        if (v?.__pyRef) return heap.get(v.__pyRef).value.length ?? Object.keys(heap.get(v.__pyRef).value).length;
        return String(v).length;
      }
      if (target === 'id') return args[0]?.__pyRef || '0x0';
      if (target === 'range') {
        if (args.length === 1) return Array.from({ length: args[0] }, (_, i) => i);
        const out = [];
        for (let i = args[0]; i < args[1]; i += args[2] || 1) out.push(i);
        return out;
      }
      if (target.includes('.')) {
        const [objName, method] = target.split('.');
        const obj = resolveVar(objName);
        if (obj?.__pyRef && method === 'append') {
          heap.get(obj.__pyRef).value.push(args[0]);
          return null;
        }
      }
      if (functions.has(target)) {
        const fn = functions.get(target);
        const frame = { name: `${target}(${args.map(formatPy).join(', ')})`, line, locals: new Map() };
        fn.params.forEach((p, idx) => frame.locals.set(p, args[idx]));
        callStack.push(frame);
        snapshot(line, `Call ${target}()`, `Created Python stack frame for ${target}().`);
        let ret = null;
        try {
          execBlock(fn.body);
        } catch (sig) {
          if (sig instanceof PyReturn) ret = sig.val;
          else { callStack.pop(); throw sig; }
        }
        callStack.pop();
        snapshot(line, `Return from ${target}()`, `${target}() returned ${formatPy(ret)} and popped its frame.`);
        return ret;
      }
    }

    // Subscript e.g. nums[0]
    const subMatch = s.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
    if (subMatch) {
      const target = resolveVar(subMatch[1]);
      const idx = evalExpr(subMatch[2], line);
      if (target?.__pyRef) return heap.get(target.__pyRef).value[idx];
    }

    // Binary comparisons & arithmetic
    for (const op of ['==', '!=', '<=', '>=', '<', '>', '+', '-', '*', '/', '%']) {
      const parts = splitTopLevel(s, op);
      if (parts.length === 2) {
        const l = evalExpr(parts[0], line);
        const r = evalExpr(parts[1], line);
        if (op === '==') return l === r;
        if (op === '!=') return l !== r;
        if (op === '<=') return l <= r;
        if (op === '>=') return l >= r;
        if (op === '<') return l < r;
        if (op === '>') return l > r;
        if (op === '+') return l + r;
        if (op === '-') return l - r;
        if (op === '*') return l * r;
        if (op === '/') return l / r;
        if (op === '%') return l % r;
      }
    }

    if (/^[A-Za-z_]\w*$/.test(s)) return resolveVar(s);
    return s;
  }

  function splitTopLevel(str, sep) {
    const out = [];
    let depth = 0;
    let quote = null;
    let cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        cur += ch;
        if (ch === quote && str[i - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && str.slice(i, i + sep.length) === sep) {
        out.push(cur.trim());
        cur = '';
        i += sep.length - 1;
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function collectBlock(startIdx, baseIndent) {
    const block = [];
    let i = startIdx;
    while (i < lines.length && lines[i].indent > baseIndent) {
      block.push(lines[i]);
      i++;
    }
    return { block, nextIdx: i };
  }

  function execBlock(blockLines) {
    let i = 0;
    while (i < blockLines.length) {
      const item = blockLines[i];
      const t = item.trimmed;
      const curFrame = callStack[callStack.length - 1];
      curFrame.line = item.line;

      if (t.startsWith('def ')) {
        const m = t.match(/^def\s+(\w+)\(([^)]*)\):$/);
        const { block, nextIdx } = collectBlock(i + 1, item.indent);
        const params = m[2].trim() ? m[2].split(',').map((p) => p.trim()) : [];
        functions.set(m[1], { params, body: block });
        snapshot(item.line, `def ${m[1]}()`, `Defined Python function "${m[1]}".`);
        i = nextIdx;
        continue;
      }

      if (t.startsWith('if ')) {
        const condExpr = t.slice(3, -1);
        const cond = Boolean(evalExpr(condExpr, item.line));
        const { block, nextIdx } = collectBlock(i + 1, item.indent);
        snapshot(item.line, `if ${condExpr} -> ${cond}`, `Evaluated condition "${condExpr}" as ${cond ? 'True' : 'False'}.`);
        let cursor = nextIdx;
        let executed = false;
        if (cond) {
          execBlock(block);
          executed = true;
        }
        while (cursor < blockLines.length && blockLines[cursor].indent === item.indent && (blockLines[cursor].trimmed.startsWith('elif ') || blockLines[cursor].trimmed === 'else:')) {
          const branchLine = blockLines[cursor];
          const branchRes = collectBlock(cursor + 1, branchLine.indent);
          if (!executed) {
            if (branchLine.trimmed === 'else:' || Boolean(evalExpr(branchLine.trimmed.slice(5, -1), branchLine.line))) {
              execBlock(branchRes.block);
              executed = true;
            }
          }
          cursor = branchRes.nextIdx;
        }
        i = cursor;
        continue;
      }

      if (t.startsWith('for ')) {
        const m = t.match(/^for\s+(\w+)\s+in\s+(.+):$/);
        const { block, nextIdx } = collectBlock(i + 1, item.indent);
        const iterable = evalExpr(m[2], item.line);
        const items = iterable?.__pyRef ? heap.get(iterable.__pyRef).value : Array.isArray(iterable) ? iterable : [];
        for (const val of items) {
          iterGuard++;
          if (iterGuard > 500) throw new Error('Loop limit exceeded.');
          curFrame.locals.set(m[1], val);
          snapshot(item.line, `for ${m[1]} = ${formatPy(val)}`, `Loop iteration: bound "${m[1]}" to ${formatPy(val)}.`);
          execBlock(block);
        }
        i = nextIdx;
        continue;
      }

      if (t.startsWith('while ')) {
        const condExpr = t.slice(6, -1);
        const { block, nextIdx } = collectBlock(i + 1, item.indent);
        while (Boolean(evalExpr(condExpr, item.line))) {
          iterGuard++;
          if (iterGuard > 500) throw new Error('Loop limit exceeded.');
          snapshot(item.line, `while ${condExpr} (True)`, `Loop condition "${condExpr}" is True.`);
          execBlock(block);
        }
        i = nextIdx;
        continue;
      }

      if (t.startsWith('return')) {
        const expr = t.slice(6).trim();
        const val = expr ? evalExpr(expr, item.line) : null;
        throw new PyReturn(val);
      }

      if (t.startsWith('print(') && t.endsWith(')')) {
        const inner = t.slice(6, -1);
        const args = inner.trim() ? splitTopLevel(inner, ',').map((a) => evalExpr(a, item.line)) : [];
        const text = args.map((a) => (typeof a === 'string' ? a : formatPy(a))).join(' ');
        consoleLogs.push({ level: 'log', text, step: steps.length });
        snapshot(item.line, `print(${text})`, `Output printed to stdout: ${text}`);
        i++;
        continue;
      }

      // Assignment e.g. x = ... or x += ...
      const augMatch = t.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/);
      if (augMatch) {
        const prev = resolveVar(augMatch[1]);
        const rhs = evalExpr(augMatch[3], item.line);
        const next = augMatch[2] === '+=' ? prev + rhs : augMatch[2] === '-=' ? prev - rhs : prev * rhs;
        curFrame.locals.set(augMatch[1], next);
        snapshot(item.line, `${augMatch[1]} ${augMatch[2]} ${formatPy(rhs)}`, `Updated "${augMatch[1]}" to ${formatPy(next)}.`);
        i++;
        continue;
      }

      const assignMatch = t.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (assignMatch) {
        const val = evalExpr(assignMatch[2], item.line);
        curFrame.locals.set(assignMatch[1], val);
        snapshot(
          item.line,
          `${assignMatch[1]} = ${formatPy(val)}`,
          val?.__pyRef
            ? `Bound name "${assignMatch[1]}" to Python object at ${val.__pyRef}.`
            : `Assigned "${assignMatch[1]}" = ${formatPy(val)}.`
        );
        i++;
        continue;
      }

      // Standalone expression (e.g. nums.append(4))
      evalExpr(t, item.line);
      snapshot(item.line, t, `Executed "${t}".`);
      i++;
    }
  }

  // Helper: nested collection splitter
  function collectBlockTop(startIdx, baseIndent) {
    const block = [];
    let i = startIdx;
    while (i < lines.length && lines[i].indent > baseIndent) {
      block.push(lines[i]);
      i++;
    }
    return { block, nextIdx: i };
  }
  void collectBlockTop;

  let error = null;
  try {
    snapshot(1, 'Start Python Module', 'Initialized <module> execution frame in CPython VM.');
    execBlock(lines);
    snapshot(lines[lines.length - 1].line, 'Execution Complete', 'Python script finished with exit code 0.');
  } catch (err) {
    error = { name: 'PythonError', message: err.message, line: callStack[callStack.length - 1]?.line || 1 };
    consoleLogs.push({ level: 'error', text: err.message, step: steps.length });
    snapshot(error.line, 'Error', err.message);
  }

  return { supported: true, steps, error };
}
