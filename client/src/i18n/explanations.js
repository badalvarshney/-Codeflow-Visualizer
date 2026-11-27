/**
 * Multilingual-ready explanation dictionary.
 * Execution engines emit structured keys or readable fallback templates so
 * additional locales (es, hi, fr, etc.) can translate step explanations cleanly.
 */

export const SUPPORTED_EXPLANATION_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español (Preview)' },
];

const MESSAGES = {
  en: {
    programStart: 'Execution started: Created the Global Execution Context and hoisted declarations.',
    programEnd: 'Execution complete: Call Stack is empty and all queues are drained.',
    declareVar: 'Declared {kind} "{name}" initialized to {value}.',
    assignVar: 'Updated "{name}" to {value}.',
    callFn: 'Called function "{name}({args})": pushed a new Function Execution Context onto the Call Stack.',
    returnFn: 'Function "{name}" returned {value} and popped its frame from the Call Stack.',
    consoleOut: 'Logged output to Console ({level}): {text}.',
    scheduleTimeout: 'Registered setTimeout callback with Web APIs ({delay}ms timer).',
    moveMacrotask: 'Timer finished: Web APIs moved callback "{name}" into the Task (Macrotask) Queue.',
    queueMicrotask: 'Enqueued Promise/Microtask "{name}" into the Microtask Queue.',
    eventLoopMicro: 'Event Loop: Call Stack is empty — draining Microtask Queue ("{name}") before next macrotask.',
    eventLoopMacro: 'Event Loop: Microtask Queue is empty — dequeuing "{name}" from Task Queue onto Call Stack.',
    branchTaken: 'Evaluated condition ({cond}) as {result}: taking the {branch} branch.',
    loopCheck: 'Loop condition ({cond}) evaluated to {result}.',
  },
  es: {
    programStart: 'Ejecución iniciada: se creó el Contexto de Ejecución Global.',
    programEnd: 'Ejecución completada: la Pila de Llamadas y las colas están vacías.',
    declareVar: 'Se declaró {kind} "{name}" con valor {value}.',
    assignVar: 'Se actualizó "{name}" a {value}.',
    callFn: 'Se llamó a la función "{name}({args})": se añadió un marco a la Pila de Llamadas.',
    returnFn: 'La función "{name}" devolvió {value} y salió de la Pila de Llamadas.',
    consoleOut: 'Salida en Consola ({level}): {text}.',
    scheduleTimeout: 'Se registró setTimeout en Web APIs ({delay}ms).',
    moveMacrotask: 'Temporizador listo: Web APIs movió "{name}" a la Cola de Tareas.',
    queueMicrotask: 'Se encoló la microtarea/Promise "{name}" en la Cola de Microtareas.',
    eventLoopMicro: 'Event Loop: Pila vacía — ejecutando microtarea "{name}".',
    eventLoopMacro: 'Event Loop: Microtareas vacías — moviendo "{name}" de la Cola de Tareas a la Pila.',
    branchTaken: 'Condición ({cond}) evaluada como {result}: rama {branch}.',
    loopCheck: 'Condición de bucle ({cond}) evaluada como {result}.',
  },
};

export function formatExplanation(lang = 'en', key, params = {}, fallback = '') {
  const dict = MESSAGES[lang] || MESSAGES.en;
  const template = dict[key] || MESSAGES.en[key] || fallback;
  return template.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : ''));
}
