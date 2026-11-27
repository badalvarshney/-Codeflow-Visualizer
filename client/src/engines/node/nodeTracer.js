import { traceJavaScript } from '../js/jsTracer.js';

/**
 * Node.js Execution Tracer.
 * Supports CommonJS require(...) & ES module imports for fs, path, os, http,
 * express, process, __dirname/__filename, module.exports, and safe stubs for
 * external/local packages so full Node.js files trace cleanly without crashing.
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
  const moduleExportsBag = { exports: {} };

  function makeSafeStub(label) {
    const stubFn = {
      __type: 'native',
      __isStub: true,
      name: label,
      fn: () => makeSafeStub(`${label}()`),
    };
    return new Proxy(stubFn, {
      get(target, prop) {
        if (typeof prop === 'symbol') return undefined;
        if (prop in target) return target[prop];
        if (prop === 'toString' || prop === 'valueOf') return () => `[Stub: ${label}]`;
        if (prop === 'then' || prop === '__heapId' || prop === '__type' || prop === '__nodeHandler') return undefined;
        return makeSafeStub(`${label}.${String(prop)}`);
      },
    });
  }

  function buildModuleRegistry(ctx) {
    const { recordStep, invokeUserFunction, webApis, microtaskQueue, createPromiseObj, consoleLogs } = ctx;

    const fsModule = {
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
      readFileSync: {
        __type: 'native',
        name: 'fs.readFileSync',
        fn: (filePath = 'data.txt') => {
          ioOperations.push({ id: `io-${ioOperations.length + 1}`, op: 'fs.readFileSync', target: String(filePath), status: 'Sync Read' });
          return `{ "file": "${filePath}", "sync": true }`;
        },
      },
      writeFile: {
        __type: 'native',
        name: 'fs.writeFile',
        fn: (filePath = 'out.txt', _data, cb) => {
          ioOperations.push({ id: `io-${ioOperations.length + 1}`, op: 'fs.writeFile', target: String(filePath), status: 'Written' });
          if (cb) invokeUserFunction(cb, [null], undefined, null);
        },
      },
      promises: {
        readFile: {
          __type: 'native',
          name: 'fs.promises.readFile',
          fn: (filePath = 'data.txt') => {
            ioOperations.push({ id: `io-${ioOperations.length + 1}`, op: 'fs.promises.readFile', target: String(filePath), status: 'Promise Resolved' });
            return createPromiseObj('fulfilled', `{ "file": "${filePath}", "bytes": 128 }`);
          },
        },
      },
    };

    const pathModule = {
      join: { __type: 'native', name: 'path.join', fn: (...parts) => parts.filter(Boolean).join('/').replace(/\/+/g, '/') },
      resolve: { __type: 'native', name: 'path.resolve', fn: (...parts) => `/app/${parts.filter(Boolean).join('/')}`.replace(/\/+/g, '/') },
      basename: { __type: 'native', name: 'path.basename', fn: (p = '') => String(p).split('/').pop() || '' },
      dirname: { __type: 'native', name: 'path.dirname', fn: (p = '') => String(p).split('/').slice(0, -1).join('/') || '.' },
      extname: {
        __type: 'native',
        name: 'path.extname',
        fn: (p = '') => {
          const base = String(p).split('/').pop() || '';
          const i = base.lastIndexOf('.');
          return i > 0 ? base.slice(i) : '';
        },
      },
    };

    const osModule = {
      platform: { __type: 'native', name: 'os.platform', fn: () => 'linux' },
      arch: { __type: 'native', name: 'os.arch', fn: () => 'x64' },
      homedir: { __type: 'native', name: 'os.homedir', fn: () => '/home/node' },
    };

    const httpModule = {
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
                const listenCb = typeof listenArgs[1] === 'object' && listenArgs[1]?.__type === 'function' ? listenArgs[1] : null;
                httpEvents.push({ stage: `Listening :${port}`, detail: 'Incoming GET /api/status' });
                recordStep(lNode, `server.listen(${port})`, 'scheduleTimeout', { delay: 0 }, `Server listening on port ${port}; simulating an incoming HTTP request.`);
                if (listenCb) invokeUserFunction(listenCb, [], undefined, lNode);
                if (handler) {
                  const reqObj = { method: 'GET', url: '/api/status', headers: {} };
                  const resObj = {
                    writeHead: { __type: 'native', name: 'res.writeHead', fn: () => resObj },
                    setHeader: { __type: 'native', name: 'res.setHeader', fn: () => resObj },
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
    };

    const createExpressApp = () => {
      const routes = [];
      const middlewares = [];
      const registerRoute = (method) => ({
        __type: 'native',
        name: `app.${method.toLowerCase()}`,
        __nodeHandler: (args, node) => {
          const path = args[0] || '/';
          const handler = args[args.length - 1];
          routes.push({ method, path, handler, node });
          httpEvents.push({ stage: `Route ${method} ${path}`, detail: 'Registered handler' });
          recordStep(node, `Route ${method} ${path}`, 'declareVar', { kind: 'route', name: `${method} ${path}`, value: 'Express handler' }, `Registered Express ${method} route for "${path}".`);
          return appObj;
        },
      });
      const appObj = {
        use: {
          __type: 'native',
          name: 'app.use',
          __nodeHandler: (args, node) => {
            middlewares.push(args[0]);
            httpEvents.push({ stage: 'Middleware', detail: 'Registered app.use()' });
            recordStep(node, 'app.use()', 'declareVar', { kind: 'middleware', name: 'middleware', value: 'app.use' }, 'Registered Express middleware.');
            return appObj;
          },
        },
        get: registerRoute('GET'),
        post: registerRoute('POST'),
        put: registerRoute('PUT'),
        delete: registerRoute('DELETE'),
        listen: {
          __type: 'native',
          name: 'app.listen',
          __nodeHandler: (args, node) => {
            const port = args[0] || 3000;
            const cb = args.find((a) => a?.__type === 'function');
            httpEvents.push({ stage: `Express :${port}`, detail: `Server ready (${routes.length} routes)` });
            recordStep(node, `app.listen(${port})`, 'scheduleTimeout', { delay: 0 }, `Express app listening on port ${port}.`);
            if (cb) invokeUserFunction(cb, [], undefined, node);
            if (routes[0]?.handler?.__type === 'function') {
              const r = routes[0];
              const req = { method: r.method, url: r.path, path: r.path, params: {}, query: {}, body: {}, headers: {} };
              const res = {
                status: { __type: 'native', name: 'res.status', fn: () => res },
                json: {
                  __type: 'native',
                  name: 'res.json',
                  __nodeHandler: (jArgs, jNode) => {
                    const txt = JSON.stringify(jArgs[0] ?? {});
                    httpEvents.push({ stage: 'JSON Response', detail: txt });
                    recordStep(jNode, `res.json(${txt})`, 'consoleOut', { level: 'info', text: txt }, `Sent JSON response: ${txt}`);
                  },
                },
                send: {
                  __type: 'native',
                  name: 'res.send',
                  __nodeHandler: (sArgs, sNode) => {
                    const txt = String(sArgs[0] ?? '');
                    httpEvents.push({ stage: 'Send Response', detail: txt });
                    recordStep(sNode, `res.send(${txt})`, 'consoleOut', { level: 'info', text: txt }, `Sent response: ${txt}`);
                  },
                },
              };
              invokeUserFunction(r.handler, [req, res], undefined, node);
            }
          },
        },
      };
      return appObj;
    };

    const expressModule = Object.assign(
      { __type: 'native', name: 'express', fn: () => createExpressApp() },
      {
        json: { __type: 'native', name: 'express.json', fn: () => ({ __isMiddleware: true }) },
        urlencoded: { __type: 'native', name: 'express.urlencoded', fn: () => ({ __isMiddleware: true }) },
        Router: { __type: 'native', name: 'express.Router', fn: () => createExpressApp() },
      }
    );

    const processModule = {
      env: { NODE_ENV: 'development', PORT: '3000' },
      argv: ['node', '/app/index.js'],
      platform: 'linux',
      version: 'v20.0.0',
      cwd: { __type: 'native', name: 'process.cwd', fn: () => '/app' },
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
    };

    const modules = {
      fs: fsModule,
      'node:fs': fsModule,
      'fs/promises': fsModule.promises,
      'node:fs/promises': fsModule.promises,
      path: pathModule,
      'node:path': pathModule,
      os: osModule,
      'node:os': osModule,
      http: httpModule,
      'node:http': httpModule,
      express: expressModule,
    };

    const resolveModule = (modName) => {
      if (modName in modules) return modules[modName];
      consoleLogs.push({
        level: 'info',
        text: `Module "${modName}" simulated as safe stub in browser visualizer.`,
        step: 0,
      });
      return makeSafeStub(modName);
    };

    return { fsModule, processModule, resolveModule };
  }

  const runtimeExtras = {
    fs: (ctx) => buildModuleRegistry(ctx).fsModule,
    process: (ctx) => buildModuleRegistry(ctx).processModule,
    require: (ctx) => {
      const { resolveModule } = buildModuleRegistry(ctx);
      return {
        __type: 'native',
        name: 'require',
        fn: (modName) => resolveModule(String(modName)),
      };
    },
    __resolveImport: (ctx) => {
      const { resolveModule } = buildModuleRegistry(ctx);
      return {
        __type: 'native',
        name: '__resolveImport',
        fn: (modName) => resolveModule(String(modName)),
      };
    },
    setImmediate: ({ taskQueue, recordStep, invokeUserFunction }) => ({
      __type: 'native',
      name: 'setImmediate',
      __nodeHandler: (args, node) => {
        const cb = args[0];
        immediateQueue.push({ label: `${cb?.name || 'immediate'}()` });
        taskQueue.push({
          id: `imm-${immediateQueue.length}`,
          label: `setImmediate: ${cb?.name || 'cb'}()`,
          delay: 0,
          cb,
          node,
        });
        recordStep(node, 'setImmediate()', 'scheduleTimeout', { delay: 0 }, 'Queued callback into Node Check phase (setImmediate).');
        return undefined;
      },
    }),
    http: (ctx) => buildModuleRegistry(ctx).resolveModule('http'),
    express: (ctx) => buildModuleRegistry(ctx).resolveModule('express'),
    path: (ctx) => buildModuleRegistry(ctx).resolveModule('path'),
    os: (ctx) => buildModuleRegistry(ctx).resolveModule('os'),
    __dirname: () => '/app',
    __filename: () => '/app/index.js',
    module: () => moduleExportsBag,
    exports: () => moduleExportsBag.exports,
    Buffer: () => ({
      from: { __type: 'native', name: 'Buffer.from', fn: (v) => String(v ?? '') },
      isBuffer: { __type: 'native', name: 'Buffer.isBuffer', fn: () => false },
    }),
  };

  const trace = traceJavaScript(code, { explanationLang, runtimeExtras });
  if (!trace.steps.length) return trace;

  const enrichedSteps = trace.steps.map((step) => {
    const label = step.label || '';
    let activePhase = 'Timers';
    if (step.callStack.length > 0 && label.includes('Program Start')) activePhase = 'Bootstrap';
    else if (label.includes('Microtask') || label.includes('nextTick')) activePhase = 'Microtasks & nextTick';
    else if (label.includes('Libuv') || label.includes('fs.')) activePhase = 'Poll (I/O)';
    else if (label.includes('setImmediate')) activePhase = 'Check (setImmediate)';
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
