import assert from 'node:assert/strict';
import { runVisualizationTrace } from '../src/engines/adapterRegistry.js';

// 1. JavaScript Sync + Closure + Heap
const jsClosure = runVisualizationTrace({
  techId: 'javascript',
  code: `
function makeCounter() {
  let count = 0;
  return function inc() {
    count = count + 1;
    return count;
  };
}
const counter = makeCounter();
const a = counter();
const b = counter();
console.log(a, b);
`,
});
assert.equal(jsClosure.supported, true);
assert.equal(jsClosure.error, null);
const jsLast = jsClosure.steps[jsClosure.steps.length - 1];
assert.equal(jsLast.console[0].text, '1 2');

// 2. JavaScript Event Loop: Sync -> Microtask (Promise) -> Macrotask (setTimeout)
const jsAsync = runVisualizationTrace({
  techId: 'javascript',
  code: `
console.log("1: sync start");
setTimeout(function onTimer() {
  console.log("4: macrotask");
}, 0);
Promise.resolve("ok").then(function onMicro(val) {
  console.log("3: microtask " + val);
});
console.log("2: sync end");
`,
});
assert.equal(jsAsync.error, null);
const asyncLogs = jsAsync.steps[jsAsync.steps.length - 1].console.map((c) => c.text);
assert.deepEqual(asyncLogs, ['1: sync start', '2: sync end', '3: microtask ok', '4: macrotask']);

// 3. JavaScript async/await
const jsAwait = runVisualizationTrace({
  techId: 'javascript',
  code: `
async function load() {
  console.log("A");
  const data = await Promise.resolve(99);
  console.log("C", data);
}
load();
console.log("B");
`,
});
assert.equal(jsAwait.error, null);
const awaitLogs = jsAwait.steps[jsAwait.steps.length - 1].console.map((c) => c.text);
assert.deepEqual(awaitLogs, ['A', 'B', 'C 99']);

// 4. React Component & Hooks + Re-render
const reactTrace = runVisualizationTrace({
  techId: 'react',
  code: `
function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {}, [count]);
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
    </div>
  );
}
`,
});
assert.equal(reactTrace.error, null);
assert.ok(reactTrace.steps.some((s) => s.reactData?.lifecyclePhase === 'Re-rendering'));

// 5. Node.js Event Loop & Libuv
const nodeTrace = runVisualizationTrace({
  techId: 'nodejs',
  code: `
const fs = require('fs');
console.log("start");
fs.readFile("users.json", function onRead(err, data) {
  console.log("file ready");
});
process.nextTick(function onTick() {
  console.log("nextTick first");
});
console.log("end");
`,
});
assert.equal(nodeTrace.error, null);
const nodeLogs = nodeTrace.steps[nodeTrace.steps.length - 1].console.map((c) => c.text);
assert.deepEqual(nodeLogs, ['start', 'end', 'nextTick first', 'file ready']);

// 6. Python Object References & Functions
const pyTrace = runVisualizationTrace({
  techId: 'python',
  code: `
nums = [1, 2]
alias = nums
alias.append(3)
def double(n):
    return n * 2
res = double(5)
print(res)
`,
});
assert.equal(pyTrace.error, null);
assert.equal(pyTrace.steps[pyTrace.steps.length - 1].console[0].text, '10');

// 7. PHP Request Lifecycle
const phpTrace = runVisualizationTrace({
  techId: 'php',
  code: `
<?php
$users = $pdo->query("SELECT * FROM users");
foreach ($users as $u) {
  echo "User loaded";
}
`,
});
assert.equal(phpTrace.error, null);
assert.equal(phpTrace.steps[phpTrace.steps.length - 1].phpData.databaseInteraction.length, 1);

// 8. SQL Query Engine
const sqlTrace = runVisualizationTrace({
  techId: 'sql',
  code: `
CREATE TABLE users (id INT, name TEXT, role TEXT);
INSERT INTO users VALUES (1, 'Ada', 'admin'), (2, 'Bob', 'user');
SELECT id, name FROM users WHERE role = 'admin';
`,
});
assert.equal(sqlTrace.error, null);
const lastSql = sqlTrace.steps[sqlTrace.steps.length - 1].sqlData;
assert.equal(lastSql.resultSet.rows.length, 1);
assert.equal(lastSql.resultSet.rows[0].name, 'Ada');

// 9. Compiled OOP (Java)
const javaTrace = runVisualizationTrace({
  techId: 'java',
  code: `
public class Main {
  public static void main(String[] args) {
    int sum = 0;
    for (int i = 1; i <= 3; i++) {
      sum = sum + i;
    }
    System.out.println(sum);
  }
}
`,
});
assert.equal(javaTrace.error, null);
assert.equal(javaTrace.steps[javaTrace.steps.length - 1].console[0].text, '6');

import { TECHNOLOGIES } from '../src/registry/technologies.js';

// 10. All registered technologies are live engines (no non-working planned items)
assert.ok(TECHNOLOGIES.length >= 14);
assert.ok(TECHNOLOGIES.every((t) => t.engineStatus === 'live'));

// 11. HTML5 DOM Tree & CSS3 Specificity engines
const htmlTrace = runVisualizationTrace({
  techId: 'html5',
  code: '<div class="box"><h1>Hello</h1></div>',
});
assert.equal(htmlTrace.supported, true);
assert.equal(htmlTrace.steps[htmlTrace.steps.length - 1].webData.domTree.children[0].tag, 'div');

const cssTrace = runVisualizationTrace({
  techId: 'css3',
  code: '#hero .title { color: blue; }',
});
assert.equal(cssTrace.supported, true);
assert.equal(cssTrace.steps[cssTrace.steps.length - 1].webData.rules[0].specificity, '(1, 1, 0)');

// 11. jsTracer regression checks: serializability, optional chaining, spread, switch, try/finally
const jsReg = runVisualizationTrace({
  techId: 'javascript',
  code: `
const user = { profile: { name: "Ada" } };
const missing = null;
const nums = [4, 9, 2];
let grade = "";
switch (2) {
  case 1: grade = "one"; break;
  case 2: grade = "two"; break;
  default: grade = "other";
}
let letters = "";
for (const ch of "JS") {
  letters += ch;
}
console.log(user?.profile?.name, missing?.x, Math.max(...nums), grade, letters);
`,
});
assert.equal(jsReg.error, null);
assert.equal(jsReg.steps[jsReg.steps.length - 1].console[0].text, 'Ada undefined 9 two JS');

// Verify all trace steps are plain JSON-serializable for Redux Toolkit
assert.doesNotThrow(() => JSON.stringify(jsAsync.steps));

// 12. Multilingual step flow narration (Hinglish & English From -> To, How, Why)
const hinglishTrace = runVisualizationTrace({
  techId: 'javascript',
  explanationLang: 'hinglish',
  code: `
function add(a, b) {
  return a + b;
}
const ans = add(2, 3);
`,
});
const callStep = hinglishTrace.steps.find((s) => s.explanationKey === 'callFn');
assert.ok(callStep);
assert.match(callStep.explanation, /Call Stack/);
assert.ok(callStep.flow.from);
assert.ok(callStep.flow.to.includes('add()'));
assert.ok(callStep.flow.how.length > 0);
assert.ok(callStep.flow.why.length > 0);

// Verify try/finally propagates errors when no catch block exists
const tryFinallyTrace = runVisualizationTrace({
  techId: 'javascript',
  code: `
let cleaned = false;
try {
  throw Error("boom");
} finally {
  cleaned = true;
}
`,
});
assert.ok(tryFinallyTrace.error !== null);

// 13. Full Node.js Express + ES module import + stubbed local module file
import { analyzeCodeFile, detectTechFromFile } from '../src/utils/fileChecker.js';

const fullNodeFile = `
import express from 'express';
const path = require('path');
const customHelper = require('./utils/helper');

const app = express();
app.use(express.json());
app.get('/api/ping', (req, res) => {
  res.json({ ok: true, dir: path.basename(__dirname) });
});
app.listen(4000, () => {
  console.log('Server started on 4000');
});
`;
assert.equal(detectTechFromFile('server.js', fullNodeFile, 'javascript'), 'nodejs');
const nodeReport = analyzeCodeFile({ filename: 'server.js', code: fullNodeFile, techId: 'nodejs' });
assert.equal(nodeReport.status, 'pass');
assert.equal(nodeReport.error, null);
assert.ok(nodeReport.imports.includes('express'));
assert.ok(nodeReport.stepsGenerated >= 5);

// 14. Full React .jsx file with multi-line imports, export default, and JSX inside props
const fullReactFile = `
import React from 'react';
import {
  Button,
  Tooltip,
} from 'antd';
import { Compass } from 'lucide-react';

export default function NavBar({ title }) {
  const [open, setOpen] = useState(false);
  return (
    <header>
      <Tooltip title="Explore">
        <Button icon={<Compass size={14} />} onClick={() => setOpen(true)}>
          {title}
        </Button>
      </Tooltip>
    </header>
  );
}
`;
assert.equal(detectTechFromFile('NavBar.jsx', fullReactFile, 'javascript'), 'react');
const reactReport = analyzeCodeFile({ filename: 'NavBar.jsx', code: fullReactFile, techId: 'react' });
assert.equal(reactReport.status, 'pass');
assert.equal(reactReport.error, null);
assert.ok(reactReport.imports.includes('antd'));
assert.ok(reactReport.stepsGenerated >= 3);

console.log('All 14 execution engine & adapter tests passed.');
