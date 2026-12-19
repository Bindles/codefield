// Acorn supplies exact statement boundaries, including unbraced loops and branches.
// Edits use original offsets so trace rows always point into the learner's source.
export function traceJavaScript(source, parse, options = {}) {
  const ast = parse(source,{ecmaVersion:'latest',locations:true});
  let probe = '__cfObserve';
  while (source.includes(probe)) probe += '_';
  const frames = options.frames === true;
  const errorName = probe + 'Error';
  const edits = new Map();
  const iteratorCallbacks = new Set(['map','flatMap','filter','forEach','reduce','reduceRight','some','every','find','findIndex']);
  function insert(offset, text) { edits.set(offset,(edits.get(offset) || '') + text); }
  function names(pattern, set) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') set.add(pattern.name);
    else if (pattern.type === 'ObjectPattern') pattern.properties.forEach(p => names(p.value || p.argument,set));
    else if (pattern.type === 'ArrayPattern') pattern.elements.forEach(p => names(p,set));
    else names(pattern.left || pattern.argument,set);
  }
  function children(node) {
    return Object.values(node).flatMap(v => Array.isArray(v) ? v : [v]).filter(v => v && typeof v.type === 'string');
  }
  function collectVars(node, set) {
    if (/Function/.test(node.type) || node.type === 'ClassDeclaration') return;
    if (node.type === 'VariableDeclaration' && node.kind==='var') node.declarations.forEach(d => names(d.id,set));
    children(node).forEach(n => collectVars(n,set));
  }
  function functionName(node, parent) {
    if (node.id?.name) return node.id.name;
    if (parent?.type === 'VariableDeclarator' && parent.id?.type === 'Identifier') return parent.id.name;
    if (parent?.type === 'Property' && parent.key) return parent.key.name || parent.key.value || 'method';
    if (parent?.type === 'AssignmentExpression' && parent.left?.type === 'Identifier') return parent.left.name;
    if (node.type === 'ArrowFunctionExpression' && parent?.type === 'CallExpression') return 'callback';
    return 'anonymous';
  }
  function wrapFunction(node, parent) {
    if (!frames || !node.body || node.body.type !== 'BlockStatement') return;
    // Keep directive prologues in place; wrapping them in try would change strict mode.
    if ((node.body.body || []).some(statement => statement.type === 'ExpressionStatement' && typeof statement.directive === 'string')) return;
    const params = (node.params || []).filter(param => param.type === 'Identifier').map(param => param.name);
    const reads = '[' + params.map(name => '[' + JSON.stringify(name) + ',()=>' + name + ']').join(',') + ']';
    insert(node.body.start + 1, 'try{' + probe + '.call(' + node.loc.start.line + ',' + JSON.stringify(functionName(node, parent)) + ',' + reads + ');');
    insert(node.body.end - 1, '}catch(' + errorName + '){' + probe + '.fail();throw ' + errorName + ';}finally{' + probe + '.leave(' + node.loc.end.line + ');}');
  }
  function walk(node, parent, bindings) {
    if (/Function/.test(node.type)) {
      bindings = new Set(bindings);
      node.params.forEach(p => names(p,bindings));
      collectVars(node.body,bindings);
      wrapFunction(node, parent);
    }
    if (node.type==='Program' || node.type==='BlockStatement' || node.type==='SwitchStatement' || node.type==='CatchClause' || node.type.startsWith('For')) {
      bindings=new Set(bindings);
      const statements=node.type==='SwitchStatement'?node.cases.flatMap(c=>c.consequent):
        Array.isArray(node.body)?node.body:[node.init || node.left];
      for(const declaration of statements) {
        if(declaration?.type==='VariableDeclaration')declaration.declarations.forEach(d=>names(d.id,bindings));
      }
      if(node.type==='CatchClause')names(node.param,bindings);
    }
    const list = [...bindings].slice(0,50);
    const read = '[' + list.map(n => '['+JSON.stringify(n)+',()=>'+n+']').join(',') + ']';
    const call = (label,line=node.loc.start.line) => probe+'('+line+','+JSON.stringify(label)+','+read+')';
    const sequence = parent && (parent.body?.includes?.(node) || parent.consequent?.includes?.(node));
    if (frames && node.type === 'ThrowStatement' && node.argument) {
      insert(node.argument.start, probe + '.throwError(' + node.loc.start.line + ',(');
      walk(node.argument, node, bindings);
      insert(node.argument.end, '))');
      return;
    }
    // `map`, `filter`, `forEach`, and the other array iterators call a block
    // once per input. Wrap that block so the trace records the value the block
    // produced, not only the item that went in. `this` and all arguments are
    // forwarded unchanged, so the user's callback behaves exactly as before.
    if (node.type === 'CallExpression' && node.arguments?.length) {
      const callee = node.callee;
      const method = callee?.type === 'MemberExpression'
        ? (callee.computed ? callee.property?.value : callee.property?.name)
        : null;
      const callback = node.arguments[0];
      if (iteratorCallbacks.has(method) && callback && /Function/.test(callback.type)) {
        const params = Array.isArray(callback.params) ? callback.params : [];
        const names = params.filter(param => param.type === 'Identifier').map(param => param.name);
        insert(callback.start, probe + '.wrap(' + callback.loc.start.line + ',' + JSON.stringify(names) + ',' + read + ',(');
        insert(callback.end, '))');
        walk(callee, node, bindings);
        walk(callback, node, bindings);
        node.arguments.slice(1).forEach(argument => walk(argument, node, bindings));
        return;
      }
    }
    if (node.type === 'ReturnStatement' && node.argument) {
      insert(node.argument.start,probe+'.result('+node.loc.start.line+','+read+',(');
      walk(node.argument,node,bindings);
      insert(node.argument.end,'))');
      return;
    }
    if (node.type === 'ArrowFunctionExpression' && node.expression) {
      node.params.forEach(p => walk(p,node,bindings));
      insert(node.body.start,probe+'.result('+node.body.loc.start.line+','+read+',(');
      walk(node.body,node,bindings);
      insert(node.body.end,'))');
      return;
    }
    if (node.test && ['WhileStatement','IfStatement','DoWhileStatement','ForStatement','ConditionalExpression'].includes(node.type)) {
      insert(node.test.start,probe+'.test('+node.test.loc.start.line+','+read+',(');
      walk(node.test,node,bindings);
      insert(node.test.end,'))');
      children(node).filter(n => n !== node.test).forEach(n => walk(n,node,bindings));
      return;
    }
    if (node.type === 'BlockStatement' && parent && /^(For|While|DoWhile)/.test(parent.type))
      insert(node.start+1,';'+call('iteration',parent.loc.start.line)+';');
    const record = node.type === 'ExpressionStatement' && !node.directive || node.type === 'VariableDeclaration' && sequence;
    const topLevelCall = frames && record && node.type === 'ExpressionStatement' && parent?.type === 'Program' && node.expression?.type === 'CallExpression';
    if (record && !topLevelCall) {
      const wrap = !sequence;
      if (wrap) insert(node.start,'{');
      children(node).forEach(n => walk(n,node,bindings));
      insert(node.end,';'+call('after')+';'+(wrap?'}':''));
      return;
    }
    children(node).forEach(n => walk(n,node,bindings));
  }
  const top = new Set();
  collectVars(ast,top);
  walk(ast,null,top);
  let code = source;
  for (const [offset,addition] of [...edits].sort(([a],[b]) => b-a)) code = code.slice(0,offset)+addition+code.slice(offset);
  return {code,probe};
}
