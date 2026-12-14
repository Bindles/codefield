function g(t){let r=t.replace(/^\s*#\s*include\s*<[^>]+>\s*$/gm,"");if(t.includes("cf_watch_int")||/\/\*|\\\r?\n|^\s*#/m.test(r))return t;let e=0,s=!1,a=t.split(`
`).map((n,l)=>{let i=n.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g,""),o=e>0;return e+=(i.match(/{/g)||[]).length-(i.match(/}/g)||[]).length,o?n.replace(/^(\s*(?:const\s+)?int\s+)([a-zA-Z_]\w*)(\s*=\s*)([^;{}"'#]+);(\s*)$/,(f,u,c,p,h,d)=>(s=!0,u+c+p+"cf_watch_int("+(l+1)+',"'+c+'",('+h+"));"+d)):n});return s?`#include <stdio.h>
static int cf_watch_int(int line,const char *name,int value){static unsigned count;if(count<120){++count;printf("[step] L%d %s = %d\\n",line,name,value);}return value;}
`+a.join(`
`):t}export{g as a};
