// Explain only observable differences. The language harness remains the judge.
export function explainDifference(expected,actual){
  if(expected===undefined||actual===undefined)return '';
  const kind=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
  const type=kind(expected);
  if(type!==kind(actual))return 'Expected '+type+', received '+kind(actual)+'.';
  if(type==='array'){
    if(!actual.length&&expected.length)return 'Empty result. Expected '+expected.length+' item'+(expected.length===1?'':'s')+'.';
    for(let i=0;i<Math.min(expected.length,actual.length);i++){
      const a=expected[i],b=actual[i];
      if(a===b)continue;
      if(typeof a==='object'||typeof b==='object')return '';
      return 'First difference at index '+i+'.';
    }
    if(expected.length!==actual.length)return 'Expected '+expected.length+' items, received '+actual.length+'.';
  }
  if(type==='string'&&expected!==actual){
    const a=Array.from(expected),b=Array.from(actual);
    let i=0;
    while(i<a.length&&a[i]===b[i])i++;
    return 'First difference at character '+(i+1)+'.';
  }
  return '';
}

export function attachCasePicker(cases){
  const rows=Array.from(cases.querySelectorAll('.result-row'));
  if(rows.length<2)return;
  const nav=document.createElement('nav');
  nav.className='case-picker';
  nav.setAttribute('aria-label','Choose an example');
  const controls=[];
  const select=document.createElement('select');
  select.className='case-select';
  select.setAttribute('aria-label','Choose an example');
  function choose(target){
    for(const row of rows)row.hidden=!!target&&row!==target;
    for(const [button,row] of controls)button.setAttribute('aria-pressed',String(target===row));
    select.selectedIndex=controls.findIndex(([,row])=>row===target);
    cases.open=true;
  }
  function option(row,label){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    if(row){
      button.dataset.status=row.dataset.status;
      button.setAttribute('aria-label','Example '+row.dataset.example+', '+({pass:'passed',fail:'failed',self:'self-check'})[row.dataset.status]);
    }
    button.onclick=()=>choose(row);
    select.add(new Option(row?'Case '+row.dataset.example+' '+label[0]:'All cases'));
    controls.push([button,row]);
    nav.append(button);
  }
  for(const row of [...rows].sort((a,b)=>a.dataset.example-b.dataset.example)){
    option(row,({pass:'✓ ',fail:'× ',self:'· '})[row.dataset.status]+row.dataset.example);
  }
  option(null,'All');
  select.onchange=()=>choose(controls[select.selectedIndex][1]);
  cases.querySelector('summary').after(nav,select);
  const wasOpen=cases.open;
  choose(rows[0]);
  cases.open=wasOpen;
  cases.addEventListener('review-first',()=>choose(rows[0]));
}
