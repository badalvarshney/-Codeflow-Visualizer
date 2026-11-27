import { Worker } from 'node:worker_threads';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKER_FILE = path.join(__dirname, 'sandboxWorker.js');

const MAX_CODE_LENGTH = 16_000;
const DEFAULT_TIMEOUT_MS = 1200;

/**
 * Validates JavaScript syntax with Acorn before spawning a sandboxed Worker.
 */
export function validateJavaScriptInput(code) {
  if (typeof code !== 'string' || !code.trim()) {
    return { valid: false, error: 'Code must be a non-empty string.' };
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { valid: false, error: `Code exceeds maximum length of ${MAX_CODE_LENGTH} characters.` };
  }
  try {
    acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script' });
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error: `SyntaxError: ${err.message}`,
      loc: err.loc || null,
    };
  }
}

/**
 * Executes JavaScript code in an isolated Worker thread with strict memory
 * limits, stripped globals, disabled dynamic codegen, and hard timeout kill.
 */
export function runJavaScriptInSandbox(code, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const validation = validateJavaScriptInput(code);
  if (!validation.valid) {
    return Promise.resolve({
      ok: false,
      logs: [],
      error: { name: 'ValidationError', message: validation.error, loc: validation.loc || null },
      durationMs: 0,
    });
  }

  return new Promise((resolve) => {
    let settled = false;
    const worker = new Worker(WORKER_FILE, {
      workerData: { code, timeoutMs },
      resourceLimits: {
        maxOldGenerationSizeMb: 32,
        maxYoungGenerationSizeMb: 16,
        stackSizeMb: 4,
      },
    });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      resolve({
        ok: false,
        logs: [],
        error: {
          name: 'TimeoutError',
          message: `Execution exceeded ${timeoutMs}ms limit and was terminated safely.`,
        },
        durationMs: timeoutMs,
      });
    }, timeoutMs + 250);

    worker.on('message', (payload) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(payload);
    });

    worker.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ok: false,
        logs: [],
        error: { name: 'SandboxError', message: err.message },
        durationMs: 0,
      });
    });

    worker.on('exit', (exitCode) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ok: false,
        logs: [],
        error: {
          name: 'SandboxExit',
          message: `Sandbox worker exited unexpectedly with code ${exitCode}.`,
        },
        durationMs: 0,
      });
    });
  });
}
