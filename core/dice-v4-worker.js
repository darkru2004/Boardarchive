import {planDiceV4} from './dice-v4-lab.js';
self.onmessage=({data})=>{
 const {id,specs,options}=data;
 try{self.postMessage({id,plan:planDiceV4(specs,options)})}
 catch(e){self.postMessage({id,error:String(e?.message??e)})}
};
