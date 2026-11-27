import { runVisualizationTrace } from '../engines/adapterRegistry.js';
import { getTechById } from '../registry/technologies.js';

const EXT_TO_TECH = {
  py: 'python',
  php: 'php',
  sql: 'sql',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  html: 'html5',
  htm: 'html5',
  css: 'css3',
  jsx: 'react',
};

export function detectTechFromFile(filename = '', code = '', currentTechId = 'javascript') {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (ext in EXT_TO_TECH) return EXT_TO_TECH[ext];

  if (['js', 'mjs', 'cjs'].includes(ext)) {
    const looksReact = /\buseState\b|\buseEffect\b|return\s*\(?\s*<[A-Za-z]/.test(code);
    if (looksReact) return 'react';
    const looksNode =
      /\brequire\s*\(|\bmodule\.exports\b|\bprocess\.(env|nextTick|argv)\b|\bexpress\s*\(|\bcreateServer\b|from\s+['"](?:node:)?(?:fs|path|http|os|crypto|express)['"]/.test(
        code
      );
    if (looksNode || currentTechId === 'nodejs') return 'nodejs';
    return 'javascript';
  }

  return currentTechId;
}

/**
 * Inspects a full uploaded or pasted file, validates syntax, summarizes
 * imports/functions/classes, and runs the live execution tracer.
 */
export function analyzeCodeFile({ filename = 'editor-code', code = '', techId = 'javascript', explanationLang = 'en' }) {
  const tech = getTechById(techId);
  const lines = code.split('\n');
  const imports = [];
  const functions = [];
  const classes = [];

  const importRe = /^\s*import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/gm;
  let m;
  while ((m = importRe.exec(code)) !== null) imports.push(m[1]);

  const reqRe = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((m = reqRe.exec(code)) !== null) imports.push(m[1]);

  const fnRe = /\b(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|^\s*def\s+([A-Za-z_]\w*)\s*\(/gm;
  while ((m = fnRe.exec(code)) !== null) functions.push(m[1] || m[2]);

  const clsRe = /\bclass\s+([A-Za-z_$][\w$]*)/g;
  while ((m = clsRe.exec(code)) !== null) classes.push(m[1]);

  const trace = runVisualizationTrace({ techId, code, explanationLang });
  const lastStep = trace.steps?.[trace.steps.length - 1] || null;
  const hasError = Boolean(trace.error);

  return {
    filename,
    techId: tech.id,
    techName: tech.name,
    lineCount: lines.length,
    charCount: code.length,
    status: hasError ? 'error' : trace.steps?.length > 0 ? 'pass' : 'warning',
    syntaxOk: !hasError || trace.error?.name !== 'SyntaxError',
    error: trace.error || null,
    imports: [...new Set(imports)],
    functions: [...new Set(functions)],
    classes: [...new Set(classes)],
    stepsGenerated: trace.steps?.length || 0,
    consoleOutput: lastStep?.console || [],
    trace,
  };
}
