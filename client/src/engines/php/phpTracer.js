/**
 * Real PHP Subset Step-by-Step Request Lifecycle & Execution Tracer.
 * Supports <?php tags, $variables, indexed & associative arrays, functions,
 * foreach/for, echo, and simulated $pdo->query(...) DB calls.
 */
export function tracePhp(code) {
  const rawLines = code.split('\n');
  const lines = rawLines
    .map((txt, idx) => ({ line: idx + 1, text: txt.trim() }))
    .filter((l) => l.text && !l.text.startsWith('<?php') && !l.text.startsWith('?>') && !l.text.startsWith('//') && !l.text.startsWith('#'));

  const vars = new Map();
  const functions = new Map();
  const dbQueries = [];
  const consoleLogs = [];
  const responseChunks = [];
  const steps = [];

  function formatPhp(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') return `"${v}"`;
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (Array.isArray(v)) return `[${v.map(formatPhp).join(', ')}]`;
    if (typeof v === 'object') {
      return `[${Object.entries(v).map(([k, val]) => `"${k}" => ${formatPhp(val)}`).join(', ')}]`;
    }
    return String(v);
  }

  function record(line, stage, label, explanation) {
    const varList = Array.from(vars.entries()).map(([k, v]) => ({
      name: `$${k}`,
      kind: 'php',
      scope: 'Request',
      value: formatPhp(v),
      type: Array.isArray(v) ? 'array' : typeof v === 'object' && v !== null ? 'assoc_array' : typeof v,
    }));

    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      callStack: [{ id: 'php-main', name: 'index.php (PHP-FPM Worker)', type: 'global', line }],
      variables: varList,
      console: consoleLogs.map((c) => ({ ...c })),
      phpData: {
        activeStage: stage,
        stages: ['HTTP Request', 'Zend Engine Parse', 'Opcode Execution', 'Database Query', 'HTTP Response'],
        arraysAndObjects: varList.filter((v) => v.type === 'array' || v.type === 'assoc_array'),
        databaseInteraction: [...dbQueries],
        responseBody: responseChunks.join('\n'),
      },
    });
  }

  function evalPhpExpr(expr) {
    const s = expr.trim().replace(/;$/, '');
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      const raw = s.slice(1, -1);
      if (s.startsWith('"')) {
        return raw.replace(/\$([A-Za-z_]\w*)/g, (_m, n) => String(vars.get(n) ?? ''));
      }
      return raw;
    }
    if (s.startsWith('[') && s.endsWith(']')) {
      const inner = s.slice(1, -1).trim();
      if (!inner) return [];
      const parts = inner.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.some((p) => p.includes('=>'))) {
        const obj = {};
        for (const p of parts) {
          const [k, v] = p.split('=>').map((x) => x.trim());
          obj[String(evalPhpExpr(k))] = evalPhpExpr(v);
        }
        return obj;
      }
      return parts.map(evalPhpExpr);
    }
    if (s.includes('$pdo->query(')) {
      const m = s.match(/\$pdo->query\((.+)\)/);
      const sql = m ? String(evalPhpExpr(m[1])) : 'SELECT * FROM users';
      const rows = [
        { id: 1, name: 'Ada', role: 'Admin' },
        { id: 2, name: 'Linus', role: 'Engineer' },
      ];
      dbQueries.push({ sql, rowsReturned: rows.length, status: 'Executed' });
      return rows;
    }
    if (s.includes('.')) {
      // PHP string concatenation operator `.`
      const parts = s.split(/\s+\.\s+/);
      if (parts.length > 1) return parts.map(evalPhpExpr).join('');
    }
    if (/^\$([A-Za-z_]\w*)$/.test(s)) {
      return vars.get(s.slice(1));
    }
    const idxMatch = s.match(/^\$([A-Za-z_]\w*)\[(.+)\]$/);
    if (idxMatch) {
      const target = vars.get(idxMatch[1]);
      const key = evalPhpExpr(idxMatch[2]);
      return target?.[key];
    }
    if (s.startsWith('count(')) {
      const inner = evalPhpExpr(s.slice(6, -1));
      return Array.isArray(inner) ? inner.length : Object.keys(inner || {}).length;
    }
    for (const op of ['+', '-', '*', '/']) {
      const parts = s.split(` ${op} `);
      if (parts.length === 2) {
        const l = Number(evalPhpExpr(parts[0]));
        const r = Number(evalPhpExpr(parts[1]));
        if (op === '+') return l + r;
        if (op === '-') return l - r;
        if (op === '*') return l * r;
        if (op === '/') return l / r;
      }
    }
    return s;
  }

  record(1, 'HTTP Request', 'Incoming HTTP Request', 'Nginx/Apache forwarded the request to PHP-FPM.');
  record(1, 'Zend Engine Parse', 'Compile Opcodes', 'Zend Engine parsed PHP tokens into executable opcodes.');

  for (let i = 0; i < lines.length; i++) {
    const { line, text } = lines[i];
    if (text.startsWith('function ')) {
      const m = text.match(/^function\s+(\w+)\(([^)]*)\)/);
      if (m) {
        functions.set(m[1], m[2]);
        record(line, 'Opcode Execution', `Define ${m[1]}()`, `Registered PHP function ${m[1]}() in function table.`);
      }
      continue;
    }
    if (text.startsWith('echo ')) {
      const val = evalPhpExpr(text.slice(5));
      const str = typeof val === 'string' ? val : formatPhp(val);
      responseChunks.push(str);
      consoleLogs.push({ level: 'log', text: str, step: steps.length });
      record(line, 'HTTP Response', `echo ${str}`, `Appended "${str}" to the HTTP output buffer.`);
      continue;
    }
    if (text.startsWith('foreach')) {
      const m = text.match(/^foreach\s*\(\s*\$(\w+)\s+as\s+\$(\w+)\s*\)/);
      if (m) {
        const arr = vars.get(m[1]) || [];
        const bodyLines = [];
        let j = i + 1;
        while (j < lines.length && lines[j].text !== '}') {
          bodyLines.push(lines[j]);
          j++;
        }
        const iterable = Array.isArray(arr) ? arr : Object.values(arr);
        for (const item of iterable) {
          vars.set(m[2], item);
          record(line, 'Opcode Execution', `foreach $${m[2]}`, `Loop iteration: $${m[2]} = ${formatPhp(item)}.`);
          for (const bl of bodyLines) {
            if (bl.text.startsWith('echo ')) {
              const out = String(evalPhpExpr(bl.text.slice(5)));
              responseChunks.push(out);
              consoleLogs.push({ level: 'log', text: out, step: steps.length });
              record(bl.line, 'HTTP Response', `echo ${out}`, `Emitted "${out}" inside foreach loop.`);
            }
          }
        }
        i = j;
      }
      continue;
    }
    const assignMatch = text.match(/^\$(\w+)\s*=\s*(.+);$/);
    if (assignMatch) {
      const isDb = assignMatch[2].includes('$pdo->query');
      const val = evalPhpExpr(assignMatch[2]);
      vars.set(assignMatch[1], val);
      record(
        line,
        isDb ? 'Database Query' : 'Opcode Execution',
        `$${assignMatch[1]} = ...`,
        isDb
          ? `Executed SQL query via PDO and stored ${Array.isArray(val) ? val.length : 0} rows in $${assignMatch[1]}.`
          : `Assigned $${assignMatch[1]} = ${formatPhp(val)}.`
      );
    }
  }

  record(lines[lines.length - 1]?.line || 1, 'HTTP Response', 'Send Response', 'PHP-FPM flushed the output buffer and tore down request memory.');
  return { supported: true, steps, error: null };
}
