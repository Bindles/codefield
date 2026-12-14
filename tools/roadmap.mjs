import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const path=name=>fileURLToPath(new URL('../'+name,import.meta.url));
const source=path('docs/WORKSPACE-KANBAN.md'),board=path('app/roadmap/index.html');
const ensure=(ok,text)=>{if(!ok)throw Error(text)};
export function parse(text){
  let group;
  const cards=[],byId=new Map(),owners=new Set();
  text.split(/\r?\n/).forEach((line,n)=>{
    if(line.startsWith('## '))group=line.slice(3).split(' / ');
    if(!line.startsWith('|')||line.startsWith('| ID ')||line.startsWith('|---'))return;
    const [id,priority,role,deps,title,check,state='',owner='',note='',extra]=line.slice(1,-1).split('|').map(x=>x.trim());
    const [month,dates,area,paths]=group;
    ensure(line.endsWith('|')&&extra===undefined&&paths&&/^M([1-9]|1[012])$/.test(month)&&/^[A-Z]+\d+$/.test(id)&&/^P[012]$/.test(priority)&&role&&deps&&title&&check,'Invalid row '+(n+1));
    ensure(!byId.has(id),'Duplicate '+id);
    ensure(['','Active','Blocked','Review','Done'].includes(state)&&(!state||owner)&&(!['Blocked','Review','Done'].includes(state)||note),'Invalid state or missing owner/evidence '+id);
    if(state==='Active'){
      ensure(!owners.has(owner),'Finish current work first, '+owner);
      owners.add(owner);
    }
    const card={id,priority,role,needs:deps==='-'?[]:deps.split(/\s+/),title,check,state,owner,note,month,dates,area,paths,n};
    cards.push(card);byId.set(id,card);
  });
  ensure(cards.length,'Empty roadmap');
  const seen=new Set(),stack=new Set();
  function visit(c){
    if(seen.has(c))return;
    ensure(!stack.has(c),'Cycle at '+c.id);
    stack.add(c);
    for(const id of c.needs){
      ensure(byId.has(id),'Unknown dependency '+id+' in '+c.id);
      visit(byId.get(id));
    }
    stack.delete(c);seen.add(c);
    const waiting=c.needs.some(id=>byId.get(id).state!=='Done');
    ensure(!waiting||!c.state,'Unfinished prerequisite for '+c.id);
    c.state||=waiting?'Waiting':'Ready';
  }
  cards.forEach(visit);
  return cards;
}
export function change(text,action,id,value){
  const c=parse(text).find(c=>c.id===id);
  ensure(c,'Unknown card '+id);
  const [from,to]=({claim:['Ready','Active'],block:['Active','Blocked'],resume:['Blocked','Active'],review:['Active','Review'],reopen:['Review','Active'],done:['Review','Done']})[action]||[];
  ensure(c.state===from,'Cannot '+action+' '+id+' from '+c.state);
  ensure((value||action==='resume')&&!/[|\r\n]/.test(value||''),'Provide one line of evidence or an owner');
  const rows=text.split(/\r?\n/);
  const fields=rows[c.n].split('|').slice(1,7).map(x=>x.trim());
  const evidence=action==='claim'?'':[c.note,action==='resume'?'Resumed':value].filter(Boolean).join(' • ');
  rows[c.n]='| '+[...fields,to,action==='claim'?value:c.owner,evidence].join(' | ')+' |';
  const next=rows.join('\n');
  parse(next);
  return next;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [action='check',id,...details]=process.argv.slice(2);
  const original=fs.readFileSync(source,'utf8');
  const text=['check','build'].includes(action)?original:change(original,action,id,details.join(' ').trim());
  const cards=parse(text);
  const html=fs.readFileSync(path('tools/roadmap.template.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(cards).replaceAll('<','\\u003c')).replace(/\r\n/g,'\n');
  if(action==='check')ensure(fs.readFileSync(board,'utf8').replace(/\r\n/g,'\n')===html,'Run node tools/roadmap.mjs build');
  else{
    if(text!==original)fs.writeFileSync(source,text);
    fs.mkdirSync(path('app/roadmap'),{recursive:true});
    fs.writeFileSync(board,html);
  }
  console.log(cards.length+' cards',Object.groupBy?Object.fromEntries(Object.entries(Object.groupBy(cards,c=>c.state)).map(([k,v])=>[k,v.length])):'validated');
}
