// User-exported review bundles contain source only for files with edits or tasks.
// Import is all-or-nothing. Never replace a newer draft on a conflicting edit.
function edit(base,next){
  let start=0,tail=0;
  while(start<base.length&&base[start]===next[start])start++;
  while(tail<Math.min(base.length,next.length)-start&&base.at(-1-tail)===next.at(-1-tail))tail++;
  return {start,end:base.length-tail,rows:next.slice(start,next.length-tail)};
}
export function reconcile(base,current,incoming){
  if(current===incoming||base===incoming)return current;
  if(current===base)return incoming;
  const rows=base.split('\n');
  const edits=[current,incoming].map(s=>edit(rows,s.split('\n'))).sort((a,b)=>b.start-a.start);
  if(edits[0].start<edits[1].end||edits[0].start===edits[1].start)return null;
  for(const e of edits)rows.splice(e.start,e.end-e.start,...e.rows);
  return rows.join('\n');
}
export function snapshot(project,files,tasks){
  const records=[];
  for(const [file,{source,base}] of files){
    const linked=tasks.filter(t=>t.file===file);
    if(linked.length||base!==source)records.push({file,base,source,tasks:linked});
  }
  return {version:1,project,records};
}
function resolveFile(files,record){
  const {file,base,source,tasks}=record;
  if(files.has(file))return file;
  const matches=[...files.keys()].filter(path=>files.get(path).base===base||files.get(path).source===source);
  if(matches.length===1)return matches[0];
  const anchors=tasks.map(t=>source.split(/\r?\n/)[t.line-1]?.trim()).filter(Boolean);
  if(!anchors.length)return;
  const candidates=[...files].filter(([,v])=>{
    const rows=new Set(v.source.split(/\r?\n/).map(s=>s.trim()));
    return anchors.every(row=>rows.has(row));
  });
  if(candidates.length===1)return candidates[0][0];
}
export function restore(bundle,project,files,work){
  if(bundle?.version!==1||bundle.project!==project||!Array.isArray(bundle.records)||bundle.records.length>500)
    throw Error('Choose a workspace for this folder.');
  const updates=new Map(),tasks=structuredClone(work);
  for(const record of bundle.records){
    const {file,base,source}=record;
    if(![file,base,source].every(s=>typeof s==='string'&&s.length<=160000)||
      !Array.isArray(record.tasks)||record.tasks.length>500||
      record.tasks.some(t=>!t||typeof t.label!=='string'||t.label.length>180||!Number.isSafeInteger(t.line)||t.line<1||
        !['To do','Doing','Done'].includes(t.status)))throw Error('Invalid workspace entry.');
    const path=resolveFile(files,record);
    if(!path||updates.has(path))throw Error('Cannot uniquely locate '+file+'. Local drafts are unchanged.');
    const next=reconcile(base,files.get(path).source,source);
    if(next===null)throw Error('Conflicting edits in '+path+'. Local drafts are unchanged. Compare the two versions before importing.');
    updates.set(path,next);
    const rows=next.split(/\r?\n/),before=source.split(/\r?\n/);
    for(const task of record.tasks){
      const anchor=before[task.line-1];
      const matches=rows.flatMap((s,i)=>s===anchor?[i+1]:[]);
      const line=source===next?task.line:matches.length===1?matches[0]:null;
      if(!line||anchor===undefined)throw Error('Cannot locate '+file+' line '+task.line+' uniquely. Local drafts are unchanged.');
      if(!tasks.some(t=>t.file===path&&t.label===task.label&&t.line===line))
        tasks.push({file:path,line,label:task.label,status:task.status});
    }
  }
  return {updates,tasks};
}
