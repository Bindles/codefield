import test from 'node:test';
import assert from 'node:assert/strict';
import {exampleProgress} from '../app/checkpoint-progress.js';
import {parseLessonText} from '../app/book-parser.js';
import {buildDocumentFromEpubSections,buildBookDraft} from '../app/book-document.js';
import {guideExercises,localGuideForBook} from '../app/book-agent.js';

test('Practice offers the first mismatch, even when the report is partial',()=>{
  const results=[{passed:true},{index:2,passed:false}];
  const progress=exampleProgress({results,total:4});
  assert.equal(progress.next,'Review example 3');
  assert.equal(progress.passed,1);
  assert.equal(progress.state,'partial');
});
test('Unchecked cases and broken runs cannot earn a pass',()=>{
  assert.equal(exampleProgress({results:[{passed:true}],total:2}).state,'self');
  assert.equal(exampleProgress({results:[{passed:null}]}).state,'self');
  assert.equal(exampleProgress({results:[]}).state,'self');
  assert.equal(exampleProgress({results:[{passed:true}],error:true}).state,'error');
  assert.equal(exampleProgress({results:[{passed:true}],total:1}).state,'pass');
});
test('Lesson import preserves code indentation, chapter boundaries and optional study checks',()=>{
  const source='# Counting\n\nA loop visits every element.\n~~~python\nfor i in range(3):\n    print(i)\n~~~\n# Conditions\n\nCompare two numbers.';
  const parsed=parseLessonText(source);
  assert.equal(parsed.length,2);
  assert.match(parsed[0].blocks.at(-1).text,/\n    print/);
  const draft=buildBookDraft(buildDocumentFromEpubSections(parsed,{language:'python',title:'Patterns'}));
  draft.metadata={guide:localGuideForBook(draft)};
  guideExercises(draft);guideExercises(draft);
  for(const chapter of draft.chapters)assert.equal(chapter.sections.filter(s=>s.type==='checkpoint').length,1);
});

import {buildGuideEvidence,MAX_GUIDE_EVIDENCE,parseAgentGuide} from '../app/book-agent.js';
test('Mixed language fences stay separate and the guide keeps the correct starter',()=>{
  const source='# Mixed examples\n\n~~~py\nx = 3\nprint(x)\n~~~\n~~~js\nconsole.log(5)\n~~~';
  const book=buildBookDraft(buildDocumentFromEpubSections(parseLessonText(source),{language:'ruby',format:'md',title:'Examples'}));
  const chapter=book.chapters[0];
  const listings=chapter.sections.filter(s=>s.type==='code');
  assert.deepEqual(listings.map(s=>s.language),['python','javascript']);
  assert.match(book.metadata.description,/MD/);
  book.metadata.guide=parseAgentGuide(book,JSON.stringify({chapters:[{chapterId:chapter.id,question:'Change x to 4. What prints?',answer:'4'}]}));
  guideExercises(book);
  const exercise=chapter.sections.at(-1);
  assert.equal(exercise.prompt,'Change x to 4. What prints?');
  assert.equal(exercise.starter,listings[0].code);
  assert.equal(exercise.language,'python');
  assert.equal(exercise.verification,'manual');
});
test('One lengthy chapter cannot crowd out all later evidence',()=>{
  const evidence=buildGuideEvidence({chapters:[
    {id:'a',title:'First',sections:Array.from({length:130},()=>({type:'prose',text:'abc '.repeat(180)}))},
    {id:'b',title:'Second',sections:[{type:'prose',text:'Observe the final result.'}]}
  ]});
  assert.ok(evidence.length<=MAX_GUIDE_EVIDENCE);
  assert.match(evidence,/Observe the final result/);
});

