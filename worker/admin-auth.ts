import { audit, auditStatement, boundedText, mediaType, privateHeaders } from "./security";
/** A password lock on the verified Sites identity, never a replacement for it. */
const EMAIL="paamatsanyang@gmail.com";
const KEY="foni-owner";
const COOKIE="__Host-foni-admin";
const TTL=2*60*60; // Two-hour absolute unlock period.
const IDLE_MS=20*60*1000;
const MAX_ATTEMPTS=5;
const LOCK_MS=15*60*1000;
const ITERATIONS=100000; // Cloudflare Worker Web Crypto PBKDF2 runtime limit.
const HTML_HEADERS={...privateHeaders,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"same-origin","Content-Security-Policy":"default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'","X-Frame-Options":"DENY"};
type SecurityRow={owner_id:string;salt:string;password_hash:string;failure_count:number;locked_until:number;updated_at:number};
type Owner={id:string;email:string};
export function verifiedOwner(request:Request):Owner|null{
  const id=request.headers.get("oai-authenticated-user-id"),email=request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  return id&&email===EMAIL?{id,email}:null;
}
const hex=(bytes:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(bytes instanceof Uint8Array?bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer:bytes),b=>b.toString(16).padStart(2,"0")).join("");
function unhex(s:string){if(!/^[0-9a-f]{64}$/.test(s))throw new Error("Invalid data");return Uint8Array.from(s.match(/../g)!,b=>parseInt(b,16));}
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
async function hashToken(token:string){return hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));}
async function passwordHash(password:string,salt:string){
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:unhex(salt),iterations:ITERATIONS},key,256));
}
function equalHash(a:string,b:string){
  if(a.length!==64||b.length!==64)return false;
  let diff=0;for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
function cookieToken(request:Request){
  const c=(request.headers.get("cookie")||"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
  if(c.length!==1)return null;
  const token=c[0].slice(COOKIE.length+1);return /^[0-9a-f]{64}$/.test(token)?token:null;
}
const clearCookie=()=>COOKIE+"=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict";
function redirect(location:string,cookie?:string){
  const headers=new Headers({"Location":location,"Cache-Control":"no-store"});
  if(cookie)headers.append("Set-Cookie",cookie);return new Response(null,{status:303,headers});
}
async function security(db:D1Database){return db.prepare("SELECT owner_id, salt, password_hash, failure_count, locked_until, updated_at FROM admin_security WHERE key=?").bind(KEY).first<SecurityRow>();}
export async function adminUnlocked(request:Request,db:D1Database){
  const owner=verifiedOwner(request),token=cookieToken(request);
  if(!owner||!token)return false;
  const now=Date.now();
  // Check and refresh activity in one write, so an expired or revoked session cannot be revived.
  const result=await db.prepare("UPDATE admin_sessions SET last_seen_at=? WHERE token_hash=? AND owner_id=? AND expires_at>? AND last_seen_at>? AND EXISTS (SELECT 1 FROM admin_security a WHERE a.owner_id=admin_sessions.owner_id AND a.key=? AND a.updated_at=admin_sessions.credential_version)").bind(now,await hashToken(token),owner.id,now,now-IDLE_MS,KEY).run();
  return Boolean(result.meta.changes);
}
async function issueSession(db:D1Database,owner:Owner,version:number,event:string){
  const token=random(),hash=await hashToken(token),now=Date.now();
  await db.batch([
    db.prepare("DELETE FROM admin_sessions WHERE expires_at<=? OR last_seen_at<=?").bind(now,now-IDLE_MS),
    db.prepare("INSERT INTO admin_sessions (token_hash, owner_id, expires_at, credential_version, last_seen_at) VALUES (?, ?, ?, ?, ?)").bind(hash,owner.id,now+TTL*1000,version,now),
    auditStatement(db,owner.id,event),
  ]);
  return redirect("/admin/orders",COOKIE+"="+token+"; Max-Age="+TTL+"; Path=/; Secure; HttpOnly; SameSite=Strict");
}
function esc(s:string){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));}
function shell(content:string,status=200){
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Administrator login | FONI</title><link rel="stylesheet" href="/admin-orders.css"></head><body><header><a href="/" aria-label="FONI storefront"><img src="/assets/logo.webp" alt="FONI"></a><div>PRIVATE ORDER MANAGEMENT</div><a href="/">Store</a></header><main class="auth-main"><section class="auth-panel panel">'+content+'</section></main></body></html>',{status,headers:HTML_HEADERS});
}
export function accountPage(request:Request){
  const signedIn=Boolean(request.headers.get("oai-authenticated-user-id"));
  return shell('<p class="eyebrow">ADMINISTRATOR ACCESS</p><h1>FONI order management</h1><p>'+ (signedIn?'This account is not authorised. Sign out and use your verified FONI account.':'Sign in with your authorised ChatGPT account, then unlock the dashboard with your separate FONI password.')+'</p><div class="auth-actions"><a class="primary auth-link" href="/signin-with-chatgpt?return_to=%2Fadmin%2Forders" target="_top">Sign in with ChatGPT</a>'+(signedIn?'<a class="secondary auth-link" href="/signout-with-chatgpt?return_to=%2Fadmin%2Forders" target="_top">Sign out</a>':'')+'<a href="/">Return to store</a></div>');
}
async function passwordForm(db:D1Database,owner:Owner,mode:"setup"|"unlock"|"change",error="",status=200){
  const setup=mode==="setup",change=mode==="change";
  const csrf=await issueFormToken(db,owner,"password:"+mode),lockCsrf=await issueFormToken(db,owner,"lock");
  const title=setup?"Create your FONI password":change?"Change dashboard password":"Unlock order management";
  const description=setup?"Your account is verified. Create a separate password of at least 12 characters. Keep it private and use a different password from your ChatGPT account.":change?"Enter your current password and choose a new one. This signs out other unlocked dashboard sessions.":"Your account is verified. Enter your FONI dashboard password to view customer orders.";
  return shell('<p class="eyebrow">VERIFIED ADMINISTRATOR</p><h1>'+title+'</h1><p>'+description+'</p>'+(error?'<p role="alert" class="error">'+esc(error)+'</p>':'')+
    '<form class="auth-form" method="post" action="/admin/password"><input type="hidden" name="csrf" value="'+csrf+'"><input type="hidden" name="mode" value="'+mode+'"><label>Email<input type="email" name="email" required autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Enter your email address"></label>'+
    (change?'<label>Current password<input type="password" name="current" required maxlength="128" autocomplete="current-password"></label>':'')+
    '<label>'+(setup||change?"New password":"Dashboard password")+'<input type="password" name="password" required '+(setup||change?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"')+' maxlength="128"></label>'+
    (setup||change?'<label>Confirm new password<input type="password" name="confirm" required minlength="12" maxlength="128" autocomplete="new-password"></label>':'')+
    '<button type="submit" class="primary">'+(setup?"Create password and unlock":change?"Save new password":"Unlock dashboard")+'</button></form><p class="auth-note">For your security, the password is separate from your ChatGPT login and is never sent to anyone by email.</p><div class="auth-actions"><form method="post" action="/admin/lock"><input type="hidden" name="csrf" value="'+lockCsrf+'"><input type="hidden" name="signout" value="yes"><button class="secondary" type="submit">Sign out</button></form>'+(change?'<a href="/admin/orders">Back to orders</a>':'<a href="/">Return to store</a>')+'</div>',status);
}
// A fresh, single-use form token authenticates the submission even when the
// browser or hosting proxy omits Origin or sends "null". Never trust Origin alone.
async function issueFormToken(db:D1Database,owner:Owner,purpose:string){
  const token=random(),now=Date.now();
  await db.prepare("DELETE FROM admin_form_tokens WHERE expires_at<=?").bind(now).run();
  await db.prepare("INSERT INTO admin_form_tokens (token_hash,owner_id,purpose,expires_at) VALUES (?,?,?,?)").bind(await hashToken(token),owner.id,purpose,now+30*60*1000).run();
  return token;
}
async function consumeFormToken(db:D1Database,owner:Owner,purpose:string,token:string|null){
  if(!token||!/^[0-9a-f]{64}$/.test(token))return false;
  const result=await db.prepare("DELETE FROM admin_form_tokens WHERE token_hash=? AND owner_id=? AND purpose=? AND expires_at>?").bind(await hashToken(token),owner.id,purpose,Date.now()).run();
  return Boolean(result.meta.changes);
}
function allowedOrigin(request:Request){
  const origin=request.headers.get("origin");
  return !origin||origin==="null"||origin===new URL(request.url).origin||origin==="https://foni-brand.captivatingcycle8.chatgpt.site";
}
function expiredForm(){return shell("<h1>Refresh your login</h1><p>This form has expired or could not be verified. Open order management again and try submitting the new form.</p><a class='primary auth-link' href='/admin/orders'>Return to order management</a>",403);}
async function readForm(request:Request){
  if(mediaType(request)!=="application/x-www-form-urlencoded")throw new Error("Invalid form.");
  const body=await boundedText(request,4096);
  return new URLSearchParams(body);
}
function validNew(password:string,confirm:string){return password.length>=12&&password.length<=128&&password===confirm&&password.trim().length>=12;}
async function consumeAttempt(db:D1Database,owner:Owner,row:SecurityRow){
  const now=Date.now();
  if(row.locked_until>now)return false;
  // Reserve attempts atomically before hashing; parallel requests cannot bypass the limit.
  const result=await db.prepare("UPDATE admin_security SET failure_count=CASE WHEN locked_until>0 AND locked_until<=? THEN 1 ELSE failure_count+1 END, locked_until=CASE WHEN (CASE WHEN locked_until>0 AND locked_until<=? THEN 1 ELSE failure_count+1 END)>=? THEN ? ELSE 0 END WHERE key=? AND owner_id=? AND locked_until<=? AND updated_at=?").bind(now,now,MAX_ATTEMPTS,now+LOCK_MS,KEY,owner.id,now,row.updated_at).run();
  return Boolean(result.meta.changes);
}
async function checkPassword(db:D1Database,owner:Owner,row:SecurityRow,password:string){
  if(password.length<1||password.length>128)return "Incorrect password.";
  if(!await consumeAttempt(db,owner,row))return "Too many attempts. Try again in 15 minutes.";
  if(!equalHash(await passwordHash(password,row.salt),row.password_hash)){await audit(db,owner.id,"Login failed");return "Incorrect password. After five attempts, access is temporarily locked.";}
  await db.prepare("UPDATE admin_security SET failure_count=0,locked_until=0 WHERE key=? AND owner_id=? AND updated_at=?").bind(KEY,owner.id,row.updated_at).run();
  return null;
}
export async function adminPage(request:Request,env:Cloudflare.Env,dashboard:string){
  const owner=verifiedOwner(request);if(!owner)return accountPage(request);
  if(!env.DB)return shell("<h1>Order management unavailable</h1><p>Please try again shortly.</p>",503);
  const db=env.DB;
  const row=await security(db);
  if(!row)return passwordForm(db,owner,"setup");
  if(row.owner_id!==owner.id)return shell("<h1>Account verification required</h1><p>This is not the account that set up the dashboard password. Sign out and use that account.</p><a href='/signout-with-chatgpt?return_to=%2Fadmin%2Forders' target='_top'>Sign out</a>",403);
  if(!await adminUnlocked(request,env.DB))return passwordForm(db,owner,"unlock");
  return new Response(dashboard.replace("{{LOCK_CSRF}}",await issueFormToken(db,owner,"lock")),{headers:HTML_HEADERS});
}
export async function passwordRoutes(request:Request,env:Cloudflare.Env):Promise<Response|null>{
  const url=new URL(request.url),path=url.pathname;
  if(path!=="/admin/password"&&path!=="/admin/lock"&&path!=="/admin/password/change")return null;
  const owner=verifiedOwner(request);if(!owner)return accountPage(request);
  const db=env.DB;if(!db)return shell("<h1>Service temporarily unavailable</h1><p>Please try again shortly.</p>",503);
  try{
    if(path==="/admin/password/change"&&request.method==="GET"){
      return await adminUnlocked(request,db)?passwordForm(db,owner,"change"):redirect("/admin/orders");
    }
    if(request.method!=="POST"||!allowedOrigin(request))return expiredForm();
    let form:URLSearchParams;
    try{form=await readForm(request);}catch{return expiredForm();}
    const submittedMode=form.get("mode");
    if(path==="/admin/password"&&!["setup","unlock","change"].includes(submittedMode||""))return expiredForm();
    const purpose=path==="/admin/lock"?"lock":"password:"+submittedMode;
    if(!await consumeFormToken(db,owner,purpose,form.get("csrf")))return expiredForm();
    if(path==="/admin/lock"){
      const token=cookieToken(request);
      if(form.get("all")==="yes"){
        if(!await adminUnlocked(request,db))return redirect("/admin/orders",clearCookie());
        // Rotate credential version too, preventing a concurrent old-version login from remaining valid.
        await db.batch([
          db.prepare("UPDATE admin_security SET updated_at=MAX(updated_at+1,?) WHERE key=? AND owner_id=?").bind(Date.now(),KEY,owner.id),
          db.prepare("DELETE FROM admin_sessions WHERE owner_id=?").bind(owner.id),
          auditStatement(db,owner.id,"All sessions locked")
        ]);
      }else if(token){
        await db.batch([
          db.prepare("DELETE FROM admin_sessions WHERE token_hash=? AND owner_id=?").bind(await hashToken(token),owner.id),
          auditStatement(db,owner.id,form.get("signout")==="yes"?"Signed out":"Dashboard locked")
        ]);
      }
      return redirect(form.get("signout")==="yes"?"/signout-with-chatgpt?return_to=%2Fadmin%2Forders":"/admin/orders",clearCookie());
    }
    if(path!=="/admin/password")return redirect("/admin/orders");
    const mode=form.get("mode"),password=form.get("password")||"",confirm=form.get("confirm")||"";
    if(form.get("email")?.trim().toLowerCase()!==owner.email)return shell("<h1>Invalid email</h1><a href='/admin/orders'>Try again</a>",403);
    const row=await security(db);
    if(!row){
      if(mode!=="setup")return redirect("/admin/orders");
      if(!validNew(password,confirm))return passwordForm(db,owner,"setup","Use at least 12 characters and ensure both passwords match.",400);
      const salt=random(),hash=await passwordHash(password,salt),version=Date.now();
      const result=await db.prepare("INSERT INTO admin_security (key,owner_id,salt,password_hash,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(key) DO NOTHING").bind(KEY,owner.id,salt,hash,version).run();
      if(!result.meta.changes)return redirect("/admin/orders");
      return issueSession(db,owner,version,"Password created");
    }
    if(row.owner_id!==owner.id)return shell("<h1>Unauthorised account</h1><a href='/admin/orders'>Return to order management</a>",403);
    if(mode==="change"){
      if(!await adminUnlocked(request,db))return redirect("/admin/orders");
      if(!validNew(password,confirm))return passwordForm(db,owner,"change","Use at least 12 characters and ensure both new passwords match.",400);
      if(password===form.get("current"))return passwordForm(db,owner,"change","Choose a different password.",400);
      const issue=await checkPassword(db,owner,row,form.get("current")||"");if(issue)return passwordForm(db,owner,"change",issue,403);
      const salt=random(),hash=await passwordHash(password,salt),version=Math.max(Date.now(),row.updated_at+1);
      const result=await db.prepare("UPDATE admin_security SET salt=?,password_hash=?,updated_at=?,failure_count=0,locked_until=0 WHERE key=? AND owner_id=? AND updated_at=?").bind(salt,hash,version,KEY,owner.id,row.updated_at).run();
      if(!result.meta.changes)return passwordForm(db,owner,"change","Password changed in another session. Sign in again.",409);
      await db.prepare("DELETE FROM admin_sessions WHERE owner_id=?").bind(owner.id).run();
      return issueSession(db,owner,version,"Password changed");
    }
    if(mode!=="unlock")return redirect("/admin/orders");
    const issue=await checkPassword(db,owner,row,password);if(issue)return passwordForm(db,owner,"unlock",issue,403);
    return issueSession(db,owner,row.updated_at,"Dashboard unlocked");
  }catch(e){console.error("Admin authentication operation failed",e instanceof Error?e.name:"Unknown");return shell("<h1>Unable to unlock dashboard</h1><p>Please try again shortly.</p><a href='/admin/orders'>Return to order management</a>",503);}
}
