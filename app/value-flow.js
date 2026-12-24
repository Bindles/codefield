import {expressionPreview} from '../src/method-preview.js';
import {buildValueLens} from '../src/value-lens.js';
import {node} from './value-lens-view.js';

const format=value=>{
  try{return JSON.stringify(value) ?? String(value)}catch{return String(value)}
};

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

const VIEW_ATTRS=['title','aria-label','role','aria-hidden'];
const VIEW_DATA=['kind','sign','tone','count'];
const VIEW_STYLE=['width','--i'];

function view(tag,cls,extra){return {tag,cls,...extra};}

function statsView(stats){
  return view('div','flow-stats',{children:stats.map(stat=>view('span','flow-stat',{text:stat}))});
}

function gaugeView(percent){
  const width=Math.max(2,Math.round(Number(percent)||0))+'%';
  return view('div','flow-gauge',{attrs:{'aria-hidden':'true'},children:[view('i','flow-gauge-fill',{style:{width}})]});
}

function stripView(lens){
  const children=lens.cells.map(cell=>{
    const times=cell.count>1?' · appears '+cell.count+' times':'';
    const title='Index '+cell.index+' · '+cell.title+times;
    const data={tone:cell.tone};
    if(cell.count>1)data.count='×'+cell.count;
    return view('div','flow-cell'+(cell.repeat?' is-repeat':''),{
      attrs:{role:'listitem',title,'aria-label':'Index '+cell.index+': '+cell.title+times},
      data,
      style:{'--i':String(Math.min(cell.index,15))},
      children:[view('small','flow-cell-index',{text:String(cell.index)}),view('code','flow-cell-value',{text:cell.display})]
    });
  });
  if(lens.more>0){
    children.push(view('div','flow-cell-more',{text:'+'+lens.more,attrs:{role:'listitem','aria-label':lens.more+' more'}}));
  }
  return view('div','flow-strip',{
    attrs:{role:'list','aria-label':lens.kind==='string'?'Characters in order':'Items in order'},
    children
  });
}

function chartView(label,value){
  const lens=buildValueLens(value);
  const children=[view('div','flow-lens-head',{children:[
    view('strong','flow-caption',{text:'Preview · '+label}),
    view('span','flow-kind',{text:lens.kindLabel})
  ]})];
  if(lens.kind==='number'){
    const scale=view('div','flow-gauge-scale',{attrs:{'aria-hidden':'true'},children:['0','10','100','1k','10k+'].map(tick=>view('span','',{text:tick}))});
    const card=view('div','flow-number-card',{
      data:{sign:lens.sign},
      children:[view('code','flow-number',{text:lens.display}),gaugeView(lens.magnitudePercent),scale]
    });
    children.push(card);
    if(lens.stats.length)children.push(statsView(lens.stats));
    if(lens.note)children.push(view('small','flow-note',{text:lens.note}));
  } else if(lens.scalar){
    children.push(view('code','flow-number',{text:lens.display}));
    if(lens.stats.length)children.push(statsView(lens.stats));
  } else {
    if(lens.cells?.length)children.push(stripView(lens));
    if(lens.stats.length)children.push(statsView(lens.stats));
    if(lens.barNote)children.push(view('small','flow-note',{text:lens.barNote}));
    for(const bar of lens.bars){
      const attrs={};
      if(bar.title){attrs.title=bar.title;attrs['aria-label']=bar.title;}
      children.push(view('div','flow-bar'+(bar.numeric?'':' is-text'),{
        attrs,
        children:[
          view('code','',{text:bar.key}),
          view('i','',{style:{width:bar.width+'%'}}),
          view('code','',{text:bar.display})
        ]
      }));
    }
    if(lens.truncatedNote)children.push(view('small','flow-note',{text:lens.truncatedNote}));
  }
  return view('section','flow-sample',{data:{kind:lens.kind},children});
}

function applyView(element,spec){
  if(element.className!==spec.cls)element.className=spec.cls;
  if(spec.text!==undefined && element.textContent!==spec.text)element.textContent=spec.text;
  for(const name of VIEW_ATTRS){
    const wanted=spec.attrs?.[name];
    if(wanted===undefined){
      if(element.hasAttribute(name))element.removeAttribute(name);
    } else if(element.getAttribute(name)!==String(wanted)){
      element.setAttribute(name,String(wanted));
    }
  }
  for(const name of VIEW_DATA){
    const wanted=spec.data?.[name];
    if(wanted===undefined){
      if(name in element.dataset)delete element.dataset[name];
    } else if(element.dataset[name]!==String(wanted)){
      element.dataset[name]=String(wanted);
    }
  }
  for(const name of VIEW_STYLE){
    const wanted=spec.style?.[name];
    if(wanted===undefined){
      if(element.style.getPropertyValue(name))element.style.removeProperty(name);
    } else if(element.style.getPropertyValue(name)!==String(wanted)){
      element.style.setProperty(name,String(wanted));
    }
  }
  if(spec.children){
    if(element.firstChild && element.firstChild.nodeType!==1)element.textContent='';
    for(let index=0;index<spec.children.length;index+=1){
      const childSpec=spec.children[index];
      let child=element.children[index];
      if(!child || child.tagName.toLowerCase()!==childSpec.tag){
        const next=createView(childSpec);
        if(child)element.replaceChild(next,child);
        else element.append(next);
        child=next;
      } else {
        applyView(child,childSpec);
      }
    }
    while(element.children.length>spec.children.length)element.lastElementChild.remove();
  } else if(spec.text===undefined && element.firstElementChild){
    // A node can change from a container to a plain leaf between previews.
    element.replaceChildren();
  }
}

function createView(spec){
  const element=document.createElement(spec.tag);
  applyView(element,spec);
  return element;
}

export function mountValueFlow(rail,stage,inspect){
  const flow=node('section','value-flow');
  flow.setAttribute('aria-label','Value flow');
  rail.append(flow);
  let prev='',frame=0,head=null,sample=null,chartKey='';
  const steps=[];
  const ensureHead=()=>{
    if(!head){
      head=node('div','flow-head','Value flow');
      head.append(node('small','','Preview'));
    }
    return head;
  };
  return (editor,language,bindings)=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const source=editor.getValue(),caret=editor.getCaret();
      const next=source.length>100000?[]:stages(source,caret,language,editor.getObservedValues?.(),bindings);
      const key=JSON.stringify([language,next.map(([label,value,expr])=>[label,format(value),expr])]);
      if(key===prev)return;
      prev=key;
      const rows=next.map(([label,value,expr])=>({label,value,valueText:format(value)||'',expr}));
      const hidden=!next.length;
      if(flow.hidden!==hidden)flow.hidden=hidden;
      if(hidden){
        for(const old of stage.querySelectorAll('.flow-sample'))old.remove();
        if(flow.firstChild)flow.replaceChildren();
        return;
      }
      const header=ensureHead();
      let changed=false;
      if(header.parentNode!==flow){flow.append(header);changed=true;}
      for(let index=0;index<rows.length;index+=1){
        const {label,valueText,expr}=rows[index];
        let row=steps[index];
        if(!row){
          const button=node('button','flow-step');button.type='button';
          const labelNode=node('strong','');
          const valueNode=node('code','');
          button.append(labelNode,valueNode);
          row={button,labelNode,valueNode,label:undefined,value:undefined,title:undefined,expr};
          button.onclick=()=>inspect(row.expr);
          steps.push(row);changed=true;
        }
        if(row.label!==label){row.label=label;row.labelNode.textContent=label;changed=true;}
        if(row.value!==valueText){row.value=valueText;row.valueNode.textContent=valueText;changed=true;}
        const title='Explore '+expr;
        if(row.title!==title){row.title=title;row.button.title=title;}
        row.expr=expr;
        if(flow.children[index+1]!==row.button){flow.insertBefore(row.button,flow.children[index+1]||null);changed=true;}
      }
      while(steps.length>rows.length){steps.pop().button.remove();changed=true;}
      const last=rows.at(-1);
      const [,value,expr]=next.at(-1);
      const nextChartKey=JSON.stringify([expr,last.valueText]);
      if(!sample){
        sample=createView(chartView(expr,value));
        chartKey=nextChartKey;changed=true;
      } else if(nextChartKey!==chartKey){
        applyView(sample,chartView(expr,value));
        chartKey=nextChartKey;changed=true;
      }
      if(sample.parentNode!==stage){
        for(const old of stage.querySelectorAll('.flow-sample'))if(old!==sample)old.remove();
        stage.append(sample);changed=true;
      }
      // Keep the newest step in view after the browser has painted the new
      // rows. A scrollHeight read in this frame would force a full style
      // recalc, and the flow sits in a second document, so it can cost ~28 ms.
      if(changed){
        frame=requestAnimationFrame(()=>{frame=0;flow.scrollTop=flow.scrollHeight;});
      }
    });
  };
}
