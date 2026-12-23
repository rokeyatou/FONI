import { adminUnlocked, verifiedOwner } from "./admin-auth";
import { audit, privateHeaders, takeQuota } from "./security";

const HEADERS={...privateHeaders,"Content-Type":"application/json; charset=utf-8"};
const json=(value:unknown,status=200,extra:Record<string,string>={})=>new Response(JSON.stringify(value),{status,headers:{...HEADERS,...extra}});
const MAX_ORDERS=1000;
const MAX_BYTES=4*1024*1024;
// The same snapshot transaction reads the count and all eligible rows. Refuse
// oversized snapshots instead of returning an apparently complete partial file.
const STATS="SELECT count(*) AS n, COALESCE(SUM(length(CAST(items_json AS BLOB))+length(CAST(customer_name AS BLOB))+length(CAST(phone AS BLOB))+length(CAST(area AS BLOB))+length(CAST(notes AS BLOB))+1000),0) AS bytes FROM orders";
export async function backupRoutes(request:Request,env:Cloudflare.Env):Promise<Response|null>{
  const url=new URL(request.url);
  if(url.pathname!=="/api/admin/backup")return null;
  const owner=verifiedOwner(request);
  if(!owner)return json({error:"Administrator access required."},403);
  if(!env.DB)return json({error:"Database unavailable."},503);
  const db=env.DB;
  try{
    if(!await adminUnlocked(request,db))return json({error:"Unlock your dashboard first."},403);
    if(request.method!=="POST")return json({error:"Method not allowed."},405,{"Allow":"POST"});
    const origin=request.headers.get("origin");
    if((origin!==url.origin&&origin!=="https://foni-brand.captivatingcycle8.chatgpt.site")||request.headers.get("sec-fetch-site")==="cross-site"||request.headers.get("x-foni-backup")!=="1")return json({error:"Invalid backup request."},403);
    const quota=await takeQuota(db,"backup-owner",owner.id,10,15*60*1000);
    if(quota)return json({error:"Too many backup requests. Try again in a few minutes."},429,{"Retry-After":String(quota)});
    const [statsResult,dataResult]=await db.batch([
      db.prepare(STATS),
      db.prepare("WITH totals AS ("+STATS+") SELECT reference,request_key,created_at,updated_at,customer_name,phone,area,notes,payment_method,payment_status,status,items_json,subtotal,quantity,payload_hash FROM orders WHERE (SELECT n<=? AND bytes<=? FROM totals) ORDER BY reference").bind(MAX_ORDERS,MAX_BYTES),
    ]);
    const stats=statsResult.results[0] as {n:number;bytes:number}|undefined;
    const orders=dataResult.results;
    if(!stats||stats.n>MAX_ORDERS||stats.bytes>MAX_BYTES||orders.length!==stats.n)return json({error:"The database is too large for a single backup. Contact FONI's technical administrator; no incomplete backup was created."},422);
    const snapshot={format:"foni-order-snapshot-v1",createdAt:new Date().toISOString(),orderCount:orders.length,orders};
    const payload=JSON.stringify(snapshot);
    if(new TextEncoder().encode(payload).byteLength>6*1024*1024)return json({error:"The backup exceeds the safe download limit. Contact the technical administrator."},422);
    // Log preparation, not the browser's download result. Never log private order data.
    await audit(db,owner.id,"Order backup prepared",orders.length+" orders");
    return new Response(payload,{headers:HEADERS});
  }catch(e){
    console.error("Backup preparation failed",e instanceof Error?e.name:"Unknown");
    return json({error:"Unable to prepare an order backup. Try again shortly."},503);
  }
}
