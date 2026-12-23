import { boundedText, mediaType, privateHeaders, orderQuota, takeQuota, RequestTooLarge } from "./security";
import catalogue from "./catalogue.json";
import { verifiedOwner, adminUnlocked } from "./admin-auth";

const STATUSES = ["Requested","Confirmed","In production","Ready","Completed","Cancelled"];
const PAYMENT_STATUS = ["Pending","Confirmed"];
const JSON_HEADERS = {...privateHeaders,"Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
function json(value:unknown,status=200){return new Response(JSON.stringify(value),{status,headers:JSON_HEADERS});}
function fail(message:string,status=400){return json({error:message},status);}
function safeText(value:unknown,max:number,required=false){
  if(typeof value!=="string")throw new Error("Please check the customer details.");
  const text=value.trim();
  if(/[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]/.test(text)||text.length>max||(required&&!text))throw new Error("Please complete the required customer details.");
  return text;
}
function validate(body:any){
  if(!body||typeof body!=="object")throw new Error("Invalid order.");
  if(typeof body.requestKey!=="string"||!(/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(body.requestKey)))throw new Error("Invalid request reference.");
  const name=safeText(body.name,100,true),phone=safeText(body.phone,35,true);
  if(!/^[+\d()\s-]+$/.test(phone)||phone.replace(/\D/g,"").length<7||phone.replace(/\D/g,"").length>16)throw new Error("Enter a valid phone or WhatsApp number.");
  const area=safeText(body.area??"",120),notes=safeText(body.notes??"",500);
  if(!catalogue.payments.includes(body.payment))throw new Error("Choose a valid payment preference.");
  if(!Array.isArray(body.items)||body.items.length<1||body.items.length>80)throw new Error("Your order must contain between 1 and 80 item lines.");
  const items=body.items.map((item:any)=>{
    const product=catalogue.products.find(p=>p.id===item?.id);
    if(!product||!product.colors.includes(item.color)||!product.sizes.includes(item.size)||!Number.isInteger(item.qty)||item.qty<1||item.qty>20)throw new Error("One of your items is no longer available. Check its design, colour, size and quantity.");
    const quality=product.kind==="cap"?"Not applicable":item.quality;
    if(product.kind!=="cap"&&!catalogue.qualities.includes(quality))throw new Error("Choose a valid fabric preference.");
    return {id:product.id,name:product.name,kind:product.kind,color:item.color,size:item.size,quality,qty:item.qty,unitPrice:product.price,lineTotal:product.price*item.qty};
  });
  return {name,phone,area,notes,payment:body.payment,items,subtotal:items.reduce((sum:number,i:any)=>sum+i.lineTotal,0),quantity:items.reduce((sum:number,i:any)=>sum+i.qty,0)};
}
async function parse(request:Request){
  if(mediaType(request)!=="application/json")throw new Error("Use JSON requests.");
  const raw=await boundedText(request,60000);
  return JSON.parse(raw);
}
function sameOrigin(request:Request){
  const origin=request.headers.get("origin");
  return (origin===new URL(request.url).origin||origin==="https://foni-brand.captivatingcycle8.chatgpt.site")&&request.headers.get("sec-fetch-site")!=="cross-site";
}
function limited(retry:number){return new Response(JSON.stringify({error:"Too many order requests. Please wait a few minutes and try again."}),{status:429,headers:{...JSON_HEADERS,"Retry-After":String(retry)}});}
async function createOrder(request:Request,db:D1Database){
  if(!sameOrigin(request))return fail("Invalid request origin.",403);
  const quota=await orderQuota(request,db);if(quota)return limited(quota);
  let raw:any,data:ReturnType<typeof validate>;
  try{raw=await parse(request);data=validate(raw);}catch(e){return fail(e instanceof RequestTooLarge?"Request is too large.":e instanceof SyntaxError||e instanceof TypeError?"Invalid order.":e instanceof Error?e.message:"Invalid order.",e instanceof RequestTooLarge?413:400);}
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data)));
  const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
  const existing=await db.prepare("SELECT reference,subtotal,payload_hash FROM orders WHERE request_key=?").bind(raw.requestKey).first<{reference:string;subtotal:number;payload_hash:string}>();
  if(existing)return existing.payload_hash===hash?json({reference:existing.reference,subtotal:existing.subtotal,status:"Requested"},201):fail("This request was already saved with different details. Start a new request.",409);
  const phoneQuota=await takeQuota(db,"order-phone",data.phone.replace(/\D/g,""),8,15*60*1000);
  if(phoneQuota)return limited(phoneQuota);
  const now=new Date().toISOString();
  const reference="FONI-"+crypto.randomUUID().replace(/-/g,"").slice(0,12).toUpperCase();
  // Idempotent inserts prevent a double-click or network retry from creating two orders.
  await db.prepare("INSERT INTO orders (reference, request_key, created_at, updated_at, customer_name, phone, area, notes, payment_method, items_json, subtotal, quantity, payload_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(request_key) DO NOTHING")
    .bind(reference,raw.requestKey,now,now,data.name,data.phone,data.area,data.notes,data.payment,JSON.stringify(data.items),data.subtotal,data.quantity,hash).run();
  const row=await db.prepare("SELECT reference, subtotal, payload_hash FROM orders WHERE request_key=?").bind(raw.requestKey).first<{reference:string;subtotal:number;payload_hash:string}>();
  if(!row)return fail("Could not save your order. Please retry.",503);
  if(row.payload_hash!==hash)return fail("This request was already saved with different details. Start a new request.",409);
  return json({reference:row.reference,subtotal:row.subtotal,status:"Requested"},201);
}
function decodeOrder(row:any){const {items_json,...rest}=row;return {...rest,items:JSON.parse(items_json)};}
async function listOrders(request:Request,db:D1Database){
  const url=new URL(request.url);const page=Math.max(1,Math.min(100000,Number.parseInt(url.searchParams.get("page")||"1",10)||1));
  // Paginate; dashboard assembles all pages for its printing/export filters.
  const result=await db.prepare("SELECT reference, created_at, updated_at, customer_name, phone, area, notes, payment_method, payment_status, status, items_json, subtotal, quantity FROM orders ORDER BY created_at DESC, reference DESC LIMIT 100 OFFSET ?").bind((page-1)*100).all();
  const count=await db.prepare("SELECT COUNT(*) AS total FROM orders").first<{total:number}>();
  return json({orders:result.results.map(decodeOrder),total:count?.total??0,page});
}
async function updateOrder(request:Request,db:D1Database,reference:string,ownerId:string){
  if(!sameOrigin(request))return fail("Invalid request origin.",403);
  let body:any;try{body=await parse(request);}catch(e){return fail(e instanceof RequestTooLarge?"Request is too large.":"Invalid update.",e instanceof RequestTooLarge?413:400);}
  if(!STATUSES.includes(body?.status)||!PAYMENT_STATUS.includes(body?.paymentStatus))return fail("Invalid order or payment status.");
  if(typeof body.updatedAt!=="string"||!Number.isFinite(Date.parse(body.updatedAt)))return fail("Refresh the order before making changes.");
  const now=new Date(Math.max(Date.now(),Date.parse(body.updatedAt)+1)).toISOString();
  // Record the previous and new statuses in the same atomic batch as the update.
  const [,result]=await db.batch([
    db.prepare("INSERT INTO security_events (id,owner_id,event,detail,created_at) SELECT ?,?,'Order status updated',reference || ': ' || status || ' / ' || payment_status || ' → ' || ? || ' / ' || ?,? FROM orders WHERE reference=? AND updated_at=?").bind(crypto.randomUUID(),ownerId,body.status,body.paymentStatus,Date.now(),reference,body.updatedAt),
    db.prepare("UPDATE orders SET status=?, payment_status=?, updated_at=? WHERE reference=? AND updated_at=?").bind(body.status,body.paymentStatus,now,reference,body.updatedAt)
  ]);
  if(!result.meta.changes)return fail("The order changed or was not found. Refresh and try again.",409);
  return json({reference,updatedAt:now,status:body.status,paymentStatus:body.paymentStatus});
}
export async function orderRoutes(request:Request,env:Cloudflare.Env):Promise<Response|null>{
  const path=new URL(request.url).pathname;
  if(path!=="/api/admin/security"&&path!=="/api/orders"&&path!=="/api/admin/orders"&&!path.startsWith("/api/admin/orders/"))return null;
  const admin=path.startsWith("/api/admin/");
  const owner=admin?verifiedOwner(request):null;
  if(admin&&!owner)return fail("Only the FONI administrator can access these records.",403);
  if(!env.DB)return fail("The order database is unavailable. Please try again.",503);
  try{
    if(admin&&!await adminUnlocked(request,env.DB))return fail("Unlock order management with your FONI password first.",403);
    if(path==="/api/orders"&&request.method==="POST")return await createOrder(request,env.DB);
    if(path==="/api/admin/security"&&request.method==="GET"){
      const events=await env.DB.prepare("SELECT event,detail,created_at FROM security_events WHERE owner_id=? ORDER BY created_at DESC,id DESC LIMIT 100").bind(owner!.id).all();
      return json({events:events.results,idleMinutes:20});
    }
    if(path==="/api/admin/orders"&&request.method==="GET")return await listOrders(request,env.DB);
    if(/^\/api\/admin\/orders\/FONI-[A-F0-9]{12}$/.test(path)&&request.method==="PATCH")return await updateOrder(request,env.DB,path.split("/").pop()!,owner!.id);
    return fail("Method not allowed.",405);
  }catch(e){console.error("Order database operation failed",e instanceof Error?e.name:"Unknown error");return fail("The order database is temporarily unavailable. Please try again.",503);}
}
