import {expressionPreview} from '../src/method-preview.js';
import {buildValueLens} from '../src/value-lens.js';
import {node,lensStats,lensStrip,lensGauge} from './value-lens-view.js';

const format=value=>JSON.stringify(value) ?? String(value);

// Evaluate only bounded previews from the shared editor, never the user's source.
function stages(source,caret,language,observed,bindings){
  const steps=[];
  const left=source.slice(0,caret).trimEnd();
  const line=left.split('\n').at(-1).trimStart();
  const chain=line.match(/^([A-Za-z_$][\w$]*)((?:\.\w+[!?]?(?:\(\))?)*\.?)$/);
  const binding=chain && bindings.get(chain[1]);
  if(binding?.known){
    let expr=chain[1];
    steps.push([expr,binding.value,expr]);
    for(const part of chain[2].split('.').filter(Boolean).slice(0,10)){
      expr+='.'+part;
      const result=expressionPreview(source,left.length-line.length+expr.length,language,observed);
      if(!result?.available)break;
      steps.push(['.'+part,result.after,expr]);
    }
  } else {
    const result=expressionPreview(source,caret,language,observed);
    if(result?.available)steps.push([result.expression,result.after,result.expression]);
  }
  if(steps.length<2){
    const other=[];
    for(const [name,b] of bindings)if(b.known && name!==steps[0]?.[2])other.push([name,b.value,name]);
    steps.unshift(...other.slice(-12));
  }
  return steps;
}

function chart(label,value){
  const lens=buildValueLens(value);
  const box=node('section','flow-sample');
  box.dataset.kind=lens.kind;
  const head=node('div','flow-lens-head');
  head.append(node('strong','flow-caption','Preview · '+label),node('span','flow-kind',lens.kindLabel));
  box.append(head);
  if(lens.kind==='number'){
    const card=node('div','flow-number-card');
    card.dataset.sign=lens.sign;
    card.append(node('code','flow-number',lens.display));
    card.append(lensGauge(lens.magnitudePercent));
    const scale=node('div','flow-gauge-scale');
    scale.setAttribute('aria-hidden','true');
    for(const tick of ['0','10','100','1k','10k+'])scale.append(node('span','',tick));
    card.append(scale);
    box.append(card);
    if(lens.stats.length)box.append(lensStats(lens.stats));
    if(lens.note)box.append(node('small','flow-note',lens.note));
    return box;
  }
  if(lens.scalar){
    box.append(node('code','flow-number',lens.display));
    if(lens.stats.length)box.append(lensStats(lens.stats));
    return box;
  }
  if(lens.cells?.length)box.append(lensStrip(lens));
  if(lens.stats.length)box.append(lensStats(lens.stats));
  if(lens.barNote)box.append(node('small','flow-note',lens.barNote));
  for(const bar of lens.bars){
    const row=node('div','flow-bar'+(bar.numeric?'':' is-text'));
    if(bar.title){row.title=bar.title;row.setAttribute('aria-label',bar.title);}
    row.append(node('code','',bar.key),node('i',''),node('code','',bar.display));
    row.children[1].style.width=bar.width+'%';
    box.append(row);
  }
  if(lens.truncatedNote)box.append(node('small','flow-note',lens.truncatedNote));
  return box;
}

export function mountValueFlow(rail,stage,inspect){
  const flow=node('section','value-flow');
  flow.setAttribute('aria-label','Value flow');
  rail.append(flow);
  let prev='',frame;
  return (editor,language,bindings)=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const source=editor.getValue(),caret=editor.getCaret();
      const steps=source.length>100000?[]:stages(source,caret,language,editor.getObservedValues?.(),bindings);
      const key=JSON.stringify([language,steps]);
      if(key===prev)return;
      prev=key;
      stage.querySelector('.flow-sample')?.remove();
      flow.hidden=!steps.length;
      flow.replaceChildren();
      if(!steps.length)return;
      const head=node('div','flow-head','Value flow');
      head.append(node('small','','Preview'));
      flow.append(head);
      for(const [label,value,expr] of steps){
        const row=node('button','flow-step');row.type='button';
        row.title='Explore '+expr;
        row.append(node('strong','',label),node('code','',format(value)));
        row.onclick=()=>inspect(expr);
        flow.append(row);
      }
      const [,value,expr]=steps.at(-1);
      stage.append(chart(expr,value));
      flow.scrollTop=flow.scrollHeight;
    });
  };
}
