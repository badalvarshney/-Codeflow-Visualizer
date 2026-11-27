/**
 * Real In-Memory SQL Execution Engine & Step-by-Step Query Plan Visualizer.
 * Parses CREATE TABLE, INSERT INTO, and SELECT (with JOIN, WHERE, ORDER BY, LIMIT)
 * and records every logical query execution phase.
 */

function parseValueToken(raw) {
  const s = raw.trim();
  if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
    return s.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s.toUpperCase() === 'TRUE') return true;
  if (s.toUpperCase() === 'FALSE') return false;
  if (s.toUpperCase() === 'NULL') return null;
  return s;
}

export function traceSql(code) {
  const statements = [];
  const rawLines = code.split('\n');
  let buffer = '';
  let startLine = 1;

  rawLines.forEach((line, idx) => {
    const clean = line.replace(/--.*$/, '');
    if (!buffer.trim() && clean.trim()) startLine = idx + 1;
    buffer += (buffer ? ' ' : '') + clean;
    if (buffer.includes(';')) {
      const parts = buffer.split(';');
      for (let i = 0; i < parts.length - 1; i++) {
        if (parts[i].trim()) statements.push({ sql: parts[i].trim(), line: startLine });
      }
      buffer = parts[parts.length - 1];
      startLine = idx + 1;
    }
  });
  if (buffer.trim()) statements.push({ sql: buffer.trim(), line: startLine });

  const tables = new Map();
  const steps = [];
  const consoleLogs = [];

  function snapshotTables(highlightTable = null, matchedIds = null) {
    return Array.from(tables.values()).map((t) => ({
      name: t.name,
      columns: t.columns,
      rows: t.rows,
      highlighted: t.name === highlightTable,
      matchedRowIndices: t.name === highlightTable ? matchedIds : null,
    }));
  }

  function pushSqlStep(line, label, activeStage, queryPlan, joinsAndFilters, resultSet, explanation, highlightTable = null, matchedIds = null) {
    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      console: consoleLogs.map((c) => ({ ...c })),
      sqlData: {
        activeStage,
        stages: ['FROM', 'JOIN', 'WHERE', 'SELECT', 'ORDER BY', 'LIMIT'],
        queryPlan,
        tables: snapshotTables(highlightTable, matchedIds),
        joinsAndFilters,
        resultSet,
      },
    });
  }

  let error = null;

  try {
    for (const stmt of statements) {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      const upper = sql.toUpperCase();

      if (upper.startsWith('CREATE TABLE')) {
        const m = sql.match(/^CREATE TABLE\s+(\w+)\s*\((.+)\)$/i);
        if (!m) throw new Error(`Invalid CREATE TABLE syntax near line ${stmt.line}`);
        const name = m[1];
        const cols = m[2].split(',').map((c) => c.trim().split(/\s+/)[0]);
        tables.set(name, { name, columns: cols, rows: [] });
        consoleLogs.push({ level: 'info', text: `Created table "${name}" (${cols.join(', ')})`, step: steps.length });
        pushSqlStep(
          stmt.line,
          `CREATE TABLE ${name}`,
          'Schema',
          [{ op: 'DDL Create Table', target: name, detail: `Columns: ${cols.join(', ')}` }],
          null,
          null,
          `Created table "${name}" with columns: ${cols.join(', ')}.`,
          name
        );
        continue;
      }

      if (upper.startsWith('INSERT INTO')) {
        const m = sql.match(/^INSERT INTO\s+(\w+)\s*(?:\(([^)]+)\))?\s*VALUES\s*(.+)$/i);
        if (!m) throw new Error(`Invalid INSERT INTO syntax near line ${stmt.line}`);
        const tbl = tables.get(m[1]);
        if (!tbl) throw new Error(`Table "${m[1]}" does not exist.`);
        const cols = m[2] ? m[2].split(',').map((c) => c.trim()) : tbl.columns;
        const tupleMatches = [...m[3].matchAll(/\(([^)]+)\)/g)];
        for (const tm of tupleMatches) {
          const vals = tm[1].split(',').map(parseValueToken);
          const row = {};
          cols.forEach((c, idx) => { row[c] = vals[idx] ?? null; });
          tbl.rows.push(row);
        }
        consoleLogs.push({ level: 'info', text: `Inserted ${tupleMatches.length} row(s) into "${tbl.name}"`, step: steps.length });
        pushSqlStep(
          stmt.line,
          `INSERT INTO ${tbl.name}`,
          'Insert',
          [{ op: 'Insert Rows', target: tbl.name, detail: `${tupleMatches.length} row(s) appended` }],
          null,
          null,
          `Inserted ${tupleMatches.length} row(s) into table "${tbl.name}".`,
          tbl.name
        );
        continue;
      }

      if (upper.startsWith('SELECT')) {
        const selectMatch = sql.match(
          /^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?(?:\s+(INNER|LEFT)?\s*JOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+([^\s]+)\s*=\s*([^\s]+))?(?:\s+WHERE\s+(.+?))?(?:\s+ORDER BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i
        );
        if (!selectMatch) throw new Error(`Unsupported or invalid SELECT syntax near line ${stmt.line}`);

        const [, selectColsRaw, baseName, baseAliasRaw, joinTypeRaw, joinTableName, joinAliasRaw, onLeft, onRight, whereClause, orderByRaw, limitRaw] = selectMatch;
        const baseTbl = tables.get(baseName);
        if (!baseTbl) throw new Error(`Table "${baseName}" not found.`);
        const baseAlias = baseAliasRaw || baseName;

        // 1. FROM
        let workingRows = baseTbl.rows.map((r, idx) => {
          const prefixed = {};
          for (const [k, v] of Object.entries(r)) {
            prefixed[k] = v;
            prefixed[`${baseAlias}.${k}`] = v;
            prefixed[`${baseName}.${k}`] = v;
          }
          return { __baseIdx: idx, data: prefixed };
        });

        const plan = [{ op: 'Seq Scan', target: baseName, detail: `Scanned ${workingRows.length} rows` }];
        pushSqlStep(
          stmt.line,
          `FROM ${baseName}`,
          'FROM',
          [...plan],
          { stage: 'FROM', baseTable: baseName, rowCount: workingRows.length },
          null,
          `Step 1 (FROM): Loaded ${workingRows.length} rows from "${baseName}".`,
          baseName
        );

        // 2. JOIN
        if (joinTableName) {
          const joinTbl = tables.get(joinTableName);
          if (!joinTbl) throw new Error(`Joined table "${joinTableName}" not found.`);
          const joinAlias = joinAliasRaw || joinTableName;
          const isLeft = (joinTypeRaw || '').toUpperCase() === 'LEFT';
          const joined = [];

          for (const leftRow of workingRows) {
            let matched = false;
            for (const rightRaw of joinTbl.rows) {
              const rightPrefixed = {};
              for (const [k, v] of Object.entries(rightRaw)) {
                rightPrefixed[`${joinAlias}.${k}`] = v;
                rightPrefixed[`${joinTableName}.${k}`] = v;
                if (!(k in leftRow.data)) rightPrefixed[k] = v;
              }
              const merged = { ...leftRow.data, ...rightPrefixed };
              if (merged[onLeft] === merged[onRight]) {
                matched = true;
                joined.push({ __baseIdx: leftRow.__baseIdx, data: merged });
              }
            }
            if (isLeft && !matched) {
              joined.push({ __baseIdx: leftRow.__baseIdx, data: { ...leftRow.data } });
            }
          }
          workingRows = joined;
          plan.push({ op: `${isLeft ? 'Left' : 'Inner'} Hash Join`, target: joinTableName, detail: `ON ${onLeft} = ${onRight} → ${workingRows.length} rows` });
          pushSqlStep(
            stmt.line,
            `${isLeft ? 'LEFT' : 'INNER'} JOIN ${joinTableName}`,
            'JOIN',
            [...plan],
            { stage: 'JOIN', condition: `${onLeft} = ${onRight}`, matchedRows: workingRows.length },
            null,
            `Step 2 (JOIN): Matched "${baseName}" with "${joinTableName}" on ${onLeft} = ${onRight}, producing ${workingRows.length} combined row(s).`,
            joinTableName
          );
        }

        // 3. WHERE
        if (whereClause) {
          const condMatch = whereClause.trim().match(/^([A-Za-z0-9_.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
          if (!condMatch) throw new Error(`Unsupported WHERE expression: ${whereClause}`);
          const [, colName, op, rhsRaw] = condMatch;
          const rhs = parseValueToken(rhsRaw);
          const matchedIndices = [];
          workingRows = workingRows.filter((row) => {
            const lhs = row.data[colName];
            let pass = false;
            if (op === '=') pass = lhs === rhs;
            else if (op === '!=' || op === '<>') pass = lhs !== rhs;
            else if (op === '>') pass = lhs > rhs;
            else if (op === '<') pass = lhs < rhs;
            else if (op === '>=') pass = lhs >= rhs;
            else if (op === '<=') pass = lhs <= rhs;
            if (pass) matchedIndices.push(row.__baseIdx);
            return pass;
          });
          plan.push({ op: 'Filter (WHERE)', target: whereClause, detail: `${workingRows.length} row(s) passed` });
          pushSqlStep(
            stmt.line,
            `WHERE ${whereClause}`,
            'WHERE',
            [...plan],
            { stage: 'WHERE', predicate: whereClause, passedRows: workingRows.length },
            null,
            `Step 3 (WHERE): Filtered rows using "${whereClause}" — ${workingRows.length} row(s) matched.`,
            baseName,
            matchedIndices
          );
        }

        // 4. ORDER BY
        if (orderByRaw) {
          const [sortCol, dirRaw] = orderByRaw.trim().split(/\s+/);
          const desc = (dirRaw || '').toUpperCase() === 'DESC';
          workingRows.sort((a, b) => {
            const av = a.data[sortCol];
            const bv = b.data[sortCol];
            if (av === bv) return 0;
            return (av > bv ? 1 : -1) * (desc ? -1 : 1);
          });
          plan.push({ op: 'Sort', target: orderByRaw, detail: desc ? 'Descending' : 'Ascending' });
          pushSqlStep(
            stmt.line,
            `ORDER BY ${orderByRaw}`,
            'ORDER BY',
            [...plan],
            { stage: 'ORDER BY', sort: orderByRaw },
            null,
            `Step 4 (ORDER BY): Sorted ${workingRows.length} row(s) by ${orderByRaw}.`
          );
        }

        // 5. LIMIT
        if (limitRaw) {
          const lim = Number(limitRaw);
          workingRows = workingRows.slice(0, lim);
          plan.push({ op: 'Limit', target: `LIMIT ${lim}`, detail: `Capped to ${workingRows.length} row(s)` });
        }

        // 6. SELECT projection
        let resultColumns = [];
        let resultRows = [];
        if (selectColsRaw.trim() === '*') {
          resultColumns = baseTbl.columns;
          resultRows = workingRows.map((r) => {
            const out = {};
            resultColumns.forEach((c) => { out[c] = r.data[c]; });
            return out;
          });
        } else {
          const cols = selectColsRaw.split(',').map((c) => c.trim());
          resultColumns = cols.map((c) => {
            const aliasMatch = c.match(/^(.+?)\s+AS\s+(\w+)$/i);
            return aliasMatch ? aliasMatch[2] : c;
          });
          resultRows = workingRows.map((r) => {
            const out = {};
            cols.forEach((c, idx) => {
              const aliasMatch = c.match(/^(.+?)\s+AS\s+(\w+)$/i);
              const src = aliasMatch ? aliasMatch[1].trim() : c;
              out[resultColumns[idx]] = r.data[src];
            });
            return out;
          });
        }

        plan.push({ op: 'Project (SELECT)', target: resultColumns.join(', '), detail: `Returned ${resultRows.length} row(s)` });
        consoleLogs.push({ level: 'log', text: `Query returned ${resultRows.length} row(s).`, step: steps.length });
        pushSqlStep(
          stmt.line,
          `SELECT Result (${resultRows.length} rows)`,
          'SELECT',
          [...plan],
          { stage: 'SELECT', columns: resultColumns },
          { columns: resultColumns, rows: resultRows },
          `Step 5 (SELECT): Projected columns [${resultColumns.join(', ')}] and produced the final ${resultRows.length}-row result set.`
        );
      }
    }
  } catch (err) {
    error = { name: 'SQLError', message: err.message, line: 1 };
    consoleLogs.push({ level: 'error', text: err.message, step: steps.length });
  }

  return { supported: true, steps, error };
}
