import {createFile,createFolder,languageFromFileName} from './workspace-library.js';

const excluded=/^(?:\.git|\.hg|\.svn|\.ssh|\.aws|\.venv|venv|node_modules|__pycache__|target|dist|\.cache|build|coverage|vendor)$/i;
const allowed=/\.(?:js|jsx|ts|tsx|mjs|cjs|json|java|rb|py|go|exs?|cs|c|h|cc|cpp|hpp|rs|cr|css|html?|md|markdown|txt|yaml|yml|toml|sql|xml|sh|swift|php|kt|lua|r|vue|svelte)$/i;

export async function readProject(files){
  const items=[];
  let bytes=0,skipped=0;
  for(const file of files){
    const parts=file.webkitRelativePath.split('/');
    if(parts.length<2||parts.length>40||parts.some(p=>!p||p==='.'||p==='..'||excluded.test(p))||
      !allowed.test(file.name)||/^(?:\.env|credentials|secrets?|id_rsa|package-lock)(?:\.|$)/i.test(file.name)||file.size>512000){
      skipped++;continue;
    }
    bytes+=file.size;
    if(bytes>2000000||items.length>=500)throw Error('Select a smaller subfolder with up to 500 text files and 2 MB of source.');
    const code=await file.text();
    if(code.includes('\0')){skipped++;continue}
    items.push({parts,code});
  }
  return {items,bytes,skipped};
}

// Always allocate a fresh root. A repeated import never overwrites a current draft.
export function addProject(library,items,parentId='root'){
  const folders=new Map();
  let first=null;
  for(const {parts,code} of items){
    let path='',parent=parentId;
    for(const name of parts.slice(0,-1)){
      path+='/'+name;
      if(!folders.has(path))folders.set(path,createFolder(library,{parentId:parent,name}));
      parent=folders.get(path).id;
    }
    const name=parts.at(-1);
    const file=createFile(library,{name,parentId:parent,language:languageFromFileName(name),code});
    if(!first||/^readme\.md$/i.test(name)&&parts.length===2)first=file;
  }
  return first;
}
