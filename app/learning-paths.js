import {progressCharts} from './progress-charts.js';
import {extraPaths} from './learning-paths-extra.js';
import {stageLessons} from './path-stage-lessons.js';
import {pathDepth} from './path-depth.js';
import {paths as originalPaths} from './learning-paths-data.js';
import {languages,languageOptions} from './languages.js';
import {contentPaths} from './content/path-index.js';
import {catalogPathProblems} from './catalog-path-problems.js';
import {learningPathsSnapshot} from './learner-state-migrate.js';

const paths=[...originalPaths,...extraPaths,...contentPaths];
const $=selector=>document.querySelector(selector);
const browserPanel=$('#paths-browser');
const lessonRail=$('#path-lesson-rail');
const runnerRail=$('#path-runner');
const browserScrim=$('#path-browser-scrim');
const lessonScrim=$('#path-lessons-scrim');

function setBrowserOpen(open){
  if(!browserPanel)return;
  browserPanel.classList.toggle('is-open',open);
  document.body.classList.toggle('path-browser-open',open);
  if(browserScrim)browserScrim.hidden=!open;
  $('#paths-toggle')?.setAttribute('aria-expanded',String(open));
  if(open)setTimeout(()=>$('#path-filter')?.focus({preventScroll:true}),0);
}
function setLessonsOpen(open){
  if(!lessonRail)return;
  lessonRail.classList.toggle('is-open',open);
  document.body.classList.toggle('path-lessons-open',open);
  if(lessonScrim)lessonScrim.hidden=!open;
  $('#path-lessons-toggle')?.setAttribute('aria-expanded',String(open));
  if(open)setTimeout(()=>lessonRail.querySelector('.path-rail-close')?.focus({preventScroll:true}),0);
}
function closeDrawers(){setBrowserOpen(false);setLessonsOpen(false);}
$('#paths-toggle')?.addEventListener('click',()=>setBrowserOpen(!browserPanel?.classList.contains('is-open')));
$('#path-browser-close')?.addEventListener('click',()=>setBrowserOpen(false));
browserScrim?.addEventListener('click',()=>setBrowserOpen(false));
$('#path-lessons-toggle')?.addEventListener('click',()=>setLessonsOpen(!lessonRail?.classList.contains('is-open')));
lessonScrim?.addEventListener('click',()=>setLessonsOpen(false));
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeDrawers();});
window.addEventListener('resize',()=>{if(innerWidth>=1200)setBrowserOpen(false);if(innerWidth>=900)setLessonsOpen(false);});
document.querySelector('.paths-browser')?.addEventListener('click', event => {
  if (event.target.closest('.path-choice')) setBrowserOpen(false);
});
const pathFamilies = [
  {
    id: 'foundations',
    title: 'Foundations',
    ids: ['foundations','arrays','strings','hashing']
  },
  {
    id: 'patterns',
    title: 'Core patterns',
    ids: ['pointers','window','search','stack','lists','trees','graphs','dp','backtracking']
  },
  {
    id: 'specialized',
    title: 'Specialized',
    ids: ['sorting','intervals','heap','greedy','bitwise','matrix','trie','design']
  },
  {
    id: 'guided',
    title: 'Guided builds',
    // Every content-pack path that opted into the catalog belongs here.
    ids: contentPaths.map(path=>path.id)
  }
];
const familyFor = id => pathFamilies.find(family=>family.ids.includes(id)) || pathFamilies[0];
const stageNames = ['FOUNDATION','CORE','STRETCH'];
const stageTierIndex = index => {
  const stageCount = Math.max(1, selected?.stages?.length || 3);
  return Math.min(stageNames.length - 1, Math.floor(index * stageNames.length / stageCount));
};
const stageChecks = [
  [
    'Restate the task in your own words and name the input, output, and one boundary.',
    'Trace one small example by hand and mark what changes at each step.',
    'State the first version you will write before you write it.'
  ],
  [
    'Name the invariant or decision rule in one sentence.',
    'Test a duplicate, empty, or extreme input that the example does not cover.',
    'Compare your approach with a simpler brute force and say what the extra state buys.'
  ],
  [
    'Derive time and space cost from the loops and stored state.',
    'Explain one tradeoff and when the other approach would win.',
    'Pass a case you did not use while designing the solution, then say what changed.'
  ]
];
const params=new URLSearchParams(location.search);
const language=$('#path-language');
let selected=paths.find(path=>path.id===params.get('path')) || paths[0];
const catalog=catalogPathProblems.map(([slug,title,difficulty])=>({slug,title,difficulty}));
let learningLoop=null;
let recallDeck=null;
let recallAutoStarted=false;
let supportObserver=null;
let renderVersion=0;
const browserStorage=()=>{try{return window.localStorage}catch{return null}};
const ledgerSnapshot=learningPathsSnapshot(browserStorage());
let store={attempts:ledgerSnapshot.attempts||{},solutions:ledgerSnapshot.solutions||[]};
const learnProgress=ledgerSnapshot.learnProgress||{completed:{}};
languageOptions(language,Object.hasOwn(languages,params.get('language'))?params.get('language'):'javascript');
const node=(tag,text,className)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;};
const link=(text,href,className)=>{const a=node('a',text,className);a.href=href;return a;};
function completed(slug){return !!store.attempts?.[slug]?.passed || (store.solutions||[]).some(row=>row.slug===slug && (row.verified || row.passed));}
function problemLink(slug){return './problems-v2.html?'+new URLSearchParams({p:slug,language:language.value,mode:'problem',path:selected.id});}
function pathLink(id){return './learning-paths.html?'+new URLSearchParams({path:id,language:language.value});}
function renderList(){
  const filter=$('#path-filter').value.toLowerCase().trim(),list=$('#path-list');list.replaceChildren();
  let shown=0;
  for(const family of pathFamilies){
    const familyPaths=paths.filter(path=>family.ids.includes(path.id) && (path.title+' '+path.intro).toLowerCase().includes(filter));
    if(!familyPaths.length)continue;
    list.append(node('p',family.title+' · '+familyPaths.length,'path-family-label'));
    for(const path of familyPaths){
      const slugs=path.stages.flatMap(stage=>stage.slice(2)),count=slugs.filter(completed).length;
      const button=node('button',undefined,'path-choice');button.type='button';button.setAttribute('aria-current',String(path.id===selected.id));
      button.title=path.intro;
      button.append(node('strong',path.title),node('small',count+' / '+slugs.length+' practiced'));
      button.onclick=()=>{selected=path;render();setBrowserOpen(false);};
      list.append(button);shown++;
    }
  }
  if(!shown)list.append(node('p','No paths match that search. Try a broader topic.','path-empty'));
}
function renderStageMap({family,depth,activeIndex}){
  const section=node('section',undefined,'path-map');
  section.id='path-map';
  const top=node('div',undefined,'path-map-head');
  const copy=node('div');
  copy.append(node('p','PATH MAP · '+family.title.toUpperCase(),'eyebrow'),node('h3',selected.stages.length+' stages, one throughline'),node('p','Start with the model, apply it under constraints, then defend the tradeoff. Jump to any stage.','path-map-copy'));
  top.append(copy);
  section.append(top);
  const list=node('ol',undefined,'path-map-stages');
  selected.stages.forEach((stage,index)=>{
    const [title,guide,...slugs]=stage,count=slugs.filter(completed).length;
    const complete=count===slugs.length;
    const state=complete?'Complete':index===activeIndex?'In progress':index<activeIndex?'Review':'Up next';
    const item=node('li',undefined,'path-map-item');
    const jump=node('a',undefined,'path-map-stage');
    jump.href='#path-stage-'+(index+1);
    if(index===activeIndex)jump.setAttribute('aria-current','step');
    const number=node('span',String(index+1).padStart(2,'0'),'path-map-number');
    const body=node('span',undefined,'path-map-body');
    body.append(node('span',stageNames[stageTierIndex(index)]+' · '+slugs.length+(slugs.length===1?' problem':' problems'),'path-map-kicker'),node('strong',title),node('small',depth?.outcomes?.[index]||selected.outcomes?.[index]||guide));
    jump.append(number,body,node('span',state,'path-map-state'+(complete?' is-complete':index===activeIndex?' is-current':'')));
    item.append(jump);list.append(item);
  });
  section.append(list);
  return section;
}
function renderStage(stage,index,depth){
  const [title,guide,...slugs]=stage,section=node('section',undefined,'path-stage');
  section.id='path-stage-'+(index+1);
  const count=slugs.filter(completed).length;
  const state=count===slugs.length?'Complete':slugs.some(slug=>!completed(slug))?'In progress':'Up next';
  const top=node('div',undefined,'stage-heading');
  const overline=node('div',undefined,'stage-overline');
  overline.append(node('span','STAGE '+(index+1)+' OF '+selected.stages.length,'eyebrow'),node('span',stageNames[stageTierIndex(index)],'stage-tier'),node('span',count+' / '+slugs.length+' passed','stage-count'));
  top.append(overline,node('h3',title),node('p',guide));
  const meter=document.createElement('progress');meter.max=slugs.length;meter.value=count;meter.setAttribute('aria-label',title+' progress');
  const progressRow=node('div',undefined,'stage-progress');
  progressRow.append(node('small',state),meter);
  top.append(progressRow);section.append(top);
  const stageOutcome=depth?.outcomes?.[index] || selected.outcomes?.[index] || guide;
  const outcome=node('div',undefined,'stage-outcome');
  outcome.append(node('span','BY THE END','eyebrow'),node('p',stageOutcome));
  section.append(outcome);
  const lesson=node('section',undefined,'stage-lesson');
  lesson.append(node('span','CONCEPT BRIEF · '+languages[language.value],'eyebrow'),node('h4','Understand the idea'),node('p',selected.concepts?.[index]||stageLessons[selected.id]?.[index]||guide));
  const stageLessonId=selected.lessons?.[index] || selected.lesson;
  const stageLessonIds=selected.stageLessons?.[index] || [stageLessonId];
  const exercise=node('p',undefined,'stage-exercise');
  exercise.append(node('strong','Try it in the editor. '),document.createTextNode('Trace the smallest example, then change one boundary and explain what changes.'));
  lesson.append(exercise);
  const firstUnsolved=slugs.find(slug=>!completed(slug))||slugs[0];
  const lessonActions=node('div',undefined,'path-actions');
  lessonActions.append(
    link('Practice this stage →',problemLink(firstUnsolved),'path-button primary'),
    link('Open concept lesson','./learn.html?'+new URLSearchParams({lesson:stageLessonId,language:language.value,path:selected.id}),'path-button'),
    link('Language syntax','./documentation-lab.html?'+new URLSearchParams({language:language.value}),'path-button')
  );
  lesson.append(lessonActions);section.append(lesson);
  if(stageLessonIds.length>1){
    const missionLinks=node('div',undefined,'stage-lessons');
    missionLinks.append(node('span','MISSIONS IN THIS STAGE','eyebrow'));
    stageLessonIds.forEach((id,position)=>{
      const title=selected.stageLessonTitles?.[index]?.[position] || id;
      missionLinks.append(link(title,'./learn.html?'+new URLSearchParams({lesson:id,language:language.value,path:selected.id}),'stage-lesson-link'));
    });
    lesson.append(missionLinks);
  }
  section.append(node('h4','Apply it to problems','stage-practice-title'));
  const list=node('div',undefined,'path-problems');
  for(const slug of slugs){
    const problem=catalog.find(p=>p.slug===slug);
    const row=link('',problemLink(slug),'path-problem');
    const icon=node('span',completed(slug)?'✓':'○','problem-check');
    const info=node('span',undefined,'problem-name');
    const prompt=['Start here · trace the example and name the state.','Build on it · explain the invariant and test a boundary.','Stretch · compare approaches and analyze time and space.'][slugs.indexOf(slug)] || 'Extend · connect this problem to the next mission and test one more boundary.';
    info.append(node('strong',problem?.title || slug.replaceAll('-',' ')),node('small',(problem?.difficulty || 'Practice problem')+' · '+prompt));
    row.append(icon,info,node('span','Open →','path-problem-open'));list.append(row);
  }
  section.append(list);
  const checkpoint=node('section',undefined,'stage-checkpoint');
  checkpoint.append(node('p','CHECKPOINT','eyebrow'),node('h4',index===selected.stages.length-1?'Ready to leave the path?':'Ready for the next stage?'));
  const checks=node('ul');
  if(depth?.outcomes?.[index] || selected.outcomes?.[index]){
    const outcome=stageOutcome.replace(/\.$/,''),challenge=outcome.charAt(0).toLowerCase()+outcome.slice(1);
    checks.append(node('li','Can you '+challenge+'?'));
  }
  const stageTitles=slugs.map(slug=>catalog.find(p=>p.slug===slug)?.title || slug.replaceAll('-',' '));
  if(stageTitles.length)checks.append(node('li','Can you solve '+stageTitles.join(', ')+' and explain the invariant they share?'));
  for(const check of stageChecks[stageTierIndex(index)])checks.append(node('li',check));
  checkpoint.append(checks);
  const stageCapstone=depth?.capstone || selected.capstone;
  if(index===selected.stages.length-1&&stageCapstone){
    const capstone=node('p',undefined,'stage-capstone');
    capstone.append(node('strong','Capstone. '),document.createTextNode(stageCapstone));
    checkpoint.append(capstone);
  }
  section.append(checkpoint);
  const workshop=node('details',undefined,'stage-workshop');
  workshop.append(node('summary','Practice plan and self-check'));
  const steps=node('ol');
  const firstTitle=stageTitles[0]||'the first ladder problem';
  const lastTitle=stageTitles[stageTitles.length-1]||firstTitle;
  const prompts=[
    'Read the '+selected.title+' concept brief, then hand-test '+firstTitle+' on the smallest input.',
    'Before '+firstTitle+', write the inputs, output, constraints, and one example you can trace by hand.',
    'State the invariant for '+selected.title+', then trace it across '+lastTitle+' and a boundary case.',
    'Solve '+firstTitle+' in the practice editor, inspect the output and trace, then test an empty, single-item, repeated, or extreme input.',
    'Explain the time and space cost of '+lastTitle+'. Compare one alternative and record what changed before moving on.'
  ];
  for(const prompt of prompts)steps.append(node('li',prompt));
  workshop.append(steps);section.append(workshop);
  return section;
}
function nextPathFor(path){
  const family=familyFor(path.id);
  const familyPaths=paths.filter(item=>family.ids.includes(item.id));
  const position=familyPaths.findIndex(item=>item.id===path.id);
  if(position>=0&&familyPaths[position+1])return familyPaths[position+1];
  const overall=paths.findIndex(item=>item.id===path.id);
  return overall>=0?paths[overall+1]||null:null;
}
function renderLessonRail(){
  if(!lessonRail)return;
  lessonRail.replaceChildren();
  const head=node('div',undefined,'path-rail-head');
  const copy=node('div');
  copy.append(node('p','PATH LESSONS','eyebrow'),node('h3',selected.title));
  const close=node('button','×','path-rail-close');close.type='button';close.setAttribute('aria-label','Close path lessons');close.onclick=()=>setLessonsOpen(false);
  head.append(copy,close);lessonRail.append(head);
  const list=node('div',undefined,'path-lesson-list');
  selected.stages.forEach((stage,index)=>{
    const [title,guide,...slugs]=stage,count=slugs.filter(completed).length;
    const state=count===slugs.length?'Complete':slugs.some(slug=>!completed(slug))?'In progress':'Up next';
    const item=node('a',undefined,'path-lesson-item');
    item.href='#path-stage-'+(index+1);
    item.append(node('span',String(index+1).padStart(2,'0'),'path-lesson-number'),node('strong',title),node('small',count+' / '+slugs.length+' · '+state));
    item.onclick=()=>setLessonsOpen(false);
    list.append(item);
  });
  lessonRail.append(list);
  const map=node('a','Open the full path map →','path-rail-link');map.href='#path-map';lessonRail.append(map);
}
function renderRunner(){
  if(!runnerRail)return;
  runnerRail.replaceChildren();
  const all=selected.stages.flatMap(stage=>stage.slice(2));
  const next=all.find(slug=>!completed(slug));
  const completedCount=all.filter(completed).length;
  const percent=all.length?Math.round(100*completedCount/all.length):0;
  const nextProblem=catalog.find(problem=>problem.slug===next);
  const activeIndex=selected.stages.findIndex(stage=>stage.slice(2).some(slug=>!completed(slug)));
  const stage=selected.stages[activeIndex>=0?activeIndex:selected.stages.length-1];
  const head=node('div',undefined,'path-runner-head');
  head.append(node('p','NEXT STEP','eyebrow'),node('h3',nextProblem?.title || (next?next.replaceAll('-',' '):'Path complete')));
  runnerRail.append(head);
  const meter=node('div',undefined,'path-runner-meter');
  const bar=node('i');bar.style.width=percent+'%';meter.append(bar);runnerRail.append(meter);
  runnerRail.append(node('p',completedCount+' / '+all.length+' problems · '+percent+'%','path-runner-meta'));
  if(stage)runnerRail.append(node('p',stage[0]+' · '+(nextProblem?.difficulty||'practice'),'path-runner-stage'));
  const actions=node('div',undefined,'path-runner-actions');
  if(next)actions.append(link('Continue →',problemLink(next),'path-button primary'));
  actions.append(link('Study concept','./learn.html?'+new URLSearchParams({lesson:selected.lesson,language:language.value,path:selected.id}),'path-button'));
  const browse=node('button','Browse paths','path-button');browse.type='button';browse.onclick=()=>setBrowserOpen(true);actions.append(browse);
  runnerRail.append(actions);
  runnerRail.append(node('p','The path keeps your place on this device.','path-runner-note'));
}
function mountSupport(options){
  const {version,selected,support,recallHost,loopHost,studyHost,all,next,activeIndex}=options;
  if(version!==renderVersion||!support.isConnected)return;
  Promise.all([
    import('./learning-board.js'),
    import('./recall-deck.js'),
    import('./recall-model.js'),
    import('./learning-loop.js'),
    import('./content/curriculum-index.js'),
    import('./content/recall-index.js'),
    import('./curriculum.js')
  ]).then(([board,deck,recallModel,loop,curriculumIndexModule,recallIndexModule,curriculumModule])=>{
    if(version!==renderVersion||!support.isConnected)return;
    const {mountStudyBoard}=board;
    const {mountRecallDeck}=deck;
    const {buildLedgerCards,completedLessonIds,normalizeRecallState}=recallModel;
    const {mountLearningLoop}=loop;
    const {curriculumIndex}=curriculumIndexModule;
    const {recallCards}=recallIndexModule;
    const {curriculum:coreCurriculum}=curriculumModule;
    const recallCompleted=completedLessonIds(learnProgress);
    const priorityLessonId=selected.lessons?.[activeIndex>=0?activeIndex:selected.stages.length-1] || selected.lesson;
    if(priorityLessonId)recallCompleted.add(priorityLessonId);
    const nextProblem=catalog.find(problem=>problem.slug===next);
    const lessons=[...coreCurriculum.lessons,...curriculumIndex.lessons];
    const tracks=[...coreCurriculum.tracks,...curriculumIndex.tracks];
    const stageCards=[...recallCards];
    recallDeck=mountRecallDeck(recallHost,{
      lessons,
      cards:stageCards,
      tracks,
      scope:'completed',
      completedIds:recallCompleted,
      priorityLessonId,
      language:language.value,
      contextLabel:selected.title,
      next:next?{href:problemLink(next),label:'Next: '+(nextProblem?.title||next.replaceAll('-',' '))}:null
    });
    const masteryStages=selected.stages.map((stage,index)=>({
      id:selected.id+'-'+(index+1),
      title:stage[0],
      lessonIds:selected.lessons?.[index]?[selected.lessons[index]]:index===0&&selected.lesson?[selected.lesson]:[],
      problemSlugs:stage.slice(2),
      attempts:store.attempts,
      cards:stageCards
    }));
    const nextProblemInfo=next?{
      slug:next,
      title:nextProblem?.title||next.replaceAll('-',' '),
      stage:selected.stages.find(stage=>stage.slice(2).includes(next))?.[0]||'',
      difficulty:nextProblem?.difficulty||'practice'
    }:null;
    learningLoop=mountLearningLoop(loopHost,{
      next:()=>{
        const state=normalizeRecallState(ledgerSnapshot.recall || {});
        return {
        state,
        cards:[...stageCards,...buildLedgerCards(state)],
        lessons:[],
        completedIds:recallCompleted,
        currentLessonId:'',
        path:nextProblemInfo?{title:selected.title,nextProblem:nextProblemInfo}:null,
        attempts:store.attempts,
        language:language.value,
        hrefs:{recall:'./learning-paths.html?'+new URLSearchParams({path:selected.id,language:language.value,recall:'1'}),learn:'./learn.html',practice:'./problems-v2.html',bug:'./bug-hunt.html'}
        };
      },
      map:()=>({stages:masteryStages,state:normalizeRecallState(ledgerSnapshot.recall || {})})
    });
    if(new URLSearchParams(location.search).get('recall')==='1'&&!recallAutoStarted){
      recallAutoStarted=true;
      requestAnimationFrame(()=>{recallDeck?.start();const u=new URL(location.href);u.searchParams.delete('recall');history.replaceState(null,'',u);});
    }
    mountStudyBoard(studyHost,{
      key:'path:'+selected.id,
      surface:'path',
      context:{
        title:selected.title,
        kind:'Skill path',
        track:selected.stages.length+' stages · '+all.length+' problems',
        language:languages[language.value]||language.value,
        objective:selected.intro,
        stage:selected.stages[0]?.[0]||'',
        actionHref:next?problemLink(next):'./problems-v2.html',
        actionLabel:next?'Open '+(nextProblem?.title||next.replaceAll('-',' ')):'Browse practice'
      }
    });
  }).catch(error=>{
    console.warn('Path support panels could not load.',error);
    if(version!==renderVersion||!support.isConnected)return;
    learningLoop?.destroy();learningLoop=null;recallDeck?.destroy?.();recallDeck=null;
    recallHost.replaceChildren();loopHost.replaceChildren();studyHost.replaceChildren();
    const notice=node('div',undefined,'path-support-error');
    notice.setAttribute('role','status');
    notice.append(node('p','The review tools could not load. Your path is still saved.','path-runner-note'));
    const retry=node('button','Retry','pill-button');
    retry.type='button';
    retry.onclick=()=>{notice.remove();mountSupport(options);};
    notice.append(retry);
    support.append(notice);
  });
}
function scheduleSupport(options){
  if(options.version!==renderVersion||!options.support.isConnected)return;
  if(new URLSearchParams(location.search).get('recall')==='1'){mountSupport(options);return;}
  supportObserver?.disconnect();
  if(!('IntersectionObserver' in window)){mountSupport(options);return;}
  supportObserver=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    supportObserver?.disconnect();supportObserver=null;
    mountSupport(options);
  },{rootMargin:'600px 0px',threshold:0});
  supportObserver.observe(options.support);
}
function render(){
  const version=++renderVersion;
  supportObserver?.disconnect();supportObserver=null;
  learningLoop?.destroy();learningLoop=null;recallDeck=null;
  const url=new URL(location.href);url.searchParams.set('path',selected.id);url.searchParams.set('language',language.value);history.replaceState(null,'',url);
  renderList();
  const content=$('#path-content');content.replaceChildren();content.scrollTop=0;
  const family=familyFor(selected.id),depth=pathDepth[selected.id]||{};
  const all=selected.stages.flatMap(stage=>stage.slice(2));
  const next=all.find(slug=>!completed(slug));
  const completedCount=all.filter(completed).length,percent=Math.round(100*completedCount/all.length);
  const activeIndex=selected.stages.findIndex(stage=>stage.slice(2).some(slug=>!completed(slug)));
  const heading=node('div',undefined,'path-title');
  const introCopy=node('div',undefined,'path-intro-copy');
  introCopy.append(node('p','SKILL PATH · '+family.title.toUpperCase(),'eyebrow'),node('h2',selected.title),node('p',selected.intro));
  const meta=node('div',undefined,'path-meta');
  meta.append(node('span',selected.stages.length+' stages'),node('span',all.length+' problems'),node('span',selected.stages.length+' concept briefs'),node('span','Self-paced'));
  introCopy.append(meta);
  const actions=node('div',undefined,'path-actions');
  actions.append(link('Study the concept','./learn.html?'+new URLSearchParams({lesson:selected.lesson,language:language.value,path:selected.id}),'path-button'));
  if(next)actions.append(link('Continue · '+(catalog.find(p=>p.slug===next)?.title || next.replaceAll('-',' ')),problemLink(next),'path-button primary'));
  introCopy.append(actions);
  heading.append(introCopy);
  const dashboard=node('div',undefined,'path-dashboard'),ring=node('div',undefined,'path-ring');
  ring.style.background='conic-gradient(var(--cf-85ddba,#85ddba) '+percent+'%, var(--cf-344657,#344657) 0)';
  ring.setAttribute('role','img');ring.setAttribute('aria-label',completedCount+' of '+all.length+' path problems have passed examples');
  ring.append(node('span',percent+'%'));
  const text=node('div');
  text.append(node('strong',completedCount+' / '+all.length+' problems'),node('small','Examples passed on this device'));
  const milestone=node('p',completedCount===all.length?'✦ Path complete':completedCount>=6?'✦ Advanced explorer':completedCount>=3?'✦ First stage milestone':completedCount?'✦ First problem milestone':'Your first solved problem starts this path.','path-milestone');
  text.append(milestone);
  dashboard.append(ring,text);
  const side=node('div',undefined,'path-side');
  side.append(dashboard);
  const pathCapstone=depth?.capstone || selected.capstone;
  if(pathCapstone){
    const outcome=node('div',undefined,'path-outcome');
    outcome.append(node('span','PATH OUTCOME','eyebrow'),node('p',pathCapstone));
    side.append(outcome);
  }
  heading.append(side);content.append(heading);
  content.append(renderStageMap({family,depth,activeIndex:activeIndex<0?selected.stages.length-1:activeIndex}));
  selected.stages.forEach((stage,index)=>content.append(renderStage(stage,index,depth)));
  const following=nextPathFor(selected);
  if(following){
    const nextCard=node('section',undefined,'path-next');
    const nextFamily=familyFor(following.id);
    nextCard.append(node('p','NEXT PATH · '+nextFamily.title.toUpperCase(),'eyebrow'),node('h3',following.title),node('p',following.intro));
    nextCard.append(link('Open '+following.title+' →',pathLink(following.id),'path-button primary'));
    content.append(nextCard);
  }
  const support=node('section',undefined,'path-support');
  const supportHead=node('div',undefined,'path-support-head');
  supportHead.append(node('p','REVIEW & REINFORCE','eyebrow'),node('h3','Keep the path warm'),node('p','Spaced recall, a short learning loop, and a study board turn today’s problems into next week’s instinct.','path-support-copy'));
  support.append(supportHead);
  const recallHost=node('div',undefined,'path-recall-deck');
  const loopHost=node('div',undefined,'path-learning-loop');
  const studyHost=node('div',undefined,'path-study-board');
  support.append(recallHost,loopHost,studyHost);content.append(support);
  scheduleSupport({version,selected,support,recallHost,loopHost,studyHost,all,next,activeIndex});
  const chartPlaceholder=node('section','Loading practice chart…','progress-charts progress-charts-loading');
  chartPlaceholder.setAttribute('aria-live','polite');
  content.append(chartPlaceholder);
  import('./catalog-difficulty.js').then(({catalogDifficulty})=>{
    if(chartPlaceholder.isConnected)chartPlaceholder.replaceWith(progressCharts(catalogDifficulty,store.attempts));
  }).catch(()=>chartPlaceholder.remove());
  renderLessonRail();
  renderRunner();
  const unique=new Set(paths.flatMap(path=>path.stages.flatMap(stage=>stage.slice(2))));
  $('#total').replaceChildren(node('strong',String([...unique].filter(completed).length)),node('span','problems with examples passed'),node('small',unique.size+' distinct problems across '+paths.length+' paths'));
}
language.onchange=render;$('#path-filter').oninput=renderList;
render();
