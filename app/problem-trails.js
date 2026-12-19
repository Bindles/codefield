import {problemBench} from './lesson-bench.js';
import {programs,newRound,checkpoints} from './problem-programs.js';
import {readLearnerState, solvedProblemKeys} from './learner-state.js';
import {creditTrailRound} from './practice-loop.js';

const $=id=>document.getElementById(id);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
function button(text,click,cls){const el=node('button',text,cls);el.type='button';el.onclick=click;return el}
function link(text,href,cls){const el=node('a',text,cls);el.href=href;return el}
function details(label,body){const el=node('details');el.append(node('summary',label),node('p',body));return el}
const params=new URLSearchParams(location.search);
const data=read('codefield.practice.v1',{});
const ledgerSolved=new Set(solvedProblemKeys(readLearnerState(localStorage)));
let leetcode=read('codefield.leetcode.public.v1',{recent:{}});
const visited=read('codefield.practice.visited.v1',{});
const achievements=read('codefield.practice.achievements.v1',{});
let legacyPaths=[];
let catalogReady=false;
let catalogPromise=null;
let filtersTouched=false;
const passed=slug=>Boolean(data.attempts?.[slug]?.passed)||ledgerSolved.has(slug);
const drafts=new Set(Object.keys(data.drafts||{}).map(key=>key.split(':')[0]));
const saved=new Set(read('codefield.trails.bookmarks',[]));
const wins=read('codefield.trails.labs',{});
const last=read('codefield.practice.last.v1',{});
const preferences=read('codefield.trails.view',{});
let program=programs.find(p=>p.id===(params.get('trail')||preferences.trail))||programs[0];
const firstOpen=p=>{const i=p.stops.findIndex(s=>!passed(s[0]));return i<0?0:i};
let step=firstOpen(program), round, questions=[],matches=[],limit=40;
function url(slug,trail){const q=new URLSearchParams({p:slug,mode:'problem'});if(trail)q.set('trail',trail);if(last.language)q.set('language',last.language);return './problems-v2.html?'+q}
if(last.slug){$('resume').hidden=false;$('resume').href=url(last.slug);$('resume').textContent='Resume '+(last.title||last.slug)+' →'}
function renderProgram(source=''){
  $('tracks').replaceChildren();
  for(const p of programs){
    const count=p.stops.filter(s=>passed(s[0])).length;
    const b=button('',()=>{program=p;step=firstOpen(p);save('codefield.trails.view',{trail:p.id});history.replaceState(null,'','?trail='+p.id+'#programs');round=null;renderProgram('track')},'track');
    b.style.setProperty('--accent',p.color);b.setAttribute('aria-pressed',String(p===program));
    const bar=node('progress');bar.max=p.stops.length;bar.value=count;bar.setAttribute('aria-label',p.title+' example passes');
    b.append(node('small',p.level),node('strong',p.title),bar,node('span',count+' / '+p.stops.length+' examples passed','meta'));$('tracks').append(b)
  }
  const trail=$('trail');trail.style.setProperty('--accent',program.color);
  const board=node('div',null,'board'),lesson=node('article',null,'panel'),lab=node('article',null,'panel');
  const stops=node('div',null,'stops');
  program.stops.forEach(([slug,title],i)=>{const b=button((passed(slug)?'✓ ':'')+(i+1)+' · '+title,()=>{step=i;renderProgram('stop')},'stop');b.setAttribute('aria-pressed',String(step===i));stops.append(b)});
  const [slug,title,worked,hint,challenge]=program.stops[step];
  lesson.append(node('small',program.goal),stops,node('h3',title),node('p',worked),details('Trace it by hand',hint),details('Take it further',challenge),link('Code '+(questions.find(q=>q.slug===slug)?.title||slug.replaceAll('-',' '))+' →',url(slug,program.id),'action'));
  const [prompt,answers,correct,explanation]=checkpoints[slug];
  const quiz=node('section',null,'quiz'), options=node('div',null,'choices'), verdict=node('p',null,'feedback');
  const quizKey='codefield.trails.check.'+slug;
  verdict.setAttribute('role','status');
  const showAnswer=()=>{
    verdict.textContent='✓ '+answers[correct]+'. '+explanation;
    options.hidden=true;
    if(step<program.stops.length-1){
      const advance=button('Next lesson →',()=>{step++;renderProgram('stop')},'next-stop');
      quiz.append(advance);
    }
  };
  answers.forEach((value,i)=>options.append(button(value,event=>{
    if(i===correct){save(quizKey,true);showAnswer()}
    else{event.currentTarget.disabled=true;verdict.textContent='Try another answer. '+hint}
  })));
  quiz.append(node('small','Checkpoint'),node('p',prompt),options,verdict);
  if(read(quizKey,false))showAnswer();
  lesson.insertBefore(quiz,lesson.lastChild);
  function renderLab(){
    round??=newRound(program.id);
    const cells=node('div',null,'cells');round.values.forEach((v,i)=>cells.append(node('span',v,'cell'+(round.active&&i>=round.active[0]&&i<round.active[1]?' lit':''))));
    const choices=node('div',null,'choices'),feedback=node('p',null,'feedback');feedback.setAttribute('role','status');
    round.choices.forEach(choice=>{const b=button(String(choice),()=>{
      if(choice!==round.answer){feedback.textContent='Try again. '+(round.hint||(program.id==='search'?'Count values strictly below the target.':program.id==='index'?'Read left to right and stop at the first familiar card.':'Add only the highlighted cards.'));b.disabled=true;return}
      round.done=true;wins[program.id]=(wins[program.id]||0)+1;save('codefield.trails.labs',wins);try{creditTrailRound(localStorage,{trailKey:program.id,title:program.title})}catch{}renderLab()
    });choices.append(b)});
    lab.replaceChildren(node('small','Prediction lab · '+(wins[program.id]||0)+' rounds won'),node('h3',program.lab),node('p',round.question),cells);
    if(round.done){feedback.textContent='✓ '+round.answer+' is correct. '+round.why;lab.append(feedback,button('Deal another round ↻',()=>{round=newRound(program.id);renderLab()}))}
    else lab.append(choices,feedback)
  }
  if(!document.documentElement.classList.contains('browse-mode'))problemBench($('trail-editor'),url(slug,program.id),title);
  renderLab();board.append(lesson,lab);trail.replaceChildren(board);
  if(source){
    const selected=document.querySelector('.'+source+'[aria-pressed=true]');
    selected?.focus({preventScroll:true});
    if(source==='track'&&trail.getBoundingClientRect().top>innerHeight*.7)
      trail.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.motion==='off'?'instant':'smooth'});
  }
}
function updateCatalog(){
  if(!catalogReady){$('count').textContent='Loading catalog…';return}
  try{sessionStorage.setItem('codefield.trails.filters',JSON.stringify(Object.fromEntries(['query','difficulty','topic','status','order','free'].map(id=>[id,id==='free'?$(id).checked:$(id).value]))))}catch{}
  const terms=$('query').value.toLowerCase().trim().replace(/.*leetcode\.com\/problems\/([^/?#]+).*/,'$1').replace(/^#/,'').split(/[\s-]+/).filter(Boolean);
  matches=questions.filter(q=>{
    const state=passed(q.slug)?'passed':drafts.has(q.slug)?'draft':'new',filter=$('status').value;
    return (!$('difficulty').value||q.difficulty===$('difficulty').value)&&(!$('topic').value||q.tags.some(t=>t.slug===$('topic').value))&&(!$('free').checked||!q.paidOnly)&&(!filter||(filter==='saved'?saved.has(q.slug):filter==='visited'?Boolean(visited[q.slug]):filter==='leetcode'?Boolean(leetcode.recent?.[q.slug]):state===filter))&&terms.every(t=>/^\d+$/.test(t)?q.id===t||q.title.toLowerCase().includes(t):q.search.includes(t))
  });
  const order=$('order').value;
  if(order==='number')matches.sort((a,b)=>Number(a.number)-Number(b.number));
  else if(order==='title')matches.sort((a,b)=>a.title.localeCompare(b.title));
  else if(order!=='match')matches.sort((a,b)=>(order==='high'?-1:1)*((a.acceptance??0)-(b.acceptance??0)));
  else if(terms.length){const rank=q=>(q.id===terms[0]?4:0)+(q.slug===terms.join('-')?3:0)+(q.slug.startsWith(terms.join('-'))?2:0);matches.sort((a,b)=>rank(b)-rank(a))}
  $('count').textContent=matches.length.toLocaleString()+' matching problems';$('shuffle').disabled=!matches.length;
  const rows=matches.slice(0,limit).map(q=>{
    const el=node('div',null,'row'),name=node('div');name.append(link('#'+q.id+'  '+q.title,url(q.slug)),node('small',q.tags.length?q.tags.map(t=>t.name).join(' · '):'Topic classification unavailable'));
    const related=legacyPaths.filter(p=>p.stages.some(stage=>stage.slice(2).includes(q.slug)));
    if(related.length){const row=node('small',null,'related-paths');row.append(document.createTextNode('Skill paths · '));related.slice(0,3).forEach((p,i)=>{if(i)row.append(document.createTextNode(' · '));row.append(link(p.title,'./learning-paths.html?path='+encodeURIComponent(p.id)))});name.append(row)}
    const stopProgram=programs.find(p=>p.stops.some(s=>s[0]===q.slug));
    if(stopProgram){
      const stopIndex=stopProgram.stops.findIndex(s=>s[0]===q.slug);
      name.append(button('Learn this technique · '+stopProgram.stops[stopIndex][1],()=>{
        program=stopProgram;step=stopIndex;round=null;renderProgram();
        $('programs').scrollIntoView();$('trail').querySelector('.stop[aria-pressed=true]').focus({preventScroll:true})
      },'study-link'))
    }
    const bookmark=button(saved.has(q.slug)?'★':'☆',()=>{if(saved.has(q.slug))saved.delete(q.slug);else saved.add(q.slug);save('codefield.trails.bookmarks',[...saved]);updateCatalog();$('results').querySelector('[data-id="'+q.number+'"]')?.focus()});
    bookmark.dataset.id=q.number;bookmark.setAttribute('aria-label','Bookmark '+q.title);bookmark.setAttribute('aria-pressed',String(saved.has(q.slug)));
    el.append(name,node('span',q.difficulty+' · '+q.acceptance+'%'+(q.paidOnly?' · Premium':'')+(passed(q.slug)?' · ✓ Examples passed':drafts.has(q.slug)?' · Draft':'')+(leetcode.recent?.[q.slug]?' · LeetCode accepted':''),'meta'),bookmark);return el
  });
  $('results').replaceChildren(...(rows.length?rows:[node('p','No matches. Clear a filter or try a broader topic.')]));$('more').hidden=matches.length<=limit
}
async function loadCatalog(){
  if(catalogReady)return true;
  if(catalogPromise)return catalogPromise;
  $('count').textContent='Loading catalog…';
  catalogPromise=(async()=>{
    try{
      const [{paths:olderPaths},{extraPaths},response]=await Promise.all([
        import('./learning-paths-data.js'),
        import('./learning-paths-extra.js'),
        fetch('./catalog.json')
      ]);
      legacyPaths=[...olderPaths,...extraPaths];
      if(!response.ok)throw Error();
      questions=(await response.json()).questions.map(q=>({...q,search:[q.slug,...q.tags.map(t=>t.name),...programs.filter(p=>p.stops.some(s=>s[0]===q.slug)).map(p=>p.title),...legacyPaths.filter(p=>p.stages.some(stage=>stage.slice(2).includes(q.slug))).map(p=>p.title)].join(' ').toLowerCase()}));
      const topics=new Map(questions.flatMap(q=>q.tags.map(t=>[t.slug,t.name])));
      for(const [slug,name] of [...topics].sort((a,b)=>a[1].localeCompare(b[1])))$('topic').add(new Option(name,slug));
      if(!filtersTouched){
        try{const filters=JSON.parse(sessionStorage.getItem('codefield.trails.filters')||'{}');for(const id of ['query','difficulty','topic','status','order','free'])if(id in filters){if(id==='free')$(id).checked=filters[id];else $(id).value=filters[id]}}catch{}
        const requestedTopic=params.get('topic');if(requestedTopic && [...$('topic').options].some(option=>option.value===requestedTopic))$('topic').value=requestedTopic
      }
      const solved=questions.filter(q=>passed(q.slug));$('solves').textContent=solved.length;
      const totals=['Easy','Medium','Hard'].map(d=>solved.filter(q=>q.difficulty===d).length);
      totals.forEach((n,i)=>{const row=node('div',null,'bar'),bar=node('progress');bar.max=Math.max(1,...totals);bar.value=n;bar.setAttribute('aria-label',['Easy','Medium','Hard'][i]+' problems passed');row.append(node('span',['Easy','Medium','Hard'][i]),bar,node('span',n));$('bars').append(row)});
      const score=Object.keys(achievements).length*100;
      const rank=score>=1000?'Expert':score>=500?'Explorer':score>=200?'Builder':'Starter';
      $('library-summary').append(...[[solved.length,'Examples passed'],[Object.keys(visited).length,'Problems opened'],[saved.size,'Bookmarks'],[score+' XP',rank+' · local rank']].map(([value,label])=>{const card=node('div',null,'summary-card');card.append(node('strong',value),node('span',label));return card}));
      catalogReady=true;
      updateCatalog();renderProgram();
      return true
    }catch{
      const count=$('count');
      count.textContent='The bundled catalog could not load. Your programs are still available. ';
      const retry=node('button','Retry','pill-button');
      retry.type='button';retry.onclick=()=>loadCatalog();
      count.append(retry);
      catalogPromise=null;
      return false
    }
  })();
  return catalogPromise
}
$('filters').onsubmit=e=>e.preventDefault();
$('filters').addEventListener('focusin',()=>{loadCatalog()});
$('filters').oninput=()=>{filtersTouched=true;limit=40;if(!catalogReady){loadCatalog();return}updateCatalog()};
$('filters').onreset=()=>setTimeout(()=>{filtersTouched=true;limit=40;if(!catalogReady){loadCatalog();return}updateCatalog()},0);
$('more').onclick=()=>{if(!catalogReady){loadCatalog();return}limit+=40;updateCatalog()};
$('shuffle').onclick=()=>{if(!catalogReady){loadCatalog();return}const q=matches[Math.floor(Math.random()*matches.length)];if(q)location.href=url(q.slug)};
$('leetcode-user').value=leetcode.username||'';
function syncStatus(){const total=leetcode.counts?.find(c=>c.difficulty==='All')?.count;const n=Object.keys(leetcode.recent||{}).length;$('leetcode-sync-status').textContent=leetcode.username?leetcode.username+' · '+(total??'–')+' total accepted on LeetCode · '+n+' recent accepted problems saved locally. Recent imports accumulate across syncs.':'Your local Codefield progress stays on this device.'}
syncStatus();
$('leetcode-sync').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,submit=form.querySelector('button'),username=$('leetcode-user').value.trim();submit.disabled=true;$('leetcode-sync-status').textContent='Contacting LeetCode…';try{const response=await fetch('/api/leetcode/progress?'+new URLSearchParams({username}));const body=await response.json();if(!response.ok)throw Error(body.error||'Import failed');const same=leetcode.username?.toLowerCase()===body.username.toLowerCase();const recent=same?{...leetcode.recent}:{};for(const item of body.recent||[])if(item.titleSlug)recent[item.titleSlug]={title:item.title,timestamp:item.timestamp};leetcode={username:body.username,counts:body.counts,recent,updatedAt:new Date().toISOString()};save('codefield.leetcode.public.v1',leetcode);syncStatus();await loadCatalog();if(catalogReady)updateCatalog()}catch(error){$('leetcode-sync-status').textContent=error.message+' · Your previous import is unchanged.'}finally{submit.disabled=false}};
renderProgram();
if(document.documentElement.classList.contains('browse-mode'))loadCatalog();
const catalogSection=$('catalog');
if(catalogSection&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadCatalog()}
  });
  observer.observe(catalogSection)
}else loadCatalog();
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});

window.addEventListener('storage',event=>{
  if(event.key!=='codefield.practice.v1')return;
  const updated=read('codefield.practice.v1',{});
  const prior=Object.keys(data.attempts||{}).filter(passed).length;
  data.attempts=updated.attempts||{};
  if(prior===Object.keys(data.attempts).filter(passed).length)return;
  renderProgram();
  if(!catalogReady)return;
  updateCatalog();
  $('solves').textContent=questions.filter(q=>passed(q.slug)).length;
});
