/**
 * Multilingual explanation dictionary & UI labels for CodeFlow Visualizer.
 * Supports English (en), Hinglish (hinglish), Hindi (hi), and Español (es).
 */

export const SUPPORTED_EXPLANATION_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'hinglish', label: 'Hinglish' },
  { id: 'es', label: 'Español' },
];

export const NARRATOR_LABELS = {
  en: { path: 'Flow', how: 'How', why: 'Why', start: 'Program Start', line: 'Line' },
  hinglish: { path: 'Kaha se Kaha', how: 'Kese', why: 'Kyu', start: 'Program Start', line: 'Line' },
  es: { path: 'Flujo', how: 'Cómo', why: 'Por qué', start: 'Inicio', line: 'Línea' },
};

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
  hinglish: {
    programStart: 'Execution shuru hua: Global Execution Context bana aur function/var declarations hoist hue.',
    programEnd: 'Execution complete: Call Stack aur saari queues ab khaali hain.',
    declareVar: '{kind} variable "{name}" declare hua aur initial value {value} set hui.',
    assignVar: 'Variable "{name}" ki value update hokar {value} ho gayi.',
    callFn: 'Function "{name}({args})" call hua: Call Stack par ek naya Function Execution Context push hua.',
    returnFn: 'Function "{name}" ne {value} return kiya aur uska frame Call Stack se pop (hat) gaya.',
    consoleOut: 'Console ({level}) par output print hua: {text}.',
    scheduleTimeout: 'setTimeout callback ko Web APIs mein register kiya gaya ({delay}ms timer).',
    moveMacrotask: 'Timer complete hua: Web APIs ne callback "{name}" ko Task (Macrotask) Queue mein bhej diya.',
    queueMicrotask: 'Promise/Microtask "{name}" ko priority Microtask Queue mein add kiya gaya.',
    eventLoopMicro: 'Event Loop: Call Stack khaali hai — pehle Microtask Queue se "{name}" ko Call Stack par bheja ja raha hai.',
    eventLoopMacro: 'Event Loop: Microtask Queue khaali hai — ab Task Queue se "{name}" ko Call Stack par laaya ja raha hai.',
    branchTaken: 'Condition ({cond}) check hokar {result} aayi: ab {branch} branch chalegi.',
    loopCheck: 'Loop condition ({cond}) {result} evaluate hui — loop body chal rahi hai.',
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
