import {compiledStarter} from './compiled-starter.js';

const snippetKeys={
  javascript:['javascript'], ruby:['ruby'], python:['python','python3'], rust:['rust'],
  c:['c'], cpp:['cpp'], csharp:['csharp'], java:['java'], crystal:['crystal'],
  go:['go','golang'], elixir:['elixir']
};
// LeetCode-style snippets leave the function body empty. Rust, Java, C# and Go
// reject that at compile time, so a learner's first Run showed a type error
// before they typed anything. Put a stub in the empty body instead: it compiles
// and the example run says what is still missing.
// Each entry is a valid value of that type, so the examples run and report a
// mismatch. A panic or a throw would only show a stopped run with no results.
const compilingStubs={
  rust:{integer:'0',double:'0.0',boolean:'false',string:'String::new()','integer[]':'Vec::new()','double[]':'Vec::new()','string[]':'Vec::new()'},
  java:{integer:'0',double:'0.0',boolean:'false',string:'""','integer[]':'new int[0]','double[]':'new double[0]','string[]':'new String[0]'},
  csharp:{integer:'0',double:'0.0',boolean:'false',string:'""','integer[]':'Array.Empty<int>()','double[]':'Array.Empty<double>()','string[]':'Array.Empty<string>()'},
  go:{integer:'0',double:'0.0',boolean:'false',string:'""','integer[]':'nil','double[]':'nil','string[]':'nil'}
};
function compilingStub(code,language,returns){
  const table=compilingStubs[language];
  if(!table || !/\{\s*\}/.test(code))return code;
  const value=table[returns];
  let body='return '+value+';';
  if(!value)body=language==='rust'?'todo!()':language==='go'?'panic("todo")':'throw new Error("todo");';
  return code.replace(/\{\s*\}/, '{ '+body+' }');
}
export function problemStarter(problem,plan,language){
  const keys=snippetKeys[language] || [language];
  const hasSnippetMap=Object.keys(problem.snippets || {}).length>0;
  const existing=keys.map(key=>problem.snippets?.[key]).find(Boolean)
    || (!hasSnippetMap && language==='javascript' ? problem.starter : '');
  if(existing)return compilingStub(existing,language,plan?.returns?.type);
  if(!plan?.functionName || !/^[A-Za-z_]\w*$/.test(plan.functionName))return '';
  const params=(plan.params || []).map(p=>p.name);
  if(params.some(name=>!/^[A-Za-z_]\w*$/.test(name)))return '';
  if(language==='elixir')return 'defmodule Solution do\n  def '+plan.functionName.replace(/[A-Z]/g,c=>'_'+c.toLowerCase())+'('+params.join(', ')+') do\n    raise "Implement solution"\n  end\nend';
  if(language==='go'){
    const type=t=>t.endsWith('[]')?'[]'+type(t.slice(0,-2)):({integer:'int',double:'float64',boolean:'bool',string:'string'}[t]||'');
    if([...plan.params,plan.returns].some(p=>!type(p.type)||type(p.type).endsWith('[]')))return '';
    return 'func '+plan.functionName+'('+plan.params.map(p=>p.name+' '+type(p.type)).join(', ')+') '+type(plan.returns.type)+' {\n    panic("Implement solution")\n}';
  }
  if(language==='javascript')return 'function '+plan.functionName+'('+params.join(', ')+') {\n  // Write your solution here\n}';
  if(language==='ruby')return 'def '+plan.functionName.replace(/[A-Z]/g,c=>'_'+c.toLowerCase())+'('+params.join(', ')+')\n  # Write your solution here\nend';
  if(language==='python')return 'class Solution:\n    def '+plan.functionName+'(self'+(params.length?', '+params.join(', '):'')+'):\n        # Write your solution here\n        pass';
  return compiledStarter(language,plan);
}
