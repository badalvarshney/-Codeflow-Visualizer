import * as acorn from 'acorn';
import { formatExplanation } from '../../i18n/explanations.js';

const MAX_STEPS = 1500;
const MAX_ITERATIONS = 3000;

class ReturnSignal {
  constructor(value) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

class UserThrowSignal {
  constructor(value) {
    this.value = value;
  }
}

function isHeapObject(val) {
  return val && typeof val === 'object' && val.__heapId;
}

function createFormatter(heapMap) {
  function formatVal(val, depth = 0) {
    if (val === undefined) return 'undefined';
    if (val === null) return 'null';
    if (typeof val === 'string') return depth === 0 ? `"${val}"` : `"${val}"`;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    if (val && (val.__type === 'function' || val.__type === 'native')) {
      return `ƒ ${val.name || 'anonymous'}()`;
    }
    if (val && val.__type === 'promise') {
      return `Promise <${val.state}${val.state !== 'pending' ? `: ${formatVal(val.value, depth + 1)}` : ''}>`;
    }
    if (isHeapObject(val)) {
      const entry = heapMap.get(val.__heapId);
      if (!entry) return `Ref(${val.__heapId})`;
      if (depth > 1) return entry.kind === 'Array' ? `[Array(${entry.data.length})]` : `{${entry.label}}`;
      if (entry.kind === 'Array') {
        return `[${entry.data.map((item) => formatVal(item, depth + 1)).join(', ')}]`;
      }
      const pairs = Object.entries(entry.data)
        .slice(0, 5)
        .map(([k, v]) => `${k}: ${formatVal(v, depth + 1)}`);
      return `{ ${pairs.join(', ')}${Object.keys(entry.data).length > 5 ? ', ...' : ''} }`;
    }
    try {
      return typeof val === 'object' ? `{ ${Object.keys(val).slice(0, 4).join(', ')} }` : String(val);
    } catch {
      return '[Object]';
    }
  }
  return formatVal;
}

function cloneValueSnapshot(val, heapMap, formatVal) {
  if (val && (val.__type === 'function' || val.__type === 'native')) {
    return {
      display: `ƒ ${val.name || 'anonymous'}()`,
      type: 'function',
      heapRef: val.__heapId || null,
    };
  }
  if (val && val.__type === 'promise') {
    return {
      display: formatVal(val),
      type: 'promise',
      heapRef: val.__heapId || null,
    };
  }
  if (isHeapObject(val)) {
    const entry = heapMap.get(val.__heapId);
    return {
      display: formatVal(val),
      type: entry?.kind === 'Array' ? 'array' : 'object',
      heapRef: val.__heapId,
    };
  }
  if (val === null) return { display: 'null', type: 'null', heapRef: null };
  return {
    display: typeof val === 'string' ? `"${val}"` : formatVal(val, 0),
    type: typeof val,
    heapRef: null,
  };
}

/**
 * AST-based step-by-step JavaScript + Event Loop Execution Tracer.
 * Produces deterministic snapshots of Call Stack, Execution Contexts,
 * Memory Heap, Variables, Web APIs, Microtask Queue, Task Queue, and Console.
 */
export function traceJavaScript(code, { explanationLang = 'en', runtimeExtras = null } = {}) {
  let ast;
  try {
    ast = acorn.parse(code, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
    });
  } catch (scriptErr) {
    try {
      ast = acorn.parse(code, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        locations: true,
      });
    } catch (err) {
      return {
        supported: true,
        steps: [],
        error: {
          name: 'SyntaxError',
          message: err.message || scriptErr.message,
          line: err.loc?.line || 1,
          column: err.loc?.column || 0,
        },
      };
    }
  }

  let heapCounter = 0x1000;
  const heapMap = new Map();
  const formatVal = createFormatter(heapMap);

  function allocHeap(kind, label, data) {
    heapCounter += 4;
    const id = `0x${heapCounter.toString(16).toUpperCase()}`;
    heapMap.set(id, { address: id, kind, label, data });
    return { __heapId: id };
  }

  // Scopes & Call Stack
  const globalScope = {
    id: 'global',
    name: 'Global',
    kind: 'global',
    parent: null,
    bindings: new Map(), // name -> { kind, value }
  };

  const callStack = [
    {
      id: 'frame-global',
      name: 'Global Execution Context',
      type: 'global',
      line: 1,
      scope: globalScope,
    },
  ];

  const consoleLogs = [];
  const webApis = [];
  const microtaskQueue = [];
  const taskQueue = [];
  const steps = [];
  let timerSeq = 1;
  let taskSeq = 1;
  let iterationCounter = 0;
  let eventLoopTick = 0;
  let eventLoopPhase = 'Executing Call Stack';
  let eventLoopDesc = 'Running synchronous code on the Call Stack.';

  function buildHeapSnapshot() {
    const items = [];
    for (const entry of heapMap.values()) {
      let preview = '';
      let properties = [];
      if (entry.kind === 'Array') {
        preview = `[${entry.data.map((v) => formatVal(v, 1)).join(', ')}]`;
        properties = entry.data.map((v, idx) => ({ key: String(idx), value: formatVal(v, 1) }));
      } else if (entry.kind === 'Function' || entry.kind === 'Closure') {
        preview = entry.label;
        properties = entry.data?.captured
          ? Object.entries(entry.data.captured).map(([k, v]) => ({ key: k, value: v }))
          : [];
      } else if (entry.kind === 'Promise') {
        preview = `<${entry.data.state}> ${entry.data.state !== 'pending' ? formatVal(entry.data.value, 1) : ''}`;
        properties = [
          { key: '[[PromiseState]]', value: entry.data.state },
          { key: '[[PromiseResult]]', value: formatVal(entry.data.value, 1) },
        ];
      } else {
        properties = Object.entries(entry.data).map(([k, v]) => ({
          key: k,
          value: formatVal(v, 1),
        }));
        preview = `{ ${properties.slice(0, 3).map((p) => `${p.key}: ${p.value}`).join(', ')} }`;
      }
      items.push({
        address: entry.address,
        kind: entry.kind,
        label: entry.label,
        preview,
        properties,
      });
    }
    return items;
  }

  function buildVariablesSnapshot() {
    const vars = [];
    const seen = new Set();
    // Collect from top of call stack down to global
    for (let i = callStack.length - 1; i >= 0; i--) {
      let s = callStack[i].scope;
      while (s) {
        if (!seen.has(s.id)) {
          seen.add(s.id);
          for (const [name, binding] of s.bindings.entries()) {
            const snap = cloneValueSnapshot(binding.value, heapMap, formatVal);
            vars.push({
              name,
              kind: binding.kind,
              scope: s.name,
              value: snap.display,
              type: snap.type,
              heapRef: snap.heapRef,
            });
          }
        }
        s = s.parent;
      }
    }
    return vars;
  }

  function buildExecutionContexts() {
    const globalVars = {};
    for (const [k, b] of globalScope.bindings.entries()) {
      globalVars[k] = cloneValueSnapshot(b.value, heapMap, formatVal).display;
    }
    const activeFunctions = callStack
      .filter((f) => f.type !== 'global')
      .map((f) => {
        const localVars = {};
        for (const [k, b] of f.scope.bindings.entries()) {
          localVars[k] = cloneValueSnapshot(b.value, heapMap, formatVal).display;
        }
        return {
          id: f.id,
          name: f.name,
          line: f.line,
          phase: 'Execution Phase',
          locals: localVars,
        };
      });

    return {
      global: {
        name: 'Global Execution Context',
        phase: steps.length === 0 ? 'Creation Phase (Hoisting)' : 'Execution Phase',
        variables: globalVars,
      },
      activeFunctions,
    };
  }

  function recordStep(node, label, explanationKey, params = {}, fallback = '') {
    if (steps.length >= MAX_STEPS) {
      throw new Error(`Execution step limit (${MAX_STEPS}) reached. Possible infinite recursion or long loop.`);
    }
    const loc = node?.loc || { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } };
    steps.push({
      stepIndex: steps.length,
      line: loc.start.line,
      column: loc.start.column,
      endLine: loc.end.line,
      endColumn: loc.end.column,
      label,
      explanation: formatExplanation(explanationLang, explanationKey, params, fallback) || fallback,
      explanationKey,
      explanationParams: params,
      callStack: callStack.map((f) => ({
        id: f.id,
        name: f.name,
        type: f.type,
        line: f.line,
      })),
      executionContexts: buildExecutionContexts(),
      variables: buildVariablesSnapshot(),
      memoryHeap: buildHeapSnapshot(),
      webApis: webApis.map((w) => ({ id: w.id, api: w.api, label: w.label, delay: w.delay })),
      microtaskQueue: microtaskQueue.map((m) => ({ id: m.id, label: m.label, source: m.source })),
      taskQueue: taskQueue.map((t) => ({ id: t.id, label: t.label, delay: t.delay })),
      eventLoop: {
        phase: eventLoopPhase,
        tick: eventLoopTick,
        description: eventLoopDesc,
      },
      console: consoleLogs.map((c) => ({ ...c })),
    });
  }

  function findScopeForVar(scope, name) {
    let cur = scope;
    while (cur) {
      if (cur.bindings.has(name)) return cur;
      cur = cur.parent;
    }
    return null;
  }

  function findFunctionScope(scope) {
    let cur = scope;
    while (cur) {
      if (cur.kind === 'function' || cur.kind === 'global') return cur;
      cur = cur.parent;
    }
    return globalScope;
  }

  function hoistDeclarations(statements, targetScope) {
    for (const stmt of statements) {
      if (stmt.type === 'FunctionDeclaration' && stmt.id) {
        const fnVal = createFunctionValue(stmt.id.name, stmt.params, stmt.body, targetScope, stmt.async, stmt.loc);
        targetScope.bindings.set(stmt.id.name, { kind: 'function', value: fnVal });
      } else if (stmt.type === 'VariableDeclaration' && stmt.kind === 'var') {
        for (const decl of stmt.declarations) {
          if (decl.id.type === 'Identifier' && !targetScope.bindings.has(decl.id.name)) {
            targetScope.bindings.set(decl.id.name, { kind: 'var', value: undefined });
          }
        }
      }
    }
  }

  function createFunctionValue(name, params, body, closureScope, isAsync = false, loc = null) {
    const captured = {};
    if (closureScope && closureScope !== globalScope) {
      for (const [k, b] of closureScope.bindings.entries()) {
        captured[k] = formatVal(b.value, 1);
      }
    }
    const ref = allocHeap(
      Object.keys(captured).length > 0 ? 'Closure' : 'Function',
      `ƒ ${name || 'anonymous'}()`,
      { captured }
    );
    return {
      __type: 'function',
      __heapId: ref.__heapId,
      name: name || 'anonymous',
      params,
      body,
      closureScope,
      isAsync,
      loc,
    };
  }

  function createPromiseObj(state = 'pending', value = undefined) {
    const ref = allocHeap('Promise', 'Promise', { state, value });
    return {
      __type: 'promise',
      __heapId: ref.__heapId,
      state,
      value,
      reactions: [],
      settle(nextState, nextValue, sourceNode) {
        if (this.state !== 'pending') return;
        this.state = nextState;
        this.value = nextValue;
        const entry = heapMap.get(this.__heapId);
        if (entry) {
          entry.data.state = nextState;
          entry.data.value = nextValue;
        }
        const pendingReactions = this.reactions.splice(0);
        for (const r of pendingReactions) {
          schedulePromiseReaction(this, r, sourceNode);
        }
      },
    };
  }

  function schedulePromiseReaction(promiseObj, reaction, sourceNode) {
    const isFulfilled = promiseObj.state === 'fulfilled';
    const handler = isFulfilled ? reaction.onFulfilled : reaction.onRejected;
    const label = handler ? `${handler.name || 'then'}(${formatVal(promiseObj.value, 1)})` : 'Promise passthrough';
    microtaskQueue.push({
      id: `micro-${taskSeq++}`,
      label,
      source: 'Promise',
      node: sourceNode,
      run: () => {
        try {
          if (!handler) {
            reaction.nextPromise.settle(promiseObj.state, promiseObj.value, sourceNode);
          } else {
            const res = invokeUserFunction(handler, [promiseObj.value], undefined, sourceNode);
            if (res && res.__type === 'promise') {
              if (res.state === 'pending') {
                res.reactions.push({
                  onFulfilled: {
                    __type: 'native',
                    name: 'resolve',
                    fn: (v) => reaction.nextPromise.settle('fulfilled', v, sourceNode),
                  },
                  onRejected: {
                    __type: 'native',
                    name: 'reject',
                    fn: (e) => reaction.nextPromise.settle('rejected', e, sourceNode),
                  },
                  nextPromise: createPromiseObj(),
                });
              } else {
                reaction.nextPromise.settle(res.state, res.value, sourceNode);
              }
            } else {
              reaction.nextPromise.settle('fulfilled', res, sourceNode);
            }
          }
        } catch (err) {
          const errVal = err instanceof UserThrowSignal ? err.value : err.message;
          reaction.nextPromise.settle('rejected', errVal, sourceNode);
        }
      },
    });
    recordStep(
      sourceNode,
      `Queue Microtask: ${label}`,
      'queueMicrotask',
      { name: label },
      `Queued microtask "${label}" into the Microtask Queue.`
    );
  }

  function bindPattern(pattern, value, kind, scope) {
    if (pattern.type === 'Identifier') {
      scope.bindings.set(pattern.name, { kind, value });
      return [{ name: pattern.name, value }];
    }
    if (pattern.type === 'ObjectPattern') {
      const target = isHeapObject(value) ? heapMap.get(value.__heapId)?.data || {} : {};
      const bound = [];
      for (const prop of pattern.properties) {
        if (prop.type === 'Property') {
          const key = prop.key.name || prop.key.value;
          bound.push(...bindPattern(prop.value, target[key], kind, scope));
        }
      }
      return bound;
    }

    if (pattern.type === 'ArrayPattern') {
      const arr = isHeapObject(value) ? heapMap.get(value.__heapId)?.data || [] : [];
      const bound = [];
      pattern.elements.forEach((el, idx) => {
        if (el) bound.push(...bindPattern(el, arr[idx], kind, scope));
      });
      return bound;
    }
    return [];
  }

  function invokeUserFunction(fnVal, args, thisVal, callNode) {
    if (!fnVal) throw new Error('Attempted to call undefined as a function.');
    if (fnVal.__type === 'native') {
      return fnVal.fn(...args);
    }

    const fnScope = {
      id: `fn-${fnVal.name}-${steps.length}`,
      name: `${fnVal.name}()`,
      kind: 'function',
      parent: fnVal.closureScope || globalScope,
      bindings: new Map(),
    };

    if (thisVal !== undefined) {
      fnScope.bindings.set('this', { kind: 'const', value: thisVal });
    }

    fnVal.params.forEach((param, idx) => {
      if (param.type === 'AssignmentPattern') {
        const argVal = args[idx] !== undefined ? args[idx] : evalExpr(param.right, fnScope);
        bindPattern(param.left, argVal, 'let', fnScope);
      } else if (param.type === 'RestElement') {
        const restRef = allocHeap('Array', 'restArgs', args.slice(idx));
        bindPattern(param.argument, restRef, 'let', fnScope);
      } else {
        bindPattern(param, args[idx], 'let', fnScope);
      }
    });

    const frame = {
      id: `frame-${steps.length}-${fnVal.name}`,
      name: `${fnVal.name}(${args.map((a) => formatVal(a, 1)).join(', ')})`,
      type: 'function',
      line: callNode?.loc?.start?.line || fnVal.loc?.start?.line || 1,
      scope: fnScope,
    };

    callStack.push(frame);
    recordStep(
      callNode || fnVal.body,
      `Call ${fnVal.name}()`,
      'callFn',
      { name: fnVal.name, args: args.map((a) => formatVal(a, 1)).join(', ') },
      `Called ${fnVal.name}() and pushed frame onto Call Stack.`
    );

    if (fnVal.isAsync) {
      const asyncPromise = createPromiseObj();
      try {
        const result = execAsyncBody(fnVal.body, fnScope, asyncPromise, fnVal.name, callNode);
        if (result !== '__AWAIT_SUSPENDED__') {
          asyncPromise.settle('fulfilled', result, callNode);
          callStack.pop();
          recordStep(
            callNode || fnVal.body,
            `Return from async ${fnVal.name}()`,
            'returnFn',
            { name: fnVal.name, value: formatVal(asyncPromise) },
            `Async function ${fnVal.name}() returned a resolved Promise.`
          );
        }
      } catch (err) {
        const errVal = err instanceof UserThrowSignal ? err.value : err.message;
        asyncPromise.settle('rejected', errVal, callNode);
        callStack.pop();
      }
      return asyncPromise;
    }

    let returnValue = undefined;
    try {
      if (fnVal.body.type === 'BlockStatement') {
        hoistDeclarations(fnVal.body.body, fnScope);
        execBlock(fnVal.body.body, fnScope);
      } else {
        returnValue = evalExpr(fnVal.body, fnScope);
      }
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        returnValue = sig.value;
      } else {
        callStack.pop();
        throw sig;
      }
    }

    callStack.pop();
    recordStep(
      callNode || fnVal.body,
      `Return from ${fnVal.name}()`,
      'returnFn',
      { name: fnVal.name, value: formatVal(returnValue) },
      `Function ${fnVal.name}() returned ${formatVal(returnValue)} and popped off Call Stack.`
    );
    return returnValue;
  }

  /**
   * Executes an async function body by splitting at top-level await statements
   * so the Event Loop pauses the function and resumes the remaining statements via Microtask Queue!
   */
  function execAsyncBody(bodyNode, fnScope, asyncPromise, fnName, callNode) {
    const stmts = bodyNode.type === 'BlockStatement' ? [...bodyNode.body] : [{ type: 'ReturnStatement', argument: bodyNode }];
    hoistDeclarations(stmts, fnScope);

    function runRemaining(index) {
      try {
        for (let i = index; i < stmts.length; i++) {
          const stmt = stmts[i];
          // Direct `const x = await expr;` or `await expr;`
          if (
            stmt.type === 'VariableDeclaration' &&
            stmt.declarations.length === 1 &&
            stmt.declarations[0].init?.type === 'AwaitExpression'
          ) {
            const decl = stmt.declarations[0];
            const awaited = evalExpr(decl.init.argument, fnScope);
            const promise =
              awaited && awaited.__type === 'promise'
                ? awaited
                : createPromiseObj('fulfilled', awaited);

            callStack.pop();
            recordStep(
              stmt,
              `Await in ${fnName}()`,
              'queueMicrotask',
              { name: `await resume (${fnName})` },
              `Suspended async ${fnName}() at await; continuation will resume in Microtask Queue.`
            );

            const resumeHandler = {
              __type: 'native',
              name: `${fnName} (resume)`,
              fn: (resolvedVal) => {
                callStack.push({
                  id: `frame-resume-${steps.length}`,
                  name: `${fnName}() [resumed]`,
                  type: 'function',
                  line: stmt.loc?.start?.line || 1,
                  scope: fnScope,
                });
                bindPattern(decl.id, resolvedVal, stmt.kind, fnScope);
                recordStep(
                  stmt,
                  `Resume ${fnName}()`,
                  'declareVar',
                  { kind: stmt.kind, name: decl.id.name || 'awaited', value: formatVal(resolvedVal) },
                  `Resumed async ${fnName}() with awaited value ${formatVal(resolvedVal)}.`
                );
                try {
                  const done = runRemaining(i + 1);
                  if (done !== '__AWAIT_SUSPENDED__') {
                    asyncPromise.settle('fulfilled', done, stmt);
                    callStack.pop();
                    recordStep(
                      stmt,
                      `Return from async ${fnName}()`,
                      'returnFn',
                      { name: fnName, value: formatVal(done) },
                      `Async function ${fnName}() completed and popped off Call Stack.`
                    );
                  }
                } catch (err) {
                  const errVal = err instanceof UserThrowSignal ? err.value : err.message;
                  asyncPromise.settle('rejected', errVal, stmt);
                  callStack.pop();
                }
              },
            };

            if (promise.state === 'pending') {
              promise.reactions.push({
                onFulfilled: resumeHandler,
                onRejected: null,
                nextPromise: createPromiseObj(),
              });
            } else {
              schedulePromiseReaction(
                promise,
                { onFulfilled: resumeHandler, onRejected: null, nextPromise: createPromiseObj() },
                stmt
              );
            }
            return '__AWAIT_SUSPENDED__';
          }

          if (stmt.type === 'ExpressionStatement' && stmt.expression.type === 'AwaitExpression') {
            const awaited = evalExpr(stmt.expression.argument, fnScope);
            const promise =
              awaited && awaited.__type === 'promise'
                ? awaited
                : createPromiseObj('fulfilled', awaited);
            callStack.pop();
            recordStep(
              stmt,
              `Await in ${fnName}()`,
              'queueMicrotask',
              { name: `await resume (${fnName})` },
              `Suspended async ${fnName}() at await; continuation queued in Microtask Queue.`
            );
            const resumeHandler = {
              __type: 'native',
              name: `${fnName} (resume)`,
              fn: () => {
                callStack.push({
                  id: `frame-resume-${steps.length}`,
                  name: `${fnName}() [resumed]`,
                  type: 'function',
                  line: stmt.loc?.start?.line || 1,
                  scope: fnScope,
                });
                try {
                  const done = runRemaining(i + 1);
                  if (done !== '__AWAIT_SUSPENDED__') {
                    asyncPromise.settle('fulfilled', done, stmt);
                    callStack.pop();
                    recordStep(
                      stmt,
                      `Return from async ${fnName}()`,
                      'returnFn',
                      { name: fnName, value: formatVal(done) },
                      `Async function ${fnName}() completed and popped off Call Stack.`
                    );
                  }
                } catch (err) {
                  const errVal = err instanceof UserThrowSignal ? err.value : err.message;
                  asyncPromise.settle('rejected', errVal, stmt);
                  callStack.pop();
                }
              },
            };
            if (promise.state === 'pending') {
              promise.reactions.push({ onFulfilled: resumeHandler, onRejected: null, nextPromise: createPromiseObj() });
            } else {
              schedulePromiseReaction(
                promise,
                { onFulfilled: resumeHandler, onRejected: null, nextPromise: createPromiseObj() },
                stmt
              );
            }
            return '__AWAIT_SUSPENDED__';
          }

          execStatement(stmt, fnScope);
        }
        return undefined;
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          return sig.value;
        }
        throw sig;
      }
    }

    return runRemaining(0);
  }

  function evalMember(node, scope) {
    const obj = evalExpr(node.object, scope);
    const prop = node.computed ? evalExpr(node.property, scope) : node.property.name;
    return { obj, prop };
  }

  function getMemberValue(obj, prop, node) {
    if (obj === null || obj === undefined) {
      throw new UserThrowSignal(`TypeError: Cannot read properties of ${obj} (reading '${prop}')`);
    }
    if (typeof obj === 'string') {
      if (prop === 'length') return obj.length;
      if (prop === 'toUpperCase') return { __type: 'native', name: 'toUpperCase', fn: () => obj.toUpperCase() };
      if (prop === 'toLowerCase') return { __type: 'native', name: 'toLowerCase', fn: () => obj.toLowerCase() };
      if (prop === 'split') return { __type: 'native', name: 'split', fn: (sep) => allocHeap('Array', 'split', obj.split(sep)) };
      return obj[prop];
    }
    if (obj && obj.__type === 'promise') {
      if (prop === 'then') {
        return {
          __type: 'native',
          name: 'Promise.then',
          fn: (onFulfilled, onRejected) => {
            const nextPromise = createPromiseObj();
            const reaction = { onFulfilled, onRejected, nextPromise };
            if (obj.state === 'pending') {
              obj.reactions.push(reaction);
            } else {
              schedulePromiseReaction(obj, reaction, node);
            }
            return nextPromise;
          },
        };
      }
      if (prop === 'catch') {
        return {
          __type: 'native',
          name: 'Promise.catch',
          fn: (onRejected) => {
            const nextPromise = createPromiseObj();
            const reaction = { onFulfilled: null, onRejected, nextPromise };
            if (obj.state === 'pending') {
              obj.reactions.push(reaction);
            } else {
              schedulePromiseReaction(obj, reaction, node);
            }
            return nextPromise;
          },
        };
      }
    }
    if (isHeapObject(obj)) {
      const entry = heapMap.get(obj.__heapId);
      if (!entry) return undefined;
      if (entry.kind === 'Array') {
        if (prop === 'length') return entry.data.length;
        if (prop === 'push') {
          return {
            __type: 'native',
            name: 'Array.push',
            fn: (...items) => entry.data.push(...items),
          };
        }
        if (prop === 'pop') {
          return {
            __type: 'native',
            name: 'Array.pop',
            fn: () => entry.data.pop(),
          };
        }
        if (prop === 'map') {
          return {
            __type: 'native',
            name: 'Array.map',
            fn: (cb) => {
              const out = entry.data.map((el, i) => invokeUserFunction(cb, [el, i, obj], undefined, node));
              return allocHeap('Array', 'mapped', out);
            },
          };
        }
        if (prop === 'filter') {
          return {
            __type: 'native',
            name: 'Array.filter',
            fn: (cb) => {
              const out = entry.data.filter((el, i) => invokeUserFunction(cb, [el, i, obj], undefined, node));
              return allocHeap('Array', 'filtered', out);
            },
          };
        }
        if (prop === 'forEach') {
          return {
            __type: 'native',
            name: 'Array.forEach',
            fn: (cb) => {
              entry.data.forEach((el, i) => invokeUserFunction(cb, [el, i, obj], undefined, node));
            },
          };
        }
        if (prop === 'reduce') {
          return {
            __type: 'native',
            name: 'Array.reduce',
            fn: (cb, init) => {
              let acc = init;
              let start = 0;
              if (acc === undefined) {
                acc = entry.data[0];
                start = 1;
              }
              for (let i = start; i < entry.data.length; i++) {
                acc = invokeUserFunction(cb, [acc, entry.data[i], i, obj], undefined, node);
              }
              return acc;
            },
          };
        }
        if (prop === 'join') {
          return {
            __type: 'native',
            name: 'Array.join',
            fn: (sep = ',') => entry.data.map((x) => (typeof x === 'string' ? x : formatVal(x, 1))).join(sep),
          };
        }
        return entry.data[prop];
      }
      if (prop in entry.data) return entry.data[prop];
      if (entry.proto && prop in entry.proto) return entry.proto[prop];
      return undefined;
    }
    if (obj && typeof obj === 'object') {
      return obj[prop];
    }
    return undefined;
  }

  function evalBuiltinNamespace(name) {
    if (name === 'console') {
      return {
        log: {
          __type: 'native',
          name: 'console.log',
          __consoleLevel: 'log',
        },
        warn: {
          __type: 'native',
          name: 'console.warn',
          __consoleLevel: 'warn',
        },
        error: {
          __type: 'native',
          name: 'console.error',
          __consoleLevel: 'error',
        },
        info: {
          __type: 'native',
          name: 'console.info',
          __consoleLevel: 'info',
        },
        dir: {
          __type: 'native',
          name: 'console.dir',
          __consoleLevel: 'info',
        },
        table: {
          __type: 'native',
          name: 'console.table',
          __consoleLevel: 'log',
        },
      };
    }
    if (name === 'Math') {
      return {
        floor: { __type: 'native', name: 'Math.floor', fn: Math.floor },
        ceil: { __type: 'native', name: 'Math.ceil', fn: Math.ceil },
        round: { __type: 'native', name: 'Math.round', fn: Math.round },
        max: { __type: 'native', name: 'Math.max', fn: Math.max },
        min: { __type: 'native', name: 'Math.min', fn: Math.min },
        abs: { __type: 'native', name: 'Math.abs', fn: Math.abs },
        sqrt: { __type: 'native', name: 'Math.sqrt', fn: Math.sqrt },
        pow: { __type: 'native', name: 'Math.pow', fn: Math.pow },
        random: { __type: 'native', name: 'Math.random', fn: Math.random },
        PI: Math.PI,
      };
    }
    if (name === 'Object') {
      return {
        keys: {
          __type: 'native',
          name: 'Object.keys',
          fn: (o) => {
            const data = isHeapObject(o) ? heapMap.get(o.__heapId)?.data || {} : o || {};
            return allocHeap('Array', 'keys', Object.keys(data));
          },
        },
        values: {
          __type: 'native',
          name: 'Object.values',
          fn: (o) => {
            const data = isHeapObject(o) ? heapMap.get(o.__heapId)?.data || {} : o || {};
            return allocHeap('Array', 'values', Object.values(data));
          },
        },
        entries: {
          __type: 'native',
          name: 'Object.entries',
          fn: (o) => {
            const data = isHeapObject(o) ? heapMap.get(o.__heapId)?.data || {} : o || {};
            return allocHeap(
              'Array',
              'entries',
              Object.entries(data).map(([k, v]) => allocHeap('Array', 'entry', [k, v]))
            );
          },
        },
        fromEntries: {
          __type: 'native',
          name: 'Object.fromEntries',
          fn: (arr) => {
            const rawList = isHeapObject(arr) ? heapMap.get(arr.__heapId)?.data || [] : Array.isArray(arr) ? arr : [];
            const obj = {};
            for (const pair of rawList) {
              const p = isHeapObject(pair) ? heapMap.get(pair.__heapId)?.data || [] : pair;
              if (Array.isArray(p) && p.length >= 2) obj[p[0]] = p[1];
            }
            return allocHeap('Object', 'Object', obj);
          },
        },
        assign: {
          __type: 'native',
          name: 'Object.assign',
          fn: (target, ...sources) => {
            const tData = isHeapObject(target) ? heapMap.get(target.__heapId)?.data || {} : target || {};
            for (const s of sources) {
              const sData = isHeapObject(s) ? heapMap.get(s.__heapId)?.data || {} : s || {};
              Object.assign(tData, sData);
            }
            return target;
          },
        },
      };
    }
    if (name === 'Array') {
      return {
        __type: 'native',
        name: 'Array',
        isArray: {
          __type: 'native',
          name: 'Array.isArray',
          fn: (v) => isHeapObject(v) && heapMap.get(v.__heapId)?.kind === 'Array',
        },
        from: {
          __type: 'native',
          name: 'Array.from',
          fn: (v) => allocHeap('Array', 'Array.from', Array.isArray(v) ? [...v] : typeof v === 'string' ? [...v] : []),
        },
        fn: (...items) => allocHeap('Array', 'Array', items),
      };
    }
    if (name === 'String') {
      return { __type: 'native', name: 'String', fn: (v) => (isHeapObject(v) ? formatVal(v, 0) : String(v)) };
    }
    if (name === 'Number') {
      return { __type: 'native', name: 'Number', fn: (v) => Number(v) };
    }
    if (name === 'Boolean') {
      return { __type: 'native', name: 'Boolean', fn: (v) => Boolean(v) };
    }
    if (name === 'parseInt') return { __type: 'native', name: 'parseInt', fn: parseInt };
    if (name === 'parseFloat') return { __type: 'native', name: 'parseFloat', fn: parseFloat };
    if (name === 'isNaN') return { __type: 'native', name: 'isNaN', fn: isNaN };
    if (name === 'isFinite') return { __type: 'native', name: 'isFinite', fn: isFinite };
    if (name === 'Date') {
      return Object.assign(
        { __type: 'native', name: 'Date', fn: () => new Date().toISOString() },
        { now: { __type: 'native', name: 'Date.now', fn: () => Date.now() } }
      );
    }
    if (name === 'Promise') {
      return {
        resolve: {
          __type: 'native',
          name: 'Promise.resolve',
          fn: (v) => createPromiseObj('fulfilled', v),
        },
        reject: {
          __type: 'native',
          name: 'Promise.reject',
          fn: (e) => createPromiseObj('rejected', e),
        },
      };
    }
    if (name === 'JSON') {
      return {
        stringify: {
          __type: 'native',
          name: 'JSON.stringify',
          fn: (v) => formatVal(v, 0),
        },
        parse: {
          __type: 'native',
          name: 'JSON.parse',
          fn: (s) => {
            const parsed = JSON.parse(String(s));
            return Array.isArray(parsed)
              ? allocHeap('Array', 'JSON', parsed)
              : parsed && typeof parsed === 'object'
              ? allocHeap('Object', 'JSON', parsed)
              : parsed;
          },
        },
      };
    }
    if (name === 'setTimeout' || name === 'setInterval') {
      return { __type: 'native', name, __isSetTimeout: true };
    }
    if (name === 'clearTimeout' || name === 'clearInterval') {
      return { __type: 'native', name, fn: () => undefined };
    }
    if (name === 'queueMicrotask') {
      return { __type: 'native', name: 'queueMicrotask', __isQueueMicrotask: true };
    }
    if (name === 'fetch') {
      return {
        __type: 'native',
        name: 'fetch',
        fn: (url = '/api') => {
          const mockRes = allocHeap('Object', 'Response', {
            ok: true,
            status: 200,
            url: String(url),
            json: {
              __type: 'native',
              name: 'res.json',
              fn: () => createPromiseObj('fulfilled', allocHeap('Object', 'Data', { ok: true, url: String(url) })),
            },
            text: {
              __type: 'native',
              name: 'res.text',
              fn: () => createPromiseObj('fulfilled', `OK (${url})`),
            },
          });
          return createPromiseObj('fulfilled', mockRes);
        },
      };
    }
    if (name === 'Error') {
      return {
        __type: 'native',
        name: 'Error',
        fn: (msg) => allocHeap('Error', 'Error', { message: msg }),
      };
    }
    if (runtimeExtras && name in runtimeExtras) {
      return runtimeExtras[name]({ allocHeap, createPromiseObj, webApis, taskQueue, microtaskQueue, recordStep, formatVal, invokeUserFunction, consoleLogs });
    }
    return undefined;
  }

  function evalArgs(argNodes, scope) {
    const out = [];
    for (const a of argNodes) {
      if (a.type === 'SpreadElement') {
        const spread = evalExpr(a.argument, scope);
        if (isHeapObject(spread)) {
          const data = heapMap.get(spread.__heapId)?.data;
          if (Array.isArray(data)) out.push(...data);
        } else if (typeof spread === 'string') {
          out.push(...spread);
        }
      } else {
        out.push(evalExpr(a, scope));
      }
    }
    return out;
  }

  function evalExpr(node, scope) {
    if (!node) return undefined;
    switch (node.type) {
      case 'Literal':
        return node.value;

      case 'TemplateLiteral': {
        let out = '';
        for (let i = 0; i < node.quasis.length; i++) {
          out += node.quasis[i].value.cooked;
          if (i < node.expressions.length) {
            const v = evalExpr(node.expressions[i], scope);
            out += typeof v === 'string' ? v : formatVal(v, 1);
          }
        }
        return out;
      }

      case 'Identifier': {
        if (node.name === 'undefined') return undefined;
        const found = findScopeForVar(scope, node.name);
        if (found) return found.bindings.get(node.name).value;
        const builtin = evalBuiltinNamespace(node.name);
        if (builtin !== undefined) return builtin;
        throw new UserThrowSignal(`ReferenceError: ${node.name} is not defined`);
      }

      case 'ThisExpression': {
        const found = findScopeForVar(scope, 'this');
        return found ? found.bindings.get('this').value : undefined;
      }

      case 'ArrayExpression': {
        const arr = [];
        for (const el of node.elements) {
          if (el?.type === 'SpreadElement') {
            const spread = evalExpr(el.argument, scope);
            if (isHeapObject(spread)) {
              arr.push(...(heapMap.get(spread.__heapId)?.data || []));
            }
          } else {
            arr.push(evalExpr(el, scope));
          }
        }
        return allocHeap('Array', 'Array', arr);
      }

      case 'ObjectExpression': {
        const obj = {};
        for (const prop of node.properties) {
          if (prop.type === 'SpreadElement') {
            const spread = evalExpr(prop.argument, scope);
            if (isHeapObject(spread)) {
              Object.assign(obj, heapMap.get(spread.__heapId)?.data || {});
            }
          } else {
            const key = prop.computed ? evalExpr(prop.key, scope) : prop.key.name ?? prop.key.value;
            obj[key] = evalExpr(prop.value, scope);
          }
        }
        return allocHeap('Object', 'Object', obj);
      }

      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        return createFunctionValue(
          node.id?.name || 'anonymous',
          node.params,
          node.body,
          scope,
          node.async,
          node.loc
        );

      case 'UnaryExpression': {
        const val = evalExpr(node.argument, scope);
        switch (node.operator) {
          case '!': return !val;
          case '-': return -val;
          case '+': return +val;
          case 'typeof':
            if (val && val.__type === 'function') return 'function';
            if (val === null) return 'object';
            return typeof val;
          default: return undefined;
        }
      }

      case 'BinaryExpression': {
        const l = evalExpr(node.left, scope);
        const r = evalExpr(node.right, scope);
        switch (node.operator) {
          case '+': return l + r;
          case '-': return l - r;
          case '*': return l * r;
          case '/': return l / r;
          case '%': return l % r;
          case '**': return l ** r;
          case '===': return l === r;
          case '!==': return l !== r;
          case '==': return l == r; // eslint-disable-line eqeqeq
          case '!=': return l != r; // eslint-disable-line eqeqeq
          case '<': return l < r;
          case '<=': return l <= r;
          case '>': return l > r;
          case '>=': return l >= r;
          default: return undefined;
        }
      }

      case 'LogicalExpression': {
        const l = evalExpr(node.left, scope);
        if (node.operator === '&&') return l ? evalExpr(node.right, scope) : l;
        if (node.operator === '||') return l ? l : evalExpr(node.right, scope);
        if (node.operator === '??') return l ?? evalExpr(node.right, scope);
        return undefined;
      }

      case 'ConditionalExpression': {
        const test = evalExpr(node.test, scope);
        return test ? evalExpr(node.consequent, scope) : evalExpr(node.alternate, scope);
      }

      case 'AssignmentExpression': {
        const rightVal = evalExpr(node.right, scope);
        if (node.left.type === 'Identifier') {
          const targetScope = findScopeForVar(scope, node.left.name) || globalScope;
          const prev = targetScope.bindings.get(node.left.name)?.value;
          const next = applyAssignOp(node.operator, prev, rightVal);
          const kind = targetScope.bindings.get(node.left.name)?.kind || 'var';
          if (kind === 'const') throw new UserThrowSignal(`TypeError: Assignment to constant variable "${node.left.name}"`);
          targetScope.bindings.set(node.left.name, { kind, value: next });
          recordStep(
            node,
            `Assign ${node.left.name} = ${formatVal(next)}`,
            'assignVar',
            { name: node.left.name, value: formatVal(next) },
            `Updated "${node.left.name}" to ${formatVal(next)}.`
          );
          return next;
        }
        if (node.left.type === 'MemberExpression') {
          const { obj, prop } = evalMember(node.left, scope);
          if (isHeapObject(obj)) {
            const entry = heapMap.get(obj.__heapId);
            const next = applyAssignOp(node.operator, entry.data[prop], rightVal);
            entry.data[prop] = next;
            recordStep(
              node,
              `Mutate ${entry.label}.${prop}`,
              'assignVar',
              { name: `${entry.label}.${prop}`, value: formatVal(next) },
              `Updated property "${prop}" in heap ${entry.address} to ${formatVal(next)}.`
            );
            return next;
          }
        }
        return rightVal;
      }

      case 'UpdateExpression': {
        if (node.argument.type === 'Identifier') {
          const name = node.argument.name;
          const targetScope = findScopeForVar(scope, name) || scope;
          const entry = targetScope.bindings.get(name);
          if (entry?.kind === 'const') {
            throw new UserThrowSignal(`TypeError: Assignment to constant variable "${name}"`);
          }
          const oldVal = Number(entry?.value ?? 0);
          const newVal = node.operator === '++' ? oldVal + 1 : oldVal - 1;
          targetScope.bindings.set(name, { kind: entry?.kind || 'let', value: newVal });
          return node.prefix ? newVal : oldVal;
        }
        if (node.argument.type === 'MemberExpression') {
          const { obj, prop } = evalMember(node.argument, scope);
          if (isHeapObject(obj)) {
            const entry = heapMap.get(obj.__heapId);
            const oldVal = Number(entry.data[prop] ?? 0);
            const newVal = node.operator === '++' ? oldVal + 1 : oldVal - 1;
            entry.data[prop] = newVal;
            return node.prefix ? newVal : oldVal;
          }
        }
        return 0;
      }

      case 'ChainExpression':
        return evalExpr(node.expression, scope);

      case 'MemberExpression': {
        const { obj, prop } = evalMember(node, scope);
        if (node.optional && (obj === null || obj === undefined)) return undefined;
        return getMemberValue(obj, prop, node);
      }

      case 'NewExpression': {
        const callee = evalExpr(node.callee, scope);
        const args = evalArgs(node.arguments, scope);
        if (node.callee.name === 'Promise' && args[0]) {
          const p = createPromiseObj('pending');
          const resolveFn = {
            __type: 'native',
            name: 'resolve',
            fn: (v) => p.settle('fulfilled', v, node),
          };
          const rejectFn = {
            __type: 'native',
            name: 'reject',
            fn: (e) => p.settle('rejected', e, node),
          };
          try {
            invokeUserFunction(args[0], [resolveFn, rejectFn], undefined, node);
          } catch (err) {
            p.settle('rejected', err instanceof UserThrowSignal ? err.value : err.message, node);
          }
          return p;
        }
        if (callee && callee.__type === 'class') {
          const instance = allocHeap('Instance', callee.name, {});
          const entry = heapMap.get(instance.__heapId);
          entry.proto = callee.methods;
          if (callee.ctor) {
            invokeUserFunction(callee.ctor, args, instance, node);
          }
          return instance;
        }
        if (callee && callee.__type === 'native' && callee.fn) {
          return callee.fn(...args);
        }
        return allocHeap('Instance', node.callee.name || 'Object', {});
      }

      case 'CallExpression': {
        let thisVal = undefined;
        let callee;
        if (node.callee.type === 'MemberExpression') {
          const { obj, prop } = evalMember(node.callee, scope);
          if (node.optional && (obj === null || obj === undefined)) return undefined;
          thisVal = obj;
          callee = getMemberValue(obj, prop, node);
        } else {
          callee = evalExpr(node.callee, scope);
          if (node.optional && (callee === null || callee === undefined)) return undefined;
        }
        const args = evalArgs(node.arguments, scope);

        if (callee && callee.__consoleLevel) {
          const text = args.map((a) => (typeof a === 'string' ? a : formatVal(a))).join(' ');
          consoleLogs.push({ level: callee.__consoleLevel, text, step: steps.length });
          recordStep(
            node,
            `console.${callee.__consoleLevel}(${text})`,
            'consoleOut',
            { level: callee.__consoleLevel, text },
            `Printed "${text}" to console (${callee.__consoleLevel}).`
          );
          return undefined;
        }

        if (callee && callee.__isSetTimeout) {
          const cb = args[0];
          const delay = Number(args[1] || 0);
          const timerId = `timer-${timerSeq++}`;
          const label = `${cb?.name || 'timeoutCb'} (${delay}ms)`;
          webApis.push({ id: timerId, api: 'setTimeout', label, delay, cb, node, order: timerSeq });
          recordStep(
            node,
            `Web API: setTimeout(${delay}ms)`,
            'scheduleTimeout',
            { delay },
            `Registered setTimeout callback with Web APIs (${delay}ms timer).`
          );
          return timerSeq;
        }

        if (callee && callee.__isQueueMicrotask) {
          const cb = args[0];
          const label = `${cb?.name || 'microtask'}()`;
          microtaskQueue.push({
            id: `micro-${taskSeq++}`,
            label,
            source: 'queueMicrotask',
            node,
            run: () => invokeUserFunction(cb, [], undefined, node),
          });
          recordStep(
            node,
            `queueMicrotask: ${label}`,
            'queueMicrotask',
            { name: label },
            `Queued "${label}" directly into the Microtask Queue.`
          );
          return undefined;
        }

        if (callee && callee.__nodeHandler) {
          return callee.__nodeHandler(args, node);
        }

        return invokeUserFunction(callee, args, thisVal, node);
      }

      default:
        return undefined;
    }
  }

  function applyAssignOp(op, prev, right) {
    switch (op) {
      case '=': return right;
      case '+=': return prev + right;
      case '-=': return prev - right;
      case '*=': return prev * right;
      case '/=': return prev / right;
      default: return right;
    }
  }

  function execBlock(statements, scope) {
    for (const stmt of statements) {
      execStatement(stmt, scope);
    }
  }

  function execStatement(node, scope) {
    if (!node) return;
    switch (node.type) {
      case 'EmptyStatement':
        return;

      case 'ImportDeclaration': {
        const modName = node.source?.value || 'module';
        const resolver = runtimeExtras?.__resolveImport
          ? runtimeExtras.__resolveImport({
              allocHeap,
              createPromiseObj,
              webApis,
              taskQueue,
              microtaskQueue,
              recordStep,
              formatVal,
              invokeUserFunction,
              consoleLogs,
            })
          : null;
        const modVal = resolver?.fn ? resolver.fn(modName) : {};
        for (const spec of node.specifiers || []) {
          const localName = spec.local?.name;
          if (!localName) continue;
          const imported =
            spec.type === 'ImportSpecifier' && modVal && spec.imported?.name in modVal
              ? modVal[spec.imported.name]
              : modVal;
          scope.bindings.set(localName, { kind: 'import', value: imported });
        }
        recordStep(
          node,
          `import "${modName}"`,
          'declareVar',
          { kind: 'import', name: modName, value: `module("${modName}")` },
          `Imported bindings from "${modName}".`
        );
        return;
      }

      case 'ExportNamedDeclaration': {
        if (node.declaration) execStatement(node.declaration, scope);
        return;
      }

      case 'ExportDefaultDeclaration': {
        if (node.declaration) {
          if (node.declaration.type === 'FunctionDeclaration' || node.declaration.type === 'ClassDeclaration') {
            execStatement(node.declaration, scope);
          } else {
            evalExpr(node.declaration, scope);
          }
        }
        return;
      }

      case 'BlockStatement': {
        const blockScope = {
          id: `block-${steps.length}`,
          name: 'Block',
          kind: 'block',
          parent: scope,
          bindings: new Map(),
        };
        execBlock(node.body, blockScope);
        return;
      }

      case 'VariableDeclaration': {
        const targetScope = node.kind === 'var' ? findFunctionScope(scope) : scope;
        for (const decl of node.declarations) {
          const val = decl.init ? evalExpr(decl.init, scope) : undefined;
          const bound = bindPattern(decl.id, val, node.kind, targetScope);
          for (const item of bound) {
            recordStep(
              node,
              `${node.kind} ${item.name} = ${formatVal(item.value)}`,
              'declareVar',
              { kind: node.kind, name: item.name, value: formatVal(item.value) },
              `Declared ${node.kind} "${item.name}" = ${formatVal(item.value)}.`
            );
          }
        }
        return;
      }

      case 'FunctionDeclaration': {
        if (node.id && !scope.bindings.has(node.id.name)) {
          const fnVal = createFunctionValue(node.id.name, node.params, node.body, scope, node.async, node.loc);
          scope.bindings.set(node.id.name, { kind: 'function', value: fnVal });
        }
        return;
      }

      case 'ClassDeclaration': {
        const methods = {};
        let ctor = null;
        for (const el of node.body.body) {
          if (el.type === 'MethodDefinition') {
            const fn = createFunctionValue(el.key.name, el.value.params, el.value.body, scope, el.value.async, el.loc);
            if (el.kind === 'constructor') ctor = fn;
            else methods[el.key.name] = fn;
          }
        }
        const clsVal = { __type: 'class', name: node.id.name, ctor, methods };
        scope.bindings.set(node.id.name, { kind: 'class', value: clsVal });
        recordStep(
          node,
          `class ${node.id.name}`,
          'declareVar',
          { kind: 'class', name: node.id.name, value: `class ${node.id.name}` },
          `Defined class "${node.id.name}".`
        );
        return;
      }

      case 'ExpressionStatement':
        evalExpr(node.expression, scope);
        return;

      case 'ReturnStatement': {
        const val = node.argument ? evalExpr(node.argument, scope) : undefined;
        throw new ReturnSignal(val);
      }

      case 'IfStatement': {
        const cond = Boolean(evalExpr(node.test, scope));
        recordStep(
          node.test,
          `if (${cond})`,
          'branchTaken',
          { cond: 'condition', result: String(cond), branch: cond ? 'if' : node.alternate ? 'else' : 'skip' },
          `Evaluated condition as ${cond}; ${cond ? 'entering if block' : node.alternate ? 'entering else branch' : 'skipping block'}.`
        );
        if (cond) {
          execStatement(node.consequent, scope);
        } else if (node.alternate) {
          execStatement(node.alternate, scope);
        }
        return;
      }

      case 'WhileStatement': {
        while (Boolean(evalExpr(node.test, scope))) {
          iterationCounter += 1;
          if (iterationCounter > MAX_ITERATIONS) {
            throw new Error(`Loop iteration limit (${MAX_ITERATIONS}) exceeded.`);
          }
          recordStep(node.test, 'while loop check (true)', 'loopCheck', { cond: 'while', result: 'true' }, 'While condition is true; executing loop body.');
          try {
            execStatement(node.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'ForStatement': {
        const loopScope = {
          id: `for-${steps.length}`,
          name: 'For Loop',
          kind: 'block',
          parent: scope,
          bindings: new Map(),
        };
        if (node.init) {
          if (node.init.type === 'VariableDeclaration') execStatement(node.init, loopScope);
          else evalExpr(node.init, loopScope);
        }
        while (!node.test || Boolean(evalExpr(node.test, loopScope))) {
          iterationCounter += 1;
          if (iterationCounter > MAX_ITERATIONS) {
            throw new Error(`Loop iteration limit (${MAX_ITERATIONS}) exceeded.`);
          }
          if (node.test) {
            recordStep(node.test, 'for loop check (true)', 'loopCheck', { cond: 'for', result: 'true' }, 'Loop condition is true; running iteration.');
          }
          try {
            execStatement(node.body, loopScope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (!(sig instanceof ContinueSignal)) throw sig;
          }
          if (node.update) evalExpr(node.update, loopScope);
        }
        return;
      }

      case 'DoWhileStatement': {
        do {
          iterationCounter += 1;
          if (iterationCounter > MAX_ITERATIONS) {
            throw new Error(`Loop iteration limit (${MAX_ITERATIONS}) exceeded.`);
          }
          try {
            execStatement(node.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (!(sig instanceof ContinueSignal)) throw sig;
          }
        } while (Boolean(evalExpr(node.test, scope)));
        return;
      }

      case 'SwitchStatement': {
        const disc = evalExpr(node.discriminant, scope);
        let matched = false;
        try {
          for (const sc of node.cases) {
            if (!matched) {
              if (sc.test === null || evalExpr(sc.test, scope) === disc) {
                matched = true;
              }
            }
            if (matched) {
              execBlock(sc.consequent, scope);
            }
          }
        } catch (sig) {
          if (!(sig instanceof BreakSignal)) throw sig;
        }
        return;
      }

      case 'ForOfStatement': {
        const iterVal = evalExpr(node.right, scope);
        const items = typeof iterVal === 'string'
          ? [...iterVal]
          : isHeapObject(iterVal)
          ? heapMap.get(iterVal.__heapId)?.data || []
          : [];
        for (const item of items) {
          iterationCounter += 1;
          if (iterationCounter > MAX_ITERATIONS) throw new Error(`Loop iteration limit (${MAX_ITERATIONS}) exceeded.`);
          const iterScope = {
            id: `forof-${steps.length}`,
            name: 'For-Of',
            kind: 'block',
            parent: scope,
            bindings: new Map(),
          };
          if (node.left.type === 'VariableDeclaration') {
            bindPattern(node.left.declarations[0].id, item, node.left.kind, iterScope);
          }
          try {
            execStatement(node.body, iterScope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (!(sig instanceof ContinueSignal)) throw sig;
          }
        }
        return;
      }

      case 'BreakStatement':
        throw new BreakSignal();

      case 'ContinueStatement':
        throw new ContinueSignal();

      case 'ThrowStatement':
        throw new UserThrowSignal(evalExpr(node.argument, scope));

      case 'TryStatement': {
        try {
          execStatement(node.block, scope);
        } catch (err) {
          if (err instanceof ReturnSignal || err instanceof BreakSignal || err instanceof ContinueSignal) {
            throw err;
          }
          if (node.handler) {
            const catchScope = {
              id: `catch-${steps.length}`,
              name: 'Catch',
              kind: 'block',
              parent: scope,
              bindings: new Map(),
            };
            if (node.handler.param) {
              const errVal = err instanceof UserThrowSignal ? err.value : err.message;
              bindPattern(node.handler.param, errVal, 'let', catchScope);
            }
            recordStep(node.handler, 'Entered catch block', 'branchTaken', { cond: 'error', result: 'caught', branch: 'catch' }, 'Caught thrown error in catch block.');
            execStatement(node.handler.body, catchScope);
          } else {
            throw err;
          }
        } finally {
          if (node.finalizer) {
            execStatement(node.finalizer, scope);
          }
        }
        return;
      }

      default:
        return;
    }
  }

  function runEventLoop() {
    while (microtaskQueue.length > 0 || webApis.length > 0 || taskQueue.length > 0) {
      // 1. Always drain Microtask Queue first whenever Call Stack is empty
      while (microtaskQueue.length > 0) {
        eventLoopTick += 1;
        eventLoopPhase = 'Draining Microtask Queue';
        const nextMicro = microtaskQueue.shift();
        eventLoopDesc = `Moving microtask "${nextMicro.label}" to Call Stack.`;
        recordStep(
          nextMicro.node,
          `Event Loop → Microtask`,
          'eventLoopMicro',
          { name: nextMicro.label },
          `Event Loop: Call Stack is empty, draining microtask "${nextMicro.label}".`
        );
        nextMicro.run();
      }

      // 2. Move earliest Web API timer into Task Queue if Task Queue is empty
      if (taskQueue.length === 0 && webApis.length > 0) {
        webApis.sort((a, b) => a.delay - b.delay || a.order - b.order);
        const readyTimer = webApis.shift();
        taskQueue.push({
          id: `macro-${taskSeq++}`,
          label: readyTimer.label,
          delay: readyTimer.delay,
          cb: readyTimer.cb,
          node: readyTimer.node,
        });
        eventLoopPhase = 'Web API → Task Queue';
        eventLoopDesc = `Timer (${readyTimer.delay}ms) completed and moved callback to Task Queue.`;
        recordStep(
          readyTimer.node,
          `Timer Ready → Task Queue`,
          'moveMacrotask',
          { name: readyTimer.label },
          `Web APIs timer (${readyTimer.delay}ms) completed and queued callback in Task Queue.`
        );
      }

      // 3. Dequeue one Macrotask from Task Queue
      if (taskQueue.length > 0) {
        eventLoopTick += 1;
        const nextMacro = taskQueue.shift();
        eventLoopPhase = 'Running Macrotask';
        eventLoopDesc = `Dequeued "${nextMacro.label}" from Task Queue onto Call Stack.`;
        recordStep(
          nextMacro.node,
          `Event Loop → Task Queue`,
          'eventLoopMacro',
          { name: nextMacro.label },
          `Event Loop: Microtasks empty, moving "${nextMacro.label}" from Task Queue onto Call Stack.`
        );
        if (nextMacro.cb) {
          invokeUserFunction(nextMacro.cb, [], undefined, nextMacro.node);
        }
      }
    }
  }

  // Begin trace
  let runtimeError = null;
  try {
    hoistDeclarations(ast.body, globalScope);
    recordStep(
      ast.body[0] || ast,
      'Program Start (Hoisting)',
      'programStart',
      {},
      'Created Global Execution Context and hoisted function/var declarations.'
    );

    execBlock(ast.body, globalScope);
    runEventLoop();

    callStack.pop(); // Pop global frame at end
    eventLoopPhase = 'Idle';
    eventLoopDesc = 'Call Stack and all Event Loop queues are empty.';
    recordStep(
      ast.body[ast.body.length - 1] || ast,
      'Execution Complete',
      'programEnd',
      {},
      'Execution finished: Call Stack is empty and all queues are drained.'
    );
  } catch (err) {
    const errMessage = err instanceof UserThrowSignal ? formatVal(err.value) : err.message;
    runtimeError = {
      name: 'RuntimeError',
      message: errMessage,
      line: steps[steps.length - 1]?.line || 1,
    };
    consoleLogs.push({ level: 'error', text: errMessage, step: steps.length });
    recordStep(
      ast,
      'Runtime Error',
      'consoleOut',
      { level: 'error', text: errMessage },
      `Execution stopped with error: ${errMessage}`
    );
  }

  return {
    supported: true,
    steps,
    error: runtimeError,
  };
}

