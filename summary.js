'use strict';
// Each trial can count as a placement even when the sustained lift threshold was missed.
function summarizeBench(input,labels,mode){
 const group=()=>({n:0,won:0,afterLift:0,noLift:0});
 const clean=group(),random=group(),byGroup=new Map(),times=[];
 let lifted=0,afterLift=0,noLift=0,raw=0,overturned=0;
 const ids=new Set();
 for(const [id,placed,raised,rejected,seconds] of input.trials){
  if(!Object.hasOwn(labels,id)||ids.has(id))throw Error('Unmatched evaluation layout');
  ids.add(id);
  const [name,isRandom]=labels[id], result=mode==='raw'?placed:placed-rejected;
  if(![placed,raised,rejected].every(x=>x===0||x===1)||rejected>placed)throw Error('Invalid trial flags');
  if(!byGroup.has(name))byGroup.set(name,group());
  for(const item of [isRandom?random:clean,byGroup.get(name)]){
   item.n++;
   if(result)item.won++;
   else if(raised)item.afterLift++;
   else item.noLift++;
  }
  lifted+=raised;raw+=placed;overturned+=rejected;
  if(result)times.push(seconds);
  else if(raised)afterLift++;
  else noLift++;
 }
 const n=ids.size,won=times.length;
 if(n!==input.n||n!==Object.keys(labels).length||raw!==input.raw||overturned!==input.inverted||
    lifted!==input.lifted||won!==input[mode]||won+noLift+afterLift!==n)throw Error('Inconsistent checkpoint summary');
 const groups=[...byGroup.values()];
 for(const [key,value] of Object.entries({won,afterLift,noLift,n})){
  if(groups.reduce((sum,g)=>sum+g[key],0)!==value||clean[key]+random[key]!==value)throw Error('Category totals do not match');
 }
 times.sort((a,b)=>a-b);
 const median=won?(times[(won-1)>>1]+times[won>>1])/2:null;
 return {n,won,lifted,noLift,afterLift,median,clean,random,byGroup,raw,overturned};
}
