/**
 * Real Subset Execution Tracer for C, C++, and Java.
 * Traces Stack Memory frames, Heap allocations (new / malloc), variables,
 * loops, functions, and console output (printf / cout / System.out.println).
 */
export function traceCompiledOop(code, techId = 'java') {
  const lines = code.split('\n').map((raw, idx) => ({ line: idx + 1, text: raw.trim() }));
  const steps = [];
  const consoleLogs = [];
  const stackFrames = [{ name: 'main()', line: 1, locals: new Map() }];
  const heapObjects = [];
  let heapAddr = 0x5000;
  let iterGuard = 0;

  function alloc(typeName, fields) {
    heapAddr += 8;
    const addr = `0x${heapAddr.toString(16).toUpperCase()}`;
    const obj = { address: addr, type: typeName, fields };
    heapObjects.push(obj);
    return obj;
  }

  function snapshot(line, label, explanation) {
    const vars = [];
    for (const f of stackFrames) {
      for (const [k, v] of f.locals.entries()) {
        vars.push({ name: k, kind: v.type, scope: f.name, value: String(v.value), type: v.type, heapRef: v.heapRef || null });
      }
    }
    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      callStack: stackFrames.map((f, idx) => ({ id: `stack-${idx}`, name: f.name, type: idx === 0 ? 'global' : 'function', line: f.line })),
      variables: vars,
      memoryHeap: heapObjects.map((h) => ({
        address: h.address,
        kind: h.type,
        label: `${h.type} instance`,
        preview: JSON.stringify(h.fields),
      })),
      console: consoleLogs.map((c) => ({ ...c })),
      compiledData: {
        runtime: techId === 'java' ? 'JVM (Stack + Heap)' : techId === 'cpp' ? 'C++ Native (Stack + Free Store)' : 'C Runtime (Stack + Heap)',
        stackFrames: stackFrames.map((f) => ({
          name: f.name,
          locals: Array.from(f.locals.entries()).map(([k, v]) => ({ name: k, type: v.type, value: v.value, heapRef: v.heapRef })),
        })),
        heapObjects: [...heapObjects],
        objectsCreated: heapObjects.length,
      },
    });
  }

  function evalSimple(expr) {
    const s = expr.trim().replace(/;$/, '');
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
    if (s === 'true') return true;
    if (s === 'false') return false;
    const frame = stackFrames[stackFrames.length - 1];
    if (frame.locals.has(s)) return frame.locals.get(s).raw ?? frame.locals.get(s).value;
    for (const op of ['+', '-', '*', '/']) {
      const idx = s.indexOf(` ${op} `);
      if (idx !== -1) {
        const l = evalSimple(s.slice(0, idx));
        const r = evalSimple(s.slice(idx + 3));
        if (op === '+') return typeof l === 'string' || typeof r === 'string' ? `${l}${r}` : Number(l) + Number(r);
        if (op === '-') return Number(l) - Number(r);
        if (op === '*') return Number(l) * Number(r);
        if (op === '/') return Number(l) / Number(r);
      }
    }
    return s;
  }

  // Find lines inside main()
  let startIdx = lines.findIndex((l) => /\bmain\s*\(/.test(l.text));
  if (startIdx === -1) startIdx = 0;

  snapshot(lines[startIdx]?.line || 1, 'Enter main()', `Allocated initial stack frame for main() in ${techId.toUpperCase()}.`);

  function runRange(from, to) {
    for (let i = from; i <= to; i++) {
      const { line, text } = lines[i];
      if (!text || text.startsWith('//') || text === '{' || text === '}' || text.startsWith('#include') || text.startsWith('using ') || text.startsWith('public class')) {
        continue;
      }
      const frame = stackFrames[stackFrames.length - 1];
      frame.line = line;

      // Console print: System.out.println(...) / cout << ... / printf(...)
      if (text.startsWith('System.out.println(')) {
        const inner = text.slice(19, text.lastIndexOf(')'));
        const val = String(evalSimple(inner));
        consoleLogs.push({ level: 'log', text: val, step: steps.length });
        snapshot(line, `println(${val})`, `Printed "${val}" to standard output.`);
        continue;
      }
      if (text.startsWith('cout')) {
        const parts = text.replace(/;$/, '').split('<<').slice(1).map((p) => p.trim()).filter((p) => p !== 'endl');
        const val = parts.map((p) => evalSimple(p)).join('');
        consoleLogs.push({ level: 'log', text: val, step: steps.length });
        snapshot(line, `cout << ${val}`, `Streamed "${val}" to stdout via std::cout.`);
        continue;
      }
      if (text.startsWith('printf(')) {
        const inner = text.slice(7, text.lastIndexOf(')'));
        const args = inner.split(',').map((a) => evalSimple(a));
        let formatted = String(args[0] || '').replace(/\\n/g, '');
        let argIdx = 1;
        formatted = formatted.replace(/%[dfs]/g, () => String(args[argIdx++] ?? ''));
        consoleLogs.push({ level: 'log', text: formatted, step: steps.length });
        snapshot(line, `printf("${formatted}")`, `Formatted and printed "${formatted}" to stdout.`);
        continue;
      }

      // Heap object creation: ClassName var = new ClassName(args); or Type* p = new Type(args);
      const newMatch = text.match(/^(?:[\w<>]+\*?)\s+(\w+)\s*=\s*new\s+(\w+)\(([^)]*)\);$/);
      if (newMatch) {
        const [, varName, clsName, argsRaw] = newMatch;
        const args = argsRaw.trim() ? argsRaw.split(',').map((a) => evalSimple(a)) : [];
        const obj = alloc(clsName, { args });
        frame.locals.set(varName, { type: `${clsName}*`, value: `Ref(${obj.address})`, raw: obj.address, heapRef: obj.address });
        snapshot(line, `new ${clsName}() → ${obj.address}`, `Allocated "${clsName}" object on the Heap at ${obj.address} and stored pointer in stack variable "${varName}".`);
        continue;
      }

      // For loop: for (int i = 0; i < 3; i++) {
      const forMatch = text.match(/^for\s*\(\s*(?:int\s+)?(\w+)\s*=\s*(\d+)\s*;\s*\1\s*(<|<=)\s*(\d+)\s*;\s*\1\+\+\s*\)\s*\{?$/);
      if (forMatch) {
        const [, varName, startStr, op, endStr] = forMatch;
        const startVal = Number(startStr);
        const endVal = Number(endStr);
        let blockEnd = i + 1;
        let depth = text.includes('{') ? 1 : 0;
        while (blockEnd < lines.length && depth > 0) {
          if (lines[blockEnd].text.includes('{')) depth++;
          if (lines[blockEnd].text.includes('}')) depth--;
          if (depth > 0) blockEnd++;
        }
        for (let k = startVal; op === '<' ? k < endVal : k <= endVal; k++) {
          iterGuard++;
          if (iterGuard > 200) break;
          frame.locals.set(varName, { type: 'int', value: k, raw: k });
          snapshot(line, `for ${varName} = ${k}`, `Loop iteration: stack variable "${varName}" = ${k}.`);
          runRange(i + 1, blockEnd - 1);
        }
        i = blockEnd;
        continue;
      }

      // Typed variable declaration: int x = 10; double pi = 3.14; String s = "hi";
      const declMatch = text.match(/^(int|double|float|long|boolean|bool|String|std::string|char)\s+(\w+)\s*=\s*(.+);$/);
      if (declMatch) {
        const [, typeName, varName, rhs] = declMatch;
        const val = evalSimple(rhs);
        frame.locals.set(varName, { type: typeName, value: val, raw: val });
        snapshot(line, `${typeName} ${varName} = ${val}`, `Allocated stack variable "${varName}" (${typeName}) = ${val}.`);
        continue;
      }

      // Reassignment: x = x + 1;
      const assignMatch = text.match(/^(\w+)\s*=\s*(.+);$/);
      if (assignMatch && frame.locals.has(assignMatch[1])) {
        const varName = assignMatch[1];
        const prev = frame.locals.get(varName);
        const val = evalSimple(assignMatch[2]);
        frame.locals.set(varName, { ...prev, value: val, raw: val });
        snapshot(line, `${varName} = ${val}`, `Updated stack variable "${varName}" to ${val}.`);
      }
    }
  }

  runRange(startIdx, lines.length - 1);
  snapshot(lines[lines.length - 1]?.line || 1, 'Exit main()', 'main() returned 0 and popped its stack frame.');
  return { supported: true, steps, error: null };
}
