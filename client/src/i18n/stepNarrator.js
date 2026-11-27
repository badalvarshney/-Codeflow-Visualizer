import { NARRATOR_LABELS } from './explanations.js';

/**
 * Enriches execution steps across all 14 technologies with clear
 * "Where it came from -> Where it went", "How", and "Why" narration
 * in the user's selected language (English, Hinglish, Hindi, or Español).
 */

const FLOW_TEMPLATES = {
  en: {
    programStart: {
      how: 'Created the Global Execution Context, scanned declarations (hoisting), and pushed the global frame.',
      why: 'Every JS program needs a base scope and hoisted functions/vars before running line 1.',
    },
    programEnd: {
      how: 'Cleared the Global frame and confirmed Microtask & Task queues are empty.',
      why: 'No synchronous code or async callbacks remain for the Event Loop to schedule.',
    },
    declareVar: {
      how: 'Allocated binding "{name}" in the current scope{heapNote}.',
      why: 'The variable is needed in memory so upcoming expressions and functions can read or update it.',
    },
    assignVar: {
      how: 'Resolved the right-hand expression and overwrote "{name}" in its lexical scope/heap.',
      why: 'Program state mutated so subsequent steps observe the new value.',
    },
    callFn: {
      how: 'Paused caller frame, created a fresh Function Execution Context for "{name}", and pushed it onto the Call Stack.',
      why: 'Single-threaded execution must finish the callee completely before resuming the caller.',
    },
    returnFn: {
      how: 'Passed {value} back to the caller and popped "{name}" off the Call Stack.',
      why: 'Local variables of "{name}" are no longer needed on the stack; control resumes at the call site.',
    },
    consoleOut: {
      how: 'Evaluated arguments, formatted values to text, and appended an entry to Console Output.',
      why: 'Emits visible runtime output without altering program control flow.',
    },
    scheduleTimeout: {
      how: 'Handed the callback and {delay}ms timer to Web APIs instead of blocking the Call Stack.',
      why: 'Non-blocking timers let synchronous code finish immediately while waiting in the background.',
    },
    moveMacrotask: {
      how: 'Web API timer finished and enqueued "{name}" into the Task (Macrotask) Queue.',
      why: 'Background APIs cannot interrupt the Call Stack directly; callbacks must wait in a queue.',
    },
    queueMicrotask: {
      how: 'Inserted "{name}" into the high-priority Microtask Queue.',
      why: 'Promises and async continuations run right after the current stack clears, before any macrotask.',
    },
    eventLoopMicro: {
      how: 'Event Loop saw an empty Call Stack and popped "{name}" from the Microtask Queue to execute.',
      why: 'JS always drains the entire Microtask Queue before picking the next setTimeout macrotask.',
    },
    eventLoopMacro: {
      how: 'Event Loop saw both Call Stack and Microtask Queue empty, then moved "{name}" onto the Call Stack.',
      why: 'Scheduled macrotasks execute one per Event Loop tick after all higher-priority microtasks finish.',
    },
    branchTaken: {
      how: 'Evaluated the condition ({result}) and jumped the instruction pointer to the {branch} block.',
      why: 'Conditional branching ensures only code matching the runtime condition executes.',
    },
    loopCheck: {
      how: 'Checked the loop condition ({result}) before entering the next iteration.',
      why: 'Controls repetition so the loop runs while true and exits safely when false.',
    },
    react: {
      how: 'React evaluated the component function, tracked hooks by call index, and built/diffed the Virtual DOM.',
      why: 'Comparing Virtual DOM snapshots lets React patch only changed DOM nodes on re-render.',
    },
    python: {
      how: 'CPython executed the line in the active frame, binding names to objects on the Python heap.',
      why: 'Tracking frames and object IDs shows how variables share references and when frames pop.',
    },
    php: {
      how: 'Zend Engine executed opcodes in request memory, updating $variables, PDO queries, or output buffer.',
      why: 'PHP isolates each HTTP request lifecycle from parse to DB query to response flush.',
    },
    sql: {
      how: 'Database engine processed rows in logical SQL order (FROM → JOIN → WHERE → SELECT → ORDER BY).',
      why: 'Filtering and joining rows before projecting columns minimizes work and explains query behavior.',
    },
    compiled: {
      how: 'Executed the instruction on the stack frame or allocated a dynamic object on the Heap.',
      why: 'Separating stack locals from heap allocations clarifies object lifetimes and memory layout.',
    },
    web: {
      how: 'Browser parser processed HTML tokens into the DOM Tree or scored CSS selectors into CSSOM.',
      why: 'HTML & CSS build visual trees and resolve specificity before the browser paints pixels.',
    },
    node: {
      how: 'V8 executed JS on the main thread while Libuv handled timers, nextTick, and background I/O.',
      why: 'Offloading I/O to Libuv keeps Node’s Event Loop responsive for concurrent requests.',
    },
  },
  hinglish: {
    programStart: {
      how: 'Global Execution Context bana, functions aur var declarations hoist hui, aur global frame Call Stack par push hua.',
      why: 'Line 1 chalane se pehle engine ko base scope aur hoisted declarations memory mein ready karni hoti hain.',
    },
    programEnd: {
      how: 'Global frame Call Stack se pop hua aur Microtask/Task queues verify ki gayin ki sab khaali hai.',
      why: 'Ab koi synchronous code ya async callback bacha nahi hai, isliye Event Loop Idle ho gaya.',
    },
    declareVar: {
      how: 'Current scope mein "{name}" binding banayi gayi{heapNote} aur initial value {value} store hui.',
      why: 'Memory mein variable store karne se aage ki lines aur functions is value ko read/update kar sakte hain.',
    },
    assignVar: {
      how: 'Right side ka expression evaluate karke "{name}" ki purani value ko {value} se replace kiya gaya.',
      why: 'Program ki state update hui taaki aage ke steps mein nayi value use ho sake.',
    },
    callFn: {
      how: 'Caller function ko pause karke "{name}" ka naya frame Call Stack ke top par push kiya gaya.',
      why: 'JavaScript single-threaded hai—pehle andar wala function poora chalega, tabhi caller wapas resume hoga.',
    },
    returnFn: {
      how: 'Value {value} caller ko wapas bheji gayi aur "{name}" ka frame Call Stack se pop (remove) hua.',
      why: 'Function ka kaam khatam ho gaya, isliye uske local variables hata kar control caller line par wapas gaya.',
    },
    consoleOut: {
      how: 'Arguments ko string mein format karke Console Output panel mein print kiya gaya.',
      why: 'Program flow badle bina developer ko current runtime output dikhane ke liye.',
    },
    scheduleTimeout: {
      how: 'Call Stack block kiye bina callback aur {delay}ms timer ko Web APIs ke paas bhej diya gaya.',
      why: 'Taaki bacha hua synchronous code turant chal sake aur timer background mein wait kare.',
    },
    moveMacrotask: {
      how: 'Timer poora hone par Web APIs ne "{name}" callback ko Task (Macrotask) Queue mein daal diya.',
      why: 'Web APIs seedha Call Stack par code nahi chala sakti; callback ko queue mein apni baari ka wait karna padta hai.',
    },
    queueMicrotask: {
      how: '"{name}" ko high-priority Microtask Queue mein rakha gaya.',
      why: 'Promises aur async/await ke callbacks Call Stack khaali hote hi kisi bhi setTimeout se pehle chalte hain.',
    },
    eventLoopMicro: {
      how: 'Event Loop ne dekha Call Stack khaali hai, to turant Microtask Queue se "{name}" ko Stack par bheja.',
      why: 'JS rule ke hisaab se jab tak Microtask Queue poori khaali na ho, koi macrotask (setTimeout) nahi chalta.',
    },
    eventLoopMacro: {
      how: 'Call Stack aur Microtask Queue dono khaali hone par Event Loop ne Task Queue se "{name}" ko Stack par bheja.',
      why: 'Normal async timers/callbacks har tick mein ek-ek karke chalte hain jab priority microtasks khatam ho jayein.',
    },
    branchTaken: {
      how: 'Condition ({result}) check ki gayi aur execution jump karke {branch} block mein chala gaya.',
      why: 'Sirf wahi code block chale jo current runtime condition ko satisfy karta ho.',
    },
    loopCheck: {
      how: 'Agli iteration se pehle loop condition ({result}) evaluate ki gayi.',
      why: 'Repeatation control karne ke liye—jab tak condition true hai loop chalega, false hote hi ruk jayega.',
    },
    react: {
      how: 'React ne component function chalaya, hooks ko index order se read kiya, aur Virtual DOM tree banaya/diff kiya.',
      why: 'Purane aur naye Virtual DOM ko compare karke React sirf badle hue DOM nodes ko update karta hai.',
    },
    python: {
      how: 'CPython VM ne current frame mein line execute ki aur names ko Python heap objects (id) se bind kiya.',
      why: 'Frames aur object IDs dekh kar samajh aata hai ki lists/dicts kaise reference share karte hain.',
    },
    php: {
      how: 'Zend Engine ne request memory mein opcodes chalaye, $variables update kiye, ya DB/output buffer process kiya.',
      why: 'PHP har HTTP request ko parse se DB query aur response flush tak isolated lifecycle mein chalata hai.',
    },
    sql: {
      how: 'Database engine ne query ko logical order (FROM → JOIN → WHERE → SELECT → ORDER BY) mein process kiya.',
      why: 'Pehle tables join aur filter karne se sirf matching rows hi final result set mein aati hain.',
    },
    compiled: {
      how: 'Stack frame par variable update hua ya "new" se Heap memory mein object allocate hua.',
      why: 'Stack locals aur Heap objects ko alag rakhne se memory lifetime aur references clear hote hain.',
    },
    web: {
      how: 'Browser parser ne HTML tags ko DOM Tree mein badla ya CSS selectors ki specificity calculate ki.',
      why: 'Screen par pixels paint karne se pehle browser ko DOM, CSSOM aur cascade order resolve karna hota hai.',
    },
    node: {
      how: 'V8 ne main thread par JS chalayi aur Libuv ne timers, nextTick ya background file I/O handle kiya.',
      why: 'Heavy I/O ko Libuv thread pool par bhejne se Node Event Loop non-blocking rehta hai.',
    },
  },
  es: {
    programStart: { how: 'Se creó el Contexto Global y se elevaron las declaraciones (hoisting).', why: 'El motor prepara el ámbito base antes de ejecutar la línea 1.' },
    programEnd: { how: 'Se vació el marco global y las colas están limpias.', why: 'No quedan tareas síncronas ni asíncronas pendientes.' },
    declareVar: { how: 'Se reservó "{name}" en el ámbito actual con {value}.', why: 'Permite leer o modificar este dato en pasos posteriores.' },
    assignVar: { how: 'Se evaluó la expresión y se actualizó "{name}" a {value}.', why: 'Actualiza el estado del programa.' },
    callFn: { how: 'Se pausó el llamador y se apiló un nuevo marco para "{name}".', why: 'JS ejecuta una función a la vez hasta que retorna.' },
    returnFn: { how: 'Se devolvió {value} y se desapiló "{name}".', why: 'El control regresa a la línea que llamó la función.' },
    consoleOut: { how: 'Se formatearon los argumentos hacia la consola.', why: 'Muestra resultados sin detener el flujo.' },
    scheduleTimeout: { how: 'Se delegó el temporizador ({delay}ms) a Web APIs.', why: 'Evita bloquear el hilo principal.' },
    moveMacrotask: { how: 'Web APIs movió "{name}" a la Cola de Tareas.', why: 'Los callbacks esperan turno hasta que la pila esté vacía.' },
    queueMicrotask: { how: 'Se añadió "{name}" a la Cola de Microtareas.', why: 'Las Promises tienen prioridad antes que setTimeout.' },
    eventLoopMicro: { how: 'El Event Loop vació "{name}" de la Cola de Microtareas.', why: 'Todas las microtareas se ejecutan antes del siguiente macrotask.' },
    eventLoopMacro: { how: 'El Event Loop movió "{name}" desde la Cola de Tareas.', why: 'Se ejecuta una tarea de cola por ciclo cuando no hay microtareas.' },
    branchTaken: { how: 'Se evaluó la condición ({result}) y se tomó la rama {branch}.', why: 'Solo se ejecuta el bloque correspondiente.' },
    loopCheck: { how: 'Se comprobó la condición del bucle ({result}).', why: 'Controla cuándo repetir o salir del bucle.' },
    react: { how: 'React ejecutó el componente y calculó el Virtual DOM.', why: 'Para actualizar solo los nodos cambiados.' },
    python: { how: 'CPython ejecutó la instrucción en el marco activo.', why: 'Muestra referencias y marcos de pila.' },
    php: { how: 'Zend Engine procesó variables, consultas y respuesta.', why: 'Cada petición HTTP sigue su ciclo de vida aislado.' },
    sql: { how: 'El motor evaluó FROM → JOIN → WHERE → SELECT.', why: 'Filtra antes de proyectar columnas.' },
    compiled: { how: 'Actualizó la pila o asignó memoria en el heap.', why: 'Distingue memoria automática de dinámica.' },
    web: { how: 'Analizó etiquetas HTML en DOM o reglas CSS en CSSOM.', why: 'Prepara el árbol visual antes de pintar.' },
    node: { how: 'V8 ejecutó JS mientras Libuv gestionó E/S.', why: 'Mantiene el Event Loop sin bloqueos.' },
  },
};

function interpolate(str, params = {}) {
  return String(str || '').replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : ''));
}

function getLocationLabel(step, techId, lang) {
  const labels = NARRATOR_LABELS[lang] || NARRATOR_LABELS.en;
  if (!step) return labels.start;
  const linePart = `${labels.line} ${step.line || 1}`;
  if (step.callStack && step.callStack.length > 0) {
    const top = step.callStack[step.callStack.length - 1];
    const frameName = top.name === 'Global Execution Context' ? 'Global' : top.name;
    return `${linePart} (${frameName})`;
  }
  if (techId === 'sql' && step.sqlData?.activeStage) {
    return `${linePart} (${step.sqlData.activeStage})`;
  }
  if ((techId === 'html5' || techId === 'css3') && step.webData?.phase) {
    return `${linePart} (${step.webData.phase})`;
  }
  if (techId === 'php' && step.phpData?.activeStage) {
    return `${linePart} (${step.phpData.activeStage})`;
  }
  return linePart;
}

function getTemplateCategory(step, techId) {
  if (step.explanationKey) return step.explanationKey;
  if (techId === 'react') return 'react';
  if (techId === 'nodejs') return 'node';
  if (techId === 'python') return 'python';
  if (techId === 'php') return 'php';
  if (['sql', 'mysql', 'postgresql', 'sqlite'].includes(techId)) return 'sql';
  if (['java', 'c', 'cpp'].includes(techId)) return 'compiled';
  if (['html5', 'css3'].includes(techId)) return 'web';
  return 'assignVar';
}

function localizeNonJsWhat(step, techId, lang) {
  if (lang === 'en') return step.explanation;
  if (lang === 'hinglish') {
    const label = step.label || '';
    if (techId === 'react') return `React step: ${label} — ${step.reactData?.lifecyclePhase || 'Render'}.`;
    if (techId === 'python') return `Python step: ${label} execute hua.`;
    if (techId === 'php') return `PHP (${step.phpData?.activeStage || 'Execution'}): ${label}.`;
    if (['sql', 'mysql', 'postgresql', 'sqlite'].includes(techId)) return `SQL Stage (${step.sqlData?.activeStage || 'Query'}): ${label}.`;
    if (['html5', 'css3'].includes(techId)) return `Browser Parser (${step.webData?.phase || 'Parse'}): ${label}.`;
    if (['java', 'c', 'cpp'].includes(techId)) return `${techId.toUpperCase()} step: ${label}.`;
  }
  return step.explanation;
}

export function enrichStepsWithNarration(steps = [], { techId = 'javascript', explanationLang = 'en' } = {}) {
  const dict = FLOW_TEMPLATES[explanationLang] || FLOW_TEMPLATES.en;
  const labels = NARRATOR_LABELS[explanationLang] || NARRATOR_LABELS.en;

  return steps.map((step, idx) => {
    const prev = idx > 0 ? steps[idx - 1] : null;
    let from = prev ? getLocationLabel(prev, techId, explanationLang) : labels.start;
    let to = getLocationLabel(step, techId, explanationLang);

    // Highlight queue transitions explicitly when Event Loop / Web APIs move tasks
    if (step.explanationKey === 'scheduleTimeout') {
      to = `${to} → Web APIs`;
    } else if (step.explanationKey === 'moveMacrotask') {
      from = 'Web APIs';
      to = 'Task Queue';
    } else if (step.explanationKey === 'queueMicrotask') {
      to = 'Microtask Queue';
    } else if (step.explanationKey === 'eventLoopMicro') {
      from = 'Microtask Queue';
      to = `Call Stack (${step.explanationParams?.name || 'microtask'})`;
    } else if (step.explanationKey === 'eventLoopMacro') {
      from = 'Task Queue';
      to = `Call Stack (${step.explanationParams?.name || 'macrotask'})`;
    } else if (step.explanationKey === 'callFn') {
      to = `Call Stack: ${step.explanationParams?.name || ''}() (L${step.line})`;
    } else if (step.explanationKey === 'returnFn') {
      from = `Call Stack: ${step.explanationParams?.name || ''}()`;
    }

    const cat = getTemplateCategory(step, techId);
    const tpl = dict[cat] || FLOW_TEMPLATES.en[cat] || { how: step.explanation, why: '' };
    const params = { ...(step.explanationParams || {}), heapNote: '' };

    const whatText = step.explanationKey ? step.explanation : localizeNonJsWhat(step, techId, explanationLang);

    return {
      ...step,
      explanation: whatText,
      flow: {
        from,
        to,
        what: whatText,
        how: interpolate(tpl.how, params),
        why: interpolate(tpl.why, params),
      },
    };
  });
}
