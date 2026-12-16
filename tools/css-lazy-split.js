import postcss from 'postcss';

// Split the route CSS that PurgeCSS keeps for the initial graph from the rules
// that only lazy, user-triggered modules need. The initial sheet keeps its
// original source order. The lazy sheet receives the remaining rules in that
// same order and is appended only when one of those modules is imported.
//
// Both inputs come from the same source stylesheet, so a rule selector with
// the same ancestor at-rules and declarations is the same rule in both trees.
// We compare those exact keys instead of relying on positions, because
// PurgeCSS removes rules independently in each pass.

const normalize = text => String(text || '').replace(/\s+/g, ' ').trim();
const clean = text => normalize(String(text || '').replace(/\/\*[\s\S]*?\*\//g, ' '));

// PurgeCSS trims unused branches inside :is() and :where() in each pass, so the
// same source rule can arrive with a shorter argument list. Mask those
// functional arguments when matching keys; the full rule stays intact.
function keySelector(selector) {
  let result = '';
  for (let index = 0; index < selector.length; index += 1) {
    const rest = selector.slice(index);
    const open = rest.match(/^:(?:is|where)\(/i);
    if (!open) { result += selector[index]; continue; }
    const start = index + open[0].length;
    result += open[0] + '*';
    let depth = 1;
    let quote = '';
    let cursor = start;
    for (; cursor < selector.length && depth > 0; cursor += 1) {
      const char = selector[cursor];
      if (quote) {
        if (char === '\\') cursor += 1;
        else if (char === quote) quote = '';
        continue;
      }
      if (char === '"' || char === "'") quote = char;
      else if (char === '(') depth += 1;
      else if (char === ')') depth -= 1;
    }
    result += ')';
    index = cursor - 1;
  }
  return normalize(result);
}

function splitSelectors(selector) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quote = '';
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '(' || char === '[') depth += 1;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (char === ',' && depth === 0) {
      parts.push(selector.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(selector.slice(start));
  return parts.map(part => part.trim()).filter(Boolean);
}

function ruleBody(node) {
  return clean(node.nodes
    .filter(child => child.type !== 'comment')
    .map(child => child.toString())
    .join(';'));
}

function ancestorKey(stack) {
  return stack.join(' > ');
}

function ruleKey(stack, selector, body) {
  return `r|${ancestorKey(stack)}|${keySelector(selector)}|${clean(body)}`;
}

function atomicKey(stack, node) {
  const name = node.name.toLowerCase();
  const body = node.nodes ? clean(node.nodes.toString()) : '';
  const kind = /keyframes$/.test(name) || name === 'font-face' || name === 'property' ? 'a' : 's';
  return `${kind}|${ancestorKey(stack)}|@${name} ${clean(node.params)}|${body}`;
}

function isContainer(node) {
  if (node.type !== 'atrule' || !node.nodes) return false;
  const name = node.name.toLowerCase();
  if (/keyframes$/.test(name) || name === 'font-face' || name === 'property' || name === 'page') return false;
  return node.nodes.some(child => child.type === 'rule' || child.type === 'atrule');
}

function isEmptyBlock(node) {
  return node.type === 'atrule' && Boolean(node.nodes)
    && !node.nodes.some(child => child.type === 'rule' || child.type === 'atrule' || child.type === 'decl');
}

function collectKeys(root) {
  const counts = new Map();
  const add = key => counts.set(key, (counts.get(key) || 0) + 1);
  function walk(node, stack) {
    for (const child of node.nodes || []) {
      if (child.type === 'comment') continue;
      if (child.type === 'rule') {
        const body = ruleBody(child);
        for (const selector of splitSelectors(child.selector)) add(ruleKey(stack, selector, body));
      } else if (child.type === 'atrule') {
        if (isEmptyBlock(child)) continue;
        if (isContainer(child)) walk(child, [...stack, `@${child.name.toLowerCase()} ${clean(child.params)}`]);
        else if (!(child.name.toLowerCase() === 'layer' && !child.nodes)) add(atomicKey(stack, child));
      }
    }
  }
  walk(root, []);
  return counts;
}

function collectLayerOrder(root) {
  const names = [];
  function walk(node) {
    for (const child of node.nodes || []) {
      if (child.type === 'atrule' && child.name.toLowerCase() === 'layer' && child.nodes) {
        const name = normalize(child.params);
        if (name && !names.includes(name)) names.push(name);
      }
      if (child.nodes) walk(child);
    }
  }
  walk(root);
  return names;
}

export function splitCssForLazyLoad(fullCss, initialCss) {
  const fullRoot = postcss.parse(fullCss);
  const initialRoot = postcss.parse(initialCss);
  const remaining = collectKeys(initialRoot);
  const rules = new Map();
  const atomics = new Map();
  const statements = [];

  function decide(node, stack) {
    if (node.type === 'comment') return;
    if (node.type === 'rule') {
      const body = ruleBody(node);
      const initial = [];
      const late = [];
      for (const selector of splitSelectors(node.selector)) {
        const key = ruleKey(stack, selector, body);
        const count = remaining.get(key) || 0;
        if (count > 0) {
          remaining.set(key, count - 1);
          initial.push(selector);
        } else {
          late.push(selector);
        }
      }
      rules.set(node, { initial, late });
      return;
    }
    if (node.type !== 'atrule') return;
    if (isEmptyBlock(node)) return;
    if (isContainer(node)) {
      const nextStack = [...stack, `@${node.name.toLowerCase()} ${clean(node.params)}`];
      for (const child of node.nodes) decide(child, nextStack);
      return;
    }
    const key = atomicKey(stack, node);
    const count = remaining.get(key) || 0;
    const keepInitial = count > 0;
    if (keepInitial) remaining.set(key, count - 1);
    const isLayerOrder = node.name.toLowerCase() === 'layer' && !node.nodes;
    atomics.set(node, { key, initial: keepInitial || isLayerOrder, late: !keepInitial && !isLayerOrder });
    statements.push(node);
  }
  for (const child of fullRoot.nodes) decide(child, []);

  const layerOrder = collectLayerOrder(fullRoot);

  function build(mode) {
    const root = postcss.root();
    function append(node, stack, parent) {
      if (node.type === 'comment') return;
      if (node.type === 'rule') {
        const decision = rules.get(node);
        const selectors = decision?.[mode] || [];
        if (!selectors.length) return;
        parent.append(node.clone({ selector: selectors.join(',') }));
        return;
      }
      if (node.type !== 'atrule') return;
      if (isEmptyBlock(node)) return;
      if (isContainer(node)) {
        const nextStack = [...stack, `@${node.name.toLowerCase()} ${clean(node.params)}`];
        const wrapper = node.clone({ nodes: [] });
        for (const child of node.nodes) append(child, nextStack, wrapper);
        if (wrapper.nodes.length) parent.append(wrapper);
        return;
      }
      const decision = atomics.get(node);
      if (decision?.[mode]) parent.append(node.clone());
    }
    for (const child of fullRoot.nodes) append(child, [], root);
    if (mode === 'initial' && layerOrder.length > 1) {
      const order = postcss.atRule({ name: 'layer', params: layerOrder.join(',') });
      root.prepend(order);
    }
    return root;
  }

  const initialTree = build('initial');
  const lateTree = build('late');

  // A mismatch means a selector was lost from the initial sheet or left
  // unmatched because the two purged trees changed format. Fail loudly so a
  // build cannot silently ship an unstyled control.
  const expected = collectKeys(initialRoot);
  const actual = collectKeys(initialTree);
  const lost = [];
  const extra = [];
  for (const [key, count] of expected) if ((actual.get(key) || 0) !== count) lost.push(key);
  for (const [key, count] of actual) if (!expected.has(key) && count > 0) extra.push(key);
  if (lost.length || extra.length) {
    if (process.env.CODEFIELD_CSS_SPLIT_DEBUG === '1') {
      console.error('LOST', lost.slice(0, 8));
      console.error('EXTRA', extra.slice(0, 8));
    }
    throw new Error(`Lazy CSS split lost ${lost.length} and added ${extra.length} initial rule key(s).`);
  }

  return { initialCss: initialTree.toString(), lateCss: lateTree.toString() };
}
