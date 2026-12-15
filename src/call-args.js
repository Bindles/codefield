// Bounded method-call scanner shared by loop previews and argument previews.
// It reads call shapes and literal arguments only; it never runs learner code.

function receiverBefore(source,dotIndex){
  let i=dotIndex-1;
  while(i>=0&&/[ \t]/.test(source[i]))i--;
  const end=i;
  let depth=0;
  while(i>=0){
    const ch=source[i];
    if(ch===')'||ch===']'||ch==='}'){depth++;i--;continue;}
    if(ch==='('||ch==='['||ch==='{'){if(depth===0)break;depth--;i--;continue;}
    if(depth>0){i--;continue;}
    if(ch==='"'||ch==="'"||ch==='`'){
      const quote=ch;let j=i-1;
      while(j>=0){
        if(source[j]===quote){
          let slashes=0,k=j-1;
          while(k>=0&&source[k]==='\\'){slashes++;k--;}
          if(slashes%2===0)break;
        }
        j--;
      }
      i=j-1;continue;
    }
    if(/[A-Za-z0-9_$?!]/.test(ch)||ch==='.'||ch===':'||ch==='@'){i--;continue;}
    break;
  }
  return source.slice(i+1,end+1).trim();
}

// Scan code up to the caret and record real method calls. Strings and comments
// never contribute arguments, and a call can span lines. A frame with no close
// is the call the caret is still typing.
export function scanCalls(source,caret,language){
  const end=Math.max(0,Math.min(caret,source?.length??0));
  const tokens=[];
  const frames=[];
  const calls=[];
  let i=0;
  while(i<end){
    const ch=source[i];
    if(/\s/.test(ch)){i++;continue;}
    if(ch==='#'&&(language==='ruby'||language==='python')){
      const newline=source.indexOf('\n',i);
      i=newline<0||newline>=end?end:newline+1;continue;
    }
    if(ch==='/'&&source[i+1]==='/'&&language!=='ruby'){
      const newline=source.indexOf('\n',i);
      i=newline<0||newline>=end?end:newline+1;continue;
    }
    if(ch==='/'&&source[i+1]==='*'&&language!=='ruby'){
      const close=source.indexOf('*/',i+2);
      i=close<0||close+2>end?end:close+2;continue;
    }
    if(ch==='"'||ch==="'"||ch==='`'){
      const quote=ch;let j=i+1;
      while(j<end){
        if(source[j]==='\\'){j+=2;continue;}
        if(source[j]===quote){j++;break;}
        j++;
      }
      tokens.push({type:'string',start:i,end:j});
      i=j;continue;
    }
    if(/[A-Za-z_$]/.test(ch)){
      let j=i+1;
      while(j<end&&/[A-Za-z0-9_$]/.test(source[j]))j++;
      if((source[j]==='?'||source[j]==='!')&&j<end)j++;
      tokens.push({type:'id',value:source.slice(i,j),start:i,end:j});
      i=j;continue;
    }
    if(/[0-9]/.test(ch)){
      let j=i+1;
      while(j<end&&/[0-9_.]/.test(source[j]))j++;
      tokens.push({type:'number',value:source.slice(i,j),start:i,end:j});
      i=j;continue;
    }
    if(ch==='('){
      const last=tokens[tokens.length-1],prev=tokens[tokens.length-2];
      let method=null,receiver='';
      if(last?.type==='id'&&prev?.value==='.'){
        method=last.value;
        receiver=receiverBefore(source,prev.start);
      }
      frames.push({open:i,method,receiver});
      if(!method)tokens.push({type:'punct',value:ch,start:i,end:i+1});
      i++;continue;
    }
    if(ch===')'){
      const frame=frames.pop();
      if(frame?.method)calls.push({method:frame.method,receiver:frame.receiver,open:frame.open,close:i,closed:true,argsText:source.slice(frame.open+1,i)});
      tokens.push({type:'punct',value:ch,start:i,end:i+1});
      i++;continue;
    }
    tokens.push({type:'punct',value:ch,start:i,end:i+1});
    i++;
  }
  for(const frame of frames){
    if(frame.method)calls.push({method:frame.method,receiver:frame.receiver,open:frame.open,close:null,closed:false,argsText:source.slice(frame.open+1,end)});
  }
  calls.sort((a,b)=>a.open-b.open);
  return calls;
}

export const UNKNOWN_ARG=Symbol('unknown argument');

// Parse literal call arguments only. Identifiers, operators, symbols, and
// other expressions stay unknown instead of becoming fake string literals.
export function parseArgsText(text,language){
  const value=String(text||'').trim();
  if(!value)return [];
  const parts=[];let start=0,depth=0,quote='';
  for(let i=0;i<value.length;i++){
    const ch=value[i];
    if(quote){
      if(ch==='\\'){i++;continue;}
      if(ch===quote)quote='';
      continue;
    }
    if(ch==='"'||ch==="'"||ch==='`'){quote=ch;continue;}
    if(ch==='('||ch==='['||ch==='{')depth++;
    else if(ch===')'||ch===']'||ch==='}')depth--;
    else if(ch===','&&depth===0){parts.push(value.slice(start,i).trim());start=i+1;}
  }
  parts.push(value.slice(start).trim());
  return parts.map(part=>{
    if(/^-?\d+(?:\.\d+)?$/.test(part))return Number(part);
    if(part==='true'||part==='True')return true;
    if(part==='false'||part==='False')return false;
    if(part==='nil'||part==='None'||part==='null')return null;
    if(/^'(?:[^'\\]|\\.)*'$/.test(part))return part.slice(1,-1).replace(/\\(['\\])/g,'$1');
    if(/^"(?:[^"\\]|\\.)*"$/.test(part)){
      if(language==='ruby'&&part.includes('#{'))return UNKNOWN_ARG;
      try{return JSON.parse(part);}catch{return UNKNOWN_ARG;}
    }
    return UNKNOWN_ARG;
  });
}

// Read the literal arguments of the last call to a method before the caret.
// The completion popup can close as soon as the learner types "(", so the
// method card may refresh later with the full call still in the source.
export function callArgs(source,caret,method,language){
  const calls=scanCalls(source,caret,language).filter(call=>call.method===method);
  const call=calls.at(-1);
  return call?parseArgsText(call.argsText,language):[];
}

// The call the caret is in or immediately after. A call on an earlier line is
// ignored so one typed call cannot change the preview of another line.
export function callAtCaret(source,caret,method,language){
  const end=Math.max(0,Math.min(caret,source?.length??0));
  const calls=scanCalls(source,end,language).filter(call=>call.method===method);
  if(!calls.length)return null;
  const open=calls.filter(call=>!call.closed).sort((a,b)=>b.open-a.open);
  if(open.length)return open[0];
  const trimmed=source.slice(0,end).replace(/\s+$/,'');
  const atEnd=calls.filter(call=>call.closed&&call.close===trimmed.length-1).sort((a,b)=>b.open-a.open)[0];
  if(atEnd)return atEnd;
  const lineStart=source.lastIndexOf('\n',Math.max(0,end-1))+1;
  return calls.filter(call=>call.open>=lineStart).sort((a,b)=>b.open-a.open)[0]||null;
}
