// Presentation budgets only. No game rules, RNG, authoritative results or settings.
export function createFrameGate(fps=60){
 const interval=1000/fps;let next=null;
 return t=>{if(!Number.isFinite(t))return false;if(next===null||t<next-interval-1||t-next>=interval*2){next=t+interval;return true}if(t+.5<next)return false;next+=Math.max(1,Math.floor((t-next)/interval)+1)*interval;return true};
}
export function canvasDpr(width,height,deviceDpr=1,coarse=false){
 const area=Math.max(1,width)*Math.max(1,height),budget=coarse?2000000:4000000;
 return Math.min(Math.max(.01,Number.isFinite(deviceDpr)?deviceDpr:1),coarse?1.5:3,Math.sqrt(budget/area));
}
export function appendBounded(target,items,limit){
 if(items.length>=limit){target.length=0;target.push(...items.slice(-limit));return target}
 const excess=target.length+items.length-limit;if(excess>0)target.splice(0,excess);target.push(...items);return target;
}
