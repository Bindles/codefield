/** Map a LeetCode-style parameter type (integer[], string, ListNode...) to a catalogue type. */
export function typeForParam(type = '', language = 'javascript') {
  const collection = String(type).endsWith('[]');
  const native = {
    cpp: {array:'CppVector', string:'CppString', integer:'int', double:'double'},
    rust: {array:'Vec', string:'String', integer:'i32', double:'f64'},
    go: {array:'Array', string:'string', integer:'int', double:'float64'},
    elixir: {array:'List', integer:'Integer', double:'Float'},
    python: {integer:'Integer', double:'Float'},
    ruby: {integer:'Integer', double:'Float'},
    crystal: {integer:'Int32', double:'Float64'},
    csharp: {integer:'Int32', double:'Double'},
    java: {integer:'Integer', double:'Double'}
  }[language];
  if (native?.[collection ? 'array' : type]) return native[collection ? 'array' : type];
  if (String(type).endsWith('[]')) return 'Array';
  if (type === 'string' || type === 'character') return 'String';
  if (type === 'integer' || type === 'double') return 'Number';
  if (type === 'boolean') return 'Boolean';
  if (type === 'ListNode' || type === 'TreeNode') return type;
  return 'Object';
}
