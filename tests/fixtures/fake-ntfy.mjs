import http from "node:http";
const topics=new Map();let n=0;
const t=k=>{if(!topics.has(k))topics.set(k,{msgs:[],subs:new Set()});return topics.get(k)};
http.createServer((q,r)=>{
  r.setHeader("Access-Control-Allow-Origin","*");r.setHeader("Access-Control-Allow-Headers","*");
  if(q.method==="OPTIONS"){r.writeHead(204);return r.end()}
  const u=new URL(q.url,"http://x");const m=/^\/([\w-]+)(\/json)?$/.exec(u.pathname);if(!m){r.writeHead(404);return r.end()}
  const tp=t(m[1]);
  if(q.method==="POST"){let b="";q.on("data",d=>b+=d);q.on("end",()=>{const ev={id:"m"+(++n),time:Math.floor(Date.now()/1000),event:"message",topic:m[1],message:b};tp.msgs.push(ev);for(const s of tp.subs)s.write(JSON.stringify(ev)+"\n");r.writeHead(200,{"content-type":"application/json"});r.end(JSON.stringify(ev))});return}
  r.writeHead(200,{"content-type":"application/x-ndjson","x-content-type-options":"nosniff","cache-control":"no-store"});r.write(JSON.stringify({event:"open"})+"\n");
  for(const ev of tp.msgs)r.write(JSON.stringify(ev)+"\n");tp.subs.add(r);q.on("close",()=>tp.subs.delete(r));
}).listen(+process.env.PORT||8195,"127.0.0.1");
