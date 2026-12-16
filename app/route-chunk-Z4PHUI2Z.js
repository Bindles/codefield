import"./route-chunk-UGI44BVU.js";var S={"two-sum":{prompt:"Compare a one-pass lookup with sorting and two pointers. The second one is faster asymptotically than a pair scan but slower than the map.",approaches:[{name:"One-pass hash map",time:"O(n)",space:"O(n)",invariant:"Before index i is stored, the map contains every earlier value and its index, so a partner lookup only ever points backwards.",code:`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const partner = target - nums[i];
    if (seen.has(partner)) return [seen.get(partner), i];
    seen.set(nums[i], i);
  }
  return [];
}`},{name:"Sort, then two pointers",time:"O(n log n)",space:"O(n)",invariant:"On sorted values, a sum that is too small can only improve by moving the left pointer; a sum that is too large can only improve by moving the right one.",code:`function twoSum(nums, target) {
  const rows = nums.map((value, index) => [value, index])
    .sort((a, b) => a[0] - b[0]);
  let left = 0;
  let right = rows.length - 1;
  while (left < right) {
    const sum = rows[left][0] + rows[right][0];
    if (sum === target) {
      return [rows[left][1], rows[right][1]].sort((a, b) => a - b);
    }
    if (sum < target) left += 1;
    else right -= 1;
  }
  return [];
}`}]},"valid-parentheses":{prompt:"Both approaches must handle nesting, not just counts. One uses a stack; the other repeatedly removes adjacent pairs.",approaches:[{name:"Stack of open brackets",time:"O(n)",space:"O(n)",invariant:"The top of the stack is always the most recent unmatched opening bracket, so a closing bracket must match exactly that character.",code:`function isValid(s) {
  const pairs = {')': '(', ']': '[', '}': '{'};
  const open = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') open.push(ch);
    else if (open.pop() !== pairs[ch]) return false;
  }
  return open.length === 0;
}`},{name:"Repeated pair reduction",time:"O(n\xB2)",space:"O(n)",invariant:"A valid string still becomes empty after every adjacent matching pair is removed. Removing a pair cannot create a new mismatch elsewhere.",code:`function isValid(s) {
  let previous;
  do {
    previous = s;
    s = s.replace('()', '').replace('{}', '').replace('[]', '');
  } while (s !== previous);
  return s.length === 0;
}`}]},"contains-duplicate":{prompt:"The set answers the question in one pass. Sorting answers it by putting equal values next to each other.",approaches:[{name:"Seen set",time:"O(n)",space:"O(n)",invariant:"After processing index i, the set contains exactly the values in nums[0..i]. A repeated insert means the answer is yes.",code:`function containsDuplicate(nums) {
  const seen = new Set();
  for (const value of nums) {
    if (seen.has(value)) return true;
    seen.add(value);
  }
  return false;
}`},{name:"Sort, then compare neighbours",time:"O(n log n)",space:"O(1) to O(n)",invariant:"In sorted order, equal values must be adjacent. One pass over neighbours is enough.",code:`function containsDuplicate(nums) {
  nums.sort((a, b) => a - b);
  for (let i = 1; i < nums.length; i += 1) {
    if (nums[i] === nums[i - 1]) return true;
  }
  return false;
}`}]},"best-time-to-buy-and-sell-stock":{prompt:"One version remembers the cheapest price; the other carries a hold/cash state. They encode the same decision differently.",approaches:[{name:"Cheapest price so far",time:"O(n)",space:"O(1)",invariant:"At each day, best is the largest profit from a buy on an earlier day. The minimum is updated only with days already seen.",code:`function maxProfit(prices) {
  let cheapest = Infinity;
  let best = 0;
  for (const price of prices) {
    cheapest = Math.min(cheapest, price);
    best = Math.max(best, price - cheapest);
  }
  return best;
}`},{name:"Hold and cash states",time:"O(n)",space:"O(1)",invariant:"hold is the best balance after buying one share; cash is the best balance after selling. A sale must follow a purchase, so the two states cannot collapse.",code:`function maxProfit(prices) {
  let hold = -Infinity;
  let cash = 0;
  for (const price of prices) {
    hold = Math.max(hold, -price);
    cash = Math.max(cash, hold + price);
  }
  return cash;
}`}]},"valid-anagram":{prompt:"Sorting compares canonical forms. Counting compares the same frequency table without mutating or reordering the inputs.",approaches:[{name:"Shared frequency table",time:"O(n)",space:"O(k)",invariant:"After the first word the table holds its character counts. The second word must subtract exactly those counts back to zero.",code:`function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) || 0) + 1);
  for (const ch of t) {
    const left = counts.get(ch) || 0;
    if (!left) return false;
    counts.set(ch, left - 1);
  }
  return true;
}`},{name:"Sorted signatures",time:"O(n log n)",space:"O(n)",invariant:"Two words are anagrams exactly when their sorted character sequences are identical.",code:`function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  return [...s].sort().join('') === [...t].sort().join('');
}`}]},"maximum-subarray":{prompt:"Kadane keeps one running choice. Divide and conquer keeps the best prefix, suffix, and crossing sum for each half.",approaches:[{name:"Kadane",time:"O(n)",space:"O(1)",invariant:"endingHere is the best sum of a subarray that ends at the current index. A negative prefix is abandoned because it can only hurt the next value.",code:`function maxSubArray(nums) {
  let endingHere = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i += 1) {
    endingHere = Math.max(nums[i], endingHere + nums[i]);
    best = Math.max(best, endingHere);
  }
  return best;
}`},{name:"Divide and conquer",time:"O(n log n)",space:"O(log n)",invariant:"Every subarray is either entirely in the left half, entirely in the right half, or crosses the midpoint. The crossing case is a best suffix plus a best prefix.",code:`function maxSubArray(nums) {
  function best(lo, hi) {
    if (lo === hi) return {sum: nums[lo], prefix: nums[lo], suffix: nums[lo], best: nums[lo]};
    const mid = (lo + hi) >> 1;
    const left = best(lo, mid);
    const right = best(mid + 1, hi);
    const sum = left.sum + right.sum;
    const prefix = Math.max(left.prefix, left.sum + right.prefix);
    const suffix = Math.max(right.suffix, right.sum + left.suffix);
    const crossing = left.suffix + right.prefix;
    return {sum, prefix, suffix, best: Math.max(left.best, right.best, crossing)};
  }
  return best(0, nums.length - 1).best;
}`}]},"climbing-stairs":{prompt:"The recurrence is the same. The only difference is how much history you keep.",approaches:[{name:"Full table",time:"O(n)",space:"O(n)",invariant:"ways[i] counts distinct ordered sequences of 1 and 2 steps that end exactly at step i. Order matters, so the two previous states add.",code:`function climbStairs(n) {
  const ways = new Array(n + 1).fill(0);
  ways[0] = 1;
  ways[1] = 1;
  for (let i = 2; i <= n; i += 1) {
    ways[i] = ways[i - 1] + ways[i - 2];
  }
  return ways[n];
}`},{name:"Two rolling values",time:"O(n)",space:"O(1)",invariant:"Only the previous two counts can affect the next one, so two variables are enough.",code:`function climbStairs(n) {
  let previous = 1;
  let current = 1;
  for (let i = 2; i <= n; i += 1) {
    const next = previous + current;
    previous = current;
    current = next;
  }
  return current;
}`}]},"binary-search":{prompt:"Iterative and recursive versions share one invariant. The recursive version spends stack space for a shorter body.",approaches:[{name:"Inclusive iterative bounds",time:"O(log n)",space:"O(1)",invariant:"The target, if present, is always inside lo..hi. Every update removes mid and the half that cannot contain the target.",code:`function search(nums, target) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`},{name:"Recursive bounds",time:"O(log n)",space:"O(log n)",invariant:"Each recursive call receives a smaller range that still contains every possible answer.",code:`function search(nums, target) {
  function find(lo, hi) {
    if (lo > hi) return -1;
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    return nums[mid] < target ? find(mid + 1, hi) : find(lo, mid - 1);
  }
  return find(0, nums.length - 1);
}`}]},"move-zeroes":{prompt:"Both versions keep the non-zero order. One overwrites in place; the other removes and appends, which shifts the tail on every zero.",approaches:[{name:"Write pointer",time:"O(n)",space:"O(1)",invariant:"Everything before write is a compacted, order-preserving prefix of the non-zero values already read.",code:`function moveZeroes(nums) {
  let write = 0;
  for (const value of nums) {
    if (value !== 0) {
      nums[write] = value;
      write += 1;
    }
  }
  while (write < nums.length) {
    nums[write] = 0;
    write += 1;
  }
  return nums;
}`},{name:"Remove and append",time:"O(n\xB2)",space:"O(1)",invariant:"Removing a zero preserves the order of the remaining values; appending it at the end preserves the required placement.",code:`function moveZeroes(nums) {
  for (let i = nums.length - 1; i >= 0; i -= 1) {
    if (nums[i] === 0) {
      nums.splice(i, 1);
      nums.push(0);
    }
  }
  return nums;
}`}]},"product-of-array-except-self":{prompt:"The prefix/suffix version makes the two passes visible. The running-product version reuses the output array to store one half.",approaches:[{name:"Prefix and suffix arrays",time:"O(n)",space:"O(n)",invariant:"answer[i] is the product of everything before i times the product of everything after i. Division is never used, so zeros are safe.",code:`function productExceptSelf(nums) {
  const n = nums.length;
  const prefix = new Array(n).fill(1);
  const suffix = new Array(n).fill(1);
  for (let i = 1; i < n; i += 1) prefix[i] = prefix[i - 1] * nums[i - 1];
  for (let i = n - 2; i >= 0; i -= 1) suffix[i] = suffix[i + 1] * nums[i + 1];
  return nums.map((_, i) => prefix[i] * suffix[i]);
}`},{name:"Output array as prefix storage",time:"O(n)",space:"O(1) extra",invariant:"The output cell holds the left product before the reverse pass, then receives the accumulated right product.",code:`function productExceptSelf(nums) {
  const answer = new Array(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i += 1) {
    answer[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i -= 1) {
    answer[i] *= right;
    right *= nums[i];
  }
  return answer;
}`}]}};function T(n){return S[String(n||"")]||null}function y(n,{referenceCode:i="",currentCode:t="",saved:s=[],language:r="javascript"}={}){let c=T(n);if(c)return{slug:n,prompt:c.prompt,curated:!0,approaches:c.approaches.map(u=>({...u,language:"javascript",source:"curated"}))};let o=[];if(Array.isArray(s)&&s.length)for(let u of s.slice(0,3))o.push({name:String(u.name||"Saved approach"),time:"your estimate",space:"your estimate",invariant:"Your saved version. Compare its decision, not just its output, with the reference.",code:String(u.code||""),language:String(u.language||r),source:"saved"});else String(t||"").trim()&&o.push({name:"Your current draft",time:"measure it",space:"measure it",invariant:"The version you just ran. Name the invariant before comparing it with another approach.",code:String(t),language:r,source:"current"});return String(i||"").trim()&&o.push({name:"Reference solution",time:"published reference",space:"published reference",invariant:"One valid implementation, not the only valid one. Look for the boundary and the repeated work.",code:String(i),language:r,source:"reference"}),{slug:n,prompt:o.length>=2?"Compare the decision each version makes. A different loop shape can protect the same invariant or a weaker one.":"Save a second approach from the editor, then compare them here. The reference is a starting point, not a verdict.",curated:!1,approaches:o}}function e(n,i,t){let s=document.createElement(n);return i&&(s.className=i),t!==void 0&&(s.textContent=t),s}function k(n,i,t){let s=e("button",i,n);return s.type="button",s.addEventListener("click",t),s}function M(n,{onLoad:i}={}){if(!n)return null;n.replaceChildren();let t=null;function s(){if(n.replaceChildren(),!t)return;let r=e("section","sc");r.setAttribute("aria-label","Solution compare");let c=e("header","sc-head"),o=e("div");o.append(e("p","sc-kicker","SOLUTION COMPARE \xB7 AFTER YOUR ATTEMPT"),e("h3","sc-title","More than one way to be right")),c.append(o);let u=e("span","sc-count",`${t.approaches.length} approach${t.approaches.length===1?"":"es"}`);if(c.append(u),r.append(c,e("p","sc-prompt",t.prompt)),!t.approaches.length){r.append(e("p","sc-empty","No reference or saved approach is available for this problem yet. Save your own version, then return here.")),n.append(r);return}let f=e("div","sc-list");t.approaches.forEach((a,w)=>{let p=e("article","sc-card"),h=e("div","sc-card-head"),m=e("div","sc-card-title");m.append(e("strong",void 0,a.name));let x=a.source==="curated"?"CURATED":a.source==="saved"?"YOURS":a.source==="current"?"CURRENT DRAFT":"REFERENCE";m.append(e("span",`sc-badge sc-badge--${a.source}`,x)),h.append(m);let g=e("div","sc-costs");g.append(e("span",void 0,"time "),e("code",void 0,a.time),e("span",void 0,"space "),e("code",void 0,a.space)),h.append(g),p.append(h),p.append(e("p","sc-invariant",a.invariant));let l=document.createElement("details");l.className="sc-code-details",l.open=w===0,l.append(e("summary",void 0,"Show the approach"));let v=e("pre","sc-code"),O=e("code",void 0,a.code);v.append(O),l.append(v),p.append(l);let d=e("div","sc-actions"),b=k("Load into the editor","sc-load",()=>i?.(a.code,a.name));b.disabled=typeof i!="function",d.append(b),a.language&&a.language!=="javascript"&&d.append(e("span","sc-language",a.language)),p.append(d),f.append(p)}),r.append(f),r.append(e("p","sc-foot","These are alternatives to study, not a score. Load one, change an input, and explain which invariant it protects.")),n.append(r)}return{update(r={}){return t=y(r.slug,r),s(),t},get model(){return t},destroy(){t=null,n.replaceChildren()}}}export{M as mountSolutionCompare};
