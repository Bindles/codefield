let methodInfoPromise=null;
let methodInfoLookup=null;

export function loadMethodInfo(){
  return methodInfoPromise ??= import('./method-info.js')
    .then(module=>{
      methodInfoLookup=module.methodInfo;
      return methodInfoLookup;
    })
    .catch(error=>{
      methodInfoPromise=null;
      methodInfoLookup=null;
      throw error;
    });
}

export function loadedMethodInfo(){
  return methodInfoLookup;
}
