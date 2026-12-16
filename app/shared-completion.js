import {prefixOperations} from './prefix-operations.js';
import {goOperations, goModules} from './go-explorer.js';
import {elixirModuleMembers, elixirOperations} from './elixir-operations.js';
import {cOperations} from './c-operations.js';
import {inferContext,inferExpression} from '../src/inference.js';
import {javascriptCompletion,jsMethods} from './js-methods.js';
import {rustMethods} from './rust-methods.js';
import {cppMethods} from './cpp-methods.js';
import {content} from './content.js';
import {rubyMethods} from './ruby-catalog.js';
import {pythonMethods,pythonGuide} from './python-methods.js';
import {pythonDocs} from './python-catalog.js';
import {csharpMethods,csharpProperties,csharpTypeAliases} from './csharp-methods.js';
import {javaMethods,javaTypeAliases} from './java-methods.js';
import {crystalMethods,crystalTypeAliases} from './crystal-methods.js';
import {createBoundedCache} from './search-cache.js';
import {compareText} from './search-text.js';

const operationNames = operations => [...new Set(operations.map(item => item.label))];
const cNames = type => operationNames(cOperations(type, 'value'));
const elixirNames = type => operationNames(elixirOperations(type, 'value'));
const goNames = type => [...new Set(goOperations(type, 'value')
  .map(item => item.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/))
  .filter(Boolean)
  .map(match => match[1]))];

// Languages whose methods come from local catalogues instead of a runtime.
const memberNames = {
  c: {String:cNames('String'),Array:cNames('Array'),int:cNames('int'),double:cNames('double'),float:cNames('float'),long:cNames('long'),size_t:cNames('size_t'),Character:cNames('Character'),bool:cNames('bool')},
  ruby: {
    String: ['bytes','bytesize','capitalize','chars','chomp','chop','count','delete','downcase','each_char','empty?','end_with?','gsub','include?','index','length','lines','ljust','match?','next','ord','reverse','rindex','scan','size','slice','split','start_with?','strip','sub','succ','to_f','to_i','to_s','to_sym','upcase'],
    Array: ['all?','any?','count','each','each_cons','each_with_index','each_with_object','empty?','filter','find','first','flatten','group_by','include?','join','last','length','map','max','min','none?','pop','push','reduce','reject','reverse','select','size','sort','sum','tally','take','uniq','zip'],
    Hash: ['all?','any?','count','default','delete','dig','each','empty?','fetch','group_by','has_key?','include?','key?','keys','map','merge','select','size','sort_by','to_a','transform_keys','transform_values','values'],
    Set: ['add','add?','clear','delete','delete?','difference','disjoint?','each','empty?','include?','intersection','member?','merge','size','subset?','subtract','superset?','to_a','to_set','union'],
    Integer: ['abs','bit_length','ceil','clamp','coerce','digits','div','divmod','downto','even?','fdiv','floor','gcd','integer?','lcm','modulo','negative?','next','odd?','positive?','pow','pred','remainder','round','succ','times','to_f','to_i','to_s','truncate','upto','zero?'],
    Float: ['abs','ceil','coerce','divmod','finite?','floor','infinite?','modulo','nan?','negative?','positive?','round','to_f','to_i','to_s','truncate','zero?']
  },
  go: {string:goNames('string'),Array:goNames('Array'),'[]string':goNames('[]string'),'[]int':goNames('[]int'),'[]float64':goNames('[]float64'),'[]byte':goNames('[]byte'),'map[string]int':goNames('map[string]int'),int:goNames('int'),float64:goNames('float64'),uint64:goNames('uint64')},
  elixir: {String:elixirNames('String'),List:elixirNames('List'),Array:elixirNames('Array'),Range:elixirNames('Range'),Map:elixirNames('Map'),MapSet:elixirNames('MapSet'),Integer:elixirNames('Integer'),Float:elixirNames('Float'),Boolean:elixirNames('Boolean'),Tuple:elixirNames('Tuple')}
};
const catalogs = {
  rust: rustMethods,
  cpp: cppMethods,
  python: pythonMethods,
  csharp: csharpMethods,
  java: javaMethods,
  crystal: crystalMethods,
  ...memberNames
};
const typeAliases = {csharp:csharpTypeAliases,java:javaTypeAliases,crystal:crystalTypeAliases,rust:{str:'&str'}};
const properties = {csharp:csharpProperties};
// Static helpers are not callable on an instance, so they stay out of dot
// completion and the instance-method index. They remain documented in the
// language guide and the official reference.
const staticMembers = {
  csharp: {
    Array: new Set(['BinarySearch', 'Copy', 'IndexOf', 'LastIndexOf', 'Reverse', 'Sort']),
    String: new Set(['Join']),
    Integer: new Set(['TryParse']),
    Double: new Set(['IsInfinity', 'IsNaN', 'TryParse']),
    Boolean: new Set(['TryParse'])
  },
  java: {
    Integer: new Set(['compare', 'parseInt', 'valueOf']),
    Double: new Set(['compare', 'parseDouble', 'valueOf']),
    Boolean: new Set(['compare', 'parseBoolean', 'valueOf'])
  },
  rust: {
    usize: new Set(['abs', 'is_negative']),
    u8: new Set(['abs', 'is_negative']),
    u16: new Set(['abs', 'is_negative']),
    u32: new Set(['abs', 'is_negative']),
    u64: new Set(['abs', 'is_negative'])
  }
};
// Python calls its list/dict types `list`/`dict` in the documentation.
const docOwners = {
  python: {String:['String','str'],Array:['Array','list'],Hash:['Hash','dict'],Set:['Set']},
  rust: {String:['String','str','&str'],Vec:['Vec','Array']},
  ruby: {String:['String'],Array:['Array'],Hash:['Hash']}
};
const genericNames = {string:'String',array:'Array',list:'List',hash:'Hash',map:'Map',dict:'Dictionary',integer:'Integer',int:'Integer',float:'Float',double:'Double',boolean:'Boolean',number:'Number',object:'Object'};
const memberCache = createBoundedCache(256);
const instanceCache = createBoundedCache(256);
const unknownDocsCache = new Map();
const unknownCandidateCache = new Map();

function catalogKeyFor(language,type){
  const map = catalogs[language] || {};
  const alias = typeAliases[language] || {};
  if (alias[type]) return alias[type];
  if (map[type]) return type;
  return genericNames[type] || type;
}

/** Alphabetical method order used by the explorer and completion list. */
export function sortMethodNames(names) {
  return [...names].filter(Boolean).sort(compareText);
}

/**
 * The complete local member list for a type. This is the single source used by
 * both the editor's suggestions and the playground's method explorer.
 */
export function memberMethods(language, type, {docs=true} = {}) {
  if (!type) return [];
  const cacheKey = `${language}\u0000${type}\u0000${docs ? 'docs' : 'plain'}`;
  const cached = memberCache.get(cacheKey);
  if (cached) return cached;
  const map = catalogs[language] || {};
  const key = catalogKeyFor(language, type);
  const names = new Set(map[key] || []);
  if (language === 'rust' && key === 'String') for (const name of map['&str'] || []) names.add(name);
  if (language === 'rust' && key === 'Vec') for (const name of map.Array || []) names.add(name);
  for (const name of properties[language]?.[key] || []) names.add(name);
  if (language === 'javascript') for (const entry of jsMethods[key] || []) names.add(entry.name);
  if (docs) {
    const owners = docOwners[language]?.[key] || [key];
    for (const doc of content[language]?.docs || []) {
      if (doc.static) continue;
      const owner = doc.name.split(/[.#]/)[0];
      if (!owners.includes(owner)) continue;
      const name = doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,'');
      if (name) names.add(name);
    }
  }
  const ordered = sortMethodNames([...names]);
  memberCache.set(cacheKey, ordered);
  return ordered;
}

/** Members that are callable on an instance, excluding static helpers. */
export function instanceMembers(language, type, options = {}) {
  const cacheKey = `${language}\u0000${type}\u0000${options?.docs === false ? 'plain' : 'docs'}`;
  const cached = instanceCache.get(cacheKey);
  if (cached) return cached;
  const key = catalogKeyFor(language, type);
  const hidden = staticMembers[language]?.[key];
  const members = memberMethods(language, type, options).filter(name => !hidden?.has(name));
  instanceCache.set(cacheKey, members);
  return members;
}

const callLanguages = new Set(['rust', 'cpp', 'csharp', 'java', 'python', 'javascript']);
const noArgMethods = new Set(['as_bytes','as_mut_str','as_slice','as_str','back','begin','bytes','c_str','capacity','chars','clear','clone','count','empty','end','enumerate','first','front','is_ascii','is_empty','iter','iter_mut','last','len','length','lines','next','pop','pop_back','reverse','rev','size','sort','shift','entries','valueOf','to_lowercase','to_owned','to_string','to_uppercase','trim','trim_end','trim_start','upper','lower','strip','lstrip','rstrip','capitalize','title','swapcase','casefold','isdigit','isalpha','isalnum','isspace','islower','isupper','keys','values','items','copy','popitem','toString','getClass','hashCode','toUpperCase','toLowerCase','ToUpper','ToLower','ToUpperInvariant','ToLowerInvariant','Trim','TrimStart','TrimEnd','ToCharArray','toCharArray','isBlank','isEmpty']);

/**
 * How a member should be inserted for this language. C#/Java need `()` for
 * methods, while C# properties and Java's array `length` field stay bare.
 */
export function methodInsert(language, type, label) {
  if (!callLanguages.has(language)) return null;
  const key = catalogKeyFor(language, type);
  if (language === 'csharp' && (csharpProperties[key] || []).includes(label)) return null;
  if (language === 'java' && key === 'Array' && label === 'length') return null;
  if (language === 'javascript' && ((key === 'String' || key === 'Array') && label === 'length' || (key === 'Set' || key === 'Map') && label === 'size')) return null;
  return { insert: `${label}()`, cursorOffset: label.length + (noArgMethods.has(label) ? 2 : 1) };
}

function resolveContext(language,source,caret,context,bindings) {
  const inferred=inferContext(source,caret,language,context.receiver,context.chain,bindings);
  if (inferred && !inferred.unknown) return inferred;
  if (!bindings[context.receiver]) return inferred;
  const expression=context.receiver+(context.chain || []).map(name=>name.startsWith('[')?name:'.'+name).join('');
  return inferExpression(expression,new Map(Object.entries(bindings)),language);
}

export function sharedCompletion(language, source, caret, context, bindings = {}) {
  const modules={go:goModules,elixir:elixirModuleMembers};
  if(modules[language]?.[context.receiver]){
    const parens=!/^[ \t]*\(/.test(source.slice(caret));
    return modules[language][context.receiver].filter(name=>name.startsWith(context.prefix||'')).map(label=>({label,insert:label+(parens?'()':''),cursorOffset:label.length+(parens?1:0),detail:context.receiver+' function',receiverType:context.receiver}));
  }

  const inferred = resolveContext(language,source,caret,context,bindings);
  const type = inferred?.type || bindings[context.receiver];
  if (!type || inferred?.unknown) {
    let docs=unknownDocsCache.get(language);
    if(!docs){
      docs=(content[language]?.docs || []).filter(doc=>{
        const parts=doc.name.split(/[.#]/);
        return !(parts.length>1 && staticMembers[language]?.[parts.at(-2)]?.has(parts.at(-1)));
      });
      unknownDocsCache.set(language,docs);
    }
    if(['c','go','elixir'].includes(language)){
      const receiver=context.receiver||'value';
      const suggestions=docs.map(doc=>{
        const full=doc.name.replace(/\(\)$/,'');
        const parts=full.split(/[.#]/);
        const label=parts.at(-1);
        return {label,insert:(parts.length>1?parts[0]+'.'+label:label)+'('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'};
      });
      if(language==='go')suggestions.push({label:'len',insert:'len('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'},{label:'Println',insert:'fmt.Println('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      if(language==='elixir')suggestions.push({label:'inspect',insert:'IO.inspect('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'},{label:'puts',insert:'IO.puts('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      if(language==='c')suggestions.push({label:'sizeof',insert:'sizeof('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      return [...new Map(suggestions.filter(item=>item.label && item.label.startsWith(context.prefix||'')).map(item=>[item.label,item])).values()];
    }
    let candidates=unknownCandidateCache.get(language);
    if(!candidates){
      const names=new Set(docs.map(doc=>doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,'')));
      if(language==='ruby')for(const name of ['keys','values','fetch','key?','has_key?','merge','delete','each','map','select','size','empty?','include?','push','chars','split','tally'])names.add(name);
      const docFor=new Map(docs.map(doc=>[doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,''),doc]));
      candidates=[...names].filter(Boolean).sort().map(label=>{
        const owner=docFor.get(label)?.name.split(/[.#]/).at(-2) || '';
        const call=methodInsert(language,owner,label);
        return {label,insert:call?.insert || label,cursorOffset:call?.cursorOffset};
      });
      unknownCandidateCache.set(language,candidates);
    }
    return candidates.filter(item=>item.label.startsWith(context.prefix || '')).map(item=>({
      ...item,
      detail:'Reference suggestion · receiver type unknown'
    }));
  }
  const prefixCalls=(context.chain || []).length ? [] : prefixOperations(language,type,context.receiver).filter(item=>item.label.toLowerCase().startsWith((context.prefix || '').toLowerCase())).map(item=>({label:item.label,insert:item.code,replaceReceiver:true,detail:item.description?item.code+' · '+item.description:item.code+' · function',receiverType:type}));
  if(language==='javascript'){
    const items=[...prefixCalls,...javascriptCompletion({...context,source,caret,bindings})];
    // Collection methods already cover keys/values/entries. Keep those instead
    // of showing a second, unrelated Object.* conversion with the same label.
    return [...new Map(items.map(item=>[item.label,item])).values()];
  }
  if(language==='go' && !(context.chain || []).length){
    for(const operation of goOperations(type,context.receiver)){
      const match=operation.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/);
      if(match && match[1].toLowerCase().startsWith((context.prefix || '').toLowerCase()))
        prefixCalls.push({label:match[1],insert:operation.code,replaceReceiver:true,detail:operation.code+' · '+operation.description,receiverType:type});
    }
  }
    if(language==='elixir' || language==='go') return [...new Map(prefixCalls.map(item=>[item.insert,item])).values()];
  // C functions are always calls; never offer their bare names.
  if(language==='c') return [...new Map(prefixCalls.map(item=>[item.label,item])).values()];
  const names = new Set(instanceMembers(language,type));
  if(language==='ruby' && type==='Hash')for(const name of ['keys','values','fetch','key?','has_key?','merge','delete','each','map','select','size','empty?','include?','default','default='])names.add(name);
  if (language==='ruby' && type==='Set') for(const name of ['add','add?','include?','member?','delete','delete?','merge','subtract','union','intersection','difference','to_a','to_set','size','empty?','each','clear']) names.add(name);
  if (language==='ruby' && ['Array','Hash','Set'].includes(type)) for(const name of ['tally','map','select','filter','find','count','each','reduce','group_by','any?','all?','none?']) names.add(name);
  const items=[...prefixCalls,...[...names].filter(name=>name.startsWith(context.prefix || '')).sort().map(label=>{
    const call=methodInsert(language,type,label);
    return {label,insert:call?.insert || label,cursorOffset:call?.cursorOffset,detail:language==='python'?pythonGuide(label,type).description:type+' method',receiverType:type};
  })];
  return [...new Map(items.map(item=>[item.label,item])).values()];
}

export async function completeWithRuntime(language,source,caret,context,bindings={}) {
  const fallback=sharedCompletion(language,source,caret,context,bindings);
  if(language==='python'){
    const inferred=resolveContext(language,source,caret,context,bindings);
    const type=inferred?.type || bindings[context.receiver];
    if(!type || inferred?.unknown)return fallback;
    try{
      const docs=await Promise.race([pythonDocs(type),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]);
      if(!docs)return fallback;
      return [...fallback.filter(item=>item.replaceReceiver),...Object.keys(docs).filter(name=>name.startsWith(context.prefix || '')).sort().map(label=>{
        const call=methodInsert('python',type,label);
        return {label,insert:call?.insert || label,cursorOffset:call?.cursorOffset,detail:docs[label].split('\n')[0] || type+' method',receiverType:type};
      })];
    }catch{return fallback;}
  }
  if(language!=='ruby') return fallback;
  const inferred=resolveContext(language,source,caret,context,bindings);
  const type=inferred?.type || bindings[context.receiver];
  if(!type || inferred?.unknown) return fallback;
  try {
    const names=await Promise.race([rubyMethods(type),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]);
    if(!names) return fallback;
    return [...fallback.filter(item=>item.replaceReceiver),...names.filter(name=>name.startsWith(context.prefix || '')).map(label=>({label,insert:label,detail:type+' method',receiverType:type}))];
  } catch { return fallback; }
}
