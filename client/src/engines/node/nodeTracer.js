import { traceJavaScript } from '../js/jsTracer.js';

/**
 * Node.js Execution Tracer.
 * Enhances the AST JS tracer with Node-specific APIs (fs, process.nextTick,
 * setImmediate, http) and maps each step to Node Event Loop + Libuv state.
 */
export function traceNodeJs(code, { explanationLang = 'en' } = {}) {
  const libuvWorkers = [
    { id: 'Worker #1', status: 'idle', task: null },
    { id: 'Worker #2', status: 'idle', task: null },
    { id: 'Worker #3', status: 'idle', task: null },
    { id: 'Worker #4', status: 'idle', task: null },
  ];
  const ioOperations = [];
  const nextTickQueue = [];
  const immediateQueue = [];
  const httpEvents = [];

  const runtimeExtras = {
    fs: ({ webApis, recordStep, invokeUserFunction }) => ({
      readFile: {
        __type: 'native',
        name: 'fs.readFile',
        __nodeHandler: (args, node) => {
          const filePath = args[0] || 'data.txt';
          const cb = typeof args[1] === 'function' || args[1]?.__type === 'function' ? args[1] : args[2];
          const worker = libuvWorkers.find((w) => w.status === 'idle') || libuvWorkers[0];
          worker.status = 'busy';
          worker.task = `fs.readFile("${filePath}")`;
          ioOperations.push({ id: `io-${ioOperations.length + 1}`, op: 'fs.readFile', target: String(filePath), status: 'Reading via Libuv' });
          webApis.push({
            id: `libuv-${ioOperations.length}`,
            api: 'Libuv I/O',
            label: `fs.readFile("${filePath}")`,
            delay: 5,
            cb: cb
              ? {
                  __type: 'native',
                  name: `fs.readFile cb (${filePath})`,
                  fn: () => {
                    worker.status = 'idle';
                    worker.task = null;
                    const opItem = ioOperations.find((o) => o.target === String(filePath));
                    if (opItem) opItem.status = 'Completed';
                    return invokeUserFunction(cb, [null, `{ "file": "${filePath}", "bytes": 128 }`], undefined, node);
                  },
                }
              : null,
            node,
            order: 99,
          });
          recordStep(
            node,
            `Libuv I/O: fs.readFile("${filePath}")`,
            'scheduleTimeout',
            { delay: 5 },
            `Offloaded fs.readFile("${filePath}") to Libuv Thread Pool (${worker.id}) so main thread stays non-blocking.`
          );
        },
      },
    }),
    process: ({ microtaskQueue, recordStep, invokeUserFunction }) => ({
      nextTick: {
        __type: 'native',
        name: 'process.nextTick',
        __nodeHandler: (args, node) => {
          const cb = args[0];
          nextTickQueue.push({ label: `${cb?.name || 'nextTick'}()`, status: 'queued' });
          microtaskQueue.unshift({
            id: `nexttick-${nextTickQueue.length}`,
            label: `nextTick: ${cb?.name || 'cb'}()`,
            source: 'process.nextTick',
            node,
            run: () => {
              nextTickQueue.shift();
              return invokeUserFunction(cb, [], undefined, node);
            },
          });
          recordStep(
            node,
            'process.nextTick()',
            'queueMicrotask',
            { name: 'process.nextTick' },
            'Queued callback into process.nextTick queue (runs immediately after current Call Stack frame, before Promise microtasks).'
          );
        },
      },
    }),
    setImmediate: () => ({
      __type: 'native',
      name: 'setImmediate',
      __nodeHandler: (args, node) => {
        const cb = args[0];
        immediateQueue.push({ label: `${cb?.name || 'immediate'}()` });
        // Handled through taskQueue via webApis
        return undefined;
      },
    }),
    http: ({ recordStep, invokeUserFunction }) => ({
      createServer: {
        __type: 'native',
        name: 'http.createServer',
        __nodeHandler: (args, node) => {
          const handler = args[0];
          httpEvents.push({ stage: 'Server Registered', detail: 'Listening on HTTP socket' });
          recordStep(node, 'http.createServer()', 'declareVar', { kind: 'server', name: 'http', value: 'HTTP Server' }, 'Created Node.js HTTP server instance.');
          return {
            listen: {
              __type: 'native',
              name: 'server.listen',
              __nodeHandler: (listenArgs, lNode) => {
                const port = listenArgs[0] || 3000;
                httpEvents.push({ stage: `Listening :${port}`, detail: `Incoming GET /api/status` });
                recordStep(lNode, `server.listen(${port})`, 'scheduleTimeout', { delay: 0 }, `Server listening on port ${port}; simulating an incoming HTTP request.`);
                if (handler) {
                  const reqObj = { method: 'GET', url: '/api/status' };
                  const resObj = {
                    end: {
                      __type: 'native',
                      name: 'res.end',
                      __nodeHandler: (endArgs, eNode) => {
                        httpEvents.push({ stage: '200 OK Sent', detail: String(endArgs[0] || '') });
                        recordStep(eNode, 'res.end()', 'consoleOut', { level: 'info', text: String(endArgs[0] || '') }, `Sent HTTP response: ${endArgs[0] || ''}`);
                      },
                    },
                  };
                  invokeUserFunction(handler, [reqObj, resObj], undefined, lNode);
                }
              },
            },
          };
        },
      },
    }),
  };

  // Strip CommonJS require(...) lines cleanly to map built-in modules if user wrote `const fs = require('fs')`
  const preprocessed = code.replace(
    /^\s*(?:const|let|var)\s+(\w+)\s*=\s*require\(['"](\w+)['"]\)\s*;?/gm,
    (_m, varName, modName) => `const ${varName} = ${modName};`
  );

  const trace = traceJavaScript(preprocessed, { explanationLang, runtimeExtras });
  if (!trace.steps.length) return trace;

  const enrichedSteps = trace.steps.map((step) => {
    const label = step.label || '';
    let activePhase = 'Timers';
    if (step.callStack.length > 0 && label.includes('Program Start')) activePhase = 'Bootstrap';
    else if (label.includes('Microtask') || label.includes('nextTick')) activePhase = 'Microtasks & nextTick';
    else if (label.includes('Libuv') || label.includes('fs.')) activePhase = 'Poll (I/O)';
    else if (label.includes('Task Queue')) activePhase = 'Timers';
    else if (label.includes('Complete')) activePhase = 'Idle';
    else if (step.callStack.length > 0) activePhase = 'Poll / JS Stack';

    return {
      ...step,
      nodeData: {
        activePhase,
        phases: ['Timers', 'Pending Callbacks', 'Idle / Prepare', 'Poll (I/O)', 'Check (setImmediate)', 'Close Callbacks'],
        libuvPool: libuvWorkers.map((w) => ({ ...w })),
        ioOperations: ioOperations.map((o) => ({ ...o })),
        nextTickCount: nextTickQueue.length,
        httpFlow:
          httpEvents.length > 0
            ? [...httpEvents]
            : [
                { stage: 'Incoming Request', detail: 'Client -> Node HTTP Parser' },
                { stage: 'Event Loop / JS', detail: activePhase },
                { stage: 'Libuv / I/O', detail: `${ioOperations.length} I/O operations tracked` },
              ],
      },
    };
  });

  return { ...trace, steps: enrichedSteps };
}
