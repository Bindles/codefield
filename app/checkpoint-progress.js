// Only the current draft's published examples count. Unchecked cases never imply a pass.
export function exampleProgress({results=[], total=0, error=false, variant=false}={}) {
  total=Math.max(total,results.length);
  const passed=results.filter(row=>row.passed===true).length;
  const miss=results.findIndex(row=>row.passed===false);
  const count=passed+' / '+total;
  const noun=variant?'cases':'examples';
  if(error || results.some(row=>row.error)) return {state:'error',title:'Run error',next:'Review the error',passed,total};
  if(!total || !results.length) return {state:'self',title:'No checks',next:'Review output',passed,total};
  if(passed===total) return {state:'pass',title:count+' '+noun+' passed',next:variant?'Review cases':'Check edge cases',passed,total};
  if(miss<0) return {state:'self',title:count+' verified',next:'Compare output',passed,total};
  return {state:passed?'partial':'fail',title:count+' '+noun+' passed',
    next:'Review '+(variant?'case ':'example ')+((results[miss].index??miss)+1),passed,total};
}

export function checkpointProgress(host) {
  const panel=document.createElement('section');
  panel.className='checkpoint-progress';
  const title=document.createElement('strong'), bar=document.createElement('progress'), action=document.createElement('button');
  title.setAttribute('role','status');
  bar.setAttribute('aria-label','Examples passed');
  action.type='button';
  panel.append(title,bar,action);
  host.before(panel);
  function update({state='idle',title:label='Not checked',passed=0,total=0,next='Run examples to check',onReview}={}) {
    panel.dataset.verdict=state;
    panel.className='checkpoint-progress is-'+state;
    title.textContent=label;
    bar.max=Math.max(total,1);
    bar.value=passed;
    action.textContent=next+(onReview?' →':'');
    action.disabled=!onReview;
    action.onclick=onReview||null;
  }
  update();
  return {update};
}
