// Local source index. These are navigation hints, never evaluated imports.
export const langs={up:'pseudocode',js:'javascript',mjs:'javascript',cjs:'javascript',ts:'javascript',tsx:'javascript',jsx:'javascript',rb:'ruby',py:'python',rs:'rust',go:'go',c:'c',h:'c',cpp:'cpp',hpp:'cpp',java:'java',cs:'csharp',ex:'elixir',exs:'elixir'};
Object.assign(langs,{cr:'crystal',plan:'pseudocode',kt:'pseudocode',swift:'pseudocode',lua:'pseudocode'});
export const ext=p=>p.split('.').pop().toLowerCase();
export const base=p=>p.split('/').pop();
export const eligible=p=>Object.hasOwn(langs,ext(p))&&!/(^|\/)(?:\.|target\/|vendor\/|node_modules\/|build\/|dist\/|coverage\/|__pycache__\/)|(?:\.min|\.bundle)\.js$|(?:^|\/)(secrets?|credentials?|private_key)\./i.test(p);
function relative(path,spec){
  const parts=path.split('/').slice(0,-1);
  for(const s of spec.split('/')){
    if(s==='..'){if(!parts.length)return;parts.pop();}
    else if(s&&s!=='.')parts.push(s);
  }
  return parts.join('/');
}
function candidates(path,raw){
  const line=raw.trim(),lang=langs[ext(path)];
  if(/^\/\/|^#(?!include)|^\/\*/.test(line))return [];
  if(lang==='javascript')return Array.from(line.matchAll(/(?:\bfrom\s*|\b(?:import|require)\s*\(?\s*)['"](\.[^'"]+)['"]/g),m=>relative(path,m[1]));
  if(lang==='ruby'){
    const m=line.match(/^require(_relative)?\s*\(?\s*['"]([^'"]+)/);
    return m?[m[1]?relative(path,m[2]):m[2]]:[];
  }
  if(lang==='python'){
    const m=line.match(/^(?:from|import)\s+([.\w]+)(?:\s+import\s+(\w+))?/);
    if(!m)return [];
    const dots=m[1].match(/^\.+/)?.[0].length||0;
    const spec=m[1].slice(dots).replaceAll('.','/')||(m[2]||'');
    return [dots?relative(path,'../'.repeat(dots-1)+spec):spec];
  }
  if(lang==='rust'){
    const mod=line.match(/^(?:pub\s+)?mod\s+(\w+)\s*;/);
    if(mod)return [relative(path,(/^(main|lib|mod)\.rs$/.test(base(path))?'':base(path).slice(0,-3)+'/')+mod[1])];
    const use=line.match(/^(?:pub\s+)?use\s+crate::(\w+)/);
    if(use)return [path.includes('src/')?path.slice(0,path.lastIndexOf('src/')+4)+use[1]:use[1]];
  }
  if(lang==='java')return [line.match(/^import\s+([\w.]+);/)?.[1]?.replaceAll('.','/')];
  const h=line.match(/^#include\s+"([^"]+)"/);
  return h?[relative(path,h[1])]:[];
}
export function analyze(path,source,paths){
  const links=new Map(),missing=new Map(),todos=[],symbols=[];
  const lines=source.split('\n');
  const suffix=({javascript:['','.js','.mjs','.ts','.jsx','.tsx','/index.js','/index.ts'],python:['.py','/__init__.py'],ruby:['.rb',''],rust:['.rs','/mod.rs'],java:['.java']})[langs[ext(path)]]||[''];
  lines.forEach((text,i)=>{
    const line=i+1;
    for(const spec of candidates(path,text)){
      if(!spec)continue;
      const match=suffix.map(s=>spec+s).find(v=>paths.has(v));
      if(!match)missing.set(spec,line);
      else if(match!==path&&!links.has(match))links.set(match,line);
    }
    const m=text.match(/^\s*(?:(?:export|pub|async|default|public|private|static)\s+)*(?:class|module|def|func|function|fn|struct|enum|interface|trait)\s+(\w+)/);
    if(m)symbols.push({label:m[1],line});
    const todo=text.match(/(?:\/\/|#|\/\*)\s*(?:TODO|FIXME)\b[:\s-]*(.+)/i);
    if(todo)todos.push({label:todo[1].trim().slice(0,180),line});
  });
  return {links,missing,todos,symbols,lines:lines.length};
}
export function impact(index,start){
  const incoming=new Map();
  for(const [path,f] of index)for(const to of f.links.keys()){
    if(!incoming.has(to))incoming.set(to,[]);
    incoming.get(to).push(path);
  }
  const queue=[start],distance=new Map([[start,0]]);
  for(const p of queue)for(const parent of incoming.get(p)||[]){
    if(!distance.has(parent)){queue.push(parent);distance.set(parent,distance.get(p)+1);}
  }
  distance.delete(start);
  return distance;
}
export function diff(path,original,current){
  if(original===current)return '';
  if(!/^[\w. +@/-]+$/.test(path)||path.split('/').includes('..'))throw Error('Download this file individually. Its name needs quoting.');
  const lines=s=>s?s.match(/[^\n]*\n|[^\n]+$/g):[];
  const a=lines(original),b=lines(current);
  let i=0,j=0;
  while(i<a.length&&a[i]===b[i])i++;
  while(j<Math.min(a.length,b.length)-i&&a[a.length-1-j]===b[b.length-1-j])j++;
  const start=Math.max(0,i-3),after=Math.min(j,3);
  const range=n=>(n?start+1:0)+','+n;
  const block=(rows,c)=>rows.map(s=>c+s+(s.endsWith('\n')?'':'\n\\ No newline at end of file\n')).join('');
  // Git uses a tab to terminate a path containing spaces.
  const header=prefix=>[prefix+path,'\n'].join('\t');
  return header('--- a/')+header('+++ b/')+'@@ -'+range(a.length-j+after-start)+' +'+range(b.length-j+after-start)+' @@\n'+
    block(a.slice(start,i),' ')+block(a.slice(i,a.length-j),'-')+block(b.slice(i,b.length-j),'+')+block(b.slice(b.length-j,b.length-j+after),' ');
}
