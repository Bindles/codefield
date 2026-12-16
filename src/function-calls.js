// The same argument names appear on blocks and in editor completions.
const signatures={
  c:'strlen(text) strcmp(left,right) strncmp(left,right,count) strcpy(dest,source) strncpy(dest,source,count) strcat(dest,source) strncat(dest,source,count) strchr(text,character) strrchr(text,character) strstr(text,substring) strtok(text,delimiters) strspn(text,accept) strcspn(text,reject) strpbrk(text,accept) strdup(text) strndup(text,count) memcpy(dest,source,count) memmove(dest,source,count) memcmp(left,right,count) memchr(text,character,count) memset(dest,value,count) puts(text) printf(format,...) sprintf(buffer,format,...) snprintf(buffer,size,format,...) fputs(text,stream) fprintf(stream,format,...) atoi(text) atol(text) atof(text) strtol(text,end,base) strtod(text,end) isalpha(character) isdigit(character) isspace(character) isalnum(character) isupper(character) islower(character) toupper(character) tolower(character) putchar(character) abs(number) labs(number) llabs(number) fabs(number) sqrt(number) pow(base,exponent) floor(number) ceil(number) round(number) qsort(base,count,size,compare) bsearch(key,base,count,size,compare) sizeof(value)',
  python:'len(value) sum(values) sorted(values) reversed(values) enumerate(values) zip(left,right) range(stop) min(values) max(values) abs(number) round(number) all(values) any(values) list(values) set(values) str(value) int(value) print(value) isinstance(value,type)',
  go:'len(value) cap(value) append(slice,value) copy(destination,source) delete(mapping,key) make(type,size) new(type) clear(value) min(left,right) max(left,right) strings.Split(text,separator) strings.Join(values,separator) strings.Contains(text,part) strings.ToUpper(text) fmt.Println(value)',
  javascript:'Number(value) String(value) Boolean(value) parseInt(text,radix) Array.from(values) Object.keys(object) Math.max(left,right) JSON.stringify(value)',
  ruby:'Array(value) Integer(value) String(value) puts(value)',
  java:'Math.abs(number) Math.max(left,right) String.valueOf(value) List.of(value)',
  csharp:'Math.Abs(number) Math.Max(left,right) Convert.ToString(value) Console.WriteLine(value)',
  cpp:'std::size(value) std::min(left,right) std::max(left,right)',
  rust:'std::cmp::min(left,right) std::cmp::max(left,right) Some(value) Ok(value)',
  crystal:'puts(value) print(value) Math.sqrt(number)',
  elixir:'length(values) byte_size(binary) map_size(mapping) tuple_size(tuple) Enum.sum(values) String.split(text,separator)'
};
const callCache=new Map();
export function callsFor(lang){
  if(!callCache.has(lang))callCache.set(lang,Object.freeze((signatures[lang] || '').split(' ').filter(Boolean).map(signature=>{
    const [name,params]=signature.slice(0,-1).split('(');
    return Object.freeze({name,signature,inputs:Object.freeze(params.split(','))});
  })));
  return callCache.get(lang);
}
function suggestionsFor(lang,source,before,rest){
  let start=before.length;
  while(start>0&&/[\w.:]/.test(before[start-1]))start-=1;
  if(start===before.length)return [];
  const match=before.slice(start).match(/^([A-Za-z_]\w*(?:(?:\.|::)\w*)*)$/);
  if(!match)return [];
  const typed=match[1],prefix=typed.split(/\.|::/).at(-1),qualifier=typed.slice(0,typed.length-prefix.length);
  const parens=!/^\s*\(/.test(rest);
  return callsFor(lang).filter(c=>c.name.startsWith(typed)&&!/[.:]/.test(c.name.slice(qualifier.length))).map(c=>{
    const label=c.name.slice(qualifier.length);
    return {label,prefix,insert:label+(parens?'()':''),cursorOffset:label.length+(parens?1:0),detail:c.signature};
  });
}
export function functionSuggestions(lang,source,caret){
  if(!Number.isInteger(caret)||caret<0||caret>source.length)return suggestionsFor(lang,source,source.slice(0,caret),source.slice(caret));
  let start=caret;
  while(start>0&&/[\w.:]/.test(source[start-1]))start-=1;
  if(start===caret)return [];
  const match=source.slice(start,caret).match(/^([A-Za-z_]\w*(?:(?:\.|::)\w*)*)$/);
  if(!match)return [];
  const typed=match[1],prefix=typed.split(/\.|::/).at(-1),qualifier=typed.slice(0,typed.length-prefix.length);
  let at=caret;
  while(at<source.length&&/\s/.test(source[at]))at+=1;
  const parens=source[at]!=='(';
  return callsFor(lang).filter(c=>c.name.startsWith(typed)&&!/[.:]/.test(c.name.slice(qualifier.length))).map(c=>{
    const label=c.name.slice(qualifier.length);
    return {label,prefix,insert:label+(parens?'()':''),cursorOffset:label.length+(parens?1:0),detail:c.signature};
  });
}
