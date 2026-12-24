import{b as B}from"./route-chunk-QZLCOSGY.js";import{a as q}from"./route-chunk-HK3IG34S.js";var L="codefield-problem-forge",O=1,G=/^[a-z][a-z0-9-]*$/,P=new Set(["beginner","intermediate","advanced"]),N=2e5;function i(a){throw new TypeError(a)}function H(a){return!!a&&typeof a=="object"&&!Array.isArray(a)}function h(a,e){return H(a)||i(e+" must be an object"),a}function s(a,e,{required:n=!0,max:r=N}={}){if(a==null||a==="")return n&&i(e+" is required"),"";typeof a!="string"&&i(e+" must be a string");let t=a.trim();return n&&!t&&i(e+" is required"),t.length>r&&i(e+" must be at most "+r+" characters"),t}function C(a,e){return a==null?[]:(Array.isArray(a)||i(e+" must be an array"),a)}function y(a,e,{required:n=!1,max:r=200}={}){let t=C(a,e).map((o,d)=>s(o,e+"["+d+"]",{max:r}));return n&&!t.length&&i(e+" needs at least one entry"),t}function U(a,e,{min:n=1,max:r=600,fallback:t}={}){if(a==null||a===""){if(t!==void 0)return t;i(e+" is required")}let o=Number(a);return Number.isInteger(o)||i(e+" must be an integer"),(o<n||o>r)&&i(e+" must be between "+n+" and "+r),o}function f(a,e){let n=s(a,e,{max:80});return G.test(n)||i(e+' must be a lowercase slug such as "keeper-lamp"'),n}function D(a,e){let n=a;return typeof n=="string"&&/^[A-Za-z]$/.test(n)&&(n=n.toUpperCase().charCodeAt(0)-65),(!Number.isInteger(n)||n<0||n>=e.length)&&i("lesson.quiz.answer must point at one of the quiz options"),n}function K(a,e){let n=h(a,"lesson"),r=y(n.objectives,"lesson.objectives",{required:!0}),t=h(n.quiz,"lesson.quiz"),o=y(t.options,"lesson.quiz.options",{required:!0});(o.length<2||o.length>6)&&i("lesson.quiz.options must contain between 2 and 6 entries"),new Set(o).size!==o.length&&i("lesson.quiz.options must not repeat");let d=h(n.retrieval,"lesson.retrieval"),l=h(n.checkpoint,"lesson.checkpoint"),w=y(l.hints,"lesson.checkpoint.hints");return{title:s(n.title??e.title,"lesson.title",{max:200}),minutes:U(n.minutes,"lesson.minutes",{min:5,max:240,fallback:15}),objectives:r,concept:s(n.concept,"lesson.concept"),worked:s(n.worked,"lesson.worked"),trace:s(n.trace,"lesson.trace"),quiz:{question:s(t.question,"lesson.quiz.question"),options:o,answer:D(t.answer,o),explain:s(t.explain,"lesson.quiz.explain")},retrieval:{prompt:s(d.prompt,"lesson.retrieval.prompt"),answer:s(d.answer,"lesson.retrieval.answer"),hint:s(d.hint,"lesson.retrieval.hint",{required:!1})},checkpoint:{prompt:s(l.prompt,"lesson.checkpoint.prompt"),starter:s(l.starter,"lesson.checkpoint.starter"),expected:s(l.expected,"lesson.checkpoint.expected"),hints:w,solution:s(l.solution,"lesson.checkpoint.solution")},transfer:s(n.transfer,"lesson.transfer")}}function _(a){let e=h(a,"guided problem"),{lesson:n,...r}=e,t=q(r);return t.solution||i("guided problem "+t.id+" needs a reference solution"),t.starter||i("guided problem "+t.id+" needs a starter"),t.explanation||i("guided problem "+t.id+" needs an explanation"),t.hints?.length||i("guided problem "+t.id+" needs at least one hint"),t.examples?.length||i("guided problem "+t.id+" needs at least one example"),t.constraints?.length||i("guided problem "+t.id+" needs at least one constraint"),{problem:t,lesson:K(n,t)}}function v(a){let e=h(a,"trail"),n=f(e.id,"trail.id"),r=s(e.title,"trail.title",{max:200}),t=s(e.summary,"trail.summary"),o=s(e.description,"trail.description"),d=f(e.language??"javascript","trail.language"),l=s(e.level??"intermediate","trail.level",{max:20});P.has(l)||i("trail.level must be beginner, intermediate, or advanced");let w=e.notesFirst!==!1,E=e.catalog===!0,F=s(e.capstone,"trail.capstone",{required:!1}),x=C(e.stages,"trail.stages");x.length||i("trail "+n+" needs at least one stage");let k=new Set,T=new Set,b=x.map((p,c)=>{let u=h(p,"trail.stages["+c+"]"),g=f(u.id,"trail.stages["+c+"].id");k.has(g)&&i('duplicate stage id "'+g+'"'),k.add(g);let W=s(u.title,"trail.stages["+c+"].title",{max:200}),R=s(u.summary,"trail.stages["+c+"].summary"),j=s(u.goal,"trail.stages["+c+"].goal"),A=h(u.problem,"trail.stages["+c+"].problem"),S=u.lesson??A.lesson;S||i("trail stage "+g+" needs a lesson");let m=_({...A,lesson:S});return T.has(m.problem.id)&&i('duplicate problem id "'+m.problem.id+'" in trail'),T.add(m.problem.id),{id:g,title:W,summary:R,goal:j,lesson:m.lesson,problem:m.problem}});return{format:L,version:O,id:n,title:r,summary:t,description:o,language:d,level:l,notesFirst:w,catalog:E,capstone:F,minutes:b.reduce((p,c)=>p+c.lesson.minutes,0),stages:b,problems:b.map(p=>p.problem)}}function I(a){let e=v(a),n=e.stages.map(r=>{let t=r.lesson;return{id:z(e.id,r.id),title:t.title,summary:r.summary,language:e.language,level:e.level,minutes:t.minutes,tags:[...new Set([...r.problem.tags||[],"Guided problem"])],objectives:[...new Set([r.goal,...t.objectives])],sections:[{type:"prose",text:t.concept},{type:"callout",tone:"note",title:"Worked example",text:t.worked},{type:"callout",tone:"note",title:"Trace it by hand",text:t.trace},{type:"quiz",...t.quiz},{type:"retrieval",...t.retrieval},{type:"callout",tone:"tip",title:"Your turn",text:t.checkpoint.prompt},{type:"callout",tone:"note",title:"Carry it forward",text:t.transfer}],checkpoint:{prompt:t.checkpoint.prompt,starter:t.checkpoint.starter,expect:{kind:"output",value:t.checkpoint.expected},hints:[...t.checkpoint.hints],solution:t.checkpoint.solution,language:e.language},problem:r.problem.id}});return{id:e.id,title:e.title,description:e.description,problems:e.problems.map(r=>({...r,language:r.language||e.language})),tutorials:n,paths:[{id:e.id,title:e.title,summary:e.summary,language:e.language,level:e.level,notesFirst:e.notesFirst,catalog:e.catalog,capstone:e.capstone,stages:e.stages.map((r,t)=>({title:"Stage "+(t+1)+" \xB7 "+r.title,summary:r.summary,goal:r.goal,tutorials:[z(e.id,r.id)],problems:[r.problem.id]}))}]}}function z(a,e){return f(a,"trail id")+"-"+f(e,"stage id")}var M=v({id:"forge-line",title:"The Forge Line",summary:"Five original problems that build one skill at a time: clamp a running state, remember the latest evidence, shrink a window, binary-search a capacity, then choose around a ring.",description:"A hands-on guided path through five original Codefield challenges. Every stage has a short mental model, a worked example, a by-hand trace, a quiz, free recall, and a runnable checkpoint before the full problem.",capstone:"Forge a sixth problem of your own: write the statement, one hand trace, the invariant, a quiz, a runnable checkpoint with its reference solution, and the transfer sentence that sends a learner into the next idea.",language:"javascript",level:"intermediate",catalog:!0,stages:[{id:"keeper-lamp",title:"Clamp before you count",summary:"Keep a running value inside its allowed range, then decide what that state means.",goal:"Write a loop whose invariant is true after every event, not just at the end.",problem:{id:"forge-keeper-lamp",title:"Keeper's Lamp",statement:"A lighthouse keeper starts the night with a lamp charge of start. Each hour, the charge changes by the next value in changes. The lamp is then clamped into the inclusive range 0 through cap. An hour counts as bright when the clamped charge is at least target. Return the number of bright hours. If changes is empty, return 0.",difficulty:"Easy",functionName:"keeperLamp",params:[{name:"changes",type:"integer[]"},{name:"start",type:"integer"},{name:"cap",type:"integer"},{name:"target",type:"integer"}],returns:{type:"integer"},tags:["Array","Simulation","State"],examples:[{input:"changes = [3, -5, 4], start = 4, cap = 6, target = 3",output:"2"},{input:"changes = [-8, 2], start = 3, cap = 5, target = 4",output:"0"}],constraints:["0 <= start <= cap <= 1,000,000","0 <= target <= cap","0 <= changes.length <= 100,000","-1,000,000 <= changes[i] <= 1,000,000"],hints:["Apply the change first, then both bounds, then decide whether the hour is bright.","A charge below zero and a charge above the cap are different failures; neither can be repaired by the next hour.","Keep one running charge instead of rebuilding the whole history."],explanation:"The clamp is part of the state transition. Clamping only after the final change measures a different machine, one whose middle hours could exceed the cap or fall below zero.",starter:`function keeperLamp(changes, start, cap, target) {
  // Write your solution here.
  return 0;
}`,solution:`function keeperLamp(changes, start, cap, target) {
  let charge = start;
  let bright = 0;
  for (const change of changes) {
    charge = Math.max(0, Math.min(cap, charge + change));
    if (charge >= target) bright += 1;
  }
  return bright;
}`,tests:[{args:[[3,-5,4],4,6,3],expected:2},{args:[[-8,2],3,5,4],expected:0},{args:[[],2,5,1],expected:0},{args:[[10],0,10,10],expected:1},{args:[[-100,100],0,10,6],expected:1}],lesson:{title:"Clamp before you count",minutes:18,objectives:["Apply a clamp inside a loop rather than after it.","Explain why the order of a change, a clamp, and a measurement matters.","Write the invariant that is true after every hour."],concept:`A running value is a promise about the next step. If the lamp charge can never be negative and can never exceed its cap, then every hour must end inside that range before the next change is applied. Clamping once at the end produces a different history: a deep withdrawal can be paid back by a later deposit that the real lamp never had.

The state transition has three parts, and their order is the whole problem: add the change, clamp the result, then ask whether the clamped result is bright. Counting before the clamp measures a value the lamp never held.`,worked:"Start at 0 with cap 5 and target 4. Add 10: the raw value is 10, the clamped value is 5, and 5 is at least 4, so the first hour is bright. Add -8: the raw value is -3, the clamped value is 0, so the hour is dark. Add 3: the clamped value is 3, also dark. The answer is 1. If you clamp only at the end, the sequence is 10, 2, 5, which would count two bright hours.",trace:"Make three columns: raw charge, clamped charge, and bright count. Start with raw = start and count = 0. For each change, write raw + change in the first column, write the clamped value in the second, and add one to the count when the second column is at least target. The count after the last row is the answer.",quiz:{question:"Why is clamping only after the final change wrong?",options:["It is slower but returns the same answer","It measures intermediate values the lamp never held, so the bright count can differ","It changes the cap but not the target","It only matters when changes is empty"],answer:1,explain:"The clamp belongs to every state transition. Removing it from the middle invents a different history and can change both the final charge and the number of bright hours."},retrieval:{prompt:"In one sentence, state the invariant that is true after every hour.",answer:"The charge is inside the inclusive range from 0 to cap, and the bright count equals the number of processed hours whose clamped charge reached target.",hint:"Say what is true about the charge before you look at the next change."},checkpoint:{prompt:"Finish clampCharge so it adds change to charge and keeps the result inside 0 through cap. The printed result should be 5.",starter:`function clampCharge(charge, change, cap) {
  // Add the change, then clamp into 0..cap.
  return charge;
}
console.log(clampCharge(3, 9, 5));`,expected:"5",hints:["Math.max(0, ...) protects the lower bound.","Math.min(cap, ...) protects the upper bound.","Apply both to charge + change before returning."],solution:`function clampCharge(charge, change, cap) {
  return Math.max(0, Math.min(cap, charge + change));
}
console.log(clampCharge(3, 9, 5));`},transfer:"The next stage keeps evidence across time instead of a single number. The loop still has an invariant, but the state is now a map from a value to the latest place it appeared."}}},{id:"echo-window",title:"Remember the latest",summary:"Use a hash map to answer whether the same value has appeared close enough behind you.",goal:"Store the information the next comparison needs, and no more.",problem:{id:"forge-echo-window",title:"Echo Window",statement:"A radio log is a list of integer call signs. A sign echoes when the same value appears at two positions whose distance is at most gap. Return true when any echo exists, and false otherwise. A position cannot echo itself. gap is nonnegative.",difficulty:"Easy",functionName:"echoWindow",params:[{name:"signals",type:"integer[]"},{name:"gap",type:"integer"}],returns:{type:"boolean"},tags:["Array","Hash Table","Sliding Window"],examples:[{input:"signals = [3, 8, 3], gap = 2",output:"true"},{input:"signals = [3, 8, 3], gap = 1",output:"false"}],constraints:["0 <= signals.length <= 100,000","-1,000,000,000 <= signals[i] <= 1,000,000,000","0 <= gap <= 1,000,000"],hints:["Only the most recent occurrence of a sign can close the shortest echo.","Check the distance before replacing the stored position.","When gap is zero, no two different positions can qualify."],explanation:"The latest occurrence dominates every earlier occurrence: if an earlier one is close enough, the latest one is even closer. One map from value to last position is therefore sufficient.",starter:`function echoWindow(signals, gap) {
  // Write your solution here.
  return false;
}`,solution:`function echoWindow(signals, gap) {
  const last = new Map();
  for (let index = 0; index < signals.length; index += 1) {
    const signal = signals[index];
    if (last.has(signal) && index - last.get(signal) <= gap) return true;
    last.set(signal, index);
  }
  return false;
}`,tests:[{args:[[3,8,3],2],expected:!0},{args:[[3,8,3],1],expected:!1},{args:[[1,2,3],2],expected:!1},{args:[[5],0],expected:!1},{args:[[4,1,4,4],2],expected:!0},{args:[[0,0],0],expected:!1}],lesson:{title:"Remember the latest",minutes:20,objectives:["Choose a map over a set when position matters.","Check an old entry before overwriting it.","Explain why only the latest occurrence is needed."],concept:`A set answers whether you have seen a value before. A map answers where. Here the where matters because the distance between two positions is part of the rule. The map should hold the most recent index for each call sign, because a recent occurrence is always at least as useful as an older one.

The update order is the subtle part. Read the old index, compare the distance, and only then write the new index. Writing first destroys exactly the evidence the comparison needs.`,worked:"For [3, 8, 3] with gap 2, the first 3 has no earlier occurrence, so store position 0. The 8 stores position 1. The final 3 is at distance 2 from position 0, which is at most gap, so return true. With gap 1, the same distance 2 is too large, so the answer is false.",trace:"Draw a table with index, sign, last position, distance, and decision. At each row, read the old position before writing the new one. If the distance is at most gap, stop and return true. If the table ends without a hit, return false.",quiz:{question:"What is the bug in storing the current index before checking the old one?",options:["The map becomes too large","The distance becomes zero, so every value appears to echo","The loop skips the first element","The gap is no longer an integer"],answer:1,explain:"If you overwrite first, the old position is gone. The current index then looks like the previous occurrence, producing a false echo at distance zero."},retrieval:{prompt:"Why is the latest occurrence enough, even though a value may have appeared many times?",answer:"For a fixed current index, the latest previous occurrence has the smallest distance. If it is too far away, every earlier occurrence is even farther, so none can qualify.",hint:"Compare distances from the current index backward."},checkpoint:{prompt:"Finish firstEchoIndex so it returns the index of the first sign that echoes within gap, or -1 when no echo exists. The printed result should be 2.",starter:`function firstEchoIndex(signals, gap) {
  const last = new Map();
  for (let index = 0; index < signals.length; index += 1) {
    // Check before storing the current position.
  }
  return -1;
}
console.log(firstEchoIndex([3, 8, 3], 2));`,expected:"2",hints:["Use last.has(signal) before last.get(signal).","Return index as soon as the distance is at most gap.","Store the current index after the check."],solution:`function firstEchoIndex(signals, gap) {
  const last = new Map();
  for (let index = 0; index < signals.length; index += 1) {
    const signal = signals[index];
    if (last.has(signal) && index - last.get(signal) <= gap) return index;
    last.set(signal, index);
  }
  return -1;
}
console.log(firstEchoIndex([3, 8, 3], 2));`},transfer:"The next stage stops asking about equality and starts asking about a total. The window still moves, but a map of counts is no longer the right state; a running sum is."}}},{id:"sunroom-span",title:"Shrink the window",summary:"Maintain a contiguous window whose total stays inside a budget.",goal:"Grow the right edge, repair the left edge, and keep the best valid width.",problem:{id:"forge-sunroom-span",title:"Sunroom Span",statement:"A sunroom records nonnegative light readings. A contiguous stretch is valid when its total light is at most budget. Return the length of the longest valid stretch. If no nonempty stretch fits, return 0.",difficulty:"Medium",functionName:"sunroomSpan",params:[{name:"light",type:"integer[]"},{name:"budget",type:"integer"}],returns:{type:"integer"},tags:["Array","Sliding Window","Prefix Sum"],examples:[{input:"light = [2, 1, 3, 2, 1], budget = 6",output:"3"},{input:"light = [4], budget = 3",output:"0"}],constraints:["0 <= light.length <= 100,000","0 <= light[i] <= 1,000,000","0 <= budget <= 1,000,000,000"],hints:["Maintain one window and its current sum.","When the sum exceeds budget, remove values from the left until it fits again.","The answer is the widest window seen after each repair."],explanation:"Because every reading is nonnegative, removing a value can only decrease the window sum. Once a window fits, extending it is the only way to improve, and shrinking it is never useful until the budget is exceeded.",starter:`function sunroomSpan(light, budget) {
  // Write your solution here.
  return 0;
}`,solution:`function sunroomSpan(light, budget) {
  let left = 0;
  let total = 0;
  let best = 0;
  for (let right = 0; right < light.length; right += 1) {
    total += light[right];
    while (total > budget) {
      total -= light[left];
      left += 1;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,tests:[{args:[[2,1,3,2,1],6],expected:3},{args:[[],5],expected:0},{args:[[0,0,0],0],expected:3},{args:[[4],3],expected:0},{args:[[1,2,3],6],expected:3},{args:[[5,1,1,1],5],expected:3}],lesson:{title:"Shrink the window",minutes:22,objectives:["Maintain a window invariant with two indices.","Explain why nonnegative readings make a single shrink pass sufficient.","Distinguish a fixed-size window from a variable-size window."],concept:`A variable-size window is a promise that everything between left and right currently satisfies the rule. Growing the right edge can break that promise. The while loop repairs it by moving the left edge until the total is small enough again.

Nonnegative readings are essential. If negative values were allowed, removing the left value could make the sum larger, and a different algorithm would be needed. Here, a failed window can only be repaired by dropping elements.`,worked:"With [2, 1, 3, 2, 1] and budget 6, grow to [2, 1, 3] with total 6. Adding the next 2 makes 8, so remove the leading 2 and get [1, 3, 2] with total 6. Adding the final 1 makes 7, so remove the leading 1 and get [3, 2, 1] with total 6. Every repaired window has length 3, so the answer is 3.",trace:"Write the left index, right index, current total, and best width. After every right-edge addition, keep removing the left value while the total is too large. Record the width only after the repair. If a single value is larger than budget, the while loop removes it and the window becomes empty.",quiz:{question:"Why is the repair a while loop rather than a single if?",options:["One removal is always enough","One removal may still leave the total above budget","The while loop makes the algorithm quadratic","The budget can change during the loop"],answer:1,explain:"A new reading can be much larger than budget. Removing one old reading may not be enough, so the left edge must keep moving until the invariant is restored."},retrieval:{prompt:"State the window invariant after the while loop finishes.",answer:"The sum of light from left through right is at most budget, and the window is the longest valid stretch ending at right after removing only as much as necessary.",hint:"Mention both the total and the position of the right edge."},checkpoint:{prompt:"Finish longestAtMost so it returns the length of the longest contiguous stretch whose sum is at most budget. The printed result should be 2.",starter:`function longestAtMost(values, budget) {
  let left = 0;
  let total = 0;
  let best = 0;
  for (let right = 0; right < values.length; right += 1) {
    // Grow, then repair while the total is too large.
  }
  return best;
}
console.log(longestAtMost([1, 2, 3], 5));`,expected:"2",hints:["Add values[right] before repairing.","Use while (total > budget), not if.","Update best after the repair."],solution:`function longestAtMost(values, budget) {
  let left = 0;
  let total = 0;
  let best = 0;
  for (let right = 0; right < values.length; right += 1) {
    total += values[right];
    while (total > budget) {
      total -= values[left];
      left += 1;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
console.log(longestAtMost([1, 2, 3], 5));`},transfer:"The next stage flips the question: instead of finding the longest window for a fixed budget, it searches for the smallest capacity that makes a fixed number of loads possible."}}},{id:"ferry-capacity",title:"Search the capacity",summary:"Turn a yes-or-no packing check into a monotone predicate, then binary-search it.",goal:"Recognise when the answer is a threshold rather than an index.",problem:{id:"forge-ferry-capacity",title:"Ferry Capacity",statement:"A ferry must carry crates in their given order using at most trips contiguous loads. Every crate travels exactly once, and a load weighs the sum of its crates. Return the smallest possible maximum load. trips is at least 1. Crates are nonnegative; an empty list has capacity 0.",difficulty:"Medium",functionName:"ferryCapacity",params:[{name:"crates",type:"integer[]"},{name:"trips",type:"integer"}],returns:{type:"integer"},tags:["Array","Binary Search","Greedy"],examples:[{input:"crates = [1, 2, 3, 4, 5], trips = 2",output:"9"},{input:"crates = [3, 2, 2, 4, 1, 4], trips = 3",output:"6"}],constraints:["0 <= crates.length <= 100,000","0 <= crates[i] <= 1,000,000,000","1 <= trips <= 100,000","The total weight fits in a JavaScript safe integer."],hints:["For a proposed capacity, fill each load greedily before starting the next one.","Feasibility is monotone: if a capacity works, every larger capacity also works.","Search between the heaviest crate and the total weight."],explanation:"The greedy check is exact because crate order is fixed and a load is contiguous. Filling the current load as much as possible cannot increase the number of loads needed: any valid first load can be replaced by the greedy first load without making the remaining suffix harder.",starter:`function ferryCapacity(crates, trips) {
  // Write your solution here.
  return 0;
}`,solution:`function ferryCapacity(crates, trips) {
  if (crates.length === 0) return 0;
  let low = 0;
  let high = 0;
  for (const crate of crates) {
    low = Math.max(low, crate);
    high += crate;
  }
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    let used = 1;
    let load = 0;
    for (const crate of crates) {
      if (load + crate > mid) {
        used += 1;
        load = 0;
      }
      load += crate;
    }
    if (used <= trips) high = mid;
    else low = mid + 1;
  }
  return low;
}`,tests:[{args:[[1,2,3,4,5],2],expected:9},{args:[[3,2,2,4,1,4],3],expected:6},{args:[[],1],expected:0},{args:[[7],3],expected:7},{args:[[0,0,0],2],expected:0},{args:[[5,5,5,5],2],expected:10}],lesson:{title:"Search the capacity",minutes:24,objectives:["Write a feasibility predicate for a proposed capacity.","Explain why the predicate is monotone.","Binary-search a numeric answer without inventing an array index."],concept:`Many optimization problems hide a yes-or-no question. Here the question is: can the crates be carried in at most trips loads when the maximum load is capacity? If the answer is yes for 9, it is yes for every capacity above 9. That monotonicity is the permission slip for binary search.

The check itself is greedy. Walk the crates once, add each crate to the current load, and start a new load when the next crate would overflow. If the number of loads is at most trips, the capacity is feasible.`,worked:"For [1, 2, 3, 4, 5] and 2 trips, capacity 8 is not feasible: the greedy loads are [1, 2, 3] = 6, [4] = 4, and [5] = 5, which takes three loads. Capacity 9 is feasible: [1, 2, 3] = 6 and [4, 5] = 9. The smallest feasible capacity is 9.",trace:"For a proposed capacity, write one row per load. Start the load total at 0. Add the next crate if it fits; otherwise close the row, start a new one, and add the crate there. Count the rows. Then ask whether the count is at most trips. Binary search only needs that boolean.",quiz:{question:"Why can binary search start at the heaviest crate rather than zero?",options:["Every capacity below the heaviest crate is infeasible because that crate cannot be split","The heaviest crate is always carried first","It makes the predicate non-monotone","The total weight is irrelevant"],answer:0,explain:"A load cannot split a crate. If the capacity is smaller than the heaviest crate, that crate cannot travel at all, so the capacity is infeasible."},retrieval:{prompt:"In one sentence, state the monotone predicate this problem searches.",answer:"A capacity is feasible when greedy contiguous loads carry every crate using at most trips loads; if a capacity is feasible, every larger capacity is feasible too.",hint:"Say what the check returns, not how the binary search moves."},checkpoint:{prompt:"Finish canCarry so it returns true when every crate fits in at most trips loads at the given capacity. The printed result should be false.",starter:`function canCarry(crates, trips, capacity) {
  let used = 1;
  let load = 0;
  for (const crate of crates) {
    // Start a new load when the crate does not fit.
  }
  return used <= trips;
}
console.log(canCarry([1, 2, 3, 4, 5], 2, 8));`,expected:"false",hints:["Compare load + crate with capacity.","Reset load to 0 after starting a new load.","Add crate after the possible reset."],solution:`function canCarry(crates, trips, capacity) {
  let used = 1;
  let load = 0;
  for (const crate of crates) {
    if (load + crate > capacity) {
      used += 1;
      load = 0;
    }
    load += crate;
  }
  return used <= trips;
}
console.log(canCarry([1, 2, 3, 4, 5], 2, 8));`},transfer:"The final stage returns to a sequence of choices, but adds a circle. The lesson is to split one hard case into two easier cases without losing an option."}}},{id:"ring-beacon",title:"Choose around the ring",summary:"Solve a linear dynamic program, then handle a circular constraint by considering two cases.",goal:"Keep two candidate futures and combine them without revisiting every subset.",problem:{id:"forge-ring-beacon",title:"Ring Beacon",statement:"Beacons stand on a ring. Each beacon has a nonnegative power value. You may activate any set of beacons, but two adjacent beacons on the ring cannot both be active. Return the maximum total power you can activate. For one beacon, return its power. For no beacons, return 0.",difficulty:"Hard",functionName:"ringBeacon",params:[{name:"power",type:"integer[]"}],returns:{type:"integer"},tags:["Array","Dynamic Programming","Ring"],examples:[{input:"power = [4, 7, 4, 9]",output:"16"},{input:"power = [2, 7, 9, 3, 1]",output:"11"}],constraints:["0 <= power.length <= 100,000","0 <= power[i] <= 1,000,000,000","The answer fits in a JavaScript safe integer."],hints:["First solve the same problem on a line.","On a ring, the first and last beacons cannot both be active.","Solve the line that excludes the last beacon and the line that excludes the first; take the better result."],explanation:"The linear recurrence has two choices at each beacon: skip it, or take it plus the best result from two positions back. The ring adds one forbidden pair, first and last, so the optimum is either a line without the last or a line without the first.",starter:`function ringBeacon(power) {
  // Write your solution here.
  return 0;
}`,solution:`function ringBeacon(power) {
  if (power.length === 0) return 0;
  if (power.length === 1) return power[0];
  const bestLine = (start, end) => {
    let twoBack = 0;
    let oneBack = 0;
    for (let index = start; index < end; index += 1) {
      const take = twoBack + power[index];
      const next = Math.max(oneBack, take);
      twoBack = oneBack;
      oneBack = next;
    }
    return oneBack;
  };
  return Math.max(bestLine(0, power.length - 1), bestLine(1, power.length));
}`,tests:[{args:[[4,7,4,9]],expected:16},{args:[[2,7,9,3,1]],expected:11},{args:[[5]],expected:5},{args:[[]],expected:0},{args:[[1,2]],expected:2},{args:[[2,1,1,2]],expected:3},{args:[[4,7,4]],expected:7}],lesson:{title:"Choose around the ring",minutes:26,objectives:["Write the skip-or-take recurrence for a line.","Explain why two rolling values are enough.","Reduce a circular constraint to two linear cases."],concept:`A dynamic program is a promise that you have already summarized every future you need. On a line, after processing a prefix, the only useful facts are the best total that ends before the previous beacon and the best total that ends before the current one. The current choice is either skip it or take it plus the value from two steps back.

The ring breaks the summary in one place: the first and last beacons are adjacent, so they cannot both be active. Instead of adding that rule to every state, solve two lines. One excludes the last beacon; the other excludes the first. Every legal ring choice belongs to at least one of those lines, so the larger line answer is the ring answer.`,worked:"For [4, 7, 4, 9] on a ring, exclude the last 9 and solve [4, 7, 4] on a line: take 4 + 4 = 8. Exclude the first 4 and solve [7, 4, 9]: take 7 + 9 = 16. The better case is 16, and it is legal because beacons 1 and 3 are not adjacent on the ring.",trace:"For a line, keep skip and take totals. At each value, the new best is max(previous best, two-back best + value). Write both totals before overwriting either. For the ring, run that trace on indices 0 through n-2, then on indices 1 through n-1. The larger final total is the answer.",quiz:{question:"Why does the ring require two line passes instead of one wrap-around pass?",options:["The two passes sort the beacons","The first and last beacons cannot both be chosen, so excluding either one covers every legal choice","A ring always has an even number of beacons","The second pass removes negative values"],answer:1,explain:"Every legal ring selection omits at least one of the two endpoints. Solving the line without the last and the line without the first therefore covers every legal selection."},retrieval:{prompt:"State the linear recurrence in words, including the two choices.",answer:"At each beacon the best total is either the previous best without this beacon, or this beacon power plus the best total from at least two positions earlier.",hint:"Say skip and take, then name the earlier state that take needs."},checkpoint:{prompt:"Finish linearBeacon so it returns the best total on a line where adjacent beacons cannot both be active. The printed result should be 16.",starter:`function linearBeacon(power) {
  let twoBack = 0;
  let oneBack = 0;
  for (const value of power) {
    // Compute the new best before overwriting either saved total.
  }
  return oneBack;
}
console.log(linearBeacon([4, 7, 4, 9]));`,expected:"16",hints:["take = twoBack + value.","next = Math.max(oneBack, take).","Shift twoBack = oneBack and oneBack = next after computing next."],solution:`function linearBeacon(power) {
  let twoBack = 0;
  let oneBack = 0;
  for (const value of power) {
    const take = twoBack + value;
    const next = Math.max(oneBack, take);
    twoBack = oneBack;
    oneBack = next;
  }
  return oneBack;
}
console.log(linearBeacon([4, 7, 4, 9]));`},transfer:"You now have a reusable route: name the state, keep only the evidence the next step needs, preserve an invariant, and reduce a hard case to one you already solved. That route is the real path."}}}]}),Z=B(I(M)),Q=M.problems;export{M as a,Z as b,Q as c};
