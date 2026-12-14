import {runLocalProgram} from '../local-execution.js';

// Compile only the generated Rust projection. Validate scalar inputs before
// writing the harness and map generated line numbers back to the active view.
export async function verifyRust(locked,values,signal){
  if(!Array.isArray(values)||values.length>1024||!values.every(n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483647))throw Error('Use a list of up to 1,024 signed 32-bit integers.');
  const rust=locked.rust;
  const source=rust.code+'\nfn main(){ println!("{:?}",solve(&['+values.join(',')+'])); }';
  const result=await runLocalProgram('rust',source,{signal});
  if(!result)return null;
  if(!result.ok){
    const message=result.stderr||result.error||'Rust compilation failed.';
    const line=Number(message.match(/\.rs:(\d+):/)?.[1]);
    const failure=Error(message);
    failure.line=rust.mapping.find(m=>m.line===line)?.source;
    throw failure;
  }
  const match=result.output?.trim().match(/^Some\((-?\d+)\)$/);
  if(!match)throw Error('The generated Rust program returned no integer. Check the arithmetic bounds.');
  return Number(match[1]);
}
