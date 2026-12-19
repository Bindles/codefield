import {languages,languageOptions} from './languages.js';
import {capabilityWorks} from './capability-registry.js';
import {content} from './content.js';
import {lessonSolutions} from './lesson-solutions.js';
import {goLessonSolutions} from './lesson-go-solutions.js';
import {javaLessonSolutions} from './lesson-java-solutions.js';
import {cLessonSolutions} from './lesson-c-solutions.js';
import {cppLessonSolutions} from './lesson-cpp-solutions.js';
import {rustLessonSolutions} from './lesson-rust-solutions.js';
import {csharpLessonSolutions} from './lesson-csharp-solutions.js';

const docs={c:"https://www.gnu.org/software/c-intro-and-ref/manual/html_node/",javascript:'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',ruby:'https://docs.ruby-lang.org/en/',python:'https://docs.python.org/3/tutorial/',go:'https://go.dev/tour/',rust:'https://doc.rust-lang.org/book/',cpp:'https://isocpp.org/get-started',csharp:'https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/',java:'https://dev.java/learn/',crystal:'https://crystal-lang.org/reference/',elixir:'https://hexdocs.pm/elixir/introduction.html'};
const compiled={c:cLessonSolutions,go:goLessonSolutions,java:javaLessonSolutions,cpp:cppLessonSolutions,rust:rustLessonSolutions,csharp:csharpLessonSolutions};
const topics=[['welcome','First program'],['values-types','Values and variables'],['functions-scope','Functions and scope'],['arrays-loops','Collections and loops'],['objects-maps','Maps and counting'],['strings-regex','Strings and patterns'],['debugging-tests','Debugging and tests']];
const select=document.getElementById('path-language'),host=document.getElementById('syntax-path');
let initial='go';
try{const saved=JSON.parse(localStorage.getItem('codefield.workspace.v2'));if(saved?.language && languages[saved.language])initial=saved.language;}catch{}
languageOptions(select,initial);
// This page opens lessons, so offer only languages with lesson examples (U02).
for(const option of [...select.options]) if(!capabilityWorks(option.value,'lessonExamples')) option.remove();
if(![...select.options].some(option=>option.value===select.value)) select.value=select.options[0]?.value || '';
function render(){
  const lang=select.value;
  if(!lang) return;
  document.getElementById('language-docs').href=docs[lang];
  document.getElementById('language-lab').href='./documentation-lab.html?language='+encodeURIComponent(lang);
  const blocks=document.getElementById('language-blocks');
  blocks.href='./visualization.html?language='+encodeURIComponent(lang);
  host.replaceChildren();
  for(const [id,title] of topics){
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent=title;details.append(summary);
    const example=compiled[lang]?.[id] || lessonSolutions[id]?.[lang] || (id==='welcome'?content[lang].starter:'');
    if(example){const pre=document.createElement('pre');pre.textContent=example;details.append(pre);}
    const link=document.createElement('a');link.href='./learn.html?lesson='+id+'&language='+lang;link.textContent='Open lesson and practice →';details.append(link);
    host.append(details);
  }
}
select.onchange=render;
render();
