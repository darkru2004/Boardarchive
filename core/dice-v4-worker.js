import {planDiceV4,packDiceV4Plan} from './dice-v4-lab.js';
self.onmessage=({data})=>{
 const {id,specs,options}=data;
 try{const plan=packDiceV4Plan(planDiceV4(specs,options));self.postMessage({id,plan},[plan.packedFrames.buffer])}
 catch(e){self.postMessage({id,error:String(e?.message??e)})}
};
