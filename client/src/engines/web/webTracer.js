/**
 * Real HTML5 & CSS3 Parsing, DOM Tree, Specificity & Render Pipeline Tracer.
 * Works purely in JS (runs identically in browser and Node tests).
 */

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function parseAttributes(attrStr) {
  const attrs = {};
  const re = /([A-Za-z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? 'true';
  }
  return attrs;
}

export function traceHtml5(code) {
  const steps = [];
  const root = { id: 'dom-doc', tag: '#document', line: 1, attrs: {}, children: [] };
  const stack = [root];
  const tokens = [];
  const consoleLogs = [];

  const lines = code.split('\n');
  function lineAt(offset) {
    let pos = 0;
    for (let i = 0; i < lines.length; i++) {
      pos += lines[i].length + 1;
      if (offset < pos) return i + 1;
    }
    return lines.length;
  }

  function cloneTree(node) {
    return {
      id: node.id,
      tag: node.tag,
      text: node.text,
      attrs: { ...node.attrs },
      children: node.children.map(cloneTree),
    };
  }

  function pushStep(line, label, phase, activeNode, explanation) {
    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      console: [...consoleLogs],
      webData: {
        mode: 'html5',
        phase,
        stages: ['1. Tokenize HTML', '2. Build DOM Tree', '3. Resolve Attributes', '4. Layout & Paint'],
        domTree: cloneTree(root),
        activeNode,
        tokens: tokens.slice(-10),
        previewHtml: code,
      },
    });
  }

  pushStep(1, 'Initialize HTML5 Parser', '1. Tokenize HTML', null, 'Browser starts parsing raw HTML bytes into tokens.');

  const tagOrTextRe = /<!--[\s\S]*?-->|<\/([A-Za-z0-9-]+)\s*>|<([A-Za-z0-9-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match;
  let nodeSeq = 1;

  while ((match = tagOrTextRe.exec(code)) !== null) {
    const line = lineAt(match.index);
    if (match[0].startsWith('<!--')) continue;

    if (match[1]) {
      // Closing tag </tag>
      const closeTag = match[1].toLowerCase();
      tokens.push({ type: 'EndTag', value: `</${closeTag}>`, line });
      if (stack.length > 1 && stack[stack.length - 1].tag === closeTag) {
        const closed = stack.pop();
        pushStep(line, `Close </${closeTag}>`, '2. Build DOM Tree', { tag: closeTag, attrs: closed.attrs }, `Closed <${closeTag}> and returned to parent <${stack[stack.length - 1].tag}>.`);
      }
    } else if (match[2]) {
      // Opening or self-closing tag
      const tag = match[2].toLowerCase();
      const attrs = parseAttributes(match[3] || '');
      const selfClosing = Boolean(match[4]) || VOID_TAGS.has(tag);
      const node = { id: `dom-${nodeSeq++}`, tag, line, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      tokens.push({ type: 'StartTag', value: `<${tag}>`, line });
      const attrCount = Object.keys(attrs).length;
      if (!selfClosing) {
        stack.push(node);
      }
      pushStep(
        line,
        `Parse <${tag}>`,
        attrCount > 0 ? '3. Resolve Attributes' : '2. Build DOM Tree',
        { tag, attrs },
        `Created DOM element <${tag}>${attrCount ? ` with ${attrCount} attribute(s)` : ''} inside <${stack[selfClosing ? stack.length - 1 : stack.length - 2].tag}>.`
      );
    } else if (match[5]) {
      const txt = match[5].replace(/\s+/g, ' ').trim();
      if (txt) {
        const textNode = { id: `dom-${nodeSeq++}`, tag: '#text', text: txt, attrs: {}, children: [] };
        stack[stack.length - 1].children.push(textNode);
        tokens.push({ type: 'Text', value: txt, line });
        pushStep(line, `Text "${txt.slice(0, 20)}"`, '2. Build DOM Tree', { tag: '#text', text: txt, attrs: {} }, `Appended text node "${txt}" to <${stack[stack.length - 1].tag}>.`);
      }
    }
  }

  consoleLogs.push({ level: 'info', text: `DOM Tree constructed with ${nodeSeq - 1} node(s).`, step: steps.length });
  pushStep(lines.length, 'Render & Paint Complete', '4. Layout & Paint', null, 'DOM Tree construction finished; browser computed layout and painted the page.');

  return { supported: true, steps, error: null };
}

function computeSpecificity(selector) {
  let ids = 0;
  let classes = 0;
  let tags = 0;
  const parts = selector.split(/[\s>+~]+/).filter(Boolean);
  for (const part of parts) {
    const idMatches = part.match(/#[A-Za-z0-9_-]+/g);
    if (idMatches) ids += idMatches.length;
    const clsMatches = part.match(/(\.[A-Za-z0-9_-]+|:[A-Za-z0-9_-]+|\[[^\]]+\])/g);
    if (clsMatches) classes += clsMatches.length;
    const stripped = part.replace(/#[A-Za-z0-9_-]+|\.[A-Za-z0-9_-]+|:[A-Za-z0-9_-]+|\[[^\]]+\]/g, '');
    if (stripped && stripped !== '*') tags += 1;
  }
  return {
    tuple: `(${ids}, ${classes}, ${tags})`,
    score: ids * 100 + classes * 10 + tags,
  };
}

export function traceCss3(code) {
  const steps = [];
  const rules = [];
  const consoleLogs = [];
  const cleanCode = code.replace(/\/\*[\s\S]*?\*\//g, '');
  const lines = cleanCode.split('\n');

  function lineAt(offset) {
    let pos = 0;
    for (let i = 0; i < lines.length; i++) {
      pos += lines[i].length + 1;
      if (offset < pos) return i + 1;
    }
    return lines.length;
  }

  function pushStep(line, label, phase, activeRule, explanation) {
    steps.push({
      stepIndex: steps.length,
      line,
      endLine: line,
      label,
      explanation,
      console: [...consoleLogs],
      webData: {
        mode: 'css3',
        phase,
        stages: ['1. Parse CSSOM Rules', '2. Compute Specificity', '3. Resolve Cascade', '4. Layout & Paint'],
        rules: rules.map((r) => ({ ...r, declarations: { ...r.declarations } })),
        activeRule,
        previewCss: code,
      },
    });
  }

  pushStep(1, 'Initialize CSS Parser', '1. Parse CSSOM Rules', null, 'Browser parses stylesheet rules to construct the CSS Object Model (CSSOM).');

  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = ruleRe.exec(cleanCode)) !== null) {
    const selector = m[1].trim();
    const body = m[2].trim();
    const line = lineAt(m.index);
    const declarations = {};
    for (const decl of body.split(';')) {
      const idx = decl.indexOf(':');
      if (idx !== -1) {
        const prop = decl.slice(0, idx).trim();
        const val = decl.slice(idx + 1).trim();
        if (prop && val) declarations[prop] = val;
      }
    }
    const spec = computeSpecificity(selector);
    const rule = { selector, specificity: spec.tuple, score: spec.score, declarations, line };
    rules.push(rule);
    pushStep(
      line,
      `Rule: ${selector}`,
      '2. Compute Specificity',
      rule,
      `Parsed selector "${selector}" with specificity ${spec.tuple} and ${Object.keys(declarations).length} declaration(s).`
    );
  }

  const sortedBySpecificity = [...rules].sort((a, b) => b.score - a.score);
  consoleLogs.push({ level: 'info', text: `CSSOM parsed ${rules.length} rule(s). Highest specificity: ${sortedBySpecificity[0]?.selector || 'none'}`, step: steps.length });
  pushStep(
    lines.length,
    'Cascade & Paint Complete',
    '4. Layout & Paint',
    sortedBySpecificity[0] || null,
    'Resolved CSS cascade by specificity and source order, combined with DOM to form Render Tree and paint.'
  );

  return { supported: true, steps, error: null };
}
