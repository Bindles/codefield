function reserveFloor(values) {
  let balance=0, lowest=0;
  for(const delta of values){balance+=delta;lowest=Math.min(balance,lowest);}
  return -lowest || 0;
}
function lostAltitude(values) {
  let peak=0, drop=0, height=0;
  for(const step of values){height+=step;peak=Math.max(peak,height);drop=Math.max(drop,peak-height);}
  return drop;
}
function silentCircuits(values) {
  const visits=new Map([[0,1]]);
  let sum=0,count=0;
  for(const x of values){sum+=x;count+=visits.get(sum)||0;visits.set(sum,(visits.get(sum)||0)+1);}
  return count;
}
function longestTruce(values) {
  const first=new Map([[0,-1]]);
  let balance=0,best=0;
  for(const [i,x] of values.entries()){balance+=Math.sign(x);if(first.has(balance))best=Math.max(best,i-first.get(balance));else first.set(balance,i);}
  return best;
}
function radioDiversity(values) {
  const counts=new Map();let left=0,best=0;
  for(const [right,x] of values.entries()){
    counts.set(x,(counts.get(x)||0)+1);
    while(counts.size>2){const old=values[left++];counts.set(old,counts.get(old)-1);if(!counts.get(old))counts.delete(old);}
    best=Math.max(best,right-left+1);
  }
  return best;
}
function echoDistance(values) {
  const last=new Map();let best=Infinity;
  for(const [i,x] of values.entries()){if(last.has(x))best=Math.min(best,i-last.get(x));last.set(x,i);}
  return Number.isFinite(best)?best:-1;
}
function mirrorDust(values) {
  const stack=[];
  for(const x of values){if(stack.length && stack.at(-1)===x)stack.pop();else stack.push(x);}
  return stack.length;
}
function warmerRelay(values) {
  const pending=[];let longest=0;
  for(const [i,x] of values.entries()){while(pending.length && values[pending.at(-1)]<x)longest=Math.max(longest,i-pending.pop());pending.push(i);}
  return longest;
}
function skylineBlocks(values) {
  const levels=[];let count=0;
  for(const x of values){while(levels.length && levels.at(-1)>x)levels.pop();if(x>0 && levels.at(-1)!==x){levels.push(x);count++;}}
  return count;
}
function relaySpan(values) {
  let far=0;
  for(let i=0;i<values.length && i<=far;i++)far=Math.max(far,i+values[i]);
  return Math.min(values.length,far+1);
}
function twinFreight(values) {
  let lo=0,hi=values.reduce((a,b)=>a+b,0);
  while(lo<hi){const cap=Math.floor((lo+hi)/2);let trips=1,load=0;
    for(const x of values){if(x>cap){trips=3;break;}if(load+x>cap){trips++;load=0;}load+=x;}
    if(trips<=2)hi=cap;else lo=cap+1;
  }
  return lo;
}
function stairWaiver(values) {
  let paid=0,free=0;
  for(const toll of values){free=Math.min(free+toll,paid);paid+=toll;}
  return free;
}
function cooldownHarvest(values) {
  let one=0,two=0,three=0;
  for(const reward of values){const next=Math.max(one,three+reward);three=two;two=one;one=next;}
  return one;
}
function ridgeChoir(values) {
  const tails=[];
  for(const note of values){let lo=0,hi=tails.length;while(lo<hi){const mid=(lo+hi)>>1;if(tails[mid]<note)lo=mid+1;else hi=mid;}tails[lo]=note;}
  return tails.length;
}
function mergeKilns(values) {
  const n=values.length, prefix=[0],cost=Array.from({length:n},()=>Array(n).fill(0));
  for(const x of values)prefix.push(prefix.at(-1)+x);
  for(let width=2;width<=n;width++)for(let l=0;l+width<=n;l++){
    const r=l+width-1;let best=Infinity;
    for(let k=l;k<r;k++)best=Math.min(best,cost[l][k]+cost[k+1][r]);
    cost[l][r]=best+prefix[r+1]-prefix[l];
  }
  return n?cost[0][n-1]:0;
}
const rows=[
 [reserveFloor,'Reserve Floor','Prefix Sum','Return the least starting reserve that keeps a running balance nonnegative after every change.',[-4,3,-5],6,'Track the lowest balance starting from zero. Raising the start shifts every prefix by exactly the same amount.','The balances are −4, −1 and −6. A reserve of five survives the first dip but fails at the last.','Append a deposit of 100. Explain why the reserve still cannot shrink.',[4,-1],0],
 [lostAltitude,'Lost Altitude','Simulation','Starting at height zero, return the largest descent from any earlier height to a later one.',[5,-3,1,-4],6,'Record the highest ledge already visited. Subtract the current height to measure a descent that ends here.','Heights 5, 2, 3, −1 give a drop of six from the first ledge. The largest single fall is only four.','Reverse the steps. Why does the order of the endpoints matter?',[1,2],0],
 [silentCircuits,'Silent Circuits','Hash Table','Count nonempty contiguous stretches whose changes sum to zero.',[1,-1,0],3,'Equal prefix balances mark the ends of a zero-sum interval. Store how many times each balance occurred.','Balance zero has already occurred twice before the final zero. That final event completes two intervals.','Predict the count for four zeroes before running it.',[0,0,0,0],10],
 [longestTruce,'Longest Truce','Prefix Sum','Return the longest contiguous span containing equal numbers of positive and negative events. Zero events are neutral.',[1,2,-7,0,-1],5,'Replace each event by its sign. Equal prefix scores bracket a truce. Save the earliest occurrence to maximize distance.','The score rises to two, pauses at one during the neutral event, then returns to its starting score.','What goes wrong if you overwrite the earliest index?',[0,0],2],
 [radioDiversity,'Radio Diversity','Sliding Window','Find the longest contiguous recording containing at most two distinct station IDs.',[1,2,1,3,3],3,'Grow the right edge. On a third station, remove leftmost samples until one station disappears entirely.','At the first 3, deleting one 1 leaves another 1. The left boundary must pass the 2 as well.','Change the final station to 1. Trace the surviving window.',[4,4,4],3],
 [echoDistance,'Echo Distance','Hash Table','Return the smallest index distance between equal samples, or −1 if no sample repeats.',[5,8,5,5],1,'Only the most recent position can produce the shortest echo ending here. Compare before replacing it.','The third sample closes a gap of two. The fourth closes a gap of one.','Why would saving the first position miss the shortest gap?',[1,2],-1],
 [mirrorDust,'Mirror Dust','Stack','Scan left to right. Each sample annihilates an equal sample at the top of the surviving stack, otherwise it survives. Return the survivor count.',[2,4,4,2],0,'An annihilation exposes an older neighbor. Keep survivors in order so that neighbor becomes immediately accessible.','The middle pair vanishes. The final 2 now meets the first 2 and both vanish.','Try [2,4,2,4]. Why is a frequency table insufficient?',[2,4,2,4],4],
 [warmerRelay,'Warmer Relay','Monotonic Stack','For each reading find the wait until the first strictly warmer reading. Return the largest such wait, or zero if none exists.',[4,3,4,5],3,'Keep unresolved indices in decreasing temperature order. One warmer arrival may settle several pending waits.','The second 4 resolves the 3 but leaves the first 4 waiting. The 5 resolves both fours.','Replace strictly warmer with at least as warm. Which comparison changes?',[4,4],0],
 [skylineBlocks,'Skyline Blocks','Stack','Build a skyline of nonnegative integer heights using the fewest axis-aligned rectangles of positive height, without overlaps or gaps. Each column is one unit wide. Return the rectangle count.',[2,4,2,4],3,'Each open height is a horizontal layer that can continue into the next column. Close every layer above a downward step.','The level at height two spans all four columns. Two disconnected caps account for the remaining rectangles.','Insert a zero between the caps. Which layers must restart?',[2,0,2],2],
 [relaySpan,'Relay Span','Greedy','Start on pad zero. Each nonnegative pad value is the maximum forward jump from that pad. Return the number of distinct reachable pads.',[2,0,1,0,9],4,'Reachable indices form an interval because shorter jumps are allowed. Scan until the next index lies outside that interval.','Pad two extends the frontier to three. The powerful final pad cannot extend a frontier that never reaches it.','Compare [0,9] with [1,9]. Which pad can influence the result?',[0,9],1],
 [twinFreight,'Twin Freight','Binary Search','Split nonnegative crate weights in order across at most two contiguous loads. Return the smallest possible maximum load.',[4,2,3,5],8,'For a proposed capacity, fill the first load greedily. The remaining suffix is as light as possible. Feasibility persists at every larger capacity.','Capacity seven needs three loads. Capacity eight permits [4,2] followed by [3,5].','Why must a single crate heavier than capacity immediately fail?',[9],9],
 [stairWaiver,'Stair Waiver','Dynamic Programming','Pay signed tolls in order. You may waive at most one toll. Return the minimum total cost. Negative tolls are rebates.',[4,-3,7],1,'Compare two choices at each gate: spend the waiver here after paying all earlier gates, or pay this toll after your best earlier choice.','Waiving four yields four overall. Saving the waiver for seven yields one.','Try all negative tolls. Explain why forcing a waiver loses money.',[-2,-3],-5],
 [cooldownHarvest,'Cooldown Harvest','Dynamic Programming','Collect any subset of signed rewards. After collecting, skip the next two plots. Return the maximum total, allowing an empty harvest.',[5,8,1,6],11,'Compare skipping the current plot with collecting it plus the best prefix ending three positions back.','Eight is locally attractive but blocks six. Five and six are far enough apart to coexist.','Trace three rolling totals before each overwrite.',[-3,-1],0],
 [ridgeChoir,'Ridge Choir','Binary Search','Choose a strictly increasing subsequence of pitches, preserving their order. Return its maximum length.',[5,1,4,2,3],3,'Keep the smallest possible final pitch for each length. Replacing a tail opens future choices while preserving that length.','Tails evolve from [1,4] to [1,2]. Now pitch three can extend length two.','Try duplicate pitches. Which binary-search boundary prevents false growth?',[4,4,4],1],
 [mergeKilns,'Merge Kilns','Interval DP','Merge adjacent nonnegative clay batches until one remains. Each merge costs the sum of its two inputs. Return the minimum total cost. At most 100 batches.',[4,1,3,2],20,'Imagine the final merge first. It splits an interval into two independently completed intervals. Try every split and add the interval weight once.','Pairing 4+1 and 3+2 costs five each, then ten for the final merge. Starting with 1+3 costs four but the best continuation costs sixteen more.','Try [1,9,1]. Why is joining the two lightest illegal?',[1,9,1],21]
];
// Keep readable solver names when the bundler minifies function declarations.
const solverNames=new Map([
  [reserveFloor,'reserveFloor'],[lostAltitude,'lostAltitude'],[silentCircuits,'silentCircuits'],
  [longestTruce,'longestTruce'],[radioDiversity,'radioDiversity'],[echoDistance,'echoDistance'],
  [mirrorDust,'mirrorDust'],[warmerRelay,'warmerRelay'],[skylineBlocks,'skylineBlocks'],
  [relaySpan,'relaySpan'],[twinFreight,'twinFreight'],[stairWaiver,'stairWaiver'],
  [cooldownHarvest,'cooldownHarvest'],[ridgeChoir,'ridgeChoir'],[mergeKilns,'mergeKilns']
]);
export const fieldProblems=rows.map(([fn,title,tag,statement,sample,expected,idea,worked,experiment,edge,edgeAnswer])=>{
  const id='cf-'+title.toLowerCase().replaceAll(' ','-');
  const name=solverNames.get(fn)||fn.name;
  const cases=[[sample,expected],[edge,edgeAnswer],[[],fn===echoDistance?-1:0]];
  return {id,title,statement,functionName:name,params:[{name:'values',type:'integer[]'}],returns:{type:'integer'},difficulty:fn===mergeKilns?'Hard':'Medium',tags:['Array',tag],starter:'function '+name+'(values) {\n  \n}',solution:fn.toString(),tests:cases.map(([values,expected])=>({args:[values],expected})),examples:cases.slice(0,2).map(([values,result])=>({input:JSON.stringify([values]),output:String(result)})),hints:[idea,worked],guide:{idea,trace:worked,check:experiment,hints:[idea,worked]},sample,experiment,worked,idea};
});
export const fieldLessons=Object.fromEntries(fieldProblems.map(p=>[p.id.slice(3),[p.tags[1],p.title,p.idea,p.worked,p.sample,p.experiment,p.guide.idea]]));
export function fieldTrace(id,values){
  const index=fieldProblems.findIndex(p=>p.id==='cf-'+id);
  if(index<0)return null;
  const solve=rows[index][0];
  if(['skyline-blocks','relay-span','twin-freight','merge-kilns'].includes(id)&&values.some(x=>x<0))throw Error('Enter nonnegative whole numbers.');
  return ['Start with an empty prefix. Its answer is '+solve([]),...values.map((_,i)=>'After '+JSON.stringify(values.slice(0,i+1))+', the answer for this prefix is '+solve(values.slice(0,i+1)))];
}
