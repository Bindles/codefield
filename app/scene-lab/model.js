import {scriptById,createComponent,normalizeFieldValue} from './script-board-model.js';
const loop=(name,body)=>'def '+name+'(nums)\n  total = 0\n  nums.each do |n|\n'+body+'\n  end\n  total\nend';
export const scripts=[
 ['Positive total','Ignore losses',loop('positive_total','    if n > 0\n      total += n\n    end')],
 ['Energy','Sum of squares',loop('energy','    total += n * n')],
 ['Hits','Count values above 3',loop('hits','    if n > 3\n      total += 1\n    end')],
 ['Peak','Largest positive value',loop('peak','    if n > total\n      total = n\n    end')],
 ['Balance','Net change','def balance(nums)\n  nums.sum\nend'],
 ['Blank method','Write your own','def drive(nums)\n  nums.length\nend']
];
export const renderers=['orbit','pulse','particles','wave','scan','backdrop'];
export const fields=type=>scriptById(type).fields.filter(f=>f.type==='range');
export function attach(obj,index){
  const [label,,source]=scripts[index];
  const choices=fields(obj.type);
  const field=choices.find(f=>!obj.scripts.some(s=>s.key===f.key))||choices[0];
  const scale=field.max>100?6:field.max>10?1:0.1;
  obj.scripts.push({label,source,language:'ruby',key:field.key,scale,enabled:true});
}
export function object(type,name,index=0){
  const obj={type,name,values:[2,-3,5,9,4],scripts:[]};attach(obj,index);return obj;
}
export function normalize(raw,languages=['ruby','pseudo','up']){
  if(!Array.isArray(raw)||!raw.length||raw.length>9)throw Error('Choose a scene with 1–9 objects.');
  return raw.map(o=>{
    if(!renderers.includes(o.type)||!Array.isArray(o.values)||o.values.length>1024||!o.values.every(Number.isSafeInteger)||
      !Array.isArray(o.scripts)||o.scripts.length<1||o.scripts.length>8)throw Error('Invalid scene data.');
    return {name:String(o.name).slice(0,36),type:o.type,values:o.values,scripts:o.scripts.map(s=>{
      if(typeof s.source!=='string'||s.source.length>16384||!languages.includes(s.language)||
        !fields(o.type).some(f=>f.key===s.key)||!Number.isFinite(s.scale)||Math.abs(s.scale)>1000)throw Error('Invalid script or property.');
      const original=typeof s.original==='string'&&s.original.length<=16384?s.original:undefined;
      const plan=typeof s.plan==='string'&&s.plan.length<=32768?s.plan:undefined;
      const drafts=Object.fromEntries(Object.entries(s.drafts||{}).filter(([lang,text])=>languages.includes(lang)&&typeof text==='string'&&text.length<=16384));
      if(original!==undefined&&drafts.ruby===undefined)drafts.ruby=original;
      return {label:String(s.label).slice(0,40),source:s.source,key:s.key,scale:s.scale,language:s.language,enabled:!!s.enabled,original,plan,drafts};
    })};
  });
}
export function scene(objects,run){
  return [createComponent('backdrop'),...objects.map((o,i)=>{
    const item=createComponent(o.type,{id:'object-'+i});
    for(const script of o.scripts){
      if(!script.enabled)continue;
      const n=run(script,o);
      if(Number.isFinite(n))item.values[script.key]=normalizeFieldValue(fields(o.type).find(f=>f.key===script.key),script.scale*n);
    }
    return item;
  })];
}
