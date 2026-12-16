// Conservative static inference for simple local assignments; never evaluates user code.
const rubyTransitions={String:{chars:'Array',bytes:'Array',lines:'Array',split:'Array',upcase:'String',downcase:'String',strip:'String',reverse:'String',chomp:'String',to_s:'String',length:'Integer',size:'Integer'},Array:{each:'Array',map:'Array',collect:'Array',select:'Array',filter:'Array',reject:'Array',tally:'Hash',each_cons:'Enumerator',reverse:'Array',uniq:'Array',compact:'Array',flatten:'Array',sort:'Array',to_a:'Array',to_set:'Set',join:'String',length:'Integer',size:'Integer'},Set:{add:'Set',delete:'Set',to_a:'Array',to_set:'Set',union:'Set',intersection:'Set',difference:'Set'},Enumerator:{each:'Enumerator',map:'Array',collect:'Array',select:'Array',filter:'Array',reject:'Array',to_a:'Array',to_set:'Set'},Hash:{keys:'Array',values:'Array',to_a:'Array',invert:'Hash',compact:'Hash',length:'Integer',size:'Integer'},Integer:{to_s:'String',to_i:'Integer',to_f:'Float',abs:'Integer',succ:'Integer',pred:'Integer',digits:'Array',times:'Integer',upto:'Integer',downto:'Integer','even?':'Boolean','odd?':'Boolean','zero?':'Boolean','positive?':'Boolean','negative?':'Boolean',chr:'String'},Float:{to_s:'String',to_i:'Integer',to_f:'Float',round:'Integer',floor:'Integer',ceil:'Integer',abs:'Float'}};
const sharedStrTransitions={to_string:'String',to_owned:'String',trim:'&str',trim_start:'&str',trim_end:'&str',trim_matches:'&str',to_uppercase:'String',to_lowercase:'String',to_ascii_uppercase:'String',to_ascii_lowercase:'String',chars:'Iterator',bytes:'Iterator',lines:'Iterator',split:'Iterator',split_whitespace:'Iterator',splitn:'Iterator',rsplit:'Iterator',matches:'Iterator',match_indices:'Iterator',char_indices:'Iterator',split_once:'Option',rsplit_once:'Option',parse:'Result',len:'usize',is_empty:'bool',contains:'bool',starts_with:'bool',ends_with:'bool',find:'Option',rfind:'Option',repeat:'String',replace:'String',replacen:'String',strip_prefix:'Option',strip_suffix:'Option',to_vec:'Vec'};
const rustTransitions={'&str':sharedStrTransitions,str:sharedStrTransitions,String:{...sharedStrTransitions,as_str:'&str',as_mut_str:'&str',clone:'String',into_bytes:'Vec',clear:'String',push:'String',push_str:'String',insert:'String',insert_str:'String',pop:'Option',remove:'String',truncate:'String',split_off:'String',capacity:'usize',reserve:'String',shrink_to_fit:'String'},HashSet:{insert:'bool',contains:'bool',remove:'bool',len:'usize',is_empty:'bool',iter:'Iterator',clone:'HashSet'},Vec:{len:'usize',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',into_iter:'Iterator',clone:'Vec',to_vec:'Vec',first:'Option',last:'Option',get:'Option',join:'String',concat:'Vec',contains:'bool',windows:'Iterator',chunks:'Iterator',sort:'Vec',sort_by:'Vec',sort_by_key:'Vec',sort_unstable:'Vec',reverse:'Vec',dedup:'Vec',retain:'Vec',truncate:'Vec',push:'Vec',pop:'Option',remove:'Vec',insert:'Vec',extend:'Vec',resize:'Vec',clear:'Vec',split_off:'Vec',drain:'Iterator',binary_search:'Result',starts_with:'bool',ends_with:'bool'},Array:{len:'usize',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',first:'Option',last:'Option',get:'Option',to_vec:'Vec',join:'String',contains:'bool',windows:'Iterator',chunks:'Iterator',sort:'Vec',binary_search:'Result'},Iterator:{count:'usize',map:'Iterator',filter:'Iterator',filter_map:'Iterator',flat_map:'Iterator',skip:'Iterator',take:'Iterator',take_while:'Iterator',skip_while:'Iterator',enumerate:'Iterator',rev:'Iterator',zip:'Iterator',chain:'Iterator',cycle:'Iterator',peekable:'Iterator',inspect:'Iterator',step_by:'Iterator',cloned:'Iterator',copied:'Iterator',max:'Option',min:'Option',last:'Option',next:'Option',nth:'Option',find:'Option',position:'Option',all:'bool',any:'bool',reduce:'Option'},Option:{and:'Option',and_then:'Option',filter:'Option',flatten:'Option',map:'Option',ok_or:'Result',ok_or_else:'Result',or:'Option',or_else:'Option',is_some:'bool',is_none:'bool',iter:'Iterator',take:'Option'},Result:{and:'Result',and_then:'Result',map:'Result',map_err:'Result',ok:'Option',err:'Option',is_ok:'bool',is_err:'bool'},HashMap:{capacity:'usize',clear:'HashMap',contains_key:'bool',drain:'Iterator',extend:'HashMap',get:'Option',get_mut:'Option',insert:'Option',into_keys:'Iterator',into_values:'Iterator',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',keys:'Iterator',len:'usize',remove:'Option',values:'Iterator',values_mut:'Iterator'},char:{is_alphabetic:'bool',is_alphanumeric:'bool',is_ascii:'bool',is_control:'bool',is_digit:'bool',is_lowercase:'bool',is_numeric:'bool',is_uppercase:'bool',is_whitespace:'bool',to_ascii_lowercase:'char',to_ascii_uppercase:'char',to_digit:'Option',to_string:'String'},usize:{to_string:'String'},u32:{to_string:'String'},i32:{to_string:'String',abs:'i32'},i64:{to_string:'String',abs:'i64'},f64:{to_string:'String',abs:'f64',sqrt:'f64',ceil:'f64',floor:'f64',round:'f64',trunc:'f64'},bool:{then:'Option',then_some:'Option',to_string:'String'}};
const cppTransitions={CppString:{substr:'CppString',append:'CppString'},CppVector:{}};
const jsTransitions={String:{trim:'String',toUpperCase:'String',toLowerCase:'String',split:'Array',slice:'String'},Array:{slice:'Array',concat:'Array',reverse:'Array',join:'String'},Set:{add:'Set',has:'boolean',delete:'boolean',values:'Iterator'},Map:{set:'Map',has:'boolean',delete:'boolean',values:'Iterator'}};
const pythonTransitions={String:{upper:'String',lower:'String',strip:'String',lstrip:'String',rstrip:'String',split:'Array',rsplit:'Array',splitlines:'Array',replace:'String',capitalize:'String',title:'String',swapcase:'String',casefold:'String',zfill:'String',center:'String',ljust:'String',rjust:'String',join:'String',format:'String',removeprefix:'String',removesuffix:'String',encode:'String',find:'Integer',rfind:'Integer',index:'Integer',rindex:'Integer',count:'Integer',startswith:'Boolean',endswith:'Boolean',isdigit:'Boolean',isalpha:'Boolean',isalnum:'Boolean',isspace:'Boolean',islower:'Boolean',isupper:'Boolean',partition:'Array',rpartition:'Array'},Array:{copy:'Array',append:'Array',extend:'Array',insert:'Array',remove:'Array',reverse:'Array',sort:'Array',clear:'Array',count:'Integer',index:'Integer'},Hash:{keys:'Iterator',values:'Iterator',items:'Iterator',copy:'Hash',fromkeys:'Hash',update:'Hash',clear:'Hash',popitem:'Array'},Set:{copy:'Set',union:'Set',intersection:'Set',difference:'Set',symmetric_difference:'Set',add:'Set',discard:'Set',remove:'Set',update:'Set',issubset:'Boolean',issuperset:'Boolean',isdisjoint:'Boolean'},Integer:{bit_length:'Integer',to_bytes:'Array'},Float:{is_integer:'Boolean',as_integer_ratio:'Array',hex:'String'}};
const csharpTransitions={String:{ToUpper:'String',ToUpperInvariant:'String',ToLower:'String',ToLowerInvariant:'String',Trim:'String',TrimStart:'String',TrimEnd:'String',Replace:'String',Substring:'String',PadLeft:'String',PadRight:'String',Insert:'String',Remove:'String',Normalize:'String',ToString:'String',Split:'Array',ToCharArray:'Array',ToList:'List',Contains:'Boolean',StartsWith:'Boolean',EndsWith:'Boolean',IndexOf:'Integer',LastIndexOf:'Integer',CompareTo:'Integer'},Array:{Clone:'Array',ToString:'String',ToList:'List'},List:{ToArray:'Array',ToList:'List',AsEnumerable:'Enumerable',OrderBy:'Enumerable',Where:'Enumerable',Select:'Enumerable'},Dictionary:{ToList:'List',AsEnumerable:'Enumerable'},Set:{ToList:'List'},Enumerable:{ToList:'List',ToArray:'Array',Count:'Integer',Sum:'Integer',Max:'Integer',Min:'Integer',OrderBy:'Enumerable',Where:'Enumerable',Select:'Enumerable'},Integer:{ToString:'String',CompareTo:'Integer'},Double:{ToString:'String',CompareTo:'Integer'},Boolean:{ToString:'String'}};
const javaTransitions={String:{toUpperCase:'String',toLowerCase:'String',trim:'String',strip:'String',stripLeading:'String',stripTrailing:'String',substring:'String',replace:'String',replaceAll:'String',replaceFirst:'String',concat:'String',repeat:'String',indent:'String',formatted:'String',toString:'String',intern:'String',split:'Array',toCharArray:'Array',lines:'Iterator',chars:'Iterator',length:'Integer',indexOf:'Integer',lastIndexOf:'Integer',compareTo:'Integer',isBlank:'Boolean',isEmpty:'Boolean',contains:'Boolean',startsWith:'Boolean',endsWith:'Boolean',equals:'Boolean',equalsIgnoreCase:'Boolean',matches:'Boolean'},Array:{clone:'Array',toString:'String'},List:{toArray:'Array',stream:'Iterator',subList:'List',iterator:'Iterator',sort:'List'},Map:{keySet:'List',values:'List',entrySet:'List'},Set:{stream:'Iterator',toArray:'Array'},Integer:{toString:'String',intValue:'Integer',compareTo:'Integer'},Double:{toString:'String',doubleValue:'Double',compareTo:'Integer'},Boolean:{toString:'String',booleanValue:'Boolean'}};
const crystalTransitions={String:{upcase:'String',downcase:'String',strip:'String',reverse:'String',chars:'Array',split:'Array',lines:'Array',bytes:'Array',to_i:'Integer',to_f:'Float',size:'Integer',index:'Integer','includes?':'Boolean','starts_with?':'Boolean','ends_with?':'Boolean'},Array:{map:'Array',select:'Array',reject:'Array',reverse:'Array',sort:'Array',uniq:'Array',compact:'Array',each:'Array',join:'String',size:'Integer'},Hash:{keys:'Array',values:'Array',to_a:'Array',size:'Integer'},Integer:{to_s:'String',to_f:'Float'},Float:{to_s:'String',to_i:'Integer'}};
const tables={ruby:rubyTransitions,rust:rustTransitions,javascript:jsTransitions,cpp:cppTransitions,python:pythonTransitions,csharp:csharpTransitions,java:javaTransitions,crystal:crystalTransitions};
function rustTypeName(type){
 const text=String(type).replace(/\s+/g,'');
 if(/^&'?[A-Za-z_]*str$/.test(text))return '&str';
 if(/^&?\[/.test(text))return 'Array';
 if(/^Vec/.test(text))return 'Vec';
 if(/^HashMap/.test(text))return 'HashMap';
 if(/^HashSet/.test(text))return 'HashSet';
 if(/^Option/.test(text))return 'Option';
 if(/^Result/.test(text))return 'Result';
 return text;
}
function firstCallArgument(text){
 const start=text.indexOf('(');if(start<0)return null;
 let depth=1,quote='',escaped=false,current='';
 for(let i=start+1;i<text.length;i++){
  const char=text[i];
  if(quote){current+=char;if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;current+=char;continue}
  if(char==='('||char==='['||char==='{'){depth++;current+=char;continue}
  if(char===')'||char===']'||char==='}'){
   if(char===')'&&depth===1)return current.trim();
   depth--;current+=char;continue;
  }
  if(char===','&&depth===1)return current.trim();
  current+=char;
 }
 return current.trim()||null;
}
function callEnd(text){
 let depth=0,quote='',escaped=false;
 for(let i=text.indexOf('(');i>=0&&i<text.length;i++){
  const char=text[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;continue}
  if(char==='(')depth++;
  else if(char===')'&&--depth===0)return i+1;
 }
 return text.length;
}
function goElementType(type){
 const text=String(type||'').replace(/\s+/g,'');
 if(text==='[]string')return 'string';
 if(text==='[]bool')return 'bool';
 if(/^\[](?:u?int(?:8|16|32|64)?|byte|rune|float32|float64)$/.test(text))return text.slice(2);
 return null;
}
function genericInner(type){
 return String(type||'').match(/<\s*([^<>]+?)\s*>/)?.[1]||null;
}
function elementOfType(type,language){
 const raw=String(type||'');
 if(language==='go')return goElementType(raw);
 if(language==='rust'){
  const slice=raw.match(/&?\[\s*([^\]]+)\s*\]/);
  if(slice)return rustTypeName(slice[1]);
  const inner=genericInner(raw);
  if(inner)return rustTypeName(inner);
  return null;
 }
 const inner=genericInner(raw);
 if(!inner)return null;
 if(language==='cpp'){
  if(/string/.test(inner))return 'CppString';
  if(/char/.test(inner))return 'char';
  if(/unsigned\s+int/.test(inner))return 'unsigned int';
  if(/\bint\b/.test(inner))return 'int';
  if(/\bdouble\b/.test(inner))return 'double';
  if(/\bfloat\b/.test(inner))return 'float';
  if(/\bbool\b/.test(inner))return 'bool';
  return null;
 }
 if(language==='java'){
  if(/String/.test(inner))return 'String';
  if(/Integer|Long|Short|Byte/.test(inner))return 'Integer';
  if(/Double|Float/.test(inner))return 'Double';
  if(/Boolean/.test(inner))return 'Boolean';
  if(/Character/.test(inner))return 'Character';
  return null;
 }
 if(language==='csharp'){
  if(/string/.test(inner))return 'String';
  if(/\bint\b|\blong\b|\bshort\b|\bbyte\b/.test(inner))return 'Integer';
  if(/\bdouble\b|\bfloat\b|\bdecimal\b/.test(inner))return 'Double';
  if(/\bbool\b/.test(inner))return 'Boolean';
  if(/\bchar\b/.test(inner))return 'Character';
  return null;
 }
 return null;
}
function mapTypes(type,language){
 if(language==='go'){
  const goMap=String(type||'').match(/^map\[(\w+)\](\w+)$/);
  if(goMap)return {key:goMap[1],value:goMap[2]};
  return null;
 }
 const inner=genericInner(type);
 if(!inner)return null;
 const parts=splitTopLevel(inner,',');
 if(parts.length<2)return null;
 const key=elementOfType(parts[0],language)||parts[0].trim();
 const value=elementOfType(parts[1],language)||parts[1].trim();
 return key&&value?{key,value}:null;
}
function splitTopLevel(text,separator){
 const parts=[];let current='',depth=0,quote='',escaped=false;
 for(const char of String(text)){
  if(quote){current+=char;if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;current+=char;continue}
  if(char==='('||char==='['||char==='{')depth++;
  else if(char===')'||char===']'||char==='}')depth--;
  if(char===separator&&depth===0){parts.push(current.trim());current='';continue}
  current+=char;
 }
 if(current.trim())parts.push(current.trim());
 return parts;
}
// A hash/object literal is only useful to the explorer when its keys have one
// obvious type; mixed or computed keys stay unknown rather than guessed.
function hashKeyType(text,language){
 const source=String(text||'').trim();
 const body=source.match(/^\{([\s\S]*)\}\s*$/)?.[1];
 if(!body||!body.trim())return null;
 const pairs=splitTopLevel(body,',').filter(Boolean);
 if(!pairs.length)return null;
 if(language==='ruby'){
  if(pairs.every(pair=>/^["'][^"']*["']\s*=>/.test(pair)))return 'String';
  if(pairs.every(pair=>/^(?::[A-Za-z_]\w*|[A-Za-z_]\w*:)\s*=>?/.test(pair)))return 'Symbol';
  return null;
 }
 if(language==='python'){
  if(pairs.every(pair=>/^["'][^"']*["']\s*:/.test(pair)))return 'String';
  return null;
 }
 if(language==='javascript'){
  if(pairs.every(pair=>/^(?:["'][^"']*["']|[A-Za-z_$][\w$]*)\s*:/.test(pair)))return 'String';
  return null;
 }
 return null;
}
function keyTypeFor(expression,vars,language){
 const bare=String(expression||'').trim().match(/^([A-Za-z_]\w*)/);
 if(bare&&vars.keyElements?.has(bare[1]))return vars.keyElements.get(bare[1]);
 const inferred=inferExpression(expression,vars,language);
 return mapTypes(inferred?.type,language)?.key||null;
}
function valueTypeFor(expression,vars,language){
 const bare=String(expression||'').trim().match(/^([A-Za-z_]\w*)/);
 if(bare&&vars.valueElements?.has(bare[1]))return vars.valueElements.get(bare[1]);
 const inferred=inferExpression(expression,vars,language);
 return mapTypes(inferred?.type,language)?.value||null;
}
function iterableElement(expression,vars,language){
 const text=String(expression||'').trim();
 if(language==='ruby'&&/\.keys$/.test(text))return keyTypeFor(text.replace(/\.keys$/,''),vars,language);
 if(language==='python'&&/\.keys\(\)$/.test(text))return keyTypeFor(text.replace(/\.keys\(\)$/,''),vars,language);
 if(language==='javascript'&&/^Object\.keys\(/.test(text))return 'String';
 const inferred=inferExpression(text,vars,language);
 if(inferred?.element)return inferred.element;
 return inferred?.type==='String'?'String':null;
}
function blockParameters(line,vars,language){
 if(language==='ruby'||language==='crystal'){
  const header=line.match(/^\s*(.+?)\s*(?:\.|&\s*\.)\s*(each_with_index|each_with_object|each_key|each_value|each_pair|each_char|each_byte|each_cons|each_slice|each|map!?|collect!?|flat_map|select|filter|reject|find|detect|sort_by|min_by|max_by|group_by|partition|sum|count|any\?|all\?|none\?|one\?|times|upto|downto)\b[^|]*?(?:do|\{)\s*\|([^|]*)\|/);
  if(!header)return null;
  const [,receiver,method,rawParams]=header;
  if(!receiver.trim()||/^&?\./.test(receiver.trim()))return null;
  const params=splitTopLevel(rawParams,',').map(name=>name.trim().replace(/^[*&]+/,'').replace(/\s*=.*$/,'')).filter(Boolean);
  if(!params.length)return null;
  if(['times','upto','downto'].includes(method))return [[params[0],'Integer']];
  if(method==='each_char')return [[params[0],'String']];
  if(method==='each_byte')return [[params[0],'Integer']];
  const element=iterableElement(receiver,vars,language);
  if(method==='each_with_index')return [[params[0],element],[params[1],'Integer']].filter(([name])=>name);
  if(method==='each_with_object')return [[params[0],element],[params[1],null]].filter(([name])=>name);
  if(method==='each_key')return [[params[0],keyTypeFor(receiver,vars,language)]];
  if(method==='each_value')return [[params[0],valueTypeFor(receiver,vars,language)]];
  if(method==='each_pair'||(params.length>1&&inferExpression(receiver,vars,language)?.type==='Hash'))return [[params[0],keyTypeFor(receiver,vars,language)],[params[1],valueTypeFor(receiver,vars,language)]].filter(([name])=>name);
  if(method==='each_cons'||method==='each_slice')return [[params[0],'Array']];
  return [[params[0],element]];
 }
 if(language==='python'){
  const header=line.match(/^\s*(?:async\s+)?for\s+([A-Za-z_]\w*)(?:\s*,\s*([A-Za-z_]\w*))?\s+in\s+(.+?)\s*:/);
  if(!header)return null;
  const [,first,second,raw]=header;let firstType=null,secondType=null;const source=raw.trim();
  if(/^enumerate\(/.test(source)){
   firstType='Integer';secondType=iterableElement(firstCallArgument(source)||'',vars,language);
  }else if(/^zip\(/.test(source)){
   const parts=splitTopLevel(source.slice(4,-1),',');firstType=iterableElement(parts[0]||'',vars,language);secondType=iterableElement(parts[1]||'',vars,language);
  }else if(/\.items\(\)$/.test(source)){
   const receiver=source.replace(/\.items\(\)$/,'');firstType=keyTypeFor(receiver,vars,language);secondType=valueTypeFor(receiver,vars,language);
  }else if(/\.keys\(\)$/.test(source)){
   firstType=keyTypeFor(source.replace(/\.keys\(\)$/,''),vars,language);
  }else if(/\.values\(\)$/.test(source)){
   firstType=valueTypeFor(source.replace(/\.values\(\)$/,''),vars,language);
  }else{
   firstType=iterableElement(source,vars,language);
  }
  return [[first,firstType],[second,secondType]].filter(([name])=>name);
 }
 if(language==='javascript'){
  const forOf=line.match(/^\s*for\s*\(\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s+of\s+(.+?)\s*\)/);
  if(forOf)return [[forOf[1],iterableElement(forOf[2],vars,language)]];
  const forIn=line.match(/^\s*for\s*\(\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s+in\s+(.+?)\s*\)/);
  if(forIn)return [[forIn[1],'String']];
  const reduce=line.match(/^\s*(.+?)\s*\.\s*(?:reduce|reduceRight)\s*\(\s*(?:\(\s*)?([A-Za-z_$][\w$]*)\s*,\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>/);
  if(reduce){
   const [,receiver,accumulator,value]=reduce;
   return [[accumulator,null],[value,iterableElement(receiver,vars,language)]].filter(([name])=>name);
  }
  const callback=line.match(/^\s*(.+?)\s*\.\s*(?:forEach|map|flatMap|filter|some|every|find|findIndex)\s*\(\s*(?:\(\s*)?([A-Za-z_$][\w$]*)(?:\s*,\s*([A-Za-z_$][\w$]*))?\s*\)?\s*=>/);
  if(callback){
   const [,receiver,first,second]=callback;
   if(!receiver.trim()||/^&?\./.test(receiver.trim()))return null;
   return [[first,iterableElement(receiver,vars,language)],[second,second?'Number':null]].filter(([name])=>name);
  }
  return null;
 }
 if(language==='rust'){
  const header=line.match(/^\s*for\s+(.+?)\s+in\s+(.+?)\s*(?:\{.*)?$/);
  if(!header)return null;
  const pattern=header[1].trim();let source=header[2].trim();
  const enumerated=/\.enumerate\(\)\s*$/.test(source);
  if(enumerated)source=source.replace(/\.enumerate\(\)\s*$/,'');
  source=source.replace(/&\s*(?:mut\s+)?/,'').replace(/\.(?:iter|iter_mut|into_iter)\(\)\s*$/,'').trim();
  const element=iterableElement(source,vars,language);
  const params=pattern.replace(/^\(|\)$/g,'').split(',').map(name=>name.trim().replace(/^(?:mut\s+|ref\s+|&\s*)+/,'')).filter(Boolean);
  if(!params.length)return null;
  if(enumerated)return [[params[0],'usize'],[params[1],element]].filter(([name])=>name);
  if(params.length>1)return [[params[0],element],[params[1],null]].filter(([name])=>name);
  return [[params[0],element]];
 }
 if(language==='go'){
  const range=line.match(/^\s*for\s+([^;]+?)\s*:=\s*range\s+(.+?)\s*\{/);
  if(range){
   const slots=range[1].split(',').map(name=>name.trim());
   const source=range[2].trim();
   const sourceType=inferExpression(source,vars,language)?.type;
   const map=mapTypes(sourceType,language);
   if(map)return [[slots[0],map.key],[slots[1],map.value]].filter(([name])=>name&&name!=='_');
   const element=iterableElement(source,vars,language);
   const sequence=/^(?:String|string|Array)$/.test(sourceType||'')||/^\[\]/.test(sourceType||'');
   if(slots.length>1){
    if(sourceType==='String'||sourceType==='string')return [[slots[0],'int'],[slots[1],'rune']].filter(([name])=>name&&name!=='_');
    if(sequence||element)return [[slots[0],'int'],[slots[1],element]].filter(([name])=>name&&name!=='_');
    return null;
   }
   if(!slots[0]||slots[0]==='_')return null;
   if(sequence||/^(?:int|int32|int64)$/.test(sourceType||'')||/^\d+$/.test(source))return [[slots[0],'int']];
   return null;
  }
  const classic=line.match(/^\s*for\s+([A-Za-z_]\w*)\s*:=\s*0\s*;/);
  if(classic)return [[classic[1],'int']];
  return null;
 }
 if(language==='cpp'){
  const range=line.match(/^\s*for\s*\(\s*(.+?)\s*&?\s+([A-Za-z_]\w*)\s*:\s*(.+?)\s*\)/);
  if(range){
   const [,declared,name]=range;
   const explicit=declared.replace(/\bconst\b|\s+/g,'')==='auto'?null:elementOfType(declared,'cpp')||declared.trim();
   return [[name,explicit||iterableElement(range[3],vars,language)]];
  }
  const classic=line.match(/^\s*for\s*\(\s*(?:int|size_t|long)\s+([A-Za-z_]\w*)\s*=/);
  if(classic)return [[classic[1],'int']];
  return null;
 }
 if(language==='java'||language==='csharp'){
  const range=line.match(/^\s*for(?:each)?\s*\(\s*(?:final\s+)?([A-Za-z_][\w.<>\[\]]*)\s+([A-Za-z_]\w*)\s+(?:in|:)\s+(.+?)\s*\)/);
  if(range){
   const [,declared,name]=range;
   const explicit=/^var$/.test(declared)?null:(language==='java'?declared:elementOfType(declared,'csharp')||declared);
   return [[name,explicit||iterableElement(range[3],vars,language)]];
  }
  return null;
 }
 return null;
}

function baseType(expr,vars,language){
 const text=expr.trim();
 if(language==='ruby'){
  const words=text.match(/^%w[\[({]([^\]})]*)[\]})]/);
  if(words)return {type:'Array',element:'String',length:words[0].length};
 }
 if(!['python','ruby'].includes(language)){
  const literal=text.match(/^-?\d+(?:\.\d+)?(?=\s*;?\s*$)/);
  if(literal){const decimal=literal[0].includes('.');return {type:({javascript:'Number',rust:decimal?'f64':'i32',elixir:decimal?'Float':'Integer',crystal:decimal?'Float64':'Int32',go:decimal?'float64':'int'})[language] || (decimal?'double':'int'),length:literal[0].length};}
 }
 const call=text.match(/^([\w.:]+)\s*\(/);
 const resultTypes={c:{strlen:'size_t',sizeof:'size_t',abs:'int',labs:'long',fabs:'double',sqrt:'double',pow:'double',floor:'double',ceil:'double',round:'double',atoi:'int',atol:'long',atof:'double',strtol:'long',strtod:'double',strdup:'String',strchr:'String',strrchr:'String',strstr:'String',strcpy:'String',strcat:'String',sprintf:'int',snprintf:'int',printf:'int',puts:'int',malloc:'void *',calloc:'void *',realloc:'void *'},python:{len:'Integer',int:'Integer',str:'String',list:'Array',sorted:'Array',set:'Set',dict:'Hash',all:'Boolean',any:'Boolean'},go:{len:'int',cap:'int','strings.Split':'[]string','strings.SplitN':'[]string','strings.SplitAfter':'[]string','strings.SplitAfterN':'[]string','strings.Fields':'[]string','strings.Join':'string','strings.ToUpper':'string','strings.ToLower':'string','strings.TrimSpace':'string','strings.Trim':'string','strings.TrimLeft':'string','strings.TrimRight':'string','strings.TrimPrefix':'string','strings.TrimSuffix':'string','strings.Replace':'string','strings.ReplaceAll':'string','strings.Repeat':'string','strings.ToTitle':'string','strings.ToValidUTF8':'string','bytes.Clone':'[]byte','strings.Contains':'bool','strconv.Atoi':'int','strconv.Itoa':'string','strconv.FormatInt':'string','strconv.FormatFloat':'string','strconv.Quote':'string','fmt.Sprintf':'string','fmt.Sprint':'string'},javascript:{String:'String',Number:'Number','Array.from':'Array','Object.keys':'Array'},rust:{Some:'Option',Ok:'Result'},ruby:{Array:'Array',String:'String',Integer:'Integer'},java:{'String.valueOf':'String','List.of':'List','Arrays.asList':'List','List.copyOf':'List','Set.of':'Set','Map.of':'Map'},csharp:{'Convert.ToString':'String'},cpp:{'std::size':'size_t'},elixir:{length:'Integer',map_size:'Integer',tuple_size:'Integer','String.length':'Integer','String.split':'List','String.graphemes':'List','String.codepoints':'List','String.to_charlist':'List','String.to_integer':'Integer','String.to_float':'Float','String.reverse':'String','String.upcase':'String','String.downcase':'String','String.capitalize':'String','String.trim':'String','String.trim_leading':'String','String.trim_trailing':'String','String.pad_leading':'String','String.pad_trailing':'String','String.replace':'String','String.replace_prefix':'String','String.replace_suffix':'String','String.replace_leading':'String','String.replace_trailing':'String','Enum.map':'List','Enum.filter':'List','Enum.reject':'List','Enum.sort':'List','Enum.sort_by':'List','Enum.reverse':'List','Enum.uniq':'List','Enum.take':'List','Enum.drop':'List','Enum.slice':'List','Enum.zip':'List','Enum.chunk_every':'List','Enum.frequencies':'Map','Enum.frequencies_by':'Map','Enum.group_by':'Map','Enum.join':'String','Enum.count':'Integer','Enum.sum':'Integer','Map.keys':'List','Map.values':'List','Map.to_list':'List','Map.new':'Map','Map.put':'Map','Map.delete':'Map','Map.merge':'Map','Map.take':'Map','Map.drop':'Map','Map.update':'Map','Map.replace':'Map','Map.put_new':'Map','MapSet.new':'MapSet','MapSet.put':'MapSet','MapSet.delete':'MapSet','MapSet.union':'MapSet','MapSet.intersection':'MapSet','MapSet.difference':'MapSet','MapSet.to_list':'List','Integer.to_string':'String','Integer.digits':'List','Integer.undigits':'Integer','Integer.parse':'Tuple','Float.to_string':'String','Float.parse':'Tuple','Float.ratio':'Tuple','List.insert_at':'List','List.delete':'List','List.delete_at':'List','List.replace_at':'List','List.update_at':'List','List.flatten':'List','List.wrap':'List','List.to_tuple':'Tuple','Enum.map_join':'String','Enum.scan':'List','Enum.to_list':'List','Tuple.to_list':'List'},crystal:{'Math.sqrt':'Float64'}};
 if(call && Object.hasOwn(resultTypes[language] || {},call[1])){
  const resultType=resultTypes[language][call[1]];
  let resultElement=null;
  if(language==='javascript'&&call[1]==='Object.keys')resultElement='String';
  if(language==='go')resultElement=goElementType(resultType);
  if(['list','sorted','List.of','Arrays.asList','List.copyOf','Array.from','Object.values'].includes(call[1])){
   const argument=firstCallArgument(text);
   const inferred=argument?inferExpression(argument,vars,language):null;
   resultElement=inferred?.element||(inferred?.type==='String'?'String':null);
  }
  let depth=1,quote='';
  for(let i=call[0].length;i<text.length;i++){
   const c=text[i];
   if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}
   if(c==='"'||c==="'"||c==='`')quote=c;
   else if(c==='(')depth++;
   else if(c===')' && --depth===0)return {type:resultType,element:resultElement,length:i+1,tentative:true};
  }
 }
 if(language==='go' && call && ['slices.Clone','maps.Clone','slices.Concat','append'].includes(call[1])){
  const argument=firstCallArgument(text);
  const inferred=argument?inferExpression(argument,vars,'go'):null;
  if(inferred?.type)return {type:inferred.type,length:callEnd(text),tentative:true};
 }
 if(language==='elixir'){
  const map=text.match(/^%\{[^{}\n]*\}/);
  if(map)return {type:'Map',length:map[0].length};
  const range=text.match(/^-?\d+\s*\.\.\.?\s*-?\d+/);
  if(range)return {type:'Range',length:range[0].length};
 }
 if(language==='go'){
  const conversion=text.match(/^\[\](byte|rune)\((?:[^()]|\([^()]*\))*\)/);
  if(conversion)return {type:'[]'+conversion[1],length:conversion[0].length,tentative:true};
  const stringConversion=text.match(/^string\((?:[^()]|\([^()]*\))*\)/);
  if(stringConversion)return {type:'String',length:stringConversion[0].length,tentative:true};
 }
 if(language==='python'){
  const set=text.match(/^set\((?:[^()]|\([^()]*\))*\)/);if(set)return {type:'Set',length:set[0].length,tentative:true};
  const dict=text.match(/^\{[^{}\n]*\}/);if(dict)return {type:dict[0].includes(':') || dict[0]==='{}'?'Hash':'Set',length:dict[0].length};
 }
 if(language==='javascript'){const match=text.match(/^new\s+(Set|Map)\s*\((?:[^()]|\([^()]*\))*\)/);if(match)return {type:match[1],length:match[0].length,tentative:true}}
 if(language==='rust' && /^(?:std::collections::)?HashSet(?:::\<[^>]+\>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^(?:std::collections::)?HashSet(?:::\<[^>]+\>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'HashSet',length:match[0].length,tentative:true}}
 if(language==='ruby' && /^(?:::)?Set\.new(?:\s*\([^()]*\))?/.test(text)){const match=text.match(/^(?:::)?Set\.new(?:\s*\([^()]*\))?/);return {type:'Set',length:match[0].length,tentative:true}}
 if(language==='ruby' && /^(?:::)?Hash\.new(?:\s*\([^()]*\))?/.test(text)){const match=text.match(/^(?:::)?Hash\.new(?:\s*\([^()]*\))?/);return {type:'Hash',length:match[0].length,tentative:true}}
 if(language==='csharp'){
  const implicit=text.match(/^new\s*\[\s*\]\s*\{([^{}]*)\}/);
  if(implicit){
   const first=splitTopLevel(implicit[1],',')[0]||'';
   return {type:'Array',element:first?inferExpression(first,vars,'csharp')?.type||null:null,length:implicit[0].length,tentative:true};
  }
  const created=text.match(/^new\s+(List|Dictionary|HashSet)\s*(<[^;=]*>)\s*(?:\([^()]*\))?\s*(?:\{[^{}]*\})?/);
  if(created){
   const type=created[1]==='HashSet'?'Set':created[1];
   const element=elementOfType(created[2],'csharp');
   return {type,element,length:created[0].length,tentative:true};
  }
  const array=text.match(/^new\s+[A-Za-z_][\w.<>]*\s*\[\s*\]\s*\{[^{}]*\}/);
  if(array)return {type:'Array',length:array[0].length,tentative:true};
 }
 if(language==='java'){
  const array=text.match(/^new\s+[A-Za-z_][\w.]*\s*\[\s*\]\s*\{([^{}]*)\}/);
  if(array){
   const first=splitTopLevel(array[1],',')[0]||'';
   return {type:'Array',element:first?inferExpression(first,vars,'java')?.type||null:null,length:array[0].length,tentative:true};
  }
  const created=text.match(/^new\s+(ArrayList|LinkedList|HashMap|HashSet|TreeMap|TreeSet)\s*(<[^;=]*>)?\s*\([^()]*\)/);
  if(created){
   const type=/Map$/.test(created[1])?'Map':/Set$/.test(created[1])?'Set':'List';
   return {type,element:elementOfType(created[2]||'','java'),length:created[0].length,tentative:true};
  }
 }
 if(language==='rust' && /^String::new\(\s*\)/.test(text)){const match=text.match(/^String::new\(\s*\)/);return {type:'String',length:match[0].length,tentative:true}}
 if(language==='rust' && /^String::with_capacity\([^()]*\)/.test(text)){const match=text.match(/^String::with_capacity\([^()]*\)/);return {type:'String',length:match[0].length,tentative:true}}
 if(language==='rust' && /^Vec(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^Vec(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'Vec',length:match[0].length,tentative:true}}
 if(language==='rust' && /^(?:std::collections::)?HashMap(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^(?:std::collections::)?HashMap(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'HashMap',length:match[0].length,tentative:true}}
 if(language==='rust' && /^String::from\(\s*"(?:\\.|[^"\\])*"\s*\)/.test(text))return {type:'String',length:text.match(/^String::from\(\s*"(?:\\.|[^"\\])*"\s*\)/)[0].length};
 if(language==='rust' && /^vec!\[[^\]\n]*\]/.test(text)){
  const match=text.match(/^vec!\[([^\]\n]*)\]/);
  const first=splitTopLevel(match[1],',')[0]||'';
  return {type:'Vec',element:first?inferExpression(first,vars,'rust')?.type||null:null,length:match[0].length};
 }
 if(language==='go'){
  const made=text.match(/^make\(\s*(map\[\w+\]\w+|\[\]\w+)\s*(?:,[^)]*)?\)/);
  if(made)return {type:made[1],element:goElementType(made[1]),length:made[0].length,tentative:true};
  const slice=text.match(/^\[\](\w+)\s*\{[^{}]*\}/);
  if(slice)return {type:'[]'+slice[1],element:goElementType('[]'+slice[1]),length:slice[0].length};
  const mapped=text.match(/^map\[(\w+)\](\w+)\s*\{[^{}]*\}/);
  if(mapped)return {type:`map[${mapped[1]}]${mapped[2]}`,length:mapped[0].length};
 }
 if(language==='cpp' && /^(?:std::)?string\(\s*"(?:\\.|[^"\\])*"\s*\)/.test(text))return {type:'CppString',length:text.match(/^(?:std::)?string\(\s*"(?:\\.|[^"\\])*"\s*\)/)[0].length};
 const string=text.match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/);
 if(string)return {type:language==='rust'?(string[0][0]==="'"?'char':'&str'):language==='cpp'?'CppStringLiteral':'String',length:string[0].length};
 if(language==='ruby'||language==='python'){const number=text.match(/^-?\d+(?:\.\d+)?\b/);if(number)return {type:number[0].includes('.')?'Float':'Integer',length:number[0].length}}
 const array=text.match(/^\[[^\[\]\n]*\]/);
 if(array){
  const parts=array[0].slice(1,-1).trim();
  const allStrings=parts && /^(?:\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*)+$/.test(parts);
  const values=parts?splitTopLevel(parts,','):[];
  const numeric=values.length&&values.every(value=>/^-?\d+(?:\.\d+)?$/.test(value.trim()));
  const decimal=values.some(value=>value.includes('.'));
  const element=allStrings?'String':numeric?({python:decimal?'Float':'Integer',javascript:'Number',ruby:decimal?'Float':'Integer',rust:decimal?'f64':'i32',crystal:decimal?'Float64':'Int32',go:decimal?'float64':'int'}[language]||'Integer'):null;
  return {type:'Array',element,length:array[0].length};
 }
 if((language==='ruby'||language==='javascript') && /^\{[^{}\n]*\}/.test(text)){
  const object=text.match(/^\{[^{}\n]*\}/)[0];
  const hash=object==='{}'||(language==='ruby'?/=>|:\s/.test(object):/:\s/.test(object));
  if(hash)return {type:'Hash',length:object.length};
 }
 const boolean=text.match(/^(?:true|false|True|False|nil|None|null|undefined)\b/);
 if(boolean)return {type:'Boolean',length:boolean[0].length};
 if(language==='rust'){
  const borrowed=text.match(/^&\s*(?:mut\s+)?([A-Za-z_]\w*)/);
  if(borrowed && vars.has(borrowed[1]))return {type:vars.get(borrowed[1]),element:vars.elements?.get(borrowed[1])||null,tentative:vars.tentative?.has(borrowed[1])||false,length:borrowed[0].length};
 }
 const name=text.match(/^[A-Za-z_]\w*/);if(name && vars.has(name[0]))return {type:vars.get(name[0]),element:vars.elements?.get(name[0])||null,tentative:vars.tentative?.has(name[0])||false,length:name[0].length};
 // Only when nothing simpler matched: arithmetic across chosen operands
 // (`40 + 2`, `first + second`) still deserves a type in the Code Map.
  return null;
}
// `total = price * count` is ordinary code, so the Code Map should not drop it.
// Arithmetic is inferred from its operands and stays conservative: division is a
// float in Ruby and Python, string repetition keeps a string, and anything
// mixed or unrecognised is left unknown rather than guessed.
const NUMERIC_TYPES=new Set(['Integer','Float','Number','int','double','float','long','short','size_t','i32','i64','u32','u64','f32','f64','int32','int64','float32','float64','decimal','Int32','Int64','Float64','double','Decimal']);
function numericTypeFor(language,decimal){
 return ({ruby:decimal?'Float':'Integer',python:decimal?'Float':'Integer',javascript:'Number',rust:decimal?'f64':'i32',crystal:decimal?'Float64':'Int32',go:decimal?'float64':'int',java:decimal?(/^(?:double|Double|float|Float)$/.test('')?'double':'double'):'int',csharp:decimal?'double':'int',cpp:decimal?'double':'int',c:decimal?'double':'int'})[language] || (decimal?'Float':'Integer');
}
function binaryExpression(text,vars,language){
 if(!/[+\-*/%]/.test(text))return null;
 // Only the operands, so a trailing call or comment cannot be mistaken for one.
 const head=text.split(/[;,]/)[0].trim();
 let depth=0,quote='',escaped=false,operators=[];
 for(let i=0;i<head.length;i++){
  const char=head[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;continue}
  if(char==='('||char==='['||char==='{'){depth++;continue}
  if(char===')'||char===']'||char==='}'){depth--;continue}
  if(depth!==0)continue;
  // Longest operators first so `**` is never read as `*`.
  const matched=/^(?:\*\*|\+\+|--|\/\/|<<|>>|[-+*/%&|^])/.exec(head.slice(i));
  if(!matched)continue;
  if(matched[0]==='-'&&(i===0||/[\s(\[,=+\-*/%<>!&|?:]/.test(head[i-1])))continue;
  operators.push({operator:matched[0],index:i});
 }
 if(!operators.length)return null;
 // Every operator must produce a type, so `"a" - 1` stays unknown while
 // `word.size + 1` and `a + b` resolve. The `known` prefix stays conservative
 // so a partially recognised expression is never presented as complete.
 let current=inferExpression(head.slice(0,operators[0].index).trim(),vars,language);
 if(!current)return null;
 for(let i=0;i<operators.length;i+=1){
  const {operator}=operators[i];
  const end=i+1<operators.length?operators[i+1].index:head.length;
  const right=inferExpression(head.slice(operators[i].index+operator.length,end).trim(),vars,language);
  if(!right)return null;
  current=combine(current,right,operator,language);
  if(!current)return null;
 }
 return current;
}
function combine(l,r,operator,language){
 const text_=l.type==='String'||r.type==='String';
 if(text_){
  if(operator==='+')return l.type==='String'&&r.type==='String'?{type:l.type,known:l.known,uncertain:true,unknown:false}:null;
  if(operator==='*'){
   const target=l.type==='String'?l:r, count=l.type==='String'?r:l;
   if(target.type!=='String'||!NUMERIC_TYPES.has(count.type))return null;
   return {type:target.type,known:l.type==='String'?l.known:r.known,uncertain:true,unknown:false};
  }
  return null;
 }
 if(!NUMERIC_TYPES.has(l.type)||!NUMERIC_TYPES.has(r.type))return null;
 // A float on either side keeps the result a float; integer division only
 // becomes a float where the language does that.
 const floatOperand=/float|double|Float|Double|f32|f64|decimal|Decimal|Float64|float64/.test(l.type)||/float|double|Float|Double|f32|f64|decimal|Decimal|Float64|float64/.test(r.type);
 const floatDivision=operator==='/'&&['ruby','python','javascript','crystal','go'].includes(language)&&!['Integer','Int32','int','i32','long'].includes(l.type) ? true : operator==='/'&&['ruby','python','javascript','crystal','go'].includes(language);
 return {type:numericTypeFor(language,floatOperand||floatDivision),known:l.known,uncertain:true,unknown:false};
}
// Element tracking is deliberately narrow: only transitions whose element type
// is unambiguous keep a type. Mapping, filtering by predicate and joins stay
// unknown so a deep-code inspection never claims a wrong method set.
function nextElement(language,type,method,element){
 const source=String(type||'');
 if(source==='Hash'||source==='HashMap'||source==='Map'||source==='Dictionary'){
  if(method==='keys'||method==='keySet'||method==='Keys')return null;
  if(method==='values'||method==='Values')return null;
  return undefined;
 }
 const listTypes=new Set(['Array','List','Set','Vec','CppVector','Iterator','Enumerable','Range']);
 if(listTypes.has(source)){
  if(['iter','iter_mut','into_iter','to_a','to_vec','values','clone','copy','toArray','ToList','AsEnumerable','stream','iterator','reverse','sort','uniq','compact','reject','select','filter','toReversed','toSorted','slice','concat','toList'].includes(method))return element;
  if(method==='keys')return 'Number';
  if(method==='entries')return 'Array';
  return null;
 }
 if(source==='String'||source==='CppString'){
  if(language==='rust'){
   if(method==='chars')return 'char';
   if(method==='bytes')return 'u8';
   if(['lines','split','split_whitespace','splitn','rsplit','matches','match_indices'].includes(method))return '&str';
  }
  if(['chars','lines','split','splitlines','split_whitespace','splitn','rsplit','toCharArray','ToCharArray','Split'].includes(method))return 'String';
  if(method==='bytes'||method==='each_byte')return language==='rust'?'u8':language==='ruby'?'Integer':null;
  return undefined;
 }
 return undefined;
}
export function inferExpression(expression,vars=new Map(),language='ruby'){
 const text=expression.trim(),base=baseType(text,vars,language);if(!base)return binaryExpression(text,vars,language);
 let type=base.type, element=base.element||null, consumed=base.length, uncertain=!!base.tentative, unknown=false, trailingOperator=false;
 const rest=text.slice(consumed);
 const step=/^\.([A-Za-z_]\w*[!?]?)(?:::<?\s*[^()\n]*>)?(?:\((?:[^()"'\n]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')*\))?/;
 let cursor=0;
 while(cursor<rest.length){
  const tail=rest.slice(cursor);if(/^\s*(?:;|#|$)/.test(tail))break;
  const index=tail.match(/^\[-?\d+\]/);
  if(index){cursor+=index[0].length;if(type==='Array'&&element){type=element;element=null;uncertain=true;consumed=base.length+cursor;continue}uncertain=true;unknown=true;break}
  const match=tail.match(step);
  if(!match){
   // `"a".size` is a complete value; `"a" - 1` is not. An operator after the
   // value means the expression continues, so report it as incomplete instead
   // of presenting the left-hand side as the result.
   if(/^\s*(?:[-+*/%&|^]|<<|>>|\*\*)/.test(tail)){uncertain=true;unknown=true;trailingOperator=true}
   break;
  }
  if(type==='Array' && element && (match[1]==='first'||match[1]==='last') && (!match[0].includes('(')||/\(\s*\)$/.test(match[0]))){
   type=element;element=null;uncertain=true;cursor+=match[0].length;consumed=base.length+cursor;continue;
  }
  const turbofish=match[0].match(/::<\s*(Vec|String|HashMap|HashSet)\b/);
  let next=turbofish?turbofish[1]:tables[language]?.[type]?.[match[1]];
  if(!next && language==='rust' && type==='String')next=tables.rust['&str']?.[match[1]];
  if(!next && language==='rust' && type==='Vec')next=tables.rust.Array?.[match[1]];
  cursor+=match[0].length;
  if(!next){uncertain=true;unknown=true;continue}
  const computed=nextElement(language,type,match[1],element);
  element=computed===undefined?null:computed;
  type=next;consumed=base.length+cursor;
 }
 // `"a" - 1` stops at `"a"` but is not a complete value, so it must be marked
 // unknown. A complete value (`"a"`, `arr.size`) is returned as it always was.
 if(trailingOperator){const arithmetic=binaryExpression(text,vars,language);if(arithmetic)return arithmetic}
 return {type,element,known:text.slice(0,consumed),uncertain,unknown:unknown||trailingOperator};
}
function stripQuoted(line){
 return String(line||'')
  .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g,'')
  .replace(/\/\/.*$/g,'')
  .replace(/\/\*.*?\*\//g,'');
}
function blockEndIndex(lines,start,language,indentLine=start){
 const line=lines[start]||'';
 const indent=(String(lines[indentLine]??line).match(/^\s*/)||[''])[0].length;
 if(language==='ruby'||language==='crystal'){
  const firstBrace=line.indexOf('{'),lastBrace=line.lastIndexOf('}');
  if(firstBrace>=0&&lastBrace>firstBrace)return start;
  const doAt=line.lastIndexOf('do');
  if(doAt>=0&&/\bend\b/.test(line.slice(doAt+2)))return start;
  for(let index=start+1;index<lines.length;index+=1){
   const text=lines[index].trim();
   if(!text)continue;
   const currentIndent=(lines[index].match(/^\s*/)||[''])[0].length;
   if(/^end\b/.test(text)&&currentIndent<=indent)return index;
  }
  return lines.length;
 }
 if(language==='python'){
  for(let index=start+1;index<lines.length;index+=1){
   const text=lines[index].trim();
   if(!text||text.startsWith('#'))continue;
   const currentIndent=(lines[index].match(/^\s*/)||[''])[0].length;
   if(currentIndent<=indent)return index;
  }
  return lines.length;
 }
 const open=line.indexOf('{');
 if(open<0){
  // Braceless arrow functions can put the body on the following lines:
  //   items.map(item =>
  //     item.name
  //   );
  if(language==='javascript'&&/=>\s*$/.test(line)){
   for(let index=start+1;index<lines.length;index+=1){
    if(/^\s*[),]/.test(lines[index]))return index;
   }
   return lines.length;
  }
  return start;
 }
 let depth=0;
 for(let index=start;index<lines.length;index+=1){
  const cleaned=stripQuoted(lines[index]);
  const from=index===start?open:0;
  for(let cursor=from;cursor<cleaned.length;cursor+=1){
   if(cleaned[cursor]==='{')depth+=1;
   else if(cleaned[cursor]==='}'){
    depth-=1;
    if(depth===0)return index;
   }
  }
 }
 return lines.length;
}
function previousChainLine(line){
 return String(line||'').trim()
  .replace(/^(?:return|yield)\s+/,'')
  .replace(/^(?:(?:const|let|var|auto)\s+[A-Za-z_$][\w$]*|[A-Za-z_$][\w$]*)\s*=\s*(?!=)/,'');
}
function captureScope(vars,name){
 return {
  name,
  had:vars.has(name),
  type:vars.get(name),
  element:vars.elements.get(name),
  key:vars.keyElements.get(name),
  value:vars.valueElements.get(name),
  tentative:vars.tentative.has(name)
 };
}
function restoreScope(vars,state){
 const {name}=state;
 if(state.had){
  vars.set(name,state.type);
  if(state.element===undefined)vars.elements.delete(name);else vars.elements.set(name,state.element);
  if(state.key===undefined)vars.keyElements.delete(name);else vars.keyElements.set(name,state.key);
  if(state.value===undefined)vars.valueElements.delete(name);else vars.valueElements.set(name,state.value);
  if(state.tentative)vars.tentative.add(name);else vars.tentative.delete(name);
  return;
 }
 vars.delete(name);vars.elements.delete(name);vars.keyElements.delete(name);vars.valueElements.delete(name);vars.tentative.delete(name);
}
// Keep a few recent sources side by side: inferCurrent asks inferVariables for
// the prefix before the current line, so nested lookups must not evict the
// outer source's cache entry.
const inferenceSources=new Map();
const INFERENCE_MEMO_LIMIT=128;
const INFERENCE_SOURCE_LIMIT=6;
function memoFor(kind,source){
 let entry=inferenceSources.get(source);
 if(!entry){
  entry={variables:new Map(),context:new Map(),current:new Map()};
  inferenceSources.set(source,entry);
  if(inferenceSources.size>INFERENCE_SOURCE_LIMIT)inferenceSources.delete(inferenceSources.keys().next().value);
 }
 const cache=entry[kind];
 if(cache.size>INFERENCE_MEMO_LIMIT)cache.clear();
 return cache;
}
function copyVariables(vars){
 const copy=new Map(vars);
 Object.defineProperty(copy,'elements',{value:new Map(vars.elements)});
 Object.defineProperty(copy,'keyElements',{value:new Map(vars.keyElements)});
 Object.defineProperty(copy,'valueElements',{value:new Map(vars.valueElements)});
 Object.defineProperty(copy,'tentative',{value:new Set(vars.tentative)});
 return copy;
}
export function inferVariables(source,caret=source.length,language='ruby',bindings={}){
 const cacheable=!bindings||typeof bindings!=='object'||Object.keys(bindings).length===0;
 const cache=cacheable?memoFor('variables',source):null;
 const memoKey=cacheable?`${language}\u0000${caret}`:'';
 if(cache&&cache.has(memoKey))return copyVariables(cache.get(memoKey));
 const result=computeInferVariables(source,caret,language,bindings);
 if(cache)cache.set(memoKey,copyVariables(result));
 return result;
}
function computeInferVariables(source,caret=source.length,language='ruby',bindings={}){
 const vars=new Map(Object.entries(bindings));
 Object.defineProperty(vars,'elements',{value:new Map()});
 Object.defineProperty(vars,'keyElements',{value:new Map()});
 Object.defineProperty(vars,'valueElements',{value:new Map()});
 Object.defineProperty(vars,'tentative',{value:new Set()});
 const lines=[];let current='',quote='',escaped=false;
 for(const char of source.slice(0,caret)){
  if(quote){current+=char;if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"){quote=char;current+=char;continue}
  if(char==='\n'||char===';'){lines.push(current);current='';continue}
  // Rust and C++ use braces as statement boundaries. Keep the opening brace on
  // its header line and give a closing brace its own line so block scopes can
  // be tracked without changing how those lines are parsed.
  if((language==='rust'||language==='cpp')&&(char==='{'||char==='}')){
   lines.push(char==='{'?current+'{':current);
   if(char==='}')lines.push('}');
   current='';continue;
  }
  current+=char;
 }
 lines.push(current);
 const pendingRestores=new Map();
 for(let lineIndex=0;lineIndex<lines.length;lineIndex+=1){
  const line=lines[lineIndex];
  const pending=pendingRestores.get(lineIndex);
  if(pending)for(let index=pending.length-1;index>=0;index-=1)pending[index]();
  let parameters=blockParameters(previousChainLine(line),vars,language);
  // A chained block header can put the receiver on the previous line:
  //   words
  //     .each do |word|
  // Join only that continuation, and strip an assignment prefix so a literal
  // or call receiver (`words = [...]`) is still understood.
  if(!parameters&&lineIndex>0&&/^\s*(?:&?\.)/.test(line)){
   const previous=previousChainLine(lines[lineIndex-1]);
   if(previous&&!/[;{}]$/.test(previous)){
    parameters=blockParameters(`${previous} ${line.trim()}`,vars,language);
   }
  }
  if(parameters){
   const snapshots=parameters.map(([name])=>captureScope(vars,name));
   const end=blockEndIndex(lines,lineIndex,language);
   for(const [name,type] of parameters){
    if(!name)continue;
    if(type){vars.set(name,type);vars.elements.delete(name);vars.keyElements.delete(name);vars.valueElements.delete(name);vars.tentative.add(name)}
    else {vars.delete(name);vars.elements.delete(name);vars.keyElements.delete(name);vars.valueElements.delete(name);vars.tentative.delete(name)}
   }
   // Python loop targets remain bound after the loop. Ruby, JS, Rust, Go,
   // Java, C#, C++ and Crystal block/loop variables do not, so restore those.
   if(language!=='python'){
    if(end>lineIndex){
     if(!pendingRestores.has(end))pendingRestores.set(end,[]);
     for(const snapshot of snapshots)pendingRestores.get(end).push(()=>restoreScope(vars,snapshot));
    }else{
     for(let index=snapshots.length-1;index>=0;index-=1)restoreScope(vars,snapshots[index]);
    }
   }
  }
  if(language==='c'){
    const cdecl=line.match(/^\s*(?:(?:static|extern|register|auto|volatile)\s+)*(?:const\s+)?((?:unsigned\s+long\s+long(?:\s+int)?|unsigned\s+long(?:\s+int)?|unsigned\s+short(?:\s+int)?|unsigned\s+char|unsigned\s+int|signed\s+long\s+long(?:\s+int)?|signed\s+long(?:\s+int)?|signed\s+short(?:\s+int)?|signed\s+char|signed\s+int|long\s+long(?:\s+int)?|long\s+double|long\s+int|short\s+int|u?int(?:8|16|32|64)?(?:_t)?|char|double|float|size_t|ssize_t|long|short|bool|unsigned|signed))\b\s*(\*?)\s*([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(?:=(?!=)\s*(.*))?\s*;?\s*$/);
    if(cdecl){
      const [,base,pointer,name,array]=cdecl;
      const normalized=base.replace(/(^|\s)long\s+int$/, '$1long').replace(/(^|\s)short\s+int$/, '$1short');
      const type=normalized==='char'&&(pointer||array)?'String':array?'Array':pointer?normalized+' *':normalized==='char'?'Character':normalized;
      vars.set(name,type);continue;
    }
    const decl=line.match(/^\s*(?:const\s+)?(char|int|double|float|size_t|long|short|bool)\b\s*(\*?)\s*(\w+)\s*(\[[^\]]*\])?\s*=/);
    if(decl){const [,base,pointer,name,array]=decl;vars.set(name,base==='char'&&(pointer||array)?'String':array?'Array':pointer?base+'*':base);continue;}
  }
  const typed=(language==='go' && line.match(/^\s*var\s+(\w+)\s+(\[\]\w+|map\[\w+\]\w+|\w+)\b/)) ||
    (language==='rust' && line.match(/^\s*let\s+(?:mut\s+)?(\w+)\s*:\s*([^=;]+)/));
  if(typed){
   const name=typed[1],raw=typed[2].trim();
   const type=language==='rust'?rustTypeName(raw):raw;
   vars.set(name,type);
   const element=elementOfType(raw,language);
   if(element)vars.elements.set(name,element);else vars.elements.delete(name);
   const map=language==='go'?mapTypes(raw,language):null;
   if(map){vars.keyElements.set(name,map.key);vars.valueElements.set(name,map.value)}else{vars.keyElements.delete(name);vars.valueElements.delete(name)}
   continue;
  }
  if(['java','cpp','csharp'].includes(language)){
   if(language!=='cpp'){
    const array=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s*\[\s*\]\s*([A-Za-z_]\w*)\s*(?:[;=]|$)/);
    if(array){vars.set(array[1],'Array');continue;}
    const postArray=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s+([A-Za-z_]\w*)\s*\[\s*\]\s*(?:[;=]|$)/);
    if(postArray){vars.set(postArray[1],'Array');continue;}
   }
   const declaration=line.match(/^\s*(?:final\s+|const\s+)?(?:std::)?(string|String|int|Integer|long|Long|double|Double|float|Float|bool|boolean|Boolean|char|Character|short|Short|byte|Byte|vector|List|ArrayList|LinkedList|Map|HashMap|Set|HashSet|Dictionary|TreeMap|TreeSet)(<[^;=]+?>)?\s+(\w+)\s*(?:[;={]|$)/);
   if(declaration){
    const [,base,generic,name]=declaration;
    const raw=base+(generic||'');
    const type=language==='cpp'?({string:'CppString',vector:'CppVector'}[base] || base):base==='string'?'String':base;
    vars.set(name,type);
    const element=elementOfType(raw,language);
    if(element)vars.elements.set(name,element);else vars.elements.delete(name);
    const map=(/Map|Dictionary/.test(base))?mapTypes(raw,language):null;
    if(map){vars.keyElements.set(name,map.key);vars.valueElements.set(name,map.value)}else{vars.keyElements.delete(name);vars.valueElements.delete(name)}
    continue;
   }
  }
  if(language==='go'){
   const short=line.match(/^\s*(\w+)\s*:=\s*(.+)/);
   if(short){
    const inferred=inferExpression(short[2],vars,language);
    const literal=short[2].match(/^((?:\[\]\w+|map\[\w+\]\w+))\s*\{/);
    const type=literal?.[1]||inferred?.type||(/^\d+\s*$/.test(short[2])?'int':null);
    if(type){
     vars.set(short[1],type);
     if(inferred?.element)vars.elements.set(short[1],inferred.element);else vars.elements.delete(short[1]);
     const map=mapTypes(type,language);
     if(map){vars.keyElements.set(short[1],map.key);vars.valueElements.set(short[1],map.value)}else{vars.keyElements.delete(short[1]);vars.valueElements.delete(short[1])}
    }else{vars.delete(short[1]);vars.elements.delete(short[1]);vars.keyElements.delete(short[1]);vars.valueElements.delete(short[1])}
    continue;
   }
  }
  if(language==='ruby'){
   const loop=line.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+(.+?)\s*(?:do\s*)?$/);
   if(loop){const iterable=inferExpression(loop[2],vars,language);if(iterable?.element)vars.set(loop[1],iterable.element);else vars.delete(loop[1]);continue}
   const mutation=line.match(/^\s*([A-Za-z_]\w*)\s*(?:<<|\[[^\]]*\]\s*=|\.(?:push|append|unshift|concat|insert|replace|fill|map!|collect!)(?=[^A-Za-z0-9_]|$))/);
   if(mutation){vars.elements.delete(mutation[1]);vars.keyElements.delete(mutation[1]);vars.valueElements.delete(mutation[1])}
  }
  const cpp=language==='cpp'&&line.match(/^\s*(?:const\s+)?(?:std::)?(string|vector\s*<[^>]+>)\s+([A-Za-z_]\w*)\s*(?:=(?!=)\s*(.*))?$/);
  if(cpp){vars.set(cpp[2],cpp[1]==='string'?'CppString':'CppVector');continue}
  const c=language==='c'&&line.match(/^\s*(?:const\s+)?(char|int|double|float|size_t|long|short|bool)\s*(\*?)\s*([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(?:=(?!=)\s*(.*))?$/);
  if(c){const [,base,pointer,name,array]=c;vars.set(name,base==='char'&&(pointer||array)?'String':array?'Array':base==='char'?'Character':base);continue}
  const match=line.match(/^\s*(?:(?:let|const|var|auto)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*(?::\s*[^=]+)?\s*=(?!=)\s*(.*)$/);
  if(!match)continue;
  const result=inferExpression(match[2],vars,language);
  // Unknown reassignment must not retain an earlier, potentially wrong type.
  if(result && !result.unknown){
   vars.set(match[1],result.type);
   if(result.element)vars.elements.set(match[1],result.element);else vars.elements.delete(match[1]);
   const keys=hashKeyType(match[2],language);
   if(keys)vars.keyElements.set(match[1],keys);else vars.keyElements.delete(match[1]);
   vars.valueElements.delete(match[1]);
   if(result.uncertain)vars.tentative.add(match[1]);else vars.tentative.delete(match[1]);
  }else {vars.delete(match[1]);vars.elements.delete(match[1]);vars.keyElements.delete(match[1]);vars.valueElements.delete(match[1]);vars.tentative.delete(match[1])}
 }
 return vars;
}
export function inferContext(source,caret,language,receiver,chain=[],bindings={}){
 const cacheable=!bindings||typeof bindings!=='object'||Object.keys(bindings).length===0;
 const cache=cacheable?memoFor('context',source):null;
 const memoKey=cacheable?`${language}\u0000${caret}\u0000${receiver}\u0000${chain.join('\u0001')}`:'';
 if(cache&&cache.has(memoKey)){const hit=cache.get(memoKey);return hit&&typeof hit==='object'?{...hit}:hit;}
 const result=computeInferContext(source,caret,language,receiver,chain,bindings);
 if(cache)cache.set(memoKey,result&&typeof result==='object'?{...result}:result);
 return result;
}
function computeInferContext(source,caret,language,receiver,chain=[],bindings={}){
 const vars=inferVariables(source,caret,language,bindings);
 const expr=receiver+chain.map(name=>name.startsWith('[')?name:'.'+name).join('');
 return inferExpression(expr,vars,language);
}
function cloneInferenceScope(vars){
 const scope=new Map(vars);
 Object.defineProperty(scope,'elements',{value:new Map(vars.elements)});
 Object.defineProperty(scope,'keyElements',{value:new Map(vars.keyElements)});
 Object.defineProperty(scope,'valueElements',{value:new Map(vars.valueElements)});
 Object.defineProperty(scope,'tentative',{value:new Set(vars.tentative)});
 return scope;
}
function bindScopeParameters(scope,parameters){
 for(const [name,type] of parameters){
  if(!name)continue;
  if(type){scope.set(name,type);scope.elements.delete(name);scope.keyElements.delete(name);scope.valueElements.delete(name);scope.tentative.add(name)}
  else {scope.delete(name);scope.elements.delete(name);scope.keyElements.delete(name);scope.valueElements.delete(name);scope.tentative.delete(name)}
 }
}
function unwrapInlineBody(body,language){
 let text=String(body||'').trim();
 text=text.replace(/^\{\s*/,'').replace(/\}\s*$/,'').replace(/\bend\s*$/,'').replace(/;\s*$/,'').trim();
 text=text.replace(/^(?:return|yield|await)\s+/,'').trim();
 const call=text.match(/^(?:console\.(?:log|info|warn|error|debug)|print)\s*\(/);
 if(call){
  const end=callEnd(text);
  if(end>call[0].length){
   const closed=text.slice(0,end).trim().endsWith(')');
   text=text.slice(call[0].length,closed?end-1:end).trim();
  }
 }
 const puts=text.match(/^(?:p|puts|print)\s+(.+)$/);
 if(puts)text=puts[1].trim();
 const putsCall=text.match(/^(?:p|puts|print)\s*\(/);
 if(putsCall){
  const end=callEnd(text);
  if(end>putsCall[0].length){
   const closed=text.slice(0,end).trim().endsWith(')');
   text=text.slice(putsCall[0].length,closed?end-1:end).trim();
  }
 }
 return text;
}
// A one-line block has no separate body line for inferVariables to scan. When
// the caret sits in `words.each { |word| puts word.upcase }` or a JS callback,
// bind that block's parameters for the body expression under the caret.
function inlineBlockContext(line,vars,language){
 const header=previousChainLine(line);
 const parameters=blockParameters(header,vars,language);
 if(!parameters)return null;
 if(language==='ruby'||language==='crystal'){
  const open=header.search(/\{|\bdo\b/);
  if(open<0)return null;
  const first=header.indexOf('|',open),second=header.indexOf('|',first+1);
  if(first<0||second<0)return null;
  return {parameters,body:header.slice(second+1)};
 }
 if(language==='javascript'){
  const arrow=header.indexOf('=>');
  if(arrow<0)return null;
  return {parameters,body:header.slice(arrow+2)};
 }
 if(language==='python'){
  const colon=header.indexOf(':');
  if(colon<0)return null;
  return {parameters,body:header.slice(colon+1)};
 }
 return null;
}
function inferInlineExpression(line,vars,language,depth=0){
 if(depth>8)return null;
 const inline=inlineBlockContext(line,vars,language);
 if(inline){
  const scope=cloneInferenceScope(vars);
  bindScopeParameters(scope,inline.parameters);
  // A one-line block can itself contain a callback. Recurse into the inner
  // body before treating the outer body as a plain expression.
  const nested=inferInlineExpression(inline.body,scope,language,depth+1);
  if(nested)return nested;
  return null;
 }
 const expression=unwrapInlineBody(line,language);
 const result=expression?inferExpression(expression,vars,language):null;
 return result&&!result.unknown?result:null;
}
export function inferCurrent(source,caret,language){
 const cache=memoFor('current',source);
 const memoKey=`${language}\u0000${caret}`;
 if(cache.has(memoKey)){const hit=cache.get(memoKey);return hit&&typeof hit==='object'?{...hit}:hit;}
 const result=computeInferCurrent(source,caret,language);
 cache.set(memoKey,result&&typeof result==='object'?{...result}:result);
 return result;
}
function computeInferCurrent(source,caret,language){
 const before=source.slice(0,caret);let start=0,quote='',escaped=false;
 for(let i=0;i<before.length;i++){
  const char=before[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"){quote=char;continue}
  if(char==='\n'||char===';'||((language==='rust'||language==='cpp')&&(char==='{'||char==='}')))start=i+1;
 }
 const line=before.slice(start),previous=before.slice(0,start);
 if(language==='rust'){
  const typed=line.match(/^\s*let\s+(?:mut\s+)?([A-Za-z_]\w*)\s*:\s*(&\s*'?[A-Za-z_]*\s*str|&\s*\[[^\]]*\]|\w+)/);
  if(typed)return {type:rustTypeName(typed[2]),label:typed[1],known:typed[1],uncertain:false,unknown:false};
 }
 if(language==='java'||language==='csharp'){
  const array=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s*\[\s*\]\s*([A-Za-z_]\w*)\b/);
  if(array)return {type:'Array',label:array[1],known:array[1],uncertain:false,unknown:false};
  const typed=line.match(/^\s*(?:final\s+)?(?:std::)?(string|String|int|double|float|bool|boolean|List|Map|Set|Dictionary|HashSet)(?:<[^;=]+?>)?\s+([A-Za-z_]\w*)\b/);
  if(typed)return {type:typed[1]==='string'?'String':typed[1],label:typed[2],known:typed[2],uncertain:false,unknown:false};
 }
 if(language==='go'){
  const short=line.match(/^\s*([A-Za-z_]\w*)\s*:=\s*(.*)$/);
  if(short){const result=inferExpression(short[2],inferVariables(previous,undefined,language),language);return result?{...result,label:short[1]+(result.known?` = ${result.known}`:'')}:null}
 }
 if(language==='cpp'){
  const typed=line.match(/^\s*(?:const\s+)?(?:std::)?(string|vector\s*<[^>]+>)\s+([A-Za-z_]\w*)\b/);
  if(typed)return {type:typed[1]==='string'?'CppString':'CppVector',label:typed[2],known:typed[2],uncertain:false,unknown:false};
 }
 const vars=inferVariables(previous,undefined,language);
 const statement=line.replace(/^\s*(?:return|yield|await)\s+/,'');
 const inline=inlineBlockContext(statement,vars,language);
 if(inline){
  const result=inferInlineExpression(statement,vars,language);
  // If the inline body is still incomplete, do not fall through and describe
  // the outer receiver as if it were the value under the caret.
  return result?{...result,label:result.known}:null;
 }
 const assignment=statement.match(/^\s*(?:(?:let|const|var|auto)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*(?::\s*[^=]+)?\s*=(?!=)\s*(.*)$/);
 if(assignment){const result=inferExpression(assignment[2],vars,language);return result?{...result,label:assignment[1]+(result.known?` = ${result.known}`:'')}:null}
 const wrappers={
  ruby:/^\s*(?:p|puts|print)\s+(.+)$/,
  python:/^\s*print\s*\((.*)$/,
  javascript:/^\s*console\.(?:log|info|warn|error|debug)\s*\((.*)$/,
  java:/^\s*System\.out\.print(?:ln)?\s*\((.*)$/,
  csharp:/^\s*(?:System\.)?Console\.Write(?:Line)?\s*\((.*)$/,
  go:/^\s*fmt\.(?:Print|Println|Sprintln)\s*\((.*)$/,
 };
 const wrapped=wrappers[language]?.exec(statement)?.[1];
 let expression=wrapped!==undefined?wrapped.trim():statement;
 if(wrapped!==undefined&&expression.endsWith(')'))expression=expression.slice(0,-1).trim();
 const result=inferExpression(expression,vars,language);
 return result?{...result,label:result.known}:null;
}
