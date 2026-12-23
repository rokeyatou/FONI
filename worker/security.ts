// Shared request and database security controls.
export class RequestTooLarge extends Error {}
export async function boundedText(request:Request,maxBytes:number){
  const declared=request.headers.get("content-length");
  if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes)){
    await request.body?.cancel();throw new RequestTooLarge("Request is too large.");
  }
  const reader=request.body?.getReader();
  if(!reader)return "";
  const chunks:Uint8Array[]=[];let length=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>maxBytes){await reader.cancel();throw new RequestTooLarge("Request is too large.");}
      chunks.push(value);
    }
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
export function mediaType(request:Request){return (request.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();}
export const privateHeaders={
  "Cache-Control":"no-store, private",
  "X-Content-Type-Options":"nosniff",
  "X-Frame-Options":"DENY",
  "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'",
  "Referrer-Policy":"same-origin",
  "Permissions-Policy":"camera=(), microphone=(), geolocation=(), payment=()",
  "X-Robots-Tag":"noindex, nofollow",
};
export function auditStatement(db:D1Database,ownerId:string,event:string,detail="",at=Date.now()){
  return db.prepare("INSERT INTO security_events (id,owner_id,event,detail,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),ownerId,event,detail,at);
}
export async function audit(db:D1Database,ownerId:string,event:string,detail=""){
  await auditStatement(db,ownerId,event,detail).run();
}
async function sha256(value:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
// Fixed windows, enforced atomically in D1. These are application-level abuse
// controls, not a replacement for the hosting provider's edge protections.
export async function takeQuota(db:D1Database,scope:string,identifier:string,limit:number,periodMs:number,now=Date.now()){
  const start=Math.floor(now/periodMs)*periodMs,end=start+periodMs;
  const key=scope+":"+await sha256(identifier)+":"+start;
  const result=await db.prepare("INSERT INTO request_limits (key,hits,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits").bind(key,end,limit).first<{hits:number}>();
  return result?0:Math.max(1,Math.ceil((end-now)/1000));
}
export async function orderQuota(request:Request,db:D1Database){
  // CF-Connecting-IP can be unavailable or represent an upstream proxy; it
  // is only a best-effort hint. Never use it to authenticate a user.
  const ip=request.headers.get("cf-connecting-ip");
  const now=Date.now();
  await db.prepare("DELETE FROM request_limits WHERE expires_at<=?").bind(now).run();
  const global=await takeQuota(db,"order-global","storefront",500,10*60*1000,now);
  if(global)return global;
  if(ip&&/^[\da-f:.]{2,45}$/i.test(ip))return takeQuota(db,"order-ip",ip,150,10*60*1000,now);
  return 0;
}
