const calls={
  c:x=>'printf(_Generic(('+x+'), char*: "%s\\n", const char*: "%s\\n", float: "%g\\n", double: "%g\\n", long: "%ld\\n", unsigned long: "%lu\\n", long long: "%lld\\n", unsigned long long: "%llu\\n", unsigned int: "%u\\n", char: "%d\\n", signed char: "%d\\n", unsigned char: "%d\\n", short: "%d\\n", unsigned short: "%d\\n", _Bool: "%d\\n", int: "%d\\n"), ('+x+'));',
  go:x=>'fmt.Println('+x+')', javascript:x=>'console.log('+x+');',
  python:x=>'print(repr('+x+'))', rust:x=>'println!("{:?}", &('+x+'));',
  cpp:x=>'[&](const auto& object){ auto show = [](auto&& self, const auto& v) -> void { if constexpr (requires { std::cout << v; }) std::cout << v; else if constexpr (requires { v.first; v.second; }) { self(self,v.first); std::cout << ": "; self(self,v.second); } else if constexpr (requires { v.begin(); v.end(); }) { std::cout << "["; bool first=true; for(const auto& item:v){ if(!first) std::cout << ", "; first=false; self(self,item); } std::cout << "]"; } else std::cout << "<object>"; }; show(show,object); std::cout << std::endl; }('+x+');', java:x=>'System.out.println(java.util.Arrays.deepToString(new Object[]{'+x+'}));',
  csharp:x=>'System.Console.WriteLine(System.Text.Json.JsonSerializer.Serialize('+x+'));',
  elixir:x=>'IO.inspect('+x+')'
};

// Only standalone probes are editor shorthand. Preserve native calls, assignments,
// comments and lines within quoted strings or block comments.
export function debugSource(language,source){
  if(!calls[language] || !/^\s*p[ \t]+\S/m.test(source))return source;
  let close='',changed=false;
  const lines=source.split('\n').map(line=>{
    const match=!close && /^([ \t]*)p[ \t]+([\w"'\[({].*?);?[ \t]*$/.exec(line);
    let commentAt=line.length;
    for(let i=0;i<line.length;i++){
      if(close){
        if(line.startsWith(close,i)){i+=close.length-1;close='';}
        else if(line[i]==='\\' && !['*/','`'].includes(close))i++;
        continue;
      }
      if((language==='python'||language==='elixir')?line[i]==='#':line.startsWith('//',i)){commentAt=i;break;}
      if(line.startsWith('/*',i)&&language!=='python'){close='*/';i++;continue;}
      const quote=['"""',"'''",'"',"'",'`'].find(q=>line.startsWith(q,i));
      if(quote){close=quote;i+=quote.length-1;}
    }
    if(!match || close || (language==='python' && /^(?:in|is|and|or|if)\b/.test(match[2])))return line;
    const expr=line.slice(match[1].length+1,commentAt).trim().replace(/;$/,'');
    if(!expr)return line;
    changed=true;
    return match[1]+calls[language](expr)+(commentAt<line.length?' '+line.slice(commentAt):'');
  });
  let code=lines.join('\n');
  if(changed && language==='c' && !/^\s*#\s*include\s*<stdio\.h>/m.test(code))code='#include <stdio.h>\n'+code;
  if(changed && language==='go'){
    if(!/^\s*package\s+\w+/m.test(code))code='package main\nfunc main() {\n'+code+'\n}';
    const imports=code.match(/^\s*import\s+(?:\([^)]*\)|[^\n]+)/gm) || [];
    if(!imports.some(line=>line.includes('"fmt"')))code=code.replace(/^(\s*package\s+\w+[^\n]*)/m,'$1\nimport "fmt"');
  }
  if(changed && language==='cpp' && !/#include\s*<iostream>/.test(code))code='#include <iostream>\n'+code;
  return code;
}

export function probePreview(source){
  const literals=new Map(),rows=[];
  for(const line of source.split('\n')){
    const assignment=line.match(/^\s*(?:(?:let|mut|const|var|int|string|auto|val)\s+)*([A-Za-z_]\w*)\s*(?::=|=(?!=))\s*(.*?)\s*;?\s*$/);
    if(assignment)literals.set(assignment[1],assignment[2]);
    const probe=line.match(/^\s*p\s+([A-Za-z_]\w*)\s*;?\s*$/);
    if(probe && literals.has(probe[1]))rows.push(probe[1]+' ← '+literals.get(probe[1]));
  }
  return rows.length?'Source assignments\n'+rows.slice(-8).join('\n'):'';
}

// A deliberately small interpreter for straight-line Go scratch programs.
// Any unsupported statement hands the entire program to the regular runner.
export function goScratchOutput(source){
  let body=source.trim();
  if(body.startsWith('package ')){
    const main=body.match(/^package main\s+(?:import "fmt"\s+)?func main\(\)\s*\{([\s\S]*)\}$/);
    if(!main)return null;
    body=main[1];
  }
  const vars=new Map(),output=[];
  function atom(token){
    if(vars.has(token))return vars.get(token);
    if(/^(?:0|[1-9]\d{0,8})$/.test(token))return Number(token);
    if(/^"[^"\\]*"$/.test(token))return token.slice(1,-1);
  }
  function value(expr){
    const direct=atom(expr.trim());if(direct!==undefined)return direct;
    const pair=expr.trim().match(/^(\w+)\s*([+*-])\s*(\w+)$/);
    if(!pair)return;
    const a=atom(pair[1]),b=atom(pair[3]);
    if(typeof a!=='number'||typeof b!=='number')return;
    const n=pair[2]==='+'?a+b:pair[2]==='-'?a-b:a*b;
    if(Number.isSafeInteger(n))return n;
  }
  for(const raw of body.split('\n')){
    const line=raw.trim();if(!line||line.startsWith('//'))continue;
    const bind=line.match(/^([a-zA-Z_]\w*)\s*(:=|=)\s*(.+)$/);
    if(bind){
      if((bind[2]==='=')!==vars.has(bind[1]))return null;
      const v=value(bind[3]);if(v===undefined)return null;vars.set(bind[1],v);continue;
    }
    const print=line.match(/^p\s+(.+)$/) || line.match(/^fmt\.Println\((.+)\)$/);
    if(!print)return null;
    const v=value(print[1]);if(v===undefined)return null;output.push(String(v));
  }
  return output.length?output.join('\n'):null;
}
