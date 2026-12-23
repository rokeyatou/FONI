// Offline recovery utility. It NEVER connects to or changes the hosted database.
// Run on an encrypted disk, with Node.js 22.13+:
// node scripts/recover-orders.mjs /path/to/file.foni-backup /path/to/new-private-recovery.sqlite
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { decryptSnapshot, validateSnapshot, ORDER_COLUMNS, MAX_FILE_BYTES } from "../public/backup-crypto.js";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
export function reconstructOrders(db,snapshot){
 validateSnapshot(snapshot);
 const insert=db.prepare("INSERT INTO orders ("+ORDER_COLUMNS.join(",")+") VALUES ("+ORDER_COLUMNS.map(()=>"?").join(",")+")");
 db.exec("BEGIN");
 try{
  for(const row of snapshot.orders)insert.run(...ORDER_COLUMNS.map(k=>row[k]));
  if(db.prepare("SELECT COUNT(*) n FROM orders").get().n!==snapshot.orderCount)throw Error("Recovered order count mismatch.");
  db.exec("COMMIT");
 }catch(e){db.exec("ROLLBACK");throw e;}
}
function hiddenPassphrase(){
 if(!process.stdin.isTTY)throw Error("Run the recovery tool in an interactive terminal.");
 return new Promise((resolve,reject)=>{
  const stream=process.stdin;let value="";
  process.stderr.write("Backup passphrase (hidden): ");stream.setEncoding("utf8");stream.setRawMode(true);stream.resume();
  function finish(error){stream.off("data",onData);stream.setRawMode(false);stream.pause();process.stderr.write("\n");error?reject(error):resolve(value);value="";}
  function onData(chunk){
   for(const ch of chunk){
    if(ch==="\u0003"||ch==="\u0004"){finish(Error("Recovery cancelled."));return;}
    if(ch==="\r"||ch==="\n"){finish();return;}
    if(ch==="\u007f"||ch==="\b"){value=value.slice(0,-1);continue;}
    if(ch>=" "&&value.length<256)value+=ch;
   }
  }
  stream.on("data",onData);
 });
}
async function main(){
 const [input,output,...rest]=process.argv.slice(2);
 if(!input||!output||rest.length)throw Error("Usage: node scripts/recover-orders.mjs backup.foni-backup new-recovery.sqlite");
 if(fs.existsSync(output))throw Error("Output already exists. Select a new path; recovery will not overwrite anything.");
 if(!fs.statSync(input).isFile()||fs.statSync(input).size>MAX_FILE_BYTES)throw Error("Invalid or oversized backup file.");
 let passphrase=await hiddenPassphrase();
 let snapshot;
 try{snapshot=await decryptSnapshot(fs.readFileSync(input,"utf8"),passphrase);}finally{passphrase="";}
 // Exclusive creation prevents replacing a live database or any existing file.
 const fd=fs.openSync(output,"wx",0o600);fs.closeSync(fd);
 let db;
 try{
  db=new DatabaseSync(output);
  for(const file of fs.readdirSync(path.join(root,"drizzle")).filter(f=>f.endsWith(".sql")).sort())db.exec(fs.readFileSync(path.join(root,"drizzle",file),"utf8"));
  reconstructOrders(db,snapshot);
  db.close();db=null;
  console.log("Recovered "+snapshot.orderCount+" orders into a NEW local SQLite file. No hosted records were changed. Protect this decrypted database on an encrypted disk.");
 }catch(e){db?.close();if(fs.existsSync(output))fs.unlinkSync(output);throw e;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
