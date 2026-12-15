// One preview state for both the completion popup and the method card.
// The transform wins when the call has a literal result; otherwise the loop
// plan describes the block iteration. Keeping this in one place stops the two
// surfaces from drifting apart.
import {methodPreview,transformText} from './method-preview.js';
import {methodLoopPreview,loopBadge} from './loop-preview.js';

export function buildMethodPreview({source,caret=source?.length??0,language,receiver,chain=[],method,observed}){
  const result=methodPreview({source,caret,language,receiver,chain,method,observed});
  const loop=result.available?{available:false}:methodLoopPreview({source,caret,language,receiver,chain,method,observed});
  return {result,loop,badge:transformText(result)||loopBadge(loop)};
}
// Remove the method itself (with or without typed arguments) from a receiver
// expression so a full call such as `word.chars.each_cons(2)` still previews
// against `word.chars`.
export function receiverForMethod(receiver,name){
  const escaped=(name||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return (receiver||'').replace(new RegExp('\\.'+escaped+'(?:\\([^()]*\\))?$'),'');
}
// A stable identity for the preview block: unrelated edits must not rebuild
// and restart a running loop animation.
export function previewKey(previewResult,previewLoop){
  if(previewResult.available)return 'transform:'+JSON.stringify(previewResult.before)+'→'+JSON.stringify(previewResult.after)+(previewResult.argument===undefined?'':':arg='+JSON.stringify(previewResult.argument)+':'+previewResult.argumentExample);
  if(previewLoop.available)return 'loop:'+previewLoop.method+':'+previewLoop.total+':'+previewLoop.tokens.map(token=>token.display+(token.extra||'')).join('|')+':'+previewLoop.resultNote;
  return 'note:'+(previewLoop.reason||'');
}
