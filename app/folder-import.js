// Folder import with a preview before any file is read.
//
// A directory picker hands over File objects. Reading every file first is a
// privacy risk and a slow first step, so this module classifies names and sizes
// first. The Files page shows that preview, lets the reader deselect files, and
// only then calls readProject with the chosen indexes.

import {createFile,createFolder,languageFromFileName} from './workspace-library.js';

export const FOLDER_LIMITS=Object.freeze({files:500,bytes:2000000,fileBytes:512000,depth:40});

const excludedDir=/^(?:\.git|\.hg|\.svn|\.ssh|\.aws|\.venv|venv|node_modules|__pycache__|target|dist|\.cache|build|coverage|vendor)$/i;
const allowed=/\.(?:js|jsx|ts|tsx|mjs|cjs|json|java|rb|py|go|exs?|cs|c|h|cc|cpp|hpp|rs|cr|css|html?|md|markdown|txt|yaml|yml|toml|sql|xml|sh|swift|php|kt|lua|r|vue|svelte)$/i;
const sensitiveName=/^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.git-credentials|credentials(?:\..+)?|secrets?(?:\..+)?|id_(?:rsa|dsa|ecdsa|ed25519)(?:\..+)?|.+\.(?:pem|key|p12|pfx|keystore|jks)|wallet(?:\..+)?)$/i;

export const REASONS=Object.freeze({
  'not-in-folder':'Outside the folder',
  'too-deep':'Nested too deep',
  'excluded-folder':'Excluded folder',
  'unsupported-type':'Unsupported type',
  'too-large':'Larger than 512 KB',
  sensitive:'Sensitive name · off by default'
});

/** Classify one File by name and size only. Never reads content. */
export function classifyFolderEntry(file,index=0){
  const relative=String(file?.webkitRelativePath||'').replaceAll('\\','/');
  const parts=relative.split('/').filter(Boolean);
  const name=String(file?.name||parts.at(-1)||'');
  const size=Number(file?.size)||0;
  const base={index,path:parts.join('/')||name,name,size};
  if(parts.length<2)return {...base,selectable:false,included:false,sensitive:false,reason:'not-in-folder'};
  if(parts.some(part=>part==='..'||part==='.'))return {...base,selectable:false,included:false,sensitive:false,reason:'not-in-folder'};
  if(parts.length>FOLDER_LIMITS.depth)return {...base,selectable:false,included:false,sensitive:false,reason:'too-deep'};
  if(parts.slice(0,-1).some(part=>excludedDir.test(part)))return {...base,selectable:false,included:false,sensitive:false,reason:'excluded-folder'};
  if(size>FOLDER_LIMITS.fileBytes)return {...base,selectable:false,included:false,sensitive:false,reason:'too-large'};
  if(sensitiveName.test(name))return {...base,selectable:true,included:false,sensitive:true,reason:'sensitive'};
  if(!allowed.test(name))return {...base,selectable:false,included:false,sensitive:false,reason:'unsupported-type'};
  return {...base,selectable:true,included:true,sensitive:false,reason:''};
}

function totalsFor(rows){
  const eligible=rows.filter(row=>row.selectable);
  const selected=eligible.filter(row=>row.included);
  return {
    total:rows.length,
    eligible:eligible.length,
    selected:selected.length,
    selectedBytes:selected.reduce((sum,row)=>sum+row.size,0),
    excluded:rows.length-eligible.length,
    sensitive:rows.filter(row=>row.sensitive).length,
    sensitiveSelected:selected.filter(row=>row.sensitive).length
  };
}

function limitsFor(totals){
  return totals.selected>FOLDER_LIMITS.files||totals.selectedBytes>FOLDER_LIMITS.bytes;
}

/** Build the preview. Reads names and sizes only. */
export function previewProject(files){
  const list=[...files];
  const rows=list.map((file,index)=>classifyFolderEntry(file,index));
  const root=String(list[0]?.webkitRelativePath||'').replaceAll('\\','/').split('/').filter(Boolean)[0]||'';
  const totals=totalsFor(rows);
  return {root,rows,totals,limits:FOLDER_LIMITS,overLimit:limitsFor(totals)};
}

/** Change one selectable row and refresh the totals in place. */
export function setIncluded(preview,index,value){
  const row=preview.rows.find(item=>item.index===index);
  if(!row||!row.selectable)return preview;
  row.included=Boolean(value);
  preview.totals=totalsFor(preview.rows);
  preview.overLimit=limitsFor(preview.totals);
  return preview;
}

/**
 * Read the chosen files. `selected` holds indexes from previewProject.
 * Without it, every eligible non-sensitive file is read, which keeps the old
 * callers working. Content is read only here.
 */
export async function readProject(files,{selected}={}){
  const chosen=selected?new Set(selected):null;
  const items=[];
  let bytes=0,skipped=0;
  for(let index=0;index<files.length;index++){
    if(chosen&&!chosen.has(index))continue;
    const row=classifyFolderEntry(files[index],index);
    if(!row.selectable||(!chosen&&row.sensitive)){skipped++;continue}
    bytes+=row.size;
    if(bytes>FOLDER_LIMITS.bytes||items.length>=FOLDER_LIMITS.files)throw Error('Select a smaller subfolder with up to 500 text files and 2 MB of source.');
    const code=await files[index].text();
    if(code.includes('\0')){skipped++;continue}
    items.push({parts:row.path.split('/'),code});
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
