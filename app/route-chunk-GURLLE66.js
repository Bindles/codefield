function g(t){let e=t.replace(/^\s*#\s*include\s*<[^>]+>\s*$/gm,"");if(t.includes("cf_watch_int")||/\/\*|\\\r?\n|^\s*#/m.test(e))return t;let s=0,i=!1,n=t.split(`
`).map((c,l)=>{let r=c.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g,""),o=s>0;return s+=(r.match(/{/g)||[]).length-(r.match(/}/g)||[]).length,o?c.replace(/^(\s*(?:const\s+)?int\s+)([a-zA-Z_]\w*)(\s*=\s*)([^;{}"'#]+);(\s*)$/,(f,u,a,p,h,d)=>(i=!0,u+a+p+"cf_watch_int("+(l+1)+',"'+a+'",('+h+"));"+d)):c});return i?`#include <stdio.h>
static int cf_watch_int(int line,const char *name,int value){static unsigned count;if(count<120){++count;printf("[step] L%d %s = %d\\n",line,name,value);}return value;}
`+n.join(`
`):t}function m(t){let e=[],s=[];for(let i of t.split(/\r?\n/)){let n=/^\[step\] L(\d+) (\w+) = (-?\d+)$/.exec(i);n?e.push({line:Number(n[1]),name:n[2],value:n[3]}):s.push(i)}return{output:s.join(`
`),observations:e,observationsLimited:e.length===120}}export{g as a,m as b};
