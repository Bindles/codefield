import {debugSource} from './debug-print.js';
import {parse} from './vendor/acorn.js';
import {traceJavaScript} from './javascript-trace.js';

// Practice uses the same source-aware probes as the LeetCode extension.
// Incomplete code is sent unchanged so the runner can report the syntax error.
export function instrumentPracticeJavaScript(source, structured = false) {
  source=debugSource('javascript',source);
  try {
    const traced=traceJavaScript(String(source),parse);
    const helper=`
const ${traced.probe} = (() => {
  let count=0;
  function show(value,depth=0) {
    if(typeof value==='string')return JSON.stringify(value.slice(0,120));
    if(value===null || typeof value!=='object')return String(value).slice(0,120);
    if(depth>1)return '…';
    if(value instanceof Map || value instanceof Set) {
      const entries=[];
      for(const entry of value){entries.push(entry);if(entries.length===8)break;}
      return (value instanceof Map?'Map':'Set')+' ('+value.size+') '+show(entries,depth+1);
    }
    const array=Array.isArray(value),parts=[];
    for(const key in value){
      if(!Object.hasOwn(value,key))continue;
      if(parts.length===8){parts.push('…');break;}
      const field=Object.getOwnPropertyDescriptor(value,key);
      parts.push((array?'':key+': ')+(Object.hasOwn(field,'value')?show(field.value,depth+1):'[accessor]'));
    }
    return (array?'[':'{')+parts.join(', ')+(array?']':'}');
  }
  function observe(line,event,reads,value) {
    if(count++>=120)return;
    const locals=[];
    for(const [name,read] of reads){try{const v=read();if(typeof v!=='function')locals.push(${structured ? '[name,show(v)]' : "name+' = '+show(v)"});}catch{}}
    const result=arguments.length===4?' → '+show(value):'';
    ${structured ? "if(arguments.length===4)locals.push([event==='condition'?'Condition':event==='iteration'?'Iteration':'Return',show(value)]);" : ''}
    console.log('[step '+line+'] '+${structured ? "JSON.stringify(Object.fromEntries(locals))" : "event+': '+locals.join(', ')+result"});
  }
  observe.result=(line,reads,value)=>{observe(line,'return',reads,value);return value;};
  observe.test=(line,reads,value)=>{observe(line,'condition',reads,Boolean(value));return value;};
  observe.wrap=(line,names,outer,callback)=>function(...args){
    const reads=[...(Array.isArray(outer)?outer:[]),...names.map((name,index)=>[name,()=>args[index]])];
    const value=callback.apply(this,args);
    observe(line,'iteration',reads,value);
    return value;
  };
  return observe;
})();
`;
    return {code:helper+traced.code};
  } catch {return {code:String(source)};}
}

export function instrumentJavaScript(code) {
  if (/[`]|\/\*/.test(String(code))) return {code:String(code), count:0};
  let count = 0;
  const lines = String(code).split('\n').map((line, index) => {
    // Restrict probes to simple, complete assignment expressions. Other code runs unchanged.
    const match = /^(\s*)(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*=\s*([^;{}\x60]+);\s*$/.exec(line);
    if (!match || /\/\/|\/\*|\b(?:await|yield)\b|=>/.test(match[4])) return line;
    const [,indent,declaration,name,expression] = match;
    count++;
    return indent + (declaration ? declaration + ' ' : '') + name + ' = __codefieldTraceValue(' +
      (index + 1) + ', ' + JSON.stringify(name) + ', (' + expression + '));';
  });
  if (!count) return {code:String(code), count:0};
  const helper = `
let __codefieldTraceCount = 0;
function __codefieldTraceValue(line, name, value) {
  if (__codefieldTraceCount++ < 120) {
    let shown;
    try { shown = JSON.stringify(value); } catch { shown = '[unserializable]'; }
    console.log('[step ' + line + '] ' + name + ' = ' + (shown === undefined ? String(value) : shown));
  }
  return value;
}
`;
  return {code:helper + lines.join('\n'),count};
}

// Trace only frames belonging to the submitted solution. Bound output to keep
// tight loops from overwhelming the interface.
export function instrumentInterpreted(language, code, structured = false) {
  const source = JSON.stringify(String(code));
  if (language === 'python') return `import json as __cf_trace_json\nimport sys as __cf_sys\nimport itertools as __cf_itertools\n__cf_count = 0\ndef __cf_safe(value, depth=0):\n    if type(value) in (int,float,str,bool,type(None)): return repr(value)[:100]\n    if depth < 2 and type(value) in (list,tuple): return '[' + ', '.join(__cf_safe(v,depth+1) for v in value[:12]) + (', …' if len(value)>12 else '') + ']'\n    if depth < 2 and type(value) in (set,frozenset): return 'set(' + ', '.join(__cf_safe(v,depth+1) for v in __cf_itertools.islice(value,12)) + (', …' if len(value)>12 else '') + ')'\n    if depth < 2 and type(value) is dict: return '{' + ', '.join(__cf_safe(k,depth+1)+': '+__cf_safe(v,depth+1) for k,v in __cf_itertools.islice(value.items(),12)) + (', …' if len(value)>12 else '') + '}'\n    return '<'+type(value).__name__+'>'\ndef __cf_trace(frame, event, arg):\n    global __cf_count\n    if event in ('line', 'return') and frame.f_code.co_filename == '<codefield-solution>' and __cf_count < 120:\n        __cf_count += 1\n        values = {k: __cf_safe(v) for k,v in list(frame.f_locals.items())[:50] if not k.startswith('__')}\n        print('[line %s] %s%s' % (frame.f_lineno, ${structured ? '__cf_trace_json.dumps(dict(values, Return=__cf_safe(arg)) if event == "return" else values)' : 'values'}, (' → ' + __cf_safe(arg)) if event == 'return'${structured ? ' and False' : ''} else ''))\n    return __cf_trace\n__cf_sys.settrace(__cf_trace)\nexec(compile(${source}, '<codefield-solution>', 'exec'), globals())\n`;
  if (language === 'ruby') return `def __cf_safe(value, depth=0)\n  return value.inspect[0,100] if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float) || value.instance_of?(String)\n  if depth < 2 && value.instance_of?(Array)\n    return '[' + value.first(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && defined?(Set) && value.instance_of?(Set)\n    return 'Set[' + value.each.take(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && value.instance_of?(Hash)\n    return '{' + value.first(12).map { |k,v| __cf_safe(k,depth+1) + ' => ' + __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + '}'\n  end\n  '<' + value.class.to_s + '>'\nend\n__cf_count = 0\n__cf_trace = TracePoint.new(:line, :return${structured ? ', :b_return' : ''}) do |event|\n  if event.path == '<codefield-solution>' && __cf_count < 120\n    __cf_count += 1\n    values = event.binding.local_variables.first(50).each_with_object({}) do |name, out|\n      out[name] = __cf_safe(event.binding.local_variable_get(name)) unless name.to_s.start_with?('__')\n    end\n    puts "[line #{event.lineno}] #{${structured ? 'JSON.generate(values)' : 'values'}}"\n  end\nend\n__cf_trace.enable\neval([${[...new TextEncoder().encode(String(code))].join(',')}].pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING, '<codefield-solution>')\n`;
  return null;
}

// Python Playground tracer. sys.settrace line hooks run before the line, so
// each observation is held until the next event in the same frame. That event
// gives the post-line locals (and the next line, which reveals a simple
// condition's truth), keeping value changes on the line that caused them.
export function instrumentPythonStructured(code) {
  const text = String(code);
  const source = JSON.stringify(text);
  const sourceLines = JSON.stringify(text.replace(/\r\n?/g, '\n').split('\n'));
  return `import json as __cf_trace_json
import sys as __cf_sys
import itertools as __cf_itertools
__cf_source = ${sourceLines}
__cf_count = 0
__cf_pending = {}
__cf_raising = set()
def __cf_safe(value, depth=0):
    if type(value) in (int,float,str,bool,type(None)): return repr(value)[:100]
    if depth < 2 and type(value) in (list,tuple): return '[' + ', '.join(__cf_safe(v,depth+1) for v in value[:12]) + (', …' if len(value)>12 else '') + ']'
    if depth < 2 and type(value) in (set,frozenset): return 'set(' + ', '.join(__cf_safe(v,depth+1) for v in __cf_itertools.islice(value,12)) + (', …' if len(value)>12 else '') + ')'
    if depth < 2 and type(value) is dict: return '{' + ', '.join(__cf_safe(k,depth+1)+': '+__cf_safe(v,depth+1) for k,v in __cf_itertools.islice(value.items(),12)) + (', …' if len(value)>12 else '') + '}'
    return '<'+type(value).__name__+'>'
def __cf_emit(line, event, frame, result=None):
    global __cf_count
    if __cf_count >= 120: return
    __cf_count += 1
    variables = []
    for k, v in list(frame.f_locals.items())[:50]:
        if not str(k).startswith('__'):
            variables.append({'name': str(k), 'value': __cf_safe(v)})
    record = {'line': int(line), 'event': event, 'variables': variables}
    if result is not None: record['result'] = result
    print('__CODEFIELD_STEP__' + __cf_trace_json.dumps(record))
def __cf_condition_line(text):
    quote = None
    kept = []
    for char in text:
        if quote:
            kept.append(char)
            if char == quote: quote = None
        elif char in ('"', "'"):
            quote = char
            kept.append(char)
        elif char == '#':
            break
        else:
            kept.append(char)
    return ''.join(kept).rstrip()
def __cf_branch_between(prev_line, next_line, indent):
    if next_line <= prev_line: return False
    for line in __cf_source[prev_line:next_line - 1]:
        if not line.strip(): continue
        if len(line) - len(line.lstrip()) != indent: continue
        stripped = line.strip()
        if stripped == 'else' or stripped.startswith(('else:', 'else ', 'elif ', 'elif:', 'elsif', 'except', 'finally')): return True
    return False
def __cf_flush(frame, prev_line, next_line):
    if next_line is None:
        __cf_emit(prev_line, 'line', frame)
        return
    text = __cf_source[prev_line - 1] if 0 < prev_line <= len(__cf_source) else ''
    code = __cf_condition_line(text)
    stripped = code.strip()
    if stripped.startswith(('if ', 'if(', 'elif ', 'while ')) and stripped.endswith(':'):
        indent = len(text) - len(text.lstrip())
        next_text = __cf_source[next_line - 1] if 0 < next_line <= len(__cf_source) else ''
        next_stripped = next_text.strip()
        next_indent = len(next_text) - len(next_text.lstrip())
        exits = next_stripped.startswith(('elif ', 'else:', 'else ', 'except', 'finally')) or __cf_branch_between(prev_line, next_line, indent)
        __cf_emit(prev_line, 'condition', frame, (not exits) and next_indent > indent)
        return
    __cf_emit(prev_line, 'line', frame)
def __cf_trace(frame, event, arg):
    if frame.f_code.co_filename != '<codefield-solution>': return None
    key = id(frame)
    if event == 'call':
        __cf_pending[key] = None
        __cf_raising.discard(key)
        return __cf_trace
    if event == 'line':
        if key in __cf_pending:
            prev = __cf_pending[key]
            if prev is not None: __cf_flush(frame, prev, frame.f_lineno)
        __cf_pending[key] = frame.f_lineno
        return __cf_trace
    if event == 'exception':
        __cf_raising.add(key)
        return __cf_trace
    if event == 'return':
        prev = __cf_pending.pop(key, None)
        if prev is not None: __cf_flush(frame, prev, None)
        raising = key in __cf_raising
        __cf_raising.discard(key)
        if frame.f_code.co_name != '<module>' and not (raising and arg is None):
            __cf_emit(frame.f_lineno, 'return', frame, __cf_safe(arg))
        return __cf_trace
    return __cf_trace
__cf_globals = {'__name__': '__main__'}
__cf_sys.settrace(__cf_trace)
try:
    exec(compile(${source}, '<codefield-solution>', 'exec'), __cf_globals)
finally:
    __cf_sys.settrace(None)
`;
}

export function instrumentRubyStructured(code) {
  const bytes = [...new TextEncoder().encode(String(code))].join(',');
  return 'require "json"\n' + `def __cf_safe(value, depth=0)
  return value.inspect[0,100] if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float) || value.instance_of?(String)
  if depth < 2 && value.instance_of?(Array)
    return '[' + value.first(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'
  end
  if depth < 2 && defined?(Set) && value.instance_of?(Set)
    return 'Set[' + value.each.take(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'
  end
  if depth < 2 && value.instance_of?(Hash)
    return '{' + value.first(12).map { |k,v| __cf_safe(k,depth+1) + ' => ' + __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + '}'
  end
  '<' + value.class.to_s + '>'
end
__cf_count = 0
__cf_frames = []
__cf_emit = lambda do |line, event_name, kind, binding_obj, result|
  next if __cf_count >= 120
  __cf_count += 1
  values = binding_obj.local_variables.first(50).each_with_object({}) do |name, out|
    out[name] = __cf_safe(binding_obj.local_variable_get(name)) unless name.to_s.start_with?('__')
  end
  record = {line: line, event: event_name, kind: kind, variables: values.map { |name, value| {name: name.to_s, value: value} }}
  record[:result] = result if result
  puts "__CODEFIELD_STEP__" + JSON.generate(record)
end
__cf_flush_frame = lambda do |frame, binding_obj = nil|
  if frame && frame[:line]
    line = frame[:line]
    frame[:line] = nil
    __cf_emit.call(line, 'line', nil, binding_obj || frame[:binding], nil)
  end
end
__cf_trace = TracePoint.new(:line, :call, :return, :b_call, :b_return) do |event|
  next unless event.path == '<codefield-solution>'
  case event.event
  when :call
    __cf_frames.push({line: nil, binding: event.binding, block: false, parent_pending: false})
  when :b_call
    __cf_frames.push({line: nil, binding: event.binding, block: true, parent_pending: true})
  when :line
    __cf_frames.push({line: nil, binding: event.binding, block: false, parent_pending: false}) if __cf_frames.empty?
    frame = __cf_frames.last
    if frame[:block] && frame[:parent_pending]
      __cf_flush_frame.call(__cf_frames[-2], event.binding) if __cf_frames.length > 1
      frame[:parent_pending] = false
    elsif frame[:line]
      __cf_flush_frame.call(frame, event.binding)
    end
    frame[:line] = event.lineno
    frame[:binding] = event.binding
  when :b_return
    frame = __cf_frames.pop
    __cf_flush_frame.call(frame, event.binding) if frame
    result = __cf_safe(event.return_value)
    __cf_emit.call(event.lineno, 'iteration', 'Block result', event.binding, result)
  when :return
    frame = __cf_frames.pop
    __cf_flush_frame.call(frame, event.binding) if frame
    result = __cf_safe(event.return_value)
    __cf_emit.call(event.lineno, 'return', 'Method result', event.binding, result)
  end
end
__cf_trace.enable
begin
  eval([${bytes}].pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING, '<codefield-solution>')
ensure
  __cf_frames.reverse_each { |frame| __cf_flush_frame.call(frame) }
  __cf_trace.disable
end
`;
}
