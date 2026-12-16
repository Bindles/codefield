// Parse the shape of a chain only; neither the receiver nor its arguments are run.
export function completionContext(source, caret = source.length, strict = false) {
  // Avoid copying the whole prefix for every dot in a file. Normal chains
  // resolve on the current line; the full prefix is only needed for a
  // completed multi-line Ruby block, strict mode, or unusual negative carets.
  const normal = Number.isInteger(caret) && caret >= 0 && caret <= source.length;
  const fallback = normal ? null : source.slice(0, caret);
  const end = normal ? caret : fallback.length;
  const lineStart = end > 0 ? source.lastIndexOf('\n', end - 1) + 1 : 0;
  const line = fallback === null ? source.slice(lineStart, end) : fallback.slice(fallback.lastIndexOf('\n') + 1);
  const dot = line.lastIndexOf('.');
  // Every accepted shape ends with a dot and an optional identifier prefix.
  if (dot < 0) return null;
  const tail = line.slice(dot + 1);
  if (tail && !/^[a-zA-Z_]\w*[!?=]?$/.test(tail)) return null;
  // Resolve a completed Ruby block back to the expression that opened it.
  // The remaining chain is parsed by the same completion logic as a single line.
  if (!strict && /^[ \t]*end(?:\.|[ \t]+\.)/.test(line)) {
    const before = fallback === null ? source.slice(0, end) : fallback;
    const block = before.match(/(?:^|\n)[ \t]*([^\n]+\.(?:map|collect|each|each_cons|select|filter|reject))[ \t]+do(?:[ \t]*\|[^|\n]*\|)?[ \t]*\n((?:(?![ \t]*(?:end|do)\b)[^\n]*\n)*)[ \t]*end((?:\.[a-zA-Z_]\w*[!?]?(?:\([^()\n]*\))?)*)[ \t]*\.([a-zA-Z_]\w*[!?=]?)?$/);
    if (block && !/\b(?:do|end)\b/.test(block[2])) {
      const parent = completionContext(block[1] + block[3] + '.');
      if (parent) return {...parent, prefix:block[4] || '', blockResult:true, blockMethod:block[1].match(/\.([a-z_]+)$/)[1]};
    }
  }
  const scope = strict ? (fallback === null ? source.slice(0, end) : fallback) : line;
  const match = scope.match(/(?:^|[\s=(,;])((?:String::from\(\s*"(?:\\.|[^"\\])*"\s*\))|(?:vec!\[[^\]\n]*\])|\d+(?:\.\d+)?|[a-zA-Z_$][\w$]*|\[[^\[\]\n]*\]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')((?:(?:\.[a-zA-Z_]\w*[!?]?(?:\((?:[^()"'\n]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')*\))?)|(?:\[-?\d+\]))*)[ \t]*\.([a-zA-Z_]\w*[!?=]?)?$/);
  if (!match || (strict && match.index !== 0)) {
    const call=scope.match(/(?:^|[\s=(,;])([A-Za-z_]\w*(?:(?:\.|::)\w+)*\((?:[^()\n"']|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\([^()\n]*\))*\))\.([a-zA-Z_]\w*)?$/);
    if(call && /^(?:str|list|sorted|set|dict|String|Number|Array\.from|Object\.keys|String\.split)\(/.test(call[1]) && (!strict || call.index===0))return {receiver:call[1],chain:[],prefix:call[2] || ''};
    return null;
  }
  const chain = Array.from(match[2].matchAll(/\.([a-zA-Z_]\w*[!?]?)(?:\((?:[^()"'\n]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')*\))?|(?:(\[-?\d+\]))/g), step => step[1] || step[2]);
  return {receiver:match[1], chain, prefix:match[3] || ''};
}
export function selectionContext(selection) {
  let text = selection.trim();
  if (!text || /\n/.test(text)) return null;
  const printed=text.match(/^(?:puts|p|print)\s+(.+)$/) || text.match(/^(?:puts|print|println|console\.log|System\.out\.println|p)\(\s*(.*?)\s*\)\s*;?$/);
  if(printed)text=printed[1].trim();
  // Reject unrelated surrounding code instead of silently inspecting a suffix.
  return completionContext(text + '.', text.length + 1, true);
}
