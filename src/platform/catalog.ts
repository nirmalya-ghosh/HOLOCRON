import reference from '../lab/reference.js?raw';

export type Problem = {
 quality_score?:number; has_official?:boolean; id:string; title:string; difficulty:string; topic:string; statement:string; k:number;
 examples:{input:number[],expected:number|string}[]; reference?:string; hints:string[]; editorial:string;
};
function problem(id:string,title:string,difficulty:string,topic:string,statement:string,k:number,
 examples:[number[],number|string][],source:string,hints:string[],editorial:string):Problem{
 return {id,title,difficulty,topic,statement,k,examples:examples.map(([input,expected])=>({input,expected})),reference:source,hints,editorial};
}
export const catalog:Problem[]=[
 problem('segment-v1','Shortest Qualifying Segment','Hard','Prefix sums','Find the length of the shortest nonempty contiguous segment with sum at least K. Return -1 if none qualifies.',3,
 [[[2,2],2],[[1,-1,3],1],[[1],-1],[[-3,2,1],2]],reference,
 ['Can removing a negative number increase a window sum?','Express each segment sum as the difference of two prefix sums.'],
 'Keep indices of increasing prefix sums in a deque. Pop from the front while the current prefix minus the oldest qualifies. Remove larger trailing prefixes because the current index gives a shorter future segment. Each index enters and leaves once, giving O(n) time.'),
 problem('distinct-v1','Second-Largest Distinct Value','Easy','Sorting','Return the second-largest distinct integer. Return the string NONE if fewer than two values are distinct.',3,
 [[[1,2,2],1],[[3,3],'NONE'],[[-1,-4,-2],-2]],"function solve(a){return [...new Set(a)].sort((x,y)=>y-x)[1]??'NONE'}",
 ['Equal values share one rank.'],'Deduplicate, sort descending, and inspect index one. This costs O(n log n) time. A single pass tracking the two greatest distinct values also works.'),
 problem('balance-v1','Balance Point','Easy','Prefix sums','Return the first zero-based index whose strictly left and strictly right sums match, or -1.',0,
 [[[1,7,3,6,5,6],3],[[0],0],[[1,2],-1]],'function solve(a){let right=a.reduce((x,y)=>x+y,0),left=0;for(let i=0;i<a.length;i++){right-=a[i];if(left===right)return i;left+=a[i]}return -1}',
 ['Exclude the pivot from both sides.'],'Compute the total once. At each index subtract the current value from the remaining sum, compare, and then add the value to the left. O(n) time and O(1) extra space.'),
 problem('target-v1','Target Sum Count','Medium','Hash maps','Count the nonempty contiguous segments whose sum equals K.',3,
 [[[1,2,3],2],[[3,0,0],3],[[-1,4,-1],2]],'function solve(a,k){let sum=0,n=0;const freq=new Map([[0,1]]);for(const x of a){sum+=x;n+=freq.get(sum-k)||0;freq.set(sum,(freq.get(sum)||0)+1)}return n}',
 ['What prefix sum would complete the current segment?'],'For each prefix P, add the number of earlier prefixes P-K. Start with one empty prefix. Query before inserting the new prefix to exclude empty segments. Expected O(n) time.'),
 problem('streak-v1','Consecutive Signals','Medium','Hash sets','Return the longest run of consecutive distinct integer values present in the array, in any input order.',0,
 [[[4,1,3,2,2],4],[[-1,1],1],[[8],1]],'function solve(a){const s=new Set(a);let best=0;for(const x of s){if(s.has(x-1))continue;let y=x;while(s.has(y))y++;best=Math.max(best,y-x)}return best}',
 ['Only begin counting at values with no predecessor.'],'Build a set. Starting at each run minimum, walk upward until the first missing integer. Each distinct value belongs to one walk, for expected O(n) time.'),
 problem('water-v1','Signal Basin','Hard','Two pointers','Treat each absolute input value as a column height. Return the total water trapped between columns of unit width.',0,
 [[[3,0,2,0,4],7],[[1,2,3],0],[[-2,0,-2],2]],'function solve(a){a=a.map(Math.abs);let r=a.length-1,l=0,x=0,y=0,n=0;while(l<=r){if(x<=y){x=Math.max(x,a[l]);n+=x-a[l++]}else{y=Math.max(y,a[r]);n+=y-a[r--]}}return n}',
 ['The lower of the left and right barriers sets the water level.'],'Track both boundary maxima. Advance the side with the lower maximum and accumulate its deficit. This uses O(n) time and O(1) auxiliary space when absolute heights are read on demand.'),
];
export function read<T>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
export function historyFor(id:string){return read<any[]>('history-'+id,[])}
export function statusFor(id:string){const history=historyFor(id);return history.some(h=>h.verdict==='Accepted')?'Solved':history.length?'Attempted':'Untried'}

