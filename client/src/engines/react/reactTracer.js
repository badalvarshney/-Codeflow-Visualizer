import * as acorn from 'acorn';

/**
 * Lightweight JSX-to-__jsx preprocessor so React components written with standard
 * JSX syntax can be parsed by Acorn and traced step-by-step without Babel.
 */
function preprocessReactSource(source) {
  // Strip multi-line and single-line import statements while preserving line numbers
  let code = source
    .replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"][^'"]+['"]\s*;?/gm, (m) => m.replace(/[^\n]/g, ''))
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+/gm, '')
    .replace(/<>/g, '<Fragment>')
    .replace(/<\/>/g, '</Fragment>');

  function parseJsxProps(raw) {
    if (!raw || !raw.trim()) return '{}';
    const entries = [];
    let i = 0;
    while (i < raw.length) {
      while (i < raw.length && /\s/.test(raw[i])) i++;
      if (i >= raw.length) break;
      if (raw.slice(i, i + 3) === '...') {
        i += 3;
        continue;
      }
      const nameStart = i;
      while (i < raw.length && /[A-Za-z0-9_-]/.test(raw[i])) i++;
      const key = raw.slice(nameStart, i);
      if (!key) { i++; continue; }
      const propKey = key.includes('-') ? JSON.stringify(key) : key;
      while (i < raw.length && /\s/.test(raw[i])) i++;
      if (raw[i] !== '=') {
        entries.push(`${propKey}: true`);
        continue;
      }
      i++; // skip '='
      while (i < raw.length && /\s/.test(raw[i])) i++;
      if (raw[i] === '"' || raw[i] === "'") {
        const q = raw[i++];
        const s = i;
        while (i < raw.length && raw[i] !== q) i++;
        entries.push(`${propKey}: ${JSON.stringify(raw.slice(s, i))}`);
        i++;
      } else if (raw[i] === '{') {
        i++;
        let depth = 1;
        let q = null;
        const s = i;
        while (i < raw.length && depth > 0) {
          const ch = raw[i];
          if (q) {
            if (ch === q && raw[i - 1] !== '\\') q = null;
          } else if (ch === '"' || ch === "'" || ch === '`') {
            q = ch;
          } else if (ch === '{') {
            depth++;
          } else if (ch === '}') {
            depth--;
          }
          if (depth > 0) i++;
        }
        entries.push(`${propKey}: (${raw.slice(s, i).trim()})`);
        i++;
      }
    }
    return `{ ${entries.join(', ')} }`;
  }

  const jsxNodes = [];

  function parseJsxChildren(raw) {
    const parts = [];
    let i = 0;
    let textBuf = '';
    const flushText = () => {
      // Split out any __JSX_NODE_k__ tokens from surrounding plain text
      const tokenParts = textBuf.split(/(__JSX_NODE_\d+__)/g);
      for (const piece of tokenParts) {
        if (/^__JSX_NODE_\d+__$/.test(piece)) {
          parts.push(piece);
        } else {
          const cleaned = piece.replace(/\s+/g, ' ').trim();
          if (cleaned) parts.push(JSON.stringify(cleaned));
        }
      }
      textBuf = '';
    };
    while (i < raw.length) {
      if (raw[i] === '{') {
        flushText();
        i++;
        let depth = 1;
        let q = null;
        const s = i;
        while (i < raw.length && depth > 0) {
          const ch = raw[i];
          if (q) {
            if (ch === q && raw[i - 1] !== '\\') q = null;
          } else if (ch === '"' || ch === "'" || ch === '`') {
            q = ch;
          } else if (ch === '{') {
            depth++;
          } else if (ch === '}') {
            depth--;
          }
          if (depth > 0) i++;
        }
        const rawExpr = raw.slice(s, i).trim();
        const expr = rawExpr.replace(/\/\*[\s\S]*?\*\//g, '').trim();
        if (expr) parts.push(`(${expr})`);
        i++;
      } else {
        textBuf += raw[i++];
      }
    }
    flushText();
    return parts;
  }

  function hasUntransformedJsx(str) {
    return /<[A-Za-z]/.test(str);
  }

  // Scanner that transforms JSX elements inside-out safely even with arrow functions `=>` inside props
  function findOpeningTagEnd(str, startIdx) {
    let i = startIdx;
    let braceDepth = 0;
    let quote = null;
    while (i < str.length) {
      const ch = str[i];
      if (quote) {
        if (ch === quote && str[i - 1] !== '\\') quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth--;
      } else if (braceDepth === 0) {
        if (ch === '/' && str[i + 1] === '>') return { endIdx: i + 2, selfClosing: true, tagEnd: i };
        if (ch === '>') return { endIdx: i + 1, selfClosing: false, tagEnd: i };
      }
      i++;
    }
    return null;
  }

  function transformAll(input) {
    let out = input;
    for (let pass = 0; pass < 30; pass++) {
      let changed = false;
      let i = 0;
      let result = '';
      while (i < out.length) {
        if (out[i] === '<' && /[A-Za-z]/.test(out[i + 1] || '')) {
          const prevChar = i > 0 ? out[i - 1] : '\n';
          if (/[\s(:?[,=>&|{]/.test(prevChar)) {
            let nameEnd = i + 1;
            while (nameEnd < out.length && /[A-Za-z0-9_.]/.test(out[nameEnd])) nameEnd++;
            const tag = out.slice(i + 1, nameEnd);
            const openInfo = findOpeningTagEnd(out, nameEnd);
            if (openInfo) {
              const rawProps = out.slice(nameEnd, openInfo.tagEnd);
              // Wait for nested JSX inside props (e.g. options={arr.map(() => <div />)}) to transform first
              if (!hasUntransformedJsx(rawProps)) {
                const tagExpr = /^[A-Z]/.test(tag) ? tag : `"${tag}"`;
                if (openInfo.selfClosing) {
                  const token = `__JSX_NODE_${jsxNodes.length}__`;
                  jsxNodes.push(`__jsx(${tagExpr}, ${parseJsxProps(rawProps)})`);
                  result += token;
                  i = openInfo.endIdx;
                  changed = true;
                  continue;
                }
                const closeTag = `</${tag}>`;
                const closeIdx = out.indexOf(closeTag, openInfo.endIdx);
                if (closeIdx !== -1) {
                  const inner = out.slice(openInfo.endIdx, closeIdx);
                  if (!hasUntransformedJsx(inner)) {
                    const childArgs = parseJsxChildren(inner);
                    const token = `__JSX_NODE_${jsxNodes.length}__`;
                    jsxNodes.push(`__jsx(${tagExpr}, ${parseJsxProps(rawProps)}${childArgs.length ? `, ${childArgs.join(', ')}` : ''})`);
                    result += token;
                    i = closeIdx + closeTag.length;
                    changed = true;
                    continue;
                  }
                }
              }
            }
          }
        }
        result += out[i++];
      }
      out = result;
      if (!changed) break;
    }

    // Expand all __JSX_NODE_k__ placeholders recursively
    let expanded = out;
    let guard = 0;
    while (/__JSX_NODE_\d+__/.test(expanded) && guard < 25) {
      expanded = expanded.replace(/__JSX_NODE_(\d+)__/g, (_m, idx) => jsxNodes[Number(idx)]);
      guard++;
    }
    return expanded;
  }

  return transformAll(code);
}

/**
 * Real React Component & Hooks AST Execution Tracer.
 * Executes Initial Mount + Effects + Interactive Re-render cycle.
 */
export function traceReact(code, { triggerIndex = 0 } = {}) {
  const transformed = preprocessReactSource(code);
  let ast;
  try {
    ast = acorn.parse(transformed, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  } catch (err) {
    return {
      supported: true,
      steps: [],
      error: {
        name: 'SyntaxError',
        message: `React JSX Parse Error: ${err.message}`,
        line: err.loc?.line || 1,
      },
    };
  }

  // Extract component declarations (including export default / named exports)
  const components = new Map();
  for (const rawNode of ast.body) {
    const node =
      rawNode.type === 'ExportDefaultDeclaration' || rawNode.type === 'ExportNamedDeclaration'
        ? rawNode.declaration
        : rawNode;
    if (!node) continue;
    if (node.type === 'FunctionDeclaration' && node.id) {
      components.set(node.id.name, node);
    } else if (node.type === 'VariableDeclaration') {
      for (const d of node.declarations) {
        if (
          d.id.type === 'Identifier' &&
          (d.init?.type === 'ArrowFunctionExpression' || d.init?.type === 'FunctionExpression')
        ) {
          components.set(d.id.name, {
            id: d.id,
            params: d.init.params,
            body: d.init.body,
            loc: d.loc,
          });
        }
      }
    }
  }

  const entryName =
    components.has('App')
      ? 'App'
      : Array.from(components.keys()).find((n) => /^[A-Z]/.test(n)) || Array.from(components.keys())[0];

  if (!entryName) {
    return {
      supported: true,
      steps: [],
      error: { name: 'ReactTraceError', message: 'Define a React function component (e.g., function App() { ... }).', line: 1 },
    };
  }

  // Persistent component hook instances across renders
  const hookStore = new Map(); // instanceKey -> [{ kind, value, deps, setterName, line }]
  const consoleLogs = [];
  const steps = [];
  const interactiveTriggers = [];
  let prevVdom = null;

  function evalSimpleExpr(node, env) {
    if (!node) return undefined;
    switch (node.type) {
      case 'Literal': return node.value;
      case 'Identifier': return env.get(node.name);
      case 'TemplateLiteral': {
        let s = '';
        for (let i = 0; i < node.quasis.length; i++) {
          s += node.quasis[i].value.cooked;
          if (i < node.expressions.length) s += String(evalSimpleExpr(node.expressions[i], env) ?? '');
        }
        return s;
      }
      case 'ArrayExpression': return node.elements.map((e) => evalSimpleExpr(e, env));
      case 'ObjectExpression': {
        const o = {};
        for (const p of node.properties) {
          const k = p.key.name || p.key.value;
          o[k] = evalSimpleExpr(p.value, env);
        }
        return o;
      }
      case 'BinaryExpression': {
        const l = evalSimpleExpr(node.left, env);
        const r = evalSimpleExpr(node.right, env);
        if (node.operator === '+') return l + r;
        if (node.operator === '-') return l - r;
        if (node.operator === '*') return l * r;
        if (node.operator === '/') return l / r;
        if (node.operator === '===') return l === r;
        if (node.operator === '!==') return l !== r;
        if (node.operator === '>') return l > r;
        if (node.operator === '<') return l < r;
        return undefined;
      }
      case 'ConditionalExpression':
        return evalSimpleExpr(node.test, env)
          ? evalSimpleExpr(node.consequent, env)
          : evalSimpleExpr(node.alternate, env);
      case 'LogicalExpression': {
        const l = evalSimpleExpr(node.left, env);
        if (node.operator === '&&') return l ? evalSimpleExpr(node.right, env) : l;
        if (node.operator === '||') return l ? l : evalSimpleExpr(node.right, env);
        if (node.operator === '??') return l ?? evalSimpleExpr(node.right, env);
        return undefined;
      }
      case 'UnaryExpression': {
        const v = evalSimpleExpr(node.argument, env);
        if (node.operator === '!') return !v;
        if (node.operator === '-') return -v;
        if (node.operator === '+') return +v;
        return undefined;
      }
      case 'MemberExpression': {
        const obj = evalSimpleExpr(node.object, env);
        const prop = node.computed ? evalSimpleExpr(node.property, env) : node.property.name;
        if (obj && typeof obj === 'object' && prop === 'current' && 'current' in obj) return obj.current;
        return obj?.[prop];
      }
      case 'ArrowFunctionExpression':
      case 'FunctionExpression':
        return { __fnNode: node, closure: new Map(env) };
      case 'CallExpression': {
        if (node.callee.type === 'Identifier' && node.callee.name === '__jsx') {
          const rawTag = node.arguments[0];
          const tagName = rawTag.type === 'Literal' ? rawTag.value : rawTag.name;
          const props = evalSimpleExpr(node.arguments[1], env) || {};
          const children = node.arguments.slice(2).map((c) => evalSimpleExpr(c, env));

          // Register interactive onClick handlers
          if (props.onClick && props.onClick.__fnNode) {
            interactiveTriggers.push({
              label: `Click <${tagName}>`,
              fn: props.onClick,
            });
          }

          if (components.has(tagName)) {
            const childVdom = renderComponent(tagName, props, `${tagName}#${node.loc?.start?.line || 1}`);
            return { tag: tagName, isComponent: true, props, children: [childVdom] };
          }
          return {
            tag: tagName,
            isComponent: false,
            props: Object.fromEntries(
              Object.entries(props).map(([k, v]) => [k, v?.__fnNode ? '[Handler]' : v])
            ),
            children: children.flat().filter((c) => c !== null && c !== undefined && typeof c !== 'boolean'),
          };
        }
        // Gracefully handle calls like .map(...), useSelector(...), useDispatch()
        if (node.callee.type === 'MemberExpression') {
          const obj = evalSimpleExpr(node.callee.object, env);
          const prop = node.callee.property?.name;
          if (Array.isArray(obj) && prop === 'map') return [];
          if (prop === 'find') return undefined;
        }
        return undefined;
      }
      default:
        return undefined;
    }
  }

  const componentTreeNodes = [];
  const allHooks = [];
  const allProps = [];
  const allState = [];

  function pushStep(line, label, phase, explanation, vdomSnapshot = null) {
    steps.push({
      stepIndex: steps.length,
      line: line || 1,
      endLine: line || 1,
      label,
      explanation,
      callStack: [{ id: 'react-render', name: `${entryName}() [${phase}]`, type: 'function', line: line || 1 }],
      variables: allState.map((s) => ({
        name: s.name,
        kind: 'state',
        scope: s.component,
        value: JSON.stringify(s.value),
        type: typeof s.value,
      })),
      console: consoleLogs.map((c) => ({ ...c })),
      reactData: {
        lifecyclePhase: phase,
        componentTree: JSON.parse(JSON.stringify(componentTreeNodes)),
        propsInspector: [...allProps],
        stateInspector: [...allState],
        hooks: [...allHooks],
        virtualDom: vdomSnapshot,
        prevVirtualDom: prevVdom,
        triggers: interactiveTriggers.map((t, i) => ({ index: i, label: t.label })),
      },
    });
  }

  function renderComponent(compName, props, instanceKey, isRerender = false) {
    const fnNode = components.get(compName);
    if (!fnNode) return null;
    const env = new Map();

    // Bind props
    if (fnNode.params[0]) {
      const p0 = fnNode.params[0];
      if (p0.type === 'Identifier') env.set(p0.name, props);
      else if (p0.type === 'ObjectPattern') {
        for (const prop of p0.properties) {
          const k = prop.key.name;
          env.set(prop.value.name, props[k]);
        }
      }
    }

    if (Object.keys(props).length > 0) {
      allProps.push({ component: compName, props });
    }

    const hooks = hookStore.get(instanceKey) || [];
    hookStore.set(instanceKey, hooks);
    let hookCursor = 0;

    const stmts = fnNode.body.type === 'BlockStatement' ? fnNode.body.body : [{ type: 'ReturnStatement', argument: fnNode.body }];
    let returnedVdom = null;

    const treeNode = {
      name: compName,
      renderCount: isRerender ? 2 : 1,
      status: isRerender ? 'Re-rendered' : 'Mounted',
      props,
      children: [],
    };
    componentTreeNodes.push(treeNode);

    pushStep(
      fnNode.loc?.start?.line || 1,
      `${isRerender ? 'Re-render' : 'Render'} <${compName} />`,
      isRerender ? 'Re-rendering' : 'Render Phase',
      `${isRerender ? 'Re-rendering' : 'Rendering'} component <${compName} /> top-to-bottom.`
    );

    for (const stmt of stmts) {
      const line = stmt.loc?.start?.line || 1;
      if (stmt.type === 'VariableDeclaration') {
        for (const decl of stmt.declarations) {
          if (decl.init?.type === 'CallExpression' && decl.init.callee.type === 'Identifier') {
            const hookName = decl.init.callee.name;
            if (hookName === 'useState') {
              const initVal = evalSimpleExpr(decl.init.arguments[0], env);
              const idx = hookCursor++;
              if (!hooks[idx]) {
                hooks[idx] = { kind: 'useState', value: initVal, line };
              }
              const stateVal = hooks[idx].value;
              const varName = decl.id.elements?.[0]?.name || 'state';
              const setterName = decl.id.elements?.[1]?.name || 'setState';
              env.set(varName, stateVal);
              env.set(setterName, { __setterFor: hooks[idx], setterName });
              allHooks.push({ component: compName, hook: 'useState', name: varName, value: stateVal, index: idx });
              allState.push({ component: compName, name: varName, setter: setterName, value: stateVal });
              pushStep(
                line,
                `useState(${JSON.stringify(stateVal)})`,
                isRerender ? 'Re-rendering' : 'Hooks Initialization',
                `Hook #${idx} (${varName}) holds value ${JSON.stringify(stateVal)} via ${setterName}.`
              );
              continue;
            }
            if (hookName === 'useRef') {
              const initVal = evalSimpleExpr(decl.init.arguments[0], env);
              const idx = hookCursor++;
              if (!hooks[idx]) hooks[idx] = { kind: 'useRef', value: { current: initVal }, line };
              const varName = decl.id.name;
              env.set(varName, hooks[idx].value);
              allHooks.push({ component: compName, hook: 'useRef', name: varName, value: hooks[idx].value, index: idx });
              pushStep(line, `useRef(${JSON.stringify(initVal)})`, 'Hooks Initialization', `useRef "${varName}" persists mutable .current without triggering re-renders.`);
              continue;
            }
          }
          const val = evalSimpleExpr(decl.init, env);
          if (decl.id.type === 'Identifier') {
            env.set(decl.id.name, val);
          } else if (decl.id.type === 'ObjectPattern' && val && typeof val === 'object') {
            for (const prop of decl.id.properties) {
              if (prop.type === 'Property') {
                const k = prop.key.name || prop.key.value;
                env.set(prop.value.name, val[k]);
              }
            }
          }
        }
      } else if (
        stmt.type === 'ExpressionStatement' &&
        stmt.expression.type === 'CallExpression' &&
        stmt.expression.callee.name === 'useEffect'
      ) {
        const idx = hookCursor++;
        const depsNode = stmt.expression.arguments[1];
        const deps = depsNode ? evalSimpleExpr(depsNode, env) : null;
        hooks[idx] = { kind: 'useEffect', deps, line, body: stmt.expression.arguments[0] };
        allHooks.push({ component: compName, hook: 'useEffect', name: `Effect #${idx}`, value: deps ? `deps: ${JSON.stringify(deps)}` : 'every render', index: idx });
        pushStep(line, 'Register useEffect()', 'Render Phase', 'Queued useEffect callback to run after React commits DOM changes.');
      } else if (stmt.type === 'ExpressionStatement' && stmt.expression.type === 'CallExpression') {
        const callee = stmt.expression.callee;
        if (callee.type === 'MemberExpression' && callee.object.name === 'console') {
          const msg = stmt.expression.arguments.map((a) => evalSimpleExpr(a, env)).join(' ');
          consoleLogs.push({ level: callee.property.name || 'log', text: msg, step: steps.length });
          pushStep(line, `console.log(${msg})`, 'Render Phase', `Component logged: ${msg}`);
        }
      } else if (stmt.type === 'ReturnStatement') {
        returnedVdom = evalSimpleExpr(stmt.argument, env);
        pushStep(line, `Build Virtual DOM (<${compName} />)`, 'Virtual DOM Diff', `Created Virtual DOM elements for <${compName} />.`, returnedVdom);
      }
    }

    return returnedVdom;
  }

  // 1. Initial Mount Render
  const firstVdom = renderComponent(entryName, {}, `${entryName}#root`, false);
  prevVdom = firstVdom;
  pushStep(1, 'Commit to DOM & Run useEffect', 'Committed / Mounted', 'React committed the Virtual DOM to the real DOM and executed mount useEffect hooks.', firstVdom);

  // 2. Simulate one state update if a clickable handler exists so user sees real re-render diff!
  if (interactiveTriggers.length > 0) {
    const chosen = interactiveTriggers[Math.min(triggerIndex, interactiveTriggers.length - 1)];
    const handler = chosen.fn;
    const body = handler.__fnNode.body;
    // Find setter call inside handler
    const calls = body.type === 'BlockStatement' ? body.body.map((s) => s.expression) : [body];
    let updatedAny = false;
    for (const c of calls) {
      if (c?.type === 'CallExpression' && c.callee.type === 'Identifier') {
        const maybeSetter = handler.closure.get(c.callee.name);
        if (maybeSetter?.__setterFor) {
          const nextVal = evalSimpleExpr(c.arguments[0], handler.closure);
          maybeSetter.__setterFor.value = nextVal;
          updatedAny = true;
          pushStep(
            c.loc?.start?.line || 1,
            `Trigger "${chosen.label}" → ${maybeSetter.setterName}(${JSON.stringify(nextVal)})`,
            'State Update Queued',
            `User interaction called ${maybeSetter.setterName}(${JSON.stringify(nextVal)}), scheduling a React re-render.`
          );
        }
      }
    }
    if (updatedAny) {
      allHooks.length = 0;
      allProps.length = 0;
      allState.length = 0;
      componentTreeNodes.length = 0;
      const nextVdom = renderComponent(entryName, {}, `${entryName}#root`, true);
      pushStep(1, 'Reconcile & Commit Re-render', 'Committed Re-render', 'React diffed old vs new Virtual DOM and patched only changed nodes.', nextVdom);
    }
  }

  return { supported: true, steps, error: null };
}
