// Isolated recovery drill. All customer records below are entirely synthetic.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {DatabaseSync} from "node:sqlite";
import {buildSync} from "esbuild";
import vm from "node:vm";
import {encryptSnapshot,decryptSnapshot,validateSnapshot,ORDER_COLUMNS} from "../public/backup-crypto.js";
import {reconstructOrders} from "./recover-orders.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const compiled=buildSync({stdin:{contents:'export {backupRoutes} from "./worker/backup";export {adminPage,passwordRoutes} from "./worker/admin-auth";',resolveDir:root},bundle:true,platform:"node",format:"cjs",write:false}).outputFiles[0].text;
const mod={exports:{}};
vm.runInNewContext(compiled,{module:mod,exports:mod.exports,Request,Response,Headers,URL,URLSearchParams,crypto,TextEncoder,TextDecoder,console});
const {backupRoutes,adminPage,passwordRoutes}=mod.exports;
function createDB(){
 const db=new DatabaseSync(":memory:");
 for(const file of fs.readdirSync(path.join(root,"drizzle")).filter(f=>f.endsWith(".sql")).sort())db.exec(fs.readFileSync(path.join(root,"drizzle",file),"utf8"));
 return db;
}
const sqlite=createDB(),restored=createDB();
const DB={prepare(sql){
 const statement=sqlite.prepare(sql);
 const bind=(...args)=>({sql,async all(){return {results:statement.all(...args)}},async first(){return statement.get(...args)},async run(){return {meta:statement.run(...args),results:[]}}});
 return {...bind(),bind};
},async batch(statements){
 sqlite.exec("BEGIN");try{const result=[];for(const statement of statements)result.push(await (/^(SELECT|WITH)\b/i.test(statement.sql)?statement.all():statement.run()));sqlite.exec("COMMIT");return result;}catch(e){sqlite.exec("ROLLBACK");throw e;}
}};
const identity={"oai-authenticated-user-id":"synthetic-owner","oai-authenticated-user-email":"paamatsanyang@gmail.com"},origin="https://foni.test";
const pass="synthetic-dashboard-password",backupPass="synthetic-only-backup-passphrase";
const html=await (await adminPage(new Request(origin+"/admin/orders",{headers:identity}),{DB},"dashboard")).text();
const csrf=html.match(/name="csrf" value="([0-9a-f]{64})"/)[1];
const login=await passwordRoutes(new Request(origin+"/admin/password",{method:"POST",headers:{...identity,origin,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({mode:"setup",email:identity["oai-authenticated-user-email"],csrf,password:pass,confirm:pass})}),{DB});
assert.equal(login.status,303);
const auth={...identity,cookie:login.headers.get("set-cookie").split(";")[0]};
const request=(headers={},method="POST")=>backupRoutes(new Request(origin+"/api/admin/backup",{method,headers:{origin,"x-foni-backup":"1",...headers}}),{DB});
assert.equal((await request()).status,403);
assert.equal((await request(identity)).status,403);
assert.equal((await request({...auth,origin:"https://other.test"})).status,403);
assert.equal((await request({...auth,"x-foni-backup":""})).status,403);
assert.equal((await request(auth,"GET")).status,405);
const empty=await (await request(auth)).json();assert.equal(empty.orderCount,0);assert.equal(validateSnapshot(empty).quantity,0);
const now=new Date().toISOString(),insert=db=>db.prepare("INSERT INTO orders ("+ORDER_COLUMNS.join(",")+") VALUES ("+ORDER_COLUMNS.map(()=>"?").join(",")+")");
function fixture(i){
 const items=[{id:"jisoforaa",name:"Jisoforaa",kind:"shirt",color:"Cream",size:"XL",quality:"Premium",qty:i%4+1,unitPrice:2200,lineTotal:(i%4+1)*2200}];
 return {reference:"FONI-"+i.toString(16).padStart(12,"0").toUpperCase(),request_key:crypto.randomUUID(),created_at:now,updated_at:now,customer_name:"Synthetic customer "+i,phone:"+2201234567",area:"Test area",notes:"Synthetic only",payment_method:"Wave Gambia",payment_status:i===1?"Confirmed":"Pending",status:i===1?"In production":"Requested",items_json:JSON.stringify(items),subtotal:items[0].lineTotal,quantity:items[0].qty,payload_hash:"a".repeat(64)};
}
for(let i=1;i<=5;i++){const row=fixture(i);insert(sqlite).run(...ORDER_COLUMNS.map(k=>row[k]));}
const response=await request(auth);assert.equal(response.status,200);assert.match(response.headers.get("cache-control"),/no-store/);
const snapshot=await response.json();assert.equal(snapshot.orderCount,5);assert.equal(snapshot.orders[0].payment_status,"Confirmed");
assert(!JSON.stringify(snapshot).includes(pass));assert(!Object.hasOwn(snapshot,"admin_security"));
assert.deepEqual(validateSnapshot(snapshot),{orderCount:5,quantity:12,createdAt:snapshot.createdAt});
const encrypted=await encryptSnapshot(snapshot,backupPass);assert(!encrypted.includes("Synthetic customer"));assert(!encrypted.includes(backupPass));
const another=await encryptSnapshot(snapshot,backupPass);assert.notEqual(JSON.parse(encrypted).iv,JSON.parse(another).iv);assert.notEqual(JSON.parse(encrypted).salt,JSON.parse(another).salt);
assert.deepEqual(await decryptSnapshot(encrypted,backupPass),snapshot);
await assert.rejects(()=>decryptSnapshot(encrypted,"wrong-backup-passphrase"),/Incorrect passphrase/);
const edited=JSON.parse(encrypted);edited.ciphertext=(edited.ciphertext[0]==="A"?"B":"A")+edited.ciphertext.slice(1);await assert.rejects(()=>decryptSnapshot(JSON.stringify(edited),backupPass),/damaged backup/);
const malformed=structuredClone(snapshot);malformed.orders[0].subtotal+=1;assert.throws(()=>validateSnapshot(malformed),/total/);
const duplicate=structuredClone(snapshot);duplicate.orders[1].reference=duplicate.orders[0].reference;assert.throws(()=>validateSnapshot(duplicate),/duplicate/);
const recovered=await decryptSnapshot(encrypted,backupPass);
reconstructOrders(restored,recovered);
const rows=db=>db.prepare("SELECT * FROM orders ORDER BY reference").all().map(r=>({...r}));
assert.deepEqual(rows(restored),rows(sqlite));assert.equal(restored.prepare("SELECT count(*) n FROM admin_security").get().n,0);
assert.equal(sqlite.prepare("SELECT count(*) n FROM security_events WHERE event='Order backup prepared'").get().n,2);
for(let i=6;i<=1001;i++){const row=fixture(i);insert(sqlite).run(...ORDER_COLUMNS.map(k=>row[k]));}
const oversized=await request(auth);assert.equal(oversized.status,422);assert(!Object.hasOwn(await oversized.json(),"orders"));
console.log("PASS: administrator-only snapshots, cross-origin rejection, no-store, empty backup, all order fields included, no access credentials, per-file encryption randomness, wrong passphrase and tamper detection, exact order restore in isolated SQLite, oversized snapshot refused.");
