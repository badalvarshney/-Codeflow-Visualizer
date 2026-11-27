import { parentPort, workerData } from 'node:worker_threads';
import vm from 'node:vm';

const { code, timeoutMs } = workerData;

const logs = [];
const MAX_LOGS = 200;

function formatArg(val, depth = 0) {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') {
    return String(val);
  }
  if (typeof val === 'function') {
    return `[Function: ${val.name || 'anonymous'}]`;
  }
  if (depth > 3) return '[Object]';
  try {
    if (Array.isArray(val)) {
      return `[${val.map((item) => formatArg(item, depth + 1)).join(', ')}]`;
    }
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function pushLog(level, args) {
  if (logs.length >= MAX_LOGS) return;
  logs.push({
    level,
    message: args.map((a) => formatArg(a)).join(' '),
    timestamp: Date.now(),
  });
}

const safeConsole = Object.freeze({
  log: (...args) => pushLog('log', args),
  info: (...args) => pushLog('info', args),
  warn: (...args) => pushLog('warn', args),
  error: (...args) => pushLog('error', args),
});

const sandboxGlobals = {
  console: safeConsole,
  Math,
  Number,
  String,
  Boolean,
  Array,
  Object,
  Date,
  JSON,
  Map,
  Set,
  RegExp,
  Error,
  TypeError,
  RangeError,
  SyntaxError,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  Promise,
  setTimeout: undefined,
  setInterval: undefined,
  fetch: undefined,
  process: undefined,
  require: undefined,
  globalThis: undefined,
};

const context = vm.createContext(sandboxGlobals, {
  codeGeneration: {
    strings: false,
    wasm: false,
  },
});

const startedAt = performance.now();

try {
  const script = new vm.Script(code, { filename: 'user-sandbox.js' });
  const result = script.runInContext(context, { timeout: timeoutMs });
  const durationMs = Math.round((performance.now() - startedAt) * 100) / 100;

  parentPort.postMessage({
    ok: true,
    logs,
    result: result === undefined ? null : formatArg(result),
    durationMs,
  });
} catch (err) {
  const durationMs = Math.round((performance.now() - startedAt) * 100) / 100;
  parentPort.postMessage({
    ok: false,
    logs,
    error: {
      name: err?.name || 'ExecutionError',
      message: err?.message || 'Execution failed inside sandbox',
    },
    durationMs,
  });
}
