import { getTechById } from '../registry/technologies.js';
import { traceJavaScript } from './js/jsTracer.js';
import { traceNodeJs } from './node/nodeTracer.js';
import { traceReact } from './react/reactTracer.js';
import { tracePython } from './python/pythonTracer.js';
import { tracePhp } from './php/phpTracer.js';
import { traceSql } from './sql/sqlTracer.js';
import { traceCompiledOop } from './compiled/compiledTracer.js';
import { traceHtml5, traceCss3 } from './web/webTracer.js';
import { enrichStepsWithNarration } from '../i18n/stepNarrator.js';

/**
 * Central Execution Adapter Registry.
 * Every technology in TECHNOLOGIES maps to a real working step tracer.
 */
export function runVisualizationTrace({ techId, code, explanationLang = 'en', triggerIndex = 0 }) {
  const tech = getTechById(techId);
  let result;

  switch (tech.adapterId) {
    case 'javascript':
      result = traceJavaScript(code, { explanationLang });
      break;
    case 'nodejs':
      result = traceNodeJs(code, { explanationLang });
      break;
    case 'react':
      result = traceReact(code, { triggerIndex });
      break;
    case 'python':
      result = tracePython(code);
      break;
    case 'php':
      result = tracePhp(code);
      break;
    case 'sql':
      result = traceSql(code);
      break;
    case 'compiled-oop':
      result = traceCompiledOop(code, tech.id);
      break;
    case 'html5':
      result = traceHtml5(code);
      break;
    case 'css3':
      result = traceCss3(code);
      break;
    default:
      return {
        supported: false,
        planned: true,
        tech,
        steps: [],
        error: null,
      };
  }

  return {
    ...result,
    steps: enrichStepsWithNarration(result.steps || [], { techId: tech.id, explanationLang }),
  };
}
