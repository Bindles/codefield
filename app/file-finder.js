// A derived index. File contents and search terms never leave this browser.
const fold = text => String(text ?? '').normalize('NFKC').toLowerCase();
const suffix = name => name.split('.').at(-1).toLowerCase();
const aliases = new Map(Object.entries({js:'javascript',rb:'ruby',rs:'rust',py:'python',md:'markdown',cs:'csharp','c++':'cpp','c#':'csharp'}));

export function indexFiles(entries) {
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const children = new Map(), counts = new Map(), records = [];
  for (const entry of entries) {
    if (!children.has(entry.parentId)) children.set(entry.parentId, []);
    children.get(entry.parentId).push(entry);
    const chain = [entry];
    let parent = byId.get(entry.parentId);
    while (parent && chain.length <= entries.length) {
      chain.push(parent);
      if (entry.type === 'file') counts.set(parent.id, (counts.get(parent.id) || 0) + 1);
      parent = byId.get(parent.parentId);
    }
    const problem = chain.find(item => item.problem)?.problem;
    const path = chain.reverse().map(item => item.name).join('/');
    records.push({entry,path,problem,name:fold(entry.name),folder:fold(path.slice(0,-entry.name.length)),
      meta:fold([problem?.title,problem?.slug,problem?.number,entry.language,entry.kind].join(' '))});
  }
  for (const group of children.values()) group.sort((a,b) =>
    a.type === b.type ? a.name.localeCompare(b.name,undefined,{numeric:true}) : a.type==='folder' ? -1 : 1);
  const paths=new Map(records.map(row=>[row.entry.id,row.path]));
  return {records,byId,children,counts,paths};
}

export function findFiles(index, query='', options={}) {
  const {scope='all',language,sort='recent',pins=[],recent=[]}=options;
  const pinned=new Set(pins), order=new Map(recent.map((id,i)=>[id,i]));
  const parts=(fold(query).match(/(?:[^\s"]+|"[^"]*")+/g)||[]).map(v=>v.replaceAll('"','')).filter(Boolean);
  const results=[];
  records: for(const row of index.records){
    const {entry,name,folder,meta,problem}=row;
    const file=entry.type==='file', note=file&&(entry.kind==='note'||entry.language==='markdown'||/\.md$/i.test(name));
    if(language && entry.language!==language)continue;
    if(scope==='problems'&&!problem || scope==='files'&&(!file||problem) || scope==='notes'&&!note ||
      scope==='pinned'&&!pinned.has(entry.id) || scope==='recent'&&!order.has(entry.id))continue;
    let score=0,offset=-1;
    for(const part of parts){
      const filter=part.match(/^(lang|ext|in|is|type):(.+)$/);
      if(filter){
        const [,key,value]=filter;
        const flags=new Set([entry.type,entry.kind,note&&'note',problem&&'problem',entry.verified&&'verified',
          pinned.has(entry.id)&&'pinned',entry.versions?.length&&'versioned']);
        if(key==='lang'?entry.language!==(aliases.get(value)||value):key==='ext'?(!file||suffix(name)!==value.replace(/^\./,'')):
          key==='in'?!folder.includes(value):!flags.has(value))continue records;
        continue;
      }
      if(name===part)score+=120;
      else if(name.startsWith(part))score+=85;
      else if(name.includes(part))score+=60;
      else if(folder.includes(part)||meta.includes(part))score+=36;
      else {
        if(!file)continue records;
        // Read lazily so an editor mutation never returns a stale code hit.
        if(row.original!==entry.code){row.original=entry.code;row.body=fold(entry.code)}
        const at=(row.body||'').indexOf(part);
        if(at<0)continue records;
        if(offset<0)offset=at;
        score+=10;
      }
    }
    const hit={...row,score,pinned:pinned.has(entry.id)};
    if(offset>=0){
      const start=entry.code.lastIndexOf('\n',offset)+1;
      hit.line=entry.code.slice(0,start).split('\n').length;
      hit.snippet=entry.code.slice(Math.max(start,offset-26),offset+78).split('\n')[0].trim();
    }
    results.push(hit);
  }
  return results.sort((a,b)=>b.score-a.score ||
    (scope==='recent'?order.get(a.entry.id)-order.get(b.entry.id):Number(b.pinned)-Number(a.pinned)) ||
    (sort==='name'?0:String(b.entry.updatedAt).localeCompare(String(a.entry.updatedAt))) ||
    a.path.localeCompare(b.path,undefined,{numeric:true}));
}
