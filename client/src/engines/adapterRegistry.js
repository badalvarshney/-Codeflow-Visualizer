import { getTechById } from '../registry/technologies.js';
import { traceJavaScript } from './js/jsTracer.js';
import { traceNodeJs } from './node/nodeTracer.js';
import { traceReact } from './react/reactTracer.js';
import { tracePython } from './python/pythonTracer.js';
import { tracePhp } from './php/phpTracer.js';
import { traceSql } from './sql/sqlTracer.js';
import { traceCompiledOop } from './compiled/compiledTracer.js';
import { traceHtml5, traceCss3 } from './web/webTracer.js';

/**
 * Central Execution Adapter Registry.
 * Every technology in TECHNOLOGIES maps to a real working step tracer.
 */
export function runVisualizationTrace({ techId, code, explanationLang = 'en', triggerIndex = 0 }) {
  const tech = getTechById(techId);

  switch (tech.adapterId) {
    case 'javascript':
      return traceJavaScript(code, { explanationLang });
    case 'nodejs':
      return traceNodeJs(code, { explanationLang });
    case 'react':
      return traceReact(code, { triggerIndex });
    case 'python':
      return tracePython(code);
    case 'php':
      return tracePhp(code);
    case 'sql':
      return traceSql(code);
    case 'compiled-oop':
      return traceCompiledOop(code, tech.id);
    case 'html5':
      return traceHtml5(code);
    case 'css3':
      return traceCss3(code);
    default:
      return {
        supported: false,
        planned: true,
        tech,
        steps: [],
        error: null,
      };
  }
}
