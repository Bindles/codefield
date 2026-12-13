import {displayErrorText,parseOfficial} from '../src/official-error.js';
import {compilerBaseline} from '../src/compiler-baseline.js';
import {plainCompilerMessages} from './compiler-preferences.js';

const clean = text => String(text || '').replace(/\x1b\[[0-9;]*m/g,'').trim();
const firstLine = text => clean(text).split(/\r?\n/)[0];

// Use the mapped source coordinates from the runner before falling back to text.
// An error in a generated wrapper must never highlight an unrelated editor line.
export function diagnostic(result, language, source='') {
  const info=result.rubyError || result.errorInfo || {};
  const raw=[...new Set([displayErrorText(result),result.error,info.detail].map(clean).filter(Boolean))].join('\n');
  const baseline=compilerBaseline(result,language);
  const issues=[...(result.official?.issues||[]),...(result.diagnostics||[])];
  const issue=issues.find(row=>row?.severity==='error') || parseOfficial(language,raw).find(row=>row.severity==='error');
  const elixir=raw.match(/\*\* \((\w+)\)\s*(?:[^:\n]+:(\d+)(?::(\d+))?:\s*)?([^\n]+)/);
  let message=firstLine(info.message || elixir?.[4] || issue?.message || baseline?.headline || raw);
  const prefix=message.match(/^([\w.]+(?:Error|Exception)):\s*/);
  const kind=info.className || prefix?.[1] || elixir?.[1] || '';
  message=message.slice(prefix?.[0].length||0).replace(/^error(?:\[\w+\])?:\s*/i,'').replace(/\s+\[.*\.csproj\]$/,'');
  const code=issue?.code || baseline?.code || kind;
  const lines=source.split('\n');
  const line=Number(info.line || elixir?.[2] || issue?.line || baseline?.line || 0);
  const column=Number(info.column || elixir?.[3] || issue?.column || baseline?.column || 0);
  const valid=Number.isInteger(line) && line>0 && line<=lines.length;
  const snippet=valid?lines[line-1]:'';
  const help=firstLine(issue?.help || baseline?.help || info.hint || raw.match(/^\s*(?:=\s*)?(?:help|did you mean\??):?\s+(.+)$/im)?.[1]);
  const exact=Boolean(baseline?.exact);
  return {code,tool:baseline?.tool||'',compiler:exact,compilerText:exact?(baseline.displayText||baseline.text):'',
    message:message||'Execution failed',line:valid?line:null,
    column:valid && column>0 && column<=snippet.length+1?column:null,
    snippet,help,raw:exact?baseline.text:(baseline?.text||raw||message),reference:baseline?.reference};
}

export function errorCard(data,onLine) {
  const card=document.createElement('section');
  card.className='compact-error';
  const add=(parent,tag,text,cls='')=>{
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    parent.append(el);
    return el;
  };
  const head=add(card,'div','','error-location');
  add(head,'strong',data.code || data.tool || 'Error');
  if(data.line){
    const jump=add(head,'button','Line '+data.line+(data.column?' · Col '+data.column:''));
    jump.type='button';
    jump.onclick=()=>onLine(data.line);
  }
  if(data.compiler && data.reference){
    const link=add(head,'a','Rust '+data.code+' ↗','error-reference');
    link.href=data.reference;
    link.target='_blank';
    link.rel='noopener';
  }
  if(data.compiler && data.compilerText){
    // The compiler's own block already carries the message, span and help.
    // Showing a second summary above it is the boilerplate this path removes.
    add(card,'pre',data.compilerText,'compiler-message-output');
    return card;
  }
  add(card,'strong',data.message.length>220?data.message.slice(0,219)+'…':data.message,'error-message');
  if(data.snippet){
    const frame=add(card,'pre',data.snippet+(data.column?'\n'+data.snippet.slice(0,data.column-1).replace(/[^\t]/g,' ')+'^':''),'error-line');
    if(data.column>20)requestAnimationFrame(()=>{frame.scrollLeft=Math.max(0,(data.column-10)*8);});
  }
  if(data.help && !data.message.includes(data.help))add(card,'p',data.help.slice(0,165),'error-help');
  const details=add(card,'details','');
  add(details,'summary','Full diagnostic');
  if(data.reference){
    const link=add(details,'a','Rust '+data.code);
    link.href=data.reference;
    link.target='_blank';
    link.rel='noopener';
  }
  add(details,'pre',data.raw);
  // Runtime errors stay compact until the learner asks for more. Compiler
  // failures return above with a single cleaned compiler block.
  details.open=plainCompilerMessages();
  return card;
}
