import {observeCIntegers} from './c-observations.js';
import {debugSource} from '../src/debug-print.js';

// Restrict probes to simple scalar declarations inside blocks. Ambiguous syntax
// is left untouched, so unsupported programs still run normally.
export function instrumentScalars(language, source) {
  if(language==='c')return observeCIntegers(source);
  if (/\/\*|\x60|"""|R"|r#|\\\r?\n/.test(source)) return source;
  if (!['go','rust','cpp','java','csharp','crystal'].includes(language)) return source;
  let depth=0;
  const lines=source.split('\n').map((line,index)=>{
    const trimmed=line.trim();
    let name;
    if(depth>0 && !/[{}"'#]/.test(trimmed) && !/\/\//.test(trimmed)){
      if(language==='go')name=trimmed.match(/^([A-Za-z_]\w*)\s*(?::=|\+=|=)\s*[\w+*/% .,()\-]+$/)?.[1];
      else if(language==='rust')name=trimmed.match(/^let\s+(?:mut\s+)?([A-Za-z_]\w*)\s*:\s*(?:i32|i64|u32|u64|usize|f32|f64|bool)\s*=\s*[^;]+;$/)?.[1];
      else if(language==='crystal')name=trimmed.match(/^([a-z_]\w*)\s*=\s*[\d.+*\/() \-]+$/)?.[1];
      else name=trimmed.match(/^(?:int|long|float|double|bool|boolean)\s+([A-Za-z_]\w*)\s*=\s*[^;]+;$/)?.[1];
    }
    const open=(line.match(/{/g)||[]).length, close=(line.match(/}/g)||[]).length;
    depth+=open-close;
    if(!name || name==='_')return line;
    const marker='"__CF_SCALAR_'+(index+1)+'_'+name+'__"';
    if(language==='go')return line+'\nfmt.Print('+marker+')\nfmt.Println('+name+')';
    if(language==='rust')return line+'\nprint!('+marker+'); println!("{:?}", '+name+');';
    if(language==='cpp')return line+'\nstd::cout << '+marker+' << '+name+' << std::endl;';
    if(language==='java')return line+'\nSystem.out.println('+marker+' + '+name+');';
    if(language==='csharp')return line+'\nSystem.Console.WriteLine('+marker+' + '+name+');';
    return line+'\nputs '+marker+' + '+name+'.to_s';
  });
  let code=lines.join('\n');
  if(language==='go' && code.includes('__CF_SCALAR_') && !/import\s*(?:\([^)]*"fmt"| "fmt")/.test(code))code=code.replace(/^(\s*package\s+\w+[^\n]*)/m,'$1\nimport "fmt"');
  if(language==='cpp' && code.includes('__CF_SCALAR_') && !/#include\s*<iostream>/.test(code))code='#include <iostream>\n'+code;
  return debugSource(language,code);
}
